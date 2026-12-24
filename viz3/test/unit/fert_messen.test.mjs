// V35: what they timed themselves (fert/fert_messen.js FMESSEN, E.tempo of fert/fert_ablauf.js)
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { FMESSEN as M } from '../../src/fert/fert_messen.js';
import { FABLAUF as A } from '../../src/fert/fert_ablauf.js';

const MITTEL = { l: 398, b: 250, h: 30 },
  GROSS = { l: 498, b: 300, h: 35 },
  z = (E, id) => M.zeilen(E).find(q => q.id === id);
afterEach(() => A.stand([]));

test('the minutes of a whole block, every step of today once', () => {
  const E = { B: MITTEL },
    L = M.zeilen(E),
    J = A.rechne({ B: MITTEL, wege: A.STUFEN[0].wege });
  assert.ok(L.length >= 13 && L.every(q => q.eigen === null && q.min > 0));
  // (laying the board down is no step anyone stops)
  assert.ok(Math.abs(M.summe(L) - (J.hand - J.S.wenden.m) * J.block.n) < 1e-6);
  assert.ok(Math.abs(z(E, 'planen-o').min - 2 * J.S['planen-o'].m * J.block.n) < 1e-6, 'both sides in one line');
});

test('what they timed comes back as they typed it, and everything reckons with it', () => {
  for (const id of ['rille', 'saegen', 'oelen', 'planen-o']) {
    const v = z({ B: MITTEL }, id).min * 1.5,
      f = M.faktor({ B: MITTEL }, id, v),
      E = id === 'planen-o' ? { B: MITTEL, plan: f } : { B: MITTEL, tempo: { [id]: f } };
    assert.ok(Math.abs(f - 1.5) < 1e-9, id);
    assert.ok(Math.abs(z(E, id).eigen - v) < 1e-6, id);
    assert.ok(A.rechne(E).m > A.rechne({ B: MITTEL }).m, id);
    // typed once more on top of it: against the estimate, not against the last one
    assert.ok(Math.abs(M.faktor(E, id, v) - 1.5) < 1e-9, id);
  }
  assert.equal(M.faktor({ B: MITTEL }, 'rille', NaN), null);
  assert.equal(M.faktor({ B: MITTEL }, 'rille', 0), null);
});

test('it holds for another size and for the quicker way of the same step', () => {
  const tempo = { rille: 2 };
  const m = (B, wege, t) => A.rechne({ B, wege: Object.assign({}, A.STUFEN[0].wege, wege), tempo: t }).S.rille.m;
  for (const [B, w] of [
    [MITTEL, {}],
    [GROSS, {}],
    [MITTEL, { rille: 'rahmen' }],
  ])
    assert.ok(Math.abs(m(B, w, tempo) - 2 * m(B, w, {})) < 1e-9);
  // the router has its own pace
  const halb = A.STUFEN.find(s => s.id === 'halb').wege;
  assert.equal(
    A.rechne({ B: MITTEL, wege: halb, tempo: { rille: 2, kante: 3 } }).m,
    A.rechne({ B: MITTEL, wege: halb }).m
  );
});

test('the sheet of paper: every step with a line to write on', () => {
  const h = M.blatt({ B: MITTEL });
  for (const q of M.zeilen({ B: MITTEL })) assert.ok(h.includes(q.name), q.name);
  for (const w of ['20 Bretter 39,8 × 25 × 3 cm', 'geschätzt', 'Leute', 'Was hat gehakt?', 'data-druck'])
    assert.ok(h.includes(w), w);
  assert.ok(!/<script/i.test(h));
});
