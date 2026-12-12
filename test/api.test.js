const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('../server');
async function demo(t, initial) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'korak-'));
  const file = path.join(dir, 'data.json');
  if (initial) fs.writeFileSync(file, JSON.stringify(initial));
  let server, url;
  async function start() {
    server = createServer(file);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    url = 'http://127.0.0.1:' + server.address().port;
  }
  function close() {
    server.close();
    server.closeAllConnections();
  }
  await start();
  t.after(() => {
    close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  async function api(key, action, fields = {}, status = 200) {
    const response = await fetch(url + '/api', {
      headers: { cookie: 'role=' + key, 'Content-Type': 'application/json' },
      method: action ? 'POST' : 'GET',
      body: action ? JSON.stringify({ action, key, ...fields }) : undefined,
    });
    const data = await response.json();
    assert.equal(response.status, status, data.error);
    return data;
  }
  return {
    api,
    url,
    restart: async () => {
      close();
      await start();
    },
  };
}
const mina = 'students-1',
  vuk = 'students-2',
  company = 'companies-1',
  mentor = 'mentors-1';
test('React entry points, bookmarks and original JSON survive restart', async (t) => {
  const old = structuredClone(require('../seed'));
  delete old.competitions;
  old.projects.push({
    id: 1,
    studentId: 1,
    title: 'Ranija ideja',
    body: 'Primer',
    question: 'Kako?',
  });
  const { api, url, restart } = await demo(t, old);
  for (const route of [
    '/',
    '/applications/',
    '/apply/1',
    '/static/korak.css',
    '/static/korak.svg',
    '/static/game.webp',
    '/static/web.webp',
    '/static/qa.webp',
    '/app.js',
    '/app.css',
  ]) {
    assert.equal((await fetch(url + route)).status, 200);
  }
  const page = await (await fetch(url + '/')).text();
  assert.match(page, /<symbol id="discover"/);
  assert.doesNotMatch(page, /<!-- icons -->/);
  await api(mina, 'save', { id: 99 }, 400);
  await api(mina, 'save', { id: 1 });
  await restart();
  assert.deepEqual((await api(mina)).saved, [1]);
  assert.equal((await api(mina)).projects[0].title, 'Ranija ideja');
  assert.deepEqual((await api(vuk)).saved, []);
});
test('pair consent, company review, mentor booking and private revision', async (t) => {
  const { api } = await demo(t);
  await api(mina, 'apply', { id: 1, answer: 'Plan', partner: 2 });
  assert.equal((await api(company)).applications.length, 0);
  await api(mina, 'confirm', { id: 1 }, 400);
  await api(vuk, 'confirm', { id: 1 });
  await api('companies-2', 'accept', { id: 1, mentorId: 2 }, 400);
  await api(company, 'accept', { id: 1, mentorId: 1 });
  assert.equal((await api(mina)).offers[0].left, 6);
  await api(mina, 'message', { id: 1, text: 'Pre termina' }, 400);
  await api(mina, 'book', { id: 1, time: (await api(mina)).mentors[0].free[0] });
  await api(mentor, 'approve', { id: 1 });
  await api(mentor, 'message', { id: 1, text: 'Zašto?' });
  await api(vuk, 'revise', { id: 1, revision: 'Nova verzija', reason: 'Test' });
  assert.equal((await api(mina)).rooms[0].revision, 'Nova verzija');
  assert.deepEqual((await api('students-3')).rooms, []);
  await api(mentor, 'note', { id: 1, studentId: 1, text: 'Dobar plan' });
  assert.equal((await api(vuk)).notes.length, 0);
  const [note] = (await api(mina)).notes;
  assert.deepEqual(Object.keys(note).sort(), ['date', 'id', 'mentorId']);
  assert.equal(note.mentorId, 1);
  assert.equal((await api(mentor)).notes[0].text, 'Dobar plan');
  await api(mina, 'apply', { id: 2, answer: 'Web', project: 1 }, 400);
  await api(mina, 'apply', { id: 2, answer: 'Web', shareNotes: true });
  assert.equal((await api('companies-2')).applications[0].notes[0].text, 'Dobar plan');
  await api(mina, 'revoke', { id: 2 });
  assert.equal((await api('companies-2')).applications[0].notes, undefined);
});
test('one remaining seat cannot be double booked', async (t) => {
  const { api } = await demo(t);
  await api(company, 'publish', {
    title: 'Test',
    topic: 'Igre',
    deadline: '2099-01-01',
    kind: 'event',
    capacity: 1,
    description: 'Test',
    location: 'BG',
    schedule: 'Petak',
    benefit: 'Savet',
  });
  const results = await Promise.allSettled([mina, vuk].map((key) => api(key, 'apply', { id: 4 })));
  assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await api(company)).applications.length, 1);
  assert.equal((await api(mina)).offers.at(-1).left, 0);
});
test('ideas remain private until sent and only one winner can be chosen', async (t) => {
  const { api } = await demo(t);
  const idea = { title: 'Igra', body: 'Problem', question: 'Kako?' };
  await api(mina, 'idea', idea);
  assert.deepEqual((await api(company)).projects, []);
  await api(mina, 'send', { id: 1, competitionId: 1 });
  await api(mina, 'idea', { ...idea, competitionId: 1 }, 400);
  assert.equal((await api(mina)).projects.length, 1);
  await api(company, 'reply', { id: 1, feedback: 'Odlično' });
  assert.equal((await api(mina)).requests[0].feedback, 'Odlično');
  await api(company, 'winner', { id: 1, competitionId: 1 }, 400);
  await api(company, 'close', { competitionId: 1 });
  await api(company, 'winner', { id: 1, competitionId: 1 });
  await api(company, 'winner', { id: 1, competitionId: 1 }, 400);
  assert.equal((await api(mina)).competitions[0].winner, 1);
  assert.deepEqual((await api('companies-2')).projects, []);
});
test('mobile role header and CORS preflight leave the cookie path unchanged', async (t) => {
  const { url, api } = await demo(t);
  const preflight = await fetch(url + '/api', {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:8081',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,x-korak-role',
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:8081');
  assert.match(preflight.headers.get('access-control-allow-headers'), /X-Korak-Role/i);
  const header = await fetch(url + '/api', { headers: { 'x-korak-role': 'mentors-2' } });
  assert.equal(header.status, 200);
  assert.equal((await header.json()).me.key, 'mentors-2');
  const both = await fetch(url + '/api', {
    headers: { cookie: 'role=students-1', 'x-korak-role': 'companies-2' },
  });
  assert.equal((await both.json()).me.name, 'Most Softver');
  const ignored = await fetch(url + '/api', {
    headers: { cookie: 'role=students-2', 'x-korak-role': 'not a role' },
  });
  assert.equal((await ignored.json()).me.key, 'students-2');
  assert.equal((await api(mina)).me.name, 'Mina');
  assert.equal((await api(mentor)).me.name, 'Una');
});
