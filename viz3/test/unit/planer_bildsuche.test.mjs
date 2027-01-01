// The door to Pixabay (planer/erprobung/dienst/bildsuche.js): who may ask, what goes there, what comes back, and that the same words are asked once a day. Pixabay is played here; nobody outside
// is asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from '../../../tools/erprobung/d1.mjs';
import { weiche } from '../../planer/konto/dienst/weiche.js';
import { SUCHT, lies } from '../../planer/erprobung/dienst/bildsuche.js';

const T0 = Date.UTC(2027, 0, 11, 9),
  W = 'https://gartenprobe.example.com',
  HAUS = 'https://mynametouse.github.io',
  ID = n => String(n).padStart(24, 'a'),
  foto = (i, mehr = {}) => ({ id: 1000 + i, pageURL: `https://pixabay.com/photos/haus-${1000 + i}/`, type: 'photo', tags: 'gartenhaus, garten, holz', previewURL: `https://cdn.pixabay.com/photo/${i}_150.jpg`, webformatURL: `https://pixabay.com/get/g${i}_640.jpg`, largeImageURL: `https://pixabay.com/get/g${i}_1280.jpg`, imageWidth: 4000, imageHeight: 3000, user: 'Erna', ...mehr }), // prettier-ignore
  PIX = L => () => Response.json({ total: 99, totalHits: 99, hits: L });
function neu(sagt = PIX([foto(1), foto(2)]), mehr = {}) {
  const env = { DB: d1(), SEITE: 'test', PIXABAY_API_KEY: '123-geheim', RUFE: [], PAUSEN: [], ...mehr };
  env.warte = async ms => void env.PAUSEN.push(ms);
  env.holen = async (adr, o) => (env.RUFE.push(new URL(adr)), sagt(adr, o));
  return env;
}
const ruf = (env, weg, kopf = {}, t = T0, art = 'GET', d) => weiche(new Request(W + '/api/' + weg, { method: art, headers: { ...kopf }, ...(d ? { body: JSON.stringify(d) } : {}) }), env, t); // prettier-ignore
const tester = (env, n, t = T0) => ruf(env, 'post', { origin: W }, t, 'POST', { id: ID(n), von: 'freunde', L: [{ nr: 1, art: 'schritt', t, d: { id: 'garten' } }] }); // prettier-ignore
const such = (env, n, q, mehr = '', kopf = {}, t = T0) => ruf(env, `bildsuche?id=${ID(n)}&q=${encodeURIComponent(q)}${mehr}`, kopf, t); // prettier-ignore

test('words go to Pixabay with the key, nothing of the tester; pictures come back and no key', async () => {
  const env = neu();
  await tester(env, 1);
  const r = await such(env, 1, '  Gartenhaus aus   Holz ', '&sprache=de&seite=1'),
    t = await r.text(),
    j = JSON.parse(t);
  assert.equal(r.status, 200);
  const q = Object.fromEntries(env.RUFE[0].searchParams);
  assert.deepEqual(q, { key: '123-geheim', q: 'gartenhaus aus holz', lang: 'de', image_type: 'photo', safesearch: 'true', per_page: String(SUCHT.je), page: '1' }); // prettier-ignore
  assert.ok(!env.RUFE[0].href.includes(ID(1)) && !t.includes('geheim'));
  assert.equal(j.L.length, 2);
  assert.deepEqual(j.L[0], { nr: 1001, klein: 'https://cdn.pixabay.com/photo/1__340.jpg', winzig: 'https://cdn.pixabay.com/photo/1_150.jpg', gross: 'https://pixabay.com/get/g1_1280.jpg', b: 4000, h: 3000, worte: 'gartenhaus, garten, holz', von: 'Erna', url: 'https://pixabay.com/photos/haus-1001/' }); // prettier-ignore
});

