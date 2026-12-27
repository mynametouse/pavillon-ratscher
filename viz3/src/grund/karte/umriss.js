// ===================== planer, map: a border while it is being drawn (UMRISS, pure) =====================
// Points in metres, x east, y north, as GRUND wants them. Every function gives a new list back and leaves the old one alone, so that „undo“ is a list of old lists.
//   UMRISS.kanten(P, zu) → [{ i, a, b, l, m }]          sides with length and middle            UMRISS.kreuzungen(P, zu) → Set of the sides that cross another one
//   UMRISS.punktBei(P, q, r) → index | −1                UMRISS.kanteBei(P, zu, q, r) → { i, p, d } | null
//   UMRISS.einrasten(q, { punkte, ringe, r, rk }) → { p, art: 'punkt' | 'linie' } | null        the nearest official point within r, else the nearest line within rk
//   UMRISS.kanteWeg(P, i, d) → P     side i moved parallel by the part of d across it           UMRISS.winkel(a, v, q) → q turned into the nearest right angle (or 45°)
//   UMRISS.glatt(P, tol) → P         without doubles and without points that lie on a straight line
//   UMRISS.vereinige([ring …], tol) → { ring, loecher, teile: [0 | 1 …] } | null      parcels side by side as one outline; teile: 0 = belongs to the first one, 1 = lies apart
//   UMRISS.verlauf(stand) → { jetzt(), neu(stand), zurueck(), vor(), kannZurueck(), kannVor() }
import { GBFORM } from '../../gbau/gb_form.js';
export const UMRISS = (() => {
  const abst = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
    kreuz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function kanten(P, zu) {
    const n = P.length,
      out = [];
    for (let i = 0; i < (zu ? n : n - 1); i++) {
      const a = P[i],
        b = P[(i + 1) % n];
      out.push({ i, a, b, l: abst(a, b), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
    }
    return out;
  }
  function kreuzungen(P, zu) {
    const K = kanten(P, zu),
      S = new Set();
    for (let i = 0; i < K.length; i++)
      for (let j = i + 2; j < K.length; j++) {
        if (zu && i === 0 && j === K.length - 1) continue;
        const { a, b } = K[i],
          { a: c, b: d } = K[j];
        if (kreuz(a, b, c) * kreuz(a, b, d) < 0 && kreuz(c, d, a) * kreuz(c, d, b) < 0) (S.add(i), S.add(j));
      }
    return S;
  }
  function punktBei(P, q, r) {
    let k = -1,
      d = r;
    P.forEach((p, i) => {
      const e = abst(p, q);
      if (e <= d) ((d = e), (k = i));
    });
    return k;
  }
  function kanteBei(P, zu, q, r) {
    let best = null;
    for (const { i, a, b } of kanten(P, zu)) {
      const f = GBFORM.fuss(q, a, b);
      if (f.d <= (best ? best.d : r)) best = { i, p: f.p, d: f.d, t: f.t };
    }
    return best;
  }
  function einrasten(q, { punkte = [], ringe = [], r = 1, rk = r * 0.6 }) {
    let best = null,
      d = r;
    for (const p of punkte) {
      const e = abst(p, q);
      if (e < d) ((d = e), (best = p));
    }
    for (const R of ringe)
      for (const p of R) {
        const dx = p[0] - q[0],
          dy = p[1] - q[1];
        if (dx > d || dx < -d || dy > d || dy < -d) continue;
        const e = Math.hypot(dx, dy);
        if (e < d) ((d = e), (best = p));
      }
    if (best) return { p: [best[0], best[1]], art: 'punkt' };
    d = rk;
    for (const R of ringe) {
      const f = kanteBei(R, true, q, d);
      if (f) ((d = f.d), (best = f.p));
    }
    return best ? { p: best, art: 'linie' } : null;
  }
  function kanteWeg(P, i, d) {
    const n = P.length,
      j = (i + 1) % n,
      a = P[i],
      b = P[j],
      l = abst(a, b) || 1,
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l,
      w = d[0] * nx + d[1] * ny;
    return P.map((p, k) => (k === i || k === j ? [p[0] + nx * w, p[1] + ny * w] : p));
  }
  // a: the point drawn from, v: the one before it (none: against north)
  function winkel(a, v, q) {
    const w0 = v ? Math.atan2(a[1] - v[1], a[0] - v[0]) : 0,
      w = Math.atan2(q[1] - a[1], q[0] - a[0]) - w0,
      s = Math.PI / 4,
      z = w0 + Math.round(w / s) * s,
      l = (q[0] - a[0]) * Math.cos(z) + (q[1] - a[1]) * Math.sin(z);
    return [a[0] + Math.cos(z) * l, a[1] + Math.sin(z) * l];
  }
  function glatt(P, tol = 0.015) {
    let L = P.filter((p, i) => abst(p, P[(i + P.length - 1) % P.length]) > 0.01);
    for (let mal = 0; mal < 3; mal++) {
      const vor = L.length,
        Q = [];
      for (let i = 0; i < L.length; i++) {
        const a = Q.length ? Q[Q.length - 1] : L[L.length - 1],
          c = L[(i + 1) % L.length];
        // (the point goes when it lies on the line between its neighbours, and between them)
        const f = GBFORM.fuss(L[i], a, c);
        if (L.length - (i - Q.length) > 3 && f.d < tol && f.t > 0 && f.t < 1) continue;
        Q.push(L[i]);
      }
      L = Q;
      if (L.length === vor) break;
    }
    return L;
  }

  // ---------------- several parcels, one border ----------------
  // Neighbouring parcels share their sides exactly, except that one may have a point where the other runs straight on. So: the same corners get the same number, sides are cut at
  // every corner that lies on them, and what two parcels run along in opposite directions is inside and goes away. The rest is the border.
  function vereinige(ringe, tol = 0.03) {
    const V = [],
      G = new Map(),
      fach = v => Math.floor(v / (4 * tol));
    const nummer = p => {
      const i = fach(p[0]),
        j = fach(p[1]);
      let best = -1,
        d = tol;
      for (let a = i - 1; a <= i + 1; a++)
        for (let b = j - 1; b <= j + 1; b++)
          for (const k of G.get(a + ',' + b) || []) {
            const e = abst(V[k], p);
            if (e <= d) ((d = e), (best = k));
          }
      if (best >= 0) return best;
      V.push([p[0], p[1]]);
      const s = i + ',' + j;
      if (!G.has(s)) G.set(s, []);
      G.get(s).push(V.length - 1);
      return V.length - 1;
    };
    const R = ringe.map(P => {
      const Q = (GBFORM.kreuzt(P) ? P : flaeche(P) < 0 ? P.slice().reverse() : P).map(nummer);
      return Q.filter((k, i) => k !== Q[(i + Q.length - 1) % Q.length]);
    });
    if (R.some(Q => Q.length < 3)) return null;
    // cut every side at the corners that lie on it
    const K = new Map(); // 'a>b' → the parcels that run along there, mostly one (a side with a jog of centimetres in it may run to and fro)
    R.forEach((Q, r) =>
      Q.forEach((a, i) => {
        const b = Q[(i + 1) % Q.length],
          A = V[a],
          B = V[b],
          x0 = Math.min(A[0], B[0]) - tol,
          x1 = Math.max(A[0], B[0]) + tol,
          y0 = Math.min(A[1], B[1]) - tol,
          y1 = Math.max(A[1], B[1]) + tol,
          Z = [];
        V.forEach((p, k) => {
          if (k === a || k === b || p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) return;
          const f = GBFORM.fuss(p, A, B);
          if (f.d <= tol && f.t > 0 && f.t < 1) Z.push([f.t, k]);
        });
        const W = [a, ...Z.sort((p, q) => p[0] - q[0]).map(q => q[1]), b];
        for (let j = 0; j < W.length - 1; j++) {
          const s = W[j] + '>' + W[j + 1];
          if (K.has(s)) K.get(s).push(r);
          else K.set(s, [r]);
        }
      })
    );
    // who lies beside whom
    const gruppe = R.map((_, i) => i),
      wurzel = i => (gruppe[i] === i ? i : (gruppe[i] = wurzel(gruppe[i])));
    for (const [s, L] of K) {
      const [a, b] = s.split('>'),
        G2 = K.get(b + '>' + a);
      // (what runs there and what runs back go away in pairs)
      while (G2 && L.length && G2.length) gruppe[wurzel(L.pop())] = wurzel(G2.pop());
    }
    const teile = R.map((_, i) => (wurzel(i) === wurzel(0) ? 0 : 1)),
      raus = new Map();
    let zahl = 0;
    for (const [s, L] of K)
      for (const r of L) {
        if (teile[r]) continue;
        const [a, b] = s.split('>').map(Number);
        if (!raus.has(a)) raus.set(a, []);
        raus.get(a).push(b);
        zahl++;
      }
    // walk along what is left; where two ways lead on: the sharpest turn to the left stays with the same parcel
    const Z = [];
    for (const start of raus.keys())
      while (raus.get(start).length) {
        const Q = [start];
        let a = start,
          b = raus.get(start).pop(),
          wache = zahl + 5;
        while (b !== start && wache-- > 0) {
          Q.push(b);
          const N = raus.get(b);
          if (!N || !N.length) return null;
          let k = 0;
          if (N.length > 1) {
            const w = Math.atan2(V[a][1] - V[b][1], V[a][0] - V[b][0]);
            const dreh = c => {
              const q = w - Math.atan2(V[c][1] - V[b][1], V[c][0] - V[b][0]);
              return (q + 4 * Math.PI) % (2 * Math.PI);
            };
            N.forEach((c, i) => {
              if (dreh(c) < dreh(N[k])) k = i;
            });
          }
          a = b;
          b = N.splice(k, 1)[0];
        }
        if (wache <= 0) return null;
        Z.push(Q.map(i => V[i]));
      }
    Z.sort((p, q) => flaeche(q) - flaeche(p));
    if (!Z.length || flaeche(Z[0]) <= 0) return null;
    const ring = glatt(Z[0], tol / 2);
    if (GBFORM.kreuzt(ring)) return null;
    return { ring, loecher: Z.slice(1).filter(P => flaeche(P) < -0.5), teile };
  }
  function flaeche(P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  }

  // ---------------- back and forth ----------------
  function verlauf(stand, max = 300) {
    let L = [stand],
      i = 0;
    return {
      jetzt: () => L[i],
      neu(s) {
        L = [...L.slice(Math.max(0, i + 1 - max), i + 1), s];
        i = L.length - 1;
        return s;
      },
      // (while something is being dragged: the last state changes, no new one)
      statt(s) {
        L[i] = s;
        return s;
      },
      zurueck: () => (i ? L[--i] : null),
      vor: () => (i < L.length - 1 ? L[++i] : null),
      kannZurueck: () => i > 0,
      kannVor: () => i < L.length - 1,
    };
  }
  return { kanten, kreuzungen, punktBei, kanteBei, einrasten, kanteWeg, winkel, glatt, vereinige, flaeche, verlauf };
})();
