// ===================== feat/garten-modelle: the things of the garden mode's library – data (GGDATEN, pure) =====================
// Falko, 3.12.2026: the objects „müssen eben auch hochrealistisch sein, auch was den äußeren und inneren Aufbau angeht … auch was die
// Benutzung der Gegenstände in den jeweiligen Bauten angeht“. Furniture and small things for the planned buildings and the garden: free
// models (CC0, Poly Haven – viz3/extra/garten-modelle/QUELLEN.md) and things built in gg/gg_dinge.js. No three.js, no DOM here: the unit
// test (viz3/test/unit/garten_modelle.test.mjs) reads this file as it is.
//
// One thing:
//   id      unique – the library's id (GG art 'moebel')
//   name    German, short;  text: one sentence for the library
//   kat     'sitzen' | 'tisch' | 'schlafen' | 'licht' | 'ofen' | 'regal' | 'pflanze' | 'deko' | 'geraet' | 'draussen'
//   modell  slot of window.MODELMAN (a glTF model, loaded when first used)  – or –  bau: a thing built in gg_dinge.js
//   mass    [w, h, d] in metres as it stands: across (x), up (z), deep (y)
//   dreh    model: degrees round the vertical that turn its front to +y (default 180 – Poly Haven's models face the other way)
//   skal    model: uniform scale (default 1)
//   lehnt   degrees it leans back against a wall (tools, a ladder)
//   wand    it stands against or hangs on a wall: its back (−y) goes to the wall;  hoch: usual height of its base above the floor
//   decke   it hangs from the ceiling: the origin is at its top, the thing below it
//   klein   it stands on a table, bench or shelf rather than on the floor
//   leucht  a lamp's model: part of the name of the material that glows when it is on (a material that glows by itself is found
//           without it);  schirm: which of its meshes is the milky glass round the bulb (0: the first);
//           flamme: … of the material that is only there while it burns;  docht: [x, y, z] where a small flame burns
//           while the lamp is on (lanterns, candles – models without a flame of their own)
//   passt   where it belongs: 'laube' | 'sauna' | 'schuppen' | 'glas' | 'draussen'
//   nutzen  what one does with it: [{ art, at, … }] – art 'sitzen' | 'liegen': at [x, y] the seat, eye the eyes above the thing's
//           base, yaw where one looks (degrees clockwise from the thing's front, seen from above); 'licht': at [x, y, z] the flame or
//           bulb, farbe, weite (m), staerke; 'feuer': at [x, y, z]; 'wasser': at [x, y, z], liter; 'nehmen': to be taken in the hand
//   preis   rough price in € (2026, bought new; 0: made oneself)
//   (natur-aussen, 22.12.2026) such: words the library's search finds it by;  boden: a small thing made to stand on free ground
//   (v25-haerte: every small thing for outdoors may);
//   daemmer: a lamp that comes on by itself at dusk (solar, a sensor);  neu: true – came with natur-aussen;  gross: a centre piece (more triangles);
//   kahl: no grass grows under it;  rasen: it stands on thin feet in the lawn, which stays as it is
// Local frame of a thing (as a building's in gbau/gb_bau.js): x across, y deep with the front at +y, z up, the origin at the base centre.
// natur-aussen: the things of 22.12.2026 and later live in files of their own (gg_dinge_licht.js, _feuer, _sitz …: { stoff, dinge, bau }, made
// with the helpers of gg_dinge_hilf.js) and are only gathered here.
import { GGHILF } from './gg_dinge_hilf.js';
import { GGD_LICHT } from './gg_dinge_licht.js';
import { GGD_FEUER } from './gg_dinge_feuer.js';
import { GGD_SITZ } from './gg_dinge_sitz.js';
import { GGD_WASSER } from './gg_dinge_wasser.js';
import { GGD_DEKO } from './gg_dinge_deko.js';
import { GGD_TOPF } from './gg_dinge_topf.js';
import { GGD_MUSIK } from './gg_dinge_musik.js'; // natur-verweilen
const MEHR = [GGD_LICHT, GGD_FEUER, GGD_SITZ, GGD_WASSER, GGD_DEKO, GGD_TOPF, GGD_MUSIK];
import { INNEN2 } from './gg_dinge_innen.js'; // natur-innen
export const GGDATEN = (() => {
  const KAT = [
    ['sitzen', 'Sitzen'],
    ['tisch', 'Tische'],
    ['schlafen', 'Schlafen'],
    ['licht', 'Licht'],
    ['ofen', 'Ofen & Küche'],
    ['regal', 'Regale'],
    ['pflanze', 'Pflanzen'],
    ['deko', 'Deko'],
    ['geraet', 'Geräte'],
    ['draussen', 'Draußen'],
    // natur-aussen
    ['feuer', 'Feuer & Grill'],
    ['wasser', 'Wasser'],
  ];
  const ORTE = ['laube', 'sauna', 'schuppen', 'glas', 'draussen'];
  const ARTEN = ['sitzen', 'liegen', 'licht', 'feuer', 'wasser', 'nehmen'];
  ARTEN.push('tun'); // natur-aussen: something of its own (gg_dinge_tun.js): { art: 'tun', was, label, at: [x, y, z] }
  // which group a building belongs to: the catalogue's types (gbau/gb_katalog.js) and the buildings of today
  const GRUPPE = {
    laube: 'laube',
    'laube-veranda': 'laube',
    pulthaus: 'laube',
    kubus: 'laube',
    blockhaus: 'laube',
    bungalow: 'laube',
    holzhaus: 'laube',
    atelier: 'laube',
    wohnwagen: 'laube',
    pavillon: 'laube',
    sauna: 'sauna',
    'sauna-veranda': 'sauna',
    schuppen: 'schuppen',
    holzlager: 'schuppen',
    garage: 'schuppen',
    carport: 'schuppen',
    werkstatt: 'schuppen',
    werkschuppen: 'schuppen', // v25-werkstatt
    waschhaus: 'schuppen',
    gewaechshaus: 'glas',
    orangerie: 'glas',
    fruehbeet: 'glas',
    pergola: 'draussen',
    sitzpavillon: 'draussen',
    // garten-anbau (V20x): under a canopy or on a veranda stands what stands outdoors
    'anbau-vordach': 'draussen',
    'anbau-veranda': 'draussen',
    // (V20y) the rooms built on to a house
    'anbau-raum': 'laube',
    'anbau-wintergarten': 'glas',
    sitzplatz: 'draussen',
    holzdeck: 'draussen',
    terrasse: 'draussen',
    garten: 'draussen',
    ding: 'draussen', // feat/einrichtung-draussen: a thing for outdoors on its own (gbau/gb_katalog.js)
    // natur-haeuser: the round and the small houses (gbau/gb_mehr_haeuser.js)
    schaeferwagen: 'laube',
    jurte: 'laube',
    rundhaus: 'laube',
    teehaus: 'laube',
    baumhaus: 'laube',
    'fass-sauna': 'sauna',
  };
  const L = 'laube',
    S = 'sauna',
    U = 'schuppen',
    G = 'glas',
    D = 'draussen';
  const sitz = (y, h, o = {}) => Object.assign({ art: 'sitzen', at: [0, y], eye: h + 0.76, yaw: 0 }, o);
  const DINGE = [
    // ---------------------------------------------------------------- sitting ----------------------------------------------------------------
    {
      id: 'holzstuhl',
      name: 'Holzstuhl',
      text: 'Gestrichener Küchenstuhl, schon etwas abgewetzt.',
      kat: 'sitzen',
      modell: 'desk_chair',
      mass: [0.43, 0.96, 0.54],
      passt: [L, U, G, D],
      nutzen: [sitz(0.03, 0.45)],
      preis: 45,
    },
    {
      id: 'gartenstuhl',
      name: 'Gartenstuhl, Kunststoff',
      text: 'Der weiße Stapelstuhl, den jeder Garten hat – wetterfest und leicht.',
      kat: 'sitzen',
      modell: 'plastic_monobloc_chair_01',
      mass: [0.64, 0.88, 0.63],
      passt: [D, L, U, G],
      nutzen: [sitz(0.04, 0.42)],
      preis: 15,
    },
    {
      id: 'schaukelstuhl',
      name: 'Schaukelstuhl',
      text: 'Alter Schaukelstuhl aus dunklem Holz mit Armlehnen.',
      kat: 'sitzen',
      modell: 'Rockingchair_01',
      mass: [0.71, 1.0, 0.83],
      passt: [L, D],
      nutzen: [sitz(0.02, 0.42)],
      preis: 180,
    },
    {
      id: 'sessel',
      name: 'Sessel',
      text: 'Gepolsterter Sessel für die Leseecke.',
      kat: 'sitzen',
      modell: 'armchair',
      mass: [0.82, 1.02, 0.99],
      passt: [L],
      nutzen: [sitz(0.06, 0.42, { eye: 1.12 })],
      preis: 260,
    },
    {
      id: 'bank',
      name: 'Gartenbank',
      text: 'Gestrichene Holzbank für zwei.',
      kat: 'sitzen',
      modell: 'bench_out',
      mass: [1.17, 0.89, 0.5],
      wand: true,
      passt: [D, L, G, S],
      nutzen: [sitz(0.03, 0.45, { at: [-0.28, 0.03] }), sitz(0.03, 0.45, { at: [0.28, 0.03] })],
      preis: 140,
    },
    {
      id: 'hocker',
      name: 'Holzhocker',
      text: 'Schlichter Hocker aus Holz.',
      kat: 'sitzen',
      modell: 'wstool',
      mass: [0.42, 0.44, 0.44],
      passt: [L, S, U, G, D],
      nutzen: [sitz(0, 0.44)],
      preis: 35,
    },
    {
      id: 'klapphocker',
      name: 'Klapphocker',
      text: 'Klapphocker mit Lattensitz – schnell geholt, schnell verstaut.',
      kat: 'sitzen',
      modell: 'folding_wooden_stool',
      mass: [0.53, 0.44, 0.55],
      passt: [D, U, G, L],
      nutzen: [sitz(0, 0.44)],
      preis: 30,
    },
    {
      id: 'fussbank',
      name: 'Fußbank',
      text: 'Kleine Fußbank, auch als Tritt.',
      kat: 'sitzen',
      modell: 'footstool',
      mass: [0.27, 0.18, 0.18],
      passt: [L, S],
      preis: 20,
    },
    {
      id: 'bauernstuhl',
      name: 'Bauernstuhl',
      text: 'Graublau gestrichener Sprossenstuhl vom Land.',
      kat: 'sitzen',
      modell: 'painted_wooden_chair_02',
      skal: 0.78,
      mass: [0.5, 0.99, 0.52],
      passt: [L, U, G, D],
      nutzen: [sitz(0.03, 0.44)],
      preis: 40,
    },
    {
      id: 'schemel',
      name: 'Schemel',
      text: 'Hoher Schemel mit abgeplatztem Anstrich – für die Werkbank oder den Pflanztisch.',
      kat: 'sitzen',
      modell: 'painted_wooden_stool',
      mass: [0.39, 0.58, 0.41],
      passt: [U, G, L, D],
      nutzen: [sitz(0, 0.58)],
      preis: 25,
    },
    // ---------------------------------------------------------------- tables ----------------------------------------------------------------
    {
      id: 'tisch-rund',
      name: 'Runder Tisch',
      text: 'Runder Holztisch, 80 cm – für zwei bis drei.',
      kat: 'tisch',
      modell: 'round_wooden_table_02',
      mass: [0.8, 0.75, 0.8],
      passt: [L, G, D],
      preis: 160,
    },
    {
      id: 'tisch-holz',
      name: 'Holztisch',
      text: 'Einfacher Tisch aus Massivholz, 105 × 65 cm.',
      kat: 'tisch',
      modell: 'wooden_table_02',
      skal: 0.93,
      mass: [1.05, 0.74, 0.66],
      passt: [L, U, G, D],
      preis: 120,
    },
    {
      id: 'beistelltisch',
      name: 'Beistelltisch',
      text: 'Niedriger Beistelltisch.',
      kat: 'tisch',
      modell: 'side_table',
      mass: [0.55, 0.55, 0.45],
      passt: [L, S],
      preis: 60,
    },
    {
      id: 'gartengarnitur',
      name: 'Gartentisch mit zwei Stühlen',
      text: 'Kleine Garnitur aus Metall: ein Tisch, zwei Stühle.',
      kat: 'tisch',
      modell: 'garden_set',
      dreh: 90,
      mass: [1.72, 0.86, 0.74],
      passt: [D, G],
      nutzen: [sitz(0, 0.44, { at: [-0.62, 0], yaw: 90 }), sitz(0, 0.44, { at: [0.62, 0], yaw: 270 })],
      preis: 150,
    },
    {
      id: 'tisch-niedrig',
      name: 'Niedriger Tisch',
      text: 'Schmaler, niedriger Holztisch mit Streben – vor das Tagesbett oder als Ablage.',
      kat: 'tisch',
      modell: 'small_wooden_table_01',
      mass: [0.92, 0.53, 0.44],
      passt: [L, S],
      preis: 70,
    },
    {
      id: 'nachttisch',
      name: 'Nachttisch',
      text: 'Dunkelblau gestrichenes Tischchen mit Schublade.',
      kat: 'tisch',
      modell: 'painted_wooden_nightstand',
      mass: [0.51, 0.62, 0.51],
      passt: [L],
      preis: 55,
    },
    {
      id: 'blumenhocker',
      name: 'Blumenhocker',
      text: 'Kleiner runder Hocker aus dunklem Holz – für eine Pflanze oder die Lampe.',
      kat: 'tisch',
      modell: 'WoodenTable_02',
      mass: [0.3, 0.42, 0.3],
      passt: [L, G],
      preis: 35,
    },
    {
      id: 'picknicktisch',
      name: 'Picknicktisch',
      text: 'Großer Tisch mit festen Bänken, drei Meter lang – für die ganze Runde.',
      kat: 'tisch',
      modell: 'wooden_picnic_table',
      dreh: 90,
      mass: [3.02, 0.75, 2.24],
      passt: [D],
      nutzen: [
        sitz(0, 0.45, { at: [-0.8, 0.93], yaw: 180 }),
        sitz(0, 0.45, { at: [0.8, 0.93], yaw: 180 }),
        sitz(0, 0.45, { at: [-0.8, -0.93] }),
        sitz(0, 0.45, { at: [0.8, -0.93] }),
      ],
      preis: 350,
    },
    // ---------------------------------------------------------------- sleeping ----------------------------------------------------------------
    {
      id: 'tagesbett',
      name: 'Tagesbett',
      text: 'Altes Tagesbett mit Matratze, Kissen und Blumendecke – zum Sitzen und für den Mittagsschlaf.',
      kat: 'schlafen',
      modell: 'vintage_day_bed',
      mass: [1.97, 1.13, 0.86],
      wand: true,
      passt: [L],
      nutzen: [sitz(0.08, 0.44, { at: [-0.35, 0.08] }), { art: 'liegen', at: [0.1, 0.02], eye: 0.72, yaw: 270 }],
      preis: 380,
    },
    {
      id: 'kissen',
      name: 'Zwei Kissen',
      text: 'Zwei Zierkissen mit Zackenmuster.',
      kat: 'schlafen',
      modell: 'throw_pillows_01',
      mass: [0.94, 0.45, 0.45],
      klein: true,
      passt: [L],
      preis: 40,
    },
    // ---------------------------------------------------------------- light ----------------------------------------------------------------
    {
      id: 'laterne',
      name: 'Holzlaterne',
      text: 'Laterne aus Holz und Glas für eine Kerze.',
      kat: 'licht',
      modell: 'lantern_t',
      mass: [0.22, 0.53, 0.24],
      klein: true,
      docht: [0, 0, 0.14],
      passt: [L, S, D, G],
      nutzen: [{ art: 'licht', at: [0, 0, 0.16], farbe: 0xffb060, weite: 3.5, staerke: 0.9 }],
      preis: 25,
    },
    {
      id: 'petroleumlampe',
      name: 'Petroleumlampe',
      text: 'Tischlampe mit Glaszylinder und bemaltem Porzellan – Licht ohne Strom.',
      kat: 'licht',
      modell: 'vintage_oil_lamp',
      skal: 0.72,
      mass: [0.16, 0.58, 0.16],
      klein: true,
      flamme: 'flame',
      passt: [L, G],
      nutzen: [{ art: 'licht', at: [0, 0, 0.3], farbe: 0xffb060, weite: 4.5, staerke: 1.2 }],
      preis: 60,
    },
    {
      id: 'haengelampe',
      name: 'Hängelampe',
      text: 'Kugel aus Milchglas am Kabel – braucht Strom oder eine Solarbatterie.',
      kat: 'licht',
      modell: 'modern_ceiling_lamp_01',
      mass: [0.43, 0.95, 0.43],
      decke: true,
      leucht: 'globe',
      schirm: 0,
      passt: [L, G, U],
      nutzen: [{ art: 'licht', at: [0, 0, -0.75], farbe: 0xffe2b8, weite: 6, staerke: 1.6 }],
      preis: 70,
    },
    {
      id: 'werkstattlampe',
      name: 'Werkstattlampe',
      text: 'Schwere Hängelampe mit Schutzkorb an der Kette, grün lackiert; eine Akku-Birne spart das Kabel.',
      kat: 'licht',
      modell: 'hanging_industrial_lamp',
      mass: [0.55, 1.36, 0.55],
      decke: true,
      passt: [U, G],
      nutzen: [{ art: 'licht', at: [0, 0, -1.2], farbe: 0xfff0d0, weite: 7, staerke: 2 }],
      preis: 90,
    },
    {
      id: 'lichterkette',
      name: 'Lichterkette',
      text: 'Vier Meter Kabel in zwei Bögen, sechzehn Birnen – unter das Vordach oder zwischen zwei Pfosten.',
      kat: 'licht',
      bau: 'lichterkette',
      mass: [4.0, 0.31, 0.04],
      decke: true,
      passt: [D, L, G],
      nutzen: [{ art: 'licht', at: [0, 0, -0.25], farbe: 0xffc070, weite: 6, staerke: 1.4 }],
      preis: 35,
    },
    {
      id: 'sturmlaterne',
      name: 'Sturmlaterne',
      text: 'Petroleum-Sturmlaterne aus Messing – für den Weg zur Sauna und den Tisch draußen.',
      kat: 'licht',
      modell: 'Lantern_01',
      mass: [0.12, 0.29, 0.1],
      klein: true,
      docht: [0, 0, 0.125],
      passt: [L, S, U, G, D],
      nutzen: [{ art: 'licht', at: [0, 0, 0.14], farbe: 0xffa850, weite: 4, staerke: 1 }, { art: 'nehmen' }],
      preis: 22,
    },
    {
      id: 'kerze',
      name: 'Kerze im Leuchter',
      text: 'Gedrechselter Holzleuchter mit einer halb heruntergebrannten Kerze.',
      kat: 'licht',
      modell: 'wooden_candlestick',
      mass: [0.1, 0.22, 0.1],
      klein: true,
      docht: [0, 0, 0.222],
      passt: [L, G, D],
      nutzen: [{ art: 'licht', at: [0, 0, 0.24], farbe: 0xffa850, weite: 2.5, staerke: 0.5 }],
      preis: 10,
    },
    // ---------------------------------------------------------------- stove and kitchen ----------------------------------------------------------------
    {
      id: 'emailletopf',
      name: 'Emailletopf',
      text: 'Brauner Emailletopf mit Deckel und Flammenmuster.',
      kat: 'ofen',
      modell: 'pot_enamel_01',
      mass: [0.26, 0.18, 0.18],
      klein: true,
      passt: [L, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 25,
    },
    {
      id: 'schale',
      name: 'Holzschale',
      text: 'Gedrechselte Schale für Obst oder Nüsse.',
      kat: 'ofen',
      modell: 'bowl',
      mass: [0.31, 0.09, 0.31],
      klein: true,
      passt: [L, G],
      preis: 20,
    },
    {
      id: 'wasserkessel',
      name: 'Wasserkessel',
      text: 'Alter Kessel mit Schwanenhals, Holzgriff und Thermometer.',
      kat: 'ofen',
      modell: 'vintage_electric_kettle',
      mass: [0.32, 0.3, 0.25],
      klein: true,
      passt: [L],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.15], liter: 2 }, { art: 'nehmen' }],
      preis: 45,
    },
    {
      id: 'teeservice',
      name: 'Teeservice',
      text: 'Kanne, Zuckerdose, Tassen und Teller mit Blumendekor – deckt den ganzen Tisch.',
      kat: 'ofen',
      modell: 'tea_set_01',
      mass: [0.92, 0.17, 0.48],
      klein: true,
      passt: [L],
      preis: 60,
    },
    {
      id: 'krug',
      name: 'Krug mit Tulpen',
      text: 'Weißer Keramikkrug mit Tulpenstrauß.',
      kat: 'ofen',
      modell: 'jug_01',
      mass: [0.28, 0.21, 0.17],
      klein: true,
      passt: [L, G],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.1], liter: 1.5 }, { art: 'nehmen' }],
      preis: 18,
    },
    {
      id: 'holzteller',
      name: 'Holzteller',
      text: 'Geschnitzter Teller mit Zierrand.',
      kat: 'ofen',
      modell: 'carved_wooden_plate',
      mass: [0.27, 0.04, 0.27],
      klein: true,
      passt: [L],
      preis: 15,
    },
    {
      id: 'schneidebrett',
      name: 'Schneidebrett',
      text: 'Dickes Brett aus Hartholz mit Saftrille, vom vielen Schneiden gezeichnet.',
      kat: 'ofen',
      modell: 'wooden_cutting_board',
      mass: [0.45, 0.04, 0.25],
      klein: true,
      passt: [L, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 35,
    },
    {
      id: 'milchkanne',
      name: 'Milchkanne',
      text: 'Alte Blechkanne mit zwei Griffen – für Wasser oder einen Strauß.',
      kat: 'ofen',
      modell: 'metal_jug',
      mass: [0.2, 0.29, 0.2],
      klein: true,
      passt: [L, G, U, D],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.15], liter: 5 }, { art: 'nehmen' }],
      preis: 30,
    },
    {
      id: 'holzofen',
      rohr: { at: [0, -0.085], r: 0.05, z: 1.9 }, // natur-innen: its pipe – it goes on through the roof (gbau/gb_innen_raum.js rohr)
      name: 'Kleiner Holzofen',
      text: 'Runder Gussofen auf drei Füßen mit Kochloch – wärmt die Laube und kocht das Teewasser.',
      kat: 'ofen',
      bau: 'holzofen',
      mass: [0.66, 1.9, 0.66],
      wand: true,
      passt: [L, U],
      nutzen: [
        { art: 'feuer', at: [0, 0.19, 0.5] },
        { art: 'wasser', at: [0, 0.02, 0.76] },
      ],
      preis: 520,
    },
    {
      id: 'holzkiste',
      name: 'Kiste mit Brennholz',
      text: 'Lattenkiste voll gespaltener Scheite – neben den Ofen.',
      kat: 'ofen',
      bau: 'holzkiste',
      mass: [0.56, 0.44, 0.42],
      passt: [L, S, U, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 30,
    },
    {
      id: 'becher',
      name: 'Zwei Emaillebecher',
      text: 'Weiß mit blauem Rand; in einem dampft noch der Kaffee.',
      kat: 'ofen',
      bau: 'becher',
      mass: [0.26, 0.09, 0.09],
      klein: true,
      passt: [L, D, S],
      nutzen: [{ art: 'nehmen' }],
      preis: 14,
    },
    // ---------------------------------------------------------------- sauna ----------------------------------------------------------------
    {
      id: 'holzeimer',
      name: 'Holzeimer',
      text: 'Eimer aus Dauben mit Eisenreifen und Henkel – für den Aufguss.',
      kat: 'ofen',
      modell: 'wooden_bucket_01',
      skal: 0.72,
      mass: [0.26, 0.4, 0.25],
      klein: true,
      passt: [S, U, D],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.2], liter: 5 }, { art: 'nehmen' }],
      preis: 35,
    },
    {
      id: 'holzbottich',
      name: 'Holzbottich',
      text: 'Flacher Bottich aus Dauben – Fußbad vor der Sauna, Tauchbecken für die Kelle.',
      kat: 'ofen',
      modell: 'wooden_bucket_02',
      mass: [0.62, 0.35, 0.62],
      passt: [S, D],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.25], liter: 40 }],
      preis: 90,
    },
    {
      id: 'saunabank',
      name: 'Saunabänke, zwei Stufen',
      text: 'Obere Liegebank und untere Sitzbank aus hellem Holz, mit Rückenlehne und Kopfstütze – 1,90 m breit.',
      kat: 'sitzen',
      bau: 'saunabank',
      par: { w: 1.9 },
      mass: [1.9, 1.43, 1.06],
      wand: true,
      passt: [S],
      nutzen: [
        sitz(0, 0.96, { at: [-0.45, -0.2] }),
        sitz(0, 0.5, { at: [0.3, 0.3] }),
        { art: 'liegen', at: [0.1, -0.23], eye: 1.2, yaw: 270 },
      ],
      preis: 420,
    },
    {
      id: 'saunabank-kurz',
      name: 'Saunabänke, 1,50 m',
      text: 'Dieselben Bänke für die kleine Sauna.',
      kat: 'sitzen',
      bau: 'saunabank',
      par: { w: 1.5 },
      mass: [1.5, 1.43, 1.06],
      wand: true,
      passt: [S],
      nutzen: [
        sitz(0, 0.96, { at: [-0.3, -0.2] }),
        sitz(0, 0.5, { at: [0.2, 0.3] }),
        { art: 'liegen', at: [0, -0.23], eye: 1.2, yaw: 270 },
      ],
      preis: 340,
    },
    {
      id: 'saunaofen',
      rohr: { at: [0, -0.2], r: 0.058, z: 1.95 }, // natur-innen
      name: 'Saunaofen mit Steinen',
      text: 'Holzofen aus Stahl auf einer Steinplatte, obenauf der Korb mit Saunasteinen, ringsum ein Schutzgeländer.',
      kat: 'ofen',
      bau: 'saunaofen',
      mass: [0.76, 1.95, 0.86],
      wand: true,
      passt: [S],
      nutzen: [
        { art: 'feuer', at: [0, 0.2, 0.5] },
        { art: 'wasser', at: [0, -0.05, 0.92] },
      ],
      preis: 1450,
    },
    {
      id: 'saunakuebel',
      name: 'Saunakübel mit Kelle',
      text: 'Kübel aus hellen Dauben mit Kupferreifen und Seilgriff, darin die Kelle für den Aufguss.',
      kat: 'ofen',
      bau: 'saunakuebel',
      mass: [0.35, 0.41, 0.27],
      klein: true,
      passt: [S],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.16], liter: 5 }, { art: 'nehmen' }],
      preis: 45,
    },
    {
      id: 'sanduhr',
      name: 'Sanduhr',
      text: 'Fünfzehn Minuten an der Wand – umdrehen und zusehen.',
      kat: 'deko',
      bau: 'sanduhr',
      mass: [0.09, 0.3, 0.07],
      wand: true,
      hoch: 1.25,
      passt: [S],
      preis: 18,
    },
    {
      id: 'klimamesser',
      name: 'Thermometer und Hygrometer',
      text: 'Zwei Zeiger auf einem Brett: wie heiß, wie feucht.',
      kat: 'deko',
      bau: 'klimamesser',
      mass: [0.12, 0.27, 0.02],
      wand: true,
      hoch: 1.45,
      passt: [S, G],
      preis: 25,
    },
    {
      id: 'handtuch',
      name: 'Hakenleiste mit Handtüchern',
      text: 'Drei Holzhaken, zwei Handtücher.',
      kat: 'deko',
      bau: 'handtuch',
      mass: [0.59, 0.69, 0.1],
      wand: true,
      hoch: 1.0,
      passt: [S, L],
      nutzen: [{ art: 'nehmen' }],
      preis: 35,
    },
    {
      id: 'saunalampe',
      name: 'Saunalampe',
      text: 'Birne hinter einem halbrunden Schirm aus Holzleisten – blendet nicht. Hitzefest, am 12-Volt-Kabel.',
      kat: 'licht',
      bau: 'saunalampe',
      mass: [0.2, 0.28, 0.11],
      wand: true,
      hoch: 1.6,
      passt: [S],
      nutzen: [{ art: 'licht', at: [0, 0.01, 0.14], farbe: 0xffc88a, weite: 3.5, staerke: 1.1 }],
      preis: 40,
    },
    // ---------------------------------------------------------------- shelves and what stands on them ----------------------------------------------------------------
    {
      id: 'korb',
      name: 'Weidenkorb',
      text: 'Geflochtener Korb mit Deckel.',
      kat: 'regal',
      modell: 'basket',
      mass: [0.35, 0.2, 0.25],
      klein: true,
      passt: [L, S, G],
      preis: 20,
    },
    {
      id: 'buecher',
      name: 'Bücherreihe',
      text: 'Eine Reihe alter Bände.',
      kat: 'regal',
      modell: 'books',
      mass: [0.55, 0.24, 0.16],
      klein: true,
      passt: [L],
      preis: 30,
    },
    {
      id: 'klappkiste',
      name: 'Klappkiste',
      text: 'Stapelkiste aus Kunststoff für Ernte und Kram.',
      kat: 'regal',
      modell: 'crate',
      mass: [0.51, 0.25, 0.41],
      passt: [U, G, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 8,
    },
    {
      id: 'werkzeugkiste',
      name: 'Werkzeugkiste',
      text: 'Werkzeugkiste aus Blech mit Schubfächern.',
      kat: 'regal',
      modell: 'toolchest',
      mass: [0.69, 0.65, 0.41],
      passt: [U],
      preis: 120,
    },
    {
      id: 'anrichte',
      name: 'Anrichte',
      text: 'Weiß gestrichene Anrichte mit zwei Schubladen und zwei Türen, die Farbe platzt schon ab.',
      kat: 'regal',
      modell: 'painted_wooden_cabinet',
      mass: [1.2, 1.18, 0.62],
      wand: true,
      passt: [L, U],
      preis: 220,
    },
    {
      id: 'regal-klein',
      name: 'Kleines Regal',
      text: 'Schmales rotbraunes Regal mit drei Böden und geschwungener Rückwand.',
      kat: 'regal',
      modell: 'painted_wooden_shelves',
      mass: [0.51, 1.13, 0.37],
      wand: true,
      passt: [L, U, G],
      preis: 60,
    },
    {
      id: 'regal-faecher',
      name: 'Regal mit Fächern',
      text: 'Kiefernregal mit neun Fächern und drei Kästen.',
      kat: 'regal',
      modell: 'wooden_display_shelves_01',
      dreh: 90,
      mass: [1.08, 1.56, 0.37],
      wand: true,
      passt: [L, U, G],
      preis: 110,
    },
    {
      id: 'regal-stahl',
      name: 'Regal, Stahl und Holz',
      text: 'Standregal mit fünf Holzböden im Stahlrahmen – trägt Kisten und Töpfe.',
      kat: 'regal',
      modell: 'steel_frame_shelves_01',
      skal: 0.1,
      mass: [1.1, 2.14, 0.5],
      wand: true,
      passt: [U, G],
      preis: 80,
    },
    {
      id: 'truhe',
      name: 'Holztruhe',
      text: 'Alte Truhe mit Seilgriffen – für Decken, Auflagen oder Brennholz.',
      kat: 'regal',
      modell: 'wooden_crate_01',
      mass: [0.83, 0.35, 0.41],
      passt: [L, U, S],
      preis: 90,
    },
    // ---------------------------------------------------------------- plants ----------------------------------------------------------------
    {
      id: 'topfpflanze',
      name: 'Topfpflanze',
      text: 'Grünpflanze im Tontopf.',
      kat: 'pflanze',
      modell: 'plant_a',
      mass: [0.7, 0.84, 0.66],
      passt: [L, G],
      preis: 25,
    },
    {
      id: 'sukkulente',
      name: 'Sukkulente',
      text: 'Kleine Sukkulente im Topf – braucht fast kein Wasser.',
      kat: 'pflanze',
      modell: 'succulent',
      mass: [0.17, 0.27, 0.19],
      klein: true,
      passt: [L, G],
      preis: 8,
    },
    {
      id: 'tontopf',
      name: 'Tontopf',
      text: 'Gebrauchter Tontopf mit Moosrand, leer.',
      kat: 'pflanze',
      modell: 'planter_pot_clay',
      mass: [0.27, 0.22, 0.26],
      klein: true,
      passt: [G, U, D, L],
      preis: 6,
    },
    {
      id: 'pflanzkasten',
      name: 'Pflanzkasten',
      text: 'Kasten aus alten Brettern mit Folie – für Kräuter oder Sommerblumen.',
      kat: 'pflanze',
      modell: 'planter_box_01',
      mass: [0.91, 0.43, 0.41],
      passt: [D, G],
      preis: 45,
    },
    {
      id: 'pflanzkasten-hoch',
      name: 'Pflanzkasten auf Beinen',
      text: 'Kasten in Arbeitshöhe – gärtnern, ohne sich zu bücken.',
      kat: 'pflanze',
      modell: 'planter_box_03',
      mass: [0.91, 0.86, 0.66],
      passt: [D, G],
      preis: 80,
    },
    // ---------------------------------------------------------------- decoration ----------------------------------------------------------------
    {
      id: 'vase',
      name: 'Vase',
      text: 'Keramikvase.',
      kat: 'deko',
      modell: 'vase',
      mass: [0.18, 0.34, 0.18],
      klein: true,
      passt: [L, G],
      preis: 18,
    },
    {
      id: 'bild',
      name: 'Bild im Holzrahmen',
      text: 'Gemälde eines Schlosses am Fluss im weiß gebeizten Rahmen.',
      kat: 'deko',
      modell: 'hanging_picture_frame_02',
      mass: [0.75, 0.5, 0.03],
      wand: true,
      hoch: 1.3,
      passt: [L],
      preis: 35,
    },
    {
      id: 'gartenzwerg',
      name: 'Gartenzwerg',
      text: 'Mit roter Mütze, grünem Kittel und Laterne.',
      kat: 'deko',
      modell: 'garden_gnome',
      skal: 0.6,
      mass: [0.15, 0.36, 0.13],
      passt: [D, G],
      preis: 20,
    },
    {
      id: 'ukulele',
      name: 'Ukulele',
      text: 'Für den Abend auf der Veranda.',
      kat: 'deko',
      modell: 'ukulele',
      lehnt: 12,
      mass: [0.18, 0.53, 0.16],
      wand: true,
      passt: [L],
      nutzen: [{ art: 'nehmen' }],
      preis: 60,
    },
    // ---------------------------------------------------------------- tools ----------------------------------------------------------------
    {
      id: 'spaten',
      name: 'Spaten',
      text: 'Gebrauchter Spaten mit Holzstiel.',
      kat: 'geraet',
      modell: 'spade',
      lehnt: 10,
      mass: [0.17, 1.09, 0.24],
      wand: true,
      passt: [U, G, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 30,
    },
    {
      id: 'leiter',
      name: 'Anlegeleiter',
      text: 'Leiter aus Aluminium, 2,10 m.',
      kat: 'geraet',
      modell: 'ladder',
      lehnt: 14,
      mass: [0.66, 2.11, 0.69],
      wand: true,
      passt: [U, D],
      preis: 90,
    },
    {
      id: 'gummistiefel',
      name: 'Gummistiefel',
      text: 'Ein Paar Gummistiefel neben der Tür.',
      kat: 'geraet',
      modell: 'boots',
      mass: [0.89, 0.37, 0.27],
      passt: [U, L, G],
      preis: 25,
    },
    {
      id: 'schlauch',
      name: 'Gartenschlauch',
      text: 'Schlauch auf dem Wandhalter.',
      kat: 'geraet',
      modell: 'hose_reel',
      mass: [0.47, 0.56, 0.25],
      wand: true,
      hoch: 0.9,
      passt: [U, D, G],
      nutzen: [{ art: 'wasser', at: [0, 0.1, 0.25] }],
      preis: 45,
    },
    {
      id: 'giesskanne',
      name: 'Gießkanne',
      text: 'Zinkkanne mit Brause, fünf Liter.',
      kat: 'geraet',
      modell: 'watering_can_metal_01',
      mass: [0.19, 0.2, 0.45],
      klein: true,
      passt: [G, U, D],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.12], liter: 5 }, { art: 'nehmen' }],
      preis: 20,
    },
    {
      id: 'werkzeugkasten',
      name: 'Werkzeugkasten',
      text: 'Aufklappbarer Blechkasten, olivgrün, mit Messingverschlüssen.',
      kat: 'geraet',
      modell: 'metal_toolbox',
      mass: [0.4, 0.31, 0.27],
      klein: true,
      passt: [U],
      nutzen: [{ art: 'nehmen' }],
      preis: 35,
    },
    {
      id: 'stehleiter',
      name: 'Stehleiter',
      text: 'Bockleiter aus Holz mit vier Stufen und Ablage.',
      kat: 'geraet',
      modell: 'wooden_ladder',
      dreh: 270,
      mass: [0.5, 1.34, 0.96],
      passt: [U, G, D],
      preis: 60,
    },
    {
      id: 'besen',
      name: 'Besen',
      text: 'Reisstrohbesen mit Holzstiel.',
      kat: 'geraet',
      modell: 'wooden_broom',
      lehnt: 8,
      mass: [0.49, 1.44, 0.27],
      wand: true,
      passt: [U, L, S, G],
      nutzen: [{ art: 'nehmen' }],
      preis: 15,
    },
    {
      id: 'kehrblech',
      name: 'Kehrblech',
      text: 'Grün lackiertes Kehrblech aus Blech.',
      kat: 'geraet',
      modell: 'dustpan',
      mass: [0.33, 0.1, 0.37],
      klein: true,
      passt: [U, L, S],
      nutzen: [{ art: 'nehmen' }],
      preis: 8,
    },
    {
      id: 'axt',
      name: 'Axt',
      text: 'Spaltaxt mit Holzstiel – gehört ans Holzlager.',
      kat: 'geraet',
      modell: 'axe',
      lehnt: 10,
      mass: [0.05, 0.65, 0.17],
      wand: true,
      passt: [U, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 45,
    },
    {
      id: 'kanister',
      name: 'Kanister',
      text: 'Blechkanister, 20 Liter.',
      kat: 'geraet',
      modell: 'jerrycan',
      mass: [0.35, 0.46, 0.17],
      passt: [U],
      nutzen: [{ art: 'nehmen' }],
      preis: 30,
    },
    {
      id: 'erdsaecke',
      name: 'Säcke mit Erde',
      text: 'Ein Stapel Blumenerde und Kompost.',
      kat: 'geraet',
      modell: 'compost',
      mass: [1.83, 0.71, 0.93],
      passt: [U, G, D],
      preis: 40,
    },
    {
      id: 'rechen',
      name: 'Rechen',
      text: 'Eisenrechen mit zwölf Zinken am Eschenstiel.',
      kat: 'geraet',
      bau: 'rechen',
      lehnt: 9,
      mass: [0.36, 1.55, 0.26],
      wand: true,
      passt: [U, G, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 25,
    },
    {
      id: 'hacke',
      name: 'Hacke',
      text: 'Ziehhacke mit Schwanenhals – für die Beete.',
      kat: 'geraet',
      bau: 'hacke',
      lehnt: 9,
      mass: [0.16, 1.42, 0.24],
      wand: true,
      passt: [U, G, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 22,
    },
    {
      id: 'schubkarre',
      name: 'Schubkarre',
      text: 'Verzinkte Mulde, 85 Liter, auf grünem Rohrrahmen mit Luftrad.',
      kat: 'geraet',
      bau: 'schubkarre',
      mass: [0.62, 0.63, 1.52],
      passt: [U, D],
      nutzen: [{ art: 'nehmen' }],
      preis: 75,
    },
    {
      id: 'zinkeimer',
      name: 'Zinkeimer',
      text: 'Verzinkter Eimer mit Drahtbügel und Holzgriff, zwölf Liter.',
      kat: 'geraet',
      bau: 'zinkeimer',
      mass: [0.31, 0.29, 0.31],
      klein: true,
      passt: [U, G, D, S],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.2], liter: 12 }, { art: 'nehmen' }],
      preis: 18,
    },
    // ---------------------------------------------------------------- outside ----------------------------------------------------------------
    {
      id: 'regentonne',
      name: 'Regentonne',
      text: 'Blaues Kunststofffass, 200 Liter – unter das Fallrohr.',
      kat: 'draussen',
      modell: 'rain_barrel',
      mass: [0.49, 0.88, 0.49],
      passt: [D],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.8], liter: 200 }],
      preis: 40,
    },
    {
      id: 'holzfass',
      name: 'Holzfass',
      text: 'Altes Weinfass aus Eiche – als Regenfass am Fallrohr oder als Stehtisch.',
      kat: 'draussen',
      modell: 'wine_barrel_01',
      mass: [0.74, 0.87, 0.76],
      passt: [D, U],
      nutzen: [{ art: 'wasser', at: [0, 0, 0.8], liter: 200 }],
      preis: 120,
    },
    {
      id: 'sonnenschirm',
      name: 'Sonnenschirm',
      text: 'Holzschirm mit hellem Tuch, 2,70 m, im Steinfuß – wandert mit der Sonne.',
      kat: 'draussen',
      bau: 'sonnenschirm',
      mass: [2.72, 2.55, 2.72],
      passt: [D],
      preis: 120,
    },
    {
      id: 'haengematte',
      name: 'Hängematte im Gestell',
      text: 'Gestreifte Hängematte in einem Bogen aus Lärche. Zwischen zwei Bäumen hängt sie an den Stämmen, ohne Gestell.', // natur-verweilen
      kat: 'draussen',
      bau: 'haengematte',
      mass: [3.32, 1.23, 1.0],
      passt: [D],
      nutzen: [{ art: 'liegen', at: [0, 0], eye: 0.72, yaw: 90 }],
      preis: 260,
    },
    {
      id: 'feuerschale',
      name: 'Feuerschale',
      text: 'Rostige Stahlschale auf drei Beinen, Holz liegt bereit – für den Abend draußen.',
      kat: 'draussen',
      bau: 'feuerschale',
      mass: [0.76, 0.55, 0.76],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [0, 0, 0.42] }],
      preis: 70,
    },
    {
      id: 'grill',
      name: 'Kugelgrill',
      text: 'Schwarzer Kugelgrill auf drei Beinen, zwei davon mit Rädern.',
      kat: 'draussen',
      bau: 'grill',
      mass: [0.7, 1.04, 0.64],
      passt: [D],
      nutzen: [{ art: 'feuer', at: [0, 0, 0.74] }],
      preis: 110,
    },
    {
      id: 'liegestuhl',
      name: 'Liegestuhl',
      text: 'Klappbarer Liegestuhl aus Eiche mit gestreiftem Tuch.',
      kat: 'sitzen',
      bau: 'liegestuhl',
      mass: [0.58, 1.0, 1.25],
      passt: [D, G],
      nutzen: [{ art: 'liegen', at: [0, -0.3], eye: 0.92, yaw: 0 }],
      preis: 65,
    },
    {
      id: 'pflanztisch',
      name: 'Pflanztisch',
      text: 'Arbeitstisch aus Lärche mit Aufsatz: Zinkwanne mit Erde, Töpfe und Schaufel, unten ein Sack Erde.',
      kat: 'tisch',
      bau: 'pflanztisch',
      mass: [1.2, 1.41, 0.6],
      wand: true,
      passt: [U, G, D],
      preis: 140,
    },
    {
      id: 'regal-vorrat',
      name: 'Regal mit Vorräten',
      text: 'Volles Lärchenregal: Eingemachtes, Emaille, Bücher, Töpfe, Saatgut und eine Kiste Äpfel.',
      kat: 'regal',
      bau: 'regalvorrat',
      mass: [0.9, 1.85, 0.32],
      wand: true,
      passt: [L, U],
      preis: 180,
    },
    {
      id: 'zitrone',
      name: 'Zitronenbäumchen',
      text: 'Zitrone im Tonkübel mit reifen und grünen Früchten – im Winter ins Glashaus.',
      kat: 'pflanze',
      bau: 'zitrone',
      mass: [0.85, 1.39, 0.8],
      passt: [G, D, L],
      preis: 85,
    },
    {
      id: 'olive',
      name: 'Olivenbäumchen',
      text: 'Olive im Tonkübel mit knorrigem Stamm und silbrigem Laub.',
      kat: 'pflanze',
      bau: 'olive',
      mass: [0.79, 1.57, 0.78],
      passt: [G, D, L],
      preis: 95,
    },
    {
      id: 'lorbeer',
      name: 'Lorbeer, Hochstamm',
      text: 'Lorbeer als Kugel auf dem Stamm – ein Paar davon neben die Tür.',
      kat: 'pflanze',
      bau: 'lorbeer',
      mass: [0.57, 1.52, 0.57],
      passt: [G, D, L],
      preis: 60,
    },
    {
      id: 'feige',
      name: 'Feige im Kübel',
      text: 'Feige mit drei Trieben, großen gelappten Blättern und ein paar Früchten.',
      kat: 'pflanze',
      bau: 'feige',
      mass: [0.83, 1.33, 0.81],
      passt: [G, D, L],
      preis: 55,
    },
    {
      id: 'tomate',
      name: 'Tomate im Topf',
      text: 'Stabtomate am Spiralstab: unten rot, oben noch grün.',
      kat: 'pflanze',
      bau: 'tomate',
      mass: [0.66, 1.65, 0.69],
      passt: [G, D],
      preis: 9,
    },
    {
      id: 'kraeuter',
      name: 'Kräutertöpfe',
      text: 'Basilikum, Schnittlauch und Thymian in Tontöpfen auf einem Holztablett.',
      kat: 'pflanze',
      bau: 'kraeuter',
      mass: [0.45, 0.34, 0.17],
      klein: true,
      passt: [L, G, D],
      preis: 12,
    },
    {
      id: 'geranien',
      name: 'Geranien im Kasten',
      text: 'Tonkasten mit drei Geranien, rot und rosa – auf die Fensterbank oder die Brüstung.',
      kat: 'pflanze',
      bau: 'geranien',
      mass: [0.7, 0.46, 0.29],
      klein: true,
      passt: [D, L, G],
      preis: 24,
    },
    {
      id: 'teppich',
      name: 'Flickenteppich',
      text: 'Gewebter Flickenteppich mit Fransen, 1,40 × 0,70 m.',
      kat: 'deko',
      bau: 'teppich',
      mass: [1.5, 0.01, 0.7],
      passt: [L, S],
      preis: 40,
    },
    {
      id: 'vorhang',
      name: 'Vorhang, kariert',
      text: 'Zwei karierte Schals an einer Holzstange mit Ringen, zur Seite gebunden.',
      kat: 'deko',
      bau: 'vorhang',
      mass: [1.51, 1.45, 0.09],
      wand: true,
      hoch: 0.78,
      passt: [L],
      preis: 45,
    },
  ];
  for (const M of MEHR) DINGE.push(...M.dinge.map(d => Object.assign({ neu: true }, d))); // natur-aussen
  const I2 = INNEN2({ sitz, zufall }); // natur-innen: more furniture and small things for inside (gg_dinge_innen*.js)
  DINGE.push(...I2.DINGE);
  const byId = new Map(DINGE.map(d => [d.id, d]));
  const gruppe = bautyp => (ORTE.includes(bautyp) ? bautyp : GRUPPE[bautyp] || null);
  // the things of a kind that belong into a building (a catalogue type, a building of today, or one of the groups); null = no filter
  function nach(kat, bautyp) {
    const g = bautyp ? gruppe(bautyp) : null;
    return DINGE.filter(d => (!kat || d.kat === kat) && (!bautyp || !g || d.passt.includes(g)));
  }
  // the size a model gets from its bounds [x, up, z] (window.MODELMAN's bbox): turned and scaled – what `mass` must say (not for leaning things)
  function massAus(d, bbox) {
    const s = d.skal || 1,
      q = (((d.dreh ?? 180) % 180) + 180) % 180 === 90;
    return [(q ? bbox[2] : bbox[0]) * s, bbox[1] * s, (q ? bbox[0] : bbox[2]) * s];
  }
  // „0,43 × 0,54 m · 45 €“ – the library's second line
  function zeile(d) {
    const de = v =>
      v
        .toFixed(2)
        .replace('.', ',')
        .replace(/,(\d)0$/, ',$1');
    return (
      de(d.mass[0]) + ' × ' + de(d.mass[2]) + ' m' + (d.preis ? ' · ' + d.preis.toLocaleString('de-DE') + ' €' : '')
    );
  }
  // every mistake of the data as text (the unit test wants none)
  function pruefe(liste = DINGE) {
    const err = [],
      ids = new Set(),
      kats = new Set(KAT.map(k => k[0]));
    for (const d of liste) {
      const e = t => err.push((d && d.id) + ': ' + t);
      if (!d || typeof d.id !== 'string' || !/^[a-z0-9-]+$/.test(d.id)) {
        err.push('id ' + JSON.stringify(d && d.id));
        continue;
      }
      if (ids.has(d.id)) e('id twice');
      ids.add(d.id);
      if (typeof d.name !== 'string' || d.name.length < 3 || d.name.length > 34) e('name');
      if (d.text !== undefined && (typeof d.text !== 'string' || d.text.length > 110)) e('text');
      if (!kats.has(d.kat)) e('kat ' + d.kat);
      if (!!d.modell === !!d.bau) e('exactly one of modell and bau');
      if (d.bau && !BAU[d.bau]) e('bau ' + d.bau + ' is not built');
      if (
        !Array.isArray(d.mass) ||
        d.mass.length !== 3 ||
        !d.mass.every(v => Number.isFinite(v) && v > 0.005 && v < 10)
      )
        // (v65-dinge: a slackline is nine metres long)
        e('mass');
      if (!Array.isArray(d.passt) || !d.passt.length || !d.passt.every(p => ORTE.includes(p))) e('passt');
      if (d.dreh !== undefined && ![0, 90, 180, 270].includes(d.dreh)) e('dreh');
      if (d.skal !== undefined && !(d.skal > 0.05 && d.skal < 20)) e('skal');
      if (d.lehnt !== undefined && !(d.lehnt > 0 && d.lehnt < 45)) e('lehnt');
      if (d.decke && (d.wand || d.klein)) e('decke with wand or klein');
      if (d.docht !== undefined && !(Array.isArray(d.docht) && d.docht.length === 3 && d.docht.every(Number.isFinite)))
        e('docht');
      if (d.hoch !== undefined && !(d.wand && d.hoch > 0 && d.hoch < 2.5)) e('hoch');
      if (!(Number.isFinite(d.preis) && d.preis >= 0 && d.preis < 5000)) e('preis');
      for (const n of d.nutzen || []) {
        if (!ARTEN.includes(n.art)) e('nutzen ' + n.art);
        if (n.art !== 'nehmen' && !(Array.isArray(n.at) && n.at.length >= 2 && n.at.every(Number.isFinite)))
          e('nutzen at');
        if ((n.art === 'sitzen' || n.art === 'liegen') && !(n.eye > 0.3 && n.eye < 2.2 && Number.isFinite(n.yaw)))
          e('nutzen eye, yaw');
        if (n.art === 'licht' && !(n.at.length === 3 && n.weite > 0 && n.staerke > 0 && Number.isFinite(n.farbe)))
          e('nutzen licht');
        // a seat lies within the thing's footprint
        if (n.at && (Math.abs(n.at[0]) > d.mass[0] / 2 + 0.05 || Math.abs(n.at[1]) > d.mass[2] / 2 + 0.05))
          e('nutzen at outside the thing');
      }
    }
    return err;
  }
  // =====================================================================================================================================
  // Built things (increment 3): described here as parts – pure, like a building in gbau/gb_bau.js –, turned into geometry by geo() below
  // (three.js is handed in: the page, the unit test and the preview tool use the same code). Local frame: x across, y deep with the
  // front at +y, z up. Parts:
  //   box     a: [x0, x1, y0, y1, z0, z1], r (rounded edges), g (grain axis 'x' | 'y' | 'z')
  //   stab    p, q (two points), w, h (a batten w × h; without h a round bar of radius w, w2 at its end), u (where its flat side looks), r
  //   dreh    c, pr: [[radius, height] …] turned round the vertical through c; seg, ax ('x' | 'y': lying), s: [sx, sy] (oval), bogen
  //   rohr    pts, r – a round tube through points; straff (straight pieces), zu (closed)
  //   ring    c, R, r, ax (the axis it goes round), a0, bogen (degrees), s: [sx, sy] (oval)
  //   kugel   c, r, s: [sx, sy, sz]
  //   fels    c, r, s, seed – a rock: an icosahedron pushed about, with flat faces
  //   tuch    n: [nu, nv], p: the points of a grid (cloth, a canopy, a sling), uv: [su, sv] metres of texture across the grid
  //   blatt   f (form), l: [[x, y, z, yaw, neig, size, roll] …] – leaves (two to seven triangles each)
  //   prisma  ax ('x' | 'y'), a0, a1, poly: [[b, z] …] – a section in the vertical plane across ax, pushed along ax
  //   platte  poly: [[x, y] …], z0, z1 – an outline pushed up
  //   scheibe c, r, ax – a round face with the whole picture of its material on it (a dial)
  //   netz    v: [x, y, z, …], i: [a, b, c, …] – triangles as they are
  //   karte   z: [column, row] of a sheet of 4 × 4 pictures (gg_dinge_bilder.js: sprays of leaves, flowers), l: [[x, y, z, yaw, neig, size, roll, spin] …] –
  //           cards that grow towards yaw, neig degrees above the level, turned by roll about that line and by spin in their own plane; fuss: the
  //           point is the middle of the lower edge, not of the card; mitte: the middle of the bush – light falls on them as on its round outside
  // every part: m (key of STOFF), kipp: [[axis, degrees, [x, y, z]] …] (turned round a site axis through a point, in this order),
  // an: true (there only while the thing burns – flames), gl: true (it glows while the thing is on – bulbs, embers).
  const STOFF = {
    // photo materials of the page (gg_dinge.js knows them by `mat`); c: the colour in previews
    laerche: { mat: 'larch', c: 0xc49a68 },
    eiche: { mat: 'oak', c: 0xa07650 },
    fichte: { mat: 'kvh', c: 0xead7b4 },
    hell: { mat: 'liner', c: 0xe6c58c },
    diele: { mat: 'plank', c: 0xb8a58a },
    schwarzstahl: { mat: 'blacksteel', c: 0x2a2826 },
    rinde: { mat: 'logs', c: 0x7a6650 },
    steinplatte: { mat: 'stone', c: 0x8f877a },
    leinen: { mat: 'linen', c: 0xe7decf },
    wolle: { mat: 'wool', c: 0x9a8f82 },
    flicken: { mat: 'rag', c: 0x9a5b4a },
    karo: { mat: 'karo', c: 0xc98a80, zwei: true },
    glas: { mat: 'glas', c: 0xcfdcd6 },
    // pictures drawn on the page (gg_dinge.js BILD): dials, stripes
    zifferblatt: { bild: 'thermo', c: 0xf2efe6 },
    hygro: { bild: 'hygro', c: 0xf2efe6 },
    streifen: { bild: 'streifen', c: 0x8fa9c4, zwei: true },
    frottee: { bild: 'frottee', c: 0xe9e4d8, zwei: true },
    markise: { bild: 'markise', c: 0xd9b25a, zwei: true },
    // plain colours: c, r (roughness), me (metalness), zwei (seen from both sides) – all of a thing in one mesh
    hirn: { c: 0xc8a77c, r: 0.9 },
    esche: { c: 0xcdb48a, r: 0.7 },
    stein1: { c: 0x4c4b49, r: 0.95 },
    stein2: { c: 0x66625c, r: 0.95 },
    stein3: { c: 0x7c766d, r: 0.95 },
    zink: { c: 0x9aa1a4, r: 0.42, me: 0.65 },
    zinkblech: { c: 0x9aa1a4, r: 0.45, me: 0.6, zwei: true },
    stahl: { c: 0x3a3b3c, r: 0.5, me: 0.6 },
    blank: { c: 0xc4c8cc, r: 0.3, me: 1 },
    alu: { c: 0x8e9398, r: 0.35, me: 0.9 },
    messing: { c: 0xb08d57, r: 0.35, me: 1 },
    kupfer: { c: 0xb87345, r: 0.38, me: 1 },
    rost: { c: 0x5e3b29, r: 0.92, me: 0.25 },
    gusseisen: { c: 0x222120, r: 0.62, me: 0.5 },
    emailleschwarz: { c: 0x151515, r: 0.22, me: 0.3 },
    emaille: { c: 0xf4f2ec, r: 0.2, me: 0.05 },
    emailleblau: { c: 0x1f3a6e, r: 0.25, me: 0.1 },
    porzellan: { c: 0xf2efe6, r: 0.3 },
    ton: { c: 0xb4653f, r: 0.88 },
    tondunkel: { c: 0x8f4c30, r: 0.9 },
    erde: { c: 0x4a3a2c, r: 1 },
    asche: { c: 0x4a4641, r: 1 },
    kohle: { c: 0x1c1a18, r: 0.95 },
    sand: { c: 0xd9bf7a, r: 0.9 },
    seil: { c: 0xc8ad7a, r: 0.95 },
    kordel: { c: 0x2a2724, r: 0.6 },
    gummi: { c: 0x1d1d1b, r: 0.8 },
    kunststoff: { c: 0x26282a, r: 0.6 },
    gruenlack: { c: 0x3d5a45, r: 0.5 },
    rotlack: { c: 0xa8322a, r: 0.45 },
    wasser: { c: 0x3f6f78, r: 0.08, me: 0.1 },
    kaffee: { c: 0x2a1a10, r: 0.15 },
    stoffhell: { c: 0xe9e0cc, r: 0.95, zwei: true },
    stoffrot: { c: 0xa5402f, r: 0.95, zwei: true },
    stoffblau: { c: 0x3f5a7a, r: 0.95 },
    stoffgruen: { c: 0x5d7a55, r: 0.95 },
    papier: { c: 0xe9dfc8, r: 0.9 },
    buch1: { c: 0x7a3b2e, r: 0.7 },
    buch2: { c: 0x3f5a46, r: 0.7 },
    buch3: { c: 0x2f4561, r: 0.7 },
    buch4: { c: 0xb08d57, r: 0.7 },
    kirsche: { c: 0x7a1f24, r: 0.35 },
    birne: { c: 0xd9c46a, r: 0.4 },
    bohne: { c: 0x5f7f3a, r: 0.45 },
    blatt: { c: 0x4f8a3c, r: 0.85, zwei: true },
    blattdunkel: { c: 0x2f5f33, r: 0.75, zwei: true },
    blatthell: { c: 0x7fb24d, r: 0.85, zwei: true },
    blattgrau: { c: 0x8a9a7c, r: 0.85, zwei: true },
    stiel: { c: 0x5f7a3a, r: 0.85 },
    holzzweig: { c: 0x6b5a45, r: 0.95 },
    zitrone: { c: 0xe9d240, r: 0.55 },
    zitronegruen: { c: 0x9fb23a, r: 0.55 },
    olive: { c: 0x2c2f22, r: 0.4 },
    feige: { c: 0x5b3a52, r: 0.5 },
    tomate: { c: 0xc2352a, r: 0.35 },
    tomateorange: { c: 0xdf7a2c, r: 0.4 },
    tomategruen: { c: 0x8fae4a, r: 0.45 },
    bluetegelb: { c: 0xf0c92e, r: 0.7 },
    blueterot: { c: 0xc8352b, r: 0.6 },
    blueterosa: { c: 0xe58fb0, r: 0.6 },
    apfel: { c: 0xb8402f, r: 0.4 },
    apfelgruen: { c: 0x9fb84a, r: 0.45 },
    // what glows (GGDINGE.licht switches it)
    glut: { c: 0x2a1208, glow: 0xff6a1a },
    gluehbirne: { c: 0xfff2d6, glow: 0xffd28a },
    flamme: { c: 0x3a1a06, glow: 0xffa53a, zwei: true },
  };
  for (const M of MEHR) Object.assign(STOFF, M.stoff); // natur-aussen
  // a list of parts and the calls that add to it
  function sammler() {
    const P = [];
    let TEIL = null;
    const add = (p, o) => {
      P.push(o ? Object.assign(p, o) : p);
      if (TEIL) Object.assign(p, TEIL); // natur-aussen
      return p;
    };
    return {
      P,
      // natur-aussen: what follows is a piece that moves by itself (a pump's handle, a nest that swings): its name and the point it turns about;
      // K.teil() ends it. gg_dinge.js makes meshes of its own of it (userData.teil), gg_dinge_tun.js moves them
      // (achse: it swings about that direction, not about its own upright)
      teil: (name, um, achse) => (TEIL = name ? (achse ? { teil: name, um, achse } : { teil: name, um }) : null),
      box: (m, x0, x1, y0, y1, z0, z1, o) => add({ t: 'box', m, a: [x0, x1, y0, y1, z0, z1] }, o),
      stab: (m, p, q, w, h, o) => add({ t: 'stab', m, p, q, w, h }, o),
      rund: (m, p, q, r, o) => add({ t: 'stab', m, p, q, w: r }, o),
      dreh: (m, c, pr, o) => add({ t: 'dreh', m, c, pr }, o),
      rohr: (m, pts, r, o) => add({ t: 'rohr', m, pts, r }, o),
      ring: (m, c, R, r, ax, o) => add({ t: 'ring', m, c, R, r, ax }, o),
      kugel: (m, c, r, o) => add({ t: 'kugel', m, c, r }, o),
      fels: (m, c, r, seed, o) => add({ t: 'fels', m, c, r, seed }, o),
      tuch: (m, nu, nv, fn, o) => {
        const p = [];
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) p.push(...fn(i / (nu - 1), j / (nv - 1)));
        return add({ t: 'tuch', m, n: [nu, nv], p }, o);
      },
      blatt: (m, f, l, o) => add({ t: 'blatt', m, f, l }, o),
      prisma: (m, ax, a0, a1, poly, o) => add({ t: 'prisma', m, ax, a0, a1, poly }, o),
      platte: (m, poly, z0, z1, o) => add({ t: 'platte', m, poly, z0, z1 }, o),
      scheibe: (m, c, r, ax, o) => add({ t: 'scheibe', m, c, r, ax }, o),
      netz: (m, v, i, o) => add({ t: 'netz', m, v, i }, o),
      karte: (m, z, l, o) => add({ t: 'karte', m, z, l }, o), // natur-aussen
      // natur-aussen: what is there only while a thing burns or shines – a living flame standing at c (radius r, height h, n crossed
      // sheets; gg_dinge.js draws it with one moving shader), a soft halo of the size s round c, a pool of light on the ground
      lohe: (c, r, h, o) => add({ t: 'lohe', m: 'lohe', c, r, h, an: true }, o),
      hof: (c, s, o) => add({ t: 'hof', m: 'schein', c, s, an: true }, o),
      lache: (x, y, r, o) => add({ t: 'lache', m: 'schein', c: [x, y, 0.05], r, an: true }, o),
      // … sparks that rise from c (n of them within the radius r); a lamp said outright: cd its strength, weite how far it reaches (gg_dinge.js lichter)
      funken: (c, r, n) => add({ t: 'funken', m: 'schein', c, r, n, an: true }),
      lampe: (c, o) => add({ t: 'lampe', m: 'schein', c, an: true }, o),
    };
  }
  // random numbers of a thing: its own stream, so that a thing looks the same every time
  function zufall(seed) {
    let s = seed % 2147483647 || 1;
    const f = () => (s = (s * 16807) % 2147483647) / 2147483647;
    f.r = (a, b) => a + (b - a) * f();
    return f;
  }
  const BAU = {};
  // ---------------------------------------------------------------- sauna ----------------------------------------------------------------
  // benches on two levels along the back wall (−y): the upper one deep enough to lie on, the lower one a step and a seat; slats 9 × 2.8 cm
  // with rounded edges on bearers, aprons, a riser, a backrest on the wall and a head rest at the right end
  BAU.saunabank = (K, par) => {
    const w = par.w || 1.9,
      hw = w / 2,
      m = 'hell',
      yb = -0.53,
      zu = 0.96,
      zl = 0.5,
      yu1 = yb + 0.6,
      yl0 = 0.032,
      yl1 = 0.53,
      xs = w >= 1.5 ? [-hw + 0.1, 0, hw - 0.1] : [-hw + 0.1, hw - 0.1];
    const latten = (y0, n, z) => {
      for (let i = 0; i < n; i++)
        K.box(m, -hw, hw, y0 + i * 0.102, y0 + i * 0.102 + 0.09, z - 0.028, z, { r: 0.007, g: 'x' });
    };
    latten(yb, 6, zu);
    latten(yl0, 5, zl);
    for (const x of xs) {
      // bearers under the slats, posts under their front ends, posts at the wall
      K.box(m, x - 0.0225, x + 0.0225, yb + 0.045, yu1 - 0.036, zu - 0.098, zu - 0.028, { g: 'y' });
      K.box(m, x - 0.0225, x + 0.0225, yl0 + 0.02, yl1 - 0.036, zl - 0.098, zl - 0.028, { g: 'y' });
      K.box(m, x - 0.0225, x + 0.0225, yu1 - 0.106, yu1 - 0.036, 0, zu - 0.098, { g: 'z' });
      K.box(m, x - 0.0225, x + 0.0225, yl1 - 0.106, yl1 - 0.036, 0, zl - 0.098, { g: 'z' });
      K.box(m, x - 0.0225, x + 0.0225, yb, yb + 0.045, 0, zu - 0.168, { g: 'z' });
      // battens of the backrest
      K.box(m, x - 0.015, x + 0.015, yb, yb + 0.02, zu + 0.12, zu + 0.47, { g: 'z' });
    }
    // the ledger on the wall, the aprons under the front edges, the riser between the benches, the backrest
    K.box(m, -hw, hw, yb, yb + 0.045, zu - 0.168, zu - 0.098, { g: 'x' });
    K.box(m, -hw, hw, yu1 - 0.036, yu1 - 0.008, zu - 0.118, zu - 0.028, { r: 0.004, g: 'x' });
    K.box(m, -hw, hw, yl1 - 0.036, yl1 - 0.008, zl - 0.118, zl - 0.028, { r: 0.004, g: 'x' });
    for (const z of [zl + 0.07, zl + 0.172, zl + 0.274])
      K.box(m, -hw, hw, yu1 - 0.036, yu1 - 0.014, z, z + 0.09, { r: 0.005, g: 'x' });
    for (const z of [zu + 0.16, zu + 0.34]) K.box(m, -hw, hw, yb + 0.02, yb + 0.042, z, z + 0.09, { r: 0.006, g: 'x' });
    // the head rest: two cheeks with a curved top, five slats across
    const x0 = hw - 0.46,
      x1 = hw - 0.06,
      kurve = x =>
        x < x0 + 0.12
          ? zu + 0.012 + ((x - x0) / 0.12) * 0.04
          : zu + 0.052 + ((x - x0 - 0.12) / (x1 - x0 - 0.12)) * 0.07,
      neig = x => (x < x0 + 0.12 ? Math.atan2(0.04, 0.12) : Math.atan2(0.07, x1 - x0 - 0.12));
    for (const y of [-0.47, -0.13])
      K.prisma(m, 'y', y, y + 0.02, [
        [x0, zu],
        [x1, zu],
        [x1, kurve(x1) - 0.004],
        [x0 + 0.12, kurve(x0 + 0.12) - 0.004],
        [x0, kurve(x0) - 0.004],
      ]);
    for (let i = 0; i < 5; i++) {
      const x = x0 + 0.045 + i * 0.078,
        a = neig(x),
        z = kurve(x) + 0.004;
      K.stab(m, [x, -0.48, z], [x, -0.1, z], 0.062, 0.014, { u: [-Math.sin(a), 0, Math.cos(a)], r: 0.004 });
    }
  };
  // a wood-fired sauna stove on a stone slab: steel body on legs, a door with a window, an ash drawer, the basket of stones on top
  // (rocks, heaped), the flue, and a wooden guard rail round the three open sides
  BAU.saunaofen = K => {
    const S = 'schwarzstahl',
      yo = -0.05,
      R = zufall(77);
    K.box('steinplatte', -0.36, 0.36, -0.43, 0.43, 0, 0.03, { r: 0.004 });
    for (const sx of [-0.15, 0.15])
      for (const sy of [-0.19, 0.19]) K.box(S, sx - 0.02, sx + 0.02, yo + sy - 0.02, yo + sy + 0.02, 0.03, 0.15);
    K.box(S, -0.2, 0.2, yo - 0.24, yo + 0.24, 0.14, 0.72, { r: 0.016 });
    // the basket: a rim round the top, bars round the stones
    K.box(S, -0.215, 0.215, yo - 0.255, yo + 0.255, 0.715, 0.735, { r: 0.004 });
    for (const [x, y] of [
      [-0.207, -0.247],
      [0.207, -0.247],
      [-0.207, 0.247],
      [0.207, 0.247],
      [0, 0.247],
      [0, -0.247],
      [-0.207, 0],
      [0.207, 0],
    ])
      K.box(S, x - 0.008, x + 0.008, yo + y - 0.008, yo + y + 0.008, 0.735, 0.9);
    for (const y of [-0.247, 0.247]) K.box(S, -0.215, 0.215, yo + y - 0.004, yo + y + 0.004, 0.872, 0.9);
    for (const x of [-0.207, 0.207]) K.box(S, x - 0.004, x + 0.004, yo - 0.247, yo + 0.247, 0.872, 0.9);
    // the stones: three layers, each stone its own shape and one of three greys
    const lagen = [
      [4, 5, 0.778, 0.052],
      [3, 4, 0.858, 0.05],
      [2, 3, 0.93, 0.046],
    ];
    let n = 0;
    for (const [nx, ny, z, r] of lagen)
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const x = (nx > 1 ? -0.5 + i / (nx - 1) : 0) * (0.3 - (0.778 - z) * -0.5) * (nx === 2 ? 0.55 : 1),
            y = (ny > 1 ? -0.5 + j / (ny - 1) : 0) * 0.38 * (ny === 3 ? 0.62 : 1);
          K.fels(
            'stein' + (1 + (n % 3)),
            [x + R.r(-0.018, 0.018), yo + y + R.r(-0.018, 0.018), z + R.r(-0.012, 0.012)],
            r * R.r(0.85, 1.15),
            11 + n * 7,
            {
              s: [R.r(0.95, 1.3), R.r(0.9, 1.2), R.r(0.62, 0.85)],
              kipp: [['z', R.r(0, 180), [x, yo + y, z]]],
            }
          );
          n++;
        }
    // the door: a frame, the window with the glow behind it, a bar across, hinges and a handle with a wooden grip; the ash drawer below
    const yf = yo + 0.24;
    K.box(S, -0.15, 0.15, yf, yf + 0.014, 0.33, 0.66, { r: 0.005 });
    K.box('glut', -0.1, 0.1, yf + 0.014, yf + 0.017, 0.42, 0.59, { gl: true });
    K.box(S, -0.105, 0.105, yf + 0.014, yf + 0.022, 0.5, 0.512);
    for (const z of [0.38, 0.6])
      K.rund('stahl', [-0.155, yf + 0.008, z - 0.025], [-0.155, yf + 0.008, z + 0.025], 0.008);
    K.rund('stahl', [0.12, yf + 0.014, 0.5], [0.12, yf + 0.06, 0.5], 0.006);
    K.rund('eiche', [0.12, yf + 0.06, 0.44], [0.12, yf + 0.06, 0.56], 0.013, { seg: 10 });
    K.box(S, -0.13, 0.13, yf, yf + 0.012, 0.19, 0.28, { r: 0.004 });
    K.rund('stahl', [0, yf + 0.012, 0.235], [0, yf + 0.04, 0.235], 0.011, { seg: 10 });
    for (const x of [-0.08, -0.04, 0.04, 0.08])
      K.box('kohle', x - 0.008, x + 0.008, yf + 0.012, yf + 0.0135, 0.205, 0.265);
    // the flue with its collar, 1.95 m high (the building's own pipe goes on from there)
    K.rund(S, [0, yo - 0.15, 0.72], [0, yo - 0.15, 1.95], 0.058, { seg: 16 });
    K.rund(S, [0, yo - 0.15, 0.72], [0, yo - 0.15, 0.775], 0.066, { seg: 16 });
    K.rund(S, [0, yo - 0.15, 1.3], [0, yo - 0.15, 1.325], 0.062, { seg: 16 });
    // the guard rail: posts with rounded tops, two rails on the front and on both sides
    const xr = 0.335,
      yr = 0.385,
      yw = -0.405;
    for (const x of [-xr, xr])
      for (const y of [yr, yw])
        K.box('hell', x - 0.0225, x + 0.0225, y - 0.0225, y + 0.0225, 0.03, 0.9, { r: 0.008, g: 'z' });
    for (const z of [0.42, 0.8]) {
      K.box('hell', -xr - 0.0225, xr + 0.0225, yr + 0.0225, yr + 0.0445, z, z + 0.07, { r: 0.006, g: 'x' });
      for (const x of [-xr, xr])
        K.box(
          'hell',
          x + (x > 0 ? 0.0225 : -0.0445),
          x + (x > 0 ? 0.0445 : -0.0225),
          yw - 0.0225,
          yr + 0.0225,
          z,
          z + 0.07,
          { r: 0.006, g: 'y' }
        );
    }
  };
  // the sauna bucket of light staves with two copper hoops and a rope handle, water in it, and the ladle leaning on its rim
  BAU.saunakuebel = K => {
    const rz = z => 0.105 + (0.021 * z) / 0.215;
    K.dreh(
      'hell',
      [0, 0, 0],
      [
        [0, 0],
        [0.105, 0],
        [0.126, 0.215],
        [0.114, 0.215],
        [0.097, 0.02],
        [0, 0.02],
      ],
      { seg: 16 }
    );
    for (const z of [0.045, 0.165])
      K.dreh(
        'kupfer',
        [0, 0, 0],
        [
          [rz(z - 0.009) - 0.001, z - 0.009],
          [rz(z - 0.009) + 0.003, z - 0.009],
          [rz(z + 0.009) + 0.003, z + 0.009],
          [rz(z + 0.009) - 0.001, z + 0.009],
        ],
        { seg: 24 }
      );
    K.scheibe('wasser', [0, 0, 0.155], 0.109, 'z', { seg: 16 });
    for (const s of [-1, 1])
      K.box('hell', s * 0.127 - 0.009, s * 0.127 + 0.009, -0.024, 0.024, 0.17, 0.275, { r: 0.005, g: 'z' });
    K.rohr(
      'seil',
      [
        [-0.127, 0, 0.25],
        [-0.105, 0, 0.33],
        [0, 0, 0.372],
        [0.105, 0, 0.33],
        [0.127, 0, 0.25],
      ],
      0.006
    );
    // the ladle: a turned handle with a hole knob, the copper cup in the water
    const a = [0.02, 0.012, 0.085],
      b = [0.2, 0.128, 0.4];
    K.rund('hell', a, b, 0.008, { w2: 0.011, seg: 8 });
    K.kugel('hell', b, 0.013, { seg: [8, 6] });
    K.dreh(
      'kupfer',
      [a[0] - 0.02, a[1] - 0.012, a[2] - 0.03],
      [
        [0, 0],
        [0.03, 0.006],
        [0.046, 0.024],
        [0.05, 0.046],
        [0.046, 0.046],
        [0.042, 0.026],
        [0.028, 0.011],
        [0, 0.006],
      ],
      { seg: 14, kipp: [['y', 24, [a[0] - 0.02, a[1] - 0.012, a[2]]]] }
    );
  };
  // the sand timer on the wall: a board, the glass in its turning frame, sand below and a little above, marks for 5, 10 and 15 minutes
  BAU.sanduhr = K => {
    const y = 0.008,
      z0 = 0.053;
    K.box('hell', -0.045, 0.045, -0.036, -0.022, 0, 0.3, { r: 0.006, g: 'z' });
    K.rund('messing', [0, -0.022, 0.15], [0, y - 0.02, 0.15], 0.006, { seg: 8 });
    for (const z of [0.045, 0.247]) K.rund('hell', [0, y, z], [0, y, z + 0.008], 0.029, { seg: 16 });
    for (const a of [90, 210, 330]) {
      const x = 0.024 * Math.cos((a * Math.PI) / 180),
        dy = 0.024 * Math.sin((a * Math.PI) / 180);
      K.rund('messing', [x, y + dy, 0.053], [x, y + dy, 0.247], 0.0025, { seg: 5 });
    }
    K.dreh(
      'glas',
      [0, y, z0],
      [
        [0, 0],
        [0.018, 0],
        [0.023, 0.02],
        [0.021, 0.06],
        [0.004, 0.092],
        [0.004, 0.102],
        [0.021, 0.134],
        [0.023, 0.174],
        [0.018, 0.194],
        [0, 0.194],
      ],
      { seg: 14 }
    );
    K.dreh(
      'sand',
      [0, y, z0],
      [
        [0, 0.003],
        [0.0165, 0.003],
        [0.0205, 0.02],
        [0.018, 0.04],
        [0, 0.06],
      ],
      { seg: 12 }
    );
    K.dreh(
      'sand',
      [0, y, z0],
      [
        [0.003, 0.104],
        [0.015, 0.13],
        [0, 0.127],
      ],
      { seg: 12 }
    );
    K.rund('sand', [0, y, z0 + 0.058], [0, y, z0 + 0.105], 0.0009, { seg: 4 });
    for (const z of [0.09, 0.15, 0.21]) K.box('messing', 0.028, 0.04, -0.022, -0.0205, z, z + 0.003);
  };
  // thermometer and hygrometer on one board: two dials in brass rings
  BAU.klimamesser = K => {
    K.box('hell', -0.06, 0.06, -0.014, 0.002, 0, 0.27, { r: 0.01, g: 'z' });
    for (const [z, m] of [
      [0.19, 'zifferblatt'],
      [0.08, 'hygro'],
    ]) {
      K.scheibe(m, [0, 0.0045, z], 0.043, 'y', { seg: 28 });
      K.ring('messing', [0, 0.004, z], 0.045, 0.004, 'y', { seg: 28 });
    }
  };
  // a peg rail with two towels: each hangs over its peg, gathered there and falling in soft folds
  BAU.handtuch = K => {
    K.box('hell', -0.25, 0.25, -0.045, -0.027, 0.62, 0.69, { r: 0.006, g: 'x' });
    for (const x of [-0.17, 0, 0.17]) {
      K.rund('hell', [x, -0.027, 0.652], [x, 0.04, 0.664], 0.011, { seg: 8 });
      K.kugel('hell', [x, 0.04, 0.664], 0.014, { seg: [8, 6] });
    }
    const tuch = (m, xc, W, zb, zf) =>
      K.tuch(
        m,
        9,
        15,
        (u, v) => {
          // v runs up the back, over the peg and down the front
          let y, z, k;
          if (v < 0.36) {
            const t = v / 0.36;
            y = -0.016;
            z = zb + (0.666 - zb) * t;
            k = 1 - t;
          } else if (v < 0.46) {
            const t = ((v - 0.36) / 0.1) * Math.PI;
            y = 0.008 - 0.024 * Math.cos(t);
            z = 0.666 + 0.022 * Math.sin(t);
            k = 0;
          } else {
            const t = (v - 0.46) / 0.54;
            y = 0.032 + 0.012 * t;
            z = 0.666 - (0.666 - zf) * t;
            k = t;
          }
          const f = Math.sin(u * Math.PI * 3) * 0.007 * Math.min(1, k * 2.5);
          return [xc + (u - 0.5) * W * (0.5 + 0.5 * Math.min(1, k * 1.8)), y + f, z];
        },
        { uv: [W, 1.3] }
      );
    tuch('frottee', -0.17, 0.27, 0.26, 0);
    tuch('stoffrot', 0.17, 0.22, 0.38, 0.2);
  };
  // the sauna lamp: a bulb behind a half-round shade of wooden slats
  BAU.saunalampe = K => {
    const halb = (r, n) => {
      const o = [];
      for (let i = 0; i <= n; i++) o.push([r * Math.cos((i / n) * Math.PI), -0.048 + r * Math.sin((i / n) * Math.PI)]);
      return o;
    };
    K.box('hell', -0.1, 0.1, -0.06, -0.048, 0, 0.28, { r: 0.004, g: 'z' });
    K.platte('hell', halb(0.1, 12), 0, 0.012);
    K.platte('hell', halb(0.1, 12), 0.268, 0.28);
    for (let i = 0; i < 9; i++) {
      const a = ((i + 0.5) / 9) * Math.PI,
        x = 0.093 * Math.cos(a),
        y = -0.048 + 0.093 * Math.sin(a);
      K.stab('hell', [x, y, 0.012], [x, y, 0.268], 0.02, 0.006, { u: [Math.cos(a), Math.sin(a), 0], r: 0.002 });
    }
    K.rund('porzellan', [0, -0.048, 0.14], [0, -0.02, 0.14], 0.02, { seg: 10 });
    K.kugel('gluehbirne', [0, 0.004, 0.14], 0.03, { s: [1, 1.2, 1], gl: true, seg: [12, 8] });
  };
  // ---------------------------------------------------------------- arbour: light, stove, kitchen ----------------------------------------------------------------
  // a string of lights: the cord in two swags between three hooks, sixteen bulbs in their sockets (it hangs: the top is the hooks)
  BAU.lichterkette = K => {
    const zt = 0.33,
      zc = x => {
        const t = ((((x + 2) % 2) + 2) % 2) / 2;
        return zt - 0.014 - 0.2 * 4 * t * (1 - t);
      };
    const pts = [];
    for (let i = 0; i <= 32; i++) pts.push([-2 + i * 0.125, 0, zc(-2 + i * 0.125)]);
    K.rohr('kordel', pts, 0.0035, { seg: 96, rad: 5 });
    for (const x of [-2, 0, 2]) {
      K.ring('stahl', [x > 1 ? 1.99 : x < -1 ? -1.99 : 0, 0, zt - 0.012], 0.01, 0.002, 'x', { seg: 10, rad: 4 });
      K.rund(
        'stahl',
        [x > 1 ? 1.99 : x < -1 ? -1.99 : 0, 0, zt - 0.004],
        [x > 1 ? 1.99 : x < -1 ? -1.99 : 0, 0, zt],
        0.004,
        { seg: 5 }
      );
    }
    for (let i = 0; i < 16; i++) {
      const x = -1.875 + i * 0.25,
        z = zc(x);
      K.rund('kunststoff', [x, 0, z - 0.042], [x, 0, z - 0.002], 0.011, { w2: 0.008, seg: 8 });
      K.kugel('gluehbirne', [x, 0, z - 0.066], 0.024, { s: [1, 1, 1.18], gl: true, seg: [10, 7] });
    }
  };
  // a small cast-iron wood stove on three legs: a round body with rings, the door with its window, the ash door, a lid on the cooking
  // plate and the flue; a round sheet of steel under it
  BAU.holzofen = K => {
    const G = 'gusseisen';
    K.dreh(
      'stahl',
      [0, 0, 0],
      [
        [0, 0.004],
        [0.33, 0.004],
        [0.33, 0],
        [0, 0],
      ],
      { seg: 28 }
    );
    K.scheibe('stahl', [0, 0, 0.0042], 0.33, 'z', { seg: 28 });
    for (const a of [90, 210, 330]) {
      const c = Math.cos((a * Math.PI) / 180),
        sn = Math.sin((a * Math.PI) / 180);
      K.rohr(
        G,
        [
          [0.11 * c, 0.11 * sn, 0.24],
          [0.17 * c, 0.17 * sn, 0.17],
          [0.19 * c, 0.19 * sn, 0.07],
          [0.225 * c, 0.225 * sn, 0.012],
        ],
        0.015,
        { seg: 10 }
      );
      K.kugel(G, [0.228 * c, 0.228 * sn, 0.014], 0.02, { s: [1.2, 1.2, 0.6], seg: [8, 5] });
    }
    K.dreh(
      G,
      [0, 0, 0],
      [
        [0, 0.21],
        [0.14, 0.21],
        [0.162, 0.225],
        [0.165, 0.25],
        [0.15, 0.262],
        [0.156, 0.3],
        [0.168, 0.45],
        [0.158, 0.6],
        [0.15, 0.652],
        [0.166, 0.664],
        [0.169, 0.69],
        [0.152, 0.704],
        [0.06, 0.706],
        [0.06, 0.712],
        [0, 0.712],
      ],
      { seg: 28 }
    );
    // the lid of the cooking hole with its knob
    K.dreh(
      G,
      [0, 0.02, 0],
      [
        [0, 0.72],
        [0.075, 0.72],
        [0.08, 0.712],
        [0.08, 0.706],
      ],
      { seg: 18 }
    );
    K.dreh(
      'messing',
      [0, 0.02, 0],
      [
        [0, 0.742],
        [0.012, 0.74],
        [0.014, 0.732],
        [0.006, 0.724],
        [0.006, 0.72],
      ],
      { seg: 10 }
    );
    // the door and the ash door on the front
    K.box(G, -0.08, 0.08, 0.145, 0.182, 0.39, 0.6, { r: 0.008, weich: true });
    K.box('glut', -0.052, 0.052, 0.182, 0.185, 0.43, 0.56, { gl: true });
    for (const x of [-0.026, 0, 0.026]) K.box(G, x - 0.004, x + 0.004, 0.182, 0.19, 0.43, 0.56);
    K.rund('messing', [0.062, 0.182, 0.5], [0.062, 0.215, 0.5], 0.006, { seg: 6 });
    K.kugel('messing', [0.062, 0.218, 0.5], 0.012, { seg: [8, 6] });
    for (const z of [0.42, 0.57]) K.rund(G, [-0.084, 0.165, z - 0.018], [-0.084, 0.165, z + 0.018], 0.008, { seg: 6 });
    K.box(G, -0.062, 0.062, 0.148, 0.176, 0.275, 0.345, { r: 0.006, weich: true });
    K.rund(G, [0, 0.176, 0.31], [0, 0.186, 0.31], 0.024, { seg: 12 });
    K.kugel('messing', [0, 0.19, 0.31], 0.008, { seg: [6, 5] });
    // the flue from the back of the top, with a damper
    K.rund(G, [0, -0.085, 0.7], [0, -0.085, 1.9], 0.05, { seg: 16 });
    K.rund(G, [0, -0.085, 0.7], [0, -0.085, 0.76], 0.058, { seg: 16 });
    K.rund('messing', [0.05, -0.085, 1.05], [0.085, -0.085, 1.05], 0.004, { seg: 5 });
    K.kugel('messing', [0.088, -0.085, 1.05], 0.01, { seg: [6, 5] });
  };
  // one enamel mug: white with a blue rim, hollow, with its handle
  function becher1(K, x, y, grad, voll, z = 0) {
    K.dreh(
      'emaille',
      [x, y, z],
      [
        [0, 0],
        [0.035, 0],
        [0.037, 0.003],
        [0.0405, 0.086],
        [0.0375, 0.086],
        [0.034, 0.005],
        [0, 0.005],
      ],
      { seg: 16 }
    );
    K.ring('emailleblau', [x, y, z + 0.086], 0.039, 0.0022, 'z', { seg: 20, rad: 5 });
    K.ring('emaille', [x + 0.044, y, z + 0.046], 0.021, 0.0045, 'y', {
      a0: -105,
      bogen: 210,
      seg: 12,
      rad: 6,
      kipp: [['z', grad, [x, y, 0]]],
    });
    if (voll) K.scheibe('kaffee', [x, y, z + 0.072], 0.0365, 'z', { seg: 14 });
  }
  BAU.becher = K => {
    becher1(K, -0.07, 0, 205, true);
    becher1(K, 0.07, 0.012, -35, false);
  };
  // a crate of larch slats full of split logs for the stove
  BAU.holzkiste = K => {
    const m = 'laerche',
      R = zufall(31);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        K.box(m, sx * 0.25 - 0.02, sx * 0.25 + 0.02, sy * 0.17 - 0.02, sy * 0.17 + 0.02, 0, 0.3, { r: 0.004, g: 'z' });
    for (const z of [0.03, 0.125, 0.22]) {
      for (const sy of [-1, 1])
        K.box(m, -0.27, 0.27, sy * 0.19 - 0.008, sy * 0.19 + 0.008, z, z + 0.07, { r: 0.003, g: 'x' });
      for (const sx of [-1, 1])
        K.box(m, sx * 0.27 - 0.008, sx * 0.27 + 0.008, -0.182, 0.182, z, z + 0.07, { r: 0.003, g: 'y' });
    }
    for (let i = 0; i < 4; i++)
      K.box(m, -0.262, 0.262, -0.17 + i * 0.09, -0.17 + i * 0.09 + 0.07, 0.03, 0.045, { g: 'x' });
    // the logs: rows across, each a little different, the top row heaped above the rim
    const reihen = [
      [0.1, [-0.115, -0.005, 0.105]],
      [0.2, [-0.06, 0.055]],
      [0.2, [-0.165, 0.16]],
      [0.295, [-0.11, 0, 0.11]],
      [0.385, [-0.05, 0.062]],
    ];
    for (const [z, ys] of reihen)
      for (const y of ys) {
        const r = R.r(0.043, 0.056),
          x0 = R.r(-0.255, -0.235),
          x1 = R.r(0.225, 0.255),
          dz = R.r(-0.008, 0.008),
          dy = R.r(-0.01, 0.01);
        K.rund('rinde', [x0, y, z], [x1, y + dy, z + dz], r, { seg: 9 });
        K.scheibe('hirn', [x0 - 0.0012, y, z], r * 0.97, 'x', { seg: 9, kipp: [['z', 180, [x0 - 0.0012, y, z]]] });
        K.scheibe('hirn', [x1 + 0.0012, y + dy, z + dz], r * 0.97, 'x', { seg: 9 });
      }
  };
  // ---------------------------------------------------------------- shed ----------------------------------------------------------------
  // a garden rake standing upright (the data leans it against the wall): ash handle, socket, the bar with twelve bent tines
  BAU.rechen = K => {
    K.rund('esche', [0, 0, 0], [0, 0, 1.5], 0.0145, { w2: 0.0125, seg: 8 });
    K.rund('stahl', [0, 0, 1.4], [0, 0, 1.5], 0.0165, { w2: 0.011, seg: 8 });
    K.rohr(
      'stahl',
      [
        [0, 0, 1.5],
        [0, 0.012, 1.535],
        [0, 0.03, 1.55],
      ],
      0.006,
      { seg: 6 }
    );
    K.box('stahl', -0.18, 0.18, 0.024, 0.036, 1.538, 1.558);
    for (let i = 0; i < 12; i++) {
      const x = -0.165 + i * 0.03;
      K.rohr(
        'stahl',
        [
          [x, 0.03, 1.548],
          [x, 0.062, 1.54],
          [x, 0.082, 1.512],
          [x, 0.088, 1.478],
        ],
        0.0028,
        { seg: 5, rad: 4 }
      );
    }
  };
  // a hoe: handle, swan neck, blade
  BAU.hacke = K => {
    K.rund('esche', [0, 0, 0], [0, 0, 1.35], 0.0145, { w2: 0.0125, seg: 8 });
    K.rund('stahl', [0, 0, 1.26], [0, 0, 1.35], 0.016, { w2: 0.011, seg: 8 });
    K.rohr(
      'stahl',
      [
        [0, 0, 1.35],
        [0, 0.008, 1.4],
        [0, 0.045, 1.425],
        [0, 0.085, 1.405],
        [0, 0.092, 1.385],
      ],
      0.006,
      { seg: 10 }
    );
    K.box('stahl', -0.08, 0.08, 0.0905, 0.0935, 1.285, 1.39, { kipp: [['x', -16, [0, 0.092, 1.39]]] });
  };
  // a wheelbarrow, the wheel to the front: tub of sheet steel with a rolled rim, tube frame with grips and legs, the wheel with its tyre
  BAU.schubkarre = K => {
    const yw = 0.5,
      zw = 0.19,
      L = 'gruenlack';
    K.ring('gummi', [0, yw, zw], 0.145, 0.045, 'x', { seg: 24, rad: 8 });
    K.dreh(
      'zink',
      [-0.032, yw, zw],
      [
        [0, 0],
        [0.1, 0],
        [0.108, 0.01],
        [0.108, 0.054],
        [0.1, 0.064],
        [0, 0.064],
      ],
      { seg: 18, ax: 'x' }
    );
    K.rund('stahl', [-0.085, yw, zw], [0.085, yw, zw], 0.009, { seg: 6 });
    for (const s of [-1, 1]) {
      K.rohr(
        L,
        [
          [s * 0.29, -0.8, 0.6],
          [s * 0.285, -0.48, 0.52],
          [s * 0.25, -0.1, 0.37],
          [s * 0.17, 0.26, 0.27],
          [s * 0.085, yw, zw],
        ],
        0.014,
        { seg: 20 }
      );
      K.rund('gummi', [s * 0.2905, -0.83, 0.607], [s * 0.288, -0.7, 0.575], 0.0185, { seg: 8 });
      K.rohr(
        L,
        [
          [s * 0.278, -0.4, 0.5],
          [s * 0.272, -0.34, 0.03],
          [s * 0.265, -0.3, 0.012],
          [s * 0.262, -0.16, 0.012],
          [s * 0.258, -0.12, 0.03],
          [s * 0.25, -0.06, 0.35],
        ],
        0.012,
        { seg: 20 }
      );
      // the stay from the frame to the nose of the tub
      K.rund(L, [s * 0.12, 0.38, 0.235], [s * 0.2, 0.3, 0.47], 0.008, { seg: 6 });
    }
    K.rund(L, [-0.268, -0.23, 0.012], [0.268, -0.23, 0.012], 0.01, { seg: 6 });
    K.rund(L, [-0.27, -0.3, 0.44], [0.27, -0.3, 0.44], 0.01, { seg: 6 });
    // the tub: bottom and four sides of one sheet, seen from both sides
    const o = [
        [-0.31, -0.44, 0.62],
        [0.31, -0.44, 0.62],
        [0.27, 0.42, 0.6],
        [-0.27, 0.42, 0.6],
      ],
      u = [
        [-0.2, -0.33, 0.39],
        [0.2, -0.33, 0.39],
        [0.17, 0.2, 0.36],
        [-0.17, 0.2, 0.36],
      ],
      v = [].concat(...o, ...u),
      i = [4, 5, 6, 4, 6, 7];
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      i.push(k, n, 4 + n, k, 4 + n, 4 + k);
    }
    K.netz('zinkblech', v, i);
    K.rohr('zink', o, 0.009, { zu: true, straff: true, seg: 16 });
  };
  // a galvanised bucket: hollow, with a rolled rim, two beads, the ears and the wire handle with a wooden grip resting on the rim
  BAU.zinkeimer = K => {
    const rz = z => 0.1 + (0.042 * z) / 0.27;
    K.dreh(
      'zink',
      [0, 0, 0],
      [
        [0, 0.012],
        [0.094, 0.012],
        [0.096, 0],
        [0.1, 0],
        [0.142, 0.27],
        [0.147, 0.274],
        [0.142, 0.279],
        [0.137, 0.272],
        [0.098, 0.017],
        [0, 0.017],
      ],
      { seg: 24 }
    );
    for (const z of [0.085, 0.19]) K.ring('zink', [0, 0, z], rz(z) - 0.0005, 0.003, 'z', { seg: 24, rad: 5 });
    const kipp = [['x', -80, [0, 0, 0.25]]];
    for (const s of [-1, 1]) K.box('zink', s * 0.148 - 0.006, s * 0.148 + 0.006, -0.014, 0.014, 0.228, 0.268);
    K.ring('stahl', [0, 0, 0.25], 0.15, 0.0028, 'y', { bogen: 180, seg: 20, rad: 5, kipp });
    K.rund('esche', [-0.045, 0, 0.4], [0.045, 0, 0.4], 0.011, { seg: 8, kipp });
  };
  // a terracotta pot standing at (x, y, z): rim radius r, height h, hollow; with soil unless leer; returns the height of the soil
  function topf(K, x, y, z, r, h, o = {}) {
    K.dreh(
      o.m || 'ton',
      [x, y, z],
      [
        [0, 0],
        [r * 0.66, 0],
        [r * 0.7, h * 0.03],
        [r * 0.9, h * 0.8],
        [r, h * 0.82],
        [r, h],
        [r * 0.9, h],
        [r * 0.83, h * 0.84],
        [r * 0.64, h * 0.1],
        [0, h * 0.1],
      ],
      Object.assign({ seg: o.seg || 12 }, o.kipp ? { kipp: o.kipp } : {})
    );
    if (!o.leer) K.scheibe('erde', [x, y, z + h * 0.86], r * 0.85, 'z', { seg: o.seg || 12 });
    return z + h * 0.86;
  }
  // a preserving jar: glass, what is in it, a lid on a red rubber ring
  function einmachglas(K, x, y, z, r, h, inhalt) {
    K.rund(inhalt, [x, y, z + 0.004], [x, y, z + h * 0.74], r * 0.9, { seg: 10 });
    K.rund('glas', [x, y, z], [x, y, z + h * 0.86], r, { seg: 12 });
    K.ring('rotlack', [x, y, z + h * 0.865], r * 0.99, 0.003, 'z', { seg: 10, rad: 3 });
    K.rund('zink', [x, y, z + h * 0.87], [x, y, z + h], r * 1.03, { seg: 12 });
  }
  // shelves with things: a larch rack of five boards – preserves, enamel ware, books and twine, pots and seeds, apples and a sack
  BAU.regalvorrat = K => {
    const m = 'laerche',
      hw = 0.45,
      hd = 0.16,
      R = zufall(5),
      bz = [0.1, 0.5, 0.9, 1.3, 1.68],
      b = i => bz[i] + 0.022;
    for (const s of [-1, 1])
      K.box(m, s > 0 ? hw - 0.022 : -hw, s > 0 ? hw : -hw + 0.022, -hd, hd, 0, 1.8, { r: 0.004, g: 'z' });
    for (const z of bz) K.box(m, -hw + 0.022, hw - 0.022, -hd + 0.012, hd, z, z + 0.022, { r: 0.003, g: 'x' });
    for (const z of [0.28, 1.08, 1.5]) K.box(m, -hw + 0.022, hw - 0.022, -hd, -hd + 0.012, z, z + 0.07, { g: 'x' });
    // top: six jars
    const inh = ['kirsche', 'birne', 'bohne', 'kirsche', 'apfelgruen', 'birne'];
    for (let i = 0; i < 6; i++)
      einmachglas(K, -0.335 + i * 0.134, R.r(-0.03, 0.05), b(4), R.r(0.046, 0.052), R.r(0.13, 0.15), inh[i]);
    // fourth board: three bowls in each other, two mugs, a tin
    for (let i = 0; i < 3; i++)
      K.dreh(
        i === 1 ? 'emailleblau' : 'emaille',
        [-0.29, 0.02, b(3) + i * 0.016],
        [
          [0, 0],
          [0.05, 0],
          [0.088, 0.046],
          [0.094, 0.05],
          [0.09, 0.052],
          [0.05, 0.006],
          [0, 0.006],
        ],
        { seg: 16 }
      );
    becher1(K, -0.08, 0.04, 20, false, b(3));
    becher1(K, 0.03, -0.02, 160, false, b(3));
    K.box('gruenlack', 0.16, 0.36, -0.07, 0.08, b(3), b(3) + 0.12, { r: 0.008, weich: true });
    K.box('messing', 0.158, 0.362, -0.072, 0.082, b(3) + 0.086, b(3) + 0.092);
    // third board: books standing and lying, a ball of twine
    let x = -0.41;
    for (let i = 0; i < 9; i++) {
      const w = R.r(0.022, 0.042),
        h = R.r(0.17, 0.235);
      K.box('buch' + (1 + (i % 4)), x, x + w, -0.09, R.r(0.04, 0.07), b(2), b(2) + h, { r: 0.003 });
      x += w + 0.003;
    }
    K.box('buch3', x + 0.03, x + 0.2, -0.08, 0.06, b(2), b(2) + 0.034, { r: 0.003 });
    K.box('buch1', x + 0.045, x + 0.19, -0.07, 0.05, b(2) + 0.034, b(2) + 0.062, { r: 0.003 });
    K.kugel('seil', [0.36, 0.02, b(2) + 0.045], 0.045, { seg: [10, 7] });
    // second board: pots in each other, a big pot, a box of seed bags
    for (let i = 0; i < 3; i++) topf(K, -0.31, 0, b(1) + i * 0.04, 0.085, 0.15, { leer: true });
    for (let i = 0; i < 2; i++) topf(K, -0.12, 0.04, b(1) + i * 0.035, 0.065, 0.115, { leer: true, m: 'tondunkel' });
    topf(K, 0.09, -0.01, b(1), 0.105, 0.19);
    K.box('fichte', 0.24, 0.42, -0.09, 0.07, b(1), b(1) + 0.012, { g: 'x' });
    for (const [x0, x1, y0, y1] of [
      [0.24, 0.42, -0.09, -0.08],
      [0.24, 0.42, 0.06, 0.07],
      [0.24, 0.25, -0.08, 0.06],
      [0.41, 0.42, -0.08, 0.06],
    ])
      K.box('fichte', x0, x1, y0, y1, b(1) + 0.012, b(1) + 0.075);
    for (let i = 0; i < 7; i++)
      K.box(
        i % 3 ? 'papier' : 'stoffgruen',
        0.256 + i * 0.021,
        0.27 + i * 0.021,
        -0.07,
        0.05,
        b(1) + 0.012,
        b(1) + R.r(0.1, 0.125)
      );
    // bottom board: a crate of apples, a sack
    K.box('fichte', -0.4, 0.02, -0.11, 0.13, b(0), b(0) + 0.012, { g: 'x' });
    for (const y of [-0.11, 0.118])
      for (const z of [0.012, 0.075]) K.box('fichte', -0.4, 0.02, y, y + 0.012, b(0) + z, b(0) + z + 0.05, { g: 'x' });
    for (const x0 of [-0.4, 0.008])
      K.box('fichte', x0, x0 + 0.012, -0.098, 0.118, b(0) + 0.012, b(0) + 0.125, { g: 'y' });
    for (let i = 0; i < 12; i++) {
      const ax = -0.345 + (i % 4) * 0.105 + R.r(-0.01, 0.01),
        ay = -0.055 + Math.floor(i / 4) * 0.068 + R.r(-0.008, 0.008);
      K.kugel(i % 5 === 2 ? 'apfelgruen' : 'apfel', [ax, ay, b(0) + 0.05 + (i > 7 ? 0.035 : 0)], R.r(0.034, 0.04), {
        s: [1, 1, 0.9],
        seg: [8, 6],
      });
    }
    K.box('stoffhell', 0.1, 0.38, -0.1, 0.12, b(0), b(0) + 0.27, { r: 0.07, weich: true });
    K.kugel('stoffhell', [0.24, 0.01, b(0) + 0.3], 0.045, { s: [1.2, 1.2, 0.8], seg: [8, 6] });
    K.ring('seil', [0.24, 0.01, b(0) + 0.275], 0.034, 0.005, 'z', { seg: 10, rad: 4 });
  };
  // the potting table: worktop of boards with cheeks at the sides and a back board, a shelf on the long rear legs, slats below; on it
  // a zinc tray with soil, pots, a trowel; below a sack of soil and big pots
  BAU.pflanztisch = K => {
    const m = 'laerche',
      hw = 0.6;
    for (const s of [-1, 1]) {
      const x = s * (hw - 0.0225);
      K.box(m, x - 0.0225, x + 0.0225, 0.255, 0.3, 0, 0.86, { r: 0.004, g: 'z' });
      K.box(m, x - 0.0225, x + 0.0225, -0.3, -0.255, 0, 1.3, { r: 0.004, g: 'z' });
      K.box(m, x - 0.011, x + 0.011, -0.255, 0.255, 0.77, 0.86, { g: 'y' });
      K.box(m, x - 0.011, x + 0.011, -0.255, 0.255, 0.16, 0.23, { g: 'y' });
      K.prisma(m, 'x', s > 0 ? hw - 0.02 : -hw, s > 0 ? hw : -hw + 0.02, [
        [-0.255, 0.882],
        [0.16, 0.882],
        [0.16, 0.91],
        [-0.12, 1.06],
        [-0.255, 1.06],
      ]);
    }
    for (const y of [0.268, -0.29]) K.box(m, -hw + 0.045, hw - 0.045, y, y + 0.022, 0.77, 0.86, { g: 'x' });
    for (let i = 0; i < 5; i++)
      K.box(m, -hw, hw, -0.255 + i * 0.112, -0.255 + i * 0.112 + 0.107, 0.86, 0.882, { r: 0.004, g: 'x' });
    K.box(m, -hw + 0.045, hw - 0.045, -0.3, -0.28, 0.882, 1.06, { r: 0.004, g: 'x' });
    K.box(m, -hw, hw, -0.3, -0.15, 1.3, 1.322, { r: 0.004, g: 'x' });
    K.box(m, -hw, hw, -0.3, -0.288, 1.322, 1.38, { g: 'x' });
    for (let i = 0; i < 4; i++)
      K.box(m, -hw + 0.0115, hw - 0.0115, -0.25 + i * 0.132, -0.25 + i * 0.132 + 0.1, 0.23, 0.25, { r: 0.004, g: 'x' });
    // on the top: the tray with a heap of soil
    K.box('zink', -0.52, -0.1, -0.22, 0.16, 0.882, 0.886);
    for (const [x0, x1, y0, y1] of [
      [-0.52, -0.1, -0.22, -0.216],
      [-0.52, -0.1, 0.156, 0.16],
      [-0.52, -0.516, -0.216, 0.156],
      [-0.104, -0.1, -0.216, 0.156],
    ])
      K.box('zink', x0, x1, y0, y1, 0.886, 0.92);
    K.kugel('erde', [-0.35, -0.04, 0.89], 0.12, { s: [1.25, 1, 0.42], seg: [12, 6] });
    // pots: one with a seedling, an empty one, three small ones upside down in each other; the trowel; twine and pots on the shelf
    const zs = topf(K, 0.08, -0.1, 0.882, 0.07, 0.12);
    K.rund('stiel', [0.08, -0.1, zs], [0.082, -0.098, zs + 0.06], 0.002, { seg: 4 });
    K.blatt('blatthell', 'oval', [
      [0.082, -0.098, zs + 0.06, 80, 25, 0.05, 0],
      [0.082, -0.098, zs + 0.06, 260, 25, 0.05, 0],
      [0.082, -0.098, zs + 0.045, 170, 15, 0.035, 0],
    ]);
    topf(K, 0.36, 0.02, 0.882, 0.058, 0.1, { leer: true });
    for (let i = 0; i < 3; i++)
      topf(K, 0.46, -0.12, 0.882 + i * 0.03, 0.05, 0.085, {
        leer: true,
        m: 'tondunkel',
        kipp: [['x', 180, [0.46, -0.12, 0.882 + i * 0.03 + 0.0425]]],
      });
    K.rund('esche', [-0.02, 0.22, 0.897], [0.085, 0.19, 0.897], 0.014, { w2: 0.011, seg: 8 });
    K.rund('stahl', [0.085, 0.19, 0.897], [0.135, 0.176, 0.892], 0.005, { seg: 5 });
    K.dreh(
      'zinkblech',
      [0.202, 0.157, 0.897],
      [
        [0, -0.07],
        [0.022, -0.05],
        [0.03, 0.02],
        [0.026, 0.07],
        [0, 0.07],
      ],
      { seg: 8, ax: 'x', bogen: 180, s: [0.45, 1.3], kipp: [['z', -16, [0.202, 0.157, 0.897]]] }
    );
    K.kugel('seil', [0.44, -0.22, 1.322 + 0.04], 0.04, { seg: [10, 7] });
    topf(K, -0.4, -0.225, 1.322, 0.05, 0.085, { leer: true });
    topf(K, -0.28, -0.225, 1.322, 0.05, 0.085);
    for (let i = 0; i < 3; i++)
      K.box(
        i === 1 ? 'gruenlack' : 'fichte',
        -0.08 + i * 0.13,
        0.03 + i * 0.13,
        -0.27,
        -0.18,
        1.322,
        1.322 + 0.06 + i * 0.012,
        { r: 0.004 }
      );
    // below: a sack of soil, three big pots in each other
    K.box('kunststoff', -0.5, -0.02, -0.2, 0.14, 0.25, 0.4, { r: 0.06, weich: true });
    for (let i = 0; i < 3; i++) topf(K, 0.32, -0.04, 0.25 + i * 0.05, 0.12, 0.2, { leer: true });
  };
  // ---------------------------------------------------------------- plants ----------------------------------------------------------------
  // a spray of leaves along a twig from a to its tip b: n leaves alternately left and right, one at the tip
  function zweig(K, R, Bl, a, b, n, o) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      len = Math.hypot(d[0], d[1], d[2]) || 1e-6,
      yaw0 = (Math.atan2(d[0], d[1]) * 180) / Math.PI,
      el = (Math.asin(d[2] / len) * 180) / Math.PI;
    if (o.holz) K.rund(o.holz, a, b, o.rh || 0.004, { w2: (o.rh || 0.004) * 0.5, seg: 5 });
    const leg = (t, yaw, neig, size, roll) => {
      const m = o.m[Math.floor(R() * o.m.length)];
      (Bl[m] = Bl[m] || []).push([a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t, yaw, neig, size, roll]);
    };
    for (let i = 0; i < n; i++) {
      const t = 0.2 + (0.75 * (i + R())) / n,
        side = i % 2 ? 1 : -1;
      leg(
        t,
        yaw0 + side * R.r(35, 80),
        el * 0.5 + R.r(-22, 18) - (o.haeng || 0),
        R.r(o.gr[0], o.gr[1]) * (1.05 - 0.25 * t),
        side * R.r(5, 35)
      );
    }
    leg(1, yaw0 + R.r(-15, 15), el * 0.6 + R.r(-15, 10) - (o.haeng || 0), R.r(o.gr[0], o.gr[1]), R.r(-20, 20));
  }
  // a crown: twigs with leaves from inside to points spread over an oval shell (evenly, by the golden angle); returns the tips
  function krone(K, R, Bl, o) {
    const tips = [];
    for (let i = 0; i < o.n; i++) {
      const t = (i + 0.5) / o.n,
        zc = 1 - t * (o.unten ?? 1.7),
        rr = Math.sqrt(Math.max(0, 1 - zc * zc)),
        az = i * 2.39996 + R.r(-0.3, 0.3),
        dir = [rr * Math.cos(az), rr * Math.sin(az), zc],
        k = R.r(0.8, 1.0),
        b = [o.c[0] + dir[0] * o.r[0] * k, o.c[1] + dir[1] * o.r[1] * k, o.c[2] + dir[2] * o.r[2] * k],
        a = [b[0] - dir[0] * o.lang, b[1] - dir[1] * o.lang, b[2] - dir[2] * o.lang - o.lang * 0.2];
      zweig(K, R, Bl, a, b, o.je, o);
      tips.push(b);
    }
    return tips;
  }
  const blaetter = (K, Bl, f) => {
    for (const m of Object.keys(Bl)) K.blatt(m, f, Bl[m]);
  };
  // the tub of a tub plant: terracotta with a rolled rim and a band, on three feet; returns the height of the soil
  function kuebel(K, r, h) {
    K.dreh(
      'ton',
      [0, 0, 0.02],
      [
        [0, 0],
        [r * 0.7, 0],
        [r * 0.73, h * 0.03],
        [r * 0.86, h * 0.55],
        [r * 0.9, h * 0.57],
        [r * 0.9, h * 0.62],
        [r * 0.875, h * 0.64],
        [r * 0.95, h * 0.9],
        [r * 1.03, h * 0.92],
        [r * 1.05, h * 0.96],
        [r * 1.03, h],
        [r * 0.93, h],
        [r * 0.9, h * 0.9],
        [r * 0.68, h * 0.08],
        [0, h * 0.08],
      ],
      { seg: 24 }
    );
    for (const a of [30, 150, 270]) {
      const fx = r * 0.6 * Math.cos((a * Math.PI) / 180),
        fy = r * 0.6 * Math.sin((a * Math.PI) / 180);
      K.box('tondunkel', fx - 0.03, fx + 0.03, fy - 0.03, fy + 0.03, 0, 0.022);
    }
    K.scheibe('erde', [0, 0, 0.02 + h * 0.9], r * 0.9, 'z', { seg: 16 });
    return 0.02 + h * 0.9;
  }
  // a little tree in a tub: trunk, a few boughs, the crown of leaf sprays, fruit under some of the tips
  function baeumchen(K, seed, o) {
    const R = zufall(seed),
      Bl = {},
      zs = kuebel(K, o.kr || 0.2, o.kh || 0.36),
      top = [R.r(-0.03, 0.03), R.r(-0.03, 0.03), zs + o.stamm],
      cz = top[2] + o.r[2] * (o.sitz ?? 0.75),
      c = [top[0], top[1], cz],
      rs = o.rs || 0.018,
      na = o.aeste || 5;
    K.rohr(
      'holzzweig',
      [
        [0, 0, zs - 0.02],
        [top[0] * 0.3 + (o.krumm || 0), top[1] * 0.3, zs + o.stamm * 0.35],
        [top[0] * 0.7 - (o.krumm || 0) * 0.6, top[1] * 0.7, zs + o.stamm * 0.7],
        top,
        [top[0], top[1], cz - o.r[2] * 0.2],
      ],
      rs,
      { seg: 14, rad: 7 }
    );
    for (let i = 0; i < na; i++) {
      const a = (i / na) * 6.283 + R.r(-0.3, 0.3),
        e = R.r(0.25, 0.9);
      K.rund(
        'holzzweig',
        [top[0], top[1], top[2] - R.r(0, 0.06)],
        [c[0] + Math.cos(a) * o.r[0] * 0.6, c[1] + Math.sin(a) * o.r[1] * 0.6, c[2] - o.r[2] * 0.35 + e * o.r[2] * 0.8],
        rs * 0.55,
        { w2: 0.004, seg: 6 }
      );
    }
    const tips = krone(K, R, Bl, Object.assign({ c }, o));
    blaetter(K, Bl, o.f);
    if (o.frucht) {
      const F = o.frucht;
      for (let i = 0; i < F.n; i++) {
        const b = tips[Math.floor(tips.length * (0.45 + (0.5 * (i + 0.5)) / F.n))],
          k = 0.85;
        K.kugel(F.m[i % F.m.length], [c[0] + (b[0] - c[0]) * k, c[1] + (b[1] - c[1]) * k, b[2] - F.r * 1.6], F.r, {
          s: F.s,
          seg: F.seg || [10, 7],
        });
      }
    }
  }
  BAU.zitrone = K =>
    baeumchen(K, 21, {
      stamm: 0.5,
      r: [0.37, 0.37, 0.33],
      n: 32,
      je: 9,
      f: 'oval',
      m: ['blattdunkel', 'blattdunkel', 'blattdunkel', 'blatt'],
      gr: [0.07, 0.1],
      lang: 0.17,
      haeng: 8,
      frucht: { n: 8, m: ['zitrone', 'zitrone', 'zitrone', 'zitronegruen'], r: 0.027, s: [1, 1, 1.32] },
    });
  BAU.olive = K =>
    baeumchen(K, 22, {
      stamm: 0.58,
      rs: 0.026,
      krumm: 0.035,
      r: [0.36, 0.36, 0.36],
      n: 34,
      je: 13,
      f: 'lanze',
      m: ['blattgrau', 'blattgrau', 'blattdunkel'],
      gr: [0.065, 0.09],
      lang: 0.2,
      holz: 'holzzweig',
      rh: 0.003,
      frucht: { n: 12, m: ['olive'], r: 0.008, s: [1, 1, 1.4], seg: [6, 4] },
    });
  BAU.lorbeer = K =>
    baeumchen(K, 23, {
      stamm: 0.72,
      rs: 0.015,
      kr: 0.18,
      kh: 0.32,
      r: [0.25, 0.25, 0.25],
      sitz: 0.85,
      unten: 1.9,
      n: 46,
      je: 9,
      f: 'oval',
      m: ['blattdunkel'],
      gr: [0.06, 0.08],
      lang: 0.13,
    });
  // a fig: three stems from the tub, large lobed leaves on stalks, a few figs
  BAU.feige = K => {
    const R = zufall(24),
      zs = kuebel(K, 0.21, 0.36),
      L = [];
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * 6.283 + 0.5,
        h = [1.0, 0.82, 0.68][s],
        ex = Math.cos(a) * 0.28,
        ey = Math.sin(a) * 0.28,
        P = t => [ex * t * t + Math.cos(a) * 0.03, ey * t * t + Math.sin(a) * 0.03, zs - 0.02 + h * t];
      K.rohr('holzzweig', [P(0), P(0.33), P(0.66), P(1)], 0.013, { seg: 12, rad: 6 });
      for (let i = 0; i < 10; i++) {
        const t = 0.32 + (0.68 * (i + 0.4)) / 10,
          p = P(t),
          az = i * 137.5 + s * 40,
          c = Math.sin((az * Math.PI) / 180),
          d = Math.cos((az * Math.PI) / 180),
          st = R.r(0.06, 0.1),
          q = [p[0] + c * st, p[1] + d * st, p[2] + st * 0.5];
        K.rund('stiel', p, q, 0.003, { seg: 4 });
        L.push([q[0], q[1], q[2], az, R.r(-25, 12), R.r(0.15, 0.21) * (0.7 + 0.3 * t), R.r(-12, 12)]);
        if (i % 4 === 1)
          K.kugel('feige', [p[0] + c * 0.025, p[1] + d * 0.025, p[2] + 0.02], 0.017, { s: [1, 1, 1.35], seg: [8, 6] });
      }
    }
    K.blatt('blatt', 'feige', L);
  };
  // a tomato plant in a black pot: the stem up a spiral rod, feathered leaves, trusses of fruit – red below, green above –, flowers on top
  BAU.tomate = K => {
    const R = zufall(41),
      Bl = {},
      stem = z => [0.028 * Math.cos(z * 4.4 + 1), 0.028 * Math.sin(z * 4.4 + 1), z];
    K.dreh(
      'kunststoff',
      [0, 0, 0],
      [
        [0, 0],
        [0.115, 0],
        [0.118, 0.004],
        [0.15, 0.25],
        [0.157, 0.25],
        [0.157, 0.263],
        [0.146, 0.263],
        [0.143, 0.25],
        [0.112, 0.012],
        [0, 0.012],
      ],
      { seg: 18 }
    );
    K.scheibe('erde', [0, 0, 0.236], 0.143, 'z', { seg: 14 });
    const sp = [],
      st = [];
    for (let i = 0; i <= 44; i++)
      sp.push([0.017 * Math.cos(i * 0.9), 0.017 * Math.sin(i * 0.9), 0.1 + (i / 44) * 1.55]);
    K.rohr('zink', sp, 0.004, { seg: 88, rad: 5 });
    for (let i = 0; i <= 9; i++) st.push(stem(0.236 + (i / 9) * 1.27));
    K.rohr('stiel', st, 0.0075, { seg: 36, rad: 6 });
    for (let i = 0; i < 11; i++) {
      const z = 0.36 + i * 0.105,
        az = i * 137.5 + R.r(-15, 15),
        c = Math.sin((az * Math.PI) / 180),
        d = Math.cos((az * Math.PI) / 180),
        len = R.r(0.21, 0.3) * (i > 8 ? 0.6 : 1),
        a = stem(z),
        b = [a[0] + c * len, a[1] + d * len, z - 0.02 + R.r(-0.05, 0.03)];
      K.rohr('stiel', [a, [a[0] + c * len * 0.45, a[1] + d * len * 0.45, z + 0.045], b], 0.003, { seg: 6, rad: 4 });
      zweig(K, R, Bl, [a[0] + c * len * 0.3, a[1] + d * len * 0.3, z + 0.035], b, 6, {
        m: ['blatt', 'blatt', 'blattdunkel'],
        gr: [0.06, 0.095],
        haeng: 18,
      });
    }
    blaetter(K, Bl, 'oval');
    const farben = [['tomate'], ['tomate', 'tomateorange'], ['tomateorange', 'tomategruen'], ['tomategruen']];
    [0.5, 0.74, 0.98, 1.2].forEach((z, k) => {
      const az = k * 137.5 + 70,
        c = Math.sin((az * Math.PI) / 180),
        d = Math.cos((az * Math.PI) / 180),
        a = stem(z);
      K.rohr(
        'stiel',
        [a, [a[0] + c * 0.06, a[1] + d * 0.06, z + 0.01], [a[0] + c * 0.11, a[1] + d * 0.11, z - 0.05]],
        0.0028,
        { seg: 5, rad: 4 }
      );
      for (let i = 0; i < 5 - (k > 2 ? 1 : 0); i++) {
        const r = R.r(0.024, 0.032) * (k > 2 ? 0.75 : 1),
          t = 0.045 + i * 0.022;
        K.kugel(
          farben[k][i % farben[k].length],
          [
            a[0] + c * (0.06 + t * 0.6) + R.r(-0.022, 0.022),
            a[1] + d * (0.06 + t * 0.6) + R.r(-0.022, 0.022),
            z - 0.03 - t * 1.6,
          ],
          r,
          {
            s: [1, 1, 0.9],
            seg: [8, 6],
          }
        );
      }
    });
    for (let i = 0; i < 5; i++)
      K.kugel(
        'bluetegelb',
        [stem(1.5)[0] + R.r(-0.05, 0.05), stem(1.5)[1] + R.r(-0.05, 0.05), 1.46 + R.r(0, 0.06)],
        0.009,
        { seg: [6, 4] }
      );
  };
  // three pots of herbs on a wooden tray: basil, chives, thyme
  BAU.kraeuter = K => {
    const R = zufall(52);
    K.box('laerche', -0.22, 0.22, -0.085, 0.085, 0, 0.012, { g: 'x' });
    for (const y of [-0.085, 0.073]) K.box('laerche', -0.22, 0.22, y, y + 0.012, 0.012, 0.045, { g: 'x' });
    for (const x of [-0.22, 0.208]) K.box('laerche', x, x + 0.012, -0.073, 0.073, 0.012, 0.045, { g: 'y' });
    const zs = [-0.14, 0, 0.14].map(x => topf(K, x, 0, 0.012, 0.062, 0.11));
    // basil: stems with pairs of broad leaves
    const bas = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05,
        x = -0.14 + Math.cos(a) * 0.022,
        y = Math.sin(a) * 0.022,
        h = R.r(0.08, 0.13);
      K.rund('stiel', [x, y, zs[0]], [x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, zs[0] + h], 0.0022, { seg: 4 });
      for (let k = 0; k < 3; k++)
        for (const sd of [0, 180])
          bas.push([
            x + Math.cos(a) * 0.012 * ((k + 1) / 3),
            y + Math.sin(a) * 0.012 * ((k + 1) / 3),
            zs[0] + (h * (k + 1)) / 3,
            i * 60 + k * 90 + sd,
            R.r(5, 35),
            R.r(0.04, 0.058),
            0,
          ]);
    }
    K.blatt('blatthell', 'oval', bas);
    // chives: a tuft of upright blades
    const sch = [];
    for (let i = 0; i < 30; i++) {
      const a = R.r(0, 6.283),
        rr = R.r(0, 0.032);
      sch.push([Math.cos(a) * rr, Math.sin(a) * rr, zs[1], R.r(0, 360), R.r(66, 88), R.r(0.15, 0.24), 0]);
    }
    K.blatt('blatt', 'halm', sch);
    // thyme: thin woody twigs with tiny leaves
    const thy = {};
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39996,
        x = 0.14 + Math.cos(a) * 0.028,
        y = Math.sin(a) * 0.028,
        b = [x + Math.cos(a) * R.r(0.02, 0.05), y + Math.sin(a) * R.r(0.02, 0.05), zs[2] + R.r(0.08, 0.13)];
      zweig(K, R, thy, [x, y, zs[2]], b, 11, { m: ['blattgrau'], gr: [0.014, 0.02], holz: 'holzzweig', rh: 0.0015 });
    }
    blaetter(K, thy, 'oval');
  };
  // a window box with three geraniums: mounds of round leaves, umbels of red and pink flowers on stalks
  BAU.geranien = K => {
    const R = zufall(61);
    K.box('ton', -0.3, 0.3, -0.085, 0.085, 0, 0.15, { r: 0.012, weich: true });
    K.box('tondunkel', -0.306, 0.306, -0.091, 0.091, 0.132, 0.152, { r: 0.006, weich: true });
    K.box('erde', -0.285, 0.285, -0.07, 0.07, 0.15, 0.154);
    const L = [],
      Ld = [];
    [-0.19, 0, 0.19].forEach((x, pi) => {
      for (let i = 0; i < 18; i++) {
        const a = i * 2.39996,
          t = (i + 0.5) / 18,
          rr = 0.03 + 0.085 * Math.sqrt(t),
          z = 0.2 + 0.13 * (1 - t) + R.r(-0.015, 0.015),
          px = x + Math.cos(a) * rr,
          py = Math.sin(a) * rr * 0.85;
        if (i % 2) K.rund('stiel', [x + Math.cos(a) * 0.01, Math.sin(a) * 0.01, 0.154], [px, py, z], 0.002, { seg: 3 });
        (i % 5 === 0 ? Ld : L).push([
          px,
          py,
          z,
          (Math.atan2(Math.cos(a), Math.sin(a)) * 180) / Math.PI,
          R.r(8, 40) * (0.4 + t),
          R.r(0.05, 0.07),
          0,
        ]);
      }
      for (let k = 0; k < 3; k++) {
        const a = k * 2.2 + pi,
          tx = x + Math.cos(a) * 0.055,
          ty = Math.sin(a) * 0.045,
          tz = R.r(0.37, 0.44);
        K.rund('stiel', [x, 0, 0.16], [tx, ty, tz], 0.0025, { seg: 4 });
        for (let j = 0; j < 7; j++) {
          const b = j * 2.39996,
            q = j ? 0.027 * Math.sqrt(j / 6) : 0;
          K.kugel(
            pi === 1 ? 'blueterosa' : 'blueterot',
            [tx + Math.cos(b) * q, ty + Math.sin(b) * q, tz + 0.012 - q * 0.45],
            0.014,
            { s: [1, 1, 0.75], seg: [5, 3] }
          );
        }
      }
    });
    K.blatt('blatt', 'rund', L);
    K.blatt('blattdunkel', 'rund', Ld);
  };
  // ---------------------------------------------------------------- decoration ----------------------------------------------------------------
  // a rag rug: woven stripes, a little uneven, with fringes at both ends
  BAU.teppich = K => {
    K.tuch(
      'flicken',
      5,
      11,
      (u, v) => [(v - 0.5) * 1.4, (u - 0.5) * 0.7, 0.007 + 0.0025 * Math.sin(v * 17) * Math.sin(u * 5 + 1)],
      { uv: [0.7, 1.4] }
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 26; i++) {
        const y = -0.34 + i * 0.0272;
        K.box('seil', s > 0 ? 0.7 : -0.752, s > 0 ? 0.752 : -0.7, y - 0.0035, y + 0.0035, 0.002, 0.005, {
          kipp: [['z', (i % 3) * 4 - 4, [s * 0.7, y, 0]]],
        });
      }
  };
  // a pair of checked curtains on a wooden rod with rings, gathered to the sides by cords
  BAU.vorhang = K => {
    const zr = 1.418,
      y = 0.035;
    K.rund('eiche', [-0.72, y, zr], [0.72, y, zr], 0.012, { seg: 8 });
    for (const s of [-1, 1]) {
      K.kugel('eiche', [s * 0.735, y, zr], 0.021, { seg: [8, 6] });
      K.box('eiche', s * 0.68 - 0.01, s * 0.68 + 0.01, -0.03, y, zr - 0.018, zr + 0.006, { g: 'y' });
      K.box('eiche', s * 0.68 - 0.014, s * 0.68 + 0.014, -0.03, -0.022, zr - 0.05, zr + 0.03);
      for (let i = 0; i < 7; i++)
        K.ring('messing', [s * (0.2 + i * 0.07), y, zr], 0.017, 0.0022, 'x', { seg: 8, rad: 3 });
      // the cloth: wide at the rod, pulled to the side at the cord, falling open below it
      K.tuch(
        'karo',
        15,
        13,
        (u, v) => {
          const aussen = 0.66,
            innen = v < 0.5 ? 0.16 + (0.47 - 0.16) * Math.pow(v / 0.5, 1.6) : 0.47 - (0.47 - 0.34) * ((v - 0.5) / 0.5),
            x = aussen + (innen - aussen) * u,
            enge = 1 - 0.7 * Math.exp(-Math.pow((v - 0.5) / 0.14, 2));
          return [s * x, y + Math.sin(u * Math.PI * 9) * 0.022 * enge * (0.5 + 0.5 * v), zr - 0.018 - v * 1.4];
        },
        { uv: [0.9, 1.4] }
      );
      K.ring('seil', [s * 0.565, y, zr - 0.72], 0.1, 0.006, 'z', { seg: 14, rad: 5, s: [1, 0.25] });
      K.rund('seil', [s * 0.655, y - 0.01, zr - 0.72], [s * 0.68, -0.026, zr - 0.7], 0.004, { seg: 4 });
    }
  };
  // ---------------------------------------------------------------- outside ----------------------------------------------------------------
  // a parasol of 2.7 m: wooden pole in a stone base, eight ribs with struts from the runner, the canopy sagging a little between the
  // ribs, a valance round the rim
  BAU.sonnenschirm = K => {
    const Rr = 1.35,
      zt = 2.42,
      zr = 2.06,
      zrand = t => zt - (zt - zr) * Math.pow(t, 1.15),
      rippe = t => 2.405 + (zr - 0.004 - 2.405) * t;
    K.dreh(
      'stein3',
      [0, 0, 0],
      [
        [0, 0],
        [0.27, 0],
        [0.27, 0.055],
        [0.255, 0.07],
        [0.05, 0.08],
        [0, 0.08],
      ],
      { seg: 24 }
    );
    K.rund('stahl', [0, 0, 0.07], [0, 0, 0.36], 0.03, { seg: 12 });
    K.rund('stahl', [0.03, 0, 0.3], [0.075, 0, 0.3], 0.006, { seg: 5 });
    K.kugel('kunststoff', [0.08, 0, 0.3], 0.016, { seg: [8, 6] });
    K.rund('eiche', [0, 0, 0.08], [0, 0, 2.5], 0.022, { w2: 0.02, seg: 10 });
    K.kugel('eiche', [0, 0, 2.515], 0.03, { s: [1, 1, 1.25], seg: [10, 7] });
    K.rund('eiche', [0, 0, 2.375], [0, 0, 2.44], 0.042, { seg: 10 });
    K.rund('eiche', [0, 0, 1.75], [0, 0, 1.81], 0.038, { seg: 10 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283,
        c = Math.cos(a),
        s = Math.sin(a);
      K.stab('eiche', [0.035 * c, 0.035 * s, rippe(0)], [Rr * c, Rr * s, rippe(1)], 0.016, 0.012);
      K.stab('eiche', [0.035 * c, 0.035 * s, 1.78], [Rr * 0.52 * c, Rr * 0.52 * s, rippe(0.52) - 0.01], 0.012, 0.01);
    }
    const form = (u, v) => {
      const th = u * 6.283,
        w = (1 - Math.cos(8 * th)) / 2;
      return [
        Math.cos(th) * v * Rr * (1 - 0.045 * w * v * v),
        Math.sin(th) * v * Rr * (1 - 0.045 * w * v * v),
        zrand(v) + 0.012 - 0.05 * w * v,
      ];
    };
    K.tuch('stoffhell', 33, 7, form, { uv: [8.5, 1.4] });
    K.tuch(
      'stoffhell',
      33,
      2,
      (u, v) => {
        const p = form(u, 1);
        return [p[0] * (1 + 0.008 * v), p[1] * (1 + 0.008 * v), p[2] - 0.11 * v];
      },
      { uv: [8.5, 0.11] }
    );
  };
  // a hammock in a wooden stand: an arc of larch on two cross feet, the striped cloth between two spreader bars, cords to rings, a
  // link to the hooks at the ends of the arc
  BAU.haengematte = K => {
    const xe = 1.62,
      ze = 1.2,
      z0 = 0.13,
      bogen = x => z0 + (ze - z0) * Math.pow(Math.abs(x) / xe, 2.6),
      m = 'laerche';
    for (let i = 0; i < 18; i++) {
      const xa = -xe + (i * 2 * xe) / 18,
        xb = -xe + ((i + 1) * 2 * xe) / 18;
      K.stab(m, [xa, 0, bogen(xa)], [xb, 0, bogen(xb)], 0.07, 0.1, { r: 0.008 });
    }
    for (const s of [-1, 1]) {
      K.box(m, s * 0.62 - 0.045, s * 0.62 + 0.045, -0.5, 0.5, 0, 0.07, { r: 0.008, g: 'y' });
      K.box(m, s * 0.62 - 0.045, s * 0.62 + 0.045, -0.07, 0.07, 0.07, bogen(0.62) - 0.03, { g: 'z' });
      // the hook on the inner face of the arc, the spreader bar, the ring, the cords between them, a link to the hook
      const xb = s * 1.0,
        zb = 0.99,
        xr = s * 1.36,
        zrg = 1.085,
        xh = s * 1.497,
        zh = 1.139;
      K.ring('stahl', [xh, 0, zh], 0.024, 0.0045, 'y', { seg: 12, rad: 5 });
      K.rund('eiche', [xb, -0.47, zb], [xb, 0.47, zb], 0.015, { seg: 8 });
      K.ring('stahl', [xr, 0, zrg], 0.03, 0.005, 'y', { seg: 12, rad: 5 });
      for (let i = 0; i < 9; i++)
        K.rund('seil', [xb, -0.44 + i * 0.11, zb], [xr - s * 0.028, 0, zrg], 0.003, { seg: 4 });
      K.rund('stahl', [xr + s * 0.026, 0, zrg + 0.008], [xh - s * 0.02, 0, zh - 0.012], 0.004, { seg: 5 });
    }
    K.tuch(
      'streifen',
      17,
      7,
      (u, v) => {
        const t = 2 * u - 1,
          q = 2 * v - 1,
          tief = 1 - t * t;
        return [
          t * 1.0,
          q * (0.47 - 0.03 * tief),
          0.99 - 0.3 * Math.pow(tief, 0.9) + 0.06 * q * q * Math.pow(tief, 0.6),
        ];
      },
      { uv: [2.1, 1.2] }
    );
  };
  // (the fire bowl: gg_dinge_feuer.js, natur-aussen)
  // a kettle grill: bowl and lid of black enamel with a bright rim, the lid's handle and vent, grips at the sides, three legs – two on
  // wheels –, the ash dish below
  BAU.grill = K => {
    const E = 'emailleschwarz',
      zc = 0.74,
      r = 0.285,
      unten = [],
      oben = [];
    for (let i = 0; i <= 10; i++) unten.push([r * Math.sin((i / 10) * 1.5708), -r * Math.cos((i / 10) * 1.5708)]);
    for (let i = 0; i <= 10; i++)
      oben.push([(r + 0.006) * Math.cos((i / 10) * 1.5708), r * 0.8 * Math.sin((i / 10) * 1.5708)]);
    K.dreh(E, [0, 0, zc], unten, { seg: 28 });
    K.dreh(E, [0, 0, zc + 0.012], oben, { seg: 28 });
    K.ring('alu', [0, 0, zc + 0.006], r + 0.004, 0.007, 'z', { seg: 28, rad: 6 });
    const zl = zc + 0.012 + r * 0.8;
    for (const x of [-0.06, 0.06]) K.rund('alu', [x, 0, zl - 0.012], [x, 0, zl + 0.045], 0.005, { seg: 6 });
    K.rund('eiche', [-0.088, 0, zl + 0.05], [0.088, 0, zl + 0.05], 0.014, { seg: 8 });
    K.rund('alu', [0, 0.1193, zl - 0.0222], [0, 0.122, zl - 0.0146], 0.038, { seg: 12 });
    for (const s of [-1, 1]) {
      K.rund('eiche', [s * (r + 0.055), -0.055, zc - 0.045], [s * (r + 0.055), 0.055, zc - 0.045], 0.012, { seg: 8 });
      for (const y of [-0.045, 0.045])
        K.rund('alu', [s * (r - 0.012), y, zc - 0.05], [s * (r + 0.055), y, zc - 0.045], 0.004, { seg: 5 });
    }
    // legs: the front one on a cap, the two at the back on wheels
    const fuss = [],
      kopf = [];
    for (const a of [90, 210, 330]) {
      const c = Math.cos((a * Math.PI) / 180),
        s = Math.sin((a * Math.PI) / 180),
        k = [0.2 * c, 0.2 * s, zc - 0.2],
        f = [0.33 * c, 0.33 * s, a === 90 ? 0.01 : 0.075];
      K.rund('alu', k, f, 0.011, { seg: 8 });
      kopf.push(k);
      fuss.push(f);
      if (a === 90) K.kugel('kunststoff', [f[0], f[1], 0.012], 0.016, { s: [1, 1, 0.8], seg: [8, 5] });
    }
    K.rund('alu', [fuss[1][0] - 0.045, fuss[1][1], 0.075], [fuss[2][0] + 0.045, fuss[2][1], 0.075], 0.006, { seg: 6 });
    for (const f of [fuss[1], fuss[2]]) {
      const s = f[0] > 0 ? 1 : -1;
      K.rund('kunststoff', [f[0] + s * 0.018, f[1], 0.075], [f[0] + s * 0.05, f[1], 0.075], 0.075, { seg: 16 });
      K.rund('alu', [f[0] + s * 0.05, f[1], 0.075], [f[0] + s * 0.054, f[1], 0.075], 0.03, { seg: 10 });
    }
    // the wire triangle between the legs and the ash dish under the bowl
    const tr = fuss.map((f, i) => [
      kopf[i][0] + (f[0] - kopf[i][0]) * 0.55,
      kopf[i][1] + (f[1] - kopf[i][1]) * 0.55,
      kopf[i][2] + (f[2] - kopf[i][2]) * 0.55,
    ]);
    for (let i = 0; i < 3; i++) K.rund('alu', tr[i], tr[(i + 1) % 3], 0.004, { seg: 5 });
    K.dreh(
      'alu',
      [0, 0, zc - r - 0.1],
      [
        [0, 0],
        [0.1, 0.004],
        [0.15, 0.03],
        [0.155, 0.031],
        [0.1, 0.012],
        [0, 0.008],
      ],
      { seg: 20 }
    );
    K.rund('alu', [0, 0, zc - r - 0.094], [0, 0, zc - r + 0.004], 0.006, { seg: 5 });
  };
  // a deck chair: two frames crossing, the strut in its notches, a sling of striped canvas from the head rail to the front rail
  BAU.liegestuhl = K => {
    const m = 'eiche',
      xa = 0.275,
      xb = 0.247,
      A0 = [0.38, 0.02],
      A1 = [-0.7, 0.98],
      B0 = [-0.55, 0.02],
      B1 = [0.52, 0.36],
      P = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      sa = P(A0, A1, 0.62),
      sb = P(B0, B1, 0.1),
      pv = P(A0, A1, 0.2293);
    for (const s of [-1, 1]) {
      K.stab(m, [s * xa, A0[0], A0[1]], [s * xa, A1[0], A1[1]], 0.042, 0.022, { r: 0.004, u: [1, 0, 0] });
      K.stab(m, [s * xb, B0[0], B0[1]], [s * xb, B1[0], B1[1]], 0.042, 0.022, { r: 0.004, u: [1, 0, 0] });
      K.stab(m, [s * (xb - 0.026), sa[0], sa[1]], [s * (xb - 0.026), sb[0], sb[1] + 0.03], 0.03, 0.02, {
        r: 0.003,
        u: [1, 0, 0],
      });
      K.rund('stahl', [s * (xb - 0.014), pv[0], pv[1]], [s * (xa + 0.014), pv[0], pv[1]], 0.005, { seg: 6 });
    }
    K.rund(m, [-xa, A1[0], A1[1]], [xa, A1[0], A1[1]], 0.016, { seg: 8 });
    K.rund(m, [-xa, A0[0], 0.02], [xa, A0[0], 0.02], 0.014, { seg: 8 });
    K.rund(m, [-xb, B1[0], B1[1]], [xb, B1[0], B1[1]], 0.016, { seg: 8 });
    K.rund(m, [-xb, B0[0], 0.02], [xb, B0[0], 0.02], 0.014, { seg: 8 });
    K.rund(m, [-xb + 0.026, sb[0], sb[1] + 0.03], [xb - 0.026, sb[0], sb[1] + 0.03], 0.012, { seg: 8 });
    K.tuch(
      'markise',
      5,
      13,
      (u, v) => {
        const p = P(A1, B1, v);
        return [(u - 0.5) * 0.47, p[0], p[1] + 0.017 - 0.17 * Math.sin(Math.PI * Math.pow(v, 1.3))];
      },
      { uv: [0.47, 1.35] }
    );
  };
  for (const M of MEHR) Object.assign(BAU, M.bau); // natur-aussen
  // what the things of the other files are made with besides the kit: the helpers and this file's own small makers
  const KIT = Object.assign({}, GGHILF, {
    zufall,
    topf,
    kuebel,
    zweig,
    krone,
    blaetter,
    baeumchen,
    becher1,
    einmachglas,
  });
  Object.assign(STOFF, I2.STOFF); // natur-innen
  Object.assign(BAU, I2.BAU); // natur-innen
  // the parts of a built thing (made once per thing)
  const TEILE = new Map();
  function teile(id) {
    const d = byId.get(id);
    if (!d || !d.bau || !BAU[d.bau]) return null;
    if (!TEILE.has(id)) {
      const K = sammler();
      BAU[d.bau](K, d.par || {}, KIT);
      TEILE.set(id, K.P);
    }
    return TEILE.get(id);
  }
  // ---------------- parts → geometry. K: { THREE, RoundedBoxGeometry } – three's own frame: X = x, Y = up, Z = −y ----------------
  function geo(K, p) {
    const T = K.THREE,
      V = a => new T.Vector3(a[0], a[2], -a[1]),
      RAD = Math.PI / 180;
    let g;
    // texture coordinates in metres on a box: v along the grain
    const kasten = (ge, grain) => {
      const P = ge.attributes.position,
        N = ge.attributes.normal,
        uv = ge.attributes.uv;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i),
          z = P.getY(i),
          y = -P.getZ(i),
          nx = Math.abs(N.getX(i)),
          nz = Math.abs(N.getY(i)),
          ny = Math.abs(N.getZ(i));
        let u, v;
        if (nz >= nx && nz >= ny) [u, v] = grain === 'x' ? [y, x] : [x, y];
        else if (nx >= ny) [u, v] = grain === 'y' ? [z, y] : [y, z];
        else [u, v] = grain === 'x' ? [z, x] : [x, z];
        uv.setXY(i, u, v);
      }
    };
    const lang = (w, d, h) => (h >= w && h >= d ? 'z' : w >= d ? 'x' : 'y');
    // a bar along its own Y with a chamfer c on its four long edges: width w across X, thickness h across Z; 28 triangles; the
    // texture runs along the bar
    const fase = (w, h, L, c) => {
      const a = w / 2,
        b = h / 2,
        ring = [
          [a - c, -b],
          [a, -b + c],
          [a, b - c],
          [a - c, b],
          [-a + c, b],
          [-a, b - c],
          [-a, -b + c],
          [-a + c, -b],
        ],
        pos = [],
        uv = [];
      let u0 = 0;
      for (let i = 0; i < 8; i++) {
        const [x0, z0] = ring[i],
          [x1, z1] = ring[(i + 1) % 8],
          u1 = u0 + Math.hypot(x1 - x0, z1 - z0);
        // a side: two triangles, seen from outside
        pos.push(x0, -L / 2, z0, x0, L / 2, z0, x1, L / 2, z1, x0, -L / 2, z0, x1, L / 2, z1, x1, -L / 2, z1);
        uv.push(u0, 0, u0, L, u1, L, u0, 0, u1, L, u1, 0);
        u0 = u1;
      }
      for (let i = 1; i < 7; i++) {
        const [x0, z0] = ring[0],
          [x1, z1] = ring[i],
          [x2, z2] = ring[i + 1];
        pos.push(x0, L / 2, z0, x2, L / 2, z2, x1, L / 2, z1, x0, -L / 2, z0, x1, -L / 2, z1, x2, -L / 2, z2);
        uv.push(x0, z0, x2, z2, x1, z1, x0, z0, x1, z1, x2, z2);
      }
      const ge = new T.BufferGeometry();
      ge.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
      ge.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
      ge.computeVertexNormals();
      return ge;
    };
    if (p.t === 'box') {
      const [x0, x1, y0, y1, z0, z1] = p.a,
        w = x1 - x0,
        d = y1 - y0,
        h = z1 - z0,
        r = p.r ? Math.min(p.r, Math.min(w, d, h) * 0.45) : 0,
        ax = p.g || lang(w, d, h);
      if (r > 0.0005 && p.weich) {
        g = new K.RoundedBoxGeometry(w, h, d, 2, r);
        kasten(g, ax);
      } else if (r > 0.0005) {
        // planed timber: the four long edges chamfered
        const X = new T.Vector3(),
          Y = new T.Vector3(),
          Z = new T.Vector3();
        if (ax === 'x') {
          g = fase(d, h, w, r);
          X.set(0, 0, 1);
          Y.set(1, 0, 0);
          Z.set(0, 1, 0);
        } else if (ax === 'y') {
          g = fase(w, h, d, r);
          X.set(1, 0, 0);
          Y.set(0, 0, -1);
          Z.set(0, 1, 0);
        } else {
          g = fase(w, d, h, r);
          X.set(1, 0, 0);
          Y.set(0, 1, 0);
          Z.set(0, 0, 1);
        }
        g.applyMatrix4(new T.Matrix4().makeBasis(X, Y, Z));
      } else {
        g = new T.BoxGeometry(w, h, d);
        kasten(g, ax);
      }
      g.translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
    } else if (p.t === 'stab') {
      const a = V(p.p),
        b = V(p.q),
        L = a.distanceTo(b),
        dir = b.clone().sub(a).normalize(),
        q = new T.Quaternion();
      if (p.h === undefined) {
        g = new T.CylinderGeometry(
          p.w2 ?? p.w,
          p.w,
          L,
          p.seg || (p.w > 0.02 ? 12 : p.w > 0.006 ? 8 : 6),
          1,
          p.offen === true
        );
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.283 * p.w, uv.getY(i) * L);
        q.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      } else {
        const r = p.r ? Math.min(p.r, Math.min(p.w, p.h) * 0.45) : 0;
        if (r > 0.0005) g = fase(p.w, p.h, L, r);
        else {
          g = new T.BoxGeometry(p.w, L, p.h);
          // texture along the bar
          const P = g.attributes.position,
            N = g.attributes.normal,
            uv = g.attributes.uv;
          for (let i = 0; i < P.count; i++)
            uv.setXY(i, Math.abs(N.getX(i)) > 0.5 ? P.getZ(i) : P.getX(i), P.getY(i) + L / 2);
        }
        // the bar's width lies across `u` (default: up; a vertical bar: across the depth)
        const ref = p.u ? V(p.u).normalize() : Math.abs(dir.y) > 0.92 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0),
          xa = new T.Vector3().crossVectors(dir, ref).normalize(),
          za = new T.Vector3().crossVectors(xa, dir).normalize();
        q.setFromRotationMatrix(new T.Matrix4().makeBasis(xa, dir, za));
      }
      g.applyQuaternion(q);
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    } else if (p.t === 'dreh') {
      const seg = p.seg || 20,
        pts = p.pr.map(([r, h]) => new T.Vector2(Math.max(r, 0), h));
      g = new T.LatheGeometry(pts, seg, 0, (p.bogen ?? 360) * RAD);
      let len = 0,
        rm = 0;
      for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
      for (const q of pts) rm = Math.max(rm, q.x);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.283 * rm, uv.getY(i) * len);
      if (p.s) g.scale(p.s[0], 1, p.s[1]);
      if (p.ax === 'x') g.rotateZ(-Math.PI / 2);
      else if (p.ax === 'y') g.rotateX(-Math.PI / 2);
      g.translate(p.c[0], p.c[2], -p.c[1]);
    } else if (p.t === 'rohr') {
      const cv = new T.CatmullRomCurve3(p.pts.map(V), !!p.zu, 'catmullrom', p.straff ? 0 : 0.5);
      g = new T.TubeGeometry(
        cv,
        p.seg || p.pts.length * (p.straff ? 2 : 5),
        p.r,
        p.rad || (p.r > 0.012 ? 8 : 6),
        !!p.zu
      );
      const uv = g.attributes.uv,
        L = cv.getLength();
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 6.283 * p.r, uv.getX(i) * L);
    } else if (p.t === 'ring') {
      g = new T.TorusGeometry(p.R, p.r, p.rad || 6, p.seg || 20, (p.bogen ?? 360) * RAD);
      if (p.s) g.scale(p.s[0], p.s[1], 1);
      if (p.a0) g.rotateZ(p.a0 * RAD);
      // ax 'y': in the upright plane across the depth (angle 0 at +x, rising); 'x': in the plane across x (0 at +y, rising);
      // 'z': lying (0 at +x, towards +y)
      if (p.ax === 'x') g.rotateY(Math.PI / 2);
      else if (p.ax === 'z') g.rotateX(-Math.PI / 2);
      g.translate(p.c[0], p.c[2], -p.c[1]);
    } else if (p.t === 'kugel') {
      g = new T.SphereGeometry(p.r, (p.seg && p.seg[0]) || 12, (p.seg && p.seg[1]) || 8);
      if (p.s) g.scale(p.s[0], p.s[2], p.s[1]);
      g.translate(p.c[0], p.c[2], -p.c[1]);
    } else if (p.t === 'fels') {
      g = new T.IcosahedronGeometry(p.r, p.det ?? 1);
      const P = g.attributes.position,
        v = new T.Vector3(),
        sd = p.seed || 1;
      // every corner pushed in or out by a number that depends on where it is (the same for the faces that share it)
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        const k =
            Math.sin(v.x * 91.7 + sd * 3.1) * 43758.5453 +
            Math.sin(v.y * 57.3 + sd * 1.7) * 23421.631 +
            Math.sin(v.z * 73.9 + sd) * 9173.17,
          f = 0.78 + 0.44 * (k - Math.floor(k));
        P.setXYZ(i, v.x * f, v.y * f, v.z * f);
      }
      if (p.s) g.scale(p.s[0], p.s[2], p.s[1]);
      g.computeVertexNormals();
      g.translate(p.c[0], p.c[2], -p.c[1]);
    } else if (p.t === 'tuch') {
      const [nu, nv] = p.n,
        pos = new Float32Array(nu * nv * 3),
        uv = new Float32Array(nu * nv * 2),
        idx = [],
        su = (p.uv && p.uv[0]) || 1,
        sv = (p.uv && p.uv[1]) || 1;
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const k = j * nu + i;
          pos[k * 3] = p.p[k * 3];
          pos[k * 3 + 1] = p.p[k * 3 + 2];
          pos[k * 3 + 2] = -p.p[k * 3 + 1];
          uv[k * 2] = p.w ? p.w[k * 2] : (i / (nu - 1)) * su; // natur-innen: w – given point by point
          uv[k * 2 + 1] = p.w ? p.w[k * 2 + 1] : (j / (nv - 1)) * sv;
          if (i < nu - 1 && j < nv - 1) idx.push(k, k + nu, k + 1, k + 1, k + nu, k + nu + 1);
        }
      g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
    } else if (p.t === 'blatt') {
      // a leaf in its own frame: the stalk at the origin, the tip at +y (length 1), the faces to +z; folded a little along the midrib
      const F = {
        oval: [
          [0, 0, 0],
          [0.3, 0.3, 0.05],
          [0.26, 0.72, 0.03],
          [0, 1, -0.06],
          [-0.26, 0.72, 0.03],
          [-0.3, 0.3, 0.05],
          [0, 0.5, -0.03],
        ],
        lanze: [
          [0, 0, 0],
          [0.11, 0.4, 0.02],
          [0.07, 0.8, 0.01],
          [0, 1, -0.03],
          [-0.07, 0.8, 0.01],
          [-0.11, 0.4, 0.02],
          [0, 0.5, -0.01],
        ],
        rund: [
          [0, 0, 0.02],
          [0.42, 0.12, 0.08],
          [0.5, 0.5, 0.1],
          [0.3, 0.9, 0.08],
          [0, 1, 0.06],
          [-0.3, 0.9, 0.08],
          [-0.5, 0.5, 0.1],
          [-0.42, 0.12, 0.08],
          [0, 0.5, 0],
        ],
        feige: [
          [0, 0, 0],
          [0.22, 0.2, 0.03],
          [0.55, 0.3, 0.06],
          [0.3, 0.5, 0.02],
          [0.42, 0.85, 0.02],
          [0.12, 0.66, 0],
          [0, 1, -0.05],
          [-0.12, 0.66, 0],
          [-0.42, 0.85, 0.02],
          [-0.3, 0.5, 0.02],
          [-0.55, 0.3, 0.06],
          [-0.22, 0.2, 0.03],
          [0, 0.42, -0.02],
        ],
        halm: [
          [-0.018, 0, 0],
          [0.018, 0, 0],
          [0.012, 0.6, 0.02],
          [0, 1, 0.06],
          [-0.012, 0.6, 0.02],
        ],
        // natur-aussen: a flower of five petals and one of eight round the origin, opening upwards; an ivy's leaf, a feathered one
        stern: Array.from({ length: 10 }, (_, i) => {
          const w = (i / 10) * 6.2832,
            r = i % 2 ? 0.46 : 1;
          return [Math.cos(w) * r, Math.sin(w) * r, i % 2 ? 0.05 : 0.26];
        }).concat([[0, 0, 0]]),
        strahl: Array.from({ length: 18 }, (_, i) => {
          const w = (i / 18) * 6.2832,
            r = i % 2 ? 0.6 : 1;
          return [Math.cos(w) * r, Math.sin(w) * r, i % 2 ? 0.02 : 0.1];
        }).concat([[0, 0, 0]]),
        // … a funnel with five round lobes (petunia, hydrangea, hornviolet); a leaf of four triangles for foliage in bulk
        lappen: Array.from({ length: 10 }, (_, i) => {
          const w = (i / 10) * 6.2832,
            r = i % 2 ? 0.78 : 1;
          return [Math.cos(w) * r, Math.sin(w) * r, i % 2 ? 0.2 : 0.3];
        }).concat([[0, 0, 0]]),
        nadel: [
          [-0.045, 0, 0],
          [0.045, 0, 0],
          [0.05, 0.6, 0.03],
          [0, 1, -0.02],
          [-0.05, 0.6, 0.03],
        ],
        laub: [
          [0, 0, 0],
          [0.29, 0.42, 0.05],
          [0, 1, -0.06],
          [-0.29, 0.42, 0.05],
          [0, 0.45, -0.03],
        ],
        // parsley: three lobes
        drei: [
          [0, 0, 0],
          [0.5, 0.36, 0.05],
          [0.2, 0.55, 0.01],
          [0, 1, -0.05],
          [-0.2, 0.55, 0.01],
          [-0.5, 0.36, 0.05],
          [0, 0.4, -0.02],
        ],
        // a leaf of a few centimetres (thyme, sage, mint in bulk): two triangles, folded along the midrib like `laub`
        klein: [
          [0, 0, 0],
          [0.29, 0.42, 0.05],
          [0, 1, -0.06],
          [-0.29, 0.42, 0.05],
        ],
        efeu: [
          [0, 0, 0],
          [0.34, 0.02, 0.05],
          [0.52, 0.34, 0.07],
          [0.24, 0.5, 0.02],
          [0, 1, -0.05],
          [-0.24, 0.5, 0.02],
          [-0.52, 0.34, 0.07],
          [-0.34, 0.02, 0.05],
          [0, 0.38, -0.03],
        ],
        flamme: [
          [0, 0, 0],
          [0.22, 0.18, 0],
          [0.16, 0.55, 0.03],
          [0, 1, 0.08],
          [-0.16, 0.55, 0.03],
          [-0.22, 0.18, 0],
          [0, 0.4, -0.04],
        ],
      }[p.f || 'oval'];
      const n = F.length,
        fan = p.f !== 'halm' && p.f !== 'nadel' && p.f !== 'klein',
        flach =
          p.f === 'klein'
            ? [
                [0, 1, 2],
                [0, 2, 3],
              ]
            : [
                [0, 1, 2],
                [0, 2, 4],
                [4, 2, 3],
              ],
        tri = fan ? n - 1 : flach.length,
        pos = new Float32Array(p.l.length * tri * 9),
        uv = new Float32Array(p.l.length * tri * 6),
        m4 = new T.Matrix4(),
        e = new T.Euler(),
        v = new T.Vector3();
      let o = 0;
      const put = (L, k) => {
        const s = L[5];
        v.set(F[k][0] * s, F[k][2] * s, -F[k][1] * s).applyMatrix4(m4);
        pos[o * 3] = v.x + L[0];
        pos[o * 3 + 1] = v.y + L[2];
        pos[o * 3 + 2] = v.z - L[1];
        uv[o * 2] = 0.5 + F[k][0];
        uv[o * 2 + 1] = F[k][1];
        o++;
      };
      for (const L of p.l) {
        // yaw: degrees clockwise from the front (+y) seen from above; neig: degrees the tip is raised; roll about the midrib
        e.set(L[4] * RAD, -L[3] * RAD, (L[6] || 0) * RAD, 'YXZ');
        m4.makeRotationFromEuler(e);
        if (fan)
          for (let k = 0; k < n - 1; k++) {
            put(L, n - 1);
            put(L, k);
            put(L, (k + 1) % (n - 1));
          }
        else
          for (const [a, b, c] of flach) {
            put(L, a);
            put(L, b);
            put(L, c);
          }
      }
      g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      g.computeVertexNormals();
    } else if (p.t === 'prisma' || p.t === 'platte') {
      const sh = new T.Shape(),
        pl = p.t === 'platte',
        mir = !pl && p.ax === 'y' ? -1 : 1;
      p.poly.forEach(([b, z], i) => (i ? sh.lineTo(mir * b, z) : sh.moveTo(mir * b, z)));
      sh.closePath();
      g = new T.ExtrudeGeometry(sh, {
        depth: pl ? p.z1 - p.z0 : p.a1 - p.a0,
        bevelEnabled: false,
        steps: 1,
        curveSegments: 4,
      });
      if (pl) {
        g.rotateX(-Math.PI / 2);
        g.translate(0, p.z0, 0);
      } else if (p.ax === 'x') {
        g.rotateY(Math.PI / 2);
        g.translate(p.a0, 0, 0);
      } else {
        g.rotateY(Math.PI);
        g.translate(0, 0, -p.a0);
      }
    } else if (p.t === 'scheibe') {
      g = new T.CircleGeometry(p.r, p.seg || 24);
      // the face looks to the front (+y) unless ax says 'z' (lying, looking up) or 'x'
      if (p.ax === 'z') g.rotateX(-Math.PI / 2);
      else if (p.ax === 'x') g.rotateY(Math.PI / 2);
      else g.rotateY(Math.PI);
      g.translate(p.c[0], p.c[2], -p.c[1]);
    } else if (p.t === 'netz') {
      const pos = new Float32Array(p.v.length);
      for (let i = 0; i < p.v.length; i += 3) {
        pos[i] = p.v[i];
        pos[i + 1] = p.v[i + 2];
        pos[i + 2] = -p.v[i + 1];
      }
      g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      if (p.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.uv), 2)); // natur-aussen
      g.setIndex(p.i);
      // natur-aussen: flat faces (a broken stone, split wood)
      if (p.flach) {
        const f = g.toNonIndexed();
        g.dispose();
        g = f;
      }
      if (p.nor) {
        // (v65-dinge: a skin that is reckoned knows how it lies)
        const n = new Float32Array(p.nor.length);
        for (let i = 0; i < n.length; i += 3) n.set([p.nor[i], p.nor[i + 2], -p.nor[i + 1]], i);
        g.setAttribute('normal', new T.BufferAttribute(n, 3));
      } else g.computeVertexNormals();
      // … a tube's first and last column are one edge: one normal
      if (p.naht) {
        const N = g.attributes.normal,
          W = p.naht;
        for (let i = 0; i < N.count; i += W) {
          const x = N.getX(i) + N.getX(i + W - 1),
            y = N.getY(i) + N.getY(i + W - 1),
            z = N.getZ(i) + N.getZ(i + W - 1),
            l = Math.hypot(x, y, z) || 1;
          N.setXYZ(i, x / l, y / l, z / l);
          N.setXYZ(i + W - 1, x / l, y / l, z / l);
        }
      }
      // … a stone's picture in metres from its sides, each stone at another place of it
      if (p.kasten) {
        const P = g.attributes.position,
          N = g.attributes.normal,
          uv = new Float32Array(P.count * 2),
          [du, dv] = p.dort || [0, 0];
        for (let i = 0; i < P.count; i++) {
          const nx = Math.abs(N.getX(i)),
            ny = Math.abs(N.getY(i)),
            nz = Math.abs(N.getZ(i));
          const [a, b] =
            ny >= nx && ny >= nz ? [P.getX(i), P.getZ(i)] : nx >= nz ? [P.getZ(i), P.getY(i)] : [P.getX(i), P.getY(i)];
          uv[i * 2] = a + du;
          uv[i * 2 + 1] = b + dv;
        }
        g.setAttribute('uv', new T.BufferAttribute(uv, 2));
      }
    } else if (p.t === 'karte') {
      // natur-aussen: each card two quads, hollow like a hand (flach: one quad), each with its back
      const pos = [],
        uv = [],
        nor = [],
        e = 0.005,
        U = [p.z[0] / 4 + e, (p.z[0] + 1) / 4 - e],
        W = [1 - (p.z[1] + 1) / 4 + e, 1 - p.z[1] / 4 - e],
        tief = p.tief ?? 0.16,
        kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        mal = (a, k, b, l) => [a[0] * k + b[0] * l, a[1] * k + b[1] * l, a[2] * k + b[2] * l];
      for (const [x, y, z, yaw, neig, gr, roll = 0, spin = 0] of p.l) {
        // (what is smaller than a palm looks the same flat)
        const sp = p.flach || gr < 0.09 ? [-0.5, 0.5] : [-0.5, 0, 0.5],
          a = yaw * RAD,
          b = neig * RAD,
          r = roll * RAD,
          s = spin * RAD;
        let v = [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)],
          u = [Math.cos(a), -Math.sin(a), 0],
          n = kr(u, v);
        [u, n] = [mal(u, Math.cos(r), n, Math.sin(r)), mal(n, Math.cos(r), u, -Math.sin(r))];
        // its good side looks away from the middle
        const m = p.fuss ? [x + (v[0] * gr) / 2, y + (v[1] * gr) / 2, z + (v[2] * gr) / 2] : [x, y, z];
        if (p.mitte && n[0] * (m[0] - p.mitte[0]) + n[1] * (m[1] - p.mitte[1]) + n[2] * (m[2] - p.mitte[2]) < 0) {
          n = n.map(q => -q);
          u = u.map(q => -q);
        }
        if (s) [u, v] = [mal(u, Math.cos(s), v, Math.sin(s)), mal(v, Math.cos(s), u, -Math.sin(s))];
        const P = (i, t) => {
            const h = sp.length < 3 ? 0 : -tief * gr * (4 * i * i - 0.5) * 0.5;
            return [0, 1, 2].map(k => (p.fuss ? [x, y, z][k] : m[k]) + u[k] * i * gr + v[k] * t * gr + n[k] * h);
          },
          // (leaves lie turned to the sky, also below the middle of their bush: a normal that looks at the ground would leave them black)
          N = q => {
            let o = n[2] < 0 ? n.map(w => -w) : n.slice();
            if (p.mitte) {
              const d = [q[0] - p.mitte[0], q[1] - p.mitte[1], q[2] - p.mitte[2]];
              o = mal(d, 0.75 / (Math.hypot(...d) || 1), n, 0.35);
            }
            const lo = Math.hypot(...o) || 1;
            o = o.map(w => w / lo);
            o[2] = o[2] < 0 ? 0.2 + 0.2 * o[2] : 0.2 + 0.8 * o[2];
            const l1 = Math.hypot(...o);
            return o.map(w => w / l1);
          },
          [t0, t1] = p.fuss ? [0, 1] : [-0.5, 0.5];
        for (let i = 0; i + 1 < sp.length; i++) {
          const Q = [
            [sp[i], t0],
            [sp[i + 1], t0],
            [sp[i + 1], t1],
            [sp[i], t1],
          ];
          // … and a second skin a millimetre behind it, facing back with the same normals: a leaf seen from behind has the light of its plant's outside,
          // not that of its underside (three turns the normal of a back face round: black leaves all along the far rim)
          for (const [L, h] of [
            [[0, 1, 2, 0, 2, 3], 0],
            [[2, 1, 0, 3, 2, 0], -0.001],
          ])
            for (const j of L) {
              const q = P(...Q[j]),
                nn = N(q);
              pos.push(q[0] + n[0] * h, q[2] + n[2] * h, -q[1] - n[1] * h);
              nor.push(nn[0], nn[2], -nn[1]);
              uv.push(U[0] + (U[1] - U[0]) * (Q[j][0] + 0.5), Q[j][1] === t0 ? W[0] : W[1]);
            }
        }
      }
      g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    } else if (p.t === 'lohe' || p.t === 'hof' || p.t === 'lache' || p.t === 'funken' || p.t === 'lampe') {
      // natur-aussen: what burns and shines is no geometry of the thing (gg_dinge_schein.js draws it, gg_dinge_abend.js lets it light)
      g = new T.BufferGeometry();
      for (const [k, n] of [
        ['position', 3],
        ['normal', 3],
        ['uv', 2],
      ])
        g.setAttribute(k, new T.BufferAttribute(new Float32Array(0), n));
    } else return null;
    for (const [ax, deg, at] of p.kipp || []) {
      const c = V(at || [0, 0, 0]);
      g.translate(-c.x, -c.y, -c.z);
      // a right-handed turn round the site axis (site y is three's −Z)
      if (ax === 'x') g.rotateX(deg * RAD);
      else if (ax === 'z') g.rotateY(deg * RAD);
      else g.rotateZ(-deg * RAD);
      g.translate(c.x, c.y, c.z);
    }
    // one kind of geometry for all: no index, position, normal, uv
    const out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    if (!out.attributes.uv)
      out.setAttribute('uv', new T.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
    if (!out.attributes.normal) out.computeVertexNormals();
    for (const k of Object.keys(out.attributes))
      if (k !== 'position' && k !== 'normal' && k !== 'uv') out.deleteAttribute(k);
    return out;
  }
  return {
    KAT,
    ORTE,
    ARTEN,
    GRUPPE,
    DINGE,
    byId,
    gruppe,
    nach,
    massAus,
    zeile,
    pruefe,
    STOFF,
    BAU,
    teile,
    geo,
    sammler,
    zufall,
  };
})();
