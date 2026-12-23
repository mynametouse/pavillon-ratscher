// ===================== V27c: small hardware for near eyes (FKLEIN, pure) =====================
// What the router’s tools, clamps and stand are put together from: rounds that stay round a hand’s breadth from the lens, plates with broken edges, bodies from
// ring to ring, screws and nuts, hoses with a true bend, a wire in their wall, gauges. Shapes for a net N of FNETZ.neu(), metres, z up.
import { FNETZ } from './fert_netz.js';
export const FKLEIN = (() => {
  const { min, max, sin, cos, tan, acos, abs, floor, PI, hypot, ceil } = Math,
    TAU = 2 * PI,
    { an, um, reihe } = FNETZ;
  // turned with seg sides (a multiple of three), whatever the radius
  function rund(N, ax, c, prof, col, seg = 18, o = {}) {
    if (N.grob) return N.dreh(ax, c, prof, col, Object.assign({ seg: 9 }, o)); // (the still picture)
    const k = ceil(seg / 3);
    for (let i = 0; i < k; i++)
      N.dreh(ax, c, prof, col, Object.assign({ seg: 3, von: (i * TAU) / k, bis: ((i + 1) * TAU) / k }, o));
  }
  // an outline drawn in by d (counter-clockwise, convex)
  function innen(U, d) {
    const n = U.length;
    return U.map((q, i) => {
      const a = U[(i + n - 1) % n],
        b = U[(i + 1) % n],
        l = hypot(q[0] - a[0], q[1] - a[1]) || 1,
        m = hypot(b[0] - q[0], b[1] - q[1]) || 1,
        na = [-(q[1] - a[1]) / l, (q[0] - a[0]) / l],
        nb = [-(b[1] - q[1]) / m, (b[0] - q[0]) / m],
        k = d / max(0.2, 1 + na[0] * nb[0] + na[1] * nb[1]);
      return [q[0] + (na[0] + nb[0]) * k, q[1] + (na[1] + nb[1]) * k];
    });
  }
  // a plate cut out along a convex outline (counter-clockwise), from h0 to h1 along z; its edges broken by f above and by g below, the breaks in the colour „kante“
  function scheit(N, U, h0, h1, col, { f = 0.0006, g = 0, kante } = {}) {
    if (N.grob) f = g = 0;
    const n = U.length,
      k = kante || col,
      m = [U.reduce((s, q) => s + q[0], 0) / n, U.reduce((s, q) => s + q[1], 0) / n, (h0 + h1) / 2],
      O = f ? innen(U, f) : U,
      T = g ? innen(U, g) : U,
      z0 = h0 + g,
      z1 = h1 - f;
    N.flach(
      T.map(q => [...q, h0]),
      col,
      m
    );
    N.flach(
      O.map(q => [...q, h1]),
      col,
      m
    );
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      N.flach(
        [
          [...U[i], z0],
          [...U[j], z0],
          [...U[j], z1],
          [...U[i], z1],
        ],
        col,
        m
      );
      if (f)
        N.flach(
          [
            [...U[i], z1],
            [...U[j], z1],
            [...O[j], h1],
            [...O[i], h1],
          ],
          k,
          m
        );
      if (g)
        N.flach(
          [
            [...T[i], h0],
            [...T[j], h0],
            [...U[j], z0],
            [...U[i], z0],
          ],
          k,
          m
        );
    }
  }
  const eck = (x0, x1, y0, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  // … with its corners turned off by r
  const eckig = (x0, x1, y0, y1, r) => [
    [x0 + r, y0],
    [x1 - r, y0],
    [x1, y0 + r],
    [x1, y1 - r],
    [x1 - r, y1],
    [x0 + r, y1],
    [x0, y1 - r],
    [x0, y0 + r],
  ];
  // a block with its edges broken all round, however thin: the upright ones by e, those of its two faces by f
  const klotz = (N, x0, x1, y0, y1, z0, z1, c, { f = 0.001, e = 0, kante } = {}) =>
    scheit(N, e ? eckig(x0, x1, y0, y1, e) : eck(x0, x1, y0, y1), z0, z1, c, { f, g: f, kante });
  // a body from ring to ring: R = [[z, [[x, y] …]] …], every ring counter-clockwise with as many points; farbe(i, j) → a colour or [at i, at i + 1]
  function huelle(N, R, farbe) {
    const n = R[0][1].length;
    for (let j = 0; j < R.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          [z0, A] = R[j],
          [z1, B] = R[j + 1],
          c = farbe(i, j);
        N.flach(
          [
            [...A[i], z0],
            [...A[k], z0],
            [...B[k], z1],
            [...B[i], z1],
          ],
          Array.isArray(c) && typeof c[0] !== 'number' ? [c[0], c[1], c[1], c[0]] : c
        );
      }
    // the ends (ears are cut in millimetres: the limits of FNETZ.ohren are absolute)
    for (const [j, s] of [
      [0, -1],
      [R.length - 1, 1],
    ]) {
      const [z, Q] = R[j],
        P = Q.filter((q, i) => hypot(q[0] - Q[(i + 1) % n][0], q[1] - Q[(i + 1) % n][1]) > 1e-7);
      for (const t of FNETZ.ohren(P.map(q => [q[0] * 1e3, q[1] * 1e3])))
        N.flach(
          (s > 0 ? t : t.slice().reverse()).map(i => [...P[i], z]),
          farbe(-1, j)
        );
    }
  }
  // ---- screws: closed bodies ----
  // a hexagon with its corners turned off, the way nuts are: af across the flats, d over the corners
  const sechs = (af, d) => {
    const w = acos(af / d);
    return Array.from({ length: 12 }, (_, i) => {
      const a = (((i - (i % 2)) / 2) * PI) / 3 + (i % 2 ? w : -w);
      return [(d / 2) * cos(a), (d / 2) * sin(a)];
    });
  };
  const viel = (n, r) => Array.from({ length: n }, (_, i) => [r * cos((i * TAU) / n), r * sin((i * TAU) / n)]);
  // a socket cap screw standing on z: its head and the dark socket; r of the head, h its height
  function kopf(N, x, y, z, r = 0.005, h = 0.006, c = '#4a4f53') {
    if (N.grob) return N.scheibe('z', [x, y, z], r, 0.0004, c);
    N.mit(an(x, y, z), () => {
      scheit(N, viel(10, r), 0, h, c, { f: 0.0006, kante: '#80878b' });
      N.flach(
        viel(6, r * 0.52).map(q => [...q, h + 0.0001]),
        '#0e0f10'
      );
    });
  }
  const scheibchen = (N, x, y, z, r, h, c = '#b4babd') =>
    N.mit(an(x, y, z), () => scheit(N, viel(12, r), 0, h, c, { f: 0 }));
  // washer, hexagon nut and the end of the stud: 7 mm over the plate it holds
  function mutter(N, x, y, z) {
    if (N.grob) return N.scheibe('z', [x, y, z], 0.006, 0.002, '#a9b0b4');
    scheibchen(N, x, y, z, 0.0061, 0.0011);
    N.mit(reihe(an(x, y, z + 0.0011), um.z(0.3)), () => {
      scheit(N, sechs(0.01, 0.0112), 0, 0.0046, '#a9b0b4', { f: 0.0006, kante: '#d0d4d6' });
      scheit(N, viel(8, 0.003), 0.0046, 0.006, '#7f868a', { f: 0.0006 });
    });
  }
  // ---- ways: cables, hoses, bent tubes ----
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    lang = a => hypot(a[0], a[1], a[2]),
    eins = a => {
      const l = lang(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // straight pieces with round corners: at every inner point a bend of radius r (as much of it as there is room for), a point every w degrees
  function bogen(P, r, w = 20) {
    const aus = [P[0]],
      n1 = P.length - 1;
    for (let i = 1; i < n1; i++) {
      const p = P[i],
        a = eins(minus(P[i - 1], p)),
        b = eins(minus(P[i + 1], p)),
        halb = acos(max(-1, min(1, mal(a, b)))) / 2;
      if (halb > PI / 2 - 0.01) {
        aus.push(p);
        continue;
      }
      const t = min(
          r / tan(halb),
          lang(minus(P[i - 1], p)) * (i === 1 ? 1 : 0.5),
          lang(minus(P[i + 1], p)) * (i === n1 - 1 ? 1 : 0.5)
        ),
        R = t * tan(halb),
        m = plus(p, eins(plus(a, b)), R / sin(halb)),
        u = eins(minus(plus(p, a, t), m)),
        v = eins(minus(plus(p, b, t), m)),
        g = PI - 2 * halb,
        n = max(2, ceil((g * 180) / PI / w));
      for (let k = 0; k <= n; k++) {
        const s = sin(g) || 1;
        aus.push(plus(plus(m, u, (R * sin(g * (1 - k / n))) / s), v, (R * sin((g * k) / n)) / s));
      }
    }
    aus.push(P[n1]);
    return aus.filter((q, i) => !i || lang(minus(q, aus[i - 1])) > 1e-5);
  }
  // a cable, a bar: closed at both ends
  function kabel(N, P, r, c, seg = 8) {
    const n = P.length - 1,
      weiter = (p, q) => plus(p, eins(minus(p, q)), 1e-5); // (a hair further out the radius is nought)
    N.rohr([weiter(P[0], P[1]), ...P, weiter(P[n], P[n - 1])], (t, j) => (j === 0 || j === n + 2 ? 0 : r), c, { seg });
  }
  // the wire in the wall of a clear hose: a band wound round its way, st from turn to turn, b wide, n pieces a turn
  function wendel(N, P, r, st, c, b = 0.0022, n = 8) {
    if (N.grob) ((st *= 2), (b *= 1.6), (n = 6));
    const L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + lang(minus(P[i], P[i - 1])));
    // a frame that does not twist, at every point
    let X = null,
      k = 0,
      alt = null;
    const F = P.map((p, i) => {
      const t = eins(minus(P[min(P.length - 1, i + 1)], P[max(0, i - 1)]));
      if (!X) X = eins(kreuz(t, abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
      X = eins(plus(X, t, -mal(X, t)));
      return [X, kreuz(t, X)];
    });
    const wo = (s, w) => {
        while (k < L.length - 2 && L[k + 1] < s) k++;
        while (k > 0 && L[k] > s) k--;
        const f = (s - L[k]) / (L[k + 1] - L[k] || 1),
          misch = q => eins(plus(F[k][q], minus(F[k + 1][q], F[k][q]), f));
        return plus(plus(plus(P[k], minus(P[k + 1], P[k]), f), misch(0), r * cos(w)), misch(1), r * sin(w));
      },
      N0 = floor(((L[L.length - 1] - b) / st) * n);
    for (let i = 0; i <= N0; i++) {
      const s = b / 2 + (i * st) / n,
        w = (i * TAU) / n,
        q = [wo(s - b / 2, w), wo(s + b / 2, w)];
      if (alt) N.flach([alt[0], q[0], q[1], alt[1]], c);
      alt = q;
    }
  }
  // a gauge: it looks along +z, its face at z = 0; r of its case, wert 0 … 1 where the needle stands
  function uhr(N, r, wert, n = 8) {
    N.stoff('lack');
    rund(
      N,
      'z',
      [0, 0, 0],
      [
        [0, -r * 0.75],
        [r * 0.94, -r * 0.75],
        [r, -r * 0.6],
        [r, r * 0.08],
        [r * 0.88, r * 0.12],
        [r * 0.86, 0],
        [0, 0],
      ],
      ['#1d2022', '#34383b', '#25292b', '#5c6367', '#2b2f31', '#f0f1ec'],
      12
    );
    const w0 = (225 * PI) / 180,
      W = (270 * PI) / 180,
      strich = (w, a, b, d, z, c) => {
        const x = cos(w),
          y = sin(w),
          p = (q, s) => [q * x - s * y, q * y + s * x, z];
        N.flach([p(a, -d), p(b, -d), p(b, d), p(a, d)], c);
      };
    for (let i = 0; i <= n; i++)
      strich(w0 - (W * i) / n, r * 0.64, r * 0.8, r * 0.022, r * 0.01, i > n * 0.8 ? '#b3261e' : '#23272a');
    strich(w0 - W * wert, -r * 0.16, r * 0.66, r * 0.03, r * 0.02, '#15181a');
    N.flach(
      viel(6, r * 0.1).map(q => [...q, r * 0.03]),
      '#15181a'
    );
  }
  return {
    rund,
    innen,
    scheit,
    eck,
    eckig,
    klotz,
    huelle,
    sechs,
    viel,
    kopf,
    scheibchen,
    mutter,
    bogen,
    kabel,
    wendel,
    uhr,
  };
})();
