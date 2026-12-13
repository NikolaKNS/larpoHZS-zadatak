// Optional browser regression check. See README for Chromium setup.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const { openAs } = require('./browser-session');
const assert = require('node:assert/strict');
const { once } = require('node:events');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const server = createServer(':memory:');
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
    page.setDefaultTimeout(5000);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const menuItem = (name) => page.getByRole('menuitem', { name, exact: true });
    await page.goto(origin);
    assert.deepEqual(await page.locator('.auth-modes button').allTextContents(), [
      'Prijava',
      'Registracija',
    ]);
    assert.equal(await button('Prijava').getAttribute('aria-pressed'), 'true');
    const google = button('Nastavi sa Google');
    assert.equal(await google.getAttribute('type'), 'button');
    assert.equal(await google.getAttribute('aria-disabled'), 'true');
    const authRequests = [];
    page.on('request', (request) => {
      if (request.url() === origin + '/api/auth') authRequests.push(request.method());
    });
    await page.getByLabel('Imejl adresa').fill('unknown@example.org');
    await page.getByLabel('Lozinka').fill(require('node:crypto').randomUUID());
    await google.click({ force: true });
    assert.equal(page.url(), origin + '/');
    assert.deepEqual(authRequests, []);
    await button('Prijavi se').click();
    await page.getByText(/Pogrešna imejl adresa ili lozinka/).waitFor();
    assert.deepEqual(authRequests, ['POST']);
    await openAs(page, origin, 'students-1');
    await page.getByRole('navigation').waitFor();
    for (const width of [320, 390, 560, 561, 780, 781, 1024, 1366]) {
      await page.setViewportSize({ width, height: 780 });
      const fits = await page.locator('nav').evaluate(async (nav) => {
        await document.fonts.ready;
        return (
          nav.scrollWidth === nav.clientWidth &&
          [...nav.children].every((link) => link.scrollWidth <= link.clientWidth)
        );
      });
      assert.ok(fits, 'Navigation must fit at ' + width + 'px');
    }
    await button('Mina').click();
    await menuItem('Portfolio').click();
    await page.getByRole('heading', { name: 'Portfolio' }).waitFor();
    await button('Mina').click();
    await page.keyboard.press('Escape');
    assert.equal(await button('Mina').getAttribute('aria-expanded'), 'false');
    await button('Mina').click();
    await menuItem('Odjava').click();
    await page.setViewportSize({ width: 320, height: 568 });
    await openAs(page, origin + '/company', 'companies-2');
    await page.getByRole('heading', { name: 'Moje prilike' }).waitFor();
    assert.equal(page.url(), origin + '/company');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await button('Vega IT').click();
    assert.equal(await page.getByRole('menuitem').count(), 2);
    await menuItem('Odjava').click();
    await openAs(page, origin + '/mentor', 'mentors-1');
    await page.getByRole('heading', { name: 'Mentorstvo' }).waitFor();
    assert.equal(page.url(), origin + '/mentor');
    await page.goto(origin + '/mentoring/999');
    await page.getByRole('heading', { name: 'Stranica nije dostupna' }).waitFor();
    await page.locator('main a').click();
    await page.getByRole('heading', { name: 'Mentorstvo' }).waitFor();
    console.log('Login options, role navigation, keyboard menu and responsive navigation passed.');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
