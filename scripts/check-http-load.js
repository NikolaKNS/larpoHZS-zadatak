// Run ApacheBench against a disposable loopback instance, one workload at a time.
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { once } = require('node:events');
const { mkdtempDisposableSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { promisify } = require('node:util');
const { createServer } = require('../server');

async function workload(base, key) {
  const headers = {};
  const args = [];
  if (key) {
    const auth = await fetch(base + '/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'demo', key }),
    });
    assert.equal(auth.status, 200);
    headers.Authorization = 'Bearer ' + (await auth.json()).token;
    args.push('-H', 'Authorization: ' + headers.Authorization);
  }
  const url = base + (key ? '/api' : '/');
  const probe = await fetch(url, { headers });
  assert.equal(probe.status, 200);
  const body = await probe.text();
  if (key) {
    const data = JSON.parse(body);
    assert.equal(data.me.key, key);
    assert.equal(!!data.profile, key === 'students-1');
    assert(data.offers.length);
  } else assert.match(body, /<title>Mentro<\/title>/);

  return async (concurrency, requests) => {
    const { stdout } = await promisify(execFile)('ab', [
      '-q', '-c', String(concurrency), '-n', String(requests), ...args, url,
    ]).catch((error) => {
      // Never print the command line containing the temporary token.
      throw Error('ApacheBench failed: ' + error.code);
    });
    assert.equal(Number(stdout.match(/Complete requests:\s+(\d+)/)[1]), requests);
    assert.equal(Number(stdout.match(/Document Length:\s+(\d+)/)[1]), Buffer.byteLength(body));
    assert.match(stdout, /Failed requests:\s+0\b/);
    assert.doesNotMatch(stdout, /(?:Non-2xx responses|Write errors):\s+[1-9]/);
    return stdout;
  };
}

async function run() {
  using dir = mkdtempDisposableSync(join(tmpdir(), 'mentro-ab-'));
  const server = createServer(join(dir.path, 'test.sqlite3'));
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    for (const concurrency of [200, 300, 500, 1000]) {
      for (const key of [null, 'students-1', 'companies-1']) {
        console.log(key || 'HTML', concurrency);
        const measure = await workload(base, key);
        await measure(concurrency, 1000);
        for (let round = 1; round <= 3; round++) {
          console.log('Round', round);
          console.log(await measure(concurrency, 10000));
        }
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
