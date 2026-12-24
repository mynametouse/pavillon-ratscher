// V28c, V29: two carry the glued block from the table between the rails of the small saw, and its rest onto the board (fert/fert_heben.js) – it goes through nothing, and
// they can reach it
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FHEBEN } from '../../src/fert/fert_heben.js';
import { FMBLOCK } from '../../src/fert/fert_mod_block.js';
import { KSAEGE } from '../../src/werk/mod_saege_klein.js';
const M = KSAEGE.M,
  AUF = FMBLOCK.TISCH.h + FMBLOCK.AUFBAU,
  STREBE = -M.l / 2 + M.strebe, // the strut at the free end
  OBEN = M.ok + 0.008, // its upper edge
  XT = -2.65;
const lage = B => {
  const P = FBLOCK.plan(B),
    w = P.w / 1000,
    x = STREBE + 0.0025 + w / 2;
  return { tisch: [XT, 0, AUF + w / 2], saege: [x, 0], brett: FBLOCK.BAND.brett / 1000, ab: [-1.35, 0], knie: [-1.42, 0], w: P.t / 1000, t: w, l: 0.8, rest: P.halb / 1000 }; // prettier-ignore
};
const LAGEN = FBLOCK.GROESSEN.map(lage),
  WEGE = ['block', 'rest'];
