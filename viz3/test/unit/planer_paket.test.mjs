// The packet of a property (src/grund/grund_schema.js) and its measures (src/grund/grund_geo.js): pure, in node. docs/planer/KONZEPT.md, „Der Kern“
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUNDGEO as G } from '../../src/grund/grund_geo.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const ort = { lat: 52.4042, lon: 13.0385, land: 'DE', bundesland: 'BB', hoehe: 35 };

test('metres on the ground: there and back, true to the ellipsoid', () => {
  const [x, y] = G.meter(ort, 13.0395, 52.4052);
  // WGS84 at 52.4° north: one degree of longitude 68 056 m, of latitude 111 274 m
  nah(x, 68.06, 0.05, 'Ost');
  nah(y, 111.27, 0.05, 'Nord');
  const [lon, lat] = G.grad(ort, x, y);
  nah(lon, 13.0395, 1e-9);
  nah(lat, 52.4052, 1e-9);
});

test('UTM as the states use it (EPSG:25832, 25833), there and back', () => {
  // reference values: pyproj 3.7, EPSG:4326 → EPSG:25832 and EPSG:25833
  for (const [lon, lat, zone, e, n] of [
    [13.0385, 52.4042, 33, 366564.77, 5807806.08],
    [10.75, 50.5, 32, 624108.1955, 5595688.0881],
    [7.1, 51.2, 32, 367256.9545, 5673781.6022],
    [14.9, 51.1, 33, 492998.1351, 5660950.1169],
  ]) {
    const [x, y] = G.utm(lon, lat, zone),
      [l, b] = G.utmGrad(x, y, zone);
    nah(x, e, 0.001, 'Ost');
    nah(y, n, 0.001, 'Nord');
    nah(l, lon, 1e-9, 'Länge');
    nah(b, lat, 1e-9, 'Breite');
  }
  // on the central meridian the easting is 500 000 exactly, the northing the meridian arc × 0.9996
  const [e0, n0] = G.utm(15, 50, 33);
  nah(e0, 500000, 1e-6);
  nah(n0, 5538630.7027, 0.001);
  assert.equal(G.zone(7.1), 32);
  assert.equal(G.zone(13.4), 33);
});

test('Web Mercator and its tiles', () => {
  const [e, n] = G.merc(13.0385, 52.4042);
  const [lon, lat] = G.mercGrad(e, n);
  nah(lon, 13.0385, 1e-10);
  nah(lat, 52.4042, 1e-10);
  nah(e, 1451439.18, 0.01); // 13.0385 · 111 319.490793
  // the middle of the world is the corner of four tiles, the north west one of zoom 1 begins at −180°
  assert.deepEqual(G.kachel(1, 0, 0), [1, 1]);
  const [kx, ky] = G.kachel(16, 13.0385, 52.4042),
    [l0, b0] = G.kachelGrad(16, kx, ky);
  nah(l0, 13.0385, 1e-9);
  nah(b0, 52.4042, 1e-9);
  nah(G.streckung(60), 2, 1e-12, '1/cos 60°');
});

const klein = () => ({
  v: 1,
  id: 'probe',
  name: 'Probe',
  ort: { ...ort },
  grenze: [
    [0, 0],
    [20, 0],
    [20, 30],
    [0, 30],
  ],
  gelaende: {
    x0: -10,
    y0: -10,
    schritt: 10,
    nx: 5,
    ny: 6,
    z: Array.from({ length: 30 }, (_, i) => Math.floor(i / 5) * 100),
  },
  bestand: [
    {
      id: 'h1',
      typ: 'haus',
      grundriss: [
        [4, 4],
        [12, 4],
        [12, 12],
        [4, 12],
      ],
      traufe: 3,
      first: 6,
      dach: 'sattel',
      sicher: 1,
      quelle: 'lod2',
    },
    { id: 'b1', typ: 'baum', x: 15, y: 25, krone: 6, hoehe: 9, art: 'apfel', sicher: 0.6, quelle: 'luftbild' },
    {
      id: 'z1',
      typ: 'zaun',
      linie: [
        [0, 0],
        [20, 0],
      ],
      hoehe: 1.2,
    },
  ],
  quellen: [{ was: 'Häuser', von: 'BKG', lizenz: 'CC BY 4.0', stand: '2026', link: 'https://basemap.de' }],
});

test('a good packet passes and is given back as it was', () => {
  const p = klein(),
    r = GRUND.lies(p);
  assert.deepEqual(r.fehler, []);
  assert.deepEqual(r.paket, klein());
  assert.deepEqual(GRUND.lies(JSON.stringify(p)).paket, klein()); // also as text
});

test('what cannot be used is said, in German, and nothing throws', () => {
  for (const [macht, wort] of [
    [p => (p.v = 9), /neuere/i],
    [
      p =>
        (p.grenze = [
          [0, 0],
          [1, 1],
        ]),
      /grenze/i,
    ],
    [p => (p.grenze[1] = ['a', 0]), /grenze/i],
    [
      p =>
        (p.grenze = [
          [0, 0],
          [20, 30],
          [20, 0],
          [0, 30],
        ]),
      /kreuzt/i,
    ],
    [p => (p.ort.lat = 'x'), /ort/i],
    [p => (p.gelaende.z.length = 7), /gel/i],
    [
      p =>
        (p.grenze = [
          [0, 0],
          [9000, 0],
          [9000, 9000],
          [0, 9000],
        ]),
      /gro/i,
    ],
  ]) {
    const p = klein();
    macht(p);
    const r = GRUND.lies(p);
    assert.equal(r.paket, null, String(wort));
    assert.ok(
      r.fehler.some(f => wort.test(f)),
      `${wort}: ${r.fehler}`
    );
  }
  for (const x of [null, undefined, 3, 'kein json', '[]', '{}']) assert.equal(GRUND.lies(x).paket, null);
});

