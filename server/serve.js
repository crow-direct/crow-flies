// The whole server: the page, and three routes for the deal of a flight. It answers this computer only, and needs no account anywhere.
//
//   POST /api/flight          take-off: gives the flight an ID and a seed, and opens its deal
//   POST /api/flight/land     landing: the list of jobs goes in, the settled deal comes out
//   GET  /api/flight/<ID>     the whole record: the hold, every signed line, the split, and each request that was made
//   GET  /deal/<ID>           the same record as a page for people
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Flights } from './nonstop.js';

const WEB = new URL('../web/', import.meta.url), MOST = 8192, KINDS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const HEAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };

// What `Flights` keeps its deals in: a small database, and one clock that rings when something is due.
export function storage(file) {
  const db = new DatabaseSync(file), s = { ring: () => {}, clock: null, db };
  s.sql = { exec(q, ...a) { if (!a.length && /;\s*\S/.test(q)) { db.exec(q); return { toArray: () => [] }; } const p = db.prepare(q), rows = /^\s*SELECT/i.test(q) ? p.all(...a).map((r) => ({ ...r })) : (p.run(...a), []); return { toArray: () => rows }; } };
  s.setAlarm = async (at) => { clearTimeout(s.clock); s.clock = setTimeout(() => s.ring(), Math.min(2 ** 31 - 1, Math.max(0, at - Date.now()))); s.clock.unref?.(); };
  return s;
}

export function server({ file = ':memory:', env = {} } = {}) {
  const store = storage(file), flights = new Flights(store, env); store.ring = () => flights.alarm().catch((e) => console.error(e)); flights.wake();
  const send = (res, status, body, more = {}) => { res.writeHead(status, { ...HEAD, 'content-type': 'application/json; charset=utf-8', ...more }); res.end(typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body)); };
  const read = async (req) => { const parts = []; let n = 0; for await (const p of req) { n += p.length; if (n > MOST) return null; parts.push(p); } return Buffer.concat(parts).toString(); };
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname, id = /^\/api\/flight\/([A-Z0-9-]+)$/.exec(path)?.[1], what = { '/api/flight': 'start', '/api/flight/land': 'land' }[path];
      // People open a record in a browser, so it is written to be read.
      if (id) { if (req.method !== 'GET') return send(res, 405, { error: 'GET only' }); const r = await flights.call('look', id); return send(res, r.status, JSON.stringify(r.body, null, 2)); }
      if (what) {
        if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
        // A form on another site cannot send JSON without asking first, so no other page can start flights here.
        if (!(req.headers['content-type'] ?? '').startsWith('application/json')) return send(res, 415, { error: 'send JSON' });
        const text = await read(req); if (text === null) return send(res, 413, { error: 'too long' }, { connection: 'close' });
        let body; try { body = JSON.parse(text); } catch { return send(res, 400, { error: 'that is not JSON' }); }
        const r = await flights.call(what, body && typeof body === 'object' ? body : {}); return send(res, r.status, r.body);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'GET only' });
      const name = path === '/' || /^\/deal\/[A-Z0-9-]+$/.test(path) ? 'index.html' : path.slice(1), kind = KINDS[extname(name)];
      if (!kind || !/^([a-z0-9-]+\/)?[a-z0-9-]+\.[a-z]+$/.test(name)) return send(res, 404, { error: 'nothing here' });
      const page = await readFile(new URL(name, WEB)).catch(() => null); if (!page) return send(res, 404, { error: 'nothing here' });
      return send(res, 200, page, { 'content-type': kind });
    } catch (e) { console.error(e); return send(res, 500, { error: 'Something broke on our side. Try again.' }); }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT ?? 8810), data = new URL('../.data/', import.meta.url); mkdirSync(data, { recursive: true });
  // Nothing leaves this computer unless you set FLIGHTS_ON_CROW=on yourself. Then the first ten flights of a day run on Crow's test network.
  const env = { FLIGHTS_ON_CROW: process.env.FLIGHTS_ON_CROW === 'on' ? 'on' : 'off', OPERATORS: process.env.OPERATORS ?? 'https://api.crow.direct,https://api2.crow.direct' };
  server({ file: fileURLToPath(new URL('flights.db', data)), env }).listen(port, '127.0.0.1', () => console.log(`Fly: http://localhost:${port}\nDeals: ${env.FLIGHTS_ON_CROW === 'on' ? 'on Crow\u2019s test network, ten a day' : 'on the stand-in in this program. No network.'}\nStop with Ctrl-C.`));
}
