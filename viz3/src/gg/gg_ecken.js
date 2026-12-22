// ===================== luftbild (22.12.2026): lines whose corners are moved – the plot's border, a fence (GGECKEN, pure) =====================
// Points are [x, y] in metres; zu: the line is closed (the border). Used by gg/gg_luftbild.js; nothing here knows the page.
//   GGECKEN.vereinfacht(P, tol, zu)   the same outline with only the corners it needs (none further than tol from it)
//   GGECKEN.flaeche(P) · .umfang(P, zu)
//   GGECKEN.nah(P, zu, q, m)          { ecke: i } a corner within m of q, else { kante: k, p, t } the nearest place on a side within m, else null
//   GGECKEN.mit(P, k, q) · .ohne(P, i, zu)   a corner more after side k · one less (null: too few would be left)
//   GGECKEN.kreuzt(P, zu)             does the line cross itself
//   GGECKEN.tor(Palt, s, Pneu)        a gate s metres along the old line: how far along the new one, at the same spot
export const GGECKEN = (() => {
  const abst = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  // the foot of q on the side a–b: distance, place, share
  function fuss(q, a, b) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-12))),
      p = [a[0] + dx * t, a[1] + dy * t];
    return { d: abst(q, p), p, t };
  }
  const seiten = (P, zu) => (zu ? P.length : P.length - 1);
  // Douglas–Peucker on a chain; both ends stay
  function kette(L, tol) {
    if (L.length < 3) return L.slice();
    let best = 0,
      bi = -1;
    const a = L[0],
      b = L[L.length - 1];
    for (let i = 1; i < L.length - 1; i++) {
      const d = abst(a, b) < 1e-9 ? abst(L[i], a) : fuss(L[i], a, b).d;
      if (d > best) {
        best = d;
        bi = i;
      }
    }
    if (best <= tol) return [a, b];
    return kette(L.slice(0, bi + 1), tol).concat(kette(L.slice(bi), tol).slice(1));
  }
  function vereinfacht(P, tol = 0.3, zu = true) {
    const Q = P.map(p => [p[0], p[1]]);
    if (!zu) return kette(Q, tol);
    if (Q.length < 5) return Q;
    // a closed outline: cut at its two corners furthest apart
    let i0 = 0,
      i1 = 1,
      far = -1;
    for (let i = 0; i < Q.length; i++)
      for (let j = i + 1; j < Q.length; j++)
        if (abst(Q[i], Q[j]) > far) {
          far = abst(Q[i], Q[j]);
          i0 = i;
          i1 = j;
        }
    const A = kette(Q.slice(i0, i1 + 1), tol),
      B = kette(Q.slice(i1).concat(Q.slice(0, i0 + 1)), tol),
      R = A.slice(0, -1).concat(B.slice(0, -1));
    return R.length >= 3 ? R : Q;
  }
  function flaeche(P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(s) / 2;
  }
  function umfang(P, zu = true) {
    let s = 0;
    for (let k = 0; k < seiten(P, zu); k++) s += abst(P[k], P[(k + 1) % P.length]);
    return s;
  }
  function nah(P, zu, q, m) {
    let ei = -1,
      ed = m;
    P.forEach((p, i) => {
      const d = abst(p, q);
      if (d <= ed) {
        ed = d;
        ei = i;
      }
    });
    if (ei >= 0) return { ecke: ei };
    let best = null;
    for (let k = 0; k < seiten(P, zu); k++) {
      const f = fuss(q, P[k], P[(k + 1) % P.length]);
      if (f.d <= m && (!best || f.d < best.d)) best = { kante: k, p: f.p, t: f.t, d: f.d };
    }
    return best;
  }
  const mit = (P, k, q) => [...P.slice(0, k + 1), [q[0], q[1]], ...P.slice(k + 1)];
  const ohne = (P, i, zu) => (P.length <= (zu ? 3 : 2) ? null : P.filter((_, j) => j !== i));
  function kreuzt(P, zu = true) {
    const n = seiten(P, zu),
      ori = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let i = 0; i < n; i++)
      for (let j = i + 2; j < n; j++) {
        if (zu && i === 0 && j === n - 1) continue; // neighbours round the end
        const a = P[i],
          b = P[(i + 1) % P.length],
          c = P[j],
          d = P[(j + 1) % P.length];
        if (ori(a, b, c) * ori(a, b, d) < 0 && ori(c, d, a) * ori(c, d, b) < 0) return true;
      }
    return false;
  }
  function tor(A, s, B) {
    if (s == null) return null;
    let r = s,
      p = A[A.length - 1];
    for (let k = 0; k < A.length - 1; k++) {
      const L = abst(A[k], A[k + 1]);
      if (r <= L) {
        p = [A[k][0] + ((A[k + 1][0] - A[k][0]) * r) / (L || 1), A[k][1] + ((A[k + 1][1] - A[k][1]) * r) / (L || 1)];
        break;
      }
      r -= L;
    }
    let weg = 0,
      best = { d: 1e9, s: 0 };
    for (let k = 0; k < B.length - 1; k++) {
      const f = fuss(p, B[k], B[k + 1]),
        L = abst(B[k], B[k + 1]);
      if (f.d < best.d) best = { d: f.d, s: weg + f.t * L };
      weg += L;
    }
    return weg < 1.4 ? null : Math.max(0.6, Math.min(weg - 0.6, best.s));
  }
  return { vereinfacht, flaeche, umfang, nah, mit, ohne, kreuzt, tor, fuss };
})();
