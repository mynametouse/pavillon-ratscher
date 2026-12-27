// ===================== natur-aussen: light for the evening (GGD_LICHT, pure – gathered by gg_dinge_daten.js) =====================
// A string of bulbs that sags between two posts, a lantern on a shepherd's hook, lanterns on the step, torches, candles in jars, lamps along the way,
// glowing globes in the grass. What comes on by itself at dusk says daemmer. Halo and pool of light: gg_dinge.js (no light of its own).
import { GGHILF as H } from './gg_dinge_hilf.js';
const D = 'draussen',
  L = 'laube',
  G = 'glas',
  S = 'sauna',
  U = 'schuppen';
const WARM = 0xffc070,
  KERZE = 0xffa850,
  ARBEIT = 0xfff0dc; // V53: neutral white, 4000 K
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
    // the glass of a string's bulb: amber, white only in its middle (the halo before it) – brighter it would be a white disc at dusk
    birnenglas: { c: 0xf0dcb8, r: 0.25, glow: 0xffa54c, kraft: 0.62 },
    ledwanne: { c: 0xb4b9bc, r: 0.5 },
    ledglas: { c: 0xf4f5f1, r: 0.35, glow: 0xfff3e4, kraft: 1.15 }, // V53
    stahlgelb: { c: 0xd9a521, r: 0.45, me: 0.1 },
    milchkugel: { c: 0xefece2, r: 0.38, glow: 0xffc284, kraft: 0.34 }, // (a large one is not white all over: the lamp in it is a halo of its own)
    docht: { c: 0x1a1512, r: 1 },
    erdreich: { c: 0x443a30, r: 1 }, // (greyer than the soil in pots: warm light makes brown red)
    schilfhalm: { c: 0x4e5a3a, r: 0.8 },
    zapfen: { c: 0x7a5638, r: 0.95 },
    bambus: { c: 0xc6a562, r: 0.6 },
    bambusring: { c: 0x8c6a34, r: 0.7 },
    spaltholz: { mat: 'kvh', c: 0xdcc196 },
    spaltholzhell: { c: 0xd8b985, r: 0.92 },
    span: { c: 0xe0c491, r: 0.95, zwei: true },
    suppe: { c: 0x8a4a22, r: 0.25 },
    wurst: { c: 0x8c4a2c, r: 0.45 },
    stirn: { bild: 'stirn', c: 0xcfab78 },
    // paper lanterns, pennants of old cloth (gg_dinge_kette_rein.js)
    lampion1: { c: 0xf2e4c8, r: 0.9, glow: 0xffb45e, kraft: 0.4, zwei: true },
    lampion2: { c: 0xe8b7a4, r: 0.9, glow: 0xff8f6a, kraft: 0.38, zwei: true },
    lampion3: { c: 0xc9d8b4, r: 0.9, glow: 0xb6d67e, kraft: 0.32, zwei: true },
    lampion4: { c: 0xe9a55c, r: 0.9, glow: 0xff8a2c, kraft: 0.4, zwei: true },
    wimpelblau: { c: 0x5f7f9c, r: 0.95, zwei: true },
    wimpelgelb: { c: 0xdcae4e, r: 0.95, zwei: true },
    wimpelgruen: { c: 0x7f9a72, r: 0.95, zwei: true },
    // a living flame and the shine of a lamp (drawn by gg_dinge.js: one moving shader, one additive picture)
    lohe: { c: 0xffa53a, glow: 0xffa53a, zwei: true },
    schein: { c: 0xffc070, glow: 0xffc070, zwei: true },
  },
  dinge: [
    {
      id: 'lichterkette-pfosten',
      rasen: true,
      name: 'Lichterkette an zwei Pfosten',
      text: 'Fünfzehn warme Birnen, sie hängen durch wie auf einem Sommerfest; oben sammelt eine Solarzelle.',
      kat: 'licht',
      bau: 'lichterkettepfosten',
      mass: [4.31, 2.37, 0.19],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 1.8], farbe: WARM, weite: 7, staerke: 1.5 }],
      such: 'Girlande Party Fest Birnen Abend Solar Terrasse',
      preis: 85,
    },
    {
      id: 'laterne-haken',
      rasen: true,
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
      kahl: true,
      name: 'Drei Laternen',
      text: 'Groß, mittel, klein – aus Blech und Glas, mit Kerzen. Für die Treppe oder neben die Tür.',
      kat: 'licht',
      bau: 'laternengruppe',
      mass: [0.71, 0.61, 0.38],
      passt: [D, L, G],
      nutzen: [{ art: 'licht', at: [-0.05, 0, 0.22], farbe: KERZE, weite: 4, staerke: 1.1 }],
      such: 'Windlicht Kerze Eingang Treppe Abend',
      zuend: 'Laternen',
      preis: 68,
    },
    {
      id: 'fackeln',
      rasen: true,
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
      kahl: true,
      name: 'Windlichter im Glas',
      text: 'Alte Einmachgläser mit Sand und Kerzen auf einer Baumscheibe – für den Tisch oder die Mauer.',
      kat: 'licht',
      bau: 'glaeserlicht',
      mass: [0.39, 0.19, 0.38],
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
      rasen: true,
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
      rasen: true,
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
    {
      id: 'wandlaterne',
      name: 'Wandlaterne, geschmiedet',
      text: 'Hängt an ihrem Arm neben der Tür und wirft warmes Licht an die Wand; mit Akku-Birne, geht in der Dämmerung an.',
      kat: 'licht',
      bau: 'wandlaterne',
      mass: [0.14, 0.42, 0.26],
      wand: true,
      haft: [0.07, 0, 0.42],
      hoch: 1.65,
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0.06, 0.14], farbe: WARM, weite: 5, staerke: 1.4 }],
      such: 'Hauslampe Außenlampe Wandlampe Haustür Eingang Laterne',
      preis: 78,
    },
    {
      id: 'wandleuchte',
      name: 'Wandleuchte, auf und ab',
      text: 'Schlichtes Zinkrohr mit zwei Lichtkegeln an der Hauswand, am 12-Volt-Kabel oder mit Akku.',
      kat: 'licht',
      bau: 'wandleuchte',
      mass: [0.09, 0.24, 0.13],
      wand: true,
      haft: [0.05, 0, 0.24],
      hoch: 1.7,
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0.02, 0.12], farbe: WARM, weite: 4, staerke: 1.2 }],
      such: 'Hauslampe Außenlampe Wandlampe Zink modern Fassade',
      preis: 64,
    },
    {
      id: 'bodenstrahler',
      rasen: true,
      name: 'Zwei Strahler für Baum und Hecke',
      text: 'Kleine Strahler im Gras, die einen Stamm, eine Krone oder eine Hecke von unten beleuchten, am 12-Volt-Kabel.',
      kat: 'licht',
      bau: 'bodenstrahler',
      mass: [1.15, 0.22, 0.21],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0.3], farbe: 0xffc88a, weite: 6, staerke: 2 }],
      such: 'Baumstrahler Spot Bodenlicht Baum anstrahlen Effekt',
      preis: 72,
    },
    {
      id: 'leuchtgraeser',
      rasen: true,
      name: 'Leuchtgräser in der Wiese',
      text: 'Dreizehn dünne Halme mit je einem Lichtpunkt – sie stehen da wie Glühwürmchen.',
      kat: 'licht',
      bau: 'leuchtgraeser',
      mass: [0.91, 0.71, 0.74],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0.45], farbe: WARM, weite: 4, staerke: 1 }],
      such: 'Glühwürmchen Lichtpunkte Solar Wiese Beet Halme',
      preis: 39,
    },
    {
      id: 'lichterbogen',
      rasen: true,
      name: 'Lichterbogen aus Weide',
      text: 'Zwei gebogene Weidenruten mit Efeu und vierzig Lichtpunkten an einem Akku: der Eingang zum Fest.',
      kat: 'licht',
      bau: 'lichterbogen',
      gross: true,
      mass: [2.09, 2.44, 0.7],
      passt: [D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 1.6], farbe: WARM, weite: 5, staerke: 1.4 }],
      such: 'Bogen Eingang Hochzeit Fest Tor Lichterkette Efeu',
      preis: 110,
    },
    // V53: light to work by (fert/fert_licht.js says where they hang in a hall)
    {
      id: 'ledleiste',
      name: 'LED-Leiste für die Werkstatt',
      text: 'Feuchtraumleuchte, 1,20 m lang, 36 Watt, neutralweiß, dicht gegen Staub. Unter Sparren oder Decke geschraubt.',
      kat: 'licht',
      bau: 'ledleiste',
      mass: [1.27, 0.16, 0.1],
      passt: [L, G, U, D],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0, 0], farbe: ARBEIT, weite: 6, staerke: 2.6 }],
      such: 'Werkstatt Röhre Neonröhre Arbeitslicht Halle Garage Deckenleuchte Feuchtraumleuchte',
      preis: 25,
    },
    {
      id: 'baustrahler',
      name: 'Baustrahler auf Stativ',
      text: 'Zwei LED-Fluter auf drei Beinen, zusammen 60 Watt. Für Abende, an denen noch gebaut wird.',
      kat: 'licht',
      bau: 'baustrahler',
      mass: [0.8, 1.83, 0.72],
      passt: [D, G],
      daemmer: true,
      nutzen: [{ art: 'licht', at: [0, 0.4, 1.6], farbe: ARBEIT, weite: 9, staerke: 3 }],
      such: 'Baulicht Fluter Strahler Arbeitslicht Baustelle Stativ Scheinwerfer',
      preis: 55,
    },
  ],
  bau: {
    // a tub of grey plastic, its milky cover held by clips, two straps up to the rafter
    ledleiste: K => {
      K.box('ledwanne', -0.635, 0.635, -0.05, 0.05, 0.045, 0.088, { r: 0.008 });
      K.box('ledglas', -0.62, 0.62, -0.043, 0.043, 0, 0.046, { r: 0.012, gl: true });
      for (const x of [-0.5, -0.17, 0.17, 0.5]) for (const y of [-1, 1]) K.box('zink', x - 0.009, x + 0.009, y * 0.0505 - 0.0025, y * 0.0505 + 0.0025, 0.026, 0.066); // prettier-ignore
      for (const x of [-0.42, 0.42]) {
        K.box('zink', x - 0.012, x + 0.012, -0.052, 0.052, 0.088, 0.0905);
        K.rund('zink', [x, 0, 0.09], [x, 0, 0.158], 0.0035, { seg: 6 });
        K.box('zink', x - 0.02, x + 0.02, -0.018, 0.018, 0.156, 0.16);
      }
      K.hof([0, 0, -0.02], 0.7, { k: 0.16, stumm: true });
      for (const x of [-0.34, 0.34]) K.lampe([x, 0, -0.03], { cd: 12, weite: 4, gr: 0.42, farbe: ARBEIT });
    },
    // three legs, a pole that telescopes, a crossbar with two flat floodlights looking down a little to the front
    baustrahler: K => {
      const top = 1.62;
      K.rund('ledwanne', [0, 0, 0.52], [0, 0, top], 0.016, { seg: 10 });
      K.rund('zink', [0, 0, 0.3], [0, 0, 1.0], 0.02, { seg: 10 });
      for (let i = 0; i < 3; i++) {
        const w = ((i * 120 + 90) * Math.PI) / 180,
          x = Math.cos(w),
          y = Math.sin(w);
        K.rund('zink', [x * 0.02, y * 0.02, 0.86], [x * 0.4, y * 0.4, 0.012], 0.0105, { seg: 7 });
        K.rund('zink', [0, 0, 0.34], [x * 0.215, y * 0.215, 0.43], 0.007, { seg: 6 });
        K.kugel('gummi', [x * 0.4, y * 0.4, 0.014], 0.016, { seg: [8, 5] });
      }
      K.rund('zink', [-0.36, 0, top], [0.36, 0, top], 0.012, { seg: 8 });
      for (const x of [-0.27, 0.27]) {
        const k = [['x', -28, [x, 0.02, top + 0.11]]];
        K.box('stahlgelb', x - 0.13, x + 0.13, -0.012, 0.022, top + 0.02, top + 0.2, { r: 0.008, kipp: k });
        K.box('ledglas', x - 0.115, x + 0.115, 0.021, 0.026, top + 0.035, top + 0.185, { gl: true, kipp: k });
        for (let i = 0; i < 5; i++) K.box('ledwanne', x - 0.1, x + 0.1, -0.026, -0.012, top + 0.045 + i * 0.03, top + 0.052 + i * 0.03, { kipp: k }); // prettier-ignore
        K.hof([x, 0.09, top + 0.1], 0.5, { k: 0.4, stumm: true });
      }
      K.rohr('gummi', [[0.12, -0.02, top + 0.03], [0.05, -0.04, top - 0.12], [0.025, -0.03, 1.1], [0.03, -0.05, 0.5], [0.05, -0.07, 0.14], [0.1, -0.12, 0.024], [0.17, -0.18, 0.014], [0.24, -0.24, 0.013], [0.3, -0.3, 0.013]], 0.0055, { seg: 30, rad: 6 }); // prettier-ignore
      K.lampe([0, 0.55, top - 0.1], { cd: 44, weite: 13, gr: 0.5, farbe: ARBEIT });
    },
    // the plate screwed to the wall, an arm that curls, the lantern free on its ring
    wandlaterne: K => {
      const E = 'schmiede',
        y = 0.18,
        d = (m, pr, o) => K.dreh(m, [0, y, 0], pr, o);
      K.box(E, -0.034, 0.034, 0, 0.01, 0.2, 0.42, { r: 0.004 });
      for (const z of [0.225, 0.395]) K.kugel(E, [0, 0.011, z], 0.007, { s: [1, 0.5, 1], seg: [7, 4] });
      K.rohr(
        E,
        [
          [0, 0.008, 0.25],
          [0, 0.05, 0.255],
          [0, 0.11, 0.31],
          [0, 0.15, 0.4],
          [0, 0.185, 0.418],
          [0, 0.205, 0.39],
          [0, 0.192, 0.366],
          [0, 0.18, 0.372],
        ],
        0.0068,
        { seg: 34, rad: 7 }
      );
      K.rohr(
        E,
        [
          [0, 0.01, 0.385],
          [0, 0.05, 0.372],
          [0, 0.075, 0.335],
          [0, 0.058, 0.31],
          [0, 0.042, 0.325],
          [0, 0.052, 0.34],
        ],
        0.0045,
        { seg: 22, rad: 5 }
      );
      K.ring(E, [0, y, 0.337], 0.017, 0.0028, 'x', { seg: 14, rad: 5 });
      d(
        E,
        [
          [0, 0],
          [0.012, 0.002],
          [0.02, 0.014],
          [0.05, 0.022],
          [0.056, 0.03],
          [0.052, 0.036],
          [0, 0.036],
        ],
        { seg: 6 }
      );
      d(
        'glas',
        [
          [0.05, 0.036],
          [0.066, 0.2],
        ],
        { seg: 6 }
      );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.2832;
        K.rund(
          E,
          [Math.sin(a) * 0.052, y + Math.cos(a) * 0.052, 0.034],
          [Math.sin(a) * 0.068, y + Math.cos(a) * 0.068, 0.202],
          0.0034,
          { seg: 4 }
        );
      }
      d(
        E,
        [
          [0.072, 0.2],
          [0.082, 0.206],
          [0.072, 0.222],
          [0.036, 0.262],
          [0.03, 0.276],
          [0.04, 0.281],
          [0.03, 0.292],
          [0.01, 0.302],
          [0.006, 0.322],
          [0, 0.323],
        ],
        { seg: 6 }
      );
      d(
        'porzellan',
        [
          [0.013, 0.036],
          [0.013, 0.07],
          [0, 0.071],
        ],
        { seg: 9 }
      );
      K.kugel('gluehbirne', [0, y, 0.102], 0.024, { s: [1, 1, 1.35], gl: true, seg: [12, 9] });
      K.hof([0, y, 0.105], 0.62, { b: 9 });
      K.lampe([0, y + 0.03, 0.1], { cd: 4.6, weite: 5, gr: 0.08, farbe: WARM });
    },
    // a tube of zinc on two studs, open above and below
    wandleuchte: K => {
      const y = 0.085;
      K.dreh(
        'zink',
        [0, y, 0],
        [
          [0.041, 0],
          [0.043, 0.002],
          [0.043, 0.238],
          [0.041, 0.24],
          [0.037, 0.24],
          [0.037, 0.2],
        ],
        { seg: 20 }
      );
      K.dreh(
        'zink',
        [0, y, 0],
        [
          [0.037, 0.05],
          [0.037, 0],
          [0.041, 0],
        ],
        { seg: 20 }
      );
      K.dreh(
        'milch',
        [0, y, 0.208],
        [
          [0, 0],
          [0.037, 0],
        ],
        { seg: 16, gl: true }
      );
      K.scheibe('milch', [0, y, 0.034], 0.037, 'z', { seg: 16, gl: true, kipp: [['x', 180, [0, y, 0.034]]] });
      K.box('zink', -0.026, 0.026, 0, 0.008, 0.06, 0.18, { r: 0.003 });
      for (const z of [0.09, 0.15]) K.rund('zink', [0, 0.006, z], [0, y - 0.04, z], 0.006, { seg: 7 });
      for (const z of [0.262, -0.022]) K.hof([0, y - 0.01, z], 0.26, { k: 0.7, stumm: true });
      K.lampe([0, y + 0.015, 0.33], { cd: 2, weite: 2.7, gr: 0.05, farbe: 0xffcb8c });
      K.lampe([0, y + 0.015, -0.1], { cd: 2, weite: 2.9, gr: 0.05, farbe: 0xffcb8c });
    },
    bodenstrahler: (K, par, { zufall }) => {
      const R = zufall(61);
      for (const [x, y, dr, ne] of [
        [-0.52, 0.02, -13, 52],
        [0.5, -0.05, 17, 60],
      ]) {
        const p = [x, y, 0.13],
          kipp = [
            ['x', -(90 - ne), p],
            ['z', dr, p],
          ];
        K.rund('schmiede', [x, y, 0], [x, y, 0.1], 0.0075, { seg: 6 });
        K.ring('schmiede', [x, y, 0.13], 0.045, 0.0055, 'y', {
          a0: 180,
          bogen: 180,
          seg: 14,
          rad: 5,
          kipp: [['z', dr + 90, p]],
        });
        K.dreh(
          'schmiede',
          [x, y, 0.07],
          [
            [0, 0],
            [0.022, 0],
            [0.036, 0.012],
            [0.04, 0.03],
            [0.04, 0.12],
            [0.046, 0.124],
            [0.046, 0.134],
            [0.037, 0.134],
            [0.034, 0.112],
          ],
          { seg: 16, kipp }
        );
        K.scheibe('milch', [x, y, 0.188], 0.035, 'z', { seg: 14, gl: true, kipp });
        const f = [Math.sin((dr * Math.PI) / 180) * 0.1, Math.cos((dr * Math.PI) / 180) * 0.1];
        K.hof([x + f[0], y + f[1], 0.2], 0.42, { stumm: true });
        // the light falls forward and up: its middle stands half a metre before the lamp
        K.lampe([x + f[0] * 6, y + f[1] * 6, 0.42], { cd: 8, weite: 7.5, gr: 0.4, farbe: 0xffc88a });
        buesche(K, x, y, R, 12, 0.06);
      }
    },
    leuchtgraeser: (K, par, { zufall }) => {
      const R = zufall(83);
      for (let i = 0; i < 13; i++) {
        const a = i * 2.39996,
          q = 0.42 * Math.sqrt((i + 0.4) / 13),
          x = Math.cos(a) * q * 1.15,
          y = Math.sin(a) * q * 0.95,
          h = R.r(0.44, 0.74),
          n = R.r(0.05, 0.16),
          w = R() * 6.283,
          e = [x + Math.cos(w) * n, y + Math.sin(w) * n, h];
        K.rohr(
          'schilfhalm',
          [
            [x, y, 0],
            [x + Math.cos(w) * n * 0.12, y + Math.sin(w) * n * 0.12, h * 0.5],
            [x + Math.cos(w) * n * 0.45, y + Math.sin(w) * n * 0.45, h * 0.85],
            e,
          ],
          0.0016,
          { seg: 8, rad: 4 }
        );
        K.kugel('milch', e, 0.0105, { s: [1, 1, 1.3], gl: true, seg: [7, 5] });
        K.hof(e, 0.17, { stumm: true });
        if (i % 3 === 0) buesche(K, x, y, R, 5, 0.04);
      }
      K.lampe([0, 0, 0.5], { cd: 2.8, weite: 3.4, gr: 0.45, farbe: WARM });
    },
    // willow rods stuck into the ground on both sides and bound together over the head
    lichterbogen: (K, par, { zufall }) => {
      const R = zufall(97),
        w = 0.82,
        zs = 1.42,
        hb = 0.88,
        t = 0.2,
        A = (s, y, r = 0) => {
          const l2 = Math.PI * 0.85,
            G0 = 2 * zs + l2,
            q = s * G0;
          if (q < zs) return [-w - r + 0.05 * (1 - q / zs), y, q];
          if (q > zs + l2) return [w + r - 0.05 * (1 - (G0 - q) / zs), y, G0 - q];
          const a = Math.PI - ((q - zs) / l2) * Math.PI;
          return [Math.cos(a) * (w + r), y, zs + Math.sin(a) * (hb + r)];
        };
      for (const y of [-t, t])
        for (let k = 0; k < 2; k++) {
          const p = [],
            f = R() * 6;
          for (let i = 0; i <= 18; i++)
            p.push(A(i / 18, y + 0.02 * Math.sin(i * 1.1 + f), 0.018 * Math.cos(i * 1.1 + f)));
          K.rohr('rinde', p, 0.0115 - k * 0.003, { seg: 34, rad: 5 });
        }
      for (let i = 1; i < 11; i++) {
        const a = A(i / 11 + R.r(-0.012, 0.012), -t - 0.03),
          b = A(i / 11 + R.r(-0.012, 0.012), t + 0.03);
        K.rund('zapfen', a, b, 0.0062, { seg: 5 });
        for (const y of [-t, t]) K.ring('seil', A(i / 11, y), 0.016, 0.0035, 'y', { seg: 7, rad: 3 });
      }
      // ivy winds up both sides and thins out over the top; the wire of lights goes with it
      const Ef = [];
      for (let i = 0; i < 78; i++) {
        const u = Math.pow(R(), 1.35) * 0.55,
          s = i % 2 ? u : 1 - u,
          y = (R() - 0.5) * 2 * (t + 0.03),
          c = A(s, y),
          d = H.norm(H.minus(A(i % 2 ? s + 0.03 : s - 0.03, y), c)),
          p = A(s, y, R.r(-0.02, 0.05));
        Ef.push([
          p[0],
          p[1],
          Math.max(0.02, p[2] - 0.08),
          (Math.atan2(d[0], d[1]) * 180) / Math.PI + R.r(-28, 28),
          (Math.asin(d[2]) * 180) / Math.PI + R.r(-24, 10),
          R.r(0.19, 0.3),
          R.r(-90, 90),
        ]);
      }
      K.karte('laubkarte', H.LAUB.efeu, Ef, { fuss: true, mitte: [0, 0, 1.2] });
      const D0 = [];
      for (let i = 0; i <= 60; i++)
        D0.push(A(0.02 + (0.96 * i) / 60, (t + 0.012) * Math.sin(i * 0.92), 0.022 * Math.cos(i * 0.92)));
      K.rohr('kordel', D0, 0.0016, { seg: 120, rad: 3 });
      for (let i = 0; i < 42; i++) {
        const j = 1 + i * 1.4,
          k = Math.floor(j),
          p = H.mix(D0[k], D0[k + 1], j - k),
          e = [p[0] + R.r(-0.02, 0.02), p[1] + R.r(-0.03, 0.03), p[2] - 0.012];
        K.kugel('gluehbirne', e, 0.0085, { s: [1, 1, 1.5], gl: true, seg: [6, 4] });
        K.hof(e, 0.135, { stumm: true });
      }
      for (const u of [0.13, 0.34, 0.5, 0.66, 0.87]) {
        const p = A(u, 0, -0.12);
        K.lampe(p, { cd: 2, weite: 3.4, gr: 0.3, farbe: WARM });
      }
      for (const x of [-w, w]) {
        buesche(K, x, -t, R, 9, 0.07);
        buesche(K, x, t, R, 9, 0.07);
      }
    },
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
        K.kugel('birnenglas', [p[0], p[1], p[2] - 0.08], 0.03, { s: [1, 1, 1.22], gl: true, seg: [9, 6], kipp });
        K.hof([p[0], p[1], p[2] - 0.08], 0.36, { k: 1.25 });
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
        K.kugel('milchkugel', [x, y, r * 0.985], r, { gl: true, seg: [24, 16] });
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
        // the lamp in it shines through the skin: brightest where one looks straight in
        K.hof([x, y, r * 0.985], r * 3.1, { vor: r * 1.03, k: 1.1, farbe: 0xffd3a0, stumm: true });
        K.lache(x, y, r * 5);
        for (let i = 0; i < 4; i++) {
          const a = R() * 6.28;
          H.halme(K, 'halmgruen', [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, 0], 0.05, 6, 0.06, 0.13, R);
        }
      }
    },
  },
};
