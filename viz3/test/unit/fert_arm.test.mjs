// V27c: the arm serves the open router – it reaches every place it has to, the board comes to lie exactly in the corner of the stop, and nothing on its way runs into the
// waiting gantry, the table, the magazine or its own column.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FARM } from '../../src/fert/fert_arm.js';
import { FZELLE } from '../../src/fert/fert_mod_zelle.js';
import { FFRAESE } from '../../src/fert/fert_mod_fraese.js';
import { FMASS } from '../../src/fert/fert_mass.js';
import { FPLATZ } from '../../src/fert/fert_platz.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
const { sin, cos, hypot, abs, PI, max, min } = Math,
  V = FFRAESE.VERSATZ,
  im = ([x, y]) => [x, y - V], // from the box of the catalogue to the machine's own zero
  Q = [...im(FPLATZ.ZELLE.arm), 0],
  T = im(FPLATZ.ZELLE.tisch),
  G = im(FPLATZ.ZELLE.magazin),
  SCHRITTE = ['einlegen', 'wenden', 'entnehmen'],
  neu = B => {
    const R = FBRETT.roh(FBRETT.ok(B)),
      m = R.h / 2000,
      [x, y] = FMASS.platz(R.l, R.b),
      A = [x, y, FMASS.Z0 + m];
    return {
      R,
      A,
      F: FARM.neu({
        Q,
        A,
        T: [...T, FFRAESE.TISCH.h + m],
        M: [G[0] + FZELLE.MAG.x[0], G[1], FZELLE.MAG.oben - m],
        ax: 0,
        b: R.b / 1000,
      }),
    };
  },
  // corners and middles of the board where it is now, in metres of the machine
  ecken = (R, o) => {
    const P = [];
    for (const p of [-1, 0, 1])
      for (const q of [-1, 0, 1])
        for (const t of [-1, 1]) {
          const x = (p * R.l) / 2000,
            y = ((q * R.b) / 2000) * cos(o.roll) - ((t * R.h) / 2000) * sin(o.roll),
            z = ((q * R.b) / 2000) * sin(o.roll) + ((t * R.h) / 2000) * cos(o.roll);
          P.push([o.c[0] + cos(o.th) * x - sin(o.th) * y, o.c[1] + sin(o.th) * x + cos(o.th) * y, o.c[2] + z]);
        }
    return P;
  };
