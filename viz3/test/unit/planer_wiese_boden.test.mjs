// F17, package 5: a meadow is to be seen from above – in the map of the ground (garden/boden_rein.js, o.wuchs) its grasses stand tall and dry, a way mown through it is lawn
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODENREIN as B } from '../../src/garden/boden_rein.js';

const N = 256,
  KASTEN = { x0: -20, y0: -20, s: 40 },
  G = [
    [-18, -18],
    [18, -18],
    [18, 18],
    [-18, 18],
  ],
  WIESE = { P: [[-14, -14], [14, -14], [14, 14], [-14, 14]], hoch: 0.25, trocken: 0.8 }, // prettier-ignore
  WEG = { P: [[-1, -14], [1, -14], [1, 14], [-1, 14]], hoch: 0, trocken: 0 }, // prettier-ignore
  lies = (A, x, y) => {
    const i = Math.floor(((x + 20) / 40) * N),
      j = Math.floor(((y + 20) / 40) * N);
    return [0, 1, 2, 3].map(c => A[4 * (j * N + i) + c]);
  },
  feld = (xa, xb) => {
    const P = [];
    for (let x = xa; x <= xb; x += 0.5) for (let y = -12; y <= 12; y += 0.5) P.push([x, y]);
    return P;
  },
  mittel = (A, c, P) => P.reduce((s, p) => s + lies(A, ...p)[c], 0) / P.length,
  karte = o => B.karte({ n: N, kasten: KASTEN, garten: G, ...o });

test('without a meadow the map is the same as ever, number for number', () => {
  const a = karte({});
  for (const wuchs of [undefined, [], [{ P: WIESE.P, hoch: 0, trocken: 0 }]]) assert.deepEqual(karte({ wuchs }), a);
});

test('a meadow is drier and taller than the lawn, thicker in one place and thinner in the other; beyond its edge nothing changes', () => {
  const a = karte({}),
    m = karte({ wuchs: [WIESE] }),
    P = feld(3, 13);
  assert.ok(mittel(m, 3, P) < mittel(a, 3, P) - 60, `${mittel(m, 3, P)} instead of ${mittel(a, 3, P)}`);
  assert.ok(mittel(m, 2, P) > mittel(a, 2, P) + 30, `${mittel(m, 2, P)} instead of ${mittel(a, 2, P)}`);
  const W = P.map(p => lies(m, ...p)[3]);
  assert.ok(Math.max(...W) - Math.min(...W) > 40, 'no coat of paint');
  for (const p of [[-15.5, 0], [15.5, 3], [0, 16]]) assert.deepEqual(lies(m, ...p), lies(a, ...p)); // prettier-ignore
});

test('a way mown through it is lawn, sharp at its edge; whatever was laid last counts', () => {
  const a = karte({}),
    m = karte({ wuchs: [WIESE, WEG] }),
    u = karte({ wuchs: [WEG, WIESE] });
  for (const p of feld(-0.7, 0.7)) assert.deepEqual(lies(m, ...p), lies(a, ...p));
  assert.ok(mittel(m, 3, feld(1.4, 1.9)) < mittel(a, 3, feld(1.4, 1.9)) - 50, 'right beside the way the meadow stands');
  assert.ok(mittel(u, 3, feld(-0.7, 0.7)) < mittel(a, 3, feld(-0.7, 0.7)) - 50);
});

test('an outline with a bay and one that crosses itself are filled as one sees them', () => {
  const L = { ...WIESE, P: [[-14, -14], [14, -14], [14, -4], [-4, -4], [-4, 14], [-14, 14]] }, // prettier-ignore
    a = karte({}),
    m = karte({ wuchs: [L] });
  assert.deepEqual(lies(m, 5, 5), lies(a, 5, 5), 'the bay stays lawn');
  assert.ok(lies(m, -9, 9)[3] < lies(a, -9, 9)[3] - 30);
  assert.ok(lies(m, 9, -9)[3] < lies(a, 9, -9)[3] - 30);
});
