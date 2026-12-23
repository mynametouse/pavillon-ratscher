// ===================== natur-linien 1f: lavender in a band (LINIENLAVENDEL, pure) =====================
// A row of lavender is no row of grass tufts: every plant has its own size and leans its own way, a cushion of narrow grey-green leaves on a woody foot,
// over it dozens of thin stalks in a loose fan, a dense small spike at each tip and often a single whorl of flowers a finger's breadth below it. Through the
// year: silver-grey in winter, fresh in May, stalks with grey-violet buds from early June, in bloom from the end of June, cut back in August.
// A kind of the plants of gb_gruen.js (one material and one draw call with them, in the wind as they are) with a builder of its own.
//   LINIENLAVENDEL.band(W, X, a, e, k)   the plants of a stretch of the way: [{ art, x, y, z, h, k }]
import { GBFORM } from './gb_form.js';
import { GBGRUEN } from './gb_gruen.js';
export const LINIENLAVENDEL = (() => {
  const { band: blattband, stiel, kreuz, lin, misch, clamp, farbe, mal, Z } = GBGRUEN,
    { sin, cos, PI, pow, round } = Math,
    TAU = PI * 2;
  const GRAU = lin('#8f9688'), // … in the winter
    HOLZ = lin('#6d5a48'),
    KNOSPE = lin('#a09bb4');
  /* prettier-ignore */
  const ART = {
    h: 0.52, b: 0.56, bau: 'busch', gruen: '#66784f', spitzen: '#9aad80', fb: '#6552b4', spitze: '#8f7bd2', stielfarbe: '#8d9c72',
    // sa: here the time of the buds
    zeit: { auf: [78, 150], bl: [[171, 222]], sa: [146, 172], ab: [400, 401], wi: 'gruen' }, weich: 0.75, flach: true,
  };
  function baue(G, Q, R, s, A, d) {
    const frisch = clamp((s.g - 0.86) / 0.14, 0, 1),
      kahl = Q.jahr ? Q.jahr.k || 0 : 0, // how far the year has gone from its green
      ton = (c, w) => {
        const f = 1 + (R() - 0.5) * 2 * w,
          g = (R() - 0.5) * w;
        return [c[0] * f * (1 + g), c[1] * f, c[2] * f * (1 - g)];
      },
      gr = ton(farbe(lin(A.gruen), GRAU, 0.55 * (1 - frisch) + 0.35 * kahl), 0.13),
      gs = ton(farbe(lin(A.spitzen), GRAU, 0.6 * (1 - frisch) + 0.4 * kahl), 0.13),
      gross = Q.H / A.h,
      // it leans, is longer than broad, one side grows better than the other
      nw = R() * TAU,
      nk = 0.04 + 0.26 * R() * R(),
      lx = cos(nw) * nk,
      ly = sin(nw) * nk,
      ea = R() * PI,
      ex = 0.8 + 0.26 * R(),
      p1 = R() * TAU,
      p2 = R() * TAU,
      rund = az => 1 + 0.13 * sin(2 * az + p1) + 0.09 * sin(5 * az + p2),
      hk = Q.H * 0.5 * (0.82 + 0.18 * s.g), // the cushion's height
      // a place of the round cushion → where it lies: drawn out along ea, leaning
      ort = (u, v, z) => {
        const a = u * cos(ea) + v * sin(ea),
          b = -u * sin(ea) + v * cos(ea);
        return [
          Q.x + a * cos(ea) * ex - b * sin(ea) * (1.9 - ex) + lx * z,
          Q.y + a * sin(ea) * ex + b * cos(ea) * (1.9 - ex) + ly * z,
          Q.z + z,
        ];
      };
    // ---- the woody foot ----
    for (let i = 0; i < 5; i++) {
      const az = (i / 5) * TAU + R(),
        r = Q.B * (0.3 + 0.25 * R());
      stiel(
        G,
        Q,
        [ort(0, 0, -0.01), ort(cos(az) * r, sin(az) * r, hk * (0.3 + 0.2 * R()))],
        0.0042,
        0.0024,
        mal(HOLZ, 0.8 + 0.4 * R())
      );
    }
    // ---- the shoots with their narrow leaves, dark inside and below ----
    const n = round(104 * d);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        az = i * 2.399963 + R() * 0.7,
        // (never past the vertical: the cosine below is raised to a power)
        el = Math.min(1.55, misch(1.5, 0.3, pow(u, 0.75)) + (R() - 0.5) * 0.34),
        l = (0.1 + 0.065 * R()) * gross * (0.7 + 0.3 * s.g),
        aus = Q.B * rund(az) * (0.78 + 0.3 * R()),
        t = pow(cos(Math.max(0, el)), 0.8),
        E = [cos(az) * t * aus, sin(az) * t * aus, hk * (0.2 + 0.8 * sin(Math.max(0.05, el))) * (0.86 + 0.26 * R())],
        S = ort(
          E[0] - cos(az) * cos(el) * l * 0.8,
          E[1] - sin(az) * cos(el) * l * 0.8,
          Math.max(0.004, E[2] - sin(el) * l * 0.8)
        ),
        alt = R() < 0.05 && el < 0.7;
      blattband(
        G,
        Q,
        S[0],
        S[1],
        S[2],
        az + (R() - 0.5) * 0.7,
        Math.max(0.3, el + 0.12),
        l,
        l * 0.36,
        u < 0.45 ? 1 : 2,
        0.1 + 0.2 * R(),
        Z.nadel,
        mal(alt ? HOLZ : gr, 0.72),
        alt ? mal(HOLZ, 1.5) : mal(gs, 0.84 + 0.3 * R()),
        {
          dreh: (R() - 0.5) * 2.4,
          flach: 0.34,
        }
      );
    }
    // ---- stalks and spikes ----
    const da = Math.max(s.bl, s.sa);
    if (da < 0.05) return;
    const m = round(50 * d * (0.62 + 0.7 * R())),
      gst = ton(lin(A.stielfarbe), 0.1),
      seite = R() * TAU; // more of them on the sunny side
    for (let i = 0; i < m; i++) {
      const u = R(),
        az = R() < 0.3 ? seite + (R() - 0.5) * 2 : i * 2.399963 + R() * 0.9,
        el = Math.min(1.55, misch(1.52, 0.66, pow(u, 0.8)) + (R() - 0.5) * 0.16),
        r0 = Q.B * rund(az) * 0.72 * cos(el) * 1.15,
        lg = (0.17 + 0.13 * R()) * gross * (0.6 + 0.4 * da),
        krumm = 0.05 + 0.1 * R();
      if (R() > da) continue;
      const z0 = hk * (0.45 + 0.4 * sin(el)),
        h = Math.max(0.2, 1 - 0.35 * (1 - sin(el))),
        P = t =>
          ort(
            cos(az) * (r0 + cos(el) * lg * t * (1 + krumm * t)),
            sin(az) * (r0 + cos(el) * lg * t * (1 + krumm * t)),
            z0 + sin(el) * lg * t * h
          ),
        L = [P(0), P(0.55), P(1)],
        D = [L[2][0] - L[1][0], L[2][1] - L[1][1], L[2][2] - L[1][2]],
        q = Math.hypot(...D) || 1,
        auf = D.map(v => v / q),
        // each opens a little earlier or later than the next
        offen = clamp(s.bl * 1.5 - R() * 0.5, 0, 1),
        c = farbe(mal(KNOSPE, 0.8 + 0.35 * R()), ton(lin(A.fb), 0.14), offen),
        cs = farbe(c, lin(A.spitze), 0.55 * offen),
        k = (0.036 + 0.026 * R()) * gross * misch(0.72, 1, offen),
        b = 0.0145 * misch(0.72, 1, offen) * (0.9 + 0.25 * R());
      stiel(G, Q, L, 0.00125, 0.0009, gst);
      kreuz(
        G,
        Q,
        [0, 1, 2].map(x => L[2][x] - auf[x] * k * 0.25),
        auf,
        k,
        b,
        Z.aehre,
        mal(c, 0.74),
        cs,
        { a0: R() * 3, n: 2, spitz: 0.86 }
      );
      // the whorl below it
      if (R() < 0.5) {
        const w = 0.014 + 0.016 * R();
        kreuz(
          G,
          Q,
          [0, 1, 2].map(x => L[2][x] - auf[x] * (k * 0.25 + w)),
          auf,
          0.009,
          b * 0.86,
          Z.aehre,
          mal(c, 0.8),
          c,
          { a0: R() * 3, n: 2, spitz: 1 }
        );
      }
    }
  }
  GBGRUEN.ARTEN.ln_lavendel = Object.assign(ART, { baue });

  // the plants of a band: strong ones and weak ones, now a little closer, now further, one or another replanted last year
  function band(W, X, a, e, k) {
    const { rnd, pm } = W,
      L = [],
      zwei = X.b > 0.55,
      gr = X.h / 0.45;
    for (let u = a + 0.15, i = 0; u < e - 0.1; i++) {
      const kk = k * 53 + i * 3,
        q = X.W.at(u),
        jung = rnd(kk, 4) < 0.08,
        h =
          gr *
          (jung ? 0.5 + 0.12 * rnd(kk, 5) : (0.78 + 0.42 * rnd(kk, 2)) * (1 + 0.14 * GBFORM.welle(u * 0.9 + k, 7))),
        y = (zwei ? (i % 2 ? 1 : -1) * X.b * 0.21 : 0) + pm(kk, 1) * (zwei ? 0.06 : 0.055);
      L.push({ art: 'ln_lavendel', x: q.x + q.nx * y, y: q.y + q.ny * y, z: 0, h, k: kk + 11 });
      u += (zwei ? 0.15 : 0.235) * (0.72 + 0.62 * rnd(kk, 3)) * (0.75 + 0.25 * Math.min(1.2, h / gr));
    }
    return L;
  }
  return { band };
})();
