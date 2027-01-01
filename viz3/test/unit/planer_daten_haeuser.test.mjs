// The official buildings (src/grund/daten/haeuser.js): 3D Tiles read, roofs understood. The houses are made up (src/grund/daten/muster.js). docs/planer/daten.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { HAEUSER } from '../../src/grund/daten/haeuser.js';
import { MUSTER } from '../../src/grund/daten/muster.js';
import { NETZ } from '../../src/grund/daten/netz.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const winkel = (a, b, k) => Math.abs(((((a - b) % k) + 1.5 * k) % k) - k / 2); // the angle between two headings that repeat after k
// as the service gives it: in Web Mercator, as 32 bit numbers 400 km from their origin
const LAT = 51;
const grob = p => {
  const k = GRUNDGEO.streckung(LAT);
  return [Math.fround(410000 + p[0] * k) / k - 410000 / k, Math.fround(-630000 + p[1] * k) / k + 630000 / k, Math.fround(p[2] - 573.385) + 573.385]; // prettier-ignore
};
const dreiecke = (F, f = grob) => F.flatMap(MUSTER.dreiecke).map(t => t.map(f));
const baue = (h, f = grob) => {
  const K = MUSTER.koerper(h);
  return HAEUSER.form(dreiecke(K.dach, f), dreiecke(K.wand, f));
};

const HAUS = { w: 12, d: 8.6, traufe: 4.2, first: 8.4, x: 20, y: -30 };
const ZAHL = { flach: 1, pult: 1, sattel: 2, walm: 4, zelt: 4, krueppelwalm: 4, mansard: 4 };

for (const art of Object.keys(ZAHL))
  test(`${art}: outline, heights, kind and heading in every direction`, () => {
    for (let az = 0; az < 360; az += 23) {
      const h = { ...HAUS, art, az, ...(art === 'zelt' ? { w: 9, d: 9 } : {}), ...(art === 'flach' ? { traufe: 6, first: 6 } : {}) }, // prettier-ignore
        f = baue(h),
        wo = `${art} ${az}°`;
      assert.ok(f, wo + ': nothing');
      assert.equal(f.dach, art, wo);
      assert.equal(f.grundriss.length, 4, `${wo}: ${JSON.stringify(f.grundriss)}`);
      nah(GRUND.inhalt(f.grundriss), h.w * h.d, 0.6, wo + ' area');
      const m = [0, 1].map(k => f.grundriss.reduce((s, p) => s + p[k], 0) / 4);
      nah(m[0], h.x, 0.08, wo + ' x');
      nah(m[1], h.y, 0.08, wo + ' y');
      // right angles
      f.grundriss.forEach((p, i) => {
        const a = f.grundriss[(i + 3) % 4],
          b = f.grundriss[(i + 1) % 4],
          u = [a[0] - p[0], a[1] - p[1]],
          v = [b[0] - p[0], b[1] - p[1]];
        nah((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v), 0, 0.004, wo + ' corner');
      });
      nah(f.traufe, h.traufe, 0.12, wo + ' eaves');
      nah(f.first, h.first, 0.12, wo + ' ridge');
      if (art !== 'flach' && art !== 'zelt') assert.ok(winkel(f.az, az, art === 'pult' ? 360 : 180) < 1.2, `${wo}: ridge ${f.az}`); // prettier-ignore
      assert.equal(f.flaechen.length, ZAHL[art], wo + ' faces');
      nah(
        f.flaechen.reduce((s, F) => s + GRUND.inhalt(F), 0),
        h.w * h.d,
        0.6,
        wo + ' roof in plan'
      );
      assert.equal(typeof GRUND.ding({ typ: 'haus', ...f }), 'object');
    }
  });

