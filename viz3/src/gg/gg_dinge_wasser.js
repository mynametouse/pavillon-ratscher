// ===================== natur-aussen: water in small things (GGD_WASSER, pure – gathered by gg_dinge_daten.js) =====================
// A bird bath with a guest, a pond in a zinc tub, a hand pump over its stone trough, a dark bowl with floating candles. Moving pieces (the pump's handle, its
// jet) by K.teil – gg_dinge_tun.js moves them.
import { GGHILF as H } from './gg_dinge_hilf.js';
const D = 'draussen',
  G = 'glas';
const TAU = Math.PI * 2;
export const GGD_WASSER = {
  stoff: {
    nass: { mat: 'nass', c: 0x35525a, r: 0.06, me: 0.1 },
    seerose: { c: 0x3f7a42, r: 0.5, zwei: true },
    bluetenweiss: { c: 0xf5f1e6, r: 0.75, zwei: true },
    bluetengelb: { c: 0xf2c63a, r: 0.75, zwei: true },
    bluetenrosa: { c: 0xe39ab6, r: 0.75, zwei: true },
    irisblau: { c: 0x5a62b8, r: 0.8, zwei: true },
    basalt: { c: 0x35383a, r: 0.55 },
    kolben: { c: 0x5a3b25, r: 1 },
    schilf: { c: 0x6f9147, r: 0.9, zwei: true },
    gussgruen: { c: 0x2f5240, r: 0.5, me: 0.35 },
    meisenblau: { c: 0x4a86b8, r: 0.9 },
    meisengelb: { c: 0xe8cf4e, r: 0.95 },
    meisengruen: { c: 0x7e9158, r: 0.95 },
    vogelweiss: { c: 0xf1efe6, r: 0.95 },
    vogelbraun: { c: 0x7a6248, r: 0.95 },
    vogelgrau: { c: 0x8c8578, r: 0.95 },
    rotkehl: { c: 0xd9692c, r: 0.95 },
    schnabel: { c: 0x2b2622, r: 0.6 },
    strahl: { mat: 'strahl', c: 0xcfe6f2, zwei: true },
  },
  dinge: [
    {
      id: 'vogeltraenke',
      name: 'Vogeltränke',
      text: 'Flache Steinschale auf einer Säule, mit einem Stein in der Mitte – daran klettern auch Bienen heraus.',
      kat: 'wasser',
      bau: 'vogeltraenke',
      mass: [0.52, 0.85, 0.5],
      passt: [D],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.76], liter: 4 }],
      such: 'Vogelbad Vögel Bienentränke Wasser Schale Säule',
      preis: 75,
    },
    {
      id: 'zinkwannenteich',
      kahl: true,
      name: 'Miniteich in der Zinkwanne',
      text: 'Seerose, Rohrkolben und Schwertlilie in einer alten Badewanne; ein Ast hilft Tieren wieder hinaus.',
      kat: 'wasser',
      bau: 'zinkwannenteich',
      mass: [1.19, 1.1, 0.68],
      passt: [D, G],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.42], liter: 110 }],
      such: 'Teich Wanne Seerose Badewanne Terrasse Wasserpflanzen',
      preis: 95,
    },
    {
      id: 'schwengelpumpe',
      kahl: true,
      name: 'Schwengelpumpe mit Steintrog',
      text: 'Gusseiserne Pumpe auf einem Brunnenrohr, davor ein ausgehöhlter Stein. Mit E pumpen.',
      kat: 'wasser',
      bau: 'schwengelpumpe',
      mass: [0.91, 1.19, 1.47],
      passt: [D],
      nutzen: [{ art: 'tun', was: 'pumpen', label: 'Pumpen', at: [0, -0.4, 0.95] }],
      such: 'Pumpe Brunnen Handpumpe Trog Wasser Gießen',
      preis: 320,
    },
    {
      id: 'wasserschale',
      kahl: true,
      name: 'Wasserschale mit Schwimmkerzen',
      text: 'Dunkle Schale auf drei Steinen, darin Blüten und kleine Kerzen – der Himmel spiegelt sich.',
      kat: 'wasser',
      bau: 'wasserschale',
      mass: [0.78, 0.31, 0.78],
      passt: [D, G],
      nutzen: [{ art: 'licht', at: [0, 0, 0.36], farbe: 0xffa850, weite: 3, staerke: 0.8 }],
      such: 'Schale Kerzen Blüten Abend Spiegel Granit',
      zuend: 'Kerzen',
      preis: 110,
    },
  ],
  bau: {
    vogeltraenke: (K, par, { zufall }) => {
      const R = zufall(401);
      H.brocken(K, 'stein_a', [-0.17, 0.17, -0.165, 0.175, 0, 0.07], R, { f: 0.2, fase: 0.2, eben: true });
      K.dreh(
        'stein_a',
        [0, 0, 0.06],
        [
          [0.125, 0],
          [0.128, 0.03],
          [0.098, 0.055],
          [0.082, 0.1],
          [0.07, 0.3],
          [0.076, 0.5],
          [0.098, 0.565],
          [0.12, 0.59],
          [0.13, 0.605],
        ],
        { seg: 16 }
      );
      K.dreh(
        'stein_a',
        [0, 0, 0.655],
        [
          [0, 0],
          [0.12, 0],
          [0.2, 0.03],
          [0.25, 0.076],
          [0.258, 0.095],
          [0.246, 0.1],
          [0.222, 0.082],
          [0.15, 0.055],
          [0, 0.046],
        ],
        { seg: 24, s: [1, 0.97] }
      );
      K.scheibe('nass', [0, 0, 0.735], 0.222, 'z', { seg: 24 });
      K.fels('stein2', [-0.045, 0.02, 0.728], 0.05, 9, { s: [1.3, 1, 0.75] });
      K.fels('stein3', [0.035, -0.035, 0.722], 0.032, 4, { s: [1.2, 1, 0.7] });
      for (let i = 0; i < 9; i++)
        K.kugel(
          'moos',
          [Math.cos(i * 1.7) * R.r(0.13, 0.16), Math.sin(i * 1.7) * R.r(0.13, 0.16), 0.066 + R.r(0, 0.006)],
          R.r(0.012, 0.024),
          { s: [1.5, 1.1, 0.5], seg: [6, 4] }
        );
      K.blatt('blatt', 'oval', [
        [0.09, 0.07, 0.738, 40, 2, 0.045, 0],
        [-0.1, -0.08, 0.738, 200, 2, 0.038, 8],
      ]);
      // a robin on the rim, a blue tit bathing its feet
      H.vogel(K, [0.2, 0.125, 0.752], 205, {
        ruecken: 'vogelbraun',
        bauch: 'vogelweiss',
        kopf: 'rotkehl',
        fluegel: 'vogelbraun',
        wange: 'rotkehl',
      });
      H.vogel(
        K,
        [-0.058, 0.03, 0.757],
        95,
        { ruecken: 'meisengruen', bauch: 'meisengelb', kopf: 'meisenblau', wange: 'vogelweiss', fluegel: 'meisenblau' },
        { g: 0.88, schwanz: 1 }
      );
      for (let i = 0; i < 3; i++)
        H.halme(
          K,
          'halmgruen',
          [Math.cos(i * 2.2 + 1) * 0.18, Math.sin(i * 2.2 + 1) * 0.18, 0],
          0.04,
          7,
          0.07,
          0.16,
          R
        );
    },
    // the tub somebody's grandmother washed in: oval, two beads round it, a rolled rim, handles; plants in it at different depths
    zinkwannenteich: (K, par, { zufall }) => {
      const R = zufall(421),
        O = (a, z, k = 1) => [Math.cos(a) * (0.43 + 0.1 * z) * k * 1.12, Math.sin(a) * (0.255 + 0.09 * z) * k * 1.1, z];
      H.flaeche(K, 'zinkblech', 34, 1, (i, j) => O(i * TAU, j * 0.5), { uv: [2.2, 0.5], zu: true });
      K.netz(
        'zink',
        (() => {
          const v = [0, 0, 0.01];
          for (let i = 0; i <= 24; i++) v.push(...O((i / 24) * TAU, 0.01));
          return v;
        })(),
        Array.from({ length: 24 }, (_, i) => [0, i + 1, i + 2]).flat()
      );
      for (const [z, r] of [
        [0.5, 0.0095],
        [0.36, 0.0045],
        [0.12, 0.0045],
      ]) {
        const p = [];
        for (let i = 0; i < 28; i++) p.push(O((i / 28) * TAU, z, 1.003));
        K.rohr('zink', p, r, { zu: true, seg: 34, rad: 5 });
      }
      for (const s of [-1, 1])
        K.rohr(
          'zink',
          [
            [s * 0.525, -0.065, 0.4],
            [s * 0.575, -0.06, 0.43],
            [s * 0.59, 0, 0.436],
            [s * 0.575, 0.06, 0.43],
            [s * 0.525, 0.065, 0.4],
          ],
          0.007,
          { seg: 14, rad: 5 }
        );
      // the water with gravel showing at one end
      const wa = [0, 0, 0.43],
        wu = [0.5, 0.5];
      const wi = [];
      for (let i = 0; i <= 30; i++) {
        const p = O((i / 30) * TAU, 0.43, 0.985);
        wa.push(...p);
        wu.push(p[0], p[1]);
        if (i) wi.push(0, i, i + 1);
      }
      K.netz('nass', wa, wi, { uv: wu });
      for (const [x, y, r, k] of [
        [-0.36, 0.05, 0.085, 3],
        [-0.3, -0.12, 0.07, 5],
        [-0.42, -0.07, 0.06, 8],
        [-0.25, 0.08, 0.05, 11],
      ])
        K.fels('stein' + (1 + (k % 3)), [x, y, 0.405], r, k, { s: [1.2, 1, 0.75] });
      // water lily: leaves with their slit, a flower and a bud
      const Bl = [];
      for (const [x, y, g, a] of [
        [0.1, 0.1, 0.16, 20],
        [0.27, 0.02, 0.17, 100],
        [0.13, -0.1, 0.15, 170],
        [-0.02, 0.0, 0.14, 260],
        [0.33, -0.14, 0.12, 130],
        [0.3, 0.16, 0.13, 60],
      ])
        Bl.push([x, y, 0.4345 + R.r(0, 0.002), a, 1.5, g, 0]);
      K.blatt('seerose', 'rund', Bl);
      const F = (x, y, z, g) => {
        const l = [];
        for (const [n, ne, k] of [
          [8, 18, 1],
          [7, 46, 0.86],
          [5, 70, 0.62],
        ])
          for (let i = 0; i < n; i++) l.push([x, y, z, (i / n) * 360 + ne, ne, g * k, 0]);
        K.blatt(g > 0.05 ? 'bluetenrosa' : 'bluetenweiss', 'oval', l);
        K.kugel('bluetegelb', [x, y, z + g * 0.24], g * 0.17, { seg: [7, 4] });
      };
      F(0.17, 0.0, 0.438, 0.062);
      F(-0.06, -0.12, 0.437, 0.044);
      // bulrush and iris at the right end, in their baskets under water
      for (const [x, y, n, l0, l1, m] of [
        [0.38, 0.02, 26, 0.34, 0.68, 'schilf'],
        [-0.13, 0.13, 13, 0.24, 0.42, 'blatt'],
      ])
        H.halme(K, m, [x, y, 0.42], 0.055, n, l0, l1, R, { n0: 72, n1: 88 });
      for (const [x, y, z] of [
        [0.36, 0.03, 1.1],
        [0.405, -0.01, 0.99],
        [0.39, 0.05, 0.9],
      ]) {
        K.rund('stiel', [x * 0.99, y * 0.6, 0.42], [x, y, z], 0.0034, { seg: 4 });
        K.rund('kolben', [x, y, z - 0.13], [x, y, z - 0.035], 0.0115, { seg: 7 });
      }
      for (const [x, y, z, t] of [
        [-0.14, 0.13, 0.83, 20],
        [-0.105, 0.115, 0.76, 80],
      ]) {
        K.rund('stiel', [x, y, 0.42], [x, y, z], 0.0032, { seg: 4 });
        const l = [];
        for (let i = 0; i < 3; i++)
          l.push([x, y, z, t + i * 120, -38, 0.062, 0], [x, y, z, t + 60 + i * 120, 58, 0.046, 0]);
        K.blatt('irisblau', 'oval', l);
      }
      // the way out for whoever fell in
      H.stamm(K, 'rinde', [-0.2, 0.02, 0.38], [-0.58, 0.19, 0.545], 0.017, 0.013, R, { seg: 6, n: 4, krumm: 0.02 });
      for (let i = 0; i < 4; i++)
        H.halme(
          K,
          'halmgruen',
          [Math.cos(i * 1.5 + 0.4) * 0.5, Math.sin(i * 1.5 + 0.4) * 0.3, 0],
          0.05,
          6,
          0.07,
          0.15,
          R
        );
    },
    // cast iron: foot, fluted barrel, head with its spout, the long handle (a piece of its own); the trough hollowed out of one stone
    schwengelpumpe: (K, par, { zufall }) => {
      const R = zufall(441),
        E = 'gussgruen',
        y0 = -0.36;
      H.brocken(K, 'stein_b', [-0.26, 0.26, y0 - 0.26, y0 + 0.24, 0, 0.09], R, { f: 0.16, fase: 0.14, eben: true });
      K.dreh(
        E,
        [0, y0, 0.09],
        [
          [0, 0],
          [0.13, 0],
          [0.13, 0.018],
          [0.075, 0.03],
          [0.06, 0.05],
          [0.056, 0.36],
          [0.068, 0.37],
          [0.068, 0.39],
          [0.06, 0.4],
          [0.066, 0.42],
          [0.078, 0.55],
          [0.08, 0.86],
          [0.092, 0.875],
          [0.092, 0.9],
          [0.076, 0.915],
          [0.07, 0.94],
          [0.045, 0.985],
          [0.022, 1.0],
          [0.02, 1.03],
          [0.032, 1.05],
          [0.02, 1.075],
          [0, 1.08],
        ],
        { seg: 18 }
      );
      for (let i = 0; i < 6; i++)
        K.kugel('schmiede', [Math.cos(i * 1.047) * 0.108, y0 + Math.sin(i * 1.047) * 0.108, 0.112], 0.011, {
          s: [1, 1, 0.6],
          seg: [6, 4],
        });
      K.rohr(
        E,
        [
          [0, y0 + 0.06, 0.82],
          [0, y0 + 0.17, 0.85],
          [0, y0 + 0.26, 0.83],
          [0, y0 + 0.3, 0.77],
        ],
        0.027,
        { seg: 14, rad: 9 }
      );
      K.ring(E, [0, y0 + 0.302, 0.768], 0.029, 0.0065, 'z', { seg: 14, rad: 5 });
      // the bracket behind, the rod down into the barrel, the handle on its bolt
      const um = [0, y0 - 0.085, 1.13];
      K.stab(E, [0, y0 - 0.05, 0.98], [0, y0 - 0.095, 1.15], 0.05, 0.024, { u: [1, 0, 0], r: 0.004 });
      K.rund('stahl', [-0.035, um[1], um[2]], [0.035, um[1], um[2]], 0.009, { seg: 7 });
      K.teil('schwengel', um);
      K.rohr(
        E,
        [
          [0, y0 + 0.012, 1.175],
          [0, y0 - 0.085, 1.13],
          [0, y0 - 0.22, 1.08],
          [0, y0 - 0.33, 0.93],
          [0, y0 - 0.365, 0.72],
          [0, y0 - 0.4, 0.6],
        ],
        0.0145,
        { seg: 24, rad: 7 }
      );
      K.kugel(E, [0, y0 - 0.405, 0.585], 0.026, { seg: [9, 7] });
      K.rund('stahl', [0, y0 + 0.012, 1.175], [0, y0 + 0.004, 1.1], 0.006, { seg: 5 });
      K.teil();
      // the trough
      const T = [-0.42, 0.42, -0.06, 0.62, 0, 0.36],
        w = 0.085;
      H.brocken(K, 'stein_a', [T[0], T[1], T[2], T[2] + w, 0, T[5]], R, { f: 0.12, fase: 0.16, eben: true });
      H.brocken(K, 'stein_a', [T[0], T[1], T[3] - w, T[3], 0, T[5] - 0.006], R, { f: 0.12, fase: 0.16, eben: true });
      H.brocken(K, 'stein_a', [T[0], T[0] + w, T[2] + 0.02, T[3] - 0.02, 0, T[5] - 0.004], R, {
        f: 0.12,
        fase: 0.16,
        eben: true,
      });
      H.brocken(K, 'stein_a', [T[1] - w, T[1], T[2] + 0.02, T[3] - 0.02, 0, T[5]], R, {
        f: 0.12,
        fase: 0.16,
        eben: true,
      });
      K.netz(
        'nass',
        [
          T[0] + 0.07,
          T[2] + 0.07,
          0.285,
          T[1] - 0.07,
          T[2] + 0.07,
          0.285,
          T[1] - 0.07,
          T[3] - 0.07,
          0.285,
          T[0] + 0.07,
          T[3] - 0.07,
          0.285,
        ],
        [0, 1, 2, 0, 2, 3],
        { uv: [0, 0, 0.7, 0, 0.7, 0.54, 0, 0.54] }
      );
      for (let i = 0; i < 16; i++) {
        const s = i % 2 ? 1 : -1;
        K.kugel(
          'moos',
          i % 4 < 2 ? [R.r(-0.38, 0.38), T[3] - R.r(0.0, 0.05), 0.352] : [s * R.r(0.37, 0.41), R.r(0, 0.55), 0.352],
          R.r(0.012, 0.027),
          { s: [1.5, 1.2, 0.42], seg: [6, 4] }
        );
      }
      // what runs while one pumps
      K.teil('wasser', [0, y0 + 0.302, 0.765]);
      K.rohr(
        'strahl',
        [
          [0, y0 + 0.302, 0.765],
          [0, y0 + 0.31, 0.6],
          [0, y0 + 0.316, 0.29],
        ],
        0.017,
        { seg: 10, rad: 8 }
      );
      K.teil();
      for (const [x, y] of [
        [-0.36, 0.62],
        [0.4, 0.3],
        [0.24, -0.6],
        [-0.25, -0.5],
      ])
        H.halme(K, 'halmgruen', [x, y, 0], 0.06, 9, 0.08, 0.2, R);
    },
    // a bowl of dark stone, full to the brim
    wasserschale: (K, par, { zufall }) => {
      const R = zufall(461);
      for (const a of [80, 200, 320])
        H.brocken(
          K,
          'stein_b',
          [
            Math.cos(H.rad(a)) * 0.17 - 0.07,
            Math.cos(H.rad(a)) * 0.17 + 0.07,
            Math.sin(H.rad(a)) * 0.17 - 0.06,
            Math.sin(H.rad(a)) * 0.17 + 0.06,
            0,
            0.09,
          ],
          R,
          { f: 0.3, fase: 0.25, eben: true }
        );
      K.dreh(
        'basalt',
        [0, 0, 0.082],
        [
          [0, 0],
          [0.16, 0],
          [0.27, 0.05],
          [0.355, 0.13],
          [0.385, 0.205],
          [0.388, 0.222],
          [0.372, 0.226],
          [0.35, 0.205],
          [0.32, 0.17],
        ],
        { seg: 32 }
      );
      K.scheibe('nass', [0, 0, 0.283], 0.352, 'z', { seg: 32 });
      for (const [x, y, k] of [
        [-0.12, 0.09, 1],
        [0.13, 0.12, 2],
        [0.04, -0.15, 3],
      ]) {
        K.dreh(
          'bluetenweiss',
          [x, y, 0.281],
          [
            [0, 0],
            [0.028, 0.002],
            [0.036, 0.016],
            [0.034, 0.018],
            [0.026, 0.008],
          ],
          { seg: 12 }
        );
        K.dreh(
          'wachs',
          [x, y, 0.284],
          [
            [0, 0],
            [0.026, 0],
            [0.028, 0.013],
            [0.012, 0.016],
            [0, 0.015],
          ],
          { seg: 12, gl: true }
        );
        K.lohe([x, y, 0.299], 0.009, 0.038, { n: 2 });
        K.hof([x, y, 0.32], 0.32 + k * 0.01);
      }
      // blossoms and leaves afloat
      const B = { bluetenrosa: [], bluetenweiss: [], bluetengelb: [] },
        N = Object.keys(B);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4 + 0.7,
          q = 0.09 + 0.22 * Math.sqrt((i + 0.5) / 11);
        B[N[i % 3]].push([Math.cos(a) * q, Math.sin(a) * q, 0.286, a * 57, R.r(-3, 3), R.r(0.02, 0.034), 0]);
      }
      for (const m of N) K.blatt(m, 'stern', B[m]);
      K.blatt('seerose', 'oval', [
        [0.2, -0.05, 0.2855, 70, 1, 0.07, 0],
        [-0.2, -0.1, 0.2855, 210, 1, 0.06, 0],
        [-0.02, 0.24, 0.2855, 330, 1, 0.055, 0],
      ]);
      K.lache(0, 0, 1.2);
    },
  },
};
