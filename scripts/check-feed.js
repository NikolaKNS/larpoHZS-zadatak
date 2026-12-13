// Optional browser regression check. See README for Chromium setup.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const { openAs } = require('./browser-session');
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
  seed.offers[0].description = (seed.offers[0].description + ' ').repeat(14);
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
    await openAs(page, origin, 'students-1');
    await card(first).waitFor();
    await page.waitForSelector('.daily-card');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const info = button('Detalji prilike');
    assert.equal(await info.isVisible(), true);
    const deck = await page.locator('.deck').boundingBox();
    assert.ok(deck.height >= Math.min(360, height - 90));
    assert.ok(Math.abs(deck.x + deck.width / 2 - width / 2) < 1);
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
    const back = page.locator('#offer-details');
    await back.getByText(first.location, { exact: true }).waitFor();
    assert.equal(await page.locator('.deck-card').count(), 1);
    assert.equal(await page.locator('.deck-front').getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('.deck-front').evaluate((el) => el.inert), true);
    await back.evaluate(async (details) => {
      await Promise.all(details.getAnimations().map((animation) => animation.finished));
    });
    assert.equal(page.url(), origin + '/');
    const site = back.getByRole('link', { name: 'Sajt kompanije' });
    assert.equal(await site.getAttribute('href'), seed.companies[0].website);
    const apply = back.getByRole('link', { name: 'Prijavi se' });
    assert.equal(await apply.getAttribute('href'), '/apply/1');
    const header = await page.locator('.top').boundingBox();
    const details = back.locator('.deck-details');
    const area = await details.boundingBox();
    const link = await apply.boundingBox();
    assert.ok(area.y >= header.y + header.height);
    assert.ok(area.y + area.height <= link.y + 1);
    assert.ok(link.y + link.height <= height);
    const actions = await page.locator('.deck-actions').boundingBox();
    assert.ok(actions.y + actions.height <= height);
    assert.ok(await details.evaluate((node) => node.scrollHeight > node.clientHeight));
    await details.evaluate((node) => (node.scrollTop = node.scrollHeight));
    const question = await back.getByText(first.question, { exact: true }).boundingBox();
    assert.ok(question.y >= area.y && question.y + question.height <= area.y + area.height + 1);
    assert.ok(Math.abs((await apply.boundingBox()).y - link.y) < 1);
    await button('Vrati karticu').click();
    assert.equal(await back.count(), 0);
    assert.equal(await page.locator('.deck-front').count(), 3);
    assert.equal(await info.getAttribute('aria-expanded'), 'false');
    await card(first).waitFor();
    await info.click();
    await back.waitFor();
    assert.equal(await details.evaluate((node) => node.scrollTop), 0);
    await page.keyboard.press('Escape');
    assert.ok(await info.evaluate((button) => button === document.activeElement));
    await page.keyboard.press('Enter');
    await back.waitFor();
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
    await checkFeed(browser, 844, 390);
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
