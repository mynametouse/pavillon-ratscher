// The ground out of open elevation tiles (src/grund/daten/gelaende.js): an invented landscape, and services that answer with pictures of it. Pure, in node. docs/planer/daten.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { NETZ } from '../../src/grund/daten/netz.js';
import { GELAENDE } from '../../src/grund/daten/gelaende.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const hoechstens = (a, b, was) => assert.ok(a <= b, `${was} ${a}, höchstens ${b}`);
const streuung = L => {
  const m = L.reduce((s, v) => s + v, 0) / L.length;
  return Math.sqrt(L.reduce((s, v) => s + (v - m) ** 2, 0) / L.length);
};

// ---------------- the landscape ----------------
const PARK = { lat: 52.4042, lon: 13.0385 }, // (a public park)
  [LON, LAT] = GRUNDGEO.kachelGrad(13, 4393, 2691),
  ECKE = { lat: LAT, lon: LON }; // the corner of four tiles, of zoom 13 and so of every finer one
const garten = (b, t) => [
  [-b / 2, -t / 2],
  [b / 2, -t / 2],
  [b / 2, t / 2],
  [-b / 2, t / 2],
];
const MAUER = 12, // so far north of the place a wall holds the ground 1 m higher (the terrace runs out over 60 m)
  GRABEN = -14, // so far east, that is to the west, a ditch of half a metre runs north
  HUEGEL = [120, 90];
// 2 % up to the east, 3 % down to the north, a hill of 14 m in the north east, the wall, the ditch
const landschaft = ort => (lon, lat) => {
  const x = (lon - ort.lon) * 111320 * Math.cos((ort.lat * Math.PI) / 180),
    y = (lat - ort.lat) * 111270;
  return (
    35.27 +
    0.02 * x -
    0.03 * y +
    14 * Math.exp(-((x - HUEGEL[0]) ** 2 + (y - HUEGEL[1]) ** 2) / 5000) +
    (y > MAUER ? Math.max(0, 1 - (y - MAUER) / 60) : 0) -
    0.5 * Math.exp(-(((x - GRABEN) / 2.5) ** 2))
  );
};
const land = { [PARK.lat]: landschaft(PARK), [ECKE.lat]: landschaft(ECKE) };

// ---------------- the services ----------------
// a tile: the landscape in the middle of every pixel, rounded as the service rounds. Only so far around the place as it is asked for, the rest is flat (that saves time)
const fertig = new Map();
function kachel(ort, z, x, y, px, weit) {
  const k = [ort.lat, z, x, y, px, weit].join();
  if (!fertig.has(k)) {
    const H = new Float64Array(px * px).fill(35),
      mitte = GRUNDGEO.kachel(z, ort.lon, ort.lat),
      m = (40075017 / 2 ** z / px) * Math.cos((ort.lat * Math.PI) / 180), // metres per pixel
      r = (z > 14 ? weit : 620) / m,
      lon = Array.from({ length: px }, (_, i) => GRUNDGEO.kachelGrad(z, x + (i + 0.5) / px, y)[0]);
    for (let j = 0; j < px; j++) {
      if (Math.abs((y - mitte[1]) * px + j) > r) continue;
      const lat = GRUNDGEO.kachelGrad(z, x, y + (j + 0.5) / px)[1];
      for (let i = 0; i < px; i++)
        if (Math.abs((x - mitte[0]) * px + i) <= r) H[j * px + i] = land[ort.lat](lon[i], lat);
    }
    fertig.set(k, GELAENDE.kodiere(H, px, px, px === 512 ? 2 ** (19 - z) / 256 : 1 / 256));
  }
  return fertig.get(k);
}
const ADRESSE =
  /^https:\/\/(?:(tiles\.mapterhorn\.com)\/(\d+)\/(\d+)\/(\d+)\.webp|(s3\.amazonaws\.com)\/elevation-tiles-prod\/terrarium\/(\d+)\/(\d+)\/(\d+)\.png)$/;
