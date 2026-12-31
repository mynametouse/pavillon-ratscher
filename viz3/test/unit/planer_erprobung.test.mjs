// The product test (docs/planer/erprobung.md): the service behind it, the outbox in the browser and the sums of the evaluation, without a browser and without Cloudflare
import test from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from '../../../tools/erprobung/d1.mjs';
import { dienst, sauber, darfStand, STAND, GRENZEN } from '../../planer/erprobung/dienst/dienst.js';
import { satz } from '../../planer/erprobung/dienst/zugang.js';
import { mitImpressum } from '../../planer/erprobung/dienst/seiten.js';
import { ENDE } from '../../planer/erprobung/dienst/schema.js';
import { POST, NAME, saeubere } from '../../planer/erprobung/post.js';
import { werte, umux, mitte, mittel, spanne, geraet, zelle, csv, probe } from '../../planer/erprobung/rechnen.js';
import { AUFGABEN, SCHLUSS, naechste } from '../../planer/erprobung/aufgaben.js';
import { FUNKTIONEN } from '../../src/grund/funktionen.js';

const T0 = Date.UTC(2027, 0, 11, 9),
  W = 'https://gartenprobe.example',
  ID = n => String(n).padStart(24, 'a');
const frage = (env, art, weg, d, kopf = {}, t = T0) =>
  dienst(new Request(W + '/api/' + weg, { method: art, headers: { origin: W, ...kopf }, ...(d === undefined ? {} : { body: typeof d === 'string' ? d : JSON.stringify(d) }) }), env, t);
const neu = () => ({ DB: d1() });
// (an evaluation somebody has already opened: his mark goes along with every question)
const WORT = 'Möhre und Zwiebel';
async function falko(env, t = T0) {
  let r = await frage(env, 'POST', 'passwort', { neu: WORT }, {}, t);
  if (r.status !== 200) r = await frage(env, 'POST', 'anmelden', { wort: WORT }, {}, t);
  return { authorization: 'Bearer ' + (await r.json()).marke };
}

test('what is sent twice is kept once, and the evaluation gets everything', async () => {
  const env = neu(),
    L = [1, 2, 3].map(nr => ({ nr, art: 'schritt', t: T0 - 1000 + nr, d: { id: 'garten' } }));
  for (let i = 0; i < 3; i++) assert.equal((await frage(env, 'POST', 'post', { id: ID(1), von: 'freunde', L })).status, 200);
  const r = await (await frage(env, 'GET', 'auswertung', undefined, await falko(env))).json();
  assert.equal(r.post.length, 3);
  assert.equal(r.leute.length, 1);
  assert.equal(r.leute[0].von, 'freunde');
  assert.equal(r.weiter, null);
});

test('fifty people at the same time: every answer arrives', async () => {
  const env = neu();
  const alle = [];
  for (let p = 1; p <= 50; p++)
    for (let s = 0; s < 6; s++)
      alle.push(frage(env, 'POST', 'post', { id: ID(p), von: 'offen', L: Array.from({ length: 8 }, (_, i) => ({ nr: s * 8 + i + 1, art: 'schritt', t: T0, d: { id: 'x' } })) }));
  for (const r of await Promise.all(alle)) assert.equal(r.status, 200);
  // the evaluation fetches page after page
  const auf = await falko(env);
  let ab = 0, n = 0, leute = 0;
  for (;;) {
    const r = await (await frage(env, 'GET', 'auswertung?ab=' + ab, undefined, auf)).json();
    if (r.leute) leute = r.leute.length;
    n += r.post.length;
    if (!r.weiter) break;
    ab = r.weiter;
  }
  assert.equal(leute, 50);
  assert.equal(n, 50 * 48);
});

