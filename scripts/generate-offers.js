/**
 * Deterministic demo postings for Otkrij.
 * Run: node scripts/generate-offers.js
 * Writes data/offers-demo.json, which seed.js loads.
 * Companies are fictional. The handmade Nordeus and Most Softver offers stay in seed.js.
 */
const fs = require('node:fs');
const path = require('node:path');

const TRACKS = [
  'Data Science',
  'Mašinsko učenje',
  'AI inženjering',
  'Softverski inženjering',
  'Sajber bezbednost',
  'Infrastruktura',
];

const COUNTS = [63, 63, 63, 62, 62, 62];

const COMPANIES = [
  'Dunav Kod',
  'Sava Labs',
  'Petrovaradin Soft',
  'Fruška Analitika',
  'Tisa Cloud',
  'Morava Sistemi',
  'Avala Podaci',
  'Kalemegdan Digital',
  'Zemun Vektor',
  'Pančevo Mreže',
  'Sombor Sigurnost',
  'Subotica Stack',
  'Vršac Podaci',
  'Kikinda Dev',
  'Zrenjanin Cloud',
  'Čačak Inženjering',
  'Kraljevo Sistemi',
  'Užice Data',
  'Šabac Mreža',
  'Valjevo Kod',
  'Leskovac Soft',
  'Vranje Analitika',
  'Pirot Cloud',
  'Jagodina AI',
  'Smederevo Infra',
  'Požarevac Signal',
  'Loznica Labs',
  'Novi Talas',
  'Plavi Dunav',
  'Severni Vektor',
  'Južni Signal',
  'Istočni Port',
  'Zapadni Most',
  'Srednji Tok',
  'Lumen Studio',
  'Nimbus Sistemi',
];

const CITIES = ['Novi Sad', 'Beograd', 'Niš', 'Kragujevac', 'Daljinski'];
const LEVELS = ['srednja škola', 'početni', 'napredni'];
const KINDS = ['internship', 'workshop', 'event'];
const ARTS = ['game', 'web', 'qa'];

const SKILLS = {
  'Data Science': ['Python', 'pandas', 'SQL', 'vizuelizacija', 'statistika', 'Jupyter'],
  'Mašinsko učenje': ['Python', 'scikit-learn', 'modeli', 'podaci', 'ocene modela', 'notebook'],
  'AI inženjering': ['promptovi', 'API', 'Python', 'evaluacija', 'LLM', 'prototip'],
  'Softverski inženjering': ['JavaScript', 'Git', 'testovi', 'API', 'React', 'kod recenzija'],
  'Sajber bezbednost': ['mreže', 'logovi', 'lozinke', 'OWASP', 'Linux', 'prijava incidenata'],
  Infrastruktura: ['Linux', 'Docker', 'CI', 'cloud', 'nadzor', 'skripte'],
};

const ROLES = {
  'Data Science': ['analitičar podataka', 'data asistent', 'istraživač podataka'],
  'Mašinsko učenje': ['ML inženjer', 'ML asistent', 'praktikant za modele'],
  'AI inženjering': ['AI inženjer', 'AI asistent', 'graditelj prototipa'],
  'Softverski inženjering': ['softverski inženjer', 'junior programer', 'veb praktikant'],
  'Sajber bezbednost': ['analitičar bezbednosti', 'lovac na bagove', 'asistent za zaštitu'],
  Infrastruktura: ['DevOps praktikant', 'cloud asistent', 'SRE početnik'],
};

const CHALLENGES = {
  'Data Science': [
    'čišćenje školske tabele',
    'grafikon upisa po gradovima',
    'detekcija duplikata u anketi',
    'kratak izveštaj o ocenama',
  ],
  'Mašinsko učenje': [
    'detekcija anomalija u logovima',
    'sortiranje poruka na spam',
    'predviđanje broja prijava',
    'grupisanje sličnih zadataka',
  ],
  'AI inženjering': [
    'pomoćnik za domaći zadatak',
    'provera odgovora kviza',
    'sažimanje beleški sa časa',
    'čest bot za školski raspored',
  ],
  'Softverski inženjering': [
    'mala aplikacija za raspored',
    'API za prijavu na radionicu',
    'ispravka baga u formi',
    'stranica sa pristupačnim formama',
  ],
  'Sajber bezbednost': [
    'detekcija anomalija u logovima',
    'pregled slabe lozinke',
    'prijava lažnog mejla',
    'zatvaranje otvorenog porta u vežbi',
  ],
  Infrastruktura: [
    'podizanje vežbe u kontejneru',
    'jednostavan CI za školski repo',
    'nadzor da li sajt radi',
    'skripta za rezervnu kopiju',
  ],
};

