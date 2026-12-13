// Optional live profile regression check. See README for Chromium setup.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const { openAs } = require('./browser-session');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const server = createServer(':memory:');
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const context = await browser.newContext();
    context.setDefaultTimeout(8000);
    const url = 'http://127.0.0.1:' + server.address().port + '/profile';
    async function login(key) {
      const page = await context.newPage();
      await openAs(page, url, key);
      await page.getByText('Uredi profil').waitFor();
      return page;
    }
    const page = await login('students-1');
    const mirror = await login('students-1');
    const other = await login('students-2');
    const click = (name) => page.getByRole('button', { name, exact: true }).click();
    async function checkInvalid(label, value, submit, message) {
      const input = page.getByLabel(label);
      await input.fill(value);
      await click(submit);
      assert.equal(await input.evaluate((el) => document.activeElement === el), true);
      assert.match(await input.evaluate((el) => el.validationMessage), message);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.cover-art input[type=file]').setInputFiles('client/static/qa.webp');
    await mirror.locator('.cover-art img').waitFor();
    assert.ok((await mirror.locator('.cover-art img').getAttribute('src')).length <= 24000);
    await click('Podrazumevana');
    await mirror.locator('.cover-art img').waitFor({ state: 'detached' });
    await click('Uredi profil');
    await page.getByLabel('Škola').fill('Gimnazija');
    await page.getByLabel('O meni').fill('Pravim igre.');
    await checkInvalid('Tagovi', 'A'.repeat(41), 'Sačuvaj profil', /40 znakova/);
    await checkInvalid('Tagovi', Array(13).fill('A').join(','), 'Sačuvaj profil', /12 stavki/);
    await page.getByLabel('Tagovi').fill('Figma, React');
    await page.getByLabel('Interesovanja').fill('Animacija, muzika');
    await click('Sačuvaj profil');
    await mirror.getByText('Pravim igre.').waitFor();
    await click('Dodaj projekat');
    await checkInvalid('Naziv projekta', '   ', 'Sačuvaj projekat', /naziv projekta/);
    await page.getByLabel('Naziv projekta').fill('Igra za dvoje');
    await page.getByLabel('Opis projekta').fill('Prototip');
    await checkInvalid('Link do projekta', 'ftp://example.org', 'Sačuvaj projekat', /https/);
    await page.getByLabel('Link do projekta').fill('https://example.org/game');
    await click('Sačuvaj projekat');
    await mirror.getByText('Igra za dvoje').waitFor();
    await page.reload();
    await page.getByText('Igra za dvoje').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    for (const text of ['Gimnazija', 'Pravim igre.', 'Figma', 'Animacija', 'Prototip']) {
      assert.ok(await page.getByText(text, { exact: true }).isVisible());
      assert.equal(await other.getByText(text, { exact: true }).count(), 0);
    }
    assert.equal(await page.getByText('Otvori projekat').getAttribute('href'), 'https://example.org/game');
    await page.setViewportSize({ width: 320, height: 680 });
    await click('Uredi');
    await page.getByLabel('Naziv projekta').fill('Odbačena izmena');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await click('Otkaži');
    await page.getByText('Igra za dvoje').waitFor();
    await click('Uredi');
    await page.getByLabel('Naziv projekta').fill('Nova igra');
    await click('Sačuvaj projekat');
    await mirror.getByText('Nova igra').waitFor();
    page.once('dialog', (dialog) => dialog.accept());
    await click('Ukloni');
    await mirror.getByText('Nova igra').waitFor({ state: 'detached' });
    await page.setViewportSize({ width: 390, height: 844 });
    await click('Mina');
    await page.getByRole('menuitem', { name: 'Odjava' }).click();
    await page.getByLabel('Imejl adresa').waitFor();
    await mirror.reload();
    await mirror.getByText('Pravim igre.').waitFor();
    console.log('Live student profiles, project editing, isolation and logout passed.');
  } finally {
    await browser.close();
    server.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
