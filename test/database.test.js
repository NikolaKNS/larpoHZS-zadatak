const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { openDatabase, Unauthorized } = require('../database');
const { Invalid } = require('../model');

const student = {
  action: 'register',
  role: 'students',
  name: 'Test',
  email: 'test@example.org',
  password: 'example password',
};

test('concurrent registrations reserve a normalized email exactly once', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const attempts = await Promise.allSettled([
    db.authenticate(student),
    db.authenticate({ ...student, email: ' TEST@example.org ' }),
  ]);
  assert.equal(attempts.filter((item) => item.status === 'fulfilled').length, 1);
  assert.ok(attempts.find((item) => item.status === 'rejected').reason instanceof Invalid);
  const token = await db.authenticate({ ...student, action: 'login' });
  const state = db.view(token);
  assert.equal(state.version, 1);
  assert.equal(state.students.filter((s) => s.name === student.name).length, 1);
  await assert.rejects(db.authenticate({ action: 'demo', key: state.me.key }), Invalid);
  assert.throws(() => db.change(token, { key: 'students-1', action: 'save', id: 1 }), Invalid);
  assert.equal(db.view(token).version, 1);
});

test('company invite is private and required for mentor affiliation', async (t) => {
  const db = openDatabase(':memory:', { demo: false });
  t.after(() => db.close());
  const token = await db.authenticate({ ...student, role: 'companies' });
  const company = db.view(token);
  const mentor = { ...student, role: 'mentors', email: 'mentor@example.org', companyId: 1 };
  await assert.rejects(db.authenticate(mentor), Invalid);
  assert.equal(db.view(token).version, company.version);
  const inviteCode = company.inviteCode.toLowerCase();
  const view = db.view(await db.authenticate({ ...mentor, inviteCode }));
  assert.equal(view.mentors.find((m) => m.id === view.me.id).companyId, company.me.id);
  assert.equal(JSON.stringify(view).includes(company.inviteCode), false);
  assert.equal(JSON.stringify(view).includes(student.email), false);
});

test('disabling demo access preserves only unexpired user sessions', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'korak-db-'));
  const file = path.join(dir, 'test.sqlite3');
  let db = openDatabase(file);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const demo = { action: 'demo', key: 'companies-1' };
  const company = await db.authenticate(demo);
  const { inviteCode } = db.view(company);
  const token = await db.authenticate(student);
  db.close();

  db = openDatabase(file, { demo: false });
  assert.deepEqual(db.demoAccounts, []);
  await assert.rejects(db.authenticate(demo), Invalid);
  assert.throws(() => db.view(company), Unauthorized);
  await assert.rejects(
    db.authenticate({ ...student, role: 'mentors', email: 'mentor@example.org', inviteCode }),
    Invalid,
  );
  assert.equal(db.view(token).me.name, student.name);
  const sql = new DatabaseSync(file);
  sql.exec('UPDATE sessions SET expires = 0');
  sql.close();
  assert.throws(() => db.view(token), Unauthorized);
});

test('seed catalog is real companies and Nordeus has the largest share', () => {
  const catalog = require('../seed');
  const names = catalog.companies.map((company) => company.name);
  assert.deepEqual(names, [
    'Nordeus',
    'Vega IT',
    'Levi9',
    'HTEC',
    'Two Desperados',
    '3Lateral',
    'RT-RK',
    'Tenderly',
    'FishingBooker',
    'Things Solver',
    'Quantox',
    'Eton Digital',
  ]);
  assert.equal(names.includes('Most Softver'), false);
  assert.ok(catalog.companies.every((company) => company.website.startsWith('https://')));
  const counts = new Map();
  for (const offer of catalog.offers) {
    assert.ok(catalog.companies.some((company) => company.id === offer.companyId));
    counts.set(offer.companyId, (counts.get(offer.companyId) || 0) + 1);
  }
  const nordeus = catalog.companies[0];
  const nordeusCount = counts.get(nordeus.id);
  const otherMax = Math.max(
    ...[...counts.entries()].filter(([id]) => id !== nordeus.id).map(([, count]) => count),
  );
  assert.equal(nordeusCount, 12);
  assert.equal(catalog.offers.length, 34);
  assert.ok(nordeusCount / catalog.offers.length > 0.3 && nordeusCount / catalog.offers.length < 0.4);
  assert.ok(nordeusCount > otherMax);
  assert.equal(catalog.offers[0].capacity, 8);
  assert.equal(catalog.offers[0].pairs, true);
  assert.equal(catalog.offers[0].selective, true);
  assert.equal(catalog.offers[1].companyId, 2);
  assert.equal(catalog.offers[1].selective, true);
  assert.equal(catalog.offers[2].pairs, true);
  assert.equal(catalog.offers[2].selective, false);
  const kinds = new Set(catalog.offers.map((offer) => offer.kind));
  assert.deepEqual([...kinds].sort(), ['event', 'internship', 'workshop']);
  assert.equal(catalog.mentors[0].name, 'Una');
  assert.equal(catalog.mentors[0].specialty, 'Dizajn igara');
  assert.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(JSON.stringify(catalog)), false);
});

