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
    drin = (x, y) => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
          c = !c;
      return c;
    };
  // the hall's outline as garden/workshop.js builds it, with the way it goes north
  for (const x of [-6.95, 3.95])
    for (const y of [-41.0, -36.4]) assert.ok(drin(...L.nach(x + H.werkstatt[0], y + H.werkstatt[1])), `${x} ${y}`);
  assert.ok(-41 + H.werkstatt[1] >= -29.3); // the garden really ends 9 to 15 m north of the drawn one
  // the fence is the border's east side
  for (const z of H.zaun)
    assert.ok(
      P.some(p => Math.hypot(p[0] - z[0], p[1] - z[1]) < 0.02),
      'fence ' + z
    );
});
