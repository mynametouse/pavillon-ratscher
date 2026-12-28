// ===================== planer: trees, hedges and sheds in the heights above the ground (WIPFEL, pure) =====================
// The laser sees what the photo of early spring hides: a bare crown, a hedge in the shade, the hut that no map knows. A crown is a hill in the heights, told from a roof by its skin:
// a roof is plane, leaves and twigs are not, and through a bare crown a part of the hits falls. No learned model; how well it does: docs/planer/karte.md.
//   WIPFEL.finde(R, { haeuser: [{ grundriss }], grenze }) → { baeume, haeuser, hecken }        R: oberflaeche.js
//     baeume:  [{ x, y, krone, hoehe, sicher, offen?, orte? }]     all that R shows, the neighbours' too. offen: true, taller than the map can say; orte: where to ask how tall
//     haeuser: [{ grundriss, dach, traufe, first, sicher }]        on the property, and in none of the outlines given
//     hecken:  [{ linie, breite, hoehe, sicher }]                  on the property or along its border (streifen.js)
//   sicher 0 … 1: about how often such a find is right
import { GBFORM } from '../../gbau/gb_form.js';
import { RASTER } from '../baeume/baeume_raster.js';
import { STREIFEN } from './streifen.js';
export const WIPFEL = (() => {
  const { min, max, abs, hypot, floor, ceil, round, sqrt, exp, sin, cos, PI, SQRT2 } = Math,
    ZELLE = 0.5, // m: crowns and roofs are looked for in cells of this size
    HOECHST = 60, // m: nothing in a garden is taller (a crane, a bird)
    TRAUFE = 0.8, // m: so far a roof may reach beyond the outline that the map has
    DACH = 1.3, // m: from here on something plane is a roof, or a car
    EBEN = 0.11, // m: a roof's skin strays from a plane by less …
    RAUH = 0.15, // … and a crown's by more
    GLATT = 0.06, // m: the same in the map's own small cells. The sides of a small steep roof lie within it, …
    GLATTES = 0.1, // … of a crown no more than such a part
    EBENE = 143, // the grey of level ground in the shaded relief, …
    STEIL = 1.5, // … the slope that black and white stand for, at least …
    LICHT = 6, // … and so many metres it is summed up along the light
    REST = 1.5, // m: half as wide is what leans on a taller tree, at least
    FRAGEN = 5, // places to ask at how tall a tree is
    LOECHER = 0.06, // cells of a metre hold the highest hit, or just some hit: then so many of a crown's lie far below those around them, at least
    r1 = v => round(v * 10) / 10,
    r2 = v => round(v * 100) / 100;
  const anteil = (A, t) => A[min(A.length - 1, floor(A.length * t))];

  // ---------------- cells of half a metre: the highest hit in each, and the lowest ----------------
  function zellen(R) {
    const f = max(1, round(ZELLE / R.m)),
      b = ceil(R.b / f),
      h = ceil(R.h / f),
      n = b * h,
      O = new Float32Array(n),
      U = new Float32Array(n).fill(HOECHST);
    for (let j = 0, i = 0; j < R.h; j++)
      for (let x = 0; x < R.b; x++, i++) {
        const q = floor(j / f) * b + floor(x / f),
          v = R.H[i] > 0 ? min(HOECHST, R.H[i]) : 0;
        if (v > O[q]) O[q] = v;
        if (v < U[q]) U[q] = v;
      }
    // how far the heights stray from a plane, over three by three cells (NaN: at the rim, or where the map ends upwards)
    const E = new Float32Array(n).fill(NaN);
    for (let j = 1; j < h - 1; j++)
      for (let x = 1; x < b - 1; x++) {
        const i = j * b + x;
        let s = 0,
          sx = 0,
          sy = 0,
          e = 0,
          voll = 0,
          ganz = 0;
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) {
            const k = i + v * b + u,
              z = O[k];
            s += z;
            sx += u * z;
            sy += v * z;
            if (z >= R.decke) voll++;
            if (U[k] >= R.decke) ganz++;
          }
        if (voll > 3) {
          if (ganz === 9) E[i] = 0;
          continue;
        }
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++) e += (O[i + v * b + u] - s / 9 - (u * sx) / 6 - (v * sy) / 6) ** 2;
        E[i] = sqrt(e / 6);
      }
    return { b, h, n, m: R.m * f, f, x0: R.x0, y1: R.y1, decke: R.decke, O, U, E, G: glatte(R, f, b, n) };
  }
  // how many of a cell's own small cells lie in a plane with their neighbours
  function glatte({ H, b: B, h: hh, decke }, f, b, n) {
    const G = new Uint8Array(n);
    if (f < 2) return G;
    for (let j = 1; j < hh - 1; j++)
      for (let x = 1; x < B - 1; x++) {
        const i = j * B + x;
        if (!(H[i] > 0.8) || H[i] >= decke) continue;
        const [a, c, d, e, g, k, l, o] = [H[i - B - 1], H[i - B], H[i - B + 1], H[i - 1], H[i + 1], H[i + B - 1], H[i + B], H[i + B + 1]], // prettier-ignore
          s = (a + c + d + e + H[i] + g + k + l + o) / 9,
          sx = (d + g + o - a - e - k) / 6,
          sy = (k + l + o - a - c - d) / 6,
          q = (z, u, v) => (z - s - u * sx - v * sy) ** 2;
        if (q(a, -1, -1) + q(c, 0, -1) + q(d, 1, -1) + q(e, -1, 0) + q(H[i], 0, 0) + q(g, 1, 0) + q(k, -1, 1) + q(l, 0, 1) + q(o, 1, 1) < 6 * GLATT * GLATT) G[floor(j / f) * b + floor(x / f)]++; // prettier-ignore
      }
    return G;
  }
  const mitte = (Z, i) => [Z.x0 + ((i % Z.b) + 0.5) * Z.m, Z.y1 - (floor(i / Z.b) + 0.5) * Z.m];

  // the cells under the houses that the maps know, as far as their eaves may reach
  function bekannt(Z, haeuser) {
    const M = new Uint8Array(Z.n);
    for (const { grundriss: P } of haeuser) {
      const [x0, x1, y0, y1] = GBFORM.kasten(P),
        r = TRAUFE;
      for (let j = max(0, floor((Z.y1 - y1 - r) / Z.m)); j < min(Z.h, ceil((Z.y1 - y0 + r) / Z.m)); j++)
        for (let i = max(0, floor((x0 - r - Z.x0) / Z.m)); i < min(Z.b, ceil((x1 + r - Z.x0) / Z.m)); i++)
          if (!M[j * Z.b + i] && GBFORM.abstand(P, ...mitte(Z, j * Z.b + i)) > -r) M[j * Z.b + i] = 1;
    }
    return M;
  }

  // ---------------- roofs ----------------
  // plane areas and their rims (two cells wide, as long as it does not go down steeply): numbered from 1 in NR
  function daecher(Z) {
    const { b, h, n, O, E } = Z,
      weit = Z.f > 1 ? 2 : 1,
      steil = 1.3 * Z.m, // (a roof of 50°)
      eben = i => O[i] > DACH && E[i] < EBEN,
      NR = new Int32Array(n),
      L = [];
    for (let s = 0; s < n; s++) {
      if (NR[s] || !eben(s)) continue;
      const nr = L.length + 1,
        A = [],
        kern = [s],
        saum = [];
      let saat = 0;
      NR[s] = nr;
      while (kern.length || saum.length) {
        const [i, w] = kern.length ? [kern.pop(), 0] : saum.shift();
        A.push(i);
        if (!w) saat++;
        const x = i % b,
          y = floor(i / b);
        for (const [u, v] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          // prettier-ignore
          const k = i + v * b + u;
          if (x + u < 0 || x + u >= b || y + v < 0 || y + v >= h || NR[k] || O[k] < 0.4) continue;
          const auch = eben(k);
          if (!auch && (w >= weit || abs(O[k] - O[i]) > steil)) continue;
          NR[k] = nr;
          if (auch) kern.push(k);
          else saum.push([k, w + 1]);
        }
      }
      L.push({ nr, A, saat });
    }
    // too small, or full of holes, or a flat hedge, or (where the map ends upwards) the close top of a tall tree: no roof
    const gilt = ({ A, saat }) => {
      const m2 = saat * Z.m * Z.m,
        voll = A.filter(i => O[i] >= Z.decke).length > A.length / 2;
      if (m2 < (voll ? 25 : 1) || A.filter(i => eben(i) && Z.U[i] < 0.6 * O[i]).length > 0.2 * saat) return false;
      const { l, t } = rahmen(A.map(i => mitte(Z, i)), Z.m); // prettier-ignore
      return voll || !(t < 2.1 || (l > 4 * t && t < 4.5));
    };
    const gut = L.filter(gilt),
      ja = new Set(gut.map(l => l.nr));
    for (let i = 0; i < n; i++) if (NR[i] && !ja.has(NR[i])) NR[i] = 0;
    return { NR, L: gut };
  }
  // the least rectangle round points: { l, t, w (the long side's direction, radians), m }; e: the width of what a point stands for
  function rahmen(P, e) {
    const j = ceil(P.length / 500); // (of a large roof not every cell)
    if (j > 1) P = P.filter((_, i) => i % j === 0);
    let best = null;
    for (let g = 0; g < 90; g += 1.5) {
      const w = (g * PI) / 180,
        c = cos(w),
        s = sin(w),
        U = P.map(p => p[0] * c + p[1] * s).sort((p, q) => p - q),
        V = P.map(p => p[1] * c - p[0] * s).sort((p, q) => p - q),
        [a, A, d, D] = [anteil(U, 0.01), anteil(U, 0.99), anteil(V, 0.01), anteil(V, 0.99)],
        l = A - a + e,
        t = D - d + e;
      if (!best || l * t < best.l * best.t) best = { l, t, w, m: [((a + A) / 2) * c - ((d + D) / 2) * s, ((a + A) / 2) * s + ((d + D) / 2) * c] }; // prettier-ignore
    }
    return best.l >= best.t ? best : { ...best, l: best.t, t: best.l, w: best.w + PI / 2 };
  }
  // a plane area that no map knows: a shed, a garage, a carport?
  function schuppen(R, Z, A, M, grenze) {
    if (A.filter(i => M[i]).length > 0.2 * A.length) return null;
    // the cells of the finest size that lie on the roof, those with others all round them: a twig beside it makes it no wider
    const hoch = A.map(i => Z.O[i]).sort((p, q) => p - q)[A.length >> 1],
      da = new Set();
    for (const i of A)
      for (let v = 0; v < Z.f; v++)
        for (let u = 0; u < Z.f; u++) {
          const x = (i % Z.b) * Z.f + u,
            y = floor(i / Z.b) * Z.f + v,
            z = x < R.b && y < R.h ? R.H[y * R.b + x] : 0;
          if (z > 0.72 * hoch && z < 1.7 * hoch) da.add(y * R.b + x);
        }
    const kern = [...da].filter(i => [-R.b - 1, -R.b, -R.b + 1, -1, 1, R.b - 1, R.b, R.b + 1].every(u => da.has(i + u))); // prettier-ignore
    if (kern.length < 9) return null;
    const { l, t, w, m } = rahmen(kern.map(i => [R.x0 + ((i % R.b) + 0.5) * R.m, R.y1 - (floor(i / R.b) + 0.5) * R.m]), 3 * R.m), // prettier-ignore
      H = [...da].map(i => R.H[i]).sort((p, q) => p - q),
      traufe = anteil(H, 0.06),
      first = anteil(H, 0.96);
    if (t < 1.5 || l * t < 4 || l * t > 90 || l > 4 * t || first < 1.8 || first > 6) return null;
    if (kern.length * R.m * R.m < 0.72 * (l - 2 * R.m) * (t - 2 * R.m) || GBFORM.abstand(grenze, ...m) < -0.3)
      return null;
    const c = cos(w),
      s = sin(w),
      ort = (u, v) => [m[0] + u * c - v * s, m[1] + u * s + v * c],
      grundriss = [[-l, -t], [l, -t], [l, t], [-l, t]].map(([u, v]) => ort(u / 2, v / 2).map(r2)); // prettier-ignore
    // walls: somewhere along its rim the ground is near. Round a mound of earth it is not
    let rand = 0,
      wand = 0;
    for (const [a, q, ecke] of [
      [l, t, 0],
      [t, l, 1],
    ])
      // prettier-ignore
      for (let u = -a / 2 + 0.25; u < a / 2; u += 0.5)
        for (const v of [q / 2 + 0.75, -q / 2 - 0.75]) {
          const [x, y] = ecke ? ort(v, u) : ort(u, v),
            z = R.H[floor((R.y1 - y) / R.m) * R.b + floor((x - R.x0) / R.m)];
          rand++;
          if (!(z > 0.5 * traufe)) wand++;
        }
    if (wand < 0.2 * rand) return null;
    return {
      grundriss,
      ...(first - traufe < 0.4 && { dach: 'flach' }),
      traufe: r1(first - traufe < 0.4 ? first : traufe),
      first: r1(first),
      sicher: l * t < 6 || (t < 2.5 && first < 3) ? 0.45 : 0.75, // (a trailer, a stack of wood, a playhouse)
    };
  }

  // ---------------- crowns ----------------
  // the heights flooded from the top: every hill is a crown until it meets a higher one across a saddle that is not deep – the further apart their tops for trees of that height, the
  // shallower a saddle will do to keep them two
  function huegel(S, b, h, m, drin, ab) {
    const FEIN = 50, // steps a metre
      hoch = q => min(HOECHST * FEIN, round(S[q] * FEIN)),
      zahl = new Uint32Array(HOECHST * FEIN + 2),
      VON = new Int32Array(b * h).fill(-1),
      eltern = [],
      K = [],
      wurzel = k => {
        while (eltern[k] !== k) k = eltern[k] = eltern[eltern[k]];
        return k;
      },
      A = [];
    for (let i = 0; i < b * h; i++) if (drin[i] && S[i] > ab) (A.push(i), zahl[hoch(i)]++);
    for (let v = zahl.length - 2; v >= 0; v--) zahl[v] += zahl[v + 1];
    const reihe = new Int32Array(A.length);
    for (let q = A.length - 1; q >= 0; q--) reihe[--zahl[hoch(A[q])]] = A[q]; // (the highest first)
    const weg = (k, i) => hypot((K[k].i % b) - (i % b), floor(K[k].i / b) - floor(i / b)),
      sattel = (k, l) =>
        max(0.6, 0.15 * K[l].top) * max(0.35, min(1, 2 - (weg(k, K[l].i) * m) / (0.35 * K[l].top + 1)));
    for (const i of reihe) {
      const x = i % b,
        y = floor(i / b),
        N = [];
      for (let v = -1; v <= 1; v++)
        for (let u = -1; u <= 1; u++) {
          const k = i + v * b + u;
          if ((!u && !v) || x + u < 0 || x + u >= b || y + v < 0 || y + v >= h || VON[k] < 0) continue;
          const w = wurzel(VON[k]);
          if (!N.includes(w)) N.push(w);
        }
      if (!N.length) {
        VON[i] = K.length;
        eltern.push(K.length);
        K.push({ i, top: S[i], Z: [i] });
        continue;
      }
      N.sort((p, q) => K[q].top - K[p].top);
      const da = [N[0]];
      for (const l of N.slice(1)) {
        if (K[l].top - S[i] >= sattel(N[0], l)) {
          da.push(l);
          continue;
        }
        eltern[l] = N[0];
        for (const z of K[l].Z) K[N[0]].Z.push(z);
        K[l].Z = null;
      }
      // (between two crowns that stay two a cell goes to the nearer top)
      const k = da.reduce((p, q) => (weg(q, i) < weg(p, i) ? q : p));
      VON[i] = k;
      K[k].Z.push(i);
    }
    return K.filter(k => k.Z);
  }
  // Above the ceiling the heights are a plain. There the shaded relief goes on: bright where it rises to the south east, dark where it falls. Summed up along the light it gives every
  // crown its hill again, in metres, roughly
  function weiterhoch({ g, b: B, h: hh, m: M }, { b, h, n, m }) {
    const f = new Float32Array(n),
      auf = new Float32Array(n),
      ab = new Float32Array(n),
      w = exp((-m * SQRT2) / LICHT);
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < b; x++, i++) {
        const v = g[min(hh - 1, floor(((y + 0.5) * m) / M)) * B + min(B - 1, floor(((x + 0.5) * m) / M))] - EBENE;
        f[i] = v > 0 ? (v / (255 - EBENE)) * STEIL : v < 0 ? (v / EBENE) * STEIL : 0;
      }
    for (let y = 1; y < h; y++) for (let x = 1, i = y * b + 1; x < b; x++, i++) auf[i] = w * (auf[i - b - 1] + f[i - b - 1]); // prettier-ignore
    for (let y = h - 2; y >= 0; y--) for (let x = b - 2, i = y * b + x; x >= 0; x--, i--) ab[i] = w * (ab[i + b + 1] + f[i + b + 1]); // prettier-ignore
    return RASTER.weich(auf.map((v, i) => ((v - ab[i]) * m * SQRT2) / 2), b, h, 1.8 / m); // prettier-ignore
  }
  function kronen(R, Z, zu) {
    const { b, h, n, m, O, U, E, G, decke } = Z,
      fein = Z.f > 1,
      laser = R.art === 'laser', // (out of photos: a smooth skin over everything)
      H = new Float32Array(n);
    for (let i = 0; i < n; i++) H[i] = zu[i] ? 0 : O[i];
    // the gaps between two hits closed (each cell as high as the lowest of the highest around), then smooth
    const um = (a, wie) => {
        const o = new Float32Array(n);
        for (let j = 0, i = 0; j < h; j++)
          for (let x = 0; x < b; x++, i++) {
            let v = a[i];
            for (let q = max(0, j - 1); q <= min(h - 1, j + 1); q++)
              for (let p = max(0, x - 1); p <= min(b - 1, x + 1); p++) v = wie(v, a[q * b + p]);
            o[i] = v;
          }
        return o;
      },
      um8 = [-b - 1, -b, -b + 1, -1, 1, b - 1, b, b + 1],
      loechrig = () => {
        let l = 0,
          z = 0;
        for (let i = b; i < n - b; i++) {
          if (i % b === 0 || i % b === b - 1) continue;
          const v = um8.map(k => H[i + k]).sort((p, q) => p - q)[2];
          if (v < 2) continue;
          z++;
          if (H[i] < v / 2) l++;
        }
        return l > LOECHER * z;
      },
      C = fein || (laser && loechrig()) ? um(um(H, max), min) : H,
      // a tall crown is wide and lumpy, a bush is neither: the taller, the smoother
      S = RASTER.weich(C, b, h, fein ? 0.55 / m : 0.5),
      S2 = RASTER.weich(C, b, h, 1.1 / m),
      drin = new Uint8Array(n).fill(1),
      WEM = new Int32Array(n).fill(-1), // whose crown a cell is
      K = [],
      // (the first cell of a row is no neighbour of the last one)
      neben = (i, k) => abs((k % b) - (i % b)) < 3,
      breit = k => 2 * sqrt((k.A.length * m * m) / PI),
      // slim for its height?
      schlank = k => breit(k) < 0.35 * k.A.reduce((v, i) => max(v, O[i]), 0); // prettier-ignore
    for (let i = 0; i < n; i++) S[i] += (S2[i] - S[i]) * max(0, min(1, (S2[i] - 4) / 6));
    if (R.relief) {
      const W = weiterhoch(R.relief, Z);
      for (let i = 0; i < n; i++) S[i] += W[i] * max(0, min(1, (S[i] - decke) / 2 + 1));
    }
    let lehnt = new Uint8Array(n);
    for (let mal = 0; mal < 3; mal++) {
      const rest = [],
        von = K.length;
      for (const { i: oben, top, Z: L } of huegel(S, b, h, m, drin, 0.7)) {
        // no crown reaches further from its top than its height allows, nor far out near the ground: what lies there is looked at again by itself
        // (from the middle of its top: where the map ends upwards that is a wide plain)
        const A = [],
          O9 = L.filter(i => S[i] >= 0.9 * top),
          ox = O9.reduce((s, i) => s + (i % b), 0) / O9.length,
          oy = O9.reduce((s, i) => s + floor(i / b), 0) / O9.length;
        for (const i of L) {
          const d = hypot((i % b) - ox, floor(i / b) - oy) * m;
          if (C[i] <= 0.8) continue;
          if (d <= 0.6 * top + 0.8 && C[i] > (d > 0.3 * top + 0.5 ? 0.4 : 0.3) * top) A.push(i);
          else rest.push(i);
        }
        if (!A.length) continue;
        if (lehnt[oben]) {
          const mx = round(A.reduce((s, i) => s + (i % b), 0) / A.length),
            my = round(A.reduce((s, i) => s + floor(i / b), 0) / A.length);
          // (as wide as a tree, and no rim round something else)
          if (A.length * m * m < PI * REST * REST || !A.includes(my * b + mx)) continue;
        }
        K.push({ top, A, lehnt: lehnt[oben] });
      }
      for (let q = von; q < K.length; q++) for (const i of K[q].A) WEM[i] = q;
      drin.fill(0);
      for (const i of rest) drin[i] = 1;
      // of what is left: what has a top of its own – and what has none, as it leans on a taller tree, but is as wide as one
      const breite = STREIFEN.tief(drin, b, h),
        innen = STREIFEN.tief(breite.map(d => (d * m > REST ? 0 : 1)), b, h); // prettier-ignore
      lehnt = new Uint8Array(n);
      for (const i of rest) if (innen[i] * m <= REST && !steht(i)) lehnt[i] = 1;
      const eigen = rest.filter(i => lehnt[i] || steht(i));
      if (eigen.length < 4) break;
      drin.fill(0);
      for (const i of eigen) drin[i] = 1;
    }
    // a small tall piece beside a wide crown, or no more than two cells off, is one of its branches (the smallest first)
    const um24 = [-2, -1, 0, 1, 2].flatMap(v => [-2, -1, 0, 1, 2].map(u => v * b + u));
    for (const [q, k] of [...K.entries()].sort((p, r) => p[1].A.length - r[1].A.length)) {
      if (!schlank(k)) continue;
      const an = new Map();
      for (const i of k.A) for (const l of new Set(um24.map(u => (neben(i, i + u) ? WEM[i + u] : -1)))) if (l >= 0 && l !== q) an.set(l, (an.get(l) || 0) + 1); // prettier-ignore
      const [ast] = [...an].filter(([l, c]) => c > 2 && K[l].A.length > 2 * k.A.length && K[l].top > 0.7 * k.top && !schlank(K[l])).sort((p, r) => r[1] - p[1]); // prettier-ignore
      if (!ast) continue;
      for (const i of k.A) (K[ast[0]].A.push(i), (WEM[i] = ast[0]));
      k.A = [];
    }
    return K.map(k => krone(k)).filter(Boolean);

    // uphill from here: into a crown, then it is only its rim, or to a top of its own?
    function steht(i) {
      for (let mal = 0; mal < 60; mal++) {
        let hin = i;
        for (const u of um8) if (S[i + u] > S[hin] && neben(i, i + u)) hin = i + u;
        if (hin === i) return true;
        if (WEM[hin] >= 0) return false;
        i = hin;
      }
      return true;
    }

    function krone({ top, A, lehnt }) {
      if (!A.length) return null;
      let sx = 0,
        sy = 0,
        hoehe = 0,
        loch = 0,
        rand = 0,
        innen = 0,
        glatt = 0,
        voll = 0;
      const da = new Set(A),
        rauh = [];
      for (const i of A) {
        sx += i % b;
        sy += floor(i / b);
        hoehe = max(hoehe, O[i]);
        const N = [i - 1, i + 1, i - b, i + b];
        if (N.some(q => zu[q])) rand++;
        if (!N.every(q => da.has(q))) {
          voll += fein ? teil(i, 0.3 * top) : 1;
          continue;
        }
        voll++;
        innen++;
        glatt += G[i];
        if (U[i] < 0.6 * O[i]) loch++;
        if (E[i] >= 0) rauh.push(E[i]);
        else rauh.offen = true;
      }
      const cx = sx / A.length,
        cy = sy / A.length,
        dm = 2 * sqrt((voll * m * m) / PI);
      let xx = 0,
        yy = 0,
        xy = 0;
      for (const i of A) {
        const u = (i % b) - cx,
          v = floor(i / b) - cy;
        xx += u * u;
        yy += v * v;
        xy += u * v;
      }
      const t = (xx + yy) / 2,
        d = hypot((xx - yy) / 2, xy),
        lang = sqrt((t + d) / max(1e-6, t - d));
      rauh.sort((p, q) => p - q);
      // plane, or a strip that is left of a roof's rim
      const lebt = fein ? loch > 0.2 * innen || anteil(rauh, 0.25) > RAUH : anteil(rauh, 0.25) > (laser ? 1 : 2) * RAUH;
      if (innen && glatt > GLATTES * innen * Z.f * Z.f) return { bau: A };
      if (innen && !lebt && !(rauh.offen && !rauh.length)) return null;
      if (rand > 0.3 * A.length && (dm < 3 || lang > 2.5)) return null;
      if (dm < (fein ? 1.2 : 2) || hoehe < (fein ? 1.2 : 2.5) || (!innen && hoehe < 2.5)) return null;
      const offen = hoehe >= decke;
      return {
        x: r2(Z.x0 + (cx + 0.5) * m),
        y: r2(Z.y1 - (cy + 0.5) * m),
        krone: r1(dm),
        hoehe: r1(hoehe),
        sicher: r2(max(0.3, min(lehnt ? (dm < 4 ? 0.45 : 0.65) : 0.92, 0.3 + 0.1 * min(4, hoehe - 1) + 0.08 * min(3, dm - 1) - (fein ? 0 : 0.15)))), // prettier-ignore
        ...(offen && { offen: true, orte: spitzen(A) }),
        zellen: A,
      };
    }
    // how much of a cell at the rim is crown
    function teil(i, ab) {
      const X = (i % b) * Z.f,
        Y = floor(i / b) * Z.f;
      let c = 0;
      for (let v = Y; v < min(R.h, Y + Z.f); v++) for (let u = X; u < min(R.b, X + Z.f); u++) if (R.H[v * R.b + u] > ab) c++; // prettier-ignore
      return c / (Z.f * Z.f);
    }
    // where to ask how tall it is: some places near its top, not side by side, in cells of the finest size. A single one that is tall is a twig between two gaps; where those around are tall,
    // too, there is a crown
    function spitzen(A) {
      const L = [],
        P = [];
      for (const i of A)
        for (let v = 0; v < Z.f; v++)
          for (let u = 0; u < Z.f; u++) {
            const x = (i % b) * Z.f + u,
              y = floor(i / b) * Z.f + v;
            if (!oben(x, y)) continue;
            let dicht = 0;
            for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) dicht += oben(x + p, y + q);
            L.push([S[i] + (4 * dicht) / 9, R.x0 + (x + 0.5) * R.m, R.y1 - (y + 0.5) * R.m]);
          }
      L.sort((p, q) => q[0] - p[0]);
      for (const [, x, y] of L) {
        if (P.length === FRAGEN) break;
        if (P.every(q => hypot(q[0] - x, q[1] - y) >= 1)) P.push([x, y]);
      }
      return P;
    }
    function oben(x, y) {
      return +(x >= 0 && y >= 0 && x < R.b && y < R.h && R.H[y * R.b + x] >= decke);
    }
  }

  // ---------------- all of it ----------------
  function finde(R, { haeuser = [], grenze }) {
    const Z = zellen(R),
      M = bekannt(Z, haeuser),
      D = daecher(Z),
      zu = M.slice();
    for (let i = 0; i < Z.n; i++) if (D.NR[i]) zu[i] = 1;
    const hecken = STREIFEN.suche(R, { zu, Z, grenze }),
      // a crown that is only a piece of a hedge
      inHecke = k => hecken.some(q => {
        let n = 0;
        for (const i of k.zellen) if (STREIFEN.abstand(q.linie, ...mitte(Z, i)) < q.breite / 2 + 0.4) n++;
        return n > 0.5 * k.zellen.length && k.hoehe < q.hoehe + 1.5;
      }); // prettier-ignore
    const K = kronen(R, Z, zu),
      bauten = Z.f > 1 ? [...D.L.map(d => d.A), ...K.filter(k => k.bau).map(k => k.bau)] : [];
    return {
      baeume: K.filter(k => !k.bau && !inHecke(k)).map(({ zellen: _, ...k }) => k), // prettier-ignore
      haeuser: bauten.map(A => schuppen(R, Z, A, M, grenze)).filter(Boolean),
      hecken,
    };
  }
  return { finde };
})();