test('a house of two parts: the wall between them is not in the outline', () => {
  const A = MUSTER.koerper({ art: 'sattel', w: 12, d: 8, traufe: 4.5, first: 8.5, az: 90, x: 0, y: 0 }),
    B = MUSTER.koerper({ art: 'sattel', w: 6, d: 6, traufe: 3, first: 6, az: 0, x: 3, y: -7 }),
    f = HAEUSER.form(dreiecke([...A.dach, ...B.dach]), dreiecke([...A.wand, ...B.wand]));
  nah(GRUND.inhalt(f.grundriss), 12 * 8 + 36, 0.8, 'area');
  assert.equal(f.grundriss.length, 6, JSON.stringify(f.grundriss)); // an L
  assert.equal(f.dach, 'sattel');
  assert.equal(f.flaechen.length, 4);
  nah(f.first, 8.5, 0.1);
  assert.ok(winkel(f.az, 90, 180) < 1.5, f.az);
  assert.equal(HAEUSER.einfach(f), false);
  assert.equal(HAEUSER.einfach(baue({ ...HAUS, art: 'sattel', az: 10 })), true);
});

test('a courtyard is a hole, a house with a lower flat annex keeps its gable', () => {
  const T = (a, b, c, d, w) => MUSTER.koerper({ art: 'flach', w, d, traufe: 5, first: 5, az: 90, x: a, y: b }),
    ring = [T(0, 8, 0, 4, 20), T(0, -8, 0, 4, 20), T(-8, 0, 0, 12, 4), T(8, 0, 0, 12, 4)],
    f = HAEUSER.form(dreiecke(ring.flatMap(r => r.dach)), dreiecke(ring.flatMap(r => r.wand)));
  nah(GRUND.inhalt(f.grundriss), 400, 1.5);
  assert.equal(f.loecher.length, 1);
  nah(Math.abs(GRUND.inhalt(f.loecher[0])), 144, 1.5);
  const H = MUSTER.koerper({ art: 'sattel', w: 10, d: 8, traufe: 4, first: 8, az: 90, x: 0, y: 0 }),
    G = MUSTER.koerper({ art: 'flach', w: 6, d: 4, traufe: 2.6, first: 2.6, az: 0, x: 7, y: 0 }),
    h = HAEUSER.form(dreiecke([...H.dach, ...G.dach]), dreiecke([...H.wand, ...G.wand]));
  assert.equal(h.dach, 'sattel');
  nah(h.traufe, 4, 0.15);
  nah(h.first, 8, 0.1);
});

test('the faces out of the kind of roof: the same roof again', () => {
  for (const art of ['flach', 'pult', 'sattel', 'walm', 'zelt'])
    for (let az = 5; az < 360; az += 40) {
      const f = baue({ ...HAUS, art, az, ...(art === 'zelt' ? { w: 9, d: 9 } : {}), ...(art === 'flach' ? { traufe: 6, first: 6 } : {}) }), // prettier-ignore
        F = HAEUSER.dachflaechen({ ...f, flaechen: undefined });
      assert.equal(HAEUSER.einfach(f), true, art + az);
      nah(
        F.reduce((s, q) => s + GRUND.inhalt(q), 0),
        GRUND.inhalt(f.grundriss),
        0.1,
        art + az
      ); // (counter-clockwise, no gaps)
    }
  // a hip much shorter than the usual one is not told by its kind
  assert.equal(HAEUSER.einfach(baue({ ...HAUS, art: 'walm', az: 5, k: 2 })), false);
  assert.equal(HAEUSER.dachflaechen({ dach: 'unbekannt', grundriss: [[0, 0], [1, 0], [1, 1], [0, 1]], traufe: 3, first: 5, az: 0 }), null); // prettier-ignore
});

