// V28c: two carry the glued block from the table into the saw (fert/fert_heben.js) – it goes through nothing, and they can reach it
import test from 'node:test';
import assert from 'node:assert/strict';
import { FHEBEN } from '../../src/fert/fert_heben.js';
import { FMBLOCK } from '../../src/fert/fert_mod_block.js';
import { MODSAEGE } from '../../src/werk/mod_saege.js';
const Z = FHEBEN.ZEIT,
  AUF = FMBLOCK.TISCH.h + FMBLOCK.TISCH.lauf + FMBLOCK.BALKEN,
  ZR = MODSAEGE.BANK + 0.04;
const o = (w, t) => ({ tisch: [2.45, -0.55, AUF + t / 2], saege: [0.14, -0.55, ZR], w, t, l: 0.8 });
const MASSE = [[0.4, 0.252], [0.5, 0.306], [0.2, 0.252]]; // prettier-ignore
const alle = fn => {
  for (const [w, t] of MASSE) for (let s = 0; s <= Z.fort; s += 0.02) fn(s, o(w, t));
};
// the eight corners of the block, seen from the side: lowest point, and how far it goes along x
const ecken = (b, q) => {
  const a = (b.kipp * Math.PI) / 2,
    L = [];
  for (const i of [-1, 1])
    for (const k of [-1, 1])
      L.push([
        b.p[0] + (i * q.l * Math.cos(a) - k * q.t * Math.sin(a)) / 2,
        b.p[2] + (i * q.l * Math.sin(a) + k * q.t * Math.cos(a)) / 2,
      ]);
  return L;
};
test('it begins on the table and ends upright in the saw', () => {
  for (const [w, t] of MASSE) {
    const q = o(w, t),
      a = FHEBEN.block(0, q),
      b = FHEBEN.block(Z.steht, q);
    assert.deepEqual([a.p, a.kipp, a.hand], [q.tisch, 0, false]);
    assert.ok(Math.abs(b.p[2] - ZR - 0.4) < 1e-6 && b.kipp === 1, 'stands on its foot');
    assert.ok(Math.abs(b.p[0] - 0.14) < 1e-6 && Math.abs(b.p[1] + 0.55) < 1e-6);
    assert.equal(b.hand, false);
    // one holds it from behind until the wedge is in, the saw waits until both are out of its way
    assert.deepEqual([0, 1].map(i => FHEBEN.wer(i, Z.steht + 1, q).tut), ['keilt', 'setzen']); // prettier-ignore
    assert.ok(FHEBEN.keil(Z.steht) === 1 && FHEBEN.keil(Z.fest) < 1e-9 && FHEBEN.saege(Z.fest + 0.9) === 0 && FHEBEN.saege(Z.bereit) === 1); // prettier-ignore
  }
});
test('no jump: the block and both people move as people move', () => {
  for (const [w, t] of MASSE) {
    const q = o(w, t);
    let vor = null;
    for (let s = 0; s <= Z.fort; s += 0.02) {
      const b = FHEBEN.block(s, q),
        P = [0, 1].map(i => FHEBEN.wer(i, s, q)),
        L = [{ p: b.p, tut: '' }, ...P.map(r => ({ p: [r.x, r.y, 0], tut: r.tut }))];
      if (vor)
        for (const [i, e] of L.entries()) {
          const l = Math.hypot(...e.p.map((x, k) => x - vor[i].p[k]));
          // (kneeling down he steps once to the side: the figure does that by itself, gg/gg_hand.js)
          if (e.tut === 'keilt' && vor[i].tut !== 'keilt') assert.ok(l < 0.36, `a step of ${l.toFixed(2)} m`);
          else assert.ok(l / 0.02 < 2.1, `${i ? 'person' : 'block'} ${(l / 0.02).toFixed(2)} m/s at ${s.toFixed(2)}`);
        }
      vor = L;
    }
  }
});
test('the block goes through neither the table nor the bed nor the plank', () => {
  alle((s, q) => {
    const L = ecken(FHEBEN.block(s, q), q),
      u = Math.min(...L.map(p => p[1])),
      x0 = Math.min(...L.map(p => p[0])),
      x1 = Math.max(...L.map(p => p[0]));
    if (x1 > 2.45 - 0.58) assert.ok(u > AUF - 1e-6, `table at ${s.toFixed(2)}: ${u.toFixed(3)}`);
    if (x0 < 1.7) assert.ok(u > ZR - 1e-6, `plank at ${s.toFixed(2)}: ${u.toFixed(3)}`);
  });
});
test('nobody walks through the bed, the table or the other one', () => {
  alle((s, q) => {
    const L = [0, 1].map(i => FHEBEN.wer(i, s, q));
    for (const r of L) {
      // (the cross-beams of the bed end 0.53 m beside its middle; a leg is 7 cm from the middle of a person)
      if (r.x > -1.3 && r.x < 1.7) assert.ok(Math.abs(r.y + 0.55) > 0.6, `bed at ${s.toFixed(2)}`);
      if (Math.abs(r.x - 2.45) < 0.62)
        assert.ok(Math.abs(r.y + 0.55) > 0.5, `table at ${s.toFixed(2)}: ${r.y.toFixed(2)}`);
    }
    assert.ok(Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y) > 0.9, `the other one at ${s.toFixed(2)}`);
  });
});
test('they face each other over the block and have it between them while it is in their hands', () => {
  alle((s, q) => {
    const b = FHEBEN.block(s, q);
    if (!b.hand) return;
    for (const i of [0, 1]) {
      const r = FHEBEN.wer(i, s, q);
      assert.ok(
        Math.abs(r.x - b.p[0]) < 0.06 && Math.abs(Math.abs(r.y - b.p[1]) - FHEBEN.NEBEN) < 0.03,
        `beside it at ${s.toFixed(2)}`
      );
      assert.notEqual(r.az, null);
    }
  });
});
