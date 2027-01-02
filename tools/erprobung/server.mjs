#!/usr/bin/env node
// One of the planner's two websites on this machine, with the very services that run on Cloudflare: node --no-warnings tools/erprobung/server.mjs <project of bauen.py> [port] [database file]
// It answers as Cloudflare Pages does: /planer/garten.html leads to /planer/garten, unknown addresses get 404.html with 404, _redirects holds. From the environment: KONTEN a file for the
// database of the accounts (two servers that share it are the test site and the public one) · DINGE one for the library of rebuilt things · SEITE=offen the public one · ZUGANG a folder instead of the branch erprobung-zugang
// EIGEN the public site's own address (konto/dienst/tor.js), when something is to lead there · TEILE=ja parts of files are handed out, as under a domain of one's own (…pages.dev sends whole ones only)
// BRIEFE a file: the mails to the testers „go out“, each of them one line of it (nothing ever leaves from here); an address with „kaputt“ in it is refused as Brevo would
// SPIEL a file with a building plan: „Genau nachbauen“ is open, and a played Claude answers with it, piece by piece (the real one is never asked from here)
import http from 'node:http';
import { appendFileSync, createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { d1 } from './d1.mjs';
import { weiche } from '../../viz3/planer/konto/dienst/weiche.js';
import { tor } from '../../viz3/planer/konto/dienst/tor.js';
import { seite } from '../../viz3/planer/erprobung/dienst/seiten.js';
const [, , projekt, port = '9471', datei] = process.argv,
  wurzel = path.resolve(projekt, 'seite'),
  offen = process.env.SEITE === 'offen',
  env = {
    ...(offen ? {} : { DB: d1(datei), DINGE: d1(process.env.DINGE) }),
    KONTEN: d1(process.env.KONTEN),
    SEITE: offen ? 'offen' : 'test',
    FASSUNG: 'hier',
    ADRESSE: process.env.EIGEN || '',
    ...(process.env.BRIEFE ? { BREVO_API_KEY: 'xkeysib-gespielt', TESTSEITE: process.env.TESTSEITE, briefkasten: post } : {}),
    ...(process.env.SPIEL ? { ANTHROPIC_API_KEY: 'sk-ant-gespielt', holen: spiel } : {}),
    ZUGANG: async n => { try { return JSON.parse(readFileSync(path.join(process.env.ZUGANG || '/nirgends', n + '.json'), 'utf8')); } catch (e) { return null; } },
  },
  ART = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg', ktx2: 'image/ktx2', txt: 'text/plain; charset=utf-8' },
  weiter = new Map(readFileSync(path.join(wurzel, '_redirects'), 'utf8').split('\n').filter(Boolean).map(z => z.split(/\s+/)).map(([v, n]) => [v, n])),
  dienst = JSON.parse(readFileSync(path.join(wurzel, '_routes.json'), 'utf8')).include;
export const fehlt = new Set();
async function post(adr, o) {
  const d = JSON.parse(o.body);
  if (d.to[0].email.includes('kaputt')) return new Response(JSON.stringify({ code: 'invalid_parameter', message: `Sending to ${d.to[0].email} is not possible` }), { status: 400 });
  appendFileSync(process.env.BRIEFE, JSON.stringify({ adr, schluessel: o.headers['api-key'], ...d }) + '\n');
  return new Response('{"messageId":"<1@gespielt>"}', { status: 201 });
}
async function spiel(adr, o) {
  const d = JSON.parse(o.body), text = readFileSync(process.env.SPIEL, 'utf8'), takt = +process.env.TAKT || 4;
  console.log(`spiel ${o.headers['x-api-key'] === 'sk-ant-gespielt'} ${d.model} ${d.messages.map(m => m.role).join()} ${o.body.length}`);
  const L = [{ type: 'message_start', message: { usage: { input_tokens: 4200, output_tokens: 1 } } }, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, ...text.match(/[\s\S]{1,90}/g).map(t => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } })), { type: 'content_block_stop', index: 0 }, { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 5200 } }, { type: 'message_stop' }];
  return new Response(new ReadableStream({ async start(s) { for (const e of L) { s.enqueue(Buffer.from(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`)); await new Promise(r => setTimeout(r, takt)); } s.close(); } }), { headers: { 'content-type': 'text/event-stream' } });
}
// a plain file, as Pages finds it → { s: status, k: headers, f: file }
function datei_von(url) {
  if (weiter.has(url.pathname)) return { s: 302, k: { location: weiter.get(url.pathname) } };
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('.html')) return { s: 308, k: { location: p.replace(/(index)?\.html$/, '') + url.search } };
  let f = path.join(wurzel, p);
  if (!f.startsWith(wurzel)) return { s: 400, k: {} };
  if (existsSync(f) && statSync(f).isDirectory()) f = path.join(f, 'index.html');
  else if (!existsSync(f) && existsSync(f + '.html')) f += '.html';
  if (!existsSync(f)) {
    fehlt.add(p);
    return { s: 404, k: { 'content-type': ART.html }, f: path.join(wurzel, '404.html') };
  }
  return { s: 200, k: { 'content-type': ART[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' }, f };
}
const alsAntwort = ({ s, k, f }) => new Response(f ? readFileSync(f) : null, { status: s, headers: k });
env.ASSETS = { fetch: async u => alsAntwort(datei_von(new URL(u))) };
http
  .createServer(async (q, a) => {
    const url = new URL(q.url, `http://${q.headers.host}`);
    if (url.pathname === '/__fehlt') return a.end(JSON.stringify([...fehlt]));
    const api = url.pathname.startsWith('/api/');
    if (api && process.env.STUMM) return a.writeHead(503).end();
    // (only the addresses named in _routes.json are work for a service)
    if (!dienst.some(m => (m.endsWith('*') ? url.pathname.startsWith(m.slice(0, -1)) : url.pathname === m))) {
      const { s, k, f } = datei_von(url),
        n = f ? statSync(f).size : 0,
        t = process.env.TEILE && s === 200 && /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '');
      if (t && +t[1] < n) {
        const von = +t[1], bis = Math.min(n - 1, t[2] ? +t[2] : n - 1);
        a.writeHead(206, { ...k, 'content-length': bis - von + 1, 'content-range': `bytes ${von}-${bis}/${n}`, 'accept-ranges': 'bytes' });
        return createReadStream(f, { start: von, end: bis }).pipe(a);
      }
      a.writeHead(s, { ...k, ...(f ? { 'content-length': n } : {}) });
      return f ? createReadStream(f).pipe(a) : a.end();
    }
    const T = [];
    for await (const t of q) T.push(t);
    const request = new Request(url, { method: q.method, headers: q.headers, ...(T.length ? { body: Buffer.concat(T) } : {}) }),
      next = async () => (api ? weiche(request, env) : /^\/(impressum|datenschutz)$/.test(url.pathname) ? seite({ env, next: () => env.ASSETS.fetch(url) }) : env.ASSETS.fetch(url)),
      r = await tor({ request, env, next });
    a.writeHead(r.status, Object.fromEntries(r.headers));
    // (as it comes: a building plan is shown while it is being written)
    if (r.body) for await (const t of r.body) a.write(t);
    a.end();
  })
  .listen(+port, () => console.log(`http://localhost:${port}/  (${wurzel})`));
