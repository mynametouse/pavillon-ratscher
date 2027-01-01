// A picture of another website on its way into the planner (planer/erprobung/dienst/bildholer.js, F20): who may ask for one, for what, how often, and what comes back.
// The other websites are played here; nobody outside is asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from '../../../tools/erprobung/d1.mjs';
import { weiche } from '../../planer/konto/dienst/weiche.js';
import { HOLT, vorschau, ziel } from '../../planer/erprobung/dienst/bildholer.js';

const T0 = Date.UTC(2027, 0, 11, 9),
  W = 'https://gartenprobe.example.com',
  HAUS = 'https://mynametouse.github.io',
  ID = n => String(n).padStart(24, 'a'),
  PIN = 'https://i.pinimg.com/736x/ab/cd/ef.jpg',
  JPG = () => new Response(new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]), { headers: { 'content-type': 'image/jpeg', 'content-length': '6' } }); // prettier-ignore
function neu(sagt = JPG, mehr = {}) {
  const env = { DB: d1(), SEITE: 'test', RUFE: [], ...mehr };
  env.holen = async (adr, o) => (env.RUFE.push({ adr, ...o }), sagt(adr));
  return env;
}
const ruf = (env, weg, kopf = {}, t = T0, art = 'GET', d) => weiche(new Request(W + '/api/' + weg, { method: art, headers: { ...kopf }, ...(d ? { body: JSON.stringify(d) } : {}) }), env, t); // prettier-ignore
const tester = (env, n, t = T0) => ruf(env, 'post', { origin: W }, t, 'POST', { id: ID(n), von: 'freunde', L: [{ nr: 1, art: 'schritt', t, d: { id: 'garten' } }] }); // prettier-ignore
const hol = (env, n, u, kopf = {}, t = T0) => ruf(env, `holebild?id=${ID(n)}&u=${encodeURIComponent(u)}`, kopf, t);

test('a tester gets the picture as it is, and nothing of him goes along', async () => {
  const env = neu();
  await tester(env, 1);
  const r = await hol(env, 1, PIN);
  assert.equal(r.status, 200);
  assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [0xff, 0xd8, 0xff, 1, 2, 3]);
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const [q] = env.RUFE;
  assert.equal(q.adr, PIN);
  assert.ok(!JSON.stringify(q).includes(ID(1)) && !/cookie|referer|origin/i.test(Object.keys(q.headers).join()));
});

test('nobody else: no number, a wrong one, another website; on the public site it is not there', async () => {
  const env = neu();
  await tester(env, 1);
  assert.equal((await hol(env, 2, PIN)).status, 403);
  assert.equal((await ruf(env, 'holebild?u=' + encodeURIComponent(PIN))).status, 403);
  assert.equal((await hol(env, 1, PIN, { origin: 'https://boese.example.com' })).status, 403);
  assert.equal((await hol(neu(undefined, { SEITE: 'offen' }), 1, PIN)).status, 404);
  assert.equal(env.RUFE.length, 0);
  // Falko's own garden lies at another address and may read the answer
  const r = await hol(env, 1, PIN, { origin: HAUS });
  assert.equal(r.headers.get('access-control-allow-origin'), HAUS);
  assert.equal((await hol(env, 1, PIN)).headers.get('access-control-allow-origin'), null);
});

