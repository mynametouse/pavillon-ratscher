// ===================== natur-aussen: places to sit and lie outside (GGD_SITZ, pure – gathered by gg_dinge_daten.js) =====================
// A wide wooden armchair, a lounger with its upholstery, a bench round a tree, stone and logs to sit on, an egg-shaped chair hanging in its stand, a
// sofa of straw bales. Wood greys and splits, cushions sag, nothing stands quite straight.
import { GGHILF as H } from './gg_dinge_hilf.js';
const D = 'draussen',
  G = 'glas',
  L = 'laube';
const TAU = Math.PI * 2;
const sitz = (x, y, h, yaw = 0, o = {}) => Object.assign({ art: 'sitzen', at: [x, y], eye: h + 0.76, yaw }, o);
// a bale of straw: rounded, its two strings cutting in, stalks standing out of its faces
function ballen(K, c, w, d, h, dreh, R) {
  const kipp = [['z', dreh, [c[0], c[1], 0]]],
    P = (u, v, s, ax) => {
      // the six faces of a soft box; the strings at a third and two thirds of its length
      const kerbe = x =>
          0.012 * (Math.exp(-(((x - w * 0.19) / 0.018) ** 2)) + Math.exp(-(((x + w * 0.19) / 0.018) ** 2))),
        wul = (a, b) => 0.012 * Math.sin(a * 17 + c[0] * 9) * Math.sin(b * 15 + c[2] * 7),
        rund = t => 1 - 0.1 * Math.abs(t) ** 5;
      let p;
      if (ax === 'z') p = [u * (w / 2) * rund(v), v * (d / 2) * rund(u), s * (h / 2)];
      else if (ax === 'y') p = [u * (w / 2) * rund(v), s * (d / 2), v * (h / 2) * rund(u)];
      else p = [s * (w / 2), u * (d / 2) * rund(v), v * (h / 2) * rund(u)];
      const k = ax === 'x' ? 0 : kerbe(p[0]),
        e = Math.max(Math.abs(u), Math.abs(v)) ** 6 * 0.022,
        i = ax === 'x' ? 0 : ax === 'y' ? 1 : 2;
      p[i] += s * (wul(u + s, v) - k - e);
      return [c[0] + p[0], c[1] + p[1], c[2] + h / 2 + p[2]];
    };
  for (const [ax, nu, nv, su, sv] of [
    ['z', 11, 4, w, d],
    ['y', 11, 4, w, h],
    ['x', 4, 4, d, h],
  ])
    for (const s of ax === 'z' && c[2] < 0.05 ? [1] : [-1, 1]) {
      const um = (ax === 'y') === s > 0;
      H.flaeche(K, 'strohballen', nu, nv, (i, j) => P(2 * i - 1, 2 * j - 1, s, ax), { uv: [su, sv], um, kipp });
    }
  for (const x of [-w * 0.19, w * 0.19]) {
    const r = [];
    for (const [y, z] of [
      [-1, 0.1],
      [-1, 0.95],
      [-0.9, 1.0],
      [0.9, 1.0],
      [1, 0.95],
      [1, 0.1],
    ])
      r.push([c[0] + x, c[1] + (y * d) / 2 + y * 0.002, c[2] + z * h]);
    K.rohr('schnurblau', r, 0.0026, { seg: 12, rad: 3, straff: true, kipp });
  }
  const B = [];
  for (let i = 0; i < 24; i++) {
    const s = R() < 0.5 ? -1 : 1,
      seite = R() < 0.5;
    B.push(
      seite
        ? [
            c[0] + (s * w) / 2,
            c[1] + R.r(-0.45, 0.45) * d,
            c[2] + R.r(0.1, 0.95) * h,
            s > 0 ? R.r(40, 140) : R.r(220, 320),
            R.r(-20, 40),
            R.r(0.04, 0.09),
            0,
          ]
        : [
            c[0] + R.r(-0.48, 0.48) * w,
            c[1] + (s * d) / 2,
            c[2] + R.r(0.05, 0.98) * h,
            s > 0 ? R.r(-60, 60) : R.r(120, 240),
            R.r(-20, 45),
            R.r(0.03, 0.08),
            0,
          ]
    );
  }
  K.blatt('strohhalm', 'halm', B, { kipp });
}
export const GGD_SITZ = {
  stoff: {
    strohballen: { bild: 'stroh', c: 0xcfb26a },
    strohhalm: { c: 0xe0c680, r: 1, zwei: true },
    schnurblau: { c: 0x3f6f9e, r: 0.7 },
    wollhell: { mat: 'wollhell', c: 0xeae0d0 },
    leinensalbei: { mat: 'salbei', c: 0x8d9a7e },
    leinenrost: { mat: 'rostrot', c: 0xb0694a },
    paspel: { c: 0xd9cfbb, r: 0.95 },
    korbweide: { bild: 'geflecht', c: 0xb08a55, zwei: true },
    weide: { c: 0x9a6f40, r: 0.75 },
    moos: { c: 0x66783a, r: 1 },
    lackpetrol: { c: 0x557b78, r: 0.66 },
    fell: { bild: 'fell', c: 0xe4d9c4, zwei: true },
    fellspitze: { c: 0xded2bb, r: 1, zwei: true },
    pulverschwarz: { c: 0x2a2b2c, r: 0.55, me: 0.35 },
  },
  dinge: [
    {
      id: 'lehnsessel',
      name: 'Breiter Holzsessel',
      text: 'Tiefer Sitz, hohe Fächerlehne, breite Armlehnen für Buch und Becher – Kiefer, petrolgrün gestrichen.',
      kat: 'sitzen',
      bau: 'lehnsessel',
      mass: [0.8, 0.97, 0.98],
      passt: [D, G, L],
      nutzen: [sitz(0, -0.05, 0.36, 0, { eye: 1.05 })],
      such: 'Adirondack Kanada Gartensessel Deckchair See',
      preis: 160,
    },
    {
      id: 'sonnenliege',
      name: 'Holzliege mit Polster',
      text: 'Liege auf Rädern mit verstellbarem Rücken, dickes Polster, Handtuch darüber – der Sonne nachziehen.',
      kat: 'sitzen',
      bau: 'sonnenliege',
      mass: [0.72, 0.86, 1.93],
      passt: [D, G],
      nutzen: [{ art: 'liegen', at: [0, -0.35], eye: 0.86, yaw: 0 }, sitz(0, 0.55, 0.42)],
      such: 'Liege Sonne Pool Teich Relax Gartenliege',
      preis: 240,
    },
    {
      id: 'baumbank',
      name: 'Rundbank um den Baum',
      text: 'Sechs Sitze rund um den Stamm, 60 cm Platz in der Mitte. Einfach auf einen Baum setzen.',
      kat: 'sitzen',
      bau: 'baumbank',
      mass: [1.98, 0.82, 1.72],
      passt: [D],
      nutzen: [
        sitz(0, 0.62, 0.44),
        sitz(-0.55, 0.31, 0.44, 300),
        sitz(0.55, 0.31, 0.44, 60),
        sitz(0, -0.62, 0.44, 180),
      ],
      such: 'Bank Baum rund Sechseck Schatten Obstbaum',
      preis: 390,
    },
    {
      id: 'steinbank',
      name: 'Steinbank',
      text: 'Eine dicke Platte auf zwei Blöcken, in der Ritze sitzt Moos. Bleibt hundert Jahre stehen.',
      kat: 'sitzen',
      bau: 'steinbank',
      mass: [1.59, 0.47, 0.52],
      passt: [D],
      nutzen: [sitz(-0.36, 0.02, 0.46), sitz(0.36, 0.02, 0.46)],
      such: 'Bank Naturstein Sandstein Steingarten Bach',
      preis: 280,
    },
    {
      id: 'stammbank',
      name: 'Bank aus einem halben Stamm',
      text: 'Ein gespaltener Stamm, die flache Seite nach oben, auf zwei Klötzen – mit Rinde und Rissen.',
      kat: 'sitzen',
      bau: 'stammbank',
      mass: [1.8, 0.47, 0.44],
      passt: [D],
      nutzen: [sitz(-0.45, 0, 0.46), sitz(0.4, 0, 0.46)],
      such: 'Baumstamm Bank Wald Naturgarten Feuerstelle Halbstamm',
      preis: 60,
    },
    {
      id: 'sitzkloetze',
      name: 'Drei Sitzklötze',
      text: 'Abschnitte vom Stamm, verschieden hoch, auf einem liegt ein Schaffell.',
      kat: 'sitzen',
      bau: 'sitzkloetze',
      mass: [1.36, 0.49, 0.79],
      passt: [D, L],
      nutzen: [sitz(-0.42, -0.1, 0.46), sitz(0.12, 0.2, 0.36), sitz(0.45, -0.2, 0.42)],
      such: 'Hocker Baumstamm Feuerstelle Fell Klotz',
      preis: 25,
    },
    {
      id: 'haengesessel',
      name: 'Hängesessel im Gestell',
      text: 'Ein geflochtenes Nest mit dickem Kissen, das leise schwingt. Schwer, wieder aufzustehen.',
      kat: 'sitzen',
      bau: 'haengesessel',
      mass: [1.04, 1.96, 1.01],
      passt: [D, G, L],
      nutzen: [sitz(0, 0.08, 0.5, 0, { eye: 1.16 })],
      such: 'Hängekorb Ei Korbsessel Rattan Schaukel Nest',
      preis: 290,
    },
    {
      id: 'strohsofa',
      kahl: true,
      name: 'Sofa aus Strohballen',
      text: 'Fünf Ballen, eine Decke, drei Kissen. Für ein Fest – und danach Mulch für die Beete.',
      kat: 'sitzen',
      bau: 'strohsofa',
      mass: [1.98, 0.78, 1.24],
      passt: [D],
      nutzen: [sitz(-0.45, 0.12, 0.44), sitz(0.35, 0.12, 0.44)],
      such: 'Stroh Heuballen Fest Hochzeit Ernte Sofa Lounge',
      preis: 35,
    },
  ],
  bau: {
    // the wide armchair: rear legs running down from the seat rails, a sloping seat of slats, a fan of seven back boards with a round top line
    lehnsessel: (K, par, { zufall }) => {
      const R = zufall(131),
        m = 'lackpetrol',
        zs = y => 0.365 - (0.42 - y) * 0.27, // the seat's top along the depth
        o = { r: 0.004 };
      for (const s of [-1, 1]) {
        const x = s * 0.27;
        // the rail: from the front leg down to the ground behind
        K.prisma(m, 'x', x - 0.013, x + 0.013, [
          [0.42, 0.27],
          [0.42, 0.345],
          [0.33, zs(0.33) - 0.022],
          [-0.1, zs(-0.1) - 0.022],
          [-0.5, 0.045],
          [-0.46, 0],
          [-0.36, 0],
          [0.24, 0.215],
        ]);
        // front legs outside the rails, the arm on a bracket
        K.box(m, x + (s > 0 ? 0.013 : -0.039), x + (s > 0 ? 0.039 : -0.013), 0.3, 0.4, 0, 0.545, { r: 0.004, g: 'z' });
        K.prisma(m, 'x', x + s * 0.045 - 0.012, x + s * 0.045 + 0.012, [
          [0.31, 0.545],
          [0.39, 0.545],
          [0.36, 0.43],
          [0.34, 0.43],
        ]);
        const A = [];
        for (const [u, y] of [
          [-0.055, -0.42],
          [-0.045, -0.1],
          [-0.065, 0.3],
          [-0.06, 0.44],
          [-0.03, 0.465],
          [0.045, 0.465],
          [0.08, 0.44],
          [0.085, 0.3],
          [0.06, 0],
          [0.03, -0.42],
        ])
          A.push([s * (0.315 + u), y]);
        K.platte(m, s > 0 ? A : A.reverse(), 0.545, 0.569, { kipp: [['x', -1.5, [0, 0.4, 0.55]]] });
      }
      // the seat: slats with rounded fronts, each a hair off
      for (let i = 0; i < 7; i++) {
        const y = 0.395 - i * 0.079,
          z = zs(y);
        K.box(
          m,
          -0.283 + R.r(-0.003, 0.003),
          0.283 + R.r(-0.003, 0.003),
          y - 0.034,
          y + 0.034,
          z - 0.021,
          z,
          Object.assign({ g: 'x', kipp: [['x', i ? 15.1 : 24, [0, y, z]]] }, i ? o : { r: 0.008 })
        );
      }
      K.box(m, -0.283, 0.283, 0.41, 0.43, 0.225, 0.33, { r: 0.004, g: 'x' });
      // the fan: boards opening upwards, their tops on a curve, two battens behind
      const fuss = [0, -0.16, 0.2],
        neig = 24;
      for (let i = -3; i <= 3; i++) {
        const w0 = 0.066,
          w1 = 0.083,
          h = 0.84 - 0.018 * i * i - (Math.abs(i) === 3 ? 0.02 : 0),
          x0 = i * 0.071,
          x1 = i * 0.094,
          t = 0.018,
          rund = [];
        for (let k = 0; k <= 5; k++) {
          const a = (k / 5) * Math.PI;
          rund.push([x1 + Math.cos(a) * (w1 / 2), h - 0.03 + Math.sin(a) * 0.03]);
        }
        const pl = [[x0 - w0 / 2, 0], [x0 + w0 / 2, 0], ...rund];
        K.prisma(
          m,
          'y',
          fuss[1] - t,
          fuss[1],
          pl.map(([x, z]) => [x, z + fuss[2]]),
          { kipp: [['x', neig + R.r(-0.35, 0.35), fuss]] }
        );
      }
      for (const [z, w] of [
        [0.33, 0.57],
        [0.56, 0.6],
      ])
        K.box(m, -w / 2, w / 2, fuss[1] - 0.042, fuss[1] - 0.018, fuss[2] + z - 0.03, fuss[2] + z + 0.03, {
          r: 0.004,
          g: 'x',
          kipp: [['x', neig, fuss]],
        });
      // screws, and a mug on the right arm
      for (const s of [-1, 1])
        for (const y of [0.33, 0.37])
          K.kugel('zink', [s * 0.31, y, 0.3 + (y - 0.33)], 0.006, { s: [0.5, 1, 1], seg: [6, 4] });
      K.dreh(
        'emaille',
        [-0.335, 0.33, 0.569],
        [
          [0, 0],
          [0.035, 0],
          [0.038, 0.003],
          [0.04, 0.08],
          [0.037, 0.08],
          [0.034, 0.008],
          [0, 0.008],
        ],
        { seg: 14 }
      );
      K.ring('emailleblau', [-0.335, 0.33, 0.649], 0.0385, 0.0022, 'z', { seg: 14, rad: 4 });
      K.ring('emaille', [-0.38, 0.33, 0.612], 0.02, 0.0042, 'y', { a0: 75, bogen: 210, seg: 9, rad: 5 });
      K.scheibe('kaffee', [-0.335, 0.33, 0.635], 0.036, 'z', { seg: 12 });
    },
    // a lounger: long rails on two legs and two wheels, slats, the back raised on its strut; the pad quilted, bent at the back's hinge
    sonnenliege: (K, par, { zufall }) => {
      const R = zufall(151),
        m = 'laerche',
        zr = 0.3,
        yk = -0.22, // where the back is hinged
        w = 0.34,
        a = 38; // the back's angle
      for (const s of [-1, 1]) {
        K.box(m, s * w - 0.0175, s * w + 0.0175, -0.95, 0.98, zr - 0.09, zr, { r: 0.006, g: 'y' });
        K.box(m, s * (w - 0.036) - 0.018, s * (w - 0.036) + 0.018, 0.74, 0.81, 0, zr - 0.012, { r: 0.006, g: 'z' });
        K.box(m, s * (w - 0.036) - 0.018, s * (w - 0.036) + 0.018, -0.8, -0.73, 0.1, zr - 0.012, { r: 0.006, g: 'z' });
        // the wheel: a disc of wood with a rubber tread
        K.rund(m, [s * (w - 0.015), -0.765, 0.105], [s * (w + 0.016), -0.765, 0.105], 0.095, { seg: 20 });
        K.dreh(
          'gummi',
          [s * w - 0.0155, -0.765, 0.105],
          [
            [0.094, 0],
            [0.105, 0.003],
            [0.105, 0.028],
            [0.094, 0.031],
          ],
          { seg: 20, ax: 'x' }
        );
        K.rund('zink', [s * (w + 0.014), -0.765, 0.105], [s * (w + 0.021), -0.765, 0.105], 0.014, { seg: 8 });
      }
      for (const y of [0.965, -0.935])
        K.box(m, -w - 0.0175, w + 0.0175, y - 0.015, y + 0.015, zr - 0.09, zr - 0.002, { r: 0.005, g: 'x' });
      K.box(m, -w + 0.02, w - 0.02, 0.76, 0.79, 0.09, 0.14, { g: 'x' });
      for (let i = 0; i < 13; i++) {
        const y = 0.915 - i * 0.087;
        K.box(m, -w + 0.02, w - 0.02, y - 0.034, y + 0.034, zr - 0.022, zr - 0.002, { r: 0.004, g: 'x' });
      }
      const heb = [['x', -a, [0, yk, zr]]]; // (turned up behind the hinge)
      for (const s of [-1, 1])
        K.box(m, s * (w - 0.045) - 0.014, s * (w - 0.045) + 0.014, yk - 0.72, yk, zr - 0.052, zr - 0.012, {
          r: 0.004,
          g: 'y',
          kipp: heb,
        });
      for (let i = 0; i < 8; i++) {
        const y = yk - 0.05 - i * 0.088;
        K.box(m, -w + 0.025, w - 0.025, y - 0.034, y + 0.034, zr - 0.012, zr + 0.008, { r: 0.004, g: 'x', kipp: heb });
      }
      const st = [yk - Math.cos(H.rad(a)) * 0.5, zr + Math.sin(H.rad(a)) * 0.5 - 0.04];
      for (const s of [-1, 1])
        K.stab(m, [s * (w - 0.075), st[0], st[1]], [s * (w - 0.075), st[0] - 0.1, zr - 0.05], 0.034, 0.018, {
          u: [1, 0, 0],
          r: 0.003,
        });
      K.rund('zink', [-w + 0.02, st[0] - 0.1, zr - 0.05], [w - 0.02, st[0] - 0.1, zr - 0.05], 0.006, { seg: 6 });
      // the upholstery: one length over seat and back
      const d = 1.96,
        y1 = 0.95,
        lage = (x, y, z) => {
          // y along the pad from the foot (+) to the head (−): beyond the hinge it climbs
          const q = y1 - (d / 2 - y),
            e = Math.min(1, Math.max(0, (yk + 0.05 - q) / 0.1)),
            al = H.rad(a) * e,
            s = Math.min(0, q - yk);
          return [
            x,
            (q > yk ? q : yk + s * Math.cos(al)) + Math.sin(al) * z,
            zr + (q > yk ? 0 : -s * Math.sin(al)) + z * Math.cos(al) + 0.006,
          ];
        };
      H.polster(K, 'leinen', [0, 0, 0], 0.6, d, 0.075, R, {
        nu: 14,
        nv: 26,
        quer: [0.17, 0.34, 0.5, 0.685, 0.85],
        lage,
      });
      // the towel over the head end, a rolled one at the foot
      H.ueberwurf(
        K,
        'frottee',
        0.02,
        0.5,
        (() => {
          const L = [];
          for (let i = 0; i <= 9; i++) {
            const p = lage(0, -d / 2 + 0.62 - i * 0.0685, 0.079);
            L.push([p[1], p[2]]);
          }
          const k = L[L.length - 1];
          L.push([k[0] - 0.045, k[1] + 0.004], [k[0] - 0.085, k[1] - 0.05], [k[0] - 0.08, k[1] - 0.24]);
          return L;
        })(),
        R,
        { auf: 0.35, falten: 2, falt: 0.4, eng: 0.03, schief: 0.06, nu: 8, nv: 18 }
      );
    },
    // six sides round a trunk: legs and bearers at the corners, five boards a side running round, a back that leans out from the tree
    baumbank: (K, par, { zufall }) => {
      const R = zufall(171),
        m = 'grau',
        zs = 0.44,
        ri = 0.42, // from the middle to the seat's inner edge (across a side)
        ra = 0.86;
      for (let k = 0; k < 6; k++) {
        const g = k * 60,
          kipp = [['z', g, [0, 0, 0]]],
          t30 = Math.tan(Math.PI / 6);
        // the boards of a side lie at y = r, as long as the hexagon there, mitred
        for (let i = 0; i < 5; i++) {
          const r0 = ri + 0.004 + i * 0.0885,
            r1 = r0 + 0.08,
            h = R.r(-0.0012, 0.0012),
            g2 = 0.004;
          K.platte(
            m,
            [
              [-r0 * t30 + g2, r0],
              [r0 * t30 - g2, r0],
              [r1 * t30 - g2, r1],
              [-r1 * t30 + g2, r1],
            ],
            zs - 0.028 + h,
            zs + h,
            { kipp }
          );
        }
        K.box(m, -ra * t30 + 0.045, ra * t30 - 0.045, ra - 0.05, ra - 0.026, zs - 0.105, zs - 0.03, {
          g: 'x',
          r: 0.004,
          kipp,
        });
        // the back: three boards leaning outwards over the inner edge, a cap
        for (let i = 0; i < 3; i++) {
          const z = zs + 0.09 + i * 0.1,
            r = ri - 0.018 - i * 0.018;
          K.box(m, -r * t30 - 0.0, r * t30, r - 0.011, r + 0.011, z, z + 0.082, {
            g: 'x',
            r: 0.004,
            kipp: [['x', 10, [0, r, z]], ...kipp],
          });
        }
        // the corner: leg outside, post inside, the bearer between
        const kc = [['z', g + 30, [0, 0, 0]]],
          c = 1 / Math.cos(Math.PI / 6),
          yi = (ri - 0.045) * c,
          ya = (ra - 0.075) * c;
        K.box(m, -0.03, 0.03, ya - 0.06, ya, 0, zs - 0.03, { g: 'z', r: 0.005, kipp: kc });
        K.box(m, -0.028, 0.028, yi - 0.028, yi + 0.028, 0, zs + 0.38, { g: 'z', r: 0.005, kipp: kc });
        K.box(m, -0.022, 0.022, yi, ya, zs - 0.11, zs - 0.03, { g: 'y', kipp: kc });
      }
    },
    // a slab as it came from the quarry on two blocks, lichen and a line of moss
    steinbank: (K, par, { zufall }) => {
      const R = zufall(191);
      H.brocken(K, 'stein_b', [-0.62, -0.3, -0.19, 0.17, 0, 0.335], R, { f: 0.14, fase: 0.1, eben: true });
      H.brocken(K, 'stein_b', [0.3, 0.63, -0.18, 0.19, 0, 0.33], R, { f: 0.16, fase: 0.1, eben: true });
      // the seat: worn along its front edge – a slab of a finer net
      const P = (u, v, o) => {
        const a = Math.abs(u) ** 9,
          b = Math.abs(v) ** 9,
          x = u * (0.775 - 0.02 * Math.sin(v * 3 + 1) - 0.012 * b),
          y = v * (0.245 - 0.014 * Math.sin(u * 7 + 2) - 0.012 * a);
        return [
          x,
          y,
          o
            ? 0.468 -
              0.012 * (a + b) +
              0.0035 * Math.sin(u * 13 + v * 5) -
              0.005 * Math.exp(-((u - 0.4) ** 2 + v * v) * 6)
            : 0.336,
        ];
      };
      H.flaeche(K, 'stein_a', 14, 6, (i, j) => P(2 * i - 1, 2 * j - 1, true), { uv: [1.55, 0.5] });
      const rand = [];
      for (let k = 0; k <= 40; k++) {
        const t = ((k % 40) / 40) * 4,
          s = Math.floor(t),
          q = (t - s) * 2 - 1;
        rand.push(s === 0 ? [q, -1] : s === 1 ? [1, q] : s === 2 ? [-q, 1] : [-1, -q]);
      }
      H.flaeche(
        K,
        'stein_a',
        40,
        2,
        (i, j) => {
          const [u, v] = rand[Math.round(i * 40)],
            p = P(u, v, true),
            b = 0.006 * Math.sin(i * 90) * Math.sin(j * Math.PI);
          return [p[0] * (1 + b), p[1] * (1 + b * 2), 0.333 + (p[2] - 0.333) * j];
        },
        { uv: [4.1, 0.13], um: false }
      );
      // (v25-sinn: its underside – the slab was an open lid over its two supports)
      H.flaeche(K, 'stein_a', 2, 1, (i, j) => [(1 - 2 * i) * 0.765, (2 * j - 1) * 0.236, 0.3335], { uv: [1.5, 0.5] });
      for (let i = 0; i < 26; i++) {
        const s = i % 2 ? 1 : -1;
        K.kugel('moos', [s * R.r(0.3, 0.63), R.r(0.15, 0.185), 0.332], R.r(0.01, 0.024), {
          s: [1.5, 0.8, 0.55],
          seg: [6, 4],
        });
      }
      for (let i = 0; i < 4; i++)
        H.halme(
          K,
          'halmgruen',
          [
            [-0.6, 0.18, 0],
            [-0.32, 0.17, 0],
            [0.33, 0.19, 0],
            [0.62, 0.12, 0],
          ][i],
          0.05,
          8,
          0.06,
          0.14,
          R
        );
    },
    // a stem split in half: the flat side planed roughly, bark below, long cracks; two round blocks with a notch
    stammbank: (K, par, { zufall }) => {
      const R = zufall(211),
        zo = 0.465,
        l = 0.9,
        r = i => 0.205 + 0.01 * Math.sin(i * 5) + 0.006 * Math.sin(i * 11);
      // the bark: the lower half round
      H.flaeche(
        K,
        'rinde',
        12,
        10,
        (i, j) => {
          const x = -l + 2 * l * j + (i - 0.5) * 0.0,
            a = Math.PI + i * Math.PI,
            q = r(j * 2) * (1 + 0.03 * Math.sin(a * 5 + j * 9));
          return [x, Math.cos(a) * q, zo - 0.012 + Math.sin(a) * q * 0.86];
        },
        { uv: [0.66, 1.8] }
      );
      // the seat: a hair hollow, waves of the axe, the heart crack
      H.flaeche(
        K,
        'eiche',
        9,
        16,
        (i, j) => {
          const v = 2 * i - 1,
            x = -l + 2 * l * j,
            riss = Math.abs(v + 0.12 * Math.sin(j * 6)) < 0.06 && j > 0.05 && j < 0.62 ? -0.012 : 0;
          return [x, v * r(j * 2) * 0.995, zo - 0.012 * Math.abs(v) ** 6 + 0.0028 * Math.sin(j * 31 + v * 2) + riss];
        },
        { uv: [0.42, 1.8], um: true }
      );
      for (const s of [0, 1]) {
        const v = [s ? l : -l, 0, zo - 0.03],
          uv = [0.5, 0.9],
          idx = [];
        for (let i = 0; i <= 12; i++) {
          const a = Math.PI + (i / 12) * Math.PI,
            q = r(s * 2) * (1 + 0.03 * Math.sin(a * 5 + s * 9));
          v.push(s ? l : -l, Math.cos(a) * q, zo - 0.012 + Math.sin(a) * q * 0.86);
          uv.push(0.5 + Math.cos(a) * 0.48, 0.9 + Math.sin(a) * 0.48);
          if (i) idx.push(...(s ? [0, i, i + 1] : [0, i + 1, i]));
        }
        v.push(s ? l : -l, 0, zo);
        K.netz('stirn', v, idx, { uv });
      }
      for (const [x, k] of [
        [-0.56, 0],
        [0.52, 1],
      ])
        H.stamm(K, 'rinde', [x, -0.19 + k * 0.01, 0.135], [x + 0.02, 0.19, 0.138], 0.138, 0.135, R, {
          seg: 12,
          n: 2,
          krumm: 0,
          ende: 'stirn',
          oval: 0.02,
        });
    },
    // three lengths of a stem to sit on, cracked, one with a sheepskin
    sitzkloetze: (K, par, { zufall }) => {
      const R = zufall(231);
      const K1 = [
        [-0.42, -0.12, 0.23, 0.45],
        [0.13, 0.2, 0.19, 0.355],
        [0.46, -0.2, 0.17, 0.415],
      ];
      for (const [x, y, r, h] of K1)
        H.stamm(K, 'rinde', [x, y, 0], [x + R.r(-0.01, 0.01), y, h], r * 1.04, r, R, {
          seg: 16,
          n: 3,
          krumm: 0.004,
          ende: 'stirn',
          enden: [1],
          oval: 0.03,
        });
      // the skin lies over the tall one: a ragged outline, hanging over its edge
      const [x, y, r, h] = K1[0];
      const F = (a, t) => {
        const q =
            r * (0.02 + t * (1.42 + 0.16 * Math.sin(a * 2 + 1) + 0.1 * Math.sin(a * 5) + 0.06 * Math.sin(a * 9 + 2))),
          ueber = Math.max(0, q - r * 1.05),
          b = Math.min(q, r * 1.1 + ueber * 0.25);
        return [
          x + Math.cos(a) * b,
          y + Math.sin(a) * b,
          h + 0.03 + 0.007 * Math.sin(a * 7 + t * 9) - ueber * 0.95 - (t > 0.99 ? 0.015 : 0),
        ];
      };
      H.flaeche(K, 'fell', 26, 6, (i, j) => F(i * TAU, j), { uv: [1.0, 1.0], zu: true, um: true });
      // locks along its edge
      const B = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU,
          p = F(a, 0.97);
        B.push([p[0], p[1], p[2] + 0.004, 90 - (a * 180) / Math.PI + R.r(-20, 20), R.r(-85, -50), R.r(0.03, 0.05), 0]);
      }
      K.blatt('fellspitze', 'lanze', B);
    },
    // the nest: a shell woven of willow, open to the front, a ring round the opening; a stand with a bent mast; two cushions
    haengesessel: (K, par, { zufall }) => {
      const R = zufall(251),
        E = 'pulverschwarz';
      // the foot: a flat ring open to the front with cross bars, the mast in an arc over the nest
      const fuss = [];
      for (let i = 0; i <= 22; i++) {
        const a = H.rad(-240 + (i / 22) * 300 + 0);
        fuss.push([Math.cos(a) * 0.5, -0.03 + Math.sin(a) * 0.5, 0.022]);
      }
      K.rohr(E, fuss, 0.022, { seg: 30, rad: 6 });
      for (const f of [fuss[0], fuss[22]]) K.kugel('gummi', f, 0.026, { s: [1, 1, 0.85], seg: [8, 6] });
      K.rohr(
        E,
        [
          [-0.44, -0.27, 0.022],
          [0, -0.3, 0.022],
          [0.44, -0.27, 0.022],
        ],
        0.018,
        { seg: 12, rad: 6 }
      );
      K.rohr(
        E,
        [
          [0, -0.53, 0.02],
          [0, -0.545, 0.5],
          [0, -0.55, 1.2],
          [0, -0.5, 1.66],
          [0, -0.33, 1.88],
          [0, -0.13, 1.935],
          [0, 0.03, 1.925],
        ],
        0.0245,
        { seg: 26, rad: 7 }
      );
      K.kugel(E, [0, 0.03, 1.925], 0.027, { seg: [8, 6] });
      // hook, spring, chain
      K.ring('stahl', [0, 0, 1.885], 0.022, 0.004, 'x', { seg: 12, rad: 5 });
      const fe = [];
      for (let i = 0; i <= 40; i++) fe.push([Math.cos(i * 1.0) * 0.013, Math.sin(i * 1.0) * 0.013, 1.862 - i * 0.0022]);
      K.rohr('stahl', fe, 0.0024, { seg: 44, rad: 3 });
      K.rund('stahl', [0, 0, 1.775], [0, 0, 1.705], 0.004, { seg: 5 });
      // the shell: an egg cut open; rows of the weave from the picture, its rim a thick braid
      const zm = 1.13,
        Ei = (a, e) => {
          // e: from the bottom (−1) to the top (1); a: round it, 0 to the front
          const el = (e * Math.PI) / 2,
            r = 0.47 * Math.cos(el) ** 0.82,
            z = zm + Math.sin(el) * (e > 0 ? 0.57 : 0.53);
          return [Math.sin(a) * r, Math.cos(a) * r * 0.93 - 0.02, z];
        },
        // half the opening's angle at a height: widest a little over the seat, closed at top and bottom
        auf = e => (e < -0.42 || e > 0.86 ? 0 : 1.12 * Math.sin(Math.PI * ((e + 0.42) / 1.28)) ** 0.42);
      H.flaeche(
        K,
        'korbweide',
        24,
        19,
        (i, j) => {
          const e = -0.985 + j * 1.97,
            o = auf(e);
          return Ei(o + (TAU - 2 * o) * i, e);
        },
        { uv: [2.9, 1.7], um: true }
      );
      const rim = [];
      for (let i = 0; i <= 24; i++) {
        const e = -0.42 + (i / 24) * 1.28;
        rim.push(Ei(auf(Math.min(0.8599, Math.max(-0.4199, e))), e));
      }
      for (let i = 23; i > 0; i--) {
        const e = -0.42 + (i / 24) * 1.28;
        rim.push(Ei(-auf(e), e));
      }
      K.rohr('weide', rim, 0.017, { zu: true, seg: 52, rad: 5 });
      K.ring('weide', [0, -0.02, zm + 0.565], 0.05, 0.016, 'z', { seg: 14, rad: 6 });
      K.ring('weide', [0, -0.02, zm - 0.515], 0.1, 0.014, 'z', { seg: 16, rad: 6 });
      // cushions: the thick round one it is sat on, one behind the back
      H.rundkissen(K, 'leinen', [0, 0.03, 0.745], 0.35, 0.18, R, { s: 0.92, paspel: 'paspel' });
      H.kissen(K, 'leinensalbei', [0.03, -0.29, 1.02], 0.44, 0.42, 0.15, R, {
        kipp: [
          ['x', 66, [0, -0.29, 1.02]],
          ['z', 8, [0, -0.29, 1.0]],
        ],
      });
    },
    // straw bales: three to sit on, two behind as a back; a blanket thrown over, cushions, stalks on the ground
    strohsofa: (K, par, { zufall }) => {
      const R = zufall(271);
      const h = 0.38;
      ballen(K, [-0.5, 0.18, 0], 0.88, 0.5, h, 1.5, R);
      ballen(K, [0.43, 0.2, 0], 0.9, 0.49, h - 0.01, -2.5, R);
      ballen(K, [-0.44, -0.3, 0], 0.89, 0.45, h, -1, R);
      ballen(K, [0.46, -0.29, 0], 0.87, 0.46, h, 2, R);
      ballen(K, [-0.02, -0.33, h - 0.005], 0.92, 0.37, 0.37, 1, R);
      // the blanket: over the back bale, across the seat, down the front
      H.ueberwurf(
        K,
        'leinenrost',
        -0.2,
        0.72,
        [
          [-0.53, 0.5],
          [-0.525, 0.72],
          [-0.47, 0.765],
          [-0.2, 0.765],
          [-0.12, 0.72],
          [-0.08, 0.42],
          [-0.02, 0.392],
          [0.36, 0.39],
          [0.445, 0.36],
          [0.46, 0.15],
        ],
        R,
        { auf: 0.45, falten: 2.5, schief: 0.07, eng: 0.05, nu: 12, nv: 26, hoch: 0.012 }
      );
      H.kissen(K, 'leinen', [0.3, -0.04, 0.4], 0.44, 0.42, 0.15, R, {
        kipp: [
          ['x', 62, [0.3, -0.06, 0.4]],
          ['z', -12, [0.3, -0.06, 0.4]],
        ],
      });
      H.kissen(K, 'leinensalbei', [-0.3, -0.03, 0.42], 0.42, 0.42, 0.14, R, {
        kipp: [
          ['x', 58, [-0.3, -0.05, 0.42]],
          ['z', 16, [-0.3, -0.05, 0.4]],
        ],
      });
      const B = [];
      for (let i = 0; i < 46; i++)
        B.push([
          R.r(-0.95, 0.95),
          R.r(0.4, 0.56) * (R() < 0.8 ? 1 : -1),
          0.004,
          R.r(0, 360),
          R.r(-2, 10),
          R.r(0.05, 0.13),
          0,
        ]);
      K.blatt('strohhalm', 'halm', B);
    },
  },
};
