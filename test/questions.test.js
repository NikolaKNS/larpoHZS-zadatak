const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {
  questions,
  belgradeToday,
  shiftDate,
  questionFor,
  sharesOf,
  progress,
  mentorQuestionText,
} = require('../daily');

const byId = (id) => questions.find((q) => q.id === id);
const chosen = (id) => {
  const q = byId(id);
  return q.options[q.answer];
};
function run(code, extra = '') {
  const logs = [];
  const sandbox = {
    console: { log: (...args) => logs.push(args.map(String).join(' ')) },
  };
  vm.runInNewContext(code + extra, sandbox);
  return { logs, sandbox };
}

test('question bank shape', () => {
  assert.ok(questions.length >= 20);
  const ids = new Set(questions.map((q) => q.id));
  assert.equal(ids.size, questions.length);
  const difficulties = new Set();
  const topics = new Set();
  for (const q of questions) {
    difficulties.add(q.difficulty);
    topics.add(q.topic);
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(q.answer >= 0 && q.answer < 4, q.id);
    assert.ok(q.prompt.length > 10, q.id);
    const sentences = q.explain.split(/(?<=[.!?])\s+/).filter(Boolean);
    assert.ok(sentences.length >= 1 && sentences.length <= 2, q.id + ': ' + q.explain);
    const text = mentorQuestionText(q, '2026-12-12', 0);
    assert.ok(text.length <= 1200, q.id);
    assert.ok(!text.includes(q.explain), q.id);
  }
  assert.deepEqual([...difficulties].sort(), ['Lako', 'Srednje', 'Teško']);
  assert.ok(topics.has('Igre'));
  assert.ok(topics.has('Testiranje'));
  assert.ok(topics.has('Veb'));
});

