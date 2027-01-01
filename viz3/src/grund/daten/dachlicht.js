// ===================== planer: which roof does the aerial photo show? (DACHLICHT, pure) =====================
// The two sides of a gable lie in different light and meet in a line, a hip has four, a flat roof is as bright here as there and has a rim, a tree has leaves. A very small net compares: it
// gets 48 × 48 points of 40 cm round the house, the photo, the outline and the slope a certain roof would have at each point, and says how well that fits. It is asked about five: flat, a
// gable along the longer side, one across it, a hip, and that no house stands there (the photo is older, or trees cover it). Learned from the official houses and what people have seen in 29
// towns (docs/planer/daecher.md, „Das Luftbild als Zeuge“); its numbers: dachlicht_netz.js.
//   DACHLICHT.mach(photo, [house …]) → sicht(house) → { flach, laengs, quer, walm, leer }: shares that make 1; null where the photo does not show all of the house
//       (looking at one takes 10 to 20 ms: whoever asks about many does it in pieces, STUECK.weise. It remembers what it saw)
//   DACHLICHT.bild(photo, house) → the little picture, DACHLICHT.neigungen(house, picture) → for each roof with a slope the rise to the east and to the north at each point
// photo: { data: { width, height, data: RGBA }, x0, y0 (its upper left corner), mProPx }, metres of the packet, north up. houses: all that stand in it; they tell how bright roofs are there
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { DACHLICHTNETZ } from './dachlicht_netz.js';
import { PASSEND } from './passend.js';
export const DACHLICHT = (() => {
  const { abs, max, min, exp, hypot, sqrt, round, floor, ceil, sin, cos, PI } = Math,
    N = 48, // points of the little picture along each side
    M = 0.4, // metres from one to the next
    STEIL = 0.6, // rise per metre of the roofs it is asked about
    KLAR = 0.9, // as sure as that one look is enough
    ARTEN = ['flach', 'laengs', 'quer', 'walm', 'leer'];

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
  // where the middle of the little picture lies, and how far the house reaches
  const lage = h => (([x0, x1, y0, y1]) => ({ x0, x1, y0, y1, mx: (x0 + x1) / 2, my: (y0 + y1) / 2 }))(GBFORM.kasten(h.grundriss)); // prettier-ignore

  // the little picture: per point red, green, blue (0 … 1, as in the photo), how much of it is house. null: not all of the house is in the photo
  function bild(foto, h) {
    const { width: W, height: H, data: d } = foto.data,
      m = foto.mProPx,
      { x0, x1, y0, y1, mx, my } = lage(h),
      // (left and upper edge in pixels of the photo)
      u = (min(x0, mx - 9) - foto.x0) / m,
      v = (foto.y0 - max(y1, my + 9)) / m,
      Z = new Float32Array(N * N * 4);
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
          k = 4 * (j * N + i),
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
    fuelle(
      h.grundriss.map(p => [((p[0] - mx) / M + N / 2) * 4, (N / 2 - (p[1] - my) / M) * 4]),
      4 * N,
      p => (Z[4 * (floor(p / (16 * N)) * N + floor((p % (4 * N)) / 4)) + 3] += 1 / 16)
    );
    return Z;
  }

  // a gable along the longer side, one across it, a hip: which way each point of the picture rises. The ridge lies halfway from edge to edge, so it follows every wing
  function neigungen(h, Z) {
    const { mx, my } = lage(h),
      az = (PASSEND.kasten(h.grundriss).az * PI) / 180,
      U = [sin(az), cos(az)],
      V = [-U[1], U[0]],
      F = [0, 1, 2].map(() => new Float32Array(N * N * 2));
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const haus = Z[4 * (j * N + i) + 3];
        if (!haus) continue;
        const x = mx + (i + 0.5 - N / 2) * M,
          y = my + (N / 2 - j - 0.5) * M,
          k = 2 * (j * N + i),
          u = PASSEND.strecke(h.grundriss, x, y, U),
          v = PASSEND.strecke(h.grundriss, x, y, V),
          setze = (f, R, s) => ((f[k] = STEIL * haus * s * R[0]), (f[k + 1] = STEIL * haus * s * R[1]));
        if (v) setze(F[0], V, v[0] + v[1] > 0 ? 1 : -1);
        if (u) setze(F[1], U, u[0] + u[1] > 0 ? 1 : -1);
        if (!u || !v) continue;
        const n = min(-u[0], u[1], -v[0], v[1]);
        if (n === -v[0] || n === v[1]) setze(F[2], V, n === -v[0] ? 1 : -1);
        else setze(F[2], U, n === -u[0] ? 1 : -1);
      }
    return F;
  }

  // how bright the roofs in this photo are: the middle of each colour, and how far they spread
  function licht(B) {
    const V = [[], [], []];
    for (const Z of B)
      for (let k = 0; k < Z.length; k += 4) if (Z[k + 3] > 0.5) for (let c = 0; c < 3; c++) V[c].push(Z[k + c]);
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

  // a layer looks at k × k points of n × n, every second one, w numbers each, and adds z sums of them to Y. g: what each number weighs, sum by sum
  function falte(X, n, w, z, g, k, Y = new Float32Array((n >> 1) ** 2 * z)) {
    const m = n >> 1,
      vor = (k - 2) >> 1,
      K = k * k * w,
      T = new Float64Array(K);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < m; i++) {
        const o = (j * m + i) * z;
        let leer = true;
        T.fill(0);
        for (let y = 0; y < k; y++) {
          const yy = 2 * j + y - vor;
          if (yy < 0 || yy >= n) continue;
          for (let x = 0; x < k; x++) {
            const xx = 2 * i + x - vor;
            if (xx < 0 || xx >= n) continue;
            const p = (yy * n + xx) * w,
              q = (y * k + x) * w;
            for (let e = 0; e < w; e++)
              if (X[p + e]) {
                T[q + e] = X[p + e];
                leer = false;
              }
          }
        }
        if (leer) continue;
        for (let c = 0; c < z; c++) {
          let s = 0;
          for (let q = 0, r = c * K; q < K; q++, r++) s += T[q] * g[r];
          Y[o + c] += s;
        }
      }
    return Y;
  }
  const regt = (Y, b) => {
    for (let p = 0, z = b.length; p < Y.length; p++) {
      const v = Y[p] + b[p % z];
      Y[p] = v < 0 ? 0.01 * v : v;
    }
    return Y;
  };
  // the mean and the spread of w numbers per point over the house alone
  function amHaus(X, w, H, Z, wo) {
    let da = 0.01;
    for (let p = 3; p < H.length; p += 4) da += H[p];
    for (let k = 0; k < w; k++) {
      let [s, q] = [0, 0];
      for (let p = k, h = 3; p < X.length; p += w, h += 4) s += X[p] * H[h];
      s /= da;
      for (let p = k, h = 3; p < X.length; p += w, h += 4) q += (X[p] - s) ** 2 * H[h];
      Z[wo + k] = s;
      Z[wo + 9 + k] = sqrt(q / da + 1e-6);
    }
  }
  // the net's points for each roof. X: red, green, blue and house per point, S: per roof the slopes (null: level; 0: no house)
  function punkte(X, S, { a, b, c, e, d }) {
    const [A, B, C] = [a, b, c].map(s => s.b.length),
      foto = falte(X, N, 4, A, a.foto, 5),
      f = 2 * C;
    return S.map(s => {
      const Q = new Float32Array(N * N * 5),
        Z = new Float32Array(f + 18);
      if (s !== null)
        for (let p = 0; p < N * N; p++) {
          const o = 5 * p,
            haus = X[4 * p + 3];
          if (!haus) continue;
          if (!s) {
            Q[o + 2] = -haus;
            continue;
          }
          const hell = (X[4 * p] + X[4 * p + 1] + X[4 * p + 2]) / 3;
          Q[o] = s[2 * p];
          Q[o + 1] = s[2 * p + 1];
          Q[o + 2] = hypot(Q[o], Q[o + 1]);
          Q[o + 3] = hell * Q[o];
          Q[o + 4] = hell * Q[o + 1];
        }
      const Y = [
        [b, A, B],
        [c, B, C],
      ].reduce(
        (V, [g, von, z], i) => regt(falte(V, N >> (i + 1), von, z, g.g, 3), g.b),
        regt(falte(Q, N, 5, A, a.dach, 5, foto.slice()), a.b)
      );
      for (let k = 0; k < C; k++) {
        let [u, g] = [0, -1e9];
        for (let p = k; p < Y.length; p += C) ((u += Y[p]), (g = max(g, Y[p])));
        Z[k] = (u * C) / Y.length;
        Z[C + k] = g;
      }
      amHaus(X, 4, X, Z, f);
      amHaus(Q, 5, X, Z, f + 4);
      let aus = d.b[0];
      for (let i = 0; i < e.b.length; i++) {
        let v = e.b[i];
        for (let k = 0; k < Z.length; k++) v += Z[k] * e.g[k * e.b.length + i];
        aus += (v < 0 ? 0.01 * v : v) * d.g[i];
      }
      return aus;
    });
  }
  // the picture in the mirror
  const spiegel = (X, w, um) => {
    const Y = new Float32Array(X.length);
    for (let p = 0; p < N * N; p++)
      for (let c = 0, q = p - (p % N) + (N - 1 - (p % N)); c < w; c++)
        Y[w * p + c] = c === um ? -X[w * q + c] : X[w * q + c];
    return Y;
  };

  function mach(foto, L) {
    // (the light of the whole photo is only measured once somebody asks)
    let hell, netz;
    const gesagt = new Map();
    function sieh(h) {
      if (hell === undefined) {
        const gross = q =>
          (a => a >= 40 && a <= 1000 && !PASSEND.nebenbei(q.funktion, a))(abs(GRUND.inhalt(q.grundriss)));
        const G = L.filter(gross),
          jedes = ceil(G.length / 48);
        hell = licht(G.filter((_, i) => i % jedes === 0).map(q => bild(foto, q)).filter(Boolean)); // prettier-ignore
        netz = DACHLICHTNETZ.netz();
      }
      const Z = hell && bild(foto, h);
      if (!Z) return null;
      const S = neigungen(h, Z),
        X = Z.map((v, k) => (k % 4 < 3 ? (v - hell.mitte[k % 4]) / (3 * hell.breit) : v)),
        schau = w => {
          const P = punkte(w ? spiegel(X, 4) : X, [null, ...(w ? S.map(s => spiegel(s, 2, 0)) : S), 0], netz),
            g = max(...P),
            summe = P.reduce((s, p) => s + exp(p - g), 0);
          return P.map(p => exp(p - g) / summe);
        },
        eins = schau(0),
        // where that leaves a doubt once more, in the mirror
        zwei = max(...eins) < KLAR ? schau(1) : eins;
      return Object.fromEntries(ARTEN.map((n, i) => [n, (eins[i] + zwei[i]) / 2]));
    }
    return h => {
      if (!gesagt.has(h.grundriss)) gesagt.set(h.grundriss, sieh(h));
      return gesagt.get(h.grundriss);
    };
  }
  return { mach, bild, neigungen };
})();