const DURATIONS = [
  'Dve nedelje, posle škole',
  'Četiri subote, 10:00–13:00',
  'Jul, tri nedelje',
  'Jedan dan, 17:00–20:00',
  'Šest nedelja, daljinski',
  'Vikend radionica',
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function takeSkills(rng, track) {
  const pool = [...SKILLS[track]];
  const out = [];
  const count = 3;
  while (out.length < count && pool.length) {
    const index = Math.floor(rng() * pool.length);
    out.push(pool.splice(index, 1)[0]);
  }
  return out;
}

function titleFor(track, role, challenge, level, n) {
  const forms = [
    () => (level === 'srednja škola' ? `Junior ${role} – praksa za srednjoškolce` : `${level === 'napredni' ? 'Napredni' : 'Početni'} ${role}`),
    () => `Izazov: ${challenge}`,
    () => `Radionica · ${challenge}`,
    () => `Letnja praksa · ${role}`,
    () => `Projekat ${n}: ${challenge}`,
    () => `Otvoreni poziv · ${role}`,
  ];
  return forms[n % forms.length]();
}

function generate() {
  const rng = mulberry32(0x5a17c0de);
  const companies = COMPANIES.map((name, index) => ({
    id: index + 3,
    name,
    demo: true,
  }));
  const offers = [];
  let n = 0;
  TRACKS.forEach((track, trackIndex) => {
    for (let i = 0; i < COUNTS[trackIndex]; i += 1) {
      const company = companies[(n + trackIndex) % companies.length];
      const level = LEVELS[(n + i) % LEVELS.length];
      const kind = KINDS[(n + trackIndex) % KINDS.length];
      const city = CITIES[(n * 3 + i) % CITIES.length];
      const role = pick(rng, ROLES[track]);
      const challenge = CHALLENGES[track][i % CHALLENGES[track].length];
      const skills = takeSkills(rng, track);
      const month = 3 + ((n + i) % 9);
      const day = 5 + ((n * 2 + i) % 20);
      const selective = kind !== 'event' && (n + i) % 3 !== 0;
      const pairs = (n + i) % 2 === 0;
      offers.push({
        id: n + 4,
        companyId: company.id,
        title: titleFor(track, role, challenge, level, n + i),
        kind,
        topic: track,
        track,
        level,
        skills,
        location: city,
        schedule: DURATIONS[(n + i) % DURATIONS.length],
        deadline: `2027-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T16:00:00Z`,
        eligibility:
          level === 'srednja škola'
            ? 'Za učenike srednjih škola'
            : level === 'početni'
              ? 'Za početnike koji žele da uče'
              : 'Za učenike sa malo iskustva u kodu',
        benefit: selective ? 'Mentorstvo i kratak portfolio projekat' : 'Potvrda učešća i timski rad',
        description: `${company.name} zove na vežbu iz oblasti ${track.toLowerCase()}: ${challenge}. Radiš u malom timu, na izmišljenom primeru, i ostaje ti kratak zapis u portfoliju.`,
        capacity: 6 + ((n + i) % 8),
        pairs,
        selective,
        question: selective ? `Kako bi pristupio zadatku „${challenge}“ i kako bi proverio rezultat?` : '',
        art: ARTS[(n + trackIndex) % ARTS.length],
        isDemo: true,
      });
      n += 1;
    }
  });
  return { companies, offers };
}

function main() {
  const data = generate();
  const file = path.join(__dirname, '..', 'data', 'offers-demo.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
  const counts = Object.fromEntries(TRACKS.map((track) => [track, data.offers.filter((o) => o.track === track).length]));
  console.log(JSON.stringify({ total: data.offers.length, companies: data.companies.length, counts }));
}

module.exports = { generate, TRACKS };

if (require.main === module) main();
