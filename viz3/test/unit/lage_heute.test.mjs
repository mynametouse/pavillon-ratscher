// lage (22.12.2026): the garden of today at its real place – the second set of values in site.json (`echt`, garden/site_lage.js): off it
// changes nothing; on, the houses stand to the brook as the aerial photo has them, the border and the trees stay in the drawing's coordinates
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lies = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8'),
  mod = s => 'data:text/javascript,' + encodeURIComponent(s).replace(/'/g, '%27'),
  SITE = () => JSON.parse(lies('site.json'));
let nr = 0; // (each load its own copy of the modules)
const lade = async such => {
  nr++;
  globalThis.location = { search: such };
  globalThis.window = globalThis.window || {};
  window.SITE = SITE();
  const three = new URL('../../node_modules/three/build/three.module.js', import.meta.url).href,
    rahmen = mod(lies('src/core/gartenrahmen.js').replace("from 'three'", `from '${three}'`) + `\n// heute ${nr}`),
    m = await import(
      mod(lies('src/garden/site_lage.js').replace("'../core/gartenrahmen.js'", `'${rahmen}'`) + `\n// ${nr}`)
    );
  return { L: (await import(rahmen)).LAGE, H: m.SITELAGE, S: window.SITE };
};
// the middle of the real track (t along it to the south-east, o into the garden) and the brook beside it (garden/stream_geo.js)
const P1 = [-6.11, 50.25],
  P2 = [53.86, -17.73],
  LG = Math.hypot(P2[0] - P1[0], P2[1] - P1[1]),
  U = [(P2[0] - P1[0]) / LG, (P2[1] - P1[1]) / LG],
  N = [U[1], -U[0]],
  loc = (x, y) => [(x - P1[0]) * U[0] + (y - P1[1]) * U[1], (x - P1[0]) * N[0] + (y - P1[1]) * N[1]];
// a point in an outline; how far it is from its nearest side
const inP = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  },
  rand = (P, q) =>
    Math.min(
      ...P.map((a, i) => {
        const b = P[(i + 1) % P.length],
          e = [b[0] - a[0], b[1] - a[1]],
          t = Math.max(0, Math.min(1, ((q[0] - a[0]) * e[0] + (q[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2)));
        return Math.hypot(q[0] - a[0] - t * e[0], q[1] - a[1] - t * e[1]);
      })
    );

test('site.js and site.json say the same', () => {
  const js = lies('site.js').trim();
  assert.deepEqual(JSON.parse(js.slice('window.SITE='.length, -1)), SITE());
});

test('off: the site as it was', async () => {
  const { H, S } = await lade('?gg'),
    alt = SITE();
  for (const k of ['garden', 'trees', 'garage', 'entrance', 'path', 'bld', 'neigh']) assert.deepEqual(S[k], alt[k], k);
  assert.equal(H.bld, S.bld);
  assert.equal(H.zaun, null);
  assert.deepEqual(H.werkstatt, [0, 0]);
});

test('on: border and trees put right in the drawing, the first set kept, every tree keeps its number', async () => {
  const { L, H, S } = await lade('?gg&lage=echt'),
    alt = SITE();
  assert.deepEqual(H.alt.garden, alt.garden);
  assert.deepEqual(H.alt.trees, alt.trees);
  assert.equal(S.trees.length, alt.trees.length);
  assert.equal(H.namen.length, alt.trees.length);
  assert.deepEqual(
    S.trees.map((t, i) => (t[4] === 'fehlt' ? i : -1)).filter(i => i >= 0),
    [25]
  ); // the big cherry's double
  // the north side runs along the track, never on it; the measured trees stand where the photo has them
  for (const p of S.garden) assert.ok(loc(...L.nach(...p))[1] > 1.9, 'border on the track: ' + p);
  for (const [i, x, y, r] of [
    [24, -10.35, -34.68, 0.1],
    [26, -17.57, -17.94, 0.1],
    [11, 0.5, 24.82, 0.1],
    [3, 10.45, 25.84, 0.1],
    [28, 10.76, -1.24, 1],
    [1, 14.28, 17.75, 3.8],
    [12, 20.74, 7.88, 1.2],
  ]) {
    const q = L.nach(S.trees[i][0], S.trees[i][1]);
    assert.ok(Math.hypot(q[0] - x, q[1] - y) <= r, `tree ${i} at ${q}`);
  }
});

test('on: the walls of today stand 18–27° to the brook, the houses where they were measured', async () => {
  const { H } = await lade('?gg&lage=echt'),
    bach = (Math.atan2(U[0], U[1]) * 180) / Math.PI;
  for (const [k, x, y] of [
    ['bungalow', 9.41, 8.1],
    ['greenhouse', 7.06, -4.65],
    ['holzhaus', 4.92, -7.78],
    ['washhouse', 8.95, -1.71],
    ['carport', 0.49, 14.61],
  ]) {
    const b = H.bld[k],
      d = (((bach - b.az) % 90) + 90) % 90;
    assert.deepEqual(b.c, [x, y], k);
    assert.ok(d > 18 && d < 27, `${k}: ${d.toFixed(1)}°`);
  }
});

test('on: workshop and fence inside the garden', async () => {
  const { L, H, S } = await lade('?gg&lage=echt'),
    P = S.garden.map(p => L.nach(...p)),
    drin = (x, y) => inP(P, x, y);
  // the hall's outline as garden/workshop.js builds it, with the way it goes north
  for (const x of [-6.95, 3.95])
    for (const y of [-41.0, -36.4]) assert.ok(drin(...L.nach(x + H.werkstatt[0], y + H.werkstatt[1])), `${x} ${y}`);
  // (v51: today's lean-to stands at the southern fence, 0.4 to 2.5 m before it – Falko, 27.12.2026; for five days it was 12 m further north)
  for (const x of [-5.6, 1.2]) {
    const d = rand(P, L.nach(x + H.werkstatt[0], -40.5 + H.werkstatt[1]));
    assert.ok(d > 0.4 && d < 2.5, `${x}: ${d.toFixed(2)} m`);
  }
  // the fence is the border's east side, 10 cm inside it
  for (const z of H.zaun) {
    assert.ok(drin(...z), 'fence outside ' + z);
    assert.ok(Math.abs(rand(P, z) - 0.1) < 0.03, `fence ${z}: ${rand(P, z).toFixed(2)} m`);
  }
});

// how far a house of today reaches with its roof, annex and lean-to in its own frame (x along az, y to the left), as its module builds it
const REICHT = {
  bungalow: [
    [-3, 3.75, -2.97, 2.97], // the roof with the porch in front
    [-2.7, 1.5, -5.63, -2.5], // annex and open lean-to in the east
  ],
  greenhouse: [[-1.03, 1.03, -0.73, 0.73]],
  holzhaus: [[-2.04, 1.94, -1.97, 1.97]],
  washhouse: [[-1.12, 1.12, -1.47, 1.47]],
  carport: [[-3.15, 3.15, -2.25, 2.25]],
};
test('on: a clean border with every house inside it, roof and annex 40 cm and more; no fence through a house', async () => {
  const { L, H, S } = await lade('?gg&lage=echt'),
    P = S.garden.map(p => L.nach(...p)),
    n = P.length;
  assert.ok(n >= 12 && n <= 18, n + ' corners');
  P.forEach((p, i) => {
    const a = P[(i + n - 1) % n],
      b = P[(i + 1) % n],
      w = Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]);
    assert.ok(Math.hypot(b[0] - p[0], b[1] - p[1]) > 3, 'side ' + i);
    assert.ok(Math.abs((((w * 180) / Math.PI + 540) % 360) - 180) > 45, 'spike at corner ' + i);
  });
  // garden/trees.js hedges() leaves out the side from the last corner to the first: it is one without a hedge, in the middle of the west
  for (const p of [S.garden[0], S.garden[n - 1]])
    assert.ok(p[0] < 0 && Math.abs(p[1]) < 18, 'first or last corner ' + p);
  const haus = Object.entries(REICHT).flatMap(([k, L2]) =>
    L2.map(([x0, x1, y0, y1]) => {
      const b = H.bld[k],
        a = (b.az * Math.PI) / 180,
        f = (x, y) => [b.c[0] + x * Math.sin(a) - y * Math.cos(a), b.c[1] + x * Math.cos(a) + y * Math.sin(a)];
      return [k, [f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)]];
    })
  );
  haus.push(['slab', [L.nach(-0.12, -0.12), L.nach(4.12, -0.12), L.nach(4.12, 4.12), L.nach(-0.12, 4.12)]]);
  for (const [k, R] of haus) {
    for (const q of R) assert.ok(inP(P, ...q) && rand(P, q) >= 0.4, `${k} ${q}: ${rand(P, q).toFixed(2)} m`);
    for (const p of P) assert.ok(!inP(R, ...p) && rand(R, p) >= 0.4, `corner ${p} at ${k}`);
    for (const z of H.zaun) assert.ok(!inP(R, ...z) && rand(R, z) >= 0.3, `fence ${z} at ${k}`);
  }
});
