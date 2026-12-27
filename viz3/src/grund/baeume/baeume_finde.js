// ===================== planer: trees, shrubs and hedges in an aerial photo (BAEUME, pure) =====================
// No learned model and no foreign code: a dozen fields computed from the photo (how green, how grainy, how dark, on which side the dark lies), a list of weights that says how much
// each of them speaks for leaves, for a crown, for a hedge, and arithmetic. How well it does, and how the weights were fitted: docs/planer/baeume.md.
//   BAEUME.finde(bild, o) → [{ typ: 'baum' | 'strauch', x, y, krone, hoehe, sicher, quelle: 'luftbild' } | { typ: 'hecke', linie, breite, hoehe, sicher, quelle }]
//      bild: { data: ImageData, x0, y0, mProPx } as karte.bild() gives it (x0, y0: the north-west corner in metres of the property, first row north)
//      o: { infrarot: ImageData of the same size (red channel: near infrared, green: red) | null, haeuser: [{ grundriss }], grenze, schatten: degrees the shadows fall to, if known }
//      sicher 0 … 1: about how often such a find is right; under 0.5 the page draws it dashed. hoehe is a guess from the crown.
//   BAEUME.krone(bild, x, y, { typ }) → { x, y, krone, hoehe } | null     the crown under a click, a few milliseconds (after finde() on the same photo at once)
import { GBFORM } from '../../gbau/gb_form.js';
import { RASTER } from './baeume_raster.js';
import { HECKEN } from './baeume_hecken.js';
export const BAEUME = (() => {
  const { weich, mittel, streuung, halb, wert, anteil } = RASTER,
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
  function felder(bild, o = {}) {
    const { width: w, height: h, data: D } = bild.data,
      m = bild.mProPx,
      n = w * h,
      L = new Float32Array(n),
      r = new Float32Array(n),
      g = new Float32Array(n),
      b = new Float32Array(n);
    for (let i = 0, k = 0; i < n; i++, k += 4) {
      r[i] = D[k];
      g[i] = D[k + 1];
      b[i] = D[k + 2];
      L[i] = 0.299 * D[k] + 0.587 * D[k + 1] + 0.114 * D[k + 2];
    }
    const R = weich(r, w, h, 0.3 / m),
      G = weich(g, w, h, 0.3 / m),
      B = weich(b, w, h, 0.3 / m),
      gruen = new Float32Array(n),
      blau = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = R[i] + G[i] + B[i] + 24;
      gruen[i] = (2 * G[i] - R[i] - B[i]) / s;
      blau[i] = (B[i] - R[i]) / s;
    }
    if (o.infrarot && o.infrarot.width === w && o.infrarot.height === h) {
      const C = o.infrarot.data;
      for (let i = 0; i < n; i++) {
        r[i] = C[i * 4];
        g[i] = C[i * 4 + 1];
      }
      const N = weich(r, w, h, 0.3 / m),
        E = weich(g, w, h, 0.3 / m);
      for (let i = 0; i < n; i++) gruen[i] = 0.45 * ((N[i] - E[i]) / (N[i] + E[i] + 16) - 0.06);
    }
    const ref = anteil(L, 0.5),
      M = weich(L, w, h, 0.8 / m),
      hell = weich(L, w, h, 0.3 / m),
      rauh = koernung(L, w, h, 0.55 / m),
      dunkel = new Float32Array(n),
      T = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      rauh[i] /= M[i] + 12;
      dunkel[i] = 1 - stufe(0.5 * ref, 0.68 * ref, hell[i]);
      T[i] = stufe(0.0, 0.1, gruen[i]) * stufe(0.03, 0.09, rauh[i]) * (1 - 0.8 * dunkel[i]);
    }
    const F = { w, h, m, x0: bild.x0, y0: bild.y0, L, hell, gruen, blau, rauh, dunkel, T, ref };
    F.dach = daecher(F, o.haeuser || []);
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
  // eleven marks of a place itself, six of the side the shadows fall to
  const MERKMALE = ['gruen', 'gruen weit', 'rauh', 'rauh weit', 'hell', 'hell weit', 'dunkel', 'dunkel dahinter 1', 'dunkel dahinter 2', 'dunkel dahinter 4', 'dunkel davor 2', 'Schattenseite dunkler', 'blau', 'laub', 'laub weit', 'laub dunkler', 'laub Schatten']; // prettier-ignore
  const ORT = [0, 1, 2, 3, 4, 5, 6, 12, 13, 14, 15],
    RICHTUNG = [7, 8, 9, 10, 11, 16];
  // the weights of those marks (the last one: a constant), fitted to hand-marked public parks and gardens in Thuringia and to the invented gardens
  let GEWICHT = [1.5326, -1.1639, -1.576, 3.2616, -1.4392, -0.799, 0.6462, 0.9393, -1.2317, 0.8505, -0.9389, 2.008, -0.4139, 0.7709, 3.8693, -4.9087, 3.6127, -0.889]; // prettier-ignore
  // the marks of a place (once for a photo); M: also as fields of their own, for fitting
  function vomOrt(F, M) {
    if (F.z && !M) return;
    const { w, h, m } = F,
      n = w * h,
      gw = weich(F.gruen, w, h, 1.2 / m),
      rw = weich(F.rauh, w, h, 1.2 / m),
      hw = weich(F.hell, w, h, 1.2 / m),
      v = new Float32Array(ORT.length),
      z = new Float32Array(n);
    F.dw = weich(F.dunkel, w, h, 0.5 / m);
    F.h1 = weich(F.hell, w, h, 0.5 / m);
    F.gr = new Float32Array(n);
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
      let s = GEWICHT[MERKMALE.length];
      for (let q = 0; q < 11; q++) s += GEWICHT[ORT[q]] * v[q];
      z[i] = s;
      if (M) for (let q = 0; q < 11; q++) M[ORT[q]][i] = v[q];
    }
    F.z = z;
  }
  // how likely every pixel is leaves that stand up, if the shadows fall towards az
  function laub(F, az, M) {
    vomOrt(F, M);
    const { w, h, m, dw, h1, z, gr } = F,
      e = Math.sin(az) / m,
      s = -Math.cos(az) / m,
      G = RICHTUNG.map(q => GEWICHT[q]),
      T = new Float32Array(w * h);
    for (let j = 0, i = 0; j < h; j++)
      for (let x = 0; x < w; x++, i++) {
        const d2 = wert(dw, w, h, x + e * 2, j + s * 2),
          v0 = wert(dw, w, h, x + e, j + s),
          v2 = wert(dw, w, h, x + e * 4, j + s * 4),
          v3 = wert(dw, w, h, x - e * 2, j - s * 2),
          v4 = clamp(
            (wert(h1, w, h, x - e * 0.8, j - s * 0.8) - wert(h1, w, h, x + e * 0.8, j + s * 0.8)) / F.ref,
            -1,
            1
          ),
          v5 = gr[i] * d2,
          y = z[i] + G[0] * v0 + G[1] * d2 + G[2] * v2 + G[3] * v3 + G[4] * v4 + G[5] * v5;
        T[i] = (1 - 0.85 * F.dach[i]) / (1 + Math.exp(-y)); // (a house is no tree)
        if (M) [v0, d2, v2, v3, v4, v5].forEach((v, q) => (M[RICHTUNG[q]][i] = v));
      }
    return T;
  }
  function merkmale(F, az) {
    const M = MERKMALE.map(() => new Float32Array(F.w * F.h));
    laub(F, az, M);
    return M;
  }

  // ---------------- where the shadows fall ----------------
  // the direction (radians, 0 north, clockwise). Two things tell it: how sure the crowns look when the shadow is supposed there (tried in seven directions, at 80 cm, in 110 m around
  // the plot), and on which side of leaves and known roofs it is dark. Photos are flown around noon, so the shadows point roughly north: that much is taken for granted
  function schatten(F, mitte) {
    const W0 = 110,
      G = klein(F, 2, mitte || [F.x0 + (F.w * F.m) / 2, F.y0 - (F.h * F.m) / 2], W0),
      { w: W, h: H, m } = G,
      S = G.dunkel.map((v, i) => v * (1 - G.dach[i])),
      P = [];
    for (let grad = -75; grad <= 75; grad += 25) {
      const az = grad * GRAD,
        e = Math.sin(az),
        n = Math.cos(az),
        T = laub(G, az);
      let s = 0,
        g = 0,
        k = 0;
      for (const c of runde(G, T, az, 1.5)) k += c.s * c.s * Math.sqrt(c.r);
      for (const [C, L, x] of [
        [G.T, [1.6, 2.4, 3.2, 4.8], 0.3],
        [G.dach, [4, 6, 8, 10], 0.5],
      ])
        for (const d of L) {
          const u = Math.round((e * d) / m),
            v = -Math.round((n * d) / m),
            R = Math.max(Math.abs(u), Math.abs(v));
          for (let j = R; j < H - R; j++)
            for (let i = R; i < W - R; i++) {
              const t = C[j * W + i];
              if (t < x) continue;
              s += t * (S[(j + v) * W + i + u] - S[(j - v) * W + i - u]);
              g += t;
            }
        }
      P.push([grad, k, g ? s / g : 0]);
    }
    const mk = Math.max(1e-6, ...P.map(q => q[1])),
      mc = Math.max(1e-6, ...P.map(q => Math.abs(q[2]))),
      V = P.map(([g, k, c]) => k / mk + (0.15 * c) / mc - 0.7 * (g / 90) ** 2),
      i = V.indexOf(Math.max(...V));
    // (between the seven: the top of the parabola through three of them)
    let grad = P[i][0];
    if (i > 0 && i < V.length - 1) grad += clamp((12.5 * (V[i + 1] - V[i - 1])) / (2 * V[i] - V[i - 1] - V[i + 1] || 1), -12.5, 12.5); // prettier-ignore
    return { az: grad * GRAD, grad, P: P.map((q, i) => [q[0], V[i]]) };
  }
  // the same fields with half (a quarter …) as many pixels each way, of a square around a place
  function klein(F, mal, mitte, breit) {
    const i0 = clamp(Math.round((mitte[0] - breit / 2 - F.x0) / F.m), 0, F.w - 8),
      j0 = clamp(Math.round((F.y0 - mitte[1] - breit / 2) / F.m), 0, F.h - 8),
      w = Math.min(F.w - i0, Math.round(breit / F.m)),
      h = Math.min(F.h - j0, Math.round(breit / F.m)),
      G = { m: F.m * 2 ** mal, ref: F.ref };
    for (const k of ['gruen', 'blau', 'rauh', 'hell', 'dunkel', 'dach', 'T']) {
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
  function kandidaten(F, T, az, ab = 0) {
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
        Ti = weich(P.T, w, h, 0.45 * q),
        To = weich(P.T, w, h, 1.0 * q),
        Li = weich(P.L, w, h, 0.45 * q),
        Lo = weich(P.L, w, h, 1.0 * q),
        Sw = weich(P.S, w, h, 0.35 * q),
        Tk = weich(P.T, w, h, Math.max(0.3, 0.15 * q)),
        Lk = weich(P.L, w, h, Math.max(0.3, 0.15 * q)),
        K = new Float32Array(w * h),
        ds = 1.35 * q,
        rand = Math.max(1, Math.round(0.35 * q));
      for (let j = 1; j < h - 1; j++)
        for (let i = 1; i < w - 1; i++) {
          const k = j * w + i;
          if (Ti[k] < 0.22) continue;
          K[k] = Ti[k] + 1.5 * (Ti[k] - To[k]) + (0.6 * (Li[k] - Lo[k])) / (Lo[k] + 15) + 0.25 * wert(Sw, w, h, i + e * ds, j + nn * ds); // prettier-ignore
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
    }
    return aus;
  }
  let RUNDGEWICHT = [3.497, 2.099, 3.036, 1.987, 0.54, 1.699, -3.143, -2.038, 2.914, 3.058, 2.532, 1.587, -0.01, 1.398, -11.001]; // prettier-ignore
  function runde(F, T, az, ab) {
    const aus = kandidaten(F, T, az, ab),
      n = RUND.length;
    for (const c of aus) {
      let z = RUNDGEWICHT[n];
      for (let q = 0; q < n; q++) z += RUNDGEWICHT[q] * c.f[q];
      c.s = 1 / (1 + Math.exp(-z));
    }
    // the best first, whatever it covers goes
    aus.sort((a, b) => b.s - a.s);
    const da = [];
    for (const c of aus) {
      if (c.s < 0.08) break;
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

  const hoehe = r => r2(2.4 * r + 1), // (a guess: garden trees are a little higher than wide)
    MERK = new WeakMap(); // photo → what finde() computed, for krone()
  function finde(bild, o = {}) {
    const F = felder(bild, o),
      az = o.schatten !== undefined ? o.schatten * GRAD : schatten(F, o.grenze && GBFORM.mitte(o.grenze)).az,
      T = laub(F, az);
    let K = runde(F, T, az).map(c => anpassen(F, T, c)),
      H = HECKEN.suche(F, T, az, { kronen: K }).filter(h => h.s >= 0.2);
    // a hedge along the border is what one expects there
    if (o.grenze)
      for (const h of H) {
        let nah = 0;
        for (let k = 0; k < 8; k++) {
          const x = F.x0 + h.a[0] + ((h.b[0] - h.a[0]) * (k + 0.5)) / 8,
            y = F.y0 - h.a[1] - ((h.b[1] - h.a[1]) * (k + 0.5)) / 8;
          if (o.grenze.some((q, i) => HECKEN.abst(o.grenze[i ? i - 1 : o.grenze.length - 1], q, x, y) < 1.8)) nah++;
        }
        if (nah > 5) h.s = 1 / (1 + ((1 - h.s) / h.s) * Math.exp(-0.8));
      }
    const Z = HECKEN.verbinde(H.filter(h => h.s >= 0.5)).concat(HECKEN.verbinde(H.filter(h => h.s < 0.5))),
      inHecke = c => Z.some(h => h.s >= 0.4 && 2 * c.r < 2 * h.breite + 1 && h.p.some((q, i) => i && HECKEN.abst(h.p[i - 1], q, c.x, c.y) < h.breite / 2 + 0.5)); // prettier-ignore
    K = K.filter(c => !inHecke(c));
    MERK.set(bild.data, { F, T, K });
    const aus = [];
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
  // ---------------- the crown under a click ----------------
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
        const f = felder({
          data: { width: w, height: h, data: A },
          x0: bild.x0 + i0 * m,
          y0: bild.y0 - j0 * m,
          mProPx: m,
        });
        t = { x, y, F: f, T: laub(f, o.schatten !== undefined ? o.schatten * GRAD : 0) };
        q.teile.push(t);
        if (q.teile.length > 12) q.teile.shift();
      }
      ({ F, T } = t);
    }
    const u = x - F.x0,
      v = F.y0 - y,
      strauch = o.typ === 'strauch',
      passt = r => (strauch ? r < 1.6 : r > 0.9),
      aus = c => ({ x: r2(F.x0 + c.x), y: r2(F.y0 - c.y), krone: r2(2 * c.r), hoehe: strauch ? r2(1 + 0.6 * c.r) : hoehe(c.r) }); // prettier-ignore
    if (u < 0 || v < 0 || u > F.w * m || v > F.h * m) return null;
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
  };
  return { finde, krone, felder, laub, merkmale, MERKMALE, schatten, kandidaten, RUND, runde, anpassen, setze, GBFORM };
})();
