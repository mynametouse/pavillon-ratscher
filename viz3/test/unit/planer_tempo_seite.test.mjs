// what the page itself has to reckon when a garden is laid out on a large plot (docs/planer/tempo.md): nothing of it may hold up the picture for long, and the answers stay the same
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { BWFREI } from '../../src/bewuchs/bw_frei.js';
import { FORMENREIN } from '../../src/grund/formen/formen_rein.js';

// an outline in calm bends with n corners, about 2 r metres across
const rund = (n, r, x = 0, y = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI,
        l = r * (1 + 0.16 * Math.sin(3 * a + 0.4) + 0.06 * Math.cos(7 * a));
      return [x + l * Math.cos(a), y + l * 0.7 * Math.sin(a)];
    }),
  haus = (x, y) => [[x, y], [x + 11, y], [x + 11, y + 8], [x, y + 8]], // prettier-ignore
  land = (x, y) => 0.02 * x + 0.3 * Math.sin(x / 9) + 0.2 * Math.cos(y / 7);

test('the signed distance of many places from one outline is that of the plain function', () => {
  const P = rund(180, 14),
    R = GBFORM.randVon(P),
    F = GBFORM.feld(P);
  for (let y = -17; y < 17; y += 0.61)
    for (let x = -21; x < 21; x += 0.53) {
      const soll = GBFORM.abstand(P, x, y);
      assert.equal(R.abstand(x, y), soll, `${x} ${y}`);
      assert.ok(Math.abs(F(x, y) - soll) < 0.2, `${x} ${y} ${F(x, y)} ${soll}`); // (read from a grid)
    }
});

test('the cells of an outline are those whose middle lies inside, and no corner is looked at for every single one', () => {
  const M = { x0: -30, y0: -30, res: 0.25, w: 240, h: 240 },
    P = rund(400, 20),
    innen = (x, y) => GBFORM.abstand(P, x, y) > 0,
    Z = new Set(BWFREI.schicht(M).zellen({ k: 'a', P, st: 3 }));
  for (let v = 0; v < M.h; v += 3)
    for (let u = 0; u < M.w; u += 2)
      assert.equal(Z.has(v * M.w + u), innen(M.x0 + (u + 0.5) * M.res, M.y0 + (v + 0.5) * M.res), `${u} ${v}`);
  // (counted, not timed: how often a corner is looked at; up to 28.12.2026 it was 18 million times)
  let n = 0;
  const Q = P.map(p => new Proxy(p, { get: (t, k) => (n++, t[k]) }));
  assert.deepEqual(new Set(BWFREI.schicht(M).zellen({ k: 'b', P: Q, st: 3 })), Z);
  assert.ok(n < 1e6, `${n} looks at 400 corners`);
});

test('the houses of a whole village cost nothing when the earth of one level area is counted', () => {
  // (counted, not timed: how often the box round a house is looked at; a time fails on a machine that has other things to do)
  let n = 0;
  const kasten = GBFORM.kasten,
    E = { art: 'eben', P: rund(80, 6), z: undefined, n: 2 },
    dorf = Array.from({ length: 90 }, (_, i) => haus(60 + (i % 10) * 16, 40 + Math.floor(i / 10) * 14)),
    nah = [haus(7, -4)], // (one the bank runs up to)
    mal = f => ((n = 0), f(), n);
  let allein, imDorf;
  GBFORM.kasten = P => new Proxy(kasten(P), { get: (t, k) => (n++, t[k]) });
  try {
    allein = FORMENREIN.kette([E], land, { bleibt: nah });
    imDorf = FORMENREIN.kette([E], land, { bleibt: [...dorf, ...nah] });
  } finally {
    GBFORM.kasten = kasten;
  }
  assert.deepEqual(imDorf.bilanz(0), allein.bilanz(0));
  assert.ok(allein.bilanz(0).ab > 0.5, JSON.stringify(allein.bilanz(0)));
  const a = mal(() => allein.bilanz(0)),
    b = mal(() => imDorf.bilanz(0));
  assert.ok(a > 1000 && b <= a + 4 * dorf.length, `${b} looks among ninety houses, ${a} beside one`);
});
