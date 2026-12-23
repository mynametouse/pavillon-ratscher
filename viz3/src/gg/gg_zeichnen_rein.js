// ===================== natur-wege 3: the stroke of a hand calmed, points on a line (GGZREIN, pure) =====================
// What gg/gg_zeichnen.js needs beside gb_form.js. A line L is points [x, y], a form's points p are [x, y, s?] (s = 1: a sharp corner), zu: closed.
//   GGZREIN.ruhig(roh, q, zu)        the hand's stroke in even steps of q metres, its trembling gone; both ends stay where the hand put them
//   GGZREIN.anpassen(L, tol, zu)     few points, evenly spread and closer in tight bends, whose smooth line keeps within tol of L
//   GGZREIN.vonHand(roh, wpp, zu)    both: a stroke drawn with wpp metres per pixel → points p, or null (too short to be meant)
//   GGZREIN.schleife(L)              a closed stroke whose end runs over its beginning: cut where it crosses itself
//   GGZREIN.mitten(p, zu)            the middle of every span on the smooth line [[x, y] …] (span i: from point i to the next)
//   GGZREIN.auf(p, zu, q)            the nearest place on the smooth line: { p, d, i: its span, s: metres along, G }
//   GGZREIN.dazu(p, i, q) .ohne(p, i, zu) .ecke(p, i)   one point more after i · one less (null: too few) · sharp or round
//   GGZREIN.ruhiger(p, zu) .geschwungener(p, zu, k)     calmer · livelier; ends stay, points are chosen anew
//   GGZREIN.magnet(q, D, tol)        D: other ways [{ id, L, b }] → { p, id, ende } the place on one that catches q, or null
//   GGZREIN.tuer(q, D, tol)          D: doors [{ id, p: its middle on the wall's face, v: the way out of it, unit }] → { p, id, tuer: d } or null
//   GGZREIN.zurTuer(p, i, d)         the points p with their beginning (i = 0) or end (i = 1) led straight up to the door d
//   GGZREIN.vorWand(a, b, P)         where the way from a (outside) to b first meets the outline P: a door's place on the wall's face
import { GBFORM } from '../gbau/gb_form.js';
export const GGZREIN = (() => {
  const F = GBFORM,
    abst = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r3 = v => Math.round(v * 1000) / 1000;
  // the place s metres along a line
  function lauf(L, zu) {
    const Q = zu ? [...L, L[0]] : L,
      S = [0];
    for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + abst(Q[i - 1], Q[i]));
    const G = S[S.length - 1];
    return {
      G,
      bei(s) {
        s = zu ? ((s % G) + G) % G : clamp(s, 0, G);
        let a = 0,
          b = Q.length - 1;
        while (b - a > 1) {
          const m = (a + b) >> 1;
          if (S[m] <= s) a = m;
          else b = m;
        }
        const t = (s - S[a]) / (S[b] - S[a] || 1);
        return [Q[a][0] + (Q[b][0] - Q[a][0]) * t, Q[a][1] + (Q[b][1] - Q[a][1]) * t];
      },
    };
  }
  function gleich(L, q, zu) {
    const Z = lauf(L, zu),
      n = Math.max(zu ? 6 : 1, Math.round(Z.G / q)),
      out = [];
    for (let i = 0; i < n + (zu ? 0 : 1); i++) out.push(Z.bei((Z.G * i) / n));
    return out;
  }
  // each point towards the middle of its neighbours, mal times
  function weich(L, zu, mal) {
    let A = L;
    const n = L.length;
    for (let m = 0; m < mal; m++)
      A = A.map((q, i) => {
        if (!zu && (i === 0 || i === n - 1)) return q;
        const a = A[(i + n - 1) % n],
          b = A[(i + 1) % n];
        return [q[0] * 0.5 + (a[0] + b[0]) * 0.25, q[1] * 0.5 + (a[1] + b[1]) * 0.25];
      });
    return A;
  }
  function sauber(roh) {
    const L = [];
    for (const q of roh || [])
      if (
        Array.isArray(q) &&
        Number.isFinite(q[0]) &&
        Number.isFinite(q[1]) &&
        (!L.length || abst(L[L.length - 1], q) > 0.02)
      )
        L.push([q[0], q[1]]);
    return L;
  }
  function ruhig(roh, q = 0.25, zu = false, mal = 10) {
    const L = sauber(roh);
    if (L.length < 2 || (zu && L.length < 3)) return L;
    // (a closed one is smoothed over its seam, but for a short stroke still under way too much would be lost)
    return weich(gleich(L, q, zu), zu, mal);
  }
  // where the first third of a stroke is crossed by its last third the loop is closed: what sticks out goes
  function schleife(L) {
    const n = L.length,
      w = Math.floor(n / 3);
    if (n < 8) return L;
    for (let i = 0; i < w; i++)
      for (let j = n - 2; j > n - 1 - w && j > i + 2; j--) {
        const a = L[i],
          b = L[i + 1],
          c = L[j],
          d = L[j + 1],
          N = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
        if (Math.abs(N) < 1e-12) continue;
        const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / N,
          u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / N;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1)
          return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...L.slice(i + 1, j + 1)];
      }
    return L;
  }
  // the smooth line through p, and in which span each of its points lies
  function kurveMit(p, zu, q) {
    const K = F.kurve(p, zu, q),
      span = [];
    let i = 0;
    for (let j = 0; j < K.length; j++) {
      if (i + 1 < p.length && Math.abs(K[j][0] - p[i + 1][0]) < 1e-7 && Math.abs(K[j][1] - p[i + 1][1]) < 1e-7) i++;
      span.push(Math.min(i, zu ? p.length - 1 : p.length - 2));
    }
    return { K, span };
  }
  function anpassen(L, tol = 0.08, zu = false, schritt = 3) {
    const Z = lauf(L, zu),
      n0 = Math.max(zu ? 5 : 1, Math.round(Z.G / schritt));
    let s = [];
    for (let i = 0; i < n0 + (zu ? 0 : 1); i++) s.push((Z.G * i) / n0);
    let p = s.map(Z.bei);
    for (let mal = 0; mal < 5; mal++) {
      const neu = [];
      const m = zu ? s.length : s.length - 1,
        { K, span } = kurveMit(p, zu, 0.12);
      for (let i = 0; i < m; i++) {
        const a = s[i],
          b = i + 1 < s.length ? s[i + 1] : Z.G,
          T = K.filter((_, j) => span[j] === i);
        // (its own span and the first point of the next)
        const nach = K[span.lastIndexOf(i) + 1] || K[0];
        T.push(nach);
        let d = 0;
        for (let k = 1; k < 8; k++) {
          const q = Z.bei(a + ((b - a) * k) / 8);
          let e = 1e9;
          for (let j = 0; j + 1 < T.length; j++) e = Math.min(e, F.fuss(q, T[j], T[j + 1]).d);
          d = Math.max(d, e);
        }
        if (d > tol && b - a > 0.5) neu.push((a + b) / 2);
      }
      if (!neu.length || s.length + neu.length > 40) break;
      s = [...s, ...neu].sort((x, y) => x - y);
      p = s.map(Z.bei);
    }
    return p.map(q => [r3(q[0]), r3(q[1])]);
  }
  function vonHand(roh, wpp = 0.05, zu = false) {
    let L = sauber(roh);
    if (zu) L = schleife(L);
    const G = L.length > 1 ? lauf(L, zu).G : 0;
    if (L.length < (zu ? 4 : 2) || G < Math.max(zu ? 1.2 : 0.5, wpp * 12)) return null;
    const q = clamp(wpp * 5, 0.12, 0.6),
      p = anpassen(ruhig(L, q, zu), clamp(wpp * 1.6, 0.05, 0.25), zu, clamp(G / 5, 1.2, 3.5));
    return zu && p.length < 4 ? null : p;
  }
  // ---------------- the points of a form ----------------
  function mitten(p, zu) {
    const { K, span } = kurveMit(p, zu, 0.1),
      out = [];
    for (let i = 0; i < (zu ? p.length : p.length - 1); i++) {
      const T = K.filter((_, j) => span[j] === i);
      T.push(K[span.lastIndexOf(i) + 1] || K[0]);
      const Z = lauf(T, false);
      out.push(Z.bei(Z.G / 2));
    }
    return out;
  }
  function auf(p, zu, q) {
    const { K, span } = kurveMit(p, zu, 0.15);
    let best = null,
      s = 0;
    const n = zu ? K.length : K.length - 1;
    for (let j = 0; j < n; j++) {
      const a = K[j],
        b = K[(j + 1) % K.length],
        f = F.fuss(q, a, b),
        l = abst(a, b);
      if (!best || f.d < best.d) best = { p: f.p, d: f.d, i: span[j], s: s + f.t * l };
      s += l;
    }
    if (best) best.G = s;
    return best;
  }
  const dazu = (p, i, q) => [...p.slice(0, i + 1), [q[0], q[1]], ...p.slice(i + 1)];
  const ohne = (p, i, zu) => (p.length <= (zu ? 3 : 2) ? null : p.filter((_, j) => j !== i));
  const ecke = (p, i) => p.map((q, j) => (j !== i ? q : q[2] === 1 ? [q[0], q[1]] : [q[0], q[1], 1]));
  function ruhiger(p, zu) {
    const L = weich(gleich(F.kurve(p, zu, 0.15), 0.3, zu), zu, 14);
    return anpassen(L, 0.1, zu, clamp(lauf(L, zu).G / 4, 1.5, 4));
  }
  function geschwungener(p, zu, k = 0) {
    const L = gleich(F.kurve(p, zu, 0.15), 0.3, zu),
      n = L.length,
      G = lauf(L, zu).G,
      B = weich(L, zu, 60),
      wellen = zu ? Math.max(3, Math.round(G / 4.5)) : Math.max(1, Math.round(G / 7)),
      ph = F.rnd(3, k) * Math.PI,
      A = clamp(G * 0.022, 0.08, 0.34);
    for (let f = 1; f > 0.1; f *= 0.6) {
      const N = L.map((q, i) => {
        if (!zu && (i === 0 || i === n - 1)) return q;
        const a = L[(i + n - 1) % n],
          b = L[(i + 1) % n],
          d = abst(a, b) || 1,
          s = i / (zu ? n : n - 1),
          saum = zu ? 1 : Math.min(1, s * 5, (1 - s) * 5),
          h = A * f * saum * Math.sin(2 * Math.PI * wellen * (zu ? s : s * 0.5) * (zu ? 1 : 2) * 0.5 + (zu ? ph : 0)),
          v = 0.3 * f;
        return [
          q[0] + (q[0] - B[i][0]) * v - ((b[1] - a[1]) / d) * h,
          q[1] + (q[1] - B[i][1]) * v + ((b[0] - a[0]) / d) * h,
        ];
      });
      if (!F.kreuzt(N, zu) || F.kreuzt(L, zu)) return anpassen(weich(N, zu, 3), 0.07, zu, clamp(G / 6, 1.2, 2.6));
    }
    return p;
  }
  // ---------------- other ways nearby ----------------
  function magnet(q, D, tol) {
    let best = null;
    for (const d of D || []) {
      const L = d.L,
        n = L.length;
      if (n < 2) continue;
      for (const [i, e] of [
        [0, 'anfang'],
        [n - 1, 'ende'],
      ]) {
        const w = abst(L[i], q);
        if (w < tol && (!best || w < best.w - (best.ende ? 0 : tol * 0.4))) best = { p: L[i], id: d.id, ende: e, w };
      }
      const weit = Math.max(tol, (d.b || 0) / 2);
      for (let i = 0; i + 1 < n; i++) {
        const f = F.fuss(q, L[i], L[i + 1]);
        if (f.d < weit && (!best || (!best.ende && f.d < best.w))) best = { p: f.p, id: d.id, ende: null, w: f.d };
      }
    }
    return best;
  }
  // a door takes hold of an end that comes near it or near the last step before it
  function tuer(q, D, tol) {
    let best = null;
    for (const d of D || []) {
      const t = clamp((q[0] - d.p[0]) * d.v[0] + (q[1] - d.p[1]) * d.v[1], -0.5, 0.9),
        w = abst(q, [d.p[0] + d.v[0] * t, d.p[1] + d.v[1] * t]);
      if (w < tol && (!best || w < best.w)) best = { p: vor(d, 0.05), id: d.id, tuer: d, w };
    }
    return best;
  }
  const vor = (d, m) => [r3(d.p[0] + d.v[0] * m), r3(d.p[1] + d.v[1] * m)];
  function zurTuer(p, i, d) {
    const P = i ? p.slice().reverse() : p.slice(),
      z = vor(d, 0.05),
      a = vor(d, 1.25);
    // what the hand drew in the last metre and a half before the door goes; the way swings into the straight step before it
    let j = 1;
    while (j < P.length - 1 && abst(P[j], z) < 1.9) j++;
    const rest = P.slice(j),
      R = abst(rest[0], z) > 1.6 ? [z, a, ...rest] : [z, ...rest];
    return i ? R.reverse() : R;
  }
  function vorWand(a, b, P) {
    let t0 = 1;
    P.forEach((q, i) => {
      const w = P[(i + 1) % P.length],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        vx = w[0] - q[0],
        vy = w[1] - q[1],
        n = ux * vy - uy * vx;
      if (Math.abs(n) < 1e-9) return;
      const t = ((q[0] - a[0]) * vy - (q[1] - a[1]) * vx) / n,
        s = ((q[0] - a[0]) * uy - (q[1] - a[1]) * ux) / n;
      if (t > 0 && t < t0 && s >= 0 && s <= 1) t0 = t;
    });
    return [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
  }
  return {
    tuer,
    zurTuer,
    vorWand,
    ruhig,
    anpassen,
    vonHand,
    schleife,
    mitten,
    auf,
    dazu,
    ohne,
    ecke,
    ruhiger,
    geschwungener,
    magnet,
    lauf,
    gleich,
    weich,
  };
})();
if (typeof window !== 'undefined') window.GGZREIN = GGZREIN;
