// ===================== the blossoms of the planned trees and shrubs (GPBLFORM, pure) =====================
// natur-sinn made a bunch of flowers out of a die with twenty faces; from an arm's length its petals were flat paper stars, every bunch the same. v26-blick: far
// away that bunch stays (strauss: sixty triangles, about what a dozen pixels can show). Near by (gplan/gp_bluete_nah.js) each plant wears its own flowers, as they
// grow: how large, how many together and how they hang by its kind (REZEPT) – hollow petals with a claw and a paler foot, stamens in the middle, wide open and
// half open ones, buds; umbels of a hundred little stars, catkins, bells, racemes. No two bunches are alike, each looks out of the crown and up.
//   GPBLFORM.strauss()        { pos, nor, uv, col } of the bunch for far away, radius about 1
//   GPBLFORM.wie(id, klein)   { s: its radius in metres, f: how flat (1 round), n: how many against the usual number } of a plant
//   GPBLFORM.rezept(id)       how its flowers are built (below)
//   GPBLFORM.bauen(id, hex, L, k, o)   a generator: the flowers of one plant. L [[x, y, z, nx, ny, nz] …] where a bunch sits and where it looks, in any frame with y
//                             up; k a seed; o.max triangles at most (then fewer bunches), o.je bunches a step. Returns { pos, nor, uv, col, idx, blueten, n }
// The colours stand for the leaves' own shader (garden/baum_licht.js): beside the leaf picture (u over 1.5) it paints wood, FARBE divides that out again.
import { GPBLDATEN } from './gp_bluete_daten.js';
export const GPBLFORM = (() => {
  const { PI, cos, sin, sqrt, max, min, abs, floor, hypot } = Math;
  // ------------------------------------------------ colours ------------------------------------------------
  const lin = hex =>
    [1, 3, 5].map(i => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // the shader's own scatter for the place U, V beside the picture: known, so it can be taken out
  const U = 2.02,
    V = 0.25;
  const streu = (() => {
    const x = Math.imul(floor(U * 26), 1597334673),
      y = Math.imul(floor(V * 2), 3812015801);
    return 0.78 + 0.44 * ((Math.imul(x ^ y, 1597334673) >>> 0) * 2.3283064e-10);
  })();
  const FARBE = [0.142, 0.114, 0.086].map(v => 1 / (v * streu));
  // ------------------------------------------------ how they grow ------------------------------------------------
  // d how wide a flower is (m), n how many in a bunch, r how far they spread, b a petal's half width against its length, hohl how much it is hollowed, auf how wide
  // open (1 flat), rand its rim against its colour, kerbe a notch at the tip, staub the stamens' share, knospe how many buds and their colour, haengt how the stalks
  // hang (0 … 1), blatt petals
  const R = (d, n, r, o = {}) => ({
    art: 'busch',
    d,
    n,
    r,
    b: 0.4,
    hohl: 0.3,
    auf: 0.72,
    rand: null,
    kerbe: 0,
    staub: 0.2,
    knospe: [1, 3],
    kf: null,
    haengt: 0,
    blatt: 5,
    ...o,
  });
  const ROSA = [1, 0.8, 0.86],
    APFEL = R(0.039, [3, 6], 0.043, { rand: ROSA, kf: '#e58ea6', staub: 0.19 }),
    BIRNE = R(0.031, [4, 7], 0.042, { staub: 0.2, kf: '#f2efe2' }),
    KIRSCHE = R(0.028, [3, 5], 0.045, { haengt: 0.55, staub: 0.16, kf: '#f4f1ea' }),
    PFLAUME = R(0.023, [2, 4], 0.03, { staub: 0.24, kf: '#eef0df' }),
    PFIRSICH = R(0.036, [1, 3], 0.028, { rand: [1, 0.86, 0.92], kf: '#d86a8c', auf: 0.6 }),
    BEERE = (d, n, r) => R(d, n, r, { staub: 0.34, b: 0.33, knospe: [1, 3], kf: '#dfe2c6' }),
    DOLDE = (d, w, n, o = {}) => R(d, [n, n], w, { art: 'dolde', ...o }),
    TRAUBE = (d, l, n, o = {}) => R(d, [n, n], l, { art: 'traube', haengt: 1, ...o }),
    KATZE = (d, l, n, o = {}) => R(d, n, l, { art: 'katze', haengt: 1, ...o }),
    GLOCKE = (d, n, o = {}) => R(d, n, 0.02, { art: 'glocke', haengt: 1, ...o });
  const REZEPT = {
    birne: BIRNE,
    apfel: APFEL,
    wildapfel: APFEL,
    zwetsche: PFLAUME,
    mirabelle: PFLAUME,
    reneklode: PFLAUME,
    schlehe: R(0.017, [2, 4], 0.026, { staub: 0.3, kf: '#eef0df', knospe: [2, 4] }),
    aprikose: PFIRSICH,
    pfirsich: PFIRSICH,
    nektarine: PFIRSICH,
    suesskirsche: KIRSCHE,
    sauerkirsche: KIRSCHE,
    vogelkirsche: KIRSCHE,
    quitte: R(0.05, [1, 1], 0.012, { rand: ROSA, kf: '#e8a0b4', knospe: [0, 1], auf: 0.6 }),
    mispel: R(0.044, [1, 1], 0.01, { knospe: [0, 1], staub: 0.24, b: 0.44 }),
    weissdorn: R(0.0165, [8, 13], 0.036, { staub: 0.3, kf: '#f0e2dc', knospe: [2, 5], klein: 1 }),
    aronia: R(0.0135, [8, 13], 0.03, { staub: 0.34, kf: '#e8c8cc', knospe: [2, 4], klein: 1 }),
    hundsrose: R(0.05, [1, 3], 0.042, {
      rand: [1.02, 0.84, 0.92],
      kerbe: 0.13,
      b: 0.52,
      staub: 0.27,
      kf: '#d8748c',
      auf: 0.7,
    }),
    brombeere: BEERE(0.027, [2, 5], 0.045),
    himbeere: BEERE(0.012, [2, 4], 0.03),
    kiwibeere: R(0.019, [2, 4], 0.03, { haengt: 0.9, staub: 0.36, knospe: [1, 2] }),
    felsenbirne: R(0.034, [4, 7], 0.05, { b: 0.17, auf: 0.8, hohl: 0.12, staub: 0.12, haengt: 0.25, kf: '#efe6d0' }),
    kornelkirsche: DOLDE(0.0055, 0.011, 16, { blatt: 4, rund: 1 }),
    pfaffenhuetchen: DOLDE(0.009, 0.014, 6, { blatt: 4 }),
    faulbaum: DOLDE(0.006, 0.012, 5),
    holunder: DOLDE(0.0142, 0.074, 76, { fuenf: 1 }),
    'gemeiner-schneeball': DOLDE(0.0105, 0.041, 40, { kranz: [8, 0.026] }),
    eberesche: DOLDE(0.0125, 0.046, 56),
    speierling: DOLDE(0.0135, 0.043, 40),
    elsbeere: DOLDE(0.0135, 0.038, 34),
    winterlinde: DOLDE(0.011, 0.024, 8, { haengt: 1 }),
    liguster: TRAUBE(0.0065, 0.065, 40, { haengt: 0, kegel: 0.026, blatt: 4 }),
    'johannisbeere-gold': TRAUBE(0.012, 0.035, 9, { kegel: 0.014 }),
    johannisbeere: TRAUBE(0.007, 0.055, 13, { kegel: 0.007 }),
    jostabeere: TRAUBE(0.009, 0.03, 6, { kegel: 0.008 }),
    feldahorn: TRAUBE(0.006, 0.035, 14, { kegel: 0.018, haengt: 0.4 }),
    bergahorn: TRAUBE(0.006, 0.09, 26, { kegel: 0.014 }),
    wein: TRAUBE(0.004, 0.07, 24, { kegel: 0.02 }),
    erbsenstrauch: GLOCKE(0.022, [2, 3], { falter: 1 }),
    goumi: GLOCKE(0.014, [2, 4]),
    maibeere: GLOCKE(0.013, [2, 2]),
    kulturheidelbeere: GLOCKE(0.0095, [4, 7]),
    stachelbeere: GLOCKE(0.009, [1, 2]),
    salweide: KATZE(0.014, 0.027, [2, 4], { haengt: 0 }),
    korbweide: KATZE(0.009, 0.026, [3, 5], { haengt: 0 }),
    sanddorn: KATZE(0.006, 0.01, [3, 5], { haengt: 0 }),
    hasel: KATZE(0.007, 0.055, [2, 4]),
    schwarzerle: KATZE(0.008, 0.07, [2, 4]),
    walnuss: KATZE(0.011, 0.08, [1, 2]),
    stieleiche: KATZE(0.004, 0.04, [3, 5]),
    rotbuche: KATZE(0.011, 0.016, [2, 3]),
    hainbuche: KATZE(0.008, 0.045, [2, 3]),
    maulbeere: KATZE(0.008, 0.02, [1, 3]),
    eibe: KATZE(0.005, 0.005, [3, 6], { haengt: 0 }),
    waldkiefer: KATZE(0.006, 0.009, [6, 10], { haengt: 0 }),
    laerche: KATZE(0.009, 0.01, [1, 3], { haengt: 0 }),
    // V54: the ornamental trees and shrubs of grund/klima/arten_neu.js – one buys them for their flowers, and they are covered
    // with them: dicht so many times the usual number of bunches · fern a bunch's radius from afar, where they flow together · decke what flowers on bare wood: that share of the crown's own
    // colour is the blossom's then (gplan_3d.js) · kahl large flowers before the first leaf
    zierkirsche: R(0.046, [4, 7], 0.06, {
      blatt: 10,
      b: 0.42,
      hohl: 0.45,
      auf: 0.62,
      rand: [1, 0.86, 0.93],
      staub: 0.06,
      haengt: 0.6,
      kf: '#d0567e',
      dicht: 4,
      fern: 0.05,
      decke: 0.82,
    }),
    blutpflaume: R(0.024, [2, 4], 0.03, {
      rand: ROSA,
      staub: 0.26,
      kf: '#d8849c',
      dicht: 4,
      fern: 0.035,
      decke: 0.55,
    }),
    zierapfel: R(0.038, [4, 7], 0.045, { rand: ROSA, staub: 0.2, kf: '#d84a6c', dicht: 5, fern: 0.04 }),
    tulpenmagnolie: R(0.13, [1, 1], 0.01, {
      blatt: 9,
      b: 0.4,
      hohl: 0.55,
      auf: 0.34,
      rand: [1.06, 1.04, 1.04],
      staub: 0.1,
      knospe: [0, 1],
      kf: '#a8577f',
      dicht: 4.5,
      fern: 0.055,
      kahl: 1,
    }),
    rhododendron: R(0.056, [9, 14], 0.062, {
      b: 0.5,
      hohl: 0.36,
      auf: 0.66,
      staub: 0.14,
      kf: '#8a4f98',
      dicht: 3.4,
      fern: 0.085,
    }),
    bauernhortensie: DOLDE(0.023, 0.07, 64, { blatt: 4, rund: 1, dicht: 1.6, fern: 0.08 }),
    rispenhortensie: TRAUBE(0.019, 0.17, 84, { haengt: 0, kegel: 0.062, blatt: 4, dicht: 1.8, fern: 0.08 }),
    flieder: TRAUBE(0.0125, 0.16, 105, { haengt: 0, kegel: 0.042, blatt: 4, dicht: 5, fern: 0.066 }),
    forsythie: R(0.032, [2, 4], 0.024, {
      blatt: 4,
      b: 0.2,
      hohl: 0.12,
      auf: 0.74,
      staub: 0.06,
      haengt: 0.35,
      kf: '#e8c020',
      dicht: 4.5,
      fern: 0.04,
      decke: 0.85,
    }),
    sommerflieder: TRAUBE(0.011, 0.23, 120, { haengt: 0.15, kegel: 0.026, blatt: 4, dicht: 4, fern: 0.056 }),
    weigelie: R(0.03, [3, 6], 0.036, {
      b: 0.42,
      hohl: 0.5,
      auf: 0.42,
      staub: 0.1,
      haengt: 0.3,
      kf: '#b03a68',
      dicht: 5,
      fern: 0.038,
    }),
    pfeifenstrauch: R(0.036, [4, 7], 0.044, { blatt: 4, b: 0.5, staub: 0.28, kf: '#efeedd', dicht: 6.5, fern: 0.036 }),
    garteneibisch: R(0.085, [1, 2], 0.03, { b: 0.54, auf: 0.7, staub: 0.16, kf: '#7f6ab4', dicht: 3.6, fern: 0.045 }),
    kletterrose: R(0.062, [3, 6], 0.07, {
      blatt: 12,
      b: 0.5,
      hohl: 0.5,
      auf: 0.6,
      rand: [1, 0.92, 0.95],
      staub: 0.14,
      haengt: 0.3,
      kf: '#c8566e',
      dicht: 5,
      fern: 0.05,
    }),
    clematis: R(0.105, [1, 2], 0.03, {
      blatt: 6,
      b: 0.34,
      hohl: 0.1,
      auf: 0.94,
      staub: 0.2,
      kf: '#4a3a80',
      dicht: 4,
      fern: 0.055,
    }),
    blauregen: TRAUBE(0.018, 0.24, 62, { kegel: 0.03, dicht: 7, fern: 0.075 }),
    kirschlorbeer: TRAUBE(0.0085, 0.1, 44, { haengt: 0, kegel: 0.015 }),
    glanzmispel: DOLDE(0.009, 0.045, 48),
    'roter-hartriegel': DOLDE(0.009, 0.028, 34, { blatt: 4 }),
    berberitze: TRAUBE(0.0085, 0.028, 9, { kegel: 0.01 }),
    stechpalme: DOLDE(0.007, 0.011, 8, { blatt: 4 }),
    efeu: DOLDE(0.006, 0.014, 18, { rund: 1 }),
    'wilder-wein': DOLDE(0.005, 0.03, 20),
    kugelahorn: DOLDE(0.009, 0.028, 16, { haengt: 0.3 }),
    faecherahorn: DOLDE(0.007, 0.018, 8, { haengt: 0.8 }),
    birke: KATZE(0.008, 0.06, [2, 3]),
    amberbaum: KATZE(0.01, 0.03, [1, 2]),
    esskastanie: KATZE(0.009, 0.14, [4, 7], { haengt: 0.2 }),
    buchsbaum: KATZE(0.005, 0.006, [3, 6], { haengt: 0 }),
    // the gardens of Sicily (grund/klima/arten_sued.js)
    olivenbaum: TRAUBE(0.0055, 0.045, 22, { haengt: 0.3, kegel: 0.011, blatt: 4, dicht: 1.4 }),
    zitronenbaum: R(0.042, [2, 4], 0.034, {
      b: 0.27,
      hohl: 0.16,
      auf: 0.84,
      staub: 0.24,
      kf: '#d9b6cf',
      knospe: [1, 3],
    }),
    orangenbaum: R(0.036, [3, 6], 0.036, {
      b: 0.27,
      hohl: 0.16,
      auf: 0.84,
      staub: 0.24,
      kf: '#f6f3e6',
      knospe: [1, 3],
    }),
    mandelbaum: R(0.04, [2, 4], 0.03, {
      rand: [1, 0.84, 0.9],
      b: 0.44,
      kerbe: 0.08,
      staub: 0.2,
      kf: '#e08aa6',
      auf: 0.74,
      kahl: 1,
      dicht: 2,
      fern: 0.05,
    }),
    dattelpalme: TRAUBE(0.009, 0.3, 40, { haengt: 0.5, kegel: 0.05, blatt: 3, dicht: 0.4, fern: 0.09 }),
    zwergpalme: TRAUBE(0.007, 0.12, 40, { haengt: 0, kegel: 0.03, blatt: 3, dicht: 0.5, fern: 0.05 }),
    feigenkaktus: R(0.07, [1, 1], 0.006, {
      blatt: 9,
      b: 0.34,
      hohl: 0.5,
      auf: 0.52,
      staub: 0.3,
      kf: '#e08a2a',
      knospe: [0, 1],
      fern: 0.045,
    }),
    oleander: R(0.045, [5, 9], 0.055, {
      b: 0.42,
      hohl: 0.14,
      auf: 0.86,
      rand: [1, 0.9, 0.95],
      staub: 0.07,
      kf: '#c2476c',
      knospe: [2, 4],
      dicht: 4,
      fern: 0.075,
    }),
    bougainvillea: R(0.05, [6, 10], 0.07, {
      blatt: 3,
      b: 0.62,
      hohl: 0.34,
      auf: 0.46,
      staub: 0.1,
      kf: '#d84a9c',
      knospe: [0, 2],
      dicht: 5,
      fern: 0.085,
    }),
  };
  // (a sort is built as its kind: 'birne-williams' → 'birne')
  const rezept = id => {
    for (let q = String(id); q; q = q.slice(0, max(0, q.lastIndexOf('-')))) if (REZEPT[q]) return REZEPT[q];
    const F = (GPBLDATEN.ART[id] || [])[0];
    return F === 'dolde'
      ? REZEPT.eberesche
      : F === 'kaetzchen'
        ? REZEPT.hasel
        : F === 'traube'
          ? REZEPT.johannisbeere
          : PFLAUME;
  };
  // ------------------------------------------------ the pieces ------------------------------------------------
  // a piece lies in a frame of its own: the axis it looks along is y; { p: places, n: normals, c: colours, i: corners }
  const stueck = () => ({ p: [], n: [], c: [], i: [] });
  const punkt = (S, p, n, c) => {
    const l = hypot(...n) || 1;
    S.p.push(...p);
    S.n.push(n[0] / l, n[1] / l, n[2] / l);
    S.c.push(...c);
    return S.p.length / 3 - 1;
  };
  // the stamens: a low crown of threads with their yellow heads, a green spot in the middle
  function staub(S, r, h, mitte, n) {
    const o = punkt(S, [0, h * 0.35, 0], [0, 1, 0], mix(mitte, [0.32, 0.42, 0.12], 0.55));
    const K = [];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 2 * PI,
        k = j % 2;
      K.push(
        punkt(
          S,
          [cos(a) * r * (k ? 0.72 : 1), h * (k ? 1.15 : 0.8), sin(a) * r * (k ? 0.72 : 1)],
          [cos(a) * 0.5, 1, sin(a) * 0.5],
          mix(mitte, k ? [1, 1, 1] : [0.25, 0.15, 0.03], k ? 0.18 : 0.2)
        )
      );
    }
    for (let j = 0; j < n; j++) S.i.push(o, K[(j + 1) % n], K[j]);
  }
  // a flower, one unit wide: Q its recipe, auf how wide it stands open (1 flat, 0.2 a cup), z a lot
  function bluete(Q, farbe, mitte, auf, z) {
    const S = stueck(),
      rand = Q.rand || [1, 1, 1],
      m = Q.blatt,
      l = 0.5,
      steil = (1 - auf) * 1.5;
    for (let k = 0; k < m; k++) {
      const a = (k / m) * 2 * PI + (z() - 0.5) * 0.22,
        er = [cos(a), sin(a)],
        et = [-sin(a), cos(a)],
        lang = l * (0.9 + 0.18 * z()),
        w = Q.b * l * (0.92 + 0.2 * z()),
        hebt = (z() - 0.5) * 0.1 + (k % 2 ? 0.035 : 0), // (petals lie over each other)
        hell = 0.93 + 0.12 * z(),
        rollt = 0.25 * z() * auf;
      // t along the petal, s across (−1 … 1): it rises, hollow along and across, its tip bends out again
      const ort = (t, s, zu = 0) => {
        const q = s * w * (t < 0.3 ? 0.34 : 1),
          r0 = lang * t,
          h =
            lang * (steil * t * t * (1 - 0.35 * rollt * t) + hebt * t) +
            Q.hohl * (abs(s) * w * 0.9 + 0.12 * lang * t * t) -
            zu,
          dt = steil * 2 * t + hebt - rollt * t,
          ds = Q.hohl * 0.9 * (s < 0 ? -1 : s > 0 ? 1 : 0);
        return [
          [er[0] * r0 + et[0] * q, h, er[1] * r0 + et[1] * q],
          [-er[0] * dt - et[0] * ds, 1, -er[1] * dt - et[1] * ds],
        ];
      };
      const f = (t, k1 = 1) => {
          const c = mix(farbe, mix(farbe, [0.5, 0.62, 0.2], 0.42), max(0, 1 - t * 2.4)),
            g = max(0, (t - 0.5) * 2);
          return c.map((v, i) => v * hell * k1 * (1 + (rand[i] - 1) * g));
        },
        e = (t, s, k1) => {
          const [p, n] = ort(t, s);
          return punkt(S, p, n, f(t, k1));
        },
        b = e(0.1, 0, 0.8);
      if (Q.klein) {
        const L = e(0.62, -1, 0.96),
          T = e(1, 0),
          G = e(0.62, 1, 0.96);
        S.i.push(b, T, L, b, G, T);
        continue;
      }
      const L = e(0.56, -1, 0.97),
        TL = e(0.92, -0.62),
        T = e(1 - Q.kerbe, 0, Q.kerbe ? 1 : 1.03),
        TR = e(0.92, 0.62),
        G = e(0.56, 1, 0.97),
        M = e(0.58, 0, 0.94);
      S.i.push(M, L, b, M, TL, L, M, T, TL, M, TR, T, M, G, TR, M, b, G);
    }
    const st = Q.staub * 0.5;
    if (st > 0) staub(S, st, st * (0.5 + 0.7 * (1 - auf)), mitte, Q.klein ? 4 : Q.staub > 0.25 ? 10 : 6);
    return S;
  }
  // a bud: a drop on its green cup
  function knospe(farbe) {
    const S = stueck(),
      g = [0.13, 0.2, 0.05];
    const u = punkt(S, [0, -0.34, 0], [0, -1, 0], g),
      o = punkt(
        S,
        [0, 0.4, 0],
        [0, 1, 0],
        farbe.map(v => v * 0.92)
      ),
      K = [0, 1, 2, 3].map(j => {
        const a = (j * PI) / 2;
        return punkt(S, [cos(a) * 0.27, 0, sin(a) * 0.27], [cos(a), 0.15, sin(a)], mix(farbe, g, j % 2 ? 0.35 : 0.1));
      });
    for (let j = 0; j < 4; j++) S.i.push(u, K[j], K[(j + 1) % 4], o, K[(j + 1) % 4], K[j]);
    return S;
  }
  // a small flower of an umbel: m petals, each one triangle with its tip in the yellow middle – slits between them, none as light as the next
  function stern(m, farbe, mitte, z) {
    const S = stueck(),
      mi = mix(farbe, mitte, 0.75),
      w = (PI / m) * 0.8;
    for (let j = 0; j < m; j++) {
      const a = (j / m) * 2 * PI + 0.2 * z(),
        hell = 0.88 + 0.18 * z(),
        r = 0.48 + 0.05 * z(),
        h = 0.03 + 0.09 * z(),
        e = s =>
          punkt(
            S,
            [cos(a + s) * r, h, sin(a + s) * r],
            [cos(a + s) * 0.4, 1, sin(a + s) * 0.4],
            farbe.map(v => v * hell)
          ),
        o = punkt(S, [0, -0.05, 0], [0, 1, 0], mi);
      S.i.push(o, e(w), e(-w));
    }
    return S;
  }
  // a catkin along −y (it hangs) or y (a pussy willow stands): scales and gaps, thicker in the middle
  function katze(Q, farbe, mitte, z) {
    const S = stueck(),
      n = Q.r / Q.d > 3 ? 5 : 4,
      m = 5,
      E = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        r = (Q.d / 2) * (j === 0 ? 0.35 : j === n ? 0.25 : 0.82 + 0.3 * sin(t * PI)) * (0.9 + 0.2 * z()),
        bx = Q.haengt ? 0.1 * Q.r * sin(t * 2.6) : 0;
      const Z = [];
      for (let i = 0; i < m; i++) {
        const a = (i / m) * 2 * PI + j * 0.6;
        Z.push(
          punkt(
            S,
            [cos(a) * r + bx, Q.r * t, sin(a) * r],
            [cos(a), t > 0.85 ? 0.8 : 0.1, sin(a)],
            mix(farbe, mitte, (i + j) % 2 ? 0.75 : 0.1).map(v => v * (0.86 + 0.28 * z()))
          )
        );
      }
      E.push(Z);
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const a = E[j][i],
          b = E[j][(i + 1) % m],
          c = E[j + 1][i],
          d = E[j + 1][(i + 1) % m];
        S.i.push(a, c, b, b, c, d);
      }
    return S;
  }
  // a bell, its mouth at y = 1; falter: the flower of a pea – a standard and a keel
  function glocke(Q, farbe, mitte) {
    const S = stueck();
    if (Q.falter) {
      const f = (p, n, k, c = farbe) =>
          punkt(
            S,
            p,
            n,
            c.map(v => v * k)
          ),
        a = f([0, 0, 0], [0, 0, 1], 0.8, mix(farbe, mitte, 0.5)),
        l = f([-0.42, 0.62, 0.2], [-0.4, 0.2, 1], 1),
        o = f([0, 1, 0.34], [0, 0.4, 1], 1.04),
        r = f([0.42, 0.62, 0.2], [0.4, 0.2, 1], 1);
      S.i.push(a, r, o, a, o, l);
      const k0 = f([0, 0.05, -0.02], [0, 0, -1], 0.85),
        k1 = f([-0.16, 0.55, -0.12], [-1, 0, -0.4], 0.96),
        k2 = f([0, 0.9, -0.16], [0, 1, -0.6], 1),
        k3 = f([0.16, 0.55, -0.12], [1, 0, -0.4], 0.96),
        k4 = f([0, 0.5, -0.3], [0, 0, -1], 0.9);
      S.i.push(k0, k4, k1, k1, k4, k2, k2, k4, k3, k3, k4, k0);
      return S;
    }
    const m = 5,
      E = [
        [0.12, 0, 0.85],
        [0.36, 0.45, 1],
        [0.46, 1, 1.05],
      ].map(([r, h, k], j) =>
        Array.from({ length: m }, (_, i) => {
          const a = (i / m) * 2 * PI + (j === 2 ? 0.3 : 0);
          return punkt(
            S,
            [cos(a) * r, h, sin(a) * r],
            [cos(a), j === 2 ? 0.5 : -0.2, sin(a)],
            mix(farbe, mitte, j === 0 ? 0.5 : 0).map(v => v * k)
          );
        })
      );
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < m; i++) {
        const a = E[j][i],
          b = E[j][(i + 1) % m],
          c = E[j + 1][i],
          d = E[j + 1][(i + 1) % m];
        S.i.push(a, c, b, b, c, d);
      }
    return S;
  }
  // ------------------------------------------------ a plant's flowers ------------------------------------------------
  const zufall = k => {
    let q = (abs(k | 0) % 2147483646) + 1;
    return () => (q = (q * 16807) % 2147483647) / 2147483647;
  };
  // V55: a lilac's panicle, a hydrangea's ball is so full of flowers that nothing is seen through it: within it stands a body in its own shade
  const voll = Q => !!Q.fern && (Q.art === 'traube' || (Q.art === 'dolde' && !!Q.rund));
  function kern(Q, farbe, mitte) {
    const S = stueck(),
      m = 6,
      // along the axis, half as wide, how light
      E = Q.rund
        ? [
            [-0.86, 0.5, 0.42],
            [-0.32, 0.94, 0.56],
            [0.32, 0.94, 0.68],
            [0.86, 0.5, 0.74],
          ]
        : [
            [0.05, 0.66, 0.4],
            [0.3, 0.56, 0.52],
            [0.68, 0.33, 0.64],
          ],
      R0 = E.map(([h, r, k], j) =>
        Array.from({ length: m }, (_, i) => {
          const a = ((i + (j % 2) / 2) / m) * 2 * PI;
          return punkt(
            S,
            [cos(a) * r, h, sin(a) * r],
            [cos(a), Q.rund ? h : 0.25, sin(a)],
            mix(farbe, mitte, 0.25).map(v => v * k)
          );
        })
      ),
      o = punkt(
        S,
        [0, 1, 0],
        [0, 1, 0],
        farbe.map(v => v * 0.76)
      );
    for (let j = 0; j + 1 < R0.length; j++)
      for (let i = 0; i < m; i++) {
        const a = R0[j][i],
          b = R0[j][(i + 1) % m],
          c = R0[j + 1][j % 2 ? (i + 1) % m : i],
          d = R0[j + 1][j % 2 ? (i + 2) % m : (i + 1) % m];
        S.i.push(a, c, b, b, c, d);
      }
    const L = R0[R0.length - 1];
    for (let i = 0; i < m; i++) S.i.push(L[i], o, L[(i + 1) % m]);
    return S;
  }
  const KERNE = Q => (voll(Q) ? (Q.rund ? 42 : 30) : 0);
  // how many triangles a bunch has at most (for the count beforehand)
  const jeStrauss = Q => {
    const N = Q.n[1],
      m = Q.blatt;
    if (Q.art === 'dolde') return N * m + (Q.kranz ? Q.kranz[0] * 10 : 0) + 10 + KERNE(Q);
    if (Q.art === 'traube') return N * m + 2 + KERNE(Q);
    if (Q.art === 'katze') return ((Q.n[0] + N) / 2) * 50;
    if (Q.art === 'glocke') return ((Q.n[0] + N) / 2) * 22;
    return ((Q.n[0] + N) / 2) * (Q.klein ? 14 : Q.blatt * 6 + (Q.staub > 0.25 ? 10 : 6) + 2) + 2 * 8;
  };
  // the way a panicle grows whose shoot looks along d
  const achse = (Q, d) => {
    const h = Q.haengt,
      r = [d[0] * (1 - 0.8 * h), h ? -h + 0.2 * d[1] : 0.6 + d[1], d[2] * (1 - 0.8 * h)],
      l = hypot(...r) || 1;
    return [r[0] / l, r[1] / l, r[2] / l];
  };
  function* bauen(id, hex, L, k = 1, { max: grenze = 26000, je = 24 } = {}) {
    const Q = rezept(id),
      D = GPBLDATEN.ART[id] || [],
      farbe = lin(hex),
      mitte = lin(D[1] || '#d8c04a'),
      kf = Q.kf ? lin(Q.kf) : farbe,
      z = zufall(k * 7919 + 17),
      B = [], // the pieces, each in a few forms
      gruen = [0.17, 0.27, 0.07],
      out = { p: [], n: [], c: [], i: [], b: [] };
    if (Q.art === 'busch') for (const auf of [1.06, 0.98, 0.86, 0.6]) B.push(bluete(Q, farbe, mitte, Q.auf * auf, z));
    else if (Q.art === 'katze') for (let j = 0; j < 3; j++) B.push(katze(Q, farbe, mitte, z));
    else if (Q.art === 'glocke') B.push(glocke(Q, farbe, mitte));
    else for (let j = 0; j < 3; j++) B.push(stern(Q.blatt, farbe, mitte, z));
    const KE = voll(Q) ? kern(Q, farbe, mitte) : null,
      KN = knospe(kf),
      KRANZ = Q.kranz ? bluete({ ...Q, klein: 1, blatt: 5, b: 0.5, hohl: 0.1, staub: 0 }, farbe, mitte, 0.95, z) : null;
    // sets a piece down: o where, d the way it looks (y of its frame), g how large, w how far turned, h how light
    const setz = (S, o, d, g, w, h = 1, flach = 1) => {
      const v0 = out.p.length / 3,
        q = abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
      let ux = q[1] * d[2] - q[2] * d[1],
        uy = q[2] * d[0] - q[0] * d[2],
        uz = q[0] * d[1] - q[1] * d[0];
      const l = 1 / hypot(ux, uy, uz);
      ux *= l;
      uy *= l;
      uz *= l;
      // (u, d, v right-handed: v = u × d)
      const vx = uy * d[2] - uz * d[1],
        vy = uz * d[0] - ux * d[2],
        vz = ux * d[1] - uy * d[0],
        c = cos(w),
        s = sin(w),
        ax = ux * c + vx * s,
        ay = uy * c + vy * s,
        az = uz * c + vz * s,
        bx = vx * c - ux * s,
        by = vy * c - uy * s,
        bz = vz * c - uz * s,
        dx = d[0] * flach,
        dy = d[1] * flach,
        dz = d[2] * flach;
      const P = S.p,
        N = S.n,
        C = S.c;
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i] * g,
          y = P[i + 1] * g,
          t = P[i + 2] * g;
        out.p.push(o[0] + ax * x + dx * y + bx * t, o[1] + ay * x + dy * y + by * t, o[2] + az * x + dz * y + bz * t);
        const nx = N[i],
          ny = N[i + 1],
          nz = N[i + 2];
        out.n.push(ax * nx + d[0] * ny + bx * nz, ay * nx + d[1] * ny + by * nz, az * nx + d[2] * ny + bz * nz);
        out.c.push(C[i] * h * FARBE[0], C[i + 1] * h * FARBE[1], C[i + 2] * h * FARBE[2]);
      }
      for (const i of S.i) out.i.push(v0 + i);
    };
    const einheit = a => {
      const l = hypot(...a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
    // a stalk: one thin triangle from a to b
    const stiel = (a, b, r) => {
      const v0 = out.p.length / 3,
        w = z() * PI,
        sx = cos(w) * r,
        sz = sin(w) * r;
      out.p.push(a[0] - sx, a[1], a[2] - sz, a[0] + sx, a[1], a[2] + sz, ...b);
      for (let j = 0; j < 3; j++) {
        out.n.push((-0.9 * sz) / r, 0.436, (0.9 * sx) / r);
        out.c.push(gruen[0] * FARBE[0], gruen[1] * FARBE[1], gruen[2] * FARBE[2]);
      }
      out.i.push(v0, v0 + 1, v0 + 2);
    };
    // (too many for the graphics card: first an umbel or a panicle has fewer and larger florets – V55: a lilac in full bloom had two dozen panicles left –, then
    // every second or third bunch is left out, evenly)
    const fest = KERNE(Q),
      je1 = jeStrauss(Q) - fest,
      zuviel = (L.length * je1) / max(1, grenze - L.length * fest),
      spar = Q.art === 'dolde' || Q.art === 'traube' ? min(fest ? 4 : 3, max(1, zuviel)) : 1,
      dick = sqrt(spar),
      schritt = max(1, (L.length * (je1 / spar + fest)) / grenze);
    let getan = 0;
    for (let e = 0; e < L.length; e += schritt) {
      const [x, y, t, nx, ny, nz] = L[floor(e)];
      // out of the crown and up, each a little its own way; what hangs looks down
      const haengt = Q.haengt,
        d = einheit([nx + (z() - 0.5) * 0.9, ny + 0.45 + (z() - 0.5) * 0.7, nz + (z() - 0.5) * 0.9]),
        o = [x + d[0] * 0.012, y + d[1] * 0.012, t + d[2] * 0.012],
        n1 = Q.n[0] + floor(z() * (Q.n[1] - Q.n[0] + 1)),
        n = spar > 1 ? max(4, Math.round(n1 / spar)) : n1,
        g0 = 0.88 + 0.24 * z();
      if (Q.art === 'busch') {
        const w0 = z() * 6.28;
        for (let j = 0; j < n; j++) {
          // the flowers of a bunch: the first in the middle, the others round it, each on its own stalk
          const a = w0 + j * 2.4,
            q = n === 1 ? 0 : sqrt((j + 0.35) / n),
            s = [
              d[0] + (cos(a) * q * 1.15 + (z() - 0.5) * 0.3),
              d[1] + (z() - 0.35) * 0.5 - haengt * 1.7,
              d[2] + (sin(a) * q * 1.15 + (z() - 0.5) * 0.3),
            ],
            r = einheit(s),
            l = Q.r * (0.75 + 0.5 * z()),
            m = [o[0] + r[0] * l, o[1] + r[1] * l, o[2] + r[2] * l],
            h = 0.93 + 0.12 * z(),
            // (open ones for the most part, one in five just opening)
            f = z(),
            S = B[f < 0.36 ? 0 : f < 0.66 ? 1 : f < 0.84 ? 2 : 3],
            schau = einheit([r[0], r[1] * (haengt ? 0.4 : 1) + (haengt ? -0.15 : 0.12), r[2]]);
          setz(S, m, schau, Q.d * g0 * (0.86 + 0.24 * z()), z() * 6.28, h);
          stiel(o, m, 0.0008);
          if (j < 12) out.b.push({ x: m[0], y: m[1], z: m[2], n: schau, r: Q.d / 2 });
        }
        const nk = Q.knospe[0] + floor(z() * (Q.knospe[1] - Q.knospe[0] + 1));
        for (let j = 0; j < nk; j++) {
          const a = z() * 6.28,
            r = einheit([d[0] + cos(a) * 1.1, d[1] + (z() - 0.3) * 0.8 - haengt * 1.4, d[2] + sin(a) * 1.1]),
            l = Q.r * (0.85 + 0.5 * z()),
            m = [o[0] + r[0] * l, o[1] + r[1] * l, o[2] + r[2] * l];
          setz(KN, m, r, Q.d * (0.3 + 0.16 * z()), 0, 1);
          stiel(o, m, 0.0007);
        }
      } else if (Q.art === 'dolde') {
        // an umbel: its stars on a low vault, thicker in five lobes (fuenf), a wreath of large ones round it (kranz); rund: a ball
        const up = haengt ? [0.2 * d[0], -1, 0.2 * d[2]] : [0.55 * d[0], 1, 0.55 * d[2]],
          h = einheit([up[0] + (z() - 0.5) * 0.4, up[1], up[2] + (z() - 0.5) * 0.4]),
          q = abs(h[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0],
          u = einheit([q[1] * h[2] - q[2] * h[1], q[2] * h[0] - q[0] * h[2], q[0] * h[1] - q[1] * h[0]]),
          v = [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]],
          W = Q.r * g0,
          w0 = z() * 6.28,
          platz = (a, r, hoch) => {
            const cx = cos(a) * r,
              cz = sin(a) * r;
            return [
              o[0] + u[0] * cx + v[0] * cz + h[0] * hoch,
              o[1] + u[1] * cx + v[1] * cz + h[1] * hoch,
              o[2] + u[2] * cx + v[2] * cz + h[2] * hoch,
            ];
          },
          stand = W * 0.55;
        if (KE) setz(KE, platz(0, 0, stand), h, W * 0.74, w0);
        for (let j = 0; j < n; j++) {
          let a, r, hoch;
          if (Q.rund) {
            const c = 1 - (2 * (j + 0.5)) / n;
            a = j * 2.4;
            r = W * sqrt(1 - c * c) * 0.8;
            hoch = stand + W * c * 0.8;
          } else {
            const t0 = sqrt((j + 0.5) / n);
            a = w0 + j * 2.39996 + (z() - 0.5) * 0.35;
            // (five rays bear it: between them the rim runs in)
            const lappen = Q.fuenf ? 1 - 0.2 * max(0, -cos(5 * (a - w0))) * t0 : 1;
            r = W * t0 * lappen * (0.96 + 0.08 * z());
            hoch =
              stand +
              W * 0.24 * (1 - t0 * t0) +
              (z() - 0.5) * 0.07 * W -
              (Q.fuenf ? 0.1 * W * max(0, -cos(5 * (a - w0))) * t0 : 0);
          }
          const m = platz(a, r, hoch),
            k1 = Q.rund ? 1.6 : 0.55,
            s = einheit([
              h[0] + ((m[0] - o[0] - h[0] * stand) / W) * k1,
              h[1] + ((m[1] - o[1] - h[1] * stand) / W) * k1,
              h[2] + ((m[2] - o[2] - h[2] * stand) / W) * k1,
            ]);
          setz(B[floor(z() * 3)], m, s, dick * Q.d * (0.85 + 0.35 * z()), z() * 6.28, 0.9 + 0.16 * z());
          if (j % 12 === 0) out.b.push({ x: m[0], y: m[1], z: m[2], n: s, r: 0.012 });
        }
        if (KRANZ)
          for (let j = 0; j < Q.kranz[0]; j++) {
            const a = w0 + (j / Q.kranz[0]) * 6.283 + (z() - 0.5) * 0.25,
              m = platz(a, W * (1.12 + 0.08 * z()), stand + W * 0.04);
            setz(
              KRANZ,
              m,
              einheit([h[0] + (z() - 0.5) * 0.3, h[1], h[2] + (z() - 0.5) * 0.3]),
              Q.kranz[1] * (0.9 + 0.2 * z()),
              z() * 6.28,
              1
            );
          }
        // the rays under it
        if (W > 0.03) for (let j = 0; j < 5; j++) stiel(o, platz(w0 + j * 1.2566, W * 0.62, stand + W * 0.12), 0.0014);
        else stiel(o, platz(0, 0, stand), 0.0008);
      } else if (Q.art === 'traube') {
        const r = achse(Q, d),
          l = Q.r * g0,
          w0 = z() * 6.28;
        if (KE) setz(KE, o, r, Q.kegel, w0, 1, (l * 0.95) / Q.kegel);
        for (let j = 0; j < n; j++) {
          const f = (j + 0.6) / n,
            a = w0 + j * 2.4,
            q = Q.kegel * (1 - 0.8 * f) * (0.8 + 0.4 * z()),
            c = [cos(a), (z() - 0.5) * 0.6, sin(a)],
            m = [o[0] + r[0] * l * f + c[0] * q, o[1] + r[1] * l * f + c[1] * q * 0.5, o[2] + r[2] * l * f + c[2] * q],
            s = einheit([c[0] + r[0] * 0.3, c[1] + r[1] * 0.3, c[2] + r[2] * 0.3]);
          setz(B[floor(z() * 3)], m, s, dick * Q.d * (1.12 - 0.45 * f), z() * 6.28, 0.92 + 0.14 * z());
          if (j % 5 === 0) out.b.push({ x: m[0], y: m[1], z: m[2], n: s, r: 0.008 });
        }
        stiel(o, [o[0] + r[0] * l, o[1] + r[1] * l, o[2] + r[2] * l], 0.0011);
      } else {
        // catkins and bells: a few from the same shoot
        for (let j = 0; j < n; j++) {
          const a = z() * 6.28,
            m = [o[0] + cos(a) * 0.014 * (0.4 + z()), o[1] + (z() - 0.5) * 0.02, o[2] + sin(a) * 0.014 * (0.4 + z())],
            r = haengt
              ? einheit([cos(a) * 0.28, -1, sin(a) * 0.28])
              : einheit([d[0] + cos(a) * 0.6, d[1] + 0.35, d[2] + sin(a) * 0.6]);
          setz(
            B[floor(z() * B.length)],
            m,
            r,
            Q.art === 'katze' ? g0 * (0.85 + 0.3 * z()) : Q.d * g0,
            z() * 6.28,
            0.94 + 0.12 * z()
          );
          out.b.push({ x: m[0], y: m[1], z: m[2], n: r, r: 0.008 });
        }
      }
      if (++getan % je === 0) yield getan / (L.length / schritt);
    }
    const n = out.p.length / 3,
      uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      uv[i * 2] = U;
      uv[i * 2 + 1] = V;
    }
    return {
      pos: Float32Array.from(out.p),
      nor: Float32Array.from(out.n),
      col: Float32Array.from(out.c),
      uv,
      idx: n > 65535 ? Uint32Array.from(out.i) : Uint16Array.from(out.i),
      blueten: out.b,
      n: out.i.length / 3,
    };
  }
  // ------------------------------------------------ far away ------------------------------------------------
  // twelve flowers of five petals each on a ball, their faces outwards – seen from every side
  function strauss() {
    // the twelve corners of an icosahedron
    const t = (1 + sqrt(5)) / 2,
      l = hypot(1, t),
      E = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ].map(e => e.map(v => v / l)),
      pos = [],
      nor = [],
      uv = [],
      col = [];
    E.forEach((d, i) => {
      // two directions across: u, v with u × v = d
      const h = abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0],
        c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        n = a => a.map(q => q / hypot(...a)),
        u = n(c(h, d)),
        v = c(d, u),
        gr = 0.5 + 0.09 * ((i * 7) % 5) * 0.5,
        // out: how far from the ball's middle, r: from the flower's own middle (its petals rise a little to their tips)
        p = (a, r, out) => d.map((q, k) => q * out + (u[k] * cos(a) + v[k] * sin(a)) * r);
      for (let k = 0; k < 5; k++) {
        const a = i * 1.3 + (k * PI * 2) / 5,
          w = 0.5;
        for (const [q, s, f] of [
          [p(a, 0, 0.7), null, 0.62],
          [p(a - w, gr, 0.86), a - w, 1],
          [p(a + w, gr, 0.86), a + w, 1],
        ]) {
          pos.push(...q);
          nor.push(...n(d.map((e, j) => e + (s == null ? 0 : 0.5 * (u[j] * cos(s) + v[j] * sin(s))))));
          uv.push(U, V);
          col.push(f * FARBE[0], f * FARBE[1], f * FARBE[2]);
        }
      }
    });
    return {
      pos: new Float32Array(pos),
      nor: new Float32Array(nor),
      uv: new Float32Array(uv),
      col: new Float32Array(col),
    };
  }
  // the size and the number of the bunches: as wide as what stands there from near by
  const wie = (id, klein) => {
    if (klein) return { s: 0.026, f: 1, n: 1 };
    const Q = rezept(id),
      form = (GPBLDATEN.ART[id] || [])[0],
      n = Q.dicht || 1; // V54
    if (Q.fern) {
      // (V55: a panicle is taller than it is wide from afar, too – a lilac wore balls)
      const s = Q.art === 'traube' ? Q.fern * 0.78 : Q.fern;
      return { s, f: Q.art === 'traube' ? min(2.4, (Q.r * 0.575) / s) : 1, n, decke: Q.decke || 0, kahl: !!Q.kahl };
    }
    if (form === 'dolde') return { s: min(0.085, max(0.022, Q.r)), f: 0.45, n: 0.6 };
    if (Q.art === 'dolde' || Q.art === 'glocke') return { s: 0.02, f: 1, n };
    if (Q.art === 'traube' || Q.art === 'katze') return { s: min(0.034, max(0.014, Q.r * 0.5)), f: 1, n };
    return { s: min(0.05, max(0.026, Q.r + Q.d * 0.2)), f: 1, n };
  };
  return { strauss, wie, rezept, bauen, lin, REZEPT, jeStrauss, achse };
})();
window.GPBLFORM = GPBLFORM;
