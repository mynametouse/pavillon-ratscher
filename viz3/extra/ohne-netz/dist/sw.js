// ===================== V62: Falko's garden without a network – the worker beside the page =====================
// Falko plans with the phone in his hand, standing in the garden, and there the network is thin. Only phones and tablets ask for this worker (src/gg/gg_ohne_netz.js); a laptop never sees it.
//
// What it keeps: every file of the site under its hash (dateien.txt, written when the site is published: tools/site_dateien.py), the page itself, and the list that belongs to it.
// What it does:
//   the page       from the network as before, so a new version is there at once; when nothing answers within four seconds, the one it keeps
//   its files      the list is asked for together with the page: a file with the same hash comes from the phone, any other one from the network as before
//   storing        only when the page asks for it (messages below), long after the start, one file after the other, each one checked against its hash
// Nothing here may ever stand between the page and the network: whatever goes wrong, the request goes out as if there were no worker.
const ORT = new URL('./', self.location.href).href,
  DATEIEN = 'ratscher-dateien', // <path>?h=<hash> → the file
  STAND = 'ratscher-stand', // seite, liste: the page that opens without a network, and what belongs to it; jetzt: the list of the page that is open; schrift?u=<address>
  FREMD = /^(planer|status|filme|vorschau|welt-test)(\/|$)/, // (pages of their own under the same address)
  SCHRIFT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
let liste, // the list of the page that is open: Map path → hash; null: there is none; undefined: this worker was woken up again and has to look it up
  unterwegs = null, // … on its way
  nr = 0, // … asked for so many times
  lager = false; // the page that is open came from here

const frist = (p, ms) =>
  new Promise((ja, nein) => (setTimeout(() => nein(new Error('zu langsam')), ms), p.then(ja, nein)));
const lies = t =>
  new Map(t.split('\n').flatMap(z => ((i = z.indexOf(' ')) => (i > 0 ? [[z.slice(i + 1), z.slice(0, i)]] : []))()));
const stand = async n => (await caches.open(STAND)).match(ORT + '?stand=' + n);
const merke = async (n, a) => (await caches.open(STAND)).put(ORT + '?stand=' + n, a);
const vergiss = async n => (await caches.open(STAND)).delete(ORT + '?stand=' + n);

async function holeListe() {
  const ich = ++nr;
  let t = null;
  try {
    const a = await frist(fetch(ORT + 'dateien.txt', { cache: 'no-cache' }), 5000);
    if (a.ok) t = await a.text();
  } catch (e) {}
  // (meanwhile the page may have opened from here, with the list that belongs to it: an answer that never came does not take that away)
  if (ich === nr) await (t === null ? vergiss('jetzt') : merke('jetzt', new Response(t)));
  if (ich === nr) liste = t === null ? null : lies(t);
  return liste;
}
async function dieListe() {
  if (unterwegs) return unterwegs;
  if (liste === undefined) {
    const a = await stand('jetzt');
    if (a && liste === undefined) lager = a.headers.get('x-lager') === '1';
    if (liste === undefined) liste = a ? lies(await a.text()) : null;
  }
  return liste;
}
async function seite(r) {
  const u = (unterwegs = holeListe());
  u.then(() => unterwegs === u && (unterwegs = null));
  const da = await stand('seite');
  if (!da) return ((lager = false), fetch(r));
  try {
    const a = await frist(fetch(r), 4000);
    if (!a.ok && a.type !== 'opaqueredirect') throw new Error(a.status);
    lager = false;
    return a;
  } catch (e) {
    nr++;
    unterwegs = null;
    const t = await (await stand('liste')).text();
    liste = lies(t);
    lager = true;
    await merke('jetzt', new Response(t, { headers: { 'x-lager': '1' } }));
    return da;
  }
}
async function datei(r, p) {
  try {
    const L = await dieListe(),
      h = L && L.get(p),
      a = h && (await (await caches.open(DATEIEN)).match(ORT + p + '?h=' + h));
    if (a) return a;
  } catch (e) {}
  return fetch(r);
}
async function schrift(r) {
  try {
    const a = await (await caches.open(STAND)).match(ORT + '?schrift=' + encodeURIComponent(r.url));
    if (a) return a;
  } catch (e) {}
  return fetch(r);
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  if (SCHRIFT.test(r.url)) return e.respondWith(schrift(r));
  if (!r.url.startsWith(ORT)) return;
  const p = r.url.slice(ORT.length).split('#')[0];
  if (r.mode === 'navigate') {
    if (/^(index\.html)?(\?|$)/.test(p)) e.respondWith(seite(r));
    return;
  }
  if (p && !p.includes('?') && !FREMD.test(p)) e.respondWith(datei(r, decodeURI(p)));
});