test('one bad thing does not cost the garden: it is left out and said', () => {
  const p = klein();
  p.bestand.push(
    { id: 'x', typ: 'haus', grundriss: [[0, 0]] },
    { id: 'y', typ: 'baum', x: 1, y: null },
    { typ: 'ufo', x: 1, y: 1 }
  );
  const r = GRUND.lies(p);
  assert.equal(r.fehler.length, 0);
  assert.deepEqual(
    r.paket.bestand.map(b => b.id),
    ['h1', 'b1', 'z1']
  );
  assert.equal(r.hinweise.length, 3);
});

test('things get a name of their own, the border runs counter-clockwise, unknown fields stay', () => {
  const p = klein();
  delete p.bestand[1].id;
  p.bestand[2].id = 'h1'; // twice the same
  p.grenze.reverse();
  p.spaeter = { neu: 1 };
  const q = GRUND.lies(p).paket;
  assert.equal(new Set(q.bestand.map(b => b.id)).size, 3);
  assert.ok(GRUND.inhalt(q.grenze) > 0);
  assert.equal(GRUND.inhalt(q.grenze), 600);
  assert.equal(GRUND.umfang(q.grenze), 100);
  assert.deepEqual(q.spaeter, { neu: 1 });
});

test('the height of the ground: between the points of the grid, flat without one, calm beyond its edge', () => {
  const p = GRUND.lies(klein()).paket,
    h = GRUND.hoehe(p);
  nah(h(0, -10), 0, 1e-9);
  nah(h(0, 0), 1, 1e-9);
  nah(h(3, 5), 1.5, 1e-9);
  nah(h(0, -500), 0, 1e-9); // (the last value of the edge goes on)
  const e = klein();
  delete e.gelaende;
  assert.equal(GRUND.hoehe(GRUND.lies(e).paket)(3, 4), 0);
  // a finer field inside a coarser one: the fine one counts where it is, and there is no step where it ends
  const f = klein();
  f.gelaende.fern = { x0: -200, y0: -200, schritt: 100, nx: 5, ny: 5, z: Array(25).fill(300) };
  const g = GRUND.hoehe(GRUND.lies(f).paket);
  nah(g(0, 0), 1, 1e-9);
  nah(g(150, 150), 3, 1e-9);
  let gross = 0;
  for (let x = -60; x < 90; x += 0.5) gross = Math.max(gross, Math.abs(g(x + 0.5, 10) - g(x, 10)));
  assert.ok(gross < 0.2, 'Stufe ' + gross);
});

test('the invented examples of the repository are good packets', () => {
  const dir = new URL('../../planer/beispiele/', import.meta.url);
  const L = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
  assert.ok(L.length >= 3, 'eben, Hang, L-Form');
  for (const f of L) {
    const r = GRUND.lies(fs.readFileSync(new URL(f, dir), 'utf8'));
    assert.deepEqual([r.fehler, r.hinweise], [[], []], f);
  }
});

test('the tone of stones is grey or warm: the blue a photo has in the shade is left out, also of gardens saved with it', () => {
  const mit = ton => {
    const P = [[0, 0], [20, 0], [20, 20], [0, 20]], // prettier-ignore
      r = GRUND.lies({ v: 1, ort: { lat: 51, lon: 10 }, grenze: P, bestand: [{ typ: 'flaeche', art: 'hof', umriss: [[1, 1], [5, 1], [5, 5]], ton }, { typ: 'weg', linie: [[6, 6], [9, 9]], ton }] }); // prettier-ignore
    return r.paket.bestand.map(d => d.ton);
  };
  for (const t of [[1, 1, 1], [1.26, 1.04, 0.85], [0.55, 0.5, 0.5], [0.94, 1, 1.07]]) assert.deepEqual(mit(t), [t, t]); // prettier-ignore
  for (const t of [[0.24, 0.5, 0.92], [0.71, 0.84, 1.01], [0.8, 1.1, 0.7], 'rot', [1, 1], [1, NaN, 1]]) assert.deepEqual(mit(t), [undefined, undefined], JSON.stringify(t)); // prettier-ignore
});

test('the doors of a house belong to the packet: good ones stay as they are, nonsense is left out', () => {
  const p = JSON.parse(fs.readFileSync(new URL('../../planer/beispiele/eben.json', import.meta.url), 'utf8')),
    h = p.bestand.find(d => d.typ === 'haus');
  h.tueren = [{ x: 1.25, y: -3.5, art: 'terrasse' }, { x: 4, y: 2, art: 'haustuer', b: 1.1 }]; // prettier-ignore
  assert.deepEqual(GRUND.lies(p).paket.bestand.find(d => d.id === h.id).tueren, h.tueren);
  for (const T of ['x', [null], [{ x: 1 }], [{ x: 'a', y: 2 }], Array(40).fill({ x: 1, y: 2 })]) {
    h.tueren = T;
    const q = GRUND.lies(p).paket.bestand.find(d => d.id === h.id);
    assert.ok(q && !('tueren' in q), JSON.stringify(T).slice(0, 40));
  }
});
