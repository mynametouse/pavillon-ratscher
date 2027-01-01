// The true roofs come anew each time a garden is opened and are never kept (src/grund/daten/frisch.js), against the made-up services of daten/muster.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { DACHLICHT } from '../../src/grund/daten/dachlicht.js';
import { FRISCH } from '../../src/grund/daten/frisch.js';
import { KLEINDACH } from '../../src/grund/daten/kleindach.js';
import { OBERFLAECHE } from '../../src/grund/karte/oberflaeche.js';
import { VORAB } from '../../src/grund/daten/frisch_vorab.js';
import { MUSTER } from '../../src/grund/daten/muster.js';
import { STUECK } from '../../src/grund/daten/stueck.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';
import { FOTO } from './planer_daten_foto.mjs';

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
  // (no store of ours here: then the heights measured from the air come later, their services let nobody keep an answer; planer_dienstlager.test.mjs)
  assert.deepEqual(
    U(vorher),
    U(spaeter).filter(u => !/geobasis-bb/.test(u))
  );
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
    ohne = await FRISCH.hole(behalten, netz),
    mit = await FRISCH.hole(behalten, { ...netz, foto: Promise.resolve(FOTO.von([], 240)) });
  assert.deepEqual(haeuser(mit).map(h => [h.id, h.quelle]), haeuser(ohne).map(h => [h.id, h.quelle])); // prettier-ignore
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

// ---------------- houses the official model does not have (nachbardach.js, dachlicht.js) ----------------
const umriss = (id, x, y, b, t) => ({ id, typ: 'haus', grundriss: FOTO.eck(x, y, b, t), dach: 'unbekannt', traufe: 4.4, first: 8, hoeheGeschaetzt: true, dachGeschaetzt: true, quelle: 'basemap', funktion: 'wohnhaus' }); // prettier-ignore

test('a new house is shown with the roof the photo shows, one in the photo and one next door', () => {
  const alt = [-40, 40].flatMap(x => [-30, 0, 30].map(y => FOTO.haus(x - 6, y - 5, 12, 9, 'sattel', 4.2, 8.2))),
    da = [FOTO.haus(-6, -5, 12, 10, 'flach', 6.3, 6.3), FOTO.haus(-6, 22, 9, 12, 'sattel', 4.2, 8.2, { az: 0 })],
    paket = { ort: ORT, bestand: [umriss('h1', -6, -5, 12, 10)], umgebung: { haeuser: [umriss(undefined, -6, 22, 9, 12), ...alt.map(h => umriss(undefined, h.grundriss[0][0], h.grundriss[0][1], 12, 9))] } }, // prettier-ignore
    sicht = DACHLICHT.mach(FOTO.von([...alt, ...da], 160), alt),
    p = FRISCH.lege(paket, alt, null, sicht),
    [h] = haeuser(p),
    nb = p.umgebung.haeuser.find(q => q.grundriss[0][1] === 22);
  assert.deepEqual([h.id, h.dach, h.quelle, h.dachGeschaetzt, h.hoeheGeschaetzt], ['h1', 'flach', 'lod2', true, true]);
  assert.deepEqual([nb.dach, Math.round(nb.az) % 180], ['sattel', 0]); // (the street's ridges run the other way)
  assert.equal(haeuser(FRISCH.lege(paket, alt, null))[0].dach, 'sattel'); // without the photo it looks like the street
});

