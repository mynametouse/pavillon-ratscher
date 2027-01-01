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
// what stands there tells a function, cells of a metre
const von = (f, m = 1, n = Math.round(40 / m)) => ({ H: Float32Array.from({ length: n * n }, (_, k) => FOTO.zelle(f, ((k % n) + 0.5) * m - 20, 20 - (Math.floor(k / n) + 0.5) * m, m) + 0.1 * Math.sin(7 * k)), b: n, h: n, m, x0: -20, y1: 20, decke: Infinity, art: 'laser', land: 'NW' }), // prettier-ignore
  inhalt = P => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - p[1] * P[(i + 1) % P.length][0], 0) / 2,
  // the area at each of the heights, lowest first
  hoch = L =>
    [...L.reduce((Z, { P, z }) => Z.set(z, (Z.get(z) || 0) + inhalt(P)), new Map())].sort((a, b) => a[0] - b[0]);
test('two levels of a flat roof: where the higher one stands, and how high both are', () => {
  // 12 × 11 m, its terrace 3 m deep in the south; a storey set back from all four walls; a low wing round a corner; each turned a little as well
  const P = eck(-6, -5.5, 12, 11),
    faelle = [
      ['a terrace in the south', P, (x, y) => (y > -2.5 ? 6 : 3), 96, 3],
      ['set back all round', P, (x, y) => (Math.abs(x) < 4 && Math.abs(y) < 3.5 ? 9 : 6), 56, 6],
      ['low in a corner', P, (x, y) => (x > 1 && y > 0.5 ? 3 : 6), 107, 3],
      ['a wing where the outline has its corner', [[-6, -5.5], [6, -5.5], [6, 1], [1, 1], [1, 5.5], [-6, 5.5]], (x, y) => (x < 1 ? 6 : 3), 77, 3], // prettier-ignore
    ];
  for (const m of [1, 0.25])
    for (const grad of [0, 27])
      for (const [was, Q, z, oben, tief] of faelle) {
        const [c, s] = [Math.cos((grad * Math.PI) / 180), Math.sin((grad * Math.PI) / 180)],
          h = { ...haus(0, 0, 1, 1, 'flach', 6, 6), grundriss: Q.map(([x, y]) => [x * c - y * s, x * s + y * c]) },
          drin = (x, y) => Math.abs(x) < 6 && Math.abs(y) < 5.5 && !(Q.length > 4 && x > 1 && y > 1),
          f = (x, y) => (([u, v]) => (drin(u, v) ? z(u, v) : 0))([x * c + y * s, y * c - x * s]),
          S = DACHHOCH.mach(von(f, m))(h),
          wo = `${was}, ${grad}°, cells of ${m} m: ${JSON.stringify(S)}`;
        assert.ok(S.flach > 0.8 && S.teile, wo);
        const T = [{ P: S.teile.haupt, z: S.mass.flach[1] }, ...S.teile.neben],
          E = hoch(T);
        assert.ok(
          T.every(q => inhalt(q.P) > 0),
          wo
        );
        assert.equal(E.length, 2, wo);
        nah(E[0][1] + E[1][1], inhalt(Q), 0.2, wo + ' all of the roof');
        nah(E[1][1], oben, 0.07 * inhalt(Q), wo + ' the higher part');
        nah(E[0][0], tief, 0.35, wo);
        nah(E[1][0], tief + 3, 0.35, wo);
      }
});
test('a house with a slope and a low wing: the form is that of the house, the wing lies beside it', () => {
  for (const [dach, art, az] of [
    ['sattel', 'laengs', 90],
    ['sattel', 'quer', 0],
    ['zelt', 'walm', 0],
  ]) {
    // 12 × 9 m, and 5 m more to the east
    const [h, tief] = [haus(-8, -4.5, 12, 9, dach, 5, 9, { az }), haus(4, -4.5, 5, 9, 'flach', 3, 3)],
      S = DACHHOCH.mach(hoehen([h, tief]))({ ...h, grundriss: eck(-8, -4.5, 17, 9) }),
      was = `${art}: ${JSON.stringify(S)}`;
    assert.equal(beste(S), art, was);
    nah(S.mass[art][0], 5, 0.5, was);
    nah(S.mass[art][1], 9, 0.6, was);
    assert.ok(S.neben < 0.3, was);
    nah(inhalt(S.teile.haupt), 108, 6, was);
    assert.equal(S.teile.neben.length, 1, was);
    nah(inhalt(S.teile.neben[0].P), 45, 6, was);
    nah(S.teile.neben[0].z, 3, 0.35, was);
  }
});
test('no ledge runs along a wall, where the outline is a little larger than the roof the heights show', () => {
  // 22 × 8 m, a terrace 3 m deep in the south, a bay in the north-east; the upper roof ends 60 cm before the northern wall
  const Q = [[-11, -4], [11, -4], [11, 7], [6, 7], [6, 4], [-11, 4]], // prettier-ignore
    f = (x, y) => (Math.abs(x) > 11 || y < -4 || y > (x > 6 ? 7 : 4) ? 0 : y > -1 && y < 3.4 ? 7 : 3.5);
  for (const m of [1, 0.25]) {
    const { teile } = DACHHOCH.mach(von(f, m))({ ...haus(0, 0, 1, 1, 'flach', 7, 7), grundriss: Q }),
      was = `cells of ${m} m: ${JSON.stringify(teile)}`;
    nah(inhalt(teile.haupt), 110, 6, was);
    nah(teile.neben.reduce((q, t) => q + inhalt(t.P), 0), 81, 6, was); // prettier-ignore
    assert.ok(teile.haupt.some(p => Math.hypot(p[0] + 11, p[1] - 4) < 0.1), was); // prettier-ignore
  }
});
test('no storey is: the eaves of the neighbour, a crown, a part that is not there, a low step, a chimney', () => {
  const P = eck(-4, -3, 8, 6),
    da = (x, y) => Math.abs(x) < 4 && Math.abs(y) < 3;
  for (const [was, f] of [
    ['the eaves of the house next to it', (x, y) => (y > 1.8 ? 5.5 : 3)],
    ['a crown over one corner', (x, y) => (Math.hypot(x - 4, y - 3) < 4 ? 9 - 1.1 * Math.hypot(x - 2, y - 3) : 3)],
    ['half of it is not there', x => (x > 1 ? 0.1 : 3)],
    ['one step up', x => (x > 0 ? 3.9 : 3)],
    ['a chimney and a hatch', (x, y) => (Math.hypot(x, y) < 0.9 ? 5 : 3)],
  ]) {
    const S = DACHHOCH.mach(von((x, y) => (da(x, y) ? f(x, y) : 0)))({
      ...haus(0, 0, 1, 1, 'flach', 3, 3),
      grundriss: P,
    });
    assert.ok(S && !S.teile, `${was}: ${JSON.stringify(S)}`);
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
