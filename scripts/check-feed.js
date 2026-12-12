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
    await page.waitForSelector('.offer');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const cards = page.locator('.offer');
    assert.ok((await cards.count()) < seed.offers.length);

    if (mobile) {
      const session = await page.context().newCDPSession(page);
      for (let i = 0; i < 9; i++) {
        await session.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: 140, y: 360 - i * 28 }],
        });
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.wheel(0, 650);
    }
    await page.waitForFunction(() => window.scrollY > 60);
    await page.waitForSelector('#offer-4');
    assert.equal(await page.locator('.bookmark [aria-pressed=true]').count(), 0);
    await cards.nth(3).getByRole('button', { name: 'Sačuvaj' }).click();
    await page.waitForSelector('.bookmark [aria-pressed=true]');
    const apply = page.locator('a[href="/apply/4"]');
    // Playwright may scroll a partly visible link before clicking it.
    await apply.evaluate((link) => {
      link.addEventListener('click', () => sessionStorage.setItem('beforeApply', window.scrollY));
    });
    await apply.click();
    await page.waitForSelector('textarea');
    await page.goBack();
    await page.waitForSelector('#offer-4');
    const y = await page.evaluate(() => Number(sessionStorage.getItem('beforeApply')));
    assert.ok(y > 0);
    await page.waitForFunction((before) => Math.abs(window.scrollY - before) < 2, y);

    for (let n = await cards.count(); n < seed.offers.length; n = await cards.count()) {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForFunction((count) => document.querySelectorAll('.offer').length > count, n);
    }
    assert.deepEqual(
      await cards.locator('h2').evaluateAll((nodes) => nodes.map((node) => node.id)),
      seed.offers.map((offer) => 'offer-' + offer.id),
    );
    await page.click('.feed-end a');
    await page.click('text=Prakse');
    assert.equal(await page.locator('.offer:not([data-kind=internship])').count(), 0);
    await page.click('.feed-title button');
    await page.selectOption('#filters label:last-of-type select', 'Beograd');
    await page.click('text=Obriši filtere');
    await page.waitForSelector('#offer-1');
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
