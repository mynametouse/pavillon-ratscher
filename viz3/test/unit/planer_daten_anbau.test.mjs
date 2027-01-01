// A house in two parts, one lower than the other (src/grund/daten/anbau.js). Every house here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANBAU } from '../../src/grund/daten/anbau.js';
import { FOTO } from './planer_daten_foto.mjs';

const { eck } = FOTO,
  nah = (a, b, d, was) => assert.ok(Math.abs(a - b) < d, `${was}: ${a}, not ${b}`),
  inhalt = P => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0) / 2,
  // how high a face is at a place inside it, null beside it
  drauf = (F, x, y) => {
    let drin = false;
    F.forEach((a, i) => {
      const b = F[(i + 1) % F.length];
      if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) drin = !drin;
    });
    if (!drin) return null;
    const [p, q, r] = [F[0], F[1], F.find(c => Math.abs((F[1][0] - F[0][0]) * (c[1] - F[0][1]) - (F[1][1] - F[0][1]) * (c[0] - F[0][0])) > 0.5)], // prettier-ignore
      [a, b] = [q, r].map(c => c.map((v, i) => v - p[i])),
      n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return p[2] - (n[0] * (x - p[0]) + n[1] * (y - p[1])) / n[2];
  },
  hoch = (L, x, y) => L.map(F => drauf(F, x, y)).filter(z => z !== null);

test('the roof of a house with a wing: the slopes over the house, a flat roof over the wing', () => {
  // 12 × 9 m with its ridge from west to east, the wing in the east
  const teile = { haupt: eck(-8, -4.5, 12, 9), neben: [{ P: eck(4, -4.5, 5, 6), z: 3 }] },
    L = ANBAU.dach({ dach: 'sattel', az: 90, traufe: 5, first: 9 }, teile);
  assert.equal(L.length, 3);
  assert.ok(
    L.every(F => inhalt(F) > 0),
    JSON.stringify(L)
  );
  nah(
    L.reduce((s, F) => s + inhalt(F), 0),
    108 + 30,
    0.1,
    'all of it'
  );
  for (const [x, y, z] of [
    [-2, 0.01, 9],
    [-2, -4.4, 5.09],
    [-2, 2.25, 7],
    [6, 0, 3],
  ]) {
    // prettier-ignore
    const da = hoch(L, x, y);
    assert.equal(da.length, 1, `${x}, ${y}: ${da}`);
    nah(da[0], z, 0.05, `${x}, ${y}`);
  }
  // a flat one is level, a tent has its top in the middle, a pent roof its eaves to the right of az
  assert.deepEqual(ANBAU.dach({ dach: 'flach', traufe: 6, first: 6 }, teile).map(F => [...new Set(F.map(p => p[2]))]), [[6], [3]]); // prettier-ignore
  nah(hoch(ANBAU.dach({ dach: 'zelt', az: 90, traufe: 5, first: 8 }, teile), -2.01, 0.01)[0], 8, 0.05, 'tent');
  const pult = ANBAU.dach({ dach: 'pult', az: 0, traufe: 3, first: 5 }, teile);
  nah(hoch(pult, 3.9, 0)[0], 3, 0.1, 'eaves in the east');
  nah(hoch(pult, -7.9, 0)[0], 5, 0.1, 'top in the west');
});
test('slopes over a house that is no rectangle end at its walls', () => {
  // an L of 12 × 9 m without its north-eastern corner, turned by 30 degrees
  const [c, s] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)],
    um = P => P.map(([x, y]) => [x * c - y * s, x * s + y * c]),
    haupt = um([[-6, -4.5], [6, -4.5], [6, 0.5], [2, 0.5], [2, 4.5], [-6, 4.5]]), // prettier-ignore
    L = ANBAU.dach({ dach: 'sattel', az: 60, traufe: 5, first: 9 }, { haupt, neben: [{ P: um(eck(2, 0.5, 4, 4)), z: 3 }] }); // prettier-ignore
  nah(
    L.reduce((q, F) => q + inhalt(F), 0),
    108,
    0.2,
    'all of it'
  );
  for (const [x, y, z] of [
    [-3, 0.01, 9],
    [-3, -4.4, 5.09],
    [-3, 4.4, 5.09],
    [4, -2.25, 7],
    [4, 2, 3],
  ]) {
    // prettier-ignore
    const da = hoch(L, ...um([[x, y]])[0]);
    assert.equal(da.length, 1, `${x}, ${y}: ${da}`);
    nah(da[0], z, 0.06, `${x}, ${y}`);
  }
});
