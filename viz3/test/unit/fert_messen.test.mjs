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
  // (setting up is in it, so nothing is left over)
  assert.ok(Math.abs(M.summe(L) - J.m * J.block.n) < 1e-6);
  assert.ok(Math.abs(z(E, 'planen-o').min - 2 * (J.S['planen-o'].m * J.block.n + 4)) < 1e-6, 'both sides in one line');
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

// V38, Falko, 24.12.2026, 21:02: „Und du denkst, der Verbrauchsmaterialverbrauch ist realistisch inkl. Kosten?“
test('what is used up comes back as they typed it, costs accordingly, and holds for every size', () => {
  for (const B of [{ l: 298, b: 200, h: 25 }, MITTEL, GROSS]) {
    const L = M.mengen({ B });
    assert.deepEqual(L.map(q => q.id), ['leim', 'oel', 'baender', 'scheiben', 'saegeband', 'benzin', 'tuch']); // prettier-ignore
    for (const q of L) {
      assert.ok(q.wert > 0 && q.eur > 0 && !q.eigen && q.name && q.eh, q.id);
      const E = { B, reicht: { [q.id]: M.menge({ B }, q.id, q.wert * 1.5) } },
        n = M.mengen(E).find(e => e.id === q.id),
        d = A.rechne(E).kosten.alles - A.rechne({ B }).kosten.alles;
      assert.ok(n.eigen && Math.abs(n.wert - q.wert * 1.5) < 1e-6, q.id);
      // what lasts longer costs less, what one takes more of costs more – and the board by just as much
      assert.ok(Math.abs(n.eur - (q.vor === 'reicht für' ? q.eur / 1.5 : q.eur * 1.5)) < 1e-6, `${q.id} ${q.eur} ${n.eur}`); // prettier-ignore
      assert.ok(Math.abs(d - (n.eur - q.eur)) < 1e-6, `${q.id}: ${d}`);
      // typed for this board, kept for the middle one: the others go along
      const m = { B: MITTEL, reicht: E.reicht };
      assert.ok(Math.abs(M.mengen(m).find(e => e.id === q.id).wert / M.mengen({ B: MITTEL }).find(e => e.id === q.id).wert - 1.5) < 1e-6, q.id); // prettier-ignore
    }
  }
  // the petrol they fill in: all that runs on the generator goes along, with a power station as well
  const E = { B: MITTEL, reicht: { benzin: 0.5 } };
  assert.ok(Math.abs(A.rechne(E).kraft.liter * 2 - A.rechne({ B: MITTEL }).kraft.liter) < 1e-9);
  // nothing that cannot be
  assert.equal(M.menge({ B: MITTEL }, 'leim', 0), null);
  assert.equal(M.menge({ B: MITTEL }, 'nichts', 3), null);
  assert.deepEqual(M.reicht({ leim: 2, oel: 'x', benzin: -1, scheiben: 1e9, fremd: 3 }), { leim: 2, scheiben: 60 });
  assert.deepEqual(M.reicht(null), {});
});