// antwort(zoom, x, y, service): true or 1: the tile comes, null: there is none, or a picture of its own, or it throws
function netz(ort, antwort = () => 1, weit = 90) {
  const fragen = [];
  return {
    fragen,
    async hole(url, art) {
      fragen.push(url);
      const m = ADRESSE.exec(url);
      if (!m || art !== 'bild') throw new Error('so fragt man nicht: ' + art + ' ' + url);
      const [z, x, y] = (m[1] ? m.slice(2, 5) : m.slice(6, 9)).map(Number),
        px = m[1] ? 512 : 256,
        a = antwort(z, x, y, px === 512 ? 'mapterhorn' : 'aws');
      return typeof a === 'object' ? a : kachel(ort, z, x, y, px, weit);
    },
  };
}
const aus = (art = 'netz') => {
  throw new NETZ.Fehler(art, 'tiles');
};
const zoom = L => [...new Set(L.map(u => +(ADRESSE.exec(u)[2] || ADRESSE.exec(u)[6])))].sort((a, b) => a - b);

// how far a field is from the landscape, at its own points; wo(x, y): only these
function abweichung(g, hoehe, ort, wo = () => true) {
  const L = [];
  for (let j = 0; j < g.ny; j++)
    for (let i = 0; i < g.nx; i++) {
      const x = g.x0 + i * g.schritt,
        y = g.y0 + j * g.schritt;
      if (wo(x, y)) L.push(g.z[j * g.nx + i] / 100 + hoehe - land[ort.lat](...GRUNDGEO.grad(ort, x, y)));
    }
  return {
    n: L.length,
    max: L.reduce((m, v) => Math.max(m, Math.abs(v)), 0),
    rms: Math.sqrt(L.reduce((s, v) => s + v * v, 0) / L.length),
  };
}
// (at the wall itself no raster can be right to the centimetre, and a coarse one not at the ditch either)
const abseits = weg => (x, y) => Math.abs(y - MAUER) > weg && (weg < 3 || Math.abs(x - GRABEN) > weg);

// ---------------- the pure parts ----------------
test('colours are heights, there and back', () => {
  const b = GELAENDE.entziffere({
    w: 4,
    h: 2,
    data: [
      128, 0, 0, 255, 128, 100, 128, 255, 127, 255, 0, 255, 0, 0, 0, 255, 128, 35, 32, 255, 128, 35, 32, 0, 255, 255,
      255, 255, 126, 0, 0, 255,
    ],
  });
  // 0 m, 100.5 m, −1 m, none, 35.125 m, see-through: none, far too high: none, −512 m: none
  assert.deepEqual([...b.z], [0, 100.5, -1, NaN, 35.125, NaN, NaN, NaN]);
  assert.equal(b.q, 0.125); // the step is read from the numbers, those that are none do not count
  const H = [812.34, -3.2, NaN, 0, 2961.996],
    k = GELAENDE.kodiere(H, 5, 1, 1 / 32);
  assert.deepEqual([k.w, k.h, k.data.length], [5, 1, 20]);
  const z = GELAENDE.entziffere(k);
  assert.equal(z.q, 1 / 32);
  H.forEach((v, i) => (v === v ? nah(z.z[i], v, 1 / 64 + 1e-9) : assert.ok(Number.isNaN(z.z[i]))));
});

// a raster of n × n points 1 m apart, rounded to q
const raster = (n, f, q) =>
  Float64Array.from({ length: n * n }, (_, k) => Math.round(f(k % n, Math.floor(k / n)) / q) * q);
