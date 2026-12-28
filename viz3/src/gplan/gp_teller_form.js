// ===================== natur-korb 1: what the kitchen makes of the harvest – cut, in the pan, on the plate (GPTELLER, pure) =====================
// Falko, 24.12.2026: „… oder wenn ich damit in der küche etwas schönes kochen könnte“. More small models for gplan/gp_ernte_form.js (the same triangles with a colour
// at every corner, the same one material): every kind of the harvest once it is cut – slices with their rind, wedges with the peel, halves with the stone's hollow,
// rings, leaves –, bread, a wooden bowl, a cake cut into eight, a chef's knife, a cooking pot, and the finished dish as it comes to the table.
//   GPEFORM.ding('gericht', { g, rest })     a dish on its plate; g: { art, S: [kinds], K: [herbs], c, d, k } (gp_gerichte.js), rest: 1 full … 0 eaten
//   GPEFORM.ding('schnitz', { s, braun, k }) one cut piece of a kind       .ding('schnitze', { S, n, r, hauf, braun })  many of them, spread or heaped
//   GPEFORM.ding('zerlegt', { s, p })        a thing on the board, cut through to p (0 … 1)
// Tested in node: viz3/test/unit/natur_korb.test.mjs.
import { GPEFORM as F } from './gp_ernte_form.js';
import { GPEDAT } from './gp_ernte_daten.js';
export const GPTELLER = (() => {
  const { sin, cos, PI, min, max, sqrt, abs, floor, round, hypot, pow } = Math,
    TAU = PI * 2,
    {
      lin,
      hell,
      mf,
      glatt,
      clamp,
      rausch,
      stueck,
      dreh,
      rohr,
      kurve,
      blatt,
      kugelProf,
      mal,
      an,
      um,
      gross,
      reihe,
      setz,
    } = F,
    S = GPEDAT.SORTEN,
    GA = 2.39996;
  // ---------------- small solids ----------------
  // triangles turned outwards as seen from a point inside
  function aussen(P, I, m) {
    for (let t = 0; t < I.length; t += 3) {
      const a = P[I[t]],
        b = P[I[t + 1]],
        c = P[I[t + 2]],
        u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        d = [0, 1, 2].reduce((s, k) => s + n[k] * ((a[k] + b[k] + c[k]) / 3 - m[k]), 0);
      if (d < 0) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]];
    }
    return I;
  }
  const gitter = (n, m) => {
    const I = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const a = j * (m + 1) + i;
        I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
      }
    return I;
  };
  // a slice: rind, flesh, a ring of seeds; it lies flat on its origin
  function scheibe(G, M, R, o) {
    const { r, h } = o,
      rand = lin(o.rand),
      innen = lin(o.innen),
      mitte = lin(o.mitte || o.innen),
      kern = o.kern ? lin(o.kern[0]) : null,
      k = R() * 9,
      b = o.braun || 0,
      gold = lin('#a8692a');
    dreh(
      G,
      M,
      [
        [0, 0],
        [r * 0.95, 0],
        [r, h * 0.2],
        [r, h * 0.8],
        [r * 0.95, h],
        [r * 0.62, h * 1.02],
        [r * 0.3, h],
        [0, h],
      ],
      o.seg || 11,
      (t, a, q) => {
        let c = q > r * 0.97 ? rand : mf(mitte, innen, clamp((q / r - 0.25) * 1.6, 0, 1));
        if (kern && q > r * 0.5 && q < r * 0.75) c = mf(c, kern, 0.75 * pow(abs(sin((a * o.kern[1]) / 2)), 3));
        return b ? mf(c, gold, b * clamp(0.25 + 0.95 * rausch(a * 2, q * 90, t * 3, k), 0, 1)) : c;
      },
      { wo: a => 1 + (o.unrund || 0.03) * sin(a * 2 + k) }
    );
  }
  // a wedge of a round fruit: peel outside, two cut faces; its foot at the origin, the core towards −x
  function spalte(G, M, R, o) {
    const n = 6,
      m = 3,
      { r, w } = o,
      H = o.hoch || 1,
      hohl = o.hohl || 0.12,
      haut = lin(o.haut),
      haut2 = lin(o.haut2 || o.haut),
      fl = lin(o.fleisch),
      inn = lin(o.innen || o.fleisch),
      b = o.braun || 0,
      gold = lin('#9c5f26'),
      k = R() * 9,
      bk = (c, x) => (b ? mf(c, gold, b * clamp(rausch(x * 3, x * 7, k, 2) + 0.1, 0, 1)) : c),
      lage = (j, az, q) => {
        const t = (j / n) * PI;
        return [
          cos(az) * r * sin(t) * q - r * 0.62,
          r * H * (1 - cos(t)) * (q < 1 ? 0.86 : 1) + (q < 1 ? r * H * 0.14 : 0),
          sin(az) * r * sin(t) * q,
        ];
      },
      mit = [0, r * H, 0];
    let P = [],
      C = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        P.push(lage(j, -w / 2 + (w * i) / m, 1));
        C.push(bk(mf(haut, haut2, glatt(0.2, 0.9, j / n + 0.2 * sin(k + i))), i + j));
      }
    stueck(G, M, P, aussen(P, gitter(n, m), mit), C);
    for (const s of [-1, 1]) {
      P = [];
      C = [];
      for (let j = 0; j <= n; j++)
        for (const q of [hohl, 0.55, 0.96]) {
          P.push(lage(j, (s * w) / 2, q));
          C.push(bk(q === hohl ? inn : fl, j * 2 + q));
        }
      stueck(G, M, P, aussen(P, gitter(n, 2), mit), C);
    }
    if (hohl > 0.2) {
      P = [];
      C = [];
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= 1; i++) {
          P.push(lage(j, -w / 2 + w * i, hohl));
          C.push(inn);
        }
      stueck(G, M, P, aussen(P, gitter(n, 1), mit), C);
    }
  }
  // half a stone fruit, the cut face up
  function haelfte(G, M, R, o) {
    const { r } = o,
      h = r * (o.hoch || 0.95),
      haut = lin(o.haut),
      fl = lin(o.fleisch),
      ke = lin(o.kern || o.fleisch),
      k = R() * 9;
    dreh(
      G,
      M,
      [
        ...[0, 1, 2, 3, 4].map(j => [r * sin((j / 8) * PI), h * (1 - cos((j / 8) * PI))]),
        [r * 0.93, h * 1.01],
        [r * 0.5, h],
        [r * 0.36, h * 0.8],
        [0, h * 0.68],
      ],
      o.seg || 11,
      (t, a, q, y) => (t < 0.52 ? haut : q < r * 0.4 ? ke : hell(fl, 0.94 + 0.12 * rausch(a, q * 80, 1, k))),
      { wo: a => 1 + 0.06 * cos(a) }
    );
  }
  // rings of an onion or a leek: some lie in each other
  function ring(G, M, R, o) {
    const n = o.lagen || 2;
    for (let i = 0; i < n; i++) {
      const r = o.r * (1 - i * (o.d * 1.9)) * (0.95 + 0.1 * R()),
        d = o.r * o.d,
        h = o.h * (0.8 + 0.4 * R());
      if (r < d * 1.6) break;
      dreh(
        G,
        reihe(M, an(R() * 0.002, i * 0.0006, R() * 0.002), um.x((R() - 0.5) * 0.25)),
        [
          [r - d, 0],
          [r, 0],
          [r, h],
          [r - d, h],
          [r - d, 0],
        ],
        13,
        (t, a, q) => mf(lin(o.c), lin(o.c2), (q > r - d / 2 ? 0.7 : 0.1) + 0.2 * sin(a * 3 + i)),
        { wo: a => 1 + 0.06 * sin(a * 2 + i) }
      );
    }
  }
  const stange = (G, M, R, o) => {
    const l = o.l * (0.8 + 0.4 * R()),
      b = (R() - 0.5) * 0.25;
    rohr(
      G,
      M,
      [
        [-l / 2, o.r, b * l],
        [0, o.r * 1.05, 0],
        [l / 2, o.r, b * l],
      ],
      o.r,
      7,
      t => hell(lin(o.c), 0.86 + 0.3 * abs(t - 0.5)),
      { ende: () => lin(o.e || o.c) }
    );
  };
  // a leaf that lies curled
  function kraus(G, M, R, o) {
    const l = o.l * (0.8 + 0.4 * R());
    blatt(G, reihe(M, an(0, 0.004, -l * 0.45), um.x(PI / 2 - 0.15 - 0.35 * R())), {
      l,
      b: o.b * (0.8 + 0.4 * R()),
      n: 5,
      m: 4,
      bogen: -0.7 + 1.5 * R(),
      rinne: 0.5,
      welle: [l * (o.welle || 0.12), 3],
      k: R() * 6,
      prof: t => pow(sin(PI * clamp(0.12 + 0.82 * pow(t, 0.7), 0, 1)), 0.6),
      farbe: (t, s) =>
        mf(mf(lin(o.c), lin(o.d), t), lin(o.rippe || o.c), (1 - glatt(0.03, 0.17, abs(s))) * 0.7 * (1 - 0.6 * t)),
    });
  }
  // ---------------- how each kind looks once it is cut: [form, its measures and colours] ----------------
  const STEIN = (r, haut, fleisch, kern) => ['haelfte', { r, haut, fleisch, kern }];
  const ART = {
    zucchini: [
      'scheibe',
      { r: 0.021, h: 0.006, rand: '#4a7429', innen: '#e4e5b6', mitte: '#cfd896', kern: ['#f4f0d4', 9] },
    ],
    moehre: ['scheibe', { r: 0.0118, h: 0.0052, rand: '#d2691a', innen: '#ec8a2e', mitte: '#f6b75f', seg: 9 }],
    pastinake: ['scheibe', { r: 0.013, h: 0.0055, rand: '#d9c48e', innen: '#efe2b8', mitte: '#f5ecd0', seg: 9 }],
    kartoffel: ['scheibe', { r: 0.0225, h: 0.0075, rand: '#b98f4a', innen: '#efd68a', mitte: '#f3e0a2', unrund: 0.12 }],
    topinambur: ['scheibe', { r: 0.016, h: 0.0065, rand: '#b58a86', innen: '#efe6cc', mitte: '#f5efdc', unrund: 0.16 }],
    meerrettich: ['scheibe', { r: 0.009, h: 0.004, rand: '#c9b48a', innen: '#f3eedd', seg: 8 }],
    knoblauch: ['scheibe', { r: 0.0068, h: 0.0032, rand: '#e6d9bb', innen: '#f3ecd6', seg: 7, unrund: 0.2 }],
    tomate: [
      'spalte',
      { r: 0.029, w: 0.95, haut: '#bf2415', haut2: '#d2401f', fleisch: '#e0603c', innen: '#ecb06a', hoch: 0.86 },
    ],
    kuerbis: [
      'spalte',
      {
        r: 0.05,
        w: 0.26,
        haut: '#cf6218',
        haut2: '#dd7e22',
        fleisch: '#ef9f36',
        innen: '#f3bb5c',
        hohl: 0.58,
        hoch: 0.72,
      },
    ],
    apfel: [
      'spalte',
      { r: 0.034, w: 0.6, haut: '#b2331f', haut2: '#cfae42', fleisch: '#f5ebc4', innen: '#ead9a0', hoch: 0.86 },
    ],
    birne: [
      'spalte',
      { r: 0.031, w: 0.6, haut: '#a9a349', haut2: '#bd8a3c', fleisch: '#f5eed2', innen: '#e9dcae', hoch: 1.25 },
    ],
    quitte: ['spalte', { r: 0.035, w: 0.5, haut: '#d9b93a', fleisch: '#f0dca0', innen: '#d9b56a' }],
    pfirsich: [
      'spalte',
      { r: 0.032, w: 0.62, haut: '#c4562e', haut2: '#e0a544', fleisch: '#f2b550', innen: '#c9502e', hohl: 0.36 },
    ],
    zwetsche: STEIN(0.0165, '#33254c', '#dca03a', '#a8612c'),
    mirabelle: STEIN(0.0125, '#dcae34', '#efc75c', '#b57a34'),
    reneklode: STEIN(0.0165, '#8fa343', '#d5cd72', '#9c8a3c'),
    aprikose: STEIN(0.021, '#df8a2c', '#efa84a', '#a8602c'),
    kirsche: STEIN(0.0105, '#5a0e1c', '#96202c', '#4a1218'),
    sauerkirsche: STEIN(0.01, '#8a121c', '#c2343a', '#7a2020'),
    trauben: ['kugel', { r: 0.0085, c: '#4a2148', d: '#7d6a92' }],
    erbse: ['kugel', { r: 0.0046, c: '#6fa53f', d: '#9cc767' }],
    walnuss: ['nuss', { r: 0.013, c: '#c99a62', d: '#8f6235' }],
    haselnuss: ['kugel', { r: 0.0072, c: '#b07a42', d: '#8a5a2c' }],
    bohne: ['stange', { r: 0.0041, l: 0.036, c: '#467f2e', e: '#c3d69a' }],
    rhabarber: ['stange', { r: 0.0078, l: 0.028, c: '#bd3a4a', e: '#d6dca6' }],
    zwiebel: ['ring', { r: 0.0205, d: 0.13, h: 0.0046, c: '#f3ecec', c2: '#c994ab', lagen: 3 }],
    lauch: ['ring', { r: 0.0135, d: 0.15, h: 0.008, c: '#e6edbd', c2: '#86ab4c', lagen: 3 }],
    kohl: ['blatt', { l: 0.05, b: 0.02, c: '#dfe7b9', d: '#a5bf72', welle: 0.08 }],
    mangold: ['blatt', { l: 0.066, b: 0.04, c: '#2f6a2a', d: '#4d8a39', rippe: '#d24a5e' }],
    gruenkohl: ['blatt', { l: 0.052, b: 0.034, c: '#2c5a34', d: '#4c7f4b', rippe: '#a9c08a', welle: 0.24 }],
    salat: ['blatt', { l: 0.082, b: 0.062, c: '#c3d574', d: '#649b36', rippe: '#eaf0cd', welle: 0.15 }],
  };
  ART.nektarine = ART.pfirsich;
  ART.gurke = [
    'scheibe',
    { r: 0.0225, h: 0.0042, rand: '#3f6a2c', innen: '#dfe8bf', mitte: '#cfdda6', kern: ['#f2f3dc', 10] },
  ];
  ART.kohlrabi = ['scheibe', { r: 0.024, h: 0.006, rand: '#b7cc86', innen: '#eef1d6', mitte: '#f4f5e2' }];
  ART['rote-bete'] = ['scheibe', { r: 0.021, h: 0.006, rand: '#5a1628', innen: '#8a1638', mitte: '#a02a4c' }];
  ART.radieschen = ['scheibe', { r: 0.0118, h: 0.003, rand: '#cf2a3c', innen: '#f7eeee', mitte: '#fbf6f4', seg: 9 }];
  ART.paprika = ['stange', { r: 0.0044, l: 0.042, c: '#bd2114', e: '#e8694a' }];
  ART.spinat = ['blatt', { l: 0.05, b: 0.03, c: '#2a5f26', d: '#44813a', rippe: '#9cc06c' }];
  ART.esskastanie = ['kugel', { r: 0.0115, c: '#e2c48c', d: '#c99e5e' }];
  ART.feige = STEIN(0.0165, '#4c2740', '#c4566a', '#e2a884');
  ART.blutpflaume = STEIN(0.012, '#5a1226', '#b0303c', '#6a2a2a');
  ART['dicke-bohne'] = ['kugel', { r: 0.0075, c: '#8fb35c', d: '#b9d08a' }];
  ART.feuerbohne = ['kugel', { r: 0.007, c: '#7a2a4a', d: '#3a1428' }];
  ART['ewiger-kohl'] = ART.gruenkohl;
  ART['guter-heinrich'] = ART.sauerampfer = [
    'blatt',
    { l: 0.055, b: 0.03, c: '#4f8a38', d: '#7fb052', rippe: '#cfe0a8' },
  ];
  const form = {
    scheibe,
    spalte,
    haelfte,
    ring,
    stange,
    blatt: kraus,
    kugel: (G, M, R, o) =>
      dreh(G, M, kugelProf(o.r * (0.9 + 0.2 * R()), o.r * 1.9, 5), 8, (t, a) =>
        mf(lin(o.c), lin(o.d || o.c), glatt(0.3, 1, t + 0.2 * cos(a)))
      ),
    nuss: (G, M, R, o) =>
      dreh(
        G,
        M,
        kugelProf(o.r, o.r * 1.1, 6),
        12,
        (t, a) => mf(lin(o.c), lin(o.d), rausch(a * 3, t * 20, a, 2) * 0.9),
        { wo: (a, t) => 1 + 0.16 * sin(a * 4 + t * 9) }
      ),
  };
  // o: { s, braun, k }: small berries and what has no entry stay whole
  function schnitz(G, M, R, s, o = {}) {
    const q = ART[s];
    if (q) return form[q[0]](G, M, R, Object.assign({}, q[1], o));
    if (S[s]) setz(G, S[s].ding, S[s].gross ? mal(M, gross(S[s].gross)) : M, { k: floor(R() * 5) });
  }
  F.def('schnitz', [0.03, 0.02, 20], (G, M, R, o) => schnitz(G, M, R, o.s || 'zucchini', { braun: o.braun }));
  const halb = s => {
    const q = ART[s];
    if (q) return q[1].r ? q[1].r : 0.02;
    return S[s] ? min(0.02, (F.MASS[S[s].ding] || { r: 0.012 }).r) : 0.012;
  };
  // many pieces round the middle: kinds by turns; r: how far, hauf: how high the heap, braun: roasted, liegt: flat
  function schnitze(G, M, R, L, o) {
    const n = o.n || 24,
      weit = o.r || 0.07,
      hauf = o.hauf || 0;
    for (let i = 0; i < n; i++) {
      const s = L[i % L.length],
        u = (i + 0.35) / n,
        w = weit * sqrt(u),
        a = i * GA + (o.dreh || 0),
        kipp = (o.liegt ? 0.12 : 0.55) * (R() - 0.5) * 2;
      schnitz(
        G,
        reihe(
          M,
          an(cos(a) * w, (o.y || 0) + hauf * (1 - u) * (0.75 + 0.25 * R()) + 0.0022 * (i % 3), sin(a) * w),
          um.y(R() * TAU),
          um.x(kipp),
          um.z((o.liegt ? 0.1 : 0.4) * (R() - 0.5) * 2)
        ),
        R,
        s,
        { braun: o.braun }
      );
    }
  }
  F.def('schnitze', [0.1, 0.04, 200], (G, M, R, o) =>
    schnitze(G, M, R, o.S && o.S.length ? o.S : ['zucchini', 'moehre'], o)
  );
  // on the board: the whole thing gets shorter, the slices lie behind the knife (p 0 … 1)
  F.def('zerlegt', [0.1, 0.05, 200], (G, M, R, o) => {
    const s = o.s || 'moehre',
      p = clamp(o.p ?? 0.5, 0, 1),
      d = (S[s] || S.moehre).ding,
      m = F.MASS[d] || { r: 0.03, l: 0 },
      lang = m.liegt && m.l > 0.1,
      N = lang ? 11 : 8,
      n = round(p * N),
      L = lang ? min(0.2, m.l) : 0.1;
    // a bunch: what is left of it, before it the chopped green
    if (S[s] && S[s].bund) {
      if (p < 0.93)
        setz(G, d, reihe(M, an(0.075, 0.022, 0), um.z(PI / 2), gross(0.62, 0.62 * (1 - 0.72 * p), 0.62)), { k: 1 });
      for (let i = 0, n = round(9 * p); i < n; i++)
        streue(
          G,
          reihe(M, an(-0.035 + 0.02 * (R() - 0.5), 0.0022 * (i % 5), 0.02 * (R() - 0.5))),
          R,
          s,
          9,
          0.034 - 0.004 * (i % 5),
          0
        );
      return;
    }
    if (p < 0.97) {
      const f = lang ? max(0.1, 1 - p) : 1;
      if (lang)
        setz(
          G,
          d === 'moehre' ? 'moehre-kurz' : d,
          F.LIEGT_SCHON.has(d)
            ? reihe(M, an(L * 0.5 - (L * f) / 2, m.r * 0.2, 0), um.y(PI / 2), gross(1, 1, f))
            : reihe(M, an(L * 0.5 - L * f, m.r, 0), um.z(-PI / 2), gross(1, f, 1)),
          { k: 1 }
        );
      else if (p < 0.12) setz(G, d, reihe(M, um.y(0.4)), { k: 1 });
      else schnitzHaufen(G, reihe(M, an(0.035, 0, 0)), R, s, max(1, round((1 - p) * 4)));
    }
    for (let i = 0; i < n; i++)
      schnitz(
        G,
        reihe(
          M,
          an(-L * 0.55 + (i / N) * L * 0.95 - 0.012, 0.0015 * (i % 2), (i % 2 ? 1 : -1) * 0.004 + 0.008 * (R() - 0.5)),
          um.y(R() * 0.8),
          um.z(0.5 + 0.2 * R())
        ),
        R,
        s
      );
  });
  function schnitzHaufen(G, M, R, s, n) {
    for (let i = 0; i < n; i++)
      schnitz(G, reihe(M, an((i % 2) * 0.03, 0, (floor(i / 2) - 0.5) * 0.034), um.y(i * 1.6 + R())), R, s);
  }
  // ---------------- herbs: what is strewn, and a sprig on top ----------------
  const GRUEN = {
    petersilie: '#2f7428',
    schnittlauch: '#4f8f38',
    dill: '#5c9045',
    minze: '#3f7d38',
    thymian: '#6b8250',
    rosmarin: '#4c6a45',
    salbei: '#83966e',
    liebstoeckel: '#3f7431',
    baerlauch: '#3f8030',
    waldmeister: '#4f8a3f',
    kapuzinerkresse: '#e0701a',
    ringelblume: '#ea9216',
    lavendel: '#6a58a8',
  };
  const gruen = s => GRUEN[s] || GRUEN[Object.keys(GRUEN).find(k => S[s] && S[s].ding === S[k].ding)] || '#3f7f2c';
  function streue(G, M, R, s, n, r, y) {
    const c = lin(gruen(s)),
      rohrig = S[s] && S[s].ding === 'bund-schnittlauch';
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        q = r * sqrt(R()),
        Q = reihe(M, an(cos(a) * q, y + 0.0008, sin(a) * q), um.y(R() * TAU));
      if (rohrig)
        rohr(
          G,
          Q,
          [
            [-0.0024, 0.0011, 0],
            [0.0024, 0.0011, 0],
          ],
          0.0013,
          5,
          () => hell(c, 0.85 + 0.4 * R()),
          { ende: () => hell(c, 1.7) }
        );
      else
        blatt(G, mal(Q, um.x(PI / 2 - 0.25 * R())), {
          l: 0.0105 * (0.7 + 0.6 * R()),
          b: 0.0068,
          n: 2,
          m: 2,
          bogen: 0.5,
          farbe: t => hell(c, 0.85 + 0.35 * t),
        });
    }
  }
  function zweig(G, M, R, s) {
    const c = lin(gruen(s)),
      nadel = s === 'rosmarin',
      blume = s === 'kapuzinerkresse' || s === 'ringelblume',
      n = nadel ? 16 : s === 'thymian' ? 12 : 6,
      l = nadel ? 0.055 : 0.042;
    if (blume) return void setz(G, 'ringelblume', reihe(M, an(0, 0.001, 0), gross(0.8)), { k: floor(R() * 4) });
    rohr(
      G,
      M,
      kurve(
        [
          [-l / 2, 0.001, 0],
          [0, 0.005, 0.003],
          [l / 2, 0.004, -0.002],
        ],
        3
      ),
      0.0009,
      4,
      () => hell(c, 0.8)
    );
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        gl = nadel ? 0.013 : s === 'thymian' ? 0.007 : 0.019 * (1.1 - 0.4 * t);
      blatt(
        G,
        reihe(
          M,
          an(-l / 2 + l * t, 0.003 + 0.002 * sin(PI * t), 0),
          um.y((i % 2 ? 1 : -1) * (0.75 + 0.3 * R())),
          um.z(-PI / 2 + (i % 2 ? 0 : PI) * 0),
          um.x(i % 2 ? 0.9 : -0.9)
        ),
        {
          l: gl,
          b: gl * (nadel ? 0.16 : 0.58),
          n: 3,
          m: 2,
          bogen: 0.45,
          farbe: (u, q) => hell(c, 0.9 + 0.4 * (1 - abs(q)) * u),
        }
      );
    }
  }
  // ---------------- bread, bowls, board, knife, pot ----------------
  // a flat body over an outline round the origin: P [[x, z] …], rings of colour from the middle: oben(q, i) → colour, q 0 … 1
  function flade(G, M, P, h, oben, rand) {
    const n = P.length,
      R0 = [0, 0.5, 0.86, 0.97, 1],
      V = [],
      C = [],
      I = [];
    R0.forEach((q, j) => {
      for (let i = 0; i < n; i++) {
        V.push([P[i][0] * q, h * (q > 0.99 ? 0.86 : 1), P[i][1] * q]);
        C.push(q > 0.95 ? rand(1, i) : oben(q, i));
      }
      if (j)
        for (let i = 0; i < n; i++) {
          const a = (j - 1) * n + i,
            b = (j - 1) * n + ((i + 1) % n);
          I.push(a, b, a + n, b, b + n, a + n);
        }
    });
    const o = V.length;
    for (let i = 0; i < n; i++) {
      V.push([P[i][0], 0, P[i][1]]);
      C.push(rand(0, i));
    }
    for (let i = 0; i < n; i++) {
      const a = o - n + i,
        b = o - n + ((i + 1) % n);
      I.push(a, b, a + n, b, b + n, a + n);
    }
    stueck(G, M, V, aussen(V, I, [0, h * 0.3, 0]), C);
  }
  const eckig = (a, b, r, n = 4) => {
    const P = [];
    for (const [x, z, w] of [
      [a - r, b - r, 0],
      [-a + r, b - r, 90],
      [-a + r, -b + r, 180],
      [a - r, -b + r, 270],
    ])
      for (let i = 0; i <= n; i++) {
        const g = ((w + (90 * i) / n) * PI) / 180;
        P.push([x + cos(g) * r, z + sin(g) * r]);
      }
    return P;
  };
  // the outline of a slice from a round loaf: flat foot, domed top
  const LAIB = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * TAU,
      x = cos(a),
      z = sin(a);
    return [0.053 * Math.sign(x) * pow(abs(x), 0.78), z > 0 ? 0.03 * pow(z, 0.55) : -0.041 * pow(-z, 0.9)];
  });
  // o.belag: 'butter' | 'kraut' | null, o.K: herbs, o.S: what lies on it
  function brot(G, M, R, o) {
    const krume = lin('#d9bd8a'),
      pore = lin('#b8935c'),
      rinde = lin('#7a4a22'),
      k = R() * 9;
    flade(
      G,
      M,
      LAIB,
      0.0135,
      (q, i) => mf(krume, pore, pow(rausch(i * 1.7, q * 9, i, k), 2) * 0.8),
      (q, i) => hell(rinde, 0.8 + 0.4 * rausch(i, q * 3, 2, k))
    );
    if (!o.belag) return;
    const bu = lin('#f7e9ae'),
      kr = o.K && o.K[0] ? lin(gruen(o.K[0])) : bu,
      auf = 0.0032;
    flade(
      G,
      mal(M, an(0, 0.0132, 0)),
      LAIB.map(([x, z], i) => [x * (0.87 + 0.05 * sin(i * 2.3)), z * (0.86 + 0.05 * cos(i * 1.7))]),
      auf,
      (q, i) => mf(bu, kr, o.belag === 'kraut' ? 0.32 * pow(rausch(i * 3, q * 12, i, k + 2), 1.4) : 0),
      () => hell(bu, 0.94)
    );
    const Y = 0.0132 + auf;
    if (o.S && o.S.length) {
      // four slices of a tomato or a cucumber, ten of a radish
      const klein = o.S[0] === 'radieschen';
      for (let i = 0; i < (klein ? 10 : 4); i++)
        schnitz(
          G,
          reihe(
            M,
            klein
              ? an(-0.034 + (i % 4) * 0.0215 + (i > 7 ? 0.0215 : 0), Y - 0.0005, -0.026 + (i >> 2) * 0.0205)
              : an(-0.027 + (i % 2) * 0.05 + (i > 1 ? 0.006 : 0), Y - 0.0005, i > 1 ? 0.008 : -0.017),
            um.y(R() * 3)
          ),
          R,
          'flach:' + o.S[0]
        );
    }
    for (const s of o.K || []) streue(G, M, R, s, round(26 / o.K.length), 0.036, Y + (o.S && o.S.length ? 0.004 : 0));
  }
  // slices of a tomato lying on bread
  ART['flach:tomate'] = [
    'scheibe',
    { r: 0.0245, h: 0.0052, rand: '#bd2414', innen: '#de5334', mitte: '#efb48a', kern: ['#f0c06a', 10] },
  ];
  ART['flach:gurke'] = ART.gurke;
  ART['flach:radieschen'] = ['scheibe', { ...ART.radieschen[1], h: 0.0026 }];
  F.def('brotscheibe', [0.055, 0.02, 50], (G, M, R, o) => brot(G, M, R, o));
  const HOLZ = lin('#b98549'),
    HOLZ2 = lin('#94622f');
  const holzc = (x, y, k) => mf(HOLZ, HOLZ2, clamp(0.25 + 0.6 * rausch(x * 9, y * 130, x * 3, k), 0, 1));
  F.def('salatschale', [0.135, 0.078, 700], (G, M) =>
    dreh(
      G,
      M,
      [
        [0, 0.002],
        [0.05, 0],
        [0.056, 0.004],
        [0.094, 0.032],
        [0.128, 0.07],
        [0.1325, 0.0765],
        [0.129, 0.078],
        [0.1225, 0.071],
        [0.088, 0.036],
        [0.05, 0.012],
        [0, 0.0095],
      ],
      34,
      (t, a, r, y) => hell(holzc(cos(a) * r * 3, y + sin(a) * r, 3), t > 0.6 ? 0.9 : 1)
    )
  );
  F.def('tablett', [0.21, 0.03, 900], (G, M) => {
    flade(
      G,
      M,
      eckig(0.205, 0.142, 0.03),
      0.011,
      (q, i) => holzc(q * 0.4 + i, q * 0.1, 5),
      (q, i) => hell(HOLZ2, 0.9 + 0.1 * (i % 2))
    );
    for (const s of [-1, 1])
      rohr(
        G,
        M,
        kurve(
          [
            [s * 0.19, 0.008, -0.06],
            [s * 0.197, 0.03, -0.045],
            [s * 0.197, 0.034, 0.045],
            [s * 0.19, 0.008, 0.06],
          ],
          4
        ),
        0.0062,
        7,
        () => hell(HOLZ2, 0.85)
      );
  });
  // a chef's knife: the handle round the origin, the blade ahead (−z), its edge down
  F.def('kochmesser', [0.02, 0.05, 180], (G, M) => {
    rohr(
      G,
      M,
      [
        [0, 0.004, 0.058],
        [0, 0.001, 0.02],
        [0, 0.002, -0.03],
        [0, 0.003, -0.055],
      ],
      t => 0.0118 - 0.0022 * sin(PI * t),
      9,
      (t, a) => hell(lin('#4b3322'), 0.85 + 0.3 * abs(sin(t * 40 + a))),
      { flach: 0.68 }
    );
    const st = lin('#c6caca'),
      sch = lin('#f1f3f2'),
      Z = [-0.056, -0.1, -0.15, -0.2, -0.232],
      U = [-0.034, -0.033, -0.029, -0.018, 0.002],
      O = [0.012, 0.0115, 0.0105, 0.0078, 0.003];
    for (const s of [-1, 1]) {
      const P = [],
        C = [];
      Z.forEach((z, i) => {
        P.push([s * 0.0016, O[i], z], [s * 0.0012, (O[i] + U[i]) / 2, z], [0, U[i], z]);
        C.push(hell(st, 0.92), st, sch);
      });
      stueck(G, M, P, aussen(P, gitter(4, 2), [-s, -0.01, -0.14]), C);
    }
    // its back: from above one looks right at it
    const R0 = Z.flatMap((z, i) => [-1, 1].map(s => [s * 0.0016, O[i], z]));
    stueck(
      G,
      M,
      R0,
      aussen(R0, gitter(4, 1), [0, -1, -0.14]),
      R0.map(() => hell(st, 1.06))
    );
  });
  // a cooking pot for the stove, enamel with two ears; o.c what is in it, o.voll how high
  const KT = { r: 0.105, h: 0.12 };
  F.def('kochtopf', [0.13, 0.125, 1400], (G, M, R, o) => {
    const e = lin(o.email || '#e8e2d2'),
      rand = lin('#2f4a66');
    dreh(
      G,
      M,
      [
        [0, 0.0008],
        [0.092, 0],
        [0.1025, 0.006],
        [KT.r, 0.018],
        [KT.r, 0.113],
        [0.1095, 0.1185],
        [0.1075, 0.1215],
        [0.1015, 0.117],
        [0.1005, 0.016],
        [0.09, 0.009],
        [0, 0.008],
      ],
      34,
      (t, a, r, y) => (y > 0.115 ? rand : t > 0.62 ? lin('#efece2') : hell(e, 0.9 + 0.1 * cos(a - 0.7)))
    );
    for (const s of [-1, 1])
      rohr(
        G,
        M,
        kurve(
          [
            [s * 0.103, 0.09, -0.034],
            [s * 0.129, 0.094, -0.022],
            [s * 0.131, 0.0945, 0.022],
            [s * 0.103, 0.09, 0.034],
          ],
          4
        ),
        0.0052,
        7,
        () => rand
      );
    if (o.c) F.suppe(G, mal(M, an(0, o.voll ?? 0.07, 0)), R, 0.1002, o);
  });
  // a dish of stoneware for the oven, vegetables in it
  F.def('ofenform', [0.17, 0.06, 1500], (G, M, R, o) => {
    const P = eckig(0.158, 0.112, 0.045, 5),
      c = lin('#8f4a30'),
      i0 = lin('#efe6d2');
    flade(
      G,
      M,
      P.map(([x, z]) => [x * 0.9, z * 0.88]),
      0.012,
      () => i0,
      () => c
    );
    const n = P.length,
      V = [],
      C = [],
      I = [];
    [
      [0.9, 0.88, 0.002],
      [1, 1, 0.05],
      [1.045, 1.05, 0.056],
      [1, 1, 0.058],
      [0.955, 0.94, 0.05],
      [0.86, 0.84, 0.0125],
    ].forEach(([fx, fz, y], j) => {
      for (let i = 0; i < n; i++) {
        V.push([P[i][0] * fx, y, P[i][1] * fz]);
        C.push(j < 3 ? hell(c, 0.85 + 0.2 * (j / 2)) : i0);
      }
      if (j)
        for (let i = 0; i < n; i++) {
          const a = (j - 1) * n + i,
            b = (j - 1) * n + ((i + 1) % n);
          I.push(a, a + n, b, b, a + n, b + n);
        }
    });
    stueck(G, M, V, I, C);
    if (o.S) {
      const L = o.S;
      for (let i = 0; i < 34; i++)
        schnitz(
          G,
          reihe(
            M,
            an((R() - 0.5) * 0.23, 0.014 + 0.013 * R(), (R() - 0.5) * 0.145),
            um.y(R() * TAU),
            um.x((R() - 0.5) * 0.9)
          ),
          R,
          L[i % L.length],
          { braun: o.braun || 0 }
        );
      for (const s of (o.K || []).slice(0, 2))
        for (let i = 0; i < 2; i++) zweig(G, reihe(M, an(-0.05 + i * 0.1, 0.034, 0.02 - i * 0.05), um.y(i * 2)), R, s);
    }
  });
  // ---------------- a round cake in eight pieces: how many are left; s: the fruit on it ----------------
  const KU = { r: 0.118, h: 0.034 };
  function kuchen(G, M, R, s, rest, zucker) {
    const teig = lin('#cf9a55'),
      krume = lin('#edd59a'),
      w = TAU / 8,
      mus = GPEDAT.MUS[s] ? lin(GPEDAT.MUS[s][0]) : lin('#d3a94a'),
      N = clamp(round(rest * 8), 0, 8);
    for (let q = 0; q < N; q++) {
      const a0 = q * w + 0.015,
        a1 = (q + 1) * w - 0.015,
        m = 4,
        mit = [cos((a0 + a1) / 2) * KU.r * 0.6, KU.h * 0.5, sin((a0 + a1) / 2) * KU.r * 0.6];
      // the rim outside, the top, the two cut faces
      const Q = [
        [0.98, 0.002],
        [1.0, KU.h * 0.9],
        [0.985, KU.h * 1.06],
        [0.9, KU.h * 1.02],
        [0.86, KU.h * 0.86],
        [0.5, KU.h * 0.88],
        [0.02, KU.h * 0.88],
      ];
      let V = [],
        C = [];
      Q.forEach(([r, y], j) => {
        for (let i = 0; i <= m; i++) {
          const a = a0 + ((a1 - a0) * i) / m;
          V.push([cos(a) * r * KU.r, y + (j === 2 ? 0.0022 * sin(a * 26) : 0), sin(a) * r * KU.r]);
          C.push(j < 4 ? hell(teig, j === 2 ? 0.78 : 0.95) : mf(krume, mus, 0.55));
        }
      });
      stueck(G, M, V, aussen(V, gitter(Q.length - 1, m), mit), C);
      for (const a of [a0, a1]) {
        V = [];
        C = [];
        for (const [r, y] of [
          [0.02, KU.h * 0.88],
          [0.5, KU.h * 0.88],
          [0.9, KU.h * 0.95],
          [0.99, KU.h * 0.95],
        ])
          for (const f of [0, 0.3, 1]) {
            V.push([cos(a) * r * KU.r, 0.002 + (y - 0.002) * f, sin(a) * r * KU.r]);
            C.push(f === 0 || r > 0.95 ? teig : f === 1 ? mf(krume, mus, 0.6) : krume);
          }
        stueck(G, M, V, aussen(V, gitter(3, 2), mit), C);
      }
      // the fruit in two rows, overlapping
      const sp = ART[s] && ART[s][0] === 'spalte';
      for (const [r, n] of sp
        ? [
            [0.6, 3],
            [0.3, 2],
          ]
        : [
            [0.76, 3],
            [0.51, 2],
            [0.24, 1],
          ])
        for (let i = 0; i < n; i++) {
          const a = a0 + ((i + 0.5) / n) * (a1 - a0);
          schnitz(
            G,
            reihe(
              M,
              an(cos(a) * r * KU.r, KU.h * (sp ? 0.8 : 0.84), sin(a) * r * KU.r),
              um.y(-a + (sp ? PI / 2 : R() * 6)),
              sp ? um.x(PI / 2 - 0.22) : um.x(0.15 * (R() - 0.5)),
              gross(sp ? 0.8 : ART[s] ? 1.1 : 1.05)
            ),
            R,
            s,
            { braun: 0.28 }
          );
        }
      if (zucker)
        for (let i = 0; i < 9; i++) {
          const a = a0 + R() * (a1 - a0),
            r = (0.2 + 0.72 * sqrt(R())) * KU.r;
          dreh(
            G,
            reihe(M, an(cos(a) * r, KU.h * 1.04 + 0.006 * R(), sin(a) * r), um.x(R())),
            [
              [0, 0],
              [0.0022, 0.0006],
              [0, 0.0012],
            ],
            5,
            () => lin('#fbf7ee')
          );
        }
    }
  }
  F.def('kuchen', [0.125, 0.06, 1200], (G, M, R, o) => kuchen(G, M, R, o.s || 'apfel', o.rest ?? 1, true));
  // a spiral of cream or fruit on something soft
  const wirbel = (G, M, c, r, n = 2.2) =>
    rohr(
      G,
      M,
      Array.from({ length: 30 }, (_, i) => {
        const t = i / 29,
          a = t * TAU * n;
        return [cos(a) * r * t, 0, sin(a) * r * t];
      }),
      t => 0.0034 * (1 - 0.45 * t),
      5,
      () => lin(c),
      { flach: 0.42 }
    );
  // ---------------- the dishes as they come to the table ----------------
  const TE = 0.0098, // the plate's mirror
    ist = v => Array.isArray(v) && v.length > 0;
  const GERICHT = {
    suppe(G, M, R, g, rest) {
      setz(G, 'teller', M);
      const leer = 1 - rest;
      setz(G, 'schuessel', mal(M, an(0, 0.0095, 0)), {
        k: g.k,
        c: rest > 0.03 ? g.c : undefined,
        d: g.d,
        stuecke: (g.st || []).slice(0, 4),
        leer,
      });
      const y = 0.0095 + 0.043 - 0.027 * leer;
      if (rest > 0.55) {
        if (g.art === 'suppe') wirbel(G, reihe(M, an(0.008, y + 0.0036, -0.006), um.y(1 + g.k)), '#f7f1e2', 0.03);
        for (const s of (g.K || []).slice(0, 2)) streue(G, M, R, s, 11, 0.042, y + 0.002);
      }
      if (rest > 0.35)
        setz(G, 'brotscheibe', reihe(M, an(-0.088, 0.016, 0.034), um.y(0.5), um.z(-0.42), gross(0.82)), { k: g.k });
      if (!g.ohne) setz(G, 'loeffel', reihe(M, an(0.105, 0.0205, 0.0), um.y(PI + 0.06), um.x(0.05)));
    },
    pfanne(G, M, R, g, rest) {
      setz(G, 'teller', M);
      const n = round(30 * rest);
      if (n) {
        schnitze(G, mal(M, an(0, TE, 0)), R, g.S, {
          n,
          r: 0.062,
          hauf: 0.026 * sqrt(rest),
          braun: g.braun ?? 0.45,
          k: g.k,
        });
        if (rest > 0.45 && ist(g.K)) {
          streue(G, M, R, g.K[0], 12, 0.05, TE + 0.02);
          zweig(G, reihe(M, an(0.006, TE + 0.034 * rest, 0), um.y(0.7)), R, g.K[0]);
        }
        if (g.quark && rest > 0.3) setz(G, 'quark', reihe(M, an(0.052, TE, 0.044), gross(0.85)), { k: 1 });
      }
      if (!g.ohne) gabel(G, reihe(M, an(0.107, 0.0205, 0), um.y(0.06)));
    },
    brot(G, M, R, g, rest) {
      setz(G, 'teller', M);
      const L = rest > 0.55 ? 2 : rest > 0.05 ? 1 : 0;
      for (let i = 0; i < L; i++)
        brot(
          G,
          reihe(
            M,
            an(i ? 0.03 : -0.028, TE + (i ? 0.011 : 0), i ? -0.022 : 0.024),
            um.y(i ? 0.5 : -0.28),
            um.x(i ? 0.16 : 0)
          ),
          R,
          {
            belag: g.kraut ? 'kraut' : 'butter',
            K: g.K,
            S: g.S,
          }
        );
      if (L && ist(g.K)) zweig(G, reihe(M, an(0.066, TE + 0.002, 0.046), um.y(-0.6)), R, g.K[0]);
      krumen(G, M, R, 9 + round((1 - rest) * 10));
    },
    quark(G, M, R, g, rest) {
      setz(G, 'teller', M);
      const leer = 1 - rest,
        y = 0.0095 + 0.043 - 0.027 * leer,
        s = g.S[0];
      setz(G, 'schuessel', mal(M, an(0, 0.0095, 0)), {
        k: g.k,
        c: rest > 0.03 ? '#f5f1e6' : undefined,
        d: '#ece4d2',
        leer,
      });
      if (rest > 0.25) {
        wirbel(G, reihe(M, an(-0.006, y + 0.0032, 0.006), um.y(g.k)), g.c, 0.034, 1.7);
        const n = max(2, round((halb(s) > 0.014 ? 7 : 12) * rest)),
          kl = min(1, 0.0125 / halb(s));
        for (let i = 0; i < n; i++) {
          const a = i * GA + 0.6,
            q = 0.036 * sqrt((i + 0.2) / n);
          beere(
            G,
            reihe(
              M,
              an(cos(a) * q + 0.004, y + 0.002 + 0.008 * (1 - i / n), sin(a) * q - 0.004),
              um.y(i * 1.7),
              um.x(0.4 * (R() - 0.5)),
              gross(kl)
            ),
            R,
            s
          );
        }
        if (rest > 0.6)
          zweig(G, reihe(M, an(0.026, y + 0.008, 0.022), um.y(0.9), gross(0.85)), R, (g.K || [])[0] || 'minze');
      }
      if (!g.ohne) setz(G, 'loeffel', reihe(M, an(0.105, 0.0205, 0.0), um.y(PI + 0.06), um.x(0.05)));
    },
    salat(G, M, R, g, rest) {
      setz(G, 'salatschale', M);
      const B = g.S.filter(s => ART[s] && ART[s][0] === 'blatt'),
        A = g.S.filter(s => !B.includes(s)),
        nb = round(20 * rest),
        na = round((B.length ? 16 : 30) * rest);
      for (let i = 0; i < nb && B.length; i++) {
        const u = (i + 0.4) / 20,
          a = i * GA,
          q = 0.088 * sqrt(u);
        schnitz(
          G,
          reihe(
            M,
            an(cos(a) * q, 0.026 + 0.03 * rest + 0.012 * (1 - u) + 0.28 * q, sin(a) * q),
            um.y(-a + PI / 2 + R()),
            um.x(-0.2 - 0.5 * u)
          ),
          R,
          B[i % B.length]
        );
      }
      for (let i = 0; i < na && A.length; i++) {
        const a = i * GA + 1,
          q = 0.078 * sqrt((i + 0.5) / 30) * (B.length ? 1.2 : 1);
        schnitz(
          G,
          reihe(
            M,
            an(cos(a) * q, (B.length ? 0.046 : 0.024) + 0.03 * rest + 0.2 * q + 0.004 * R(), sin(a) * q),
            um.y(R() * 6),
            um.x((R() - 0.5) * 1.1)
          ),
          R,
          A[i % A.length]
        );
      }
      if (rest > 0.3)
        for (const s of (g.K || []).slice(0, 3))
          if (s === 'kapuzinerkresse' || s === 'ringelblume')
            for (let i = 0; i < 3; i++)
              zweig(G, reihe(M, an(0.05 * cos(i * 2.1), 0.03 + 0.05 * rest, 0.05 * sin(i * 2.1)), um.x(0.2)), R, s);
          else streue(G, M, R, s, 22, 0.075, 0.032 + 0.048 * rest);
      setz(G, 'loeffel', reihe(M, an(0.086, 0.083, 0.03), um.y(1.1), um.x(0.3), gross(1.15)), { holz: true });
    },
    kuchen(G, M, R, g, rest) {
      platte(G, M);
      kuchen(G, mal(M, an(0, 0.0125, 0)), R, g.S[0], rest, true);
      krumen(G, mal(M, an(0, 0.003, 0)), R, round((1 - rest) * 30), 0.09);
    },
    tee(G, M, R, g, rest) {
      setz(G, 'tablett', M);
      setz(G, 'kanne', reihe(M, an(-0.075, 0.0115, -0.03), um.y(0.5)));
      for (const [i, x, z] of [
        [0, 0.062, 0.052],
        [1, 0.128, -0.052],
      ])
        setz(G, 'becher', reihe(M, an(x, 0.0115, z), um.y(i ? 2.4 : -0.5)), {
          k: i,
          c: g.c,
          leer: rest <= (i ? 0.05 : 0.5),
        });
      const s = g.S[0];
      if (S[s] && S[s].bund)
        setz(G, S[s].ding, reihe(M, an(-0.02, 0.0385, 0.092), um.y(0.2), um.z(PI / 2), gross(0.62)), {
          k: 2,
          trocken: g.tr ? 0.8 : 0,
        });
      else schnitze(G, mal(M, an(-0.06, 0.012, 0.09)), R, [s], { n: 5, r: 0.03, liegt: true });
    },
    ei(G, M, R, g, rest) {
      setz(G, 'teller', M);
      const n = round(26 * rest),
        ge = lin('#f0c64a'),
        gh = lin('#f7dd86');
      for (let i = 0; i < n; i++) {
        const a = i * GA,
          u = (i + 0.4) / 26,
          q = 0.05 * sqrt(u);
        dreh(
          G,
          reihe(
            M,
            an(cos(a) * q - 0.02, TE + 0.018 * (1 - u) * rest, sin(a) * q),
            um.y(R() * 6),
            um.x(R()),
            gross(1, 0.72, 0.8)
          ),
          kugelProf(0.0135 * (0.7 + 0.6 * R()), 0.019, 5),
          8,
          (t, w) => mf(ge, gh, rausch(w * 2, t * 5, i, 2)),
          { wo: (w, t) => 1 + 0.2 * sin(w * 3 + i) }
        );
      }
      if (n) {
        for (let i = 0; i < min(6, n) && ist(g.S); i++) {
          const a = i * 1.1;
          schnitz(
            G,
            reihe(
              M,
              an(cos(a) * 0.034 - 0.02, TE + 0.017 * rest, sin(a) * 0.034),
              um.y(R() * 6),
              um.x(0.3),
              gross(0.85)
            ),
            R,
            g.S[i % g.S.length],
            { braun: 0.15 }
          );
        }
        for (const s of (g.K || []).slice(0, 2)) streue(G, mal(M, an(-0.02, 0, 0)), R, s, 18, 0.044, TE + 0.021 * rest);
      }
      if (rest > 0.4)
        setz(G, 'brotscheibe', reihe(M, an(0.058, TE + 0.003, 0.03), um.y(-0.9), um.x(-0.12), gross(0.86)), {
          k: g.k,
          belag: 'butter',
        });
      if (!g.ohne) gabel(G, reihe(M, an(0.107, 0.0205, -0.012), um.y(0.06)));
    },
    pfannkuchen(G, M, R, g, rest) {
      setz(G, 'teller', M);
      if (rest > 0.04) {
        const r = 0.088 * sqrt(rest),
          c = lin('#dda24a'),
          d = lin('#8a4f1e');
        dreh(
          G,
          mal(M, an(0, TE - 0.002, 0)),
          [
            [0, 0],
            [r * 0.97, 0.0012],
            [r, 0.005],
            [r * 0.95, 0.0088],
            [r * 0.7, 0.0078],
            [r * 0.35, 0.0088],
            [0, 0.008],
          ],
          30,
          (t, a, q) =>
            mf(c, d, (q > r * 0.9 ? 0.55 : 0.1) + 0.55 * pow(rausch(cos(a) * q * 60, sin(a) * q * 60, 2, g.k), 2)),
          { wo: a => 1 + 0.025 * sin(a * 5 + g.k) }
        );
        const s = g.S[0],
          sp = ART[s] && ART[s][0] === 'spalte',
          n = round((sp ? 7 : 13) * rest);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            q = sp ? r * 0.52 : r * 0.72 * sqrt((i + 0.3) / n);
          schnitz(
            G,
            reihe(
              M,
              an(cos(sp ? a : i * GA) * q, TE + 0.0045, sin(sp ? a : i * GA) * q),
              um.y(-a + (sp ? PI / 2 : 0)),
              sp ? um.x(PI / 2 - 0.32) : um.x(0),
              gross(sp ? 0.86 : 0.9)
            ),
            R,
            s,
            { braun: 0.35 }
          );
        }
        for (let i = 0; i < 40 * rest; i++) {
          const a = R() * TAU,
            q = r * 0.9 * sqrt(R());
          dreh(
            G,
            mal(M, an(cos(a) * q, TE + 0.0085 + 0.004 * R(), sin(a) * q)),
            [
              [0, 0],
              [0.0016, 0.0005],
              [0, 0.001],
            ],
            5,
            () => lin('#fdfaf3')
          );
        }
      }
      if (!g.ohne) gabel(G, reihe(M, an(0.107, 0.0205, 0), um.y(0.06)));
    },
    pell(G, M, R, g, rest) {
      setz(G, 'teller', M);
      const n = round(4 * rest);
      for (let i = 0; i < n; i++) {
        const a = 2.4 + i * 0.95;
        setz(G, 'kartoffel', reihe(M, an(cos(a) * 0.044, TE, sin(a) * 0.044), um.y(a), gross(0.92)), { k: i });
      }
      if (rest > 0.1) {
        setz(G, 'quark', reihe(M, an(0.04, TE, 0.026), gross(1.25)), { k: 1 });
        for (const s of (g.K || []).slice(0, 2)) streue(G, mal(M, an(0.04, 0, 0.026)), R, s, 12, 0.026, TE + 0.018);
      }
      if (rest > 0.5 && ist(g.K)) zweig(G, reihe(M, an(0.03, TE + 0.001, -0.052), um.y(0.3)), R, g.K[0]);
      if (!g.ohne) gabel(G, reihe(M, an(0.107, 0.0205, 0), um.y(0.06)));
    },
    roh(G, M, R, g, rest) {
      setz(G, 'teller', M);
      const n = round(18 * rest);
      if (n) schnitze(G, mal(M, an(0, TE, 0)), R, g.S, { n, r: 0.068, hauf: 0.014 * rest, k: g.k });
      if (rest > 0.4) zweig(G, reihe(M, an(0.03, TE + 0.016, -0.02), um.y(0.6)), R, (g.K || [])[0] || 'minze');
    },
    strauss(G, M, R, g) {
      setz(G, 'becher', M, { k: 1, c: '#9fb7b4' });
      g.S.concat(g.K || [])
        .slice(0, 3)
        .forEach((s, i) => {
          if (S[s] && S[s].bund)
            setz(
              G,
              S[s].ding,
              reihe(M, an(0.008 * (i - 1), 0.072, 0.006 * i), um.y(i * 2), um.x(0.12 * (i - 1)), gross(0.78)),
              { k: i }
            );
          else if (s === 'sonnenblume') {
            rohr(
              G,
              M,
              [
                [0, 0.01, 0],
                [0.004, 0.12, 0.004],
                [0, 0.215, 0.016],
              ],
              0.0038,
              6,
              () => lin('#7f9c56')
            );
            setz(G, 'sonnenblume', reihe(M, an(0, 0.212, 0.018), um.x(1.05), gross(0.9)), { k: 1 });
          }
        });
    },
  };
  GERICHT.kompott = GERICHT.eintopf = GERICHT.suppe;
  GERICHT.ofen = GERICHT.pfanne;
  // a berry as one puts it on quark: small ones whole, a strawberry lies on its side
  function beere(G, M, R, s) {
    const q = ART[s];
    if (q) return void schnitz(G, M, R, s);
    if (S[s])
      setz(G, S[s].ding, S[s].ding === 'erdbeere' ? reihe(M, an(0, 0.012, -0.012), um.x(PI / 2)) : M, {
        k: floor(R() * 5),
      });
  }
  function krumen(G, M, R, n, weit = 0.095) {
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        q = weit * sqrt(0.2 + 0.8 * R());
      dreh(
        G,
        mal(M, an(cos(a) * q, 0.0105, sin(a) * q)),
        [
          [0, 0],
          [0.0016, 0.0005],
          [0, 0.0018],
        ],
        5,
        () => lin(i % 3 ? '#c99a58' : '#8a5a2c')
      );
    }
  }
  // a cake stand, low
  const platte = (G, M) =>
    dreh(
      G,
      M,
      [
        [0, 0.004],
        [0.08, 0.003],
        [0.086, 0],
        [0.094, 0.0008],
        [0.1, 0.007],
        [0.148, 0.0115],
        [0.151, 0.0135],
        [0.148, 0.0145],
        [0.1, 0.0125],
        [0, 0.0122],
      ],
      38,
      (t, a, r) => (r > 0.145 ? lin('#5b7f8c') : lin('#ebe5d6'))
    );
  function gabel(G, M) {
    const c = lin('#a5a49f'),
      f = () => c;
    rohr(
      G,
      M,
      kurve(
        [
          [0, 0.004, 0.1],
          [0, 0.0015, 0.02],
          [0, 0.004, -0.035],
          [0, 0.002, -0.05],
        ],
        3
      ),
      t => 0.0036 - 0.001 * t,
      6,
      f,
      { flach: 0.55 }
    );
    for (const x of [-0.0075, -0.0025, 0.0025, 0.0075])
      rohr(
        G,
        M,
        [
          [x * 0.6, 0.002, -0.046],
          [x, 0.0015, -0.062],
          [x, 0.006, -0.092],
        ],
        t => 0.0015 - 0.0007 * t,
        5,
        f
      );
  }
  F.def('gabel', [0.012, 0.01, 50, true, 0.19], (G, M) => gabel(G, M));
  F.def('gericht', [0.125, 0.08, 500], (G, M, R, o) => {
    const g = o.g || { art: 'brot', S: [], K: ['schnittlauch'], kraut: true, k: 1 };
    // (ohne: its spoon or fork is in somebody's hand)
    (GERICHT[g.art] || GERICHT.roh)(G, M, R, o.ohne ? { ...g, ohne: true } : g, clamp(o.rest ?? 1, 0, 1));
  });
  // what one eats a dish with; liegt: it lies on the rim of the plate
  const LOEFFEL = ['suppe', 'eintopf', 'kompott', 'quark'],
    GABEL = ['pfanne', 'ofen', 'ei', 'pfannkuchen', 'pell'],
    besteck = g =>
      LOEFFEL.includes(g.art)
        ? { ding: 'loeffel', liegt: true }
        : GABEL.includes(g.art)
          ? { ding: 'gabel', liegt: true }
          : g.art === 'salat' || g.art === 'kuchen'
            ? { ding: 'gabel', liegt: false }
            : null;
  // how much room it takes on a table: half breadths and height
  const MASS = {
    salat: [0.135, 0.135, 0.13],
    kuchen: [0.152, 0.152, 0.07],
    tee: [0.21, 0.15, 0.18],
    strauss: [0.05, 0.05, 0.3],
  };
  const mass = g => MASS[g.art] || [0.125, 0.125, 0.08];
  void hypot;
  return { ART, schnitz, schnitze, gruen, mass, besteck, GERICHTE: Object.keys(GERICHT) };
})();