test('the official model does not come: the photo alone tells what it can', async () => {
  const { behalten } = await lage(),
    stumm = async () => {
      throw new TypeError('Failed to fetch');
    },
    netz = { holen: stumm, entziffere: MUSTER.entziffere, pause: async () => {} },
    bild = FOTO.von([...haeuser(behalten), ...behalten.umgebung.haeuser].map(h => ({ ...h, grundriss: rechteck(h.grundriss), dach: 'flach' })), 240), // prettier-ignore
    p = await FRISCH.hole(behalten, { ...netz, foto: Promise.resolve(bild) });
  const zeig = q => haeuser(q).map(h => [h.id, h.dach, h.quelle, h.dachGeschaetzt, h.first]);
  assert.deepEqual(zeig(behalten).map(h => h[1]), ['unbekannt', 'unbekannt']); // prettier-ignore
  // the house, its form sure and its height a guess, and as it was the annexe of 20 m²
  assert.deepEqual(zeig(p), [['haus1', 'flach', 'basemap', undefined, 6.2], zeig(behalten)[1]]); // prettier-ignore
  assert.equal(haeuser(p)[0].hoeheGeschaetzt, true);
  assert.equal(await FRISCH.hole(behalten, netz), behalten); // no photo either
});

test('a hut read from the photo (karte/schreber_laube.js) gets the roof the photo shows: flat, or a gable that way or the other', async () => {
  const wahr = Array.from({ length: 12 }, (_, i) => {
      const [dach, az] = [['flach', 90], ['sattel', 90], ['sattel', 0]][i % 3]; // prettier-ignore
      return FOTO.haus(-26 + 14 * (i % 4), -22 + 15 * Math.floor(i / 4), 5.2, 4.6, dach, 2.3, dach === 'flach' ? 2.3 : az ? 3.4 : 3.9, { az }); // prettier-ignore
    }),
    // as they are read: all alike
    huette = h => ({ typ: 'haus', funktion: 'laube', grundriss: h.grundriss, dach: 'sattel', az: 90, traufe: 2.2, first: 3.12, quelle: 'luftbild', sicher: 0.9 }), // prettier-ignore
    paket = {
      ort: ORT,
      bestand: [{ id: 'laube1', ...huette(wahr[0]) }],
      umgebung: { haeuser: wahr.slice(1).map(huette) },
    },
    vorher = JSON.stringify(paket),
    fragen = [],
    holen = async u => (fragen.push(u), { ok: false, status: 404 }),
    foto = Promise.resolve(FOTO.von(wahr, 240)),
    alle = p => [...haeuser(p), ...p.umgebung.haeuser],
    wie = h => h.dach + (h.dach === 'flach' ? '' : ' ' + (Math.round(h.az) % 180)),
    p = await FRISCH.hole(paket, { holen, foto });
  const gut = alle(p).filter((h, i) => wie(h) === wie(wahr[i])).length;
  assert.ok(gut >= 11, `${gut} of 12: ${alle(p).map(wie)}`);
  const [eigen] = haeuser(p);
  assert.deepEqual(
    [eigen.id, eigen.dach, eigen.dachGeschaetzt, eigen.first - eigen.traufe],
    ['laube1', 'flach', true, 0]
  );
  // a ridge across its longer side lies higher
  const [laengs, quer] = [1, 2].map(i => alle(p)[i]);
  assert.ok(quer.first > laengs.first && quer.first < 3.5, `${laengs.first} ${quer.first}`);
  // nobody is asked for it, and what is kept stays as it was
  assert.deepEqual([fragen, JSON.stringify(paket)], [[], vorher]);
  // one somebody has put right or drawn stays as they want it; without a photo all stay
  const fest = { ...paket, bestand: [{ ...paket.bestand[0], geaendert: true }], umgebung: { haeuser: [{ ...paket.umgebung.haeuser[2], quelle: 'hand' }] } }; // prettier-ignore
  assert.equal(await FRISCH.hole(fest, { holen, foto }), fest);
  for (const keins of [null, Promise.resolve(null), Promise.reject(new Error('weg'))]) assert.equal(await FRISCH.hole(paket, { holen, foto: keins }), paket); // prettier-ignore
});