// the error of the slope: how much the first differences over 1 m scatter, away from the edge of the raster
function treppe(z, n) {
  const X = [],
    Y = [];
  for (let y = 12; y < n - 12; y++)
    for (let x = 12; x < n - 12; x++) {
      X.push(z[y * n + x + 1] - z[y * n + x]);
      Y.push(z[y * n + x + n] - z[y * n + x]);
    }
  return Math.hypot(streuung(X), streuung(Y));
}
test('the stairs of the rounding go: a slope of 2 % rounded to 12 cm becomes a slope again', () => {
  const n = 96,
    q = 0.125;
  for (const [sx, sy] of [
    [0.02, 0],
    [0, 0.02],
    [0.014, -0.014],
    [-0.0187, 0.0072],
    [0.05, 0.02],
    [0.01, 0],
  ]) {
    const roh = raster(n, (x, y) => 40 + sx * x + sy * y, q),
      z = GELAENDE.glatt(roh, n, n, q);
    hoechstens(treppe(z, n), treppe(roh, n) / 4, `Hang ${sx} ${sy}: Treppe vorher ${treppe(roh, n)}, nachher`);
    // and it never says anything else than the data do: within half a step
    for (let k = 0; k < z.length; k++) hoechstens(Math.abs(z[k] - roh[k]), q / 2 + 1e-9, 'Abstand zu den Daten');
  }
});
test('what is an edge stays one: a wall, a ditch, a terrace', () => {
  const n = 64,
    q = 1 / 32,
    f = (x, y) => 40 + 0.01 * x + (y > 30 ? 1 : 0) - (x === 20 || x === 21 ? 0.6 : 0),
    roh = raster(n, f, q),
    z = GELAENDE.glatt(roh, n, n, q);
  for (let x = 5; x < n - 5; x++) {
    nah(z[31 * n + x] - z[30 * n + x], 1, 0.02, 'Mauer');
    for (const y of [10, 29, 32, 50]) nah(z[y * n + x], f(x, y), 0.02, 'neben Mauer und Graben');
  }
});
test('holes are filled from around them, a single point far off is none', () => {
  const n = 64,
    f = (x, y) => 300 + 0.1 * x - 0.05 * y,
    z = raster(n, f, 1 / 32);
  z[20 * n + 20] = NaN;
  z[40 * n + 12] += 60;
  z[41 * n + 50] -= 25;
  z[41 * n + 51] -= 25;
  for (let y = 28; y < 36; y++) for (let x = 28; x < 36; x++) z[y * n + x] = NaN;
  const { data } = GELAENDE.kodiere(z, n, n, 1 / 32),
    g = GELAENDE.glatt(GELAENDE.entziffere({ w: n, h: n, data }).z, n, n, 1 / 32);
  for (let k = 0; k < g.length; k++) {
    const x = k % n,
      y = Math.floor(k / n),
      gross = x > 26 && x < 37 && y > 26 && y < 37;
    nah(g[k], f(x, y), gross ? 0.25 : 0.05, `bei ${x} ${y}`);
  }
  assert.ok([...GELAENDE.glatt(new Float64Array(9).fill(NaN), 3, 3, 1)].every(Number.isNaN)); // (nothing known: nothing said)
});
test('it is fast: a whole tile in a moment', () => {
  const n = 512,
    roh = raster(n, (x, y) => 200 + 0.02 * x + 3 * Math.sin(y / 40), 1 / 32),
    T = [0, 0, 0, 0].map(() => {
      const t = performance.now();
      GELAENDE.glatt(roh, n, n, 1 / 32);
      return performance.now() - t;
    });
  hoechstens(Math.min(...T), 150, 'ms für 512 × 512:');
});

