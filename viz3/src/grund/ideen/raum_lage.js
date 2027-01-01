// ===================== planer: how far away everything in a picture is (RAUMLAGE, pure) =====================
// The depth network (grund/lazy/ideen.js) says for every pixel 1 / distance, up to a scale and a shift nobody knows. Here it is brought to a grid the rest can work on, and the ground
// the things stand on is found in it.
//   RAUMLAGE.lage({ px, b, h, d, N, kante }) → { W, H, C, Z }     px: the picture (RGBA, b × h)      d: the network's answer, N × N      C: its colours 0 … 1      Z: nearness, about 0 … 1
//   RAUMLAGE.boden(L) → { e: [a, c, d], anteil } or null          the ground: nearness = a·x + c·y + d (a plane in the world is one in x, y and 1 / distance, too)
//   RAUMLAGE.hoehen(L, B) → Float32Array                          how high above the ground each point is, in heights of the camera: 1 − ground / point. That needs no measure at all
//   RAUMLAGE.kamera(L) → { f, cx, cy }                            the camera in steps of the grid: how far its eye is from the picture, and where it looks (a piece of a picture has its own, raum_nah.js)
//   RAUMLAGE.keim(n)                                              numbers that look like chance, and are the same every time
export const RAUMLAGE = (() => {
  const { abs, max, min, round, floor, exp } = Math;
  const FELD = 52, // the picture's long side as an angle: between a telephone and a portrait lens
    NAH = 0.35, // what the network's nearness is usually short of
    kamera = ({ W, H, kam }) => kam || { f: (0.5 * max(W, H)) / Math.tan((FELD * Math.PI) / 360), cx: W / 2 - 0.5, cy: H / 2 - 0.5 }; // prettier-ignore
  const keim = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  function lage({ px, b, h, d, N, kante = 320 }) {
    const f = min(1, kante / max(b, h)),
      W = max(8, round(b * f)),
      H = max(8, round(h * f)),
      C = new Float32Array(W * H * 3),
      Z = new Float32Array(W * H),
      n = new Float32Array(W * H);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++) {
        const i = min(H - 1, ((y * H) / h) | 0) * W + min(W - 1, ((x * W) / b) | 0),
          p = (y * b + x) * 4;
        for (let k = 0; k < 3; k++) C[i * 3 + k] += px[p + k];
        n[i]++;
      }
    for (let i = 0; i < n.length; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] /= 255 * (n[i] || 1);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = min(N - 1.001, max(0, ((x + 0.5) / W) * N - 0.5)),
          v = min(N - 1.001, max(0, ((y + 0.5) / H) * N - 0.5)),
          X = u | 0,
          Y = v | 0,
          q = u - X,
          r = v - Y,
          o = Y * N + X;
        Z[y * W + x] = (d[o] * (1 - q) + d[o + 1] * q) * (1 - r) + (d[o + N] * (1 - q) + d[o + N + 1] * q) * r;
      }
    const S = Float32Array.from(Z).sort(),
      hi = S[(S.length * 0.98) | 0] || 1;
    for (let i = 0; i < Z.length; i++) Z[i] = max(1e-3, Z[i] / hi);
    return { W, H, C, Z: scharf(Z, C, W, H) };
  }
  // the network runs softly over edges; the picture's colours say where they are (a median among the neighbours of the same colour, only where the depth jumps)
  function scharf(Z, C, W, H, runden = 3) {
    const r = 2,
      O = [];
    for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) O.push([u, v, exp(-(u * u + v * v) / 6)]);
    const w = new Float32Array(O.length),
      t = new Float32Array(O.length),
      o = O.map((_, i) => i);
    let A = Z;
    for (let k = 0; k < runden; k++) {
      const B = Float32Array.from(A);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          let lo = 1e9,
            hi = 0,
            s = 0;
          for (let j = 0; j < O.length; j++) {
            const q = min(H - 1, max(0, y + O[j][1])) * W + min(W - 1, max(0, x + O[j][0]));
            t[j] = A[q];
            lo = min(lo, t[j]);
            hi = max(hi, t[j]);
            w[j] = q;
          }
          if (hi < lo * 1.03) continue;
          for (let j = 0; j < O.length; j++) {
            const q = w[j] * 3,
              c = (C[q] - C[i * 3]) ** 2 + (C[q + 1] - C[i * 3 + 1]) ** 2 + (C[q + 2] - C[i * 3 + 2]) ** 2;
            s += w[j] = exp(-c / 0.012) * O[j][2];
          }
          o.sort((p, q) => t[p] - t[q]);
          let a = 0;
          for (const j of o)
            if ((a += w[j]) >= s / 2) {
              B[i] = t[j];
              break;
            }
        }
      A = B;
    }
    return A;
  }
  // ---------------- the ground ----------------
  // three points of the lower half make a plane; the one most others lie on, and hardly any below, is it
  function boden(L, zufall = keim(7)) {
    const { W, H, Z } = L,
      { f, cx, cy } = kamera(L),
      y0 = floor(H * 0.45),
      P = [];
    for (let i = 0; i < 1400; i++) {
      const x = floor(zufall() * W),
        y = y0 + floor(zufall() * (H - y0));
      P.push([x, y, Z[y * W + x]]);
    }
    const eins = () => P[floor(zufall() * P.length)],
      // (a fence behind a bench is a plane, too: for that to be the ground one would have to look down on it steeply)
      steil = ([a, c, e]) => a * cx + c * cy + e + NAH > 1.5 * c * f;
    let best = null,
      top = 0;
    for (let t = 0; t < 700; t++) {
      const p = eins(),
        q = eins(),
        r = eins(),
        [ux, uy, uz] = q.map((v, k) => v - p[k]),
        [vx, vy, vz] = r.map((v, k) => v - p[k]),
        D = ux * vy - uy * vx;
      if (abs(D) < 40) continue;
      const a = (uz * vy - uy * vz) / D,
        c = (ux * vz - uz * vx) / D,
        e = p[2] - a * p[0] - c * p[1];
      // (nearer further down, and hardly tilted sideways)
      if (c * H < 0.25 || abs(a) > c * 0.5) continue;
      if (steil([a, c, e])) continue;
      let s = 0;
      for (const [x, y, z] of P) {
        const g = a * x + c * y + e;
        if (g <= 0.02)
          s -= 0.08; // (beyond its horizon nothing is known of it: the nearness is short of a constant)
        else {
          const k = 1 - g / z;
          s += abs(k) < 0.035 ? 1 : k < -0.06 ? -0.8 : 0;
        }
      }
      if (s > top) [top, best] = [s, [a, c, e]];
    }
    if (!best || top < P.length * 0.08) return null;
    // once more through all that lie on it
    for (let r = 0; r < 3; r++) {
      const M = [0, 0, 0].map(() => [0, 0, 0]),
        R = [0, 0, 0];
      for (let y = y0; y < H; y += 2)
        for (let x = 0; x < W; x += 2) {
          const z = Z[y * W + x],
            g = best[0] * x + best[1] * y + best[2];
          if (g <= 0.02 || abs(1 - g / z) > 0.03) continue;
          const v = [x, y, 1];
          for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) M[i][j] += v[i] * v[j];
            R[i] += v[i] * z;
          }
        }
      best = loese(M, R) || best;
    }
    return steil(best) ? null : { e: best, anteil: top / P.length };
  }
  // three equations with three unknowns (Gauss)
  function loese(M, R) {
    const A = M.map((r, i) => [...r, R[i]]);
    for (let i = 0; i < 3; i++) {
      let p = i;
      for (let k = i + 1; k < 3; k++) if (abs(A[k][i]) > abs(A[p][i])) p = k;
      if (abs(A[p][i]) < 1e-9) return null;
      [A[i], A[p]] = [A[p], A[i]];
      for (let k = 0; k < 3; k++) {
        if (k === i) continue;
        const f = A[k][i] / A[i][i];
        for (let j = i; j < 4; j++) A[k][j] -= f * A[i][j];
      }
    }
    return [0, 1, 2].map(i => A[i][3] / A[i][i]);
  }
  function hoehen({ W, H, Z }, B) {
    const E = new Float32Array(W * H).fill(1);
    if (B)
      for (let i = 0; i < E.length; i++) {
        const g = B.e[0] * (i % W) + B.e[1] * ((i / W) | 0) + B.e[2];
        E[i] = g <= 0 ? 2 : max(-1, 1 - g / Z[i]);
      }
    return E;
  }
  return { lage, boden, hoehen, kamera, loese, keim, FELD, NAH };
})();