const alle = fn => {
  for (const o of LAGEN)
    for (const w of WEGE) for (let s = 0; s <= FHEBEN.ZEIT[w].fort; s += 0.02) fn(w, s, o, `${w} ${s.toFixed(2)}`);
};
// the corners of the block, seen from the side: how far it goes along x, its lowest point
const ecken = (b, q) => {
  const a = (b.kipp * Math.PI) / 2,
    L = [];
  for (const i of [-1, 1])
    for (const k of [-1, 1])
      L.push([
        b.p[0] + (i * b.h * Math.cos(a) - k * q.t * Math.sin(a)) / 2,
        b.p[2] + (i * b.h * Math.sin(a) + k * q.t * Math.cos(a)) / 2,
      ]);
  return L;
};
test('it begins on the table, stands on the ground between the rails, its rest on the board', () => {
  for (const o of LAGEN) {
    const Z = FHEBEN.ZEIT,
      a = FHEBEN.block('block', 0, o),
      b = FHEBEN.block('block', Z.block.steht, o),
      c = FHEBEN.block('rest', 0, o),
      d = FHEBEN.block('rest', Z.rest.ab, o),
      e = FHEBEN.block('rest', Z.rest.steht, o);
    assert.ok(
      Math.abs(a.p[2] - AUF - o.w / 2) < 1e-9 && !a.roll && !a.kipp && !a.hand,
      'flat on the table, as it was glued'
    );
    assert.deepEqual(
      [FHEBEN.block('block', Z.block.liegt, o).p, FHEBEN.block('block', Z.block.liegt, o).roll],
      [o.tisch, 1]
    );
    assert.ok(b.fuss < 1e-9 && b.kipp === 1 && Math.abs(b.p[0] - o.saege[0]) < 1e-9 && !b.hand, 'on the ground');
    assert.ok(c.fuss < 1e-9 && Math.abs(c.p[2] - o.rest / 2) < 1e-9, 'the rest where the block stood');
    assert.ok(d.fuss < 1e-9 && Math.abs(d.p[0] - o.ab[0]) < 1e-9 && !d.hand, 'it waits on the ground');
    assert.ok(Math.abs(e.fuss - o.brett) < 1e-9 && Math.abs(e.p[0] - o.saege[0]) < 1e-9 && !e.hand, 'on the board');
    // one holds it until the clamps are tight, the other kneels at the end of the rails
    for (const w of WEGE)
      assert.deepEqual([0, 1].map(i => FHEBEN.wer(w, i, Z[w].kniet + 0.5, o).tut), ['spannt', 'setzen']); // prettier-ignore
    for (const w of WEGE) {
      assert.ok(FHEBEN.zwingen(w, Z[w].fest) === 1 && FHEBEN.fest(w, Z[w].fest) === 1);
      assert.ok(FHEBEN.fest(w, Z[w].kniet) === 0);
    }
    assert.ok(FHEBEN.zwingen('block', Z.block.steht) === 0 && FHEBEN.zwingen('rest', Z.rest.da) === 0, 'off while it is lifted'); // prettier-ignore
  }
});
test('no jump: the block and both people move as people move', () => {
  for (const o of LAGEN)
    for (const w of WEGE) {
      let vor = null;
      for (let s = 0; s <= FHEBEN.ZEIT[w].fort; s += 0.02) {
        const b = FHEBEN.block(w, s, o),
          L = [b.p, ...[0, 1].map(i => FHEBEN.wer(w, i, s, o)).map(r => [r.x, r.y, 0])];
        if (vor)
          for (const [i, e] of L.entries()) {
            const l = Math.hypot(...e.map((x, k) => x - vor[i][k])) / 0.02;
            assert.ok(l < 2.1, `${i ? 'person' : 'block'} ${l.toFixed(2)} m/s, ${w} ${s.toFixed(2)}`);
          }
        vor = L;
      }
    }
});
test('the block goes through neither the table nor the strut nor the saw', () => {
  alle((w, s, o, wo) => {
    const b = FHEBEN.block(w, s, o);
    if (b.roll < 1) return assert.ok(b.p[2] > AUF + Math.min(o.w, o.t) / 2 - 1e-6, `rolled on the table, ${wo}`);
    const L = ecken(b, o),
      u = Math.min(...L.map(p => p[1])),
      x0 = Math.min(...L.map(p => p[0])),
      x1 = Math.max(...L.map(p => p[0]));
    assert.ok(u > -1e-6, `ground, ${wo}`);
    if (x0 < XT + FMBLOCK.TISCH.l / 2) assert.ok(u > AUF - 1e-6, `table, ${wo}: ${u.toFixed(3)}`);
    // over the strut and the ends of the rails, or on this side of it, or between the rails
    if (u < OBEN + 0.01) assert.ok(x0 > STREBE + 0.0024 || x1 < -M.l / 2 - 0.03, `strut, ${wo}: ${u.toFixed(3)}`);
    assert.ok(x1 < KSAEGE.masse({ l: M.l }).ruhe - 0.1, `the parked head, ${wo}`);
    // the way between the inner legs is wide enough, the board lies on them
    assert.ok(o.w / 2 < M.spur - M.fuss - 0.03);
  });
});
test('nobody walks through the rails, the table, the block or the other one', () => {
  alle((w, s, o, wo) => {
    const L = [0, 1].map(i => FHEBEN.wer(w, i, s, o)),
      b = FHEBEN.block(w, s, o);
    for (const r of L) {
      // (a leg is 7 cm from the middle of a person; the stones end 0.42 m beside the middle of the track)
      if (r.x > -M.l / 2 - 0.1) assert.ok(Math.abs(r.y) > 0.5, `rails, ${wo}`);
      if (Math.abs(r.x - XT) < 0.66) assert.ok(Math.abs(r.y) > 0.5, `table, ${wo}`);
      assert.ok(Math.hypot(r.x - b.p[0], r.y - b.p[1]) > 0.36, `block, ${wo}`);
    }
    assert.ok(Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y) > 0.9, `the other one, ${wo}`);
  });
});
test('they have it between them while it is in their hands, and over the rails their hands are free of them', () => {
  alle((w, s, o, wo) => {
    const b = FHEBEN.block(w, s, o);
    if (!b.hand) return;
    for (const i of [0, 1]) {
      const r = FHEBEN.wer(w, i, s, o);
      if (r.tut === 'spannt' || (i === 0 && r.tut === 'kommt')) continue;
      assert.ok(Math.abs(r.x - b.p[0]) < 0.06 && Math.abs(Math.abs(r.y - b.p[1]) - FHEBEN.NEBEN) < 0.03, `beside it, ${wo}`); // prettier-ignore
      assert.notEqual(r.az, null);
    }
    const [u, h] = FHEBEN.griff(b.fuss, b.h);
    assert.ok(u > 0.08 && h < b.h - 0.04 && h - u > 0.1, `two hands on it, ${wo}`);
    // the whole block stands high enough to be held over the rails
    if (w === 'block' && b.kipp === 1) assert.ok(b.fuss + u > M.ok + 0.05, `over the rails, ${wo}`);
  });
});