// ---------------- heights measured from the air (dachhoch.js, karte/oberflaeche.js) ----------------
// Brandenburg's service with these heights, 30 m above the sea; sonst(address, options) answers everything else
const misst = (oben, sonst) => async (u, o) => {
  if (!/geobasis-bb/.test(u)) return sonst(u, o);
  const [, w, e] = /SUBSET=x\(([-\d.]+),([-\d.]+)\)/.exec(u).map(Number),
    [, s, n] = /SUBSET=y\(([-\d.]+),([-\d.]+)\)/.exec(u).map(Number),
    [, b, h] = /SCALESIZE=x\((\d+)\),y\((\d+)\)/.exec(u).map(Number),
    wert = (i, j) => 30 + (/dgm/.test(u) ? 0 : FOTO.zelle(oben, ...GRUNDGEO.meter(ORT, ...GRUNDGEO.mercGrad(w + ((i + 0.5) / b) * (e - w), n - ((j + 0.5) / h) * (n - s))), 1)); // prettier-ignore
  return { ok: true, status: 200, arrayBuffer: async () => FOTO.tiff(b, h, wert) };
};
test('heights are asked for as far as houses are shown', async () => {
  const { netz, behalten } = await lage(),
    breit = [],
    hol = async (u, o) => {
      const [, a, b] = /SUBSET=x\(([-\d.]+),([-\d.]+)\)/.exec(u) || [];
      if (b) breit.push((b - a) / GRUNDGEO.streckung(ORT.lat)); // (Brandenburg counts in Web Mercator)
      return misst(() => 0, netz.holen)(u, o);
    };
  for (const radius of [undefined, 90, 400]) await FRISCH.hole({ ...behalten, umgebung: { ...behalten.umgebung, radius } }, { ...netz, holen: hol }); // prettier-ignore
  assert.deepEqual(breit.map(b => Math.round(b / 20) * 20), [240, 240, 180, 180, 300, 300]); // prettier-ignore
});
test('roofs that are there do not wait long for heights that dawdle', async () => {
  const { netz, behalten } = await lage(),
    t = performance.now(),
    p = await FRISCH.hole(behalten, { ...netz, holen: (u, o) => (/geobasis-bb/.test(u) ? new Promise(() => {}) : netz.holen(u, o)) }); // prettier-ignore
  assert.ok(haeuser(p).some(h => h.quelle === 'lod2'));
  assert.ok(performance.now() - t < 3000, `${performance.now() - t} ms`);
});
test('an official house stands as high as it was measured since, when that is another one', async () => {
  const { netz, behalten, echt } = await lage(),
    amtlich = haeuser(echt).find(h => h.id === 'haus1'),
    G = rechteck(amtlich.grundriss),
    steht = (dach, traufe, first) => FRISCH.hole(behalten, { ...netz, holen: misst(FOTO.oben([{ ...amtlich, grundriss: G, dach, traufe, first, az: 90 }]), netz.holen) }), // prettier-ignore
    [neu] = haeuser(await steht('flach', 13.5, 13.5)),
    [alt] = haeuser(await steht(amtlich.dach, amtlich.traufe, amtlich.first));
  assert.ok(amtlich.first < 10 && amtlich.dach !== 'flach', JSON.stringify([amtlich.dach, amtlich.first]));
  assert.deepEqual([neu.id, neu.dach, neu.hoeheGeschaetzt], ['haus1', 'flach', undefined]);
  assert.ok(Math.abs(neu.first - 13.5) < 0.5, `${neu.first}`);
  assert.deepEqual([alt.dach, alt.first, alt.dachGeschaetzt], [amtlich.dach, amtlich.first, undefined]);
});

