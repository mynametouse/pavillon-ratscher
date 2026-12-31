// ===================== planer, map: one garden out of a colony, read from the photo (SCHREBERBILD) =====================
// Seen from the air a colony is a carpet of small gardens: rows between two paths, each some 10 to 20 m wide, with a hut in it. What parts one from the next is a hedge, a fence, a path or only where one
// lawn ends and the next begins. A small net says of every half metre how much of an edge it is (schreber_netz.js); here the outline is laid through it: all rectangles round the click whose sides
// may run along edges, some twenty thousand, are weighed, the best are filed until their corners fit, and those that mean the same garden are one. How often it is right: docs/planer/schreber.md
//   await SCHREBERBILD.finde(rgba, b, h, metres a pixel, [x, y], { netz }) → [{ P: [[x, y] × 4] in pixels of the photo, wert }]        the best first, none if nothing looks like a garden
//   SCHREBERBILD.passe(kante, innen, n, metres a cell, x, y) → the same in cells of the two maps (n × n numbers from 0 to 1): the part without the net
//   .WEITE half the piece of the photo that is looked at, .MPX its metres a pixel        .merkmale() what a rectangle is weighed by (tools of docs/planer/schreber.md)
import { SCHREBERNETZ } from './schreber_netz.js';
export const SCHREBERBILD = (() => {
  const WEITE = 36,
    MPX = 0.25,
    Z = 0.5, // metres a cell of the turned map
    N = (2 * WEITE) / Z,
    M = N / 2,
    GRAD = Math.PI / 180;
  const { min, max, abs, log, hypot, floor, round } = Math;
  // What the marks of a rectangle are worth, fitted to how much of the drawn garden it covers (docs/planer/schreber.md): a quick look at all of them, then a closer one at the best three hundred –
  // there every mark counts once as it is and once squared, and one clicks into the middle of one’s garden rather than into a corner
  const WERT = [0.339, 0.125, 0.08, 0.088, 0.088, 0.095, 0.077, -0.06, -0.039, -0.029, -0.033, 0.01, 0.014, 0.016, -0.153, 0.021, -0.045, -0.02, -0.118], // prettier-ignore
    GENAU = [0.2565, -0.1104, 0.2687, 0.1008, -0.2385, 0.0208, 0.443, -1.0608, 0.1032, -0.1441, 0.5599, 0.4813, 0.1172, 0.0711, -0.1307, 0.0589, -0.0224, -0.0273, -0.0647, -0.0887, -1.0401, 0.1523, -0.1058, 0.44, -0.2821, -0.1164, 0.1715, 0.2148, -1.3025, 0.4107, -0.1441, 0.1847, -0.6551, 0.1123, -0.3901, -0.1301, 0.0942, -0.0227, -0.0029, 0.0445, 0.1671, 0.1793, 0.4169, -0.0921, 0.0108]; // prettier-ignore
  const genau = (f, u0, v0, u1, v1) => {
    const b = u1 - u0,
      h = v1 - v0,
      du = abs((u0 + u1) / 2 - M) / b,
      dv = abs((v0 + v1) / 2 - M) / h,
      F = [...f.slice(1), max(du, dv), du * du + dv * dv, min(b, h) / 40, max(b, h) / 60];
    return F.reduce((s, v, i) => s + v * (GENAU[i + 1] + v * GENAU[i + 1 + F.length]), GENAU[0]);
  };

  // s: how much of an edge its four sides are · inn: … its inside · lu, lv: the strongest line across the inside, each way · wo: how much of it lies in gardens at all · m2, b, h: its size
  function merkmale(s, inn, lu, lv, wo, m2, b, h) {
    const q = s.slice().sort((a, b) => a - b),
      a = log(m2 / 280),
      l = log(max(b, h) / min(b, h)),
      quer = max(lu, lv);
    return [1, q[0], q[1], q[2], q[3], (s[0] + s[1] + s[2] + s[3]) / 4, q[0] * q[0], inn, quer, quer * quer, min(lu, lv), wo, wo * wo, a, a * a, l, l * l, abs(s[0] - s[1]) + abs(s[2] - s[3]), quer - q[1]]; // prettier-ignore
  }

  // every rectangle whose sides lie on lines: fn(its marks, degrees, u0, v0, u1, v1 in cells of the turned map)
  function rechtecke(K, I, n, z, x, y, fn, { schritt = 3, je = 7 } = {}) {
    const T = new Float32Array(N * N), // the edges, turned
      R = new Float32Array(N * N), // the gardens, turned
      W = N + 1,
      SU = new Float32Array(W * N), // sums along the rows, along the columns, over a corner of the map
      SV = new Float32Array(W * N),
      ST = new Float32Array(W * W),
      SR = new Float32Array(W * W),
      weit = round(34 / Z),
      nah = round(1.5 / Z);
    for (let grad = 0; grad < 90; grad += schritt) {
      const c = (Math.cos(grad * GRAD) * Z) / z,
        s = (Math.sin(grad * GRAD) * Z) / z;
      for (let q = 0, o = 0; q < N; q++)
        for (let p = 0; p < N; p++, o++) {
          const u = p + 0.5 - M,
            v = q + 0.5 - M,
            a = x + c * u - s * v - 0.5,
            b = y + s * u + c * v - 0.5,
            i = floor(a),
            j = floor(b);
          T[o] = R[o] = 0;
          if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) continue;
          const f = a - i,
            g = b - j,
            e = j * n + i;
          T[o] = (K[e] * (1 - f) + K[e + 1] * f) * (1 - g) + (K[e + n] * (1 - f) + K[e + n + 1] * f) * g;
          R[o] = (I[e] * (1 - f) + I[e + 1] * f) * (1 - g) + (I[e + n] * (1 - f) + I[e + n + 1] * f) * g;
        }
      for (let q = 0; q < N; q++)
        for (let p = 0, t = 0, r = 0, v = 0; p < N; p++) {
          t += T[q * N + p];
          r += R[q * N + p];
          v += T[p * N + q];
          SU[q * W + p + 1] = t;
          SV[q * W + p + 1] = v;
          ST[(q + 1) * W + p + 1] = ST[q * W + p + 1] + t;
          SR[(q + 1) * W + p + 1] = SR[q * W + p + 1] + r;
        }
      const zeile = (q, a, b) => (SU[q * W + b] - SU[q * W + a]) / (b - a),
        spalte = (p, a, b) => (SV[p * W + b] - SV[p * W + a]) / (b - a),
        feld = (S, a, c, b, d) => S[d * W + b] - S[c * W + b] - S[d * W + a] + S[c * W + a];
      // where sides may run: the peaks of what lies along a line through the click’s surroundings, over a short and a longer stretch
      const linien = (f, von, bis) => {
        const w = [],
          L = [];
        for (let k = von; k <= bis; k++) w.push(max(f(k, M - 14, M + 14), 0.9 * f(k, M - 26, M + 26)));
        w.forEach((v, k) => v > 0.06 && v >= (w[k - 1] ?? 0) && v > (w[k + 1] ?? 0) && L.push([v, von + k]));
        return L.sort((a, b) => b[0] - a[0]).slice(0, je).map(q => q[1]); // prettier-ignore
      };
      const links = linien(spalte, M - weit, M - nah),
        rechts = linien(spalte, M + nah, M + weit),
        oben = linien(zeile, M - weit, M - nah),
        unten = linien(zeile, M + nah, M + weit);
      for (const u0 of links)
        for (const u1 of rechts) {
          const b = u1 - u0;
          if (b < 6 / Z || b > 42 / Z) continue;
          for (const v0 of oben)
            for (const v1 of unten) {
              const h = v1 - v0,
                m2 = b * h * Z * Z;
              if (h < 6 / Z || h > 42 / Z || m2 < 80 || m2 > 900 || max(b, h) > 4.5 * min(b, h)) continue;
              const S = [spalte(u0, v0, v1), spalte(u1, v0, v1), zeile(v0, u0, u1), zeile(v1, u0, u1)];
              let lu = 0,
                lv = 0;
              for (let p = u0 + 5; p <= u1 - 5; p++) lu = max(lu, spalte(p, v0 + 2, v1 - 2));
              for (let q = v0 + 5; q <= v1 - 5; q++) lv = max(lv, zeile(q, u0 + 2, u1 - 2));
              fn(merkmale(S, feld(ST, u0 + 3, v0 + 3, u1 - 3, v1 - 3) / ((b - 6) * (h - 6)), lu, lv, feld(SR, u0, v0, u1, v1) / (b * h), m2, b, h), grad, u0, v0, u1, v1); // prettier-ignore
            }
        }
    }
  }
  function ecken(z, x, y, grad, u0, v0, u1, v1) {
    const c = (Math.cos(grad * GRAD) * Z) / z,
      s = (Math.sin(grad * GRAD) * Z) / z;
    return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([p, q]) => [x + c * (p + 0.5 - M) - s * (q + 0.5 - M), y + s * (p + 0.5 - M) + c * (q + 0.5 - M)]); // prettier-ignore
  }

  const inhalt = P =>
    P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
  // how much two outlines without a dent have in common, of what they cover together (Sutherland–Hodgman)
  function gleich(A, B) {
    let R = B;
    for (let i = 0; i < A.length && R.length; i++) {
      const [ax, ay] = A[i],
        [bx, by] = A[(i + 1) % A.length],
        f = p => (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax);
      R = R.flatMap((p, k) => {
        const q = R[(k + 1) % R.length],
          a = f(p),
          b = f(q),
          t = a / (a - b);
        return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [[p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]] : [])]; // prettier-ignore
      });
    }
    const s = R.length > 2 ? abs(inhalt(R)) : 0;
    return s / (abs(inhalt(A)) + abs(inhalt(B)) - s);
  }

  // the corners of a rectangle, moved until the sides run along the edges as well as they can (no garden is quite square)
  function feile(P, K, n, z) {
    const m2 = abs(inhalt(P)),
      seite = (a, b) => {
        const l = hypot(b[0] - a[0], b[1] - a[1]),
          k = max(4, round(l / 1.2));
        let s = 0;
        for (let i = 0; i <= k; i++) {
          const x = a[0] + ((b[0] - a[0]) * i) / k - 0.5,
            y = a[1] + ((b[1] - a[1]) * i) / k - 0.5,
            p = floor(x),
            q = floor(y);
          if (p < 0 || q < 0 || p >= n - 1 || q >= n - 1) continue;
          const f = x - p,
            g = y - q,
            e = q * n + p;
          s += (K[e] * (1 - f) + K[e + 1] * f) * (1 - g) + (K[e + n] * (1 - f) + K[e + n + 1] * f) * g;
        }
        return s / (k + 1);
      },
      // (a corner far from square, or a garden that grows or shrinks, has to pay for itself)
      schief = (a, b, c) => {
        const u = [b[0] - a[0], b[1] - a[1]],
          v = [c[0] - b[0], c[1] - b[1]];
        return ((u[0] * v[0] + u[1] * v[1]) / (hypot(...u) * hypot(...v) || 1)) ** 2;
      },
      wert = Q => {
        let s = 0;
        for (let i = 0; i < 4; i++)
          s += seite(Q[i], Q[(i + 1) % 4]) - 0.5 * schief(Q[(i + 3) % 4], Q[i], Q[(i + 1) % 4]);
        return s / 4 - 0.15 * log(abs(inhalt(Q)) / m2) ** 2;
      };
    let Q = P,
      w = wert(P);
    for (const d of [1 / z, 0.5 / z, 0.25 / z])
      for (let lauf = 0, weiter = true; weiter && lauf < 5; lauf++) {
        weiter = false;
        for (let i = 0; i < 4; i++)
          for (const [dx, dy] of [
            [d, 0],
            [-d, 0],
            [0, d],
            [0, -d],
            [d, d],
            [-d, -d],
            [d, -d],
            [-d, d],
          ]) {
            // prettier-ignore
            const q = Q.map((p, k) => (k === i ? [p[0] + dx, p[1] + dy] : p)),
              v = wert(q);
            if (v > w + 1e-4) ((Q = q), (w = v), (weiter = true));
          }
      }
    return Q;
  }

  function passe(K, I, n, z, x, y, { wert = WERT, viele = 4, ...wie } = {}) {
    let L = [];
    rechtecke(K, I, n, z, x, y, (f, ...wo) => {
      let w = 0;
      for (let i = 0; i < f.length; i++) w += f[i] * wert[i];
      L.push([w, wo, f]);
    }, wie); // prettier-ignore
    L = L.sort((a, b) => b[0] - a[0]).slice(0, 300).map(([, wo, f]) => [genau(f, ...wo.slice(1)), wo]); // prettier-ignore
    // (different ones only: two that are filed may end as the same garden)
    const roh = [],
      aus = [];
    for (const [w, wo] of L.sort((a, b) => b[0] - a[0])) {
      const P = ecken(z, x, y, ...wo);
      if (roh.some(q => gleich(q, P) > 0.62)) continue;
      roh.push(P);
      const Q = feile(P, K, n, z);
      if (!aus.some(q => gleich(q.P, Q) > 0.8)) aus.push({ P: Q, wert: w });
      if (aus.length === viele || roh.length === 2 * viele) break;
    }
    return aus;
  }

  // the piece of the photo round the click, in the net’s own size
  function stueck(d, b, h, mpp, x, y, n) {
    const X = new Uint8ClampedArray(4 * n * n),
      s = MPX / mpp,
      k = max(1, round(s)); // (a finer photo: the mean of what falls into one pixel)
    for (let j = 0, o = 0; j < n; j++)
      for (let i = 0; i < n; i++, o += 4) {
        const S = [0, 0, 0];
        for (let v = 0; v < k; v++)
          for (let u = 0; u < k; u++) {
            const p = min(b - 1.001, max(0, x + (i + (u + 0.5) / k - n / 2) * s - 0.5)),
              q = min(h - 1.001, max(0, y + (j + (v + 0.5) / k - n / 2) * s - 0.5)),
              e = (floor(q) * b + floor(p)) * 4,
              f = p - floor(p),
              g = q - floor(q);
            for (let c = 0; c < 3; c++) S[c] += (d[e + c] * (1 - f) + d[e + 4 + c] * f) * (1 - g) + (d[e + 4 * b + c] * (1 - f) + d[e + 4 * b + 4 + c] * f) * g; // prettier-ignore
          }
        for (let c = 0; c < 3; c++) X[o + c] = S[c] / (k * k);
        X[o + 3] = 255;
      }
    return X;
  }
  async function finde(d, b, h, mpp, [x, y], { netz = SCHREBERNETZ.frag } = {}) {
    const { kante, innen, n } = await netz(stueck(d, b, h, mpp, x, y, (2 * WEITE) / MPX), (2 * WEITE) / MPX),
      z = (2 * WEITE) / n;
    return passe(kante, innen, n, z, n / 2, n / 2).map(({ P, wert }) => ({ P: P.map(([u, v]) => [x + ((u - n / 2) * z) / mpp, y + ((v - n / 2) * z) / mpp]), wert })); // prettier-ignore
  }
  return { finde, stueck, passe, rechtecke, merkmale, ecken, gleich, feile, WERT, WEITE, MPX };
})();
