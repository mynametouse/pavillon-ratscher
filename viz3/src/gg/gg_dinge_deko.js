// ===================== natur-aussen: what makes a garden cosy (GGD_DEKO, pure – gathered by gg_dinge_daten.js) =====================
// Falko, 23.12.2026: „vielleicht aber auch Dekos, Blumensträuße, ja, alles was so schöne Gartendekoration, auch am Abend, stimmungsvolle Kerzen“. Bouquets in jugs
// and buckets, a wreath for the door and one for the table, cushions and a blanket, a picnic on the lawn, a long table laid for six, a wind chime that turns
// in the air, a house for insects, an arch full of roses.
import { GGHILF as H } from './gg_dinge_hilf.js';
import { GGBLUMEN as B } from './gg_dinge_blumen.js';
const D = 'draussen',
  L = 'laube',
  G = 'glas',
  S = 'sauna';
const TAU = Math.PI * 2;
// a pine cone standing on c
function zapfen(K, c, g, kipp) {
  const pr = [[0, 0]];
  for (let i = 0; i < 5; i++) {
    const t = i / 5,
      r = 0.42 * g * Math.sin(0.5 + t * 2.3);
    pr.push([r + 0.08 * g, (0.08 + t * 0.84) * g], [r * 0.72, (0.18 + t * 0.84) * g]);
  }
  pr.push([0, g]);
  K.dreh('zapfen', c, pr, { seg: 6, kipp });
}
// knife and fork, cut out of a sheet as they are stamped: outlines in metres, the handle towards −y
const MESSER = [
    [-0.0062, -0.1],
    [0.0062, -0.1],
    [0.0068, -0.022],
    [0.0042, 0],
    [0.0085, 0.014],
    [0.009, 0.072],
    [0.0052, 0.102],
    [-0.0022, 0.107],
    [-0.0046, 0.1],
    [-0.0046, 0],
    [-0.0068, -0.022],
  ],
  GABEL = [
    [-0.0058, -0.095],
    [0.0058, -0.095],
    [0.0034, -0.012],
    [0.0032, 0.03],
    [0.0112, 0.049],
    ...[0, 1, 2, 3].flatMap(i => [
      [0.0118 - i * 0.00675, 0.066],
      [0.0118 - i * 0.00675, 0.096],
      [0.0085 - i * 0.00675, 0.096],
      [0.0085 - i * 0.00675, 0.066],
    ]),
    [-0.0112, 0.049],
    [-0.0032, 0.03],
    [-0.0034, -0.012],
  ];
function besteck(K, P, x, y, z, s, dreh) {
  // s: on which side of the table one sits – the handle towards the one who eats
  K.platte(
    'silbern',
    P.map(([a, b]) => [x + a, y - b * s]),
    z + 0.001,
    z + 0.0034,
    { kipp: [['z', dreh, [x, y, 0]]] }
  );
}
// a candle in a glass jar standing on (x, y, z): r, h of the jar, kh how much wax is left
function glaslicht(K, x, y, z, r, h, kh, o = {}) {
  K.dreh('glas', [x, y, z], H.glasForm(r, h, 0.002), { seg: 12 });
  K.dreh(
    'wachs',
    [x, y, z + 0.006],
    [
      [0, 0],
      [r * 0.8, 0],
      [r * 0.8, kh],
      [r * 0.5, kh - 0.003],
      [0, kh - 0.004],
    ],
    { seg: 10, gl: true }
  );
  K.rund('docht', [x, y, z + kh], [x + 0.001, y, z + kh + 0.01], 0.001, { seg: 4 });
  K.lohe([x, y, z + kh + 0.005], 0.0085, 0.038, { n: 2 });
  K.hof([x, y, z + kh + 0.024], o.hof || 0.3);
}
// a taper or a pillar candle on c: r, h; its rim run down on one side
function kerze(K, m, c, r, h) {
  K.dreh(
    m,
    c,
    [
      [0, 0],
      [r, 0],
      [r * 0.98, h * 0.96],
      [r * 0.86, h],
      [r * 0.4, h - 0.004],
      [0, h - 0.004],
    ],
    { seg: 10, gl: m === 'wachs' }
  );
  K.kugel(m, [c[0] + r * 0.96, c[1], c[2] + h * 0.86], r * 0.24, { s: [0.7, 1, 3], seg: [5, 4], gl: m === 'wachs' });
  K.rund('docht', [c[0], c[1], c[2] + h - 0.006], [c[0] + 0.001, c[1], c[2] + h + 0.008], 0.0011, { seg: 4 });
  K.lohe([c[0], c[1], c[2] + h + 0.003], 0.0095, 0.043, { n: 2 });
  K.hof([c[0], c[1], c[2] + h + 0.026], 0.34);
}
const ROSA = ['rosa3', 'rosa2', 'rosa1', 'creme1'],
  CREME = ['creme2', 'creme2', 'creme1', 'bluetenweiss'];
