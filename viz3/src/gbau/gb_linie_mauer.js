// ===================== natur-linien 1c: dry-stone walls along a curve (LINIENMAUER, pure) =====================
// A wall set as the trade sets it (the courses, the staggered joints, the outlines split by the hammer come from gb_gelaende.js: lager, lagen, umriss), but
// along a line drawn by hand, both faces leaning in, a head stone through the wall at its ends, slabs or earth on top. Every stone is a body of its
// own: its face uneven and never quite plumb, its edges worn, its tone its own; dark and earthy in the joints, damp and green at the foot, bleached
// at the head. All stones are one net with a colour at every corner (one draw call), what grows in the joints another (gb_gruen.js, shared with the beds).
//   LINIENMAUER(W) → { MAUERN, STEINE, stein, mauer(K, T0, o, B), dick(o), tipp }   W: the kit of gb_linie.js
import { GBGEL } from './gb_gelaende.js';
import { GBFORM } from './gb_form.js';
import { GBGRUEN } from './gb_gruen.js';
export const LINIENMAUER = W => {
  const {
    netz,
    ecke,
    teil,
    linie,
    stuecke,
    riegel,
    holzTon,
    farn,
    efeu,
    rnd,
    pm,
    mix,
    mix3,
    mal,
    clamp,
    eins,
    kreuz,
    minus,
    TAU,
    r1,
    r2,
  } = W;
  // sRGB '#rrggbb' as a factor on the picture of ln_stein (flagstone, CC0; its mean, linear)
  const MITTEL = [0.274, 0.207, 0.132],
    KORN = 1.7; // … drawn finer than a floor slab: a stone is small
  const ton = hex => {
    const n = parseInt(hex.slice(1), 16);
    return [16, 8, 0].map((s, i) => {
      const v = ((n >> s) & 255) / 255;
      return (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)) / MITTEL[i];
    });
  };
  // the stones: tones [what, how often], lage: how high a course is, grob: how long the stones may be, rund: how worn their edges are
  const STEINE = {
    sand: {
      name: 'Sandstein',
      text: 'gelb und ocker, warm in der Sonne',
      lage: 0.145,
      r: 0.017,
      rau: 0.0065,
      toene: [
        ['#b39a72', 5],
        ['#a58a63', 4],
        ['#c4b088', 3],
        ['#8f7a5b', 3],
        ['#a88468', 2],
        ['#9c917c', 2],
      ],
    },
    rot: {
      name: 'Roter Sandstein',
      text: 'Buntsandstein, wie er hier in den Mauern steckt',
      lage: 0.15,
      r: 0.016,
      rau: 0.006,
      toene: [
        ['#8d6556', 5],
        ['#9c7565', 4],
        ['#7c5649', 3],
        ['#a98a74', 2],
        ['#86706a', 2],
        ['#a08f7c', 1],
      ],
    },
    kalk: {
      name: 'Kalkstein',
      text: 'Muschelkalk, hell und grau',
      lage: 0.115,
      r: 0.013,
      rau: 0.0055,
      toene: [
        ['#a9a493', 5],
        ['#969183', 4],
        ['#bdb7a3', 3],
        ['#847f73', 3],
        ['#a89b82', 2],
        ['#8e8a86', 2],
      ],
    },
    schiefer: {
      name: 'Schiefer',
      text: 'dunkel, flach und lang',
      lage: 0.07,
      r: 0.007,
      rau: 0.004,
      toene: [
        ['#5d6064', 5],
        ['#4c5056', 4],
        ['#6f7173', 3],
        ['#6d6459', 2],
        ['#5a5c56', 2],
        ['#7d766a', 1],
      ],
    },
    feld: {
      name: 'Feldsteine',
      text: 'rund und bunt, vom Acker gelesen',
      lage: 0.24,
      r: 0.05,
      rau: 0.008,
      rund: true,
      toene: [
        ['#8b8780', 5],
        ['#9d9484', 4],
        ['#746f69', 3],
        ['#ada08a', 3],
        ['#87685a', 2],
        ['#686b6c', 2],
        ['#a88f78', 2],
      ],
    },
  };
  for (const S of Object.values(STEINE)) {
    S.T = S.toene.flatMap(([h, n]) => Array(n).fill(ton(h)));
  }
  const steinTon = (S, k) => {
    const a = S.T[Math.floor(rnd(k, 101) * S.T.length)],
      b = S.T[Math.floor(rnd(k, 102) * S.T.length)];
    return mal(mix3(a, b, 0.35 * rnd(k, 103)), 0.86 + 0.28 * rnd(k, 104));
  };
  const MOOS = [0.3, 0.52, 0.2], // green on stone, as a factor on the picture
    ERDE = [0.3, 0.27, 0.27]; // what lies in the joints

  // more points on a long edge, each a little off it: nothing a hammer splits is a ruler
  function rauh(P, weit, k) {
    const out = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / weit));
      out.push(a);
      for (let j = 1; j < n; j++) {
        const t = j / n,
          q = pm(k + i * 3.1 + j, 111) * Math.min(0.006, l * 0.05);
        out.push([mix(a[0], b[0], t) - ((b[1] - a[1]) / l) * q, mix(a[1], b[1], t) + ((b[0] - a[0]) / l) * q]);
      }
    });
    return out;
  }
  // a boulder: its outline halfway to an egg, blunt at one end, no two alike
  function rund(P, k) {
    let u0 = 1e9,
      u1 = -1e9,
      v0 = 1e9,
      v1 = -1e9;
    for (const q of P) {
      u0 = Math.min(u0, q[0]);
      u1 = Math.max(u1, q[0]);
      v0 = Math.min(v0, q[1]);
      v1 = Math.max(v1, q[1]);
    }
    const n = 13,
      cu = (u0 + u1) / 2,
      cv = (v0 + v1) / 2,
      a = (u1 - u0) / 2,
      b = (v1 - v0) / 2,
      p = 2.35 + 0.9 * rnd(k, 112), // 2: an ellipse, 4: nearly a box
      w0 = rnd(k, 113) * TAU,
      ei = pm(k, 114) * 0.16,
      kipp = pm(k, 115) * 0.16;
    return Array.from({ length: n }, (_, i) => {
      const w = w0 + (TAU * i) / n,
        c = Math.cos(w),
        s = Math.sin(w),
        r = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), -1 / p) * (0.975 + 0.05 * rnd(k + i, 116)),
        x = c * r * a,
        y = s * r * b * (1 + (ei * x) / a);
      return [cu + x * Math.cos(kipp) - y * Math.sin(kipp), cv + (x * Math.sin(kipp) + y * Math.cos(kipp)) * 0.99];
    });
  }
  // one stone into the net N. P0: its outline [[u, v] …] counter-clockwise in its face; ort(u, v, d) → the place, d: how far out; o: { k, d0 its back, d1 its face,
  // r how round its edges are, w how far its face bulges, rau how uneven it is, ton, um: seen the other way round, seite: [how light its sides are at the
  // edge, at the back], mitte: one ring more in its face, fein: how long an edge may be, fleck(u, v) → [how light, how green 0 … 1] }
  function stein(N, P0, ort, o) {
    const k = o.k;
    let P = o.rund ? rund(P0, k) : o.fein ? rauh(P0, o.fein, k) : P0;
    const n = P.length;
    let u0 = 1e9,
      u1 = -1e9,
      v0 = 1e9,
      v1 = -1e9,
      cu = 0,
      cv = 0;
    for (const q of P) {
      u0 = Math.min(u0, q[0]);
      u1 = Math.max(u1, q[0]);
      v0 = Math.min(v0, q[1]);
      v1 = Math.max(v1, q[1]);
      cu += q[0] / n;
      cv += q[1] / n;
    }
    const br = u1 - u0,
      ho = v1 - v0,
      kl = Math.min(br, ho),
      r = Math.min(o.r, kl * 0.24),
      w = Math.min(o.w ?? 0.012, kl * (o.rund ? 0.3 : 0.14)),
      ra = Math.min(o.rau ?? 0.006, kl * 0.06),
      tu = pm(k, 121) * 0.045,
      tv = pm(k, 122) * 0.06,
      wf = 8 + 8 * rnd(k, 123),
      p1 = rnd(k, 124) * TAU,
      p2 = rnd(k, 125) * TAU,
      hoch = (u, v) =>
        (u - cu) * tu +
        (v - cv) * tv +
        ra *
          (0.62 * Math.sin(u * wf * 1.7 + p1 + v * 9) * Math.cos(v * wf * 1.9 + p2) +
            0.38 * Math.sin(u * wf * 3.3 + p2) * Math.sin(v * wf * 4.1 + p1)),
      aus = P.map((q, i) => {
        const a = P[(i + n - 1) % n],
          b = P[(i + 1) % n],
          x = b[1] - a[1],
          y = a[0] - b[0],
          l = Math.hypot(x, y) || 1;
        return [x / l, y / l];
      }),
      E = P.map((q, i) => r * (0.75 + 0.6 * rnd(k + i, 126)));
    // the face drawn in at its edge: never so far that it folds over
    for (let z = 0; z < 5; z++) {
      let gut = true;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          a = [P[i][0] - aus[i][0] * E[i] - cu, P[i][1] - aus[i][1] * E[i] - cv],
          b = [P[j][0] - aus[j][0] * E[j] - cu, P[j][1] - aus[j][1] * E[j] - cv];
        if (a[0] * b[1] - a[1] * b[0] < 1e-6) gut = false;
      }
      if (gut) break;
      for (let i = 0; i < n; i++) E[i] *= 0.55;
    }
    const V = [], // [u, v, d, how light, how much of the joint's earth]
      T = [],
      [s0, s1] = o.seite || [0.62, 0.2],
      tief = o.d1 - o.d0,
      ring = f => {
        const a = V.length;
        for (let i = 0; i < n; i++) V.push(f(P[i], i));
        return a;
      },
      band = (a, b) => {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          T.push([a + i, b + j, b + i], [a + i, a + j, b + j]);
        }
      };
    const A = ring((q, i) => {
        const u = q[0] - aus[i][0] * E[i],
          v = q[1] - aus[i][1] * E[i];
        return [
          u,
          v,
          o.d1 + hoch(u, v),
          0.95 + 0.13 * rnd(k + i, 127) + 0.07 * clamp((v - cv) / (ho || 1), -0.5, 0.5),
          0,
        ];
      }),
      C = ring((q, i) => [
        q[0],
        q[1],
        o.d1 - r * (0.75 + 0.5 * rnd(k + i, 128)),
        s0 * (0.9 + 0.2 * rnd(k + i, 129)),
        1,
      ]),
      D = ring((q, i) => [q[0] - aus[i][0] * 0.004, q[1] - aus[i][1] * 0.004, o.d0, s1, 1]);
    band(C, A);
    band(D, C);
    let innen = A;
    if (o.mitte) {
      innen = ring((q, i) => {
        const f = 0.5 + 0.1 * pm(k + i, 130),
          a = V[A + i],
          u = mix(a[0], cu, f),
          v = mix(a[1], cv, f);
        return [u, v, o.d1 + w * 0.72 + hoch(u, v) * 1.25, 0.97 + 0.12 * rnd(k + i, 131), 0];
      });
      band(A, innen);
    }
    const M = V.length;
    V.push([cu, cv, o.d1 + w + hoch(cu, cv), 1.02, 0]);
    for (let i = 0; i < n; i++) T.push([innen + i, innen + ((i + 1) % n), M]);
    // the places, a normal at each from the triangles round it
    const X = V.map(q => ort(q[0], q[1], q[2])),
      NN = V.map(() => [0, 0, 0]);
    for (const t of T) {
      if (o.um) t.reverse();
      const [a, b, c] = t.map(i => X[i]),
        z = kreuz(minus(b, a), minus(c, a));
      for (const i of t) for (let j = 0; j < 3; j++) NN[i][j] += z[j];
    }
    const NE = NN.map(eins),
      // its own piece of the picture, turned and moved; the sides go on outwards from the edge
      wi = Math.floor(rnd(k, 132) * 4) * (Math.PI / 2) + pm(k, 133) * 0.25,
      co = Math.cos(wi),
      si = Math.sin(wi),
      ou = rnd(k, 134) * 1.5,
      ov = rnd(k, 135) * 1.5,
      UV = V.map((q, i) => {
        const f = i >= D && i < D + n ? tief : 0,
          z = f ? aus[i - D] : [0, 0],
          a = q[0] - cu + z[0] * f,
          b = q[1] - cv + z[1] * f;
        return [(ou + a * co - b * si) * KORN, (ov + a * si + b * co) * KORN];
      }),
      F = V.map((q, i) => {
        const [h, gr] = o.fleck ? o.fleck(q[0], q[1], NE[i][2]) : [1, 0];
        let c = mal(o.ton, q[3] * h);
        if (gr > 0) c = mix3(c, mal(MOOS, 0.8 + 0.5 * rnd(k + i, 136)), gr);
        return q[4] && !o.seite ? mix3(c, mal(ERDE, q[3] * 1.4), 0.45) : c;
      });
    for (const t of T) for (const i of t) ecke(N, X[i], NE[i], UV[i], F[i]);
    return T.length;
  }

  // ---------------------------------------------------------------- the kinds of wall ----------------------------------------------------------------
  // h: least, usual, greatest height; dick(h): how thick at the foot; an: how far a face leans in per metre; deck: what lies on top; std: hours a metre
  const MAUERN = {
    trocken: {
      name: 'Trockenmauer',
      text: 'Natursteine in Schichten ohne Mörtel, zu beiden Seiten leicht geneigt, Decksteine obenauf.',
      h: [0.4, 0.9, 1.5],
      dick: h => 0.35 + 0.25 * h,
      an: 0.1,
      deck: 0.07,
      std: 7,
      stein: 'sand',
    },
    sitz: {
      name: 'Sitzmauer',
      text: 'Kniehoch mit breiten Platten – zum Hinsetzen am Feuer, am Beet, am Bach.',
      h: [0.35, 0.45, 0.6],
      dick: () => 0.42,
      an: 0.05,
      deck: 0.075,
      platte: 0.66,
      ueber: 0.045,
      std: 4.5,
      stein: 'sand',
      sitz: true,
    },
    kalk: {
      name: 'Weinbergmauer',
      text: 'Heller Kalkstein in dünnen Schichten, warm und trocken: der Platz für Eidechsen und Thymian.',
      h: [0.4, 0.8, 1.3],
      dick: h => 0.34 + 0.25 * h,
      an: 0.11,
      deck: 0.055,
      std: 8,
      stein: 'kalk',
    },
    hang: {
      name: 'Mauer mit Hangbeet',
      text: 'Vorn Naturstein, leicht zum Hang geneigt, dahinter Erde bis obenhin: ein Beet auf Augenhöhe.',
      h: [0.4, 0.75, 1.2],
      dick: h => 0.36 + 0.2 * h,
      an: 0.13,
      deck: 0.06,
      std: 9,
      stein: 'sand',
      hang: true,
    },
    friesen: {
      name: 'Friesenwall',
      text: 'Runde Feldsteine, innen Erde, oben bewachsen – ein Wall, der blüht.',
      h: [0.5, 0.8, 1.1],
      dick: h => 0.62 + 0.5 * h,
      an: 0.2,
      deck: 0,
      std: 5,
      stein: 'feld',
    },
  };
  const BEWUCHS = [
    { id: 'etwas', name: 'etwas Grün', text: 'Thymian, Mauerpfeffer und kleine Farne in den Fugen' },
    { id: 'viel', name: 'reich bewachsen', text: 'Polster hängen über die Steine' },
    { id: 'efeu', name: 'Efeu', text: 'alt und eingewachsen, auch im Winter grün' },
    { id: 'ohne', name: 'nur Stein', text: 'frisch gesetzt' },
  ];
  // what grows in a dry wall and stands in no bed: kinds of gb_gruen.js, added to its list
  const DAZU = {
    ln_mauerpfeffer: {
      h: 0.045,
      b: 0.2,
      bau: 'polster',
      karten: 13,
      n: 46,
      gruen: '#6f8a3c',
      spitzen: '#9cb255',
      zweig: 'zweig',
      kr: 0.011,
      stl: 0.014,
      fb: '#e0c936',
      zeit: { auf: [70, 115], bl: [[158, 200]], ab: [400, 401], wi: 'gruen' },
      weich: 0.08,
    },
    ln_glocke: {
      h: 0.085,
      b: 0.27,
      bau: 'polster',
      karten: 14,
      n: 64,
      gruen: '#4e7038',
      spitzen: '#6d8f4d',
      zweig: 'oval',
      kr: 0.016,
      stl: 0.022,
      farben: ['#8579c9', '#7468bd', '#978cd6'],
      zeit: {
        auf: [75, 125],
        bl: [
          [156, 205],
          [240, 262, 0.35],
        ],
        ab: [400, 401],
        wi: 'gruen',
      },
      weich: 0.12,
    },
    ln_farn: {
      h: 0.2,
      b: 0.3,
      bau: 'rosette',
      gruen: '#4a6f30',
      spitzen: '#6b8f45',
      grund: {
        z: 'farn',
        n: 11,
        l: 0.17,
        b: 0.27,
        innen: 1.05,
        aussen: 0.15,
        stiel: 0.12,
        haengt: 0.2,
        bogen: 0.75,
        r0: 0.02,
        flach: 0.3,
        seg: 3,
      },
      zeit: { auf: [95, 150], bl: [], ab: [400, 401], wi: 'gruen' },
      weich: 0.2,
    },
    // a tuft of the lawn that nobody mows there
    ln_gras: {
      h: 0.15,
      b: 0.24,
      bau: 'gras',
      halme: 34,
      fuss: 0.05,
      breit: 0.0042,
      lang: 1,
      steil: 1.15,
      bogen: 0.95,
      gruen: '#53702f',
      spitzen: '#8da04e',
      zeit: { auf: [62, 120], bl: [], ab: [400, 401], wi: 'gruen' },
      weich: 0.5,
    },
    // … and what the mower leaves standing along a fence: longer, broader blades, falling over
    ln_saum: {
      h: 0.3,
      b: 0.34,
      bau: 'gras',
      halme: 27,
      fuss: 0.075,
      breit: 0.0072,
      lang: 1,
      steil: 1.05,
      bogen: 1.05,
      gruen: '#587a33',
      spitzen: '#a0b25c',
      zeit: { auf: [62, 125], bl: [], ab: [400, 401], wi: 'gruen' },
      weich: 0.6,
    },
    ln_moos: {
      h: 0.022,
      b: 0.17,
      bau: 'polster',
      karten: 9,
      n: 0,
      gruen: '#566b22',
      spitzen: '#7f9433',
      zeit: { auf: [1, 2], bl: [], ab: [400, 401], wi: 'gruen' },
      weich: 0,
    },
  };
  for (const [id, A] of Object.entries(DAZU))
    if (!GBGRUEN.ARTEN[id]) GBGRUEN.ARTEN[id] = Object.assign(A, A.fb || !A.farben ? {} : { fb: A.farben[0] });

  const dick = o => {
    const M = MAUERN[o.mauer] || MAUERN.trocken;
    return Math.round(M.dick(o.h) * 20) / 20;
  };
  // one piece of the wall from a to e along the way (all of it, or what a gap leaves of it) into the nets X.NS (courses), X.ND (slabs), X.NG (earth), X.N0
  // (ballast), its plants into X.gruen
  function stueck(X, a, e, seed) {
    const { M, S, F: FO, wall, T, an, H, EIN, wuchs, NS, ND, NG, gruen } = X,
      Wg = { at: s => X.W.at(s + a) },
      G = e - a,
      Z = GBGEL.lager(H + EIN, X.seed, FO.lage).map(z => z - EIN),
      n = Z.length - 1,
      // a long wall takes simpler stones: it is seen from further away
      viel = X.viel,
      fein = viel < 460 ? 0.085 : viel < 900 ? 0.14 : 0,
      ring = viel < 460,
      // broad stains: rain runs down it, green climbs from the foot
      fleck = (u, v, nz) => {
        const f = GBFORM.welle(u * 0.9 + v * 0.7, 3) * 0.5 + GBFORM.welle(u * 2.6 - v * 1.9, 4) * 0.3,
          fuss = clamp(1 - v / 0.32, 0, 1),
          gr = clamp(fuss * 0.55 + f * 0.35 - 0.2 + (nz > 0.5 ? 0.16 : 0), 0, 0.6) * (wuchs ? 1 : 0.25);
        return [(1 - 0.32 * fuss) * (1 + 0.12 * f), gr];
      };
    // ---- the two faces ----
    const koepfe = [0, 1].map(e =>
        Z.map((z, i) => ((i + e) % 2 ? 0.37 : 0.23) * (0.92 + 0.16 * rnd(seed + i + e * 50, 14)) * (wall ? 1.15 : 1))
      ),
      von = i => koepfe[0][clamp(i, 0, n - 1)],
      bis = i => G - koepfe[1][clamp(i, 0, n - 1)],
      halb = v => T / 2 - an * Math.max(0, v);
    let steine = 0;
    for (const s of [1, -1]) {
      const ort = (u, v, d) => {
          const q = Wg.at(u),
            a = s * (halb(v) + d);
          return [q.x + q.nx * a, q.y + q.ny * a, v];
        },
        // laid in stretches of seven metres that are toothed into each other (no joint over a joint there either)
        m7 = Math.max(1, Math.ceil(G / 7)),
        zahn = i => (i % 2 ? 0.095 : -0.095),
        L = Array.from({ length: m7 }, (_, c) =>
          GBGEL.lagen(
            Z,
            c ? i => (G * c) / m7 + zahn(i) : von,
            c < m7 - 1 ? i => (G * (c + 1)) / m7 + zahn(i) : bis,
            seed + (s > 0 ? 0 : 500) + c * 977,
            { welle: wall ? 0.03 : 0.015, grob: wall ? 0.75 : 1 }
          )
        ).flat();
      for (const l of L) {
        const binder = !wall && l.i === Math.max(1, Math.floor(n / 2));
        let ab = 0.6 + (s > 0 ? 0 : 0.5);
        for (const q of l.steine) {
          // one long stone a metre reaches deep into the wall: it stands out a little
          const mitte = (q.u0 + q.u1) / 2,
            bind = binder && q.hoch === 1 && mitte >= ab;
          if (bind) ab = mitte + 1;
          if (X.hang && s === X.hang.s && X.hang.hoch(mitte, 0) > l.z1 + 0.06) continue;
          stein(NS, q.P, ort, {
            k: q.k + (s > 0 ? 0 : 0.5),
            d0: -0.075,
            d1: pm(q.k, 11) * 0.011 + (bind ? 0.022 : 0),
            r: FO.r * (0.8 + 0.6 * rnd(q.k, 12)),
            w: FO.rund ? 0.05 : 0.008 + 0.016 * rnd(q.k, 13),
            rau: FO.rau,
            rund: FO.rund,
            fein,
            mitte: ring && (q.u1 - q.u0) * (l.z1 - l.z0) > 0.03,
            ton: steinTon(S, q.k + s),
            um: s > 0,
            fleck,
          });
          steine++;
          // ---- in the joints ----
          if (wuchs && l.i > 0 && rnd(q.k, 141) < 0.085 * wuchs * (wall ? 2 : 1)) {
            const v = l.z0 + 0.01,
              u = clamp(q.u0, 0.25, G - 0.25),
              p = Wg.at(u),
              a = s * (halb(v) - 0.015),
              z = rnd(q.k, 142),
              art =
                v < H * 0.72 && z < 0.36
                  ? 'farn'
                  : z < 0.3
                    ? 'ln_mauerpfeffer'
                    : z < 0.52
                      ? 'ln_glocke'
                      : z < 0.7
                        ? 'thymian'
                        : z < 0.8
                          ? 'steinkraut'
                          : 'ln_moos';
            // (the maidenhair spleenwort: the fern of the old walls)
            if (art === 'farn') {
              farn(
                X.NF,
                ort(u, v + 0.012, 0.004),
                [p.nx * s, p.ny * s],
                q.k * 10 + s,
                'streif',
                0.85 + 0.5 * rnd(q.k, 143)
              );
              X.farne++;
              continue;
            }
            gruen.push({
              art,
              x: p.x + p.nx * a,
              y: p.y + p.ny * a,
              z: v,
              h: (art === 'thymian' || art === 'steinkraut' ? 0.55 : 0.8) * (0.75 + 0.5 * rnd(q.k, 143)),
              k: Math.floor(q.k * 10) + 7,
            });
          }
        }
      }
      // the hearting behind the joints: dark, seen only through them
      const m = Math.max(2, Math.ceil(G / 0.3)),
        dunkel = [0.13, 0.13, 0.13];
      for (let i = 0; i < m; i++) {
        const E = [
          [0.05 + ((G - 0.1) * i) / m, -EIN],
          [0.05 + ((G - 0.1) * (i + 1)) / m, -EIN],
          [0.05 + ((G - 0.1) * (i + 1)) / m, H - 0.012],
          [0.05 + ((G - 0.1) * i) / m, H - 0.012],
        ].map(([u, v]) => {
          const q = Wg.at(u);
          return [ort(u, v, -0.062), [q.nx * s, q.ny * s, 0], [u, v], dunkel];
        });
        for (const j of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) ecke(NS, ...E[j]);
      }
    }
    if (!wall) {
      const m = Math.max(2, Math.ceil(G / 0.4)),
        y = halb(H) - 0.05;
      for (let i = 0; i < m; i++) {
        const E = [
          [i, -y],
          [i + 1, -y],
          [i + 1, y],
          [i, y],
        ].map(([j, c]) => {
          const q = Wg.at(0.05 + ((G - 0.1) * j) / m);
          return [
            [q.x + q.nx * c, q.y + q.ny * c, H - 0.013],
            [0, 0, 1],
            [j, c],
            [0.13, 0.13, 0.13],
          ];
        });
        for (const j of [0, 1, 2, 0, 2, 3]) ecke(NS, ...E[j]);
      }
    }
    // ---- the ends: head stones, reaching long and short into the wall by turns – one through all of it, two or three beside each other ----
    for (const e of [0, 1]) {
      const q = Wg.at(e ? G : 0),
        sg = e ? 1 : -1;
      let vorher = [];
      for (let i = 0; i < n; i++) {
        const k = seed + 900 + i * 11 + e * 5,
          y0 = halb(Z[i]),
          y1 = halb(Z[i + 1]),
          breit = y0 + y1,
          hoch = Z[i + 1] - Z[i],
          // joints across, never above those of the course below
          m = FO.rund
            ? clamp(Math.round(breit / 0.34 - (i % 2 ? 0.5 : 0)), 1, 4)
            : breit < 0.4
              ? 1
              : i % 2
                ? 1 + (rnd(k, 16) < 0.3 ? 1 : 0) + (breit > 0.85 ? 1 : 0)
                : 2 + (breit > 0.62 && rnd(k, 16) < 0.4 ? 1 : 0),
          FU = [];
        for (let z = 1; z < m; z++) {
          let t = (z + 0.32 * pm(k + z, 17)) / m;
          for (const o of vorher) if (Math.abs(t - o) * breit < 0.09) t = o + ((t < o ? -1 : 1) * 0.1) / breit;
          FU.push(clamp(t, 0.16, 0.84));
        }
        FU.sort((a, b) => a - b);
        vorher = FU;
        const T_ = [0, ...FU, 1];
        for (let z = 0; z < m; z++) {
          const kk = k + z * 1.7,
            [ta, tb] = [T_[z], T_[z + 1]];
          stein(
            NS,
            GBGEL.umriss(
              mix(-y0, y0, ta),
              mix(-y1, y1, ta),
              mix(-y0, y0, tb),
              mix(-y1, y1, tb),
              () => Z[i] + 0.004 * pm(kk, 18),
              () => Z[i + 1] - hoch * 0.05 * rnd(kk, 19),
              kk
            ),
            (c, v, d) => [q.x + q.nx * c + q.tx * sg * d, q.y + q.ny * c + q.ty * sg * d, v],
            {
              k: kk,
              d0: -koepfe[e][i] + 0.008,
              d1: 0.014 * pm(kk, 15),
              r: FO.r * 1.3,
              w: FO.rund ? 0.05 : 0.016,
              rau: FO.rau * 1.3,
              rund: FO.rund,
              fein: fein || 0.14,
              mitte: true,
              ton: steinTon(S, kk),
              um: !e,
              seite: m > 1 && z > 0 && z < m - 1 ? undefined : [0.92, 0.8],
              fleck: (c, v, nz) => fleck(c + (e ? G : 0), v, nz),
            }
          );
          steine++;
        }
        // what lies behind their joints
        for (const c of FU) {
          const E = [
            [c - 0.05, Z[i] + 0.01],
            [c + 0.05, Z[i] + 0.01],
            [c + 0.05, Z[i + 1] - 0.01],
            [c - 0.05, Z[i + 1] - 0.01],
          ].map(([t, v]) => {
            const y = mix(-y0, y0, t);
            return [
              [q.x + q.nx * y - q.tx * sg * 0.06, q.y + q.ny * y - q.ty * sg * 0.06, v],
              [q.tx * sg, q.ty * sg, 0],
              [y, v],
              [0.13, 0.13, 0.13],
            ];
          });
          for (const z of e ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) ecke(NS, ...E[z]);
        }
      }
    }
    // ---- on top: slabs laid across, no two alike – or earth, held by the boulders ----
    const yo = halb(H) + (M.ueber ?? 0.028);
    if (M.deck) {
      const lang = M.platte || 0.5,
        m = Math.max(1, Math.round((G + 0.05) / lang)),
        F = Array.from({ length: m }, (_, i) => 0.72 + 0.56 * rnd(seed + i, 71)),
        sum = F.reduce((a, b) => a + b, 0);
      let u = -0.025;
      for (let i = 0; i < m; i++) {
        const l = ((G + 0.05) * F[i]) / sum,
          e = u + l,
          k = seed + 300 + i * 3.7,
          j = q => pm(k, 72 + q),
          f = 0.005 + 0.006 * rnd(k, 90),
          g = q => Math.min(0.06, l * 0.14) * (0.3 + 0.7 * rnd(k, 80 + q)),
          c = q => -yo + 0.024 * rnd(k, 84 + q),
          d = q => yo - 0.024 * rnd(k, 88 + q),
          du = 0.012 * j(3); // its joints not quite square to the wall
        stein(
          ND,
          [
            [u + f + g(0) - du, c(0)],
            [(u + e) / 2 + 0.06 * j(1), c(1) - 0.006],
            [e - f - g(1) - du, c(2)],
            [e - f - du * 0.6, -yo + 0.045],
            [e - f + du * 0.6, yo - 0.045],
            [e - f - g(2) + du, d(0)],
            [(u + e) / 2 + 0.06 * j(2), d(1) + 0.006],
            [u + f + g(3) + du, d(2)],
            [u + f + du * 0.6, yo - 0.045],
            [u + f - du * 0.6, -yo + 0.045],
          ],
          (a, b, h) => {
            const q = Wg.at(a);
            return [q.x + q.nx * b, q.y + q.ny * b, H + h];
          },
          {
            k,
            d0: 0.002,
            d1: M.deck * (0.86 + 0.2 * rnd(k, 93)),
            r: clamp(FO.r * 0.8, 0.01, 0.02),
            w: 0.004,
            rau: 0.005,
            fein: fein ? 0.11 : 0.2,
            mitte: ring,
            ton: mal(steinTon(S, k), 1.05),
            um: false,
            seite: [0.86, 0.6],
            fleck: (a, b, nz) => {
              const x = GBFORM.welle(a * 1.7 + b * 3.1, 5) * 0.5 + GBFORM.welle(a * 4.3 - b * 2.2, 6) * 0.4;
              return [1 + 0.14 * x, clamp(x * 0.7 - 0.22, 0, 0.55) * (nz > 0.4 ? 1 : 0.4) * (wuchs ? 1 : 0)];
            },
          }
        );
        // a cushion here and there over the edge
        if (wuchs && rnd(k, 151) < 0.16 * wuchs) {
          const s = rnd(k, 152) < 0.5 ? 1 : -1,
            q = Wg.at(clamp(e, 0.2, G - 0.2)),
            a = s * (yo - 0.05);
          gruen.push({
            art: ['ln_mauerpfeffer', 'ln_moos', 'thymian', 'ln_glocke'][Math.floor(rnd(k, 153) * 4)],
            x: q.x + q.nx * a,
            y: q.y + q.ny * a,
            z: H + M.deck * 0.9,
            h: 0.6 + 0.4 * rnd(k, 154),
            k: Math.floor(k * 10),
          });
        }
        u = e;
      }
    } else {
      // a back of earth between the boulders
      const m = Math.max(3, Math.ceil(G / 0.22)),
        q_ = 7,
        P = [];
      for (let i = 0; i <= m; i++) {
        const u = (G * i) / m,
          w = Wg.at(u),
          en = Math.sqrt(clamp(Math.min(u, G - u) / 0.5 + 0.02, 0, 1)),
          R = [];
        for (let j = 0; j < q_; j++) {
          const t = (j / (q_ - 1)) * 2 - 1,
            a = t * (halb(H) - 0.045),
            z = H - 0.05 + en * 0.13 * (1 - Math.pow(Math.abs(t), 2.4)) + 0.018 * GBFORM.welle(u * 2.3 + j * 0.9, 8);
          R.push([w.x + w.nx * a, w.y + w.ny * a, z]);
        }
        P.push(R);
      }
      for (let i = 0; i < m; i++)
        for (let j = 0; j < q_ - 1; j++) {
          const a = P[i][j],
            b = P[i + 1][j],
            c = P[i + 1][j + 1],
            d = P[i][j + 1],
            nn = eins(kreuz(minus(b, a), minus(d, a))),
            f = mal([0.2, 0.18, 0.17], 0.8 + 0.4 * rnd(i * 7 + j, 9)),
            t = p => [p[0], p[1]];
          for (const p of [a, b, c, a, c, d]) ecke(NG, p, nn, t(p), f);
        }
      // … and what grows on it
      if (wuchs)
        for (let u = 0.25, i = 0; u < G - 0.2; i++) {
          const k = seed + 700 + i * 3,
            q = Wg.at(u),
            a = pm(k, 1) * (halb(H) - 0.12),
            z = rnd(k, 2),
            art =
              z < 0.4
                ? 'ln_gras'
                : z < 0.5
                  ? 'thymian'
                  : z < 0.62
                    ? 'steinkraut'
                    : z < 0.74
                      ? 'blauschwingel'
                      : z < 0.82
                        ? 'lavendel'
                        : z < 0.9
                          ? 'ln_glocke'
                          : 'katzenminze';
          gruen.push({
            art,
            x: q.x + q.nx * a,
            y: q.y + q.ny * a,
            z: H - 0.02 + 0.08 * (1 - (a / halb(H)) ** 2),
            h: 0.7 + 0.4 * rnd(k, 3),
            k: k * 10,
          });
          u += (0.13 + 0.1 * rnd(k, 4)) / (wuchs > 2 ? 1.4 : 1);
        }
    }
    // ---- grass and herbs that nobody mows close to its foot ----
    if (wuchs)
      for (const s of [1, -1])
        for (let u = 0.1, i = 0; u < G; i++) {
          const k = seed + 1300 + i * 3 + (s > 0 ? 1 : 0),
            q = Wg.at(u),
            a = s * (T / 2 + 0.03 + 0.05 * rnd(k, 1)),
            z = rnd(k, 2);
          u += (0.34 + 0.5 * rnd(k, 4)) / (wuchs > 2 ? 1.6 : 1);
          if (X.hang && s === X.hang.s) continue; // (there lies the earth)
          if (z >= 0.62 && z < 0.8) {
            farn(
              X.NF,
              [q.x + q.nx * a, q.y + q.ny * a, 0.01],
              [q.nx * s, q.ny * s],
              k * 10 + 3,
              'wurm',
              0.72 + 0.4 * rnd(k, 3)
            );
            X.farne++;
            continue;
          }
          gruen.push({
            art: z < 0.4 ? 'ln_gras' : z < 0.62 ? 'w_rispe' : z < 0.9 ? 'frauenmantel' : 'w_glockenblume',
            x: q.x + q.nx * a,
            y: q.y + q.ny * a,
            z: 0,
            h: (z < 0.4 ? 0.9 : z < 0.62 ? 0.38 : 0.7) * (0.8 + 0.5 * rnd(k, 3)),
            k: k * 10 + 3,
          });
        }
    // ---- the bed of ballast it stands on (seen while it is built) ----
    const gb = T / 2 - 0.02;
    for (let u = 0; u < G - 1e-6;) {
      const e = Math.min(G, u + 0.4),
        a = Wg.at(u),
        b = Wg.at(e),
        E = [
          [a.x - a.nx * gb, a.y - a.ny * gb, 0.012],
          [b.x - b.nx * gb, b.y - b.ny * gb, 0.012],
          [b.x + b.nx * gb, b.y + b.ny * gb, 0.012],
          [a.x + a.nx * gb, a.y + a.ny * gb, 0.012],
        ];
      for (const j of [0, 1, 2, 0, 2, 3]) ecke(X.N0, E[j], [0, 0, 1], [E[j][0], E[j][1]], [0.42, 0.45, 0.55]);
      u = e;
    }
    X.steine += steine;
    return n;
  }
  // ---- earth heaped behind the wall: level for a bed's width, then sloping down (1 : 1.5), running out towards both ends ----
  const KRONE = 0.6,
    glatt = t => {
      const q = clamp(t, 0, 1);
      return q * q * (3 - 2 * q);
    };
  // the bank behind a piece of wall G metres long: s the side it lies on (1 left of the line), hoch(u, d) its height d metres behind the wall
  function hang(X, G) {
    const { H } = X,
      lauf = 1.5 * H,
      en = u => glatt(Math.min(u, G - u) / Math.min(G * 0.45, 0.5 + 1.1 * H));
    return {
      s: X.o.hang === 'rechts' ? -1 : 1,
      weit: KRONE + lauf,
      en,
      hoch(u, d) {
        const E = en(u),
          kr = KRONE * (0.35 + 0.65 * E),
          oben = (H - 0.015) * E,
          t = (d - kr) / Math.max(0.05, lauf * (0.25 + 0.75 * E)),
          z = t <= 0 ? oben + 0.035 * E * Math.sin((Math.PI * d) / kr) : oben * (1 - glatt(t));
        return z + (z > 0.04 ? 0.022 * GBFORM.welle(u * 1.6 + d * 2.1, 11) * Math.min(1, z * 4) : 0);
      },
    };
  }
  function bank(K, X, a, G) {
    const { W: Wg, T, an, gruen, wuchs, hang: B_, seed } = X,
      { s, weit } = B_,
      m = Math.max(4, Math.ceil(G / 0.24)),
      n = Math.max(8, Math.ceil(weit / 0.16)),
      nx = n + 1,
      pos = new Float32Array((m + 1) * nx * 3),
      nor = new Float32Array((m + 1) * nx * 3),
      uv = new Float32Array((m + 1) * nx * 2),
      tri = [],
      // from the back of the wall outwards: where the place d metres behind it lies
      ort = (u, d) => {
        const q = Wg.at(a + u),
          z = B_.hoch(u, d),
          y = s * (T / 2 - an * Math.max(0, B_.hoch(u, 0)) - 0.04 + d);
        return [q.x + q.nx * y, q.y + q.ny * y, z > 0.012 ? z : -0.03];
      };
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const u = (G * i) / m,
          d = (weit * j) / n,
          p = ort(u, d),
          q = eins(
            kreuz(minus(ort(u + 0.05, d), ort(u - 0.05, d)), minus(ort(u, d + 0.05), ort(u, Math.max(0, d - 0.05))))
          ),
          k = i * nx + j;
        pos.set(p, k * 3);
        nor.set(q[2] < 0 ? mal(q, -1) : q, k * 3);
        uv.set([p[0], p[1]], k * 2);
        if (i < m && j < n)
          tri.push(
            ...(s > 0 ? [k, k + nx, k + nx + 1, k, k + nx + 1, k + 1] : [k, k + nx + 1, k + nx, k, k + 1, k + nx + 1])
          );
      }
    K.netz('gel_rasen', { pos, nor, uv, tri: new Uint32Array(tri), ph: 3, bt: 'Erde' });
    if (!wuchs) return;
    // the bed on top: cushions at the edge, taller ones behind; grass and meadow flowers down the slope
    const setz = (art, u, d, h, k) => {
        const p = ort(u, d);
        if (p[2] > 0.12) gruen.push({ art, x: p[0], y: p[1], z: p[2] - 0.01, h, k: Math.floor(k * 10) });
      },
      RANDP = ['thymian', 'steinkraut', 'ln_glocke', 'ln_mauerpfeffer', 'storchschnabel'],
      BEET = [
        'lavendel',
        'katzenminze',
        'salbei',
        'frauenmantel',
        'margerite',
        'fetthenne',
        'blauschwingel',
        'storchschnabel',
      ],
      WIESE = ['ln_gras', 'ln_gras', 'ln_gras', 'w_margerite', 'ln_gras', 'w_glockenblume', 'w_rispe'],
      dicht = wuchs > 2 ? 1.35 : 1;
    // (the same kind stays for a while: planted in groups)
    const art = (L, u, k) => L[Math.floor(rnd(Math.floor((u + a) / 0.95) + k, 171) * L.length)];
    for (let u = 0.2, i = 0; u < G - 0.15; i++) {
      const k = seed + 1700 + i * 5;
      setz(art(RANDP, u, 3), u, 0.07 + 0.06 * rnd(k, 172), 0.8 + 0.4 * rnd(k, 173), k);
      setz(art(BEET, u, 40), u + 0.12 * pm(k, 174), 0.3 + 0.24 * rnd(k, 175), 0.8 + 0.35 * rnd(k, 176), k + 1);
      for (let d = KRONE + 0.12 + 0.2 * rnd(k, 177), j = 0; d < weit; j++) {
        setz(
          WIESE[Math.floor(rnd(k + j, 178) * WIESE.length)],
          u + 0.14 * pm(k + j, 179),
          d,
          0.8 + 0.5 * rnd(k + j, 180),
          k + 2 + j * 0.3
        );
        d += 0.32 + 0.2 * rnd(k + j, 181);
      }
      u += (0.29 + 0.1 * rnd(k, 182)) / dicht;
    }
  }
  // a seat of oak on a sitting wall: three boards on two battens, a finger's breadth above the slabs, where the wall runs straightest; one every five metres.
  // From a to e of the way into the net N; → how long they are, one after the other
  function baenke(X, N, a, e) {
    const { W: Wg, T, an, M, o } = X,
      G = e - a,
      breit = T - 2 * an * (o.h - M.deck) + 2 * M.ueber - 0.07, // (a strip of stone stays free on both sides)
      n = Math.round(G / 5.5) || (G > 1.7 ? 1 : 0),
      out = [];
    for (let i = 0; i < n; i++) {
      const u0 = a + (G * i) / n,
        u1 = a + (G * (i + 1)) / n,
        l = Math.min(1.65, u1 - u0 - 0.5),
        k = X.seed + 2300 + i * 17;
      let best = null;
      for (let j = 0; j <= 10; j++) {
        const s = mix(u0 + l / 2 + 0.25, u1 - l / 2 - 0.25, j / 10),
          p = Wg.at(s - l / 2),
          q = Wg.at(s + l / 2),
          m = Wg.at(s),
          stich = Math.hypot(m.x - (p.x + q.x) / 2, m.y - (p.y + q.y) / 2) + Math.abs(j - 5) * 0.002;
        if (!best || stich < best.stich) best = { stich, p, q, m };
      }
      const { p, q, m } = best,
        L = Math.hypot(q.x - p.x, q.y - p.y),
        t = [(q.x - p.x) / L, (q.y - p.y) / L],
        // its middle between the chord and the bend
        mx = ((p.x + q.x) / 2 + m.x) / 2,
        my = ((p.y + q.y) / 2 + m.y) / 2,
        ort = (u, y, z) => [mx + t[0] * u - t[1] * y, my + t[1] * u + t[0] * y, o.h + z],
        nb = Math.max(2, Math.round(breit / 0.135)),
        b = (breit - (nb - 1) * 0.012) / nb,
        eiche = x => mix3(holzTon(x, 'neu'), holzTon(x + 3, 'grau'), 0.42);
      for (const s of [-1, 1])
        riegel(N, ort(s * L * 0.34, -breit * 0.46, 0.013), ort(s * L * 0.34, breit * 0.46, 0.013), k + s, {
          b: 0.07,
          h: 0.03,
          ton: mal(holzTon(k + s, 'grau'), 0.6),
        });
      for (let j = 0; j < nb; j++) {
        const y = -breit / 2 + b / 2 + j * (b + 0.012),
          x = k + 5 + j * 2.3,
          h = 0.019,
          f = 0.005;
        riegel(N, ort(-L / 2 + 0.012 * pm(x, 1), y, 0.028 + h), ort(L / 2 + 0.012 * pm(x, 2), y, 0.028 + h), x, {
          b,
          h: 2 * h,
          Q: [
            [-b / 2, -h],
            [b / 2, -h],
            [b / 2, h - f],
            [b / 2 - f, h],
            [-b / 2 + f, h],
            [-b / 2, h - f],
          ],
          ton: mal(eiche(x), 0.94 + 0.12 * rnd(x, 3)),
        });
        // two screws on each batten
        for (const s of [-1, 1])
          for (const e of [-1, 1]) {
            const c = ort(s * L * 0.34 + 0.006 * pm(x + s, 4), y + e * b * 0.27, 0.0285 + 2 * h),
              r = 0.0046;
            for (const w of [0, 1, 2, 3])
              for (const [cu, cv] of [
                [0, 0],
                [Math.cos((w * TAU) / 4) * r, Math.sin((w * TAU) / 4) * r],
                [Math.cos(((w + 1) * TAU) / 4) * r, Math.sin(((w + 1) * TAU) / 4) * r],
              ])
                ecke(N, [c[0] + cu, c[1] + cv, c[2]], [0, 0, 1], [0.18, 0.5], [0.7, 0.72, 0.8]);
          }
      }
      // (where one sits on it, and the way out over the wall's edge: gg/gg_linien.js)
      out.push({ l: L, b, n: nb, x: mx, y: my, z: o.h + 0.028 + 2 * 0.019, nx: -t[1], ny: t[0] });
    }
    return out;
  }
  function mauer(K, T0, o, B) {
    const M = MAUERN[o.mauer] || MAUERN.trocken,
      S = STEINE[o.stein] || STEINE[M.stein],
      wall = o.mauer === 'friesen',
      F = wall || S.rund ? STEINE.feld : S,
      Wg = linie(o.f, 0.1, o.skizze ? null : o.stoss),
      T = Math.max(dick(o), Math.min(o.f.b, 1.6)),
      an = Math.min(M.an, (T * 0.36) / o.h),
      H = o.h - M.deck,
      seed = 17 + Math.round(Wg.G * 10) + Math.round(o.h * 100),
      // the gap one walks through
      tw = o.torw || 1,
      tor = Number.isFinite(o.tor) && Wg.G > tw + 1.6 ? clamp(o.tor + Wg.vorn - tw / 2, 0.8, Wg.G - tw - 0.8) : null,
      ST =
        tor === null
          ? [[0, Wg.G]]
          : [
              [0, tor],
              [tor + tw, Wg.G],
            ],
      G = ST.reduce((s, q) => s + q[1] - q[0], 0),
      gruen = [],
      X = {
        W: Wg,
        M,
        S,
        F,
        o,
        wall,
        T,
        an,
        H,
        seed,
        gruen,
        EIN: GBGEL.MASS.EIN,
        viel: (2 * G * H) / (F.lage * F.lage * 2.3),
        wuchs: { ohne: 0, etwas: 1, viel: 2.6, efeu: 0.8 }[o.wuchs] ?? 1,
        NS: netz(),
        ND: netz(),
        NG: netz(),
        N0: netz(),
        NF: netz(),
        farne: 0,
        steine: 0,
      };
    let n = 0;
    ST.forEach((q, i) => {
      if (M.hang) X.hang = hang(X, q[1] - q[0]);
      n = stueck(X, q[0], q[1], seed + i * 211);
      if (M.hang) bank(K, X, q[0], q[1] - q[0]);
    });
    // ---- its parts, step by step ----
    teil(K, 'ln_stein', X.N0, { ph: 1, bt: 'Schotter' });
    teil(K, 'ln_stein', X.NS, { ph: 2, bt: 'Mauerstein' });
    teil(K, 'ln_stein', X.ND, { ph: 3, bt: 'Deckstein' });
    teil(K, 'ln_stein', X.NG, { ph: 3, bt: 'Erde' });
    // ivy that has climbed it for years: from the foot up, here and there over the top
    let ranken = 0;
    if (o.wuchs === 'efeu')
      for (const [a, e] of ST) {
        efeu(X.NF, {
          at: Wg.at,
          a,
          e,
          h: o.h,
          halb: v => T / 2 - an * v + (v > H ? 0.03 : 0),
          k: seed + Math.round(a),
          deckung: 0.7,
          seiten: M.hang ? [-hang(X, e - a).s] : null,
        });
        ranken += Math.ceil((e - a) / 0.9);
      }
    if (X.NF.p.length) teil(K, 'ln_laub:ef', X.NF, { ph: 3, bt: 'Bewuchs' });
    const NH = netz(),
      SB = M.sitz && o.sitz !== 'stein' ? ST.flatMap(q => baenke(X, NH, q[0], q[1])) : [];
    if (SB.length) teil(K, 'ln_holz', NH, { ph: 3, bt: 'Sitzbrett' });
    if (gruen.length)
      K.P.push({
        t: 'gruen',
        m: 'gruen',
        ph: 3,
        fein: clamp(Math.sqrt((M.hang ? 42 : 70) / gruen.length), 0.28, 1),
        liste: gruen,
        bt: 'Bewuchs',
      });
    // ---- what stops the walker, its shade on the ground, where the lawn goes ----
    const SCH = [];
    B.achse = { s: 0.25, h: o.h, P: [] }; // (planer: its line, every 25 cm – gb_3d.js krone)
    for (let s = 0; s < Wg.G; s += 0.25) B.achse.P.push([Wg.at(s).x, Wg.at(s).y]);
    B.bareForm = [];
    for (const [a, e] of ST) {
      for (const q of stuecke(Wg, a, e, 0.9))
        K.C.push([-q.L / 2, q.L / 2, -T / 2, T / 2, 0, o.h, { x: q.x, y: q.y, w: q.w, b: true }]);
      for (let s = a; s < e; s += T * 0.45) {
        const q = Wg.at(s);
        SCH.push([q.x, q.y, T * 0.62, 0.95]);
      }
      const R = [];
      for (let s = a; s < e; s += 0.2) R.push([Wg.at(s).x, Wg.at(s).y]);
      R.push([Wg.at(e).x, Wg.at(e).y]);
      B.bareForm.push(GBFORM.band(R, T + 0.04, { kappe: 0 }).P);
      if (M.hang) {
        // the earth behind it: it stops the walker halfway up, the lawn goes where it lies
        const H_ = hang(X, e - a),
          y0 = T / 2,
          tief = KRONE + (H_.weit - KRONE) * 0.5,
          P = [];
        for (const q of stuecke(Wg, a, e, 0.9))
          if (H_.en(clamp(Wg.nah(q.x, q.y) - a, 0, e - a)) > 0.55)
            K.C.push([
              -q.L / 2,
              q.L / 2,
              H_.s > 0 ? y0 : -y0 - tief,
              H_.s > 0 ? y0 + tief : -y0,
              0,
              H * 0.85,
              { x: q.x, y: q.y, w: q.w, b: true },
            ]);
        const rand = (s, f) => {
          const q = Wg.at(s),
            y = H_.s * (y0 + f * H_.weit * (0.2 + 0.8 * H_.en(s - a)));
          return [q.x + q.nx * y, q.y + q.ny * y];
        };
        for (let s = a; s <= e + 1e-6; s += (e - a) / Math.ceil((e - a) / 0.4)) P.push(rand(s, 0));
        for (let s = e; s >= a - 1e-6; s -= (e - a) / Math.ceil((e - a) / 0.4)) P.push(rand(s, 0.9));
        B.bareForm.push(P);
      }
    }
    if (K.P.length) Object.assign(K.P[0], { boden: SCH, hoch: o.h });
    // ---- the list ----
    const V = G * (T - an * H) * H,
      t = V * GBGEL.MASS.HOHL * GBGEL.MASS.DICHTE;
    K.phase(1);
    K.fl('Garten', 'Schotter 0/32 für das Fundament (30 cm)', r2((G + 0.2) * (T + 0.2) * GBGEL.MASS.FUND), 'm³');
    K.phase(2);
    if (wall) {
      K.fl('Garten', 'Lesesteine vom Acker, 15 bis 40 cm', r2(t * 0.62), 't');
      K.fl('Garten', 'Mutterboden für den Kern', r2(V * 0.42), 'm³');
    } else {
      K.fl('Garten', `Mauersteine Naturstein (${S.name}), bruchrau, 10 bis 40 cm`, r2(t), 't');
      K.fl('Garten', 'Hintermauerung und Zwicker (kleine Steine, Bruch)', r2(V * 0.18 * 1.6), 't');
    }
    if (M.hang) {
      const L_ = 1.5 * H;
      K.fl('Garten', 'Dränagekies 16/32 hinter der Mauer', r2(G * H * 0.2), 'm³');
      K.fl('Garten', 'Füllboden für den Hang', r2(G * (KRONE * H + 0.45 * L_ * H) * GBGEL.MASS.AUF), 'm³');
    }
    K.phase(3);
    if (M.deck) K.fl('Garten', `Decksteine Naturstein (${S.name}), ${Math.round(M.deck * 100)} cm stark`, r1(G), 'm');
    if (SB.length) {
      K.holz('Garten', 'Sitzbretter Eiche, gehobelt', [r1(SB[0].b * 100), 3.8], r2(SB[0].l), SB.length * SB[0].n);
      K.holz('Garten', 'Auflageleisten Eiche', [7, 3], 0.4, SB.length * 2);
    }
    const st = gruen.filter(g => !/^w_|moos/.test(g.art)).length;
    if (st)
      K.fl(
        'Garten',
        wall ? 'Polsterstauden und Gräser im 9-cm-Topf' : 'Polsterstauden für die Fugen im 9-cm-Topf',
        st,
        'Stück'
      );
    if (X.farne) K.fl('Garten', 'Farne für Fugen und Mauerfuß im 9-cm-Topf', X.farne, 'Stück');
    if (ranken) K.fl('Garten', 'Efeu im 9-cm-Topf', ranken, 'Stück');
    B.top = o.h;
    B.drape = true;
    B.name = M.name;
    B.phasen = {
      1: [
        'fundament',
        'Fundament',
        'Graben und Schotter',
        `Den Bogen mit einem Gartenschlauch auslegen und einen Graben von ${Math.round((T + 0.2) * 100)} cm Breite und 35 cm Tiefe ausheben. Schotter in zwei Lagen einfüllen und jede stampfen – mehr braucht eine Trockenmauer nicht, sie darf sich bewegen.`,
      ],
      2: [
        'schichten',
        wall ? 'Wall setzen' : 'Schichten',
        wall ? 'Steine und Erde setzen' : 'Schichten setzen',
        M.hang
          ? `${n} Schichten, die dicken Steine unten, jede Fuge über einem Stein. Die Vorderseite lehnt sich ${Math.round(an * 100)} cm je Meter an den Hang. Hinter jeder Schicht 20 cm Kies, dann Erde in Lagen von höchstens 25 cm einfüllen und stampfen – Wasser muss hinter der Mauer ablaufen können.`
          : wall
            ? 'Die größten Steine nach unten, eine Handbreit in den Boden. Jede Reihe leicht nach innen neigen, dahinter Erde füllen und stampfen, dann die nächste Reihe auf Lücke. Die Pflanzen gleich mit in die Fugen setzen.'
            : `${n} Schichten, die dicken Steine unten. Beide Seiten zugleich hochziehen, jeden Stein auf zwei andere legen, nie Fuge auf Fuge. Jeden Meter ein Binder, der tief in die Mauer reicht; die Mitte mit kleinen Steinen satt ausstopfen. Beide Seiten neigen sich nach innen, ${Math.round(an * 100)} cm auf den Meter.`,
      ],
      3: [
        'krone',
        wall ? 'Krone' : 'Decksteine',
        wall ? 'Krone bepflanzen' : 'Decksteine auflegen',
        wall
          ? 'Oben eine Handbreit magere Erde aufwölben, bepflanzen und den ersten Sommer gießen.'
          : 'Die breitesten und schwersten Platten zuletzt quer über die Mauer legen, damit kein Wasser in den Kern läuft. Polsterstauden mit etwas Lehm in die Fugen drücken.' +
            (SB.length
              ? ' Die Eichenbretter mit einem Finger Luft auf zwei Leisten schrauben: So trocknen sie nach jedem Regen.'
              : ''),
      ],
    };
    B.info = {
      lang: r2(Wg.G),
      dick: r2(T),
      lagen: n,
      steine: X.steine,
      t: r1(t),
      an,
      pflanzen: st + X.farne + ranken,
      sitze: SB.map(q => [q.x, q.y, q.z, q.nx, q.ny].map(v => Math.round(v * 1000) / 1000)),
      std: r1(G * M.std * (o.h / M.h[1])),
    };
    return B;
  }
  // half its thickness at half its height (gb_linie_stoss.js: up to where a fence or a hedge comes)
  const halb = o => {
    const M = MAUERN[o.mauer] || MAUERN.trocken,
      T = Math.max(dick(o), Math.min(o.f.b, 1.6));
    return T / 2 - (Math.min(M.an, (T * 0.36) / o.h) * o.h) / 2;
  };
  return { MAUERN, STEINE, BEWUCHS, stein, mauer, dick, halb };
};
