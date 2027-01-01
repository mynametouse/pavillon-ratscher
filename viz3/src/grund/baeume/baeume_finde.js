// ===================== planer: trees, shrubs and hedges in an aerial photo (BAEUME, pure) =====================
// No foreign code: a dozen fields computed from the photo (how green, how grainy, how dark, on which side the dark lies), a list of weights that says how much each of them speaks for
// leaves, for a crown, for a hedge, and arithmetic. Where the net that knows the ground has looked at the photo first (o.baum), it says where trees are, bare ones too: they have no leaves,
// and by its looks alone a photo of March has next to none. How well it does, and how the weights were fitted: docs/planer/baeume.md.
//   BAEUME.finde(bild, o) → [{ typ: 'baum' | 'strauch', x, y, krone, hoehe, sicher, quelle: 'luftbild' } | { typ: 'hecke', linie, breite, hoehe, sicher, quelle }]
//      bild: { data: ImageData, x0, y0, mProPx } as karte.bild() gives it (x0, y0: the north-west corner in metres of the property, first row north)
//      o: { infrarot: ImageData of the same size (red channel: near infrared, green: red) | null, haeuser: [{ grundriss }], grenze, schatten: degrees the shadows fall to, if known,
//           monat: 1 … 12, when it was flown, if known, hecken: where the net sees hedges on it (hecken_netz.js), if somebody asked it,
//           baum: where the ground's net sees trees, roofs, lawn (auge.js baeume), if somebody asked it }
//      sicher 0 … 1: about how often such a find is right; under 0.5 the page draws it dashed. hoehe is a guess from the crown.
//      The list has the property kahl: true if the trees are bare on that photo: then without o.baum only evergreens can be sure.
//   await BAEUME.nebenbei(bild, o) → the same, a step at a time: the page has its turn between them
//   BAEUME.krone(bild, x, y, { typ, ohne }) → { typ, x, y, krone, hoehe } | null     the crown under a click, a few milliseconds (after finde() on the same photo at once). ohne: the plants
//           that are marked already     BAEUME.laubig(bild, x, y) → 0 … 1: how much that place looks like a tree, in leaf or bare; at once, 0 before finde()
import { GBFORM } from '../../gbau/gb_form.js';
import { RASTER } from './baeume_raster.js';
import { HECKEN } from './baeume_hecken.js';
import { HECKENSPUR } from './hecken_spur.js';
export const BAEUME = (() => {
  const { weich, mittel, streuung, halb, wert, versetzt, anteil } = RASTER,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    stufe = (a, b, v) => {
      const t = clamp((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    r2 = v => Math.round(v * 100) / 100,
    GRAD = Math.PI / 180;

  // ---------------- the photo as fields ----------------
  // how grainy the surroundings of a pixel are in every direction at once: the smaller eigenvalue of the structure tensor. Leaves are grainy all round, the rim of a shadow or a
  // roof changes only across itself and gives nothing
  function koernung(L, w, h, s) {
    const n = w * h,
      xx = new Float32Array(n),
      yy = new Float32Array(n),
      xy = new Float32Array(n);
    for (let j = 0, i = 0; j < h; j++)
      for (let x = 0; x < w; x++, i++) {
        const a = (L[x < w - 1 ? i + 1 : i] - L[x ? i - 1 : i]) / 2,
          b = (L[j < h - 1 ? i + w : i] - L[j ? i - w : i]) / 2;
        xx[i] = a * a;
        yy[i] = b * b;
        xy[i] = a * b;
      }
    const A = weich(xx, w, h, s),
      B = weich(yy, w, h, s),
      C = weich(xy, w, h, s);
    for (let i = 0; i < n; i++) {
      const t = (A[i] + B[i]) / 2,
        d = Math.sqrt(((A[i] - B[i]) / 2) ** 2 + C[i] * C[i]);
      A[i] = Math.sqrt(Math.max(0, t - d));
    }
    return A;
  }
  // what air and camera did to the colours, to be taken back: haze lifts the shadows (each channel's darkest two per thousand should be nearly black), and exposure is told by the
  // photo's own sunlit green. The states' photos differ in both by far more than leaves differ from lawn.
  // haze … teil: that share, at most so much, what is left of it, at most this part of the median · gruen, hier: what counts as sunlit green · d0, d1: between them light turns dark
  let FARBE = { haze: 0.002, hoechst: 75, rest: 10, teil: 0.6, gruen: 0.03, hier: 0.5, d0: 0.35, d1: 0.65 };
  function ausgleich(data) {
    const D = data.data,
      n = D.length / 4,
      st = 4 * (2 * Math.floor(n / 160000) + 1), // (every pixel, every third, …)
      H = [0, 1, 2].map(() => new Uint32Array(256)),
      q = (h, t, ab = 0) => {
        let s = 0,
          sum = 0;
        for (let i = ab; i < h.length; i++) sum += h[i];
        for (let i = ab; i < h.length; i++) if ((s += h[i]) >= t * sum) return i;
        return h.length - 1;
      };
    for (let i = 0; i < D.length; i += st) (H[0][D[i]]++, H[1][D[i + 1]]++, H[2][D[i + 2]]++);
    const d = H.map(h => Math.max(0, Math.min(q(h, FARBE.haze), FARBE.hoechst, FARBE.teil * q(h, 0.5)) - FARBE.rest)),
      A = new Uint32Array(256),
      V = new Uint32Array(256);
    for (let i = 0; i < D.length; i += st) {
      const r = Math.max(0, D[i] - d[0]),
        g = Math.max(0, D[i + 1] - d[1]),
        b = Math.max(0, D[i + 2] - d[2]);
      A[(0.299 * r + 0.587 * g + 0.114 * b) | 0]++;
    }
    const mitte = q(A, 0.5);
    let gruene = 0;
    for (let i = 0; i < D.length; i += st) {
      const r = Math.max(0, D[i] - d[0]),
        g = Math.max(0, D[i + 1] - d[1]),
        b = Math.max(0, D[i + 2] - d[2]),
        l = 0.299 * r + 0.587 * g + 0.114 * b;
      if ((2 * g - r - b) / (r + g + b + 24) > FARBE.gruen && l > FARBE.hier * mitte) (V[l | 0]++, gruene++);
    }
    // (hardly any green: a square. Leaves are about half as bright as its gravel)
    const teil = Math.min(1, (gruene * st) / (4 * n) / 0.06),
      hell = teil * (gruene ? q(V, 0.5) : 0) + (1 - teil) * 0.6 * mitte;
    return { d, f: 90 / Math.max(20, hell), gruene: (gruene * st) / (4 * n) };
  }
  function* felderStueck(bild, o = {}) {
    const { width: w, height: h, data: D } = bild.data,
      m = bild.mProPx,
      n = w * h,
      A = o.farbe || ausgleich(bild.data),
      f = A.f,
      [dr, dg, db] = A.d,
      L = new Float32Array(n),
      r = new Float32Array(n),
      g = new Float32Array(n),
      b = new Float32Array(n);
    for (let i = 0, k = 0; i < n; i++, k += 4) {
      r[i] = Math.max(0, D[k] - dr) * f;
      g[i] = Math.max(0, D[k + 1] - dg) * f;
      b[i] = Math.max(0, D[k + 2] - db) * f;
      L[i] = 0.299 * r[i] + 0.587 * g[i] + 0.114 * b[i];
    }
    yield;
    const R = weich(r, w, h, 0.3 / m),
      G = weich(g, w, h, 0.3 / m);
    yield;
    const B = weich(b, w, h, 0.3 / m),
      gruen = new Float32Array(n),
      blau = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = R[i] + G[i] + B[i] + 24;
      gruen[i] = (2 * G[i] - R[i] - B[i]) / s;
      blau[i] = (B[i] - R[i]) / s;
    }
    // near infrared, where a state has it: what is dark in it is no plant (green roofs, painted benches, water), what is bright in it is one, red leaves too. Lawn and leaves look
    // the same in it, so it does not take the place of the green
    let tot = null,
      echt = null;
    if (o.infrarot && o.infrarot.width === w && o.infrarot.height === h) {
      const C = o.infrarot.data;
      for (let i = 0; i < n; i++) {
        r[i] = C[i * 4];
        g[i] = C[i * 4 + 1];
      }
      const N = weich(r, w, h, 0.3 / m),
        E = weich(g, w, h, 0.3 / m);
      echt = weich(gruen, w, h, 1.2 / m); // (the green of the photo itself round about: how bare the trees are, infrared does not tell)
      tot = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const v = (N[i] - E[i]) / (N[i] + E[i] + 16),
          hier = stufe(20, 45, L[i]);
        tot[i] = hier * (1 - stufe(0, 0.12, v));
        gruen[i] = Math.max(gruen[i], hier * Math.min(0.08, 0.3 * (v - 0.15)));
      }
    }
    yield;
    const ref = 90,
      M = weich(L, w, h, 0.8 / m),
      hell = weich(L, w, h, 0.3 / m);
    yield;
    const rauh = koernung(L, w, h, 0.55 / m),
      dunkel = new Float32Array(n),
      T = new Float32Array(n);
    yield;
    for (let i = 0; i < n; i++) {
      rauh[i] /= M[i] + 12;
      dunkel[i] = 1 - stufe(FARBE.d0 * ref, FARBE.d1 * ref, hell[i]);
      T[i] = stufe(0.0, 0.1, gruen[i]) * stufe(0.03, 0.09, rauh[i]) * (1 - 0.8 * dunkel[i]);
    }
    const F = { w, h, m, x0: bild.x0, y0: bild.y0, L, hell, gruen, blau, rauh, dunkel, T, ref, farbe: A };
    F.dach = daecher(F, o.haeuser || []);
    if (tot) ((F.tot = tot), (F.echt = echt));
    return F;
  }
  // the roofs of the known houses, 1 inside, 0 a good half metre outside (eaves)
  function daecher(F, haeuser) {
    const D = new Float32Array(F.w * F.h),
      U = 0.8;
    for (const q of haeuser) {
      const P = q.grundriss || q;
      if (!Array.isArray(P) || P.length < 3) continue;
      const K = GBFORM.kasten(P),
        i0 = Math.max(0, Math.floor((K[0] - U - F.x0) / F.m)),
        i1 = Math.min(F.w - 1, Math.ceil((K[1] + U - F.x0) / F.m)),
        j0 = Math.max(0, Math.floor((F.y0 - K[3] - U) / F.m)),
        j1 = Math.min(F.h - 1, Math.ceil((F.y0 - K[2] + U) / F.m));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = F.x0 + (i + 0.5) * F.m,
            y = F.y0 - (j + 0.5) * F.m;
          let v = 1;
          if (!GBFORM.drin(P, x, y)) {
            let d = 9;
            for (let a = P.length - 1, b = 0; b < P.length; a = b++) d = Math.min(d, HECKEN.abst(P[a], P[b], x, y));
            v = clamp((U - d) / 0.4, 0, 1);
          }
          const k = j * F.w + i;
          if (v > D[k]) D[k] = v;
        }
    }
    return D;
  }

  // ---------------- what speaks for leaves that stand up ----------------
  // twelve marks of a place itself, six of the side the shadows fall to
  const MERKMALE = ['gruen', 'gruen weit', 'rauh', 'rauh weit', 'hell', 'hell weit', 'dunkel', 'dunkel dahinter 1', 'dunkel dahinter 2', 'dunkel dahinter 4', 'dunkel davor 2', 'Schattenseite dunkler', 'blau', 'laub', 'laub weit', 'laub dunkler', 'laub Schatten', 'blau weit']; // prettier-ignore
  const ORT = [0, 1, 2, 3, 4, 5, 6, 12, 13, 14, 15, 17],
    RICHTUNG = [7, 8, 9, 10, 11, 16];
  // the weights of those marks (the last one: a constant), fitted to 33 hand-marked patches from nine states, most of them public parks, and to the invented gardens
  let GEWICHT = [1.017, -0.974, -0.754, 2.482, -1.147, -2.462, 0.379, -0.156, -0.658, 0.875, -1.729, 1.146, 0.03, 0.763, 2.389, -5.279, 1.982, -1.174, 0.084]; // prettier-ignore
  // the marks of a place (once for a photo); M: also as fields of their own, for fitting
  function* vomOrtStueck(F, M) {
    if (F.z && !M) return;
    const { w, h, m } = F,
      n = w * h,
      gw = weich(F.gruen, w, h, 1.2 / m),
      rw = weich(F.rauh, w, h, 1.2 / m);
    yield;
    const hw = weich(F.hell, w, h, 1.2 / m),
      bw = weich(F.blau, w, h, 1.5 / m),
      v = new Float32Array(ORT.length),
      z = new Float32Array(n);
    yield;
    F.dw = weich(F.dunkel, w, h, 0.5 / m);
    F.h1 = weich(F.hell, w, h, 0.5 / m);
    F.gr = new Float32Array(n);
    yield;
    for (let i = 0; i < n; i++) {
      const gr = stufe(0, 0.09, F.gruen[i] + (F.dunkel[i] > 0.5 ? 0.02 : 0));
      F.gr[i] = gr;
      v[0] = clamp(F.gruen[i] * 10, -1.5, 3);
      v[1] = clamp(gw[i] * 10, -1.5, 3);
      v[2] = Math.min(F.rauh[i] * 15, 3);
      v[3] = Math.min(rw[i] * 15, 3);
      v[4] = Math.min(F.hell[i] / F.ref, 2);
      v[5] = Math.min(hw[i] / F.ref, 2);
      v[6] = F.dunkel[i];
      v[7] = F.blau[i] * 10;
      v[8] = gr * stufe(0.02, 0.09, F.rauh[i]);
      v[9] = stufe(0, 0.09, gw[i]) * stufe(0.02, 0.09, rw[i]);
      v[10] = gr * clamp(1 - F.hell[i] / F.ref, -0.3, 0.6);
      v[11] = bw[i] * 10;
      let s = GEWICHT[MERKMALE.length];
      for (let q = 0; q < ORT.length; q++) s += GEWICHT[ORT[q]] * v[q];
      z[i] = s;
      if (M) for (let q = 0; q < ORT.length; q++) M[ORT[q]][i] = v[q];
    }
    F.z = z;
    F.gw = gw;
    F.rw = rw;
  }
  // how likely every pixel is leaves that stand up, if the shadows fall towards az
  function laub(F, az, M) {
    vomOrt(F, M);
    const { w, h, m, dw, h1, z, gr } = F,
      e = Math.sin(az) / m,
      s = -Math.cos(az) / m,
      G = RICHTUNG.map(q => GEWICHT[q]),
      T = new Float32Array(w * h),
      [D1, D2, D4, V2] = [1, 2, 4, -2].map(d => versetzt(dw, w, h, e * d, s * d)), // dark 1, 2, 4 m behind, 2 m before
      [H0, H1] = [-0.8, 0.8].map(d => versetzt(h1, w, h, e * d, s * d));
    for (let i = 0; i < T.length; i++) {
      const v4 = clamp((H0[i] - H1[i]) / F.ref, -1, 1),
        v5 = gr[i] * D2[i],
        y = z[i] + G[0] * D1[i] + G[1] * D2[i] + G[2] * D4[i] + G[3] * V2[i] + G[4] * v4 + G[5] * v5;
      T[i] = (1 - 0.85 * (F.tot && F.tot[i] > F.dach[i] ? F.tot[i] : F.dach[i])) / (1 + Math.exp(-y)); // (a house is no tree)
      if (M) [D1[i], D2[i], D4[i], V2[i], v4, v5].forEach((v, q) => (M[RICHTUNG[q]][i] = v));
    }
    return T;
  }
  function merkmale(F, az) {
    const M = MERKMALE.map(() => new Float32Array(F.w * F.h));
    laub(F, az, M);
    return M;
  }
  // What the net that knows the ground calls a tree (auge.js baeume: P, in cells of half a metre), and what the marks above say of a pixel, both together, each so much. Trees in leaf: half and
  // half. Bare ones have none of the marks, the net knows them all the same: it alone. Which of the two it is, is decided at every place by its green (GRUEN): most states fly in spring, and
  // an oak without leaves stands beside a spruce and a birch in its first green. Beyond the net's map the marks count.
  // g: how much everything a round thing looks like there (RUND, then NETZRUND) speaks for a crown. Learnt on 168 trees counted by hand, most of them in leaf, on 2260 in Saxony that the
  // laser saw and the photo mostly shows bare, and on 2514 of Berlin's register of trees in parks and schoolyards, all bare (docs/planer/baeume.md)
  const MITNETZ = {
      laub: { marken: 0.7, netz: 0.7, g: [-0.689, -8.47, 3.493, -0.038, -0.5, 2.015, -2.151, -0.298, 1.6, -0.055, 12.001, 0.705, 0.299, -0.137, 0.15, 9.314, -0.426, 3.461, 1.263, -5.414] }, // prettier-ignore
      kahl: { marken: 0, netz: 1, g: [0.033, -1.869, -4.015, 0.144, 2.065, 2.5, -3.2, -1.916, 1.293, 1.879, 2.253, -0.293, 0.46, 0.147, -1.507, 3.788, 0.449, -2.618, 0.355, -3.452] }, // prettier-ignore
    },
    KAHL = 0.067, // the net's trees in the sun of the photo less green than this, in the middle (auge.js): most are bare. Told apart in forty public places in nine states
    NENNE = 0.15, // what is less likely is no find, not even an uncertain one: it waits for a click (gemeint)
    NETZRUND = ['Baum innen', 'Baum innen gegen außen', 'Umriss Baum', 'Dach innen', 'Rasen innen'];
  let GRUEN = [0.04, 0.08]; // how green it is round about: below the first the trees there are bare, above the second in leaf
  const kahlBei = g => clamp((GRUEN[1] - g) / (GRUEN[1] - GRUEN[0]), 0, 1), // 0 … 1
    ringsum = F => F.echt || F.gw;
  function* mitBaumStueck(F, T, B) {
    const Q = ringsum(F),
      ln = v => Math.log((v + 0.01) / (1.01 - v)),
      { b, h, m, x0, y0, P } = B,
      { laub: A, kahl: W } = MITNETZ;
    for (let j = 0, i = 0; j < F.h; j++) {
      if (j % 250 === 249) yield;
      const v = (y0 - F.y0 + (j + 0.5) * F.m) / m - 0.5;
      for (let l = 0; l < F.w; l++, i++) {
        const u = (F.x0 + (l + 0.5) * F.m - x0) / m - 0.5;
        if (u < 0 || v < 0 || u > b - 1 || v > h - 1) continue;
        const k = kahlBei(Q[i]),
          marken = A.marken + k * (W.marken - A.marken),
          netz = A.netz + k * (W.netz - A.netz);
        T[i] = (1 - 0.85 * F.dach[i]) / (1 + Math.exp(-marken * ln(T[i]) - netz * ln(wert(P, b, h, u, v))));
      }
    }
  }
  // … where a candidate c stands (metres from the photo's corner)
  function kahlDa(F, c) {
    const Q = ringsum(F);
    let s = 0;
    for (const t of INNEN) for (let k = 0; k < 24; k += 2) s += kahlBei(wert(Q, F.w, F.h, (c.x + STRAHL[k][0] * c.r * t) / F.m - 0.5, (c.y + STRAHL[k][1] * c.r * t) / F.m - 0.5)); // prettier-ignore
    return s / 36;
  }
  // … and what the net's map shows there
  function netzrund(F, B, c) {
    const u = (F.x0 + c.x - B.x0) / B.m - 0.5,
      v = (B.y0 - F.y0 + c.y) / B.m - 0.5,
      r = c.r / B.m,
      an = (Q, k, t) => wert(Q, B.b, B.h, u + STRAHL[k][0] * r * t, v + STRAHL[k][1] * r * t),
      scheibe = (Q, W) => {
        let s = 0,
          n = 0;
        for (const t of W) for (let k = 0; k < 24; k += 2) ((s += an(Q, k, t) * (t + 0.05)), (n += t + 0.05));
        return s / n;
      },
      innen = scheibe(B.P, INNEN);
    let rand = 0;
    for (let k = 0; k < 24; k += 2) if (an(B.P, k, 0.7) - an(B.P, k, 1.3) > 0.2) rand++;
    return [innen, innen - scheibe(B.P, AUSSEN), rand / 12, scheibe(B.dach, INNEN), scheibe(B.rasen, INNEN)];
  }
  const INNEN = [0, 0.4, 0.8],
    AUSSEN = [1.15, 1.32, 1.5];

  // ---------------- where the shadows fall ----------------
  // the direction (radians, 0 north, clockwise), told by the crowns: on which side of each it is dark (close by and a little further), and whether it is brighter on the other, all
  // round in 24 directions, at 40 cm, in 110 m around the plot. Crowns are looked for as if the shadows fell a little west and a little east of north (photos are flown around
  // noon), then once more with the clearer answer of the two. On 37 photos (12 of them invented) 9° off on average, about what an eye can tell
  const RI = { nah: 1, fern: 0.6, innen: 2, nord: 0.05 };
  function* schattenStueck(F, mitte) {
    const G = klein(F, F.m < 0.3 ? 1 : 0, mitte || [F.x0 + (F.w * F.m) / 2, F.y0 - (F.h * F.m) / 2], 110),
      { w, h, m } = G,
      N = 24,
      S = weich(G.dunkel.map((v, i) => v * (1 - G.dach[i])), w, h, 0.5 / m), // prettier-ignore
      L = weich(G.hell, w, h, 0.5 / m);
    const blick = function* (az) {
      const A = new Float32Array(N), // dark close by, further off, brighter on that side
        B = new Float32Array(N),
        C = new Float32Array(N);
      let g = 1e-6;
      const T = laub(G, az);
      yield;
      for (const c of yield* rundeStueck(G, T, az, 0.9)) {
        const v = c.s * Math.sqrt(c.r);
        g += v;
        for (let t = 0; t < N; t++) {
          const e = Math.sin((t * 2 * Math.PI) / N) * c.r,
            s = -Math.cos((t * 2 * Math.PI) / N) * c.r,
            an = (D, k) => wert(D, w, h, (c.x + e * k) / m - 0.5, (c.y + s * k) / m - 0.5);
          A[t] += (v * (an(S, 1.3) + an(S, 1.6))) / 2;
          B[t] += v * an(S, 2.2);
          C[t] += v * clamp((an(L, -0.55) - an(L, 0)) / F.ref, -0.6, 0.6);
        }
      }
      const V = Array.from(A, (_, t) => {
          const u = (t + N / 2) % N,
            z = t > N / 2 ? t - N : t;
          return (RI.nah * (A[t] - A[u] / 2) + RI.fern * (B[t] - B[u] / 2) + RI.innen * (C[t] - C[u])) / g - RI.nord * ((z * 15) / 90) ** 2; // prettier-ignore
        }),
        v = Math.max(...V),
        i = V.indexOf(v),
        l = V[(i + N - 1) % N],
        r = V[(i + 1) % N];
      // (between the 24: the top of the parabola through three of them)
      return { v, grad: 15 * ((i > N / 2 ? i - N : i) + clamp((r - l) / (2 * (2 * v - l - r) || 1), -0.5, 0.5)) };
    };
    yield;
    const a = yield* blick(-20 * GRAD),
      b = yield* blick(20 * GRAD),
      { grad } = yield* blick((a.v >= b.v ? a : b).grad * GRAD);
    return { az: grad * GRAD, grad };
  }
  // the same fields with half (a quarter …) as many pixels each way, of a square around a place
  function klein(F, mal, mitte, breit) {
    const i0 = clamp(Math.round((mitte[0] - breit / 2 - F.x0) / F.m), 0, F.w - 8),
      j0 = clamp(Math.round((F.y0 - mitte[1] - breit / 2) / F.m), 0, F.h - 8),
      w = Math.min(F.w - i0, Math.round(breit / F.m)),
      h = Math.min(F.h - j0, Math.round(breit / F.m)),
      G = { m: F.m * 2 ** mal, ref: F.ref };
    for (const k of ['gruen', 'blau', 'rauh', 'hell', 'dunkel', 'dach', 'T', 'tot']) {
      if (!F[k]) continue;
      const a = new Float32Array(w * h);
      for (let j = 0; j < h; j++) a.set(F[k].subarray((j0 + j) * F.w + i0, (j0 + j) * F.w + i0 + w), j * w);
      let q = { a, w, h };
      for (let i = 0; i < mal; i++) q = halb(q.a, q.w, q.h);
      G[k] = q.a;
      G.w = q.w;
      G.h = q.h;
    }
    return G;
  }

  // ---------------- round things, from small to large ----------------
  // for every size: where do leaves fill a disc and end around it, does it bulge brighter than its surroundings, does the dark lie behind it. The places where that is locally
  // strongest are the candidates; what they look like in numbers (RUND) decides how sure one can be
  const RADIEN = [0.55, 0.72, 0.95, 1.25, 1.65, 2.15, 2.8, 3.7, 4.8, 6.3, 8.2],
    RUND = ['Laub innen', 'Laub innen gegen außen', 'Kuppe', 'Schatten dahinter', 'Schatten davor', 'Wölbung', 'dunkel innen', 'rauh innen', 'Umriss Laub', 'Umriss Licht', 'Umriss schwächste Seiten', 'Größe', 'Größe²', 'außen Laub']; // prettier-ignore
  function* kandidatenStueck(F, T, az, ab = 0) {
    const e = Math.sin(az),
      nn = -Math.cos(az), // (rows run south)
      aus = [];
    let P = { w: F.w, h: F.h, m: F.m, T, S: F.dunkel, L: F.hell, R: F.rauh };
    for (const r of RADIEN) {
      if (r < ab) continue;
      while (r / P.m > 9) {
        const [t, d, l, q] = [P.T, P.S, P.L, P.R].map(a => halb(a, P.w, P.h));
        P = { w: t.w, h: t.h, m: P.m * 2, T: t.a, S: d.a, L: l.a, R: q.a };
      }
      const { w, h, m } = P,
        q = r / m,
        viel = w * h > 5e4, // (then the page gets its turn more often)
        Ti = weich(P.T, w, h, 0.45 * q),
        To = weich(P.T, w, h, 1.0 * q);
      if (viel) yield;
      const Li = weich(P.L, w, h, 0.45 * q),
        Lo = weich(P.L, w, h, 1.0 * q);
      if (viel) yield;
      const Sw = weich(P.S, w, h, 0.35 * q),
        Tk = weich(P.T, w, h, Math.max(0.3, 0.15 * q)),
        Lk = weich(P.L, w, h, Math.max(0.3, 0.15 * q));
      if (viel) yield;
      const K = new Float32Array(w * h),
        ds = 1.35 * q,
        Sb = versetzt(Sw, w, h, e * ds, nn * ds),
        rand = Math.max(1, Math.round(0.35 * q));
      for (let j = 1; j < h - 1; j++)
        for (let i = 1; i < w - 1; i++) {
          const k = j * w + i;
          if (Ti[k] < 0.22) continue;
          K[k] = Ti[k] + 1.5 * (Ti[k] - To[k]) + (0.6 * (Li[k] - Lo[k])) / (Lo[k] + 15) + 0.25 * Sb[k]; // prettier-ignore
        }
      for (let j = rand; j < h - rand; j++)
        for (let i = rand; i < w - rand; i++) {
          const k = j * w + i,
            v = K[k];
          if (v < 0.3) continue;
          if (v < K[k - 1] || v < K[k + 1] || v < K[k - w] || v < K[k + w] || v < K[k - w - 1] || v < K[k - w + 1] || v < K[k + w - 1] || v < K[k + w + 1]) continue; // prettier-ignore
          const f = new Float32Array(RUND.length);
          f[0] = Ti[k];
          f[1] = Ti[k] - To[k];
          f[2] = clamp((Li[k] - Lo[k]) / (Lo[k] + 15), -0.5, 0.8);
          f[3] = wert(Sw, w, h, i + e * ds, j + nn * ds);
          f[4] = wert(Sw, w, h, i - e * ds, j - nn * ds);
          f[5] = clamp((wert(Li, w, h, i - e * 0.5 * q, j - nn * 0.5 * q) - wert(Li, w, h, i + e * 0.5 * q, j + nn * 0.5 * q)) / (Li[k] + 15), -0.6, 1); // prettier-ignore
          f[6] = Sw[k];
          f[7] = Math.min(1, wert(P.R, w, h, i, j) * 6);
          // the rim, in sixteen directions: do the leaves end there, does the light change
          let a = 0,
            b = 0;
          const D = [];
          for (let t = 0; t < 16; t++) {
            const c = Math.cos((t * Math.PI) / 8) * q,
              d = Math.sin((t * Math.PI) / 8) * q,
              x = wert(Tk, w, h, i + 0.75 * c, j + 0.75 * d) - wert(Tk, w, h, i + 1.3 * c, j + 1.3 * d),
              y =
                (wert(Lk, w, h, i + 0.75 * c, j + 0.75 * d) - wert(Lk, w, h, i + 1.3 * c, j + 1.3 * d)) / (Lo[k] + 15);
            D.push(Math.max(x, 0.8 * Math.abs(y)));
            if (x > 0.2) a++;
            if (Math.abs(y) > 0.2) b++;
          }
          D.sort((x, y) => x - y);
          f[8] = a / 16;
          f[9] = b / 16;
          f[10] = clamp((D[2] + D[3] + D[4] + D[5]) / 4, -0.2, 0.6);
          f[11] = Math.log2(r);
          f[12] = f[11] * f[11];
          f[13] = To[k];
          aus.push({ x: (i + 0.5) * m, y: (j + 0.5) * m, r, k: v, f });
        }
      yield;
    }
    return aus;
  }
  let RUNDGEWICHT = [3.474, 1.921, -0.286, 1.157, 0.786, 0.651, -1.672, -2.719, 3.618, 2.259, 2.399, 1.885, -0.085, 1.554, -10.763]; // prettier-ignore
  // B, g: the net's map and the weights that go with it
  // (alle: gets every candidate, the likeliest first, also those that better ones cover)
  function* rundeStueck(F, T, az, ab, B, alle) {
    const aus = yield* kandidatenStueck(F, T, az, ab),
      summe = (G, f) => f.reduce((z, v, q) => z + G[q] * v, G[f.length]);
    let wann = 0;
    for (const c of aus) {
      let z;
      if (B) {
        const f = [...c.f, ...netzrund(F, B, c)],
          k = kahlDa(F, c);
        z = (1 - k) * summe(MITNETZ.laub.g, f) + k * summe(MITNETZ.kahl.g, f);
        if (!(++wann % 300)) yield;
      } else z = summe(RUNDGEWICHT, c.f);
      c.s = 1 / (1 + Math.exp(-z));
    }
    // the best first, whatever it covers goes
    aus.sort((a, b) => b.s - a.s);
    if (alle) for (const { x, y, r, s } of aus) if (s >= KAUM) alle.push({ x, y, r, s });
    const da = [];
    for (const c of aus) {
      if (c.s < (B ? NENNE : 0.08)) break;
      let gut = true;
      for (const q of da) {
        const d = Math.hypot(q.x - c.x, q.y - c.y);
        if (d < 0.8 * Math.max(q.r, c.r) + 0.25 * Math.min(q.r, c.r)) {
          gut = false;
          break;
        }
      }
      if (gut) da.push(c);
    }
    return da;
  }

  // the rim of a crown, looked for from its middle in 24 directions: where the leaves end and where the light changes, and the circle that fits best. (The sizes above are steps of
  // a third, and what speaks for leaves is smeared half a metre outwards)
  const STRAHL = Array.from({ length: 24 }, (_, i) => [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)]);
  let RAND = { laub: 0.3, licht: 1.5, gruen: 0.6, ab: 0.5, breit: 0.14, halt: 0.6 };
  function anpassen(F, V, c) {
    let { x, y } = c;
    const r0 = Math.max(0.45, c.r - RAND.ab * Math.min(1, c.r / 1.5)),
      x0 = x,
      y0 = y,
      N = 30,
      v = new Float32Array(N + 1),
      l = new Float32Array(N + 1),
      g = new Float32Array(N + 1);
    let r = r0;
    for (let mal = 0; mal < 3; mal++) {
      // weighted least squares for rho = r + dx cos + dy sin, held a little where it was
      const A = [
          [RAND.halt, 0, 0, RAND.halt * r0],
          [0, 2 * RAND.halt, 0, 0],
          [0, 0, 2 * RAND.halt, 0],
        ],
        q = (1.8 * r) / N;
      for (const [cx, cy] of STRAHL) {
        for (let k = 0; k <= N; k++) {
          const u = (x + cx * k * q) / F.m - 0.5,
            w = (y + cy * k * q) / F.m - 0.5;
          v[k] = wert(V, F.w, F.h, u, w);
          l[k] = wert(F.hell, F.w, F.h, u, w) / F.ref;
          if (RAND.gruen) g[k] = wert(F.gruen, F.w, F.h, u, w) * 10;
        }
        const spr = (a, k) => (a[k - 3] + a[k - 2] + a[k - 1] - a[k + 1] - a[k + 2] - a[k + 3]) / 3;
        let best = 0,
          wo = 0;
        for (let k = 8; k <= N - 3; k++) {
          const t = (k * 1.8) / N,
            z = (RAND.laub * spr(v, k) + RAND.licht * Math.abs(spr(l, k)) + RAND.gruen * Math.abs(spr(g, k))) * Math.exp(-((t - 1) ** 2) / RAND.breit); // prettier-ignore
          if (z > best) ((best = z), (wo = k * q));
        }
        if (best < 0.06) continue;
        const z = [1, cx, cy];
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) A[i][j] += best * z[i] * z[j];
          A[i][3] += best * z[i] * wo;
        }
      }
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          if (j !== i) {
            const f = A[j][i] / A[i][i];
            for (let k = i; k < 4; k++) A[j][k] -= f * A[i][k];
          }
      r = clamp(A[0][3] / A[0][0], 0.6 * r0, 1.4 * r0);
      x += A[1][3] / A[1][1];
      y += A[2][3] / A[2][2];
      const d = Math.hypot(x - x0, y - y0);
      if (d > 0.45 * r0) {
        x = x0 + ((x - x0) * 0.45 * r0) / d;
        y = y0 + ((y - y0) * 0.45 * r0) / d;
      }
    }
    return { ...c, x, y, r };
  }

  // ---------------- a photo without leaves ----------------
  // Some states fly in March, when the trees are bare. Then the grainy places of a photo (twigs) are brown, or at least much less green than its own lawn. The month decides when it
  // is known: November to March bare, May to October not
  function kahl(F, monat) {
    if (!F.z) vomOrt(F);
    const G = [],
      B = [],
      W = [];
    let n = 0;
    for (let i = 0; i < F.rw.length; i += 7) {
      if (F.dach[i] > 0.3) continue;
      n++;
      if (F.rw[i] > 0.06 && F.h1[i] < 1.45 * F.ref) (G.push(F.gw[i]), B.push(F.blau[i]));
      else if (F.rw[i] < 0.03 && F.h1[i] > 0.45 * F.ref && F.gw[i] > 0.03) W.push(F.gw[i]);
    }
    const g = anteil(G, 0.75),
      b = anteil(B, 0.5),
      w = W.length > 0.02 * n ? anteil(W, 0.5) : 0,
      teil = G.length / (n || 1),
      sieht = teil > 0.08 && b < -0.02 && (g < 0.055 || g < 0.4 * w);
    return { kahl: monat ? monat > 10 || monat < 4 || (monat === 4 && sieht) : sieht, g, b, w, teil };
  }
  // what is green and darker than the lawn on such a photo is an evergreen
  function immergruen(F, x, y, r) {
    let g = 0,
      l = 0;
    for (const [c, d] of STRAHL)
      for (const t of [0.25, 0.55]) {
        const u = (x + c * r * t) / F.m - 0.5,
          v = (y + d * r * t) / F.m - 0.5;
        g += wert(F.gruen, F.w, F.h, u, v) / 48;
        l += wert(F.hell, F.w, F.h, u, v) / 48;
      }
    return g > 0.045 && l < 0.85 * F.ref;
  }

  // ---------------- the hedges, in metres from the photo's north-west corner ----------------
  const beide = (L, ...o) =>
    [L.filter(h => h.s >= 0.5), L.filter(h => h.s < 0.5)].flatMap(H => HECKEN.verbinde(H, ...o)); // (sure ones are not joined to others)
  // those of the net's map. Along the border every side has its own
  function* ausNetz(K, bild, { grenze, haeuser = [] }) {
    const L = yield* HECKENSPUR.sucheStueck(HECKENSPUR.ohne(K, haeuser), { haeuser }),
      M = (grenze ? HECKENSPUR.anGrenze(L, grenze) : L).filter(h => h.s >= 0.2),
      Z = HECKENSPUR.ecken(
        [
          ...beide(
            M.filter(h => h.grenze),
            2.2,
            0.42
          ),
          ...beide(M.filter(h => !h.grenze)),
        ],
        K
      );
    return Z.map(h => ({ ...h, p: h.p.map(([x, y]) => [x - bild.x0, bild.y0 - y]) }));
  }
  // those that stand out by their looks
  function ausBild(F, T, az, kronen, grenze) {
    const H = HECKEN.suche(F, T, az, { kronen }).filter(h => h.s >= 0.2);
    // a hedge along the border is what one expects there
    if (grenze)
      for (const h of H) {
        let nah = 0;
        for (let k = 0; k < 8; k++) {
          const x = F.x0 + h.a[0] + ((h.b[0] - h.a[0]) * (k + 0.5)) / 8,
            y = F.y0 - h.a[1] - ((h.b[1] - h.a[1]) * (k + 0.5)) / 8;
          if (grenze.some((q, i) => HECKEN.abst(grenze[i ? i - 1 : grenze.length - 1], q, x, y) < 1.8)) nah++;
        }
        if (nah > 5) h.s = 1 / (1 + ((1 - h.s) / h.s) * Math.exp(-0.8));
      }
    return beide(H);
  }

  const hoehe = r => r2(2.4 * r + 1), // (a guess: garden trees are a little higher than wide)
    MERK = new WeakMap(); // photo → what finde() computed, for krone()
  function* findeStueck(bild, o = {}) {
    const F = yield* felderStueck(bild, o);
    yield;
    const az =
      o.schatten !== undefined ? o.schatten * GRAD : (yield* schattenStueck(F, o.grenze && GBFORM.mitte(o.grenze))).az;
    yield;
    yield* vomOrtStueck(F);
    yield;
    const T = laub(F, az);
    yield;
    const B = o.baum,
      winter = B && B.gruen !== null ? B.gruen < KAHL : kahl(F, o.monat).kahl;
    if (B) (yield* mitBaumStueck(F, T, B), yield);
    const alle = B && [],
      R = yield* rundeStueck(F, T, az, 0, B, alle);
    let K = R.map(c => anpassen(F, T, c));
    yield;
    const Z = o.hecken ? yield* ausNetz(o.hecken, bild, o) : ausBild(F, T, az, K, o.grenze);
    yield;
    const inHecke = c => Z.some(h => h.s >= 0.4 && c.r < h.breite + 0.9 && h.p.some((q, i) => i && HECKEN.abst(h.p[i - 1], q, c.x, c.y) < h.breite / 2 + 0.75)); // prettier-ignore
    K = K.filter(c => !inHecke(c));
    // what is not sure and lies in a crown is that crown's edge
    const imBaum = h => h.s < 0.5 && h.p.length === 2 && [0.1, 0.3, 0.5, 0.7, 0.9].filter(t => K.some(c => c.s >= 0.5 && c.r > 1.5 && Math.hypot(h.p[0][0] + (h.p[1][0] - h.p[0][0]) * t - c.x, h.p[0][1] + (h.p[1][1] - h.p[0][1]) * t - c.y) < c.r)).length > 3; // prettier-ignore
    if (o.hecken) for (let i = Z.length; i--;) if (imBaum(Z[i])) Z.splice(i, 1); // prettier-ignore
    if (winter && !B) {
      // sure is only what is green there now
      for (const c of K) if (!immergruen(F, c.x, c.y, c.r)) c.s = Math.min(c.s, 0.4);
      for (const h of o.hecken ? [] : Z) {
        const [a, b] = h.p,
          n = [0.15, 0.3, 0.5, 0.7, 0.85].filter(t => immergruen(F, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h.breite / 2)).length; // prettier-ignore
        if (n < 4) h.s = Math.min(h.s, 0.4);
      }
    }
    MERK.set(bild.data, { F, T, K, alle });
    const aus = [];
    if (winter) aus.kahl = true;
    for (const c of K) {
      const x = bild.x0 + c.x,
        y = bild.y0 - c.y;
      aus.push({
        typ: c.r < 1.2 ? 'strauch' : 'baum',
        x: r2(x),
        y: r2(y),
        krone: r2(2 * c.r),
        hoehe: hoehe(c.r),
        sicher: r2(clamp(c.s, 0.05, 0.95)),
        quelle: 'luftbild',
      });
    }
    for (const h of Z)
      aus.push({
        typ: 'hecke',
        linie: h.p.map(p => [r2(bild.x0 + p[0]), r2(bild.y0 - p[1])]),
        breite: r2(h.breite),
        hoehe: 1.8,
        sicher: r2(clamp(h.s, 0.05, 0.95)),
        quelle: 'luftbild',
      });
    return aus;
  }
  // all at once, or a step at a time: then the page has its turn between them, and whoever drags the photo about meanwhile feels nothing of it
  const amStueck = g => {
      let q = g.next();
      while (!q.done) q = g.next();
      return q.value;
    },
    luft = () =>
      new Promise(ok => {
        const { port1, port2 } = new MessageChannel(); // (a timer would wait a second in a tab nobody looks at)
        port1.onmessage = () => (port1.close(), ok());
        port2.postMessage(0);
      }),
    felder = (...a) => amStueck(felderStueck(...a)),
    vomOrt = (...a) => amStueck(vomOrtStueck(...a)),
    schatten = (...a) => amStueck(schattenStueck(...a)),
    kandidaten = (...a) => amStueck(kandidatenStueck(...a)),
    runde = (...a) => amStueck(rundeStueck(...a)),
    mitBaum = (...a) => amStueck(mitBaumStueck(...a)),
    finde = (bild, o) => amStueck(findeStueck(bild, o));
  async function nebenbei(bild, o) {
    const g = findeStueck(bild, o);
    for (let q = g.next(); ; q = g.next()) {
      if (q.done) return q.value;
      await luft();
    }
  }
  // ---------------- the crown under a click ----------------
  // how much a place looks like leaves or twigs that stand up, 0 … 1 (half a metre round about; 0 before the search has looked at the photo)
  function laubig(bild, x, y) {
    const { F, T } = (bild && MERK.get(bild.data)) || {};
    if (!F) return 0;
    let z = 0;
    for (const [c, d] of STRAHL)
      z += wert(T, F.w, F.h, (x - F.x0 + c * 0.5) / F.m - 0.5, (F.y0 - y + d * 0.5) / F.m - 0.5);
    return z / 24;
  }
  // Somebody clicks on a tree the search has not named. There the photo says little: of its candidates round the click the likeliest whose middle is near tells the size, the middle is where the
  // click was (on missed trees two of three clicks fit that way, one in eight when the clearest disc was taken). ohne: the plants that are marked already, theirs do not count
  const NAHE = 4,
    KAUM = 0.047,
    NICHTS = 0.06;
  function gemeint({ F, alle }, x, y, passt, ohne) {
    const u = x - F.x0,
      v = F.y0 - y,
      M = ohne.map(d => [d.x - F.x0, F.y0 - d.y, d.krone / 2]);
    let best = null,
      z = -1e9;
    for (const c of alle) {
      const d = Math.hypot(c.x - u, c.y - v) / c.r,
        w = Math.log(c.s / (1 - c.s)) - NAHE * d * d;
      if (d < 0.9 && w > z && passt(c.r) && !M.some(([a, b, r]) => Math.hypot(a - c.x, b - c.y) < 0.6 * Math.max(r, c.r))) ((best = c), (z = w)); // prettier-ignore
    }
    return best;
  }
  // o.typ: 'baum' | 'strauch', without it whichever stands there
  function krone(bild, x, y, o = {}) {
    let q = MERK.get(bild.data);
    if (!q) MERK.set(bild.data, (q = { teile: [] }));
    let { F, T } = q;
    const m = bild.mProPx;
    if (!F) {
      // no finds yet: only 40 m around the click
      let t = q.teile.find(t => Math.abs(t.x - x) < 9 && Math.abs(t.y - y) < 9);
      if (!t) {
        const n = Math.round(40 / m),
          { width: W, height: H, data: D } = bild.data,
          i0 = clamp(Math.round((x - bild.x0) / m - n / 2), 0, Math.max(0, W - n)),
          j0 = clamp(Math.round((bild.y0 - y) / m - n / 2), 0, Math.max(0, H - n)),
          w = Math.min(n, W),
          h = Math.min(n, H),
          A = new Uint8ClampedArray(w * h * 4);
        for (let j = 0; j < h; j++) A.set(D.subarray(((j0 + j) * W + i0) * 4, ((j0 + j) * W + i0 + w) * 4), j * w * 4);
        q.farbe = q.farbe || ausgleich(bild.data);
        const f = felder({ data: { width: w, height: h, data: A }, x0: bild.x0 + i0 * m, y0: bild.y0 - j0 * m, mProPx: m }, { farbe: q.farbe }); // prettier-ignore
        t = { x, y, F: f, T: laub(f, o.schatten !== undefined ? o.schatten * GRAD : 0) };
        q.teile.push(t);
        if (q.teile.length > 12) q.teile.shift();
      }
      ({ F, T } = t);
    }
    const u = x - F.x0,
      v = F.y0 - y,
      strauch = o.typ === 'strauch',
      passt = r => (strauch ? r < 1.6 : r > 0.9 || !o.typ),
      klein = r => strauch || (!o.typ && r < 1.2),
      aus = c => ({ typ: klein(c.r) ? 'strauch' : 'baum', x: r2(F.x0 + c.x), y: r2(F.y0 - c.y), krone: r2(2 * c.r), hoehe: klein(c.r) ? r2(1 + 0.6 * c.r) : hoehe(c.r) }); // prettier-ignore
    if (u < 0 || v < 0 || u > F.w * m || v > F.h * m) return null;
    if (q.alle) {
      // (on the lawn beside a tree that tree is not meant)
      const c = laubig(bild, x, y) < NICHTS ? null : gemeint(q, x, y, passt, o.ohne || []);
      return c && aus({ x: u, y: v, r: c.r });
    }
    // one that was found there already
    const da = (q.K || []).filter(c => c.s > 0.15 && passt(c.r) && Math.hypot(c.x - u, c.y - v) < 0.7 * c.r).sort((a, b) => b.s - a.s)[0]; // prettier-ignore
    if (da) return aus(da);
    // no leaves here at all
    let hier = 0;
    for (const [c, d] of STRAHL) hier += wert(T, F.w, F.h, (u + c * 0.5) / m - 0.5, (v + d * 0.5) / m - 0.5) / 24;
    if (hier < 0.2) return null;
    // else: the disc around here that is leafy inside and not around it
    const probe = (a, b, r) => {
      let i = 0,
        e = 0;
      for (let k = 0; k < 24; k += 2) {
        const [c, d] = STRAHL[k];
        for (const t of [0.3, 0.6, 0.85])
          i += wert(T, F.w, F.h, (a + c * r * t) / m - 0.5, (b + d * r * t) / m - 0.5) / 36;
        for (const t of [1.2, 1.45]) e += wert(T, F.w, F.h, (a + c * r * t) / m - 0.5, (b + d * r * t) / m - 0.5) / 24;
      }
      return i < 0.3 ? 0 : i - e;
    };
    let best = null;
    for (const r of RADIEN) {
      if (!passt(r)) continue;
      let a = u,
        b = v,
        p = probe(a, b, r);
      for (const s of [0.3 * r, 0.15 * r])
        for (let k = 0; k < 24; k += 3) {
          const c = a + STRAHL[k][0] * s,
            d = b + STRAHL[k][1] * s,
            z = Math.hypot(c - u, d - v) < 0.6 * r ? probe(c, d, r) : 0;
          if (z > p + 0.01) ((a = c), (b = d), (p = z));
        }
      if (p > 0.12 && (!best || p > best.p)) best = { x: a, y: b, r, p };
    }
    if (!best) return null;
    best = anpassen(F, T, best);
    return Math.hypot(best.x - u, best.y - v) < 1.1 * best.r ? aus(best) : null;
  }
  // (the weights from outside, for fitting them)
  const setze = o => {
    if (o.laub) GEWICHT = o.laub;
    if (o.rund) RUNDGEWICHT = o.rund;
    if (o.rand) RAND = { ...RAND, ...o.rand };
    if (o.farbe) FARBE = { ...FARBE, ...o.farbe };
    for (const k in o.netz || {}) Object.assign(MITNETZ[k], o.netz[k]);
    if (o.gruen) GRUEN = o.gruen;
  };
  return {
    finde,
    nebenbei,
    luft,
    krone,
    laubig,
    ausgleich,
    kahl,
    felder,
    laub,
    merkmale,
    MERKMALE,
    schatten,
    kandidaten,
    RUND,
    NETZRUND,
    GRUEN,
    kahlDa,
    mitBaum,
    netzrund,
    runde,
    anpassen,
    setze,
    GBFORM,
  };
})();
