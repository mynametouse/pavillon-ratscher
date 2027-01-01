// The true roofs come anew each time a garden is opened and are never kept (src/grund/daten/frisch.js), against the made-up services of daten/muster.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { FRISCH } from '../../src/grund/daten/frisch.js';
import { MUSTER } from '../../src/grund/daten/muster.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';

const ORT = { lat: 52.4042, lon: 13.0385 };
const haeuser = p => p.bestand.filter(d => d.typ === 'haus');
async function lage() {
  const m = MUSTER.ort(ORT),
    netz = { holen: m.holen, entziffere: MUSTER.entziffere, pause: async () => {} },
    hier = { ort: m.ort, grenze: m.grenze },
    mach = async daecher => GRUND.lies(DATEN.paket({ id: 'probe', name: 'Probe', ...hier }, await DATEN.hole(hier, { ...netz, daecher }))).paket; // prettier-ignore
  return { m, netz, behalten: await mach(false), echt: await mach(true) };
}

test('opened again, the houses have their true roofs, under their old names', async () => {
  const { netz, behalten, echt } = await lage(),
    vorher = JSON.stringify(behalten),
    p = await FRISCH.hole(behalten, netz);
  assert.deepEqual(haeuser(p).map(h => h.id), haeuser(behalten).map(h => h.id)); // prettier-ignore
  assert.ok(haeuser(echt).some(h => h.quelle === 'lod2'));
  for (const e of haeuser(echt).filter(h => h.quelle === 'lod2')) {
    const h = haeuser(p).find(q => q.quelle === 'lod2' && Math.abs(q.first - e.first) < 0.02 && q.dach === e.dach);
    assert.ok(h, JSON.stringify([e, haeuser(p)]).slice(0, 600));
    assert.deepEqual(h.grundriss, e.grundriss);
    assert.ok(!h.hoeheGeschaetzt && !h.dachGeschaetzt);
  }
  const gut = q => q.umgebung.haeuser.filter(h => h.quelle === 'lod2').length;
  assert.ok(gut(p) >= gut(echt) - 1 && gut(p) > 0, `${gut(p)} von ${gut(echt)}`);
  assert.ok(
    p.quellen.some(q => /3D/.test(q.was + q.von + q.link)),
    JSON.stringify(p.quellen)
  );
  assert.deepEqual(GRUND.lies(p).fehler, []);
  // what is kept knows nothing of it
  assert.equal(JSON.stringify(behalten), vorher);
  assert.ok(!/lod2/.test(vorher));
});

test('a house somebody corrected stays as it is, one that was taken away does not come back', async () => {
  const { m, netz, behalten } = await lage(),
    Z = FUNDEREIN.neu(behalten),
    [a, b] = haeuser(behalten);
  Z.aendere(a.id, { dach: 'flach', first: 3 });
  Z.weg(b.id);
  const p = await FRISCH.hole(GRUND.lies(Z.paket()).paket, netz);
  assert.equal(haeuser(p).length, 1);
  assert.equal(haeuser(p)[0].dach, 'flach');
  assert.notEqual(haeuser(p)[0].quelle, 'lod2');
  assert.ok(m);
});

test('the service is silent, slow, or the garden lies abroad: the garden as it is kept', async () => {
  const { netz, behalten } = await lage();
  const stumm = async () => {
    throw new TypeError('Failed to fetch');
  };
  assert.equal(await FRISCH.hole(behalten, { ...netz, holen: stumm }), behalten);
  const t = performance.now();
  assert.equal(await FRISCH.hole(behalten, { ...netz, holen: (u, o) => new Promise((ja, nein) => o.signal.addEventListener('abort', () => nein(new DOMException('x', 'AbortError')))), zeit: 60 }), behalten); // prettier-ignore
  assert.ok(performance.now() - t < 1500);
  const rom = { ...behalten, ort: { ...behalten.ort, lat: 41.9, lon: 12.49 } };
  assert.equal(await FRISCH.hole(rom, { ...netz, holen: () => assert.fail('asked') }), rom);
});

// ---------------- fetched ahead, in step 3 (planer/weiter.js) ----------------
const zaehlt = netz => {
  const L = [];
  return { L, netz: { ...netz, holen: (u, o) => (L.push([String(u), o]), netz.holen(u, o)) } };
};
test('ahead of time the very same files are asked for as when the garden opens: so the browser has them then', async () => {
  const { netz, behalten } = await lage(),
    [vorher, spaeter] = [zaehlt(netz), zaehlt(netz)],
    wie = JSON.stringify(behalten);
  assert.equal(await FRISCH.voraus(behalten, vorher.netz), true);
  await FRISCH.hole(behalten, spaeter.netz);
  const U = Z => Z.L.map(([u]) => u).sort();
  assert.ok(U(vorher).some(u => /b3dm$/.test(u)));
  assert.deepEqual(U(vorher), U(spaeter));
  // … behind everything else that is under way
  assert.ok(vorher.L.every(([, o]) => o.priority === 'low'));
  assert.ok(spaeter.L.every(([, o]) => o.priority === undefined));
  assert.equal(JSON.stringify(behalten), wie);
});

