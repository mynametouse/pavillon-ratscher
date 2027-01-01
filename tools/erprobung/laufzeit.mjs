// laufzeit.mjs <test site> <public site>: asks the services what a tester, Falko, somebody with an account and a stranger ask (laufzeit.sh)
import assert from 'node:assert/strict';
import { schluessel } from '../../viz3/planer/konto/schluessel.js';
const W = process.argv[2],
  O = process.argv[3],
  id = p => 'probe' + String(p).padStart(19, '0'),
  sag = async (art, weg, d, kopf = {}) => {
    const r = await fetch((/^http/.test(weg) ? '' : W) + weg, { method: art, redirect: 'manual', headers: { ...(d ? { 'content-type': 'application/json' } : {}), ...kopf }, ...(d ? { body: JSON.stringify(d) } : {}) });
    const t = await r.text();
    return { s: r.status, t, k: r.headers, j: /json/.test(r.headers.get('content-type') || '') ? JSON.parse(t) : null };
  };
for (let i = 0; ; i++) {
  try {
    await Promise.all([W, O].map(w => fetch(w + '/404.html')));
    break;
  } catch (e) {
    if (i > 90) throw new Error('the runtime does not come up');
    await new Promise(r => setTimeout(r, 1000));
  }
}
const mal = async (was, f) => {
  const t = performance.now();
  await f();
  console.log(`OK   ${was} (${Math.round(performance.now() - t)} ms)`);
};
let auf;
await mal('an empty database makes its tables by itself', async () => assert.deepEqual((await sag('GET', '/api/stand')).j, { frei: 'nein', eingerichtet: false }));
await mal('the first password', async () => {
  const r = await sag('POST', '/api/passwort', { neu: 'Kohlrabi im Mai' });
  assert.equal(r.s, 200, r.t);
  auf = { authorization: 'Bearer ' + r.j.marke };
  assert.equal((await sag('POST', '/api/passwort', { neu: 'ein anderes Passwort' })).s, 403);
  assert.equal((await sag('POST', '/api/anmelden', { wort: 'falsch falsch' })).s, 401);
  assert.equal((await sag('POST', '/api/anmelden', { wort: 'Kohlrabi im Mai' })).s, 200);
});
await mal('the imprint in its two pages', async () => {
  assert.match((await sag('GET', '/impressum')).t, /Name und Anschrift stehen hier/);
  assert.equal((await sag('POST', '/api/einstellung', { frei: 'ja' }, auf)).s, 400);
  const r = await sag('POST', '/api/einstellung', { impressum: 'Erika Muster\nMusterweg 1\n12345 Musterstadt\nerika@example.org', frei: 'ja' }, auf);
  assert.equal(r.s, 200, r.t);
  for (const s of ['/impressum', '/datenschutz']) {
    const p = await sag('GET', s);
    assert.ok(p.s === 200 && /Erika Muster<br>/.test(p.t) && !/Name und Anschrift stehen hier/.test(p.t) && /text\/html/.test(p.k.get('content-type')), s + ' ' + p.s);
  }
  assert.equal((await sag('GET', '/api/stand')).j.frei, 'ja');
});
await mal('an invitation leads to the first page', async () => {
  const r = await sag('GET', '/freunde');
  assert.ok(r.s === 302 && r.k.get('location') === '/?von=freunde', r.s + ' ' + r.k.get('location'));
  assert.equal((await sag('GET', '/gibt/es/nicht')).s, 404);
});
await mal('exact copies out of pictures: closed as long as there is no key, and open on no other site', async () => {
  assert.deepEqual((await sag('GET', '/api/nachbau?id=' + id(1))).j, { ok: false, grund: 'zu' });
  assert.equal((await sag('POST', '/api/nachbau?id=' + id(1), { x: 1 })).s, 503);
  assert.equal((await sag('GET', O + '/api/nachbau?id=' + id(1))).s, 404);
  // (a picture of another website: only for who takes part, and not on the public site)
  assert.deepEqual((await sag('GET', '/api/holebild?u=https%3A%2F%2Fi.pinimg.com%2Fa.jpg&id=' + 'z'.repeat(24))).j, { ok: false, grund: 'wer' });
  assert.equal((await sag('GET', O + '/api/holebild?u=https%3A%2F%2Fi.pinimg.com%2Fa.jpg&id=' + id(1))).s, 404);
});
const bild = 'data:image/jpeg;base64,' + 'A'.repeat(2e5);
await mal('fifty people at once, six bundles each, every tenth with a picture', async () => {
  const L = await Promise.all(
    Array.from({ length: 300 }, (_, i) => {
      const p = i % 50,
        b = Math.floor(i / 50);
      return sag('POST', '/api/post', { id: id(p), von: 'verein', L: [0, 1, 2, 3].map(k => ({ nr: b * 4 + k + 1, art: k ? 'schritt' : 'meldung', t: Date.now(), d: k ? { id: 'garten' } : { text: 'Größe', ...(p % 10 || b ? {} : { bild }) } })) });
    })
  );
  assert.deepEqual([...new Set(L.map(r => r.s))], [200], L.find(r => r.s !== 200)?.t);
});
await mal('the evaluation has them all, page after page', async () => {
  let ab = 0,
    n = 0,
    erst = null;
  for (;;) {
    const r = await sag('GET', '/api/auswertung?ab=' + ab, null, auf);
    assert.equal(r.s, 200, r.t);
    erst = erst || r.j;
    n += r.j.post.length;
    if (!r.j.weiter) break;
    ab = r.j.weiter;
  }
  assert.equal(n, 1200);
  assert.ok(erst.leute.length === 50 && erst.leute.every(l => l.n === 24 && l.von === 'verein'));
  assert.equal((await sag('GET', `/api/bild?id=${id(10)}&nr=1`, null, auf)).j.daten.length, bild.length);
});
await mal('rebuilt things: twenty laid down at once, list and plans for everybody, one hidden, none on the public site', async () => {
  const plan = i => JSON.stringify({ v: 1, size: [1 + i / 10, 1, 1], mats: { h: { kind: 'wood', color: '#a9794e' } }, parts: Array.from({ length: 120 }, (_, k) => ({ is: 'box', at: [0, 0.005 + k / 100, 0], size: [1, 0.01, 0.5], mat: 'h' })) }),
    L = await Promise.all(Array.from({ length: 20 }, (_, i) => sag('POST', '/api/ding?id=' + id(i), { plan: plan(i), name: 'Gartenbank', kat: 'dinge/sitzen', was: 'bank-' + i, mass: [1, 1, 1], farbe: 'a9794e', view: { turn: 20, tilt: 10 }, sprache: 'de' })));
  assert.ok(L.every(r => r.s === 200 && r.j.neu), L.find(r => r.s !== 200 || !r.j.neu)?.t);
  const liste = async () => (await sag('GET', '/api/dinge')).j.L, N = (await liste()).map(z => z[0]);
  assert.equal(new Set(N).size, 20);
  assert.equal(Object.keys((await sag('GET', '/api/dinge?nr=' + N)).j.P).length, 12);
  assert.equal((await sag('POST', '/api/dinge', { nr: N[3], stand: 'weg' })).s, 401);
  assert.equal((await sag('POST', '/api/dinge', { nr: N[3], stand: 'weg', name: 'Alte Bank' }, auf)).s, 200);
  assert.ok((await liste()).length === 19 && (await sag('GET', '/api/dinge?alle=1', null, auf)).j.L.find(e => e.nr === N[3]).name === 'Alte Bank');
  assert.equal((await sag('GET', O + '/api/dinge')).s, 404);
});
await mal('fifty address searches take turns', async () => {
  const L = (await Promise.all(Array.from({ length: 50 }, () => sag('GET', '/api/platz')))).map(r => r.j.warte).sort((a, b) => a - b);
  assert.ok(L[49] > 48 * 1100 - 3000 && new Set(L.map(z => Math.round(z / 1100))).size > 45, L.join());
});
await mal('a stranger reads nothing, another website writes nothing, a forged signature is none', async () => {
  assert.equal((await sag('GET', '/api/auswertung')).s, 401);
  assert.equal((await sag('POST', '/api/post', { id: id(99), L: [{ nr: 1, art: 'start', t: Date.now(), d: {} }] }, { origin: 'https://example.org' })).s, 403);
  assert.equal((await sag('GET', '/api/auswertung', null, { authorization: `Claude probe-konto ${Date.now()} ${'A'.repeat(86)}` })).s, 401);
});
await mal('a tester deletes everything of his own', async () => {
  assert.equal((await sag('DELETE', '/api/ich', { id: id(10) })).j.weg, 24);
  assert.equal((await sag('GET', `/api/bild?id=${id(10)}&nr=1`, null, auf)).s, 404);
});
await mal('it is over: nobody new', async () => {
  await sag('POST', '/api/einstellung', { frei: 'aus' }, auf);
  assert.equal((await sag('POST', '/api/post', { id: id(98), L: [{ nr: 1, art: 'start', t: Date.now(), d: {} }] })).s, 410);
});
// ---------------- accounts, one database for both sites ----------------
// somebody's browser: keeps its cookies
const browser = wo => {
  const K = new Map();
  return async (art, weg, d, kopf = {}) => {
    const r = await sag(art, wo + weg, d, { ...(K.size ? { cookie: [...K].map(([k, v]) => `${k}=${v}`).join('; ') } : {}), ...kopf });
    for (const z of r.k.getSetCookie()) K.set(...z.split(';')[0].split('='));
    return r;
  };
};
const wer = async (n, wort = 'Amsel Regen Spaten') => ({ mail: `mensch${n}@example.org`, schluessel: await schluessel(`mensch${n}@example.org`, wort, 1) });
await mal('fifty accounts at once, three gardens each, and nobody has the garden of another', async () => {
  const daten = 'gz:' + 'A'.repeat(60000),
    L = await Promise.all(
      Array.from({ length: 50 }, async (_, n) => {
        const B = browser(W);
        assert.equal((await B('POST', '/api/konto/neu', await wer(n))).s, 200, 'account ' + n);
        for (let g = 0; g < 3; g++) assert.equal((await B('PUT', '/api/garten/g-nr-' + g, { auf: 0, t: Date.now(), daten: daten + n })).s, 200);
        for (let v = 1; v < 4; v++) assert.equal((await B('PUT', '/api/garten/g-nr-0', { auf: v, t: Date.now(), daten: daten + n + '-' + v })).j.v, v + 1);
        assert.equal((await B('PUT', '/api/garten/g-nr-0', { auf: 2, t: Date.now(), daten })).s, 409);
        return [(await B('GET', '/api/garten')).j.L.length, (await B('GET', '/api/garten/g-nr-0')).j.daten.slice(60003)];
      })
    );
  assert.deepEqual(L, L.map((_, n) => [3, n + '-3']));
});
await mal('the same account on the public site, where accounts are not released yet; the imprint of the test', async () => {
  const B = browser(O);
  assert.match((await B('GET', '/')).t, /bald los/);
  assert.match((await B('GET', '/planer/')).t, /bald los/);
  assert.equal((await B('GET', '/?ansehen')).s, 302);
  assert.match((await B('GET', '/planer/')).t, /<title>Planer/);
  assert.match((await B('GET', '/impressum')).t, /Erika Muster<br>/);
  assert.ok(!(await B('GET', '/api/ich')).j.an.includes('konto'));
  assert.equal((await B('POST', '/api/konto/an', await wer(7))).s, 200);
  assert.equal((await B('GET', '/api/ich')).j.konto.mail, 'mensch7@example.org');
  assert.equal((await B('GET', '/api/garten')).j.L.length, 3);
  assert.equal((await B('GET', '/api/verwaltung')).s, 404);
});
await mal('Falko switches: a function for one account, one for everybody, the public site open', async () => {
  const tu = async d => (await sag('POST', '/api/verwaltung', d, auf)).s,
    v = (await sag('GET', '/api/verwaltung', null, auf)).j;
  assert.deepEqual([v.zahlen, v.fassung, v.konten.length], [{ konten: 50, tester: 50, gaerten: 150, liste: 0 }, { test: 'probe', offen: 'probe' }, 50]);
  assert.equal(await tu({ tu: 'recht', konto: v.konten.find(k => k.mail === 'mensch7@example.org').id, funktion: 'konto', an: true }), 200);
  const B = browser(O), C = browser(O);
  await B('POST', '/api/konto/an', await wer(7));
  await C('POST', '/api/konto/an', await wer(8));
  assert.deepEqual([(await B('GET', '/api/ich')).j.an.includes('konto'), (await C('GET', '/api/ich')).j.an.includes('konto')], [true, false]);
  assert.equal(await tu({ tu: 'funktion', id: 'konto', stand: 'frei' }), 200);
  assert.ok((await C('GET', '/api/ich')).j.an.includes('konto'));
  assert.equal(await tu({ tu: 'recht', konto: 'tester', funktion: 'mappe', an: true }), 200);
  assert.equal((await C('GET', '/api/ich')).j.konto.zusatz.join(), 'mappe');
  assert.equal(await tu({ tu: 'einstellung', offen: 'ja' }), 200);
  assert.equal((await browser(O)('GET', '/')).k.get('location'), '/planer/');
});
await mal('a code for another device, a new password, an account deleted', async () => {
  const A = browser(W), B = browser(W), C = browser(W);
  await A('POST', '/api/konto/an', await wer(9));
  const { code } = (await A('POST', '/api/konto/geraet', {})).j;
  assert.equal((await B('POST', '/api/konto/einmal', { code })).s, 200);
  assert.equal((await C('POST', '/api/konto/einmal', { code })).s, 410);
  const alt = await wer(9), neu = await wer(9, 'Neun rote Kannen');
  assert.equal((await A('POST', '/api/konto/aendere', { schluessel: alt.schluessel, mail: alt.mail, neu: neu.schluessel })).s, 200);
  assert.equal((await B('GET', '/api/garten')).s, 401);
  assert.equal((await C('POST', '/api/konto/an', alt)).s, 401);
  assert.equal((await A('POST', '/api/konto/weg', neu)).s, 200);
  assert.equal((await C('POST', '/api/konto/an', neu)).s, 401);
  assert.equal((await sag('GET', '/api/verwaltung', null, auf)).j.zahlen.konten, 49);
});
process.exit(0);