test('the same words once a day, whoever asks; another page and another language are another question', async () => {
  const env = neu();
  await tester(env, 1);
  await tester(env, 2);
  await such(env, 1, 'Teich');
  const b = await (await such(env, 2, 'teich ')).json();
  assert.equal(b.L.length, 2);
  assert.equal(env.RUFE.length, 1);
  await such(env, 1, 'Teich', '&seite=2');
  await such(env, 1, 'Teich', '&sprache=en');
  assert.deepEqual(env.RUFE.map(u => [u.searchParams.get('page'), u.searchParams.get('lang')]), [['1', 'de'], ['2', 'de'], ['1', 'en']]); // prettier-ignore
  // (its addresses live for a day: then it is asked again, and the old answers are gone. Nowhere stands who asked)
  await such(env, 2, 'Teich', '', {}, T0 + 864e5);
  assert.equal(env.RUFE.length, 4);
  const R = (await env.DB.prepare('SELECT * FROM suche').all()).results;
  assert.deepEqual(R.map(z => z.wort), ['de 1 teich']); // prettier-ignore
  assert.ok(
    !JSON.stringify(R).includes(ID(1)) && !JSON.stringify(R).includes(ID(2)) && !JSON.stringify(R).includes('geheim')
  );
});

test('nobody else, nothing to look for, no key, and on the public site it is not there', async () => {
  const env = neu();
  await tester(env, 1);
  assert.equal((await such(env, 2, 'Teich')).status, 403);
  assert.equal((await such(env, 1, 'Teich', '', { origin: 'https://boese.example.com' })).status, 403);
  assert.equal((await such(env, 1, ' 123 ')).status, 400);
  assert.equal(env.RUFE.length, 0);
  const ohne = neu(undefined, { PIXABAY_API_KEY: '' });
  await tester(ohne, 1);
  assert.deepEqual(await (await such(ohne, 1, 'Teich')).json(), { ok: false, grund: 'zu' });
  assert.equal((await such(neu(undefined, { SEITE: 'offen' }), 1, 'Teich')).status, 404);
  assert.equal((await such(env, 1, 'Teich', '', { origin: HAUS })).headers.get('access-control-allow-origin'), HAUS);
});

test('it does not answer, it has no more pages, and somebody asks too often', async () => {
  const weg = neu(() => new Response('[ERROR 429]', { status: 429, headers: { 'X-RateLimit-Limit': '100', 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset': '7' } })); // prettier-ignore
  await tester(weg, 1);
  assert.deepEqual(await (await such(weg, 1, 'Teich')).json(), {
    ok: false,
    grund: 'weg',
    dort: 429,
    grenze: '100 0 7',
  });
  assert.deepEqual([weg.RUFE.length, weg.PAUSEN], [3, SUCHT.pausen], 'asked again twice, after a breath');
  // (… and then it answers)
  let n = 0;
  const gleich = neu(() => (n++ ? PIX([foto(1)])() : new Response('', { status: 429 })));
  await tester(gleich, 1);
  assert.deepEqual([(await (await such(gleich, 1, 'Teich')).json()).L.length, gleich.PAUSEN.length], [1, 1]);
  const aus = neu(() => Promise.reject(new Error('netz')));
  await tester(aus, 1);
  assert.equal((await such(aus, 1, 'Teich')).status, 502);
  const ende = neu(() => new Response('[ERROR 400] "page" is out of valid range.', { status: 400 }));
  await tester(ende, 1);
  assert.deepEqual(await (await such(ende, 1, 'Teich', '&seite=9')).json(), { ok: true, L: [], alle: 0 });
  assert.equal((await such(ende, 1, 'Teich')).status, 502);
  const env = neu();
  await tester(env, 1);
  await env.DB.prepare('INSERT INTO zaehler (name, wert) VALUES (?1, ?2)').bind(`suche-${Math.floor(T0 / 864e5)}-${ID(1)}`, SUCHT.jeTag).run(); // prettier-ignore
  assert.deepEqual(await (await such(env, 1, 'Teich')).json(), { ok: false, grund: 'heute' });
  assert.equal((await such(env, 1, 'Teich', '', {}, T0 + 864e5)).status, 200);
});

test('only addresses of Pixabay itself come back', () => {
  const L = lies({ hits: [foto(1, { largeImageURL: 'https://boese.example.com/a.jpg' }), foto(2, { previewURL: 'http://cdn.pixabay.com/photo/x_150.jpg' }), foto(3, { pageURL: 'javascript:alert(1)' }), foto(4), null].filter(Boolean) }); // prettier-ignore
  assert.deepEqual(L.map(e => e.nr), [1004]); // prettier-ignore
  assert.deepEqual(lies(null), []);
});
