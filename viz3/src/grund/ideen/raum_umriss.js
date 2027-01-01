// ===================== planer: the thing under a finger, its whole outline (RAUMUMRISS, pure) =====================
// The scissors (grund/lazy/ideen.js op 'tipp') find what looks like one thing, and lose the thin parts: the legs of a bench, the posts of a pergola. The depth (raum_lage.js) knows those,
// and does not know where a shed ends and the hedge touching it begins. Here both have their say together with the colours, in one cheapest cut (raum_schnitt.js).
//   RAUMUMRISS.finde(L, E, B, taps, mask) → { R: Uint8Array W × H, 1 = the thing, m: the mask on this grid } or null: only ground there
//     L, B: RAUMLAGE.lage, .boden      E: RAUMLAGE.hoehen(L, B)      taps: [[x, y] …] (0 … 1)      mask: { b, h, m: bytes } of the scissors
import { RAUMSCHNITT } from './raum_schnitt.js';
export const RAUMUMRISS = (() => {
  const { abs, max, min, round, floor, exp, log, hypot } = Math,
    BODEN = 0.035, // lower than that (in heights of the camera) is the ground itself
    STUFE = 0.026, // a larger step in depth from one pixel to the next: here something else begins
    vier = W => [1, -1, W, -W],
    neben = (i, d, W, n) => {
      const j = i + d;
      return j >= 0 && j < n && (abs(d) === W || ((i / W) | 0) === ((j / W) | 0)) ? j : -1;
    };
  // what hangs together with the tapped point without a jump in depth, above the ground
  function flut({ W, H, Z }, E, B, taps) {
    const n = W * H,
      lz = Float32Array.from(Z, v => log(v)),
      T = new Uint8Array(n),
      frei = i => !B || E[i] > BODEN,
      Q = [];
    for (const [tx, ty] of taps) {
      const cx = min(W - 1, max(0, floor(tx * W))),
        cy = min(H - 1, max(0, floor(ty * H)));
      let s = -1,
        best = -1e9;
      // (somebody who taps between two slats means the slats)
      for (let y = max(0, cy - 7); y <= min(H - 1, cy + 7); y++)
        for (let x = max(0, cx - 7); x <= min(W - 1, cx + 7); x++) {
          const i = y * W + x,
            r = hypot(x - cx, y - cy);
          if (r > 7 || !frei(i)) continue;
          const g = lz[i] * 2.2 - r * 0.05;
          if (g > best) [best, s] = [g, i];
        }
      if (s >= 0 && !T[s]) {
        T[s] = 1;
        Q.push(s);
      }
    }
    if (!Q.length) return null;
    while (Q.length) {
      const i = Q.pop();
      for (const d of vier(W)) {
        const j = neben(i, d, W, n);
        if (j < 0 || T[j] || !frei(j) || abs(lz[j] - lz[i]) >= STUFE) continue;
        T[j] = 1;
        Q.push(j);
      }
    }
    return T;
  }
  // what lies between its parts at the same distance belongs to it: the pots on the shelves, the seat in its frame
  function dazwischen({ W, H, Z }, E, B, T, lo, hi) {
    const n = W * H,
      S = [0, 1, 2, 3].map(() => new Uint8Array(n));
    for (let y = 0; y < H; y++) {
      for (let x = 0, a = 0; x < W; x++) S[0][y * W + x] = a |= T[y * W + x];
      for (let x = W - 1, a = 0; x >= 0; x--) S[1][y * W + x] = a |= T[y * W + x];
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0, a = 0; y < H; y++) S[2][y * W + x] = a |= T[y * W + x];
      for (let y = H - 1, a = 0; y >= 0; y--) S[3][y * W + x] = a |= T[y * W + x];
    }
    return Uint8Array.from(T, (t, i) =>
      t || (S[0][i] && S[1][i] && (S[2][i] || S[3][i]) && Z[i] >= lo && Z[i] <= hi && (!B || E[i] > BODEN)) ? 1 : 0
    );
  }
  // one cut. kuehn: what hangs on by its depth belongs to it, unless it runs out of the picture; else the more of the picture's edge the surface reaches, the less depth alone counts
  function schnitt(L, E, B, F, taps, m, kuehn) {
    const { W, H, Z, C } = L,
      n = W * H,
      S = [];
    for (let i = 0; i < n; i++) if (F[i]) S.push(Z[i]);
    S.sort((a, b) => a - b);
    const lo = S[(S.length * 0.015) | 0],
      hi = S[(S.length * 0.995) | 0],
      D = dazwischen(L, E, B, F, lo * 0.93, hi * 1.05);
    let k = 0;
    for (let x = 0; x < W; x++) k += F[W + x] + F[(H - 2) * W + x];
    for (let y = 0; y < H; y++) k += F[y * W + 1] + F[y * W + W - 2];
    const t = kuehn ? 0 : min(1, max(0, (k / (2 * (W + H)) - 0.025) / 0.065)),
      q = new Float32Array(n),
      w = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const v = m[i],
        x = i % W,
        y = (i / W) | 0;
      if (Z[i] < lo * 0.9 || Z[i] > hi * 1.242)
        q[i] = -3; // too far off, or in front of it
      else if (B && E[i] < BODEN) q[i] = v > 0.6 ? -0.05 : -1;
      else if (v < 0.6 && (x < 2 || y < 2 || x > W - 3 || y > H - 3)) q[i] = -3;
      else if (v > 0.5) q[i] = 0.012 + (v - 0.5) * 1.2;
      else if (D[i]) q[i] = (1 - t) * (0.012 + v * 0.1) + t * (v < 0.06 ? -0.014 * (1 - v / 0.06) : 0.012);
      else q[i] = -0.25 * (1 - v);
    }
    for (const [tx, ty] of taps) {
      const cx = floor(tx * W),
        cy = floor(ty * H);
      for (let y = max(0, cy - 3); y <= min(H - 1, cy + 3); y++)
        for (let x = max(0, cx - 3); x <= min(W - 1, cx + 3); x++) if (F[y * W + x]) q[y * W + x] = 50;
    }
    const naht = (i, j) => {
      const dz = log(Z[i] / Z[j]) / 0.014,
        c = (C[i * 3] - C[j * 3]) ** 2 + (C[i * 3 + 1] - C[j * 3 + 1]) ** 2 + (C[i * 3 + 2] - C[j * 3 + 2]) ** 2;
      return 0.004 + exp(-dz * dz) * (0.22 + 0.78 * exp(-c / 0.012));
    };
    for (let i = 0; i < n; i++) {
      if (i % W < W - 1) w[i * 2] = naht(i, i + 1);
      if (i + W < n) w[i * 2 + 1] = naht(i, i + W);
    }
    return RAUMSCHNITT.schneide(W, H, q, w);
  }
  // the pieces of a mask, each as its list of pixels
  function stuecke({ W, H }, da, acht = false) {
    const n = W * H,
      K = new Uint8Array(n),
      N = acht ? [1, -1, W, -W, W + 1, W - 1, 1 - W, -W - 1] : vier(W),
      L = [];
    for (let s = 0; s < n; s++) {
      if (!da(s) || K[s]) continue;
      const G = [s];
      K[s] = 1;
      for (let k = 0; k < G.length; k++)
        for (const d of N) {
          const j = G[k] + d;
          if (j < 0 || j >= n || K[j] || abs((j % W) - (G[k] % W)) > 1 || !da(j)) continue;
          K[j] = 1;
          G.push(j);
        }
      L.push(G);
    }
    return L;
  }
  // what the bold cut has more than the careful one is taken in piece by piece: where a piece ends by itself – at a jump in depth, at the ground – and not amid a surface
  function dazu(L, E, B, A, M) {
    const { W, H, Z } = L,
      n = W * H,
      aus = Uint8Array.from(A);
    for (const G of stuecke(L, i => M[i] && !A[i])) {
      let rand = 0,
        offen = 0,
        an = 0;
      for (const i of G)
        for (const d of vier(W)) {
          const j = neben(i, d, W, n);
          if (j < 0) {
            rand++;
            offen++;
          } else if (!M[j] || A[j]) {
            const glatt = exp(-((log(Z[i] / Z[j]) / 0.014) ** 2));
            rand++;
            if (A[j]) an += glatt;
            else if (!(B && E[j] < 0.1)) offen += glatt;
          }
        }
      if (offen / rand < 0.06 && an > 2) for (const i of G) aus[i] = 1;
    }
    return aus;
  }
  // the lowest of it is too near the ground for the depth to tell: it goes on down to where its height runs out, as far as its colour does
  function fuss({ W, H, C }, E, B, R) {
    if (!B) return R;
    const aus = Uint8Array.from(R),
      T = [];
    for (let x = 0; x < W; x++)
      for (let y = H - 2; y > 2; y--) {
        const i = y * W + x;
        if (!R[i] || R[i + W] || E[i] > 0.13) continue;
        // (how fast its height falls, over the last dozen pixels)
        let sx = 0,
          sy = 0,
          sxx = 0,
          sxy = 0,
          k = 0;
        for (let a = 0; a < 12 && y - a >= 0 && R[i - a * W]; a++, k++) {
          const e = E[i - a * W];
          sx += a;
          sy += e;
          sxx += a * a;
          sxy += a * e;
        }
        if (k < 4) continue;
        const st = (k * sxy - sx * sy) / (k * sxx - sx * sx || 1),
          e0 = (sy - st * sx) / k,
          f = [0, 1, 2].map(q => [0, 1, 2, 3].reduce((v, a) => v + C[(i - a * W) * 3 + q] / 4, 0));
        let d = st > 1e-4 ? min(0.09 * H, max(0, e0 / st)) : 0;
        for (let a = 1; a <= d + 1; a++) {
          const j = i + a * W;
          if (j >= W * H) break;
          if ([0, 1, 2].reduce((v, q) => v + (C[j * 3 + q] - f[q]) ** 2, 0) > 0.022) {
            d = min(d, a - 1);
            break;
          }
        }
        T.push({ x, y, d });
      }
    // (neighbours stand on the same line)
    for (const t of T) {
      const N = T.filter(q => abs(q.x - t.x) <= 5 && abs(q.y - t.y) <= 7)
          .map(q => q.y + q.d)
          .sort((a, b) => a - b),
        z = min(H - 1, round(N[N.length >> 1]));
      for (let y = t.y + 1; y <= z && !R[y * W + t.x]; y++) aus[y * W + t.x] = 1;
    }
    return aus;
  }
  function gross(L, R) {
    const G = stuecke(L, i => R[i], true),
      top = max(0, ...G.map(g => g.length)),
      aus = new Uint8Array(R.length);
    for (const g of G) if (g.length > top * 0.04) for (const i of g) aus[i] = 1;
    return aus;
  }
  function finde(L, E, B, taps, maske) {
    const { W, H } = L,
      m = new Float32Array(W * H),
      F = flut(L, E, B, taps);
    if (!F) return null;
    if (maske)
      for (let i = 0; i < m.length; i++) {
        const x = floor((((i % W) + 0.5) / W) * maske.b),
          y = floor(((((i / W) | 0) + 0.5) / H) * maske.h);
        m[i] = maske.m[y * maske.b + x] / 255;
      }
    const A = schnitt(L, E, B, F, taps, m, false),
      M = schnitt(L, E, B, F, taps, m, true);
    return { m, R: gross(L, fuss(L, E, B, gross(L, dazu(L, E, B, A, M)))) };
  }
  return { finde, stuecke };
})();
