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
  const { sin, cos, PI, hypot, abs } = Math,
    { VOR, WEG } = FMASS,
    M = FFRAESE,
    LI = M.LI;
  const SAUGER = FTEILE.SAUGER || [-LI * 0.28, -0.555, 0.6]; // the upper end of the fixed hose behind the stand
  // the lengths of the four pieces, a little more than each needs where its ends are farthest apart; the radii of hose and sleeve
  const weit = hypot(M.BOGEN.p[0] - SAUGER[0], WEG.y[1] - VOR + M.BOGEN.p[1] - SAUGER[1], M.BOGEN.p[2] - SAUGER[2]),
    LANG = { schuh: 0.72, sauger: weit * 1.01, kasten: 0.48, steuerung: 0.98 },
    RS = 0.0232,
    RK = 0.0088;
  // a bow from A (direction a) to B (direction b) of the length L: n + 1 points at even distances
  const FEIN = 40;
  function bogen(A, a, B, b, L, n, um = 1) {
    const P = k => {
      const Q = [];
      for (let i = 0; i <= FEIN; i++) {
        const t = i / FEIN,
          u = 1 - t,
          c0 = u * u * u,
          c1 = 3 * u * u * t,
          c2 = 3 * u * t * t,
          c3 = t * t * t;
        Q.push([0, 1, 2].map(j => c0 * A[j] + c1 * (A[j] + a[j] * k) + c2 * (B[j] - b[j] * k * um) + c3 * B[j]));
      }
      return Q;
    };
    const lang = Q => {
      let s = 0;
      for (let i = 1; i < Q.length; i++)
        s += hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]);
      return s;
    };
    // the longer the arms of the curve, the longer the bow
    let lo = 0.02,
      hi = 2.4;
    for (let i = 0; i < 15; i++) {
      const m = (lo + hi) / 2;
      if (lang(P(m)) < L) lo = m;
      else hi = m;
    }
    const Q = P((lo + hi) / 2),
      S = [0];
    for (let i = 1; i < Q.length; i++)
      S.push(S[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]));
    const R = [];
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = (S[FEIN] * i) / n;
      while (j < FEIN - 1 && S[j + 1] < s) j++;
      const t = (s - S[j]) / (S[j + 1] - S[j] || 1);
      R.push([0, 1, 2].map(q => Q[j][q] + (Q[j + 1][q] - Q[j][q]) * t));
    }
    return R;
  }
  const NS = [28, 32],
    NK = [20, 28];
  function wege(w) {
    const gy = w.y - VOR,
      { STUTZEN: s, BOGEN: g, KABEL: k, AB: o } = M,
      ring = B => [B.p[0], gy + B.p[1], B.p[2]];
    // (the hose is slipped 18 mm over the stub)
    const A = bogen(
        [0, 1, 2].map(i => [w.x, w.y, w.b][i] + s.p[i] - s.d[i] * 0.018),
        s.d,
        ring(g),
        g.d,
        LANG.schuh,
        NS[0],
        1
      ),
      B = bogen(ring(g), g.d, SAUGER, [0, 0, -1], LANG.sauger, NS[1], 0.2),
      C = bogen([w.x + o.p[0], gy + o.p[1], w.n + o.p[2]], o.d, ring(k), k.d, LANG.kasten, NK[0], 1.5),
      D = bogen(ring(k), k.d, M.DOSE, [0, 0.94, -0.34], LANG.steuerung, NK[1], 0.4);
    return { saug: A.concat(B.slice(1)), kabel: C.concat(D.slice(1)) };
  }
  // a frame that goes along a line without turning: tangent, two directions across
  function rahmen(P) {
    const n = P.length,
      F = [];
    let X = null;
    for (let i = 0; i < n; i++) {
      const a = P[i ? i - 1 : 0],
        b = P[i < n - 1 ? i + 1 : i],
        d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = hypot(...d) || 1,
        T = d.map(v => v / l);
      if (!X) X = abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      const q = X[0] * T[0] + X[1] * T[1] + X[2] * T[2];
      X = X.map((v, j) => v - T[j] * q);
      const lx = hypot(...X) || 1;
      X = X.map(v => v / lx);
      F.push([X, [T[1] * X[2] - T[2] * X[1], T[2] * X[0] - T[0] * X[2], T[0] * X[1] - T[1] * X[0]]]);
    }
    return F;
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
  const FEINHEIT = { k1: 14, k2: 8, steig: 0.024, kw: 8, br: 0.0011, jede: 1 }, // corners round the hose, the sleeve; from turn to turn of the wire, corners a turn
    GROB = { k1: 8, k2: 5, steig: 0.05, kw: 6, br: 0.002, jede: 2 }; // … of the still picture, with every second ring
  function neu(roh = false) {
    const { k1: K1, k2: K2, steig: STEIG, kw: KW, br, jede } = roh ? GROB : FEINHEIT,
      ns = (NS[0] + NS[1]) / jede + 1,
      nk = (NK[0] + NK[1]) / jede + 1,
      windungen = Math.floor((LANG.schuh + LANG.sauger) / STEIG),
      nw = windungen * KW + 1,
      hell = FNETZ.lin('#c9cdd0'),
      d1 = FNETZ.lin('#1b1d1f'),
      d2 = FNETZ.lin('#2b2e31'),
      I = [];
    // the wire: a narrow band on the hose, seen from outside and through the hose from inside
    for (let j = 0; j < nw - 1; j++) {
      const a = j * 4;
      I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4, a + 2, a + 6, a + 3, a + 3, a + 6, a + 7);
    }
    const glas = leer(
        ns * (K1 + 1),
        rohrIdx(ns, K1),
        farben(ns * (K1 + 1), () => [1, 1, 1])
      ),
      metall = leer(
        nw * 4,
        I,
        farben(nw * 4, () => hell)
      ),
      matt = leer(
        nk * (K2 + 1),
        rohrIdx(nk, K2),
        farben(nk * (K2 + 1), i => (Math.floor(i / (K2 + 1)) % 2 ? d1 : d2))
      );
    let alt = null;
    // corner i of a net: the point p shifted by r along the direction (three's frame: y up)
    const setz = (g, i, p, q, r) => {
      g.pos[i * 3] = p[0] + q[0] * r;
      g.pos[i * 3 + 1] = p[2] + q[2] * r;
      g.pos[i * 3 + 2] = -(p[1] + q[1] * r);
      g.nor[i * 3] = q[0];
      g.nor[i * 3 + 1] = q[2];
      g.nor[i * 3 + 2] = -q[1];
    };
    const rund = (g, P, F, k, r) => {
      for (let j = 0; j < P.length; j++)
        for (let i = 0; i <= k; i++) {
          const w = (i / k) * 2 * PI,
            u = cos(w),
            v = sin(w),
            [X, Y] = F[j];
          setz(g, j * (k + 1) + i, P[j], [X[0] * u + Y[0] * v, X[1] * u + Y[1] * v, X[2] * u + Y[2] * v], r);
        }
    };
    function biege(w) {
      if (alt && ['x', 'y', 'n', 'b'].every(q => abs(alt[q] - w[q]) < 1e-5)) return false;
      alt = { x: w.x, y: w.y, n: w.n, b: w.b };
      const W = wege(w),
        ab = P => (jede > 1 ? P.filter((q, i) => !(i % jede)) : P),
        S = ab(W.saug),
        KA = ab(W.kabel),
        F = rahmen(S);
      rund(glas, S, F, K1, RS);
      rund(matt, KA, rahmen(KA), K2, RK);
      for (let j = 0; j < nw; j++) {
        const t = (j / (nw - 1)) * (S.length - 1),
          i = Math.min(S.length - 2, Math.floor(t)),
          e = t - i,
          a = (j / KW) * 2 * PI,
          u = cos(a),
          v = sin(a),
          p = [0, 1, 2].map(q => S[i][q] + (S[i + 1][q] - S[i][q]) * e),
          l = hypot(S[i + 1][0] - S[i][0], S[i + 1][1] - S[i][1], S[i + 1][2] - S[i][2]) || 1,
          T = [0, 1, 2].map(q => (S[i + 1][q] - S[i][q]) / l),
          q0 = [0, 1, 2].map(
            k => (F[i][0][k] * (1 - e) + F[i + 1][0][k] * e) * u + (F[i][1][k] * (1 - e) + F[i + 1][1][k] * e) * v
          ),
          lq = hypot(...q0) || 1,
          q = q0.map(k => k / lq),
          m = q.map(k => -k),
          o = s => [p[0] + T[0] * br * s, p[1] + T[1] * br * s, p[2] + T[2] * br * s];
        setz(metall, j * 4, o(-1), q, RS + 0.0003);
        setz(metall, j * 4 + 1, o(1), q, RS + 0.0003);
        setz(metall, j * 4 + 2, o(-1), m, -RS - 0.0002);
        setz(metall, j * 4 + 3, o(1), m, -RS - 0.0002);
      }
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
