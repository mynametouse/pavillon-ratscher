// ===================== entwurf 14: outlines cut out of each other (ENTSCHNITT, pure) =====================
// A design is drawn on cells of up to half a metre. Where it meets what is there – the paving, the ways, the walls of today, whatever shape they have – its areas end at exactly that edge.
//   ENTSCHNITT.ohne(A, B)       → what is left of the outline A outside B: [[[x, y] …] …], counter-clockwise. Something in the middle of A: the outline runs round it, open by a hand's breadth
//   ENTSCHNITT.ohneAlle(A, L)   … outside all outlines of L
//   ENTSCHNITT.innen(A, B)      … inside B
// The way of Weiler and Atherton. Two edges that lie on each other (they do so all the time here) are what such a method trips over: B is moved by a millimetre, each corner another way,
// and what that leaves over is swept up.
import { GBFORM } from '../gbau/gb_form.js';
export const ENTSCHNITT = (() => {
  const { max, min, sin, hypot } = Math,
    MM = 1.1e-3,
    REST = 0.02, // m²: a splinter
    SPALT = 0.01;
  const flaeche = P =>
      P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) / 2,
    links = P => (flaeche(P) < 0 ? P.slice().reverse() : P),
    kasten = P => [min(...P.map(p => p[0])), max(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[1]))]; // prettier-ignore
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
          c = R[(i + 1) % R.length],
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
  const ruettle = P => P.map(([x, y], i) => [x + MM * sin(i * 12.99 + x * 4.1 + 1), y + MM * sin(i * 78.23 + y * 3.7 + 2)]); // prettier-ignore
  // B lies in the middle of A: a gap from its rightmost corner out over the edge of A
  function mitSpalt(B, bis) {
    let i = 0;
    B.forEach((p, k) => {
      if (p[0] > B[i][0]) i = k;
    });
    const [x, y] = B[i];
    return [...B.slice(0, i), [x, y - SPALT], [bis, y - SPALT], [bis, y + SPALT], [x, y + SPALT], ...B.slice(i + 1)];
  }
  function ohne(A0, B0) {
    const A = links(A0),
      KA = kasten(A),
      KB = kasten(B0);
    if (KB[0] > KA[1] || KB[1] < KA[0] || KB[2] > KA[3] || KB[3] < KA[2]) return [A];
    return schneide(A, ruettle(links(B0)), KA[1] + 1);
  }
  function schneide(A, B, bis) {
    const X = [];
    A.forEach((a, i) => {
      const b = A[(i + 1) % A.length],
        ux = b[0] - a[0],
        uy = b[1] - a[1];
      B.forEach((c, j) => {
        const d = B[(j + 1) % B.length],
          wx = d[0] - c[0],
          wy = d[1] - c[1],
          k = ux * wy - uy * wx;
        if (!k) return;
        const s = ((c[0] - a[0]) * wy - (c[1] - a[1]) * wx) / k,
          t = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / k;
        // rein: here A goes into B (which has its inside on the left)
        if (s > 0 && s < 1 && t > 0 && t < 1) X.push({ i, s, j, t, p: [a[0] + s * ux, a[1] + s * uy], rein: k < 0 });
      });
    });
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
  const ohneAlle = (A, L) => L.reduce((T, B) => T.flatMap(P => ohne(P, B)), [links(A)]);
  return { ohne, ohneAlle, innen };
})();