test('startup replaces invented-company offers and keeps unrelated user data', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'korak-migrate-'));
  const file = path.join(dir, 'legacy.sqlite3');
  const legacy = {
    students: [
      {
        id: 1,
        name: 'Mina',
        interests: 'dizajn, igre',
        saved: [2, 9],
        bio: 'Volim igre',
        school: 'Gimnazija',
        tags: ['igre'],
        profileProjects: [],
      },
      { id: 2, name: 'Vuk', interests: 'programiranje', saved: [1] },
      { id: 3, name: 'Una', interests: 'testiranje', saved: [] },
    ],
    companies: [
      { id: 1, name: 'Nordeus' },
      { id: 2, name: 'Most Softver' },
      { id: 3, name: 'Školski klub' },
    ],
    mentors: [
      { id: 1, name: 'Una', companyId: 1, specialty: 'Dizajn igara', slots: ['2026-01-01T13:00:00.000Z'] },
      { id: 2, name: 'Luka', companyId: 2, specialty: 'Veb razvoj', slots: ['2026-01-01T13:30:00.000Z'] },
      { id: 4, name: 'Gost', companyId: 3, specialty: 'Klub', slots: ['2026-06-01T13:00:00.000Z'] },
    ],
    offers: [
      { id: 1, companyId: 1, title: 'Dizajn video-igara' },
      { id: 2, companyId: 2, title: 'Praksa iz veb razvoja' },
      { id: 3, companyId: 2, title: 'Lov na bagove' },
      {
        id: 9,
        companyId: 3,
        title: 'Klubska radionica',
        kind: 'workshop',
        topic: 'Klub',
        location: 'Beograd',
        schedule: 'Petak',
        deadline: '2030-12-31T18:00:00Z',
        benefit: 'Vežba',
        description: 'Radionica školskog kluba.',
        capacity: 4,
        pairs: false,
        selective: false,
        question: '',
        art: 'web',
      },
    ],
    applications: [
      { id: 1, studentId: 1, offerId: 2, answer: 'Staro', status: 'submitted', created: '2026-01-01T00:00:00.000Z' },
      { id: 2, studentId: 1, offerId: 9, answer: 'Moje', status: 'submitted', created: '2026-01-01T00:00:00.000Z' },
    ],
    projects: [{ id: 1, studentId: 1, title: 'Ranija ideja', body: 'Primer', question: 'Kako?' }],
    competitions: [
      { id: 1, companyId: 1, title: 'Prvi minut igre', topic: 'Mobilne igre', criteria: 'Staro', reward: 'Razgovor', deadline: '2030-12-31T18:00:00Z' },
      { id: 2, companyId: 2, title: 'Ideja bez granica', topic: 'Slobodna tema', criteria: 'Bilo šta', reward: 'Pregled', deadline: '2030-12-31T18:00:00Z' },
    ],
    requests: [
      { id: 1, studentId: 1, companyId: 2, projectId: 1 },
      { id: 2, studentId: 1, companyId: 1, projectId: 1, competitionId: 1 },
    ],
    rooms: [
      {
        id: 1,
        mentorId: 2,
        students: [1],
        title: 'Stara praksa',
        messages: [{ author: 'Mina', text: 'Zdravo', date: '2026-01-02T00:00:00.000Z' }],
      },
    ],
    notes: [{ id: 1, mentorId: 1, studentId: 1, date: '2026-01-01T00:00:00.000Z', text: 'Beleška' }],
    dailyAnswers: [{ studentId: 1, date: '2026-12-01', questionId: 'q01', choice: 0, correct: true }],
    messages: [],
  };
  const sql = new DatabaseSync(file);
  sql.exec(`
    CREATE TABLE state (
      id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL, data TEXT NOT NULL
    );
    CREATE TABLE accounts (
      key TEXT PRIMARY KEY, email TEXT UNIQUE, salt BLOB, hash BLOB, invite TEXT UNIQUE
    );
    CREATE TABLE sessions (
      digest BLOB PRIMARY KEY,
      key TEXT NOT NULL REFERENCES accounts(key),
      expires INTEGER NOT NULL
    );
  `);
  sql.prepare('INSERT INTO state VALUES (1, 3, ?)').run(JSON.stringify(legacy));
  sql.prepare('INSERT INTO accounts (key, email, invite) VALUES (?, ?, ?)').run(
    'companies-3',
    'klub@example.org',
    'KLUBCODE',
  );
  sql.prepare('INSERT INTO accounts (key, email) VALUES (?, ?)').run('mentors-4', 'gost@example.org');
  sql.close();

  const db = openDatabase(file);
  let reopened;
  t.after(() => {
    db.close();
    reopened?.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const token = await db.authenticate({ action: 'demo', key: 'students-1' });
  const view = db.view(token);
  assert.equal(view.profile.bio, 'Volim igre');
  assert.equal(view.profile.school, 'Gimnazija');
  assert.equal(view.projects[0].title, 'Ranija ideja');
  assert.deepEqual(
    view.applications.map((application) => application.answer),
    ['Moje'],
  );
  assert.equal(view.saved.length, 1);
  assert.equal(view.offers.find((offer) => offer.id === view.saved[0]).title, 'Klubska radionica');
  assert.equal(view.companies.some((company) => company.name === 'Most Softver'), false);
  assert.equal(view.companies.some((company) => company.name === 'Školski klub'), true);
  assert.equal(view.offers.some((offer) => offer.title === 'Lov na bagove'), false);
  assert.equal(view.offers.some((offer) => offer.title === 'Dizajn video-igara'), false);
  assert.equal(view.offers.some((offer) => offer.title === 'Praksa iz veb razvoja'), false);
  const nordeus = view.companies.find((company) => company.name === 'Nordeus');
  const nordeusOffers = view.offers.filter((offer) => offer.companyId === nordeus.id).length;
  const busiestOther = Math.max(
    ...view.companies
      .filter((company) => company.id !== nordeus.id)
      .map((company) => view.offers.filter((offer) => offer.companyId === company.id).length),
  );
  assert.ok(nordeusOffers > busiestOther);
  assert.equal(view.notes.length, 1);
  assert.equal(view.requests.length, 1);
  assert.equal(view.requests[0].competitionId, 1);
  assert.equal(view.rooms[0].messages[0].text, 'Zdravo');
  assert.equal(view.rooms[0].unread, 0);

  const stored = new DatabaseSync(file);
  const state = JSON.parse(stored.prepare('SELECT data FROM state').get().data);
  const version = stored.prepare('SELECT version FROM state').get().version;
  const klubAccount = stored.prepare('SELECT key FROM accounts WHERE email = ?').get('klub@example.org');
  const gostAccount = stored.prepare('SELECT key FROM accounts WHERE email = ?').get('gost@example.org');
  const levi = stored.prepare('SELECT email FROM accounts WHERE key = ?').get('companies-3');
  stored.close();
  assert.equal(version, 4);
  assert.equal(state.dailyAnswers[0].questionId, 'q01');
  assert.equal(state.notes[0].text, 'Beleška');
  assert.equal(state.companies.some((company) => company.name === 'Most Softver'), false);
  const klub = state.companies.find((company) => company.name === 'Školski klub');
  const gost = state.mentors.find((mentor) => mentor.name === 'Gost');
  assert.equal(klubAccount.key, 'companies-' + klub.id);
  assert.notEqual(klubAccount.key, 'companies-3');
  assert.equal(gost.companyId, klub.id);
  assert.equal(gost.slots[0], '2026-06-01T13:00:00.000Z');
  assert.equal(gostAccount.key, 'mentors-' + gost.id);
  assert.notEqual(gostAccount.key, 'mentors-4');
  assert.equal(levi.email, null);
  assert.equal(state.rooms[0].messages[0].text, 'Zdravo');

  reopened = openDatabase(file);
  const again = new DatabaseSync(file);
  assert.equal(again.prepare('SELECT version FROM state').get().version, 4);
  const againState = JSON.parse(again.prepare('SELECT data FROM state').get().data);
  assert.equal(againState.companies.some((company) => company.name === 'Most Softver'), false);
  assert.equal(againState.companies.some((company) => company.name === 'Školski klub'), true);
  again.close();
});
