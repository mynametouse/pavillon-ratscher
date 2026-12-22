// lage (22.12.2026): the brook, the track and the garden's border at their real place (garden/stream_geo.js, ?lage=echt) – against the
// measured numbers of the analysis (docs/features/lage.md): the furrow in the 1 m terrain model, the edge distances of slab and bungalow
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const url = p => new URL('../../' + p, import.meta.url);
// the site's second set of values (site.json `echt`: border and trees put right against the photo) – read before the brook, as in modules.txt
const LAGEDATEN = url('src/garden/site_lage.js'),
  zweite = existsSync(LAGEDATEN);
// each mode in its own process: the modules read the address once
function run(such, code) {
  const src = `
    import fs from 'node:fs';
    globalThis.location = { search: ${JSON.stringify(such)} };
    globalThis.window = globalThis.window || {};
    (0, eval)(fs.readFileSync(${JSON.stringify(fileURLToPath(url('site.js')))}, 'utf8'));
    const { LAGE } = await import(${JSON.stringify(url('src/core/gartenrahmen.js').href)});
    ${zweite ? `await import(${JSON.stringify(LAGEDATEN.href)});` : ''}
    const { STREAM: S } = await import(${JSON.stringify(url('src/garden/stream_geo.js').href)});
    const out = (() => { ${code} })();
    console.log(JSON.stringify(out));`;
  const o = execFileSync(process.execPath, ['--no-warnings', '--input-type=module', '-e', src], { encoding: 'utf8' });
  return JSON.parse(o.trim().split('\n').pop());
}
const near = (a, b, eps, was) => assert.ok(Math.abs(a - b) <= eps, `${was}: ${a} statt ${b} ± ${eps}`);

// [t along the real track, o towards the gardens]: the deepest line of the open furrow (DGM1 Thüringen, © GDI-Th, dl-de/by-2-0)
const FURCHE = [
  [-105.1, 27.48],
  [-90.85, 20.81],
  [-75.83, 16.17],
  [-60.64, 12.07],
  [-49.05, 9.82],
  [-23.73, 7.91],
  [-15.82, 7.86],
  [-7.96, 7.49],
  [-4.01, 7.4],
  [11.05, 7.28],
  [14.97, 6.9],
  [18.89, 6.58],
  [22.82, 6.39],
  [26.75, 6.42],
  [30.68, 6.24],
  [38.56, 6.1],
  [42.49, 5.83],
  [50.35, 5.08],
  [54.27, 5.15],
  [66.06, 4.91],
  [77.85, 5.56],
];

test('off: axis, depth and bridge as before', () => {
  const r = run(
    '',
    `return { U: S.U, OFF: S.OFF, WT: S.WT, D: S.D, SR: S.SR, TB: S.TB, TE: S.TE, l: S.BR.l, c: S.BR.c, terr: S.TERR,
    o: [-40, 0, 20, 40, 60, 80].map(t => S.cOff(t)), gleich: S.GARTEN === window.SITE.garden, path: window.SITE.path }`
  );
  assert.deepEqual([r.OFF, r.WT, r.D, r.SR, r.TE, r.l], [4.6, 2.25, 1.5, 7, 86, 3.1]);
  assert.ok(r.gleich);
  near(r.c[0], 2.8, 1e-9, 'Brücke x');
  near(r.TERR ?? r.terr.o, 4.6 + 1.5 + 2.25 + 0.35 + 1.1, 1e-9, 'Terrasse');
});

test('on: the brook follows the furrow of the terrain model, in one line without a kink', () => {
  const r = run(
    '?lage=echt',
    `return { o: ${JSON.stringify(FURCHE)}.map(q => S.cOff(q[0])), U: S.U, D: S.D, WT: S.WT, WZ: S.WZ,
    knick: Array.from({ length: 180 }, (_, i) => { const t = -95 + i, a = (S.cOff(t + 1) - S.cOff(t)), b = S.cOff(t + 2) - S.cOff(t + 1);
      return Math.abs(Math.atan(b) - Math.atan(a)) * 180 / Math.PI; }), path: window.SITE.path, AX: S.AX,
    tief: S.zAt(...S.wpt(20, S.cOff(20))), rand: S.zAt(...S.wpt(20, S.cOff(20) + 2.61)) }`
  );
  FURCHE.forEach(([t, o], i) => near(r.o[i], o, 0.6, 'Bach bei t = ' + t));
  assert.ok(Math.max(...r.knick) < 1.5, 'Knick ' + Math.max(...r.knick));
  near((Math.atan2(r.U[0], r.U[1]) * 180) / Math.PI, 138.6, 0.2, 'Richtung des Wegs');
  assert.deepEqual([r.D, r.WT], [0.8, 2.6]);
  near(r.WZ, -0.65, 1e-9, 'Wasser');
  near(r.tief, -0.86, 0.01, 'Sohle');
  assert.equal(Math.abs(r.rand), 0);
  assert.deepEqual(r.path, r.AX);
});

