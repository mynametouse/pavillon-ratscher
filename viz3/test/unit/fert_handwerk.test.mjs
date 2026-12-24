// V30: tools and jigs for the work by hand (viz3/src/fert/fert_mod_handwerk.js), the planer's way over the block (FHANDW.hobel)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FMWERK } from '../../src/fert/fert_mod_handwerk.js';
import { FHANDW } from '../../src/fert/fert_hand.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FBLOCK } from '../../src/fert/fert_block.js';
const { abs, min, max, hypot } = Math;
const BRETTER = FBLOCK.GROESSEN.map(g => FBRETT.ok(g));
// corners of a part in its own frame (x, y to the front, z up), metres
const punkte = (N, teil) =>
  Object.entries(N)
    .filter(([k]) => k.startsWith(teil + ':'))
    .flatMap(([, n]) =>
      Array.from({ length: n.pos.length / 3 }, (_, i) => [n.pos[3 * i], -n.pos[3 * i + 2], n.pos[3 * i + 1]])
    );
const maß = P => [0, 1, 2].map(k => [min(...P.map(p => p[k])), max(...P.map(p => p[k]))]);

test('every model has its parts, whole numbers in all of them, and is as large as such a thing is', () => {
  const B = BRETTER[1],
    L = {
      fraese: [FMWERK.fraese(B), ['fraese', 'fase', 'kehl'], 0.15, 0.26],
      schablone: [FMWERK.schablone(B, true), ['schablone'], 0.4, 0.65],
      schleifer: [FMWERK.schleifer(), ['schleifer'], 0.28, 0.34],
      schwamm: [FMWERK.schwamm(), ['schwamm'], 0.1, 0.16],
      hobel: [FMWERK.hobel(), ['hobel'], 0.4, 0.7],
      schlitten: [FMWERK.schlitten(B.l / 1000), ['schlitten'], 0.4, 0.7],
      spitzen: [FMWERK.spitzen(B.l / 1000), ['spitzen'], 0.3, 0.6],
      tisch: [FMWERK.tisch(), ['tisch', 'matte'], 0.9, 1.3],
      stock: [FMWERK.stock(), ['stock'], 0.2, 0.35],
      auszug: [FMWERK.auszug(0.34, 0.5), ['auszug'], 0.5, 0.7],
    };
  for (const [k, [N, teile, a, b]] of Object.entries(L)) {
    for (const t of teile) assert.ok(punkte(N, t).length > 20, `${k}: ${t}`);
    for (const g of Object.values(N)) assert.ok(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite), k);
    const g = max(...maß(punkte(N, teile[0])).map(q => q[1] - q[0]));
    assert.ok(g > a && g < b, `${k}: ${g}`);
  }
});

test('the cutters: the bearing runs on the side, the round nose goes through the template just as deep as the groove', () => {
  for (const B of BRETTER) {
    const N = FMWERK.fraese(B),
      kehl = maß(punkte(N, 'kehl')),
      fase = punkte(N, 'fase');
    assert.ok(abs(kehl[2][0] + FMWERK.PLATTE + B.rt / 1000) < 1e-6, `${kehl[2][0]}`);
    assert.ok(abs(kehl[0][1] - B.rr / 1000) < 2e-4, `${kehl[0]}`);
    const lager = max(...fase.filter(p => p[2] < -0.0149).map(p => hypot(p[0], p[1])));
    assert.ok(abs(lager - 0.006) < 1e-4, `${lager}`);
    // the base stands level on what is below it, nothing of the body reaches lower
    assert.ok(abs(maß(punkte(N, 'fraese'))[2][0]) < 1e-9);
  }
});

test('the template: its opening is as much larger than the groove as the bush is thick; as a frame it takes the board between four stops', () => {
  for (const B of BRETTER) {
    const P = punkte(FMWERK.schablone(B, true), 'schablone'),
      soll = B.l / 2000 - B.ra / 1000 + FMWERK.HUELSE,
      // (in the corners it is rounded in steps, up to twelve millimetres)
      kante = min(...P.filter(p => p[0] > 0.02 && abs(p[2] - FMWERK.PLATTE) < 1e-6).map(p => p[0]));
    assert.ok(kante > soll - 0.0125 && kante < soll - 0.0105, `${kante} ${soll}`);
    const E = maß(P);
    assert.ok(E[0][1] - B.l / 2000 > 0.06 && E[1][1] - B.b / 2000 > 0.06, 'a rim all round to stand on');
    // the stops hang down beside the board, no lower than its underside
    const unten = P.filter(p => p[2] < -0.01);
    assert.ok(unten.length && unten.every(p => abs(p[0]) > B.l / 2000 - 1e-9 || abs(p[1]) > B.b / 2000 - 1e-9));
    assert.ok(E[2][0] > -B.h / 1000 - 1e-9, `${E[2][0]}`);
    assert.ok(
      !punkte(FMWERK.schablone(B, false), 'schablone').some(p => p[2] < -1e-9),
      'without a frame it is flat below'
    );
  }
});

test('the planer: three lanes on either side, always in the same direction while it cuts, the block is back as it lay', () => {
  for (const [L, t] of [
    [0.8, 0.252],
    [0.8, 0.306],
  ]) {
    let a = null,
      bahnen = new Set(),
      cm = 0;
    for (let i = 0; i <= 2000; i++) {
      const o = { ...FHANDW.hobel(i / 2000, L, t, {}) };
      if (a) {
        assert.ok(hypot(o.x - a.x, o.y - a.y, o.hoch - a.hoch) < 0.03, `${i}: jumps`);
        if (o.an && a.an) assert.ok(o.x < a.x + 1e-9, 'it only cuts forwards');
      }
      if (o.an) {
        cm++;
        assert.ok(abs(abs(o.phi) - 1) < 1e-6, 'the block lies still on its narrow side');
        assert.ok(abs(o.y) + 0.041 < t / 2 + 0.05);
        bahnen.add(`${o.phi > 0} ${o.y.toFixed(3)}`);
      }
      a = o;
    }
    assert.equal(bahnen.size, 6);
    assert.ok(cm > 500 && abs(a.phi) < 1e-9);
  }
});
