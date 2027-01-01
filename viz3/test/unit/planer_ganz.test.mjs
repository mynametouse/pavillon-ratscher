// The whole thing under a tap (grund/ideen/id_ganz.js): with scissors and an eye of our own, so that every step can be followed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDGANZ } from '../../src/grund/ideen/id_ganz.js';

// a picture 400 × 300: a pavilion (a roof on four posts) before a hedge. The scissors take what lies together under a point, or what fills a box best
const W = 400,
  H = 300,
  [B, T] = IDGANZ.gitter(W, H),
  DACH = [0.3, 0.2, 0.7, 0.4],
  PAVILLON = [0.3, 0.2, 0.7, 0.9],
  HECKE = [0, 0.1, 1, 0.95],
  flaeche = ([x0, y0, x1, y1], gut) => {
    const p = new Float32Array(B * T).fill(0.02);
    for (let y = 0; y < T; y++) for (let x = 0; x < B; x++) if ((x + 0.5) / B > x0 && (x + 0.5) / B < x1 && (y + 0.5) / T > y0 && (y + 0.5) / T < y1) p[y * B + x] = 0.98; // prettier-ignore
    return { p, b: B, h: T, gut };
  },
  deckt = (a, b) => {
    const s = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); // prettier-ignore
    return s / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - s);
  };
function buehne() {
  const Z = { schnitte: 0, blicke: 0 };
  return {
    Z,
    schneide: async ({ punkte, kasten }) => {
      Z.schnitte++;
      if (!kasten) return [flaeche([0.45, 0.2, 0.55, 0.3], 0.5), flaeche(DACH, 0.9), flaeche(HECKE, 0.4)];
      const best = [DACH, PAVILLON, HECKE].reduce((a, b) => (deckt(b, kasten) > deckt(a, kasten) ? b : a));
      assert.ok(punkte.length < 2);
      return [flaeche(DACH, 0.1), flaeche(best, 0.95), flaeche(HECKE, 0.2)];
    },
    // the eye: its first number says how much of the pavilion it sees; with the whole hedge round it it sees none
    blicke: async L => {
      Z.blicke += L.length;
      return L.map(o =>
        Float32Array.from({ length: 768 }, (_, i) => (i || !o || o.teil > 0.5 ? 0 : deckt(o.k, PAVILLON)))
      );
    },
  };
}
// a head that listens to that number only
const KOPF = (() => {
  const W = new Int8Array((2 * 768 + 23) * 2);
  W[0] = 100;
  return {
    n: 2,
    mal: 1,
    mu: Array(23).fill(0),
    sd: Array(23).fill(1),
    f: [0.1, 0.1],
    b: [0, 0],
    aus: [1, 1],
    dazu: -5,
    W,
  };
})();

