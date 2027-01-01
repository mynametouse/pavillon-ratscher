// ===================== planer, map: from „these half metres belong to my garden“ to its outline (SCHREBERUMRISS, pure) =====================
// The small net (schreber_netz.js) says of every half metre how sure it is that it belongs to the garden somebody has clicked into, and how much of a border it is. Gardens have straight sides, but not
// always four of them: a way cuts a corner off, the neighbour’s hedge runs aslant, an L goes round a pump house. So the rim of the piece is walked along, the corners that say little go, the others and
// the sides between them are filed until the outline shares as much with the map as it can and runs along the borders – and every corner more than four has to be worth it.
//   SCHREBERUMRISS.leg(mein, kante, n, x, y, { ab }) → { P: [[x, y] …] in cells, wert } | null        n × n numbers from 0 to 1; ab: how sure a cell has to be to belong to the piece
//   .reihen(map, n) → R, sums along the rows     .drinnen(R, P) → the sum inside an outline     .gemein(R, P) → what outline and map have in common, of what they cover together
//   .kontur(map, n, ab, x, y) → the rim of the piece that holds the place | null     .weniger(rim, at the most, m²) → its corners     .feile(P, R, kante, n) → [P, wert]
//   .seite(kante, n, a, b) → [how much of a border runs along it, its length]
import { GBFORM } from '../../gbau/gb_form.js';
export const SCHREBERUMRISS = (() => {
  const { min, max, abs, hypot, floor, round } = Math,
    { inhalt, kreuzt } = GBFORM;
  // sums along the rows: what lies inside an outline is then a walk along its sides, not a look at every cell
  function reihen(M, n) {
    const C = new Float32Array((n + 1) * n);
    let alles = 0;
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < n; i++) C[j * (n + 1) + i + 1] = s += M[j * n + i];
      alles += s;
    }
    return { C, n, alles };
  }
  function drinnen({ C, n }, P) {
    let s = 0;
    for (let k = 0; k < P.length; k++) {
      const p = P[k],
        q = P[(k + 1) % P.length],
        v = p[1] < q[1] ? 1 : -1,
        [a, b] = v > 0 ? [p, q] : [q, p],
        m = (b[0] - a[0]) / (b[1] - a[1]),
        bis = min(b[1], n);
      for (let y = max(a[1], 0); y < bis - 1e-9;) {
        const j = min(n - 1, floor(y + 1e-9)),
          e = min(bis, j + 1),
          x = min(n, max(0, a[0] + m * ((y + e) / 2 - a[1]))),
          i = min(n - 1, floor(x)),
          o = j * (n + 1) + i;
        s += v * (e - y) * (C[o] + (C[o + 1] - C[o]) * (x - i));
        y = e;
      }
    }
    return abs(s);
  }
  const gemein = (R, P) => {
    const d = drinnen(R, P);
    return d / (inhalt(P) + R.alles - d);
  };
  function seite(K, n, a, b) {
    const l = hypot(b[0] - a[0], b[1] - a[1]),
      k = max(3, round(l / 1.2));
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
    return [s / (k + 1), l];
  }

  function kontur(M, n, ab, x, y) {
    // the piece under the place, or the nearest one within six metres
    let an = -1,
      nah = 12;
    for (let j = 0, o = 0; j < n; j++)
      for (let i = 0; i < n; i++, o++)
        if (M[o] > ab) {
          const d = hypot(i + 0.5 - x, j + 0.5 - y);
          if (d < nah) ((nah = d), (an = o));
        }
    if (an < 0) return null;
    const S = new Uint8Array(n * n),
      L = [an];
    S[an] = 1;
    let oben = an;
    for (let k = 0; k < L.length; k++) {
      const o = L[k],
        i = o % n;
      oben = min(oben, o);
      for (const q of [i ? o - 1 : -1, i < n - 1 ? o + 1 : -1, o - n, o + n])
        if (q >= 0 && q < n * n && !S[q] && M[q] > ab) ((S[q] = 1), L.push(q));
    }
    if (L.length < 120) return null; // (30 m²: no garden)
    // once round it, from its topmost corner, the piece always on the right hand
    const da = (i, j) => i >= 0 && j >= 0 && i < n && j < n && S[j * n + i],
      W = [],
      x0 = oben % n,
      y0 = floor(oben / n);
    let r = 0, // right, down, left, up
      i = x0,
      j = y0;
    do {
      W.push([i, j]);
      const links = [da(i, j - 1), da(i, j), da(i - 1, j), da(i - 1, j - 1)][r],
        rechts = [da(i, j), da(i - 1, j), da(i - 1, j - 1), da(i, j - 1)][r];
      if (links) r = (r + 3) % 4;
      else if (!rechts) r = (r + 1) % 4;
      i += [1, 0, -1, 0][r];
      j += [0, 1, 0, -1][r];
    } while (i !== x0 || j !== y0);
    return W;
  }
  // the corner that changes the area least goes first, until each of those left is worth more than `klein` cells and there are few enough
  function weniger(W, hoechstens, klein) {
    const P = W.slice(),
      wert = i => {
        const [a, b, c] = [P[(i + P.length - 1) % P.length], P[i], P[(i + 1) % P.length]];
        return abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
      };
    while (P.length > 3) {
      let k = 0;
      for (let i = 1; i < P.length; i++) if (wert(i) < wert(k)) k = i;
      if (P.length <= hoechstens && wert(k) > klein) break;
      P.splice(k, 1);
    }
    return P;
  }

  const RAND = 0.12, // what a side along a border is worth, beside what lies inside
    ECKE = 0.006, // what a corner more than four costs
    SPITZ = 0.02; // … and a sharp one, one that is hardly a corner, a side of a step’s length
  function feile(P, R, K, n) {
    const wert = Q => {
      const N = Q.length;
      let s = 0,
        u = 0,
        w = 0;
      for (let i = 0; i < N; i++) {
        const [a, b, c] = [Q[(i + N - 1) % N], Q[i], Q[(i + 1) % N]],
          [v, l] = seite(K, n, b, c),
          p = [a[0] - b[0], a[1] - b[1]],
          q = [c[0] - b[0], c[1] - b[1]],
          co = (p[0] * q[0] + p[1] * q[1]) / (hypot(...p) * l || 1);
        s += v * l;
        u += l;
        w += 3 * max(0, co - 0.35) + 6 * max(0, -0.94 - co) + max(0, 1 - l / 2.4);
      }
      return gemein(R, Q) + (RAND * s) / u - ECKE * (N - 4) - SPITZ * w;
    };
    // sides are pushed in and out, corners in every direction: a metre, half a one, a quarter
    const ziehe = (Q, w) => {
      const nimm = q => {
        const v = wert(q);
        return v > w + 1e-5 ? ((Q = q), (w = v), true) : false;
      };
      for (const d of [2, 1, 0.5])
        for (let lauf = 0, weiter = true; weiter && lauf < 6; lauf++) {
          weiter = false;
          const N = Q.length;
          for (let i = 0; i < N; i++) {
            const k = (i + 1) % N,
              l = hypot(Q[k][0] - Q[i][0], Q[k][1] - Q[i][1]) || 1,
              x = (-(Q[k][1] - Q[i][1]) / l) * d,
              y = ((Q[k][0] - Q[i][0]) / l) * d;
            for (const t of [1, -1]) if (nimm(Q.map((p, e) => (e === i || e === k ? [p[0] + t * x, p[1] + t * y] : p)))) weiter = true; // prettier-ignore
          }
          for (let i = 0; i < N; i++)
            for (let r = 0; r < 8; r++) {
              const x = [d, -d, 0, 0, d, -d, d, -d][r],
                y = [0, 0, d, -d, d, -d, -d, d][r];
              if (nimm(Q.map((p, e) => (e === i ? [p[0] + x, p[1] + y] : p)))) weiter = true;
            }
        }
      return [Q, w];
    };
    let [Q, w] = ziehe(P, wert(P));
    // one corner less, as long as nothing is lost by it
    while (Q.length > 3) {
      let best = null;
      for (let i = 0; i < Q.length; i++) {
        const q = Q.filter((_, k) => k !== i);
        if (kreuzt(q)) continue;
        const r = ziehe(q, wert(q));
        if (!best || r[1] > best[1]) best = r;
      }
      if (!best || best[1] < w - 1e-6) break;
      [Q, w] = best;
    }
    return [Q, w];
  }

  function leg(M, K, n, x, y, { ab = 0.5 } = {}) {
    const W = kontur(M, n, ab, x, y),
      Q = W && weniger(W, 7, 6);
    if (!Q || Q.length < 3 || kreuzt(Q)) return null;
    // (a faint haze over the whole colony would blow the outline up)
    const R = reihen(
        M.map(v => (v > 0.1 ? v : 0)),
        n
      ),
      [P, wert] = feile(Q, R, K, n);
    return kreuzt(P) ? null : { P, wert };
  }
  return { leg, reihen, drinnen, gemein, seite, kontur, weniger, feile };
})();
