// ===================== bau3d: what grows low (BODENGRUEN, pure) =====================
// Tufts in the lawn, sedge and tall flowers along the water, perennials in a bed: blades of two or three triangles each, all of one material (halm), turning to straw in winter.
//   BODENGRUEN.bueschel(N, [x, y, z], k, { n: blades, h: height, b: width, r: how far apart they stand, neig: how far they lean, farbe, fein: bent (3 triangles), else 1 })
//   BODENGRUEN.rasen(N, G, P, frei, wieviel)   tufts scattered over the lawn within P, where frei(x, y)
//   BODENGRUEN.ufer(N, G, punkte)              sedge along the water: points [[x, y, z] …]
//   BODENGRUEN.beet(N, hoch, P)                perennials in drifts     .wiese(N, G, P)   tall grass with flowers
import { GBFORM } from '../../gbau/gb_form.js';
export const BODENGRUEN = (() => {
  const { cos, sin, PI, max, floor, sqrt } = Math,
    rnd = GBFORM.rnd;
  function blatt(t, x, y, z, w, h, b, lehn, c, fein) {
    const dx = cos(w),
      dy = sin(w),
      nx = 0.35 * dx,
      ny = 0.35 * dy,
      k = t.pos.length / 3,
      p = (a, q, hoch, hell) => {
        t.pos.push(x + dx * a - dy * q, y + dy * a + dx * q, z + hoch);
        t.nor.push(nx, ny, 0.94);
        t.uv.push(q, hoch);
        t.col.push(c[0] * hell, c[1] * hell, c[2] * hell);
      };
    p(0, -b / 2, 0, 0.5);
    p(0, b / 2, 0, 0.5);
    if (fein) {
      p(0.32 * lehn * h, 0.4 * b, 0.62 * h, 0.95);
      p(0.32 * lehn * h, -0.4 * b, 0.62 * h, 0.95);
      p(lehn * h, 0, h * (1 - 0.35 * lehn * lehn), 1.15);
      t.idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4);
    } else {
      p(0.6 * lehn * h, 0, h, 1.15);
      t.idx.push(k, k + 1, k + 2);
    }
  }
  function bueschel(N, p, k, o) {
    const t = N.teil('halm');
    for (let i = 0; i < o.n; i++) {
      const w = 2 * PI * rnd(k * 13 + i, 1),
        r = o.r * sqrt(rnd(k * 13 + i, 2)),
        h = o.h * (0.6 + 0.55 * rnd(k * 13 + i, 3)),
        f = 0.85 + 0.35 * rnd(k * 13 + i, 4);
      blatt(t, p[0] + r * cos(w), p[1] + r * sin(w), p[2] - 0.01, w + 1.2 * (rnd(k * 13 + i, 5) - 0.5), h, o.b * (0.8 + 0.5 * rnd(k * 13 + i, 6)), (o.neig ?? 0.5) * (0.4 + rnd(k * 13 + i, 7)), o.farbe.map(v => v * f), o.fein); // prettier-ignore
    }
  }
  function bluete(N, x, y, z, r, c, k) {
    const t = N.teil('halm'),
      o = t.pos.length / 3,
      w0 = 6.283 * rnd(k, 41);
    for (let i = 0; i < 5; i++) {
      const w = w0 + (2 * PI * i) / 5;
      t.pos.push(x + r * cos(w), y + r * sin(w), z + 0.25 * r * sin(w * 2));
      t.nor.push(0.2 * cos(w), 0.2 * sin(w), 0.96);
      t.uv.push(0, 0);
      const f = 0.9 + 0.2 * (i % 2);
      t.col.push(c[0] * f, c[1] * f, c[2] * f);
    }
    t.idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 3, o + 4);
  }

  // how thick the tufts stand: soft noise
  const wolke = (x, y) =>
    0.5 + 0.25 * sin(x * 0.61 + 1.7 * sin(y * 0.37)) + 0.25 * sin(y * 0.83 + 1.3 * sin(x * 0.29 + 2));
  function rasen(N, G, P, frei, hoechst = 3200) {
    const K = GBFORM.kasten(P),
      F = GBFORM.inhalt(P),
      q = max(0.42, sqrt((F * 0.62) / hoechst));
    let z = 0;
    for (let j = 0, y = K[2]; y < K[3]; y += q, j++)
      for (let i = 0, x = K[0]; x < K[1]; x += q, i++) {
        const k = j * 977 + i,
          px = x + (rnd(k, 51) - 0.5) * q * 1.3,
          py = y + (rnd(k, 52) - 0.5) * q * 1.3,
          d = wolke(px, py);
        if (rnd(k, 53) > 0.25 + 0.75 * d || !GBFORM.drin(P, px, py) || !frei(px, py)) continue;
        const g = rnd(k, 54),
          kraut = rnd(k, 55) < 0.36; // plantain, dandelion, clover: broad leaves flat on the ground, a flower now and then
        bueschel(N, [px, py, G.hoch(px, py)], k, kraut
          ? { n: 6, h: 0.07 + 0.05 * g, b: 0.034, r: 0.03, neig: 1.25, farbe: [0.05 + 0.02 * g, 0.125 + 0.03 * g, 0.022] }
          : { n: 4 + floor(2.5 * d), h: 0.06 + 0.08 * d * g + (g > 0.94 ? 0.1 : 0), b: 0.015, r: 0.05 + 0.05 * g, neig: 0.7, farbe: [0.065 + 0.05 * g, 0.135 + 0.03 * g, 0.022] }); // prettier-ignore
        if (kraut && g > 0.62) {
          const c = [[0.62, 0.42, 0.02], [0.68, 0.66, 0.6], [0.68, 0.66, 0.6], [0.5, 0.2, 0.36]][floor(4 * wolke(px * 0.5 + 9, py * 0.5)) % 4]; // prettier-ignore
          bluete(N, px, py, G.hoch(px, py) + 0.05 + 0.05 * g, 0.017, c, k);
        }
        z++;
      }
    return z;
  }
  // a meadow: tall grass, thin on the ground, flowers in it
  function wiese(N, G, P, hoechst = 1500) {
    const abst = max(0.42, sqrt(GBFORM.inhalt(P) / hoechst)),
      B = [[0.62, 0.6, 0.5], [0.6, 0.46, 0.04], [0.3, 0.12, 0.36], [0.55, 0.09, 0.06]]; // prettier-ignore
    GBFORM.streu(P, abst, 9, 0.2).forEach(([x, y, r], k) => {
      const d = wolke(x * 1.4, y * 1.4),
        z = G.hoch(x, y),
        h = 0.2 + 0.22 * d + 0.16 * r;
      bueschel(N, [x, y, z], k + 4000, { n: 5, h, b: 0.014, r: 0.14, neig: 0.6, farbe: [0.1 + 0.07 * r, 0.155 + 0.03 * d, 0.035] }); // prettier-ignore
      if (r > 0.6) for (let m = 0; m < 2; m++) bluete(N, x + 0.2 * (rnd(k + m, 75) - 0.5), y + 0.2 * (rnd(k + m, 76) - 0.5), z + h * (0.8 + 0.3 * rnd(k + m, 77)), 0.028, B[floor(4 * wolke(x * 0.9 + 3, y * 0.9)) % 4], k + m); // prettier-ignore
    });
  }
  const HOCH = [[0.42, 0.06, 0.32], [0.62, 0.58, 0.46], [0.5, 0.35, 0.03], [0.24, 0.1, 0.42]]; // prettier-ignore
  function ufer(N, L) {
    L.forEach((p, i) => {
      const k = floor(p[0] * 91 + p[1] * 57) + i * 7,
        g = rnd(k, 61);
      if (wolke(p[0] * 2.1, p[1] * 2.1) < 0.3) return;
      bueschel(N, p, k, { n: 8 + floor(6 * g), h: 0.32 + 0.38 * g, b: 0.018, r: 0.1 + 0.08 * g, neig: 0.75, farbe: [0.075 + 0.04 * g, 0.135 + 0.02 * g, 0.03], fein: true }); // prettier-ignore
      if (g > 0.72) {
        const c = HOCH[floor(rnd(k, 62) * HOCH.length)];
        for (let m = 0; m < 4; m++) {
          const x = p[0] + 0.22 * (rnd(k + m, 63) - 0.5),
            y = p[1] + 0.22 * (rnd(k + m, 64) - 0.5),
            h = 0.6 + 0.35 * rnd(k + m, 65);
          bueschel(N, [x, y, p[2]], k + m * 31, { n: 2, h, b: 0.012, r: 0.02, neig: 0.12, farbe: [0.08, 0.13, 0.035] });
          for (let e = 0; e < 3; e++) bluete(N, x + 0.03 * (rnd(k + m, 66 + e) - 0.5), y + 0.03 * (rnd(k + m, 69 + e) - 0.5), p[2] + h * (0.98 - 0.08 * e), 0.028, c, k + e); // prettier-ignore
        }
      }
    });
  }
  // [height, width of a leaf, leaves, lean, leaf colour, flower colour | null, size of a flower]
  const STAUDEN = [
    [0.42, 0.022, 16, 0.8, [0.07, 0.13, 0.035], [0.16, 0.08, 0.38], 0.03],
    [0.3, 0.05, 12, 0.9, [0.06, 0.12, 0.03], [0.66, 0.62, 0.55], 0.04],
    [0.55, 0.012, 22, 0.7, [0.13, 0.17, 0.06], null, 0],
    [0.35, 0.03, 14, 0.75, [0.08, 0.145, 0.04], [0.52, 0.12, 0.2], 0.045],
    [0.24, 0.035, 14, 1, [0.12, 0.17, 0.13], [0.55, 0.4, 0.04], 0.035],
    [0.6, 0.026, 12, 0.5, [0.075, 0.13, 0.035], [0.5, 0.3, 0.42], 0.05],
  ];
  function beet(N, hoch, P, hoechst = 260) {
    const abst = max(0.38, sqrt(GBFORM.inhalt(P) / hoechst)),
      g = GBFORM.gruppen ? GBFORM.gruppen(P, STAUDEN.map(() => 1), 3) : null; // prettier-ignore
    GBFORM.streu(P, abst, 5, 0.18).forEach(([x, y, r], i) => {
      const s = STAUDEN[(g ? g(x, y) : floor(rnd(i, 71) * STAUDEN.length)) % STAUDEN.length],
        z = hoch(x, y),
        h = s[0] * (0.8 + 0.4 * r);
      bueschel(N, [x, y, z], i + 900, { n: s[2], h, b: s[1], r: 0.13, neig: s[3], farbe: s[4], fein: true });
      if (s[5])
        for (let m = 0; m < 5; m++) {
          const w = 6.283 * rnd(i * 5 + m, 72),
            a = 0.16 * sqrt(rnd(i * 5 + m, 73));
          bluete(N, x + a * cos(w), y + a * sin(w), z + h * (0.95 + 0.25 * rnd(i * 5 + m, 74)), s[6], s[5], i * 5 + m);
        }
    });
  }
  return { bueschel, rasen, ufer, beet, wiese };
})();