test('a tap on the roof finds the whole pavilion: its box grows down to the feet of the posts', async () => {
  const S = buehne(),
    spur = [],
    [u] = await IDGANZ.finde({ ...S, kopf: KOPF, tipp: [0.5, 0.25], w: W, h: H, spur });
  assert.ok(deckt(u.k, PAVILLON) > 0.95, u.k.join());
  assert.match(u.wie, /^\d/);
  assert.ok(u.s > 4.5 && u.teil > 0.25 && u.teil < 0.31, `${u.s} ${u.teil}`);
  assert.ok(S.Z.schnitte < 32 && S.Z.blicke < 12, JSON.stringify(S.Z));
  // (the same outline is looked at once only)
  assert.equal(new Set(spur.map(o => o.k.join())).size, spur.length);
  for (let i = 1; i < spur.length; i++) assert.ok(spur[i].s <= spur[i - 1].s);
});
test('nothing under the point that could be cut out: no outline', async () => {
  const leer = async () => [1, 2, 3].map(() => ({ p: new Float32Array(B * T).fill(0.1), b: B, h: T, gut: 0.1 }));
  assert.deepEqual(await IDGANZ.finde({ ...buehne(), schneide: leer, kopf: KOPF, tipp: [0.5, 0.5], w: W, h: H }), []);
});
test('the box of an outline leaves out a few specks far away', () => {
  const u = flaeche(PAVILLON, 1);
  u.p[2] = 0.9;
  const k = IDGANZ.kasten(u, W, H);
  PAVILLON.forEach((v, i) => assert.ok(Math.abs(k[i] - v) < 0.011, `${k}`));
  assert.equal(IDGANZ.kasten({ ...u, p: new Float32Array(B * T) }, W, H), null);
});
test('the sharp second look keeps what the chosen outline is sure of: the cushions of a bench, and not the post beside it', () => {
  // chosen: a field of 20 × 10 in 40 × 30. Sharp, eight times as fine: its edge a little further out, a hole in the middle, a post far to the right, a gap the chosen one is not sure of
  const [b, h] = [40, 30],
    p = new Float32Array(b * h);
  for (let y = 10; y < 20; y++) for (let x = 10; x < 30; x++) p[y * b + x] = x > 23 && x < 28 ? 0.6 : 0.97;
  const [B, H] = [320, 240],
    m = new Uint8Array(B * H),
    setz = (x0, y0, x1, y1, v) => {
      for (let y = y0; y < y1; y++) m.fill(v, y * B + x0, y * B + x1);
    };
  setz(76, 76, 244, 164, 255);
  setz(104, 104, 160, 136, 20);
  setz(200, 104, 216, 136, 20);
  setz(280, 40, 300, 200, 255);
  const M = IDGANZ.halte({ b: B, h: H, m }, { p, b, h }),
    wo = (x, y) => M[y * B + x];
  assert.equal(wo(130, 120), 255, 'the cushion is back');
  assert.equal(wo(208, 120), 20, 'where the chosen one is not sure the sharp one is asked');
  assert.equal(wo(290, 120), 0, 'the post beside it is gone');
  assert.deepEqual([wo(77, 120), wo(75, 120), wo(120, 77), wo(120, 75)], [255, 0, 255, 0], 'the edge is the sharp one');
  assert.equal(m[120 * B + 130], 20, 'what was given stays as it was');
});

test('a piece alone on plain ground: in the middle, as large as it goes, nothing of what was round it', () => {
  const N = 64,
    Q = IDGANZ.platz(PAVILLON, W, H, N),
    A = new Float32Array(3 * N * N).fill(1);
  // (160 × 210 pixels and a little round it)
  assert.ok(Q.h > 55 && Q.h < 60 && Q.b < Q.h && Math.abs(2 * Q.x + Q.b - N) < 2 && Math.abs(2 * Q.y + Q.h - N) < 2, JSON.stringify(Q)); // prettier-ignore
  IDGANZ.ruhig(A, 0, N, flaeche(PAVILLON, 1), Q, W, H);
  const g = 217 / 127.5 - 1;
  assert.ok(Math.abs(A[0] - g) < 1e-6 && Math.abs(A[3 * N * N - 1] - (214 / 127.5 - 1)) < 1e-6);
  assert.equal(A[32 * N + 32], 1);
  assert.ok(Math.abs(A[32 * N + 5] - g) < 1e-6);
});
test('the head comes out of its file as it went in', () => {
  const { W: w, ...K } = KOPF,
    kopf = new TextEncoder().encode(JSON.stringify(K)),
    F = new Uint8Array(4 + kopf.length + w.length);
  new DataView(F.buffer).setUint32(0, kopf.length, true);
  F.set(kopf, 4);
  F.set(new Uint8Array(w.buffer), 4 + kopf.length);
  const L = IDGANZ.lies(F),
    e = new Float32Array(768).fill(0.02),
    u = { gut: 0.9, teil: 0.2, fest: 0.9, k: PAVILLON, drin: 1 };
  assert.equal(L.W.length, w.length);
  assert.equal(IDGANZ.wert(L, u, e, e, [0.5, 0.5], W / H), IDGANZ.wert(KOPF, u, e, e, [0.5, 0.5], W / H));
});
