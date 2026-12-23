// natur-boden: what the garden's ground is like place by place (garden/boden_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODENREIN as B } from '../../src/garden/boden_rein.js';

const HAUS = { c: [5, 5], az: 30, hx: 3, hy: 2 },
  GARTEN = [
    [-18, -18],
    [18, -18],
    [18, 18],
    [-18, 18],
  ],
  N = 256,
  KASTEN = { x0: -20, y0: -20, s: 40 };
const lies = (A, x, y) => {
  const i = Math.floor(((x + 20) / 40) * N),
    j = Math.floor(((y + 20) / 40) * N);
  return [0, 1, 2, 3].map(c => A[4 * (j * N + i) + c]);
};
const mittel = (A, c, P) => P.reduce((s, p) => s + lies(A, ...p)[c], 0) / P.length;

test('distance from a turned building: negative inside, metres outside; a place before its door', () => {
  assert.ok(B.vomHaus(HAUS, 5, 5) < -1.9);
  const a = (30 * Math.PI) / 180,
    vor = [5 + Math.sin(a) * 4, 5 + Math.cos(a) * 4];
  assert.ok(Math.abs(B.vomHaus(HAUS, ...vor) - 1) < 1e-6);
  const p = B.vorTuer(HAUS, 5 + Math.sin(a) * 2.9, 5 + Math.cos(a) * 2.9, 0.5);
  assert.ok(Math.abs(B.vomHaus(HAUS, ...p) - 0.5) < 1e-6);
});

test('a way goes round the building, swings, and the second one uses the first', () => {
  const G = B.gaenge({ kasten: [-18, -18, 18, 18], frei: (x, y) => B.vomHaus(HAUS, x, y) }),
    L = G.weg([-10, -8], [14, 14]);
  assert.ok(L.length > 20);
  assert.ok(
    L.every(p => B.vomHaus(HAUS, ...p) > 0.1),
    'never through the wall'
  );
  // not a ruler's line, no corner: every step turns a little at most
  let quer = 0;
  for (let i = 1; i + 1 < L.length; i++) {
    const w =
      Math.atan2(L[i + 1][1] - L[i][1], L[i + 1][0] - L[i][0]) -
      Math.atan2(L[i][1] - L[i - 1][1], L[i][0] - L[i - 1][0]);
    assert.ok(Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < 0.8, 'no kink at ' + i);
    quer = Math.max(quer, B.zurStrecke(...L[i], -10, -8, 14, 14));
  }
  assert.ok(quer > 1);
  const M = G.weg([-10, -6], [14, 14]),
    nah = M.filter(p => L.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.7)).length;
  assert.ok(nah > 0.6 * M.length, `${nah} of ${M.length} on the first way`);
});

test('ways over the whole garden are found at once (the search ends, whatever the numbers round to)', () => {
  const G = B.gaenge({ kasten: [-30, -45, 30, 45], frei: (x, y) => B.vomHaus(HAUS, x, y) }),
    t0 = performance.now();
  for (let i = 0; i < 12; i++) assert.ok(G.weg([-28 + i * 3.1, -43], [28 - i * 2.7, 44]).length > 50);
  assert.ok(performance.now() - t0 < 3000, `${Math.round(performance.now() - t0)} ms`);
});

test('no way through a closed ring: null, not a line through it', () => {
  const G = B.gaenge({ kasten: [-10, -10, 10, 10], frei: (x, y) => Math.abs(Math.hypot(x, y) - 5) - 1 });
  assert.equal(G.weg([0, 0], [9, 9]), null);
});

test('the map: worn on the way and before the door, long at the wall and the border, litter under the crown, damp by the brook', () => {
  const weg = [
      [-14, -10],
      [-6, -11],
      [2, -9],
      [10, -10],
    ],
    A = B.karte({
      n: N,
      kasten: KASTEN,
      garten: GARTEN,
      haeuser: [HAUS],
      gaenge: [{ L: weg, k: 0.9 }],
      tueren: [[-10, 8]],
      baeume: [[-8, 0, 3, 8]],
      bach: (x, y) => Math.max(0, 16 - y),
    });
  const aufWeg = mittel(A, 1, [
      [-10, -10.5],
      [-6, -11],
      [-2, -10],
      [2, -9],
      [6, -9.5],
    ]),
    daneben = mittel(A, 1, [
      [-10, -14],
      [-6, -14.5],
      [-2, -14],
      [2, -13],
      [6, -14],
    ]);
  assert.ok(aufWeg > 90 && daneben === 0, `${aufWeg} ${daneben}`);
  assert.ok(lies(A, -10, 8)[1] > 180);
  assert.ok(lies(A, -8, 0.8)[0] > 200 && lies(A, 0, -4)[0] === 0);
  const saum = mittel(
    A,
    2,
    [-14, -8, -2, 4, 10].map(x => [x, -18])
  );
  assert.ok(saum > 90 && lies(A, 0, -5)[2] === 0, String(saum));
  assert.ok(
    mittel(
      A,
      3,
      [-12, -4, 4, 12].map(x => [x, 15.5])
    ) >
      mittel(
        A,
        3,
        [-12, -4, 4, 12].map(x => [x, -4])
      ) +
        25
  );
  // what lies beyond the map reads its rim: a lawn as usual
  for (const p of [
    [-19.95, 3],
    [19.95, -7],
    [2, 19.95],
    [2, -19.95],
  ])
    assert.deepEqual(lies(A, ...p), [0, 0, 0, 128]);
  // the same garden, the same ground
  assert.deepEqual(
    B.karte({ n: 64, kasten: KASTEN, garten: GARTEN }),
    B.karte({ n: 64, kasten: KASTEN, garten: GARTEN })
  );
});

test('nothing long stands in the middle of a way; the wheels leave two marks', () => {
  const L = Array.from({ length: 30 }, (_, i) => [-12 + i * 0.8, 0]),
    [l, r] = B.reifen(L, 9, 0.72);
  assert.ok(Math.abs(l[3][1] - r[3][1]) > 1.3 && l.length < 14);
  const A = B.karte({
    n: N,
    kasten: KASTEN,
    zaeune: [
      [
        [-12, 0],
        [12, 0],
      ],
    ],
    gaenge: [{ L, k: 1.2 }],
  });
  assert.ok(lies(A, 0, 0)[2] < 120);
});
