// ===================== bau3d: lines and outlines on the ground (BAUZUG, pure) =====================
//   BAUZUG.rein(L, zu)              without points twice
//   BAUZUG.rund(L, r)               corners of a way rounded with radius r (as far as its pieces are long enough)
//   BAUZUG.dicht(L, q, zu)          no two points further apart than q
//   BAUZUG.zug(L, zu) → stations [{ p, m, s }]: p + m · d lies d metres to the left of both neighbours (a mitre), s metres along the line
//   BAUZUG.stueck(Z, i, d0, d1)     the piece i of a band between d0 and d1 to the left: 4 points, counter-clockwise (null: folded over)
//   BAUZUG.lage(Z, i) → (x, y) → [s, d]   where a point lies in piece i: along the line, and across (left +)
//   BAUZUG.einzug(P, d)             an outline (counter-clockwise) d metres further in, corner by corner; null: too narrow for it
export const BAUZUG = (() => {
  const { hypot, min, max, abs, sin, cos, acos, PI, ceil } = Math;
  const weg = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
  function rein(L, zu) {
    const R = [];
    for (const p of L) if (!R.length || weg(R[R.length - 1], p) > 0.03) R.push([p[0], p[1]]);
    if (zu && R.length > 3 && weg(R[0], R[R.length - 1]) < 0.03) R.pop();
    return R;
  }
  function rund(L0, r) {
    const L = rein(L0),
      R = [L[0]];
    for (let i = 1; i < L.length - 1; i++) {
      const a = L[i - 1],
        b = L[i],
        c = L[i + 1],
        la = weg(a, b),
        lc = weg(b, c),
        u = [(a[0] - b[0]) / la, (a[1] - b[1]) / la],
        v = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc],
        w = PI - acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1]))); // how far the line turns here
      if (w < 0.035) {
        R.push(b);
        continue;
      }
      const t = min(r * Math.tan(w / 2), 0.48 * la, 0.48 * lc),
        rr = t / Math.tan(w / 2),
        A = [b[0] + u[0] * t, b[1] + u[1] * t],
        sg = u[0] * v[1] - u[1] * v[0] > 0 ? -1 : 1, // the middle of the arc lies left (+) or right of the way
        d = [-u[0], -u[1]],
        M = [A[0] - d[1] * sg * rr, A[1] + d[0] * sg * rr],
        n = max(1, ceil(w / 0.2));
      for (let k = 0; k <= n; k++) {
        const g = (sg * w * k) / n,
          x = A[0] - M[0],
          y = A[1] - M[1];
        R.push([M[0] + x * cos(g) - y * sin(g), M[1] + x * sin(g) + y * cos(g)]);
      }
    }
    R.push(L[L.length - 1]);
    return rein(R);
  }
  function dicht(L, q, zu) {
    const R = [],
      n = L.length;
    for (let i = 0; i < n - (zu ? 0 : 1); i++) {
      const a = L[i],
        b = L[(i + 1) % n],
        k = max(1, ceil(weg(a, b) / q - 1e-6));
      for (let j = 0; j < k; j++) R.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
    }
    if (!zu) R.push(L[n - 1]);
    return R;
  }
  function zug(L, zu) {
    const n = L.length,
      Z = [];
    let s = 0;
    for (let i = 0; i < n + (zu ? 1 : 0); i++) {
      const p = L[i % n],
        a = zu || i > 0 ? L[(i - 1 + n) % n] : null,
        c = zu || i < n - 1 ? L[(i + 1) % n] : null;
      if (i) s += weg(L[i - 1], p);
      const ri = (u, v) => {
        const l = weg(u, v) || 1;
        return [(v[0] - u[0]) / l, (v[1] - u[1]) / l];
      };
      const e = a ? ri(a, p) : ri(p, c),
        f = c ? ri(p, c) : e,
        k = max(0.25, 1 + e[0] * f[0] + e[1] * f[1]); // (a hairpin: no spike a mile long)
      Z.push({ p, s, m: [-(e[1] + f[1]) / k, (e[0] + f[0]) / k] });
    }
    return Z;
  }
  const an = (z, d) => [z.p[0] + z.m[0] * d, z.p[1] + z.m[1] * d];
  function stueck(Z, i, d0, d1) {
    const Q = [an(Z[i], d0), an(Z[i + 1], d0), an(Z[i + 1], d1), an(Z[i], d1)];
    for (let k = 0; k < 4; k++) {
      const a = Q[k],
        b = Q[(k + 1) % 4],
        c = Q[(k + 2) % 4];
      if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-9) return null;
    }
    return Q;
  }
  function lage(Z, i) {
    const a = Z[i],
      b = Z[i + 1],
      l = weg(a.p, b.p) || 1,
      t = [(b.p[0] - a.p[0]) / l, (b.p[1] - a.p[1]) / l],
      ka = a.m[0] * t[0] + a.m[1] * t[1],
      kb = b.m[0] * t[0] + b.m[1] * t[1];
    return (x, y) => {
      const dx = x - a.p[0],
        dy = y - a.p[1],
        v = dy * t[0] - dx * t[1],
        u = dx * t[0] + dy * t[1],
        w = l + (kb - ka) * v;
      return [a.s + (l * (u - ka * v)) / (abs(w) < 1e-6 ? 1e-6 : w), v];
    };
  }
  function einzug(P, d) {
    const Z = zug(P, true).slice(0, P.length),
      Q = Z.map(z => an(z, d));
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        c = Q[i],
        e = Q[(i + 1) % P.length];
      if ((b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) <= 0) return null; // this side has turned round
    }
    return Q;
  }
  return { rein, rund, dicht, zug, stueck, lage, einzug, an, weg };
})();
