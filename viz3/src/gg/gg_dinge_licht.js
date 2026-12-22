// ===================== natur-aussen: light for the evening (GGD_LICHT, pure – gathered by gg_dinge_daten.js) =====================
// A string of bulbs that sags between two posts, a lantern on a shepherd's hook, lanterns on the step, torches, candles in jars, lamps along the way,
// glowing globes in the grass. What comes on by itself at dusk says daemmer. Halo and pool of light: gg_dinge.js (no light of its own).
import { GGHILF as H } from './gg_dinge_hilf.js';
const D = 'draussen',
  L = 'laube',
  G = 'glas',
  S = 'sauna';
const WARM = 0xffc070,
  KERZE = 0xffa850;
// a tuft of grass at a foot, so that a post stands in the lawn and not on it
const buesche = (K, x, y, R, n = 9, r = 0.05) =>
  H.halme(K, 'halmgruen', [x, y, 0], r, n, 0.07, 0.16, R, { n0: 48, n1: 84 });
export const GGD_LICHT = {
  stoff: {
    halmgruen: { c: 0x6c8a45, r: 0.95, zwei: true },
    grau: { mat: 'weather', c: 0x8f8a80 },
    schmiede: { c: 0x2c2a28, r: 0.52, me: 0.55 },
    bronze: { c: 0x4d4033, r: 0.48, me: 0.65 },
    altweiss: { c: 0xe2dccd, r: 0.7 },
    solar: { c: 0x1b2740, r: 0.18, me: 0.35 },
    wachs: { c: 0xf1e4c4, r: 0.55, glow: 0xffa03c, kraft: 0.42 },
    milch: { c: 0xefece2, r: 0.38, glow: 0xffdca8, kraft: 1.0 },
    docht: { c: 0x1a1512, r: 1 },
    zapfen: { c: 0x7a5638, r: 0.95 },
    bambus: { c: 0xc6a562, r: 0.6 },
    bambusring: { c: 0x8c6a34, r: 0.7 },
    spaltholz: { mat: 'kvh', c: 0xdcc196 },
    spaltholzhell: { c: 0xd8b985, r: 0.92 },
    span: { c: 0xe0c491, r: 0.95, zwei: true },
    suppe: { c: 0x8a4a22, r: 0.25 },
    wurst: { c: 0x8c4a2c, r: 0.45 },
    stirn: { bild: 'stirn', c: 0xcfab78 },
    // a living flame and the shine of a lamp (drawn by gg_dinge.js: one moving shader, one additive picture)
    lohe: { c: 0xffa53a, glow: 0xffa53a, zwei: true },
    schein: { c: 0xffc070, glow: 0xffc070, zwei: true },
  },
  dinge: [
    {
      id: 'lichterkette-pfosten',
      name: 'Lichterkette an zwei Pfosten',
      text: 'Fünfzehn warme Birnen, sie hängen durch wie auf einem Sommerfest; oben sammelt eine Solarzelle.',
      kat: 'licht',
      bau: 'lichterkettepfosten',
      mass: [4.31, 2.38, 0.2],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 1.8], farbe: WARM, weite: 7, staerke: 1.5 }],
      such: 'Girlande Party Fest Birnen Abend Solar Terrasse',
      preis: 85,
    },
    {
      id: 'laterne-haken',
      name: 'Laterne am Schäferhaken',
      text: 'Geschmiedeter Haken in der Wiese, daran eine Glaslaterne mit Solardeckel.',
      kat: 'licht',
      bau: 'laternehaken',
      mass: [0.33, 1.35, 0.17],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0.11, 0, 0.86], farbe: WARM, weite: 4.5, staerke: 1.1 }],
      such: 'Solar Solarlaterne Gartenlaterne Weg Beet',
      preis: 32,
    },
    {
      id: 'laternen-gruppe',
      name: 'Drei Laternen',
      text: 'Groß, mittel, klein – aus Blech und Glas, mit Kerzen. Für die Treppe oder neben die Tür.',
      kat: 'licht',
      bau: 'laternengruppe',
      mass: [0.72, 0.61, 0.38],
      passt: [D, L, G],
      nutzen: [{ art: 'licht', at: [-0.05, 0, 0.22], farbe: KERZE, weite: 4, staerke: 1.1 }],
      such: 'Windlicht Kerze Eingang Treppe Abend',
      zuend: 'Laternen',
      preis: 68,
    },
    {
      id: 'fackeln',
      name: 'Drei Bambusfackeln',
      text: 'Ölfackeln in der Wiese, jede steckt ein wenig anders. Einen Meter Abstand zu Zweigen halten.',
      kat: 'licht',
      bau: 'fackeln',
      mass: [1.48, 1.51, 0.49],
      passt: [D],
      nutzen: [{ art: 'licht', at: [0, 0, 1.45], farbe: 0xff9a3c, weite: 6, staerke: 1.6 }],
      such: 'Fackel Feuer Gartenfackel Öl Sommerfest Wikinger',
      zuend: 'Fackeln',
      preis: 27,
    },
    {
      id: 'glaeser-licht',
      name: 'Windlichter im Glas',
      text: 'Alte Einmachgläser mit Sand und Kerzen auf einer Baumscheibe – für den Tisch oder die Mauer.',
      kat: 'licht',
      bau: 'glaeserlicht',
      mass: [0.39, 0.19, 0.37],
      klein: true,
      boden: true,
      passt: [D, L, G, S],
      nutzen: [{ art: 'licht', at: [0, 0, 0.12], farbe: KERZE, weite: 3, staerke: 0.8 }],
      such: 'Teelicht Kerze Einmachglas Tischdeko Baumscheibe',
      zuend: 'Kerzen',
      preis: 14,
    },
    {
      id: 'wegleuchten',
      name: 'Wegleuchten, drei Stück',
      text: 'Niedrige Pilze aus dunklem Metall, die nur den Boden beleuchten – so bleibt der Himmel dunkel.',
      kat: 'licht',
      bau: 'wegleuchten',
      mass: [2.54, 0.44, 0.52],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0.36], farbe: WARM, weite: 4, staerke: 1.1 }],
      such: 'Weglicht Solar Pfad Beleuchtung Insekten Poller',
      preis: 54,
    },
    {
      id: 'leuchtkugeln',
      name: 'Leuchtkugeln im Gras',
      text: 'Drei matte Kugeln, 45, 30 und 22 cm – tagsüber weiße Steine, abends kleine Monde.',
      kat: 'licht',
      bau: 'leuchtkugeln',
      mass: [1.17, 0.45, 0.69],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0.3], farbe: 0xffe0b4, weite: 4.5, staerke: 1.2 }],
      such: 'Kugelleuchte Mond Solar Lampe Rasen',
      preis: 95,
    },
  ],
  bau: {
    // two posts of robinia as they grew, a cord that hangs through, the bulbs turned every way; a panel on one post, the cable down to it
    lichterkettepfosten: (K, par, { zufall }) => {
      const R = zufall(911),
        w = 2.05,
        A = H.stamm(K, 'grau', [-w, 0, 0], [-w + 0.03, 0.02, 2.36], 0.05, 0.038, R, {
          krumm: 0.02,
          ende: 'stirn',
          enden: [1],
          ast: 0.07,
        }),
        B = H.stamm(K, 'grau', [w, 0.01, 0], [w - 0.02, -0.02, 2.31], 0.047, 0.036, R, {
          krumm: 0.028,
          ende: 'stirn',
          enden: [1],
          ast: 0.07,
        }),
        a = H.plus(A(0.965), [0.05, 0, 0]),
        b = H.plus(B(0.97), [-0.05, 0, 0]);
      for (const [p, s] of [
        [a, 1],
        [b, -1],
      ]) {
        K.rohr(
          'schmiede',
          [
            [p[0] - s * 0.05, p[1], p[2] + 0.012],
            [p[0] - s * 0.018, p[1], p[2] + 0.014],
            [p[0], p[1], p[2] - 0.006],
            [p[0] - s * 0.012, p[1], p[2] - 0.022],
          ],
          0.003,
          { seg: 8, rad: 5 }
        );
      }
      const s = H.seil(a, b, 0.44, 0.47),
        pts = [];
      for (let i = 0; i <= 26; i++) pts.push(s(i / 26));
      K.rohr('kordel', pts, 0.0042, { seg: 60, rad: 5 });
      for (let i = 0; i < 15; i++) {
        const t = (i + 0.5 + R.r(-0.14, 0.14)) / 15,
          p = s(t),
          kx = R.r(-10, 10),
          ky = R.r(-9, 9),
          kipp = [
            ['x', kx, p],
            ['y', ky, p],
          ];
        K.rund('kunststoff', [p[0], p[1], p[2] - 0.05], [p[0], p[1], p[2] + 0.004], 0.0125, {
          w2: 0.009,
          seg: 7,
          kipp,
        });
        K.kugel('gluehbirne', [p[0], p[1], p[2] - 0.08], 0.03, { s: [1, 1, 1.22], gl: true, seg: [9, 6], kipp });
        K.hof([p[0], p[1], p[2] - 0.08], 0.3);
      }
      // the panel: tilted to the south, its cable wound loosely round the post
      const o = B(0.99);
      K.box('solar', o[0] - 0.09, o[0] + 0.09, o[1] - 0.065, o[1] + 0.065, o[2] + 0.045, o[2] + 0.056, {
        kipp: [['x', 28, [o[0], o[1], o[2] + 0.05]]],
      });
      K.box('schmiede', o[0] - 0.096, o[0] + 0.096, o[1] - 0.071, o[1] + 0.071, o[2] + 0.038, o[2] + 0.046, {
        kipp: [['x', 28, [o[0], o[1], o[2] + 0.05]]],
      });
      K.rund('schmiede', [o[0], o[1], o[2] - 0.06], [o[0], o[1], o[2] + 0.045], 0.009, { seg: 6 });
      const kb = [];
      for (let i = 0; i <= 16; i++) {
        const t = 0.985 - i * 0.0085,
          q = B(t),
          an = 0.6 + i * 0.75;
        kb.push([q[0] + Math.cos(an) * 0.043, q[1] + Math.sin(an) * 0.043, q[2]]);
      }
      K.rohr('kordel', kb, 0.0028, { seg: 40, rad: 4 });
      for (const [x, y] of [
        [-w, 0],
        [w, 0.01],
      ]) {
        buesche(K, x, y, R, 12, 0.075);
        for (let i = 0; i < 3; i++) {
          const q = R() * 6.28;
          K.fels(
            'stein' + (1 + i),
            [x + Math.cos(q) * 0.075, y + Math.sin(q) * 0.055, 0.021],
            R.r(0.022, 0.034),
            5 + i * 3 + (x > 0 ? 9 : 0),
            { s: [1.2, 1, 0.6] }
          );
        }
      }
      for (const [x, r] of [
        [-1.25, 1.35],
        [0.05, 1.6],
        [1.3, 1.35],
      ])
        K.lache(x, 0, r);
    },
    // a forged hook with a curl at its end, a step to push it into the ground; the lantern swings free on its ring
    laternehaken: (K, par, { zufall }) => {
      const R = zufall(23),
        bg = [];
      for (let i = 0; i <= 14; i++) {
        const a = Math.PI - (i / 14) * Math.PI * 1.12;
        bg.push([0.055 + Math.cos(a) * 0.105 - 0.05, 0, 1.24 + Math.sin(a) * 0.105]);
      }
      const ende = bg[bg.length - 1];
      // the curl at the tip
      const lo = [];
      for (let i = 1; i <= 7; i++) {
        const a = -0.4 + i * 0.75;
        lo.push([ende[0] + 0.022 - Math.cos(a) * 0.022 + 0.002 * i, 0, ende[2] - 0.004 + Math.sin(-a) * 0.022]);
      }
      K.rohr('schmiede', [[-0.1, 0, 0], [-0.1, 0.002, 0.45], [-0.098, 0, 0.95], ...bg, ...lo], 0.0062, {
        seg: 90,
        rad: 6,
      });
      K.rohr(
        'schmiede',
        [
          [-0.1, 0, 0.13],
          [-0.045, 0, 0.125],
          [-0.035, 0, 0.08],
          [-0.036, 0, 0],
        ],
        0.005,
        { seg: 14, rad: 5 }
      );
      // the lantern: hangs from the lowest point of the hook's end
      const x = 0.11,
        zt = 1.1,
        z0 = 0.77,
        d = (m, pr, o) => K.dreh(m, [x, 0, z0], pr, o);
      K.ring('schmiede', [x, 0, zt + 0.032], 0.045, 0.0026, 'y', { a0: 0, bogen: 180, seg: 14, rad: 4 });
      for (const s of [-1, 1])
        K.rund('schmiede', [x + s * 0.045, 0, zt + 0.032], [x + s * 0.052, 0, z0 + 0.235], 0.0026, { seg: 4 });
      d(
        'schmiede',
        [
          [0, 0],
          [0.056, 0],
          [0.058, 0.006],
          [0.058, 0.02],
          [0.052, 0.026],
          [0, 0.026],
        ],
        { seg: 16 }
      );
      d(
        'glas',
        [
          [0.05, 0.026],
          [0.056, 0.06],
          [0.057, 0.15],
          [0.047, 0.2],
          [0.047, 0.216],
        ],
        { seg: 16 }
      );
      d(
        'schmiede',
        [
          [0.05, 0.212],
          [0.054, 0.215],
          [0.066, 0.226],
          [0.06, 0.236],
          [0.034, 0.262],
          [0.03, 0.276],
          [0, 0.28],
        ],
        { seg: 16 }
      );
      K.box('solar', x - 0.02, x + 0.02, -0.02, 0.02, z0 + 0.279, z0 + 0.283);
      d(
        'wachs',
        [
          [0, 0.026],
          [0.02, 0.026],
          [0.02, 0.095],
          [0.016, 0.1],
          [0, 0.098],
        ],
        { seg: 12, gl: true }
      );
      K.kugel('gluehbirne', [x, 0, z0 + 0.112], 0.008, { s: [1, 1, 1.7], gl: true, seg: [7, 5] });
      K.hof([x, 0, z0 + 0.11], 0.62);
      K.lache(x, 0, 1.15);
      buesche(K, -0.08, 0, R, 13, 0.07);
      buesche(K, 0.02, 0.03, R, 5, 0.05);
    },
    // three lanterns of sheet metal, each turned another way: corner bars, panes, a hipped lid with a vent and a ring, a candle burnt down differently
    laternengruppe: (K, par, { zufall }) => {
      const R = zufall(41);
      const eine = (cx, cy, b, h, dreh, m, kh) => {
        const kipp = [['z', dreh, [cx, cy, 0]]],
          B = (mm, x0, x1, y0, y1, z0, z1, o) =>
            K.box(mm, cx + x0, cx + x1, cy + y0, cy + y1, z0, z1, Object.assign({ kipp }, o)),
          r = b / 2,
          t = 0.007;
        B(m, -r - 0.012, r + 0.012, -r - 0.012, r + 0.012, 0, 0.014, { r: 0.003 });
        B(m, -r - 0.004, r + 0.004, -r - 0.004, r + 0.004, 0.014, 0.03);
        for (const sx of [-1, 1])
          for (const sy of [-1, 1])
            B(
              m,
              sx * r - (sx > 0 ? t : -0),
              sx * r + (sx > 0 ? 0 : t),
              sy * r - (sy > 0 ? t : 0),
              sy * r + (sy > 0 ? 0 : t),
              0.03,
              h,
              { g: 'z' }
            );
        for (const s of [-1, 1]) {
          B(m, -r, r, s * r - (s > 0 ? t : 0), s * r + (s > 0 ? 0 : t), h - 0.012, h);
          B(m, s * r - (s > 0 ? t : 0), s * r + (s > 0 ? 0 : t), -r, r, h - 0.012, h);
          // panes; a cross bar on the door side
          B('glas', -r + t, r - t, s * (r - 0.004) - 0.001, s * (r - 0.004) + 0.001, 0.03, h - 0.012);
          B('glas', s * (r - 0.004) - 0.001, s * (r - 0.004) + 0.001, -r + t, r - t, 0.03, h - 0.012);
        }
        B(m, -0.003, 0.003, r - 0.006, r + 0.001, 0.03, h - 0.012);
        K.kugel('messing', [cx + 0.012, cy + r + 0.004, h * 0.52], 0.006, { seg: [6, 5], kipp });
        // the lid: four slopes, a neck with slots, a cap, the ring
        const q = r * 1.42,
          sp = Math.SQRT2;
        K.dreh(
          m,
          [cx, cy, h],
          [
            [(r + 0.02) * sp, 0],
            [(r + 0.02) * sp, 0.006],
            [0.03 * sp, q * 0.62],
            [0.03 * sp, q * 0.62 + 0.012],
          ],
          { seg: 4, kipp: [['z', dreh + 45, [cx, cy, 0]]] }
        );
        K.dreh(
          m,
          [cx, cy, h + q * 0.62],
          [
            [0.024, 0],
            [0.024, 0.022],
            [0.036, 0.026],
            [0.02, 0.042],
            [0, 0.046],
          ],
          { seg: 10 }
        );
        const zr = h + q * 0.62 + 0.044;
        K.ring(m, [cx, cy, zr + 0.026], 0.028, 0.0028, 'y', {
          seg: 14,
          rad: 4,
          kipp: [
            ['x', R.r(-16, 16), [cx, cy, zr]],
            ['z', dreh + R.r(-20, 20), [cx, cy, 0]],
          ],
        });
        // the candle, a little out of the middle
        const kx = cx + R.r(-0.008, 0.008),
          ky = cy + R.r(-0.008, 0.008),
          kr = Math.min(0.036, b * 0.2);
        K.dreh(
          'wachs',
          [kx, ky, 0.03],
          [
            [0, 0],
            [kr, 0],
            [kr, kh],
            [kr * 0.92, kh + 0.004],
            [kr * 0.5, kh - 0.004],
            [0, kh - 0.005],
          ],
          { seg: 12, gl: true }
        );
        K.rund('docht', [kx, ky, 0.03 + kh - 0.006], [kx + 0.002, ky, 0.03 + kh + 0.008], 0.0012, { seg: 4 });
        K.lohe([kx, ky, 0.03 + kh + 0.003], 0.011, 0.05, { n: 2 });
        K.hof([kx, ky, 0.03 + kh + 0.025], b * 2.6);
        return kx;
      };
      eine(-0.2, -0.06, 0.2, 0.42, 9, 'schmiede', 0.13);
      eine(0.09, 0.05, 0.16, 0.29, -21, 'altweiss', 0.085);
      eine(0.27, -0.09, 0.115, 0.2, 33, 'bronze', 0.06);
      K.lache(0, 0.05, 1.25);
    },
    // three torches of bamboo: each stands at another angle and another height; a split-cane basket holds the oil tin, a wick above it
    fackeln: (K, par, { zufall }) => {
      const R = zufall(77);
      const eine = (x, y, h, nx, ny) => {
        const f = [x, y, 0],
          k = [x + nx, y + ny, h],
          d = H.norm(H.minus(k, f)),
          at = z => H.plus(f, d, z / d[2]);
        K.rund('bambus', f, k, 0.014, { w2: 0.0125, seg: 8 });
        for (let z = 0.16 + R() * 0.05; z < h - 0.05; z += R.r(0.2, 0.27))
          K.rund('bambusring', at(z - 0.004), at(z + 0.004), 0.0158, { seg: 8 });
        const kx = -(Math.atan2(d[1], d[2]) * 180) / Math.PI,
          ky = (Math.atan2(d[0], d[2]) * 180) / Math.PI,
          kipp = [
            ['x', kx, k],
            ['y', ky, k],
          ];
        // the basket: canes opening from the pole to the tin, held by three rings of twine
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * 6.283;
          K.rohr(
            'bambus',
            [
              [k[0] + Math.cos(a) * 0.012, k[1] + Math.sin(a) * 0.012, k[2] - 0.09],
              [k[0] + Math.cos(a) * 0.026, k[1] + Math.sin(a) * 0.026, k[2] - 0.02],
              [k[0] + Math.cos(a) * 0.044, k[1] + Math.sin(a) * 0.044, k[2] + 0.075 + R.r(0, 0.012)],
            ],
            0.0036,
            { seg: 5, rad: 4, kipp }
          );
        }
        for (const [z, r] of [
          [-0.05, 0.021],
          [0.0, 0.034],
          [0.045, 0.042],
        ])
          K.ring('seil', [k[0], k[1], k[2] + z], r, 0.0034, 'z', { seg: 14, rad: 4, kipp });
        K.dreh(
          'schmiede',
          k,
          [
            [0, -0.02],
            [0.03, -0.018],
            [0.034, 0.05],
            [0.03, 0.062],
            [0.012, 0.066],
            [0.012, 0.074],
            [0, 0.074],
          ],
          { seg: 12, kipp }
        );
        const z = at(h + 0.074);
        K.rund('docht', z, H.plus(z, d, 0.018), 0.006, { seg: 6 });
        K.lohe(H.plus(z, d, 0.008), 0.055, 0.27, { n: 3, dreh: R() * 3 });
        K.hof(H.plus(z, d, 0.1), 1.15);
        K.lache(x, y, 1.35);
        buesche(K, x, y, R, 8, 0.045);
      };
      eine(-0.66, 0.06, 1.35, 0.03, 0.02);
      eine(0.05, -0.16, 1.42, -0.05, -0.03);
      eine(0.65, 0.17, 1.22, 0.06, 0.03);
    },
    // jars that held cherries once: sand, a candle in each, twine round the neck; they stand on a slice of a trunk
    glaeserlicht: (K, par, { zufall }) => {
      const R = zufall(12);
      H.stamm(K, 'rinde', [0, 0, 0], [0, 0, 0.032], 0.185, 0.19, R, {
        ende: 'stirn',
        enden: [1],
        n: 2,
        seg: 22,
        oval: 0.05,
        krumm: 0,
      });
      const glas = (x, y, r, h, kh, kr) => {
        K.dreh('glas', [x, y, 0.032], H.glasForm(r, h, 0.002), { seg: 14 });
        K.rund('sand', [x, y, 0.035], [x, y, 0.035 + h * 0.16], r * 0.93, { seg: 12 });
        const zk = 0.035 + h * 0.16;
        K.dreh(
          'wachs',
          [x, y, zk],
          [
            [0, 0],
            [kr, 0],
            [kr * 0.98, kh],
            [kr * 0.6, kh - 0.003],
            [0, kh - 0.004],
          ],
          { seg: 10, gl: true }
        );
        K.rund('docht', [x, y, zk + kh - 0.004], [x + 0.001, y, zk + kh + 0.006], 0.001, { seg: 4 });
        K.lohe([x, y, zk + kh + 0.001], 0.008, 0.036, { n: 2 });
        K.hof([x, y, zk + kh + 0.02], 0.26);
        K.ring('seil', [x, y, 0.032 + h * 0.9], r * 0.86, 0.0025, 'z', { seg: 14, rad: 4 });
        K.ring('seil', [x, y, 0.032 + h * 0.935], r * 0.855, 0.0023, 'z', { seg: 14, rad: 4 });
        const a = R() * 6.28;
        K.rohr(
          'seil',
          [
            [x + Math.cos(a) * r * 0.87, y + Math.sin(a) * r * 0.87, 0.032 + h * 0.92],
            [x + Math.cos(a + 0.1) * r * 1.02, y + Math.sin(a + 0.1) * r * 1.02, 0.032 + h * 0.86],
            [x + Math.cos(a + 0.2) * r * 1.05, y + Math.sin(a + 0.2) * r * 1.05, 0.032 + h * 0.7],
          ],
          0.002,
          { seg: 6, rad: 4 }
        );
      };
      glas(-0.07, -0.055, 0.052, 0.16, 0.06, 0.02);
      glas(0.055, -0.075, 0.044, 0.125, 0.035, 0.018);
      glas(0.095, 0.045, 0.047, 0.11, 0.045, 0.02);
      glas(-0.025, 0.085, 0.038, 0.085, 0.022, 0.017);
      // two pine cones between the jars
      for (const [x, y, kx] of [
        [-0.13, 0.055, 14],
        [0.015, 0.0, -9],
      ]) {
        const pr = [[0, 0]];
        for (let i = 0; i < 6; i++) {
          const t = i / 6,
            r = 0.021 * Math.sin(0.5 + t * 2.3);
          pr.push([r + 0.004, 0.004 + t * 0.042], [r * 0.72, 0.009 + t * 0.042]);
        }
        pr.push([0, 0.05]);
        K.dreh('zapfen', [x, y, 0.032], pr, { seg: 8, kipp: [['x', kx, [x, y, 0.032]]] });
      }
    },
    // three low lamps in dark metal: a stem, a wide cap that throws the light down, each a little off the line
    wegleuchten: (K, par, { zufall }) => {
      const R = zufall(8);
      [
        [-1.15, -0.12, 0.42],
        [0.06, 0.13, 0.4],
        [1.14, -0.02, 0.435],
      ].forEach(([x, y, h], i) => {
        const kipp = [['x', [1.5, -1, 2][i], [x, y, 0]]];
        K.dreh(
          'bronze',
          [x, y, 0],
          [
            [0, 0],
            [0.034, 0],
            [0.034, 0.008],
            [0.014, 0.02],
            [0.011, 0.03],
            [0.011, h - 0.1],
            [0.024, h - 0.085],
            [0.024, h - 0.075],
            [0, h - 0.075],
          ],
          { seg: 12, kipp }
        );
        K.dreh(
          'milch',
          [x, y, 0],
          [
            [0, h - 0.078],
            [0.042, h - 0.074],
            [0.046, h - 0.05],
            [0.03, h - 0.036],
          ],
          { seg: 14, gl: true, kipp }
        );
        K.dreh(
          'bronze',
          [x, y, 0],
          [
            [0.03, h - 0.03],
            [0.088, h - 0.045],
            [0.124, h - 0.066],
            [0.127, h - 0.062],
            [0.116, h - 0.04],
            [0.074, h - 0.012],
            [0.02, h],
            [0, h],
          ],
          { seg: 20, kipp }
        );
        K.hof([x, y, h - 0.075], 0.36);
        K.lache(x, y, 0.95);
        buesche(K, x, y, R, 9, 0.055);
      });
    },
    // three globes of frosted plastic lying in the grass, sunk in a little, not in a row
    leuchtkugeln: (K, par, { zufall }) => {
      const R = zufall(5);
      for (const [x, y, r] of [
        [-0.36, -0.06, 0.225],
        [0.22, 0.2, 0.15],
        [0.48, -0.2, 0.11],
      ]) {
        K.kugel('milch', [x, y, r * 0.985], r, { gl: true, seg: [24, 16] });
        K.dreh(
          'kunststoff',
          [x, y, 0],
          [
            [r * 0.5, 0],
            [r * 0.52, r * 0.05],
            [r * 0.4, r * 0.12],
          ],
          { seg: 16 }
        );
        K.hof([x, y, r], r * 4.6);
        K.lache(x, y, r * 5);
        for (let i = 0; i < 4; i++) {
          const a = R() * 6.28;
          H.halme(K, 'halmgruen', [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, 0], 0.05, 6, 0.06, 0.13, R);
        }
      }
    },
  },
};
