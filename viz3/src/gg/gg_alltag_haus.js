// ===================== everyday things, part two: sitting, cooking, washing, what stands about a house (GGALHAUS, pure) =====================
// A beach chair, a garden swing, a lounge corner, a shade sail, a gas grill, a rotary dryer full of washing, bins in their box, bicycles, a letter box, a hutch.
// Made like part one (gg_alltag_spiel.js) from the kit's parts, as big as such things are sold; what the shelf says stands in gg_alltag_dinge.js.
// A thing's frame: x across, y deep with the front at +y, z up, metres.
import { GGHILF as H } from './gg_dinge_hilf.js';
import { GGALSPIEL } from './gg_alltag_spiel.js';
export const GGALHAUS = (() => {
  const { sin, cos, PI, max, min, round, hypot, abs, sqrt, pow } = Math,
    TAU = PI * 2,
    rad = d => (d * PI) / 180,
    { um, brettwand } = GGALSPIEL;

  // ---------------------------------------------------------------- helpers ----------------------------------------------------------------
  // a body between two rectangles [x0, x1, y0, y1]: a below at z0, b above at z1
  function koffer(K, m, a, z0, b, z1, o = {}) {
    const P = (q, z) => [q[0], q[2], z, q[1], q[2], z, q[1], q[3], z, q[0], q[3], z],
      I = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      I.push(i, j, 4 + j, i, 4 + j, 4 + i);
    }
    if (o.oben !== false) I.push(4, 5, 6, 4, 6, 7);
    K.netz(m, [...P(a, z0), ...P(b, z1)], I, { flach: true });
  }
  // a firm cushion w × d × h (its section rounded, its ends drawn in), lying flat and then put where lage(x, y, z) says: x across, y along, z up from its underside
  function polster(K, m, w, d, h, lage, o = {}) {
    const nu = o.nu || 14,
      V = [0, 0.03, 0.09, 0.5, 0.91, 0.97, 1],
      S = [0, 0.72, 0.97, 1, 0.97, 0.72, 0],
      e = t => Math.sign(t) * pow(abs(t), 0.32),
      n = V.length;
    const p = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i <= nu; i++) {
        const a = (i / nu) * TAU,
          x = (e(cos(a)) * w * (0.965 + 0.035 * S[j])) / 2,
          z =
            h / 2 +
            (e(sin(a)) *
              h *
              (S[j] ? 0.86 + 0.14 * S[j] : 0) *
              (sin(a) > 0 ? 1 + 0.1 * (1 - (2 * V[j] - 1) ** 2) * (1 - (2 * x) ** 2 / (w * w)) : 1)) /
              2;
        p.push(...lage(x * (S[j] ? 1 : 0.9), (V[j] - 0.5) * d, z));
      }
    const v = p,
      I = [],
      uv = [];
    for (let j = 0; j < n; j++) for (let i = 0; i <= nu; i++) uv.push((i / nu) * 2 * (w + h), V[j] * d);
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i,
          b = a + nu + 1;
        I.push(a, b, a + 1, a + 1, b, b + 1);
      }
    K.netz(m, v, I, { uv, naht: nu + 1 });
  }
  const eben = (cx, cy, z0) => (x, y, z) => [cx + x, cy + y, z0 + z],
    // standing upright, its broad side to the front (+y), leaning back by g degrees; its lower edge at (cx, cy, z0) (x turned round: the right side stays outside)
    steh = (cx, cy, z0, g, tief) => {
      const s = sin(rad(g)),
        c = cos(rad(g));
      return (x, y, z) => {
        const o = y + tief / 2;
        return [cx - x, cy - o * s + z * c, z0 + o * c + z * s];
      };
    };
  // the wheel of a bicycle in the plane x = x0
  function radlauf(K, x0, y, r, spei) {
    K.ring('gummi', [x0, y, r], r - 0.018, 0.018, 'x', { seg: 24, rad: 5 });
    K.ring('zink', [x0, y, r], r - 0.041, 0.0085, 'x', { seg: 24, rad: 3 });
    K.rund('zink', [x0 - 0.045, y, r], [x0 + 0.045, y, r], 0.02, { seg: 7 });
    for (let i = 0; i < spei; i++) {
      const a = (i / spei) * TAU + 0.2;
      K.rund(
        'zink',
        [x0 + (i % 2 ? 0.022 : -0.022), y + cos(a) * 0.02, r + sin(a) * 0.02],
        [x0, y + cos(a + 0.22) * (r - 0.04), r + sin(a + 0.22) * (r - 0.04)],
        0.0022,
        { seg: 3, offen: true }
      );
    }
  }
  // a bicycle standing along y, its front wheel at +y; g: how big, m: its colour; o.korb, o.traeger
  function fahrrad(K, x0, y0, g, m, o = {}) {
    const P = (y, z, x = 0) => [x0 + x, y0 + y * g, z * g],
      r = (o.r || 0.345) * g,
      hin = [-0.53, r / g],
      vorn = [0.56, r / g],
      tret = [-0.09, 0.285],
      sitz = [-0.235, 0.76],
      kopf = [0.385, 0.86],
      kopfu = [0.425, 0.7],
      R = 0.0155 * g,
      rohr = (a, b, q = R, x = 0, xb = x) => K.rund(m, P(a[0], a[1], x), P(b[0], b[1], xb), q, { seg: 7, offen: true });
    radlauf(K, x0, y0 + hin[0] * g, r, 12);
    radlauf(K, x0, y0 + vorn[0] * g, r, 12);
    // the frame of a town bicycle: the top tube low, stays, fork
    rohr(tret, sitz, R * 1.05);
    rohr(kopfu, tret, R * 1.2);
    rohr(
      o.herren ? [kopf[0] - 0.01, kopf[1] - 0.03] : [kopfu[0] - 0.02, kopfu[1] + 0.05],
      o.herren ? sitz : [-0.165, 0.53],
      R
    );
    rohr(kopfu, kopf, R * 1.3);
    for (const s of [-1, 1]) {
      const x = s * 0.05 * g;
      rohr(hin, [tret[0], tret[1]], R * 0.65, x, x * 0.5);
      rohr(hin, [-0.215, 0.7], R * 0.55, x, x * 0.4);
      K.rohr(
        m,
        [P(kopfu[0], kopfu[1] - 0.01, x), P(kopfu[0] + 0.035, kopfu[1] - 0.14, x), P(vorn[0], vorn[1], x)],
        R * 0.72,
        { seg: 5, rad: 5 }
      );
    }
    // seat, post, handlebar with grips, crank with its ring, mudguards
    K.rund('zink', P(sitz[0], sitz[1]), P(-0.262, 0.9), 0.0125 * g, { seg: 7 });
    koffer(
      K,
      'al_leder',
      [x0 - 0.08 * g, x0 + 0.08 * g, y0 - 0.4 * g, y0 - 0.2 * g],
      0.9 * g,
      [x0 - 0.075 * g, x0 + 0.075 * g, y0 - 0.41 * g, y0 - 0.21 * g],
      0.945 * g
    );
    koffer(
      K,
      'al_leder',
      [x0 - 0.03 * g, x0 + 0.03 * g, y0 - 0.21 * g, y0 - 0.1 * g],
      0.905 * g,
      [x0 - 0.028 * g, x0 + 0.028 * g, y0 - 0.22 * g, y0 - 0.1 * g],
      0.942 * g
    );
    K.rund('zink', P(kopf[0], kopf[1]), P(0.36, 0.99), 0.012 * g, { seg: 7 });
    K.rohr(
      'zink',
      [
        P(0.25, 1.02, -0.27 * g),
        P(0.36, 1.03, -0.2 * g),
        P(0.385, 0.99, 0),
        P(0.36, 1.03, 0.2 * g),
        P(0.25, 1.02, 0.27 * g),
      ],
      0.011 * g,
      { seg: 14, rad: 5 }
    );
    for (const s of [-1, 1])
      K.rund('al_leder', P(0.27, 1.022, s * 0.262 * g), P(0.17, 1.012, s * 0.285 * g), 0.0165 * g, { seg: 7 });
    K.ring('zink', P(tret[0], tret[1], 0.035 * g), 0.085 * g, 0.007 * g, 'x', { seg: 14, rad: 4 });
    for (const s of [-1, 1]) {
      const a = P(tret[0], tret[1], s * 0.055 * g),
        b = P(tret[0] + s * 0.12, tret[1] - s * 0.1, s * 0.07 * g);
      K.stab('zink', a, b, 0.018 * g, 0.012 * g);
      K.box(
        'al_schwarz',
        min(b[0], b[0] + s * 0.09 * g),
        max(b[0], b[0] + s * 0.09 * g),
        b[1] - 0.035 * g,
        b[1] + 0.035 * g,
        b[2] - 0.01,
        b[2] + 0.01
      );
    }
    for (const [c, a0, bg] of [
      [hin, 25, 165],
      [vorn, 55, 120],
    ])
      K.ring(m, [x0, y0 + c[0] * g, r], r + 0.014 * g, 0.009 * g, 'x', {
        seg: 12,
        rad: 4,
        a0: c === hin ? 180 - a0 - bg + 0 : 180 - a0 - bg,
        bogen: bg,
        s: [1, 1],
      });
    if (o.traeger) {
      for (const s of [-1, 1]) {
        K.stab('zink', P(-0.86, 0.755, s * 0.05), P(-0.27, 0.755, s * 0.05), 0.01, 0.01);
        K.stab('zink', P(hin[0], hin[1], s * 0.055), P(-0.62, 0.755, s * 0.05), 0.008, 0.008);
      }
      for (const y of [-0.86, -0.66, -0.46]) K.stab('zink', P(y, 0.755, -0.05), P(y, 0.755, 0.05), 0.01, 0.01);
    }
    if (o.korb) {
      const z = 0.77,
        c = [0.56, z];
      K.dreh(
        'korbweide',
        P(c[0], z),
        [
          [0.0, 0],
          [0.12, 0.002],
          [0.165, 0.2],
          [0.17, 0.225],
        ],
        { seg: 14, s: [1.15, 0.85] }
      );
      K.ring('korbweide', P(c[0], z + 0.225), 0.17, 0.009, 'z', { seg: 14, rad: 4, s: [1.15, 0.85] });
    }
  }
  // a rabbit sitting, looking towards a
  function hase(K, x, y, z, a, g, m) {
    const c = cos(a),
      s = sin(a),
      P = (l, h, q = 0) => [x + c * l * g - s * q * g, y + s * l * g + c * q * g, z + h * g];
    K.kugel(m, P(-0.05, 0.095), 0.095 * g, { s: [1.15, 1.15, 0.98], seg: [10, 7] });
    K.kugel(m, P(0.09, 0.165), 0.058 * g, { s: [1.1, 1.1, 1], seg: [9, 7] });
    for (const q of [-1, 1]) {
      K.stab(m, P(0.07, 0.2, q * 0.022), P(0.005, 0.315, q * 0.036), 0.03 * g, 0.012 * g, { r: 0.004 });
      K.kugel('al_schwarz', P(0.125, 0.18, q * 0.041), 0.009 * g, { seg: [5, 4] });
    }
    K.kugel('al_weiss', P(-0.165, 0.07), 0.028 * g, { seg: [6, 5] });
  }
  // a piece of washing on a line along dir ('x' | 'y') from p, w wide, h long, waving a little
  function waesche(K, m, p, dir, w, h, R, o = {}) {
    const f = R() * 6;
    K.tuch(
      m,
      6,
      4,
      (u, v) => {
        const welle = 0.035 * v * sin(u * 9 + f) + 0.05 * v * v * (o.weht ?? 1),
          q = p[dir === 'x' ? 0 : 1] + (u - 0.5) * w * (1 - 0.05 * v),
          z = p[2] - v * h - 0.012 * sin(u * PI) * (1 - v);
        return dir === 'x' ? [q, p[1] + welle, z] : [p[0] + welle, q, z];
      },
      { uv: [w, h] }
    );
    for (const s of [-1, 1]) {
      const q = p[dir === 'x' ? 0 : 1] + s * w * 0.44,
        c = dir === 'x' ? [q, p[1]] : [p[0], q];
      K.box('al_gelb', c[0] - 0.007, c[0] + 0.007, c[1] - 0.007, c[1] + 0.007, p[2] - 0.035, p[2] + 0.022);
    }
  }
  // a shirt: a body and two sleeves cut from one cloth
  function hemd(K, m, p, dir, g, R) {
    const f = R() * 6,
      U = [
        [-0.24, 0],
        [0.24, 0],
        [0.42, -0.2],
        [0.34, -0.27],
        [0.25, -0.17],
        [0.25, -0.62],
        [-0.25, -0.62],
        [-0.25, -0.17],
        [-0.34, -0.27],
        [-0.42, -0.2],
      ],
      V = U.flatMap(([a, z]) => {
        const w = 0.03 * sin(a * 9 + f) * -z * 2;
        return dir === 'x' ? [p[0] + a * g, p[1] + w, p[2] + z * g] : [p[0] + w, p[1] + a * g, p[2] + z * g];
      });
    K.netz(m, V, [0, 7, 4, 0, 4, 1, 7, 6, 5, 7, 5, 4, 1, 4, 2, 2, 4, 3, 0, 9, 7, 9, 8, 7], { uv: U.flat() });
    for (const s of [-1, 1]) {
      const c = dir === 'x' ? [p[0] + s * 0.2 * g, p[1]] : [p[0], p[1] + s * 0.2 * g];
      K.box('al_gelb', c[0] - 0.007, c[0] + 0.007, c[1] - 0.007, c[1] + 0.007, p[2] - 0.035, p[2] + 0.022);
    }
  }
  const BAU = {
    // ---------------------------------------------------------------- the beach chair ----------------------------------------------------------------
    alstrandkorb: (K, par, { zufall }) => {
      const R = zufall(17),
        w = 0.6,
        t = 0.035,
        S = [
          [-0.4, 0.07],
          [0.33, 0.07],
          [0.33, 0.6],
          [0.05, 0.62],
          [0.01, 0.78],
          [0.04, 0.96],
          [0.16, 1.2],
          [0.24, 1.42],
          [0.23, 1.52],
          [0.15, 1.585],
          [0.02, 1.61],
          [-0.32, 1.58],
          [-0.43, 1.52],
          [-0.47, 1.42],
        ];
      for (const s of [-1, 1]) {
        K.prisma('korbweide', 'x', s > 0 ? w - t : -w, s > 0 ? w : -w + t, S);
        // the timber along the front edge, the arm board, the folding table, the handle outside
        K.rohr(
          'laerche',
          S.slice(2, 11).map(([y, z]) => [s * (w - t / 2), y + 0.004, z]),
          0.017,
          { seg: 26, rad: 6 }
        );
        K.box('laerche', s > 0 ? w - 0.055 : -w - 0.012, s > 0 ? w + 0.012 : -w + 0.055, 0.03, 0.345, 0.598, 0.618, {
          r: 0.006,
          g: 'y',
        });
        K.box('laerche', s > 0 ? w - 0.25 : -w + t, s > 0 ? w - t : -w + 0.25, -0.2, 0.12, 0.69, 0.706, {
          r: 0.005,
          g: 'y',
        });
        K.ring('laerche', [s * (w + 0.008), -0.08, 0.42], 0.06, 0.011, 'x', { seg: 10, rad: 5, bogen: 180, a0: 180 });
        K.box('laerche', s > 0 ? w - 0.05 : -w + 0.01, s > 0 ? w - 0.01 : -w + 0.05, -0.4, 0.33, 0, 0.07, { g: 'y' });
      }
      // back, roof, seat front; the roof and the back lined with the striped cloth
      const haut = [
        [-0.4, 0.07],
        [-0.47, 1.42],
        [-0.43, 1.52],
        [-0.32, 1.58],
        [0.02, 1.61],
        [0.15, 1.585],
        [0.23, 1.52],
        [0.24, 1.42],
      ];
      const bahn = (m, d, von, P) =>
        K.tuch(
          m,
          2,
          P.length - von,
          (u, v) => {
            const i = von + round(v * (P.length - 1 - von)),
              a = P[max(0, i - 1)],
              b = P[min(P.length - 1, i + 1)],
              l = hypot(b[0] - a[0], b[1] - a[1]);
            return [(u - 0.5) * 2 * (w - t), P[i][0] + ((b[1] - a[1]) / l) * d, P[i][1] - ((b[0] - a[0]) / l) * d];
          },
          { uv: [2 * w, 2.3] }
        );
      bahn('korbweide', 0, 0, haut);
      bahn('streifen', 0.022, 1, haut);
      K.box('korbweide', -w + t, w - t, 0.29, 0.325, 0.07, 0.4, { g: 'x' });
      K.box('laerche', -w + t, w - t, 0.28, 0.34, 0.395, 0.42, { r: 0.006, g: 'x' });
      K.box('laerche', -w + t, w - t, -0.36, 0.3, 0.38, 0.4, { g: 'x' });
      // seat, back, two rolls for the neck
      polster(K, 'streifen', 1.1, 0.62, 0.11, eben(0, -0.03, 0.4));
      polster(K, 'streifen', 1.1, 0.78, 0.09, steh(0, -0.3, 0.5, 6, 0.78));
      for (const s of [-1, 1])
        polster(K, 'streifen', 0.42, 0.16, 0.085, steh(s * 0.27, -0.33, 1.2, 5, 0.16), { nu: 10 });
      // the two foot rests drawn out below, each with its cushion
      for (const s of [-1, 1]) {
        const x = s * 0.27;
        K.box('korbweide', x - 0.23, x + 0.23, 0.36, 0.68, 0.06, 0.29, { g: 'x' });
        K.box('laerche', x - 0.235, x + 0.235, 0.355, 0.685, 0.285, 0.3, { g: 'x' });
        for (const y of [0.4, 0.64]) K.box('laerche', x - 0.2, x + 0.2, y - 0.02, y + 0.02, 0, 0.06, { g: 'x' });
        polster(K, 'streifen', 0.45, 0.32, 0.07, eben(x, 0.52, 0.3), { nu: 10 });
      }
      H.kissen(K, 'al_blau', [0.3, -0.16, 0.58], 0.38, 0.38, 0.12, R, { n: 6, kipp: [['x', 66, [0.3, -0.16, 0.58]]] });
    },
    // ---------------------------------------------------------------- the garden swing ----------------------------------------------------------------
    alschaukelbank: (K, par, { zufall }) => {
      const R = zufall(29),
        w = 0.86,
        zo = 1.56,
        m = 'al_dunkel';
      for (const s of [-1, 1]) {
        const x = s * w;
        K.rohr(
          m,
          [
            [x, -0.6, 0.02],
            [x, -0.52, 0.2],
            [x, -0.1, zo - 0.06],
            [x, 0, zo],
            [x, 0.1, zo - 0.06],
            [x, 0.52, 0.2],
            [x, 0.6, 0.02],
          ],
          0.021,
          { seg: 22, rad: 7 }
        );
        K.rund(m, [x, -0.4, 0.62], [x, 0.4, 0.62], 0.014, { seg: 6 });
        for (const y of [-0.6, 0.6]) K.box(m, x - 0.03, x + 0.03, y - 0.05, y + 0.05, 0, 0.022);
        // the arm that carries the canopy
        K.rohr(
          m,
          [
            [x, -0.56, zo + 0.02],
            [x, 0, zo + 0.09],
            [x, 0.56, zo + 0.02],
          ],
          0.012,
          { seg: 8, rad: 6 }
        );
        K.rund(m, [x, 0, zo - 0.02], [x, 0, zo + 0.09], 0.012, { seg: 6 });
      }
      K.rund(m, [-w, 0, zo], [w, 0, zo], 0.021, { seg: 8 });
      K.rund(m, [-w, -0.56, 0.06], [w, -0.56, 0.06], 0.016, { seg: 7 });
      for (const y of [-0.56, 0.56]) K.rund(m, [-w - 0.02, y, zo + 0.02], [w + 0.02, y, zo + 0.02], 0.011, { seg: 6 });
      // the canopy with its valance
      K.tuch('al_dach', 17, 9, (u, v) => {
        const x = (u - 0.5) * 2 * (w + 0.05);
        if (v < 0.13 || v > 0.87) {
          const s = v < 0.5 ? -1 : 1,
            f = v < 0.01 || v > 0.99 ? 1 : 0;
          return [x, s * (0.58 + 0.012 * f), zo + 0.03 - f * (0.13 + 0.022 * cos(u * 16 * PI))];
        }
        const q = (v - 0.125) / 0.75;
        return [x, (q - 0.5) * 1.16, zo + 0.032 + 0.075 * sin(q * PI) - 0.01 * sin(u * PI)];
      });
      // the bench hangs on four rods from the bar: it swings a little in the wind
      const zs = 0.43;
      K.teil('wiegt', [0, 0, zo]);
      for (const s of [-1, 1]) {
        const x = s * (w - 0.075);
        K.rund(m, [x, 0.0, zo - 0.02], [x, 0.24, zs + 0.24], 0.008, { seg: 6, offen: true });
        K.rund(m, [x, 0.0, zo - 0.02], [x, -0.3, zs + 0.36], 0.008, { seg: 6, offen: true });
        K.rohr(
          m,
          [
            [x, 0.3, zs - 0.02],
            [x, 0.29, zs + 0.22],
            [x, 0.1, zs + 0.25],
            [x, -0.3, zs + 0.25],
          ],
          0.014,
          { seg: 10, rad: 6 }
        );
        K.rohr(
          m,
          [
            [x, 0.3, zs - 0.02],
            [x, -0.24, zs - 0.05],
            [x, -0.42, zs + 0.52],
          ],
          0.014,
          { seg: 9, rad: 6 }
        );
        K.box('laerche', x - 0.026, x + 0.026, -0.22, 0.28, zs + 0.258, zs + 0.28, { r: 0.006, g: 'y' });
      }
      K.rund(m, [-w + 0.075, 0.3, zs - 0.02], [w - 0.075, 0.3, zs - 0.02], 0.014, { seg: 6 });
      K.rund(m, [-w + 0.075, -0.42, zs + 0.52], [w - 0.075, -0.42, zs + 0.52], 0.014, { seg: 6 });
      K.tuch(m, 2, 3, (u, v) => [
        (u - 0.5) * 2 * (w - 0.08),
        [0.3, -0.24, -0.42][round(v * 2)],
        zs + [-0.02, -0.05, 0.52][round(v * 2)] + 0.0,
      ]);
      for (const s of [-1, 0, 1]) {
        polster(
          K,
          'leinensalbei',
          0.505,
          0.54,
          0.1,
          (x, y, z) => [s * 0.515 + x, 0.045 + y, zs - 0.03 + z + (y + 0.27) * 0.05],
          { nu: 12 }
        );
        polster(K, 'leinensalbei', 0.505, 0.55, 0.09, steh(s * 0.515, -0.245, zs + 0.05, 17, 0.55), { nu: 12 });
      }
      H.kissen(K, 'leinen', [-0.55, -0.1, zs + 0.17], 0.4, 0.4, 0.12, R, {
        n: 6,
        kipp: [['x', 62, [-0.55, -0.1, zs + 0.17]]],
      });
      K.teil();
    },
    // ---------------------------------------------------------------- the lounge corner ----------------------------------------------------------------
    // a long side of three seats, a short one of one more, the low table before them
    allounge: (K, par, { zufall }) => {
      const R = zufall(53),
        X0 = -1.1,
        X1 = 1.1,
        Y0 = -0.95,
        T = 0.76, // how deep a seat is
        YE = 0.75, // where the short side ends
        zr = 0.27,
        P = 'al_polster';
      const zarge = (x0, x1, y0, y1) => {
        K.box('laerche', x0, x1, y1 - 0.03, y1, zr - 0.12, zr, { r: 0.006, g: 'x' });
        K.box('laerche', x0, x1, y0, y0 + 0.03, zr - 0.12, zr, { r: 0.006, g: 'x' });
        K.box('laerche', x0, x0 + 0.03, y0 + 0.03, y1 - 0.03, zr - 0.12, zr, { r: 0.006, g: 'y' });
        K.box('laerche', x1 - 0.03, x1, y0 + 0.03, y1 - 0.03, zr - 0.12, zr, { r: 0.006, g: 'y' });
        K.box('al_dunkel', x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, zr - 0.03, zr - 0.01);
      };
      zarge(X0, X1, Y0, Y0 + T);
      zarge(X0, X0 + T, Y0 + T, YE);
      const bein = (x, y, h = zr - 0.12) =>
        K.box('laerche', x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, h, { r: 0.006, g: 'z' });
      for (const [x, y] of [
        [X0 + 0.05, Y0 + 0.05],
        [X1 - 0.05, Y0 + 0.05],
        [X1 - 0.05, Y0 + T - 0.05],
        [X0 + T - 0.05, Y0 + T - 0.05],
        [X0 + 0.05, YE - 0.05],
        [X0 + T - 0.05, YE - 0.05],
      ])
        bein(x, y);
      // backs of three boards on posts, an arm at the right end
      for (let i = 0; i < 3; i++) {
        const z = 0.36 + i * 0.105;
        K.box('laerche', X0, X1, Y0, Y0 + 0.022, z, z + 0.088, { r: 0.005, g: 'x' });
        K.box('laerche', X0, X0 + 0.022, Y0 + 0.022, YE, z, z + 0.088, { r: 0.005, g: 'y' });
        if (i < 2) K.box('laerche', X1 - 0.022, X1, Y0 + 0.022, Y0 + T - 0.02, z, z + 0.088, { r: 0.005, g: 'y' });
      }
      for (const [x, y] of [
        [X0 + 0.045, Y0 + 0.045],
        [-0.02, Y0 + 0.045],
        [X1 - 0.045, Y0 + 0.045],
        [X0 + 0.045, YE - 0.05],
        [X0 + 0.045, -0.06],
      ])
        K.box('laerche', x - 0.022, x + 0.022, y - 0.022, y + 0.022, zr, 0.66, { r: 0.005, g: 'z' });
      K.box('laerche', X1 - 0.045, X1 - 0.001, Y0 + T - 0.07, Y0 + T - 0.026, zr, 0.553, { r: 0.005, g: 'z' });
      K.box('laerche', X1 - 0.075, X1 + 0.012, Y0, Y0 + T, 0.553, 0.578, { r: 0.008, g: 'y' });
      // cushions: seats, backs
      const sx = (X1 - 0.04 - (X0 + 0.04)) / 3,
        zk = zr + 0.13;
      for (let i = 0; i < 3; i++) {
        const x = X0 + 0.04 + (i + 0.5) * sx;
        polster(K, P, sx - 0.008, T - 0.05, 0.13, eben(x, Y0 + T / 2 + 0.02, zr), { nu: 12 });
        polster(K, P, i ? sx - 0.02 : sx - 0.16, 0.36, 0.13, steh(i ? x : x + 0.07, Y0 + 0.055, zk - 0.005, 10, 0.36), {
          nu: 12,
        });
      }
      polster(K, P, T - 0.05, YE - Y0 - T - 0.02, 0.13, eben(X0 + T / 2 + 0.02, (Y0 + T + YE) / 2, zr), { nu: 12 });
      for (const [y, l] of [
        [Y0 + T / 2 + 0.03, T - 0.16],
        [(Y0 + T + YE) / 2, YE - Y0 - T - 0.04],
      ]) {
        const f = steh(0, X0 + 0.055, zk - 0.005, 10, 0.36);
        polster(
          K,
          P,
          l,
          0.36,
          0.13,
          (x, q, z) => {
            const p = f(x, q, z);
            return [p[1], y - p[0], p[2]];
          },
          { nu: 12 }
        );
      }
      const kiss = (m, x, y, a, z) =>
        H.kissen(K, m, [x, y, zk + 0.02], 0.42, 0.42, 0.13, R, {
          n: 6,
          kipp: [
            ['x', 64, [x, y, zk + 0.02]],
            ['z', a, [x, y, zk]],
          ],
        });
      kiss('leinensalbei', 0.72, Y0 + 0.31, 8);
      kiss('sz_rost', -0.62, Y0 + 0.4, 44);
      // the table
      const c = [0.36, 0.34];
      for (let i = 0; i < 5; i++)
        K.box(
          'laerche',
          c[0] - 0.46,
          c[0] + 0.46,
          c[1] - 0.3 + i * 0.121,
          c[1] - 0.3 + i * 0.121 + 0.114,
          0.315,
          0.34,
          { r: 0.006, g: 'x' }
        );
      for (const y of [-0.24, 0.24])
        K.box('laerche', c[0] - 0.4, c[0] + 0.4, c[1] + y - 0.015, c[1] + y + 0.015, 0.25, 0.315, { g: 'x' });
      for (const sx2 of [-1, 1]) for (const sy of [-1, 1]) bein(c[0] + sx2 * 0.4, c[1] + sy * 0.24, 0.315);
      K.dreh(
        'keramik',
        [c[0] - 0.12, c[1] + 0.04, 0.34],
        [
          [0.07, 0],
          [0.13, 0.05],
          [0.135, 0.062],
          [0.125, 0.06],
          [0.06, 0.02],
          [0, 0.018],
        ],
        { seg: 18 }
      );
      for (const [x, y, m] of [
        [-0.03, 0.02, 'zitrone'],
        [0.035, -0.02, 'zitrone'],
        [0.0, 0.05, 'apfelgruen'],
      ])
        K.kugel(m, [c[0] - 0.12 + x, c[1] + 0.04 + y, 0.4], 0.036, { seg: [9, 7] });
    },
    // ---------------------------------------------------------------- the shade sail ----------------------------------------------------------------
    // four posts, two high and two low across from each other: the cloth is stretched to a saddle, the rain runs off at its low corners
    alsegel: K => {
      const a = 1.86,
        zh = 2.62,
        zn = 2.12,
        E = [
          [-a, -a, zh],
          [a, -a, zn],
          [a, a, zh],
          [-a, a, zn],
        ],
        n = 15;
      K.tuch(
        'al_segel',
        n,
        n,
        (u, v) => {
          // the edges drawn in like a sail's, the more the farther from a corner
          const x = 2 * u - 1,
            y = 2 * v - 1,
            k = 1.72 - 0.24 * (1 - x * x),
            l = 1.72 - 0.24 * (1 - y * y),
            z = (1 - u) * (1 - v) * zh + u * (1 - v) * zn + u * v * zh + (1 - u) * v * zn - 0.02;
          return [x * l, y * k, z];
        },
        { uv: [3.4, 3.4] }
      );
      // seams that run out to the corners' rings
      for (const [x, y, z] of E) {
        const s = [Math.sign(x), Math.sign(y)],
          f = [x + s[0] * 0.16, y + s[1] * 0.16],
          o = [x + s[0] * 0.02, y + s[1] * 0.02, z + 0.1];
        K.rund('al_dunkel', [f[0], f[1], 0], o, 0.034, { seg: 10 });
        K.box('al_dunkel', f[0] - 0.09, f[0] + 0.09, f[1] - 0.09, f[1] + 0.09, 0, 0.012);
        K.rund('blank', [s[0] * 1.7, s[1] * 1.7, z - 0.02], [x + s[0] * 0.02, y + s[1] * 0.02, z + 0.03], 0.006, {
          seg: 5,
        });
        K.ring('blank', [s[0] * 1.705, s[1] * 1.705, z - 0.02], 0.022, 0.005, 'z', { seg: 10, rad: 4 });
      }
    },
    // ---------------------------------------------------------------- the gas grill ----------------------------------------------------------------
    algasgrill: K => {
      const b = 0.36,
        t = 0.26,
        zk = 0.86;
      // the cabinet on its rollers, two doors, the tray with the knobs
      K.box('al_dunkel', -b, b, -t, t, 0.1, zk - 0.12, { r: 0.006 });
      for (const s of [-1, 1]) {
        K.box('al_dunkel3', s > 0 ? 0.006 : -b + 0.012, s > 0 ? b - 0.012 : -0.006, t, t + 0.014, 0.13, zk - 0.16);
        K.rund('blank', [s * 0.035, t + 0.035, 0.42], [s * 0.035, t + 0.035, 0.64], 0.007, { seg: 7 });
        for (const z of [0.43, 0.63])
          K.rund('blank', [s * 0.035, t + 0.01, z], [s * 0.035, t + 0.035, z], 0.005, { seg: 5 });
        for (const y of [-t + 0.06, t - 0.06])
          K.rund('gummi', [s * (b - 0.05) - 0.014, y, 0.045], [s * (b - 0.05) + 0.014, y, 0.045], 0.045, { seg: 12 });
        // the side boards
        K.box(
          'blank',
          s > 0 ? b + 0.01 : -b - 0.32,
          s > 0 ? b + 0.32 : -b - 0.01,
          -t + 0.03,
          t - 0.02,
          zk - 0.03,
          zk - 0.005,
          { r: 0.006, g: 'x' }
        );
        K.stab('al_dunkel', [s * b, 0, zk - 0.16], [s * (b + 0.24), 0, zk - 0.03], 0.02, 0.02);
      }
      K.prisma('blank', 'x', -b - 0.005, b + 0.005, [
        [-t, zk - 0.12],
        [t + 0.03, zk - 0.12],
        [t + 0.055, zk - 0.02],
        [t + 0.02, zk],
        [-t, zk],
      ]);
      for (let i = 0; i < 4; i++) {
        const x = -0.24 + i * 0.16;
        K.rund('al_schwarz', [x, t + 0.035, zk - 0.07], [x, t + 0.075, zk - 0.06], 0.025, { seg: 12, w2: 0.021 });
        K.box('al_rot', x - 0.003, x + 0.003, t + 0.072, t + 0.079, zk - 0.06, zk - 0.04);
      }
      // the hood: half a barrel, a bar as handle, the thermometer
      const n = 12,
        prof = Array.from({ length: n + 1 }, (_, i) => {
          const w = (i / n) * PI;
          return [-cos(w) * (t + 0.01), zk + 0.02 + pow(sin(w), 0.62) * 0.27];
        });
      K.tuch('al_dunkel3', 2, n + 1, (u, v) => [(0.5 - u) * 2 * (b - 0.004), ...prof[round(v * n)]]);
      for (const s of [-1, 1])
        K.prisma('blank', 'x', s > 0 ? b - 0.005 : -b - 0.012, s > 0 ? b + 0.012 : -b + 0.005, prof);
      K.box('blank', -b, b, -t, t + 0.01, zk, zk + 0.022, { r: 0.004 });
      K.rund('blank', [-0.27, t + 0.065, zk + 0.13], [0.27, t + 0.065, zk + 0.13], 0.011, { seg: 9 });
      for (const s of [-1, 1])
        K.rund('blank', [s * 0.24, t - 0.02, zk + 0.14], [s * 0.24, t + 0.065, zk + 0.13], 0.007, { seg: 6 });
      K.rund('blank', [0, t - 0.06, zk + 0.215], [0, t - 0.012, zk + 0.232], 0.036, { seg: 16 });
      K.scheibe('zifferblatt', [0, t - 0.0095, zk + 0.2325], 0.031, 'y', {
        kipp: [['x', -19, [0, t - 0.012, zk + 0.232]]],
      });
      // tongs on the side board, a towel on the rail
      K.stab('al_schwarz', [b + 0.1, -0.14, zk + 0.004], [b + 0.16, 0.16, zk + 0.004], 0.016, 0.008);
      K.stab('al_schwarz', [b + 0.14, -0.14, zk + 0.004], [b + 0.17, 0.16, zk + 0.004], 0.016, 0.008);
      K.tuch(
        'streifen',
        5,
        5,
        (u, v) => [
          -b - 0.26 + u * 0.2,
          [t - 0.13, t - 0.018, t - 0.008, t - 0.006, t - 0.004][round(v * 4)] + 0.006 * sin(u * 9),
          [zk - 0.001, zk - 0.001, zk - 0.03, zk - 0.16, zk - 0.3][round(v * 4)],
        ],
        { uv: [0.2, 0.42] }
      );
    },
    // ---------------------------------------------------------------- the rotary dryer ----------------------------------------------------------------
    alspinne: (K, par, { zufall }) => {
      const R = zufall(71),
        zn = 1.2,
        zs = 1.84,
        a = 1.02;
      K.rund('zink', [0, 0, 0], [0, 0, zs + 0.06], 0.024, { seg: 10 });
      K.rund('al_dunkel', [0, 0, zn - 0.06], [0, 0, zn + 0.05], 0.043, { seg: 10 });
      K.rund('al_dunkel', [0, 0, zs - 0.02], [0, 0, zs + 0.075], 0.036, { seg: 10 });
      K.rund('al_dunkel', [0, 0, 0], [0, 0, 0.05], 0.036, { seg: 10 });
      const E = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ];
      const am = (e, q) => [e[0] * a * q, e[1] * a * q, zn + (zs - 0.05 - zn) * q];
      for (const e of E) {
        K.stab('zink', am(e, 0.02), am(e, 1), 0.02, 0.014);
        const m = am(e, 0.45);
        K.stab('zink', [e[0] * 0.02, e[1] * 0.02, zs], m, 0.014, 0.01);
        K.kugel('al_dunkel', am(e, 1), 0.016, { seg: [6, 4] });
      }
      for (let i = 0; i < 7; i++) {
        const q = 0.34 + i * 0.106;
        for (let k = 0; k < 4; k++)
          K.rund('al_weiss', am(E[k], q), am(E[(k + 1) % 4], q), 0.0022, { seg: 3, offen: true });
      }
      // the washing: front, right, behind, on lines of their own
      const seil = q => zn + (zs - 0.05 - zn) * q,
        L = q => a * q;
      waesche(K, 'stoffhell', [-0.36, L(0.976), seil(0.976)], 'x', 0.62, 0.95, R);
      waesche(K, 'al_rosa', [0.42, L(0.976), seil(0.976)], 'x', 0.5, 0.72, R);
      hemd(K, 'al_hellblau', [-0.1, L(0.764), seil(0.764)], 'x', 0.95, R);
      hemd(K, 'stoffrot', [0.42, L(0.764), seil(0.764)], 'x', 0.62, R);
      waesche(K, 'streifen', [L(0.976), 0.1, seil(0.976)], 'y', 0.7, 0.9, R);
      waesche(K, 'al_hellblau', [L(0.764), -0.34, seil(0.764)], 'y', 0.42, 0.5, R);
      hemd(K, 'sz_senf', [L(0.764), 0.3, seil(0.764)], 'y', 0.66, R);
      waesche(K, 'stoffhell', [0.14, -L(0.976), seil(0.976)], 'x', 1.24, 1.02, R);
      waesche(K, 'sz_salbei', [-L(0.87), -0.12, seil(0.87)], 'y', 0.66, 0.88, R);
    },
    // ---------------------------------------------------------------- bins ----------------------------------------------------------------
    // one wheelie bin of 120 litres: a dark body, the lid in the colour of what goes in
    altonne: (K, par) => {
      const m = 'al_tonne';
      koffer(K, m, [-0.19, 0.19, -0.17, 0.22], 0.03, [-0.235, 0.235, -0.24, 0.255], 0.86, { oben: false });
      K.box(m, -0.255, 0.255, -0.26, 0.275, 0.845, 0.875, { r: 0.008 });
      // the lid, domed, its rim over the body
      K.netz(
        par.d || m,
        [
          -0.25, -0.27, 0.875, 0.25, -0.27, 0.875, 0.25, 0.285, 0.875, -0.25, 0.285, 0.875, -0.25, -0.27, 0.9, 0.25,
          -0.27, 0.9, 0.25, 0.285, 0.893, -0.25, 0.285, 0.893, -0.2, -0.2, 0.935, 0.2, -0.2, 0.935, 0.2, 0.2, 0.92,
          -0.2, 0.2, 0.92,
        ],
        [
          0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 9, 4, 9, 8, 5, 6, 10, 5, 10, 9,
          6, 7, 11, 6, 11, 10, 7, 4, 8, 7, 8, 11, 8, 9, 10, 8, 10, 11,
        ],
        { flach: true }
      );
      K.rund(m, [-0.19, -0.315, 0.845], [0.19, -0.315, 0.845], 0.014, { seg: 8 });
      for (const s of [-1, 1]) {
        K.box(m, s * 0.19 - 0.016, s * 0.19 + 0.016, -0.325, -0.235, 0.83, 0.862);
        K.rund('gummi', [s * 0.2, -0.23, 0.1], [s * 0.245, -0.23, 0.1], 0.1, { seg: 16 });
        K.rund('zink', [s * 0.245, -0.23, 0.1], [s * 0.249, -0.23, 0.1], 0.045, { seg: 10 });
        for (const z of [0.3, 0.5])
          K.box(m, s * (0.206 + z * 0.054) - 0.008, s * (0.206 + z * 0.054) + 0.008, -0.1, 0.14, z, z + 0.02);
      }
      K.rund(m, [-0.2, -0.23, 0.1], [0.2, -0.23, 0.1], 0.012, { seg: 6 });
      K.box(m, -0.14, 0.14, 0.235, 0.262, 0.72, 0.8, { r: 0.006 });
      K.box('al_weiss', -0.07, 0.07, 0.2365, 0.2425, 0.5, 0.56);
    },
    // the box round them: boards with a gap between, a door for each bin, stonecrop on the lid
    altonnenbox: (K, par, { zufall }) => {
      const R = zufall(61 + (par.n || 2)),
        n = par.n || 2,
        W = 0.69 * n + 0.07,
        hw = W / 2,
        t = 0.43,
        h = 1.16,
        b = 0.074,
        f = 0.012,
        zeilen = 13;
      K.box('al_tief', -hw + 0.045, hw - 0.045, -t + 0.03, t - 0.045, 0.05, h - 0.02);
      for (let i = 0; i <= n; i++) {
        const x = -hw + 0.03 + (i * (W - 0.06)) / n;
        K.box('al_dunkel', x - 0.03, x + 0.03, t - 0.06, t, 0, h);
        if (i === 0 || i === n) K.box('al_dunkel', x - 0.03, x + 0.03, -t, -t + 0.06, 0, h);
      }
      for (let k = 0; k < zeilen; k++) {
        const z = 0.05 + k * (b + f);
        for (const s of [-1, 1])
          K.box('laerche', s > 0 ? hw - 0.02 : -hw, s > 0 ? hw : -hw + 0.02, -t + 0.062, t - 0.062, z, z + b, {
            g: 'y',
          });
        K.box('laerche', -hw + 0.062, hw - 0.062, -t, -t + 0.02, z, z + b, { g: 'x' });
        for (let i = 0; i < n; i++) {
          const x = -hw + 0.03 + (i * (W - 0.06)) / n,
            x2 = -hw + 0.03 + ((i + 1) * (W - 0.06)) / n;
          K.box('laerche', x + 0.036, x2 - 0.036, t - 0.024, t - 0.004, z, z + b, { g: 'x' });
        }
      }
      for (let i = 0; i < n; i++) {
        const x2 = -hw + 0.03 + ((i + 1) * (W - 0.06)) / n - 0.1;
        K.rund('al_dunkel', [x2, t + 0.03, 0.6], [x2, t + 0.03, 0.78], 0.008, { seg: 7 });
        for (const z of [0.61, 0.77]) K.rund('al_dunkel', [x2, t - 0.01, z], [x2, t + 0.03, z], 0.006, { seg: 5 });
      }
      // the tray on top and what grows in it
      K.box('al_dunkel', -hw - 0.03, hw + 0.03, -t - 0.03, t + 0.035, h, h + 0.085);
      K.tuch('al_moos', 9, 5, (u, v) => {
        const x = (u - 0.5) * 2 * (hw + 0.012),
          y = (0.5 - v) * 2 * (t + 0.014),
          r = u === 0 || u === 1 || v === 0 || v === 1;
        return [x, y, h + 0.08 + (r ? 0.004 : 0.012 + R() * 0.022)];
      });
      const M = { al_sedum: [], sz_thymian: [], blatthell: [], al_sedumrot: [] },
        N = Object.keys(M);
      for (let i = 0; i < 130 * n; i++) {
        const g = pow(R(), 1.4),
          m = N[min(3, Math.floor(g * 4))];
        M[m].push([
          (R() - 0.5) * 2 * (hw - 0.01),
          (R() - 0.5) * 2 * (t - 0.01),
          h + 0.088,
          R() * 360,
          35 + R() * 50,
          0.05 + R() * 0.045,
          R() * 180,
        ]);
      }
      for (const m of N) K.blatt(m, 'klein', M[m]);
      const B = [];
      for (let i = 0; i < 22 * n; i++)
        B.push([
          (R() - 0.5) * 2 * (hw - 0.04),
          (R() - 0.5) * 2 * (t - 0.04),
          h + 0.135 + R() * 0.03,
          160 + R() * 40,
          80,
          0.018,
          R() * 90,
        ]);
      K.blatt('al_rosa', 'stern', B);
    },
    // ---------------------------------------------------------------- the bicycles ----------------------------------------------------------------
    alraeder: K => {
      // the rack: bows of tube on two rails
      const y0 = 0.33;
      for (const y of [y0 - 0.05, y0 + 0.5]) K.rund('zink', [-0.62, y, 0.02], [0.62, y, 0.02], 0.016, { seg: 7 });
      for (const x of [-0.36, -0.28, 0.28, 0.36])
        K.rohr(
          'zink',
          [
            [x, y0 - 0.05, 0.02],
            [x, y0 + 0.02, 0.34],
            [x, y0 + 0.22, 0.44],
            [x, y0 + 0.43, 0.34],
            [x, y0 + 0.5, 0.02],
          ],
          0.0085,
          { seg: 12, rad: 5 }
        );
      fahrrad(K, -0.32, 0, 1, 'lackpetrol', { korb: true, traeger: true });
      fahrrad(K, 0.32, 0.12, 0.74, 'al_rot', { r: 0.34, herren: true });
    },
    // ---------------------------------------------------------------- the letter box ----------------------------------------------------------------
    albriefkasten: K => {
      const z = 1.02;
      K.box('al_dunkel', -0.03, 0.03, -0.075, -0.015, 0, 1.42, { r: 0.004 });
      K.box('al_dunkel', -0.1, 0.1, -0.12, 0.03, 0, 0.012);
      K.box('al_dunkel3', -0.185, 0.185, -0.015, 0.13, z, z + 0.34, { r: 0.008 });
      // the flap with its slot, the lock, the name
      K.box('blank', -0.165, 0.165, 0.128, 0.137, z + 0.225, z + 0.305, { r: 0.003 });
      K.box('al_schwarz', -0.155, 0.155, 0.13, 0.1375, z + 0.213, z + 0.223);
      K.box('al_weiss', -0.06, 0.06, 0.1285, 0.1325, z + 0.13, z + 0.165);
      K.rund('blank', [0.125, 0.128, z + 0.147], [0.125, 0.137, z + 0.147], 0.012, { seg: 10 });
      // the tube for the newspaper, one in it
      K.box('al_dunkel3', -0.185, 0.185, -0.015, 0.13, z - 0.13, z - 0.122);
      for (const s of [-1, 1])
        K.box('al_dunkel3', s > 0 ? 0.177 : -0.185, s > 0 ? 0.185 : -0.177, -0.015, 0.13, z - 0.13, z);
      K.rund('papier', [-0.17, 0.055, z - 0.075], [0.21, 0.06, z - 0.07], 0.04, { seg: 12 });
      // the plate with the number of the house
      K.box('al_dunkel3', -0.1, 0.1, -0.015, -0.003, 1.39, 1.58, { r: 0.004 });
      const s = (x0, x1, a, b) => K.box('al_weiss', x0, x1, -0.004, 0.002, a, b);
      // … a 1 and a 2
      s(0.036, 0.052, 1.425, 1.545);
      K.stab('al_weiss', [0.066, -0.001, 1.518], [0.044, -0.001, 1.54], 0.006, 0.014, { u: [0.5, 0, 0.8] });
      K.ring('al_weiss', [-0.032, -0.001, 1.51], 0.026, 0.0078, 'y', { seg: 10, rad: 4, bogen: 200, a0: -10 });
      K.stab('al_weiss', [-0.056, -0.001, 1.504], [-0.01, -0.001, 1.434], 0.006, 0.014, { u: [0.8, 0, 0.5] });
      s(-0.062, -0.003, 1.425, 1.44);
    },
    // ---------------------------------------------------------------- the heat pump ----------------------------------------------------------------
    // the outdoor unit of a new house on its slab: slats before the fan, the coils behind, two pipes in their cover down to the ground
    alpumpe: K => {
      const w = 0.55,
        t = 0.2,
        z0 = 0.14,
        h = 1.02,
        xf = -0.16,
        zf = 0.6;
      K.box('steinplatte', -w - 0.02, w + 0.02, -0.25, 0.25, 0, 0.09, { r: 0.008 });
      for (const x of [-0.4, 0.4]) K.box('gummi', x - 0.04, x + 0.04, -t - 0.02, t + 0.02, 0.09, z0);
      // the case: back half closed, in front a dark hollow behind the slats
      K.box('al_dunkel', -w, w, -t + 0.02, t - 0.1, z0, h - 0.03, { r: 0.012 });
      K.box('al_tief', -w + 0.03, w - 0.03, t - 0.1, t - 0.09, z0 + 0.03, h - 0.06);
      for (const s of [-1, 1])
        K.box('al_dunkel', s > 0 ? w - 0.03 : -w, s > 0 ? w : -w + 0.03, t - 0.11, t, z0, h - 0.03, { r: 0.008 });
      K.box('al_dunkel', -w, w, t - 0.11, t, z0, z0 + 0.035, { r: 0.008 });
      K.box('al_dunkel3', -w - 0.012, w + 0.012, -t + 0.005, t + 0.012, h - 0.035, h, { r: 0.012 });
      // the fan: a ring, seven blades, the hub
      K.ring('al_dunkel', [xf, t - 0.06, zf], 0.325, 0.014, 'y', { seg: 28, rad: 5 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU,
          c = [cos(a), sin(a)],
          q = [cos(a + 0.42), sin(a + 0.42)],
          p = (r, k, y) => [xf + k[0] * r, y, zf + k[1] * r];
        K.netz(
          'al_dunkel2',
          [...p(0.06, c, t - 0.075), ...p(0.06, q, t - 0.05), ...p(0.31, q, t - 0.05), ...p(0.31, c, t - 0.08)],
          [0, 1, 2, 0, 2, 3]
        );
      }
      K.rund('al_dunkel3', [xf, t - 0.09, zf], [xf, t - 0.035, zf], 0.07, { seg: 14, w2: 0.05 });
      for (let i = 0; i < 15; i++) {
        const z = z0 + 0.075 + i * 0.0505;
        K.box('al_dunkel3', -w + 0.028, w - 0.028, t - 0.018, t - 0.002, z, z + 0.017, { g: 'x' });
      }
      // the coils behind: a field of thin fins in its frame
      K.box('alu', -w + 0.05, w - 0.22, -t + 0.004, -t + 0.021, z0 + 0.05, h - 0.09);
      for (let i = 0; i < 28; i++) {
        const x = -w + 0.06 + i * 0.0302;
        K.box('zink', x, x + 0.006, -t - 0.002, -t + 0.005, z0 + 0.05, h - 0.09);
      }
      K.box('al_dunkel3', w - 0.2, w - 0.05, -t - 0.035, -t + 0.02, 0.09, 0.42, { r: 0.008 });
      // the isolating switch on its side
      K.box('al_weiss', w, w + 0.012, -0.06, 0.03, 0.7, 0.82, { r: 0.004 });
      K.box('al_rot', w + 0.012, w + 0.02, -0.025, -0.005, 0.735, 0.785);
    },
    // ---------------------------------------------------------------- the rabbits' hutch ----------------------------------------------------------------
    alstall: (K, par, { zufall }) => {
      const R = zufall(37),
        w = 0.74,
        t = 0.28,
        z0 = 0.3,
        zv = 0.98,
        zh = 0.86,
        xm = -0.22;
      for (const x of [-w, w])
        for (const y of [-t, t])
          K.box('laerche', x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0, y > 0 ? zv : zh, { r: 0.005, g: 'z' });
      K.box('laerche', xm - 0.018, xm + 0.018, t - 0.018, t + 0.018, z0, zv, { r: 0.005, g: 'z' });
      K.box('laerche', -w, w, -t, t, z0 - 0.018, z0, { g: 'x' });
      for (const z of [z0 - 0.05, zv - 0.05])
        K.box('laerche', -w - 0.022, w + 0.022, t - 0.015, t + 0.02, z, z + 0.05, { r: 0.005, g: 'x' });
      // the sleeping place: boards all round, a door with its bolt
      const bw = (ax, c, a, b, h) => {
        for (let i = 0, n = round((b - a) / 0.09); i < n; i++) {
          const p = a + ((b - a) * i) / n,
            q = a + ((b - a) * (i + 1)) / n - 0.004;
          if (ax === 'y') K.box('laerche', p, q, c, c + 0.014, z0, h, { g: 'z' });
          else K.box('laerche', c, c + 0.014, p, q, z0, h, { g: 'z' });
        }
      };
      bw('y', -t, -w, w, zh - 0.01);
      bw('x', -w - 0.004, -t, t, zh);
      bw('y', t + 0.006, -w + 0.025, xm - 0.02, zv - 0.06);
      K.box('laerche', -w + 0.05, xm - 0.05, t + 0.02, t + 0.032, z0 + 0.12, z0 + 0.17, { g: 'x' });
      K.box('laerche', -w + 0.05, xm - 0.05, t + 0.02, t + 0.032, zv - 0.2, zv - 0.15, { g: 'x' });
      K.box('al_dunkel', xm - 0.075, xm + 0.012, t + 0.034, t + 0.042, z0 + 0.3, z0 + 0.32);
      // the wall between them with its hole
      brettwand(K, 'laerche', 'x', xm - 0.007, 0.014, -t, t, z0, zh, {
        aus: [[-0.22, 0.02, z0 - 0.01, z0 + 0.26]],
        b: 0.09,
        f: 0.003,
      });
      // the run: wire in front and at the side, in frames
      const draht = (P, uv) => K.netz('al_draht', P.flat(), [0, 1, 2, 0, 2, 3], { uv });
      draht(
        [
          [xm, t, z0],
          [w, t, z0],
          [w, t, zv - 0.05],
          [xm, t, zv - 0.05],
        ],
        [0, 0, 0.96, 0, 0.96, 0.6, 0, 0.6]
      );
      draht(
        [
          [w, t, z0],
          [w, -t, z0],
          [w, -t, zh],
          [w, t, zv],
        ],
        [0, 0, 0.56, 0, 0.56, 0.56, 0, 0.66]
      );
      K.box('laerche', (xm + w) / 2 - 0.015, (xm + w) / 2 + 0.015, t - 0.012, t + 0.015, z0, zv - 0.05, { g: 'z' });
      // straw, bowl, bottle, two rabbits
      const S = [[], []];
      for (let i = 0; i < 90; i++)
        S[i % 2].push([
          xm + 0.04 + R() * (w - xm - 0.08),
          -t + 0.05 + R() * (2 * t - 0.1),
          z0 + 0.004 + R() * 0.02,
          R() * 360,
          R() * 16,
          0.09 + R() * 0.1,
          0,
        ]);
      K.blatt('al_stroh', 'halm', S[0]);
      K.blatt('al_strohhell', 'halm', S[1]);
      hase(K, 0.16, -0.02, z0 + 0.005, 1.0, 1, 'al_fellbraun');
      hase(K, 0.5, 0.08, z0 + 0.005, 2.3, 0.86, 'al_weiss');
      K.dreh(
        'ton',
        [0.33, 0.17, z0],
        [
          [0.045, 0],
          [0.06, 0.035],
          [0.05, 0.034],
          [0, 0.02],
        ],
        { seg: 12 }
      );
      // the roof: felt on boards, falling to the back, open a hand's breadth beyond every side
      K.stab('al_schindel', [0, -t - 0.07, zh + 0.008], [0, t + 0.09, zv + 0.038], 2 * w + 0.16, 0.018, {
        u: [0, -0.2, 1],
      });
      for (const s of [-1, 1])
        K.stab(
          'laerche',
          [s * (w + 0.07), -t - 0.07, zh - 0.012],
          [s * (w + 0.07), t + 0.09, zv + 0.018],
          0.016,
          0.05,
          { u: [0, -0.2, 1] }
        );
      // the ladder to the lawn
      const l = [
        [0.34, t + 0.02, z0],
        [0.34, t + 0.42, 0.012],
      ];
      K.stab('laerche', l[0], l[1], 0.17, 0.014, { u: [0, 0.6, 0.8] });
      for (let i = 1; i < 6; i++) {
        const q = i / 6;
        K.box(
          'laerche',
          0.26,
          0.42,
          l[0][1] + (l[1][1] - l[0][1]) * q - 0.008,
          l[0][1] + (l[1][1] - l[0][1]) * q + 0.008,
          l[0][2] + (l[1][2] - l[0][2]) * q + 0.004,
          l[0][2] + (l[1][2] - l[0][2]) * q + 0.018,
          { g: 'x' }
        );
      }
    },
    // ---------------------------------------------------------------- the kennel ----------------------------------------------------------------
    alhuette: K => {
      const w = 0.38,
        t = 0.46,
        z0 = 0.07,
        ze = 0.6,
        zf = 0.92,
        F = 'al_salbei',
        rand = z => (z > ze ? [-w * (1 - (z - ze) / (zf - ze)), w * (1 - (z - ze) / (zf - ze))] : [-w, w]),
        // the door, round at its top
        tor = [];
      for (let z = z0; z < 0.62; z += 0.1) {
        const h = z + 0.05 - 0.42,
          b = h > 0 ? sqrt(max(0, 0.17 * 0.17 - h * h)) : 0.17;
        if (b > 0.03) tor.push([-b, b, z + 0.001, z + 0.1]);
      }
      for (const x of [-w + 0.03, w - 0.03]) K.box('laerche', x - 0.03, x + 0.03, -t, t, 0, z0, { r: 0.006, g: 'y' });
      K.box('laerche', -w, w, -t, t, z0 - 0.02, z0, { g: 'x' });
      brettwand(K, F, 'y', t - 0.018, 0.018, -w, w, z0, zf, { aus: tor, rand, b: 0.1 });
      brettwand(K, F, 'y', -t, 0.018, -w, w, z0, zf, { rand, b: 0.1 });
      K.box('al_innen', -w + 0.02, w - 0.02, -t + 0.02, -t + 0.03, z0, ze);
      for (const s of [-1, 1])
        brettwand(K, F, 'x', s > 0 ? w - 0.018 : -w, 0.018, -t + 0.018, t - 0.018, z0, ze, { b: 0.1 });
      for (const x of [-w, w])
        for (const y of [-t, t])
          K.box('al_weiss', x - 0.017, x + 0.017, y - 0.017, y + 0.017, z0, ze + 0.01, { r: 0.004 });
      // the arch round the door
      K.ring('al_weiss', [0, t + 0.004, 0.42], 0.182, 0.015, 'y', { seg: 16, rad: 5, bogen: 180 });
      for (const s of [-1, 1])
        K.rund('al_weiss', [s * 0.182, t + 0.004, z0], [s * 0.182, t + 0.004, 0.42], 0.015, { seg: 6 });
      // the bone above it
      for (const s of [-1, 1])
        for (const q of [-1, 1])
          K.kugel('al_weiss', [s * 0.062, t + 0.01, 0.695 + q * 0.012], 0.016, { s: [1, 0.6, 1], seg: [8, 6] });
      K.box('al_weiss', -0.06, 0.06, t + 0.002, t + 0.018, 0.684, 0.706);
      // roof
      const g = (zf - ze) / w,
        l = hypot(1, g),
        n = 4,
        dx = w + 0.1;
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
          const x0 = s * dx * (1 - i / n),
            x1 = s * dx * (1 - (i + 1.1) / n),
            z = x => zf + 0.022 - abs(x) * g;
          K.stab(
            'al_schindel',
            [(x0 + x1) / 2, -t - 0.07, (z(x0) + z(x1)) / 2 + 0.005],
            [(x0 + x1) / 2, t + 0.09, (z(x0) + z(x1)) / 2 + 0.005],
            0.014,
            hypot(x1 - x0, z(x1) - z(x0)),
            { u: [-1 / l, 0, (s * g) / l] }
          );
        }
      K.box('al_schindel', -0.04, 0.04, -t - 0.075, t + 0.095, zf + 0.02, zf + 0.036, { r: 0.005, g: 'y' });
      // bowl and ball
      K.dreh(
        'blank',
        [0.3, t + 0.24, 0],
        [
          [0.11, 0],
          [0.085, 0.055],
          [0.078, 0.055],
          [0.07, 0.03],
          [0, 0.03],
        ],
        { seg: 16 }
      );
      K.kugel('al_rot', [-0.22, t + 0.2, 0.035], 0.035, { seg: [10, 7] });
    },
    // ---------------------------------------------------------------- a trellis with clematis ----------------------------------------------------------------
    alrank: (K, par, { zufall }) => {
      const R = zufall(83),
        w = 0.6,
        h = 1.8,
        z0 = 0.16;
      for (const s of [-1, 1]) {
        K.box('laerche', s * w - 0.035, s * w + 0.035, -0.035, 0.035, 0.05, h, { r: 0.006, g: 'z' });
        K.box('zink', s * w - 0.04, s * w + 0.04, -0.04, 0.04, 0, 0.1);
        K.box('zink', s * w - 0.05, s * w + 0.05, -0.05, 0.05, h, h + 0.012);
      }
      for (const z of [z0, h - 0.06])
        K.box('laerche', -w + 0.035, w - 0.035, -0.02, 0.02, z, z + 0.045, { r: 0.005, g: 'x' });
      for (let i = 1; i < 7; i++)
        K.box(
          'laerche',
          -w + 0.035 + i * 0.1614 - 0.011,
          -w + 0.035 + i * 0.1614 + 0.011,
          0.0,
          0.012,
          z0 + 0.04,
          h - 0.055,
          { g: 'z' }
        );
      for (let i = 1; i < 10; i++)
        K.box('laerche', -w + 0.035, w - 0.035, -0.012, 0.0, z0 + 0.02 + i * 0.156, z0 + 0.042 + i * 0.156, { g: 'x' });
      // two stems, leaves thick in the middle and thin to the sides, big flowers of six petals
      const mitte = (t, k) => [-0.36 + k * 0.6 + 0.16 * sin(t * 5 + k * 2) * t, 0.03 * cos(t * 9 + k)];
      for (const k of [0, 1])
        K.rohr(
          'holzzweig',
          Array.from({ length: 7 }, (_, i) => {
            const t = i / 6,
              m = mitte(t, k);
            return [m[0], m[1], t * (1.62 - k * 0.2)];
          }),
          0.007,
          { seg: 12, rad: 4 }
        );
      const L = [[], []],
        B = [],
        M = [];
      for (let i = 0; i < 150; i++) {
        const k = i % 2,
          t = 0.12 + 0.88 * pow(R(), 0.8),
          m = mitte(t, k),
          v = R() < 0.62 ? 1 : -1,
          x = max(-w + 0.02, min(w - 0.02, m[0] + (R() - 0.5) * (0.24 + 0.5 * t)));
        L[i % 2].push([
          x,
          v * (0.02 + R() * 0.045),
          t * (1.74 - k * 0.12),
          (v > 0 ? 180 : 0) + (R() - 0.5) * 130,
          20 - R() * 60,
          0.075 + R() * 0.05,
          (R() - 0.5) * 60,
        ]);
      }
      K.blatt('blatt', 'laub', L[0]);
      K.blatt('blattdunkel', 'laub', L[1]);
      const Z = [];
      for (let i = 0; i < 96; i++) {
        const k = i % 2,
          t = 0.1 + 0.9 * pow(R(), 0.8),
          m = mitte(t, k),
          x = max(-w + 0.1, min(w - 0.1, m[0] + (R() - 0.5) * (0.24 + 0.52 * t)));
        Z.push([
          x,
          (R() < 0.6 ? 1 : -1) * (0.012 + R() * 0.035),
          t * (1.7 - k * 0.12),
          90 + (R() - 0.5) * 70,
          (R() - 0.5) * 120,
          0.17 + R() * 0.1,
          90 + (R() - 0.5) * 40,
          R() * 360,
        ]);
      }
      K.karte('laubkarte', H.LAUB.busch, Z, { mitte: [0, 0, 1] });
      for (let i = 0; i < 26; i++) {
        const k = i % 2,
          t = 0.34 + 0.66 * R(),
          m = mitte(t, k),
          v = i % 5 ? 1 : -1,
          x = max(-w + 0.05, min(w - 0.05, m[0] + (R() - 0.5) * (0.2 + 0.5 * t))),
          z = t * (1.74 - k * 0.12),
          a = (v > 0 ? 180 : 0) + (R() - 0.5) * 50;
        B.push([x, v * 0.085, z, a, 90 - 78, 0.058 + R() * 0.014, R() * 90]);
        M.push([x, v * 0.097, z]);
      }
      // (a flower lies in its own plane: turned up to face the one who looks)
      for (const [x, y, z, a, , g, r] of B) blume(K, 'al_clematis', [x, y, z], a, g, r);
      for (const c of M) K.kugel('al_strohhell', c, 0.011, { seg: [5, 4] });
    },
    // ---------------------------------------------------------------- the awning ----------------------------------------------------------------
    // drawn out 2.30 m over the terrace: the case at the wall, two folded arms, the front bar with its valance, the crank
    almarkise: K => {
      const w = 1.75,
        y0 = -1.15,
        y1 = 1.13,
        zw = 0.76,
        zv = 0.25;
      K.dreh(
        'al_weiss',
        [-w, y0 + 0.1, zw],
        [
          [0, 0],
          [0.085, 0.002],
          [0.085, 2 * w - 0.002],
          [0, 2 * w],
        ],
        { ax: 'x', seg: 14 }
      );
      for (const x of [-w + 0.3, w - 0.3])
        K.box('al_weiss', x - 0.05, x + 0.05, y0, y0 + 0.1, zw - 0.11, zw + 0.08, { r: 0.006 });
      K.tuch(
        'markise',
        21,
        7,
        (u, v) => {
          const x = (u - 0.5) * 2 * (w - 0.03);
          return [
            x,
            y0 + 0.16 + v * (y1 - y0 - 0.17),
            zw + 0.062 + (zv + 0.035 - zw - 0.062) * v - 0.035 * sin(v * PI) * (1 - 0.35 * cos(u * TAU)),
          ];
        },
        { uv: [2 * w, 2.2] }
      );
      K.box('al_weiss', -w, w, y1 - 0.035, y1 + 0.02, zv - 0.03, zv + 0.045, { r: 0.012, g: 'x' });
      K.tuch(
        'markise',
        57,
        3,
        (u, v) => [
          (u - 0.5) * 2 * (w - 0.03),
          y1 + 0.004 + 0.012 * v * sin(u * 40),
          zv - 0.02 - v * (0.2 + 0.03 * cos(u * 28 * PI)),
        ],
        { uv: [2 * w, 0.2] }
      );
      // the arms: from the wall to the elbow outside, from there to the bar
      for (const s of [-1, 1]) {
        const a = [s * (w - 0.32), y0 + 0.1, zw - 0.075],
          e = [s * (w - 1.05), y0 + 1.16, (zw + zv) / 2 - 0.075],
          b = [s * (w - 0.42), y1 - 0.05, zv - 0.012];
        K.stab('al_weiss', a, e, 0.045, 0.06, { r: 0.01, u: [0, 0, 1] });
        K.stab('al_weiss', e, b, 0.04, 0.05, { r: 0.01, u: [0, 0, 1] });
        K.rund('zink', [e[0], e[1], e[2] - 0.045], [e[0], e[1], e[2] + 0.045], 0.03, { seg: 10 });
      }
    },
    // ---------------------------------------------------------------- grasses in a trough ----------------------------------------------------------------
    algraeser: (K, par, { zufall }) => {
      const R = zufall(97),
        w = 0.6,
        t = 0.2,
        h = 0.5;
      koffer(K, 'al_dunkel3', [-w + 0.02, w - 0.02, -t + 0.015, t - 0.015], 0.02, [-w, w, -t, t], h, { oben: false });
      for (const s of [-1, 1]) {
        K.box(
          'al_dunkel3',
          -w - 0.004,
          w + 0.004,
          s > 0 ? t - 0.024 : -t - 0.004,
          s > 0 ? t + 0.004 : -t + 0.024,
          h - 0.03,
          h,
          { g: 'x' }
        );
        K.box('al_dunkel3', s > 0 ? w - 0.024 : -w - 0.004, s > 0 ? w + 0.004 : -w + 0.024, -t, t, h - 0.03, h, {
          g: 'y',
        });
        K.box('al_dunkel3', s * (w - 0.12) - 0.05, s * (w - 0.12) + 0.05, -t + 0.03, t - 0.03, 0, 0.022);
      }
      K.box('erde', -w + 0.02, w - 0.02, -t + 0.02, t - 0.02, h - 0.06, h - 0.035);
      const G = { al_gras: [], halmgruen: [], al_strohhell: [] },
        F = [],
        S = [];
      for (const [cx, n] of [
        [-0.4, 84],
        [0, 96],
        [0.4, 84],
      ])
        for (let i = 0; i < n; i++) {
          const a = R() * TAU,
            q = sqrt(R()) * 0.075,
            l = 0.62 + R() * 0.42;
          G[i % 9 === 0 ? 'al_strohhell' : i % 2 ? 'al_gras' : 'halmgruen'].push([
            cx + cos(a) * q,
            sin(a) * q,
            h - 0.04,
            90 - (a * 180) / PI + (R() - 0.5) * 40,
            88 - R() * 17 * (0.5 + q * 7) * (0.45 + 0.55 * abs(cos(a))),
            l,
            (R() - 0.5) * 30,
          ]);
        }
      for (const m of Object.keys(G)) K.blatt(m, 'halm', G[m]);
      // the feathery ears on their stems above the blades
      for (let i = 0; i < 17; i++) {
        const cx = [-0.4, 0, 0.4][i % 3] + (R() - 0.5) * 0.1,
          a = R() * TAU,
          l = 0.86 + R() * 0.2,
          n = rad(84 - R() * 9),
          p = [cx, (R() - 0.5) * 0.08, h],
          e = [p[0] + cos(a) * cos(n) * l, p[1] + sin(a) * cos(n) * l * 0.7, h + sin(n) * l],
          f = 0.16 + R() * 0.05;
        S.push([p, e]);
        F.push([e, a, n, f]);
      }
      for (const [p, e] of S) K.rund('al_strohhell', p, e, 0.0022, { seg: 3, offen: true });
      for (const [e, a, n, f] of F)
        K.rund(
          'al_aehre',
          e.map((v, k) => v - [cos(a) * cos(n), sin(a) * cos(n), sin(n)][k] * 0.03),
          [e[0] + cos(a) * cos(n) * f, e[1] + sin(a) * cos(n) * f, e[2] + sin(n) * f],
          0.012,
          { seg: 5, w2: 0.002 }
        );
    },
  };
  // a flower of six petals, r its radius, standing upright and looking towards a (a compass direction of the thing's frame: 180 the front … as blatt has it)
  function blume(K, m, c, a, r, dreh) {
    const v = [...c],
      I = [],
      s = sin(rad(a)),
      k = cos(rad(a)),
      P = (q, z, o) => [c[0] + q * k + o * s, c[1] - q * s * 1 + o * k * -1, c[2] + z];
    for (let i = 0; i < 12; i++) {
      const w = (i / 12) * TAU + dreh,
        g = i % 2 ? r * 0.5 : r;
      v.push(...P(cos(w) * g, sin(w) * g, i % 2 ? 0.004 : 0.016));
    }
    for (let i = 0; i < 12; i++) I.push(0, 1 + i, 1 + ((i + 1) % 12));
    K.netz(m, v, I);
  }
  return { BAU, koffer, polster };
})();
