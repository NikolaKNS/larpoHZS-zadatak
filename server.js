const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { prepare, actor, snapshot, mutate, Invalid } = require('./model');
const root = path.join(__dirname, 'client');
const html = fs
  .readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<!-- icons -->', fs.readFileSync(path.join(root, 'icons.html'), 'utf8'));
const assets = new Map();
for (const file of ['korak.css', 'korak.svg', 'game.webp', 'web.webp', 'qa.webp']) {
  assets.set('/static/' + file, [
    { css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp' }[file.split('.')[1]],
    fs.readFileSync(path.join(root, 'static', file)),
  ]);
}
const interFiles = path.join(__dirname, 'node_modules', '@fontsource-variable', 'inter', 'files');
for (const file of ['inter-latin-opsz-normal.woff2', 'inter-latin-ext-opsz-normal.woff2']) {
  assets.set('/static/' + file, ['font/woff2', fs.readFileSync(path.join(interFiles, file))]);
}
assets.set('/app.css', ['text/css', fs.readFileSync(path.join(root, 'app.css'))]);
function bundle() {
  return require('esbuild').buildSync({
    entryPoints: [path.join(root, 'main.jsx')],
    bundle: true,
    jsx: 'automatic',
    minify: true,
    write: false,
  }).outputFiles[0].contents;
}
async function read(req) {
  if (req.headers['content-type'] !== 'application/json') throw new Invalid('Potreban je JSON.');
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 32768) throw new Invalid('Predugačak zahtev.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw new Invalid('Neispravan JSON.');
  }
}
function roleKey(req) {
  // Mobile fetch does not keep the HttpOnly cookie. A valid X-Korak-Role wins so the
  // app can send the stored role explicitly; browsers that only send the cookie are unchanged.
  const header = req.headers['x-korak-role'];
  const fromHeader = String(Array.isArray(header) ? header[0] : header || '').trim();
  if (/^\w+-\d+$/.test(fromHeader)) return fromHeader;
  const cookies = req.headers.cookie || '';
  return (
    cookies.match(/(?:^|; *)role=(\w+-\d+)/)?.[1] ||
    'students-' + (cookies.match(/(?:^|; *)student=(\d+)/)?.[1] || 1)
  );
}
function allowMobile(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Korak-Role');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '600');
}
function createServer(file) {
  const js = bundle();
  function save(data) {
    fs.writeFileSync(file + '.tmp', JSON.stringify(data, null, 2));
    fs.renameSync(file + '.tmp', file);
  }
  let db;
  if (fs.existsSync(file)) {
    const stored = JSON.parse(fs.readFileSync(file, 'utf8'));
    const offerCount = stored.offers?.length || 0;
    const companyCount = stored.companies?.length || 0;
    db = prepare(stored);
    if (db.offers.length !== offerCount || db.companies.length !== companyCount || stored.schema !== db.schema)
      save(db);
  } else {
    db = prepare();
    save(db);
  }
  return http.createServer(async (req, res) => {
    function send(status, body, type = 'application/json') {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    }
    const url = (req.url || '/').split('?')[0].replace(/\/$/, '') || '/';
    if (url === '/api') {
      allowMobile(req, res);
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }
    }
    try {
      const get = req.method === 'GET';
      if (get && assets.has(url)) {
        const [type, content] = assets.get(url);
        return send(200, content, type);
      }
      if (get && url === '/app.js') return send(200, js, 'text/javascript');
      if (
        get &&
        /^\/(daily|applications|profile|settings|ideas(\/new|\/competitions\/new)?|challenge|saved|apply\/\d+|company(\/new)?|mentor|mentoring\/\d+)?$/.test(
          url,
        )
      )
        return send(200, html, 'text/html; charset=utf-8');
      if (url !== '/api' || (!get && req.method !== 'POST'))
        return send(404, { error: 'Stranica nije pronađena.' });
      const key = roleKey(req);
      const b = get ? null : await read(req);
      if (b?.action === 'switch') {
        const next = actor(db, String(b.key));
        res.setHeader(
          'Set-Cookie',
          'role=' + next.role + '-' + next.id + '; Path=/; SameSite=Lax; HttpOnly',
        );
        return send(200, snapshot(db, next));
      }
      const me = actor(db, key);
      if (!get) {
        if (b?.key !== key) throw new Invalid('Uloga je promenjena. Osveži stranicu.');
        // Commit the entire transition synchronously after the request body arrives.
        const next = structuredClone(db);
        mutate(next, me, b);
        save(next);
        db = next;
      }
      send(200, snapshot(db, me));
    } catch (error) {
      if (error instanceof Invalid) return send(400, { error: error.message });
      console.error(error);
      send(500, { error: 'Greška servera.' });
    }
  });
}
if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 8011);
  createServer(process.env.KORAK_DB_FILE || path.join(__dirname, 'korak-node.json')).listen(
    port,
    host,
    () => console.log('Korak http://' + host + ':' + port),
  );
}
module.exports = { createServer, bundle };
