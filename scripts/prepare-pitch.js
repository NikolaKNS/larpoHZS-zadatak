// Prepare the five website sessions used by the pitch and its regression test.
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const button = (page, name) => page.getByRole('button', { name, exact: true });
const click = (page, name) => button(page, name).click();
const link = (page, name) =>
  page.getByRole('link', { name, exact: typeof name === 'string' }).click();

async function preparePitch(context, origin) {
  const password = randomBytes(16).toString('hex');
  const input = (page, name, value) => page.locator('[name=' + name + ']').fill(value);
  async function register(name, role, code) {
    const p = await context.newPage();
    p.setDefaultTimeout(20000);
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
  const nina = await register('Nina', 'mentors', code);
  // Use dates relative to the run, in the same local time zone as the browser.
  const today = new Date();
  const day = (offset) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12);
  const localDate = (offset) => day(offset).toLocaleDateString('sv-SE');
  for (const [page, hour] of [[tara, '15:00'], [tara, '16:00'], [nina, '17:00']]) {
    const time = localDate(7) + 'T' + hour;
    await page.getByLabel('Početak termina').fill(time);
    await click(page, 'Dodaj termin');
    await page.getByText(/Dodat termin/).waitFor();
  }
  // Leave Iva's separate project unassigned until Tara has completed the workshop.
  await link(iva, 'Ideje');
  await link(iva, 'Nova ideja');
  await input(iva, 'title', 'Trag bez zvuka');
  await input(iva, 'body', 'Svetlo treperi u ritmu zvučnog traga.');
  await input(iva, 'question', 'Kako da proverim da li se trag vidi?');
  await iva.getByLabel('Pošalji na savet').selectOption({ label: 'Studio Kadar' });
  await click(iva, 'Sačuvaj ideju');
  await iva.getByText('Trag bez zvuka').waitFor();
  await link(studio, 'Ideje');
  await input(studio, 'feedback', 'Isprobaj igru sa isključenim zvukom.');
  await click(studio, 'Pošalji savet');
  await studio.getByRole('button', { name: 'Dodeli mentora' }).waitFor();
  await link(studio, 'Prilike');
  await link(studio, 'Nova prilika');
  const question =
    'Igrači su tri puta pogrešili. Ostalo je 30 sekundi. Kada biste im ponudili pomoć i kakvu?';
  for (const [key, value] of Object.entries({
    title: 'Poslednja vrata',
    topic: 'Dizajn igara',
    deadline: localDate(6) + 'T12:00',
    description:
      'Na vratima piše SAT, VRATA, MOST, PROZOR. Ekipa traži šifru od četiri cifre i svi gledaju isti ekran.',
    location: 'Beograd',
    schedule: day(7).toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long' }),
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
  await tara.goto(origin + '/mentor');
  await nina.goto(origin + '/mentor');
  await iva.goto(url);
  await link(filip, 'Moje prijave');
  const answer =
    'Posle treće greške ponudili bismo dva dugmeta, „Pokušaj ponovo“ i „Pokaži šifru“, da tim stigne do izlaza.';
  await iva.getByLabel(question).fill(answer);

  await iva.evaluate(() => window.scrollTo(0, 0));
  await filip.getByText('Još nema prijava.', { exact: false }).waitFor();
  await tara.getByText('Moji termini · Slobodno 2').waitFor();
  await nina.getByText('Moji termini · Slobodno 1').waitFor();
  await studio.getByRole('heading', { name: 'Pristigle prijave' }).waitFor();
  await iva.bringToFront();
  return { iva, filip, studio, tara, nina, question, answer };
}

async function acceptTeam({ iva, filip, studio, answer }) {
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
  await iva.getByText('Prihvaćeno', { exact: true }).waitFor();
  await filip.getByText('Prihvaćeno', { exact: true }).waitFor();
  await iva.bringToFront();
}

module.exports = { preparePitch, acceptTeam, click, link };
