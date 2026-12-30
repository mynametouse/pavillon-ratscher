// V62: the worker that keeps Falko's garden on the phone (viz3/extra/ohne-netz/dist/sw.js), with a network and a store made up here:
//   node --test viz3/test/unit/ohne_netz.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const ORT = 'https://haus.example/garten/',
  CODE = readFileSync(new URL('../../extra/ohne-netz/dist/sw.js', import.meta.url), 'utf8'),
  sha = t =>
    createHash('sha1')
      .update(`blob ${Buffer.byteLength(t)}\0`)
      .update(t)
      .digest('hex')
      .slice(0, 10),
  url = r => (typeof r === 'string' ? r : r.url);

// a site (path → text), a network that can be cut or slow, a browser with its own store of what it has loaded before, and the worker on top
function welt(D) {
  const N = { an: true, warte: 0, D, G: [], alt: new Map() },
    L = new Map(), // the stores of the worker
    H = {};
  const liste = () =>
    Object.entries(N.D)
      .map(([p, t]) => sha(t) + ' ' + (p || 'index.html'))
      .join('\n') + '\n';
  const fetch = async (r, o = {}) => {
    const u = url(r),
      p = u.startsWith(ORT) ? u.slice(ORT.length) : u;
    if (o.cache === 'force-cache' && N.alt.has(p)) return new Response(N.alt.get(p));
    N.G.push(p);
    if (N.warte) await new Promise(f => setTimeout(f, N.warte));
    // (nothing comes at once, and what fails fails late: the list later than the page)
    await new Promise(f => setTimeout(f, p === 'dateien.txt' ? 9 : 3));
    if (!N.an) throw new TypeError('Load failed');
    const q = p.split('?')[0];
    if (q === 'dateien.txt') return new Response(N.ohneListe ? '' : liste(), { status: N.ohneListe ? 404 : 200 });
    if (/^https:\/\/fonts\./.test(u)) return new Response('schrift ' + u);
    const t = N.D[q === 'index.html' ? '' : q];
    return t === undefined
      ? new Response('', { status: 404 })
      : new Response(t, { headers: { 'content-type': 'text/x-' + q.split('.').pop() } });
  };
  const caches = {
    open: async n => {
      if (!L.has(n)) L.set(n, new Map());
      const M = L.get(n);
      await new Promise(f => setTimeout(f, 1));
      return {
        match: async k => (M.has(url(k)) ? M.get(url(k)).clone() : undefined),
        put: async (k, a) => void M.set(url(k), new Response(await a.arrayBuffer(), { headers: a.headers })),
        delete: async k => M.delete(url(k)),
        keys: async () => [...M.keys()].map(k => ({ url: k })),
      };
    },
    delete: async n => L.delete(n),
  };
  const wach = () => {
    const self = { location: { href: ORT + 'sw.js' }, addEventListener: (n, f) => (H[n] = f), skipWaiting() {} };
    new Function('self', 'caches', 'fetch', CODE)(self, caches, fetch);
  };
  wach();
  const frage = async (p, o = {}) => {
    let a;
    H.fetch({
      request: {
        url: /^https:/.test(p) ? p : ORT + p,
        method: 'GET',
        mode: 'cors',
        headers: new Headers(o.kopf),
        ...o,
      },
      respondWith: q => (a = q),
    });
    return a === undefined ? 'vorbei' : (await a).text();
  };
  return {
    N,
    L,
    wach,
    frage,
    seite: () => frage('', { mode: 'navigate' }),
    sag: (was, o) => new Promise(ja => H.message({ data: { was, ...o }, ports: [{ postMessage: ja }], waitUntil() {} })).then(e => (assert.equal(e.fehler, undefined), e.r)), // prettier-ignore
  };
}
const NEU = { '': 'Seite 1', 'app/a.js': 'a1', 'app/b.png': 'b1', 'lazy/c.js': 'c1' };
async function gelegt(D = { ...NEU }) {
  const W = welt(D); // (the very first visit: the page was there before the worker)
  const p = await W.sag('kenne', { p: ['app/a.js', 'app/b.png', 'fremd.js'], muster: '^lazy/' });
  assert.deepEqual(p, ['app/a.js', 'app/b.png', 'lazy/c.js']);
  assert.equal((await W.sag('nimm', { p })).neu, 3);
  assert.equal((await W.sag('fertig', { p })).n, 4);
  return W;
}
test('nothing kept yet: the page and its files come from the network, without a network there is none', async () => {
  const W = welt({ ...NEU });
  assert.equal(await W.seite(), 'Seite 1');
  assert.equal(await W.frage('app/a.js'), 'a1');
  W.N.an = false;
  await assert.rejects(W.seite());
});
test('kept: it opens without a network, whole, also after the worker was put to sleep', async () => {
  const W = await gelegt();
  W.N.an = false;
  assert.equal(await W.seite(), 'Seite 1');
  // (the list's failure comes after the page is there – it took the kept list away, and every file with it)
  await new Promise(f => setTimeout(f, 40));
  assert.equal(await W.frage('app/a.js'), 'a1');
  W.wach();
  for (const [p, t] of [['app/a.js', 'a1'], ['app/b.png', 'b1'], ['lazy/c.js', 'c1']]) assert.equal(await W.frage(p), t); // prettier-ignore
  assert.deepEqual(await W.sag('woher'), { lager: true, da: true });
  assert.equal(await W.sag('fertig', { p: ['app/a.js'] }), null, 'what is kept is not touched from here');
});
test('with a network what has not changed comes from the phone, the rest from the network', async () => {
  const W = await gelegt();
  Object.assign(W.N.D, { '': 'Seite 2', 'app/b.png': 'b2', 'app/d.js': 'd1' });
  W.N.G.length = 0;
  assert.equal(await W.seite(), 'Seite 2', 'a new version is there at once');
  assert.equal(await W.frage('app/a.js'), 'a1');
  assert.equal(await W.frage('app/b.png'), 'b2');
  assert.equal(await W.frage('app/d.js'), 'd1');
  assert.deepEqual(W.N.G.sort(), ['', 'app/b.png', 'app/d.js', 'dateien.txt']);
  // … and until it lies there whole, the one before opens without a network
  W.N.an = false;
  assert.equal(await W.seite(), 'Seite 1');
  assert.equal(await W.frage('app/b.png'), 'b1');
  W.N.an = true;
  await W.seite();
  const p = ['app/a.js', 'app/b.png', 'app/d.js', 'lazy/c.js'];
  assert.equal(await W.sag('fertig', { p }), null, 'not all of it is there yet');
  await W.sag('nimm', { p });
  assert.equal((await W.sag('fertig', { p })).n, 5);
  assert.ok(
    ![...W.L.get('ratscher-dateien').keys()].some(k => k.endsWith(sha('b1'))),
    'what no version needs any more is gone'
  );
  W.N.an = false;
  assert.equal(await W.seite(), 'Seite 2');
  assert.equal(await W.frage('app/b.png'), 'b2');
});
test('an old copy in the browser is not kept under a new name', async () => {
  const W = welt({ ...NEU });
  W.N.alt.set('app/a.js', 'a0');
  await W.seite();
  const r = await W.sag('nimm', { p: ['app/a.js'] });
  assert.deepEqual([r.neu, r.fehlt], [1, []]);
  W.N.an = false;
  assert.equal(await W.frage('app/a.js'), 'a1');
  // … nor one whose hash is not the list's (published by another job in between)
  const V = welt({ ...NEU });
  await V.seite();
  await V.sag('kenne', {}); // (the list is there)
  V.N.D['app/a.js'] = 'a9';
  assert.deepEqual((await V.sag('nimm', { p: ['app/a.js'] })).fehlt, ['app/a.js']);
});
test('a thin network: after four seconds the garden that is there opens', async () => {
  const W = await gelegt();
  W.N.D[''] = 'Seite 2';
  W.N.warte = 6000;
  const t = performance.now();
  assert.equal(await W.seite(), 'Seite 1');
  assert.ok(performance.now() - t < 5000);
  assert.equal(await W.frage('app/a.js'), 'a1');
});
test('no list on the site: everything goes past it as if it were not there', async () => {
  const W = await gelegt();
  W.N.ohneListe = true;
  W.N.D['app/a.js'] = 'a2';
  assert.equal(await W.seite(), 'Seite 1');
  assert.equal(await W.frage('app/a.js'), 'a2');
  assert.equal(await W.sag('kenne', { p: ['app/a.js'] }), null);
});
test('what is none of its business it does not touch', async () => {
  const W = await gelegt();
  for (const [p, o] of [['planer/app.js'], ['status/index.html', { mode: 'navigate' }], ['filme/kurz.mp4'], ['plan.json?t=5'], ['https://api.example/x'], ['app/a.js', { method: 'POST' }], ['app/a.js', { kopf: { range: 'bytes=0-' } }], ['planer/?von=ratscher', { mode: 'navigate' }]]) assert.equal(await W.frage(p, o), 'vorbei', p); // prettier-ignore
  assert.equal(await W.frage('?gg&lage=echt', { mode: 'navigate' }), 'Seite 1');
});
test('the fonts come along, and all of it can be thrown away', async () => {
  const W = await gelegt(),
    u = 'https://fonts.gstatic.com/s/plex.woff2';
  await W.sag('schriften', { u: [u, 'https://boese.example/x'] });
  W.N.an = false;
  assert.equal(await W.frage(u), 'schrift ' + u);
  await W.sag('weg');
  assert.equal(W.L.size, 0);
  await assert.rejects(W.seite());
});
