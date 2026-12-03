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
//   leucht  a lamp's model: part of the name of the material that glows when it is on;  flamme: … that is only there while it burns
//   passt   where it belongs: 'laube' | 'sauna' | 'schuppen' | 'glas' | 'draussen'
//   nutzen  what one does with it: [{ art, at, … }] – art 'sitzen' | 'liegen': at [x, y] the seat, eye the eyes above the thing's
//           base, yaw where one looks (degrees clockwise from the thing's front, seen from above); 'licht': at [x, y, z] the flame or
//           bulb, farbe, weite (m), staerke; 'feuer': at [x, y, z]; 'wasser': at [x, y, z], liter; 'nehmen': to be taken in the hand
//   preis   rough price in € (2026, bought new; 0: made oneself)
// Local frame of a thing (as a building's in gbau/gb_bau.js): x across, y deep with the front at +y, z up, the origin at the base centre.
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
  ];
  const ORTE = ['laube', 'sauna', 'schuppen', 'glas', 'draussen'];
  const ARTEN = ['sitzen', 'liegen', 'licht', 'feuer', 'wasser', 'nehmen'];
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
    waschhaus: 'schuppen',
    gewaechshaus: 'glas',
    orangerie: 'glas',
    fruehbeet: 'glas',
    pergola: 'draussen',
    sitzpavillon: 'draussen',
    sitzplatz: 'draussen',
    holzdeck: 'draussen',
    terrasse: 'draussen',
    garten: 'draussen',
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
      passt: [L, G, U],
      nutzen: [{ art: 'licht', at: [0, 0, -0.75], farbe: 0xffe2b8, weite: 6, staerke: 1.6 }],
      preis: 70,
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
  ];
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
      if (!Array.isArray(d.mass) || d.mass.length !== 3 || !d.mass.every(v => Number.isFinite(v) && v > 0.005 && v < 6))
        e('mass');
      if (!Array.isArray(d.passt) || !d.passt.length || !d.passt.every(p => ORTE.includes(p))) e('passt');
      if (d.dreh !== undefined && ![0, 90, 180, 270].includes(d.dreh)) e('dreh');
      if (d.skal !== undefined && !(d.skal > 0.05 && d.skal < 20)) e('skal');
      if (d.lehnt !== undefined && !(d.lehnt > 0 && d.lehnt < 45)) e('lehnt');
      if (d.decke && (d.wand || d.klein)) e('decke with wand or klein');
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
  return { KAT, ORTE, ARTEN, GRUPPE, DINGE, byId, gruppe, nach, massAus, zeile, pruefe };
})();
