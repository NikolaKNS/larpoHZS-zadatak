// Original multiple-choice questions for "Pitanje dana".
// The correct index is `answer`. Keep snippets short enough for a mentor message.
const questions = [
  {
    id: 'q01',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'Šta ispisuje ovaj kod?',
    code: "console.log(typeof null);",
    options: ['"object"', '"null"', '"undefined"', '"number"'],
    answer: 0,
    explain:
      'U JavaScriptu typeof null vraća "object". To je stara greška u jeziku: null znači da nema vrednosti, ali nije objekat.',
  },
  {
    id: 'q02',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'Šta ispisuje ovaj kod?',
    code: 'const a = [1, 2];\na.push(3);\nconsole.log(a.length);',
    options: ['2', '3', '4', 'undefined'],
    answer: 1,
    explain:
      'push dodaje 3 na kraj niza. Niz je imao dva elementa, pa je dužina posle dodavanja 3.',
  },
  {
    id: 'q03',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'Šta ispisuje ovaj kod?',
    code: "console.log(1 === '1');",
    options: ['true', 'false', '1', 'NaN'],
    answer: 1,
    explain:
      'Tri znaka jednakosti porede i vrednost i tip. Broj 1 i tekst "1" nisu isti tip, zato je rezultat false.',
  },
  {
    id: 'q04',
    topic: 'Algoritmi',
    difficulty: 'Lako',
    prompt: 'Šta ispisuje ovaj kod?',
    code: 'let s = 0;\nfor (let i = 1; i <= 3; i++) s += i;\nconsole.log(s);',
    options: ['3', '4', '6', '0'],
    answer: 2,
    explain: 'Petlja sabira 1, zatim 2, zatim 3. Zbir prva tri prirodna broja je 6.',
  },
  {
    id: 'q05',
    topic: 'Strukture',
    difficulty: 'Lako',
    prompt:
      'Treba da pamtiš imena bez duplikata i brzo proveriš da li ime već postoji. Šta najbolje odgovara?',
    options: ['Niz u koji smeš duplikate', 'Skup (Set)', 'Red (queue)', 'Stek (stack)'],
    answer: 1,
    explain:
      'Skup čuva svaku vrednost samo jednom, a provera pripadnosti je brza. Red i stek rešavaju redosled, ne jedinstvenost.',
  },
  {
    id: 'q06',
    topic: 'Igre',
    difficulty: 'Lako',
    prompt: 'Igrač redom pritisne A, pa B, pa C. Akcije treba obraditi istim redom. Koja struktura to radi?',
    options: ['Stek', 'Red (queue)', 'Skup (Set)', 'Prioritetni red po abecedi'],
    answer: 1,
    explain:
      'Red uzima prvo ono što je prvo stiglo, pa A izađe pre B i C. Stek bi prvo uzeo poslednje pritisnuto dugme, C.',
  },
  {
    id: 'q07',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'Šta ispisuje ovaj kod?',
    code: 'const b = [1, 2, 3].map((x) => x * 2);\nconsole.log(b[1]);',
    options: ['1', '2', '4', '6'],
    answer: 2,
    explain:
      'map pravi novi niz [2, 4, 6] i ne menja polazni. Indeks 1 je drugi element, a to je 4.',
  },
  {
    id: 'q08',
    topic: 'Veb',
    difficulty: 'Srednje',
    prompt: 'Gde je bag u ovom kodu?',
    code: 'const n = [10, 20, 30];\nlet zbir = 0;\nfor (let i = 0; i <= n.length; i++) zbir += n[i];',
    options: [
      'Petlja ide i do n.length, pa čita n[3] koje ne postoji',
      'Niz ne sme da sadrži brojeve',
      'zbir mora da bude tekst',
      'length za ovaj niz uvek vraća 0',
    ],
    answer: 0,
    explain:
      'Indeksi su 0, 1 i 2, a uslov i <= n.length jednom uzme i = 3. n[3] je undefined, zbir postane NaN, a treba i < n.length.',
  },
  {
    id: 'q09',
    topic: 'Algoritmi',
    difficulty: 'Srednje',
    prompt: 'Kolika je vremenska složenost u odnosu na n?',
    code: 'function parovi(n) {\n  let c = 0;\n  for (let i = 0; i < n; i++)\n    for (let j = 0; j < n; j++) c++;\n  return c;\n}',
    options: ['O(1)', 'O(n)', 'O(n²)', 'O(log n)'],
    answer: 2,
    explain:
      'Spoljašnja petlja se vrti n puta, a unutrašnja takođe n puta. Telo se izvrši n puta n, što je O(n²).',
  },
  {
    id: 'q10',
    topic: 'Algoritmi',
    difficulty: 'Srednje',
    prompt:
      'Binarni pretraživač svaki put odbaci polovinu sortiranog niza. Kolika mu je vremenska složenost?',
    options: ['O(n²)', 'O(n)', 'O(log n)', 'O(1)'],
    answer: 2,
    explain:
      'Od n elemenata do jednog treba oko log₂ n prepolavljanja. Zato je pretraga logaritamska, a ne linearna.',
  },
  {
    id: 'q11',
    topic: 'Veb',
    difficulty: 'Srednje',
    prompt: 'Šta ispisuje ovaj kod?',
    code: "console.log(2 + 2 + '2');",
    options: ['tekst "42"', 'broj 6', 'tekst "222"', 'tekst "22"'],
    answer: 0,
    explain:
      'Prvo se saberu brojevi 2 + 2 i dobije se 4. Zatim se broj 4 spoji sa tekstom "2", pa ispis bude tekst "42", ne broj 6.',
  },
  {
    id: 'q12',
    topic: 'Algoritmi',
    difficulty: 'Srednje',
    prompt: 'Šta ispisuje ovaj kod?',
    code: 'function fakt(n) {\n  if (n === 0) return 1;\n  return n * fakt(n - 1);\n}\nconsole.log(fakt(3));',
    options: ['3', '1', '6', '0'],
    answer: 2,
    explain:
      'fakt(3) = 3 × fakt(2) = 3 × 2 × fakt(1) = 3 × 2 × 1 × fakt(0). fakt(0) vraća 1, pa je rezultat 6.',
  },
  {
    id: 'q13',
    topic: 'Igre',
    difficulty: 'Srednje',
    prompt: 'Dugme Poništi u editoru nivoa treba da vrati poslednju akciju, pa onu pre nje. Koja struktura?',
    options: ['Red', 'Stek', 'Mapa sortirana po abecedi', 'Graf'],
    answer: 1,
    explain:
      'Stek radi po pravilu poslednji unutra, prvi napolje. Poslednja akcija se prva poništi, isto kao Undo.',
  },
  {
    id: 'q14',
    topic: 'Testiranje',
    difficulty: 'Srednje',
    prompt:
      'Funkcija popust(cena) vraća 0 ako je cena negativna, inače cenu umanjenu za 10%. Koji test prvi hvata opasnu granicu?',
    options: [
      'Samo srećan put: cena 100',
      'Granice: cena 0 i cena -1',
      'Provera da li fajl postoji na disku',
      'Test bez ijedne provere, koji uvek prođe',
    ],
    answer: 1,
    explain:
      'Vrednosti 0 i -1 sede tačno na prelazu iz dozvoljene u nedozvoljenu cenu. Srećan put to ne vidi, a test bez provere ne može da padne.',
  },
  {
    id: 'q15',
    topic: 'Igre',
    difficulty: 'Srednje',
    prompt: 'Šta ispisuje ovaj kod i zašto je to bag?',
    code: "let zivot = 0;\nif (zivot = 1) console.log('živ');\nelse console.log('gotovo');",
    options: [
      'gotovo, jer je život bio 0',
      'živ, jer jedan znak = dodeljuje 1 umesto poređenja',
      'ništa, kod se ne izvršava',
      'gotovo, jer je 0 jednako 1',
    ],
    answer: 1,
    explain:
      'Jedan znak jednakosti dodeljuje vrednost, pa zivot postane 1 i ispisuje se "živ" iako je igrač bio na nuli. Za poređenje treba ===.',
  },
  {
    id: 'q16',
    topic: 'Igre',
    difficulty: 'Srednje',
    prompt:
      'Lik treba da pređe 100 piksela u sekundi. U ovom frejmu prošlo je 0,5 sekundi. Za koliko piksela ga pomeriš?',
    options: ['100', '50', '0,5', '200'],
    answer: 1,
    explain:
      'Pomeraj je brzina puta vreme frejma: 100 × 0,5 = 50 piksela. Tako brzina ostaje ista i kad se broj frejmova promeni.',
  },
  {
    id: 'q17',
    topic: 'Algoritmi',
    difficulty: 'Teško',
    prompt: 'Kolika je vremenska složenost ako se rezultati ne pamte?',
    code: 'function fib(n) {\n  if (n < 2) return n;\n  return fib(n - 1) + fib(n - 2);\n}',
    options: ['O(n)', 'O(log n)', 'O(2ⁿ)', 'O(1)'],
    answer: 2,
    explain:
      'Svaki poziv pravi dva nova, a isti n se računa iznova, pa broj poziva raste eksponencijalno i u nastavi se piše O(2ⁿ). Sa pamćenjem rezultata bilo bi O(n).',
  },
  {
    id: 'q18',
    topic: 'Algoritmi',
    difficulty: 'Teško',
    prompt: 'Koji je bag? Niz a je sortiran rastuće.',
    code: 'function trazi(a, x) {\n  let l = 0, d = a.length - 1;\n  while (l <= d) {\n    const m = Math.floor((l + d) / 2);\n    if (a[m] === x) return m;\n    if (a[m] < x) l = m;\n    else d = m;\n  }\n  return -1;\n}',
    options: [
      'Formula za sredinu m je pogrešna',
      'Granica ostaje na m, pa se interval ne smanjuje i petlja može da se zaglavi',
      'while mora da bude l < 0',
      'Funkcija ne sme da vrati -1',
    ],
    answer: 1,
    explain:
      'Kad a[m] nije tražena vrednost, l ili d treba da postane m + 1 ili m - 1. Ovde ostaje m, interval se ne sužava i petlja može da se vrti bez kraja.',
  },
  {
    id: 'q19',
    topic: 'Testiranje',
    difficulty: 'Teško',
    prompt:
      'Test ponekad padne samo na sporom računaru jer čeka tačno 10 ms da se animacija završi. Kako da bude pouzdan?',
    options: [
      'Skratiti čekanje na 1 ms',
      'Čekati uslov da je animacija gotova, a ne fiksno vreme',
      'Obrisati proveru da test uvek prođe',
      'Pokretati test samo na najbržem računaru',
    ],
    answer: 1,
    explain:
      'Fiksno vreme zavisi od mašine, zato je test nestabilan. Čekanje na stvarni uslov daje isti zaključak i na sporom i na brzom računaru.',
  },
  {
    id: 'q20',
    topic: 'Igre',
    difficulty: 'Teško',
    prompt:
      'Na mreži bez dijagonala svaki korak košta isto. Treba ti najkraći put od igrača do izlaza. Šta koristiš?',
    options: [
      'Dubinsko pretraživanje, jer uvek nađe najkraći put',
      'Širinsko pretraživanje (BFS)',
      'Nasumičnog suseda dok se nešto ne desi',
      'Sortiranje polja po abecedi',
    ],
    answer: 1,
    explain:
      'Kad svaka grana ima istu cenu, BFS obilazi krug po krug i prvi put kad stigne do izlaza put je najkraći. DFS može prvo da nađe duži obilazak.',
  },
  {
    id: 'q21',
    topic: 'Algoritmi',
    difficulty: 'Teško',
    prompt: 'Sortiranje spajanjem deli niz na pola, sortira delove i spaja ih. Kolika je složenost?',
    options: ['uvek O(n²)', 'O(n log n)', 'O(n)', 'O(1)'],
    answer: 1,
    explain:
      'Deljenje ide kroz log n nivoa, a na svakom nivou se pregleda n elemenata dok se nizovi spajaju. Zato je ukupno O(n log n).',
  },
  {
    id: 'q22',
    topic: 'Testiranje',
    difficulty: 'Srednje',
    prompt:
      'Posle izmene „dodaj u korpu” stari test za praznu korpu počne da pada. Kako se zove ta provera?',
    options: [
      'Regresioni test',
      'Test da li je operativni sistem instaliran',
      'Biranje boje dugmeta',
      'Test napajanja monitora',
    ],
    answer: 0,
    explain:
      'Regresioni test proverava da nova izmena nije pokvarila ponašanje koje je ranije radilo. Pad starog testa za praznu korpu upravo to javlja.',
  },
];

