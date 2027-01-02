// ===================== v27-arten: how each kind of tree and shrub that already stands looks – data only (GBBAUMREIN) =====================
// Falko, 23.12.2026: „Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen.“ Each kind of GBBESTREIN.ARTEN is to be told
// at ten metres: by its outline, the colour of its leaves, its bark, its blossom in the right weeks, its autumn, and whether it is bare in winter. It is made of
// what the garden has already: a shape of the tree kit (garden/baum_arten.js, or one grown here: BAU), a picture of leaves, a bark, the days of its year
// (garden/laub_jahr_rein.js), flowers and berries (gbau/gb_baumschmuck_rein.js).
//   GBBAUMREIN.LOOK[art]   { form: a key of garden/trees.js TREES or of BAU, bild?: another picture on its leaf cards, laub: what its crown looks like in June
//                            (sRGB, on average), rinde?: [bark, tint, times round, sections], jahr: as LAUBREIN.ARTEN (immer: green all year),
//                            reisig?: the colour of its bare twigs (factors), bl?: its blossom { id: a shape of GBSCHMUCK.BL, hex, von, bis (days of the year),
//                            voll?: the whole crown wears the picture of fruit blossom }, frucht?: { hex, von, bis, form, w, t (m), n: on a square metre (GBSCHMUCK) } }
//                            tag?: the day of the year one knows it by, for its picture on the cards (else a day in June)
//   GBBAUMREIN.BAU[form]   a shape of its own: { preset, seed, hoch, look, mod(o, H) } for buildTreeKind (H: the helpers of BAUMARTEN), nach?: a last touch
//   GBBAUMREIN.MITTEL      the mean colour of each leaf picture (linear, measured once)
//   GBBAUMREIN.stofffarbe(bild, laub)   → [r, g, b] the material's colour that makes a crown with that picture look like `laub` (linear)
import { GBSUEDBAUM } from './gb_suedbaum_rein.js';
import { GBSUEDLAUB } from './gb_suedlaub_rein.js';
export const GBBAUMREIN = (() => {
  const LJ = {
    eiche: { aus: 8, herbst: 8, gold: [3.6, 1.3, 0.4], braun: [3.0, 1.0, 0.4] },
    weide: { aus: -4, herbst: 10, gold: [2.8, 1.6, 0.5], braun: [2.0, 1.1, 0.5] },
    ahorn: { aus: 0, herbst: -2, gold: [4.6, 1.8, 0.4], braun: [3.2, 1.0, 0.4] },
    kirsche: { aus: 2, herbst: 0, gold: [5.4, 1.1, 0.5], braun: [3.4, 0.7, 0.4] },
    hasel: { aus: -7, herbst: 0, gold: [4.6, 1.75, 0.5], braun: [3.2, 1.05, 0.42] },
    obst: { aus: 0, herbst: 2, gold: [3.8, 1.5, 0.5], braun: [3.0, 1.0, 0.42] },
    immer: { immer: true },
  };
  // the yellow rods of a willow, the red ones of a dogwood in winter
  const GELB = [1.9, 1.62, 0.66],
    ROT = [2.5, 0.62, 0.6];
  const LOOK = {
    // ---- broadleaf trees
    tree: { form: 'kuppel', bild: 'laub_rund', laub: '#5a6e45', jahr: { aus: 2, herbst: -2, gold: [4.2, 1.7, 0.5] } },
    eiche: {
      form: 'oakA',
      laub: '#54663f',
      rinde: ['oak', 0x9a8c7a, 2, 0.9],
      jahr: LJ.eiche,
    },
    buche: {
      form: 'dom',
      bild: 'laub_rund',
      laub: '#4f6a40',
      rinde: ['birch', 0xa8aaa2, 1, 0.35],
      jahr: { aus: 4, herbst: 4, gold: [5.2, 1.5, 0.4], braun: [4.0, 1.1, 0.4] },
    },
    linde: {
      form: 'linde',
      bild: 'laub_rund',
      laub: '#687c49',
      rinde: ['oak', 0x8a8072, 3, 1],
      jahr: { aus: 0, herbst: -6, gold: [5.4, 2.1, 0.45], braun: [3.4, 1.05, 0.45] },
      bl: { id: 'winterlinde', hex: '#e4dc9a', von: 176, bis: 198 },
      tag: 186,
    },
    bergahorn: {
      form: 'kuppel',
      bild: 'laub_eiche',
      laub: '#566e3f',
      rinde: ['oak', 0x9c968a, 2, 0.8],
      jahr: LJ.ahorn,
    },
    spitzahorn: {
      form: 'kastanie',
      bild: 'laub_eiche',
      laub: '#647a42',
      rinde: ['oak', 0x86807a, 3, 1.2],
      jahr: { aus: 2, herbst: -4, gold: [6.4, 2.3, 0.3], braun: [4.6, 1.4, 0.35] },
      bl: { id: 'faulbaum', hex: '#c8d24e', von: 104, bis: 118 },
    },
    feldahorn: {
      form: 'strauchbaum',
      bild: 'laub_eiche',
      laub: '#5c7141',
      rinde: ['oak', 0x9a8468, 3, 1.4],
      jahr: { aus: 0, herbst: 4, gold: [6.0, 2.2, 0.35], braun: [4.2, 1.3, 0.35] },
    },
    esche: {
      form: 'ash',
      laub: '#5f7648',
      rinde: ['oak', 0xa09a8c, 2.5, 1.2],
      jahr: { aus: 14, herbst: -8, gruen: true },
    },
    hainbuche: {
      form: 'dom',
      bild: 'laub_rund',
      laub: '#55703a',
      rinde: ['birch', 0x8f9188, 2, 0.5],
      jahr: { aus: -2, herbst: 4, gold: [5.0, 1.9, 0.45], braun: [3.4, 1.1, 0.42] },
    },
    birch: {
      form: 'birke',
      laub: '#6d8048',
      jahr: { aus: -3, herbst: -4, gold: [4.6, 1.75, 0.5], braun: [3.2, 1.1, 0.42] },
      reisig: [0.92, 0.82, 0.74],
    },
    alder: {
      form: 'alder',
      laub: '#465c39',
      jahr: { aus: -2, herbst: 12, gruen: true, start: 0.1 },
      reisig: [0.88, 0.98, 0.92],
      bl: { id: 'schwarzerle', hex: '#8a5a50', von: 62, bis: 92 },
    },
    willow: { form: 'weide', laub: '#6b7d52', jahr: LJ.weide, reisig: [1.5, 1.38, 0.7] },
    silberweide: {
      form: 'weide',
      laub: '#7f8e74',
      rinde: ['oak', 0x8a8070, 2, 2],
      jahr: LJ.weide,
      reisig: [1.6, 1.42, 0.7],
    },
    kopfweide: { form: 'kopfweide', bild: 'laub_weide', laub: '#728455', jahr: LJ.weide, reisig: GELB },
    trauerweide: {
      form: 'trauerweide',
      bild: 'laub_weide',
      laub: '#73864a',
      jahr: { ...LJ.weide, aus: -10 },
      reisig: GELB,
    },
    salweide: {
      form: 'strauchbaum',
      bild: 'laub_rund',
      laub: '#66785a',
      jahr: { aus: 4, herbst: 6, gold: [3.0, 1.5, 0.5], braun: [2.4, 1.0, 0.45] },
      bl: { id: 'salweide', hex: '#dccb58', von: 74, bis: 104 },
      tag: 94,
    },
    espe: {
      form: 'aspen',
      bild: 'laub_rund',
      laub: '#6b7f58',
      rinde: ['birch', 0xb4b69e, 1, 1],
      jahr: { aus: 3, herbst: 0, gold: [5.4, 2.1, 0.35], braun: [3.6, 1.2, 0.4] },
    },
    pappel: {
      form: 'pappel',
      bild: 'laub_rund',
      laub: '#5c7446',
      rinde: ['oak', 0x7c766a, 2, 1.2],
      jahr: { aus: 4, herbst: -6, gold: [4.8, 1.9, 0.45], braun: [3.2, 1.1, 0.42] },
    },
    saeulenpappel: {
      form: 'saeule',
      bild: 'laub_rund',
      laub: '#556f3f',
      jahr: { aus: 4, herbst: -4, gold: [4.8, 1.9, 0.45], braun: [3.2, 1.1, 0.42] },
    },
    kastanie: {
      form: 'kastanie',
      bild: 'laub_eiche',
      laub: '#4a633a',
      jahr: { aus: -6, herbst: -16, gold: [4.0, 1.25, 0.45], braun: [3.2, 0.85, 0.4] },
      bl: { id: 'rosskastanie', hex: '#f6efe2', von: 128, bis: 150 },
      tag: 140,
    },
    robinie: {
      form: 'ash',
      laub: '#748752',
      rinde: ['oak', 0x6e5e4c, 1.4, 0.7],
      jahr: { aus: 16, herbst: -4, gold: [3.4, 1.7, 0.6], braun: [2.4, 1.1, 0.5] },
      bl: { id: 'robinie', hex: '#f8f5ea', von: 152, bis: 168 },
      tag: 160,
    },
    eberesche: {
      form: 'aspen',
      bild: 'laub_esche',
      laub: '#5f7546',
      rinde: ['birch', 0x9a948a, 1, 0.6],
      jahr: { aus: -2, herbst: -6, gold: [5.6, 1.05, 0.5], braun: [3.6, 0.7, 0.4] },
      bl: { id: 'eberesche', hex: '#f4f1e4', von: 136, bis: 156 },
      frucht: { hex: '#c8341c', von: 214, bis: 306, form: 'beeren', w: 0.18, t: 0.11, n: 5 },
      tag: 255,
    },
    vogelkirsche: {
      form: 'kuppel',
      bild: 'laub_rund',
      laub: '#587040',
      rinde: ['birch', 0x7c6456, 2, 0.8],
      jahr: LJ.kirsche,
      bl: { id: 'vogelkirsche', hex: '#fbfaf6', von: 108, bis: 123, voll: 1 },
      reisig: [1.0, 0.98, 0.86],
      tag: 116,
    },
    walnuss: {
      form: 'kirsche',
      bild: 'laub_esche',
      laub: '#697c49',
      rinde: ['oak', 0xa8a294, 2, 0.8],
      jahr: { aus: 14, herbst: -4, gold: [3.4, 1.45, 0.5], braun: [2.4, 0.9, 0.4] },
      frucht: { hex: '#6d8a3a', von: 205, bis: 275, form: 'kugel', w: 0.05, t: 0.055, n: 2.4 },
    },
    // ---- conifers
    spruce: { form: 'pine', laub: '#3d5239', jahr: LJ.immer },
    blaufichte: { form: 'pine', laub: '#62797c', jahr: LJ.immer },
    tanne: { form: 'tanne', bild: 'pine', laub: '#35493a', jahr: LJ.immer },
    kiefer: { form: 'kiefer', bild: 'pine', laub: '#56694f', jahr: LJ.immer },
    laerche: {
      form: 'laerche',
      bild: 'pine',
      laub: '#7b9052',
      jahr: { aus: -6, herbst: 24, gold: [4.4, 1.9, 0.35], braun: [3.4, 1.3, 0.35], start: 0.4 },
      reisig: [1.3, 1.1, 0.8],
      tag: 300,
    },
    thuja: { form: 'thuja', bild: 'pine', laub: '#586b3c', jahr: LJ.immer },
    eibe: {
      form: 'eibe',
      bild: 'pine',
      laub: '#2f4231',
      jahr: LJ.immer,
    },
    // ---- fruit trees, old standards
    apple: {
      form: 'apfel',
      bild: 'laub_rund',
      laub: '#61764a',
      jahr: LJ.obst,
      bl: { id: 'apfel', hex: '#f7e1e6', von: 120, bis: 136, voll: 1 },
      frucht: { hex: '#b5402a', von: 228, bis: 292, form: 'kugel', w: 0.085, t: 0.08, n: 4.5 },
      tag: 255,
    },
    birne: {
      form: 'birne',
      bild: 'laub_rund',
      laub: '#566e3e',
      jahr: { ...LJ.obst, gold: [4.6, 1.5, 0.45] },
      bl: { id: 'birne', hex: '#fbf9f2', von: 112, bis: 126, voll: 1 },
      frucht: { hex: '#b3a546', von: 232, bis: 282, form: 'kugel', w: 0.075, t: 0.11, n: 4.5 },
      tag: 255,
    },
    cherry: {
      form: 'kirsche',
      laub: '#587040',
      jahr: LJ.kirsche,
      reisig: [1.0, 0.98, 0.86],
      bl: { id: 'suesskirsche', hex: '#fbfbf6', von: 110, bis: 125, voll: 1 },
      frucht: { hex: '#8c1620', von: 172, bis: 203, form: 'beeren', w: 0.07, t: 0.07, n: 9 },
      tag: 190,
    },
    pflaume: {
      form: 'pflaume',
      bild: 'laub_rund',
      laub: '#5b6c46',
      rinde: ['oak', 0x6e645c, 2, 1.2],
      jahr: { ...LJ.obst, gold: [4.2, 1.5, 0.45] },
      bl: { id: 'zwetsche', hex: '#f8f7f0', von: 108, bis: 122, voll: 1 },
      frucht: { hex: '#3b2d58', von: 226, bis: 266, form: 'kugel', w: 0.042, t: 0.052, n: 10 },
      tag: 245,
    },
    // ---- shrubs
    busch: { form: 'ruten', laub: '#5c7044', jahr: LJ.hasel },
    hasel: {
      form: 'ruten',
      laub: '#647848',
      jahr: LJ.hasel,
      bl: { id: 'hasel', hex: '#d2c062', von: 42, bis: 84 },
    },
    holunder: {
      form: 'holler',
      laub: '#4f683c',
      jahr: { aus: -10, herbst: -3, gold: [3.6, 1.6, 0.6], braun: [2.8, 1.1, 0.5] },
      bl: { id: 'holunder', hex: '#f4f0dc', von: 150, bis: 177 },
      frucht: { hex: '#231326', von: 234, bis: 282, form: 'beeren', w: 0.18, t: 0.12, n: 3.4 },
      tag: 164,
    },
    weissdorn: {
      form: 'dorn',
      laub: '#4c623a',
      jahr: { aus: -4, herbst: 4, gold: [4.1, 1.05, 0.5], braun: [2.9, 0.7, 0.4] },
      bl: { id: 'weissdorn', hex: '#f8f5ee', von: 134, bis: 154 },
      frucht: { hex: '#8e1f1c', von: 248, bis: 335, form: 'beeren', w: 0.07, t: 0.06, n: 14 },
      tag: 146,
    },
    schlehe: {
      form: 'dorn',
      laub: '#52643e',
      jahr: { aus: 8, herbst: 4, gold: [3.6, 1.4, 0.5], braun: [2.6, 0.9, 0.4] },
      bl: { id: 'schlehe', hex: '#faf9f3', von: 98, bis: 118 },
      frucht: { hex: '#2d3652', von: 240, bis: 335, form: 'beeren', w: 0.055, t: 0.05, n: 14 },
      tag: 108,
    },
    flieder: {
      form: 'flieder',
      bild: 'laub_rund',
      laub: '#586f4c',
      jahr: { aus: -8, herbst: 6, gruen: true },
      bl: { id: 'flieder', hex: '#a583c6', von: 128, bis: 150 },
      tag: 138,
    },
    forsythie: {
      form: 'bogen',
      laub: '#667c46',
      jahr: { aus: 6, herbst: 8, gold: [3.6, 1.5, 0.5], braun: [2.6, 1.0, 0.45] },
      reisig: [1.5, 1.25, 0.75],
      bl: { id: 'forsythie', hex: '#f0cc18', von: 90, bis: 116 },
      tag: 104,
    },
    hundsrose: {
      form: 'bogen',
      laub: '#60744a',
      jahr: { aus: -1, herbst: 6, gold: [4.6, 1.35, 0.45], braun: [3.2, 0.9, 0.4] },
      bl: { id: 'hundsrose', hex: '#f4c8d0', von: 154, bis: 184 },
      frucht: { hex: '#b9281b', von: 252, bis: 350, form: 'kugel', w: 0.022, t: 0.03, n: 16 },
      tag: 168,
    },
    hartriegel: {
      form: 'holler',
      laub: '#5c7048',
      rinde: ['willow', 0xa03c30, 0.5, 2],
      jahr: { aus: 0, herbst: -4, gold: [4.6, 0.72, 0.62], braun: [3.4, 0.6, 0.5] },
      reisig: ROT,
      bl: { id: 'hartriegel', hex: '#f2efe2', von: 140, bis: 164 },
      tag: 286,
    },
    liguster: {
      form: 'dorn',
      laub: '#475f39',
      jahr: { aus: -12, herbst: 26, gruen: true, start: 0.5 },
      bl: { id: 'liguster', hex: '#f6f3e6', von: 166, bis: 190 },
      frucht: { hex: '#1f1b2a', von: 255, bis: 340, form: 'beeren', w: 0.075, t: 0.08, n: 9 },
      tag: 178,
    },
    brombeere: {
      form: 'bogen',
      laub: '#4b6039',
      jahr: { aus: -10, herbst: 34, gruen: true, start: 0.5 },
      bl: { id: 'brombeere', hex: '#f6eef0', von: 154, bis: 198 },
      frucht: { hex: '#24182a', von: 205, bis: 262, form: 'beeren', w: 0.055, t: 0.045, n: 14 },
      tag: 240,
    },
  };
  // the shapes the garden does not have. H: { karten, wuchs, borke, kraft } of garden/baum_arten.js
  const BAU = {
    // a pollard: a short thick trunk, a knob for a head, three dozen straight rods out of it
    kopfweide: {
      preset: 'Ash Medium',
      seed: 1907,
      hoch: 5,
      look: { dicht: 0.9, dunkel: 0.62, aussen: [1.12, 1.06, 0.74], moos: 1, fuss: 0.9, knoten: 3 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 1,
          children: { 0: 34 },
          angle: { 1: 36 },
          length: { 0: 9.5, 1: 15 },
          radius: { 0: 1.9, 1: 0.115 },
          sections: { 0: 9, 1: 5 },
          segments: { 0: 12, 1: 4 },
          start: { 1: 0.86 },
          taper: { 0: 0.06, 1: 0.7 },
          gnarliness: { 0: 0.05, 1: 0.05 },
          force: H.kraft(0.012, 0),
        });
        H.karten(o, 'laub_weide', 6, 5.4, 0.4, 0.12, 20);
        H.borke(o, 2, 2.4, 'willow');
      },
      nach: 'kopf',
    },
    // a weeping willow: strong limbs that rise and arch over, from them rods that bend down and hang to a man's height above the ground (the pull goes towards
    // the ground: away from the sky a thin rod would swing past the plumb line and up again)
    trauerweide: {
      preset: 'Ash Medium',
      seed: 415,
      hoch: 10,
      look: { dicht: 0.8, dunkel: 0.55, aussen: [1.12, 1.06, 0.72], karte: 0.18, moos: 0.7, fuss: 0.8, knoten: 2 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 15, 1: 19 },
          angle: { 1: 38, 2: 62 },
          length: { 0: 16, 1: 19, 2: 13.5 },
          radius: { 0: 1.9, 1: 0.5, 2: 0.24 },
          sections: { 0: 8, 1: 9, 2: 10 },
          segments: { 0: 10, 1: 6, 2: 3 },
          start: { 1: 0.56, 2: 0.24 },
          taper: { 0: 0.8, 1: 0.6, 2: 0.5 },
          gnarliness: { 0: 0.06, 1: 0.07, 2: 0.01 },
          force: { direction: { x: 0, y: -1, z: 0 }, strength: 0.052, stamm: 0 },
        });
        H.karten(o, 'laub_weide', 9, 5.2, 0.3, 0.14, 5);
        H.borke(o, 2, 2.4, 'willow');
      },
    },
    // a wide dome on a clear stem (sycamore, black poplar)
    kuppel: {
      preset: 'Oak Medium',
      seed: 1962,
      hoch: 16,
      look: { fuss: 0.6, moos: 0.5, knoten: 1, dicht: 1.6 },
      mod(o, H) {
        H.wuchs(o, {
          children: { 0: 9, 1: 5, 2: 3 },
          angle: { 1: 46, 2: 44, 3: 40 },
          length: { 0: 34, 1: 20, 2: 12, 3: 6 },
          radius: { 0: 1.5, 1: 0.6, 2: 0.6, 3: 0.9 },
          sections: { 0: 9, 1: 6, 2: 4, 3: 2 },
          segments: { 0: 10, 1: 6, 2: 4, 3: 3 },
          start: { 1: 0.36, 2: 0.24, 3: 0.12 },
          gnarliness: { 0: 0.04, 1: 0.1, 2: 0.1, 3: 0.08 },
          force: H.kraft(0.008),
        });
        H.karten(o, 'laub_eiche', 8, 4.6, 0.45, 0.05);
        o.leaves.kahl = 0.03;
        H.borke(o, 2, 0.9);
      },
    },
    // horse chestnut: a broad heavy dome from low down, big leaves in clumps
    kastanie: {
      preset: 'Oak Medium',
      seed: 1407,
      hoch: 14,
      look: { fuss: 0.7, moos: 0.6, knoten: 1, dicht: 1.9, dunkel: 0.48 },
      mod(o, H) {
        H.wuchs(o, {
          children: { 0: 11, 1: 5, 2: 3 },
          angle: { 1: 60, 2: 48, 3: 44 },
          length: { 0: 30, 1: 17, 2: 9, 3: 5 },
          radius: { 0: 1.6, 1: 0.55, 2: 0.6, 3: 0.9 },
          sections: { 0: 9, 1: 6, 2: 4, 3: 2 },
          segments: { 0: 10, 1: 6, 2: 4, 3: 3 },
          start: { 1: 0.3, 2: 0.2, 3: 0.12 },
          gnarliness: { 0: 0.03, 1: 0.1, 2: 0.1, 3: 0.1 },
          force: H.kraft(0.01),
        });
        H.karten(o, 'laub_eiche', 7, 6, 0.35, 0.05);
        H.borke(o, 2, 0.8, null, 0x8a7e70);
      },
    },
    // a closed dome down to a man's height (beech, hornbeam)
    dom: {
      preset: 'Oak Medium',
      seed: 1592,
      hoch: 16,
      look: { fuss: 0.8, moos: 0.4, dicht: 1.8, dunkel: 0.48 },
      mod(o, H) {
        H.wuchs(o, {
          children: { 0: 14, 1: 5, 2: 3 },
          angle: { 1: 44, 2: 42, 3: 42 },
          length: { 0: 36, 1: 19, 2: 10, 3: 5 },
          radius: { 0: 1.5, 1: 0.52, 2: 0.58, 3: 0.9 },
          sections: { 0: 9, 1: 6, 2: 4, 3: 2 },
          segments: { 0: 11, 1: 6, 2: 4, 3: 3 },
          start: { 1: 0.22, 2: 0.2, 3: 0.12 },
          gnarliness: { 0: 0.03, 1: 0.07, 2: 0.08, 3: 0.08 },
          force: H.kraft(0.012),
        });
        H.karten(o, 'laub_rund', 7, 4.4, 0.4, 0.05);
        H.borke(o, 1, 0.4, 'birch', 0x9c9f97);
      },
    },
    // an old apple tree: a short stem, a wide low crown of crooked boughs
    apfel: {
      preset: 'Oak Small',
      seed: 2406,
      hoch: 6,
      look: { aussen: [1.12, 1.05, 0.7], moos: 0.9, flechte: 0.9, fuss: 0.7, knoten: 2, dicht: 1.3 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 7, 1: 5, 2: 3 },
          angle: { 1: 60, 2: 48, 3: 44 },
          length: { 0: 13, 1: 15, 2: 9, 3: 5 },
          radius: { 0: 1.35, 1: 0.6, 2: 0.6, 3: 0.8 },
          sections: { 0: 6, 1: 7, 2: 4, 3: 2 },
          segments: { 0: 9, 1: 6, 2: 4, 3: 3 },
          start: { 1: 0.5, 2: 0.25, 3: 0.12 },
          gnarliness: { 0: 0.1, 1: 0.2, 2: 0.18, 3: 0.12 },
          force: H.kraft(0.006),
        });
        H.karten(o, 'laub_rund', 7, 3.2, 0.5, 0.05);
        o.leaves.kahl = 0.05;
        H.borke(o, 2, 1.6, 'willow');
      },
    },
    // a Lombardy poplar: every bough goes up along the stem
    saeule: {
      preset: 'Aspen Medium',
      seed: 777,
      hoch: 20,
      look: { fuss: 0.6, moos: 0.4, dicht: 1.5 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 46, 1: 3 },
          angle: { 1: 17, 2: 20 },
          length: { 0: 60, 1: 10.5, 2: 5 },
          radius: { 0: 1.2, 1: 0.3, 2: 0.6 },
          sections: { 0: 12, 1: 4, 2: 3 },
          segments: { 0: 8, 1: 4, 2: 3 },
          start: { 1: 0.07, 2: 0.2 },
          taper: { 0: 0.8, 1: 0.7, 2: 0.7 },
          gnarliness: { 0: 0.02, 1: 0.05, 2: 0.06 },
          force: H.kraft(0.02),
        });
        H.karten(o, 'laub_rund', 6, 3.6, 0.45, 0.05, 30);
        H.borke(o, 2, 1.2, 'oak', 0x8c867a);
      },
    },
    // several stems from low down, a loose round crown (goat willow)
    strauchbaum: {
      preset: 'Ash Medium',
      seed: 2110,
      hoch: 6,
      look: { fuss: 0.4, moos: 0.7, dicht: 1.4 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 8, 1: 5, 2: 3 },
          angle: { 1: 32, 2: 44, 3: 44 },
          length: { 0: 5, 1: 20, 2: 10, 3: 6 },
          radius: { 0: 1.3, 1: 0.62, 2: 0.55, 3: 0.7 },
          sections: { 0: 4, 1: 7, 2: 4, 3: 2 },
          segments: { 0: 8, 1: 5, 2: 4, 3: 3 },
          start: { 1: 0.15, 2: 0.3, 3: 0.15 },
          taper: { 0: 0.4, 1: 0.7, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.06, 1: 0.14, 2: 0.12, 3: 0.08 },
          force: H.kraft(0.004),
        });
        H.karten(o, 'laub_rund', 7, 3.8, 0.5, 0.05);
        H.borke(o, 1, 2, 'willow');
      },
    },
    // an old pear: a high narrow crown on a straight stem, steep boughs
    birne: {
      preset: 'Oak Medium',
      seed: 1592,
      hoch: 9,
      look: { fuss: 0.6, moos: 0.8, knoten: 2, dicht: 1.5 },
      mod(o, H) {
        H.wuchs(o, {
          children: { 0: 15, 1: 4, 2: 3 },
          angle: { 1: 36, 2: 42, 3: 44 },
          length: { 0: 42, 1: 13, 2: 7, 3: 4 },
          radius: { 0: 1.3, 1: 0.5, 2: 0.6, 3: 0.9 },
          sections: { 0: 10, 1: 5, 2: 4, 3: 2 },
          segments: { 0: 9, 1: 5, 2: 4, 3: 3 },
          start: { 1: 0.22, 2: 0.2, 3: 0.12 },
          gnarliness: { 0: 0.05, 1: 0.16, 2: 0.16, 3: 0.1 },
          force: H.kraft(0.01),
        });
        H.karten(o, 'laub_rund', 7, 3.4, 0.5, 0.05);
        o.leaves.kahl = 0.05;
        H.borke(o, 2.4, 1.4, 'oak', 0x857a6c);
      },
    },
    // lilac: a few steep stems, leaves above, bare below
    flieder: {
      preset: 'Bush 1',
      seed: 340,
      hoch: 3.5,
      look: { fuss: 0, moos: 0.3 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 9, 1: 5 },
          angle: { 1: 17, 2: 42 },
          length: { 0: 0.1, 1: 23, 2: 7 },
          radius: { 0: 0.7, 1: 0.8, 2: 0.6 },
          sections: { 0: 2, 1: 6, 2: 3 },
          segments: { 0: 4, 1: 5, 2: 3 },
          start: { 1: 0.3, 2: 0.4 },
          gnarliness: { 0: 0.1, 1: 0.1, 2: 0.12 },
          force: H.kraft(0.004),
        });
        H.karten(o, 'laub_rund', 5, 4.6, 0.4, 0.1);
        H.borke(o, 0.5, 2, 'oak', 0x8c8274);
      },
    },
    // shrubs as wide as they are high, in the hedge's leaves (a quarter of its picture: 0 hazel, 1 elder, 2 dog rose, 3 hawthorn)
    ruten: {
      preset: 'Bush 1',
      seed: 501,
      hoch: 4,
      viertel: 0,
      look: { fuss: 0, moos: 0.5 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 15, 1: 5 },
          angle: { 1: 21, 2: 42 },
          length: { 0: 0.1, 1: 25, 2: 8 },
          radius: { 0: 0.5, 1: 0.8, 2: 0.6 },
          sections: { 0: 2, 1: 6, 2: 3 },
          segments: { 0: 4, 1: 4, 2: 3 },
          start: { 1: 0.3, 2: 0.2 },
          gnarliness: { 0: 0.1, 1: 0.07, 2: 0.1 },
          force: H.kraft(-0.004),
        });
        H.karten(o, 'laub_hecke', 5, 5.6, 0.45, 0.1);
        H.borke(o, 0.5, 2);
      },
    },
    holler: {
      preset: 'Bush 1',
      seed: 1733,
      hoch: 4,
      viertel: 1,
      look: { fuss: 0, moos: 0.6 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 10, 1: 6 },
          angle: { 1: 24, 2: 48 },
          length: { 0: 0.1, 1: 23, 2: 9 },
          radius: { 0: 0.65, 1: 0.8, 2: 0.6 },
          sections: { 0: 2, 1: 7, 2: 3 },
          segments: { 0: 4, 1: 5, 2: 3 },
          start: { 1: 0.3, 2: 0.2 },
          gnarliness: { 0: 0.1, 1: 0.13, 2: 0.12 },
          force: H.kraft(-0.008),
        });
        H.karten(o, 'laub_hecke', 5, 6.2, 0.45, 0.1);
        o.leaves.kahl = 0.05;
        H.borke(o, 0.5, 2);
      },
    },
    dorn: {
      preset: 'Bush 1',
      seed: 2311,
      hoch: 4,
      viertel: 3,
      look: { fuss: 0, dicht: 1.8, dunkel: 0.5, moos: 0.6 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 8, 1: 6, 2: 2 },
          angle: { 1: 24, 2: 52, 3: 46 },
          length: { 0: 0.1, 1: 23, 2: 8, 3: 4 },
          radius: { 0: 0.75, 1: 0.8, 2: 0.55, 3: 0.6 },
          sections: { 0: 2, 1: 7, 2: 4, 3: 2 },
          segments: { 0: 4, 1: 5, 2: 3, 3: 3 },
          start: { 1: 0.3, 2: 0.1, 3: 0.2 },
          gnarliness: { 0: 0.1, 1: 0.15, 2: 0.18, 3: 0.18 },
          force: H.kraft(0.002),
        });
        H.karten(o, 'laub_hecke', 3, 4.4, 0.45, 0.1);
        o.leaves.kahl = 0.05;
        H.borke(o, 0.5, 2);
      },
    },
    // long shoots that arch over
    bogen: {
      preset: 'Bush 1',
      seed: 188,
      hoch: 2.3,
      viertel: 2,
      look: { fuss: 0, moos: 0 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 20, 1: 4 },
          angle: { 1: 34, 2: 46 },
          length: { 0: 0.1, 1: 21, 2: 6 },
          radius: { 0: 0.4, 1: 0.6, 2: 0.6 },
          sections: { 0: 2, 1: 8, 2: 3 },
          segments: { 0: 4, 1: 3, 2: 3 },
          start: { 1: 0.3, 2: 0.15 },
          gnarliness: { 0: 0.1, 1: 0.07, 2: 0.12 },
          force: H.kraft(-0.017),
        });
        H.karten(o, 'laub_hecke', 5, 4.4, 0.45, 0.08);
        H.borke(o, 0.5, 2);
      },
    },
    // Scots pine: a bare stem, reddish above, and an umbrella of clumps
    kiefer: {
      preset: 'Pine Medium',
      seed: 1818,
      hoch: 14,
      look: { dicht: 1.2, dunkel: 0.5, innen: [0.86, 0.96, 1.04], aussen: [1.12, 1.08, 0.8], moos: 0.2, fuss: 0.35 },
      mod(o, H) {
        o.type = 'deciduous';
        H.borke(o, 2, 1.2, 'pine');
        H.wuchs(o, {
          levels: 2,
          children: { 0: 13, 1: 6 },
          angle: { 1: 62, 2: 48 },
          length: { 0: 44, 1: 12.5, 2: 6 },
          radius: { 0: 1.15, 1: 0.42, 2: 0.55 },
          sections: { 0: 12, 1: 7, 2: 4 },
          segments: { 0: 9, 1: 5, 2: 3 },
          start: { 1: 0.6, 2: 0.35 },
          taper: { 0: 0.6, 1: 0.7, 2: 0.7 },
          gnarliness: { 0: 0.07, 1: 0.2, 2: 0.18 },
          force: H.kraft(0.02),
        });
        H.karten(o, 'pine', 8, 4.4, 0.3, 0.3, 50);
      },
      nach: 'kiefer',
    },
    // larch: like a spruce, but airy
    laerche: {
      preset: 'Pine Medium',
      seed: 733,
      hoch: 15,
      look: { dicht: 0.9, dunkel: 0.62, aussen: [1.14, 1.08, 0.74], moos: 0.3, fuss: 0.3, flechte: 0.8 },
      mod(o, H) {
        H.borke(o, 1.5, 1, 'pine');
        H.wuchs(o, {
          children: { 0: 62 },
          haengen: -12,
          quirl: 5,
          angle: { 1: 84 },
          length: { 0: 50, 1: 13 },
          radius: { 0: 1.0, 1: 0.26 },
          sections: { 0: 12, 1: 6 },
          segments: { 0: 8, 1: 4 },
          start: { 1: 0.14 },
          gnarliness: { 0: 0.03, 1: 0.09 },
          force: H.kraft(0.004),
        });
        H.karten(o, 'pine', 9, 2.9, 0.35, 0.12, 60);
      },
    },
    // fir: level boughs in storeys, dense, a broad cone
    tanne: {
      preset: 'Pine Medium',
      seed: 2412,
      hoch: 13,
      look: { dicht: 1.3, dunkel: 0.46, innen: [0.84, 0.95, 1.08], aussen: [1.08, 1.06, 0.88], moos: 0.3, fuss: 0.3 },
      mod(o, H) {
        H.borke(o, 1.5, 1, 'pine', 0xa8a8a4);
        H.wuchs(o, {
          children: { 0: 104 },
          quirl: 7,
          haengen: -8,
          angle: { 1: 80 },
          length: { 0: 50, 1: 14.5 },
          radius: { 0: 1.05, 1: 0.3 },
          sections: { 0: 12, 1: 5 },
          segments: { 0: 8, 1: 4 },
          start: { 1: 0.06 },
          gnarliness: { 0: 0.02, 1: 0.03 },
          force: H.kraft(0.003),
        });
        H.karten(o, 'pine', 12, 3.4, 0.25, 0.08, 52);
      },
    },
    // arborvitae: a dense spindle, every twig upright
    thuja: {
      preset: 'Pine Medium',
      seed: 51,
      hoch: 5,
      look: { dicht: 2.2, dunkel: 0.5, aussen: [1.14, 1.08, 0.76], moos: 0.2, fuss: 0.2 },
      mod(o, H) {
        H.borke(o, 1, 1, 'pine');
        H.wuchs(o, {
          children: { 0: 92 },
          angle: { 1: 28 },
          length: { 0: 40, 1: 8.6 },
          radius: { 0: 1.0, 1: 0.22 },
          sections: { 0: 8, 1: 4 },
          segments: { 0: 7, 1: 3 },
          start: { 1: 0.02 },
          gnarliness: { 0: 0.02, 1: 0.03 },
          force: H.kraft(0.02),
        });
        H.karten(o, 'pine', 6, 4.2, 0.3, 0.2, 18);
      },
    },
    // yew: broad, dark and closed down to the ground
    eibe: {
      preset: 'Pine Medium',
      seed: 1300,
      hoch: 5,
      look: { dicht: 2.0, dunkel: 0.44, innen: [0.86, 0.96, 1.05], aussen: [1.1, 1.06, 0.8], moos: 0.2, fuss: 0.3 },
      mod(o, H) {
        H.borke(o, 1, 1, 'pine', 0xb08068);
        H.wuchs(o, {
          children: { 0: 84 },
          angle: { 1: 56 },
          length: { 0: 26, 1: 13 },
          radius: { 0: 1.2, 1: 0.24 },
          sections: { 0: 7, 1: 5 },
          segments: { 0: 8, 1: 3 },
          start: { 1: 0.03 },
          gnarliness: { 0: 0.06, 1: 0.08 },
          force: H.kraft(0.006),
        });
        H.karten(o, 'pine', 9, 3.5, 0.3, 0.15, 46);
      },
    },
  };
  // ---- V55: shapes only a plan needs (gplan/gp_gehoelz_rein.js): the garden trees and shrubs of a nursery
  // (raum: false – none of its leaves are cut away in a house: what climbs belongs on its wall)
  Object.assign(BAU, {
    // a young tree as it comes from the nursery: a thin straight stem, a dozen steep shoots
    jung: {
      preset: 'Oak Small',
      seed: 812,
      hoch: 2.2,
      look: { fuss: 0, moos: 0, dicht: 1 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 11, 1: 3 },
          angle: { 1: 38, 2: 42 },
          length: { 0: 30, 1: 11, 2: 4 },
          radius: { 0: 0.42, 1: 0.42, 2: 0.6 },
          sections: { 0: 8, 1: 5, 2: 2 },
          segments: { 0: 6, 1: 4, 2: 3 },
          start: { 1: 0.42, 2: 0.2 },
          taper: { 0: 0.7, 1: 0.7, 2: 0.7 },
          gnarliness: { 0: 0.02, 1: 0.06, 2: 0.08 },
          force: H.kraft(0.02),
        });
        H.karten(o, 'laub_rund', 5, 4.4, 0.4, 0.1);
        H.borke(o, 1, 2, 'willow');
      },
    },
    // a ball grafted on a stem
    kugel: {
      preset: 'Oak Small',
      seed: 2207,
      hoch: 4.5,
      look: { fuss: 0.3, moos: 0.2, dicht: 2.2, dunkel: 0.46 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 17, 1: 6, 2: 3 },
          angle: { 1: 66, 2: 46, 3: 42 },
          length: { 0: 21, 1: 9.5, 2: 5.5, 3: 3 },
          radius: { 0: 0.8, 1: 0.36, 2: 0.55, 3: 0.7 },
          sections: { 0: 7, 1: 5, 2: 3, 3: 2 },
          segments: { 0: 8, 1: 5, 2: 3, 3: 3 },
          start: { 1: 0.6, 2: 0.2, 3: 0.1 },
          taper: { 0: 0.4, 1: 0.7, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.02, 1: 0.08, 2: 0.08, 3: 0.08 },
          force: H.kraft(0.012, 0),
        });
        H.karten(o, 'laub_rund', 6, 3.4, 0.35, 0.05);
        H.borke(o, 1.4, 1.4, 'oak', 0x8f8578);
      },
    },
    // a flowering cherry: a short stem, long boughs that rise and lean out, open in the middle – a vase
    trichter: {
      preset: 'Oak Small',
      seed: 331,
      hoch: 6,
      look: { fuss: 0.5, moos: 0.3, dicht: 1.2 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 9, 1: 6, 2: 3 },
          angle: { 1: 42, 2: 34, 3: 40 },
          length: { 0: 9, 1: 25, 2: 11, 3: 5 },
          radius: { 0: 1.25, 1: 0.6, 2: 0.5, 3: 0.7 },
          sections: { 0: 5, 1: 8, 2: 4, 3: 2 },
          segments: { 0: 9, 1: 6, 2: 4, 3: 3 },
          start: { 1: 0.62, 2: 0.28, 3: 0.15 },
          taper: { 0: 0.4, 1: 0.75, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.05, 1: 0.09, 2: 0.1, 3: 0.1 },
          force: H.kraft(-0.003, 0),
        });
        H.karten(o, 'laub_rund', 7, 3.6, 0.45, 0.05);
        H.borke(o, 1.6, 0.7, 'birch', 0x7a6456);
      },
    },
    // a Japanese maple: low, wider than high, its boughs in level storeys
    faecher: {
      preset: 'Oak Small',
      seed: 904,
      hoch: 3,
      look: { fuss: 0.4, moos: 0.5, dicht: 1.2 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 3,
          children: { 0: 9, 1: 6, 2: 3 },
          ende: { 0: 0.3, 1: 0.8 },
          angle: { 1: 60, 2: 44, 3: 40 },
          length: { 0: 9, 1: 17, 2: 8, 3: 4 },
          radius: { 0: 0.9, 1: 0.55, 2: 0.5, 3: 0.7 },
          sections: { 0: 5, 1: 8, 2: 4, 3: 2 },
          segments: { 0: 8, 1: 5, 2: 4, 3: 3 },
          start: { 1: 0.38, 2: 0.36, 3: 0.2 },
          taper: { 0: 0.4, 1: 0.75, 2: 0.7, 3: 0.7 },
          gnarliness: { 0: 0.08, 1: 0.1, 2: 0.1, 3: 0.08 },
          force: H.kraft(0.002, 0),
        });
        H.karten(o, 'laub_eiche', 4, 3.0, 0.4, 0.15, 60);
        H.borke(o, 1, 1, 'willow', 0x8a8478);
      },
    },
    // closed and leafy down to the ground: cherry laurel, holly, rhododendron, box
    dicht: {
      preset: 'Bush 1',
      seed: 1450,
      hoch: 2.4,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 2.4, dunkel: 0.42 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 27, 1: 6 },
          ende: { 0: 0.7 },
          angle: { 1: 54, 2: 50 },
          length: { 0: 11, 1: 13.5, 2: 5.5 },
          radius: { 0: 0.6, 1: 0.5, 2: 0.5 },
          sections: { 0: 5, 1: 6, 2: 3 },
          segments: { 0: 5, 1: 4, 2: 3 },
          start: { 1: 0.02, 2: 0.2 },
          gnarliness: { 0: 0.06, 1: 0.09, 2: 0.12 },
          force: H.kraft(0.016, 0),
        });
        H.karten(o, 'laub_rund', 6, 3.4, 0.35, 0.02);
        H.borke(o, 0.5, 2);
      },
    },
    // berry bushes: many stems out of the ground, spread like a hand, leaves along all of them
    beere: {
      preset: 'Bush 1',
      seed: 640,
      hoch: 1.5,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 1.7 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 20, 1: 5 },
          ende: { 0: 0.78 },
          angle: { 1: 33, 2: 44 },
          length: { 0: 0.1, 1: 19, 2: 6.5 },
          radius: { 0: 0.4, 1: 0.7, 2: 0.55 },
          sections: { 0: 2, 1: 6, 2: 3 },
          segments: { 0: 4, 1: 4, 2: 3 },
          start: { 1: 0.3, 2: 0.12 },
          gnarliness: { 0: 0.1, 1: 0.08, 2: 0.12 },
          force: H.kraft(0.003),
        });
        H.karten(o, 'laub_eiche', 5, 4.6, 0.4, 0.05);
        H.borke(o, 0.5, 2);
      },
    },
    // raspberry canes: rods straight up, each with its leaves
    stangen: {
      preset: 'Bush 1',
      seed: 77,
      hoch: 1.7,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 1.4 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 15, 1: 7 },
          angle: { 1: 10, 2: 58 },
          length: { 0: 0.1, 1: 25, 2: 3.6 },
          radius: { 0: 0.4, 1: 0.6, 2: 0.4 },
          sections: { 0: 2, 1: 7, 2: 2 },
          segments: { 0: 4, 1: 4, 2: 3 },
          start: { 1: 0.3, 2: 0.14 },
          gnarliness: { 0: 0.1, 1: 0.05, 2: 0.1 },
          force: H.kraft(-0.004),
        });
        H.karten(o, 'laub_rund', 3, 5.2, 0.4, 0.1, 50);
        H.borke(o, 0.5, 2, 'willow', 0xa08a68);
      },
    },
    // a mound of large leaves (hydrangea)
    polster: {
      preset: 'Bush 1',
      seed: 219,
      hoch: 1.4,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 2 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 30, 1: 3 },
          ende: { 0: 0.8 },
          angle: { 1: 62, 2: 36 },
          length: { 0: 4, 1: 13, 2: 4.5 },
          radius: { 0: 0.5, 1: 0.5, 2: 0.6 },
          sections: { 0: 3, 1: 6, 2: 3 },
          segments: { 0: 5, 1: 4, 2: 3 },
          start: { 1: 0.02, 2: 0.4 },
          gnarliness: { 0: 0.05, 1: 0.07, 2: 0.1 },
          force: H.kraft(0.022, 0),
        });
        H.karten(o, 'laub_rund', 5, 5.4, 0.3, 0.1);
        H.borke(o, 0.5, 2);
      },
    },
    // box: a closed ball of small leaves
    ballen: {
      preset: 'Bush 1',
      seed: 602,
      hoch: 1.2,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 2.6, dunkel: 0.42 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 44, 1: 4 },
          ende: { 0: 0.8 },
          angle: { 1: 72, 2: 52 },
          length: { 0: 13, 1: 9, 2: 3 },
          radius: { 0: 0.5, 1: 0.4, 2: 0.5 },
          sections: { 0: 5, 1: 5, 2: 2 },
          segments: { 0: 5, 1: 3, 2: 3 },
          start: { 1: 0.02, 2: 0.35 },
          gnarliness: { 0: 0.03, 1: 0.05, 2: 0.08 },
          force: H.kraft(0.018, 0),
        });
        H.karten(o, 'laub_rund', 6, 2.5, 0.25, 0.05);
        H.borke(o, 0.5, 2);
      },
    },
    // a fig: a few thick stems out of the ground, wide and open, large leaves
    feige: {
      preset: 'Bush 1',
      seed: 415,
      hoch: 3,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 1.4 },
      mod(o, H) {
        H.wuchs(o, {
          levels: 2,
          children: { 0: 11, 1: 5 },
          ende: { 0: 0.8 },
          angle: { 1: 36, 2: 46 },
          length: { 0: 0.1, 1: 21, 2: 8 },
          radius: { 0: 0.8, 1: 0.8, 2: 0.6 },
          sections: { 0: 2, 1: 7, 2: 3 },
          segments: { 0: 5, 1: 5, 2: 3 },
          start: { 1: 0.3, 2: 0.3 },
          gnarliness: { 0: 0.1, 1: 0.14, 2: 0.14 },
          force: H.kraft(0.008),
        });
        H.karten(o, 'laub_eiche', 4, 6.4, 0.35, 0.2);
        H.borke(o, 0.6, 1.4, 'birch', 0xa09a90);
      },
    },
    // a mountain pine: many stems that lie down and rise at their tips
    latsche: {
      preset: 'Pine Medium',
      seed: 1099,
      hoch: 2.4,
      raum: false,
      look: { dicht: 1.8, dunkel: 0.5, innen: [0.86, 0.96, 1.04], aussen: [1.12, 1.08, 0.8], moos: 0, fuss: 0 },
      mod(o, H) {
        o.type = 'deciduous';
        H.borke(o, 1, 1, 'pine');
        H.wuchs(o, {
          levels: 2,
          children: { 0: 24, 1: 6 },
          angle: { 1: 58, 2: 40 },
          length: { 0: 1.2, 1: 21, 2: 7 },
          radius: { 0: 0.9, 1: 0.6, 2: 0.5 },
          sections: { 0: 2, 1: 8, 2: 3 },
          segments: { 0: 6, 1: 4, 2: 3 },
          start: { 1: 0.05, 2: 0.25 },
          taper: { 0: 0.6, 1: 0.7, 2: 0.7 },
          gnarliness: { 0: 0.05, 1: 0.08, 2: 0.1 },
          force: H.kraft(0.02),
        });
        H.karten(o, 'pine', 9, 3.6, 0.3, 0.2, 42);
      },
    },
    // rods with narrow leaves: an osier, sea buckthorn
    gerte: {
      preset: 'Bush 1',
      seed: 501,
      hoch: 4,
      raum: false,
      look: { fuss: 0, moos: 0.2, dicht: 1.2 },
      mod(o, H) {
        BAU.ruten.mod(o, H);
        H.karten(o, 'laub_weide', 6, 6.4, 0.45, 0.08);
      },
    },
    // shoots that arch over, with whole sprays of leaves (butterfly bush, weigela, mock orange)
    schwung: {
      preset: 'Bush 1',
      seed: 188,
      hoch: 2.6,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 1.4 },
      mod(o, H) {
        BAU.bogen.mod(o, H);
        o.branch.children = { 0: 18, 1: 5 };
        H.karten(o, 'laub_rund', 5, 4.8, 0.45, 0.06);
      },
    },
    // what climbs: a dense column of shoots, flat enough for its wall
    kletter: {
      preset: 'Bush 1',
      seed: 501,
      hoch: 3.5,
      raum: false,
      look: { fuss: 0, moos: 0, dicht: 1.8 },
      mod(o, H) {
        H.karten(o, 'laub_eiche', 8, 4.2, 0.5);
        H.borke(o, 0.5, 2);
      },
    },
  });
  // the same wood grown from another seed: a lime is a tall closed crown, a plum stands more upright than an apple tree, a black poplar is ragged
  // (the seeds are chosen by measure: no side of a crown falls back far behind the others)
  BAU.linde = { ...BAU.dom, seed: 1222 };
  BAU.pflaume = { ...BAU.apfel, seed: 1666 };
  BAU.pappel = { ...BAU.kuppel, seed: 2203 };
  Object.assign(BAU, GBSUEDBAUM.BAU); // the Mediterranean: olive, citrus, cypress, stone pine …
  // the mean colour of the leaf pictures where there is leaf (linear) – measured once, so that nothing has to be read back from a picture in the page
  const MITTEL = {
    laub_eiche: [0.0987, 0.1764, 0.0301],
    laub_esche: [0.0904, 0.1722, 0.0275],
    laub_rund: [0.0924, 0.1724, 0.0142],
    laub_birke: [0.1191, 0.1783, 0.0303],
    laub_weide: [0.1507, 0.1997, 0.063],
    laub_hecke: [0.0855, 0.164, 0.0231],
    pine: [0.1182, 0.1805, 0.0308],
    ...GBSUEDLAUB.MITTEL,
  };
  const SATT = 0.62; // (garden/baum_licht.js: how much of a picture's saturation its material leaves)
  const linear = h =>
    [1, 3, 5].map(i => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  function stofffarbe(bild, laub) {
    const m = MITTEL[bild] || MITTEL.laub_rund,
      T = linear(laub),
      l = 0.3 * T[0] + 0.6 * T[1] + 0.1 * T[2];
    return T.map((v, i) => Math.max(0.02, l + (v - l) / SATT) / m[i]);
  }
  return { LOOK, BAU, MITTEL, SATT, linear, stofffarbe };
})();
if (typeof window !== 'undefined') window.GBBAUMREIN = GBBAUMREIN; // (the tool of the card pictures and the tests ask it)