// ---------------- from the service to the packet ----------------
for (const [name, ort] of Object.entries({ 'in the park': PARK, 'on the corner of four tiles': ECKE }))
  test(`the ground of a garden ${name}: right near and far, the right way round, few tiles`, async () => {
    const grenze = garten(30, 40),
      N = netz(ort),
      texte = [],
      r = await GELAENDE.hole({ ort, grenze }, { netz: N, meldung: (t, a) => texte.push([t, a]) }),
      g = r.gelaende;
    assert.deepEqual(r.hinweise, []);
    // the origin
    const hier = land[ort.lat](ort.lon, ort.lat);
    nah(r.hoehe, hier, 0.05, 'Höhe am Ursprung');
    assert.equal(r.hoehe, Math.round(r.hoehe * 100) / 100);
    nah(g.z[-g.y0 * g.nx - g.x0], 0, 1, 'cm am Ursprung');
    // the fields
    assert.deepEqual([g.x0, g.y0, g.schritt, g.nx, g.ny], [-35, -40, 1, 71, 81]);
    const f = g.fern;
    assert.deepEqual([f.x0, f.y0, f.schritt, f.nx, f.ny], [-400, -400, 10, 81, 81]);
    for (const q of [g, f]) {
      assert.equal(q.z.length, q.nx * q.ny);
      assert.ok(Array.isArray(q.z) && q.z.every(v => Number.isInteger(v) && !Object.is(v, -0)), 'ganze Zentimeter');
    }
    const a = abweichung(g, r.hoehe, ort, abseits(1.5)),
      b = abweichung(f, r.hoehe, ort, abseits(15));
    hoechstens(a.max, 0.05, 'nah daneben (m):');
    hoechstens(b.max, 0.3, 'fern daneben (m):');
    assert.ok(a.n > 5000 && b.n > 5000);
    // the hill is in the north east: the highest point of the far field
    const o = f.z.indexOf(
      Math.max(...f.z.map((v, k) => (Math.hypot((k % 81) - 40, Math.floor(k / 81) - 40) < 20 ? v : -1e9)))
    );
    nah(f.x0 + (o % f.nx) * f.schritt, HUEGEL[0], 15, 'Hügel Ost');
    nah(f.y0 + Math.floor(o / f.nx) * f.schritt, HUEGEL[1], 15, 'Hügel Nord');
    // nowhere a seam: from point to point it goes as the landscape does, also where two tiles meet (at x = 0 and y = 0 on the corner)
    const S = [],
      R = [];
    for (let j = 0; j < g.ny - 1; j++)
      for (let i = 0; i < g.nx - 1; i++)
        for (const [di, dj] of [
          [1, 0],
          [0, 1],
        ]) {
          const x = g.x0 + i,
            y = g.y0 + j;
          if (Math.abs(y - MAUER) < 2.5 || Math.abs(x - GRABEN) < 7) continue;
          const auf = (g.z[(j + dj) * g.nx + i + di] - g.z[j * g.nx + i]) / 100,
            soll = land[ort.lat](...GRUNDGEO.grad(ort, x + di, y + dj)) - land[ort.lat](...GRUNDGEO.grad(ort, x, y));
          S.push(auf - soll);
          if ((di && (x === -1 || !x)) || (dj && (y === -1 || !y))) R.push(auf - soll);
        }
    hoechstens(Math.max(...S.map(Math.abs)), 0.02, 'Sprung von Punkt zu Punkt (m):');
    hoechstens(streuung(R), 1.3 * streuung(S), 'an den Rändern der Kacheln:');
    // the wall holds what it held, the ditch is as deep as it was
    const z = (x, y) => g.z[(y - g.y0) * g.nx + x - g.x0] / 100;
    for (const x of [-9, 0, 10, 15])
      nah(z(x, 13) - z(x, 11), 0.92, 0.12, 'Mauer (1 m, 2 m weit gemessen, der Hang geht 6 cm hinab)');
    for (const y of [-30, 0, 9]) nah((z(-20, y) + z(-8, y)) / 2 - z(-14, y), 0.5, 0.06, 'Graben');
    // few tiles, each asked once, and what they are
    hoechstens(N.fragen.length, 8, 'Kacheln:');
    assert.equal(new Set(N.fragen).size, N.fragen.length);
    assert.deepEqual(zoom(N.fragen), [13, 16]);
    assert.equal(N.fragen.length, ort === ECKE ? 8 : 3);
    assert.deepEqual(r.quelle, {
      was: 'Gelände',
      von: '© Mapterhorn, offene Geländemodelle der Länder',
      lizenz: 'offene Daten, je Land (siehe Link)',
      stand: '',
      link: 'https://mapterhorn.com/attribution',
    });
    assert.ok(texte.length && texte.every(([t, v], i) => t && v >= (i ? texte[i - 1][1] : 0) && v <= 1));
    assert.equal(texte.at(-1)[1], 1);
  });

test('in the packet it is the ground: checked, and right between the points too', async () => {
  const grenze = garten(30, 40),
    r = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK) }),
    p = { ...GRUND.leer({ ort: { ...PARK, hoehe: r.hoehe }, grenze }), gelaende: r.gelaende, quellen: [r.quelle] },
    q = GRUND.lies(p);
  assert.deepEqual([q.fehler, q.hinweise], [[], []]);
  assert.deepEqual(q.paket.gelaende, r.gelaende);
  const h = GRUND.hoehe(q.paket),
    soll = (x, y) => land[PARK.lat](...GRUNDGEO.grad(PARK, x, y)) - r.hoehe;
  nah(h(0, 0), 0, 0.01);
  for (let k = 0; k < 400; k++) {
    const x = ((k * 0.754877) % 1) * 30 - 15,
      y = ((k * 0.569841) % 1) * 40 - 20;
    if (abseits(1.5)(x, y)) nah(h(x, y), soll(x, y), 0.06, `bei ${x} ${y}`);
    if (abseits(20)(x * 26, y * 19)) nah(h(x * 26, y * 19), soll(x * 26, y * 19), 0.35, `bei ${x * 26} ${y * 19}`);
  }
});

