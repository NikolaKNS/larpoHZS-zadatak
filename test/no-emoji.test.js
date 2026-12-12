const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const targets = [
  'client',
  'mobile/src',
  'data',
  'seed.js',
  'model.js',
  'daily.js',
  'server.js',
];

function bad(code) {
  if (code >= 0x1f000 && code <= 0x1faff) return true;
  if (code >= 0x2600 && code <= 0x27bf) return true;
  if (code >= 0x2b00 && code <= 0x2bff) return true;
  if (code >= 0x2190 && code <= 0x21ff) return true;
  if (code >= 0x2300 && code <= 0x23ff) return true;
  if (code === 0xfe0f) return true;
  return false;
}

function filesIn(target) {
  const full = path.join(root, target);
  const stat = fs.statSync(full);
  if (stat.isFile()) return [full];
  const out = [];
  for (const name of fs.readdirSync(full)) {
    if (name === 'node_modules') continue;
    const child = path.join(full, name);
    const info = fs.statSync(child);
    if (info.isDirectory()) out.push(...filesIn(path.relative(root, child)));
    else if (info.isFile() && !/\.(png|webp|jpg|jpeg|gif|ico)$/i.test(name)) out.push(child);
  }
  return out;
}

test('app sources have no emoji or pictographic icons', () => {
  const hits = [];
  for (const file of targets.flatMap(filesIn)) {
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split(/\n/);
    lines.forEach((line, index) => {
      for (const char of line) {
        const code = char.codePointAt(0);
        if (code > 0xffff) continue;
        if (bad(code)) hits.push(`${path.relative(root, file)}:${index + 1}: U+${code.toString(16).toUpperCase()}`);
      }
      for (const match of line.matchAll(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g)) {
        const code = match[0].codePointAt(0);
        if (bad(code)) hits.push(`${path.relative(root, file)}:${index + 1}: U+${code.toString(16).toUpperCase()}`);
      }
    });
  }
  assert.deepEqual(hits, []);
});