test('without the password nobody reads anything, and guessing is slowed down', async () => {
  const env = neu();
  await frage(env, 'POST', 'post', { id: ID(1), von: 'offen', L: [{ nr: 1, art: 'meldung', t: T0, d: { text: 'geheim' } }] });
  for (const [art, weg, d] of [['GET', 'auswertung'], ['GET', 'bild?id=' + ID(1) + '&nr=1'], ['POST', 'weg', { alles: true }]]) {
    const r = await frage(env, art, weg, d);
    assert.equal(r.status, 401);
    assert.ok(!(await r.text()).includes('geheim'));
  }
  // the first to open it sets the password, nobody after him; ten letters at least
  assert.equal((await frage(env, 'POST', 'anmelden', { wort: WORT })).status, 409);
  assert.equal((await frage(env, 'POST', 'passwort', { neu: 'kurz' })).status, 400);
  assert.equal((await (await frage(env, 'GET', 'stand')).json()).eingerichtet, false);
  const auf = await falko(env);
  assert.equal((await frage(env, 'POST', 'passwort', { neu: 'ein anderes Passwort' })).status, 403);
  assert.equal((await frage(env, 'GET', 'auswertung', undefined, auf)).status, 200);
  assert.ok(!(await (await frage(env, 'GET', 'auswertung', undefined, auf)).text()).includes('passwort'), 'not even its traces are handed out');
  assert.ok(!JSON.stringify(env.DB.roh.prepare('SELECT * FROM einstellung').all()).includes('Möhre'));
  assert.equal((await frage(env, 'GET', 'auswertung', undefined, auf, T0 + 13 * 36e5)).status, 401, 'the mark runs out after half a day');
  for (let i = 0; i < GRENZEN.falsch; i++) assert.equal((await frage(env, 'POST', 'anmelden', { wort: 'falsch' + i })).status, 401);
  assert.equal((await frage(env, 'POST', 'anmelden', { wort: WORT })).status, 429);
  assert.equal((await frage(env, 'POST', 'anmelden', { wort: WORT }, {}, T0 + 36e5)).status, 200);
  // changed only by who is inside, and then all other marks are void
  const a2 = await (await frage(env, 'POST', 'passwort', { neu: 'Kohlrabi im Mai' }, auf)).json();
  assert.equal((await frage(env, 'GET', 'auswertung', undefined, auf)).status, 401);
  assert.equal((await frage(env, 'GET', 'auswertung', undefined, { authorization: 'Bearer ' + a2.marke })).status, 200);
});
test('closed until there is an imprint; the imprint stands in the two pages, as text', async () => {
  const env = neu(), auf = await falko(env), E = d => frage(env, 'POST', 'einstellung', d, auf), stand = async () => (await (await frage(env, 'GET', 'stand')).json()).frei;
  assert.equal(await stand(), 'nein');
  assert.equal((await E({ frei: 'ja' })).status, 400);
  assert.equal((await E({ impressum: 'Erika Muster\nMusterstadt' })).status, 400);
  const H = 'a<!--IMPRESSUM--><p>noch nicht</p><!--/IMPRESSUM-->b';
  assert.equal(await mitImpressum(H, env), H);
  assert.equal((await E({ impressum: ' Erika <b>Muster</b>\n\nMusterweg 1\n12345 Musterstadt\nerika@example.org ', frei: 'ja' })).status, 200);
  assert.equal(await stand(), 'ja');
  assert.equal(await mitImpressum(H, env), 'a<p>Erika &#60;b&#62;Muster&#60;/b&#62;<br>Musterweg 1<br>12345 Musterstadt<br><a href="mailto:erika@example.org">erika@example.org</a></p>b');
  // over: who has begun may finish, nobody new comes in, and his browser then falls silent
  const eins = (p, nr) => frage(env, 'POST', 'post', { id: ID(p), von: 'offen', L: [{ nr, art: 'schritt', t: T0, d: {} }] });
  await eins(1, 1);
  assert.equal((await E({ frei: 'aus' })).status, 200);
  assert.equal(await stand(), 'aus');
  assert.deepEqual([(await eins(1, 2)).status, (await eins(2, 1)).status], [200, 410]);
  assert.equal((await E({ frei: 'vielleicht' })).status, 400);
});

test('what does not fit is refused: form, size, foreign pages, unknown kinds', async () => {
  const env = neu(),
    gut = { nr: 1, art: 'schritt', t: T0, d: {} };
  for (const d of ['{', '[]', { id: 'kurz', L: [gut] }, { id: ID(1), L: [] }, { id: ID(1) }, { id: ID(1) + "'; DROP TABLE post", L: [gut] }]) assert.equal((await frage(env, 'POST', 'post', d)).status, 400);
  assert.equal((await frage(env, 'POST', 'post', 'x'.repeat(GRENZEN.koerper + 1))).status, 413);
  assert.equal((await frage(env, 'POST', 'post', { id: ID(1), L: [gut] }, { origin: 'https://boese.example' })).status, 403);
  assert.equal((await frage(env, 'GET', 'gibtesnicht')).status, 404);
  assert.equal(sauber({ nr: 1, art: 'fremd', t: T0 }, T0), null);
  assert.equal(sauber({ nr: 0, art: 'start', t: T0 }, T0), null);
  assert.equal(sauber({ nr: 1, art: 'start', t: T0, d: { x: 'y'.repeat(GRENZEN.eintrag) } }, T0), null);
  assert.equal(sauber({ nr: 1, art: 'start', t: 5 }, T0).t, T0, 'a wrong clock is not believed');
  assert.equal(sauber({ nr: 1, art: 'meldung', t: T0, d: { bild: 'data:text/html;base64,AAAA' } }, T0).bild, null);
});

