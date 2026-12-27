// Everything at once (src/grund/daten/daten.js) against a made-up place that answers like the services (daten/muster.js). docs/planer/daten.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { MUSTER } from '../../src/grund/daten/muster.js';
import { NETZ } from '../../src/grund/daten/netz.js';

const ORT = { lat: 52.4042, lon: 13.0385 };
const hole = (m, o = {}) => DATEN.hole({ ort: m.ort, grenze: m.grenze }, { holen: m.holen, entziffere: MUSTER.entziffere, stand: '2026-12-27', ...o }); // prettier-ignore

test('a whole place: houses, ground, ways, water, hedge, trees – each once, and the packet is sound', async () => {
  const m = MUSTER.ort(ORT),
    sagt = [],
    r = await hole(m, { meldung: (t, a) => sagt.push([t, a]) }),
    p = DATEN.paket({ id: 'probe', name: 'Probe', ort: m.ort, grenze: m.grenze }, r),
    g = GRUND.lies(p);
  assert.deepEqual(g.fehler, []);
  assert.deepEqual(g.hinweise, []);
  assert.deepEqual(r.hinweise, []);
  const zahl = L => L.reduce((o, d) => ((o[d.typ] = (o[d.typ] || 0) + 1), o), {}),
    B = zahl(r.bestand);
  assert.equal(B.haus, 2, JSON.stringify(B));
  assert.equal(B.baum, 3);
  assert.equal(B.hecke, 1);
  assert.equal(B.zaun, 1);
  assert.equal(B.weg, 1); // the garden path, known to OSM alone
  assert.equal(r.umgebung.haeuser.length, 7);
  assert.equal(r.umgebung.wege.filter(w => w.art === 'strasse').length, 1); // known to both, once
  assert.ok(r.umgebung.wasser.length >= 1);
  assert.ok(r.umgebung.flaechen.some(f => f.art === 'wald'));
  // the houses of the official source have roofs, those of the map did not come a second time
  const haus = r.bestand.find(d => d.typ === 'haus');
  assert.equal(haus.quelle, 'lod2');
  assert.equal(haus.dach, 'sattel');
  assert.ok(haus.flaechen.length === 2);
  assert.ok(r.umgebung.haeuser.every(h => h.quelle === 'lod2' && !h.kennung));
  // the ground as it was made up
  const h = GRUND.hoehe(g.paket);
  for (const [x, y] of [[0, 0], [10, -20], [-12, 20], [100, 90]]) assert.ok(Math.abs(p.ort.hoehe + h(x, y) - m.hoehe(x, y)) < 0.25, `${x} ${y}`); // prettier-ignore
  // sources with names, and how much it took
  assert.equal(r.quellen.length, 4);
  for (const q of r.quellen) assert.ok(q.was && q.von && q.lizenz && /^https:/.test(q.link), JSON.stringify(q));
  assert.ok(r.messung.anfragen >= 6 && r.messung.bytes > 1000);
  assert.ok(DATEN.groesse(p) < 120000, DATEN.groesse(p));
  // the bar only goes forward and ends at 1
  assert.ok(sagt.every((s, i) => !i || s[1] >= sagt[i - 1][1] - 1e-9));
  assert.equal(sagt.at(-1)[1], 1);
});

for (const [host, was] of [
  ['sgx.geodatenzentrum.de', r => r.gelaende && !r.umgebung.haeuser.some(h => h.quelle === 'lod2') && r.bestand.some(d => d.typ === 'baum')], // prettier-ignore
  ['tiles.mapterhorn.com', r => !r.gelaende && r.bestand.some(d => d.typ === 'haus')],
  ['overpass.kumi.systems', r => r.bestand.some(d => d.typ === 'baum')], // (the second server answers)
])
  test(`${host} is down: the rest is there, with a sentence`, async () => {
    const m = MUSTER.ort(ORT);
    m.aus.add(host);
    const r = await hole(m);
    assert.ok(was(r), JSON.stringify(r.hinweise));
    if (host !== 'overpass.kumi.systems') assert.ok(r.hinweise.length >= 1);
    const g = GRUND.lies(DATEN.paket({ id: 'x', name: 'x', ort: m.ort, grenze: m.grenze }, r));
    assert.deepEqual([...g.fehler, ...g.hinweise], []);
  });

test('nothing answers at all: an empty property, sentences, no throw', async () => {
  const m = MUSTER.ort(ORT),
    r = await DATEN.hole({ ort: m.ort, grenze: m.grenze }, { netz: NETZ.mach({ versuche: 1, holen: async () => { throw new TypeError('Failed to fetch'); } }) }); // prettier-ignore
  assert.equal(r.gelaende, null);
  assert.deepEqual(r.bestand, []);
  assert.equal(r.quellen.length, 0);
  assert.ok(r.hinweise.length >= 3);
  assert.deepEqual(GRUND.lies(DATEN.paket({ id: 'x', name: 'x', ort: m.ort, grenze: m.grenze }, r)).fehler, []);
});

test('given up in the middle: it stops and says so', async () => {
  const m = MUSTER.ort(ORT),
    ac = new AbortController(),
    p = hole(m, { abbruch: ac.signal, holen: (u, o) => new Promise((_, weg) => o.signal.addEventListener('abort', () => weg(new Error('aborted')))) }); // prettier-ignore
  setTimeout(() => ac.abort(), 20);
  await assert.rejects(p, { art: 'abbruch' });
});

test('a second try, a time-out, an address asked once', async () => {
  let n = 0;
  const antwort = (status, t) => ({
      ok: status < 400,
      status,
      arrayBuffer: async () => new TextEncoder().encode(t).buffer,
    }),
    netz = NETZ.mach({ holen: async () => (n++ ? antwort(200, '{"a":1}') : antwort(503, '')) });
  assert.deepEqual(await netz.hole('https://a.b/c', 'json'), { a: 1 });
  assert.deepEqual(await netz.hole('https://a.b/c', 'json'), { a: 1 });
  assert.equal(n, 2);
  const zaeh = NETZ.mach({ zeit: 30, versuche: 1, holen: (u, o) => new Promise((_, weg) => o.signal.addEventListener('abort', () => weg(new Error('aborted')))) }); // prettier-ignore
  await assert.rejects(zaeh.hole('https://a.b/c'), { art: 'zeit', dienst: 'a.b' });
  await assert.rejects(NETZ.mach({ holen: async () => antwort(200, '<html>') }).hole('https://a.b/c'), {
    art: 'inhalt',
  });
  assert.equal(await NETZ.mach({ holen: async () => antwort(404, '') }).hole('https://a.b/c'), null);
});
