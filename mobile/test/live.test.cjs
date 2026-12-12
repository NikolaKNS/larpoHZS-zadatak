const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('../../server');
const { request, subscribe, Unauthorized } = require('../src/api.ts');

test('mobile reconnects with the same session and stops on logout', { timeout: 15000 }, async (t) => {
  const server = createServer(':memory:');
  let connection;
  server.on('upgrade', (_, socket) => { connection = socket; });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const { demoAccounts } = await request(base, '/api/auth');
  const { key } = demoAccounts.find((person) => person.role === 'students');
  const login = () => request(base, '/api/auth', undefined, { action: 'demo', key });
  const mobile = await login();
  const other = await login();
  const initial = Promise.withResolvers();
  const lost = Promise.withResolvers();
  const saved = Promise.withResolvers();
  const expired = Promise.withResolvers();
  const stop = subscribe(
    base,
    mobile.token,
    (view) => {
      initial.resolve(view);
      if (view.saved.includes(1)) saved.resolve(view);
    },
    expired.resolve,
    (offline) => { if (offline) lost.resolve(); },
  );
  t.after(stop);
  assert.equal((await initial.promise).me.key, key);
  connection.destroy();
  await lost.promise;
  const updated = await request(base, '/api', other.token, { action: 'save', key, id: 1 });
  assert.equal((await saved.promise).version, updated.version);
  await request(base, '/api/auth', mobile.token, { action: 'logout' });
  await expired.promise;
  await assert.rejects(request(base, '/api', mobile.token), Unauthorized);
  assert.deepEqual((await request(base, '/api', other.token)).saved, [1]);
});
