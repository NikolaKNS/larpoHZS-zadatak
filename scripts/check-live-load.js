// Exercise a fresh loopback server with real accounts and simultaneous WebSocket subscribers.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { WebSocket } = require('ws');
const { createServer } = require('../server');

const users = Number(process.argv[2] ?? 101);
assert(Number.isSafeInteger(users) && users >= 2, 'Expected a company and at least one student');
const rounds = 20;

async function post(url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json();
  assert.equal(res.status, 200, data.error);
  return data;
}

async function nextView({ socket, me }, version, title) {
  const [frame] = await once(socket, 'message', { signal: AbortSignal.timeout(10000) });
  const data = JSON.parse(frame);
  assert.equal(data.me.key, me.key);
  assert.equal(data.version, version);
  if (title) assert.equal(data.competitions.at(-1).title, title);
}

async function run() {
  const dir = mkdtempSync(join(tmpdir(), 'korak-live-'));
  const server = createServer(join(dir, 'load.sqlite3'), { demo: false });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const host = '127.0.0.1:' + server.address().port;
    const api = 'http://' + host + '/api';
    const start = performance.now();
    const clients = await Promise.all(
      Array.from({ length: users }, (_, i) =>
        post(api + '/auth', {
          action: 'register',
          role: i === 0 ? 'companies' : 'students',
          name: 'Test ' + i,
          email: 'test' + i + '@example.org',
          password: randomBytes(16).toString('hex'),
        }),
      ),
    );
    assert.equal(new Set(clients.map((c) => c.me.key)).size, users);
    await Promise.all(
      clients.map((client) => {
        client.socket = new WebSocket('ws://' + host + '/api/live');
        client.socket.once('open', () => client.socket.send(client.token));
        return nextView(client, users);
      }),
    );
    const ready = performance.now();
    const [company] = clients;
    const latencies = [];
    const errors = [];
    let verifiedUpdates = 0;
    for (let i = 1; i <= rounds; i++) {
      const title = 'Test ' + i;
      const updates = clients.map((c) => nextView(c, users + i, title));
      const body = {
        action: 'contest',
        key: company.me.key,
        title,
        topic: 'Test',
        deadline: '2099-01-01',
        criteria: 'Test',
        reward: 'Test',
      };
      const sent = performance.now();
      const results = await Promise.allSettled(updates.concat(post(api, body, company.token)));
      latencies.push(performance.now() - sent);
      results.forEach((result, index) => {
        if (result.status === 'rejected') errors.push(result.reason);
        else if (index < users) verifiedUpdates++;
      });
      if (errors.length) break;
    }
    latencies.sort((a, b) => a - b);
    console.log({
      users,
      rounds: latencies.length,
      verifiedUpdates,
      errors: errors.length,
      setupMs: Math.round(ready - start),
      durationMs: Math.round(performance.now() - start),
      allClientsP95Ms: Math.round(latencies[Math.ceil(latencies.length * 0.95) - 1]),
      allClientsMaxMs: Math.round(latencies.at(-1)),
    });
    if (errors.length) throw errors[0];
  } finally {
    await new Promise((resolve) => server.close(resolve));
    rmSync(dir, { recursive: true, force: true });
  }
}

run().catch((error) => {
  console.error('Load check failed', error);
  process.exitCode = 1;
});
