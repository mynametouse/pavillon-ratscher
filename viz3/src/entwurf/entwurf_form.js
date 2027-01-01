// ===================== entwurf 3: figures and ways on the grid (ENTFORM, pure) =====================
// A garden is drawn by its open figures – terrace, lawn, seat, kitchen garden – clear shapes in the grid of the house; the planting takes up whatever is crooked round them.
//   ENTFORM.kacheln(L, erlaubt, winkel, mod)   the design grid: tiles of mod metres turned by winkel (0 along the house, 45 across), lines through the house's corners
//     → G { M, N, frei, summe, ecken(i0, i1, j0, j1) → the four corners [u, v], mitte(…) }
//   ENTFORM.rechteck(G, { w: [min, max], d: [min, max], m2: [min, max], wert(q) })   the best rectangle of free tiles: q { i0, i1, j0, j1, w, d, m2, P, m } → score (≤ 0: no)
//   ENTFORM.kreis(L, weite, { r: [min, max], wert(q) })                              the best circle, weite: metres of room round every cell
//   ENTFORM.weich(L, erlaubt, r)       the same ground without its narrow and sharp corners (opened with a disc of r metres): a flowing figure that fits every plot
//   ENTFORM.ende(g)                    a calculation written as a generator (it stops now and then, so that a page can breathe), done at once
//   ENTFORM.weg(L, kosten, von, nach, o)   the cheapest way (o.gerade: along the grid only; o.knick: metres a turn costs) → [[u, v] …] or null
import { ENTRASTER } from './entwurf_raster.js';
export const ENTFORM = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    RAD = Math.PI / 180;
  function kacheln(L, erlaubt, winkel = 0, mod = L.modul) {
    const R = L.R,
      c = Math.cos(winkel * RAD),
      s = Math.sin(winkel * RAD),
      hin = (a, b) => [a * c - b * s, a * s + b * c], // tile grid → house grid
      her = (u, v) => [u * c + v * s, -u * s + v * c],
      E = [[R.u0, R.v0], [R.u0 + R.nu * R.q, R.v0], [R.u0, R.v0 + R.nv * R.q], [R.u0 + R.nu * R.q, R.v0 + R.nv * R.q]].map(p => her(...p)), // prettier-ignore
      // (the lines run through the corner of the house, so an edge of the lawn stands where the house ends)
      a0 = winkel ? 0 : L.h.u0,
      i0 = Math.floor((Math.min(...E.map(p => p[0])) - a0) / mod),
      j0 = Math.floor(Math.min(...E.map(p => p[1])) / mod),
      M = Math.ceil((Math.max(...E.map(p => p[0])) - a0) / mod) - i0,
      N = Math.ceil(Math.max(...E.map(p => p[1])) / mod) - j0,
      frei = new Uint8Array(M * N),
      z = Math.max(3, Math.ceil(mod / R.q / 1.4));
    for (let j = 0; j < N; j++)
      for (let i = 0; i < M; i++) {
        let ok = 1;
        for (let b = 0; b < z && ok; b++)
          for (let a = 0; a < z; a++) {
            const p = hin(a0 + (i0 + i + (a + 0.5) / z) * mod, (j0 + j + (b + 0.5) / z) * mod),
              k = R.zelle(p[0], p[1]);
            if (k < 0 || !erlaubt[k]) {
              ok = 0;
              break;
            }
          }
        frei[j * M + i] = ok;
      }
    const T = new Int32Array((M + 1) * (N + 1));
    for (let j = 0; j < N; j++) {
      let r = 0;
      for (let i = 0; i < M; i++) {
        r += frei[j * M + i];
        T[(j + 1) * (M + 1) + i + 1] = T[j * (M + 1) + i + 1] + r;
      }
    }
    const summe = (a, b, d, e) => T[e * (M + 1) + b] - T[d * (M + 1) + b] - T[e * (M + 1) + a] + T[d * (M + 1) + a],
      ort = (i, j) => hin(a0 + (i0 + i) * mod, (j0 + j) * mod),
      ecken = (a, b, d, e) => [ort(a, d), ort(b, d), ort(b, e), ort(a, e)],
      mitte = (a, b, d, e) => ort((a + b) / 2, (d + e) / 2);
    // which tile a place of the house grid lies in
    const fach = (u, v) => {
      const p = her(u, v);
      return [Math.floor((p[0] - a0) / mod) - i0, Math.floor(p[1] / mod) - j0];
    };
    return { M, N, mod, winkel, frei, summe, ecken, mitte, her, hin, fach };
  }
  // On a big plot millions of places are weighed, so what cannot be the best is not looked at closely. All three may be left out, the answer is the same:
  //   o.mal(q)          what takes away from a place, 0 … 1, and is dear to ask: only where it would be the best so far
  //   o.hoch(w, d, m2)  the most a rectangle of this size can be worth …
  //   o.lage(m)         … and what only its middle adds to that, reckoned once for every middle
  const gilt = (o, q, best) => {
    const s = o.wert(q);
    return o.mal && s > 0 && (!best || s > best.s) ? s * o.mal(q) : s;
  };
  function rechteck(G, o) {
    const { M, N, mod, summe } = G,
      W = [Math.max(1, Math.ceil(o.w[0] / mod - 0.25)), Math.max(1, Math.floor(o.w[1] / mod + 0.25))],
      D = [Math.max(1, Math.ceil(o.d[0] / mod - 0.25)), Math.max(1, Math.floor(o.d[1] / mod + 0.25))],
      m2 = o.m2 || [0, 1e9];
    const A = o.lage && new Float64Array((2 * M + 1) * (2 * N + 1)).fill(NaN),
      lage = (a, b) => {
        const k = b * (2 * M + 1) + a;
        return A[k] === A[k] ? A[k] : (A[k] = o.lage(G.mitte(a / 2, a / 2, b / 2, b / 2)));
      };
    // (the free places in their order: in most gardens they are a hundredth of the grid)
    const F = [];
    for (let k = 0; k < M * N; k++) if (G.frei[k]) F.push(k);
    let best = null;
    for (let w = W[0]; w <= Math.min(M, W[1]); w++)
      for (let d = D[0]; d <= Math.min(N, D[1]); d++) {
        const f = w * d * mod * mod;
        if (f < m2[0] || f > m2[1]) continue;
        // (a hair more: sums are rounded in another order)
        const hoch = o.hoch ? o.hoch(w * mod, d * mod, f) + 1e-9 : Infinity;
        if (!A && best && hoch <= best.s) continue;
        for (let l = 0; l < F.length; l++) {
          const j = (F[l] / M) | 0,
            i = F[l] - j * M;
          if (j + d > N) break;
          if (i + w > M || summe(i, i + w, j, j + d) < w * d) continue;
          if (A && best && hoch + lage(2 * i + w, 2 * j + d) <= best.s) continue;
          const q = {
              i0: i,
              i1: i + w,
              j0: j,
              j1: j + d,
              w: w * mod,
              d: d * mod,
              m2: f,
              m: G.mitte(i, i + w, j, j + d),
            },
            s = gilt(o, q, best);
          if (s > 0 && (!best || s > best.s)) best = { ...q, s };
        }
      }
    if (best) best.P = G.ecken(best.i0, best.i1, best.j0, best.j1);
    return best;
  }
  function kreis(L, weite, o) {
    const R = L.R;
    let best = null;
    for (let j = 1; j < R.nv; j += 2)
      for (let i = 1; i < R.nu; i += 2) {
        const k = j * R.nu + i;
        if (weite[k] < o.r[0]) continue;
        const q = { r: Math.min(o.r[1], weite[k]), m: R.ort(k), k },
          s = gilt(o, q, best);
        if (s > 0 && (!best || s > best.s)) best = { ...q, s };
      }
    if (best) best.r = Math.floor(best.r * 10) / 10;
    return best;
  }
  const rund = (m, r, n = 28) => Array.from({ length: n }, (_, i) => [m[0] + r * Math.cos((i / n) * 2 * Math.PI), m[1] + r * Math.sin((i / n) * 2 * Math.PI)]); // prettier-ignore
  function weich(L, erlaubt, r) {
    const R = L.R,
      zu = erlaubt.map(v => (v ? 0 : 1)),
      d = R.weite(zu),
      kern = d.map(v => (v > r ? 1 : 0));
    const K = new Uint8Array(R.n);
    let da = 0;
    for (let k = 0; k < R.n; k++) if (kern[k]) da = K[k] = 1;
    if (!da) return K;
    const e = R.weite(K),
      aus = new Uint8Array(R.n);
    for (let k = 0; k < R.n; k++) if (e[k] <= r - 0.5 * R.q && erlaubt[k]) aus[k] = 1;
    return aus;
  }
  // ---- the way ----
  // its queue: the cheapest first (t), each with its place k and what the way there cost (w). One for all ways, they are looked for one after the other
  let HK = new Int32Array(4096),
    HW = new Float64Array(4096),
    HT = new Float64Array(4096);
  const groesser = A => {
    const B = new A.constructor(2 * A.length);
    B.set(A);
    return B;
  };
  // o.hoehe: how high every cell of the raster lies (metres; a level place all at one height)
  const STEIGT = 4, // a metre up or down is worth so many metres of way round
    STUFE = 1, // … and that there is a step at all
    SANFT = 0.12; // where it climbs no more than this a way needs none
  // o.da: where a way lies already; on a slope it is a stair, and going up what is there costs next to nothing
  function weg(L, kosten, von, nach, o = {}) {
    const R = L.R,
      s = Math.max(1, Math.round(0.4 / R.q)),
      M = Math.floor(R.nu / s),
      N = Math.floor(R.nv / s),
      g = s * R.q,
      zelle = (i, j) => Math.min(R.nv - 1, j * s + (s >> 1)) * R.nu + Math.min(R.nu - 1, i * s + (s >> 1)),
      feld = (i, j) => kosten[zelle(i, j)],
      zu = p => [clamp(Math.floor((p[0] - R.u0) / g), 0, M - 1), clamp(Math.floor((p[1] - R.v0) / g), 0, N - 1)],
      A = zu(von),
      B = zu(nach),
      S = o.gerade ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], // prettier-ignore
      nS = S.length,
      n = M * N * nS,
      best = new Float32Array(n).fill(1e9),
      her = new Int32Array(n).fill(-1),
      knick = (o.knick ?? 1.2) / (nS === 8 ? 2 : 1),
      nah = o.nah ?? 0;
    let H = 0; // so many wait in the queue
    const setze = (i, k, w, t) => ((HK[i] = k), (HW[i] = w), (HT[i] = t)),
      rein = (k, w, t) => {
        if (H === HK.length) [HK, HW, HT] = [HK, HW, HT].map(groesser);
        let i = H++;
        while (i) {
          const p = (i - 1) >> 1;
          if (HT[p] <= t) break;
          setze(i, HK[p], HW[p], HT[p]);
          i = p;
        }
        setze(i, k, w, t);
      };
    // the first of the queue is taken out (read it before)
    const raus = () => {
      const k = HK[--H],
        w = HW[H],
        t = HT[H];
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= H) break;
        if (c + 1 < H && HT[c + 1] < HT[c]) c++;
        if (HT[c] >= t) break;
        setze(i, HK[c], HW[c], HT[c]);
        i = c;
      }
      setze(i, k, w, t);
    };
    const frei = (i, j) => o.frei[zelle(i, j)],
      da = (i, j) => !!o.da && !!o.da[zelle(i, j)],
      // what it costs to climb: nothing where a way needs no steps, and for a step by itself, on which one stumbles, something of its own
      // (jaeh: steeper than a stair there is no step one could climb – the way looks for where the land and the level place meet, or for room to go down in flights)
      steigt = (i, j, x, y, l) => {
        const dz = Math.abs(o.hoehe[zelle(x, y)] - o.hoehe[zelle(i, j)]),
          h = dz - SANFT * l;
        return h > 0 ? STEIGT * h + (h > 0.08 ? STUFE : 0) + (o.jaeh && dz > 0.5 * l ? 18 * (dz - 0.5 * l) : 0) : 0;
      };
    // how far a place lies from the goal (reckoned once: a way comes past it from many sides)
    const FERN = new Float64Array(M * N).fill(-1),
      fern = (i, j) => {
        const c = j * M + i;
        return FERN[c] < 0 ? (FERN[c] = Math.hypot(i - B[0], j - B[1])) : FERN[c];
      },
      rest = (i, j) => 0.3 * g * fern(i, j);
    for (let r = 0; r < nS; r++) {
      const k = (A[1] * M + A[0]) * nS + r;
      best[k] = 0;
      rein(k, 0, rest(...A));
    }
    let ziel = -1;
    while (H) {
      const k = HK[0],
        w = HW[0];
      raus();
      if (w > best[k] + 1e-4) continue;
      const r = k % nS,
        c = (k / nS) | 0,
        i = c % M,
        j = (c / M) | 0;
      if (fern(i, j) * g <= nah + 0.01) {
        ziel = k;
        break;
      }
      for (let t = 0; t < nS; t++) {
        const dr = Math.min((t - r + nS) % nS, (r - t + nS) % nS);
        if (dr > nS / 4) continue; // (nobody turns on the spot)
        const x = i + S[t][0],
          y = j + S[t][1];
        if (x < 0 || y < 0 || x >= M || y >= N) continue;
        const f = feld(x, y);
        if (!(f < 1e6)) continue;
        // (on ground that lies there already nobody counts the bends)
        const d = g * (S[t][0] && S[t][1] ? 1.414 : 1),
          v = w + f * d + dr * ((o.frei && frei(i, j)) || da(i, j) ? 0.04 : knick) + (o.hoehe ? steigt(i, j, x, y, d) * (da(i, j) && da(x, y) ? 0.2 : 1) : 0), // prettier-ignore
          l = (y * M + x) * nS + t;
        if (v < best[l] - 1e-4) {
          best[l] = v;
          her[l] = k;
          rein(l, v, v + rest(x, y));
        }
      }
    }
    if (ziel < 0) return null;
    const P = [];
    for (let k = ziel; k >= 0; k = her[k]) {
      const c = (k / nS) | 0;
      P.push([R.u0 + ((c % M) + 0.5) * g, R.v0 + (((c / M) | 0) + 0.5) * g]);
    }
    P.reverse();
    P[0] = von.slice();
    if (!nah) P[P.length - 1] = nach.slice();
    const w = best[ziel];
    // only the corners
    const Q = P.filter((p, i) => {
      if (!i || i === P.length - 1) return true;
      const a = P[i - 1],
        b = P[i + 1];
      return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6;
    });
    return Object.assign(Q, { kosten: w });
  }
  const laenge = L => L.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - L[i][0], p[1] - L[i][1]), 0);
  // a calculation in steps, done at once: what the generator says at last
  function ende(g) {
    for (;;) {
      const s = g.next();
      if (s.done) return s.value;
    }
  }
  return { kacheln, rechteck, kreis, rund, weich, weg, laenge, ende, segD: ENTRASTER.segD };
})();