test('a hip has its eaves all around, whatever its faces are cut into and whichever way they lie', () => {
  const name = (F, W = []) => HAEUSER.form(dreiecke(F), dreiecke(W)).dach,
    // the same faces, each triangle in two
    halbiert = K => MUSTER.koerper(K).dach.flatMap(MUSTER.dreiecke).flatMap(([a, b, c]) => (m => [[a, m, c], [m, b, c]])(a.map((v, k) => (v + b[k]) / 2))); // prettier-ignore
  assert.equal(name(halbiert({ ...HAUS, w: 9, d: 9, art: 'zelt', az: 20 })), 'zelt');
  assert.equal(name(halbiert({ ...HAUS, art: 'walm', az: 20 })), 'walm');
  assert.equal(name(halbiert({ ...HAUS, art: 'sattel', az: 20 })), 'sattel');
  // two wings of 8 m, a hip at the end of each: both ridges lie between slopes of their own
  const e = (x, y) => [x, y, 5],
    [A, B, C] = [[4, -2, 8], [4, 4, 8], [8, 4, 8]], // prettier-ignore
    L = [[e(0, -6), e(8, -6), A], [e(8, -6), e(8, 0), B, A], [e(8, 0), e(12, 0), C, B], [e(12, 0), e(12, 8), C], [e(12, 8), e(0, 8), B, C], [e(0, 8), e(0, -6), A, B]]; // prettier-ignore
  assert.equal(name(L), 'walm');
  // … a gable at the end of one: no hip
  const D = [12, 4, 8];
  assert.equal(name([...L.slice(0, 2), [e(8, 0), e(12, 0), D, B], [e(12, 8), e(0, 8), B, D], L[5]]), 'sattel');
});

test('a dome: its eaves are where it meets the wall', () => {
  // twelve sides, three rings of faces that get flatter
  const R = [
      [6, 9],
      [5, 11.5],
      [3, 13],
      [0, 13.6],
    ], // [radius, height]
    P = (r, z, k) => [r * Math.cos((k * Math.PI) / 6) + 3, r * Math.sin((k * Math.PI) / 6) - 4, z],
    dach = [],
    wand = [];
  for (let k = 0; k < 12; k++) {
    for (let i = 0; i < 3; i++) dach.push([P(...R[i], k), P(...R[i], k + 1), P(...R[i + 1], k + 1), ...(i < 2 ? [P(...R[i + 1], k)] : [])]); // prettier-ignore
    wand.push([P(6, 0, k), P(6, 0, k + 1), P(6, 9, k + 1), P(6, 9, k)]);
  }
  const f = HAEUSER.form(dreiecke(dach), dreiecke(wand));
  assert.equal(f.dach, 'zelt');
  assert.equal(f.grundriss.length, 12);
  nah(f.traufe, 9, 0.1, 'eaves');
  nah(f.first, 13.6, 0.1, 'top');
});

// a box of its own from z0 to z1: { dach: its top, boden: its underside, wand }
const block = (x0, y0, x1, y1, z0, z1) => {
  const E = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
  return {
    dach: [E.map(p => [...p, z1])],
    boden: [E.map(p => [...p, z0]).reverse()],
    wand: E.map((p, i) => [[...p, z0], [...E[(i + 1) % 4], z0], [...E[(i + 1) % 4], z1], [...p, z1]]), // prettier-ignore
  };
};
const aus = (...T) => HAEUSER.formen(dreiecke(T.flatMap(t => [...t.dach, ...(t.boden || [])])), dreiecke(T.flatMap(t => t.wand))); // prettier-ignore

test('one part upon another, and sticking out: the outline is what one sees from above, undersides are no roofs', () => {
  const unten = { ...block(0, 0, 20, 12, 0, 5), boden: [] };
  const [f, ...mehr] = aus(unten, block(4, 2, 12, 10, 5, 12));
  assert.equal(mehr.length, 0);
  assert.equal(f.grundriss.length, 4);
  nah(GRUND.inhalt(f.grundriss), 240, 0.5);
  assert.deepEqual(f.flaechen.map(F => Math.round(F[0][2])).sort(), [12, 5]);
  // three metres beyond the lower wall, crossing its side (Zwinger, Dresden)
  const [g] = aus(unten, block(14, 2, 23, 10, 5, 12));
  nah(GRUND.inhalt(g.grundriss), 240 + 24, 0.5, 'with the part that sticks out');
  assert.equal(g.grundriss.length, 8, JSON.stringify(g.grundriss));
  assert.deepEqual(g.flaechen.map(F => Math.round(F[0][2])).sort(), [12, 5]);
  // the whole lower roof under a higher one is not there for anybody
  const [h] = aus(unten, block(-1, -1, 21, 13, 7, 9));
  nah(GRUND.inhalt(h.grundriss), 22 * 14, 0.5);
  assert.deepEqual(h.flaechen.map(F => F[0][2]), [9]); // prettier-ignore
});

