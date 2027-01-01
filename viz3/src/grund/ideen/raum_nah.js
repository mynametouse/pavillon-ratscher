// ===================== planer: a second, closer look at the thing (RAUMNAH, pure) =====================
// The depth network sees the whole picture on 518 × 518 points: a chair that fills a third of it has 170 of them. Once its outline is known, the piece round it is looked at again by itself,
// by the depth and by the scissors, and everything is worked out anew on that piece: three times as fine. What only the whole picture shows – the ground, how the camera was held – comes along.
//   RAUMNAH.kasten(L, R, b, h) → { nah, px: [x0, y0, x1, y1] }     the piece of the picture (b × h) round the outline R; nah: is it worth it
//   RAUMNAH.nah({ L, B, R, b, h }, kasten, { px, d, N, schere, punkte }) → { L, B, E, R, px, b, h, punkte, passt } as the first look gave them (raum_lage.js, raum_umriss.js), for the piece; or null
//     px: the piece (RGBA)      d: its depth, N × N      schere: its mask { b, h, m }      punkte: the taps in the whole picture      passt: [scale, shift, how well the two depths agree]
import { RAUMLAGE } from './raum_lage.js';
import { RAUMUMRISS } from './raum_umriss.js';
export const RAUMNAH = (() => {
  const { abs, max, min, round, floor, ceil } = Math;
  function kasten({ W, H }, R, b, h) {
    let x0 = W,
      x1 = -1,
      y0 = H,
      y1 = -1;
    for (let i = 0; i < R.length; i++)
      if (R[i]) {
        const x = i % W,
          y = (i / W) | 0;
        x0 = min(x0, x);
        x1 = max(x1, x);
        y0 = min(y0, y);
        y1 = max(y1, y);
      }
    if (x1 < 0) return { nah: false, px: [0, 0, b, h] };
    // (some of what is around it: the ground it stands on, what it stands out from; and no narrow strip, the network sees everything square)
    const w = x1 - x0 + 1,
      t = y1 - y0 + 1,
      rand = 0.13 * max(w, t) + 2,
      dx = max(rand, (0.62 * (t + 2 * rand) - w) / 2),
      dy = max(rand, (0.62 * (w + 2 * rand) - t) / 2),
      px = [
        max(0, floor(((x0 - dx) * b) / W)),
        max(0, floor(((y0 - dy) * h) / H)),
        min(b, ceil(((x1 + 1 + dx) * b) / W)),
        min(h, ceil(((y1 + 1 + dy) * h) / H)),
      ];
    return { nah: max((px[2] - px[0]) / b, (px[3] - px[1]) / h) < 0.86, px };
  }
  // nearness of the piece = scale · nearness of the whole + shift: found over the thing and the ground near it, what does not fit counting less and less
  function passe(Z, Y, G) {
    let a = 1,
      b = 0,
      s = Infinity;
    for (let r = 0; r < 8; r++) {
      let g = 0,
        x = 0,
        y = 0,
        xx = 0,
        xy = 0;
      for (let i = 0; i < Z.length; i++) {
        if (!G[i]) continue;
        const e = a * Z[i] + b - Y[i],
          w = s < Infinity ? G[i] / (1 + (e / s) ** 2) : G[i];
        g += w;
        x += w * Z[i];
        y += w * Y[i];
        xx += w * Z[i] * Z[i];
        xy += w * Z[i] * Y[i];
      }
      const D = xx / g - (x / g) ** 2;
      if (!(D > 1e-9)) return null;
      a = (xy / g - (x * y) / g / g) / D;
      b = y / g - (a * x) / g;
      const E = [];
      for (let i = 0; i < Z.length; i += 3) if (G[i]) E.push(abs(a * Z[i] + b - Y[i]));
      E.sort((p, q) => p - q);
      s = max(0.004, 1.5 * E[E.length >> 1]);
    }
    return a > 0 ? [a, b, s] : null;
  }
  function nah({ L, B, R, b, h }, { px: K }, { px, d, N, schere, punkte }) {
    const [x0, y0, x1, y1] = K,
      bn = x1 - x0,
      hn = y1 - y0,
      P = RAUMLAGE.lage({ px, b: bn, h: hn, d, N }),
      { W, H } = P,
      n = W * H,
      // from the piece's grid to the whole picture's
      fx = ((bn / b) * L.W) / W,
      fy = ((hn / h) * L.H) / H,
      ox = (x0 / b) * L.W + 0.5 * fx - 0.5,
      oy = (y0 / h) * L.H + 0.5 * fy - 0.5,
      Y = new Float32Array(n),
      G = new Float32Array(n),
      R1 = new Uint8Array(n);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const u = min(L.W - 1.001, max(0, ox + x * fx)),
          v = min(L.H - 1.001, max(0, oy + y * fy)),
          X = u | 0,
          V = v | 0,
          q = u - X,
          r = v - V,
          o = V * L.W + X,
          i = y * W + x;
        Y[i] = (L.Z[o] * (1 - q) + L.Z[o + 1] * q) * (1 - r) + (L.Z[o + L.W] * (1 - q) + L.Z[o + L.W + 1] * q) * r;
        const da = R[round(v) * L.W + round(u)];
        R1[i] = da;
        G[i] = da ? 1 : B && abs(1 - (B.e[0] * u + B.e[1] * v + B.e[2]) / Y[i]) < 0.03 ? 0.5 : 0.04;
      }
    const passt = passe(P.Z, Y, G);
    if (!passt) return null;
    for (let i = 0; i < n; i++) P.Z[i] = max(1e-3, passt[0] * P.Z[i] + passt[1]);
    P.kam = {
      f: RAUMLAGE.kamera(L).f / fx,
      cx: (RAUMLAGE.kamera(L).cx - ox) / fx,
      cy: (RAUMLAGE.kamera(L).cy - oy) / fy,
    };
    const Bn = B && { ...B, e: [B.e[0] * fx, B.e[1] * fy, B.e[2] + B.e[0] * ox + B.e[1] * oy] },
      E = RAUMLAGE.hoehen(P, Bn),
      taps = punkte.map(([u, v]) => [(u * b - x0) / bn, (v * h - y0) / hn]),
      q = RAUMUMRISS.finde(P, E, Bn, taps, schere, R1);
    return q && { L: P, B: Bn, E, R: q.R, R1, px, b: bn, h: hn, punkte: taps, passt };
  }
  return { kasten, nah };
})();