// Opening weekend of the demo: 12 Dec is the assignment bug, 13 Dec the binary-search bug.
function swapQuestions(a, b) {
  const i = questions.findIndex((q) => q.id === a);
  const j = questions.findIndex((q) => q.id === b);
  [questions[i], questions[j]] = [questions[j], questions[i]];
}
swapQuestions('q14', 'q15');
swapQuestions('q13', 'q18');

const belgradeDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Belgrade',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
function belgradeToday(now = new Date()) {
  return belgradeDate.format(now);
}

function shiftDate(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function questionFor(date) {
  let hash = 2166136261;
  for (let i = 0; i < date.length; i++) {
    hash ^= date.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return questions[(hash >>> 0) % questions.length];
}

function sharesOf(counts) {
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (!total) return counts.map(() => 0);
  const exact = counts.map((n) => (n * 100) / total);
  const base = exact.map((n) => Math.floor(n));
  let left = 100 - base.reduce((sum, n) => sum + n, 0);
  const order = exact
    .map((n, i) => ({ i, frac: n - base[i] }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < left; k++) base[order[k].i] += 1;
  return base;
}

function progress(answers, studentId, today) {
  const byDate = new Map();
  for (const entry of answers) {
    if (entry.studentId === studentId && entry.date <= today) byDate.set(entry.date, entry);
  }
  const correct = [...byDate.values()].filter((entry) => entry.correct).length;
  const todayAnswer = byDate.get(today);
  if (todayAnswer && !todayAnswer.correct) return { streak: 0, correct };
  let cursor = todayAnswer ? today : shiftDate(today, -1);
  let streak = 0;
  while (byDate.get(cursor)?.correct) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
    if (streak > 4000) break;
  }
  return { streak, correct };
}

function dailyView(db, studentId) {
  const date = belgradeToday();
  const mine = db.dailyAnswers.find((entry) => entry.studentId === studentId && entry.date === date);
  const picked =
    (mine && questions.find((item) => item.id === mine.questionId)) || questionFor(date);
  const question = {
    id: picked.id,
    prompt: picked.prompt,
    code: picked.code || '',
    options: picked.options,
    difficulty: picked.difficulty,
    topic: picked.topic,
  };
  let distribution = null;
  if (mine) {
    question.answer = picked.answer;
    question.explain = picked.explain;
    const counts = [0, 0, 0, 0];
    for (const entry of db.dailyAnswers) {
      if (entry.date === date && entry.questionId === picked.id && entry.choice >= 0 && entry.choice < 4)
        counts[entry.choice] += 1;
    }
    const share = sharesOf(counts);
    distribution = counts.map((count, i) => ({ count, share: share[i] }));
  }
  return {
    date,
    question,
    mine: mine ? { choice: mine.choice, correct: mine.correct } : null,
    distribution,
    ...progress(db.dailyAnswers, studentId, date),
  };
}

function mentorDaily(db, mentorId) {
  const ids = [];
  for (const room of db.rooms) {
    if (room.mentorId !== mentorId) continue;
    for (const studentId of room.students) if (!ids.includes(studentId)) ids.push(studentId);
  }
  const today = belgradeToday();
  const window = new Set(Array.from({ length: 7 }, (_, i) => shiftDate(today, -i)));
  return ids.map((studentId) => ({
    studentId,
    recent: db.dailyAnswers
      .filter((entry) => entry.studentId === studentId && window.has(entry.date) && !entry.demo)
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .map((entry) => ({
        date: entry.date,
        correct: entry.correct,
        prompt: questions.find((item) => item.id === entry.questionId)?.prompt || '',
      })),
  }));
}

function mentorQuestionText(q, date, choice) {
  const letters = ['A', 'B', 'C', 'D'];
  return [
    `Pitanje dana (${date}): ${q.prompt}`,
    q.code || '',
    ...q.options.map((option, i) => `${letters[i]}) ${option}`),
    choice == null ? 'Još nemam odgovor.' : `Moj odgovor: ${letters[choice]}`,
  ]
    .filter(Boolean)
    .join('\n');
}

module.exports = {
  questions,
  belgradeToday,
  shiftDate,
  questionFor,
  sharesOf,
  progress,
  dailyView,
  mentorDaily,
  mentorQuestionText,
};