test('a court is open, also when the model gives it a roof on the ground', () => {
  const [f] = aus(...[[0, 0, 30, 6], [0, 24, 30, 30], [0, 6, 6, 24], [24, 6, 30, 24]].map(q => ({ ...block(...q, 0, 8), boden: [] })), { dach: [[[6, 6, 0], [24, 6, 0], [24, 24, 0], [6, 24, 0]]], wand: [] }); // prettier-ignore
  nah(GRUND.inhalt(f.grundriss), 900, 1);
  assert.equal(f.loecher.length, 1);
  assert.ok(f.flaechen.every(F => F.every(q => q[2] > 7)));
  // nothing but ground: no house
  assert.deepEqual(aus({ dach: [[[0, 0, 0], [5, 0, 0], [5, 5, 0.2], [0, 5, 0.2]]], wand: [] }), []); // prettier-ignore
});

test('two towers of one building are two houses', () => {
  const K = [MUSTER.koerper({ art: 'zelt', w: 6, d: 6, traufe: 14, first: 18, az: 10, x: 0, y: 0 }), MUSTER.koerper({ art: 'sattel', w: 14, d: 8, traufe: 5, first: 9, az: 40, x: 25, y: 4 })], // prettier-ignore
    F = HAEUSER.formen(dreiecke(K.flatMap(k => k.dach)), dreiecke(K.flatMap(k => k.wand)));
  assert.deepEqual(F.map(f => [f.dach, f.grundriss.length]).sort(), [['sattel', 4], ['zelt', 4]]); // prettier-ignore
  nah(F.find(f => f.dach === 'sattel').first, 9, 0.1);
  nah(F.find(f => f.dach === 'zelt').first, 18, 0.1);
});

test('no walls told: the outline comes from the roof', () => {
  const K = MUSTER.koerper({ ...HAUS, art: 'walm', az: 31 }),
    f = HAEUSER.form(dreiecke(K.dach), []);
  assert.equal(f.grundriss.length, 4);
  nah(GRUND.inhalt(f.grundriss), HAUS.w * HAUS.d, 0.6);
  assert.equal(HAEUSER.form([], dreiecke(K.wand)), null);
});

test('what a building is for: numbers of the official list and words', () => {
  for (const [v, w] of [
    ['31001_1000', 'wohnhaus'],
    ['31001_1010', 'wohnhaus'],
    ['31001_1122', 'wohnhaus'], // (with offices)
    ['31001_1221', 'bauernhaus'],
    ['31001_1310', 'gartenhaus'], // („Gebäude zur Freizeitgestaltung“: the huts of allotments)
    ['31001_1313', 'gartenhaus'],
    ['31001_2020', 'buero'],
    ['31001_2310', 'wohnhaus'], // (a shop with flats above it)
    ['31001_2460', 'garage'],
    ['31001_2461', 'parkhaus'],
    ['31001_2463', 'garage'],
    ['31001_2721', 'scheune'],
    ['31001_2723', 'schuppen'],
    ['31001_2740', 'gewaechshaus'],
    ['31001_3021', 'schule'],
    ['31001_3041', 'kirche'],
    ['31001_3043', 'kapelle'],
    ['31001_3072', 'feuerwehr'],
    ['31001_3073', 'oeffentlich'], // (barracks)
    ['31001_9998', ''],
    // structures that are no buildings have lists of their own, with the same numbers for other things
    ['51009_1610', 'ueberdachung'],
    ['51009_1611', 'carport'],
    ['51001_1003', 'turm'],
    ['51002_1290', 'schornstein'],
    ['51009_1700', null], // a wall,
    ['53001_1800', null], // a bridge,
    ['53009_2050', null], // a weir: no house
    ['2461', 'parkhaus'],
    ['Garage', 'garage'],
    ['Wohnhaus', 'wohnhaus'],
    ['Land- und forstwirtschaftliches Betriebsgebäude', 'scheune'],
    ['', ''],
    [undefined, ''],
  ])
    assert.equal(HAEUSER.funktion(v), w, String(v));
});

