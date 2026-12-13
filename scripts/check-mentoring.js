// Optional browser regression check. See README for Chromium setup.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const { openAs } = require('./browser-session');
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const dir = mkdtempSync(join(tmpdir(), 'korak-mentoring-'));
  const server = createServer(join(dir, 'data.sqlite3'));
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    async function login(key, path, width = 390) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      page.setDefaultTimeout(5000);
      await openAs(page, origin + path, key);
      await page.locator('main h1').waitFor();
      return page;
    }
    const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
    const [student, partner, company, mentor] = await Promise.all([
      login('students-1', '/apply/1'),
      login('students-2', '/applications'),
      login('companies-1', '/company', 1280),
      login('mentors-1', '/mentor', 1280),
    ]);
    await company
      .getByRole('article')
      .filter({ hasText: 'Dizajn prvog minuta igre' })
      .getByRole('link', { name: /Pregled i link/ })
      .click();
    assert.equal(await company.getByLabel('Link za učenike').inputValue(), origin + '/apply/1');
    await company.getByRole('link', { name: /Moje prilike/ }).click();

    await student.locator('[name=answer]').fill('Koš i saigrač zasvetle kad dodirneš loptu.');
    await student.getByLabel('Prijava u paru').selectOption({ label: 'Vuk' });
    await student.getByText(/Uz prijavu kompanija dobija kopiju/).waitFor();
    await click(student, 'Pošalji poziv');
    await partner.getByText(/Uz prijavu kompanija dobija kopiju/).waitFor();
    await click(partner, 'Potvrdi prijavu');
    await company.getByText(/Kako da početnik bez teksta/).waitFor();
    await company.getByText('Portfolio · Mina').waitFor();
    await company.getByText('Portfolio · Vuk').waitFor();
    await company.getByLabel('Mentor').selectOption({ label: 'Una' });
    await click(company, 'Prihvati');
    await student.getByRole('link', { name: 'Termin i razgovor' }).click();
    const greeting = 'Da li možemo sutra posle škole?';
    const composer = student.getByRole('textbox', { name: 'Poruka' });
    await composer.fill(greeting);
    await composer.press('Enter');
    await student.getByRole('log').getByText(greeting).waitFor();
    const unread = { name: 'Poruke · Nepročitano 1' };
    await mentor.getByRole('link', unread).waitFor();
    await partner.getByRole('link', unread).click();
    await partner.getByRole('link', { name: greeting }).click();
    await partner.getByRole('log').getByText(greeting).waitFor();
    await partner.getByRole('link', { name: 'Poruke', exact: true }).waitFor();
    await mentor.getByRole('link', unread).waitFor();
    assert.equal(await company.getByRole('link', { name: /Poruke/ }).count(), 0);

    const slots = student.getByRole('group', { name: 'Slobodni termini' });
    await slots.waitFor();
    const times = slots.getByRole('radio');
    const [first, next] = await times.evaluateAll((inputs) =>
      inputs.map((input) => input.getAttribute('aria-label')),
    );
    const nextTime = Date.parse(await times.nth(1).inputValue());
    assert.notEqual(first, next);
    await click(student, 'Predloži termin');
    await student.getByText(/Čeka se potvrda mentora/).waitFor();
    assert.equal(await slots.isVisible(), false);
    await mentor.getByText(first + ' · Čeka tvoju potvrdu').waitFor();
    await student.getByText('Predloži drugi termin').click();
    await click(student, 'Promeni predlog');
    await mentor.getByText(next + ' · Čeka tvoju potvrdu').waitFor();
    await click(mentor, 'Potvrdi termin');
    await student.getByText(next + ' · Potvrđeno').waitFor();
    const calendar = student.getByRole('link', { name: 'Dodaj u kalendar' });
    const [download] = await Promise.all([student.waitForEvent('download'), calendar.click()]);
    const event = readFileSync(await download.path(), 'utf8');
    const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.000/g, '');
    assert.match(download.suggestedFilename(), /\.ics$/);
    assert.ok(event.includes('DTSTART:' + stamp(nextTime)));
    assert.ok(event.includes('DTEND:' + stamp(nextTime + 30 * 60 * 1000)));
    await mentor.getByRole('link', { name: 'Termin i razgovor' }).click();
    await mentor.getByText(/^Tim ·/).waitFor();
    const names = await mentor.locator('strong.people .person').allTextContents();
    assert.deepEqual(names, ['Mina', 'Vuk']);
    await mentor.getByText('Portfolio · Mina').waitFor();
    await mentor.getByText('Portfolio · Vuk').waitFor();
    const question = 'Šta se desi ako igrač pogreši?';
    await mentor.getByLabel('Poruka').fill(question);
    await click(mentor, 'Pošalji');
    await student.getByText(question).waitFor();
    await partner.getByRole('log').getByText(question).waitFor();
    const revision = 'Igrač dobija vizuelni trag.';
    await student.getByLabel('Izmenjeno rešenje').fill(revision);
    await student.getByLabel('Zašto?').fill('Da samostalno otkrije pravilo.');
    await click(student, 'Sačuvaj u portfolio');
    await mentor.getByText(revision).waitFor();
    await student.getByText('Promeni termin', { exact: true }).click();
    student.once('dialog', (dialog) => dialog.accept());
    await click(student, 'Promeni predlog');
    await student.getByText(/Čeka se potvrda mentora/).waitFor();
    assert.equal(await calendar.count(), 0);
    await click(mentor, 'Potvrdi termin');
    await student.getByText(first + ' · Potvrđeno').waitFor();
    await student.getByRole('log').getByText(question).waitFor();
    await mentor.getByRole('link', { name: 'Moji termini' }).click();
    await mentor.getByRole('button', { name: /^\+ (Danas|Sutra)/ }).first().click();
    await mentor.getByText(/Dodat termin/).waitFor();
    await mentor.getByRole('link', { name: 'Termin i razgovor' }).click();
    await mentor.setViewportSize({ width: 320, height: 780 });
    await click(mentor, 'Završi sastanak');
    await click(mentor, 'Nazad');
    assert.equal(await mentor.locator('#comments').count(), 0);
    await click(mentor, 'Završi sastanak');
    await click(mentor, 'Potvrdi završetak');
    const cards = mentor.locator('#comments .idea-response');
    const mina = cards.filter({ hasText: 'Mina' });
    const vuk = cards.filter({ hasText: 'Vuk' });
    const draft = 'Vuk rado testira nove ideje.';
    await vuk.getByRole('textbox').fill(draft);
    await mina.getByRole('textbox').fill('Pomažu kratka pitanja.');
    await click(mina, 'Sačuvaj komentar');
    await mentor.getByText('Sačuvano 1 od 2').waitFor();
    assert.equal(await vuk.getByRole('textbox').inputValue(), draft);
    await click(vuk, 'Sačuvaj komentar');
    await mentor.getByText('Sačuvano 2 od 2').waitFor();
    await click(mina, 'Uredi komentar');
    const edited = 'Pomaže konkretan primer.';
    await mina.getByRole('textbox').fill(edited);
    await click(mina, 'Sačuvaj komentar');
    await mina.getByText(edited).waitFor();
    await mentor.reload();
    await mina.getByText(edited).waitFor();
    await vuk.getByText(draft).waitFor();
    assert.equal(await mentor.evaluate(() => document.documentElement.scrollWidth), 320);
    await student.reload();
    await student.getByText(revision).waitFor();
    assert.equal(await student.locator('#comments').count(), 0);
    await partner.goto(origin + '/profile');
    await partner.getByText(revision).waitFor();

    await student.goto(origin + '/ideas/new?competition=1');
    await student.getByText('Prvi minut igre').waitFor();
    await student.getByLabel('Naslov').fill('Moja igra');
    await company.goto(origin + '/ideas');
    company.once('dialog', (dialog) => dialog.accept());
    await click(company, 'Zatvori prijave');
    await student.getByRole('button', { name: 'Sačuvaj privatno' }).waitFor();
    assert.equal(await student.getByLabel('Naslov').inputValue(), 'Moja igra');
    await student.getByLabel('Problem i rešenje').fill('Početnik rešava zagonetku.');
    await student.getByLabel('Pitanje za kompaniju').fill('Kako da testiram uvod?');
    await click(student, 'Sačuvaj privatno');
    await student.getByRole('heading', { name: 'Moja igra' }).waitFor();
    await company.reload();
    await company.getByText('Još nema ideja.').waitFor();
    console.log('Application, mentoring and contest checks passed');
  } finally {
    await browser.close();
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
    rmSync(dir, { recursive: true, force: true });
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