test('where the state gives its measured heights away, a new house has the form and the height they show', async () => {
  const wahr = [FOTO.haus(-6, -5, 12, 10, 'flach', 5.1, 5.1), FOTO.haus(-6, 22, 12, 9, 'sattel', 4.8, 7.9, { az: 0 })],
    paket = { ort: ORT, grenze: FOTO.eck(-15, -15, 30, 30), bestand: [umriss('h1', -6, -5, 12, 10)], umgebung: { haeuser: [umriss(undefined, -6, 22, 12, 9)] } }, // prettier-ignore
    oben = FOTO.oben(wahr),
    holen = misst(oben, async () => {
      throw new TypeError('Failed to fetch');
    }),
    p = await FRISCH.hole(paket, { holen, pause: async () => {} }),
    [a] = haeuser(p),
    [b] = p.umgebung.haeuser;
  const nah = (x, y) => assert.ok(Math.abs(x - y) < 0.45, `${x}, not ${y}`);
  assert.deepEqual([a.id, a.dach, a.hoeheGeschaetzt, b.dach, Math.round(b.az) % 180, b.hoeheGeschaetzt], ['h1', 'flach', undefined, 'sattel', 0, undefined]); // prettier-ignore
  nah(a.first, 5.1);
  nah(b.traufe, 4.8);
  nah(b.first, 7.9);
  // it says whose heights these are
  assert.ok(
    p.quellen.some(q => /LGB/.test(q.von) && q.lizenz && q.link),
    JSON.stringify(p.quellen)
  );
  // heights that never come: nobody waits for them longer than for the roofs
  const t = performance.now(),
    nie = await FRISCH.hole(paket, { zeit: 300, pause: async () => {}, holen: u => (/geobasis-bb/.test(u) ? new Promise(() => {}) : holen(u)) }); // prettier-ignore
  assert.equal(nie, paket);
  assert.ok(performance.now() - t < 1500);
});

test('a new house with a terrace on its lower part stands there at both heights; the heights are read in pieces', async () => {
  const { netz, behalten } = await lage(),
    wahr = [FOTO.haus(64, 65, 12, 7, 'flach', 6.2, 6.2), FOTO.haus(64, 72, 12, 3, 'flach', 3.1, 3.1)],
    paket = { ...behalten, bestand: [...behalten.bestand, umriss('neu', 64, 65, 12, 10)] },
    gelesen = new Set(),
    { weise } = STUECK;
  STUECK.weise = (L, tu) => (L.forEach(h => gelesen.add(h.id)), weise(L, tu));
  const H = haeuser(await FRISCH.hole(paket, { ...netz, holen: misst(FOTO.oben(wahr), netz.holen) }).finally(() => (STUECK.weise = weise))), // prettier-ignore
    h = H.find(q => q.id === 'neu'),
    Z = (h.flaechen || []).map(F => F[0][2]).sort((p, q) => q - p);
  assert.ok(H.some(q => q.quelle === 'lod2' && q.sicher));
  assert.equal(h.dach, 'flach');
  assert.ok(Z.length === 2 && Math.abs(Z[0] - 6.2) < 0.45 && Math.abs(Z[1] - 3.1) < 0.45, JSON.stringify(Z));
  assert.ok(Math.abs(h.first - Z[0]) < 0.01, `${h.first}`);
  assert.ok(gelesen.has('neu'));
});

// ---------------- sheds and garages (kleinblick.js) ----------------
const klein = (id, h, mehr) => ({ id, typ: 'haus', funktion: 'schuppen', grundriss: h.grundriss, quelle: 'basemap', sicher: 0.6, dach: 'flach', traufe: 2.6, first: 2.6, hoeheGeschaetzt: true, dachGeschaetzt: true, ...mehr }); // prettier-ignore

