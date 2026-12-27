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

test('no walls told: the outline comes from the roof', () => {
  const K = MUSTER.koerper({ ...HAUS, art: 'walm', az: 31 }),
    f = HAEUSER.form(dreiecke(K.dach), []);
  assert.equal(f.grundriss.length, 4);
  nah(GRUND.inhalt(f.grundriss), HAUS.w * HAUS.d, 0.6);
  assert.equal(HAEUSER.form([], dreiecke(K.wand)), null);
});

test('what a building is for: numbers of the official list and words', () => {
  for (const [v, w] of [
    ['31001_1010', 'wohnhaus'],
    ['31001_2463', 'garage'],
    ['31001_2721', 'scheune'],
    ['31001_2723', 'schuppen'],
    ['31001_3041', 'kirche'],
    ['31001_1313', 'gartenhaus'],
    ['31001_2740', 'gewaechshaus'],
    ['2461', 'parkhaus'],
    ['31001_9998', ''],
    ['Garage', 'garage'],
    ['Wohnhaus', 'wohnhaus'],
    ['Land- und forstwirtschaftliches Betriebsgebäude', 'scheune'],
    ['', ''],
    [undefined, ''],
  ])
    assert.equal(HAEUSER.funktion(v), w, String(v));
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
  assert.match(r.quelle.von, /BKG \(2026\)/);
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
