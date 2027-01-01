// What a rebuilt thing looks like, for the evaluation (bibliothek.js): a small picture of its plan, without the planner's stage and without a graphics card. The plan becomes triangles as in
// the planner (src/grund/ideen/bau_form.js, pure), and each is laid down point by point; the nearest wins.
//   dingbild(plan as text, { turn, tilt }, b, h) → { b, h, px: RGBA } or null      seen from where its photograph was taken, clear around it
import { BAUFORM } from '../../src/grund/ideen/bau_form.js';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function dingbild(text, { turn = 25, tilt = 12 } = {}, b = 220, h = 165) {
  const { plan } = BAUPLAN.lies(text), K = plan && BAUFORM.baue(plan, { ziel: 6000 });
  if (!K || !K.dreiecke) return null;
  // (twice as large, and halved at the end: no stairs at its edges)
  const [B, H, t, n] = [b * 2, h * 2, (turn * Math.PI) / 180, (tilt * Math.PI) / 180],
    rechts = [Math.cos(t), 0, -Math.sin(t)], her = [Math.sin(t) * Math.cos(n), Math.sin(n), Math.cos(t) * Math.cos(n)], auf = [-Math.sin(t) * Math.sin(n), Math.cos(n), -Math.cos(t) * Math.sin(n)],
    licht = [0, 1, 2].map(i => -0.42 * rechts[i] + 0.72 * auf[i] + 0.55 * her[i]);
  const R = [Infinity, Infinity, -Infinity, -Infinity],
    L = K.L.map(q => {
      const P = new Float32Array(q.pos.length);
      for (let i = 0; i < P.length; i += 3) {
        const p = [q.pos[i], q.pos[i + 1], q.pos[i + 2]], x = mal(p, rechts), y = mal(p, auf);
        P.set([x, y, mal(p, her)], i);
        R[0] = Math.min(R[0], x); R[1] = Math.min(R[1], y); R[2] = Math.max(R[2], x); R[3] = Math.max(R[3], y);
      }
      const m = plan.mats[q.mat];
      return { ...q, P, klar: !!m && /glass|water/.test(m.kind), farbe: m && [0, 2, 4].map(i => parseInt(m.color.slice(i, i + 2), 16)) };
    }).sort((p, q) => p.klar - q.klar),
    f = 0.92 * Math.min(B / (R[2] - R[0] || 1), H / (R[3] - R[1] || 1)), [mx, my] = [(R[0] + R[2]) / 2, (R[1] + R[3]) / 2],
    tief = new Float32Array(B * H).fill(-Infinity), gross = new Float32Array(B * H * 4);
  for (const { P, nor, far, idx, farbe, klar } of L)
    for (let i = 0; i < idx.length; i += 3) {
      const E = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3],
        [x0, x1, x2] = E.map(e => B / 2 + (P[e] - mx) * f), [y0, y1, y2] = E.map(e => H / 2 - (P[e + 1] - my) * f),
        A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(A) < 1e-6) continue;
      const um = k => (far[E[0] + k] + far[E[1] + k] + far[E[2] + k]) / 3, N = [0, 1, 2].map(k => nor[E[0] + k] + nor[E[1] + k] + nor[E[2] + k]),
        hell = 0.5 + 0.62 * Math.max(0, mal(N, licht) / (Math.hypot(...N) || 1)),
        C = [0, 1, 2].map(k => Math.min(255, hell * Math.max(0, um(k)) ** 0.4545 * (farbe ? farbe[k] : 255)));
      for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2))); y <= Math.min(H - 1, Math.max(y0, y1, y2)); y++)
        for (let x = Math.max(0, Math.floor(Math.min(x0, x1, x2))); x <= Math.min(B - 1, Math.max(x0, x1, x2)); x++) {
          const u = ((x1 - x - 0.5) * (y2 - y - 0.5) - (x2 - x - 0.5) * (y1 - y - 0.5)) / A, v = ((x2 - x - 0.5) * (y0 - y - 0.5) - (x0 - x - 0.5) * (y2 - y - 0.5)) / A;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = u * P[E[0] + 2] + v * P[E[1] + 2] + (1 - u - v) * P[E[2] + 2], o = y * B + x;
          if (z <= tief[o] + 3e-4) continue; // (two that lie in one plane: the first one has it, all over)
          if (!klar) tief[o] = z;
          const a = klar ? 0.4 : 1, q = o * 4;
          for (let k = 0; k < 3; k++) gross[q + k] = gross[q + k] * (1 - a) + C[k] * a;
          gross[q + 3] = gross[q + 3] * (1 - a) + a;
        }
    }
  const px = new Uint8ClampedArray(b * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < b; x++) {
      const V = [0, 1, B, B + 1].map(d => (y * 2 * B + x * 2 + d) * 4), a = V.reduce((s, q) => s + gross[q + 3], 0);
      for (let k = 0; k < 3; k++) px[(y * b + x) * 4 + k] = a ? V.reduce((s, q) => s + gross[q + k], 0) / a : 0;
      px[(y * b + x) * 4 + 3] = (a / 4) * 255;
    }
  return { b, h, px };
}
