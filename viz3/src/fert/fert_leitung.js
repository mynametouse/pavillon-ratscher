// ===================== V27c: the hoses and cables of the router that move with it (FLEIT, pure) =====================
// The clear hose of the extraction with its wire runs from the shoe to a ring on the gantry and on to the vacuum behind; a black sleeve with motor cable, z motor and
// air goes from the top of the box to the other ring and into the electronics. Each keeps its length: the bows grow when their ends come nearer. The still picture
// and the machine at work draw the same curves.
//   const L = FLEIT.neu()     L.netze { 'leit:glas' (hose), 'leit:metall' (its wire), 'leit:matt' (sleeve) } – nets as fert_netz.js makes them, in the machine's frame
//   L.biege({ x, y, n, b })   axis, nose, tips of the bristles (metres) → positions and normals written anew; false: nothing has moved
//   FLEIT.wege(w)             the four middle lines as points: { saug: [[x, y, z] …], kabel: […], … } (tests)
import { FNETZ } from './fert_netz.js';
import { FMASS } from './fert_mass.js';
import { FTEILE } from './fert_mod_fraese_teile.js';
import { FFRAESE } from './fert_mod_fraese.js';
export const FLEIT = (() => {
  const { sin, cos, PI, hypot, abs, sqrt, min, max, floor } = Math,
    { VOR, WEG } = FMASS,
    M = FFRAESE,
    LI = M.LI;
  const SAUGER = FTEILE.SAUGER || [-LI * 0.28, -0.555, 0.6]; // the upper end of the fixed hose behind the stand
  // the lengths of the four pieces, a little more than each needs where its ends are farthest apart; the radii of hose and sleeve
  const weit = hypot(M.BOGEN.p[0] - SAUGER[0], WEG.y[1] - VOR + M.BOGEN.p[1] - SAUGER[1], M.BOGEN.p[2] - SAUGER[2]),
    LANG = { schuh: 0.8, sauger: weit * 1.015, kasten: 0.48, steuerung: 0.955 },
    RS = 0.0232,
    RK = 0.0088;
  // A bow from A (direction a) to B (direction b), a cubic curve whose two arms grow until it is L long; into P from the point `o` on: n + 1 points at even
  // distances. In every picture of a running machine there are four of them: plain numbers, no arrays. The points of the curve are straight lines in the
  // arms' length k (G + k H), so that a piece between two of them is √(g + 2 k m + k² h) long.
  const FEIN = 24,
    X = new Float64Array(3 * FEIN + 3), // G
    Y = new Float64Array(3 * FEIN + 3), // H
    Q = new Float64Array(3 * FEIN), // g, m, h of every piece
    S = new Float64Array(FEIN + 1); // the way so far
  function bogenIn(P, o, A, a, B, b, L, n, um) {
    for (let i = 0; i <= FEIN; i++) {
      const t = i / FEIN,
        u = 1 - t,
        c1 = 3 * u * u * t,
        c2 = 3 * u * t * t,
        ca = u * u * u + c1,
        cb = c2 + t * t * t;
      for (let j = 0; j < 3; j++) {
        X[i * 3 + j] = ca * A[j] + cb * B[j];
        Y[i * 3 + j] = c1 * a[j] - c2 * b[j] * um;
      }
    }
    for (let i = 0; i < FEIN; i++) {
      let g = 0,
        m = 0,
        h = 0;
      for (let j = 0; j < 3; j++) {
        const x = X[i * 3 + 3 + j] - X[i * 3 + j],
          y = Y[i * 3 + 3 + j] - Y[i * 3 + j];
        g += x * x;
        m += x * y;
        h += y * y;
      }
      Q[i * 3] = g;
      Q[i * 3 + 1] = m;
      Q[i * 3 + 2] = h;
    }
    // (the length grows ever faster with k: from the far end Newton's steps run down to it)
    let k = 2.4;
    for (let r = 0; r < 12; r++) {
      let l = -L,
        d = 0;
      for (let i = 0; i < FEIN * 3; i += 3) {
        const e = sqrt(Q[i] + 2 * k * Q[i + 1] + k * k * Q[i + 2]) || 1e-9;
        l += e;
        d += (Q[i + 1] + k * Q[i + 2]) / e;
      }
      const neu = d > 1e-6 ? max(0.02, k - l / d) : 0.02,
        weg = abs(neu - k);
      k = neu;
      if (weg < 1e-6) break;
    }
    for (let i = 0; i < FEIN; i++) S[i + 1] = S[i] + sqrt(Q[i * 3] + 2 * k * Q[i * 3 + 1] + k * k * Q[i * 3 + 2]);
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = (S[FEIN] * i) / n;
      while (j < FEIN - 1 && S[j + 1] < s) j++;
      const t = (j + (s - S[j]) / (S[j + 1] - S[j] || 1)) / FEIN,
        u = 1 - t,
        c1 = 3 * u * u * t,
        c2 = 3 * u * t * t,
        ca = u * u * u + c1,
        cb = c2 + t * t * t;
      for (let q = 0; q < 3; q++) P[(o + i) * 3 + q] = ca * A[q] + cb * B[q] + k * (c1 * a[q] - c2 * b[q] * um);
    }
  }
  // (tests, trying out) the same as a list of points
  function bogen(A, a, B, b, L, n, um = 1) {
    const P = new Float64Array(3 * n + 3);
    bogenIn(P, 0, A, a, B, b, L, n, um);
    return liste(P);
  }
  const liste = P => Array.from({ length: P.length / 3 }, (_, i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
  const NS = [28, 32], // pieces of the hose before and behind its ring, of the sleeve
    NK = [20, 28],
    AB = [0, 0, -1],
    REIN = [0, 0.94, -0.34],
    A0 = [0, 0, 0],
    R0 = [0, 0, 0];
  function saugWeg(w, P) {
    const gy = w.y - VOR,
      { STUTZEN: s, BOGEN: g } = M;
    // (the hose is slipped 18 mm over the stub)
    A0[0] = w.x + s.p[0] - s.d[0] * 0.018;
    A0[1] = w.y + s.p[1] - s.d[1] * 0.018;
    A0[2] = w.b + s.p[2] - s.d[2] * 0.018;
    R0[0] = g.p[0];
    R0[1] = gy + g.p[1];
    R0[2] = g.p[2];
    bogenIn(P, 0, A0, s.d, R0, g.d, LANG.schuh, NS[0], 0.6);
    bogenIn(P, NS[0], R0, g.d, SAUGER, AB, LANG.sauger, NS[1], 0.2);
  }
  function kabelWeg(w, P) {
    const gy = w.y - VOR,
      { KABEL: g, AB: o } = M;
    A0[0] = w.x + o.p[0];
    A0[1] = gy + o.p[1];
    A0[2] = w.n + o.p[2];
    R0[0] = g.p[0];
    R0[1] = gy + g.p[1];
    R0[2] = g.p[2];
    bogenIn(P, 0, A0, o.d, R0, g.d, LANG.kasten, NK[0], 1.5);
    bogenIn(P, NK[0], R0, g.d, M.DOSE, REIN, LANG.steuerung, NK[1], 0.6);
  }
  function wege(w) {
    const a = new Float64Array(3 * (NS[0] + NS[1] + 1)),
      b = new Float64Array(3 * (NK[0] + NK[1] + 1));
    saugWeg(w, a);
    kabelWeg(w, b);
    return { saug: liste(a), kabel: liste(b) };
  }
  // two directions across a line at every point (six numbers), carried along without turning round it; `st`: every st-th point counts
  function rahmen(P, F, st) {
    const n = P.length / 3;
    let x = 0,
      y = 0,
      z = 0;
    for (let i = 0; i < n; i += st) {
      const a = max(0, i - st) * 3,
        b = min(n - 1, i + st) * 3;
      let u = P[b] - P[a],
        v = P[b + 1] - P[a + 1],
        w = P[b + 2] - P[a + 2],
        l = hypot(u, v, w) || 1;
      u /= l;
      v /= l;
      w /= l;
      if (!i) {
        x = abs(u) < 0.9 ? 1 : 0;
        y = 1 - x;
      }
      const q = x * u + y * v + z * w;
      x -= u * q;
      y -= v * q;
      z -= w * q;
      l = hypot(x, y, z) || 1;
      x /= l;
      y /= l;
      z /= l;
      const f = (i / st) * 6;
      F[f] = x;
      F[f + 1] = y;
      F[f + 2] = z;
      F[f + 3] = v * z - w * y;
      F[f + 4] = w * x - u * z;
      F[f + 5] = u * y - v * x;
    }
  }
  // a tube of k corners round a line (three's frame: y up)
  function rund(g, P, F, st, k, r) {
    const n = F.length / 6,
      { pos, nor } = g;
    for (let i = 0; i <= k; i++) {
      const w = (i / k) * 2 * PI,
        u = cos(w),
        v = sin(w);
      for (let j = 0; j < n; j++) {
        const f = j * 6,
          p = j * st * 3,
          e = (j * (k + 1) + i) * 3,
          a = F[f] * u + F[f + 3] * v,
          b = F[f + 1] * u + F[f + 4] * v,
          c = F[f + 2] * u + F[f + 5] * v;
        pos[e] = P[p] + a * r;
        pos[e + 1] = P[p + 2] + c * r;
        pos[e + 2] = -P[p + 1] - b * r;
        nor[e] = a;
        nor[e + 1] = c;
        nor[e + 2] = -b;
      }
    }
  }
  // the wire in the hose's wall: a band wound round it, seen from outside and through the hose from inside
  function draht(g, P, F, st, nw, kw, br) {
    const n = F.length / 6,
      { pos, nor } = g;
    for (let j = 0; j < nw; j++) {
      const t = (j / (nw - 1)) * (n - 1),
        i = min(n - 2, floor(t)),
        e = t - i,
        p = i * st * 3,
        q = p + st * 3,
        f = i * 6,
        w = (j / kw) * 2 * PI,
        u = cos(w),
        v = sin(w),
        tx = P[q] - P[p],
        ty = P[q + 1] - P[p + 1],
        tz = P[q + 2] - P[p + 2],
        lt = br / (hypot(tx, ty, tz) || 1);
      let a = (F[f] * (1 - e) + F[f + 6] * e) * u + (F[f + 3] * (1 - e) + F[f + 9] * e) * v,
        b = (F[f + 1] * (1 - e) + F[f + 7] * e) * u + (F[f + 4] * (1 - e) + F[f + 10] * e) * v,
        c = (F[f + 2] * (1 - e) + F[f + 8] * e) * u + (F[f + 5] * (1 - e) + F[f + 11] * e) * v;
      const l = hypot(a, b, c) || 1;
      a /= l;
      b /= l;
      c /= l;
      for (let k = 0; k < 4; k++) {
        const s = k & 1 ? lt : -lt,
          innen = k > 1,
          r = innen ? RS + 0.0002 : RS + 0.0003,
          o = (j * 4 + k) * 3;
        pos[o] = P[p] + tx * (e + s) + a * r;
        pos[o + 1] = P[p + 2] + tz * (e + s) + c * r;
        pos[o + 2] = -(P[p + 1] + ty * (e + s) + b * r);
        nor[o] = innen ? -a : a;
        nor[o + 1] = innen ? -c : c;
        nor[o + 2] = innen ? b : -b;
      }
    }
  }
  const leer = (nv, idx, col) => ({
    pos: new Float32Array(nv * 3),
    nor: new Float32Array(nv * 3),
    col,
    idx: Uint32Array.from(idx),
  });
  // a tube's net: n rings of k corners
  function rohrIdx(n, k) {
    const I = [];
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < k; i++) {
        const a = j * (k + 1) + i,
          b = a + k + 1;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
    return I;
  }
  const farben = (nv, f) => {
    const c = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) c.set(f(i), i * 3);
    return c;
  };
  const FEINHEIT = { k1: 14, k2: 8, steig: 0.024, kw: 8, br: 0.0011, st: 1 }, // corners round the hose, the sleeve; from turn to turn of the wire, corners a turn
    GROB = { k1: 8, k2: 5, steig: 0.05, kw: 6, br: 0.002, st: 2 }; // … of the still picture, with every second ring
  function neu(roh = false) {
    const { k1, k2, steig, kw, br, st } = roh ? GROB : FEINHEIT,
      ns = NS[0] + NS[1] + 1,
      nk = NK[0] + NK[1] + 1,
      rs = (ns - 1) / st + 1,
      rk = (nk - 1) / st + 1,
      nw = floor((LANG.schuh + LANG.sauger) / steig) * kw + 1,
      hell = FNETZ.lin('#c9cdd0'),
      d1 = FNETZ.lin('#1b1d1f'),
      d2 = FNETZ.lin('#2b2e31'),
      I = [];
    for (let j = 0; j < nw - 1; j++) {
      const a = j * 4;
      I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4, a + 2, a + 6, a + 3, a + 3, a + 6, a + 7);
    }
    const glas = leer(
        rs * (k1 + 1),
        rohrIdx(rs, k1),
        farben(rs * (k1 + 1), () => [1, 1, 1])
      ),
      metall = leer(
        nw * 4,
        I,
        farben(nw * 4, () => hell)
      ),
      matt = leer(
        rk * (k2 + 1),
        rohrIdx(rk, k2),
        farben(rk * (k2 + 1), i => (floor(i / (k2 + 1)) % 2 ? d1 : d2))
      ),
      PS = new Float64Array(ns * 3),
      PK = new Float64Array(nk * 3),
      FS = new Float64Array(rs * 6),
      FK = new Float64Array(rk * 6),
      alt = [NaN, NaN, NaN, NaN];
    function biege(w) {
      if (abs(alt[0] - w.x) + abs(alt[1] - w.y) + abs(alt[2] - w.n) + abs(alt[3] - w.b) < 1e-5) return false;
      const oben = !(abs(alt[0] - w.x) + abs(alt[1] - w.y) + abs(alt[3] - w.b) < 1e-5); // (z alone moves only the sleeve)
      alt[0] = w.x;
      alt[1] = w.y;
      alt[2] = w.n;
      alt[3] = w.b;
      if (oben) {
        saugWeg(w, PS);
        rahmen(PS, FS, st);
        rund(glas, PS, FS, st, k1, RS);
        draht(metall, PS, FS, st, nw, kw, br);
      }
      kabelWeg(w, PK);
      rahmen(PK, FK, st);
      rund(matt, PK, FK, st, k2, RK);
      return true;
    }
    return { netze: { 'leit:glas': glas, 'leit:metall': metall, 'leit:matt': matt }, biege };
  }
  // the nets at one place (the still picture)
  function netze(w, roh = false) {
    const L = neu(roh);
    L.biege(w);
    return L.netze;
  }
  return { neu, netze, wege, bogen, LANG, RS, RK };
})();
