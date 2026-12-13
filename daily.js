// Original multiple-choice questions for "Pitanje dana".
// The correct index is `answer`. Keep snippets short enough for a mentor message.
const questions = [
  {
    id: 'q01',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'Iva još nema mentora. Šta će JavaScript ispisati kada proveriš tip promenljive mentor?',
    code: 'const mentor = null;\nconsole.log(typeof mentor);',
    options: ['"object"', '"null"', '"undefined"', '"number"'],
    answer: 0,
    explain:
      'JavaScript za typeof null vraća "object" iz istorijskih razloga. Ako želiš da proveriš da li Iva još čeka mentora, koristi mentor === null.',
  },
  {
    id: 'q02',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'Na listu čekanja stiže tim broj 42. Koliko timova sada čeka mesto?',
    code: 'const timovi = [7, 15];\ntimovi.push(42);\nconsole.log(timovi.length);',
    options: ['2', '3', '4', 'undefined'],
    answer: 1,
    explain:
      'Metoda push dodaje broj 42 na kraj liste. Lista sada sadrži tri broja timova, pa je njena dužina 3.',
  },
  {
    id: 'q03',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'Na karti piše red 1. Da li će skener prihvatiti oznaku reda iz formulara?',
    code: "const redNaKarti = 1;\nconst unos = '1';\nconsole.log(redNaKarti === unos);",
    options: ['true', 'false', '1', 'NaN'],
    answer: 1,
    explain:
      'Operator === poredi i vrednost i tip. Skener poredi broj 1 sa tekstom "1", pa provera vraća false.',
  },
  {
    id: 'q04',
    topic: 'Algoritmi',
    difficulty: 'Lako',
    prompt: 'Prva runda donosi poen, a svaka sledeća poen više. Koliki je zbir posle treće?',
    code: 'let poeni = 0;\nfor (let i = 1; i <= 3; i++) poeni += i;\nconsole.log(poeni);',
    options: ['3', '4', '6', '0'],
    answer: 2,
    explain: 'Uslov i <= 3 uključuje i treću rundu. Ukupno osvajaš 1 + 2 + 3 = 6 poena.',
  },
  {
    id: 'q05',
    topic: 'Strukture',
    difficulty: 'Lako',
    prompt:
      'Neki posetioci školskog festivala ulaze više puta. Koja struktura čuva svaki broj karte samo jednom?',
    options: ['Niz (Array)', 'Skup (Set)', 'Red (queue)', 'Stek (stack)'],
    answer: 1,
    explain:
      'Kad skener dvaput pročita kartu 17, u skupu i dalje postoji samo jedna vrednost 17. Veličina skupa daje broj različitih karata.',
  },
  {
    id: 'q06',
    topic: 'Igre',
    difficulty: 'Lako',
    prompt:
      'Za specijalan potez pritisneš C, A, pa B. Koja struktura daje igri komande redom kojim su stigle?',
    options: ['Stek', 'Red (queue)', 'Skup (Set)', 'Prioritetni red po abecedi'],
    answer: 1,
    explain:
      'Iz reda prvo izlazi najstarija komanda, pa igra dobija C, A, B. Sa stekom bi prvo dobila B i potez bi propao.',
  },
  {
    id: 'q07',
    topic: 'Veb',
    difficulty: 'Lako',
    prompt: 'U finalu kviza poeni vrede dvostruko. Koliko poena dobija drugi tim?',
    code: 'const finale = [1, 2, 3].map((x) => x * 2);\nconsole.log(finale[1]);',
    options: ['1', '2', '4', '6'],
    answer: 2,
    explain:
      'map pravi novi niz [2, 4, 6] i ne menja polazni. Indeks 1 je drugi element, a to je 4.',
  },
  {
    id: 'q08',
    topic: 'Veb',
    difficulty: 'Srednje',
    prompt: 'Žiri daje 10, 20 i 30 poena. Zašto na semaforu piše NaN umesto 60?',
    code: 'const n = [10, 20, 30];\nlet zbir = 0;\nfor (let i = 0; i <= n.length; i++) zbir += n[i];',
    options: [
      'Petlja ide i do n.length, pa čita n[3] koje ne postoji',
      'Petlja preskače prvu ocenu jer kreće od 0',
      'Operator += spaja ocene u tekst',
      'n.length vraća poslednju ocenu umesto broja ocena',
    ],
    answer: 0,
    explain:
      'Posle treće ocene petlja sabira 60 i n[3], čija je vrednost undefined, pa dobija NaN. Uslov i < n.length zaustavlja petlju na vreme.',
  },
  {
    id: 'q09',
    topic: 'Algoritmi',
    difficulty: 'Srednje',
    prompt:
      'Igra ima n likova i n kostima. Kako raste vreme potrebno ovoj funkciji da prebroji sve kombinacije?',
    code: 'function parovi(n) {\n  let c = 0;\n  for (let i = 0; i < n; i++)\n    for (let j = 0; j < n; j++) c++;\n  return c;\n}',
    options: ['O(1)', 'O(n)', 'O(n²)', 'O(log n)'],
    answer: 2,
    explain:
      'Svaki od n likova može da obuče bilo koji od n kostima. Ako udvostručiš i broj likova i broj kostima, broj kombinacija raste četiri puta.',
  },
  {
    id: 'q10',
    topic: 'Algoritmi',
    difficulty: 'Srednje',
    prompt:
      'Tražiš prijavu među n sortiranih brojeva i svaki put odbaciš pola niza. Kako raste broj koraka u najgorem slučaju?',
    options: ['O(n²)', 'O(n)', 'O(log n)', 'O(1)'],
    answer: 2,
    explain:
      'Posle 10 podela napola od 1.024 prijave ostaje jedna. Duplo više prijava traži samo još jedan korak, pa je rast logaritamski.',
  },
  {
    id: 'q11',
    topic: 'Veb',
    difficulty: 'Srednje',
    prompt:
      'Tri odeljenja rezervišu po dve ulaznice. Šta će blagajna ispisati ako poslednja prijava stigne kao tekst?',
    code: "const prijava = '2';\nconsole.log(2 + 2 + prijava);",
    options: ['tekst "42"', 'broj 6', 'tekst "222"', 'tekst "22"'],
    answer: 0,
    explain:
      'JavaScript prvo sabere 2 + 2, pa na 4 nadoveže tekst "2" i dobije "42". Uz Number(prijava) blagajna bi prikazala 6.',
  },
  {
    id: 'q12',
    topic: 'Algoritmi',
    difficulty: 'Srednje',
    prompt:
      'Tri benda sviraju na školskoj žurci, svaki tačno jednom. Koliko različitih redosleda nastupa postoji?',
    code: 'function fakt(n) {\n  if (n === 0) return 1;\n  return n * fakt(n - 1);\n}\nconsole.log(fakt(3));',
    options: ['3', '1', '6', '0'],
    answer: 2,
    explain:
      'Za prvi nastup biraš jedan od tri benda, za drugi jedan od preostala dva, a za kraj ostaje jedan. Funkcija fakt računa upravo taj proizvod, 3 × 2 × 1 = 6.',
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
      'Karte za koncert imaju 10% popusta. Za negativnu cenu blagajna vraća 0. Kako testiraš prelaz sa dozvoljene na nedozvoljenu cenu?',
    options: [
      'Unosim dve redovne cene, 100 i 200 dinara',
      'Granice proveravam cenama 0 i −1 dinar',
      'Biram najniže dozvoljene cene, 0 i 1 dinar',
      'Isprobavam dve negativne cene, −1 i −2 dinara',
    ],
    answer: 1,
    explain:
      'Nula je dozvoljena cena, a −1 je prva nedozvoljena cena u celim dinarima. Ako blagajna greškom primeni popust na −1, test će otkriti negativan iznos.',
  },
  {
    id: 'q15',
    topic: 'Igre',
    difficulty: 'Srednje',
    prompt: 'Igrač je izgubio poslednji život. Šta će igra ispisati i zašto?',
    code: "let zivot = 0;\nif (zivot = 1) console.log('živ');\nelse console.log('gotovo');",
    options: [
      'gotovo, jer je život bio 0',
      'živ, jer jedan znak = dodeljuje 1 umesto poređenja',
      'ništa, jer JavaScript zabranjuje dodelu u uslovu',
      'živ, jer se svaki broj u uslovu računa kao tačan',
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
      'Brod leti 100 piksela u sekundi. Koliko piksela treba da pređe ako između dva kadra prođe 0,5 sekundi?',
    options: ['100', '50', '0,5', '200'],
    answer: 1,
    explain:
      'Za pola sekunde brod pređe 100 × 0,5 = 50 piksela. Tako zadržava istu brzinu i kad igra prikazuje manje kadrova u sekundi.',
  },
  {
    id: 'q17',
    topic: 'Algoritmi',
    difficulty: 'Teško',
    prompt:
      'Na nivou n osvajaš fib(n) kristala. Koja ponuđena granica najbolje opisuje vreme računanja bez pamćenja rezultata?',
    code: 'function fib(n) {\n  if (n < 2) return n;\n  return fib(n - 1) + fib(n - 2);\n}',
    options: ['O(n)', 'O(log n)', 'O(2ⁿ)', 'O(1)'],
    answer: 2,
    explain:
      'Za fib(5) obe grane ponovo računaju fib(2). Broj poziva raste eksponencijalno, a O(2ⁿ) je gornja granica jer svaki poziv pravi najviše dva nova do dubine n.',
  },
  {
    id: 'q18',
    topic: 'Algoritmi',
    difficulty: 'Teško',
    prompt: 'Zašto se pretraga liste finalista [1, 3, 5] zaglavi kad tražiš tim broj 5?',
    code: 'function trazi(a, x) {\n  let l = 0, d = a.length - 1;\n  while (l <= d) {\n    const m = Math.floor((l + d) / 2);\n    if (a[m] === x) return m;\n    if (a[m] < x) l = m;\n    else d = m;\n  }\n  return -1;\n}',
    options: [
      'Formula za sredinu m je pogrešna',
      'Granica ostaje na m, pa se interval ne smanjuje i petlja može da se zaglavi',
      'Početna desna granica d preskače poslednji tim',
      'Naredba return −1 prekida pretragu posle prvog koraka',
    ],
    answer: 1,
    explain:
      'Kad je l = 1 i d = 2, sredina je opet m = 1, pa pretraga stalno proverava tim 3. Preskoči već provereni element tako što postaviš l = m + 1 ili d = m − 1.',
  },
  {
    id: 'q19',
    topic: 'Testiranje',
    difficulty: 'Teško',
    prompt:
      'Test čeka 10 ms da se karta okrene pa proverava njenu poleđinu. Pada samo na sporijem telefonu. Kako da ga popraviš?',
    options: [
      'Produžiti čekanje na 20 ms',
      'Postaviti završetak animacije kao uslov za proveru',
      'Proveriti samo da karta postoji na ekranu',
      'Ponoviti test tri puta i prihvatiti prvi uspeh',
    ],
    answer: 1,
    explain:
      'Telefon može i posle 20 ms još da prikazuje lice karte. Sačekaj signal da je animacija završena pa proveri šta piše na poleđini.',
  },
  {
    id: 'q20',
    topic: 'Igre',
    difficulty: 'Teško',
    prompt:
      'U lavirintu svaki korak traje sekund. Koji postupak uvek nalazi najbrži put do izlaza ako ga ima?',
    options: [
      'Dubinsko pretraživanje do prvog izlaska (DFS)',
      'Širinsko pretraživanje (BFS)',
      'Izbor susednog polja koje je najbliže izlazu po pravoj liniji',
      'Praćenje desnog zida do izlaza',
    ],
    answer: 1,
    explain:
      'Kad svaka grana ima istu cenu, BFS obilazi krug po krug i prvi put kad stigne do izlaza put je najkraći. DFS može prvo da nađe duži obilazak.',
  },
  {
    id: 'q21',
    topic: 'Algoritmi',
    difficulty: 'Teško',
    prompt:
      'Za rang-listu sortiraš n rezultata deljenjem na polovine i spajanjem. Koja granica najpreciznije opisuje vreme rada?',
    options: ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'],
    answer: 1,
    explain:
      'Deljenje ide kroz log n nivoa, a na svakom nivou se pregleda n elemenata dok se nizovi spajaju. Zato je ukupno O(n log n).',
  },
  {
    id: 'q22',
    topic: 'Testiranje',
    difficulty: 'Srednje',
    prompt:
      'Tim dodaje kupovinu dve karte odjednom. Ponovo proveravate da li brisanje poslednje karte prazni korpu. Kako se zove takav test?',
    options: [
      'Regresioni test',
      'Test opterećenja',
      'Test pristupačnosti',
      'Test kompatibilnosti pregledača',
    ],
    answer: 0,
    explain:
      'Regresioni test proverava da li posle izmene i dalje rade stare funkcije. Ovde bi otkrio da se korpa posle brisanja više ne prazni.',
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
