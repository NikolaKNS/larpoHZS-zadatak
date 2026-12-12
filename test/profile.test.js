const test = require('node:test');
const assert = require('node:assert/strict');
const { openDatabase } = require('../database');
const { Invalid } = require('../model');

const profile = {
  action: 'profile',
  school: ' Gimnazija ',
  bio: 'Pravim igre.',
  tags: [' Godot ', 'godot', 'C#'],
  interests: ['Animacija'],
};
const project = {
  action: 'profileProject',
  title: 'Moja igra',
  body: 'Igra za dvoje',
  url: 'https://example.org/game',
};

async function setup(t) {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const key = 'students-1';
  const token = await db.authenticate({ action: 'demo', key });
  const change = (body) => db.change(token, { key, ...body });
  return { db, token, change };
}

test('only the owner sees student profile fields and personal projects', async (t) => {
  const { db, token, change } = await setup(t);
  assert.deepEqual(db.view(token).profile.interests, ['dizajn', 'igre']);
  change(project);
  change(profile);
  const { action, ...fields } = project;
  assert.deepEqual(db.view(token).profile, {
    school: 'Gimnazija',
    bio: profile.bio,
    tags: ['Godot', 'C#'],
    interests: profile.interests,
    projects: [{ id: 1, ...fields }],
  });
  for (const key of ['students-2', 'companies-1', 'mentors-1']) {
    const other = await db.authenticate({ action: 'demo', key });
    const state = db.view(other);
    assert.equal(JSON.stringify(state).includes(profile.bio), false);
    assert.equal(JSON.stringify(state).includes(project.title), false);
    assert.throws(() => db.change(other, { key, ...project, id: 1 }), Invalid);
    assert.throws(() => db.change(other, { key, action: 'removeProfileProject', id: 1 }), Invalid);
    if (key !== 'students-2') {
      assert.equal(state.profile, undefined);
      assert.throws(() => db.change(other, { key, ...profile }), Invalid);
      assert.throws(() => db.change(other, { key, ...project }), Invalid);
    }
  }
  const cleared = change({ action: 'profile', tags: [], interests: [], bio: '', school: '' });
  assert.deepEqual(cleared.profile.interests, []);
  assert.equal(cleared.profile.projects.length, 1);
});

test('editing or removing personal projects leaves portfolio ideas untouched', async (t) => {
  const { change } = await setup(t);
  const idea = change({ action: 'idea', title: 'Ideja', body: 'Test', question: 'Savet?' });
  const [{ id }] = change(project).profile.projects;
  const updated = change({ ...project, id, title: 'Nova igra', url: '' });
  assert.equal(updated.profile.projects[0].title, 'Nova igra');
  assert.equal(updated.profile.projects[0].url, '');
  const removed = change({ action: 'removeProfileProject', id });
  assert.deepEqual(removed.profile.projects, []);
  assert.deepEqual(removed.projects, idea.projects);
  const replacement = change({ action: 'profileProject', title: 'Drugi rad' });
  assert.notEqual(replacement.profile.projects[0].id, id);
  assert.throws(() => change({ ...project, id }), Invalid);
});

test('invalid profile updates, oversized fields and unsafe project URLs are rejected', async (t) => {
  const { db, token, change } = await setup(t);
  const before = change(profile);
  for (const invalid of [
    { ...profile, tags: 'Godot' },
    { ...profile, tags: ['a'.repeat(41)] },
    { ...profile, interests: Array(13).fill('Igre') },
    { ...profile, school: 'a'.repeat(121) },
    { ...profile, bio: 'a'.repeat(1201) },
    { ...project, title: ' ' },
    { ...project, url: 'javascript:alert(1)' },
    { ...project, url: 'https://me:pass@example.org/' },
    { ...project, url: '/relative' },
  ]) {
    assert.throws(() => change(invalid), Invalid);
  }
  assert.deepEqual(db.view(token).profile, before.profile);
  assert.equal(db.view(token).version, before.version);
});
