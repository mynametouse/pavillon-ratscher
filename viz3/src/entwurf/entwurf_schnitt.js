// ===================== entwurf 14: outlines cut out of each other (ENTSCHNITT, pure) =====================
// A design is drawn on cells of up to half a metre. Where it meets what is there – the paving, the ways, the walls of today, whatever shape they have – its areas end at exactly that edge.
//   ENTSCHNITT.ohne(A, B)       → what is left of the outline A outside B: [[[x, y] …] …], counter-clockwise. Something in the middle of A: the outline runs round it, open by a hand's breadth
//   ENTSCHNITT.ohneAlle(A, L)   … outside all outlines of L
//   ENTSCHNITT.innen(A, B)      … inside B
//   ENTSCHNITT.einfach(P)       an outline without the small loops where it crosses itself (points may bring a mark: [x, y, 1])
//   ENTSCHNITT.schlaufen(P)     … as the outlines it is made of, none of which crosses itself
// The way of Weiler and Atherton. Two edges that lie on each other (they do so all the time here) are what such a method trips over: B is moved by a millimetre, each corner another way,
// and what that leaves over is swept up.
import { GBFORM } from '../gbau/gb_form.js';
export const ENTSCHNITT = (() => {
  const { max, min, sin, hypot } = Math,
    MM = 1.1e-3,
    REST = 0.02, // m²: a splinter
    SPALT = 0.01;
  const links = P => (flaeche(P) < 0 ? P.slice().reverse() : P),
    fern = (K, M) => M[0] > K[1] || M[1] < K[0] || M[2] > K[3] || M[3] < K[2];
  function flaeche(P) {
    let s = 0;
    for (let i = 0, n = P.length; i < n; i++) {
      const [x, y] = P[i],
        [u, v] = P[i + 1 < n ? i + 1 : 0];
      s = s + x * v - u * y;
    }
    return s / 2;
  }
  function kasten(P) {
    let [a, b, c, d] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < P.length; i++) {
      const [x, y] = P[i];
      if (x < a) a = x;
      if (x > b) b = x;
      if (y < c) c = y;
      if (y > d) d = y;
    }
    return [a, b, c, d];
  }
  // without points on each other, on a straight line, at the tip of a thorn
  function sauber(P) {
    let Q = P;
    for (let r = 0; r < 4; r++) {
      const n = Q.length;
      if (n < 3) return [];
      const R = [];
      for (const p of Q) {
        const v = R[R.length - 1];
        if (!v || hypot(p[0] - v[0], p[1] - v[1]) > 0.01) R.push(p);
      }
      while (R.length > 2 && hypot(R[0][0] - R[R.length - 1][0], R[0][1] - R[R.length - 1][1]) <= 0.01) R.pop();
      Q = [];
      for (let i = 0; i < R.length; i++) {
        const a = Q.length ? Q[Q.length - 1] : R[R.length - 1],
          b = R[i],
          // (the last one meets what is left of the beginning: a thorn that began there is gone)
          c = i + 1 < R.length ? R[i + 1] : Q[0] || R[0],
          l = hypot(c[0] - a[0], c[1] - a[1]),
          kreuz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
          zurueck = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0,
          quer = l > 1e-6 ? Math.abs(kreuz) / l : 0;
        if (quer < 0.004 && (!zurueck || l < 0.01)) continue;
        // (a thorn: out and back on nearly the same line)
        if (zurueck && Math.abs(kreuz) < 0.006 * max(hypot(b[0] - a[0], b[1] - a[1]), hypot(c[0] - b[0], c[1] - b[1]))) continue; // prettier-ignore
        Q.push(b);
      }
      if (Q.length === n) break;
    }
    return Q.length < 3 ? [] : Q;
  }
  // where the edges of an outline cross: { i, j, p } – edge i and edge j, from the one before it on
  function kreuzung(L, ab = 0) {
    const n = L.length;
    for (let i = ab; i < n - 2; i++) {
      const a = L[i],
        b = L[i + 1],
        ux = b[0] - a[0],
        uy = b[1] - a[1];
      for (let j = i + 2; j < n; j++) {
        if (!i && j === n - 1) continue;
        const c = L[j],
          d = L[(j + 1) % n],
          wx = d[0] - c[0],
          wy = d[1] - c[1],
          k = ux * wy - uy * wx;
        if (Math.abs(k) < 1e-12) continue;
        const s = ((c[0] - a[0]) * wy - (c[1] - a[1]) * wx) / k,
          t = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / k;
        if (s > 1e-9 && s < 1 - 1e-9 && t > 1e-9 && t < 1 - 1e-9) return { i, j, p: [a[0] + s * ux, a[1] + s * uy] };
      }
    }
    return null;
  }
  // the two halves of an outline on either side of a crossing, the larger one first
  function halbiert(L, X) {
    const p = L.some(q => q.length > 2) ? [...X.p, 1] : X.p;
    return [
      [p, ...L.slice(X.i + 1, X.j + 1)],
      [p, ...L.slice(X.j + 1), ...L.slice(0, X.i + 1)],
    ].sort((a, b) => Math.abs(flaeche(b)) - Math.abs(flaeche(a)));
  }
  function einfach(P, klein = 0.6) {
    let L = P,
      ab = 0;
    for (let r = 0; r < 40; r++) {
      const X = kreuzung(L, ab);
      if (!X) return L;
      const [g, k] = halbiert(L, X);
      // (two real halves with a waist between them: that is what it is)
      if (flaeche(k) * flaeche(g) > 0 && Math.abs(flaeche(k)) > klein) ab = X.i + 1;
      else {
        L = g;
        ab = 0;
      }
    }
    return L;
  }
  function schlaufen(P) {
    const s = Math.sign(flaeche(P)),
      aus = [],
      teil = (L, r) => {
        const X = r < 40 && kreuzung(L);
        if (X) halbiert(L, X).forEach(T => teil(T, r + 1));
        else if (flaeche(L) * s > REST) aus.push(L);
      };
    teil(P, 0);
    return aus;
  }
  const ruettle = (P, k = 0) => P.map(([x, y], i) => [x + MM * sin(i * 12.99 + x * 4.1 + 1 + k * 2.3), y + MM * sin(i * 78.23 + y * 3.7 + 2 + k * 2.3)]); // prettier-ignore
  // B lies in the middle of A: a gap from its rightmost corner out over the edge of A
  function mitSpalt(B, bis) {
    let i = 0;
    B.forEach((p, k) => {
      if (p[0] > B[i][0]) i = k;
    });
    const [x, y] = B[i];
    return [...B.slice(0, i), [x, y - SPALT], [bis, y - SPALT], [bis, y + SPALT], [x, y + SPALT], ...B.slice(i + 1)];
  }
  function ohne(A0, B0, k = 0) {
    const A = links(A0),
      KA = kasten(A);
    return fern(KA, kasten(B0)) ? [A] : schneide(A, ruettle(links(B0), k), KA[1] + 1);
  }
  function schneide(A, B, bis) {
    const X = [],
      n = B.length,
      KB = kasten(B),
      BX = new Float64Array(n + 1),
      BY = new Float64Array(n + 1);
    for (let j = 0; j <= n; j++) [BX[j], BY[j]] = B[j % n];
    for (let i = 0; i < A.length; i++) {
      const [ax, ay] = A[i],
        [bx, by] = A[(i + 1) % A.length],
        // (only edges whose boxes touch can cross, and most pairs are far from each other)
        x0 = min(ax, bx) - 1e-6,
        x1 = max(ax, bx) + 1e-6,
        y0 = min(ay, by) - 1e-6,
        y1 = max(ay, by) + 1e-6;
      if (x0 > KB[1] || x1 < KB[0] || y0 > KB[3] || y1 < KB[2]) continue;
      const ux = bx - ax,
        uy = by - ay;
      for (let j = 0; j < n; j++) {
        const cx = BX[j],
          cy = BY[j],
          dx = BX[j + 1],
          dy = BY[j + 1];
        if ((cx < x0 && dx < x0) || (cx > x1 && dx > x1) || (cy < y0 && dy < y0) || (cy > y1 && dy > y1)) continue;
        const wx = dx - cx,
          wy = dy - cy,
          k = ux * wy - uy * wx;
        if (!k) continue;
        const s = ((cx - ax) * wy - (cy - ay) * wx) / k,
          t = ((cx - ax) * uy - (cy - ay) * ux) / k;
        // rein: here A goes into B (which has its inside on the left)
        if (s > 0 && s < 1 && t > 0 && t < 1) X.push({ i, s, j, t, p: [ax + s * ux, ay + s * uy], rein: k < 0 });
      }
    }
    if (!X.length) {
      if (GBFORM.drin(B, ...A[0])) return [];
      return GBFORM.drin(A, ...B[0]) && bis < 1e8 ? schneide(A, mitSpalt(B, bis), 1e9) : [A];
    }
    const kette = (P, i, s, wo) =>
        P.flatMap((p, k) => [{ p }, ...X.filter(x => x[i] === k).sort((a, b) => a[s] - b[s]).map(x => ({ p: x.p, x }))]).map((e, k) => (e.x && (e.x[wo] = k), e)), // prettier-ignore
      LA = kette(A, 'i', 's', 'a'),
      LB = kette(B, 'j', 't', 'b'),
      offen = new Set(X.filter(x => !x.rein)),
      aus = [];
    // from where A comes out of B along A to where it goes in again, there back along B
    while (offen.size) {
      const start = offen.values().next().value,
        P = [];
      let x = start,
        n = 0;
      const lauf = (L, k, r) => {
        for (let z = 0; z < L.length; z++) {
          k = (k + r + L.length) % L.length;
          if (L[k].x) return L[k].x;
          P.push(L[k].p);
        }
        return start;
      };
      do {
        offen.delete(x);
        P.push(x.p);
        x = lauf(LA, x.a, 1);
        P.push(x.p);
        x = lauf(LB, x.b, -1);
      } while (x !== start && ++n <= X.length);
      const Q = sauber(P);
      if (Q.length && flaeche(Q) > REST) aus.push(Q);
    }
    return aus;
  }
  // (what lies outside B has its inside on the other hand)
  function innen(A0, B0) {
    const A = links(A0),
      B = ruettle(links(B0)),
      drin = p => GBFORM.drin(B, ...p);
    if (A.every(drin) && !B.some(p => GBFORM.drin(A, ...p))) return [A];
    const T = schneide(A, B.slice().reverse(), 1e9);
    // (no edge crosses another: all of it lies in B, or B in it, or they are strangers)
    return T.length === 1 && T[0] === A ? (GBFORM.drin(A, ...B[0]) ? [B] : []) : T;
  }
  // (most of what stands on a plot is far from this one area: the box of each of its pieces is made once, not for all of them)
  function ohneAlle(A, L) {
    let T = [links(A)],
      K = T.map(kasten);
    let nr = 0; // (two houses wall to wall share a corner: each is shaken its own way, or the second cut meets the corner the first one left exactly)
    for (const B of L) {
      const KB = kasten(B);
      if (K.every(k => fern(k, KB))) continue;
      T = T.flatMap((P, i) => (fern(K[i], KB) ? [P] : ohne(P, B, nr)));
      nr++;
      K = T.map(kasten);
    }
    return T;
  }
  return { ohne, ohneAlle, innen, einfach, schlaufen };
})();