// the list of the tiles in the service's own form: strips of the country eight tiles wide, whose boxes tell how far the tiles' middles reach; neighbours share a column
const liste = (schritt = 1000) => {
  const S = 'https://haus.test/a/',
    streifen = (x0, nr) => {
      const K = [];
      for (let x = 0; x <= 8; x++) for (let y = -3; y <= 3; y++) if (x !== (nr === 1 ? 8 : 0) || Math.abs(y % 2) === nr - 1) K.push({ b: [x0 + x * schritt, y * schritt, `${nr}${x}${y + 3}`] }); // prettier-ignore
      return K;
    },
    L = { 'liste.json': { root: { box: [5e5, 6e6, 7e5, 8e5, 573], children: [1, 2].map(nr => ({ box: [5e5 + (nr === 1 ? 4 : 12) * schritt, 6e6, 8 * schritt, 6 * schritt, 573, `daten/${nr}.json`] })) } }, 'daten/1.json': { root: { children: streifen(0, 1) } }, 'daten/2.json': { root: { children: streifen(8 * schritt, 2) } } }, // prettier-ignore
    fragen = [];
  const holen = async u => (fragen.push(u.replace(S, '')), { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(L[u.replace(S, '')])).buffer }); // prettier-ignore
  return {
    fragen,
    such: async (x, y, r) => (await HAEUSER.suche(NETZ.mach({ holen }), S + 'liste.json', [5e5 + x - r, 5e5 + x + r, 6e6 + y - r, 6e6 + y + r])).map(k => k.url.replace(/.*tiles.(\d+).b3dm/, '$1')).sort(), // prettier-ignore
  };
};
test('which files hold a place: its own tile, the next one near an edge, four at a corner, nothing more', async () => {
  for (const schritt of [1000, 2000]) {
    const L = liste(schritt),
      k = schritt / 1000;
    assert.deepEqual(await L.such(3000 * k, 1000 * k, 200), ['134'], 'in the middle');
    assert.deepEqual(L.fragen, ['liste.json', 'daten/1.json']);
    assert.deepEqual(await L.such(3000 * k + 400 * k, 1000 * k, 200 * k), ['134', '144'], 'near the edge');
    assert.deepEqual(await L.such(3500 * k, 1500 * k, 60), ['134', '135', '144', '145'], 'at a corner');
    // the column between two strips is shared out between them
    assert.deepEqual(await L.such(8000 * k, 0, 700 * k), ['172', '173', '174', '183', '202', '204', '212', '213', '214'], 'between two strips'); // prettier-ignore
    assert.deepEqual(await L.such(60000, 0, 200), [], 'nobody there');
  }
});