test('after the promised day everything is deleted by itself, once', async () => {
  const env = neu(), auf = await falko(env), nach = Date.parse(ENDE + 'T23:00:00Z');
  await frage(env, 'POST', 'post', { id: ID(1), von: 'offen', L: [{ nr: 1, art: 'meldung', t: T0, d: { text: 'x' } }] });
  assert.equal((await (await frage(env, 'GET', 'stand', undefined, {}, nach - 2 * 36e5)).json()).frei, 'nein');
  assert.equal(env.DB.roh.prepare('SELECT COUNT(*) AS n FROM post').get().n, 1);
  assert.equal((await (await frage(env, 'GET', 'stand', undefined, {}, nach)).json()).frei, 'aus');
  assert.equal(env.DB.roh.prepare('SELECT COUNT(*) AS n FROM post').get().n, 0);
  assert.equal((await frage(env, 'POST', 'post', { id: ID(1), von: 'offen', L: [{ nr: 2, art: 'start', t: nach, d: {} }] }, {}, nach)).status, 410);
  assert.equal((await frage(env, 'POST', 'anmelden', { wort: WORT }, {}, nach)).status, 200, 'Falko still gets in');
  assert.ok(auf);
});
test('pictures: so many a day, after that the words alone', async () => {
  const env = neu(), alt = GRENZEN.bilderJeTag, bild = 'data:image/jpeg;base64,' + 'A'.repeat(400);
  GRENZEN.bilderJeTag = 2;
  try {
    for (const p of [1, 2, 3]) assert.equal((await frage(env, 'POST', 'post', { id: ID(p), von: 'offen', L: [{ nr: 1, art: 'meldung', t: T0, d: { text: 'x', bild } }] })).status, 200);
  } finally {
    GRENZEN.bilderJeTag = alt;
  }
  assert.deepEqual(env.DB.roh.prepare('SELECT id FROM bild ORDER BY id').all().map(z => z.id), [ID(1), ID(2)]);
  assert.deepEqual(env.DB.roh.prepare('SELECT daten FROM post ORDER BY id').all().map(z => JSON.parse(z.daten).bild), [true, true, false]);
});
test('nobody can fill the database alone', async () => {
  const env = neu();
  const L = n0 => Array.from({ length: GRENZEN.stapel }, (_, i) => ({ nr: n0 + i + 1, art: 'schritt', t: T0, d: {} }));
  let voll = 0;
  for (let i = 0; i < 30; i++) if ((await frage(env, 'POST', 'post', { id: ID(1), L: L(i * GRENZEN.stapel) })).status === 429) voll++;
  assert.ok(voll >= 4);
  assert.ok(env.DB.roh.prepare('SELECT COUNT(*) AS n FROM post').get().n <= GRENZEN.jePerson);
});

