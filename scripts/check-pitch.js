// Rehearse the HZS pitch on a fresh in-memory server with five independent tabs.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { preparePitch, acceptTeam, click, link } = require('./prepare-pitch');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

async function run() {
  const backup = process.argv.includes('--backup');
  const live = backup || process.argv.includes('--live');
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    headless: !live,
  });
  const context = await browser.newContext({
    viewport: live ? null : { width: 1366, height: 768 },
    colorScheme: 'light',
  });
  const server = createServer(':memory:', { demo: false });
  const errors = [];
  context.on('weberror', (event) => errors.push(event.error().message));
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    const prepared = await preparePitch(context, origin);
    const { iva, filip, studio, tara, nina, question, answer } = prepared;
    if (live) {
      if (backup) await acceptTeam(prepared);
      console.log(backup ? 'Rezerva spremna za 03:20.' : 'Demonstracija spremna za 02:10.');
      console.log('1 Iva · 2 Filip · 3 Studio Kadar · 4 Tara · 5 Nina. Ostavite terminal otvoren.');
      await once(browser, 'disconnected');
      return;
    }
    const deck = await context.newPage();
    deck.setDefaultTimeout(7000);
    await deck.goto(pathToFileURL(resolve(__dirname, '../MENTRO-PITCH.html')).href);
    const [notes] = await Promise.all([deck.waitForEvent('popup'), deck.keyboard.press('n')]);
    notes.setDefaultTimeout(7000);
    await notes.locator('#start').click();
    const slide = deck.locator('section:visible');
    await slide.getByRole('heading', { name: 'Mentro', exact: true }).waitFor();
    await slide.getByText(/Srednjoškolci i studenti/).waitFor();
    await deck.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    await slide.getByText('Kompanija zadaje problem').waitFor();
    await slide.getByText('Učenik ili student predlaže projekat').waitFor();
    await deck.keyboard.press('ArrowRight');
    await notes.getByText(/Demonstracija uživo/).waitFor();
    assert.equal(
      await deck.locator('section:visible h2').textContent(),
      'Još jedan pokušaj ili šifra?',
    );
    assert.equal(
      await deck
        .locator('section:visible .puzzle span')
        .allTextContents()
        .then((words) => words.map((word) => word.length).join('')),
      '3546',
    );
    console.log('Presentation, five fresh accounts, three slots and workshop ready');
    await acceptTeam(prepared);
    await link(iva, 'Termin i razgovor');
    await iva.getByRole('radio').nth(1).check();
    await click(iva, 'Predloži termin');
    await tara.getByText('Potvrdi termin', { exact: true }).waitFor();
    await click(tara, 'Čeka me · 1');
    await link(tara, 'Termin i razgovor');
    await tara.getByText(question).waitFor();
    await tara.getByText(answer).waitFor();
    await click(tara, 'Potvrdi termin');
    await iva.getByRole('link', { name: 'Dodaj u kalendar' }).waitFor();
    await link(filip, 'Poruke');
    await link(filip, /Započni razgovor/);
    console.log('Pair consent, company and mentor review, scheduling passed');
    const message = 'Ako ja zatražim šifru, videće je i Iva. Šta ako ona želi još jedan pokušaj?';
    await filip.getByLabel('Poruka').fill(message);
    await click(filip, 'Pošalji');
    await tara.getByText(message).waitFor();
    const reply = 'Šta želite da igrači sami otkriju?';
    await tara.getByLabel('Poruka').fill(reply);
    await click(tara, 'Pošalji');
    await iva.getByText(reply).waitFor();
    const revision =
      'Predlažemo dugme „Daj mi trag“. Tek kad oba igrača potvrde da žele pomoć, na ekranu se pojavi SAT = 3.';
    const reason =
      'Tako niko ne može da pokvari drugom pokušaj. Zajedno otkrivaju pravilo i preostale tri cifre.';
    await iva.getByLabel('Izmenjeno rešenje').fill(revision);
    await iva.getByLabel('Zašto?').fill(reason);
    await click(iva, 'Sačuvaj u portfolio');
    await filip.getByText(revision).waitFor();
    await tara.getByText(revision).waitFor();
    await click(tara, 'Završi sastanak');
    await click(tara, 'Potvrdi završetak');
    const ivaComment = 'Iva najbolje napreduje uz kratka pitanja.';
    const filipComment = 'Filip proverava kako odluka utiče na tim.';
    for (const [student, text] of [['Iva', ivaComment], ['Filip', filipComment]]) {
      const card = tara.locator('#comments .idea-response').filter({ hasText: student });
      await card.getByRole('textbox').fill(text);
      await click(card, 'Sačuvaj komentar');
      await card.getByText(text).waitFor();
    }
    await tara.getByText('Sačuvano 2 od 2').waitFor();
    await link(studio, 'Ideje');
    await studio.getByLabel('Mentor').selectOption({ label: 'Nina' });
    await click(studio, 'Dodeli mentora');
    await link(nina, 'Komentari prethodnih mentora');
    await nina.getByText(ivaComment).waitFor();
    await nina.getByText('Trag bez zvuka').waitFor();
    assert.equal(await nina.getByText(filipComment).count(), 0);
    for (const page of [iva, filip, studio]) {
      assert.equal(await page.getByText(ivaComment).count(), 0);
      assert.equal(await page.getByText(filipComment).count(), 0);
    }
    console.log('Completed workshop and student-specific handoff passed');
    await click(filip, 'Filip');
    await filip.getByRole('menuitem', { name: 'Portfolio' }).click();
    await filip.getByText(answer).waitFor();
    await filip.getByText(revision).waitFor();
    await filip.getByText(reason).waitFor();
    await tara.getByText(revision).waitFor();
    assert.equal(await studio.getByText(reply).count(), 0);
    for (let i = 5; i <= 12; i++) {
      await deck.keyboard.press('ArrowRight');
      assert.equal(await notes.locator('#page').textContent(), i + ' / 12');
      await notes.locator('article h2').first().waitFor();
      if (i === 5) {
        await slide.getByText(reply, { exact: false }).waitFor();
        await slide.getByText('SAT = 3').waitFor();
      } else if (i === 6) {
        await slide.getByText(/Sledećoj mentorki ostavlja savet/).waitFor();
      } else if (i === 7) {
        await slide.getByText('Pitanje dana', { exact: true }).waitFor();
        await slide.getByText(/Pitaj mentora/).waitFor();
      } else if (i === 8) {
        await slide.getByText(/ApacheBench.*360\.000 zahteva bez greške/).waitFor();
        assert.equal(await slide.locator('.test strong').textContent(), '1.000');
        await slide.getByText(/WebSocket.*1\.000 povezanih naloga/).waitFor();
        await notes.getByText(/ApacheBench koristi jedan nalog po ulozi/).waitFor();
      } else if (i === 9) {
        await slide.getByText(/sponzorisale radionice.*besplatno/).waitFor();
      } else if (i === 11) {
        await slide.getByText('Tim Larpo', { exact: true }).waitFor();
        assert.deepEqual(await slide.getByRole('listitem').allTextContents(), [
          'Nikola Kolarović',
          'Miloš Vuksan',
          'Nikola Gnjatović',
        ]);
      } else if (i === 12) {
        await slide.getByText(/Jedna škola i dve kompanije/).waitFor();
      }
    }
    await deck.locator('section:visible').getByText('Poslednja vrata').waitFor();
    await notes.getByText('Pitanja žirija posle desetog minuta').click();
    await notes.getByRole('heading', { name: /selekcije za Hakaton/ }).waitFor();
    await notes.getByRole('heading', { name: /studenti fakulteta/ }).waitFor();
    await notes.getByRole('heading', { name: 'Ko vidi komentar o učeniku?' }).waitFor();
    assert.deepEqual(errors, []);
    console.log('Live messages, revision, reason and Filip portfolio passed with no page errors');
  } finally {
    if (browser.isConnected()) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