test('… it says when they did not come, can be given up, and asks nobody where there is nothing to have', async () => {
  const { netz, behalten } = await lage();
  assert.equal(await FRISCH.voraus(behalten, { ...netz, holen: async () => { throw new TypeError('Failed to fetch'); } }), false); // prettier-ignore
  // one tile of several is missing: that is not all of them
  const ohne = u => (/b3dm$/.test(u) ? { ok: false, status: 503 } : null);
  assert.equal(await FRISCH.voraus(behalten, { ...netz, holen: async (u, o) => ohne(String(u)) || netz.holen(u, o) }), false); // prettier-ignore
  const stopp = new AbortController(),
    G = [];
  const laeuft = FRISCH.voraus(behalten, { ...netz, abbruch: stopp.signal, holen: (u, o) => (G.push(u), new Promise((ja, nein) => o.signal.addEventListener('abort', () => nein(new DOMException('x', 'AbortError'))))) }); // prettier-ignore
  stopp.abort();
  assert.equal(await laeuft, false);
  assert.equal(G.length, 1);
  const nie = { ...netz, holen: () => assert.fail('asked') };
  assert.equal(await FRISCH.voraus({ ...behalten, ort: { ...behalten.ort, lat: 41.9, lon: 12.49 } }, nie), false);
  assert.equal(await FRISCH.voraus({ ...behalten, bestand: [], umgebung: { radius: 120, haeuser: [] } }, nie), false);
});

// ---------------- official roofs that cannot be right (dachprobe.js) ----------------
test('a flat house whose official roof is a low hip is shown flat, and says that this is a guess', async () => {
  const { netz, behalten } = await lage(),
    eck = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
    amt = (x, y, dach, traufe, first, F) => ({ typ: 'haus', grundriss: eck(x, y, 12, 9), dach, az: 90, traufe, first, neigung: dach === 'flach' ? 0 : 7, flaechen: F || [eck(x, y, 12, 9).map(p => [...p, first])], funktion: 'wohnhaus', quelle: 'lod2', sicher: 0.95 }), // prettier-ignore
    H = [
      amt(0, 0, 'sattel', 3.4, 4, [[[0, 0, 3.4], [12, 0, 3.4], [12, 4.5, 4], [0, 4.5, 4]], [[12, 9, 3.4], [0, 9, 3.4], [0, 4.5, 4], [12, 4.5, 4]]]), // prettier-ignore
      ...[-24, 24].flatMap(y => [-24, 0, 24].map(x => amt(x, y, 'flach', 3.6, 3.6))),
    ],
    paket = { ...behalten, gelaende: undefined, bestand: [{ id: 'haus1', typ: 'haus', grundriss: eck(0, 0, 12, 9), dach: 'unbekannt', traufe: 3, first: 6, hoeheGeschaetzt: true, dachGeschaetzt: true, quelle: 'basemap', sicher: 0.6 }], umgebung: { radius: 120, haeuser: [] } }, // prettier-ignore
    [a] = haeuser(FRISCH.lege(paket, FRISCH.geprueft(H), null));
  assert.deepEqual([a.id, a.dach, a.quelle, a.dachGeschaetzt, a.hoeheGeschaetzt], ['haus1', 'flach', 'lod2', true, undefined]); // prettier-ignore
  assert.ok(a.first > 3.5 && a.first < 3.9);
  // a roof nobody doubts carries no mark, whatever the kept house said about its guess
  const [b] = haeuser(
    FRISCH.lege(
      paket,
      [H[1]].map(h => ({ ...h, grundriss: eck(0, 0, 12, 9) })),
      null
    )
  );
  assert.ok(b.quelle === 'lod2' && !b.dachGeschaetzt && !b.hoeheGeschaetzt);
  assert.ok(netz);
});

