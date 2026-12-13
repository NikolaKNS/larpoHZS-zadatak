// Rehearse the HZS pitch on a fresh in-memory server with four independent tabs.
const { chromium } = require('playwright-core');
const { createServer } = require('../server');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const server = createServer(':memory:', { demo: false });
  const errors = [];
  context.on('weberror', (event) => errors.push(event.error().message));
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    const password = randomBytes(16).toString('hex');
    const button = (page, name) => page.getByRole('button', { name, exact: true });
    const click = (page, name) => button(page, name).click();
    const link = (page, name) =>
      page.getByRole('link', { name, exact: typeof name === 'string' }).click();
    const input = (page, name, value) => page.locator('[name=' + name + ']').fill(value);
    async function register(name, role, code) {
      const p = await context.newPage();
      p.setDefaultTimeout(10000);
      await p.goto(origin);
      await click(p, 'Registracija');
      await p.getByLabel('Uloga').selectOption(role);
      await input(p, 'name', name);
      if (code) await input(p, 'inviteCode', code);
      await input(p, 'email', name.replace(/ /g, '') + '@example.org');
      await input(p, 'password', password);
      await click(p, 'Napravi nalog');
      await p.locator('h1').waitFor();
      return p;
    }
    const iva = await register('Iva', 'students');
    const filip = await register('Filip', 'students');
    const studio = await register('Studio Kadar', 'companies');
    await link(studio, 'Pozovi mentora');
    await studio.getByText('Pozovi mentora').click();
    const code = await studio.getByLabel('Pozivni kod').inputValue();
    const tara = await register('Tara', 'mentors', code);
    for (const time of ['2099-01-11T09:00', '2099-01-11T10:00']) {
      await tara.getByLabel('Početak termina').fill(time);
      await click(tara, 'Dodaj termin');
      await tara.getByText(/Dodat termin/).waitFor();
    }
    await link(studio, 'Prilike');
    await link(studio, 'Nova prilika');
    const question =
      'Igrači su tri puta pogrešili. Ostalo je 30 sekundi. Kada biste im ponudili pomoć i kakvu?';
    for (const [key, value] of Object.entries({
      title: 'Poslednja vrata',
      topic: 'Dizajn igara',
      deadline: '2099-01-10T12:00',
      description:
        'Na vratima piše SAT, VRATA, MOST, PROZOR. Ekipa traži šifru od četiri cifre i svi gledaju isti ekran.',
      location: 'Beograd',
      schedule: '11. januar',
      capacity: '2',
      benefit: 'Razgovor sa mentorom',
      question,
    }))
      await input(studio, key, value);
    await studio.getByLabel('Vrsta').selectOption('workshop');
    await studio.getByLabel('Prijave u paru').check();
    await click(studio, 'Objavi');
    await link(studio, /Pregled i link za učenike/);
    const url = await studio.getByLabel('Link za učenike').inputValue();
    await link(studio, 'Prilike');
    await iva.goto(url);
    await link(filip, 'Moje prijave');
    const answer =
      'Posle treće greške ponudili bismo dva dugmeta, „Pokušaj ponovo“ i „Pokaži šifru“, da tim stigne do izlaza.';
    await iva.getByLabel(question).fill(answer);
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
    console.log('Presentation, four fresh accounts, two slots and workshop ready');
    await iva.getByLabel('Prijava u paru').selectOption({ label: 'Filip' });
    await iva.getByText(/Uz prijavu kompanija dobija kopiju/).waitFor();
    await click(iva, 'Pošalji poziv');
    await filip.getByText(answer).waitFor();
    await filip.getByText(/Uz prijavu kompanija dobija kopiju/).waitFor();
    assert.equal(await studio.getByText(answer).count(), 0);
    await click(filip, 'Potvrdi prijavu');
    await studio.getByText(answer).waitFor();
    await studio.getByText('Portfolio · Iva').waitFor();
    await studio.getByText('Portfolio · Filip').waitFor();
    await studio.getByLabel('Mentor').selectOption({ label: 'Tara' });
    await click(studio, 'Prihvati');
    await link(iva, 'Termin i razgovor');
    await click(iva, 'Predloži termin');
    await tara.getByText('Potvrdi termin', { exact: true }).waitFor();
    await link(tara, 'Termin i razgovor');
    await tara.getByText(question).waitFor();
    await tara.getByText(answer).waitFor();
    await click(tara, 'Potvrdi termin');
    await link(filip, 'Termin i razgovor');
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
    assert.deepEqual(errors, []);
    console.log('Live messages, revision, reason and Filip portfolio passed with no page errors');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