test('a place off the property, a border that is not there yet, other widths, the other side of the world', async () => {
  const grenze = garten(20, 20).map(([x, y]) => [x + 70.4, y - 30.2]),
    r = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK, undefined, 140) }),
    g = r.gelaende;
  assert.deepEqual([g.x0, g.y0], [40, -61]);
  assert.ok(g.x0 + (g.nx - 1) * g.schritt >= 100.4 && g.y0 + (g.ny - 1) * g.schritt >= -0.2);
  nah(r.hoehe, land[PARK.lat](PARK.lon, PARK.lat), 0.3, 'Höhe am Ursprung'); // (from the far field)
  nah(GRUND.hoehe({ gelaende: g })(0, 0), 0, 0.01);
  hoechstens(abweichung(g, r.hoehe, PARK, abseits(1.5)).max, 0.05, 'nah daneben (m):');
  const o = await GELAENDE.hole({ ort: PARK }, { netz: netz(PARK) });
  assert.deepEqual([o.gelaende.x0, o.gelaende.nx, o.gelaende.ny], [-20, 41, 41]);
  const { gelaende: w } = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK), rand: 5, fern: 590 });
  assert.deepEqual([w.x0, w.y0, w.fern.x0, w.fern.schritt, w.fern.nx], [55, -46, -600, 20, 61]);
  // at the date line the tiles begin again with 0
  const N = netz(PARK, () => null);
  await GELAENDE.hole({ ort: { lat: -16.8, lon: 179.9999 } }, { netz: N });
  const X = N.fragen.map(u => ADRESSE.exec(u)).map(m => +(m[3] || m[7]) / 2 ** (m[2] || m[6]));
  assert.ok(X.includes(0) && X.every(x => x >= 0 && x < 1));
});

test('a large property gets coarser steps, never too many points; the far field grows with it', async () => {
  const N = netz(PARK, undefined, 200),
    r = await GELAENDE.hole({ ort: PARK, grenze: garten(300, 250) }, { netz: N }),
    g = r.gelaende;
  hoechstens(g.nx * g.ny, 40000, 'Punkte:');
  assert.deepEqual([g.x0, g.y0, g.schritt], [-170, -145, 2]);
  assert.ok(g.x0 + (g.nx - 1) * g.schritt >= 170 && g.y0 + (g.ny - 1) * g.schritt >= 145);
  hoechstens(abweichung(g, r.hoehe, PARK, abseits(3)).max, 0.05, 'nah daneben (m):');
  hoechstens(N.fragen.length, 8, 'Kacheln:');
  // 1 km, the largest there may be, the place at its south west corner
  const M = netz(PARK),
    s = await GELAENDE.hole({ ort: PARK, grenze: garten(1000, 1000).map(p => [p[0] + 500, p[1] + 500]) }, { netz: M }),
    f = s.gelaende.fern;
  hoechstens(s.gelaende.nx * s.gelaende.ny, 40000, 'Punkte:');
  assert.equal(f.schritt, 20);
  assert.ok(f.x0 <= -170 && f.x0 + (f.nx - 1) * f.schritt >= 1170);
  hoechstens(M.fragen.length, 8, 'Kacheln:');
  assert.equal(
    GRUND.lies({ ...GRUND.leer({ ort: PARK, grenze: garten(9, 9) }), gelaende: s.gelaende }).fehler.length,
    0
  );
});

