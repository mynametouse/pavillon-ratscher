// Unit tests of the rank computation (gplan/gp_ranke.js) without a browser: the shape of the main shoot, the arms,
// the side shoots, the leaves, determinism, and the laptop limits (450 points, 220 leaves).
// Plants: Tafeltraube (h 3.5, w 4), Kiwibeere (h 5, w 4.5), narrow (schmale) Weinrebe (h 3.5, w 1.5).
// Run: node --test (tools/check.sh does it)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GPRANKE as R } from '../../src/gplan/gp_ranke.js';

const WEIN = { h: 3.5, w: 4, seed: 'Wein', f: 1, laub: 1 };
const KIWI = { h: 5, w: 4.5, seed: 'Kiwibeere', f: 1, laub: 1 };
const REBE = { h: 3.5, w: 1.5, seed: 'Weinrebe', f: 1, laub: 1 };
const PFLANZEN = [WEIN, KIWI, REBE];
const alle = r => r.trieb.flat().concat(r.blatt.map(b => [b[0], b[1], b[2]]));
const top = (P, laub, f) => Math.max(...alle(R.form({ ...P, laub, f })).map(p => p[2]));

test('same input gives the same shape; a different seed gives a different one', () => {
  assert.deepEqual(R.form(WEIN), R.form({ ...WEIN }));
  assert.notDeepEqual(R.form(WEIN), R.form({ ...WEIN, seed: 'Wein 2' }));
  assert.notDeepEqual(R.form(WEIN), R.form({ ...WEIN, seed: 42 }));
});

test('interface: trieb is a list of [x,y,z] polylines, blatt is [x,y,z,gr,dreh]', () => {
  const r = R.form(WEIN);
  assert.ok(r.trieb.length >= 1);
  for (const t of r.trieb) assert.ok(t.length >= 2);
  for (const p of r.trieb.flat()) assert.ok(Array.isArray(p) && p.length === 3);
  for (const b of r.blatt) assert.ok(Array.isArray(b) && b.length === 5);
});

test('all points stay inside the plant bounds (x ±0,5·w, y ±0,12·w, z 0..h)', () => {
  for (const P of PFLANZEN) {
    for (const [x, y, z] of alle(R.form(P))) {
      assert.ok(Math.abs(x) <= 0.5 * P.w + 1e-9, 'x=' + x);
      assert.ok(Math.abs(y) <= 0.12 * P.w + 1e-9, 'y=' + y);
      assert.ok(z >= 0 && z <= P.h + 1e-9, 'z=' + z);
    }
  }
});

test('growth stage: at f 1 the top is above 0,8·h, at f 0,2 it stays below 0,4·h', () => {
  for (const P of PFLANZEN) {
    assert.ok(top(P, 1, 1) > 0.8 * P.h, 'f=1 top ' + top(P, 1, 1));
    assert.ok(top(P, 0.3, 0.2) < 0.4 * P.h, 'f=0,2 top ' + top(P, 0.3, 0.2));
  }
});

test('young plant (f 0,2) is one short shoot; a mature plant has 3–7 side shoots', () => {
  for (const P of PFLANZEN) {
    assert.equal(R.form({ ...P, f: 0.2 }).trieb.length, 1, 'jung');
    const s = R.form({ ...P, f: 1 }).trieb.length - 3;
    assert.ok(s >= 3 && s <= 7, 's=' + s);
  }
  // a mature plant with exactly 7 side shoots (top of the 3–7 range) must also pass
  const r7 = R.form({ h: 3.5, w: 4, seed: 42, f: 1, laub: 0 });
  const s7 = r7.trieb.length - 3;
  assert.ok(s7 >= 3 && s7 <= 7, 's=' + s7);
});

test('leaves: none at laub 0; more at laub 1 than at laub 0,3; size 0,08–0,16 m, dreh in radians', () => {
  for (const P of PFLANZEN) {
    assert.equal(R.form({ ...P, laub: 0 }).blatt.length, 0, 'laub 0');
    const n1 = R.form({ ...P, laub: 1 }).blatt.length,
      n3 = R.form({ ...P, laub: 0.3 }).blatt.length;
    assert.ok(n1 > n3, n1 + ' > ' + n3);
    for (const b of R.form({ ...P, laub: 1 }).blatt) {
      assert.ok(b[3] >= 0.08 && b[3] <= 0.16 + 1e-9, 'gr=' + b[3]);
      assert.ok(b[4] >= 0 && b[4] <= 2 * Math.PI + 1e-9, 'dreh=' + b[4]);
    }
  }
});

test('laptop limits: at most 450 points in all shoots and 220 leaves', () => {
  for (const P of PFLANZEN) {
    for (const laub of [0, 1]) {
      const r = R.form({ ...P, laub });
      const n = r.trieb.reduce((a, t) => a + t.length, 0);
      assert.ok(n <= 450, 'punkte=' + n);
      assert.ok(r.blatt.length <= 220, 'blaetter=' + r.blatt.length);
    }
  }
});

test('no NaN anywhere', () => {
  for (const P of PFLANZEN) {
    const r = R.form(P);
    for (const p of r.trieb.flat()) assert.ok(p.every(Number.isFinite), p.join());
    for (const b of r.blatt) assert.ok(b.every(Number.isFinite), b.join());
  }
});
