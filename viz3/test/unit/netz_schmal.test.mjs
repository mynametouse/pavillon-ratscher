// V63: rows of numbers in a narrower form (src/core/netz_schmal.js) – what comes back is what went in, as near as the eye can tell
import test from 'node:test';
import assert from 'node:assert/strict';
import { NETZSCHMAL as N } from '../../src/core/netz_schmal.js';

const zufall = (n, lo, hi, s = 7) =>
  Float32Array.from({ length: n }, () => lo + (hi - lo) * ((s = (s * 16807) % 2147483647) / 2147483647));
const weit = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
const rund = (rolle, a, k) => {
  const f = N.form(rolle, a, k);
  return [f, f && N.auf(N.packe(a, k, f), k, f, a.length)];
};

test('eine Richtung: drei Bytes, auf weniger als ein halbes Grad genau, die Achsen ganz genau', () => {
  const a = new Float32Array(3000);
  for (let i = 0; i < a.length; i += 3) {
    const u = zufall(3, -1, 1, 11 + i),
      l = Math.hypot(...u);
    a.set([u[0] / l, u[1] / l, u[2] / l], i);
  }
  a.set([0, 0, 1, 0, -1, 0, 1, 0, 0], 0);
  const [f, b] = rund('normal', a, 3);
  assert.equal(f.n, 'richtung');
  assert.equal(N.packe(a, 3, f).byteLength, 4000);
  assert.deepEqual([...b.slice(0, 9)], [0, 0, 1, 0, -1, 0, 1, 0, 0]);
  for (let i = 0; i < a.length; i += 3) {
    const l = Math.hypot(b[i], b[i + 1], b[i + 2]),
      c = (a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2]) / l;
    assert.ok(Math.acos(Math.min(1, c)) * 57.3 < 0.5, `Ecke ${i / 3}`);
  }
});

test('eine Farbe: Bytes bis eins, sonst halbe Zahlen; vier Werte je Ecke tragen mehr als eine Farbe und bleiben', () => {
  const [f, b] = rund('color', zufall(900, 0, 1), 3);
  assert.equal(f.n, 'byte');
  assert.ok(weit(zufall(900, 0, 1), b) <= 0.5 / 255 + 1e-6);
  const [g, c] = rund('color', zufall(900, 0, 3), 3);
  assert.equal(g.n, 'halb4');
  assert.ok(weit(zufall(900, 0, 3), c) < 0.0011);
  assert.equal(N.form('color', zufall(900, 0, 1), 4), null);
  assert.equal(N.form('color', zufall(900, 0, 30), 3), null);
});

test('ein Ort im Bild: genau, solange er im Bild liegt; weit wiederholte Bilder bleiben, wie sie sind', () => {
  for (const [lo, hi, n, g] of [
    [0, 1, 'ort', 1e-5],
    [-1, 1, 'ortpm', 2e-5],
    [-2, 2, 'halb2', 6e-4],
  ]) {
    const a = zufall(800, lo, hi),
      [f, b] = rund('uv', a, 2);
    assert.equal(f.n, n);
    assert.ok(weit(a, b) <= g, `${n}: ${weit(a, b)}`);
  }
  assert.equal(N.form('uv', zufall(800, 0, 9), 2), null);
  assert.equal(N.form('uv1', zufall(800, 0, 1), 2).n, 'ort');
});

test('was es nicht kennt, lässt es in Ruhe', () => {
  assert.equal(N.form('position', zufall(900, 0, 1), 3), null);
  assert.equal(N.form('normal', new Int8Array(900), 3), null);
  assert.equal(N.form('normal', zufall(900, -1.2, 1.2), 3), null);
  assert.equal(N.form('uv', Float32Array.from([0, NaN]), 2), null);
  assert.equal(N.form(undefined, zufall(900, 0, 1), 3), null);
});

test('was nur wartet: halb so groß, auf Bruchteile eines Millimeters genau, Anfang und Ende ganz genau', () => {
  const a = zufall(3000, -6, 11),
    s = N.schlaf(a, 3),
    b = N.wach(s);
  assert.equal(s.p.byteLength, a.byteLength / 2);
  assert.ok(weit(a, b) < 0.00015, String(weit(a, b)));
  assert.equal(Math.max(...b), Math.max(...a));
  assert.equal(Math.min(...b), Math.min(...a));
  // (flat stays flat)
  const p = new Float32Array(300).map((_, i) => (i % 3 === 2 ? 0.25 : i));
  assert.equal(N.schlaf(p, 3), null, 'zu weit auseinander');
  const e = new Float32Array(300).map((_, i) => (i % 3 === 2 ? 0.25 : i / 30));
  assert.ok(N.wach(N.schlaf(e, 3)).every((v, i) => i % 3 !== 2 || v === 0.25));
  assert.equal(N.schlaf(Float32Array.from([1, Infinity, 2]), 3), null);
  // twice asleep is once asleep
  const c = N.wach(N.schlaf(b, 3));
  assert.ok(weit(b, c) < 1e-6);
});
