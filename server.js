const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const ROOT = __dirname;
const STATIC = path.join(ROOT, 'demo', 'korak', 'static');
const DB_FILE = path.resolve(process.env.KORAK_DB_FILE || path.join(ROOT, 'korak-node.json'));
const PORT = Number(process.env.PORT || 8011);
const HOST = process.env.HOST || '127.0.0.1';

const seed = {
  students: [
    { id: 1, name: 'Mina', interests: 'dizajn, igre', saved: [] },
    { id: 2, name: 'Vuk', interests: 'programiranje', saved: [] },
    { id: 3, name: 'Una', interests: 'testiranje', saved: [] }
  ],
  companies: [{ id: 1, name: 'Nordeus' }, { id: 2, name: 'Most Softver' }],
  mentors: [{ id: 1, name: 'Una', companyId: 1, specialty: 'Dizajn igara' }, { id: 2, name: 'Luka', companyId: 2, specialty: 'Veb razvoj' }],
  offers: [
    { id: 1, companyId: 1, title: 'Dizajn video-igara', kind: 'workshop', topic: 'Igre', location: 'Beograd', schedule: 'Subota, 10:00–13:00', deadline: '2030-12-31T18:00:00Z', eligibility: 'Za učenike srednjih škola', benefit: 'Mentorstvo i portfolio projekat', description: 'Osmisli jezgro mobilne igre i objasni zašto bi je neko igrao.', capacity: 8, pairs: true, selective: true, question: 'Koji problem igra rešava i kako izgleda prvi minut?', art: 'game' },
    { id: 2, companyId: 2, title: 'Praksa iz veb razvoja', kind: 'internship', topic: 'Veb razvoj', location: 'Onlajn', schedule: 'Jul, četiri nedelje', deadline: '2030-12-31T18:00:00Z', eligibility: 'Za početnike koji žele da uče', benefit: 'Rad na stvarnom prototipu', description: 'Napravi pristupačnu stranicu koja rešava mali problem iz svakodnevnog života.', capacity: 5, pairs: false, selective: true, question: 'Šta bi napravio/la i kako bi proverio/la da radi?', art: 'web' },
    { id: 3, companyId: 2, title: 'Lov na bagove', kind: 'event', topic: 'Testiranje', location: 'Novi Sad', schedule: 'Petak, 17:00–20:00', deadline: '2030-12-31T18:00:00Z', eligibility: 'Samostalno ili u paru', benefit: 'Nagrada i potvrda učešća', description: 'Pronađi probleme u demo aplikaciji i jasno ih prijavi.', capacity: 12, pairs: true, selective: false, question: '', art: 'qa' }
  ],
  applications: [],
  projects: [],
  messages: []
};

function loadDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2)); return structuredClone(seed); }
}
let db = loadDb();
function saveDb() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function nextId(items) { return items.reduce((n, x) => Math.max(n, x.id || 0), 0) + 1; }
function esc(value = '') { return String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); }
function parseCookies(req) { return Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map(x => { const [k, ...v] = x.trim().split('='); return [k, decodeURIComponent(v.join('='))]; })); }
function currentStudent(req) { const id = Number(parseCookies(req).student || 1); return db.students.find(x => x.id === id) || db.students[0]; }
function body(req) { return new Promise((resolve, reject) => { let text = ''; req.on('data', c => text += c); req.on('end', () => resolve(new URLSearchParams(text))); req.on('error', reject); }); }
function redirect(res, location) { res.writeHead(303, { Location: location }); res.end(); }
function send(res, status, content, type = 'text/html; charset=utf-8', headers = {}) { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...headers }); res.end(content); }
function company(id) { return db.companies.find(x => x.id === id); }
function offer(id) { return db.offers.find(x => x.id === id); }
function activeApplication(studentId, offerId) { return db.applications.find(a => a.studentId === studentId && a.offerId === offerId && a.status !== 'withdrawn'); }
function layout(title, student, content) {
  const roleLinks = db.students.map(s => `<button class="link" name="student" value="${s.id}">${esc(s.name)}</button>`).join(' ');
  return `<!doctype html><html lang="sr-Latn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Korak</title><link rel="stylesheet" href="/static/style.css"><link rel="stylesheet" href="/static/korak.css"></head><body><header><a class="brand" href="/">❯❯ Korak</a><nav><a href="/">Otkrij</a> <a href="/applications">Moje prijave</a> <a href="/ideas">Ideje</a> <a href="/profile">Portfolio</a></nav><form method="post" action="/switch" class="role">${roleLinks}</form></header><main>${content}</main><footer>Korak / HZS 9 · Lokalna proba sa izmišljenim timovima.</footer></body></html>`;
}
function page(res, title, student, content) { send(res, 200, layout(title, student, content)); }
function offerCard(o, student, savedOnly = false) {
  const c = company(o.companyId), app = activeApplication(student.id, o.id), saved = student.saved.includes(o.id);
  if (savedOnly && !saved) return '';
  return `<article class="offer panel" data-kind="${esc(o.kind)}"><div class="poster"><img src="/static/${esc(o.art)}.webp" alt=""><span class="category">${o.kind === 'internship' ? 'Praksa' : o.kind === 'event' ? 'Događaj' : 'Radionica'}</span></div><div class="info"><div class="between"><span class="eyebrow">${esc(c.name)} · ${esc(o.topic)}</span><form method="post" action="/save/${o.id}"><button class="secondary round">${saved ? '★' : '☆'}</button></form></div><h2>${esc(o.title)}</h2><p>${esc(o.description)}</p><div class="facts"><div>⌖ ${esc(o.location)}</div><div>◷ ${esc(o.schedule)}</div><div>★ ${esc(o.benefit)}</div></div><div class="offer-foot">${app ? `<a class="button primary" href="/applications#app-${app.id}">${statusLabel(app.status)}</a>` : `<a class="button primary" href="/apply/${o.id}">${o.selective ? 'Odgovori i prijavi se' : 'Rezerviši mesto'} →</a>`}</div></div></article>`;
}
function statusLabel(s) { return ({ submitted:'Na pregledu', accepted:'Prihvaćeno', registered:'Mesto je potvrđeno', invited:'Čeka se potvrda para', declined:'Nije odabrano', withdrawn:'Povučeno' })[s] || s; }

