const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { prepare, actor, snapshot, mutate, Invalid } = require('./model');
const seed = require('./seed');

const derive = promisify(scrypt);
const roles = ['students', 'companies', 'mentors'];
const sessionLifetime = 24 * 60 * 60 * 1000;
class Unauthorized extends Error {
  constructor() {
    super('Prijavi se ponovo.');
  }
}
function digest(token) {
  if (typeof token !== 'string' || !token) throw new Unauthorized();
  return createHash('sha256').update(token).digest();
}
function invite(role) {
  return role === 'companies' ? randomBytes(8).toString('hex').toUpperCase() : null;
}

function openDatabase(file, { demo = true, legacyFile } = {}) {
  const db = new DatabaseSync(file);
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  // Keep credentials out of the model document, including its public directories.
  function initialize() {
    db.exec(`
      CREATE TABLE IF NOT EXISTS state (
        id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS accounts (
        key TEXT PRIMARY KEY, email TEXT UNIQUE, salt BLOB, hash BLOB, invite TEXT UNIQUE
      );
      CREATE TABLE IF NOT EXISTS sessions (
        digest BLOB PRIMARY KEY,
        key TEXT NOT NULL REFERENCES accounts(key),
        expires INTEGER NOT NULL
      );
    `);
    if (!demo)
      db.exec('DELETE FROM sessions WHERE key IN (SELECT key FROM accounts WHERE email IS NULL)');
    const existing = db.prepare('SELECT data FROM state').get();
    if (existing) {
      const data = JSON.parse(existing.data);
      if (data.mentors.some((m) => !m.slots)) {
        db.prepare('UPDATE state SET data = ?, version = version + 1').run(
          JSON.stringify(prepare(data)),
        );
      }
      return;
    }
    const data = prepare(
      legacyFile && fs.existsSync(legacyFile)
        ? JSON.parse(fs.readFileSync(legacyFile, 'utf8'))
        : undefined,
    );
    db.prepare('INSERT INTO state VALUES (1, 0, ?)').run(JSON.stringify(data));
    // Only original demo profiles get passwordless access, even when importing JSON.
    const insert = db.prepare('INSERT INTO accounts (key, invite) VALUES (?, ?)');
    for (const role of roles) {
      for (const { id, name } of seed[role]) {
        if (data[role].some((p) => p.id === id && p.name === name))
          insert.run(role + '-' + id, invite(role));
      }
    }
  }
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    transaction(initialize);
  } catch (error) {
    db.close();
    throw error;
  }

  const demoAccounts = demo
    ? db
        .prepare('SELECT key FROM accounts WHERE email IS NULL')
        .all()
        .map(({ key }) => {
          const { role, name, id } = actor(seed, key);
          if (role !== 'mentors') return { role, name, key };
          const { specialty, companyId } = seed.mentors.find((m) => m.id === id);
          const companyName = seed.companies.find((c) => c.id === companyId).name;
          return { role, name, key, specialty, companyName };
        })
    : [];
  const inactive = new Set(
    demo
      ? []
      : db
          .prepare('SELECT key FROM accounts WHERE email IS NULL')
          .all()
          .map((a) => a.key),
  );
  const read = db.prepare('SELECT version, data FROM state');
  const write = db.prepare('UPDATE state SET version = version + 1, data = ?');
  const session = db.prepare(`
    SELECT key, invite FROM sessions JOIN accounts USING (key)
    WHERE digest = ? AND expires > ?
  `);
  const account = db.prepare('SELECT key, salt, hash FROM accounts WHERE email = ?');
  const insertSession = db.prepare('INSERT INTO sessions VALUES (?, ?, ?)');

  function issue(key) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(now);
    insertSession.run(digest(token), key, now + sessionLifetime);
    return token;
  }

  async function authenticate(body) {
    if (body?.action === 'demo') {
      if (!demoAccounts.some((a) => a.key === body.key)) throw new Invalid('Nepoznat demo nalog.');
      return issue(body.key);
    }
    const { action, role, password, inviteCode } = body || {};
    if (!['register', 'login'].includes(action)) throw new Invalid('Nepoznata radnja.');
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Invalid('Unesi ispravnu imejl adresu.');
    if (typeof password !== 'string' || password.length < 8 || password.length > 128)
      throw new Invalid('Lozinka mora imati od 8 do 128 znakova.');
    if (action === 'login') {
      const user = account.get(email);
      const hash = await derive(password, user?.salt ?? randomBytes(16), 32);
      if (!user || !timingSafeEqual(hash, user.hash))
        throw new Invalid('Pogrešna imejl adresa ili lozinka.');
      return issue(user.key);
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!roles.includes(role) || !name || name.length > 60)
      throw new Invalid('Proveri ime i ulogu.');
    const salt = randomBytes(16);
    const hash = await derive(password, salt, 32);
    // Check uniqueness and load current data after the asynchronous password work.
    return transaction(() => {
      if (account.get(email)) throw new Invalid('Nalog sa ovom imejl adresom već postoji.');
      const data = JSON.parse(read.get().data);
      const id = data[role].reduce((max, p) => Math.max(max, p.id), 0) + 1;
      const person = { id, name };
      if (role === 'students') person.saved = [];
      if (role === 'mentors') {
        const code = typeof inviteCode === 'string' ? inviteCode.trim().toUpperCase() : '';
        const company = db
          .prepare('SELECT key FROM accounts WHERE invite = ? AND (email IS NOT NULL OR ?)')
          .get(code, Number(demo));
        if (!company) throw new Invalid('Proveri pozivni kod kompanije.');
        person.companyId = actor(data, company.key).id;
        person.slots = [];
      }
      const key = role + '-' + id;
      data[role].push(person);
      db.prepare(
        'INSERT INTO accounts (key, email, salt, hash, invite) VALUES (?, ?, ?, ?, ?)',
      ).run(key, email, salt, hash, invite(role));
      write.run(JSON.stringify(data));
      return issue(key);
    });
  }

  function view(token, change) {
    const user = session.get(digest(token), Date.now());
    if (!user) throw new Unauthorized();
    const row = read.get();
    const data = JSON.parse(row.data);
    const me = actor(data, user.key);
    if (change !== undefined) {
      if (change.key !== me.key) throw new Invalid('Proveri prijavljeni nalog.');
      mutate(data, me, change);
      write.run(JSON.stringify(data));
      row.version++;
    }
    const result = snapshot(data, me);
    if (!demo) {
      // Keep historical references readable but hide unavailable demo recipients.
      for (const role of roles) {
        for (const person of result[role]) {
          if (inactive.has(role + '-' + person.id)) person.inactive = true;
        }
      }
      for (const item of [...result.offers, ...result.competitions]) {
        if (inactive.has('companies-' + item.companyId)) item.inactive = true;
      }
    }
    if (user.invite) result.inviteCode = user.invite;
    return { ...result, version: row.version };
  }
  return {
    demoAccounts,
    authenticate,
    view: (token) => view(token),
    change: (token, body) => transaction(() => view(token, body ?? {})),
    logout: (token) => db.prepare('DELETE FROM sessions WHERE digest = ?').run(digest(token)),
    close: () => db.close(),
  };
}
module.exports = { openDatabase, Unauthorized };