// V32: at the cuts one pushes the saw along the rails, the other takes every blank off and lays it on the pile
test('at the saw: nobody stands in its way, the bar and every blank are within reach, nothing jumps', () => {
  const PARK = KSAEGE.masse(KSAEGE.HEUTE).ruhe,
    ENDE = STREBE - 0.0025 - 0.025,
    HALB = 0.62, // half as wide as the wheels' cover
    glatt = t => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t)),
    mix = (a, b, k) => a + (b - a) * k;
  for (const [j, B] of FBLOCK.GROESSEN.entries()) {
    const o = LAGEN[j],
      P = FBLOCK.plan(B),
      ST = FBLOCK.ablauf(B, { presse: 'zwingen' }).schritte,
      hb = P.w / 2000,
      ht = P.t / 2000,
      xb = o.saege[0],
      stapel = [-0.42 + hb, -1.15],
      Q = { park: PARK, ende: ENDE, vH: (PARK - xb - hb - 0.03) / (PARK - ENDE), vB: (PARK - STREBE - 0.0025 + 0.008) / (PARK - ENDE) }, // prettier-ignore
      F = {},
      Z = {},
      W = [{}, {}];
    let alt = null,
      altC = null,
      genommen = 0;
    for (const [i, s] of ST.entries()) {
      if (s.schnitt === undefined) {
        alt = null;
        continue;
      }
      if (s.schnitt) genommen++;
      const n = Math.round(s.d * 60);
      for (let q = 0; q < n; q++) {
        const u = q / n,
          wo = `${B.name} ${s.id} ${u.toFixed(2)}`;
        FHEBEN.fahrt(u, Q, F);
        FHEBEN.wege(ST, i, u, Z);
        const eilt = Z.vor < 1,
          L = Object.assign({ u, xK: F.x, xb, stapel, kurbelt: false, wirft: !s.schnitt, weg: eilt ? Z.vor : Z.weg, frei: !eilt && u < FHEBEN.AB }, Q, { schnell: Z.schnell, los: Z.los, vorher: Z.vorher }); // prettier-ignore
        for (const k of [0, 1]) FHEBEN.saegt(k, L, W[k]);
        const [A, C] = W;
        assert.ok([A.x, A.y, A.az, C.x, C.y, C.az].every(Number.isFinite), wo);
        // the one who pushes: beside the wheels and the screw that tightens the blade, the bar (17 cm behind the blade) before him
        assert.ok(A.y - 0.13 > 0.7, wo);
        const arm = A.x - (F.x + 0.17);
        assert.ok(arm > 0.17 && arm < 0.68, `${wo}: the bar ${arm.toFixed(2)} m before him`);
        // the other: never where the wheels are, never in the pile
        if (Math.abs(C.x - F.x) < 0.1 + 0.2)
          assert.ok(C.y + 0.13 < -HALB, `${wo}: ${C.x.toFixed(2)} ${C.y.toFixed(2)}, the wheels at ${F.x.toFixed(2)}`);
        assert.ok(C.x + 0.2 < stapel[0] - hb || C.y - 0.13 > stapel[1] + ht, wo);
        // the blank in his hands: its nearest point
        if (C.hand) {
          const w = glatt(L.frei ? 0 : L.weg),
            x = mix(xb, stapel[0], w),
            y = mix(0, stapel[1], w),
            d = Math.hypot(Math.max(0, x - hb - C.x, C.x - x - hb), Math.max(0, y - ht - C.y, C.y - y - ht));
          assert.ok(d < 0.62 && d > 0.05, `${wo}: ${d.toFixed(2)} m away`);
          // … and he looks towards it
          const zu = (Math.atan2(x - C.x, y - C.y) * 180) / Math.PI,
            ab = Math.abs(((zu - C.az + 540) % 360) - 180);
          assert.ok(ab < 75, `${wo}: it lies ${ab.toFixed(0)} degrees beside him`);
        }
        // (the other one has three places: he waits, he bends over the blank, he stands before the pile – gg/gg_hand.js lets him step from one to the next)
        const jetzt = [A.x, A.y, A.az / 200];
        if (altC) assert.ok(Math.hypot(C.x - altC[0], C.y - altC[1]) < 0.26, wo);
        altC = [C.x, C.y];
        if (C.tut === 'holen') assert.ok(F.x > ENDE + 0.35, `${wo}: the wheels are still there`);
        if (alt)
          for (const [m, v] of jetzt.entries())
            assert.ok(Math.abs(v - alt[m]) * 60 < 3.4, `${wo}: ${m} jumps by ${(v - alt[m]).toFixed(3)}`);
        alt = jetzt;
      }
    }
    assert.equal(genommen, P.n);
  }
});
