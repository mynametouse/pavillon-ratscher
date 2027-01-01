// Which roof the measured heights show, and how high it is (src/grund/daten/dachhoch.js). Every house here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DACHHOCH } from '../../src/grund/daten/dachhoch.js';
import { FOTO } from './planer_daten_foto.mjs';

const { eck, haus, hoehen } = FOTO,
  beste = S => ['flach', 'laengs', 'quer', 'walm', 'pult'].reduce((p, q) => (S[q] > S[p] ? q : p)),
  nah = (a, b, d, was) => assert.ok(Math.abs(a - b) < d, `${was}: ${a}, not ${b}`),
  // one house of 12 by 9 m, its longer side from west to east
  eins = (dach, traufe, first, az, o) => [haus(-6, -4.5, 12, 9, dach, traufe, first, { az }), o];

test('a flat roof, a gable along and across the house, a hip: each with its heights', () => {
  for (const m of [1, 0.25])
    for (const [[h], art] of [
      [eins('flach', 6.2, 6.2), 'flach'],
      [eins('sattel', 4, 8, 90), 'laengs'],
      [eins('sattel', 4, 8, 0), 'quer'],
      [eins('walm', 5.5, 8.2), 'walm'],
    ]) {
      const S = DACHHOCH.mach(hoehen([h], { m }))(h),
        was = `${art}, cells of ${m} m`;
      assert.equal(beste(S), art, was + ': ' + JSON.stringify(S));
      assert.ok(S[art] > 0.8, was + ': ' + JSON.stringify(S));
      nah(S.flach + S.laengs + S.quer + S.walm + S.pult, 1, 1e-6, was);
      // (the offices tell a flat roof 20 cm, a ridge 40 cm higher than such a surface does: so does this)
      nah(S.mass[art][0], h.traufe, 0.35, was + ', eaves');
      nah(S.mass[art][1], h.first, 0.45, was + ', top');
      if (art === 'laengs' || art === 'flach') nah(S.mittel, (h.traufe + h.first) / 2, 0.35, was + ', on average');
    }
});
test('a pent roof, and which side of it is low', () => {
  for (const [b, t] of [
    [12, 9],
    [7, 11],
  ])
    for (const az of [0, 90, 180, 270]) {
      const h = haus(-6, -4.5, b, t, 'pult', 4, 6, { az }),
        S = DACHHOCH.mach(hoehen([h]))(h),
        was = `${b} by ${t} m, ${az}°: ${JSON.stringify(S)}`;
      assert.ok(S.pult > 0.7, was);
      nah(S.mass.pult[0], 4, 0.45, was);
      nah(S.mass.pult[1], 6, 0.45, was);
      nah(S.mass.pult[2], az, 1, was);
    }
});
test('no pent roof climbs like a wall: half a house and a tree are none', () => {
  // 8 × 8 m: one storey, and crowns of 14 m behind it
  const h = haus(-4, -4, 8, 8, 'flach', 3, 3),
    S = DACHHOCH.mach(hoehen([h], { baum: [[-3, 3, 3, 12], [0, 3, 3, 13], [3, 3, 3, 14], [0, 0, 2.5, 8]] }))(h); // prettier-ignore
  assert.ok(S.pult < 0.05 && !(S.mass && S.mass.pult), JSON.stringify(S));
});
test('a storey set back behind a terrace is a step, not a slope', () => {
  for (const [b, t] of [
    [12, 9],
    [6, 11],
  ]) {
    const h = haus(-6, -4.5, b, t, 'flach', 3.2, 6),
      S = DACHHOCH.mach(hoehen([h]))(h);
    assert.ok(S.flach > 0.8, JSON.stringify(S));
  }
});
test('nobody can tell: nothing stands there yet, it is hardly in the picture, it is too small, it ends above the scale', () => {
  const h = haus(-6, -4.5, 12, 9, 'sattel', 4, 8);
  assert.equal(DACHHOCH.mach(hoehen([]))(h), null);
  assert.equal(DACHHOCH.mach(hoehen([h], { seite: 8 }))(h), null);
  const klein = haus(-1.5, -1.5, 3, 3, 'flach', 2.5, 2.5);
  assert.equal(DACHHOCH.mach(hoehen([klein]))(klein), null);
  const hoch = haus(-6, -4.5, 12, 9, 'sattel', 13, 17),
    R = hoehen([hoch]);
  assert.equal(DACHHOCH.mach({ ...R, H: R.H.map(z => Math.min(z, 15)), decke: 14.96 })(hoch), null);
  assert.equal(DACHHOCH.mach(null)(h), null);
  const loch = hoehen([h]);
  assert.equal(DACHHOCH.mach({ ...loch, H: loch.H.map(() => NaN) })(h), null);
});
test('a tree over one corner does not count, leaves all over say so', () => {
  const h = haus(-6, -4.5, 12, 9, 'sattel', 4, 8),
    S = DACHHOCH.mach(hoehen([h], { baum: [[6, 4, 3.5, 13]] }))(h);
  assert.equal(beste(S), 'laengs');
  nah(S.mass.laengs[0], 4, 0.5, 'eaves');
  nah(S.mass.laengs[1], 8, 0.6, 'top');
  assert.ok(S.neben > 0.1 && S.neben < 0.6, `${S.neben}`);
  // a house with a low wing fits no form well, and still its heights are better than a guess
  const [hoch, tief] = [haus(-7, -4.5, 9, 9, 'sattel', 5, 9), haus(2, -4.5, 5, 9, 'flach', 3, 3)],
    ganz = { ...hoch, grundriss: eck(-7, -4.5, 14, 9) },
    W = DACHHOCH.mach(hoehen([hoch, tief]))(ganz);
  assert.ok(W.neben > 0.5, `${W.neben}`);
  nah(W.mass[beste(W)][1], 9, 2, 'top with a wing');
  // old trees over all of it, 10 to 19 m high
  const laub = Array.from({ length: 30 }, (_, i) => [((i * 37) % 13) - 6, ((i * 53) % 10) - 5, 1.2, 10 + 1.5 * ((i * 17) % 7)]), // prettier-ignore
    L = DACHHOCH.mach(hoehen([h], { baum: laub }))(h);
  assert.ok(L[beste(L)] < 0.7, JSON.stringify(L));
  assert.equal(L.mass, undefined, 'no heights out of leaves');
});
test('on a slope: a level roof is level, and heights count from the ground in the middle of the house', () => {
  const boden = (x, y) => 50 + 0.14 * x - 0.08 * y;
  for (const [[h], art] of [
    [eins('flach', 6, 6), 'flach'],
    [eins('sattel', 4, 8, 90), 'laengs'],
  ]) {
    const S = DACHHOCH.mach(hoehen([h], { boden }), boden)(h);
    assert.ok(S[art] > 0.8, JSON.stringify(S));
    nah(S.mass[art][0], h.traufe, 0.35, 'eaves');
    nah(S.mass[art][1], h.first, 0.45, 'top');
    nah(S.mittel, (h.traufe + h.first) / 2, 0.35, 'on average');
    // 12 × 9 m: the lowest corner lies 6 · 0.14 + 4.5 · 0.08 m below the middle
    nah(S.hang, 1.2, 0.01, 'the ground along the walls');
  }
});
