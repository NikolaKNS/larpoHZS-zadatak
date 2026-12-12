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
