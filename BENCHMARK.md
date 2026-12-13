# Mentro local load checks

## Concurrency tests, 13 December 2026

ApacheBench completed **360,000 measured GETs with zero failures and zero non-2xx responses**. All four levels passed on every workload. **1,000** was the highest concurrency tested. **500** was the highest tested level where the API returned 95% of responses in under 200 ms in every round. At 1,000, API throughput fell and the slowest student request took 4.55 seconds.

### HTTP reads

Each level ran separately against the homepage HTML, student API and company API without keep-alive. Each workload had 1,000 warm-up requests followed by three rounds of 10,000 measured requests. The table shows the range of round p95 times and the highest API p99 across both roles and all three rounds. These are total times including connection setup.

| Concurrent requests | HTML p95 | Student API p95 | Company API p95 | Worst API p99 | Failed / measured |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 200 | 11–36 ms | 75–81 ms | 69–70 ms | 89 ms | 0 / 90,000 |
| 300 | 16–18 ms | 112–116 ms | 101–102 ms | 134 ms | 0 / 90,000 |
| 500 | 29–30 ms | 182–189 ms | 167–187 ms | 204 ms | 0 / 90,000 |
| 1,000 | 58–60 ms | 1,209–1,224 ms | 333–1,213 ms | 4,550 ms | 0 / 90,000 |

Median throughput across the three rounds fell from 2,752 to 2,023 requests/s for students and from 3,067 to 2,113 for companies between 500 and 1,000. Each API workload reused one demo session. The tests exclude login, writes, browser rendering and external network delays. These short local runs do not establish a production user limit.

### Live updates with distinct accounts

In a separate WebSocket test, one company posted 20 competitions in sequence. Every connected account, including the company, received all 20 updates. The script checked each account key, version and title. Timings cover the interval from sending a post until both the HTTP response and the last account's update arrived.

| Connected accounts | Verified updates | Errors | Broadcast p95 | Slowest broadcast |
| ---: | ---: | ---: | ---: | ---: |
| 200 | 4,000 / 4,000 | 0 | 123 ms | 136 ms |
| 300 | 6,000 / 6,000 | 0 | 185 ms | 205 ms |
| 500 | 10,000 / 10,000 | 0 | 350 ms | 356 ms |
| 1,000 | 20,000 / 20,000 | 0 | 1,188 ms | 1,206 ms |

### Reproduce the concurrency tests

The tests used the application at `284fe0d` on Linux x86_64, Ryzen 7 PRO 8840HS, Node.js 24.22.3 and ApacheBench 2.3. Install the [project dependencies](README.md) and `ab`, then run these commands from the repository root. Each script starts a loopback server with a temporary SQLite database.

```bash
node scripts/check-http-load.js
for users in 200 300 500 1000; do node scripts/check-live-load.js "$users"; done
```

The HTTP script checks the HTML title or signed-in role, profile visibility and offers before each workload. It compares the response size with the probe and checks completion, failures, write errors and HTTP status counts. Use disposable accounts because `ab -H` sends the header as a process argument. The WebSocket script takes the total number of accounts, including the company. It defaults to 101.

## Earlier baseline at 20 connections

On 13 December 2026, ApacheBench completed **6,000 measured GETs with zero failures and zero non-2xx responses**. Each run used 20 concurrent connections, 100 warm-up requests and 2,000 measured requests without keep-alive. The runs were sequential. Each API run reused one signed-in demo account.

| GET | Body (bytes) | Requests/s | Median | p95 | p99 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` HTML only | 3,937 | 11,436.61 | 2 ms | 3 ms | 4 ms |
| `/api` student | 34,082 | 2,479.94 | 8 ms | 10 ms | 10 ms |
| `/api` company | 32,746 | 2,693.77 | 7 ms | 10 ms | 13 ms |

ApacheBench flagged a difference between mean and median processing and waiting times for the 175 ms HTML run. Treat that row as approximate. These short loopback tests exclude rendering, login, writes and network delays. They do not establish production capacity.

After the portfolio visibility fix, a second run completed another 6,000 measured GETs with zero failures or non-2xx responses. The HTML, student and company p95 times were 3 ms, 9 ms and 8 ms respectively. ApacheBench flagged timing variability for the HTML and student runs. The fresh profiles had no applications, so these measurements cannot establish the performance cost of filtering a populated portfolio.

### Live updates with 101 accounts

In a separate run, one company posted 20 competitions in sequence with 100 students and the company connected by WebSocket. The test verified the account key, version and competition title for **2,020 of 2,020 updates, with zero errors**. The time from sending a post until both the HTTP response and all 101 updates arrived was 62 ms at p95 and 68 ms at most. This measures competition broadcasts only.

The repeat after the fix verified all 2,020 updates again with zero errors, a p95 of 62 ms and a maximum of 63 ms.

### Reproduce the baseline

Tested at `99525ad` on Linux x86_64, Ryzen 7 PRO 8840HS, Node.js 24.22.3 and ApacheBench 2.3. With the [project dependencies](README.md) and `ab` installed, run from the repository root. Both checks use fresh temporary SQLite files on loopback. The HTTP probe checks the page title or account and profile visibility before each run. ApacheBench then checks response lengths and reports HTTP errors. Use disposable demo sessions only because `ab -H` passes headers as process arguments.

```bash
node --input-type=module <<'NODE'
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempDisposableSync } from 'node:fs';
import { promisify } from 'node:util';
import { createServer } from './server.js';

using dir = mkdtempDisposableSync('/tmp/mentro-ab-');
const server = createServer(dir.path + '/test.sqlite3');
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const key of [null, 'students-1', 'companies-1']) {
    const headers = {};
    const args = [];
    if (key) {
      const auth = await fetch(base + '/api/auth', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'demo', key }),
      });
      assert.equal(auth.status, 200);
      headers.Authorization = 'Bearer ' + (await auth.json()).token;
      args.push('-H', 'Authorization: ' + headers.Authorization);
    }
    const url = base + (key ? '/api' : '/');
    const probe = await fetch(url, { headers });
    assert.equal(probe.status, 200);
    if (key) {
      const data = await probe.json();
      assert.equal(data.me.key, key);
      assert.equal(!!data.profile, key === 'students-1');
      assert(data.offers.length);
    } else assert.match(await probe.text(), /<title>Mentro<\/title>/);

    console.log(key || 'HTML');
    for (const n of [100, 2000]) {
      const { stdout } = await promisify(execFile)('ab',
        ['-q', '-c', '20', '-n', String(n), ...args, url]
      ).catch(() => { throw Error('ab failed'); });
      assert.equal(Number(stdout.match(/Complete requests:\s+(\d+)/)[1]), n);
      assert.match(stdout, /Failed requests:\s+0\b/);
      assert.doesNotMatch(stdout, /Non-2xx responses:\s+[1-9]/);
      if (n === 2000) console.log(stdout);
    }
  }
} finally {
  await new Promise(resolve => server.close(resolve));
}
NODE

node scripts/check-live-load.js
```