test('a tester deletes everything of his own, pictures too, and nothing of anybody else', async () => {
  const env = neu(),
    auf = await falko(env),
    bild = 'data:image/jpeg;base64,' + 'A'.repeat(4000);
  for (const p of [1, 2]) await frage(env, 'POST', 'post', { id: ID(p), L: [{ nr: 1, art: 'meldung', t: T0, d: { text: 'x', bild } }] });
  assert.ok((await (await frage(env, 'GET', `bild?id=${ID(2)}&nr=1`, undefined, auf)).json()).daten === bild);
  assert.equal((await (await frage(env, 'DELETE', 'ich', { id: ID(1) })).json()).weg, 1);
  const z = t => env.DB.roh.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE id = ?`);
  for (const t of ['post', 'bild', 'leute']) assert.deepEqual([z(t).get(ID(1)).n, z(t).get(ID(2)).n], [0, 1], t);
  // the picture does not lie in the entry itself: the evaluation stays small
  assert.ok(!env.DB.roh.prepare('SELECT daten FROM post').get().daten.includes('base64'));
});

test('the address search: all visitors together ask once a second', async () => {
  const env = neu(),
    w = [];
  for (let i = 0; i < 20; i++) w.push((await (await frage(env, 'GET', 'platz')).json()).warte);
  assert.equal(w[0], 0);
  for (let i = 1; i < 20; i++) assert.ok(w[i] - w[i - 1] >= 1000, `${w[i - 1]} → ${w[i]}`);
  assert.equal((await (await frage(env, 'GET', 'platz', undefined, {}, T0 + 60e3)).json()).warte, 0, 'after a quiet minute nobody waits');
});

// ---------------- the two Claude accounts read along, Falko decides ----------------
async function konto(name = 'konto-1', tage = 3) {
  const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { privateKey, eintrag: { konto: name, bis: new Date(T0 + tage * 864e5).toISOString(), schluessel: await crypto.subtle.exportKey('jwk', publicKey) } };
}
async function signiert(env, k, art, weg, d, { t = T0, zeit = t, name = 'k-probe-1', falsch } = {}) {
  const koerper = d === undefined ? '' : JSON.stringify(d),
    u = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, await satz(art, '/api/' + weg, String(zeit), koerper));
  return frage(env, art, weg, d === undefined ? undefined : falsch || koerper, { authorization: `Claude ${name} ${zeit} ${Buffer.from(u).toString('base64url')}` }, t);
}
const mitKonten = K => ({ ...neu(), ZUGANG: async n => K[n] || null });
test('a Claude account reads with its signature: right name, right time, unchanged words, not expired', async () => {
  const k = await konto(), alt = await konto('konto-1', -1), ewig = await konto('konto-1', 400), fremd = await konto('irgendwer'),
    env = mitKonten({ 'k-probe-1': k.eintrag, 'k-alt-001': alt.eintrag, 'k-ewig-01': ewig.eintrag, 'k-fremd-1': fremd.eintrag });
  await frage(env, 'POST', 'post', { id: ID(1), von: 'offen', L: [{ nr: 1, art: 'schluss', t: T0, d: { kann: 5, leicht: 6, mail: 'erika@example.org' } }] });
  await frage(env, 'POST', 'einstellung', { impressum: 'Erika Muster\nMusterweg 1\n12345 Musterstadt\nerika@example.org' }, await falko(env));
  const r = await signiert(env, k, 'GET', 'auswertung');
  assert.equal(r.status, 200);
  const t = await r.text();
  assert.ok(t.includes('leicht') && !t.includes('erika@') && !t.includes('Musterweg'), 'the answers, but no mail address and not where Falko lives');
  assert.ok((await (await frage(env, 'GET', 'auswertung', undefined, await falko(env))).text()).includes('erika@'), 'Falko sees it');
  const S = async (...a) => (await signiert(env, ...a)).status;
  assert.equal(await S(k, 'GET', 'auswertung', undefined, { zeit: T0 - 6 * 60e3 }), 401, 'an old signature');
  assert.equal(await S(alt, 'GET', 'auswertung', undefined, { name: 'k-alt-001' }), 401, 'an expired key');
  assert.equal(await S(ewig, 'GET', 'auswertung', undefined, { name: 'k-ewig-01' }), 401, 'a key without an end');
  assert.equal(await S(fremd, 'GET', 'auswertung', undefined, { name: 'k-fremd-1' }), 401, 'not one of the two accounts');
  assert.equal(await S(alt, 'GET', 'auswertung', undefined, {}), 401, 'the key of another');
  assert.equal(await S(k, 'GET', 'auswertung', undefined, { name: 'k-gibtsnicht' }), 401);
  assert.equal(await S(k, 'POST', 'thema', { titel: 'a' }, { falsch: '{"titel":"b"}' }), 401, 'other words than were signed');
});
test('from a message to an improvement: only Falko says what is built, until he sets it otherwise', async () => {
  const k = await konto('konto-2'), env = mitKonten({ 'k-probe-1': k.eintrag }), auf = await falko(env),
    C = async (d, weg = 'thema') => signiert(env, k, 'POST', weg, d), F = async (d, weg = 'thema') => frage(env, 'POST', weg, d, auf);
  await frage(env, 'POST', 'post', { id: ID(1), L: [{ nr: 1, art: 'meldung', t: T0, d: { text: 'Der Zaun verschwindet' } }] });
  const { id } = await (await C({ titel: 'Zaun verschwindet', was: 'nach dem Drehen', art: 'fehler', schwere: 3, dazu: [[ID(1), 1], ['kaputt', 1]] })).json();
  assert.equal(id, 1);
  assert.equal((await C({ id, stand: 'laeuft' })).status, 403, 'not begun without a click');
  assert.equal((await C({ id, stand: 'verbessern' })).status, 403, 'and nobody releases himself');
  assert.equal((await C({ auto: 'klein' }, 'einstellung')).status, 403);
  assert.equal((await C({ alles: true }, 'weg')).status, 403);
  assert.equal((await F({ id, stand: 'verbessern' })).status, 200);
  assert.equal((await C({ id, stand: 'laeuft' })).status, 200);
  assert.equal((await C({ id, stand: 'fertig', notiz: 'Der Zaun bleibt jetzt stehen.' })).status, 200);
  // the tester hears of it, nobody else does
  const N = async p => (await (await frage(env, 'GET', 'neues?id=' + ID(p))).json()).L;
  assert.deepEqual(await N(1), [{ nr: 1, titel: 'Zaun verschwindet', notiz: 'Der Zaun bleibt jetzt stehen.' }]);
  assert.deepEqual(await N(2), []);
  // with the setting mistakes go without a click, wishes do not – and a wish does not become a mistake on the way
  const w = (await (await C({ titel: 'Teich', art: 'wunsch' })).json()).id;
  assert.equal((await F({ auto: 'fehler' }, 'einstellung')).status, 200);
  assert.equal((await C({ id: w, stand: 'laeuft' })).status, 403);
  assert.equal((await C({ id: w, stand: 'laeuft', art: 'fehler' })).status, 403);
  assert.equal((await C({ id: w, art: 'fehler' })).status, 403, 'not in two steps either');
  assert.equal((await C({ titel: 'Kachel fehlt', art: 'fehler', stand: 'laeuft' })).status, 200);
  assert.equal((await C({ id: w, stand: 'frage' })).status, 200, 'asking is always allowed');
  assert.equal((await C({ id: w, stand: 'laeuft' })).status, 403, 'and an open question is not a yes');
  const a = await (await signiert(env, k, 'GET', 'auswertung')).json();
  assert.equal(a.einstellung.auto, 'fehler'); assert.equal(a.themen[0].wer, 'konto-2'); assert.deepEqual(a.zu, [{ id: ID(1), nr: 1, thema: 1 }]);
  assert.equal((await C({ id: 99, titel: 'x' })).status, 404); assert.equal((await C({ was: 'ohne Titel' })).status, 400);
});
test('the rule by itself: every way from one state to the next', () => {
  const geht = (auto, art, schwere) => STAND.flatMap(a => STAND.filter(b => a !== b && darfStand(a, b, art, schwere, auto)).map(b => a + '>' + b)).filter(z => !z.endsWith('>frage')).sort();
  assert.deepEqual(geht('aus', 'fehler', 3), ['frage>neu', 'laeuft>fertig', 'verbessern>laeuft']);
  assert.deepEqual(geht('fehler', 'fehler', 3), ['frage>neu', 'laeuft>fertig', 'neu>laeuft', 'verbessern>laeuft']);
  assert.deepEqual(geht('klein', 'bedienung', 3), geht('aus', 'wunsch', 1));
  assert.deepEqual(geht('klein', 'bedienung', 2), geht('fehler', 'fehler', 1));
});

// ---------------- the outbox ----------------
function browser(holen, lager = new Map()) {
  const U = [];
  const P = POST.mach({
    lager: { getItem: k => (lager.has(k) ? lager.get(k) : null), setItem: (k, v) => void lager.set(k, v), removeItem: k => void lager.delete(k) },
    holen, jetzt: () => T0, spaeter: f => (U.push(f), U.length),
  });
  return { P, lager, weiter: async () => { for (const f of U.splice(0)) f(); await new Promise(r => setTimeout(r, 5)); } };
}
test('the outbox: nothing is said before somebody takes part, nothing is lost without a connection', async () => {
  const env = neu();
  let netz = false, gefragt = 0;
  const b = browser(async (u, o) => { gefragt++; if (!netz) throw new TypeError('offline'); return dienst(new Request(W + u, { ...o, headers: { ...o.headers, origin: W } }), env, T0); });
  assert.equal(b.P.sag('start', {}), 0);
  assert.equal(b.lager.size, 0);
  b.P.wer('verein', 'schreber');
  for (let i = 0; i < 70; i++) b.P.sag('schritt', { i });
  await b.weiter(); await b.weiter();
  assert.ok(gefragt >= 1); assert.equal(b.P.offen(), 70);
  // the page is closed and opened again: it is all still there
  netz = true;
  const b2 = browser(async (u, o) => dienst(new Request(W + u, { ...o, headers: { ...o.headers, origin: W } }), env, T0), b.lager);
  await b2.P.schick(); await b2.weiter(); await b2.weiter();
  assert.equal(b2.P.offen(), 0);
  assert.equal(env.DB.roh.prepare('SELECT COUNT(*) AS n FROM post').get().n, 70);
  assert.equal(await b2.P.weg(), true);
  assert.equal(b2.lager.size, 0);
  assert.equal(env.DB.roh.prepare('SELECT COUNT(*) AS n FROM post').get().n, 0);
});
test('the outbox: what the service will never take does not wait for ever; a full store costs the picture, not the words', async () => {
  const b = browser(async () => new Response('{}', { status: 400 }));
  b.P.wer('offen'); b.P.sag('meldung', { text: 'a' }); await b.P.schick();
  assert.equal(b.P.offen(), 0);
  const L = new Map(), voll = browser(async () => { throw 0; }, L), alt = L.set.bind(L);
  L.set = (k, v) => { if (v.length > 5000) throw new Error('QuotaExceeded'); return alt(k, v); };
  voll.P.wer('offen'); voll.P.sag('meldung', { text: 'der Zaun fehlt', bild: 'x'.repeat(9000) });
  const s = JSON.parse(L.get(NAME));
  assert.equal(s.post[0].d.text, 'der Zaun fehlt'); assert.equal(s.post[0].d.bild, '');
});
test('no place on earth leaves in a line of error', () => {
  const s = saeubere('Failed https://www.wms.example/dop?BBOX=1289000.1,6601000.2 und https://tiles.example/14/8712/5461.webp bei 50.4711, 10.78234 https://x.example/planer/#garten=1.AbC');
  assert.ok(!/1289000|8712|5461|50\.47|10\.78|AbC/.test(s), s);
  assert.ok(s.includes('https://www.wms.example/dop'));
});

// ---------------- the sums ----------------
test('the sums: UMUX, middle, spread, devices', () => {
  assert.equal(umux(7, 7), 100); assert.equal(umux(1, 1), 0); assert.equal(Math.round(umux(5, 5)), 67);
  assert.equal(mitte([3, 1, 2]), 2); assert.equal(mitte([1, 2, 3, 10]), 2.5); assert.equal(mitte([]), null);
  assert.equal(spanne([4, 5]), null); assert.ok(Math.abs(spanne([4, 5, 6]) - 2.48) < 0.02);
  const UA = {
    'iPhone Safari': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
    'Windows Edge': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36 Edg/143.0',
    'Windows Firefox': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0',
    'Android-Handy Samsung': 'Mozilla/5.0 (Linux; Android 15; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36',
    'Mac Chrome': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36',
  };
  for (const [k, u] of Object.entries(UA)) { const g = geraet(u); assert.equal(g.system + ' ' + g.browser, k); }
  assert.equal(geraet('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.5 Safari/605.1.15', true).system, 'iPad');
});
test('the evaluation: who came how far, what they said, one line per kind of mistake', () => {
  const p = (id, nr, art, d, t = T0 + nr * 60e3) => ({ z: nr, id, nr, art, t, daten: JSON.stringify(d) });
  const r = werte({
    leute: [1, 2, 3].map(i => ({ id: ID(i), von: i < 3 ? 'freunde' : 'offen', seit: T0, zuletzt: T0, n: 5 })),
    post: [
      p(ID(1), 1, 'start', { ua: 'Windows Chrome', garten: 'haus' }), p(ID(1), 2, 'aufgabe', { id: 'garten', note: 6, wie: 'erkannt', dauer: 120000 }), p(ID(1), 3, 'aufgabe', { id: 'stimmt', note: 5, wie: 'selbst' }),
      p(ID(1), 4, 'schluss', { kann: 6, leicht: 6, wirklich: 'ja', gut: 'Der Abend' }), p(ID(1), 5, 'fehler', { text: 'Kachel 12 fehlt', mal: 2 }),
      p(ID(2), 1, 'start', { ua: 'iPhone Safari', garten: 'schreber' }), p(ID(2), 2, 'aufgabe', { id: 'garten', note: 2, wie: 'aus', text: 'Adresse nicht gefunden' }), p(ID(2), 3, 'fehler', { text: 'Kachel 9 fehlt' }), p(ID(2), 4, 'meldung', { art: 'idee', text: 'Teich' }),
      { ...p(ID(3), 1, 'start', {}), daten: 'kaputt' },
    ],
  });
  assert.deepEqual(r.weg.slice(0, 3), [['Begonnen', 3], ['Garten finden', 1], ['Stimmt er?', 1]]);
  assert.equal(r.aufgaben[0].note, 4); assert.equal(r.aufgaben[0].aus, 1); assert.equal(r.aufgaben[0].texte[0].text, 'Adresse nicht gefunden');
  assert.equal(Math.round(r.note), 83); assert.equal(r.fehler.length, 1); assert.deepEqual([r.fehler[0].n, r.fehler[0].wer], [3, 2]);
  assert.equal(r.meldungen[0].text, 'Teich'); assert.equal(r.systeme.length, 3);
});
test('a function that is being tried out: what comes next for whom, and what Falko reads beside its switch', () => {
  const L = [...AUFGABEN, { id: 'spaeter', neu: '2027-01-20' }], alle = Object.fromEntries(AUFGABEN.map(a => [a.id, 'erkannt']));
  assert.equal(naechste(L, {}).id, 'garten');
  assert.equal(naechste(L, { A: alle }).id, 'spaeter');
  assert.equal(naechste(AUFGABEN, { A: { garten: 'erkannt' }, ende: T0 }), null, 'who has finished is not asked again');
  assert.equal(naechste(L, { A: { garten: 'erkannt' }, ende: T0 }).id, 'spaeter', '… but for something new');
  assert.equal(naechste(L, { A: { ...alle, spaeter: 'ohne' }, ende: T0 }), null);
  for (const a of AUFGABEN) if (a.funktion) assert.ok(FUNKTIONEN.da(a.funktion), a.funktion);
  const w = K => werte({ leute: K.map((_, i) => ({ id: ID(i), von: 'offen', seit: T0, zuletzt: T0, n: 1 })), post: K.map((d, i) => ({ id: ID(i), nr: 1, art: 'aufgabe', t: T0, daten: JSON.stringify({ id: 'konto', ...d }) })) });
  assert.equal(probe(w([]), 'mappe'), null);
  assert.equal(probe(w([]), 'konto').satz, 'Im Test hat sie noch niemand ausprobiert.');
  assert.equal(probe(w([{ wie: 'erkannt', note: 6 }]), 'konto').satz, 'Im Test: 1 von 1 Person hat sie benutzt. Wie leicht: 6 von 7 bei 1 Antwort, üblich sind 5,5.');
  const p = probe(w([{ wie: 'erkannt', note: 7 }, { wie: 'selbst', note: 6, text: 'Ging schnell' }, { wie: 'ohne' }, { wie: 'aus', note: 1, text: 'Passwort?' }]), 'konto');
  assert.equal(p.satz, 'Im Test: 2 von 4 Leuten haben sie benutzt, 1 mochte nicht, bei 1 hat es nicht geklappt. Wie leicht: 4,7 von 7 bei 3 Antworten, üblich sind 5,5.');
  assert.deepEqual(p.texte.map(t => t.text), ['Ging schnell', 'Passwort?']);
});

test('the table for Excel: German numbers, no formula gets in', () => {
  assert.equal(zelle(3.456), '3,46'); assert.equal(zelle('=1+1'), "'=1+1"); assert.equal(zelle('a;b'), '"a;b"'); assert.equal(zelle('sagt "ja"\nund'), '"sagt ""ja""\nund"');
  assert.equal(csv([['a', 1.5]]), '\ufeffa;1,5');
});
test('every task and question has what the page needs', () => {
  assert.equal(new Set(AUFGABEN.map(a => a.id)).size, AUFGABEN.length);
  for (const a of AUFGABEN) assert.ok(a.kurz.length <= 16 && a.titel.length <= 34 && a.text.length <= 125, a.id);
  assert.deepEqual(SCHLUSS.slice(0, 2).map(f => f.id), ['kann', 'leicht']);
  assert.ok(mittel([1, 2]) === 1.5);
});
