// Optional browser regression check. See README for Chromium setup.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const assert = require('node:assert/strict');
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');

async function checkFeed(browser, width, height) {
  const seed = structuredClone(require('../seed'));
  seed.offers = Array.from({ length: 15 }, (_, i) => ({
    ...seed.offers[i % seed.offers.length],
    id: i + 1,
  }));
  const dir = mkdtempSync(join(tmpdir(), 'korak-feed-'));
  const file = join(dir, 'data.json');
  writeFileSync(file, JSON.stringify(seed));
  const server = createServer(file);
  const mobile = width < 780;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
  });
  page.setDefaultTimeout(5000);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.waitForSelector('.deck-card');
    await page.waitForSelector('.play-bar');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const first = await page.locator('.deck-card h2').last().textContent();
    await page.getByRole('button', { name: 'Preskoči' }).click();
    await page.waitForFunction((title) => {
      const nodes = [...document.querySelectorAll('.deck-card h2')];
      const top = nodes[nodes.length - 1];
      return top && top.textContent !== title;
    }, first);
    await page.getByRole('button', { name: 'Sačuvaj' }).click();
    await page.waitForSelector('#toast');
    await page.getByRole('button', { name: 'Pretraga' }).click();
    await page.getByRole('button', { name: 'Sve' }).click();
    await page.waitForTimeout(200);
    const titles = await page.locator('.deck-card h2').allTextContents();
    assert.ok(titles.length);
    await page.goto('http://127.0.0.1:' + server.address().port + '/saved');
    await page.waitForSelector('.offer');
    console.log('Feed passed at ' + width + 'px');
  } finally {
    await page.close();
    server.close();
    server.closeAllConnections();
    rmSync(dir, { recursive: true, force: true });
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await checkFeed(browser, 1366, 900);
    await checkFeed(browser, 390, 844);
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