test('only public addresses, never one of anybody’s own network, and not itself', async () => {
  for (const u of ['http://i.pinimg.com/a.jpg', 'https://127.0.0.1/a.jpg', 'https://[::1]/a.jpg', 'https://2130706433/a.jpg', 'https://0x7f.1/a.jpg', 'https://localhost/a.jpg', 'https://drucker.local/a.jpg', 'https://intern/a.jpg', 'https://a:b@i.pinimg.com/a.jpg', 'https://i.pinimg.com:8443/a.jpg', 'ftp://x.de/a.jpg', 'data:image/png;base64,AAAA', 'javascript:alert(1)', '', 'https://gartenprobe.pages.dev/api/holebild?u=x', W + '/a.jpg', 'https://x.de/' + 'a'.repeat(2100)]) assert.equal(ziel(u, 'gartenprobe.example.com'), null, u); // prettier-ignore
  for (const u of [PIN, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:AB', 'https://www.obi.de/p/123/gartenhaus', 'https://scontent-fra3-1.cdninstagram.com/v/t51/1_n.jpg?_nc_ht=x']) assert.equal(ziel(u).href, u); // prettier-ignore
  // (a door that leads back into somebody's house: the last address counts, too)
  const env = neu(() => Object.defineProperty(JPG(), 'url', { value: 'https://192.168.1.1/a.jpg' }));
  await tester(env, 1);
  assert.equal((await hol(env, 1, PIN)).status, 502);
});

test('a page gives the picture it names for itself; what is no picture stays away', async () => {
  const S = 'https://www.laden.example.com/gartenhaus',
    seite = bild => `<!doctype html><html><head><title>Haus</title><meta content="${bild}" property="og:image"><meta name="twitter:image" content="/klein.jpg"></head><body>`; // prettier-ignore
  assert.equal(
    vorschau(seite('/bilder/haus.jpg?a=1&amp;b=2'), S),
    'https://www.laden.example.com/bilder/haus.jpg?a=1&b=2'
  );
  assert.equal(vorschau('<meta name="twitter:image" content="https://b.example.com/x.png">', S), 'https://b.example.com/x.png'); // prettier-ignore
  assert.equal(vorschau('<html><head></head>', S), '');
  const html = t => new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  const B = 'https://bilder.laden-beispiel.de/haus.jpg',
    env = neu(u => (u === B ? JPG() : u.endsWith('leer') ? html('<html><head></head>') : u.endsWith('svg') ? new Response('<svg onload="x()"/>', { headers: { 'content-type': 'image/svg+xml' } }) : html(seite(B)))); // prettier-ignore
  await tester(env, 1);
  const r = await hol(env, 1, 'https://www.laden-beispiel.de/gartenhaus');
  assert.equal(r.status, 200);
  assert.deepEqual(env.RUFE.map(q => q.adr), ['https://www.laden-beispiel.de/gartenhaus', B]); // prettier-ignore
  assert.equal((await (await hol(env, 1, 'https://www.laden-beispiel.de/leer')).json()).grund, 'keinbild');
  assert.equal((await hol(env, 1, 'https://www.laden-beispiel.de/a.svg')).status, 415);
  // (a page that names a page that names a page: once is enough)
  const kreis = neu(() => html(seite('https://www.laden-beispiel.de/noch-eine')));
  await tester(kreis, 1);
  assert.equal((await hol(kreis, 1, 'https://www.laden-beispiel.de/eine')).status, 415);
  assert.equal(kreis.RUFE.length, 2);
});

test('too large, not there, too often', async () => {
  const gross = neu(() => new Response('x', { headers: { 'content-type': 'image/png', 'content-length': String(HOLT.groesse + 1) } })); // prettier-ignore
  await tester(gross, 1);
  assert.equal((await hol(gross, 1, PIN)).status, 413);
  const weg = neu(() => new Response('', { status: 403 }));
  await tester(weg, 1);
  assert.deepEqual(await (await hol(weg, 1, PIN)).json(), { ok: false, grund: 'weg' });
  const aus = neu(() => Promise.reject(new Error('netz')));
  await tester(aus, 1);
  assert.equal((await hol(aus, 1, PIN)).status, 502);
  const env = neu();
  await tester(env, 1);
  await tester(env, 2);
  await env.DB.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, ?2)').bind(`bild-${Math.floor(T0 / 864e5)}-${ID(1)}`, HOLT.jeTag).run(); // prettier-ignore
  assert.equal((await hol(env, 1, PIN)).status, 429);
  assert.equal((await hol(env, 2, PIN)).status, 200);
  assert.equal((await hol(env, 1, PIN, {}, T0 + 864e5)).status, 200);
});
