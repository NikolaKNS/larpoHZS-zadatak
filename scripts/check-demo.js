// Rehearse the live presentation with four independent tabs in one Chromium profile.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { chromium } = require('playwright-core');
const { createServer } = require('../server');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const server = createServer(':memory:');
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    context.setDefaultTimeout(7000);
    const errors = [];
    const button = (page, name) => page.getByRole('button', { name, exact: true });
    async function login(group, name, path) {
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(origin + path);
      await button(page.getByRole('group', { name: group }), name).click();
      await page.waitForURL(origin + path);
      await page.locator('.online').waitFor();
      assert.equal(await page.locator('.identity strong').textContent(), name);
      return page;
    }
    const [mina, vuk, company, mentor] = await Promise.all([
      login('Učenici', 'Mina', '/apply/1'),
      login('Učenici', 'Vuk', '/applications'),
      login('Kompanije', 'Nordeus', '/company'),
      login('Mentori', 'Una', '/mentor'),
    ]);
    await mina.fill('[name=answer]', 'Igra se uči kroz prvi zadatak.');
    await mina.selectOption('[name=partner]', '2');
    await button(mina, 'Pošalji poziv').click();
    await mina.waitForURL(origin + '/applications');
    await button(vuk, 'Potvrdi prijavu').waitFor();
    assert.equal(await company.locator('#app-1').count(), 0);
    await button(vuk, 'Potvrdi prijavu').click();
    await company.selectOption('[name=mentorId]', '1');
    await button(company, 'Prihvati').click();
    for (const page of [mina, vuk, mentor]) {
      await page.locator('a[href="/mentoring/1"]').last().click();
      await page.waitForURL(origin + '/mentoring/1');
      await page.locator('.online').waitFor();
    }
    await button(mina, 'Predloži termin').click();
    await button(mentor, 'Potvrdi termin').click();
    const draft = 'Prvo prikazujemo cilj.';
    await vuk.fill('[name=text]', draft);
    const question = 'Kako će početnik znati šta treba da uradi?';
    await mentor.fill('[name=text]', question);
    await button(mentor, 'Pošalji').click();
    await Promise.all([mina, vuk].map((page) => page.getByText(question).waitFor()));
    assert.equal(await vuk.inputValue('[name=text]'), draft);
    await button(vuk, 'Pošalji').click();
    await mentor.getByText(draft).waitFor();
    await vuk.fill('[name=revision]', 'Cilj je vidljiv od početka.');
    await vuk.fill('[name=reason]', 'Početnik zna šta treba da postigne.');
    await button(vuk, 'Sačuvaj u portfolio').click();
    await mina.getByText('Cilj je vidljiv od početka.').waitFor();
    await mentor.getByText('Cilj je vidljiv od početka.').waitFor();
    assert.deepEqual(errors, []);
    console.log('Four-tab mentoring demo passed');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