test('where the finest zoom is missing a coarser one steps in, and it is said when that is coarse', async () => {
  const grenze = garten(30, 40);
  // zoom 15 and 14 are fine enough to say nothing
  for (const [da, tol] of [
    [15, 0.08],
    [14, 0.15],
  ]) {
    const N = netz(PARK, z => z <= da || null),
      r = await GELAENDE.hole({ ort: PARK, grenze }, { netz: N });
    assert.deepEqual(r.hinweise, []);
    assert.ok(zoom(N.fragen).includes(da));
    hoechstens(abweichung(r.gelaende, r.hoehe, PARK, abseits(6)).max, tol, `Stufe ${da}, daneben (m):`);
  }
  // only zoom 12
  const r = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK, z => z <= 12 || null) });
  assert.equal(r.hinweise.length, 1);
  assert.match(r.hinweise[0], /grob.* 12 m/);
  assert.ok(r.gelaende.fern);
  hoechstens(abweichung(r.gelaende, r.hoehe, PARK, abseits(25)).max, 1, 'Stufe 12, daneben (m):'); // (smoothed: see „ground seen from space“)
  // the tile of zoom 16 is there but its east holds nothing: there zoom 15 steps in. When no zoom knows more, it is said that heights are guessed
  const loch = (z, x, y) => {
    const { w, h, data } = kachel(PARK, z, x, y, 512, 90),
      b = { w, h, data: data.slice() },
      u = Math.floor((GRUNDGEO.kachel(z, PARK.lon, PARK.lat)[0] - x) * 512);
    for (let k = 0; k < w * h; k++) if (k % w > u) b.data.fill(0, k * 4, k * 4 + 4);
    return b;
  };
  const l = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK, (z, x, y) => (z < 16 ? 1 : loch(z, x, y))) });
  assert.deepEqual(l.hinweise, []);
  hoechstens(abweichung(l.gelaende, l.hoehe, PARK, abseits(6)).max, 0.08, 'halbe Kachel, daneben (m):');
  const e = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK, (z, x, y) => (z < 14 ? 1 : loch(z, x, y))) }),
    o = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK, loch) });
  assert.match(e.hinweise.join(), /^Ein Teil.*grob[^.]*6 m[^,]*, [^.,]*\.$/);
  assert.match(o.hinweise.join(), /geschätzt/);
  assert.ok(o.gelaende.z.every(Number.isInteger));
  // one of four tiles is missing down to zoom 12: only its quarter is coarse
  const s = await GELAENDE.hole(
    { ort: ECKE, grenze },
    { netz: netz(ECKE, (z, x, y) => (z > 12 && x >> (z - 13) === 4392 && y >> (z - 13) === 2690 ? null : 1)) }
  );
  assert.equal(s.hinweise.length, 1);
  assert.match(s.hinweise[0], /Teil.*grob/);
  hoechstens(
    abweichung(s.gelaende, s.hoehe, ECKE, (x, y) => (x > 1 || y < -1) && abseits(1.5)(x, y)).max,
    0.05,
    'die drei anderen (m):'
  );
  hoechstens(abweichung(s.gelaende, s.hoehe, ECKE).max, 1.2, 'das vierte (m):');
});

test('ground seen from space every 30 m: a house or trees beside the garden do not tilt it, a slope stays', async () => {
  // 4 % up to the north, and in the east something 9 m high and 44 m wide
  const hier = (lon, lat) => {
      const [x, y] = GRUNDGEO.meter(PARK, lon, lat);
      return 40 + 0.04 * y + (Math.hypot(x - 30, y) < 22 ? 9 : 0);
    },
    bild = (z, x, y) => {
      if (z > 12) return null;
      const Z = new Float64Array(512 * 512).map((_, k) => Math.round(2 * hier(...GRUNDGEO.kachelGrad(z, x + ((k % 512) + 0.5) / 512, y + (Math.floor(k / 512) + 0.5) / 512))) / 2); // prettier-ignore
      return { w: 512, h: 512, data: GELAENDE.kodiere(Z, 512, 512, 0.5).data };
    },
    r = await GELAENDE.hole({ ort: PARK, grenze: garten(30, 40) }, { netz: netz(PARK, bild) }),
    H = GRUND.hoehe({ gelaende: r.gelaende });
  nah((H(0, 18) - H(0, -18)) / 36, 0.04, 0.012, 'to the north');
  nah((H(13, 0) - H(-13, 0)) / 26, 0, 0.03, 'to the east');
});

