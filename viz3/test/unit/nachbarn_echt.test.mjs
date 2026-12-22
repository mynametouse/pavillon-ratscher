// lage (22.12.2026): the neighbours at their real place (garden/nachbarn_echt.js, ?lage=echt) – sizes and turns against the official outlines, the
// box the tasks reckon with against the pasture's fence and roof, the tractor's way over the piped brook, Ronald's way clear of every building
import test from 'node:test';
import assert from 'node:assert/strict';
import { NACHBARN } from '../../src/garden/nachbarn_echt.js';

const { HUBERT: H, RONALD: R, K2 } = NACHBARN;
const near = (a, b, eps, was) => assert.ok(Math.abs(a - b) <= eps, `${was}: ${a} statt ${b} ± ${eps}`);
const inPoly = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
      c = !c;
  return c;
};
const box = b => [R.W(b.a0, b.b1), R.W(b.a1, b.b1), R.W(b.a1, b.b0), R.W(b.a0, b.b0)];
const HOUSES = [...H.sheds, ...H.long.map(q => q.p), R.barn.p, box(R.canopy), box(R.grey), box(R.white)];
// the real track's axis (SITE.path with the flag on): t along it, o towards the gardens
const A = [-6.11, 50.25],
  B = [53.86, -17.73],
  L = Math.hypot(B[0] - A[0], B[1] - A[1]),
  U = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
const to = ([x, y]) => [(x - A[0]) * U[0] + (y - A[1]) * U[1], (x - A[0]) * U[1] - (y - A[1]) * U[0]];

test('footprints: size, turn and middle as on the official map', () => {
  for (const [p, d, l, az, c, was] of [
    [R.barn.p, 5.9, 27.9, 112.7, [40.35, -36.8], 'Ronalds Scheune'],
    [box(R.canopy), 7.07, 7.42, 114.3, [21.53, -38.52], 'gelbes Dach'],
    [box(R.grey), 4.05, 6.12, 114.3, [24.17, -32.15], 'grauer Schuppen'],
    [
      [H.sheds[2][0], H.sheds[2][1], H.sheds[3][2], H.sheds[3][3]],
      3.47,
      12.2,
      115.3,
      [-29.49, -2.82],
      'Huberts Werkstatt',
    ],
    [H.long[6].p, 7.05, 8.48, 37.4, [-21.32, 47.26], 'rotes Gebäude am Weg'],
  ]) {
    near(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), d, 0.15, was + ' Tiefe');
    near(Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), l, 0.2, was + ' Länge');
    const a = (Math.atan2(p[1][0] - p[0][0], p[1][1] - p[0][1]) * 180) / Math.PI;
    near((((a - az) % 180) + 270) % 180, 90, 1.5, was + ' Drehung');
    near(p.reduce((s, q) => s + q[0], 0) / 4, c[0], 0.35, was + ' x');
    near(p.reduce((s, q) => s + q[1], 0) / 4, c[1], 0.35, was + ' y');
  }
  assert.equal(H.sheds.length, 8);
});

test('pasture: the box of the tasks inside the fence, its shelter under the yellow roof, the gate on the west side', () => {
  const F = box(R.fence),
    P = R.pad;
  for (const [x, y] of [
    [P.x0, P.y0],
    [P.x1, P.y0],
    [P.x1, P.y1],
    [P.x0, P.y1],
  ])
    assert.ok(inPoly(F, x, y), `Ecke ${x}|${y} außerhalb des Zauns`);
  // game/quests.js SHELTER
  for (const x of [P.x1 - 3.6, P.x1 - 0.6])
    for (const y of [P.y1 - 3.6, P.y1 - 0.7]) assert.ok(inPoly(box(R.canopy), x, y), `Stall ${x}|${y}`);
  const gy = (P.gy0 + P.gy1) / 2;
  near(R.gate.c[0], P.x0, 1.2, 'Gatter');
  assert.ok(
    inPoly(F, P.x0 + 0.8, gy) && !inPoly(F, P.x0 - 2.6, gy + 0.2) && !inPoly(F, P.x0 - 3.2, gy + 7),
    'Friedas Weg durchs Gatter'
  );
});

test('the tractor crosses the brook on the pipe, on both ways', () => {
  assert.equal(H.route.length, 11); // with the home the twelve points of npc/npc.js DRIVE_ROUTE (game/quests.js counts them)
  const xy = q => (q.length > 1 ? q : [A[0] + U[0] * q[0], A[1] + U[1] * q[0]]),
    R0 = [[H.tractor.x, H.tractor.y], ...H.route.map(xy), [H.tractor.x, H.tractor.y]];
  let n = 0;
  for (let i = 1; i < R0.length; i++)
    for (let k = 0; k <= 40; k++) {
      const p = R0[i - 1].map((v, j) => v + ((R0[i][j] - v) * k) / 40),
        [t, o] = to(p);
      if (o < 4.7 || o > 10.1) continue; // the ditch: 5.2 m wide round 7.4
      n++;
      assert.ok(t > H.culvert.t[0] + 1 && t < H.culvert.t[1] - 1, `neben dem Rohr: t ${t.toFixed(1)}`);
    }
  assert.ok(n > 10);
  assert.ok(K2.t[1] - K2.t[0] > 4 && K2.t[0] > H.culvert.t[1]);
});

test("Ronald's way, the mowing lanes and the parked tractors stay clear of every building", () => {
  const seg = (p, q, was) => {
    for (let k = 0; k <= 60; k++) {
      const x = p[0] + ((q[0] - p[0]) * k) / 60,
        y = p[1] + ((q[1] - p[1]) * k) / 60;
      for (const h of HOUSES)
        assert.ok(!inPoly(h, x, y), `${was} geht bei ${x.toFixed(1)}|${y.toFixed(1)} durch ein Gebäude`);
      assert.ok(!inPoly(box(R.fence), x, y), `${was} geht bei ${x.toFixed(1)}|${y.toFixed(1)} durch die Weide`);
    }
  };
  const W = R.way.pts;
  seg(R.home, W[0], 'Weg von der Scheune');
  for (let i = 1; i < W.length; i++) seg(W[i - 1], W[i], 'Weg ' + i);
  for (let k = 0; k < R.lanes.n; k++) {
    const a = R.lanes.a0 + k * R.lanes.step;
    seg(R.W(a, R.lanes.b0 - 2.4), R.W(a, R.lanes.bN(a) + 2.4), 'Mähbahn ' + k);
    assert.ok(to(R.W(a, R.lanes.bN(a) + 2.4))[1] > 8.6, 'Mähbahn endet vor der Böschung');
  }
  for (const p of [R.W(...R.mower.ab), [H.tractor.x, H.tractor.y], H.home, H.table, [H.car.x, H.car.y]])
    for (const h of HOUSES) assert.ok(!inPoly(h, ...p), 'steht in einem Gebäude: ' + p);
});
