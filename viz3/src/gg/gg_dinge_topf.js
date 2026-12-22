// ===================== natur-aussen: plants in things (GGD_TOPF, pure – gathered by gg_dinge_daten.js) =====================
// Herbs in wine crates, a hanging basket on its hook, an espalier pear, a wigwam of beans, tomatoes under their roof, an old barrow and old boots full of
// flowers, clay pots of every size, a hydrangea in half a barrel, strawberries in a tower of pots.
import { GGHILF as H } from './gg_dinge_hilf.js';
const D = 'draussen',
  G = 'glas',
  L = 'laube';
const TAU = Math.PI * 2;
const GRUEN = ['blatt', 'blatt', 'blattdunkel', 'blatthell'];
// one boot of rubber: shaft, foot, sole; its opening at the top is full of soil
function stiefel(K, m, x, y, dreh, h, neig = 0) {
  const kipp = [
      ['x', neig, [x, y, 0]],
      ['z', dreh, [x, y, 0]],
    ],
    S = (t, a) => {
      // t 0 at the ankle … 1 at the rim
      const rx = 0.048 + 0.012 * t + 0.004 * Math.sin(t * 9),
        ry = 0.056 + 0.014 * t;
      return [x + Math.cos(a) * rx, y - 0.02 + Math.sin(a) * ry - 0.006 * Math.sin(t * 3), 0.05 + t * (h - 0.05)];
    };
  H.flaeche(K, m, 14, 5, (i, j) => S(j, i * TAU), { uv: [0.36, h], zu: true, kipp });
  // the foot: from the heel to the toe, flat below
  H.flaeche(
    K,
    m,
    12,
    9,
    (i, j) => {
      const a = i * TAU,
        t = j,
        l = -0.085 + 0.255 * t,
        e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 6)), 0.42),
        w = 0.05 * e * (1 - 0.1 * Math.cos(t * 7)),
        hh = (t < 0.4 ? 0.058 : 0.058 - 0.018 * Math.sin(((t - 0.4) / 0.6) * 1.57)) * e,
        s = Math.sin(a);
      return [x + Math.cos(a) * w, y + l, 0.014 + (s > 0 ? hh * 1.1 * s : 0.004 * s) + 0.004];
    },
    { uv: [0.3, 0.26], zu: true, um: true, kipp }
  );
  K.platte(
    'sohle',
    Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * TAU,
        v = Math.sin(a);
      return [x + Math.cos(a) * (0.044 - 0.006 * v + (Math.abs(v) < 0.4 ? -0.004 : 0)), y + 0.042 + v * 0.128];
    }),
    0,
    0.02,
    { kipp }
  );
  K.ring(m, [x, y - 0.026, h], 0.0605, 0.0045, 'z', { seg: 16, rad: 5, s: [1, 1.18], kipp });
  K.kugel('erde', [x, y - 0.026, h - 0.012], 0.056, { s: [1, 1.14, 0.25], seg: [10, 4], kipp });
  return kipp;
}
// a crate for wine: thin boards, nailed, one hand hole; soil in it. Returns the height of the soil
function kiste(K, m, x, y, z, w, d, h, R, dreh = 0) {
  const kipp = [['z', dreh, [x, y, 0]]],
    t = 0.011;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const z0 = z + (i * h) / 2 + 0.002,
        z1 = z + ((i + 1) * h) / 2 - 0.002;
      K.box(
        m,
        x - w / 2,
        x + w / 2,
        y + s * (d / 2) - (s > 0 ? t : 0),
        y + s * (d / 2) + (s > 0 ? 0 : t),
        z0,
        z1 + R.r(-0.002, 0.002),
        { r: 0.002, g: 'x', kipp }
      );
    }
    K.box(
      m,
      x + s * (w / 2 - t) - (s > 0 ? t : 0),
      x + s * (w / 2 - t) + (s > 0 ? 0 : t),
      y - d / 2 + t,
      y + d / 2 - t,
      z,
      z + h,
      { g: 'y', kipp }
    );
    K.box(
      'spaltschwarz',
      x + s * (w / 2 - t) + (s > 0 ? 0 : -0.0006),
      x + s * (w / 2 - t) + (s > 0 ? 0.0006 : 0),
      y - 0.045,
      y + 0.045,
      z + h * 0.62,
      z + h * 0.76,
      { kipp }
    );
    for (const q of [-1, 1])
      K.box(
        m,
        x + s * (w / 2 - 0.024) - 0.008,
        x + s * (w / 2 - 0.024) + 0.008,
        y + q * (d / 2 - 0.02) - 0.008,
        y + q * (d / 2 - 0.02) + 0.008,
        z + 0.004,
        z + h - 0.012,
        { kipp }
      );
  }
  K.box(m, x - w / 2 + t, x + w / 2 - t, y - d / 2 + t, y + d / 2 - t, z + 0.002, z + 0.012, { kipp });
  K.box('erde', x - w / 2 + t, x + w / 2 - t, y - d / 2 + t, y + d / 2 - t, z + h * 0.6, z + h * 0.84, { kipp });
  return z + h * 0.84;
}
export const GGD_TOPF = {
  stoff: {
    spaltschwarz: { c: 0x17120d, r: 1 },
    irisblau: { c: 0x5a62b8, r: 0.8, zwei: true },
    lavendel: { c: 0x7f6cb4, r: 0.9, zwei: true },
    petunie: { c: 0xb8418c, r: 0.8, zwei: true },
    petunieweiss: { c: 0xf4eef2, r: 0.8, zwei: true },
    lobelie: { c: 0x4a5fc0, r: 0.85, zwei: true },
    margerite: { c: 0xf6f4ea, r: 0.85, zwei: true },
    studenten: { c: 0xe8902a, r: 0.85, zwei: true },
    hortensie: { c: 0x8fa3dc, r: 0.85, zwei: true },
    hortensierosa: { c: 0xc49ad6, r: 0.85, zwei: true },
    hortensiekern: { c: 0x7d8ec4, r: 0.9 },
    bluetemitte: { c: 0xe9b52e, r: 0.9 },
    feuerbohne: { c: 0xd23a25, r: 0.8, zwei: true },
    blattsilber: { c: 0x8b9b7e, r: 0.9, zwei: true },
    salbeiblatt: { c: 0x8fa183, r: 0.95, zwei: true },
    blattrot: { c: 0x7d4a45, r: 0.85, zwei: true },
    buchskern: { bild: 'laubwerk', c: 0x355428, r: 0.95 },
    hauswurz: { c: 0x7e9a6a, r: 0.8, zwei: true },
    kokos: { c: 0x6f4f31, r: 1 },
    stiefelgruen: { c: 0x3f6145, r: 0.38 },
    stiefelgelb: { c: 0xd9a92b, r: 0.4 },
    stiefelrot: { c: 0xa93327, r: 0.4 },
    sohle: { c: 0x2c2620, r: 0.85 },
    altholz: { mat: 'weather', c: 0x9c958a },
    fassreif: { c: 0x46423d, r: 0.6, me: 0.6 },
    erdbeere: { c: 0xc4281f, r: 0.35 },
    birnefrucht: { c: 0xc3b24c, r: 0.5 },
    birnerot: { c: 0xb8743c, r: 0.5 },
    schiefer: { c: 0x3b3f42, r: 0.85 },
    laubkern: { bild: 'laubwerk', c: 0x3f6030, r: 0.95 },
    schnittlauch: { c: 0xb58ac8, r: 0.95 },
    rindeglatt: { c: 0x7b684f, r: 0.95 },
    kiesel: { c: 0xa9a396, r: 1 },
    kalk: { c: 0xd8d0c0, r: 1 },
    basalt: { c: 0x35383a, r: 0.55 },
    wellklar: { mat: 'wellklar', c: 0xe4eef0, zwei: true },
  },
  dinge: [
    {
      id: 'kraeuterkisten',
      name: 'Kräutertreppe aus Weinkisten',
      text: 'Drei alte Kisten übereinander: Rosmarin, Salbei, Schnittlauch, Thymian, Basilikum, Petersilie.',
      kat: 'pflanze',
      bau: 'kraeuterkisten',
      mass: [1.02, 0.92, 0.75],
      passt: [D, G],
      such: 'Kräuter Kräutergarten Küche Kiste Rosmarin Basilikum Hochbeet',
      preis: 48,
    },
    {
      id: 'blumenampel',
      name: 'Blumenampel am Haken',
      text: 'Kokoskorb an drei Ketten, Petunien und Lobelien hängen weit über den Rand.',
      kat: 'pflanze',
      bau: 'blumenampel',
      mass: [0.65, 1.95, 0.59],
      passt: [D],
      such: 'Hängekorb Petunien Ampel Blumen Haken Terrasse',
      preis: 45,
    },
    {
      id: 'spalierbirne',
      name: 'Spalierbirne',
      text: 'Eine Birne, an Drähten waagerecht gezogen – trägt auf zwei Metern und braucht nur 40 cm Tiefe.',
      kat: 'pflanze',
      bau: 'spalierbirne',
      mass: [2.35, 2.0, 0.56],
      passt: [D],
      such: 'Spalier Obst Birne Apfel Spalierobst Sichtschutz Draht',
      preis: 120,
    },
    {
      id: 'bohnentipi',
      name: 'Bohnentipi',
      text: 'Sieben Haselstangen, oben gebunden; Feuerbohnen klettern hinauf. Innen ist Platz für ein Kind.',
      kat: 'pflanze',
      bau: 'bohnentipi',
      mass: [1.66, 2.35, 1.66],
      passt: [D],
      such: 'Bohnen Feuerbohne Kinder Zelt Rankhilfe Gemüse Haselstangen',
      preis: 12,
    },
    {
      id: 'tomatendach',
      name: 'Tomaten unter ihrem Dach',
      text: 'Drei Pflanzen an Schnüren; das klare Dach hält den Regen ab, damit die Braunfäule nicht kommt.',
      kat: 'pflanze',
      bau: 'tomatendach',
      mass: [1.99, 2.13, 1.0],
      passt: [D],
      such: 'Tomatenhaus Tomate Gemüse Regenschutz Überdachung',
      preis: 95,
    },
    {
      id: 'blumenkarre',
      name: 'Alte Holzkarre voll Blumen',
      text: 'Hat fünfzig Jahre Mist gefahren, jetzt Margeriten, Petunien und Lobelien.',
      kat: 'pflanze',
      bau: 'blumenkarre',
      mass: [0.78, 0.87, 1.76],
      passt: [D],
      such: 'Schubkarre Blumen Deko Landhaus Bauerngarten Margerite',
      preis: 90,
    },
    {
      id: 'stiefelblumen',
      name: 'Bepflanzte Gummistiefel',
      text: 'Drei Stiefel, die nicht mehr dicht sind: Studentenblumen, Petunien, Hornveilchen.',
      kat: 'pflanze',
      bau: 'stiefelblumen',
      mass: [0.7, 0.45, 0.42],
      passt: [D],
      such: 'Stiefel Blumen Deko Kinder lustig Gummistiefel',
      preis: 9,
    },
    {
      id: 'terrakotta-gruppe',
      name: 'Tontöpfe in allen Größen',
      text: 'Lavendel, Buchskugel, Hauswurz, ein leerer, ein umgekippter – Moos und Kalk am Rand.',
      kat: 'pflanze',
      bau: 'terrakottagruppe',
      mass: [1.16, 0.76, 0.9],
      passt: [D, G],
      such: 'Terrakotta Topf Töpfe Lavendel Mediterran Terrasse Kübel',
      preis: 88,
    },
    {
      id: 'fasshortensie',
      name: 'Hortensie im halben Weinfass',
      text: 'Eichendauben mit Eisenreifen, darin eine blaue Hortensie – für den Platz im Halbschatten.',
      kat: 'pflanze',
      bau: 'fasshortensie',
      mass: [1.07, 0.98, 1.08],
      passt: [D],
      such: 'Fass Weinfass Hortensie Kübelpflanze Schatten Eiche',
      preis: 75,
    },
    {
      id: 'erdbeerturm',
      name: 'Erdbeerturm',
      text: 'Vier Tontöpfe ineinander gestellt, aus jedem Rand hängen Erdbeeren – naschen ohne Bücken.',
      kat: 'pflanze',
      bau: 'erdbeerturm',
      mass: [0.79, 0.72, 0.81],
      passt: [D, G],
      such: 'Erdbeeren Turm naschen Balkon Topf Obst Kinder',
      preis: 38,
    },
  ],
  bau: {
    kraeuterkisten: (K, par, { zufall, zweig, blaetter }) => {
      const R = zufall(501),
        m = 'altholz';
      // two below side by side (turned a little), one across them behind, one as a step in front
      kiste(K, m, 0.05, -0.2, 0, 0.56, 0.34, 0.27, R, 2);
      const z1 = kiste(K, m, 0.03, -0.2, 0.272, 0.54, 0.33, 0.26, R, -3),
        z2 = kiste(K, m, -0.25, 0.17, 0, 0.5, 0.33, 0.25, R, 4),
        z3 = kiste(K, m, 0.29, 0.16, 0, 0.4, 0.31, 0.23, R, -7);
      const Bl = {};
      // rosemary: upright woody twigs with needles
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          q = 0.05 * Math.sqrt(i / 13),
          p = [-0.12 + Math.cos(a) * q, -0.2 + Math.sin(a) * q, z1],
          h = R.r(0.24, 0.42);
        zweig(K, R, Bl, p, [p[0] + Math.cos(a) * h * 0.32, p[1] + Math.sin(a) * h * 0.24, z1 + h], 19, {
          m: ['blattdunkel', 'blattsilber', 'blattdunkel'],
          gr: [0.034, 0.05],
          holz: 'stiel',
          rh: 0.0028,
        });
      }
      blaetter(K, Bl, 'nadel');
      // sage: broad grey leaves; two flowering stems
      H.strauss(K, R, [0.16, -0.2, z1], [0.13, 0.12], 0.17, {
        n: 52,
        blatt: ['salbeiblatt', 'salbeiblatt', 'blattsilber'],
        gr: [0.06, 0.09],
        f: 'oval',
      });
      H.rispen(K, R, [0.16, -0.2, z1 + 0.08], 0.07, 7, 0.17, 0.26, 'stiel', 'lavendel', { lang: 0.09 });
      // chives with their round flowers, thyme, parsley and basil in front
      H.halme(K, 'blatt', [-0.38, 0.17, z2], 0.055, 46, 0.18, 0.28, R, { n0: 66, n1: 88 });
      for (let i = 0; i < 6; i++) {
        const a = i * 2.1,
          p = [-0.38 + Math.cos(a) * 0.06, 0.17 + Math.sin(a) * 0.05, z2 + R.r(0.25, 0.32)];
        K.rund('stiel', [-0.38 + Math.cos(a) * 0.02, 0.17 + Math.sin(a) * 0.02, z2], p, 0.0017, { seg: 3 });
        K.fels('schnittlauch', p, 0.019, i + 3, { det: 0 });
      }
      H.strauss(K, R, [-0.18, 0.17, z2], [0.12, 0.11], 0.11, {
        n: 66,
        blatt: ['blattdunkel', 'blattsilber'],
        gr: [0.018, 0.028],
        haengt: 0.09,
      });
      H.strauss(K, R, [0.21, 0.16, z3], [0.085, 0.085], 0.17, {
        n: 34,
        blatt: ['blatthell', 'blatt'],
        gr: [0.055, 0.075],
        f: 'oval',
      });
      H.strauss(K, R, [0.38, 0.15, z3], [0.08, 0.085], 0.14, {
        n: 46,
        blatt: ['blatt', 'blatthell'],
        gr: [0.034, 0.05],
        f: 'feige',
      });
      // tags of slate without a word on them
      for (const [x, y, z, a] of [
        [-0.27, 0.29, z2, 8],
        [0.29, 0.27, z3, -12],
        [0.04, -0.075, z1, 4],
      ]) {
        K.rund('esche', [x, y, z - 0.03], [x, y, z + 0.07], 0.003, { seg: 4 });
        K.box('schiefer', x - 0.03, x + 0.03, y, y + 0.004, z + 0.045, z + 0.085, {
          r: 0.002,
          kipp: [
            ['x', -14, [x, y, z + 0.06]],
            ['z', a, [x, y, 0]],
          ],
        });
      }
    },
    blumenampel: (K, par, { zufall }) => {
      const R = zufall(521),
        E = 'schmiede',
        x = 0.12,
        zk = 1.32;
      const bg = [];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI - (i / 12) * Math.PI * 1.05;
        bg.push([-0.03 + Math.cos(a) * 0.15, 0, 1.79 + Math.sin(a) * 0.15]);
      }
      K.rohr(
        E,
        [[-0.18, 0, 0], [-0.18, 0.003, 0.7], [-0.18, 0, 1.4], ...bg, [0.137, 0, 1.765], [0.15, 0, 1.785]],
        0.0085,
        { seg: 38, rad: 6 }
      );
      K.rohr(
        E,
        [
          [-0.18, 0, 0.18],
          [-0.1, 0, 0.17],
          [-0.085, 0, 0.1],
          [-0.086, 0, 0],
        ],
        0.0065,
        { seg: 12, rad: 5 }
      );
      // a scroll as a brace
      const sc = [];
      for (let i = 0; i <= 10; i++)
        sc.push([-0.175 + 0.06 * Math.sin(i * 0.55), 0, 1.5 + i * 0.022 + 0.02 * Math.cos(i * 0.8)]);
      K.rohr(E, sc, 0.004, { seg: 14, rad: 3 });
      K.dreh(
        'kokos',
        [x, 0, zk],
        [
          [0, -0.16],
          [0.07, -0.15],
          [0.13, -0.1],
          [0.165, -0.02],
          [0.17, 0.004],
          [0.155, 0.006],
          [0.15, -0.01],
        ],
        { seg: 20 }
      );
      for (const [z, r] of [
        [0.003, 0.171],
        [-0.06, 0.152],
        [-0.115, 0.115],
      ])
        K.ring(E, [x, 0, zk + z], r, 0.0028, 'z', { seg: 18, rad: 3 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        K.rohr(
          E,
          [
            [x + Math.cos(a) * 0.171, Math.sin(a) * 0.171, zk],
            [x + Math.cos(a) * 0.152, Math.sin(a) * 0.152, zk - 0.06],
            [x + Math.cos(a) * 0.1, Math.sin(a) * 0.1, zk - 0.127],
            [x, 0, zk - 0.165],
          ],
          0.0021,
          { seg: 6, rad: 3 }
        );
      }
      for (const a of [30, 150, 270])
        K.rund(E, [x + Math.cos(H.rad(a)) * 0.168, Math.sin(H.rad(a)) * 0.168, zk], [x, 0, zk + 0.4], 0.0022, {
          seg: 4,
        });
      K.ring(E, [x, 0, zk + 0.415], 0.016, 0.003, 'x', { seg: 10, rad: 4 });
      H.strauss(K, R, [x, 0, zk], 0.24, 0.15, {
        n: 95,
        blatt: ['blatt', 'blatthell', 'blattdunkel'],
        gr: [0.038, 0.055],
        haengt: 0.13,
        bluete: [
          ['petunie', 'lappen', 0.034, 24, 0.0],
          ['petunieweiss', 'lappen', 0.031, 9, 0.1],
          ['lobelie', 'lappen', 0.014, 40, 0.72],
        ],
      });
      // trailing shoots
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + 0.2,
          l = R.r(0.18, 0.4),
          P = t => [
            x + Math.cos(a) * (0.19 + 0.07 * Math.sin(t * 2)),
            Math.sin(a) * (0.19 + 0.07 * Math.sin(t * 2)),
            zk - t * l + 0.02,
          ];
        K.rohr('stiel', [P(0), P(0.35), P(0.7), P(1)], 0.0016, { seg: 7, rad: 3 });
        const B = [],
          F = [];
        for (let k = 0; k < 7; k++) {
          const p = P((k + 0.6) / 7);
          B.push([...p, 90 - (a * 180) / Math.PI + (k % 2 ? 60 : -60), -22, R.r(0.028, 0.04), 0]);
          if (k % 2)
            F.push([
              p[0] + Math.cos(a) * 0.012,
              p[1] + Math.sin(a) * 0.012,
              p[2],
              90 - (a * 180) / Math.PI + 180,
              72,
              0.014,
              0,
            ]);
        }
        K.blatt('blatt', 'laub', B);
        K.blatt('lobelie', 'lappen', F);
      }
    },
    // two posts, three wires; the stem in the middle, three pairs of arms tied to the wires, spurs with leaves, pears hanging
    spalierbirne: (K, par, { zufall, zweig, blaetter }) => {
      const R = zufall(541),
        Bl = {},
        zs = [0.55, 1.05, 1.55];
      for (const s of [-1, 1])
        H.stamm(K, 'altholz', [s * 1.12, 0, 0], [s * 1.12 + R.r(-0.02, 0.02), 0, 1.92], 0.042, 0.036, R, {
          seg: 8,
          n: 5,
          ende: 'hirn',
          enden: [1],
        });
      for (const z of [...zs, 1.84]) K.rund('zink', [-1.11, 0.03, z], [1.11, 0.03, z], 0.0016, { seg: 3 });
      const St = H.stamm(K, 'rinde', [0.0, 0.02, 0], [0.012, 0.03, 1.8], 0.034, 0.013, R, {
        seg: 7,
        n: 7,
        krumm: 0.03,
        ast: 0.12,
      });
      for (const [k, z] of zs.entries())
        for (const s of [-1, 1]) {
          const a = St(z / 1.8 - 0.045),
            L0 = 1.0 - k * 0.05 + R.r(-0.04, 0.04),
            pts = [
              a,
              [s * 0.1, 0.03, z - 0.035],
              [s * 0.3, 0.035, z + 0.004],
              [s * 0.65, 0.035, z + R.r(-0.012, 0.012)],
              [s * L0, 0.032, z + 0.02],
            ];
          K.rohr('rindeglatt', pts, 0.0115 - k * 0.0015, { seg: 10, rad: 5 });
          K.ring('seil', [s * 0.55, 0.034, z], 0.0145, 0.0028, 'x', { seg: 7, rad: 3 });
          // spurs along the arm: a short twig with a rosette of leaves
          const n = 9;
          for (let i = 0; i < n; i++) {
            const x = s * (0.16 + ((L0 - 0.16) * (i + 0.5)) / n),
              o = i % 3 === 2 ? -1 : 1,
              b = [x + R.r(-0.03, 0.03), 0.035 + R.r(-0.05, 0.07), z + o * R.r(0.07, 0.15)];
            zweig(K, R, Bl, [x, 0.035, z], b, 6, {
              m: ['blattdunkel', 'blatt', 'blatt'],
              gr: [0.082, 0.12],
              holz: i % 2 ? 'holzzweig' : null,
              rh: 0.0042,
            });
            if ((i * 2 + k) % 7 < 2) {
              const p = [x + 0.012, 0.06 + R.r(0, 0.02), z - 0.045];
              K.rund('holzzweig', [x, 0.036, z], [p[0], p[1], p[2] - 0.004], 0.0018, { seg: 3 });
              K.dreh(
                (i >> 1) % 2 ? 'birnerot' : 'birnefrucht',
                [p[0], p[1], p[2] - 0.098],
                [
                  [0, 0.001],
                  [0.022, 0.002],
                  [0.035, 0.022],
                  [0.032, 0.046],
                  [0.0135, 0.082],
                  [0, 0.097],
                ],
                { seg: 8, kipp: [['y', R.r(-8, 8), p]] }
              );
            }
          }
        }
      const o = St(0.98);
      for (let i = 0; i < 4; i++)
        zweig(K, R, Bl, o, [o[0] + Math.cos(i * 1.6) * 0.1, o[1] + Math.sin(i * 1.6) * 0.06, o[2] + R.r(0.1, 0.2)], 6, {
          m: ['blatt', 'blatthell'],
          gr: [0.07, 0.1],
          holz: 'holzzweig',
          rh: 0.004,
        });
      blaetter(K, Bl, 'laub');
      // the tree's ring of soil, mulched
      K.dreh(
        'erde',
        [0, 0.02, 0],
        [
          [0.27, 0],
          [0.22, 0.022],
          [0.1, 0.034],
          [0, 0.036],
        ],
        { seg: 18 }
      );
      for (let i = 0; i < 5; i++)
        H.halme(K, 'halmgruen', [Math.cos(i * 1.3) * 0.25, Math.sin(i * 1.3) * 0.21, 0], 0.05, 7, 0.07, 0.16, R);
    },
    bohnentipi: (K, par, { zufall }) => {
      const R = zufall(561),
        n = 7,
        O = [0.01, 0, 2.16],
        BL = { blatt: [], blatthell: [], blattdunkel: [] },
        F = [],
        hu = [];
      for (let i = 0; i < n; i++) {
        const a = ((i + (i ? R.r(-0.12, 0.12) : 0)) / n) * TAU + 0.25,
          f = [Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.0],
          d = H.norm(H.minus([O[0] + Math.cos(a + 2.2) * 0.02, O[1] + Math.sin(a + 2.2) * 0.02, O[2]], f)),
          e = H.plus(f, d, 2.36 + R.r(-0.05, 0.1)),
          P = H.stamm(K, 'rindeglatt', f, e, 0.0145, 0.0085, R, { seg: 5, n: 6, krumm: 0.03, ast: 0.1 });
        // the bean winds up the pole; leaves in threes, thinner towards the top
        const hoch = R.r(0.62, 0.93),
          v = [];
        for (let k = 0; k <= 18; k++) {
          const t = (k / 18) * hoch,
            p = P(t),
            w = k * 1.35;
          v.push([p[0] + Math.cos(w) * 0.02, p[1] + Math.sin(w) * 0.02, p[2] + 0.01]);
        }
        K.rohr('stiel', v, 0.0036, { seg: 20, rad: 3 });
        for (let k = 0; k < 15; k++) {
          const t = (0.035 + (k + R()) / 15.5) * hoch,
            p = P(t),
            w = k * 2.4 + i,
            aus = R.r(0.05, 0.12),
            q = [p[0] + Math.cos(w) * aus, p[1] + Math.sin(w) * aus, p[2] - 0.01],
            y = 90 - (w * 180) / Math.PI,
            g = R.r(0.1, 0.145) * (1.1 - t * 0.35),
            m = ['blatt', 'blatt', 'blatthell', 'blattdunkel'][Math.floor(R() * 4)];
          BL[m].push(
            [...q, y, -28 + R.r(-12, 12), g, 0],
            [...q, y + 82, -20, g * 0.86, 12],
            [...q, y - 82, -20, g * 0.86, -12]
          );
          if (k % 5 === 2 && t > 0.25)
            for (let j = 0; j < 3; j++)
              F.push([
                q[0] + Math.cos(w) * 0.03,
                q[1] + Math.sin(w) * 0.03,
                q[2] + 0.03 + j * 0.02,
                y + 180 + j * 60,
                62,
                0.018,
                0,
              ]);
          if (k % 5 === 4 && t > 0.2) hu.push([q[0], q[1], q[2] - 0.02, w]);
        }
      }
      for (const m of Object.keys(BL)) K.blatt(m, 'laub', BL[m]);
      K.blatt('feuerbohne', 'lappen', F);
      for (const [x, y, z, w] of hu.slice(0, 16))
        K.rohr(
          'bohne',
          [
            [x, y, z],
            [x + 0.006, y, z - 0.07],
            [x + Math.cos(w) * 0.02, y + Math.sin(w) * 0.02, z - R.r(0.13, 0.17)],
          ],
          0.0055,
          { seg: 4, rad: 4 }
        );
      for (let i = 0; i < 4; i++)
        K.ring('seil', [O[0], O[1], O[2] - 0.03 + i * 0.012], 0.037, 0.005, 'z', { seg: 10, rad: 4 });
      K.dreh(
        'erde',
        [0, 0, 0],
        [
          [0.83, 0],
          [0.76, 0.03],
          [0.66, 0.042],
          [0.56, 0.028],
          [0.5, 0],
        ],
        { seg: 28 }
      );
    },
    tomatendach: (K, par, { zufall, zweig }) => {
      const R = zufall(581),
        m = 'laerche',
        w = 0.92,
        yh = -0.36,
        yv = 0.34,
        z = y => 2.05 - ((y - yh) / (yv - yh)) * 0.17;
      for (const x of [-w, w]) {
        for (const y of [yh, yv])
          K.box(m, x - 0.0225, x + 0.0225, y - 0.0225, y + 0.0225, 0, z(y) - 0.03, { r: 0.004, g: 'z' });
        K.stab(m, [x, yh - 0.09, z(yh) + 0.005], [x, yv + 0.13, z(yv) - 0.03], 0.05, 0.034, { u: [1, 0, 0], r: 0.003 });
        K.stab(m, [x, yh, 1.62], [x, yv - 0.05, 1.8], 0.04, 0.02, { u: [1, 0, 0], r: 0.003 });
      }
      for (const y of [yh, yv])
        K.box(m, -w - 0.06, w + 0.06, y - 0.017, y + 0.017, z(y) - 0.012, z(y) + 0.03, { r: 0.003, g: 'x' });
      K.box(m, -w, w, 0.0, 0.03, 1.83, 1.87, { r: 0.003, g: 'x' });
      K.box(m, -w, w, yh - 0.01, yh + 0.012, 0.5, 0.57, { g: 'x', r: 0.003 });
      // the roof: a clear corrugated sheet
      H.flaeche(
        K,
        'wellklar',
        52,
        1,
        (i, j) => {
          const y = yh - 0.12 + j * (yv - yh + 0.3);
          return [(2 * i - 1) * (w + 0.075), y, z(y) + 0.045 + 0.011 * Math.sin(i * TAU * 13)];
        },
        { uv: [2, 1] }
      );
      // a bed edged with boards, straw on the soil
      for (const s of [-1, 1])
        K.box(m, -w + 0.02, w - 0.02, s > 0 ? 0.26 : -0.3, s > 0 ? 0.285 : -0.275, 0, 0.13, { g: 'x', r: 0.003 });
      for (const s of [-1, 1])
        K.box(m, s * (w - 0.032) - 0.012, s * (w - 0.032) + 0.012, -0.275, 0.26, 0, 0.13, { g: 'y', r: 0.003 });
      K.box('erde', -w + 0.03, w - 0.03, -0.275, 0.26, 0, 0.105);
      const st = [];
      for (let i = 0; i < 60; i++)
        st.push([R.r(-w + 0.06, w - 0.06), R.r(-0.26, 0.24), 0.107, R.r(0, 360), R.r(-3, 14), R.r(0.07, 0.15), 0]);
      K.blatt('strohhalm', 'halm', st);
      const farbe = [
          ['tomate', 'tomate'],
          ['tomate', 'tomateorange'],
          ['tomateorange', 'tomategruen'],
          ['tomategruen', 'tomategruen'],
        ],
        Bl = {};
      for (const [k, x0] of [-0.58, 0.02, 0.6].entries()) {
        const S = t => [
          x0 + 0.018 * Math.sin(t * 11 + k),
          0.012 + 0.015 * Math.cos(t * 9),
          0.1 + t * (1.62 - k * 0.09),
        ];
        K.rund('seil', [x0, 0.015, 0.1], [x0, 0.015, 1.84], 0.0016, { seg: 3 });
        K.rohr('stiel', [0, 0.2, 0.4, 0.6, 0.8, 1].map(S), 0.0075, { seg: 14, rad: 5 });
        for (let i = 0; i < 11; i++) {
          const t = 0.16 + i * 0.076,
            a = i * 2.4 + k,
            l = R.r(0.17, 0.27) * (i > 8 ? 0.65 : 1),
            p = S(Math.min(1, t)),
            e = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l * 0.8, p[2] - R.r(0.02, 0.08)];
          zweig(K, R, Bl, p, e, 6, {
            m: ['blatt', 'blatt', 'blattdunkel'],
            gr: [0.08, 0.125],
            haeng: 20,
            holz: i % 2 ? 'stiel' : null,
            rh: 0.003,
          });
        }
        for (let i = 0; i < 4; i++) {
          const p = S(0.24 + i * 0.185),
            a = i * 2.4 + k * 1.3 + 0.9,
            c = [Math.cos(a) * 0.055, Math.sin(a) * 0.055];
          for (let j = 0; j < 4; j++)
            K.kugel(
              farbe[i][j % 2],
              [p[0] + c[0] + R.r(-0.022, 0.022), p[1] + c[1] + R.r(-0.022, 0.022), p[2] - 0.02 - j * 0.033],
              R.r(0.024, 0.033) * (i === 3 ? 0.75 : 1),
              { s: [1, 1, 0.88], seg: [6, 4] }
            );
        }
      }
      for (const q of Object.keys(Bl)) K.blatt(q, 'laub', Bl[q]);
    },
    // the farm's old barrow: a tray of boards, a spoked wheel with an iron tyre, the handles worn; it leans to one side
    blumenkarre: (K, par, { zufall }) => {
      const R = zufall(601),
        m = 'altholz',
        yw = 0.66,
        rw = 0.2;
      for (const s of [-1, 1]) {
        K.stab(m, [s * 0.32, -0.88, 0.5], [s * 0.1, yw + 0.04, rw + 0.012], 0.045, 0.034, { u: [1, 0, 0], r: 0.007 });
        K.rund(m, [s * 0.34, -0.9, 0.505], [s * 0.3, -0.72, 0.475], 0.019, { seg: 8 });
        K.stab(m, [s * 0.255, -0.34, 0.42], [s * 0.3, -0.42, 0.0], 0.042, 0.034, { u: [1, 0, 0], r: 0.005 });
      }
      K.box(m, -0.27, 0.27, -0.42, -0.385, 0.14, 0.18, { g: 'x', r: 0.004 });
      // the wheel
      K.dreh(
        m,
        [-0.016, yw, rw],
        [
          [rw - 0.05, 0],
          [rw - 0.012, 0],
          [rw - 0.012, 0.032],
          [rw - 0.05, 0.032],
          [rw - 0.05, 0],
        ],
        { seg: 22, ax: 'x' }
      );
      K.dreh(
        'fassreif',
        [-0.0165, yw, rw],
        [
          [rw - 0.0125, 0],
          [rw, 0.002],
          [rw, 0.031],
          [rw - 0.0125, 0.033],
        ],
        { seg: 22, ax: 'x' }
      );
      K.rund(m, [-0.045, yw, rw], [0.045, yw, rw], 0.034, { seg: 10 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        K.stab(
          m,
          [0, yw + Math.cos(a) * 0.03, rw + Math.sin(a) * 0.03],
          [0, yw + Math.cos(a) * (rw - 0.045), rw + Math.sin(a) * (rw - 0.045)],
          0.026,
          0.018,
          { u: [1, 0, 0] }
        );
      }
      K.rund('schmiede', [-0.13, yw, rw], [0.13, yw, rw], 0.008, { seg: 6 });
      // the tray: floor, sloping sides of two boards, a gap here and there
      const zb = 0.4,
        E = [
          [-0.235, -0.46],
          [0.235, -0.46],
          [0.19, 0.4],
          [-0.19, 0.4],
        ],
        O = [
          [-0.375, -0.58],
          [0.375, -0.58],
          [0.29, 0.5],
          [-0.29, 0.5],
        ],
        zo = [0.65, 0.65, 0.62, 0.62];
      K.netz(
        m,
        E.flatMap(([x, y]) => [x, y, zb]),
        [0, 2, 1, 0, 3, 2],
        { flach: true, kasten: true }
      );
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        for (const [t0, t1] of [
          [0, 0.485],
          [0.51, 1],
        ]) {
          const P = (q, t, d) => {
              const o = [E[q][0] + (O[q][0] - E[q][0]) * t, E[q][1] + (O[q][1] - E[q][1]) * t, zb + (zo[q] - zb) * t],
                nx = k === 1 ? 1 : k === 3 ? -1 : 0,
                ny = k === 0 ? -1 : k === 2 ? 1 : 0;
              return [o[0] - nx * d, o[1] - ny * d, o[2]];
            },
            v = [
              P(k, t0, 0),
              P(n, t0, 0),
              P(n, t1, 0),
              P(k, t1, 0),
              P(k, t0, 0.02),
              P(n, t0, 0.02),
              P(n, t1, 0.02),
              P(k, t1, 0.02),
            ].flat(),
            l = Math.hypot(O[n][0] - O[k][0], O[n][1] - O[k][1]);
          K.netz(
            m,
            v,
            [
              0, 1, 2, 0, 2, 3, 5, 4, 7, 5, 7, 6, 3, 2, 6, 3, 6, 7, 1, 0, 4, 1, 4, 5, 0, 3, 7, 0, 7, 4, 2, 1, 5, 2, 5,
              6,
            ],
            {
              flach: true,
              uv: [t0, 0, t0, l, t1, l, t1, 0, t0, 0, t0, l, t1, l, t1, 0].map((q, i) => (i % 2 ? q : q * 0.27 + k)),
            }
          );
        }
      }
      K.netz(
        'erde',
        [
          [-0.33, -0.53],
          [0.33, -0.53],
          [0.26, 0.46],
          [-0.26, 0.46],
        ].flatMap(([x, y]) => [x, y, 0.585]),
        [0, 1, 2, 0, 2, 3],
        { flach: true }
      );
      H.strauss(K, R, [0.02, 0.24, 0.585], [0.27, 0.24], 0.17, {
        n: 58,
        blatt: GRUEN,
        gr: [0.045, 0.07],
        haengt: 0.08,
        bluete: [
          ['petunie', 'lappen', 0.036, 20],
          ['petunieweiss', 'lappen', 0.034, 7],
        ],
      });
      H.strauss(K, R, [-0.05, -0.17, 0.585], [0.27, 0.24], 0.23, {
        n: 62,
        blatt: ['blatthell', 'blatt'],
        gr: [0.05, 0.08],
        f: 'lanze',
        stiel: 0.05,
        bluete: [['margerite', 'strahl', 0.034, 21]],
        mitte: 'bluetemitte',
      });
      H.strauss(K, R, [0.16, -0.42, 0.585], [0.19, 0.15], 0.1, {
        n: 40,
        blatt: ['blattdunkel', 'blatt'],
        gr: [0.022, 0.034],
        haengt: 0.17,
        bluete: [['lobelie', 'lappen', 0.015, 42]],
      });
      H.strauss(K, R, [-0.22, -0.45, 0.585], [0.15, 0.13], 0.12, {
        n: 30,
        blatt: ['blatt', 'blattdunkel'],
        gr: [0.03, 0.05],
        f: 'feige',
        haengt: 0.06,
        bluete: [['studenten', 'strahl', 0.028, 10]],
      });
      for (const [x, y] of [
        [-0.3, -0.42],
        [0.3, -0.42],
        [0, yw],
      ])
        H.halme(K, 'halmgruen', [x, y, 0], 0.05, 8, 0.07, 0.17, R);
    },
    stiefelblumen: (K, par, { zufall }) => {
      const R = zufall(621);
      stiefel(K, 'stiefelgruen', -0.2, -0.05, -14, 0.3);
      stiefel(K, 'stiefelgelb', 0.02, 0.05, 9, 0.255);
      stiefel(K, 'stiefelrot', 0.23, -0.04, 32, 0.2);
      H.strauss(K, R, [-0.2, -0.076, 0.3], 0.105, 0.12, {
        n: 34,
        blatt: ['blatt', 'blattdunkel'],
        gr: [0.03, 0.046],
        f: 'feige',
        haengt: 0.03,
        stiel: 0.02,
        bluete: [['studenten', 'strahl', 0.027, 11]],
      });
      H.strauss(K, R, [0.02, 0.024, 0.255], 0.1, 0.1, {
        n: 32,
        blatt: ['blatthell', 'blatt'],
        gr: [0.032, 0.046],
        haengt: 0.06,
        bluete: [['petunie', 'lappen', 0.028, 12]],
      });
      H.strauss(K, R, [0.245, -0.062, 0.2], 0.085, 0.075, {
        n: 28,
        blatt: ['blatt', 'blattdunkel'],
        gr: [0.024, 0.036],
        haengt: 0.03,
        bluete: [
          ['irisblau', 'lappen', 0.019, 9],
          ['petunieweiss', 'lappen', 0.018, 5],
        ],
        mitte: 'bluetemitte',
      });
    },
    terrakottagruppe: (K, par, { zufall, topf }) => {
      const R = zufall(641);
      // the big one with lavender in flower
      const z1 = topf(K, -0.3, -0.14, 0, 0.21, 0.37, { seg: 18 });
      H.strauss(K, R, [-0.3, -0.14, z1 - 0.01], 0.2, 0.17, {
        n: 74,
        blatt: ['blattsilber', 'salbeiblatt'],
        gr: [0.06, 0.1],
        f: 'lanze',
      });
      H.rispen(K, R, [-0.3, -0.14, z1 + 0.05], 0.13, 36, 0.24, 0.36, 'stiel', 'lavendel');
      // a ball of box, clipped – a hand trimmed it, so it is not a sphere
      const z2 = topf(K, 0.16, -0.2, 0, 0.155, 0.26, { m: 'tondunkel', seg: 16 }),
        B = [];
      K.kugel('buchskern', [0.16, -0.2, z2 + 0.15], 0.152, { s: [1, 1.03, 0.95], seg: [12, 8] });
      for (let i = 0; i < 210; i++) {
        const u = 1 - (2 * (i + 0.5)) / 210,
          a = i * 2.39996,
          q = Math.sqrt(1 - u * u),
          r = 0.158 * (1 + 0.03 * Math.sin(a * 3 + u * 5));
        B.push([
          0.16 + Math.cos(a) * q * r,
          -0.2 + Math.sin(a) * q * r,
          z2 + 0.15 + u * r * 0.95,
          90 - (a * 180) / Math.PI + R.r(-50, 50),
          Math.asin(u) * 57 * 0.7 + R.r(-28, 28),
          R.r(0.034, 0.048),
          0,
        ]);
      }
      K.blatt(
        'blattdunkel',
        'laub',
        B.filter((_, i) => i % 3)
      );
      K.blatt(
        'blatt',
        'laub',
        B.filter((_, i) => !(i % 3))
      );
      // a wide bowl of houseleeks
      K.dreh(
        'ton',
        [0.36, 0.17, 0],
        [
          [0, 0],
          [0.12, 0],
          [0.175, 0.07],
          [0.19, 0.075],
          [0.19, 0.1],
          [0.17, 0.1],
          [0.155, 0.075],
        ],
        { seg: 20 }
      );
      K.scheibe('kiesel', [0.36, 0.17, 0.085], 0.166, 'z', { seg: 18 });
      const hw = { hauswurz: [], blattrot: [], blattsilber: [] };
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          q = 0.125 * Math.sqrt((i + 0.3) / 11),
          g = R.r(0.03, 0.05),
          m = ['hauswurz', 'hauswurz', 'blattrot', 'blattsilber'][i % 4];
        for (const [n, ne, k] of [
          [7, 16, 1],
          [5, 52, 0.72],
        ])
          for (let j = 0; j < n; j++)
            hw[m].push([0.36 + Math.cos(a) * q, 0.17 + Math.sin(a) * q, 0.088, (j / n) * 360 + ne, ne, g * k, 0]);
      }
      for (const m of Object.keys(hw)) K.blatt(m, 'laub', hw[m]);
      // small ones: an empty one, one with a seedling, one lying on its side with its soil spilt
      topf(K, -0.06, 0.2, 0, 0.085, 0.15, { leer: true });
      const z3 = topf(K, 0.1, 0.12, 0, 0.066, 0.115, { m: 'tondunkel' });
      H.strauss(K, R, [0.1, 0.12, z3], 0.055, 0.08, {
        n: 20,
        blatt: ['blatthell', 'blatt'],
        gr: [0.028, 0.04],
        bluete: [['studenten', 'strahl', 0.022, 4]],
      });
      topf(K, -0.42, 0.24, 0.076, 0.078, 0.14, {
        leer: true,
        kipp: [
          ['x', -83, [-0.42, 0.24, 0.076]],
          ['z', 34, [-0.42, 0.24, 0]],
        ],
      });
      K.dreh(
        'erde',
        [-0.31, 0.37, 0],
        [
          [0.1, 0],
          [0.07, 0.016],
          [0, 0.027],
        ],
        { seg: 9 }
      );
      // lime and moss on the big pots
      for (let i = 0; i < 12; i++) {
        const a = R() * TAU;
        K.kugel(
          i % 3 ? 'moos' : 'kalk',
          [-0.3 + Math.cos(a) * 0.147, -0.14 + Math.sin(a) * 0.147, R.r(0.004, 0.04)],
          R.r(0.01, 0.02),
          { s: [1.2, 1.2, 0.6], seg: [5, 3] }
        );
      }
    },
    fasshortensie: (K, par, { zufall }) => {
      const R = zufall(661),
        h = 0.42,
        rf = z => 0.275 + 0.055 * Math.sin(((z + 0.1) / 0.62) * Math.PI * 0.86);
      // staves: each its own width, the joints a little open
      const n = 19;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + 0.006,
          a1 = ((i + 1) / n) * TAU - 0.006;
        H.flaeche(
          K,
          'eiche',
          1,
          4,
          (u, v) => {
            const a = a0 + (a1 - a0) * u,
              r = rf(v * h);
            return [Math.cos(a) * r, Math.sin(a) * r, v * h + (v === 1 ? R.r(-0.0, 0.0) : 0)];
          },
          { uv: [0.09, h] }
        );
        K.netz(
          'eiche',
          [a0, a1].flatMap(a => [
            Math.cos(a) * rf(h),
            Math.sin(a) * rf(h),
            h,
            Math.cos(a) * (rf(h) - 0.026),
            Math.sin(a) * (rf(h) - 0.026),
            h,
            Math.cos(a) * (rf(h) - 0.028),
            Math.sin(a) * (rf(h) - 0.028),
            h - 0.08,
          ]),
          [0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2],
          { flach: true, uv: [0, 0, 0.026, 0, 0.1, 0, 0, 0.09, 0.026, 0.09, 0.1, 0.09] }
        );
      }
      K.dreh(
        'spaltschwarz',
        [0, 0, 0],
        [
          [0, 0.01],
          [0.262, 0.01],
          [rf(0.1) - 0.012, 0.1],
          [rf(0.3) - 0.012, 0.3],
        ],
        { seg: 20 }
      );
      for (const [z, b] of [
        [0.045, 0.036],
        [0.19, 0.032],
        [0.35, 0.036],
      ])
        K.dreh(
          'fassreif',
          [0, 0, z - b / 2],
          [
            [rf(z - b / 2) + 0.0005, 0],
            [rf(z - b / 2) + 0.004, 0],
            [rf(z + b / 2) + 0.004, b],
            [rf(z + b / 2) + 0.0005, b],
          ],
          { seg: 24 }
        );
      K.scheibe('erde', [0, 0, h - 0.055], rf(h - 0.05) - 0.026, 'z', { seg: 20 });
      // the shrub: stems, big toothed leaves, heads of flowers in two tones
      const z0 = h - 0.05;
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          q = 0.13 + 0.18 * Math.sqrt(i / 9);
        K.rund(
          'holzzweig',
          [Math.cos(a) * 0.06, Math.sin(a) * 0.06, z0],
          [Math.cos(a) * q, Math.sin(a) * q, z0 + R.r(0.3, 0.42)],
          0.0065,
          { w2: 0.004, seg: 5 }
        );
      }
      H.strauss(K, R, [0, 0, z0 + 0.12], 0.4, 0.36, {
        n: 92,
        blatt: ['blatt', 'blatt', 'blattdunkel', 'blatthell'],
        gr: [0.12, 0.17],
        f: 'oval',
        haengt: 0.05,
      });
      for (let i = 0; i < 8; i++) {
        const a = i * 2.39996 + 0.4,
          t = Math.sqrt((i + 0.35) / 8),
          c = [Math.cos(a) * 0.36 * t, Math.sin(a) * 0.35 * t, z0 + 0.12 + 0.42 * Math.cos(t * 1.25)],
          r = R.r(0.075, 0.1),
          m = i % 3 === 1 ? 'hortensierosa' : 'hortensie',
          S = [];
        K.kugel('hortensiekern', c, r * 0.86, { s: [1, 1, 0.78], seg: [8, 5] });
        for (let k = 0; k < 19; k++) {
          const u = 1 - (1.5 * (k + 0.5)) / 19,
            b = k * 2.39996,
            q = Math.sqrt(1 - u * u);
          S.push([
            c[0] + Math.cos(b) * q * r,
            c[1] + Math.sin(b) * q * r,
            c[2] + u * r * 0.8,
            90 - (b * 180) / Math.PI + 180,
            90 - Math.asin(u) * 57.3,
            r * 0.39,
            0,
          ]);
        }
        K.blatt(m, 'lappen', S);
      }
    },
    erdbeerturm: (K, par, { zufall, topf }) => {
      const R = zufall(681);
      let z = 0;
      const Bl = [],
        Bd = [],
        F = [];
      for (const [k, [r, h]] of [
        [0.3, 0.3],
        [0.225, 0.25],
        [0.16, 0.21],
        [0.105, 0.16],
      ].entries()) {
        const zs = topf(K, 0.01 * k, 0, z, r, h, { m: k % 2 ? 'tondunkel' : 'ton', seg: 18 - k * 2 }),
          n = [11, 9, 7, 5][k];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + k * 0.5,
            q = r * (k === 3 ? 0.45 : 0.84),
            p = [0.01 * k + Math.cos(a) * q, Math.sin(a) * q, zs];
          // three leaflets on a stalk, out over the rim
          for (let j = 0; j < 3; j++) {
            const b = a + (j - 1) * 0.55 + R.r(-0.15, 0.15),
              l = R.r(0.05, 0.09),
              e = [p[0] + Math.cos(b) * l, p[1] + Math.sin(b) * l, p[2] + R.r(0.02, 0.075)],
              y = 90 - (b * 180) / Math.PI,
              g = R.r(0.062, 0.085);
            if (j === 1) K.rund('stiel', p, e, 0.0018, { seg: 3 });
            for (const d of [0, 70, -70])
              (j === 1 ? Bd : Bl).push([...e, y + d, R.r(-22, 6), g * (d ? 0.85 : 1), d * 0.15]);
          }
          if (i % 2 === 0) {
            const l = R.r(0.05, 0.1),
              e = [0.01 * k + Math.cos(a + 0.2) * (r + 0.03), Math.sin(a + 0.2) * (r + 0.03), z + h - l];
            K.rohr('stiel', [p, [e[0], e[1], z + h + 0.03], e], 0.0015, { seg: 5, rad: 3 });
            const m = i % 4 ? 'erdbeere' : i % 8 ? 'tomategruen' : 'erdbeere';
            K.dreh(
              m,
              [e[0], e[1], e[2] - 0.034],
              [
                [0, 0],
                [0.008, 0.005],
                [0.0155, 0.02],
                [0.0145, 0.029],
                [0, 0.034],
              ],
              { seg: 7 }
            );
          } else F.push([p[0] + Math.cos(a) * 0.05, p[1] + Math.sin(a) * 0.05, zs + 0.07, R.r(0, 360), 14, 0.0135, 0]);
        }
        z = zs - 0.05;
      }
      K.blatt('blatt', 'laub', Bl);
      K.blatt('blattdunkel', 'laub', Bd);
      K.blatt('margerite', 'stern', F);
    },
  },
};