const BRETTER = [{}, { l: 200, b: 120 }, { l: 530, b: 300 }, { l: 500, b: 400, h: 30 }, { l: 300, b: 200, h: 45 }];
test('it reaches every place, near and far enough from its column', () => {
  for (const B of BRETTER) {
    const { F } = neu(B);
    for (const id of SCHRITTE)
      for (let i = 0; i <= 200; i++) {
        const o = F.stelle(id, i / 200),
          r = hypot(o.W[0] - Q[0], o.W[1] - Q[1]),
          w = hypot(r, o.W[2] - FZELLE.ARM.h0 - FZELLE.ARM.s);
        assert.ok(
          o.W.every(Number.isFinite) && w < FZELLE.ARM.a + FZELLE.ARM.b - 0.04 && r > 0.25,
          `${JSON.stringify(B)} ${id} ${i}: ${w} ${r}`
        );
      }
  }
});
test('the board: from the stack into the corner of the stop, over in the same corner, out on the little table – without a jump', () => {
  for (const B of BRETTER) {
    const { F, A, R } = neu(B);
    let vor = null;
    for (const [n, id] of SCHRITTE.entries()) {
      let hat = -1;
      for (let i = 0; i <= 400; i++) {
        const o = F.stelle(id, i / 400);
        assert.ok(o.hat >= hat, 'it takes it once and lets it go once');
        hat = o.hat;
        if (vor) {
          const d = hypot(...o.c.map((v, k) => v - vor.c[k]));
          assert.ok(
            d < 0.04 && abs(o.th - vor.th) < 0.06 && abs(o.roll - vor.roll) < 0.08,
            `${id} ${i}: ${d} ${o.th - vor.th} ${o.roll - vor.roll}`
          );
        }
        vor = o;
      }
      assert.equal(hat, 1, id);
      const e = F.stelle(id, 1);
      if (n < 2) {
        // its length looks to the front, its corner lies in the corner of the stop, flat on the table
        assert.ok(e.c.every((v, k) => abs(v - A[k]) < 1e-9) && abs(e.th - PI / 2) < 1e-9, id);
        assert.ok(abs(e.roll - n * PI) < 1e-9, 'the upper side, then the lower one');
        const P = ecken(R, e);
        assert.ok(
          abs(max(...P.map(p => p[0])) - FMASS.ECKE[0]) < 1e-9 && abs(max(...P.map(p => p[1])) - FMASS.ECKE[1]) < 1e-9
        );
      }
    }
    assert.ok(hypot(vor.c[0] - T[0], vor.c[1] - T[1]) < 1e-9);
  }
});
test('on its way it meets neither the waiting gantry nor table, magazine and column; the yoke stays over stop and clamps', () => {
  for (const B of BRETTER) {
    const { F, R } = neu(B);
    for (const id of SCHRITTE)
      for (let i = 0; i <= 400; i++) {
        const o = F.stelle(id, i / 400),
          tag = `${JSON.stringify(B)} ${id} ${i / 400}`,
          // what moves: the board while it is carried, the beam and both legs of the yoke
          balken = [o.W[0] + FARM.D * cos(o.g), o.W[1] + FARM.D * sin(o.g), o.W[2]],
          bein = R.l / 2000 + 0.03 + o.auf,
          P = [
            ...(o.hat === 0 ? ecken(R, o) : []),
            ...[-1, 0, 1].map(s => [
              balken[0] - s * FZELLE.ARM.balken * sin(o.g),
              balken[1] + s * FZELLE.ARM.balken * cos(o.g),
              balken[2],
            ]),
            ...[-1, 1].map(s => [
              balken[0] - s * bein * sin(o.g),
              balken[1] + s * bein * cos(o.g),
              balken[2] - FARM.H - 0.006,
            ]),
          ];
        for (const [x, y, z] of P) {
          const wo = [x, y, z].map(v => v.toFixed(3)).join(' ');
          // (the gantry waits at the back: cheeks and beam up to 1.1 m, cables and motor to 1.5 m)
          assert.ok(!(x > -0.36 && x < 0.41 && y < -0.33 && z < 1.1), `${tag} meets the gantry: ${wo}`);
          assert.ok(!(abs(x) < 0.34 && y < -0.33 && z < 1.5), `${tag} meets motor or cables: ${wo}`);
          assert.ok(!(abs(x) < 0.36 && abs(y) < 0.44 && z < FMASS.Z0 - 1e-9), `${tag} is in the table: ${wo}`);
          assert.ok(
            !(x - G[0] < -0.055 && x - G[0] > -0.66 && abs(y - G[1]) < 0.26 && z < FZELLE.MAG.h),
            `${tag} is in the magazine: ${wo}`
          );
          assert.ok(hypot(x - Q[0], y - Q[1]) > 0.12, `${tag} meets its column: ${wo}`);
        }
        // the pads and the feet of the legs while they are down at the table
        if (o.hat === 0 && id !== 'entnehmen' && abs(o.c[2] - F.stelle('wenden', 0).c[2]) < 1e-6)
          assert.ok(o.c[2] - 0.0062 - FMASS.Z0 > min(0.012, R.h / 2000 - 0.0062) - 1e-9, tag);
      }
  }
});
test('what it may carry: the usual boards, not the heavy ones, not the thin narrow ones', () => {
  const kann = B => FZELLE.kann(FBRETT.roh(FBRETT.ok(B)));
  assert.equal(kann({}), '');
  assert.equal(kann({ l: 600, b: 300 }), 'lang');
  assert.equal(kann({ l: 500, b: 400, h: 40 }), 'schwer');
  assert.equal(kann({ l: 300, b: 200, h: 25 }), 'duenn');
  assert.equal(kann({ l: 500, b: 300, h: 25 }), '');
});
