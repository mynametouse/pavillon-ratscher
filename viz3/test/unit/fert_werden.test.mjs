// V30: the board made by hand (viz3/src/fert/fert_werden.js): before the tool the old edge, behind it the new one, at the end the board of the design
import test from 'node:test';
import assert from 'node:assert/strict';
import { FWERDEN } from '../../src/fert/fert_werden.js';
import { FFORM } from '../../src/fert/fert_form.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FBLOCK } from '../../src/fert/fert_block.js';
const FERTIG = { raus: [0, 0, 0, 0], saum: [1, 1, 1, 1], bevel: [1, 1, 1, 1], fase: 1, rille: 1 };
const maß = W => {
  const a = [9, 9, 9],
    b = [-9, -9, -9];
  for (let i = 0; i < W.pos.length; i++) {
    a[i % 3] = Math.min(a[i % 3], W.pos[i]);
    b[i % 3] = Math.max(b[i % 3], W.pos[i]);
  }
  return [b[0] - a[0], b[2] - a[2], b[1] - a[1]].map(v => v * 1000);
};
// the volume under all triangles, mm³
const volumen = W => {
  let v = 0;
  const p = i => [W.pos[3 * i], W.pos[3 * i + 1], W.pos[3 * i + 2]];
  for (let i = 0; i < W.idx.length; i += 3) {
    const [a, b, c] = [p(W.idx[i]), p(W.idx[i + 1]), p(W.idx[i + 2])];
    v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; // prettier-ignore
  }
  return v * 1e9;
};
const BRETTER = [
  ...FBLOCK.GROESSEN,
  { l: 498, b: 300, h: 35, unten: 'rund' },
  { l: 300, b: 200, h: 28, rille: false },
  { ecke: 24, kante: 'rund' },
].map(g => FBRETT.ok(g));

test('finished it is the board of the design, its triangles look outwards', () => {
  for (const B of BRETTER) {
    const W = FWERDEN.neu(B),
      F = FFORM.netz(B);
    const m = maß(W);
    for (const [i, v] of [B.l, B.b, B.h].entries()) assert.ok(Math.abs(m[i] - v) < 0.02, `${v}: ${m[i]}`);
    assert.ok(W.pos.every(Number.isFinite) && W.nor.every(Number.isFinite) && W.uv.every(v => v >= -0.02 && v <= 1.02));
    assert.ok(Math.max(...W.idx) < W.pos.length / 3);
    const a = volumen(W),
      b = volumen(F);
    assert.ok(a > 0 && Math.abs(a / b - 1) < 0.004, `${a} ${b}`);
    for (let i = 0; i < W.nor.length; i += 3)
      assert.ok(Math.abs(Math.hypot(W.nor[i], W.nor[i + 1], W.nor[i + 2]) - 1) < 1e-4);
  }
});

test('as a blank it is a plain block, larger all round; every tool only takes away', () => {
  for (const B of BRETTER) {
    const W = FWERDEN.neu(B),
      R = FBRETT.roh(B),
      raus = [(R.b - B.b) / 2, (R.l - B.l) / 2, (R.b - B.b) / 2, (R.l - B.l) / 2],
      S = { dick: R.h, raus, saum: [0, 0, 0, 0], bevel: [0, 0, 0, 0], fase: 0, rille: 0 };
    W.setz(S);
    const m = maß(W);
    for (const [i, v] of [R.l, R.b, R.h].entries()) assert.ok(Math.abs(m[i] - v) < 0.05, `blank ${v}: ${m[i]}`);
    let v = volumen(W);
    assert.ok(Math.abs(v / (R.l * R.b * R.h) - 1) < 0.012, `${v} ${R.l * R.b * R.h}`);
    const weiter = q => {
      Object.assign(S, q);
      W.setz(S);
      const n = volumen(W);
      assert.ok(n <= v + 1 && W.pos.every(Number.isFinite), JSON.stringify([q, v, n]));
      v = n;
    };
    for (let j = 0; j < 4; j++)
      for (const u of [0.3, 0.7, 1]) weiter({ saum: S.saum.map((q, i) => (i === j ? u : q)) });
    for (const d of [R.h - 1, B.h]) weiter({ dick: d });
    for (const u of [0.1, 0.35, 0.6, 1]) weiter({ fase: u });
    for (const u of [0.1, 0.35, 0.6, 1]) weiter({ rille: u });
    for (let j = 0; j < 4; j++) for (const u of [0.4, 1]) weiter({ bevel: S.bevel.map((q, i) => (i === j ? u : q)) });
    assert.ok(Math.abs(v / volumen(FFORM.netz(B)) - 1) < 0.004);
    assert.equal(W.setz(Object.assign({}, FERTIG, { dick: B.h, raus })), false, 'nothing changed, nothing written');
  }
});

test('the cutter is where the new edge ends: along the outline, the groove on its middle line, once round without a jump', () => {
  for (const B of BRETTER) {
    const W = FWERDEN.neu(B);
    for (const art of ['fase', ...(B.rille ? ['rille'] : [])]) {
      const d = art === 'rille' ? B.ra : 0;
      let vor = W.ort(art, 0);
      const p0 = vor;
      for (let i = 1; i <= 400; i++) {
        const p = W.ort(art, i / 400);
        assert.ok(Math.hypot(p[0] - vor[0], p[1] - vor[1]) < 8, `${art} jumps at ${i}`);
        assert.ok(Math.abs(p[0]) <= B.l / 2 - d + 1e-6 && Math.abs(p[1]) <= B.b / 2 - d + 1e-6);
        // on one of the four sides, or round a corner
        const zu = Math.min(B.l / 2 - d - Math.abs(p[0]), B.b / 2 - d - Math.abs(p[1]));
        assert.ok(zu < 30, `${art} leaves the edge: ${zu}`);
        vor = p;
      }
      assert.ok(Math.hypot(p0[0] - vor[0], p0[1] - vor[1]) < 2, 'it comes round');
    }
    // against the clock outside, with it in the groove
    const dreh = art => {
      let s = 0;
      for (let i = 0; i < 40; i++) {
        const a = W.ort(art, i / 40),
          b = W.ort(art, (i + 1) / 40);
        s += a[0] * b[1] - a[1] * b[0];
      }
      return s;
    };
    assert.ok(dreh('fase') > 0 && (!B.rille || dreh('rille') < 0));
  }
});