// ---------------- storing ----------------
// the hash git gives a file (what the list says of it, the first ten signs)
async function pruefe(b, h) {
  const k = new TextEncoder().encode(`blob ${b.byteLength}\0`),
    a = new Uint8Array(k.length + b.byteLength);
  a.set(k);
  a.set(new Uint8Array(b), k.length);
  const s = [...new Uint8Array(await crypto.subtle.digest('SHA-1', a))]
    .map(v => v.toString(16).padStart(2, '0'))
    .join('');
  return s.startsWith(h);
}
// what the browser has of it already, else anew: only what has the right hash is kept → { b, art } or null
async function echt(url, h) {
  for (const cache of ['force-cache', 'reload']) {
    const a = await fetch(url, { cache });
    if (!a.ok) return null;
    const b = await a.arrayBuffer();
    if (await pruefe(b, h)) return { b, art: a.headers.get('content-type') || 'application/octet-stream' };
  }
  return null;
}
const antwort = q =>
  new Response(q.b, { headers: { 'content-type': q.art, 'content-length': String(q.b.byteLength) } });
const TU = {
  // of these paths: which ones does the list know (the page asks for whole folders as a pattern, too)
  async kenne({ p = [], muster = '' }) {
    // (the very first visit: the page was there before this worker)
    const L = (await dieListe()) || (lager ? null : await holeListe());
    if (!L) return null;
    const M = muster && new RegExp(muster);
    return [...new Set([...p.filter(q => L.has(q)), ...(M ? [...L.keys()].filter(q => M.test(q)) : [])])];
  },
  // a handful of files → how many bytes of them came anew, and which ones could not be had
  async nimm({ p }) {
    const L = await dieListe(),
      c = await caches.open(DATEIEN),
      F = { neu: 0, b: 0, fehlt: [] };
    if (!L) return null;
    for (const q of p) {
      const h = L.get(q),
        k = ORT + q + '?h=' + h;
      if (!h || (await c.match(k))) continue;
      const a = await echt(ORT + q, h);
      if (!a) F.fehlt.push(q);
      else (await c.put(k, antwort(a)), F.neu++, (F.b += a.b.byteLength));
    }
    return F;
  },
  async schriften({ u }) {
    const c = await caches.open(STAND);
    for (const url of u) {
      if (!SCHRIFT.test(url) || (await c.match(ORT + '?schrift=' + encodeURIComponent(url)))) continue;
      const a = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (a.ok) await c.put(ORT + '?schrift=' + encodeURIComponent(url), a);
    }
    return true;
  },
  // all of it is there: from now on this is the garden that opens without a network. Only now what belonged to the one before goes
  async fertig({ p }) {
    const L = await dieListe(),
      c = await caches.open(DATEIEN);
    if (!L || lager) return null; // (this page came from here: there is nothing newer)
    const da = new Set((await c.keys()).map(r => r.url)),
      k = q => ORT + encodeURI(q) + '?h=' + L.get(q);
    if (p.some(q => L.has(q) && !da.has(k(q)) && !da.has(ORT + q + '?h=' + L.get(q)))) return null;
    const s = await echt(ORT, L.get('index.html'));
    if (!s) return null;
    await merke('seite', antwort(s));
    await merke('liste', new Response([...L].map(([q, h]) => h + ' ' + q).join('\n')));
    const gilt = new Set([...L.keys()].flatMap(q => [k(q), ORT + q + '?h=' + L.get(q)]));
    let b = s.b.byteLength,
      n = 1;
    for (const r of await c.keys()) {
      if (!gilt.has(r.url)) await c.delete(r);
      else (n++, (b += +(await c.match(r)).headers.get('content-length') || 0));
    }
    return { n, b };
  },
  async woher() {
    await dieListe();
    return { lager, da: !!(await stand('seite')) };
  },
  async weg() {
    await caches.delete(DATEIEN);
    await caches.delete(STAND);
    liste = null;
    return true;
  },
};
self.addEventListener('message', e => {
  const { was, ...o } = e.data || {},
    an = e.ports && e.ports[0];
  if (!an || !TU[was]) return;
  e.waitUntil(
    TU[was](o).then(
      r => an.postMessage({ r }),
      f => an.postMessage({ r: null, fehler: String(f) })
    )
  );
});