test('a shed gets the gable the photo shows, one under a flat roof stays flat, and what somebody has said stays his', async () => {
  const { netz, behalten } = await lage(),
    wahr = [[20, 20, 'sattel', 90], [-26, 20, 'sattel', 0], [20, -24, 'flach', 90], [-26, -24, 'sattel', 90]].map(([x, y, dach, az]) => FOTO.haus(x, y, 6, 4.4, dach, 2.3, dach === 'flach' ? 2.3 : az ? 4.3 : 5, { az })), // prettier-ignore
    L = [klein('a', wahr[0]), klein('b', wahr[1]), klein('c', wahr[2]), klein('d', wahr[3], { dach: 'pult', az: 180, geaendert: true })], // prettier-ignore
    p = { ...behalten, bestand: L, umgebung: { radius: 120, haeuser: [] } },
    stumm = { ...netz, holen: async () => { throw new TypeError('Failed to fetch'); } }, // prettier-ignore
    q = await FRISCH.hole(p, { ...stumm, foto: Promise.resolve(FOTO.von(wahr, 120)) });
  assert.deepEqual(q.bestand.map(h => [h.id, h.dach, h.az]), [['a', 'sattel', 90], ['b', 'sattel', 0], ['c', 'flach', undefined], ['d', 'pult', 180]]); // prettier-ignore
  // it says that this is a guess, its walls are as high as they were, and it is as sure to be there as before
  assert.deepEqual([q.bestand[0].dachGeschaetzt, q.bestand[0].traufe, q.bestand[0].first > 3, q.bestand[0].sicher], [true, 2.3, true, 0.6]); // prettier-ignore
  assert.deepEqual(GRUND.lies(q).fehler, []);
});

test('where the heights come in fine cells a shed has its pent roof; one that leans against a house falls away from it', async () => {
  const { netz, behalten } = await lage(),
    wahr = [FOTO.haus(20, 20, 6, 4.4, 'pult', 2.3, 3.4, { az: 0 }), FOTO.haus(-20, -24, 12, 10, 'flach', 6, 6), FOTO.haus(-8, -21, 3, 4, 'flach', 2.4, 2.4)], // prettier-ignore
    R = { ...FOTO.hoehen(wahr, { m: 0.25 }), land: 'SN' },
    L = [klein('a', wahr[0]), { ...klein('haus', wahr[1]), funktion: 'wohnhaus', traufe: 6, first: 6 }, klein('c', wahr[2], { dach: 'pult', traufe: 2.3, first: 2.7 })], // prettier-ignore
    p = { ...behalten, bestand: L, umgebung: { radius: 120, haeuser: [] } },
    stumm = { ...netz, holen: async () => { throw new TypeError('Failed to fetch'); } }, // prettier-ignore
    vorher = OBERFLAECHE.hole;
  OBERFLAECHE.hole = async () => R;
  try {
    const q = await FRISCH.hole(p, stumm),
      [a, , c] = q.bestand;
    assert.deepEqual([a.dach, a.az], ['pult', 0]);
    assert.ok(Math.abs(a.traufe - 2.3) < 0.3 && Math.abs(a.first - 3.4) < 0.35, JSON.stringify(a));
    assert.equal(KLEINDACH.weg(c), 90, 'away from the house to its west');
  } finally {
    OBERFLAECHE.hole = vorher;
  }
});

test('the steps before the garden come without the judges of the roofs: they weigh 30 kB', () => {
  // (the photo's net, the roofs out of the heights, the neighbours: asked for when a garden opens, planer/laden.js. The heights themselves are there: step 3 measures trees with them)
  const da = new Set(),
    lies = f => {
      if (da.has(f)) return;
      da.add(f);
      for (const [, g] of readFileSync(f, 'utf8').matchAll(/from '(\.[^']+)'/g))
        lies(fileURLToPath(new URL(g, pathToFileURL(f))));
    };
  for (const f of ['daten/frisch_vorab.js', 'baeume/funde.js']) lies(fileURLToPath(new URL('../../src/grund/' + f, import.meta.url))); // prettier-ignore
  assert.ok([...da].some(f => /haeuser\.js$/.test(f)));
  assert.deepEqual(
    [...da].filter(f => /dach(licht|probe|hoch|farbe)|kleinblick|nachbardach|anbau/.test(f)),
    []
  );
  for (const k of ['offen', 'voraus']) assert.equal(FRISCH[k], VORAB[k]);
});

function rechteck(P) {
  const [X, Y] = [0, 1].map(k => P.map(p => p[k]));
  return FOTO.eck(Math.min(...X), Math.min(...Y), Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y));
}
