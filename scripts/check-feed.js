// Optional browser regression check. See README for Chromium setup.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const assert = require('node:assert/strict');
const { mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');

async function swipeLeft(page, mobile) {
  const deck = page.locator('.deck');
  await deck.scrollIntoViewIfNeeded();
  const box = await deck.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (mobile) {
    const session = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{ x, y }]);
    for (let step = 1; step <= 8; step++) await touch('touchMove', [{ x: x - step * 20, y }]);
    await touch('touchEnd', []);
    await session.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 160, y, { steps: 8 });
    await page.mouse.up();
  }
}

async function checkFeed(browser, width, height) {
  const seed = structuredClone(require('../seed'));
  seed.offers = Array.from({ length: 15 }, (_, i) => ({
    ...seed.offers[i % seed.offers.length],
    id: i + 1,
  }));
  const dir = mkdtempSync(join(tmpdir(), 'korak-feed-'));
  const file = join(dir, 'data.json');
  writeFileSync(file, JSON.stringify(seed));
  const server = createServer(join(dir, 'data.sqlite3'), { legacyFile: file });
  const mobile = width < 780;
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
  });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const card = (offer) => page.getByRole('article', { name: offer.title, exact: true });
    const [first, second] = seed.offers;
    await page.goto(origin + '/login');
    await button('Mina').click();
    await page.waitForURL(origin + '/');
    await card(first).waitFor();
    await page.waitForSelector('.daily-card');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    // Open an independent session on the saved list before changing the deck.
    const saved = await context.newPage();
    await saved.goto(origin + '/saved');
    await saved.getByRole('button', { name: 'Mina' }).click();
    await saved.waitForURL(origin + '/saved');
    const empty = saved.getByText('Još nema sačuvanih prilika');
    await empty.waitFor();
    await page.bringToFront();

    await swipeLeft(page, mobile);
    await card(second).waitFor();
    await button('Vrati poslednju preskočenu').click();
    await card(first).waitFor();
    await button('Sačuvaj').click();
    await page.waitForSelector('#toast');
    await card(second).waitFor();
    await saved.getByRole('article', { name: first.title }).waitFor();

    await button('Prakse').click();
    await button('Filteri').click();
    await page.getByLabel('Lokacija').selectOption(first.location);
    await page.getByText('Nema rezultata za ove filtere').waitFor();
    await page.getByLabel('Lokacija').selectOption(second.location);
    await card(second).waitFor();
    assert.deepEqual(await page.locator('.deck-kind').allTextContents(), Array(3).fill('Praksa'));
    await page.getByRole('link', { name: 'Prijavi se' }).click();
    await page.getByRole('heading', { name: second.title }).waitFor();
    await page.goBack();
    await card(second).waitFor();
    assert.equal(await button('Prakse').getAttribute('aria-pressed'), 'true');
    await page.locator('nav').getByRole('link', { name: 'Sačuvano' }).click();
    await card(first).waitFor();
    assert.equal(await page.locator('.offer').count(), 1);
    await button('Ukloni iz sačuvanih').click();
    await page.getByText('Još nema sačuvanih prilika').waitFor();
    await empty.waitFor();
    console.log('Feed passed at ' + width + 'px');
  } finally {
    await context.close();
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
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