test('what the model only made up: canopies as high as the eaves above them, new houses of nine metres', () => {
  const flach = (w, d, h) => baue({ art: 'flach', w, d, traufe: h, first: h, az: 20, x: 5, y: 5 }),
    zahl = f => [f.dach, f.traufe, f.first, !!f.flaechen, !!f.hoeheGeschaetzt, !!f.dachGeschaetzt];
  // a canopy of 3 × 4 m with its top at 8.7 m: what was measured was the roof of the house above it
  assert.deepEqual(zahl(HAEUSER.ehrlich(flach(3, 4, 8.7), 'ueberdachung')), ['flach', 2.6, 2.6, false, true, false]);
  assert.deepEqual(zahl(HAEUSER.ehrlich(flach(3, 4, 2.9), 'ueberdachung')), ['flach', 2.9, 2.9, true, false, false]);
  assert.deepEqual(zahl(HAEUSER.ehrlich(flach(20, 30, 8.7), 'ueberdachung')), ['flach', 8.7, 8.7, true, false, false]);
  // without a measurement the surveyors put up a box: 3 m under 25 m², else 9 m
  assert.deepEqual(zahl(HAEUSER.ehrlich(flach(10, 9, 9), 'wohnhaus')), ['unbekannt', undefined, undefined, false, true, true]); // prettier-ignore
  assert.deepEqual(zahl(HAEUSER.ehrlich(flach(4, 5, 3), 'schuppen')), ['flach', 3, 3, true, true, true]);
  assert.deepEqual(zahl(HAEUSER.ehrlich(flach(10, 9, 8.4), 'wohnhaus')), ['flach', 8.4, 8.4, true, false, false]);
});

const ORT = { lat: 52.4042, lon: 13.0385 };
const mach = m => NETZ.mach({ holen: m.holen, entziffere: MUSTER.entziffere, versuche: 1 });

test('from the service to houses: the right files, the right places', async () => {
  const m = MUSTER.ort(ORT),
    netz = mach(m),
    r = await HAEUSER.hole({ ort: ORT }, { netz, radius: 120, stand: '2026' });
  assert.deepEqual(r.hinweise, []);
  assert.equal(r.haeuser.length, m.haeuser.length);
  assert.equal(netz.zahl.anfragen, 3); // the root, one block, one tile
  assert.match(r.quelle.von, /BKG 2026/);
  for (const h of m.haeuser) {
    const f = r.haeuser.find(q => q.kennung === h.kennung),
      M = [0, 1].map(k => f.grundriss.reduce((s, p) => s + p[k], 0) / f.grundriss.length);
    assert.equal(f.dach, h.art, h.kennung);
    nah(M[0], h.x, 0.12, h.kennung + ' x');
    nah(M[1], h.y, 0.12, h.kennung + ' y');
    nah(f.first, h.first, 0.12, h.kennung + ' ridge');
    nah(GRUND.inhalt(f.grundriss), h.w * h.d, 0.02 * h.w * h.d + 0.4, h.kennung + ' area');
    assert.ok(GRUND.lies({ ...GRUND.leer({ ort: m.ort, grenze: m.grenze }), bestand: [f] }).hinweise.length === 0);
  }
  assert.equal(r.haeuser.find(q => q.kennung === 'MUSTER0008').funktion, 'scheune');
  // a small radius takes only what stands near
  const k = await HAEUSER.hole({ ort: ORT }, { netz: mach(m), radius: 20 });
  assert.deepEqual(k.haeuser.map(h => h.kennung), ['MUSTER0001', 'MUSTER0002']); // prettier-ignore
});

test('services fail: a sentence, no throw; giving up passes through', async () => {
  const m = MUSTER.ort(ORT);
  m.aus.add('sgx.geodatenzentrum.de');
  const r = await HAEUSER.hole({ ort: ORT }, { netz: mach(m) });
  assert.deepEqual(r.haeuser, []);
  assert.equal(r.quelle, null);
  assert.equal(r.hinweise.length, 1);
  const n = MUSTER.ort(ORT),
    kaputt = NETZ.mach({ versuche: 1, holen: async (u, o) => (/b3dm$/.test(u) ? { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(40) } : n.holen(u, o)) }), // prettier-ignore
    s = await HAEUSER.hole({ ort: ORT }, { netz: kaputt });
  assert.equal(s.haeuser.length, 0);
  assert.equal(s.hinweise.length, 1);
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(HAEUSER.hole({ ort: ORT }, { netz: NETZ.mach({ holen: n.holen, abbruch: ac.signal }) }), { art: 'abbruch' }); // prettier-ignore
});
