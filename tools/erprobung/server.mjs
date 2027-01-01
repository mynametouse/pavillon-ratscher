#!/usr/bin/env node
// One of the planner's two websites on this machine, with the very services that run on Cloudflare: node --no-warnings tools/erprobung/server.mjs <project of bauen.py> [port] [database file]
// It answers as Cloudflare Pages does: /planer/garten.html leads to /planer/garten, unknown addresses get 404.html with 404, _redirects holds. From the environment: KONTEN a file for the
// database of the accounts (two servers that share it are the test site and the public one) · SEITE=offen the public one · ZUGANG a folder instead of the branch erprobung-zugang
import http from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { d1 } from './d1.mjs';
import { weiche } from '../../viz3/planer/konto/dienst/weiche.js';
import { tor } from '../../viz3/planer/konto/dienst/tor.js';
import { seite } from '../../viz3/planer/erprobung/dienst/seiten.js';
const [, , projekt, port = '9471', datei] = process.argv,
  wurzel = path.resolve(projekt, 'seite'),
  offen = process.env.SEITE === 'offen',
  env = {
    ...(offen ? {} : { DB: d1(datei) }),
    KONTEN: d1(process.env.KONTEN),
    SEITE: offen ? 'offen' : 'test',
    FASSUNG: 'hier',
    ZUGANG: async n => { try { return JSON.parse(readFileSync(path.join(process.env.ZUGANG || '/nirgends', n + '.json'), 'utf8')); } catch (e) { return null; } },
  },
  ART = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg', ktx2: 'image/ktx2', txt: 'text/plain; charset=utf-8' },
  weiter = new Map(readFileSync(path.join(wurzel, '_redirects'), 'utf8').split('\n').filter(Boolean).map(z => z.split(/\s+/)).map(([v, n]) => [v, n])),
  dienst = JSON.parse(readFileSync(path.join(wurzel, '_routes.json'), 'utf8')).include;
export const fehlt = new Set();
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
      const { s, k, f } = datei_von(url);
      a.writeHead(s, { ...k, ...(f ? { 'content-length': statSync(f).size } : {}) });
      return f ? createReadStream(f).pipe(a) : a.end();
    }
    const T = [];
    for await (const t of q) T.push(t);
    const request = new Request(url, { method: q.method, headers: q.headers, ...(T.length ? { body: Buffer.concat(T) } : {}) }),
      next = async () => (api ? weiche(request, env) : /^\/(impressum|datenschutz)$/.test(url.pathname) ? seite({ env, next: () => env.ASSETS.fetch(url) }) : env.ASSETS.fetch(url)),
      r = await tor({ request, env, next });
    a.writeHead(r.status, Object.fromEntries(r.headers));
    a.end(Buffer.from(await r.arrayBuffer()));
  })
  .listen(+port, () => console.log(`http://localhost:${port}/  (${wurzel})`));
