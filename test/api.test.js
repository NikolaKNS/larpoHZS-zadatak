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
    '/daily',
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
  await api(mina, 'save', { id: 99999 }, 400);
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
  const results = await Promise.allSettled([mina, vuk].map((key) => api(key, 'apply', { id: created.id })));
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
  assert.equal(after.daily.distribution.reduce((sum, row) => sum + row.count, 0), 3);

  await restart();
  await api(mina, 'daily', { choice: q.answer }, 400);
  assert.equal((await api(mina)).daily.streak, 3);
  assert.equal((await api(vuk)).daily.mine.correct, false);
});
test('mentor sees assigned daily results and can be asked in a confirmed room', async (t) => {
  const { api } = await demo(t);
  const { questionFor, belgradeToday, mentorQuestionText } = require('../daily');
  const today = belgradeToday();
  const q = questionFor(today);
  await api(mina, 'daily', { choice: q.answer });
  await api(mina, 'askMentor', { id: 1 }, 400);
  await api(mina, 'apply', { id: 1, answer: 'Plan', partner: 2 });
  await api(vuk, 'confirm', { id: 1 });
  await api(company, 'accept', { id: 1, mentorId: 1 });
  await api(mina, 'askMentor', { id: 1 }, 400);
  const report = await api(mentor);
  assert.deepEqual(
    report.dailyReport.map((row) => row.studentId),
    [1, 2],
  );
  assert.equal(report.dailyReport[0].recent[0].correct, true);
  assert.equal(report.dailyReport[0].recent[0].date, today);
  assert.equal(report.dailyReport[0].recent[0].prompt, q.prompt);
  assert.deepEqual(report.dailyReport[1].recent, []);
  assert.equal((await api('mentors-2')).dailyReport.length, 0);

  await api(mina, 'book', { id: 1, time: (await api(mina)).mentors[0].free[0] });
  await api(mentor, 'approve', { id: 1 });
  const asked = await api(mina, 'askMentor', { id: 1 });
  const expected = mentorQuestionText(q, today, q.answer);
  assert.equal(asked.rooms[0].messages.at(-1).text, expected);
  assert.equal((await api(mentor)).rooms[0].messages.at(-1).author, 'Mina');
  assert.ok(!expected.includes(q.explain));
  await api('students-3', 'askMentor', { id: 1 }, 400);
  await api(mina, 'askMentor', { id: 99 }, 400);
});
test('old database gains missing seed offers without losing saved work', async (t) => {
  const old = structuredClone(require('../seed'));
  old.schema = 1;
  old.offers = old.offers.filter((offer) => !offer.isDemo);
  old.companies = old.companies.filter((company) => !company.demo);
  old.offers[0] = { ...old.offers[0], title: 'Sacuvani naslov' };
  old.students[0].saved = [1];
  old.applications = [
    {
      id: 1,
      studentId: 1,
      partnerId: null,
      offerId: 1,
      answer: 'Plan',
      status: 'submitted',
      created: '2026-01-01T00:00:00.000Z',
    },
  ];
  const { api } = await demo(t, old);
  const view = await api(mina);
  assert.equal(view.offers.find((offer) => offer.id === 1).title, 'Sacuvani naslov');
  assert.deepEqual(view.saved, [1]);
  assert.equal(view.applications[0].answer, 'Plan');
  assert.ok(view.offers.some((offer) => offer.id === 1));
  const demoOffers = view.offers.filter((offer) => offer.isDemo);
  assert.ok(demoOffers.length >= 350 && demoOffers.length <= 400);
  for (const track of ['Data Science', 'Mašinsko učenje', 'AI inženjering', 'Softverski inženjering', 'Sajber bezbednost', 'Infrastruktura']) {
    assert.ok(demoOffers.some((offer) => offer.track === track));
  }
});
test('generated demo offers stay in range and cover every track', () => {
  const { generate, TRACKS } = require('../scripts/generate-offers');
  const file = require('../data/offers-demo.json');
  const seed = require('../seed');
  assert.deepEqual(generate(), file);
  assert.ok(file.offers.length >= 350 && file.offers.length <= 400);
  for (const track of TRACKS) {
    assert.ok(file.offers.some((offer) => offer.track === track && offer.isDemo === true));
  }
  assert.equal(seed.offers[0].title, 'Dizajn video-igara');
  assert.equal(seed.offers[0].companyId, 1);
  assert.equal(seed.offers[0].isDemo, undefined);
  assert.equal(seed.companies[0].name, 'Nordeus');
  assert.equal(seed.companies[1].name, 'Most Softver');
  assert.ok(seed.offers.filter((offer) => offer.isDemo).length === file.offers.length);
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
