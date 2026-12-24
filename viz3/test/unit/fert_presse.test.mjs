// V29a: the press for the block (viz3/src/fert/fert_presse.js): as hard as the glue wants it, everywhere, with timber and rods from any store
import test from 'node:test';
import assert from 'node:assert/strict';
import { FPRESSE } from '../../src/fert/fert_presse.js';
import { FBLOCK } from '../../src/fert/fert_block.js';
const BLOECKE = FBLOCK.GROESSEN.map(g => FBLOCK.plan(g)),
  M = FPRESSE.M;

test('as many newton metres as the panel is centimetres wide: that is what the glue wants, for all three boards', () => {
  for (const P of BLOECKE) {
    const W = FPRESSE.werte(P.w, P.l);
    assert.equal(W.nm, Math.round((P.w * P.l) / 8000)); // (a stack of 73 cm wants a little less than one of 80)
    assert.ok(W.druck > 0.4 && W.druck < 0.48, `${P.w}: ${W.druck}`);
    assert.deepEqual(P.presse, W);
    // no rod is pulled to more than half of what M16 of the common kind bears (4.8: 320 N/mm² on 157 mm²)
    assert.ok((W.kn * 1000) / 157 < 160, 'a rod: ' + W.kn);
    // under its square of steel the wood is not crushed (spruce across the grain, for a while: some 3.7 N/mm²), the slot taken off
    const a = M.stahl[0] * 1000,
      auflage = a * a - M.schlitz * 1000 * (a / 2 + 9);
    assert.ok((W.kn * 1000) / auflage < 3.7, 'under the steel: ' + (W.kn * 1000) / auflage);
    // a beam between its rod and its timber: well under what spruce of the common kind bears (24 N/mm²)
    const hebel = M.y * 1000 - P.w * M.q,
      b = M.balken * 1000;
    assert.ok((W.kn * 1000 * hebel) / (b ** 3 / 6) < 14, 'a beam: ' + (W.kn * 1000 * hebel) / (b ** 3 / 6));
  }
});

test('it presses everywhere: hardly a place under 0.3, none over 0.6; ten clamps on small beams leave the middle without, with timbers under them nothing is left out', () => {
  for (const P of BLOECKE) {
    const S = FPRESSE.spanne(P.w, P.t, 'rahmen', P.l),
      Z = FPRESSE.spanne(P.w, P.t, 'heute', P.l),
      L = FPRESSE.spanne(P.w, P.t, 'laengs', P.l);
    assert.ok(S.min >= 0.29 && S.max <= 0.56, `${P.w}: ${S.min} … ${S.max}`);
    assert.ok(Math.abs(S.mittel - P.presse.druck) < 0.01 && S.unter === 0);
    assert.ok(Z.unter > S.unter && Z.min < 0.01);
    // … as evenly as ten clamps can: nowhere nothing. Hard enough only with so many as the breadth asks for, on the small board with ten
    assert.ok(L.min > 0.05 && L.max < Z.max * 0.75, `${P.w}: ${L.min} … ${L.max}`);
    assert.ok(Math.abs(L.mittel - FPRESSE.mitZwingen(P.w, P.l)) < 0.02);
    assert.ok(FPRESSE.mitZwingen(P.w, P.l) * (FPRESSE.zwingen(P.w, P.l) / 10) >= 0.35);
    assert.ok(P.w > 200 ? FPRESSE.zwingen(P.w, P.l) > 15 : FPRESSE.zwingen(P.w, P.l) === 10);
    // the timbers of the list cover the widest panel above and below
    assert.ok(FPRESSE.LAENGS.n >= (2 * P.w) / FPRESSE.LAENGS.breit);
    if (P.w >= 400) {
      const q = FPRESSE.quer(P.w, P.t, 'heute');
      assert.ok(q[(FPRESSE.N - 1) / 2] === 0 && Z.unter > 0.6, 'the clamps: ' + Z.unter);
    }
  }
});

test('the picture: every joint gets what the nuts pull, the same from left to right and from front to back', () => {
  const { w, t } = FBLOCK.plan(FBLOCK.GROESSEN[1]),
    N = FPRESSE.N,
    K = FPRESSE.karte(w, t);
  assert.equal(K.length, N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      assert.ok(Number.isFinite(K[j * N + i]) && K[j * N + i] >= 0);
      assert.ok(
        Math.abs(K[j * N + i] - K[(N - 1 - j) * N + i]) < 1e-6 && Math.abs(K[j * N + i] - K[j * N + N - 1 - i]) < 1e-6
      );
    }
  // the middle beam first: then only the middle is pressed
  const E = FPRESSE.karte(w, t, [1, 0, 0, 0, 0]),
    m = (N - 1) / 2;
  assert.ok(E[m * N + m] > 0.2 && E[m * N] < 0.02);
  // no nut tight: nothing
  assert.ok(FPRESSE.karte(w, t, [0, 0, 0, 0, 0]).every(v => v === 0));
});

test('it fits: rods beside the widest plate and beside the table, a metre is long enough, the pieces of the list are those of the drawing', () => {
  assert.ok(M.y - M.stange / 2 > M.breit / 2, 'the rods stand beside the plates');
  assert.ok(M.bl / 2 > M.y + M.stahl[0] / 2, 'the beams reach over the steel');
  for (const P of BLOECKE) {
    const h = 2 * (M.balken + M.laengs[1] + M.platte) + P.t / 1000 + 2 * (M.stahl[1] + M.mutter[1]);
    assert.ok(h + 0.02 < M.sl, `${P.t}: ${h}`);
    assert.ok(P.w * M.q + M.laengs[0] * 500 <= M.breit * 500 + 1e-9, 'the timbers lie on the plate');
  }
  const n = was => FPRESSE.TEILE.find(t => t.was === was).n;
  assert.deepEqual([n('Balken'), n('Längshölzer'), n('Druckplatten'), n('Gewindestangen'), n('Muttern'), n('Stahlplatten')], [2 * M.x.length, 4, 2, 2 * M.x.length, 4 * M.x.length, 4 * M.x.length]); // prettier-ignore
  assert.ok(FPRESSE.eur > 300 && FPRESSE.eur < 450);
});
