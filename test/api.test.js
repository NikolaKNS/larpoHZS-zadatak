const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { WebSocket } = require('ws');
const { createServer } = require('../server');
async function demo(t, initial) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'korak-'));
  const file = path.join(dir, 'data.json');
  if (initial) fs.writeFileSync(file, JSON.stringify(initial));
  let server, url;
  async function start() {
    server = createServer(path.join(dir, 'data.sqlite3'), { legacyFile: file });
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
  const sessions = new Map();
  async function auth(body, token, status = 200) {
    const response = await fetch(url + '/api/auth', {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      method: 'POST',
      body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, status, data.error);
    return data;
  }
  async function session(key) {
    if (!sessions.has(key)) sessions.set(key, (await auth({ action: 'demo', key })).token);
    return sessions.get(key);
  }
  async function api(key, action, fields = {}, status = 200) {
    const response = await fetch(url + '/api', {
      headers: {
        Authorization: 'Bearer ' + (await session(key)),
        'Content-Type': 'application/json',
      },
      method: action ? 'POST' : 'GET',
      body: action ? JSON.stringify({ action, key, ...fields }) : undefined,
    });
    const data = await response.json();
    assert.equal(response.status, status, data.error);
    return data;
  }
  return {
    api,
    session,
    auth,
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
    '/daily',
    '/messages',
    '/settings',
    '/profile',
    '/static/inter-latin-opsz-normal.woff2',
    '/static/inter-latin-ext-opsz-normal.woff2',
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
  await api(mina, 'revise', { id: 1, revision: 'Pre termina', reason: 'Test' }, 400);
  const [first, next] = (await api(mina)).mentors[0].free;
  await api(mina, 'book', { id: 1, time: first });
  await api(vuk, 'book', { id: 1, time: next, previous: null }, 400);
  await api(vuk, 'book', { id: 1, time: next, previous: first });
  await api(mentor, 'approve', { id: 1, time: first }, 400);
  await api(mentor, 'approve', { id: 1, time: next });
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
test('assigned teams chat before booking and keep private read positions across restarts', async (t) => {
  const { api, restart } = await demo(t);
  await api(mina, 'apply', { id: 1, answer: 'Plan', partner: 2 });
  await api(vuk, 'confirm', { id: 1 });
  await api(company, 'accept', { id: 1, mentorId: 1 });
  const room = async (key) => (await api(key)).rooms[0];
  const read = async (key, count) => (await api(key, 'readMessages', { id: 1, count })).rooms[0];
  await api(mina, 'message', { id: 1, text: '  Zdravo!  ', authorId: 2, role: 'mentors' });
  assert.equal((await room(mina)).unread, 0);
  const incoming = await room(mentor);
  assert.equal(incoming.unread, 1);
  assert.equal(incoming.messages[0].authorId, 1);
  assert.equal(incoming.messages[0].role, 'students');
  assert.equal(incoming.messages[0].text, 'Zdravo!');
  await api(mentor, 'message', { id: 1, text: 'Kad vam odgovara?' });
  assert.equal((await room(mina)).unread, 1);
  assert.equal((await room(mentor)).unread, 1);
  assert.equal((await room(vuk)).unread, 2);
  for (const count of [3, -1, 0.5, '2', null]) {
    await api(vuk, 'readMessages', { id: 1, count }, 400);
  }
  assert.equal((await read(vuk, 1)).unread, 1);
  assert.equal((await read(vuk, 2)).unread, 0);
  assert.equal((await read(vuk, 1)).unread, 0);
  await api(vuk, 'message', { id: 1, text: 'Sutra!' });
  await restart();
  assert.equal((await room(vuk)).unread, 0);
  assert.equal((await room(mina)).unread, 2);
  assert.equal((await room(mentor)).unread, 2);
  for (const key of [mina, vuk, mentor]) assert.equal((await room(key)).readThrough, undefined);
  for (const key of [company, 'students-3', 'mentors-2']) {
    assert.deepEqual((await api(key)).rooms, []);
    await api(key, 'message', { id: 1, text: 'Zdravo' }, 400);
    await api(key, 'readMessages', { id: 1, count: 1 }, 400);
  }
  await api(mina, 'message', { id: 1, text: '   ' }, 400);
  await api(mentor, 'message', { id: 1, text: 'X'.repeat(1201) }, 400);
});
test('only a committed team or solo entry retires competing invitations on that offer', async (t) => {
  const { api } = await demo(t);
  const una = 'students-3';
  await api(mina, 'apply', { id: 1, answer: 'Plan A', partner: 2 });
  await api(una, 'apply', { id: 1, answer: 'Plan B', partner: 2 });
  await api(una, 'apply', { id: 3, partner: 2 });
  const statuses = (view) => view.applications.map((a) => a.status);
  assert.deepEqual(statuses(await api(vuk)), ['invited', 'invited', 'invited']);
  const confirmed = await api(vuk, 'confirm', { id: 1 });
  assert.deepEqual(statuses(confirmed), ['submitted', 'withdrawn', 'invited']);
  assert.deepEqual(statuses(await api(una)), ['withdrawn', 'invited']);
  await api(vuk, 'confirm', { id: 2 }, 400);
  await api(una, 'apply', { id: 1, answer: 'Plan C', partner: 2 }, 400);
  assert.deepEqual(statuses(await api(company)), ['submitted']);
  await api(vuk, 'apply', { id: 3 });
  assert.deepEqual(statuses(await api(una)), ['withdrawn', 'withdrawn']);
});
test('one remaining seat cannot be double booked', async (t) => {
  const { api } = await demo(t);
  const published = await api(company, 'publish', {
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
  const created = published.offers.find((offer) => offer.title === 'Test');
  assert.ok(created);
  const results = await Promise.allSettled(
    [mina, vuk].map((key) => api(key, 'apply', { id: created.id })),
  );
  assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal((await api(company)).applications.length, 1);
  assert.equal((await api(mina)).offers.find((offer) => offer.id === created.id).left, 0);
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
test('daily question is answered once and keeps streak and class stats', async (t) => {
  const { belgradeToday, shiftDate, questionFor } = require('../daily');
  const today = belgradeToday();
  const q = questionFor(today);
  const initial = structuredClone(require('../seed'));
  initial.dailyAnswers = [
    { studentId: 1, date: shiftDate(today, -1), questionId: 'q01', choice: 0, correct: true },
    { studentId: 1, date: shiftDate(today, -2), questionId: 'q02', choice: 0, correct: true },
    { studentId: 2, date: shiftDate(today, -2), questionId: 'q01', choice: 0, correct: true },
    { studentId: 3, date: shiftDate(today, -1), questionId: 'q01', choice: 1, correct: false },
    { studentId: 3, date: shiftDate(today, -2), questionId: 'q02', choice: 0, correct: true },
  ];
  const { api, restart } = await demo(t, initial);
  const minaView = await api(mina);
  const vukView = await api(vuk);
  assert.equal(minaView.daily.question.id, q.id);
  assert.equal(vukView.daily.question.id, q.id);
  assert.equal(minaView.daily.date, today);
  assert.equal(minaView.daily.question.answer, undefined);
  assert.equal(minaView.daily.question.explain, undefined);
  assert.equal(minaView.daily.distribution, null);
  assert.equal(minaView.daily.streak, 2);
  assert.equal(minaView.daily.correct, 2);
  assert.equal(vukView.daily.streak, 0);
  assert.equal((await api('students-3')).daily.streak, 0);
  assert.equal((await api(company)).daily, undefined);

  await api(mina, 'daily', { choice: 4 }, 400);
  await api(mina, 'daily', { choice: 1.5 }, 400);
  await api(company, 'daily', { choice: q.answer }, 400);
  await api(mentor, 'daily', { choice: q.answer }, 400);
  assert.equal((await api(mina)).daily.mine, null);

  const wrong = (q.answer + 1) % 4;
  const vukAnswered = await api(vuk, 'daily', { choice: wrong });
  assert.equal(vukAnswered.daily.mine.correct, false);
  assert.equal(vukAnswered.daily.mine.choice, wrong);
  assert.equal(vukAnswered.daily.question.answer, q.answer);
  assert.equal(vukAnswered.daily.question.explain, q.explain);
  assert.equal(vukAnswered.daily.streak, 0);
  assert.equal(vukAnswered.daily.correct, 1);
  assert.equal(vukAnswered.daily.distribution[wrong].count, 1);
  assert.equal(vukAnswered.daily.distribution[wrong].share, 100);
  await api(vuk, 'daily', { choice: q.answer }, 400);

  const minaAnswered = await api(mina, 'daily', { choice: q.answer });
  assert.equal(minaAnswered.daily.mine.correct, true);
  assert.equal(minaAnswered.daily.streak, 3);
  assert.equal(minaAnswered.daily.correct, 3);
  assert.equal(
    minaAnswered.daily.distribution.reduce((sum, row) => sum + row.share, 0),
    100,
  );
  assert.equal(minaAnswered.daily.distribution[q.answer].count, 1);
  assert.equal(minaAnswered.daily.distribution[wrong].count, 1);

  const una = await api('students-3', 'daily', { choice: q.answer });
  assert.equal(una.daily.streak, 1);
  assert.equal(una.daily.correct, 2);
  const after = await api(mina);
  assert.equal(after.daily.distribution[q.answer].count, 2);
  assert.equal(after.daily.distribution[wrong].count, 1);
  assert.equal(
    after.daily.distribution.reduce((sum, row) => sum + row.count, 0),
    3,
  );

  await restart();
  await api(mina, 'daily', { choice: q.answer }, 400);
  assert.equal((await api(mina)).daily.streak, 3);
  assert.equal((await api(vuk)).daily.mine.correct, false);
});
test('mentor sees assigned daily results and can be asked immediately after assignment', async (t) => {
  const { api } = await demo(t);
  const { questionFor, belgradeToday, mentorQuestionText } = require('../daily');
  const today = belgradeToday();
  const q = questionFor(today);
  await api(mina, 'daily', { choice: q.answer });
  await api(mina, 'askMentor', { id: 1 }, 400);
  await api(mina, 'apply', { id: 1, answer: 'Plan', partner: 2 });
  await api(vuk, 'confirm', { id: 1 });
  await api(company, 'accept', { id: 1, mentorId: 1 });
  const asked = await api(mina, 'askMentor', { id: 1 });
  const report = await api(mentor);
  assert.equal(report.rooms[0].unread, 1);
  assert.equal(report.rooms[0].messages[0].authorId, 1);
  assert.deepEqual(
    report.dailyReport.map((row) => row.studentId),
    [1, 2],
  );
  assert.equal(report.dailyReport[0].recent[0].correct, true);
  assert.equal(report.dailyReport[0].recent[0].date, today);
  assert.equal(report.dailyReport[0].recent[0].prompt, q.prompt);
  assert.deepEqual(report.dailyReport[1].recent, []);
  assert.equal((await api('mentors-2')).dailyReport.length, 0);

  const expected = mentorQuestionText(q, today, q.answer);
  assert.equal(asked.rooms[0].messages.at(-1).text, expected);
  assert.equal((await api(mentor)).rooms[0].messages.at(-1).author, 'Mina');
  assert.ok(!expected.includes(q.explain));
  await api('students-3', 'askMentor', { id: 1 }, 400);
  await api(mina, 'askMentor', { id: 99 }, 400);
});
test('Expo accepts Bearer auth and legacy identity claims cannot switch accounts', async (t) => {
  const { url, api } = await demo(t);
  const preflight = await fetch(url + '/api', {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:8081',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,authorization',
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:8081');
  assert.match(preflight.headers.get('access-control-allow-headers'), /Authorization/i);
  const headers = { cookie: 'role=students-1', 'x-korak-role': 'companies-2' };
  assert.equal((await fetch(url + '/api', { headers })).status, 401);
  await api(mina, 'switch', { key: company }, 400);
  await api(mina, 'save', { key: vuk, id: 1 }, 400);
  assert.deepEqual((await api(vuk)).saved, []);
});

test('team portfolio copies go only to the reviewing company and assigned mentor', async (t) => {
  const { api } = await demo(t);
  await api(mina, 'profileProject', { title: 'Skica za prijavu' });
  await api(vuk, 'profile', { school: 'Škola za dizajn', tags: [], interests: [] });
  await api(mina, 'apply', { id: 1, answer: 'Plan', partner: 2 });
  assert.deepEqual((await api(company)).applications, []);
  await api(vuk, 'confirm', { id: 1 });
  await api(mina, 'profileProject', { title: 'Kasniji rad' });
  const [{ portfolios }] = (await api(company)).applications;
  assert.deepEqual(portfolios[0].projects.map((p) => p.title), ['Skica za prijavu']);
  assert.equal(portfolios[1].school, 'Škola za dizajn');
  assert.deepEqual((await api('companies-2')).applications, []);
  await api(company, 'accept', { id: 1, mentorId: 1 });
  assert.deepEqual((await api(mentor)).rooms[0].portfolios, portfolios);
  assert.deepEqual((await api('mentors-2')).rooms, []);
  for (const key of [mina, vuk]) {
    const view = await api(key);
    assert.equal(view.applications[0].portfolios, undefined);
    assert.equal(view.rooms[0].portfolios, undefined);
    assert.equal(view.rooms[0].body, 'Plan');
  }
});
test('an application delivers the portfolio to the company and mentor live', async (t) => {
  const { api, url, session } = await demo(t);
  await api(mina, 'profile', {
    school: 'Gimnazija',
    bio: 'Pravim igre',
    tags: ['Unity'],
    interests: ['igre'],
  });
  await api(mina, 'profileProject', {
    title: 'Skica',
    body: 'Lik',
    url: 'https://example.org/skica',
  });
  async function open(key) {
    const socket = new WebSocket(url.replace('http:', 'ws:') + '/api/live');
    await once(socket, 'open');
    socket.send(await session(key));
    return socket;
  }
  async function next(socket) {
    const [data] = await once(socket, 'message');
    return JSON.parse(data);
  }
  const companySock = await open(company);
  assert.equal((await next(companySock)).applications.length, 0);
  const update = next(companySock);
  await api(mina, 'apply', { id: 1, answer: 'Plan' });
  const live = await update;
  assert.equal(live.applications[0].portfolios[0].school, 'Gimnazija');
  assert.equal(live.applications[0].portfolios[0].bio, 'Pravim igre');
  assert.equal(live.applications[0].portfolios[0].projects[0].title, 'Skica');
  assert.equal((await api(vuk)).applications.length, 0);
  const mentorSock = await open(mentor);
  await next(mentorSock);
  const mentorUpdate = next(mentorSock);
  await api(company, 'accept', { id: 1, mentorId: 1 });
  const mentorView = await mentorUpdate;
  assert.equal(mentorView.rooms[0].portfolios[0].bio, 'Pravim igre');
  const chatUpdate = Promise.all([next(mentorSock), next(companySock)]);
  await api(mina, 'message', { id: 1, text: 'Možemo li sutra?' });
  const [assigned, host] = await chatUpdate;
  assert.equal(assigned.rooms[0].messages[0].text, 'Možemo li sutra?');
  assert.equal(assigned.rooms[0].unread, 1);
  assert.deepEqual(host.rooms, []);
  companySock.close();
  mentorSock.close();
});
test('live updates respect pair consent and session revocation', { timeout: 10000 }, async (t) => {
  const { api, url, session, auth } = await demo(t);
  async function open(token) {
    const socket = new WebSocket(url.replace('http:', 'ws:') + '/api/live');
    await once(socket, 'open');
    socket.send(token);
    return socket;
  }
  async function next(socket) {
    const [data] = await once(socket, 'message');
    return JSON.parse(data);
  }
  const token = await session(vuk);
  const student = await open(token);
  assert.equal((await next(student)).me.key, vuk);
  const host = await open(await session(company));
  assert.equal((await next(host)).me.key, company);
  const invite = Promise.all([next(student), next(host)]);
  await api(mina, 'apply', { id: 1, answer: 'Plan', partner: 2 });
  const [partnerView, hostView] = await invite;
  assert.equal(partnerView.applications[0].status, 'invited');
  assert.deepEqual(hostView.applications, []);
  const submission = next(host);
  await api(vuk, 'confirm', { id: 1 });
  assert.equal((await submission).applications[0].answer, 'Plan');
  const closed = once(student, 'close');
  await auth({ action: 'logout' }, token);
  assert.equal((await closed)[0], 4401);
  const rejected = await open(token);
  assert.equal((await once(rejected, 'close'))[0], 4401);
  await api(vuk, undefined, {}, 401);
});

test('registration refreshes other sessions and cannot create a demo shortcut', async (t) => {
  const { auth, url, session } = await demo(t);
  const credentials = { email: 'student@example.test', password: 'test-only-123' };
  const socket = new WebSocket(url.replace('http:', 'ws:') + '/api/live');
  await once(socket, 'open');
  socket.send(await session(mina));
  const [first] = await once(socket, 'message');
  const update = once(socket, 'message');
  const registered = await auth({
    action: 'register',
    role: 'students',
    name: 'Ana',
    ...credentials,
  });
  const data = JSON.parse((await update)[0]);
  assert.equal(data.version, JSON.parse(first).version + 1);
  assert.equal(data.students.at(-1).name, 'Ana');
  assert.ok(!JSON.stringify(data).includes(credentials.email));
  const { demoAccounts } = await (await fetch(url + '/api/auth')).json();
  assert.ok(!demoAccounts.some((a) => a.key === registered.me.key));
  const minaAccount = demoAccounts.find((a) => a.key === mina);
  const mentorAccount = demoAccounts.find((a) => a.key === mentor);
  assert.match(minaAccount.photo, /^data:image\/svg\+xml,/);
  assert.match(mentorAccount.photo, /^data:image\/svg\+xml,/);
  assert.deepEqual(
    { ...minaAccount, photo: undefined },
    {
      key: mina,
      role: 'students',
      name: 'Mina',
      photo: undefined,
    },
  );
  assert.deepEqual(
    { ...mentorAccount, photo: undefined },
    {
      key: mentor,
      role: 'mentors',
      name: 'Una',
      specialty: 'Dizajn igara',
      companyName: 'Nordeus',
      photo: undefined,
    },
  );
  await auth({ action: 'demo', key: registered.me.key }, null, 400);
  const login = await auth({ action: 'login', ...credentials });
  assert.deepEqual(login.me, registered.me);
  assert.notEqual(login.token, registered.token);
});

test('a single dated opening cannot be double booked and completed rooms retain chat', async (t) => {
  const { api, restart } = await demo(t);
  const una = 'students-3';
  const [first, second] = (await api(mentor)).mentors[0].free;
  const extra = new Date(Date.parse(second) + 30 * 60000).toISOString();
  const overlap = new Date(Date.parse(second) + 15 * 60000).toISOString();
  await api(mentor, 'addSlot', { time: overlap }, 400);
  await api(mentor, 'addSlot', { time: '2020-01-01T00:00:00.000Z' }, 400);
  await api(mina, 'addSlot', { time: extra }, 400);
  for (const [index, key] of [mina, vuk, una].entries()) {
    await api(key, 'apply', { id: 1, answer: 'Igra' });
    if (index < 2) await api(company, 'accept', { id: index + 1, mentorId: 1 });
  }
  await api(mentor, 'removeSlot', { time: first }, 400);
  await api(company, 'accept', { id: 3, mentorId: 1 }, 400);
  const race = await Promise.allSettled(
    [mina, vuk].map((key, i) => api(key, 'book', { id: i + 1, time: first })),
  );
  assert.equal(race.filter((r) => r.status === 'fulfilled').length, 1);
  const winner = race.findIndex((r) => r.status === 'fulfilled');
  const key = [mina, vuk][winner];
  const id = winner + 1;
  assert.deepEqual((await api(mentor)).mentors[0].free, [second]);
  await api(mentor, 'approve', { id, time: first });
  await api(key, 'message', { id, text: 'Prva poruka' });
  await api(key, 'book', { id, time: second, previous: first });
  await api(mentor, 'approve', { id, time: first }, 400);
  await api(mentor, 'approve', { id, time: second });
  await api(key, 'completeMeeting', { id, time: second }, 400);
  await api(mentor, 'completeMeeting', { id, time: second });
  assert.ok((await api(mentor)).mentors[0].free.includes(second));
  await api(key, 'cancelMeeting', { id, time: second }, 400);
  await api(mentor, 'addSlot', { time: extra });
  await api(company, 'accept', { id: 3, mentorId: 1 });
  await api(una, 'book', { id: 3, time: extra });
  await api(mentor, 'cancelMeeting', { id: 3, time: extra });
  await api(una, 'book', { id: 3, time: extra }, 400);
  await restart();
  const room = (await api(mentor, 'message', { id, text: 'Odgovor' })).rooms[winner];
  assert.ok(room.completed);
  assert.deepEqual(
    room.messages.map((m) => m.role),
    ['students', 'mentors'],
  );
  await api(key, 'revise', { id, revision: 'Drugi pokušaj', reason: 'Proba' });
  await api('mentors-2', 'reviewRevision', { id }, 400);
  assert.ok((await api(mentor, 'reviewRevision', { id })).rooms[winner].reviewedAt);
});

test('escape room playtests keep the puzzle after restart and hide the prediction', async (t) => {
  const { api, restart } = await demo(t);
  const idea = { title: 'Poslednja vrata', body: 'Jedan ekran', question: 'Ko bira trag?' };
  const design = { first: 'Trag', second: 'Probaj opet', prediction: 'second' };
  await api(mina, 'idea', { ...idea, design: { ...design, scene: 'unknown' } }, 400);
  await api(mina, 'idea', { ...idea, design: { ...design, scene: 'doors' } });
  await api(mina, 'inviteTester', { id: 1, studentId: 2 });
  await restart();
  assert.deepEqual((await api(vuk)).playtests, [
    { id: 1, studentId: 1, scene: 'doors', first: 'Trag', second: 'Probaj opet' },
  ]);
});

test('first tap is permanent, prediction is hidden and results reach only the assigned mentor', async (t) => {
  const { api, restart } = await demo(t);
  const design = { first: 'Igraj', second: 'Pomoć', prediction: 'first' };
  const idea = { title: 'Igra', body: 'Početnici', question: 'Kako da testiramo?', design };
  await api(mina, 'idea', { ...idea, design: { ...design, second: ' igraj ' } }, 400);
  await api(mina, 'idea', idea);
  await api(vuk, 'inviteTester', { id: 1, studentId: 3 }, 400);
  await api(mina, 'inviteTester', { id: 1, studentId: 1 }, 400);
  await api(mina, 'inviteTester', { id: 1, studentId: 3 });
  await api(mina, 'withdrawTest', { id: 1, studentId: 3 });
  assert.deepEqual((await api('students-3')).playtests, []);
  await api(mina, 'inviteTester', { id: 1, studentId: 2 });
  assert.deepEqual((await api(vuk)).playtests, [
    { id: 1, studentId: 1, first: 'Igraj', second: 'Pomoć' },
  ]);
  assert.deepEqual((await api(vuk)).projects, []);
  await api('students-3', 'firstTap', { id: 1, choice: 'first' }, 400);
  await api(vuk, 'explainTap', { id: 1, reason: 'test' }, 400);
  await api(vuk, 'firstTap', { id: 1, choice: 'second' });
  await api(mina, 'withdrawTest', { id: 1, studentId: 2 }, 400);
  await restart();
  assert.equal((await api(vuk)).playtests[0].prediction, undefined);
  await api(vuk, 'firstTap', { id: 1, choice: 'first' }, 400);
  await api(mina, 'send', { id: 1, companyId: 1 });
  await api(company, 'reply', { id: 1, feedback: 'Savet' });
  await api('companies-2', 'assignMentor', { id: 1, mentorId: 2 }, 400);
  await api(company, 'assignMentor', { id: 1, mentorId: 1 });
  await api(company, 'assignMentor', { id: 1, mentorId: 1 }, 400);
  const reason = 'Ne razumem pravila.';
  const tester = await api(vuk, 'explainTap', { id: 1, reason });
  assert.equal(tester.playtests[0].prediction, 'first');
  assert.equal((await api(mina)).projects[0].test.reason, reason);
  assert.equal((await api(company)).projects[0].test, undefined);
  const room = (await api(mentor)).rooms[0];
  assert.deepEqual(room.design, design);
  assert.equal(room.question, idea.question);
  assert.equal(room.feedback, 'Savet');
  assert.deepEqual(room.result, { choice: 'second', reason });
  assert.deepEqual((await api('mentors-2')).rooms, []);
  await api(vuk, 'explainTap', { id: 1, reason: 'Novi' }, 400);
});

test('rescheduling an elapsed meeting preserves the last opening for the waiting team', async (t) => {
  const initial = structuredClone(require('../seed'));
  const past = '2020-01-01T00:00:00.000Z';
  const future = '2099-01-01T14:00:00.000Z';
  initial.mentors[0].slots = [past, future];
  initial.rooms = [
    { id: 1, mentorId: 1, students: [1], time: past, confirmed: true, messages: [] },
    { id: 2, mentorId: 1, students: [2], messages: [] },
  ];
  const { api } = await demo(t, initial);
  await api(mina, 'book', { id: 1, time: future, previous: past }, 400);
  await api(vuk, 'book', { id: 2, time: future });
  assert.equal((await api(mentor)).rooms[1].time, future);
});

test('optional profile photo updates live and demo streaks show three levels', async (t) => {
  const { streakLevel, streakHint } = require('../streak');
  const { api, url, session, restart } = await demo(t);
  const minaView = await api(mina);
  assert.equal(minaView.daily.streak, 8);
  assert.equal(streakLevel(minaView.daily.streak), 3);
  assert.equal(streakHint(8), 'Najviši nivo');
  assert.equal((await api(vuk)).daily.streak, 4);
  assert.equal(streakLevel(4), 2);
  assert.equal(streakHint(4), 'Još 3 dana do nivoa 3');
  assert.equal((await api('students-3')).daily.streak, 1);
  assert.equal(streakLevel(1), 1);
  assert.equal(streakHint(0), 'Odgovori danas za nivo 1');
  assert.match(minaView.me.photo, /^data:image\/svg\+xml,/);
  assert.match(minaView.students.find((student) => student.id === 1).photo, /^data:image\/svg\+xml,/);
  assert.match((await api(mentor)).me.photo, /^data:image\/svg\+xml,/);
  assert.equal((await api(company)).me.photo, undefined);

  const jpeg = 'data:image/jpeg;base64,' + Buffer.from('korak-photo').toString('base64');
  await api(company, 'profilePhoto', { photo: jpeg }, 400);
  await api(mina, 'profilePhoto', { photo: 'data:image/png;base64,aaaa' }, 400);
  await api(mina, 'profilePhoto', { photo: 'data:image/jpeg;base64,' + 'A'.repeat(25000) }, 400);

  const socket = new WebSocket(url.replace('http:', 'ws:') + '/api/live');
  await once(socket, 'open');
  socket.send(await session(company));
  await once(socket, 'message');
  const update = once(socket, 'message');
  const saved = await api(mina, 'profilePhoto', { photo: jpeg });
  assert.equal(saved.me.photo, jpeg);
  const companyView = JSON.parse((await update)[0]);
  assert.equal(companyView.students.find((student) => student.id === 1).photo, jpeg);
  const mentorView = await api(mentor);
  assert.equal(mentorView.students.find((student) => student.id === 1).photo, jpeg);
  socket.close();

  const cleared = await api(mina, 'profilePhoto', { photo: '' });
  assert.equal(cleared.me.photo, undefined);
  assert.equal(cleared.students.find((student) => student.id === 1).photo, undefined);
  await restart();
  const again = await api(mina);
  assert.equal(again.me.photo, undefined);
  assert.equal(again.daily.streak, 8);
});

test('a profile banner is a preset or a small jpeg and updates live', async (t) => {
  const { api, url, session } = await demo(t);
  const minaView = await api(mina);
  assert.match(minaView.me.banner, /^preset:/);
  assert.match(minaView.students.find((student) => student.id === 1).banner, /^preset:/);
  assert.match((await api(company)).me.banner, /^preset:/);
  await api(mina, 'profileBanner', { banner: 'preset:nope' }, 400);
  await api(mina, 'profileBanner', { banner: 'data:image/png;base64,aaaa' }, 400);
  const chosen = await api(mina, 'profileBanner', { banner: 'preset:sea' });
  assert.equal(chosen.me.banner, 'preset:sea');

  const jpeg = 'data:image/jpeg;base64,' + Buffer.from('korak-banner').toString('base64');
  const socket = new WebSocket(url.replace('http:', 'ws:') + '/api/live');
  await once(socket, 'open');
  socket.send(await session(company));
  await once(socket, 'message');
  const update = once(socket, 'message');
  const saved = await api(mina, 'profileBanner', { banner: jpeg });
  assert.equal(saved.me.banner, jpeg);
  const companyView = JSON.parse((await update)[0]);
  assert.equal(companyView.students.find((student) => student.id === 1).banner, jpeg);
  socket.close();

  const cleared = await api(company, 'profileBanner', { banner: '' });
  assert.equal(cleared.me.banner, undefined);
  const mentor = await api('mentors-1', 'profileBanner', { banner: 'preset:forest' });
  assert.equal(mentor.me.banner, 'preset:forest');
  assert.equal(mentor.mentors.find((person) => person.id === 1).banner, 'preset:forest');
});

test('only later mentors of the same student see completed mentorship comments', async (t) => {
  const { api, restart } = await demo(t);
  const next = 'mentors-2';
  const { free } = (await api(mentor)).mentors[0];
  await api(mina, 'apply', { id: 1, answer: 'Plan', partner: 2 });
  await api(vuk, 'confirm', { id: 1 });
  await api(company, 'accept', { id: 1, mentorId: 1 });
  const comment = { id: 1, studentId: 1, text: 'Pomaže joj primer.' };
  await api(mina, 'book', { id: 1, time: free[0] });
  await api(mentor, 'approve', { id: 1, time: free[0] });
  await api(mentor, 'mentorComment', comment, 400);
  // A concurrent assignment cannot see comments made after it started.
  await api(mina, 'apply', { id: 2, answer: 'Web' });
  await api('companies-2', 'accept', { id: 2, mentorId: 2 });
  await api(mentor, 'completeMeeting', { id: 1, time: free[0] });
  for (const key of [mina, vuk, company, next]) await api(key, 'mentorComment', comment, 400);
  for (const invalid of [{ studentId: true }, { studentId: 3 }, { text: '  ' }, { text: 'x'.repeat(601) }]) {
    await api(mentor, 'mentorComment', { ...comment, ...invalid }, 400);
  }
  await api(mentor, 'mentorComment', comment);
  await api(mentor, 'mentorComment', comment, 400);
  const other = 'Traži detaljna objašnjenja.';
  await api(mentor, 'mentorComment', { ...comment, studentId: 2, text: other });
  await restart();
  assert.equal((await api(mentor)).rooms[0].mentorComments.length, 2);
  for (const key of [mina, vuk, next, company, 'mentors-3']) {
    const data = JSON.stringify(await api(key));
    assert.ok(!data.includes(comment.text) && !data.includes(other));
  }
  await api(mina, 'idea', { title: 'Ideja', body: 'Plan', question: 'Kako?', companyId: 2 });
  await api('companies-2', 'reply', { id: 1, feedback: 'Savet', mentorId: 2 });
  const [parallel, later] = (await api(next)).rooms;
  assert.deepEqual(parallel.previousComments, []);
  assert.equal(later.previousComments.length, 1);
  assert.equal(later.previousComments[0].text, comment.text);
  assert.equal(later.previousComments[0].mentorId, 1);
  assert.ok(!JSON.stringify(await api(next)).includes(other));
  const edited = { ...comment, previous: comment.text, text: 'Pomažu joj pitanja.' };
  await api(mentor, 'mentorComment', edited);
  await api(mentor, 'mentorComment', edited, 400);
  assert.equal((await api(next)).rooms[1].previousComments[0].text, edited.text);
  await api(mina, 'apply', { id: 4, answer: 'Test', shareNotes: true });
  assert.ok(!JSON.stringify(await api(company)).includes(edited.text));
  await api(mina, 'book', { id: later.id, time: free[1] });
  await api(next, 'approve', { id: later.id, time: free[1] });
  await api(next, 'completeMeeting', { id: later.id, time: free[1] });
  assert.deepEqual((await api(next)).rooms[1].previousComments, []);
});
