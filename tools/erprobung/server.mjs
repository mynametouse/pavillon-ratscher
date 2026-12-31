#!/usr/bin/env node
// The website of the product test on this machine, with the very service that runs on Cloudflare: node --no-warnings tools/erprobung/server.mjs <project of bauen.py> [port] [database file]
// It answers as Cloudflare Pages does: /planer/garten.html leads to /planer/garten, unknown addresses get 404.html with 404, _redirects holds.
import http from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { d1 } from './d1.mjs';
import { dienst } from '../../viz3/planer/erprobung/dienst/dienst.js';
import { seite } from '../../viz3/planer/erprobung/dienst/seiten.js';
const [, , projekt, port = '9471', datei] = process.argv,
  wurzel = path.resolve(projekt, 'seite'),
  env = { DB: d1(datei), ZUGANG: async n => { try { return JSON.parse(readFileSync(path.join(process.env.ZUGANG || '/nirgends', n + '.json'), 'utf8')); } catch (e) { return null; } } }, // (ZUGANG: a folder instead of the branch erprobung-zugang)
  ART = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg', ktx2: 'image/ktx2', glb: 'model/gltf-binary', txt: 'text/plain; charset=utf-8' },
  weiter = new Map(readFileSync(path.join(wurzel, '_redirects'), 'utf8').split('\n').filter(Boolean).map(z => z.split(/\s+/)).map(([v, n]) => [v, n]));
export const fehlt = new Set();
http
  .createServer(async (q, a) => {
    const url = new URL(q.url, `http://${q.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      if (process.env.STUMM) return a.writeHead(503).end();
      const T = [];
      for await (const t of q) T.push(t);
      const r = await dienst(new Request(url, { method: q.method, headers: q.headers, ...(T.length ? { body: Buffer.concat(T) } : {}) }), env);
      a.writeHead(r.status, Object.fromEntries(r.headers));
      return a.end(Buffer.from(await r.arrayBuffer()));
    }
    if (url.pathname === '/__fehlt') return a.end(JSON.stringify([...fehlt]));
    if (weiter.has(url.pathname)) return a.writeHead(302, { location: weiter.get(url.pathname) }).end();
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('.html')) return a.writeHead(308, { location: p.replace(/(index)?\.html$/, '') + url.search }).end();
    let f = path.join(wurzel, p);
    if (!f.startsWith(wurzel)) return a.writeHead(400).end();
    if (existsSync(f) && statSync(f).isDirectory()) f = path.join(f, 'index.html');
    else if (!existsSync(f) && existsSync(f + '.html')) f += '.html';
    if (!existsSync(f)) {
      fehlt.add(p);
      return a.writeHead(404, { 'content-type': ART.html }).end(readFileSync(path.join(wurzel, '404.html')));
    }
    if (/\/(impressum|datenschutz)\.html$/.test(f)) {
      const r = await seite({ env, next: async () => new Response(readFileSync(f), { headers: { 'content-type': ART.html } }) });
      return a.writeHead(200, Object.fromEntries(r.headers)).end(await r.text());
    }
    a.writeHead(200, { 'content-type': ART[f.split('.').pop()] || 'application/octet-stream', 'content-length': statSync(f).size, 'cache-control': 'no-cache' });
    createReadStream(f).pipe(a);
  })
  .listen(+port, () => console.log(`http://localhost:${port}/  (${wurzel})`));
