// laufzeit.mjs <address>: asks the service of the product test what a tester, Falko and a stranger ask (laufzeit.sh)
import assert from 'node:assert/strict';
const W = process.argv[2],
  id = p => 'probe' + String(p).padStart(19, '0'),
  sag = async (art, weg, d, kopf = {}) => {
    const r = await fetch(W + weg, { method: art, redirect: 'manual', headers: { ...(d ? { 'content-type': 'application/json' } : {}), ...kopf }, ...(d ? { body: JSON.stringify(d) } : {}) });
    const t = await r.text();
    return { s: r.status, t, k: r.headers, j: /json/.test(r.headers.get('content-type') || '') ? JSON.parse(t) : null };
  };
for (let i = 0; ; i++) {
  try {
    await fetch(W + '/404.html');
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
  assert.match((await sag('GET', '/impressum')).t, /bevor der Test beginnt/);
  assert.equal((await sag('POST', '/api/einstellung', { frei: 'ja' }, auf)).s, 400);
  const r = await sag('POST', '/api/einstellung', { impressum: 'Erika Muster\nMusterweg 1\n12345 Musterstadt\nerika@example.org', frei: 'ja' }, auf);
  assert.equal(r.s, 200, r.t);
  for (const s of ['/impressum', '/datenschutz']) {
    const p = await sag('GET', s);
    assert.ok(p.s === 200 && /Erika Muster<br>/.test(p.t) && !/bevor der Test beginnt/.test(p.t) && /text\/html/.test(p.k.get('content-type')), s + ' ' + p.s);
  }
  assert.equal((await sag('GET', '/api/stand')).j.frei, 'ja');
});
await mal('an invitation leads to the first page', async () => {
  const r = await sag('GET', '/freunde');
  assert.ok(r.s === 302 && r.k.get('location') === '/?von=freunde', r.s + ' ' + r.k.get('location'));
  assert.equal((await sag('GET', '/gibt/es/nicht')).s, 404);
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
process.exit(0);
