const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { WebSocketServer, WebSocket } = require('ws');
const { Invalid } = require('./model');
const { openDatabase, Unauthorized } = require('./database');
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
const styles = ['app.css', 'chat.css', 'meetings.css']
  .map((file) => fs.readFileSync(path.join(root, file), 'utf8'))
  .join('\n');
assets.set('/app.css', ['text/css', styles]);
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
  if (req.headers['content-type']?.split(';')[0] !== 'application/json')
    throw new Invalid('Potreban je JSON.');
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
function allowMobile(req, res) {
  const origin = req.headers.origin;
  if (!origin || !/^https?:\/\/(localhost|127\.0\.0\.1):8081$/.test(origin)) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '600');
}
function createServer(file, options) {
  const js = bundle();
  const db = openDatabase(file, options);
  const server = http.createServer(async (req, res) => {
    function send(status, body, type = 'application/json') {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    }
    const url = (req.url || '/').split('?')[0].replace(/\/$/, '') || '/';
    if (url === '/api' || url === '/api/auth') {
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
        /^\/(daily|applications|profile|settings|ideas(\/new|\/competitions\/new)?|challenge|saved|apply\/\d+|company(\/new)?|messages|mentor|mentoring\/\d+)?$/.test(
          url,
        )
      )
        return send(200, html, 'text/html; charset=utf-8');
      if (!['/api', '/api/auth'].includes(url) || (!get && req.method !== 'POST'))
        return send(404, { error: 'Stranica nije pronađena.' });
      const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
      const body = get ? null : await read(req);
      if (url === '/api/auth') {
        if (get) return send(200, { demoAccounts: db.demoAccounts });
        if (body?.action === 'logout') {
          db.logout(token);
          for (const client of live.clients) {
            if (client.token === token) client.close(4401);
          }
          return send(200, {});
        }
        const next = await db.authenticate(body);
        if (body.action === 'register') broadcast();
        return send(200, { token: next, me: db.view(next).me });
      }
      if (get) return send(200, db.view(token));
      const updated = db.change(token, body);
      send(200, updated);
      broadcast();
    } catch (error) {
      if (error instanceof Unauthorized) return send(401, { error: error.message });
      if (error instanceof Invalid) return send(400, { error: error.message });
      console.error(error);
      send(500, { error: 'Greška servera.' });
    }
  });

  // Authenticate the first frame so session tokens never appear in URLs or access logs.
  const live = new WebSocketServer({ server, path: '/api/live', maxPayload: 256 });
  function refresh(client) {
    if (client.readyState !== WebSocket.OPEN || !client.token) return;
    if (client.bufferedAmount > 1024 * 1024) return client.terminate();
    try {
      client.send(JSON.stringify(db.view(client.token)));
    } catch (error) {
      if (error instanceof Unauthorized) return client.close(4401);
      console.error(error);
      client.close(1011);
    }
  }
  function broadcast() {
    for (const client of live.clients) refresh(client);
  }
  live.on('connection', (client) => {
    client.on('error', () => client.terminate());
    client.on('pong', () => {
      client.alive = true;
    });
    client.alive = true;
    client.on('message', (data) => {
      if (client.token || !data.length) return client.close(4401);
      client.token = data.toString();
      refresh(client);
    });
  });
  const heartbeat = setInterval(() => {
    for (const client of live.clients) {
      if (!client.alive || !client.token) client.terminate();
      else {
        client.alive = false;
        client.ping();
      }
    }
  }, 25000).unref();
  // HTTP close does not close upgraded sockets.
  const close = server.close.bind(server);
  server.close = (callback) => {
    clearInterval(heartbeat);
    for (const client of live.clients) client.terminate();
    live.close();
    return close(callback);
  };
  server.once('close', db.close);
  return server;
}
if (require.main === module) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 8011);
  const source = process.env.KORAK_DB_FILE || path.join(__dirname, 'korak-node.json');
  const legacyFile = source.endsWith('.json') ? source : undefined;
  const database = source.replace(/\.json$/, '.sqlite3');
  createServer(database, { legacyFile, demo: process.env.KORAK_DEMO !== '0' }).listen(
    port,
    host,
    () => console.log('Mentro http://' + host + ':' + port),
  );
}
module.exports = { createServer, bundle };