test('Mapterhorn cannot be reached or has nothing: the second source, and it is said', async () => {
  const grenze = garten(30, 40);
  for (const [antwort, wort, fragen] of [
    [(z, x, y, wer) => (wer === 'aws' ? 1 : aus('zeit')), /nicht zu erreichen.*25 m.*später/, 3], // (a silent service is not asked zoom after zoom)
    [(z, x, y, wer) => (wer === 'aws' ? 1 : { w: 256, h: 256, data: [] }), /nicht zu erreichen.*25 m.*später/, 3],
    [(z, x, y, wer) => (wer === 'aws' ? 1 : null), /^Für diesen Ort.*25 m/, 9],
  ]) {
    const N = netz(PARK, antwort),
      r = await GELAENDE.hole({ ort: PARK, grenze }, { netz: N });
    assert.match(r.quelle.von, /^Terrain Tiles/);
    assert.equal(r.quelle.link, 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md');
    assert.equal(r.hinweise.length, 1);
    assert.match(r.hinweise[0], wort);
    hoechstens(abweichung(r.gelaende, r.hoehe, PARK, abseits(12)).max, 1, 'daneben (m):');
    assert.equal(r.gelaende.fern.nx, 81);
    hoechstens(N.fragen.filter(u => /mapterhorn/.test(u)).length, fragen, 'vergebliche Fragen:');
    assert.deepEqual(zoom(N.fragen.filter(u => /aws/.test(u))), [13]);
  }
});

test('one tile fails, or only the far ones: the rest is not lost', async () => {
  const grenze = garten(30, 40);
  // of the four tiles at zoom 16 one fails: zoom 15 steps in, nobody notices
  const r = await GELAENDE.hole(
    { ort: ECKE, grenze },
    { netz: netz(ECKE, (z, x, y) => (z === 16 && x === 35143 && y === 21527 ? aus('zeit') : 1)) }
  );
  assert.match(r.quelle.von, /^© Mapterhorn/);
  assert.deepEqual(r.hinweise, []);
  hoechstens(abweichung(r.gelaende, r.hoehe, ECKE, abseits(3)).max, 0.08, 'daneben (m):');
  // the far ones fail: the garden stands, and it is said
  const s = await GELAENDE.hole({ ort: PARK, grenze }, { netz: netz(PARK, z => (z < 14 ? aus() : 1)) });
  assert.ok(s.gelaende.z.length && !('fern' in s.gelaende));
  assert.equal(s.hinweise.length, 1);
  assert.match(s.hinweise[0], /Umgebung/);
  assert.deepEqual(GRUND.lies({ ...GRUND.leer({ ort: PARK, grenze }), gelaende: s.gelaende }).fehler, []);
});

test('no service at all: no ground, one sentence, and nothing throws', async () => {
  const leer = { gelaende: null, hoehe: null, quelle: null };
  for (const antwort of [() => aus(), () => aus('inhalt'), () => null]) {
    const { hinweise, ...rest } = await GELAENDE.hole(
      { ort: PARK, grenze: garten(30, 40) },
      { netz: netz(PARK, antwort) }
    );
    assert.deepEqual(rest, leer);
    assert.equal(hinweise.length, 1);
    assert.match(hinweise[0], /[Dd]ein/);
  }
  // the same through the real NETZ: the net is down, and a picture that is none
  for (const holen of [
    async () => {
      throw new TypeError('fetch failed');
    },
    async () => new Response('<html>'),
  ]) {
    const N = NETZ.mach({ holen, versuche: 1, entziffere: async () => aus('inhalt') }),
      r = await GELAENDE.hole({ ort: PARK, grenze: garten(30, 40) }, { netz: N });
    assert.equal(r.gelaende, null);
    assert.equal(r.hinweise.length, 1);
  }
});

test('giving up is passed on, whichever service is being asked', async () => {
  for (const antwort of [
    () => aus('abbruch'),
    z => (z < 14 ? aus('abbruch') : 1),
    (z, x, y, wer) => aus(wer === 'aws' ? 'abbruch' : 'netz'),
  ])
    await assert.rejects(
      GELAENDE.hole({ ort: PARK, grenze: garten(30, 40) }, { netz: netz(PARK, antwort) }),
      e => e.art === 'abbruch'
    );
});