test('printed snippets match the marked option', () => {
  const printed = {
    q01: 'object',
    q02: '3',
    q03: 'false',
    q04: '6',
    q07: '4',
    q11: '42',
    q12: '6',
    q15: 'živ',
  };
  for (const [id, value] of Object.entries(printed)) {
    assert.deepEqual(run(byId(id).code).logs, [value], id);
    assert.match(chosen(id), new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(chosen('q11'), /^tekst/);
  assert.match(chosen('q15'), /dodeljuje/);
  assert.equal(chosen('q01'), '"object"');
});

test('off-by-one sum reads past the array', () => {
  const { sandbox } = run(byId('q08').code, '\n;globalThis.zbir = zbir;');
  assert.equal(Number.isNaN(sandbox.zbir), true);
  assert.match(chosen('q08'), /n\[3\]/);
});

test('nested loops are quadratic', () => {
  const { sandbox } = run(byId('q09').code, '\n;globalThis.got = [parovi(4), parovi(5)];');
  assert.deepEqual(Array.from(sandbox.got), [16, 25]);
  assert.equal(chosen('q09'), 'O(n²)');
});

test('halving a sorted range is logarithmic', () => {
  function steps(n) {
    let left = n;
    let count = 0;
    while (left > 1) {
      left = Math.floor(left / 2);
      count += 1;
    }
    return count;
  }
  assert.equal(steps(16), 4);
  assert.equal(steps(1024), 10);
  assert.equal(chosen('q10'), 'O(log n)');
});

test('set, queue and stack match the marked structure', () => {
  const names = new Set(['Ana', 'Ana', 'Bojan']);
  assert.equal(names.size, 2);
  assert.equal(names.has('Ana'), true);
  assert.equal(chosen('q05'), 'Skup (Set)');

  const queue = ['A', 'B', 'C'];
  assert.deepEqual([queue.shift(), queue.shift(), queue.shift()], ['A', 'B', 'C']);
  assert.equal(chosen('q06'), 'Red (queue)');

  const undo = ['nacrtaj', 'obriši'];
  assert.equal(undo.pop(), 'obriši');
  assert.equal(chosen('q13'), 'Stek');
});

test('discount boundaries and frame step', () => {
  const popust = (cena) => (cena < 0 ? 0 : cena * 0.9);
  assert.equal(popust(0), 0);
  assert.equal(popust(-1), 0);
  assert.notEqual(-1 * 0.9, 0);
  assert.match(chosen('q14'), /^Granice/);
  assert.equal(100 * 0.5, 50);
  assert.equal(chosen('q16'), '50');
});

test('naive fib grows exponentially and the search bug sticks', () => {
  let calls = 0;
  function fib(n) {
    calls += 1;
    if (n < 2) return n;
    return fib(n - 1) + fib(n - 2);
  }
  fib(10);
  const small = calls;
  calls = 0;
  fib(15);
  assert.ok(calls > small * 8);
  assert.equal(chosen('q17'), 'O(2ⁿ)');

  function search(a, x, fix, limit = 30) {
    let l = 0;
    let d = a.length - 1;
    let steps = 0;
    while (l <= d) {
      if (++steps > limit) return 'stuck';
      const m = Math.floor((l + d) / 2);
      if (a[m] === x) return m;
      if (a[m] < x) l = fix ? m + 1 : m;
      else d = fix ? m - 1 : m;
    }
    return -1;
  }
  assert.equal(search([1, 3, 5], 5, false), 'stuck');
  assert.equal(search([1, 3, 5], 4, false), 'stuck');
  assert.equal(search([1, 3, 5], 5, true), 2);
  assert.equal(search([1, 3, 5], 4, true), -1);
  assert.match(chosen('q18'), /zaglavi/);
});

test('shortest unweighted path is BFS, merge cost is n log n', () => {
  const adj = { 0: [1, 3], 1: [2], 2: [3], 3: [] };
  function bfs(start, goal) {
    const queue = [[start, 0]];
    const seen = new Set([start]);
    while (queue.length) {
      const [node, dist] = queue.shift();
      if (node === goal) return dist;
      for (const next of adj[node]) {
        if (seen.has(next)) continue;
        seen.add(next);
        queue.push([next, dist + 1]);
      }
    }
    return null;
  }
  function dfs(start, goal) {
    function walk(node, seen) {
      if (node === goal) return 0;
      for (const next of adj[node]) {
        if (seen.has(next)) continue;
        const dist = walk(next, new Set([...seen, next]));
        if (dist != null) return dist + 1;
      }
      return null;
    }
    return walk(start, new Set([start]));
  }
  assert.equal(bfs(0, 3), 1);
  assert.equal(dfs(0, 3), 3);
  assert.match(chosen('q20'), /BFS/);

  function mergeCost(n) {
    let cost = 0;
    for (let width = 1; width < n; width *= 2) cost += n;
    return cost;
  }
  assert.equal(mergeCost(8), 24);
  assert.equal(chosen('q21'), 'O(n log n)');
  assert.match(chosen('q19'), /uslov/);
  assert.equal(chosen('q22'), 'Regresioni test');
});

test('Belgrade date, daily pick and streak', () => {
  assert.match(belgradeToday(new Date('2026-12-12T12:00:00Z')), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(belgradeToday(new Date('2026-12-12T22:30:00Z')), '2026-12-12');
  assert.equal(belgradeToday(new Date('2026-12-12T23:30:00Z')), '2026-12-13');
  assert.equal(belgradeToday(new Date('2026-07-12T21:30:00Z')), '2026-07-12');
  assert.equal(belgradeToday(new Date('2026-07-12T22:30:00Z')), '2026-07-13');
  assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDate('2024-03-01', -1), '2024-02-29');

  const day = '2026-12-12';
  assert.equal(questionFor(day).id, questionFor(day).id);
  const ids = new Set(
    Array.from({ length: 366 }, (_, i) => questionFor(shiftDate('2026-01-01', i)).id),
  );
  assert.ok(ids.size >= 15);

  const today = '2026-12-12';
  const answers = [
    { studentId: 1, date: '2026-12-12', correct: true },
    { studentId: 1, date: '2026-12-11', correct: true },
    { studentId: 1, date: '2026-12-10', correct: true },
    { studentId: 2, date: '2026-12-11', correct: true },
    { studentId: 2, date: '2026-12-10', correct: false },
    { studentId: 3, date: '2026-12-10', correct: true },
    { studentId: 4, date: '2026-12-12', correct: false },
    { studentId: 4, date: '2026-12-11', correct: true },
  ];
  assert.deepEqual(progress(answers, 1, today), { streak: 3, correct: 3 });
  assert.deepEqual(progress(answers, 2, today), { streak: 1, correct: 1 });
  assert.deepEqual(progress(answers, 3, today), { streak: 0, correct: 1 });
  assert.deepEqual(progress(answers, 4, today), { streak: 0, correct: 1 });
  assert.deepEqual(progress(answers, 5, today), { streak: 0, correct: 0 });
  assert.deepEqual(sharesOf([1, 1, 0, 0]), [50, 50, 0, 0]);
  const third = sharesOf([1, 1, 1, 0]);
  assert.equal(third.reduce((sum, n) => sum + n, 0), 100);
  assert.deepEqual(third.slice().sort((a, b) => a - b), [0, 33, 33, 34]);
});
