// ===================== planer: does the aerial photo show the slope that is told? (DACHLICHT, pure) =====================
// The two sides of a gable lie in different light, a flat roof is as bright here as there and has a rim, a tree has leaves. A very small net compares both: it gets 48 × 48 points of 40 cm
// round the house, the photo, the outline and the slope told for each point, and says whether they belong together. Learned from 9,500 houses in 17 towns (docs/planer/daecher.md, „Das
// Luftbild als Zeuge“); its numbers: dachlicht_netz.js.
//   DACHLICHT.mach(photo, [house …]) → (house) → log odds that the slopes told in its flaechen are NOT there; null where the photo does not show all of the house
// photo: { data: { width, height, data: RGBA }, x0, y0 (its upper left corner), mProPx }, metres of the packet, north up. houses: all that stand in it; they tell how bright roofs are there
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { DACHLICHTNETZ } from './dachlicht_netz.js';
export const DACHLICHT = (() => {
  const { abs, max, min, hypot, sqrt, round, floor, ceil } = Math,
    N = 48, // points of the little picture along each side
    M = 0.4, // metres from one to the next
    STEIL = 1.5, // no slope counts for more (rise per metre)
    KANAL = 9;

  // a polygon in grid units, filled into a field of n × n, point by point (a point's middle counts)
  function fuelle(P, n, tu) {
    const y0 = max(0, floor(min(...P.map(p => p[1])))),
      y1 = min(n, ceil(max(...P.map(p => p[1]))));
    for (let j = y0; j < y1; j++) {
      const y = j + 0.5,
        X = [];
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length];
        if (a[1] > y !== b[1] > y) X.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
      X.sort((a, b) => a - b);
      for (let k = 0; k + 1 < X.length; k += 2)
        for (let i = max(0, ceil(X[k] - 0.5)); i < min(n, X[k + 1] - 0.5); i++) tu(j * n + i);
    }
  }
  // the plane through a face: [rise to the east, rise to the north]
  function steigung(F) {
    let [x, y, z] = [0, 0, 0];
    F.forEach((a, i) => {
      const b = F[(i + 1) % F.length];
      x += (a[1] - b[1]) * (a[2] + b[2]);
      y += (a[2] - b[2]) * (a[0] + b[0]);
      z += (a[0] - b[0]) * (a[1] + b[1]);
    });
    return z ? [-x / z, -y / z] : [0, 0];
  }

  // the little picture: per point red, green, blue (0 … 1, as in the photo), how much of it is house, slope to the east and to the north. null: not all of the house is in the photo
  function bild(foto, h) {
    const { width: W, height: H, data: d } = foto.data,
      m = foto.mProPx,
      [x0, x1, y0, y1] = GBFORM.kasten(h.grundriss),
      mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2,
      // (left and upper edge in pixels of the photo)
      u = (min(x0, mx - 9) - foto.x0) / m,
      v = (foto.y0 - max(y1, my + 9)) / m,
      Z = new Float32Array(N * N * 6);
    if (u < 0 || v < 0 || (max(x1, mx + 9) - foto.x0) / m > W || (foto.y0 - min(y0, my - 9)) / m > H) return null;
    const teile = (mitte, ende, n) => {
      const a = max(0, min(n - 1, round(mitte / m - (0.6 * M) / m))),
        b = max(a + 1, min(n, round(mitte / m + (0.6 * M) / m)));
      return [a, b];
    };
    for (let j = 0; j < N; j++) {
      const [a, b] = teile(foto.y0 - (my + (N / 2 - j - 0.5) * M), 0, H);
      for (let i = 0; i < N; i++) {
        const [c, e] = teile(mx + (i + 0.5 - N / 2) * M - foto.x0, 0, W),
          k = 6 * (j * N + i),
          g = 1 / (255 * (b - a) * (e - c));
        for (let y = a; y < b; y++)
          for (let x = c; x < e; x++) {
            const p = 4 * (y * W + x);
            Z[k] += g * d[p];
            Z[k + 1] += g * d[p + 1];
            Z[k + 2] += g * d[p + 2];
          }
      }
    }
    const rand = (P, q) => P.map(p => [((p[0] - mx) / M + N / 2) * q, (N / 2 - (p[1] - my) / M) * q]);
    fuelle(
      rand(h.grundriss, 4),
      4 * N,
      p => (Z[6 * (floor(p / (16 * N)) * N + floor((p % (4 * N)) / 4)) + 3] += 1 / 16)
    );
    // (the face told last lies on top)
    const S = new Float32Array(8 * N * N);
    for (const F of h.flaechen || []) {
      if (abs(GRUND.inhalt(F)) < 0.3) continue;
      const s = steigung(F),
        l = hypot(...s),
        f = l > STEIL ? STEIL / l : 1;
      fuelle(rand(F, 2), 2 * N, p => ((S[2 * p] = s[0] * f), (S[2 * p + 1] = s[1] * f)));
    }
    for (let p = 0; p < 4 * N * N; p++) {
      const k = 6 * (floor(p / (4 * N)) * N + floor((p % (2 * N)) / 2));
      Z[k + 4] += S[2 * p] / 4;
      Z[k + 5] += S[2 * p + 1] / 4;
    }
    return Z;
  }

  // how bright the roofs in this photo are: the middle of each colour, and how far they spread
  function licht(B) {
    const V = [[], [], []];
    for (const Z of B)
      for (let k = 0; k < Z.length; k += 6) if (Z[k + 3] > 0.5) for (let c = 0; c < 3; c++) V[c].push(Z[k + c]);
    const n = V[0].length;
    if (!n) return null;
    let s = 0,
      q = 0;
    for (const L of V) for (const v of L) ((s += v), (q += v * v));
    return {
      mitte: V.map(L => L.sort((a, b) => a - b)[n >> 1]),
      breit: sqrt(max(1e-6, q / (3 * n) - (s / (3 * n)) ** 2)),
    };
  }

  // a layer that looks at k × k points of n × n, every second one, and tells z numbers of each
  function falte(X, n, w, z, { g, b }, k) {
    const m = n >> 1,
      vor = (k - 2) >> 1,
      Y = new Float32Array(m * m * z);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < m; i++) {
        const o = (j * m + i) * z;
        for (let c = 0; c < z; c++) Y[o + c] = b[c];
        for (let y = 0; y < k; y++) {
          const yy = 2 * j + y - vor;
          if (yy < 0 || yy >= n) continue;
          for (let x = 0; x < k; x++) {
            const xx = 2 * i + x - vor;
            if (xx < 0 || xx >= n) continue;
            const p = (yy * n + xx) * w;
            for (let e = 0; e < w; e++) {
              const v = X[p + e],
                q = ((y * k + x) * w + e) * z;
              if (v) for (let c = 0; c < z; c++) Y[o + c] += v * g[q + c];
            }
          }
        }
        for (let c = 0; c < z; c++) if (Y[o + c] < 0) Y[o + c] *= 0.01;
      }
    return Y;
  }
  // the net's word on nine numbers per point; above 0: the slopes are there
  function urteil(X, { a, b, c, e, d }) {
    const K = [a, b, c].map(s => s.b.length),
      Y = falte(falte(falte(X, N, KANAL, K[0], a, 5), N / 2, K[0], K[1], b, 3), N / 4, K[1], K[2], c, 3),
      n = Y.length / K[2],
      Z = new Float32Array(2 * K[2] + 2 * KANAL);
    for (let k = 0; k < K[2]; k++) {
      let [s, g] = [0, -1e9];
      for (let p = k; p < Y.length; p += K[2]) ((s += Y[p]), (g = max(g, Y[p])));
      Z[k] = s / n;
      Z[K[2] + k] = g;
    }
    // the house alone: the mean and the spread of each number
    let da = 0.01;
    for (let p = 3; p < X.length; p += KANAL) da += X[p];
    for (let k = 0; k < KANAL; k++) {
      let [s, q] = [0, 0];
      for (let p = 0; p < X.length; p += KANAL) s += X[p + k] * X[p + 3];
      s /= da;
      for (let p = 0; p < X.length; p += KANAL) q += (X[p + k] - s) ** 2 * X[p + 3];
      Z[2 * K[2] + k] = s;
      Z[2 * K[2] + KANAL + k] = sqrt(q / da + 1e-6);
    }
    let aus = d.b[0];
    for (let i = 0; i < e.b.length; i++) {
      let s = e.b[i];
      for (let k = 0; k < Z.length; k++) s += Z[k] * e.g[k * e.b.length + i];
      aus += (s < 0 ? 0.01 * s : s) * d.g[i];
    }
    return aus;
  }

  function mach(foto, L) {
    // (the light of the whole photo is only measured once somebody asks)
    let B, hell, netze;
    return h => {
      if (!B) {
        B = new Map(L.map(q => [q, q.flaechen && abs(GRUND.inhalt(q.grundriss)) >= 40 ? bild(foto, q) : null]));
        hell = licht([...B.values()].filter(Boolean));
        netze = DACHLICHTNETZ.alle();
      }
      const Z = B.get(h);
      if (!Z || !hell) return null;
      let s = 0;
      // once as it is and once in the mirror
      for (const w of [1, -1]) {
        const X = new Float32Array(N * N * KANAL);
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const k = 6 * (j * N + (w > 0 ? i : N - 1 - i)),
              o = KANAL * (j * N + i);
            let g = 0;
            for (let c = 0; c < 3; c++) g += (X[o + c] = (Z[k + c] - hell.mitte[c]) / (3 * hell.breit)) / 3;
            X[o + 3] = Z[k + 3];
            X[o + 4] = w * Z[k + 4];
            X[o + 5] = Z[k + 5];
            X[o + 6] = hypot(X[o + 4], X[o + 5]);
            X[o + 7] = g * X[o + 4];
            X[o + 8] = g * X[o + 5];
          }
        for (const n of netze) s -= urteil(X, n);
      }
      return s / (2 * netze.length);
    };
  }
  return { mach, bild };
})();
