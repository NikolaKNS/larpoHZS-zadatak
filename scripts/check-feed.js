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
  seed.offers[0].location = 'Niš';
  seed.rooms = [
    { id: 1, mentorId: 1, students: [1], title: 'Prototip', confirmed: true, messages: [] },
  ];
  const dir = mkdtempSync(join(tmpdir(), 'korak-feed-'));
  const file = join(dir, 'data.json');
  writeFileSync(file, JSON.stringify(seed));
  const server = createServer(join(dir, 'data.sqlite3'), { legacyFile: file });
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
    const origin = 'http://127.0.0.1:' + server.address().port;
    const button = (name) => page.getByRole('button', { name, exact: true });
    const card = (offer) => page.getByRole('article', { name: offer.title, exact: true });
    const [first, second] = seed.offers;
    await page.goto(origin);
    const email = page.getByLabel('Unesi email');
    await email.fill('mina@korak.dev');
    await email.press('Enter');
    await card(first).waitFor();
    await page.waitForSelector('.daily-card');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const info = button('Detalji prilike');
    assert.equal(await info.isVisible(), true);
    assert.ok((await page.locator('.deck').boundingBox()).height >= 360);
    await button('Filteri').click();
    await page.getByLabel('Oblast').selectOption(first.topic);
    await page.getByLabel('Lokacija').selectOption(first.location);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await button('Preskoči').click();
    await page.locator('.deck-empty').waitFor();
    await button('Vrati poslednju preskočenu').click();
    await card(first).waitFor();
    await button('Poništi').click();
    await button('Filteri').click();
    await info.click();
    const back = page.locator('#offer-details:not([inert])');
    await back.getByText(first.location, { exact: true }).waitFor();
    assert.equal(page.url(), origin + '/');
    assert.equal(await back.getByRole('link').getAttribute('href'), '/apply/1');
    await button('Vrati karticu').click();
    assert.equal(await info.getAttribute('aria-expanded'), 'false');
    await card(first).waitFor();
    await info.click();
    await button('Preskoči').click();
    await card(second).waitFor();
    assert.equal(await info.getAttribute('aria-expanded'), 'false');
    await button('Sačuvaj').click();
    await page.waitForSelector('#toast');
    await page.evaluate(() => window.scrollTo(0, 0));
    await button('Prakse').click();
    await card(second).waitFor();
    assert.deepEqual(await page.locator('.deck-kind').allTextContents(), Array(3).fill('Praksa'));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await info.click();
    await back.getByRole('link', { name: 'Prijavi se' }).click();
    await page.waitForURL(origin + '/apply/2');
    await page.goto(origin + '/saved');
    await card(second).waitFor();
    assert.equal(await page.locator('.offer').count(), 1);
    await page.goto(origin + '/');
    await page.locator('.daily-card').click();
    await page.locator('.daily-option').first().click();
    await button('Pošalji odgovor').click();
    await page.locator('.daily .is-right').waitFor();
    await page.reload();
    await page.locator('.daily .is-right').waitFor();
    assert.equal(await page.locator('.daily-option:disabled').count(), 4);
    await button('Pitaj mentora · Una · Prototip').click();
    await page.getByRole('link', { name: 'Otvori razgovor · Prototip' }).waitFor();
    assert.equal(await button('Pitaj mentora · Una · Prototip').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    console.log('Feed passed at ' + width + 'px');
  } finally {
    await page.close();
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
    await checkFeed(browser, 320, 568);
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