test('on: the house walls stand 18–26° to the brook, slab and bungalow as far from the bank as measured', () => {
  const r = run(
    '?lage=echt',
    `const M = 1.015725, // one metre of the model in real metres
      bis = q => (S.across(q[0], q[1]) - S.WT) * M,
      dir = (S.cOff(30) - S.cOff(10)) / 20, B = [S.U[0] + S.N[0] * dir, S.U[1] + S.N[1] * dir],
      bach = (Math.atan2(B[0], B[1]) * 180 / Math.PI + 360) % 180, wand = LAGE.az(90) % 180,
      a = 23.6 * Math.PI / 180, L = [Math.sin(a), Math.cos(a)], Q = [Math.cos(a), -Math.sin(a)], c = [9.41, 8.1], // the bungalow's roof on the photo
      ecke = (l, q) => [c[0] + L[0] * l + Q[0] * q, c[1] + L[1] * l + Q[1] * q];
    return { winkel: Math.abs(bach - wand), platte: [[0, 4], [4, 4]].map(q => bis(LAGE.nach(q[0], q[1]))),
      bungalow: [ecke(2.5, -2.5), ecke(2.5, 2.5)].map(bis), tor: S.BR.c,
      innen: S.across(...S.bridgeGardenEnd), terr: S.across(...S.wpt(S.TERR.t, S.TERR.o)) - S.WT, stufen: [S.SR, S.RH, S.YT] }`
  );
  assert.ok(r.winkel > 18 && r.winkel < 26, 'Winkel ' + r.winkel);
  // the analysis: north side, west and east end, in real metres
  near(r.platte[0], 18.1, 0.7, 'Platte Nordwest');
  near(r.platte[1], 16.4, 0.7, 'Platte Nordost');
  near(r.bungalow[0], 6.4, 0.7, 'Bungalow Nordwest');
  near(r.bungalow[1], 4.6, 0.7, 'Bungalow Nordost');
  near(r.tor[0], 11.88, 0.3, 'Tor x');
  near(r.tor[1], 20.65, 0.3, 'Tor y');
  assert.ok(r.innen > 3.3 && r.innen < 4, 'Gartenende der Überfahrt ' + r.innen);
  near(r.terr, 1.45, 0.01, 'Terrasse');
  assert.ok(r.stufen[1] > 0.12 && r.stufen[1] < 0.17 && r.stufen[2] < 2.6, 'Stufen ' + r.stufen);
});

test('on: trees and border: the lists stay drawn, the border is turned, no tree of the photo in the channel', () => {
  const r = run(
    '?lage=echt',
    `const T = window.SITE.trees.filter(t => !t[4]).map(t => LAGE.nach(t[0], t[1]));
    return { n: T.length, drin: T.filter(q => S.inDitch(q[0], q[1], 0.1) || S.onBridge(q[0], q[1])).length,
      weg: T.filter(q => { const [t, o] = S.loc(q[0], q[1]); return t > -100 && t < 100 && Math.abs(o - S.pathOff(t)) < 2; }).length,
      zaun: Math.min(...window.SITE.echt.zaun.map(q => S.across(q[0], q[1]))) - S.WT,
      g: S.GARTEN.map((q, i) => { const z = LAGE.zurueck(q[0], q[1]), a = window.SITE.garden[i]; return Math.hypot(z[0] - a[0], z[1] - a[1]); }) }`
  );
  assert.equal(r.drin, 0, r.drin + ' von ' + r.n + ' Bäumen im Bach');
  // the first list of trees lies 3 m beside the photo (the drawing's own frame), some of it on the track: only the second one can hold this
  if (zweite) assert.equal(r.weg, 0, r.weg + ' Bäume auf dem Weg');
  assert.ok(Math.max(...r.g) < 1e-9);
  assert.ok(r.zaun > 0.45, 'Zaun am Bach ' + r.zaun); // it ends at the top of the bank
});
