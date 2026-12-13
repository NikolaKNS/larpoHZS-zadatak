// Full web flow on an isolated database, without demo credentials.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const server = createServer(':memory:', { demo: false });
  const errors = [];
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = 'http://127.0.0.1:' + server.address().port;
    const password = randomBytes(16).toString('hex');
    const button = (page, name) => page.getByRole('button', { name, exact: true });
    const click = (page, name) => button(page, name).click();
    const link = (page, name) => page.getByRole('link', { name }).click();
    async function register(name, role, code) {
      const p = await browser.newPage({ viewport: { width: 320, height: 700 } });
      p.setDefaultTimeout(7000);
      p.on('pageerror', (error) => errors.push(error.message));
      await p.goto(url);
      await click(p, 'Registracija');
      assert.equal(await button(p, 'Demo').count(), 0);
      await p.getByLabel('Uloga').selectOption(role);
      await p.locator('[name=name]').fill(name);
      if (code) await p.locator('[name=inviteCode]').fill(code);
      await p.locator('[name=email]').fill(name + '@example.org');
      await p.locator('[name=password]').fill(password);
      await click(p, 'Napravi nalog');
      await p.locator('h1').waitFor();
      return p;
    }
    const company = await register('Studio', 'companies');
    await link(company, 'Pozovi mentora');
    await company.getByText('Pozovi mentora').click();
    const code = await company.getByLabel('Pozivni kod').inputValue();
    const mentor = await register('Una', 'mentors', code);
    await company.getByText('Nema slobodnih mesta').waitFor();
    const [student, peer] = await Promise.all([
      register('Mina', 'students'),
      register('Vuk', 'students'),
    ]);
    await link(student, /Poslednja vrata, izazov/);
    const puzzle = (page) => page.locator('.door-words').first();
    await puzzle(student).waitFor();
    assert.deepEqual(await puzzle(student).locator('span').allTextContents(), [
      'SAT', 'VRATA', 'MOST', 'PROZOR',
    ]);
    await click(student, 'Pokušaj ponovo');
    const lockCode = student.getByLabel('Koja šifra otvara vrata?');
    await lockCode.fill('0000');
    await click(student, 'Proveri šifru');
    await student.getByText(/Vrata su još zaključana/).waitFor();
    await click(student, 'Daj mi trag');
    await student.getByText(/SAT = 3/).waitFor();
    assert.equal(await student.getByText(/3546/).count(), 0);
    await lockCode.fill('3546');
    await click(student, 'Proveri šifru');
    await student.getByText(/Vrata su otvorena/).waitFor();
    await click(student, 'Pokaži šifru');
    await student.getByText(/Svaka cifra je broj slova/).waitFor();
    assert.equal(await student.evaluate(() => document.documentElement.scrollWidth), 320);
    await student.getByLabel('Prvo dugme', { exact: true }).fill('Probaj opet');
    await student.getByLabel('Drugo dugme', { exact: true }).fill('Vidi trag');
    await student.locator('[name=prediction]').selectOption('first');
    await student.locator('[name=body]').fill('Novi igrači');
    await student.locator('[name=question]').fill('Kako da pomognem početnicima?');
    await student.getByLabel('Kome šalješ ideju').selectOption({ label: 'Studio' });
    await click(student, 'Sačuvaj i zatraži savet');
    await student.getByText('Ideja je sačuvana i poslata na savet.').waitFor();
    await student.getByText('Pozovi nekoga da isproba ekran').click();
    await student.getByLabel('Ko će isprobati ekran').selectOption({ index: 1 });
    await click(student, 'Pošalji poziv za probu');
    await link(peer, 'Isprobaj ekran');
    await puzzle(peer).waitFor();
    await click(peer, 'Vidi trag');
    await peer.getByText(/Tvoj izbor/).waitFor();
    await peer.reload();
    await peer.getByLabel('Zašto baš to dugme').fill('Treba mi pomoć.');
    assert.equal(await peer.getByText(/Očekivani izbor/).count(), 0);
    await click(peer, 'Pošalji utisak');
    await peer.getByText('Očekivani izbor · Probaj opet').waitFor();
    await student.getByText(/Treba mi pomoć/).waitFor();
    await link(company, 'Ideje');
    await puzzle(company).waitFor();
    await company.locator('[name=feedback]').fill('Uprosti početak.');
    await click(company, 'Pošalji savet');
    await company.getByText('Uprosti početak.').waitFor();
    await mentor.getByLabel('Početak termina').fill('2099-01-10T15:00');
    await click(mentor, 'Dodaj termin');
    await mentor.getByText(/Dodat termin/).waitFor();
    await company.locator('[name=mentorId]').selectOption({ index: 1 });
    await click(company, 'Dodeli mentora');
    await link(student, 'Termin i razgovor');
    await student.getByLabel('Slobodni termini').waitFor();
    await mentor.getByLabel('Početak termina').fill('2099-01-11T15:00');
    await click(mentor, 'Dodaj termin');
    await mentor.getByRole('button', { name: 'Ukloni' }).first().click();
    await student.getByText(/Izabrani termin više nije dostupan/).waitFor();
    assert.ok(await button(student, 'Predloži termin').isDisabled());
    await student.getByLabel('Slobodni termini').selectOption({ index: 1 });
    await click(student, 'Predloži termin');
    await mentor.getByText('Potvrdi termin', { exact: true }).waitFor();
    await link(mentor, 'Termin i razgovor');
    await mentor.getByText('Kako da pomognem početnicima?').waitFor();
    await puzzle(mentor).waitFor();
    await mentor.getByText(/Treba mi pomoć/).waitFor();
    await click(mentor, 'Potvrdi termin');
    await student.getByLabel('Poruka').fill('Šta dalje?');
    await click(student, 'Pošalji');
    await link(mentor, 'Mentorstvo');
    await mentor.getByText('Čeka odgovor').waitFor();
    await link(mentor, 'Termin i razgovor');
    await mentor.getByLabel('Poruka').fill('Kako izgleda jasniji trag?');
    await click(mentor, 'Pošalji');
    await student.getByText('Kako izgleda jasniji trag?').waitFor();
    await student.getByLabel('Izmenjeno drugo dugme').fill('Pokaži mi kako');
    await student.locator('[name=reason]').fill('Pratim utisak igrača.');
    await click(student, 'Sačuvaj u portfolio');
    await link(mentor, 'Mentorstvo');
    await mentor.getByText('Nova izmena').waitFor();
    assert.equal(await mentor.getByText('Čeka odgovor').count(), 0);
    await link(mentor, 'Termin i razgovor');
    await click(mentor, 'Označi izmenu kao pregledanu');
    await click(student, 'Mina');
    await student.getByRole('menuitem', { name: 'Portfolio' }).click();
    await student.getByText('Pokaži mi kako').waitFor();
    assert.equal(await student.locator('.door-words').count(), 2);
    for (const p of [student, mentor, peer, company]) {
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
    }
    await click(student, 'Mina');
    await student.getByRole('menuitem', { name: 'Odjava' }).click();
    await student.locator('[name=email]').fill('Mina@example.org');
    await student.locator('[name=password]').fill(password);
    await click(student, 'Prijavi se');
    await click(student, 'Mina');
    await student.getByRole('menuitem', { name: 'Portfolio' }).click();
    await student.getByText('Pokaži mi kako').waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'Password accounts, peer feedback, late assignment, inbox and revised design passed.',
    );
  } finally {
    await browser.close();
    server.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
