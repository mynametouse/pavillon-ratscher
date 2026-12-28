// ===================== planer: hedges in the heights above the ground (STREIFEN, pure) =====================
// Seen from above a hedge is a band: half a metre to four wide, as high all along, with low ground on both sides. Every cell of such narrow things votes for the lines that run through
// it; the line with the longest stretch of cells is a hedge if its measures are one's. Then its cells are gone, and the next line is looked for.
//   STREIFEN.suche(R, { zu, Z, grenze }) → [{ linie: [[x, y] …], breite, hoehe, sicher }]      R: oberflaeche.js, zu: the roofs, in the cells of Z (wipfel.js)
//   STREIFEN.abstand(linie, x, y) → metres to the line       .tief(mask, b, h) → how far every set cell is from the next one that is not, in cells
import { GBFORM } from '../../gbau/gb_form.js';
import { HECKEN } from '../baeume/baeume_hecken.js';
export const STREIFEN = (() => {
  const { min, max, abs, hypot, floor, ceil, round, sin, cos, PI, SQRT2 } = Math,
    UNTEN = 0.6, // m: lower is a bed
    OBEN = 5, // m: higher is a row of trees
    BREIT = 1.9, // m: half as wide at most
    LANG = 3, // m: shorter is a bush
    RAND = 3, // m: a hedge may stand so far beyond the border
    LUECKE = 0.8, // m: a gate or a thin place in it …
    KRONE = 7, // … and the crown of a tree that stands in it
    WINKEL = 90, // directions
    SPALT = 0.25, // m between two parallel lines
    r2 = v => round(v * 100) / 100,
    mitte = (A, t = 0.5) => [...A].sort((p, q) => p - q)[min(A.length - 1, floor(A.length * t))];

  const abstand = (L, x, y) => {
    let d = 1e9;
    for (let i = 1; i < L.length; i++) d = min(d, HECKEN.abst(L[i - 1], L[i], x, y));
    return d;
  };
  function tief(M, b, h) {
    const D = new Float32Array(b * h);
    for (let i = 0; i < D.length; i++) D[i] = M[i] ? 1e6 : 0;
    const lauf = (von, bis, st) => {
      for (let y = st > 0 ? 0 : h - 1; y >= 0 && y < h; y += st)
        for (let x = von; x !== bis; x += st) {
          const i = y * b + x;
          if (!D[i]) continue;
          const an = (p, q) => (p < 0 || q < 0 || p >= b || q >= h ? 0 : D[q * b + p]);
          D[i] = min(
            D[i],
            an(x - st, y) + 1,
            an(x, y - st) + 1,
            an(x - st, y - st) + SQRT2,
            an(x + st, y - st) + SQRT2
          );
        }
    };
    lauf(0, b, 1);
    lauf(b - 1, -1, -1);
    return D;
  }
  // everything within r cells of a set cell; and the same back again: gaps closed
  const weiter = (M, b, h, r) => tief(M.map(v => 1 - v), b, h).map(d => (d <= r ? 1 : 0)); // prettier-ignore
  const zugemacht = (M, b, h, r) => weiter(weiter(M, b, h, r).map(v => 1 - v), b, h, r).map(v => 1 - v); // prettier-ignore

  function suche(R, { zu, Z, grenze }) {
    if (R.m > 0.6) return []; // (a hedge is one cell wide there: too little to tell it from a wall)
    // only the property and a little around it
    const [gx0, gx1, gy0, gy1] = GBFORM.kasten(grenze),
      m = R.m,
      i0 = max(0, floor((gx0 - RAND - 1 - R.x0) / m)),
      j0 = max(0, floor((R.y1 - gy1 - RAND - 1) / m)),
      b = min(R.b, ceil((gx1 + RAND + 1 - R.x0) / m)) - i0,
      h = min(R.h, ceil((R.y1 - gy0 + RAND + 1) / m)) - j0;
    if (b < 8 || h < 8) return [];
    const x0 = R.x0 + i0 * m,
      y1 = R.y1 - j0 * m,
      H = new Float32Array(b * h),
      da = new Uint8Array(b * h);
    for (let j = 0, i = 0; j < h; j++)
      for (let x = 0; x < b; x++, i++) {
        const v = R.H[(j + j0) * R.b + x + i0];
        H[i] = v > 0 && !zu[floor((j + j0) / Z.f) * Z.b + floor((x + i0) / Z.f)] ? v : 0;
        if (H[i] > UNTEN) da[i] = 1;
      }
    const V = zugemacht(da, b, h, 1.01),
      halb = tief(V, b, h),
      // what is wide is a tree or a thicket, with a little rim
      kern = tief(zugemacht(da, b, h, 0.5 / m), b, h).map(d => (d * m > BREIT ? 1 : 0)),
      breit = weiter(kern, b, h, (BREIT + 0.3) / m),
      // a band is there with something behind it on both sides, a fence board or a roof's rim is not
      dick = weiter(halb.map(d => (d >= 1.9 ? 1 : 0)), b, h, 2.3); // prettier-ignore
    let P = [];
    for (let i = 0; i < b * h; i++)
      if (V[i] && !breit[i] && dick[i] && H[i] < OBEN) P.push([x0 + ((i % b) + 0.5) * m, y1 - (floor(i / b) + 0.5) * m]); // prettier-ignore
    const zelle = (x, y) => {
        const u = floor((x - x0) / m),
          v = floor((y1 - y) / m);
        return u >= 0 && v >= 0 && u < b && v < h ? v * b + u : -1;
      },
      steht = (x, y) => V[zelle(x, y)] === 1,
      unterKrone = (x, y) => breit[zelle(x, y)] === 1;

    // ---------------- votes: (direction, distance from the middle) ----------------
    const cx = x0 + (b * m) / 2,
      cy = y1 - (h * m) / 2,
      N = ceil((hypot(b, h) * m) / SPALT) + 4,
      CS = Array.from({ length: WINKEL }, (_, t) => [cos((t * PI) / WINKEL), sin((t * PI) / WINKEL)]),
      stimmen = new Int32Array(WINKEL * N),
      zaehle = (Q, plus) => {
        for (const [x, y] of Q)
          for (let t = 0; t < WINKEL; t++) stimmen[t * N + round(((x - cx) * CS[t][0] + (y - cy) * CS[t][1]) / SPALT + N / 2)] += plus; // prettier-ignore
      };
    zaehle(P, 1);
    // along the line with the normal (c, s) at the distance r: its longest stretch of cells
    function strecke(c, s, r) {
      const A = [];
      for (const [x, y] of P) if (abs((x - cx) * c + (y - cy) * s - r) < 0.5) A.push((y - cy) * c - (x - cx) * s);
      if (A.length < 12) return null;
      A.sort((p, q) => p - q);
      const ort = t => [cx + r * c - t * s, cy + r * s + t * c],
        // over a gap: only through the crown of a tree
        krone = (p, q) => {
          let n = 0,
            k = 0;
          for (let t = p + 0.2; t < q - 0.1; t += 0.25, n++) if (unterKrone(...ort(t))) k++;
          return q - p < KRONE && k > 0.8 * n;
        };
      let best = null,
        a = 0;
      for (let k = 1; k <= A.length; k++) {
        if (k < A.length && (A[k] - A[k - 1] < LUECKE || krone(A[k - 1], A[k]))) continue;
        if (!best || k - a > best.n) best = { n: k - a, a: A[a], b: A[k - 1] };
        a = k;
      }
      return best;
    }
    const L = [];
    for (let runde = 0; runde < 60 && P.length > 12; runde++) {
      const K = [];
      for (let t = 0; t < WINKEL; t++)
        for (let q = 1, i = t * N + 1; q < N - 1; q++, i++) {
          const v = stimmen[i - 1] + stimmen[i] + stimmen[i + 1];
          if (v > 24) K.push([v, t, q]);
        }
      K.sort((p, q) => q[0] - p[0]);
      let best = null;
      const schon = [];
      for (const [v, t, q] of K) {
        if (schon.length >= 12 || (best && v < best.n)) break;
        if (schon.some(([, T, Q]) => min(abs(T - t), WINKEL - abs(T - t)) < 3 && abs(Q - q) < 4)) continue;
        schon.push([v, t, q]);
        const r = (q - N / 2) * SPALT,
          z = strecke(...CS[t], r);
        if (z && (!best || z.n > best.n)) best = { ...z, w: (t * PI) / WINKEL, r };
      }
      if (!best || best.b - best.a < 2) break;
      // set right by its own cells
      let { w, r } = best;
      for (let mal = 0; mal < 3; mal++) {
        const c = cos(w),
          s = sin(w),
          Q = P.map(([x, y]) => [(x - cx) * c + (y - cy) * s - r, (y - cy) * c - (x - cx) * s]).filter(([u, t]) => abs(u) < 0.8 && t > best.a - 0.3 && t < best.b + 0.3), // prettier-ignore
          mu = Q.reduce((a, p) => a + p[0], 0) / Q.length,
          mt = Q.reduce((a, p) => a + p[1], 0) / Q.length,
          k = Q.reduce((a, p) => a + (p[0] - mu) * (p[1] - mt), 0) / max(1e-6, Q.reduce((a, p) => a + (p[1] - mt) ** 2, 0)); // prettier-ignore
        r += mu - k * mt;
        w -= max(-0.05, min(0.05, k));
        best = { ...best, ...strecke(cos(w), sin(w), r) };
      }
      const q = miss(cos(w), sin(w), r, best);
      if (q) L.push(q);
      // its cells are used up
      const c = cos(w),
        s = sin(w),
        halbe = max(0.8, (q ? q.breite : 0) / 2 + 0.4),
        weg = p => abs((p[0] - cx) * c + (p[1] - cy) * s - r) < halbe && (t => t > best.a - 0.3 && t < best.b + 0.3)((p[1] - cy) * c - (p[0] - cx) * s), // prettier-ignore
        W = P.filter(weg);
      if (!W.length) break;
      zaehle(W, -1);
      P = P.filter(p => !weg(p));
    }

    // ---------------- its measures, across every 25 cm ----------------
    // how many metres the ground needs to fall from 0.8 of the height to 0.3 of it, on the steeper side
    function fall(ort, t, d, z) {
      const roh = q => {
          const [x, y] = ort(t, q),
            v = R.H[floor((R.y1 - y) / m) * R.b + floor((x - R.x0) / m)];
          return v === v ? v : 0;
        },
        seite = k => {
          let o = 0;
          for (let q = 0; q < 4; q += 0.125) {
            const v = max(roh(d + k * q), roh(d + k * (q + 0.125)));
            if (v >= 0.8 * z) o = q;
            else if (v < 0.3 * z && q > 0.2) return q - o;
          }
          return 9;
        };
      return min(seite(1), seite(-1));
    }
    function miss(c, s, r, { a, b: e }) {
      const ort = (t, q = 0) => [cx + (r + q) * c - t * s, cy + (r + q) * s + t * c],
        B = [],
        HO = [],
        FA = [],
        MI = [];
      let n = 0;
      for (let t = a + 0.125; t < e; t += 0.25) {
        if (unterKrone(...ort(t))) continue;
        n++;
        let u = 0,
          v = 0;
        while (u < 3 && steht(...ort(t, u + 0.125))) u += 0.125;
        while (v < 3 && steht(...ort(t, -v - 0.125))) v += 0.125;
        if (!(u + v)) continue;
        B.push(u + v);
        MI.push((u - v) / 2);
        let z = 0;
        for (let q = -v; q <= u; q += 0.125) z = max(z, H[zelle(...ort(t, q))] || 0);
        HO.push(z);
        FA.push(fall(ort, t, (u - v) / 2, z));
      }
      if (B.length < 8) return null;
      const l = e - a,
        breite = mitte(B),
        hoehe = mitte(HO),
        ungleich = (mitte(HO, 0.8) - mitte(HO, 0.2)) / hoehe,
        d = mitte(MI);
      if (l < LANG || breite < 0.45 || breite > 2 * BREIT || l < 3 * breite || breite > max(1.3, 1.5 * hoehe))
        return null;
      // (a mound of earth has no walls)
      if (mitte(FA) > max(0.8, 0.4 * hoehe)) return null;
      if (B.length < 0.85 * n || ungleich > (l < 6 ? 0.35 : 0.5) || hoehe > OBEN - 0.4) return null;
      return { a: ort(a, d), b: ort(e, d), breite, hoehe, s: 1, l };
    }
    // ---------------- pieces that meet, if they are about as high ----------------
    const raus = [];
    while (L.length) {
      const G = [L.shift()];
      for (let i = 0; i < L.length; i++) if (abs(L[i].hoehe - G[0].hoehe) < 0.5) G.push(...L.splice(i--, 1));
      raus.push(...HECKEN.verbinde(G.map(g => ({ ...g, s: g.hoehe }))));
    }
    return raus
      .map(({ p, breite, s, l }) => ({
        linie: p.map(q => q.map(r2)),
        breite: round(breite * 10) / 10,
        hoehe: round(s * 10) / 10,
        // (a wall with ivy looks the same from above; what is slim and short is more often something else)
        sicher: r2(max(0.4, min(0.85, 0.4 + 0.035 * min(10, l) + (breite < 0.7 ? -0.1 : breite < 1.5 ? 0.1 : 0)))),
      }))
      .filter(q => q.linie.some((p, i) => i && [0.2, 0.5, 0.8].some(t => GBFORM.abstand(grenze, p[0] + (q.linie[i - 1][0] - p[0]) * t, p[1] + (q.linie[i - 1][1] - p[1]) * t) > -1.6))); // prettier-ignore
  }
  return { suche, abstand, tief };
})();