export const GGD_DEKO = {
  stoff: {
    keramik: { c: 0xe3d8c2, r: 0.42 },
    keramikblau: { c: 0x55748a, r: 0.34 },
    // (not all metal: a mirror shows the blue of the night, spoons by candlelight are warm)
    silbern: { c: 0xb6b8b8, r: 0.4, me: 0.3 },
    kruste: { c: 0xd9a868, r: 0.95 },
    creme1: { c: 0xf6e9d2, r: 0.8, zwei: true },
    creme2: { c: 0xeccfa4, r: 0.8, zwei: true },
    rosa1: { c: 0xf0c3b0, r: 0.8, zwei: true },
    rosa2: { c: 0xe39a8c, r: 0.8, zwei: true },
    rosa3: { c: 0xcc6f6a, r: 0.8, zwei: true },
    dahlie1: { c: 0xb8342a, r: 0.8, zwei: true },
    dahlie2: { c: 0xd9632c, r: 0.8, zwei: true },
    dahlie3: { c: 0xeea24a, r: 0.8, zwei: true },
    pflaume: { c: 0x6e2f56, r: 0.8, zwei: true },
    sonnengelb: { c: 0xf0b01c, r: 0.8, zwei: true },
    sonnentief: { c: 0xd98a12, r: 0.8, zwei: true },
    kernbraun: { c: 0x3b2516, r: 1 },
    kernhell: { c: 0x74502a, r: 1 },
    kornblau: { c: 0x3c55c0, r: 0.8, zwei: true },
    kornlila: { c: 0x5f3f9a, r: 0.8, zwei: true },
    mohnrot: { c: 0xd4321f, r: 0.7, zwei: true },
    mohnkern: { c: 0x20231a, r: 0.9 },
    kosmeerosa: { c: 0xde7cae, r: 0.8, zwei: true },
    eukalyptus: { c: 0x8ea598, r: 0.8, zwei: true },
    lavendelblau: { c: 0x7a68b4, r: 0.9, zwei: true },
    beere: { c: 0xa82420, r: 0.35 },
    zweigbraun: { c: 0x66523c, r: 0.95 },
    leinenband: { c: 0xd8c9a8, r: 0.95, zwei: true },
    wein: { c: 0x3d0f1a, r: 0.1 },
    flasche: { c: 0x23351f, r: 0.12 },
    brot: { c: 0xb27a42, r: 0.95 },
    brotkruste: { c: 0x8a5428, r: 0.95 },
    kaese: { c: 0xecc766, r: 0.6 },
    seite: { c: 0xf3ecd9, r: 0.95, zwei: true },
    bambusloch: { c: 0x2a1d10, r: 1 },
    rohrgelb: { c: 0xcfae6c, r: 0.75 },
    schindel: { c: 0x8a7c6a, r: 0.95 },
    ziegelrot: { c: 0xa85a3e, r: 0.95 },
    kupferblatt: { c: 0xb87345, r: 0.38, me: 1 },
    lehmfarbe: { c: 0xc9a878, r: 1 },
    schmiedegrau: { c: 0x3a3a38, r: 0.55, me: 0.5 },
  },
  dinge: [
    {
      id: 'strauss-rosen',
      kahl: true,
      name: 'Rosenstrauß im Krug',
      text: 'Gartenrosen in Apricot und Creme mit Eukalyptus und Schleierkraut, im alten Milchkrug.',
      kat: 'deko',
      bau: 'straussrosen',
      mass: [0.37, 0.45, 0.38],
      klein: true,
      boden: true,
      passt: [D, L, G],
      such: 'Blumen Blumenstrauß Rosen Vase Krug Tischdeko Strauß',
      preis: 32,
    },
    {
      id: 'strauss-wiese',
      kahl: true,
      name: 'Wiesenstrauß in der Kanne',
      text: 'Margeriten, Kornblumen, Mohn und Gräser aus der eigenen Wiese, in der Emaillekanne.',
      kat: 'deko',
      bau: 'strausswiese',
      mass: [0.35, 0.5, 0.33],
      klein: true,
      boden: true,
      passt: [D, L, G],
      such: 'Blumen Blumenstrauß Margeriten Mohn Kornblumen Vase Kanne',
      preis: 12,
    },
    {
      id: 'strauss-dahlien',
      kahl: true,
      name: 'Dahlien im Glas',
      text: 'Rot, orange, gelb und pflaumenblau – der Strauß für August bis zum ersten Frost.',
      kat: 'deko',
      bau: 'straussdahlien',
      mass: [0.34, 0.37, 0.33],
      klein: true,
      boden: true,
      passt: [D, L, G],
      such: 'Blumen Blumenstrauß Herbst Vase Glas Dahlie',
      preis: 24,
    },
    {
      id: 'sonnenblumen-eimer',
      kahl: true,
      name: 'Sonnenblumen im Zinkeimer',
      text: 'Fünf große Köpfe im alten Eimer, für neben die Tür oder die Bank.',
      kat: 'deko',
      bau: 'sonnenblumeneimer',
      mass: [0.64, 0.94, 0.68],
      passt: [D, L, G],
      such: 'Blumen Blumenstrauß Sonnenblume Eimer Eingang',
      preis: 28,
    },
    {
      id: 'tuerkranz',
      name: 'Türkranz mit Rosen',
      text: 'Aus Weide gewunden, mit Eukalyptus, Lavendel und kleinen Rosen, am Leinenband.',
      kat: 'deko',
      bau: 'tuerkranz',
      mass: [0.54, 0.61, 0.14],
      wand: true,
      tuer: true,
      haft: [0.24, 0.04, 0.6],
      hoch: 1.35,
      passt: [D, L],
      such: 'Kranz Tür Haustür Willkommen Wand Weide',
      preis: 38,
    },
    {
      id: 'kerzenkranz',
      kahl: true,
      name: 'Kerzenkranz für den Tisch',
      text: 'Vier dicke Kerzen in einem Kranz aus Tanne, Zapfen und roten Beeren.',
      kat: 'deko',
      bau: 'kerzenkranz',
      mass: [0.57, 0.18, 0.55],
      klein: true,
      boden: true,
      passt: [D, L, G],
      nutzen: [{ art: 'licht', at: [0, 0, 0.18], farbe: 0xffa850, weite: 3, staerke: 1 }],
      such: 'Kranz Kerzen Tisch Advent Winter Abend Tischdeko',
      zuend: 'Kerzen',
      preis: 35,
    },
    {
      id: 'kissen-decke',
      kahl: true,
      name: 'Kissen und Wolldecke',
      text: 'Drei Kissen und eine gefaltete Decke mit Fransen – macht aus jeder Bank einen Lieblingsplatz.',
      kat: 'deko',
      bau: 'kissendecke',
      mass: [0.95, 0.47, 0.39],
      klein: true,
      boden: true,
      passt: [D, L, G, S],
      such: 'Kissen Decke Bank gemütlich Wolle Plaid',
      preis: 85,
    },
    {
      id: 'picknick',
      kahl: true,
      name: 'Picknick auf der Wiese',
      text: 'Karierte Decke, Kissen, Korb, Brot, Käse, Wein – und ein Buch, das offen liegt.',
      kat: 'deko',
      bau: 'picknick',
      mass: [2.09, 0.38, 1.64],
      passt: [D],
      nutzen: [
        { art: 'sitzen', at: [-0.42, -0.18], eye: 0.84, yaw: 0, zu: [0, 0.9] },
        { art: 'liegen', at: [0.35, -0.1], eye: 0.32, yaw: 0 },
      ],
      such: 'Decke Picknickdecke Korb Wein Brot Buch Wiese Sommer',
      preis: 95,
    },
    {
      id: 'tafel',
      name: 'Gedeckte Tafel für sechs',
      text: 'Langer Tisch aus alten Bohlen, Leinenläufer, Teller, Gläser, Rosen und Kerzen im Glas.',
      kat: 'tisch',
      bau: 'tafel',
      gross: true,
      mass: [2.39, 1.04, 1.72],
      passt: [D],
      nutzen: [
        { art: 'sitzen', at: [-0.72, -0.72], eye: 1.22, yaw: 0 },
        { art: 'sitzen', at: [0.02, -0.72], eye: 1.22, yaw: 0 },
        { art: 'sitzen', at: [0.74, -0.72], eye: 1.22, yaw: 0 },
        { art: 'sitzen', at: [-0.72, 0.72], eye: 1.22, yaw: 180 },
        { art: 'sitzen', at: [0.02, 0.72], eye: 1.22, yaw: 180 },
        { art: 'sitzen', at: [0.74, 0.72], eye: 1.22, yaw: 180 },
        { art: 'licht', at: [0, 0, 0.9], farbe: 0xffa850, weite: 3.5, staerke: 1.2 },
      ],
      such: 'Tisch gedeckt Essen Fest Familie Sommerfest Abendessen Gäste Kerzen',
      zuend: 'Kerzen',
      preis: 460,
    },
    {
      id: 'windspiel',
      rasen: true,
      name: 'Windspiel am Haken',
      text: 'Sechs Klangrohre unter einer Holzscheibe, unten ein Kupferblatt, das der Wind mitnimmt.',
      kat: 'deko',
      bau: 'windspiel',
      mass: [0.31, 1.77, 0.14],
      passt: [D],
      such: 'Klangspiel Klang Wind Glockenspiel Rohre Kupfer',
      preis: 45,
    },
    {
      id: 'insektenhaus',
      rasen: true,
      name: 'Insektenhotel auf Pfosten',
      text: 'Schilf, Bambus, gebohrtes Hartholz, Lehm und Zapfen unter einem Schindeldach; Front nach Südosten.',
      kat: 'deko',
      bau: 'insektenhaus',
      gross: true,
      mass: [1.02, 1.73, 0.26],
      passt: [D],
      such: 'Insekten Bienen Wildbienen Hotel Nisthilfe Nützlinge Schilf Bambus',
      preis: 120,
    },
    {
      id: 'rosenbogen-alt',
      rasen: true,
      name: 'Rankbogen voller Rosen',
      text: 'Geschmiedeter Bogen, zwei Kletterrosen haben ihn nach fünf Jahren zugewachsen.',
      kat: 'pflanze',
      bau: 'rosenbogenalt',
      gross: true,
      mass: [2.08, 2.62, 1.08],
      passt: [D],
      such: 'Rosenbogen Rose Kletterrose Pergola Eingang Durchgang Bogen',
      preis: 240,
    },
  ],
  bau: {
    straussrosen: (K, par, { zufall }) => {
      const R = zufall(701),
        m = 'keramik';
      K.dreh(
        m,
        [0, 0, 0],
        [
          [0, 0],
          [0.058, 0],
          [0.074, 0.012],
          [0.094, 0.06],
          [0.092, 0.112],
          [0.068, 0.162],
          [0.055, 0.186],
          [0.057, 0.206],
          [0.064, 0.218],
          [0.06, 0.219],
          [0.05, 0.2],
          [0.048, 0.18],
        ],
        { seg: 18 }
      );
      K.rohr(
        m,
        [
          [-0.056, 0, 0.204],
          [-0.108, 0, 0.196],
          [-0.128, 0, 0.142],
          [-0.108, 0, 0.09],
          [-0.088, 0, 0.074],
        ],
        0.0082,
        { seg: 12, rad: 6 }
      );
      B.strauss(
        K,
        R,
        [0, 0, 0.216],
        0.05,
        0.1,
        [
          {
            art: 'rose',
            M: ROSA,
            n: 6,
            g: [0.036, 0.046],
            h: [0.09, 0.165],
            weit: 0.95,
            kelch: 'blattdunkel',
            blatt: 1,
            laub: 'blattdunkel',
            lg: [0.05, 0.07],
          },
          {
            art: 'rose',
            M: CREME,
            n: 3,
            g: [0.034, 0.042],
            h: [0.1, 0.15],
            weit: 0.9,
            kelch: 'blattdunkel',
            blatt: 1,
            laub: 'blattdunkel',
            lg: [0.05, 0.07],
          },
          { art: 'knospe', M: ['rosa3', 'rosa2'], n: 3, g: [0.013, 0.017], h: [0.17, 0.22], weit: 1, kelch: 'blatt' },
        ],
        { gruen: [['blattdunkel', 'oval', 0.05, 0.075, 6, 1.5]], gh: 0.1, kragen: ['gross', 15, 0.085, 0.125] }
      );
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.5;
        B.zweig(
          K,
          R,
          [Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.21],
          [Math.cos(a) * R.r(0.17, 0.21), Math.sin(a) * R.r(0.17, 0.21), R.r(0.3, 0.4)],
          6,
          0.034,
          'eukalyptus',
          'rund',
          'stiel',
          0.08
        );
      }
      B.schleier(K, R, 'bluetenweiss', 'stiel', [0, 0, 0.21], [0.01, 0, 0.33], 0.15, 40);
    },
    strausswiese: (K, par, { zufall }) => {
      const R = zufall(711),
        m = 'emaille';
      K.dreh(
        m,
        [0, 0, 0],
        [
          [0, 0],
          [0.068, 0],
          [0.072, 0.006],
          [0.07, 0.03],
          [0.058, 0.17],
          [0.056, 0.2],
          [0.052, 0.2],
          [0.054, 0.17],
        ],
        { seg: 18 }
      );
      K.ring('emailleblau', [0, 0, 0.2], 0.054, 0.0032, 'z', { seg: 18, rad: 4 });
      K.ring('emailleblau', [0, 0, 0.006], 0.071, 0.003, 'z', { seg: 18, rad: 4 });
      K.rohr(
        'emailleblau',
        [
          [-0.057, 0, 0.18],
          [-0.108, 0, 0.176],
          [-0.12, 0, 0.12],
          [-0.108, 0, 0.066],
          [-0.066, 0, 0.056],
        ],
        0.0062,
        { seg: 12, rad: 5 }
      );
      // the spout, a scar in the enamel under it
      K.dreh(
        m,
        [0.05, 0, 0.13],
        [
          [0.022, 0],
          [0.02, 0.03],
          [0.012, 0.085],
        ],
        { seg: 8, kipp: [['y', 34, [0.05, 0, 0.13]]] }
      );
      K.kugel('rost', [0.02, 0.0665, 0.05], 0.006, { s: [1.4, 0.3, 1], seg: [6, 4] });
      B.strauss(
        K,
        R,
        [0, 0, 0.198],
        0.05,
        0.1,
        [
          {
            art: 'margerite',
            M: ['bluetenweiss'],
            n: 7,
            g: [0.026, 0.033],
            h: [0.12, 0.26],
            weit: 0.85,
            mitte: 'sonnengelb',
            dick: 0.0016,
          },
          {
            art: 'kornblume',
            M: ['kornblau', 'kornlila'],
            n: 5,
            g: [0.019, 0.024],
            h: [0.13, 0.25],
            weit: 0.9,
            kelch: 'blattgrau',
            dick: 0.0014,
          },
          {
            art: 'mohn',
            M: ['mohnrot'],
            n: 3,
            g: [0.033, 0.04],
            h: [0.16, 0.25],
            weit: 0.85,
            mitte: 'mohnkern',
            dick: 0.0015,
          },
        ],
        { gruen: [['blatt', 'lanze', 0.07, 0.11, 10, 1.2]], gh: 0.12, kragen: ['fein', 13, 0.1, 0.15] }
      );
      H.halme(K, 'halmgruen', [0, 0, 0.19], 0.035, 26, 0.16, 0.31, R, { n0: 52, n1: 88 });
      // quaking heads of the grasses
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + 0.4,
          q = R.r(0.07, 0.15),
          z = 0.198 + R.r(0.19, 0.29);
        K.rohr(
          'rohrgelb',
          [
            [Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.2],
            [Math.cos(a) * q * 0.55, Math.sin(a) * q * 0.55, z - 0.05],
            [Math.cos(a) * q, Math.sin(a) * q, z],
          ],
          0.0009,
          { seg: 5, rad: 3 }
        );
        for (let k = 0; k < 2; k++)
          K.fels(
            'rohrgelb',
            [Math.cos(a) * (q + k * 0.004), Math.sin(a) * (q + k * 0.004), z + 0.004 - k * 0.018],
            0.0058,
            i + k,
            { det: 0, s: [1, 1, 2.3] }
          );
      }
    },
    straussdahlien: (K, par, { zufall }) => {
      const R = zufall(721);
      K.dreh(
        'glas',
        [0, 0, 0],
        [
          [0, 0],
          [0.05, 0],
          [0.056, 0.006],
          [0.05, 0.08],
          [0.058, 0.19],
          [0.055, 0.19],
          [0.046, 0.08],
          [0.05, 0.014],
          [0, 0.012],
        ],
        { seg: 16 }
      );
      K.scheibe('nass', [0, 0, 0.135], 0.049, 'z', { seg: 14 });
      B.strauss(
        K,
        R,
        [0, 0, 0.186],
        0.05,
        0.16,
        [
          {
            art: 'dahlie',
            M: ['dahlie1'],
            n: 2,
            g: [0.048, 0.055],
            h: [0.09, 0.14],
            weit: 0.95,
            blatt: 1,
            laub: 'blattdunkel',
            lg: [0.07, 0.1],
          },
          {
            art: 'dahlie',
            M: ['dahlie2', 'dahlie2', 'dahlie3'],
            n: 2,
            g: [0.044, 0.052],
            h: [0.1, 0.16],
            weit: 0.95,
            blatt: 1,
            laub: 'blattdunkel',
            lg: [0.07, 0.1],
          },
          { art: 'dahlie', M: ['pflaume'], n: 1, g: [0.044, 0.048], h: [0.11, 0.15], weit: 0.9 },
          {
            art: 'kosmee',
            M: ['kosmeerosa'],
            n: 4,
            g: [0.028, 0.034],
            h: [0.16, 0.22],
            weit: 1,
            mitte: 'sonnengelb',
            dick: 0.0014,
          },
        ],
        {
          gruen: [
            ['blattdunkel', 'oval', 0.06, 0.1, 16, 1.6],
            ['blatt', 'oval', 0.05, 0.08, 8, 1.4],
          ],
          kragen: ['gross', 12, 0.11, 0.16],
          gh: 0.11,
        }
      );
      for (let i = 0; i < 9; i++) {
        const a = i * 2.2,
          p = [Math.cos(a) * R.r(0.05, 0.13), Math.sin(a) * R.r(0.05, 0.13), 0.2 + R.r(0.08, 0.17)];
        K.rund('stiel', [0, 0, 0.19], p, 0.0011, { seg: 3 });
        K.fels('beere', p, 0.0075, i, { det: 0 });
      }
    },
    sonnenblumeneimer: (K, par, { zufall }) => {
      const R = zufall(731);
      K.dreh(
        'zinkblech',
        [0, 0, 0],
        [
          [0, 0.012],
          [0.1, 0.012],
          [0.102, 0],
          [0.108, 0.012],
          [0.124, 0.13],
          [0.128, 0.134],
          [0.128, 0.142],
          [0.138, 0.262],
          [0.145, 0.268],
          [0.144, 0.276],
          [0.134, 0.272],
          [0.118, 0.12],
        ],
        { seg: 22 }
      );
      for (const s of [-1, 1]) K.kugel('zink', [s * 0.142, 0, 0.245], 0.012, { s: [0.6, 1, 1.2], seg: [7, 5] });
      K.ring('zink', [0, -0.01, 0.245], 0.144, 0.0036, 'y', {
        a0: 0,
        bogen: 180,
        seg: 18,
        rad: 4,
        kipp: [['x', 112, [0, 0, 0.245]]],
      });
      const L0 = [];
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.35,
          t = i === 0 ? 0.25 : 1,
          l = [0.6, 0.52, 0.43, 0.56, 0.38][i],
          ne = [0.12, 0.44, 0.52, 0.4, 0.58][i],
          p = [Math.cos(a) * 0.06 * t, Math.sin(a) * 0.06 * t, 0.24],
          e = [p[0] + Math.cos(a) * Math.sin(ne) * l, p[1] + Math.sin(a) * Math.sin(ne) * l, p[2] + Math.cos(ne) * l],
          // the heavy heads nod: they look out more than up
          n = H.norm([Math.cos(a) * 1.0 + 0.1, Math.sin(a) * 1.0 + 0.35, 0.42]);
        K.rohr(
          'stiel',
          [
            [p[0] * 0.5, p[1] * 0.5, 0.05],
            p,
            H.mix(p, e, 0.55),
            [e[0] - n[0] * 0.03, e[1] - n[1] * 0.03, e[2] - 0.012],
            e,
          ],
          0.0062,
          { seg: 10, rad: 5 }
        );
        B.kopf(K, R, 'sonnenblume', e, n, R.r(0.105, 0.128), ['sonnentief', 'sonnengelb'], {
          mitte: 'kernbraun',
          kern: 'kernhell',
        });
        L0.push([p, e, a]);
      }
      const Bl = { blatt: [], blattdunkel: [] };
      L0.forEach(([p, e, a], i) => {
        for (let k = 0; k < 3; k++) {
          const q = H.mix(p, e, 0.25 + k * 0.22);
          Bl[k % 2 ? 'blatt' : 'blattdunkel'].push([
            ...q,
            90 - (a * 180) / Math.PI + (k % 2 ? 75 : -70) + i * 9,
            8 - k * 6,
            R.r(0.13, 0.18),
            R.r(-15, 15),
          ]);
        }
      });
      for (const m of Object.keys(Bl)) K.blatt(m, 'rund', Bl[m]);
      H.halme(K, 'halmgruen', [0, 0, 0.25], 0.09, 16, 0.14, 0.3, R, { n0: 48, n1: 80 });
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.9;
        B.zweig(
          K,
          R,
          [Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.25],
          [Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.31],
          6,
          0.045,
          'blattdunkel',
          'oval',
          'stiel',
          0.02
        );
      }
    },
    // a ring of willow, bound with leaves on one side only: the bare rods show opposite
    tuerkranz: (K, par, { zufall }) => {
      const R = zufall(741),
        M = [0, 0.03, 0.258],
        P = (a, r, y) => [M[0] + Math.sin(a) * r, M[1] + y, M[2] + Math.cos(a) * r];
      for (let k = 0; k < 5; k++) {
        const pts = [],
          f = R() * 6;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          pts.push(P(a, 0.19 + 0.013 * Math.sin(a * 3 + f) + (k - 2) * 0.006, 0.012 * Math.cos(a * 4 + f * 2)));
        }
        K.rohr(k % 2 ? 'zweigbraun' : 'rinde', pts, 0.0046, { zu: true, seg: 30, rad: 4 });
      }
      const E = [],
        Lb = [],
        Eu = [];
      for (let i = 0; i < 130; i++) {
        // thick at the lower left, thinning out over the ring
        const t = Math.pow(R(), 1.35) * 2.5 * (i % 2 ? 1 : -1),
          a = 3.9 + t,
          r = 0.19 + R.r(-0.03, 0.035),
          p = P(a, r, R.r(0.0, 0.03));
        const l = [p[0], p[1], p[2], 0, 0, R.r(0.04, 0.062), 0];
        // leaves along the ring: pointing along the tangent, lifted off the wall
        const dir = [Math.cos(a) * (i % 2 ? 1 : -1), R.r(0.25, 0.9), -Math.sin(a) * (i % 2 ? 1 : -1)],
          q = H.norm([dir[0] + R.r(-0.5, 0.5), dir[1], dir[2] + R.r(-0.5, 0.5)]);
        l[3] = (Math.atan2(q[0], q[1]) * 180) / Math.PI;
        l[4] = (Math.asin(q[2]) * 180) / Math.PI;
        l[6] = R.r(-40, 40);
        (i % 3 === 0 ? Eu : i % 3 === 1 ? Lb : E).push(l);
      }
      // … over a bed of small leaves
      const Bu = [];
      for (let i = 0; i < 38; i++) {
        const w = 3.9 + Math.pow(R(), 1.25) * 2.7 * (i % 2 ? 1 : -1),
          p = P(w, 0.19 + R.r(-0.018, 0.022), R.r(0.004, 0.02));
        Bu.push([...p, (w * 180) / Math.PI + 90, R.r(60, 100), R.r(0.07, 0.105), R.r(-25, 25), R.r(0, 360)]);
      }
      K.karte('laubkarte', H.LAUB.busch, Bu, { mitte: [0, -0.25, 0.258] });
      K.blatt('eukalyptus', 'rund', Eu);
      K.blatt('blattdunkel', 'laub', Lb);
      K.blatt('blattgrau', 'lanze', E);
      for (const [a, g, M1] of [
        [3.55, 0.038, ROSA],
        [3.95, 0.045, CREME],
        [4.32, 0.036, ROSA],
        [3.2, 0.028, CREME],
        [4.75, 0.027, ROSA],
      ])
        B.kopf(K, R, 'rose', P(a, 0.192, 0.022), [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35], g, M1);
      for (const [a, s] of [
        [2.8, 1],
        [5.05, -1],
      ])
        for (let i = 0; i < 5; i++) {
          const p = P(a + i * 0.05 * s, 0.185 + i * 0.006, 0.026),
            q = P(a - (0.42 - i * 0.03) * s, 0.2 + i * 0.012, 0.05);
          K.rund('stiel', p, q, 0.0012, { seg: 3 });
          for (let k = 0; k < 4; k++)
            K.fels('lavendelblau', H.mix(p, q, 0.72 + k * 0.1), 0.0068, i * 5 + k, { det: 0 });
        }
      zapfen(K, P(3.02, 0.19, 0.03), 0.05, [['x', -70, P(3.02, 0.19, 0.03)]]);
      // the linen it hangs on: a loop over the nail, two ends below the bow
      const oben = P(0, 0.19, 0);
      for (const s of [-1, 1])
        K.tuch('leinenband', 3, 6, (u, v) => [
          oben[0] + s * (0.002 + 0.02 * Math.sin(v * 3)) + (u - 0.5) * 0.022,
          M[1] - 0.008 + s * 0.006,
          oben[2] - 0.02 + v * 0.17,
        ]);
      K.kugel('schmiede', [0, 0.02, oben[2] + 0.152], 0.006, { seg: [6, 4] });
    },
    kerzenkranz: (K, par, { zufall }) => {
      const R = zufall(751),
        r0 = 0.15,
        Nd = [];
      K.ring('zweigbraun', [0, 0, 0.022], r0, 0.017, 'z', { seg: 20, rad: 5 });
      // twigs of fir, bound on one over the other all the way round
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * TAU + R.r(-0.05, 0.05),
          w = i * 2.1,
          r = r0 + Math.cos(w) * 0.015;
        // (two cards across each other: full from every side; the upright one keeps its lower edge on the ground)
        for (const e of [0, 90]) {
          const l = e ? R.r(0.07, 0.09) : R.r(0.085, 0.125);
          Nd.push([
            Math.cos(a) * r,
            Math.sin(a) * r,
            Math.max(e ? l * 0.5 : 0.02, 0.02 + Math.sin(w) * 0.018),
            -(a * 180) / Math.PI + Math.cos(w) * 42 + R.r(-12, 12),
            Math.max(6, Math.sin(w) * 26) + R.r(0, 10),
            l,
            e + (e ? R.r(-14, 14) : R.r(-8, 8)),
          ]);
        }
      }
      K.karte('laubkarte', H.LAUB.rosmarin, Nd, { fuss: true });
      [0.4, 1.95, 3.55, 5.1].forEach((a, i) =>
        kerze(K, 'wachs', [Math.cos(a) * r0, Math.sin(a) * r0, 0.036], 0.0245, [0.12, 0.095, 0.135, 0.105][i])
      );
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4 + 0.2,
          p = [Math.cos(a) * (r0 + R.r(-0.03, 0.035)), Math.sin(a) * (r0 + R.r(-0.03, 0.035)), R.r(0.048, 0.062)];
        K.fels('beere', p, 0.0068, i, { det: 0 });
      }
      for (const [a, k] of [
        [1.2, 30],
        [2.75, -40],
        [4.35, 25],
        [5.85, -30],
      ]) {
        const c = [Math.cos(a) * (r0 + 0.012), Math.sin(a) * (r0 + 0.012), 0.045];
        zapfen(K, c, 0.045, [
          ['x', k, c],
          ['y', 28, c],
        ]);
      }
    },
    kissendecke: (K, par, { zufall }) => {
      const R = zufall(761);
      // leaning against each other as somebody left them: each stands on its lower edge at (x, y), tipped back
      const steht = (m, x, y, w, d, h, grad, dreh, o) =>
        H.kissen(
          K,
          m,
          [x, y - d / 2 - 0.012, 0.004],
          w,
          d,
          h,
          R,
          Object.assign(
            {
              kipp: [
                ['x', -grad, [x, y, 0.03]],
                ['z', dreh, [x, y, 0]],
              ],
            },
            o
          )
        );
      steht('leinen', -0.24, 0.04, 0.44, 0.44, 0.13, 66, -6, { paspel: 'stoffblau' });
      steht('leinensalbei', 0.13, 0.03, 0.4, 0.4, 0.12, 62, 9);
      steht('leinenrost', -0.05, 0.16, 0.34, 0.22, 0.1, 54, 2);
      // the blanket: folded twice, its fold rounded, a corner turned up, fringes at one end
      for (let i = 0; i < 4; i++) {
        const z = 0.004 + i * 0.027,
          w = 0.145 - i * 0.004;
        K.tuch(
          'wollhell',
          9,
          6,
          (u, v) => [
            0.325 + (u - 0.5) * 2 * w + 0.004 * Math.sin(v * 7 + i),
            0.0 + (v - 0.5) * 0.35,
            z + 0.022 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.25) + 0.002 * Math.sin(u * 9 + v * 6 + i * 2),
          ],
          { uv: [0.3, 0.35] }
        );
        K.box('wollhell', 0.325 - w * 0.97, 0.325 + w * 0.97, -0.17, 0.17, z, z + 0.02, { r: 0.008, weich: true });
      }
      const F = [];
      for (let i = 0; i < 44; i++)
        F.push([0.19 + i * 0.0062, 0.172, 0.02 + (i % 4) * 0.026, R.r(-14, 14), R.r(-46, -12), R.r(0.03, 0.045), 0]);
      K.blatt('stoffhell', 'halm', F);
    },
    picknick: (K, par, { zufall }) => {
      const R = zufall(771),
        welle = (x, y) =>
          0.012 + 0.009 * Math.sin(x * 5.1 + y * 2.3) * Math.sin(y * 4.3 - x * 1.7) + 0.005 * Math.sin(x * 13 + y * 7);
      // the cloth on the grass: one corner folded over, its edge not straight
      K.tuch(
        'karo',
        19,
        15,
        (u, v) => {
          let x = (u - 0.5) * 2.05,
            y = (v - 0.5) * 1.6;
          x += 0.018 * Math.sin(y * 6 + 1) * Math.abs(2 * u - 1);
          y += 0.02 * Math.sin(x * 5) * Math.abs(2 * v - 1);
          let z = welle(x, y);
          const e = x + y - 1.52;
          if (e > 0) {
            x -= e * 1.02;
            y -= e * 1.02;
            z += 0.012 + 0.02 * Math.min(1, e * 6);
          }
          return [x, y, z];
        },
        { uv: [2.05, 1.6] }
      );
      const auf = (x, y) => welle(x, y) + 0.004;
      H.kissen(K, 'stoffblau', [-0.72, -0.48, auf(-0.72, -0.48)], 0.42, 0.42, 0.14, R, { paspel: 'stoffhell' });
      H.kissen(K, 'leinen', [0.62, -0.5, auf(0.62, -0.5)], 0.44, 0.4, 0.13, R, { kipp: [['z', 18, [0.62, -0.5, 0]]] });
      // the basket: woven, its lid half open, a cloth looking out
      const kx = 0.62,
        ky = 0.36,
        kz = auf(kx, ky);
      H.flaeche(
        K,
        'korbweide',
        20,
        3,
        (i, j) => {
          const a = i * TAU,
            e = 0.86 + 0.14 * j,
            c = Math.cos(a),
            s = Math.sin(a),
            q = Math.pow(Math.pow(Math.abs(c), 3.4) + Math.pow(Math.abs(s), 3.4), -1 / 3.4);
          return [kx + c * q * 0.2 * e, ky + s * q * 0.135 * e, kz + j * 0.19];
        },
        { uv: [1.1, 0.19], zu: true }
      );
      K.box('korbweide', kx - 0.165, kx + 0.165, ky - 0.11, ky + 0.11, kz, kz + 0.01);
      K.box('korbweide', kx - 0.205, kx + 0.0, ky - 0.138, ky + 0.138, kz + 0.19, kz + 0.2, {
        r: 0.004,
        kipp: [['y', -4, [kx, ky, kz + 0.19]]],
      });
      K.box('korbweide', kx + 0.0, kx + 0.205, ky - 0.138, ky + 0.138, kz + 0.19, kz + 0.2, {
        r: 0.004,
        kipp: [['y', -62, [kx, ky, kz + 0.19]]],
      });
      K.ring('korbweide', [kx, ky, kz + 0.18], 0.155, 0.0085, 'y', {
        bogen: 180,
        seg: 16,
        rad: 5,
        kipp: [['x', 24, [kx, ky, kz + 0.18]]],
      });
      K.tuch(
        'stoffhell',
        7,
        6,
        (u, v) => [
          kx + 0.05 + (u - 0.5) * 0.2,
          ky + 0.06 + v * 0.13,
          kz + 0.2 - 0.14 * v * v + 0.012 * Math.sin(u * 9),
        ],
        { uv: [0.2, 0.2] }
      );
      // bread, cheese and a knife on a board; the bottle, two glasses; apples rolled away
      const bx = 0.02,
        by = 0.3,
        bz = auf(bx, by) + 0.004;
      K.box('hirn', bx - 0.19, bx + 0.19, by - 0.12, by + 0.12, bz, bz + 0.018, {
        r: 0.006,
        g: 'x',
        kipp: [['z', 8, [bx, by, 0]]],
      });
      K.kugel('brot', [bx - 0.07, by + 0.01, bz + 0.045], 0.07, { s: [1.35, 0.8, 0.62], seg: [14, 9] });
      for (let i = 0; i < 3; i++)
        K.box(
          'brotkruste',
          bx - 0.13 + i * 0.045,
          bx - 0.115 + i * 0.045,
          by - 0.035,
          by + 0.05,
          bz + 0.078,
          bz + 0.085,
          { r: 0.003, kipp: [['z', 24, [bx - 0.07, by, 0]]] }
        );
      K.prisma('kaese', 'y', by - 0.06, by + 0.0, [
        [bx + 0.07, bz + 0.018],
        [bx + 0.17, bz + 0.018],
        [bx + 0.17, bz + 0.07],
      ]);
      K.box('blank', bx + 0.05, bx + 0.17, by + 0.062, by + 0.076, bz + 0.019, bz + 0.021);
      K.box('holzzweig', bx - 0.03, bx + 0.05, by + 0.06, by + 0.078, bz + 0.018, bz + 0.03, { r: 0.004 });
      K.dreh(
        'flasche',
        [-0.3, 0.42, auf(-0.3, 0.42)],
        [
          [0, 0],
          [0.036, 0],
          [0.038, 0.006],
          [0.038, 0.17],
          [0.03, 0.2],
          [0.0145, 0.24],
          [0.0135, 0.29],
          [0.0155, 0.292],
          [0.0155, 0.3],
          [0, 0.3],
        ],
        { seg: 14 }
      );
      K.box('papier', -0.3392, -0.2608, 0.385, 0.455, auf(-0.3, 0.42) + 0.06, auf(-0.3, 0.42) + 0.13);
      for (const [x, y] of [
        [-0.17, 0.3],
        [-0.42, 0.27],
      ]) {
        const z = auf(x, y) + 0.002;
        K.dreh(
          'glas',
          [x, y, z],
          [
            [0, 0],
            [0.032, 0.001],
            [0.004, 0.006],
            [0.0035, 0.07],
            [0.012, 0.078],
            [0.034, 0.105],
            [0.036, 0.14],
            [0.03, 0.17],
            [0.0285, 0.17],
            [0.034, 0.14],
            [0.031, 0.107],
            [0, 0.081],
          ],
          { seg: 12 }
        );
        K.dreh(
          'wein',
          [x, y, z],
          [
            [0, 0.0825],
            [0.0305, 0.107],
            [0.0325, 0.118],
            [0, 0.118],
          ],
          { seg: 12 }
        );
      }
      for (const [x, y, m] of [
        [0.3, 0.12, 'apfel'],
        [0.37, 0.2, 'apfelgruen'],
        [0.25, 0.02, 'apfel'],
      ]) {
        K.kugel(m, [x, y, auf(x, y) + 0.032], 0.034, { s: [1, 1, 0.9], seg: [10, 7] });
        K.rund('holzzweig', [x, y, auf(x, y) + 0.058], [x + 0.004, y, auf(x, y) + 0.074], 0.0014, { seg: 3 });
      }
      // the book lies open, its pages curl
      const qx = -0.36,
        qy = -0.28,
        qz = auf(qx, qy),
        dr = [['z', -16, [qx, qy, 0]]];
      K.box('buch3', qx - 0.155, qx + 0.155, qy - 0.11, qy + 0.11, qz, qz + 0.004, { kipp: dr });
      for (const s of [-1, 1])
        K.tuch(
          'seite',
          8,
          3,
          (u, v) => [
            qx + s * u * 0.148,
            qy + (v - 0.5) * 0.208,
            qz +
              0.006 +
              0.02 * Math.pow(Math.sin(Math.min(1, u * 1.25) * Math.PI), 0.8) * (1 - u * 0.5) +
              (s > 0 ? 0.004 : 0),
          ],
          { uv: [0.15, 0.2], kipp: dr }
        );
      for (let i = 0; i < 9; i++)
        for (const s of [-1, 1])
          K.box(
            'schmiedegrau',
            qx + s * 0.075 - 0.052,
            qx + s * 0.075 + 0.045 - (i % 4 === 3 ? 0.03 : 0),
            qy + 0.075 - i * 0.017,
            qy + 0.0762 - i * 0.017,
            qz + 0.0255,
            qz + 0.026,
            { kipp: dr }
          );
    },
    tafel: (K, par, { zufall }) => {
      const R = zufall(781),
        zt = 0.75,
        hw = 1.17,
        m = 'grau';
      // the top: four old planks, uneven, a gap here and there; trestles under it
      for (let i = 0; i < 4; i++) {
        const y0 = -0.42 + i * 0.212;
        K.box(m, -hw + R.r(-0.025, 0.02), hw + R.r(-0.02, 0.025), y0, y0 + 0.204, zt - 0.042, zt - R.r(0, 0.003), {
          r: 0.005,
          g: 'x',
        });
      }
      for (const s of [-1, 1]) {
        const x = s * 0.82;
        K.box(m, x - 0.035, x + 0.035, -0.36, 0.36, zt - 0.1, zt - 0.042, { r: 0.004, g: 'y' });
        for (const q of [-1, 1])
          K.stab(m, [x, q * 0.16, zt - 0.08], [x + s * 0.03, q * 0.34, 0], 0.06, 0.045, { u: [1, 0, 0], r: 0.004 });
        K.stab(m, [x + s * 0.014, -0.27, 0.32], [x + s * 0.014, 0.27, 0.32], 0.045, 0.028, { u: [0, 0, 1], r: 0.003 });
      }
      K.stab(m, [-0.82, 0, 0.335], [0.82, 0, 0.335], 0.05, 0.03, { u: [0, 0, 1], r: 0.003 });
      // two benches
      for (const s of [-1, 1]) {
        K.box(m, -1.12, 1.12, s * 0.72 - 0.14, s * 0.72 + 0.14, 0.42, 0.46, { r: 0.006, g: 'x' });
        for (const x of [-0.86, 0.86]) {
          K.box(m, x - 0.02, x + 0.02, s * 0.72 - 0.115, s * 0.72 + 0.115, 0, 0.42, { r: 0.004, g: 'z' });
          K.stab(m, [x, s * 0.72, 0.16], [x - Math.sign(x) * 0.22, s * 0.72, 0.4], 0.04, 0.026, {
            u: [0, 1, 0],
            r: 0.003,
          });
        }
      }
      // the runner hangs over both ends
      K.tuch(
        'leinen',
        5,
        27,
        (u, v) => {
          const l = (v - 0.5) * 2.86,
            ue = Math.max(0, Math.abs(l) - hw - 0.012),
            x = Math.sign(l) * Math.min(Math.abs(l), hw + 0.012 + ue * 0.06);
          return [x, (u - 0.5) * 0.36 + 0.006 * Math.sin(l * 6), zt + 0.0035 - ue + 0.0016 * Math.sin(l * 11 + u * 4)];
        },
        { uv: [0.36, 2.86] }
      );
      const z = zt + 0.002;
      // six places: plate, a napkin with a sprig, knife and fork, a glass
      for (const x of [-0.72, 0.02, 0.74])
        for (const s of [-1, 1]) {
          const px = x + R.r(-0.02, 0.02),
            py = s * 0.285;
          K.dreh(
            'porzellan',
            [px, py, z],
            [
              [0, 0.004],
              [0.07, 0.004],
              [0.086, 0.011],
              [0.128, 0.019],
              [0.13, 0.022],
              [0.084, 0.0155],
              [0.07, 0.009],
              [0, 0.009],
            ],
            { seg: 14 }
          );
          K.box('stoffblau', px - 0.035, px + 0.035, py - 0.075, py + 0.075, z + 0.0105, z + 0.017, {
            r: 0.002,
            weich: false,
            kipp: [['z', R.r(-12, 12), [px, py, 0]]],
          });
          K.blatt('eukalyptus', 'oval', [
            [px, py - 0.03, z + 0.02, 20, 4, 0.05, 0],
            [px + 0.006, py, z + 0.02, -30, 5, 0.045, 0],
            [px, py + 0.02, z + 0.02, 10, 3, 0.04, 0],
          ]);
          // (he who sits there has the fork at his left hand)
          besteck(K, GABEL, px + s * 0.165, py, z, s, R.r(-3, 3));
          besteck(K, MESSER, px - s * 0.162, py, z, s, R.r(-3, 3));
          K.dreh(
            'glas',
            [px + s * 0.17, py - s * 0.15, z],
            [
              [0.03, 0.001],
              [0.0035, 0.006],
              [0.0032, 0.068],
              [0.028, 0.095],
              [0.033, 0.13],
              [0.028, 0.158],
              [0.031, 0.13],
              [0.026, 0.097],
              [0, 0.076],
            ],
            { seg: 8 }
          );
        }
      // roses in the middle, candles in jars left and right, bread on its board, a carafe
      K.dreh(
        'keramikblau',
        [0.02, 0, z],
        [
          [0, 0],
          [0.05, 0],
          [0.066, 0.02],
          [0.07, 0.07],
          [0.052, 0.12],
          [0.046, 0.14],
          [0.05, 0.15],
          [0.046, 0.15],
          [0.04, 0.135],
        ],
        { seg: 14 }
      );
      B.strauss(
        K,
        R,
        [0.02, 0, z + 0.148],
        0.042,
        0.06,
        [
          { art: 'roeschen', M: ROSA, n: 5, g: [0.034, 0.042], h: [0.06, 0.12], weit: 1, kelch: 'blattdunkel' },
          { art: 'roeschen', M: CREME, n: 4, g: [0.032, 0.038], h: [0.06, 0.11], weit: 1 },
        ],
        {
          gruen: [
            ['blattdunkel', 'oval', 0.05, 0.07, 18, 1.7],
            ['eukalyptus', 'rund', 0.035, 0.045, 10, 2.1],
          ],
          gh: 0.08,
        }
      );
      glaslicht(K, -0.33, 0.035, z, 0.042, 0.105, 0.06);
      glaslicht(K, 0.36, -0.03, z, 0.046, 0.12, 0.045);
      glaslicht(K, -0.98, -0.02, z, 0.038, 0.09, 0.035);
      glaslicht(K, 0.99, 0.03, z, 0.04, 0.095, 0.05);
      K.box('hirn', -0.8, -0.5, -0.075, 0.085, z, z + 0.018, { r: 0.005, g: 'x' });
      K.kugel('brot', [-0.65, 0.005, z + 0.055], 0.075, { s: [1.4, 0.8, 0.62], seg: [12, 7] });
      // cut crosswise before it went into the oven
      for (const [q, h] of [
        [-0.048, 0.0385],
        [0, 0.0445],
        [0.048, 0.0385],
      ])
        K.kugel('kruste', [-0.65 + q, 0.005, z + 0.055 + h], 0.03, { s: [0.24, 1.05, 0.14], seg: [7, 4] });
      K.dreh(
        'glas',
        [0.62, 0.02, z],
        [
          [0, 0],
          [0.045, 0],
          [0.05, 0.01],
          [0.044, 0.09],
          [0.024, 0.16],
          [0.03, 0.215],
          [0.028, 0.215],
          [0.022, 0.16],
          [0.041, 0.09],
          [0, 0.012],
        ],
        { seg: 12 }
      );
      K.dreh(
        'wein',
        [0.62, 0.02, z],
        [
          [0, 0.013],
          [0.044, 0.014],
          [0.042, 0.075],
          [0, 0.075],
        ],
        { seg: 12 }
      );
    },
    // tubes of six lengths on their strings; what hangs is a piece of its own that swings (gg_dinge_tun.js)
    windspiel: (K, par, { zufall }) => {
      const R = zufall(791),
        E = 'schmiede',
        x = 0.085,
        zh = 1.6;
      const bg = [];
      for (let i = 0; i <= 11; i++) {
        const a = Math.PI - (i / 11) * Math.PI * 1.04;
        bg.push([-0.012 + Math.cos(a) * 0.1, 0, 1.655 + Math.sin(a) * 0.11]);
      }
      K.rohr(E, [[-0.112, 0, 0], [-0.112, 0.003, 0.7], [-0.112, 0, 1.4], ...bg, [0.1, 0, 1.632]], 0.0066, {
        seg: 36,
        rad: 6,
      });
      K.rohr(
        E,
        [
          [-0.112, 0, 0.15],
          [-0.055, 0, 0.142],
          [-0.045, 0, 0.08],
          [-0.046, 0, 0],
        ],
        0.005,
        { seg: 10, rad: 5 }
      );
      K.teil('windspiel', [x, 0, zh + 0.04]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + 0.4;
        K.rund('seil', [x, 0, zh + 0.04], [x + Math.cos(a) * 0.05, Math.sin(a) * 0.05, zh - 0.07], 0.0011, { seg: 3 });
      }
      K.dreh(
        'eiche',
        [x, 0, zh - 0.082],
        [
          [0, 0],
          [0.058, 0],
          [0.062, 0.005],
          [0.058, 0.013],
          [0, 0.013],
        ],
        { seg: 18 }
      );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU,
          c = [x + Math.cos(a) * 0.045, Math.sin(a) * 0.045],
          l = 0.21 + ((i * 5) % 6) * 0.033;
        K.rund('seil', [c[0], c[1], zh - 0.08], [c[0], c[1], zh - 0.13], 0.0009, { seg: 3 });
        K.rund('blank', [c[0], c[1], zh - 0.125], [c[0], c[1], zh - 0.125 - l], 0.0085, { seg: 9 });
      }
      K.rund('seil', [x, 0, zh - 0.08], [x, 0, zh - 0.62], 0.0011, { seg: 3 });
      K.dreh(
        'eiche',
        [x, 0, zh - 0.27],
        [
          [0, 0],
          [0.021, 0],
          [0.023, 0.006],
          [0.021, 0.012],
          [0, 0.012],
        ],
        { seg: 12 }
      );
      K.blatt('kupferblatt', 'oval', [
        [x, 0, zh - 0.62, 90, -88, 0.16, 0],
        [x, 0, zh - 0.62, 90, -88, 0.16, 90],
      ]);
      K.teil();
      for (let i = 0; i < 2; i++) H.halme(K, 'halmgruen', [-0.1 + i * 0.06, 0, 0], 0.055, 10, 0.07, 0.16, R);
    },
    insektenhaus: (K, par, { zufall }) => {
      const R = zufall(801),
        m = 'laerche',
        z0 = 0.62,
        z1 = 1.38,
        hw = 0.33,
        y0 = -0.085,
        y1 = 0.085;
      for (const s of [-1, 1]) {
        H.stamm(K, 'grau', [s * 0.24, -0.02, 0], [s * 0.24, -0.02, z0 + 0.02], 0.032, 0.029, R, { seg: 8, n: 4 });
        H.halme(K, 'halmgruen', [s * 0.24, 0, 0], 0.07, 11, 0.08, 0.18, R);
        K.box(m, s * hw - 0.011, s * hw + 0.011, y0, y1, z0, z1 - 0.02, { r: 0.003, g: 'z' });
      }
      K.box(m, -hw - 0.011, hw + 0.011, y0, y1, z0 - 0.02, z0, { r: 0.003, g: 'x' });
      K.box(m, -hw, hw, y0, y0 + 0.012, z0, z1, { g: 'z' });
      // shelves and uprights: rooms of different size
      const bret = (xa, xb, z) => K.box(m, xa, xb, y0 + 0.01, y1, z - 0.008, z + 0.008, { g: 'x' }),
        steg = (x, za, zb) => K.box(m, x - 0.008, x + 0.008, y0 + 0.01, y1, za, zb, { g: 'z' });
      bret(-hw, hw, 0.85);
      bret(-hw, hw, 1.1);
      steg(-0.04, z0, 0.85);
      steg(0.08, 0.85, 1.1);
      steg(-0.12, 1.1, z1 - 0.02);
      steg(0.14, 1.1, z1 - 0.02);
      // the roof: two slopes of shingles, grey and mossy
      for (const s of [-1, 1]) {
        const a = [s * 0.02, 0, z1 + 0.199],
          b = [s * 0.43, 0, z1 - 0.046],
          auf = [s * 0.513, 0, 0.858]; // (v25-sinn: the slope's normal – boards and shingles stood on edge, the house had no roof)
        K.stab(m, a, b, 0.31, 0.016, { u: auf, r: 0 });
        for (let r = 0; r < 4; r++)
          for (let i = 0; i < 4; i++) {
            const t = 0.99 - r * 0.24,
              p = H.mix(a, b, t),
              q = H.mix(a, b, t - 0.3),
              y = -0.12 + i * 0.079 + (r % 2 ? 0.012 : -0.004);
            K.stab('schindel', [p[0], y, p[2] + 0.016 + R.r(0, 0.003)], [q[0], y, q[2] + 0.021], 0.073, 0.007, {
              u: auf,
            });
          }
        // the gable boards
        K.prisma(m, 'y', y0, y0 + 0.012, [
          [0, z1 - 0.02],
          [s * hw, z1 - 0.02],
          [0, z1 + 0.19],
        ]);
      }
      // (v25-sinn: a board over the ridge, the two slopes left a gap there)
      K.box('schindel', -0.034, 0.034, -0.158, 0.158, z1 + 0.222, z1 + 0.232, { g: 'y' });
      // reeds and bamboo, cut ends to the front: dark holes of every size
      const rohre = (xa, xb, za, zb, r0, r1, mat) => {
        let z = za;
        while (z < zb - r0 * 1.4) {
          let x = xa;
          const h = R.r(r0, r1) * 2;
          while (x < xb - r0) {
            const r = Math.min(R.r(r0, r1), (xb - x) / 2, (zb - z) / 2),
              l = y1 - R.r(0.002, 0.02);
            K.rund(mat, [x + r, y1 - 0.075, z + r], [x + r, l, z + r], r * 0.97, { seg: 8, offen: true });
            K.scheibe(mat, [x + r, l, z + r], r * 0.97, 'y', { seg: 8 });
            K.scheibe('bambusloch', [x + r, l + 0.0006, z + r], r * R.r(0.55, 0.7), 'y', { seg: 7 });
            x += 2 * r + 0.0005;
          }
          z += h * 0.92;
        }
      };
      rohre(-hw + 0.014, -0.05, z0 + 0.004, 0.84, 0.014, 0.022, 'rohrgelb');
      rohre(0.09, hw - 0.014, 0.86, 1.09, 0.012, 0.018, 'bambus');
      // drilled hardwood: two slices of a log and a block
      for (const [x, z, r] of [
        [0.055, z0 + 0.075, 0.072],
        [0.215, z0 + 0.09, 0.086],
        [0.1, z0 + 0.185, 0.04],
      ]) {
        H.stamm(K, 'rinde', [x, y0 + 0.015, z], [x, y1 - 0.012, z], r, r, R, {
          seg: 12,
          n: 2,
          krumm: 0,
          ende: 'stirn',
          enden: [1],
        });
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            q = r * 0.82 * Math.sqrt((i + 0.4) / 9);
          K.scheibe('bambusloch', [x + Math.cos(a) * q, y1 - 0.0105, z + Math.sin(a) * q], R.r(0.0022, 0.0045), 'y', {
            seg: 6,
          });
        }
      }
      // cones, clay with holes, straw, a brick
      for (let i = 0; i < 9; i++) {
        const c = [-0.27 + (i % 5) * 0.075 + (i > 4 ? 0.035 : 0), 0.02 + R.r(0, 0.03), 0.872 + (i > 4 ? 0.095 : 0)];
        zapfen(K, c, 0.085, [
          ['x', -78 + R.r(-10, 10), c],
          ['z', R.r(-24, 24), c],
        ]);
      }
      K.box('lehmfarbe', -0.108, 0.132, y0 + 0.02, y1 - 0.02, 1.11, 1.34, { r: 0.004 });
      for (let i = 0; i < 16; i++)
        K.scheibe(
          'bambusloch',
          [
            -0.082 + (i % 4) * 0.063 + R.r(-0.008, 0.008),
            y1 - 0.0185,
            1.14 + Math.floor(i / 4) * 0.052 + R.r(-0.006, 0.006),
          ],
          R.r(0.004, 0.008),
          'y',
          { seg: 7 }
        );
      const st = [];
      for (let i = 0; i < 90; i++)
        st.push([
          R.r(-hw + 0.02, -0.13),
          y0 + 0.03,
          1.115 + R.r(0, 0.23),
          R.r(-9, 9),
          R.r(-8, 8),
          R.r(0.12, 0.15),
          R.r(-60, 60),
        ]);
      K.blatt('strohhalm', 'halm', st);
      for (let i = 0; i < 3; i++)
        K.box('ziegelrot', 0.155, 0.315, y0 + 0.02, y1 - 0.015, 1.112 + i * 0.072, 1.18 + i * 0.072, { r: 0.003 });
      for (let i = 0; i < 6; i++)
        K.scheibe('bambusloch', [0.18 + (i % 3) * 0.055, y1 - 0.0135, 1.146 + Math.floor(i / 3) * 0.144], 0.013, 'y', {
          seg: 8,
        });
    },
    // an arch forged from round iron, two climbing roses over it: stems wound through the bars, leaves in the light, flowers where the sun comes
    rosenbogenalt: (K, par, { zufall }) => {
      const R = zufall(811),
        E = 'schmiede',
        w = 0.72,
        t = 0.22,
        zs = 1.55,
        hb = 0.78,
        // the line of the arch: s 0 (left foot) … 1 (right foot), y its depth, r outwards from it
        A = (s, y, r = 0) => {
          const l1 = zs,
            l2 = Math.PI * 0.75,
            G0 = 2 * l1 + l2,
            q = s * G0;
          if (q < l1) return [-w - r, y, q];
          if (q > l1 + l2) return [w + r, y, G0 - q];
          const a = Math.PI - ((q - l1) / l2) * Math.PI;
          return [Math.cos(a) * (w + r), y, zs + Math.sin(a) * (hb + r)];
        };
      for (const y of [-t, t]) {
        const p = [];
        for (let i = 0; i <= 26; i++) p.push(A(i / 26, y));
        K.rohr(E, p, 0.0085, { seg: 30, rad: 4 });
      }
      for (let i = 1; i < 14; i++) K.rund(E, A(i / 14, -t), A(i / 14, t), 0.005, { seg: 4 });
      // two crossed bars and a scroll on each side
      for (const s of [-1, 1]) {
        K.rund(E, [s * w, -t, 0.35], [s * w, t, 0.95], 0.004, { seg: 4 });
        K.rund(E, [s * w, t, 0.35], [s * w, -t, 0.95], 0.004, { seg: 4 });
      }
      const Bg = [],
        Bb = [],
        Rs = [],
        M = [0, 0, 1.35];
      for (const s of [0, 1])
        for (let k = 0; k < 3; k++) {
          // a stem: up one side and over the top, weaving in and out of the bars
          const ende = 0.42 + k * 0.1 + R.r(0, 0.05),
            f = R() * 6,
            St = q => {
              const z = q * ende,
                y = (k - 1) * 0.12 + 0.13 * Math.sin(q * 9 + f),
                r = 0.03 * Math.sin(q * 13 + f * 2) + 0.02;
              const p = A(s ? 1 - z : z, y, r);
              return p;
            },
            pts = [];
          for (let i = 0; i <= 12; i++) pts.push(St(i / 12));
          K.rohr(k ? 'zweigbraun' : 'rinde', pts, 0.0105 - k * 0.0022, { seg: 14, rad: 4 });
          // sprays of leaves all round it, thin near the ground, a thick coat from the knee up
          for (let i = 0; i < 46; i++) {
            const q = 0.05 + 0.95 * Math.pow((i + R()) / 46, 0.86),
              p = St(q),
              dicht = Math.min(1, 0.35 + q * 1.6),
              win = R() * TAU,
              aus = R.r(0.02, 0.17) * dicht,
              v = R.r(-0.03, 0.15) * dicht, // outwards from the arch
              n = A(s ? 1 - q * ende : q * ende, 0, 1),
              n0 = A(s ? 1 - q * ende : q * ende, 0, 0),
              c = [
                p[0] + (n[0] - n0[0]) * v + Math.cos(win) * aus * 0.3,
                p[1] + Math.sin(win) * aus * 1.35,
                Math.max(0.09, p[2] + (n[2] - n0[2]) * v + Math.cos(win) * aus * 0.6),
              ];
            (i % 3 ? Bg : Bb).push([
              ...c,
              R.r(0, 360),
              R.r(-30, 85),
              (i % 3 ? R.r(0.15, 0.205) : R.r(0.17, 0.23)) * (0.75 + 0.25 * dicht),
              R.r(-40, 40),
              R.r(0, 360),
            ]);
            if (i % 4 === 1 && q > 0.16) Rs.push([c, [n[0] - n0[0], Math.sin(win) * 1.1, n[2] - n0[2]], q]);
          }
        }
      K.karte('laubkarte', H.LAUB.gross, Bg, { mitte: M, flach: true });
      K.karte('laubkarte', H.LAUB.busch, Bb, { mitte: M, flach: true });
      // the roses, most of them in twos and threes, looking out of the leaves
      Rs.filter((_, i) => i % 4 !== 3).forEach(([c, d], i) => {
        const aus = H.norm([d[0] + R.r(-0.35, 0.35), d[1], d[2] + 0.25]),
          p = H.plus(c, aus, 0.06);
        if (i % 7 === 5) B.kopf(K, R, 'knospe', p, aus, R.r(0.013, 0.018), ['rosa3', 'rosa2'], { gruen: 'blatt' });
        else B.kopf(K, R, 'roeschen', p, aus, R.r(0.046, 0.064), i % 3 ? ROSA : CREME);
      });
      for (const s of [-1, 1]) {
        H.fleck(K, 'erdreich', [s * w, 0, 0.002], 0.27, 0.04, R, { n: 22, oval: 1.25, wild: 0.24, kruemel: 5 });
        H.halme(K, 'halmgruen', [s * w, 0.28, 0], 0.08, 12, 0.08, 0.2, R);
        H.halme(K, 'halmgruen', [s * w, -0.28, 0], 0.08, 12, 0.08, 0.2, R);
      }
    },
  },
};