test('the photo of the surroundings has its say, and nobody waits for it longer than for the roofs', async () => {
  const { netz, behalten } = await lage(),
    B = { data: { width: 1200, height: 1200, data: new Uint8ClampedArray(4 * 1200 * 1200).fill(120) }, x0: -120, y0: 120, mProPx: 0.2 }, // prettier-ignore
    ohne = await FRISCH.hole(behalten, netz),
    mit = await FRISCH.hole(behalten, { ...netz, foto: Promise.resolve(B) });
  assert.deepEqual(haeuser(mit).map(h => [h.id, h.quelle]), haeuser(ohne).map(h => [h.id, h.quelle])); // prettier-ignore
  // the official ones are asked about it, those in no doubt are not
  const eck = (x, y) => [[x, y], [x + 12, y], [x + 12, y + 9], [x, y + 9]], // prettier-ignore
    amt = (x, y, dach, o) => ({ typ: 'haus', grundriss: eck(x, y), dach, az: 90, traufe: 3.4, first: o, neigung: dach === 'flach' ? 0 : 13, flaechen: dach === 'flach' ? [eck(x, y).map(p => [...p, o])] : [[[x, y, 3.4], [x + 12, y, 3.4], [x + 12, y + 4.5, o], [x, y + 4.5, o]], [[x + 12, y + 9, 3.4], [x, y + 9, 3.4], [x, y + 4.5, o], [x + 12, y + 4.5, o]]], funktion: 'wohnhaus', quelle: 'lod2', sicher: 0.95 }), // prettier-ignore
    H = [amt(-6, -4, 'sattel', 4.4), amt(-6, 26, 'flach', 3.6), amt(24, -4, 'sattel', 7.2), amt(-36, -4, 'flach', 3.6)],
    leer = FRISCH.geprueft(H, { ...B, x0: 5000 });
  assert.deepEqual(leer.map(h => h.dach), FRISCH.geprueft(H).map(h => h.dach)); // prettier-ignore
  assert.notDeepEqual(FRISCH.geprueft(H, B).map(h => [h.dach, h.dachGeschaetzt]), leer.map(h => [h.dach, h.dachGeschaetzt])); // prettier-ignore
  // a photo that never comes, one that fails
  const t = performance.now(),
    spaet = await FRISCH.hole(behalten, { ...netz, zeit: 400, foto: new Promise(() => {}) }),
    kaputt = await FRISCH.hole(behalten, { ...netz, foto: Promise.reject(new Error('weg')) });
  assert.ok(performance.now() - t < 3000);
  for (const p of [spaet, kaputt]) assert.deepEqual(haeuser(p).map(h => h.quelle), haeuser(ohne).map(h => h.quelle)); // prettier-ignore
});

test('a hut in a colony of allotments stays one when the official house comes over it: that one knows its form and its height, not what it is', () => {
  const kasten = (x, b = 6, t = 4) => [[x, 0], [x + b, 0], [x + b, t], [x, t]], // prettier-ignore
    karte = (x, mehr) => ({ typ: 'haus', grundriss: kasten(x), quelle: 'basemap', funktion: 'laube', traufe: 2.2, first: 3, dach: 'sattel', hoeheGeschaetzt: true, dachGeschaetzt: true, ...mehr }), // prettier-ignore
    amt = (x, mehr) => ({ typ: 'haus', grundriss: kasten(x), quelle: 'lod2', funktion: 'wohnhaus', traufe: 2.4, first: 2.4, dach: 'flach', ...mehr }), // prettier-ignore
    p = { ort: ORT, grenze: [[-5, -5], [15, -5], [15, 15], [-5, 15]], bestand: [{ ...karte(0), id: 'haus1' }], umgebung: { radius: 120, haeuser: [karte(30), karte(60), karte(90, { funktion: 'haus', funktionGeschaetzt: true })] } }, // prettier-ignore
    H = [amt(0), amt(30, { traufe: 1.7, first: 2.5, dach: 'sattel' }), amt(60, { traufe: 1.2, first: 4.9, dach: 'walm' }), amt(90, { traufe: 2.4 })], // prettier-ignore
    q = FRISCH.lege(p, H, null),
    [eigen, niedrig, baum, haus] = [q.bestand[0], ...q.umgebung.haeuser];
  assert.deepEqual([eigen, niedrig, baum, haus].map(h => h.funktion), ['laube', 'laube', 'laube', 'wohnhaus']); // prettier-ignore
  assert.deepEqual([eigen.id, eigen.traufe, eigen.first, eigen.dach, eigen.hoeheGeschaetzt], ['haus1', 2.4, 2.4, 'flach', undefined]); // prettier-ignore
  // (walls one can stand at; and no tree for a roof)
  assert.deepEqual([niedrig.traufe, niedrig.first], [2.05, 2.85]);
  assert.ok(baum.traufe < 2.6 && baum.first < 3.6, JSON.stringify(baum));
});

test('… and one the official houses do not have takes nothing from the houses of its street', () => {
  const kasten = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
    laube = { typ: 'haus', grundriss: kasten(0, 0, 9, 6), quelle: 'basemap', funktion: 'laube', traufe: 2.2, first: 3.4, dach: 'sattel', hoeheGeschaetzt: true, dachGeschaetzt: true }, // prettier-ignore
    haus = x => ({ typ: 'haus', grundriss: kasten(x, 20, 11, 9), quelle: 'basemap', funktion: 'wohnhaus', traufe: 4.4, first: 7, dach: 'unbekannt', hoeheGeschaetzt: true, dachGeschaetzt: true }), // prettier-ignore
    p = { ort: ORT, grenze: kasten(-5, -5, 20, 20), bestand: [], umgebung: { radius: 120, haeuser: [laube, haus(0), haus(15), haus(30), haus(45)] } }, // prettier-ignore
    q = FRISCH.lege(p, [0, 15, 30, 45].map(x => ({ typ: 'haus', grundriss: kasten(x, 20, 11, 9), quelle: 'lod2', funktion: 'wohnhaus', traufe: 6.2, first: 9.8, dach: 'sattel', az: 90 })), null); // prettier-ignore
  assert.deepEqual(q.umgebung.haeuser[0], laube);
});