async function handle(req, res) {
  const u = new URL(req.url, `http://${req.headers.host || HOST}`), student = currentStudent(req), method = req.method;
  if (u.pathname.startsWith('/static/')) { const file = path.normalize(path.join(STATIC, u.pathname.slice(8))); if (!file.startsWith(STATIC)) return send(res, 403, 'Forbidden', 'text/plain'); try { return send(res, 200, fs.readFileSync(file), path.extname(file) === '.css' ? 'text/css' : 'image/webp'); } catch { return send(res, 404, 'Not found', 'text/plain'); } }
  if (method === 'POST' && u.pathname === '/switch') { const f = await body(req); const id = Number(f.get('student')); if (!db.students.some(s => s.id === id)) return send(res, 400, 'Nepoznata uloga', 'text/plain'); return send(res, 303, '', 'text/plain', { Location: '/', 'Set-Cookie': `student=${id}; Path=/; HttpOnly; SameSite=Lax` }); }
  if (method === 'GET' && (u.pathname === '/' || u.pathname === '/saved')) { const saved = u.pathname === '/saved'; const cards = db.offers.map(o => offerCard(o, student, saved)).join(''); return page(res, saved ? 'Sačuvano' : 'Otkrij prilike', student, `<div class="wrap stack"><div class="between"><h1>${saved ? 'Sačuvano' : 'Otkrij prilike'}</h1><a class="button secondary" href="${saved ? '/' : '/saved'}">${saved ? 'Sve prilike' : 'Sačuvano'}</a></div><div class="deck" id="offers">${cards || '<section class="panel"><h2>Nema prilika za prikaz</h2><p>Sačuvane prilike pojaviće se ovde.</p></section>'}</div></div>`); }
  if (method === 'POST' && u.pathname.startsWith('/save/')) { const id = Number(u.pathname.split('/')[2]); student.saved = student.saved || []; student.saved.includes(id) ? student.saved = student.saved.filter(x => x !== id) : student.saved.push(id); saveDb(); return redirect(res, '/'); }
  if (method === 'GET' && u.pathname.startsWith('/apply/')) { const o = offer(Number(u.pathname.split('/')[2])); if (!o) return send(res, 404, 'Prilika nije pronađena'); const partners = db.students.filter(s => s.id !== student.id).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join(''); return page(res, 'Prijava', student, `<div class="narrow stack"><a href="/">← Otkrij</a><article class="panel stack"><span class="eyebrow">${esc(company(o.companyId).name)} · ${esc(o.topic)}</span><h1>${esc(o.title)}</h1><p>${esc(o.description)}</p><p><strong>${esc(o.question || 'Rezerviši svoje mesto.')}</strong></p><form method="post" class="stack"><label>Odgovor<textarea name="answer" maxlength="1200" required></textarea></label>${o.pairs ? `<label>Prijava u paru<select name="partner"><option value="">Samostalno</option>${partners}</select></label>` : ''}<button class="button primary">${o.selective ? 'Pošalji prijavu' : 'Rezerviši mesto'}</button></form></article></div>`); }
  if (method === 'POST' && u.pathname.startsWith('/apply/')) { const o = offer(Number(u.pathname.split('/')[2])); const f = await body(req); if (!o) return send(res, 404, 'Prilika nije pronađena'); if (activeApplication(student.id, o.id)) return redirect(res, '/applications'); const a = { id: nextId(db.applications), offerId: o.id, studentId: student.id, partnerId: Number(f.get('partner')) || null, answer: f.get('answer') || '', status: o.selective ? 'submitted' : 'registered', created: new Date().toISOString() }; db.applications.push(a); saveDb(); return redirect(res, '/applications'); }
  if (method === 'GET' && u.pathname === '/applications') { const apps = db.applications.filter(a => a.studentId === student.id || a.partnerId === student.id).map(a => { const o = offer(a.offerId); return `<article class="panel stack" id="app-${a.id}"><div class="between"><span class="eyebrow">${esc(company(o.companyId).name)}</span><span class="tag">${statusLabel(a.status)}</span></div><h2>${esc(o.title)}</h2><p>${esc(o.schedule)} · ${esc(o.location)}</p>${a.answer ? `<details open><summary>Tvoje rešenje</summary><p class="prose">${esc(a.answer)}</p></details>` : ''}${a.status === 'submitted' ? `<p>Prijava je poslata. Kompanija pregleda rešenje.</p>` : ''}</article>`; }).join(''); return page(res, 'Moje prijave', student, `<div class="narrow stack"><h1>Moje prijave</h1>${apps || '<section class="panel"><h2>Još nema prijava</h2><a class="button primary" href="/">Pronađi priliku →</a></section>'}</div>`); }
  if (method === 'GET' && u.pathname === '/profile') { const projects = db.projects.filter(p => p.studentId === student.id).map(p => `<article class="panel"><h2>${esc(p.title)}</h2><p>${esc(p.body)}</p></article>`).join(''); return page(res, 'Portfolio', student, `<div class="narrow stack"><h1>Portfolio</h1>${projects || '<section class="panel"><p>Ovde će se čuvati tvoji projekti i rešenja.</p></section>'}</div>`); }
  if (method === 'GET' && u.pathname === '/ideas') return page(res, 'Ideje', student, `<div class="narrow stack"><div class="between"><h1>Ideje</h1><a class="button primary" href="/ideas/new">Nova ideja</a></div><section class="panel"><p>Sačuvaj ideju u portfolio ili je pošalji kompaniji na savet.</p></section></div>`);
  if (method === 'GET' && u.pathname === '/ideas/new') return page(res, 'Nova ideja', student, `<div class="narrow stack"><h1>Nova ideja</h1><form method="post" class="panel stack"><label>Naslov<input name="title" required maxlength="100"></label><label>Problem i rešenje<textarea name="body" required maxlength="1200"></textarea></label><label>Pitanje za kompaniju<textarea name="question" required maxlength="240"></textarea></label><button class="button primary">Sačuvaj ideju</button></form></div>`);
  if (method === 'POST' && u.pathname === '/ideas/new') { const f = await body(req); db.projects.push({ id: nextId(db.projects), studentId: student.id, title: f.get('title') || '', body: f.get('body') || '', question: f.get('question') || '' }); saveDb(); return redirect(res, '/ideas'); }
  if (u.pathname === '/challenge') return page(res, 'Izaberi ulogu', student, `<div class="narrow stack"><h1>Legacy challenge</h1><p>Ovaj lokalni ekran je zadržan za stare probe.</p><a class="button primary" href="/">Nastavi kao ${esc(student.name)}</a></div>`);
  send(res, 404, 'Stranica nije pronađena');
}

http.createServer((req, res) => handle(req, res).catch(err => { console.error(err); send(res, 500, 'Greška servera', 'text/plain'); })).listen(PORT, HOST, () => console.log(`Korak Node.js listening on http://${HOST}:${PORT}`));
