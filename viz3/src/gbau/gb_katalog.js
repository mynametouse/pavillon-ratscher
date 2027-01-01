// ===================== feat/gartenbau 1: „Garten & Bau planen“ – the catalogue of garden buildings (GBKAT, pure) =====================
// Falko, 2.12.2026: „… dass der Gartenplaner diverse Optionen bekommt, um den Garten und Gartenmöbel wie z. B. Gartenlauben oder Saunen
// oder Orangerien, Beete und so weiter realistisch zu planen und anzupassen … als separater Modus …, der wirklich spezialisiert auf Garten-
// und Bauplanung liegt, um zu inspirieren und auszuprobieren … viele verschiedene realistische Optionen und Objekte“.
// A building is { typ, o } – o are its options (all optional, GBKAT.opts fills in the type's defaults and keeps every value inside its
// limits). The construction (gbau/gb_bau.js) reads only the completed options. Lengths in metres, angles in degrees.
//   w, d      footprint: width (along the front) and depth          h        wall height above the floor at the low eaves
//   dach      'sattel' | 'pult' | 'flach'                            first    'giebel' (door in the gable wall) | 'traufe'
//   neig      roof pitch                                             ueb      roof overhang
//   deck      roofing (DECKUNG)                                      wand     'deckel' | 'stulp' | 'block' | 'glas' (WAENDE)
//   farbe     finish of the facade (FARBEN)                          tuer     'einfach' | 'doppel' | 'glas' | 'doppelglas' | 'offen'
//   tuerpos   'links' | 'mitte' | 'rechts'                           fenster  'keine' | 'eins' | 'zwei' | 'band' | 'tief'
//   veranda   depth of a roofed porch in front (0 = none)            fund     foundation (FUNDAMENTE)
//   regen     gutter with a rain barrel                              innen    furnishing (the type's own, or 'leer')
import { GBFORM } from './gb_form.js'; // natur
import { GBBDAT } from './gb_budget_daten.js'; // natur-budget
import { GBMEHR } from './gb_mehr.js'; // natur
import { GBOEFFREIN } from './gb_oeffnung_rein.js'; // garten-oeffnung
import { GBLASTBAU } from './gb_last_bau.js'; // natur-last
import { GBFREI } from './gb_frei.js'; // echt-bauen baukasten
import { GBFREIBSP } from './gb_frei_beispiele.js'; // echt-bauen baukasten
import { GBGEL } from './gb_gelaende.js'; // echt-bauen gelaende: what the size of a wall or terrace follows from
export const GBKAT = (() => {
  const FARBEN = [
    { id: 'natur', name: 'Lärche natur', hex: 0xc89e6b, trim: 0xa67c4e },
    { id: 'honig', name: 'Honig lasiert', hex: 0xb07a3c, trim: 0xf1efe8 },
    { id: 'grau', name: 'Silbergrau', hex: 0x8f8d86, trim: 0x67655f },
    { id: 'schwarz', name: 'Schwarz geflämmt', hex: 0x262321, trim: 0x1b1a19 },
    { id: 'rot', name: 'Schwedenrot', hex: 0x8b2f24, trim: 0xf1efe8 },
    { id: 'ocker', name: 'Ocker', hex: 0xc8903c, trim: 0xf1efe8 },
    { id: 'gruen', name: 'Tannengrün', hex: 0x3f5a45, trim: 0xf1efe8 },
    { id: 'blau', name: 'Taubenblau', hex: 0x5f7f96, trim: 0xf1efe8 },
    { id: 'weiss', name: 'Weiß', hex: 0xeeece4, trim: 0x8f8d86 },
  ];
  // roofing: the pitch it needs (degrees) and its weight for the adviser (kg per m² of roof, with battens or substrate)
  const DECKUNG = [
    { id: 'schindel', name: 'Bitumenschindeln', min: 15, max: 85, kg: 12, eur: 14 },
    { id: 'pappe', name: 'Dachpappe', min: 2, max: 85, kg: 6, eur: 7 },
    { id: 'blech', name: 'Stehfalzblech', min: 5, max: 85, kg: 7, eur: 38 },
    { id: 'well', name: 'Wellblech', min: 8, max: 85, kg: 6, eur: 16 },
    { id: 'ziegel', name: 'Dachziegel', min: 22, max: 60, kg: 48, eur: 32 },
    { id: 'gruen', name: 'Gründach (Sedum)', min: 2, max: 15, kg: 95, eur: 55 },
    { id: 'glas', name: 'Glas', min: 15, max: 60, kg: 14, eur: 60 },
  ];
  const WAENDE = [
    { id: 'deckel', name: 'Boden-Deckel-Schalung (senkrecht)' },
    { id: 'stulp', name: 'Stülpschalung (waagerecht)' },
    { id: 'block', name: 'Blockbohlen' },
    { id: 'glas', name: 'Glas im Holzrahmen' },
  ];
  // foundations: none of the first three needs poured concrete (Falko: no large new foundations)
  const FUNDAMENTE = [
    { id: 'punkt', name: 'Punktfundamente (Betonsteine)', eur: 9 },
    { id: 'schraub', name: 'Schraubfundamente', eur: 28 },
    { id: 'platten', name: 'Gehwegplatten im Kiesbett', eur: 6 },
    { id: 'beton', name: 'Betonplatte (gegossen)', eur: 95 },
    { id: 'streifen', name: 'Streifenfundament (Beton, 80 cm tief)', eur: 62 }, // natur-budget: € per metre of strip
  ];
  const TUEREN = [
    { id: 'einfach', name: 'Brettertür' },
    { id: 'glas', name: 'Tür mit Glas' },
    { id: 'doppel', name: 'Doppeltür' },
    { id: 'doppelglas', name: 'Doppeltür mit Glas' },
  ];
  const FENSTER = [
    { id: 'keine', name: 'keine' },
    { id: 'eins', name: 'ein Fenster' },
    { id: 'zwei', name: 'zwei Fenster' },
    { id: 'band', name: 'Fensterband' },
    { id: 'tief', name: 'bodentief' },
  ];
  const DACH = [
    { id: 'sattel', name: 'Satteldach' },
    { id: 'pult', name: 'Pultdach' },
    { id: 'flach', name: 'Flachdach' },
  ];
  // ---- the types. kind: 'haus' (closed timber frame), 'offen' (roof or beams on posts). lim: [min, max] of w, d, h.
  // gr: sizes for one tap [label, w, d]. fest: options the type does not offer (fixed to its default). ----
  const H = (o = {}) =>
    Object.assign(
      {
        w: 3,
        d: 2.4,
        h: 2.05,
        dach: 'sattel',
        first: 'giebel',
        neig: 25,
        ueb: 0.3,
        deck: 'schindel',
        wand: 'deckel',
        farbe: 'natur',
        tuer: 'einfach',
        tuerpos: 'mitte',
        fenster: 'eins',
        veranda: 0,
        fund: 'punkt',
        regen: true,
        innen: 'leer',
        // garten-stile: how the wood and the roof have aged – 'neu' | 'grau' (vergraut) | 'moos' (bemoost); gbau/gb_stile.js, GB3D.mat
        alter: 'neu',
      },
      o
    );
  // (planer, F17 package 5) what heats a sauna: the wood stove it comes with, or current (gbau/gb_sauna.js)
  const OFEN = {
    k: 'ofen',
    name: 'Ofen',
    def: 'holz',
    opt: [
      { id: 'holz', name: 'Holzofen' },
      { id: 'strom', name: 'Elektro-Ofen' },
    ],
  };
  // small things and areas: size and place only
  const KLEIN_FEST = [
    'dach',
    'first',
    'neig',
    'deck',
    'wand',
    'farbe',
    'tuer',
    'tuerpos',
    'fenster',
    'veranda',
    'regen',
    'fund',
    'innen',
  ];
  // garten-wasser (V21f): which types are water – standing ('teich') or running ('lauf')
  const WASSER = {
    teich: 'teich',
    'teich-rund': 'teich',
    'teich-lang': 'teich',
    teichfrei: 'teich',
    wasserlauf: 'lauf',
  };
  // garten-wasser2: what a brook and a pond still need – no water themselves, they belong to one: 'quelle' (a spring stone),
  // 'stufe' (a weir step), 'steg' (a footbridge), 'tritt' (stepping stones); the last three are staked out as lines
  const AM_WASSER = {
    quellstein: 'quelle',
    staustufe: 'stufe',
    holzsteg: 'steg',
    trittsteine: 'tritt',
  };
  const TYPEN = [
    {
      id: 'laube',
      name: 'Gartenlaube',
      gruppe: 'Häuser',
      kind: 'haus',
      text: 'Klassisches Gartenhaus aus Holz mit Satteldach, Tür im Giebel, Fenster und Sitzecke.',
      def: H({ innen: 'laube', fenster: 'zwei', farbe: 'rot' }),
      gr: [
        ['klein', 2.4, 2.0],
        ['mittel', 3.0, 2.4],
        ['groß', 4.0, 3.0],
      ],
      lim: { w: [1.8, 6], d: [1.5, 5], h: [1.9, 2.5] },
    },
    {
      id: 'laube-veranda',
      name: 'Laube mit Veranda',
      gruppe: 'Häuser',
      kind: 'haus',
      text: 'Gartenlaube mit überdachtem Sitzplatz vor der Tür – Regen- und Sonnenschutz, Abendplatz.',
      def: H({ w: 3.4, d: 2.6, veranda: 1.8, innen: 'laube', fenster: 'zwei', tuer: 'glas', farbe: 'honig' }),
      gr: [
        ['mittel', 3.0, 2.4],
        ['groß', 3.4, 2.6],
        ['sehr groß', 4.2, 3.0],
      ],
      lim: { w: [2.4, 6], d: [2, 5], h: [1.9, 2.5] },
    },
    {
      id: 'pulthaus',
      name: 'Gartenhaus mit Pultdach',
      gruppe: 'Häuser',
      kind: 'haus',
      text: 'Modernes Gartenhaus: Pultdach, große Glastür, Fensterband – als Arbeits- oder Gästezimmer im Grünen.',
      def: H({
        w: 3.6,
        d: 2.6,
        h: 2.15,
        dach: 'pult',
        neig: 10,
        deck: 'blech',
        wand: 'stulp',
        farbe: 'schwarz',
        tuer: 'doppelglas',
        tuerpos: 'links',
        fenster: 'band',
        innen: 'laube',
      }),
      gr: [
        ['klein', 2.8, 2.2],
        ['mittel', 3.6, 2.6],
        ['groß', 4.8, 3.0],
      ],
      lim: { w: [2, 6], d: [1.8, 5], h: [2, 2.6] },
    },
    {
      id: 'kubus',
      name: 'Kubus mit Flachdach',
      gruppe: 'Häuser',
      kind: 'haus',
      text: 'Schlichter Würfel mit Flachdach – auf Wunsch mit Gründach, das Regen hält und im Sommer kühlt.',
      def: H({
        w: 3,
        d: 3,
        h: 2.3,
        dach: 'flach',
        neig: 2,
        ueb: 0.15,
        deck: 'gruen',
        wand: 'deckel',
        farbe: 'grau',
        tuer: 'glas',
        fenster: 'tief',
        innen: 'laube',
      }),
      gr: [
        ['klein', 2.4, 2.4],
        ['mittel', 3.0, 3.0],
        ['groß', 4.0, 3.2],
      ],
      lim: { w: [2, 6], d: [2, 5], h: [2, 2.6] },
    },
    {
      id: 'blockhaus',
      name: 'Blockbohlenhaus',
      gruppe: 'Häuser',
      kind: 'haus',
      text: 'Gartenhaus aus Blockbohlen mit überkreuzten Ecken – der übliche Bausatz, schnell aufgestellt.',
      def: H({
        w: 3.2,
        d: 2.6,
        wand: 'block',
        farbe: 'natur',
        tuer: 'doppelglas',
        fenster: 'eins',
        innen: 'laube',
        neig: 20,
      }),
      gr: [
        ['klein', 2.5, 2.0],
        ['mittel', 3.2, 2.6],
        ['groß', 4.2, 3.2],
      ],
      lim: { w: [2, 6], d: [1.8, 5], h: [1.9, 2.4] },
    },
    {
      id: 'schuppen',
      name: 'Geräteschuppen',
      gruppe: 'Häuser',
      kind: 'haus',
      text: 'Schmaler Schuppen für Spaten, Rechen, Schubkarre und Rasenmäher, Doppeltür über die ganze Front.',
      def: H({
        w: 2.4,
        d: 1.5,
        h: 2.0,
        dach: 'pult',
        neig: 8,
        ueb: 0.2,
        deck: 'pappe',
        tuer: 'doppel',
        fenster: 'keine',
        farbe: 'grau',
        innen: 'schuppen',
        regen: false,
      }),
      gr: [
        ['klein', 1.8, 1.2],
        ['mittel', 2.4, 1.5],
        ['groß', 3.0, 2.0],
      ],
      lim: { w: [1.5, 4], d: [1, 3], h: [1.8, 2.3] },
    },
    {
      id: 'sauna',
      name: 'Saunahaus',
      gruppe: 'Sauna',
      kind: 'haus',
      text: 'Gartensauna mit Holzofen – ohne Strom. Zwei Liegebänke, Ofen mit Steinen, Ofenrohr über Dach; die Tür geht nach außen auf.',
      def: H({
        w: 2.4,
        d: 2.2,
        h: 2.05,
        dach: 'pult',
        neig: 8,
        ueb: 0.25,
        deck: 'blech',
        wand: 'stulp',
        farbe: 'schwarz',
        tuer: 'glas',
        tuerpos: 'links',
        fenster: 'eins',
        innen: 'sauna',
        regen: false,
        ofen: 'holz',
      }),
      wahl: [OFEN],
      gr: [
        ['2 Personen', 2.0, 1.8],
        ['4 Personen', 2.4, 2.2],
        ['6 Personen', 3.0, 2.4],
      ],
      lim: { w: [1.8, 4.5], d: [1.6, 3.5], h: [2, 2.3] },
      fest: ['fenster', 'wand'],
    },
    {
      id: 'sauna-veranda',
      name: 'Sauna mit Ruheveranda',
      gruppe: 'Sauna',
      kind: 'haus',
      text: 'Saunahaus mit überdachter Veranda zum Abkühlen – Bank mit Blick in den Garten, Platz für Holz und Tauchfass.',
      def: H({
        w: 2.6,
        d: 2.2,
        h: 2.05,
        dach: 'sattel',
        first: 'giebel',
        neig: 22,
        deck: 'schindel',
        wand: 'stulp',
        farbe: 'natur',
        tuer: 'glas',
        tuerpos: 'mitte',
        fenster: 'eins',
        veranda: 1.8,
        innen: 'sauna',
        regen: false,
        ofen: 'holz',
      }),
      wahl: [OFEN],
      gr: [
        ['4 Personen', 2.6, 2.2],
        ['6 Personen', 3.0, 2.6],
      ],
      lim: { w: [2.2, 4.5], d: [1.8, 3.5], h: [2, 2.3] },
      fest: ['fenster', 'wand'],
    },
    {
      id: 'gewaechshaus',
      name: 'Gewächshaus',
      gruppe: 'Glashäuser',
      kind: 'haus',
      text: 'Glashaus im Holzrahmen mit Brüstung: Tomaten, Gurken und Anzucht – verlängert die Saison um Wochen.',
      def: H({
        w: 2.6,
        d: 3.2,
        h: 1.9,
        neig: 28,
        ueb: 0.08,
        deck: 'glas',
        wand: 'glas',
        farbe: 'weiss',
        tuer: 'glas',
        fenster: 'keine',
        innen: 'gewaechshaus',
        klima: 'hand', // (v25-roboter; by hand unless one asks: a greenhouse planned before stays what it was, look and price)
        regen: true,
        fund: 'platten',
      }),
      gr: [
        ['klein', 2.0, 2.6],
        ['mittel', 2.6, 3.2],
        ['groß', 3.2, 4.4],
      ],
      lim: { w: [1.8, 4.5], d: [1.8, 6], h: [1.7, 2.3] },
      // v25-roboter (pflege/rob_glas.js): offered by „Pflege“; a plan from before stays as it was, and the card's price is the thing's
      wahl: [
        {
          k: 'klima',
          name: 'Lüftung',
          opt: [
            {
              id: 'wachs',
              name: 'Von selbst',
              text: 'Wachs im Zylinder drückt die Dachfenster auf, wenn es warm wird, ganz ohne Strom. Dazu Schattentuch, Umluft und ein Tropfrohr im Beet.',
            },
            { id: 'hand', name: 'Von Hand', text: 'Nur die Tür. An heißen Tagen muss jemand da sein.' },
          ],
        },
      ],
      fest: ['fenster', 'wand', 'deck'],
    },
    {
      id: 'orangerie',
      name: 'Orangerie',
      gruppe: 'Glashäuser',
      kind: 'haus',
      text: 'Hohes Glashaus für Kübelpflanzen – Zitrus, Feige, Olive überwintern hell und frostfrei, im Sommer ein Gartenzimmer.',
      def: H({
        w: 4.2,
        d: 3.0,
        h: 2.6,
        dach: 'sattel',
        first: 'traufe',
        neig: 22,
        ueb: 0.15,
        deck: 'glas',
        wand: 'glas',
        farbe: 'gruen',
        tuer: 'doppelglas',
        fenster: 'keine',
        innen: 'orangerie',
        regen: true,
        fund: 'punkt',
      }),
      gr: [
        ['klein', 3.2, 2.4],
        ['mittel', 4.2, 3.0],
        ['groß', 5.4, 3.6],
      ],
      lim: { w: [2.4, 6], d: [2, 5], h: [2.2, 3] },
      fest: ['fenster', 'wand'],
    },
    {
      id: 'pergola',
      name: 'Pergola',
      gruppe: 'Offene Bauten',
      kind: 'offen',
      text: 'Pfosten und Auflagehölzer ohne Dach – für Wein, Kiwibeere oder Rosen, gibt lichten Schatten über dem Sitzplatz.',
      def: H({
        w: 3.6,
        d: 2.8,
        h: 2.3,
        dach: 'pergola',
        neig: 0,
        ueb: 0.35,
        farbe: 'natur',
        innen: 'sitz',
        regen: false,
        fund: 'punkt',
      }),
      gr: [
        ['klein', 2.6, 2.2],
        ['mittel', 3.6, 2.8],
        ['groß', 5.0, 3.2],
      ],
      lim: { w: [2, 7], d: [1.5, 5], h: [2.1, 2.8] },
      fest: ['dach', 'first', 'neig', 'deck', 'wand', 'tuer', 'tuerpos', 'fenster', 'veranda', 'regen'],
    },
    {
      id: 'sitzpavillon',
      name: 'Offener Sitzpavillon',
      gruppe: 'Offene Bauten',
      kind: 'offen',
      text: 'Dach auf Pfosten mit Kopfbändern – regensicherer Sitzplatz, rundum offen.',
      def: H({
        w: 3.2,
        d: 3.2,
        h: 2.2,
        dach: 'sattel',
        first: 'giebel',
        neig: 25,
        ueb: 0.4,
        deck: 'schindel',
        farbe: 'natur',
        innen: 'sitz',
      }),
      gr: [
        ['klein', 2.6, 2.6],
        ['mittel', 3.2, 3.2],
        ['groß', 4.2, 3.6],
      ],
      lim: { w: [2, 6], d: [2, 5], h: [2.1, 2.6] },
      fest: ['wand', 'tuer', 'tuerpos', 'fenster', 'veranda'],
    },
    // garten-anbau (V20x): lean-tos against the wall of a building that stands (gbau/gb_bau.js anbau, gbau/gb_anbau.js finds the wall).
    // an: the wall it leans on ('' – it stands free), traufe: how high its roof may reach there; both are set when it is placed.
    {
      id: 'anbau-vordach',
      name: 'Vordach am Haus',
      gruppe: 'Anbauten',
      kind: 'offen',
      anbau: 'vordach',
      text: 'Pultdach, das sich an eine Hauswand lehnt: ein Balken an der Wand, vorn Pfosten. Trockener Platz vor der Tür, für Brennholz, Fahrräder oder die Bank. Rastet an die nächste Wand und bleibt unter deren Traufe.',
      def: H({
        w: 3,
        d: 1.8,
        h: 2.1,
        dach: 'pult',
        neig: 10,
        ueb: 0.25,
        deck: 'blech',
        farbe: 'natur',
        innen: 'leer',
        an: '',
        traufe: 0,
        aufz: 0,
        gelaender: false,
        frei: false,
      }),
      gr: [
        ['klein', 2.0, 1.2],
        ['mittel', 3.0, 1.8],
        ['groß', 4.5, 2.4],
      ],
      lim: { w: [1.2, 8], d: [0.9, 4], h: [1.9, 2.8] },
      fest: ['dach', 'first', 'wand', 'tuer', 'tuerpos', 'fenster', 'veranda', 'innen', 'fund'],
    },
    {
      id: 'anbau-veranda',
      name: 'Veranda am Haus',
      gruppe: 'Anbauten',
      kind: 'offen',
      anbau: 'veranda',
      text: 'Überdachter Sitzplatz an der Hauswand: Holzdeck auf Lagerhölzern, Pultdach auf Pfosten, Geländer mit offenem Zugang. Rastet an die nächste Wand und bleibt unter deren Traufe.',
      def: H({
        w: 4,
        d: 2.4,
        h: 2.15,
        dach: 'pult',
        neig: 8,
        ueb: 0.3,
        deck: 'blech',
        farbe: 'natur',
        innen: 'leer',
        an: '',
        traufe: 0,
        aufz: 0,
        gelaender: true,
        frei: false,
      }),
      gr: [
        ['klein', 3.0, 1.8],
        ['mittel', 4.0, 2.4],
        ['groß', 5.5, 3.0],
      ],
      lim: { w: [2, 8], d: [1.5, 4], h: [1.95, 2.8] },
      fest: ['dach', 'first', 'wand', 'tuer', 'tuerpos', 'fenster', 'veranda', 'innen', 'fund'],
    },
    // garten-anbau (V20y): closed rooms built on to a house (gbau/gb_bau.js haus with the roof high at the back, raumFit): four walls of
    // their own – the back one stands against the house's wall –, the door in the front
    {
      id: 'anbau-raum',
      name: 'Raum am Haus',
      gruppe: 'Anbauten',
      kind: 'haus',
      anbau: 'raum',
      text: 'Geschlossener Anbau im Holzrahmen mit Pultdach, das vom Haus weg fällt: Abstellraum, Werkstatt oder Gästezimmer mit eigener Tür. Rastet an die nächste Wand und bleibt unter deren Dachrand; reicht dort die Höhe nicht, steht er frei davor.',
      def: H({
        w: 3,
        d: 2.4,
        h: 2.1,
        dach: 'pult',
        neig: 8,
        ueb: 0.2,
        deck: 'blech',
        wand: 'deckel',
        farbe: 'natur',
        tuer: 'einfach',
        fenster: 'eins',
        innen: 'leer',
        an: '',
        traufe: 0,
        aufz: 0,
        gelaender: false,
        frei: false,
      }),
      gr: [
        ['klein', 2.4, 1.8],
        ['mittel', 3.0, 2.4],
        ['groß', 4.2, 3.0],
      ],
      lim: { w: [1.8, 6], d: [1.5, 4], h: [1.95, 2.6] },
      fest: ['dach', 'first', 'veranda', 'innen'],
    },
    {
      id: 'anbau-wintergarten',
      name: 'Wintergarten am Haus',
      gruppe: 'Anbauten',
      kind: 'haus',
      anbau: 'raum',
      text: 'Glasanbau im Holzrahmen mit Brüstung und Glasdach: heller Sitzplatz von März bis November, Winterquartier für Kübelpflanzen. Am Giebel eines Hauses bekommt er ein Satteldach unter dem Dachüberstand, First unter First; sonst lehnt er unter der Traufe oder steht frei davor.',
      def: H({
        w: 3.6,
        d: 2.6,
        h: 2.1,
        dach: 'pult',
        neig: 15,
        ueb: 0.1,
        deck: 'glas',
        wand: 'glas',
        farbe: 'weiss',
        tuer: 'doppelglas',
        fenster: 'keine',
        innen: 'leer',
        an: '',
        traufe: 0,
        aufz: 0,
        gelaender: false,
        frei: false,
      }),
      gr: [
        ['klein', 2.8, 2.0],
        ['mittel', 3.6, 2.6],
        ['groß', 4.8, 3.2],
      ],
      lim: { w: [2.2, 6], d: [1.8, 4], h: [1.95, 2.6] },
      fest: ['dach', 'first', 'veranda', 'innen', 'fenster', 'wand'],
    },
    {
      id: 'holzlager',
      name: 'Holzlager',
      gruppe: 'Offene Bauten',
      kind: 'offen',
      text: 'Unterstand für Brennholz: Pultdach, Lattenwände für den Durchzug, das Holz liegt trocken auf Latten.',
      def: H({
        w: 3,
        d: 1.1,
        h: 1.9,
        dach: 'pult',
        neig: 10,
        ueb: 0.25,
        deck: 'well',
        farbe: 'natur',
        innen: 'holz',
        regen: false,
        latten: true,
      }),
      gr: [
        ['klein', 2.0, 0.9],
        ['mittel', 3.0, 1.1],
        ['groß', 4.5, 1.3],
      ],
      lim: { w: [1.2, 6], d: [0.7, 2], h: [1.6, 2.3] },
      fest: ['dach', 'first', 'wand', 'tuer', 'tuerpos', 'fenster', 'veranda', 'regen'],
    },
    // ---- small things of the garden (kind 'klein'): no walls, roof or door – only size and place ----
    ...[
      [
        'hochbeet',
        'Hochbeet',
        'Beet in Arbeitshöhe aus Lärchenbohlen: Gemüse und Kräuter ohne Bücken, die Erde erwärmt sich früh.',
        2,
        1,
        0.8,
        [
          ['klein', 1.2, 0.8],
          ['mittel', 2, 1],
          ['lang', 3, 1.2],
        ],
        { w: [0.8, 4], d: [0.6, 1.4], h: [0.4, 1] },
      ],
      [
        'kompost',
        'Kompost',
        'Zwei Kammern aus Latten: links sammelt sich Frisches, rechts reift der fertige Kompost für die Beete.',
        2,
        1,
        0.9,
        [
          ['eine Kammer', 1, 1],
          ['zwei Kammern', 2, 1],
          ['drei Kammern', 3, 1],
        ],
        { w: [1, 3.2], d: [0.9, 1.3], h: [0.8, 1.1] },
      ],
      [
        'feuerstelle',
        'Feuerstelle',
        'Steinring im Kiesbett mit Sitzklötzen – für den Abend am Feuer, mit Abstand zu Bäumen und Bauten.',
        3.2,
        3.2,
        0.45,
        [
          ['klein', 2.6, 2.6],
          ['mittel', 3.2, 3.2],
          ['groß', 4, 4],
        ],
        { w: [2.4, 5], d: [2.4, 5], h: [0.45, 0.45] },
      ],
      [
        'badezuber',
        'Badezuber',
        'Holzfass zum Baden unter freiem Himmel, mit Holzofen beheizt – passt neben die Sauna, kein Strom nötig.',
        2.7,
        2.7,
        1,
        [
          ['4 Personen', 2.4, 2.4],
          ['6 Personen', 2.7, 2.7],
          ['8 Personen', 3, 3],
        ],
        { w: [2.3, 3.4], d: [2.3, 3.2], h: [0.95, 1.05] },
      ],
      [
        'sitzplatz',
        'Sitzplatz',
        'Tisch und zwei Bänke auf einem Kiesbett – der einfachste Platz zum Essen im Freien.',
        3,
        2.6,
        0.75,
        [
          ['klein', 2.6, 2.2],
          ['mittel', 3, 2.6],
          ['groß', 3.6, 3],
        ],
        { w: [2.4, 5], d: [2.1, 4], h: [0.75, 0.75] },
      ],
      [
        'dusche',
        'Außendusche',
        'Dusche mit Sichtschutz aus Latten und Holzrost – das Wasser kommt sonnenwarm aus einem schwarzen Sack oder Tank.',
        1.3,
        1.3,
        2.2,
        [
          ['schmal', 1.1, 1.1],
          ['mittel', 1.3, 1.3],
        ],
        { w: [1, 1.8], d: [1, 1.8], h: [2.1, 2.3] },
      ],
    ].map(([id, name, text, w, d, h, gr, lim]) => ({
      id,
      name,
      gruppe: 'Garten und Ausstattung',
      kind: 'klein',
      text,
      def: H({ w, d, h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: id, regen: false }),
      gr,
      lim,
      fest: [
        'dach',
        'first',
        'neig',
        'deck',
        'wand',
        'farbe',
        'tuer',
        'tuerpos',
        'fenster',
        'veranda',
        'regen',
        'fund',
        'innen',
      ],
    })),
    // ---- a level timber deck (small thing) ----
    ...[
      [
        'holzdeck',
        'Holzterrasse',
        'Deck aus Lärchendielen auf Balken und Punktfundamenten – eben auch am Hang, ohne Betonplatte.',
        4,
        3,
        0.3,
        [
          ['klein', 3, 2.4],
          ['mittel', 4, 3],
          ['groß', 6, 4],
        ],
        { w: [2, 8], d: [1.6, 6], h: [0.15, 0.6] },
      ],
    ].map(([id, name, text, w, d, h, gr, lim]) => ({
      id,
      name,
      gruppe: 'Garten und Ausstattung',
      kind: 'klein',
      // garten-anbau (V20y): a terrace at the house – within reach of a wall it lies flush against it (gbau/gb_anbau.js); built as before
      anWand: true,
      text: text + ' An eine Hauswand gezogen, legt sie sich bündig an.',
      def: H({
        w,
        d,
        h,
        dach: 'pergola',
        neig: 0,
        ueb: 0,
        farbe: 'natur',
        innen: id,
        regen: false,
        an: '',
        frei: false,
      }),
      gr,
      lim,
      fest: KLEIN_FEST,
    })),
    // ---- more small things: water, sitting, playing, fire, wildlife ----
    ...[
      [
        'wassertank',
        'Wassertank',
        'Gitterbox-Tank auf einem Podest aus Kanthölzern – Regenwasser vom Dach, die Gießkanne passt unter den Hahn.',
        1.4,
        1.2,
        1.5,
        [
          ['700 l', 1.2, 1],
          ['1000 l', 1.4, 1.2],
        ],
        { w: [1.1, 1.5], d: [0.9, 1.3], h: [1.5, 1.5] },
      ],
      [
        'gartenbank',
        'Gartenbank',
        'Bank aus Lärche mit Lehne und Armauflagen – für den Platz mit dem besten Blick.',
        1.8,
        0.7,
        0.9,
        [
          ['zwei Plätze', 1.4, 0.7],
          ['drei Plätze', 1.8, 0.7],
          ['lang', 2.4, 0.7],
        ],
        { w: [1.2, 2.6], d: [0.7, 0.7], h: [0.9, 0.9] },
      ],
      [
        'schaukel',
        'Schaukel',
        'Gestell aus Kantholz mit zwei Schaukelsitzen – braucht freien Raum davor und dahinter.',
        2.8,
        2.2,
        2.3,
        [
          ['ein Sitz', 2, 2.2],
          ['zwei Sitze', 2.8, 2.2],
        ],
        { w: [1.8, 3.4], d: [2, 2.6], h: [2.1, 2.5] },
      ],
      [
        'sandkasten',
        'Sandkasten',
        'Kasten aus Lärchenbohlen mit Sitzbrettern auf den Ecken, gefüllt mit gewaschenem Spielsand.',
        2,
        2,
        0.3,
        [
          ['klein', 1.5, 1.5],
          ['mittel', 2, 2],
          ['groß', 2.5, 2.5],
        ],
        { w: [1.2, 3], d: [1.2, 3], h: [0.3, 0.3] },
      ],
      [
        'rosenbogen',
        'Rosenbogen',
        'Bogen über dem Weg mit Kletterrosen auf beiden Seiten – ein Tor in den Garten.',
        1.5,
        0.5,
        2.3,
        [
          ['schmal', 1.2, 0.5],
          ['mittel', 1.5, 0.5],
          ['breit', 1.9, 0.6],
        ],
        { w: [1.1, 2.2], d: [0.4, 0.8], h: [2.2, 2.5] },
      ],
      [
        'fruehbeet',
        'Frühbeet',
        'Kasten mit schrägem Glasdeckel: ab Februar Salat, Radieschen und Jungpflanzen, Wochen vor dem Freiland.',
        1.5,
        1,
        0.45,
        [
          ['klein', 1, 0.8],
          ['mittel', 1.5, 1],
          ['doppelt', 3, 1],
        ],
        { w: [0.8, 3.2], d: [0.7, 1.2], h: [0.45, 0.45] },
      ],
      [
        'grill',
        'Grillplatz',
        'Gemauerter Grill aus Klinkern mit Feuerwanne, Rost und Ablage – Abstand zu Holz und Bäumen halten.',
        1.6,
        0.8,
        1,
        [
          ['schmal', 1.2, 0.8],
          ['mit Ablage', 1.6, 0.8],
        ],
        { w: [1.1, 2], d: [0.7, 0.9], h: [1, 1] },
      ],
      [
        'insektenhotel',
        'Insektenhotel',
        'Nisthilfe für Wildbienen auf einem Pfosten: Hartholz mit Bohrlöchern, Schilfhalme, Lehm – sonnig und regengeschützt.',
        0.7,
        0.4,
        1.7,
        [
          ['klein', 0.5, 0.4],
          ['mittel', 0.7, 0.4],
        ],
        { w: [0.5, 1], d: [0.4, 0.4], h: [1.6, 1.9] },
      ],
    ].map(([id, name, text, w, d, h, gr, lim]) => ({
      id,
      name,
      gruppe: 'Garten und Ausstattung',
      kind: 'klein',
      text,
      def: H({ w, d, h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: id, regen: false }),
      gr,
      lim,
      fest: KLEIN_FEST,
    })),
    // ---- areas and beds (small things with fl: they lie on the ground and follow it) ----
    ...[
      [
        'rasen',
        'Rasenfläche',
        'Gemähter Rasen zum Spielen und Liegen – die Wiese drumherum darf wachsen.',
        6,
        4,
        [
          ['klein', 4, 3],
          ['mittel', 6, 4],
          ['groß', 10, 6],
        ],
        { w: [2, 16], d: [2, 12] },
      ],
      [
        'wiese',
        'Blumenwiese',
        'Margeriten, Glockenblumen, Mohn und Klee: zweimal im Jahr gemäht, blüht und summt sie von Mai bis September.',
        6,
        4,
        [
          ['klein', 4, 3],
          ['mittel', 6, 4],
          ['groß', 10, 6],
        ],
        { w: [2, 16], d: [2, 12] },
      ],
      [
        'gemuese',
        'Gemüsebeet',
        'Reihen mit Salat, Kohl, Möhren, Lauch und Bohnen; 1,20 m breite Beete mit Wegen dazwischen, Bretter als Einfassung.',
        4.2,
        2.7,
        [
          ['ein Beet', 3, 1.2],
          ['zwei Beete', 4.2, 2.7],
          ['vier Beete', 6, 5.7],
        ],
        { w: [1.5, 10], d: [1.2, 7.5] },
      ],
      [
        'stauden',
        'Staudenbeet',
        'Blühende Stauden in Gruppen auf gemulchtem Boden – Lavendel, Sonnenhut, Storchschnabel, Margeriten, Salbei, Gräser.',
        5,
        1.6,
        [
          ['Rabatte', 5, 1.6],
          ['breit', 4, 3],
          ['lang', 8, 1.6],
        ],
        { w: [1.5, 12], d: [0.8, 5] },
      ],
      [
        'kies',
        'Kiesfläche',
        'Kies oder Splitt als Sitzplatz, Stellfläche oder Weg – der Regen versickert.',
        4,
        3,
        [
          ['Weg', 6, 1.2],
          ['Platz', 4, 3],
          ['groß', 6, 5],
        ],
        { w: [1, 14], d: [0.8, 8] },
      ],
      [
        'platten',
        'Plattenterrasse',
        'Natursteinplatten im Splittbett mit offenen Fugen – eben, trocken, dauerhaft; schmal auch als Weg.',
        4,
        3,
        [
          ['Weg', 6, 1.2],
          ['Terrasse', 4, 3],
          ['groß', 6, 4],
        ],
        { w: [1, 12], d: [0.8, 8] },
      ],
      [
        'teich',
        'Gartenteich',
        'Naturteich mit Folie: flaches Ufer aus Feldsteinen, Schilf und Seerosen – Wasser für Libellen, Frösche und Vögel.',
        4,
        3,
        [
          ['klein', 3, 2],
          ['mittel', 4, 3],
          ['groß', 6, 4],
        ],
        { w: [2.5, 8], d: [1.8, 5.5] },
      ],
      // garten-wasser (V21f – Falko, 10.12.2026: „Teiche und Gewässer anlegen“): two more shapes of the pond; a pond in any shape
      // and a brook, staked out point by point (pflock: 'linie' – pieces in a row that run into each other)
      [
        'teich-rund',
        'Runder Teich',
        'Kleiner, fast runder Naturteich – der Tümpel für Molche und Libellen, auch in der Ecke eines Beets.',
        3,
        3,
        [
          ['Tümpel', 2, 2],
          ['mittel', 3, 3],
          ['groß', 4.5, 4.5],
        ],
        { w: [1.6, 6], d: [1.6, 6] },
      ],
      [
        'teich-lang',
        'Langer Teich',
        'Schmaler, langer Naturteich mit geschwungenem Ufer – am Zaun entlang, vor einer Hecke, neben dem Weg.',
        7,
        2.2,
        [
          ['kurz', 5, 2],
          ['mittel', 7, 2.2],
          ['lang', 10, 2.6],
        ],
        { w: [4, 14], d: [1.6, 4] },
      ],
      [
        'teichfrei',
        'Teich in freier Form',
        'Zum Abstecken: Punkt für Punkt entsteht ein Teich in jeder Form – jedes Stück läuft ins nächste, um Bäume und Beete herum.',
        4,
        3,
        [
          ['schmal', 4, 2.2],
          ['mittel', 4, 3],
          ['breit', 4, 4],
        ],
        { w: [1.5, 8], d: [1.6, 4.5] },
      ],
      [
        'wasserlauf',
        'Bachlauf',
        'Zum Abstecken: ein Wasserlauf mit Kiesbett und Feldsteinen – von der Quelle zum Teich, mit einer Pumpe im Kreis geführt.',
        4,
        0.9,
        [
          ['Rinnsal', 4, 0.7],
          ['Bach', 4, 0.9],
          ['breiter Bach', 4, 1.3],
        ],
        // pieces of at most 4 m: each lies level, on a slope the brook runs down in steps (as it is built: basins that hold
        // their water when the pump is off)
        { w: [1.5, 4], d: [0.6, 1.5] },
      ],
      // garten-wasser2: a spring stone – the beginning of a brook, or alone. Its size is its class: the stone, the basin under the
      // pebbles and the pump grow with the brook it feeds (gbau/gb_bau.js QUELLE)
      [
        'quellstein',
        'Quellstein',
        'Gebohrter Findling auf einem Becken unter Kies: das Wasser quillt oben heraus und läuft über den Stein – der Anfang eines Bachlaufs, oder für sich allein. Mit Pumpe, Schlauch und Becken.',
        1.4,
        1.4,
        [
          ['allein', 1, 1],
          ['für ein Rinnsal', 1.2, 1.2],
          ['für einen Bach', 1.4, 1.4],
          ['für einen breiten Bach', 1.7, 1.7],
        ],
        { w: [1, 2], d: [1, 2] },
      ],
      // garten-wasser2: a weir step, staked across the brook from bank to bank (w: its width across, d: the place it takes
      // along the brook, h: its fall – 5, 10 or 15 cm)
      [
        'staustufe',
        'Staustufe',
        'Zum Abstecken quer über den Bachlauf, von Ufer zu Ufer: Feldsteine stauen das Wasser, es fällt eine Handbreit ins nächste Becken – oberhalb der Stufe steht es höher.',
        0.9,
        0.8,
        [
          ['für ein Rinnsal', 0.7, 0.6],
          ['für einen Bach', 0.9, 0.8],
          ['für einen breiten Bach', 1.3, 1.2],
        ],
        { w: [0.6, 2], d: [0.6, 1.4], h: [0.05, 0.15] },
      ],
      // garten-wasser2: a timber footbridge, staked from bank to bank (w: its span, d: its width, h: the handrail's height
      // above the deck – below 0.5 m none) and stepping stones, staked as a line
      [
        'holzsteg',
        'Holzsteg',
        'Zum Abstecken von Ufer zu Ufer: zwei Tragbalken, quer darauf Bohlen aus Lärche – über den Bachlauf oder die schmale Stelle eines Teichs; auf Wunsch mit Handlauf.',
        2,
        0.8,
        [
          ['ohne Geländer', 2, 0.8, 0.1],
          ['mit Handlauf', 2, 0.8, 0.9],
          ['breit, mit Handlauf', 2.5, 1.1, 0.9],
        ],
        { w: [1.2, 4], d: [0.6, 1.4], h: [0.1, 1] },
      ],
      [
        'trittsteine',
        'Trittsteine',
        'Zum Abstecken: flache Natursteinplatten im Schrittmaß – durch den Rasen, durch ein Beet oder durch flaches Wasser.',
        3.1,
        0.6,
        [
          ['drei Schritte', 1.9, 0.6],
          ['fünf Schritte', 3.1, 0.6],
          ['acht Schritte', 5, 0.6],
        ],
        { w: [1.2, 8], d: [0.6, 0.6] },
      ],
      [
        'mulchweg',
        'Rindenmulchweg',
        'Weicher Weg aus Häcksel oder Rindenmulch zwischen Randhölzern – aus eigenem Schnittgut.',
        6,
        1,
        [
          ['kurz', 4, 1],
          ['mittel', 6, 1],
          ['lang', 10, 1.2],
        ],
        { w: [2, 16], d: [0.6, 2] },
      ],
    ].map(([id, name, text, w, d, gr, lim]) => ({
      id,
      name,
      gruppe: 'Flächen und Beete',
      kind: 'klein',
      fl: true,
      // garten-anbau (V20y): the stone terrace lies flush at the house wall, like the timber terrace – only platten,
      // not the lawn, the gravel, the beds or the pond
      ...(id === 'platten' && { anWand: true }),
      text: id === 'platten' ? text + ' An eine Hauswand gezogen, legt sie sich bündig an.' : text,
      def: H(
        Object.assign(
          { w, d, h: 0.1, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: id, regen: false },
          id === 'platten' && { an: '', frei: false }
        )
      ),
      gr,
      lim: Object.assign({ h: [0.1, 0.1] }, lim),
      fest: KLEIN_FEST,
      // garten-wasser (V21f): water – 'teich' standing, 'lauf' running; pflock: staked out as a line
      wasser: WASSER[id] || null,
      // (garten-wasser2: weir step, footbridge and stepping stones too)
      pflock: id === 'teichfrei' || id === 'wasserlauf' || (AM_WASSER[id] && id !== 'quellstein') ? 'linie' : null,
      amWasser: AM_WASSER[id] || null, // garten-wasser2
    })),
    // ---- hedges and fences: lines on the ground that follow it and stop the walker ----
    ...[
      [
        'hecke',
        'Schnitthecke',
        'Geschnittene Hecke aus Hainbuche oder Liguster: dicht, grün, Sichtschutz und Nistplatz – der Grenzabstand hängt von der Höhe ab.',
        6,
        0.7,
        1.6,
        [
          ['niedrig', 6, 0.6, 1],
          ['mittel', 6, 0.7, 1.6],
          ['hoch', 8, 0.9, 2],
        ],
        { w: [2, 20], d: [0.5, 1.2], h: [0.6, 3] },
      ],
      [
        'wildhecke',
        'Wildobst-Hecke',
        'Frei wachsende Hecke aus Hasel, Holunder, Hundsrose, Kornelkirsche und Aronia: Blüte, Beeren, Vögel – und dicht genug gegen Ziegen.',
        8,
        1.6,
        2.5,
        [
          ['kurz', 5, 1.4, 2.2],
          ['mittel', 8, 1.6, 2.5],
          ['lang', 14, 1.8, 3],
        ],
        { w: [3, 24], d: [1.2, 2.4], h: [1.8, 3.5] },
      ],
      [
        'zaun',
        'Staketenzaun',
        'Offener Zaun aus Kastanien- oder Lärchenstaketen an Holzpfosten – hält Tiere draußen und lässt den Blick durch.',
        6,
        0.3,
        1.1,
        [
          ['kurz', 4, 0.3, 1.1],
          ['mittel', 6, 0.3, 1.1],
          ['lang', 10, 0.3, 1.1],
        ],
        { w: [1.5, 24], d: [0.3, 0.3], h: [0.8, 1.4] },
      ],
      [
        'sichtschutz',
        'Sichtschutzwand',
        'Wand aus waagerechten Lärchenlatten zwischen Pfosten – Sichtschutz am Sitzplatz, an der Dusche, am Kompost.',
        3.6,
        0.3,
        1.8,
        [
          ['ein Feld', 1.8, 0.3, 1.8],
          ['zwei Felder', 3.6, 0.3, 1.8],
          ['drei Felder', 5.4, 0.3, 1.8],
        ],
        { w: [1.2, 12], d: [0.3, 0.3], h: [1.2, 2] },
      ],
      // garten-zaeune (V21e – Falko, 10.12.2026: „verschiedene Zäune“): six more fences and two gates
      [
        'maschendraht',
        'Maschendrahtzaun',
        'Grün ummantelter Maschendraht an Stahlrohrpfosten mit drei Spanndrähten – der übliche Grenzzaun: hält Hund und Ziege, fällt kaum auf.',
        10,
        0.3,
        1.25,
        [
          ['kurz', 5, 0.3, 1.25],
          ['mittel', 10, 0.3, 1.25],
          ['lang', 20, 0.3, 1.25],
        ],
        { w: [2, 40], d: [0.3, 0.3], h: [0.8, 2] },
      ],
      [
        'stabmatte',
        'Stabmattenzaun',
        'Doppelstabmatten aus Stahl zwischen Pfosten, anthrazit – steif, langlebig, ohne Pflege; Felder von 2,50 m.',
        7.5,
        0.3,
        1.2,
        [
          ['zwei Felder', 5, 0.3, 1.2],
          ['drei Felder', 7.5, 0.3, 1.2],
          ['sechs Felder', 15, 0.3, 1.2],
        ],
        { w: [2.5, 40], d: [0.3, 0.3], h: [0.8, 2] },
      ],
      [
        'jaegerzaun',
        'Jägerzaun',
        'Scherengitter aus halbrunden Kiefernlatten an Holzpfosten – der klassische Zaun vor dem Garten.',
        6,
        0.3,
        0.9,
        [
          ['kurz', 4, 0.3, 0.9],
          ['mittel', 6, 0.3, 0.9],
          ['lang', 10, 0.3, 0.9],
        ],
        { w: [1.5, 24], d: [0.3, 0.3], h: [0.6, 1.2] },
      ],
      [
        'lattenzaun',
        'Lattenzaun',
        'Senkrechte Bretter mit schmaler Fuge an zwei Riegeln, oben schräg geschnitten – dichter als Staketen, hält auch Blicke ab.',
        6,
        0.3,
        1.2,
        [
          ['kurz', 4, 0.3, 1.2],
          ['mittel', 6, 0.3, 1.2],
          ['lang', 10, 0.3, 1.2],
        ],
        { w: [1.5, 24], d: [0.3, 0.3], h: [0.8, 1.8] },
      ],
      [
        'koppelzaun',
        'Koppelzaun',
        'Runde Pfosten mit drei Riegeln aus Rundholz – für Weide und Ziegen, mit weitem Blick; hält ohne Draht keine kleinen Tiere.',
        8,
        0.3,
        1.2,
        [
          ['kurz', 5, 0.3, 1.2],
          ['mittel', 8, 0.3, 1.2],
          ['lang', 15, 0.3, 1.2],
        ],
        { w: [2.5, 40], d: [0.3, 0.3], h: [0.9, 1.4] },
      ],
      [
        'weidenzaun',
        'Flechtzaun aus Weide',
        'Weidenruten um Haselpfähle geflochten – Einfassung für Beete, Windschutz am Sitzplatz, Sichtschutz; hält etwa zehn Jahre.',
        4,
        0.3,
        1,
        [
          ['Beetkante', 4, 0.3, 0.4],
          ['brusthoch', 4, 0.3, 1],
          ['Sichtschutz', 4, 0.3, 1.6],
        ],
        { w: [1, 16], d: [0.3, 0.3], h: [0.3, 1.8] },
      ],
      [
        'gartentor',
        'Gartentor',
        'Ein Flügel aus Latten zwischen zwei Pfosten, mit Riegel und Bändern – zum Auf- und Zumachen, passend zu jedem Holzzaun.',
        1.2,
        0.3,
        1.1,
        [
          ['schmal', 1.1, 0.3, 1.1],
          ['normal', 1.2, 0.3, 1.1],
          ['breit, für den Aufsitzmäher', 1.4, 0.3, 1.1],
        ],
        { w: [1, 1.6], d: [0.3, 0.3], h: [0.8, 1.6] },
      ],
      [
        'einfahrtstor',
        'Einfahrtstor',
        'Zwei Flügel aus Latten an starken Pfosten – für Auto, Anhänger und Traktor; beide Flügel gehen nach innen auf.',
        3.3,
        0.3,
        1.2,
        [
          ['für das Auto', 3.3, 0.3, 1.2],
          ['für den Anhänger', 3.8, 0.3, 1.2],
          ['für den Traktor', 4.3, 0.3, 1.2],
        ],
        { w: [2.8, 4.8], d: [0.3, 0.3], h: [0.9, 1.6] },
      ],
    ].map(([id, name, text, w, d, h, gr, lim]) => ({
      id,
      name,
      gruppe: 'Hecken und Zäune',
      kind: 'klein',
      fl: true,
      tor: id === 'gartentor' || id === 'einfahrtstor', // garten-zaeune (V21e): set at once, not staked out; its leaves are doors
      text,
      def: H({ w, d, h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: id, regen: false }),
      gr,
      lim,
      fest: KLEIN_FEST,
    })),
    // ---- echt-bauen gelaende (Falko, 22.12.2026: „das ganze Gelände, also auch Landschaftsbau“): walls, terraces, steps, a sunken seat,
    // mounds, boulders – the level garden shaped locally, built as one really builds it (gb_gelaende.js; the steps: gb_gelaende_werk.js).
    // gel: which builder; wahl: choices of their own [{ k: option, name, def, opt: [{ id, name, text }] }] (opts() keeps only these);
    // fit: what follows from the others (a wall's thickness from its height) ----
    ...[
      [
        'trockenmauer',
        'Trockenmauer',
        'Mauer aus Naturstein ohne Mörtel: Lage für Lage mit versetzten Fugen, leicht nach hinten geneigt. Frei stehend mit zwei Ansichten – oder als Stütze vor einem Pflanzbeet. In den Fugen leben Eidechsen und Wildbienen.',
        { w: 4, d: 0.5, h: 0.6 },
        [
          ['Sitzmauer', 3, 0.5, 0.45],
          ['mittel', 4, 0.5, 0.6],
          ['hoch', 6, 0.6, 1],
        ],
        { w: [1, 8], d: [0.4, 3], h: [0.3, 1] },
        'linie',
        [
          {
            k: 'bauart',
            name: 'Bauart',
            def: 'frei',
            opt: [
              { id: 'frei', name: 'frei stehend', text: 'zwei Ansichten, dazwischen kleine Steine' },
              { id: 'stuetz', name: 'mit Beet dahinter', text: 'eine Ansicht, hinten angefüllt und bepflanzt' },
            ],
          },
        ],
      ],
      [
        'hangterrasse',
        'Hangterrasse',
        'Erhöhter Platz mit Stützmauern und Treppe: vorn und an den Seiten gemauert, hinten läuft das Gelände als Böschung an. Der Aushub vom Teich wird zur Terrasse.',
        { w: 5, d: 4, h: 0.5 },
        [
          ['klein', 4, 3.5, 0.35],
          ['mittel', 5, 4, 0.5],
          ['groß', 6.5, 5, 0.8],
        ],
        { w: [2, 8], d: [2, 6], h: [0.3, 1] },
        null,
        [
          {
            k: 'stuetz',
            name: 'Stützmauer',
            def: 'stein',
            opt: [
              { id: 'stein', name: 'Naturstein', text: 'Trockenmauer, 12 % geneigt' },
              { id: 'palisaden', name: 'Holzpalisaden', text: 'Rundhölzer, ein Drittel im Boden' },
              { id: 'gabionen', name: 'Gabionen', text: 'Drahtkörbe voller Steine' },
            ],
          },
          {
            k: 'belag',
            name: 'Belag',
            def: 'platten',
            opt: [
              { id: 'rasen', name: 'Rasen', text: '' },
              { id: 'kies', name: 'Kies', text: '' },
              { id: 'platten', name: 'Naturstein', text: 'Platten in Splitt' },
              { id: 'dielen', name: 'Holzdielen', text: 'auf Lagerhölzern' },
            ],
          },
          {
            k: 'treppe',
            name: 'Treppe',
            def: 'mitte',
            opt: [
              { id: 'links', name: 'links', text: '' },
              { id: 'mitte', name: 'Mitte', text: '' },
              { id: 'rechts', name: 'rechts', text: '' },
              { id: 'ohne', name: 'keine', text: '' },
            ],
          },
          {
            k: 'hinten',
            name: 'Hinten',
            def: 'bank',
            opt: [
              { id: 'bank', name: 'Böschung', text: 'Rasen, 1 : 1,5 – hinten geht man eben hinauf' },
              { id: 'mauer', name: 'Mauer', text: 'rundum gemauert' },
            ],
          },
          {
            k: 'rand',
            name: 'Kante',
            def: 'offen',
            opt: [
              { id: 'offen', name: 'offen', text: '' },
              { id: 'gelaender', name: 'Geländer', text: 'Holz, 90 cm hoch' },
            ],
          },
        ],
      ],
    ].map(([id, name, text, m, gr, lim, pflock, wahl]) => ({
      id,
      name,
      gruppe: 'Gelände',
      kind: 'klein',
      gel: id,
      text,
      def: Object.assign(
        H({ w: m.w, d: m.d, h: m.h, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: id, regen: false }),
        Object.fromEntries(wahl.map(e => [e.k, e.def]))
      ),
      gr,
      lim,
      fest: KLEIN_FEST,
      pflock,
      wahl,
    })),
  ];
  // feat/einrichtung-draussen (Falko, 20.12.2026: „Obwohl es hier die Kategorie ‚draußen‘ gibt, können diese Objekte (wie z. B.
  // Hängematten) nur innen platziert werden“): a thing of the shelf „Einrichtung“ standing on its own in the garden. No shell of its own –
  // the thing is its furnishing (o.moebel, one entry: gbau/gb_innen.js checks it, gg/gg_innen.js shows it). On no shelf:
  // gg/gg_einrichten.js sets it when a thing for outdoors is set on free ground.
  // (not in TYPEN: on no shelf, in no list of all types – only GBKAT.typ('ding') knows it)
  const DING = {
    id: 'ding',
    name: 'Ding im Garten',
    gruppe: 'Dinge im Garten',
    kind: 'klein',
    text: 'Ein Ding aus der Einrichtung, frei im Garten aufgestellt.',
    def: H({ w: 1, d: 1, h: 1, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', regen: false }),
    gr: [['passend', 1, 1]],
    lim: { w: [0.3, 12.9], d: [0.3, 12.9], h: [0.1, 12.9] }, // (v65-dinge: a slackline, a flagpole; F20: a house out of a picture)
    fest: KLEIN_FEST,
  };
  // echt-bauen baukasten (Falko, 22.12.2026: „selbst aus Teilen bauen“): a building put together freely from posts, beams, boards, stones,
  // ropes, glass … – its parts are its options (o.teile: gbau/gb_frei.js checks and builds them), its size is their outline. On its own
  // shelf „Selbst bauen“ (gg/gg_frei.js), not in the list of all types.
  const FREI = {
    id: 'frei',
    name: 'Eigener Bau',
    gruppe: 'Selbst gebaut',
    kind: 'klein',
    text: 'Aus einzelnen Teilen frei zusammengesetzt: Pfosten, Balken, Bretter, Steine, Seile, Glas – geprüft, ob es hält.',
    def: H({ w: 1, d: 1, h: 1, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', regen: false, teile: [] }),
    gr: [],
    lim: { w: [0.3, 40], d: [0.3, 40], h: [0.05, 14] },
    fest: KLEIN_FEST,
  };
  TYPEN.push(...GBMEHR.typen(H, KLEIN_FEST)); // natur: types in files of their own (gb_mehr.js)
  // (natur-aussen: strings of lights – they hang on trees, houses and posts and are drawn by gg/gg_dinge_kette.js)
  const BY = new Map([...TYPEN, DING, FREI, ...GBMEHR.allein(H, KLEIN_FEST)].map(t => [t.id, t]));
  // garten-wasser (V21f): 'teich' | 'lauf' | null for a type's id
  const wasser = id => (BY.get(id) || {}).wasser || null;
  // garten-wasser2: 'quelle' | 'stufe' | 'steg' | 'tritt' | null – what belongs to a water
  const amWasser = id => (BY.get(id) || {}).amWasser || null;
  const idsOf = L => new Set(L.map(e => e.id));
  const OK = {
    farbe: idsOf(FARBEN),
    deck: idsOf(DECKUNG),
    wand: idsOf(WAENDE),
    fund: idsOf(FUNDAMENTE),
    tuer: idsOf(TUEREN),
    fenster: idsOf(FENSTER),
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r1 = v => Math.round(v * 10) / 10;
  // the complete options of a building: the type's defaults, the given ones where valid, sizes inside the type's limits (10 cm steps)
  // echt-bauen: what a winter garden is filled with – the roof, the walls, the parapet, the floor (gbau/gb_wg.js builds them)
  const WG = {
    wgdach: [
      { id: 'steg', name: 'Stegplatten', text: 'leicht und bruchfest – richtig unter Bäumen' },
      { id: 'vsg', name: 'Sicherheitsglas (VSG)', text: 'klar, aber schwer und teuer' },
    ],
    wgwand: [
      { id: 'fluegel', name: 'Alte Fensterflügel', text: 'jeder wird vermessen, die Felder richten sich danach' },
      { id: 'glas', name: 'Neues Glas', text: 'große klare Scheiben' },
      { id: 'steg', name: 'Stegplatten', text: 'günstig, hell, nicht klar' },
    ],
    wgbruest: [
      { id: 'holz', name: 'Bretter', text: 'aus eigenem Holz' },
      { id: 'stein', name: 'Klinker', text: 'speichert Wärme, braucht ein Streifenfundament' },
      { id: 'ohne', name: 'keine', text: 'bis zum Boden offen verglast' },
    ],
    wgboden: [
      { id: 'platten', name: 'Platten in Splitt', text: 'trocken, wasserfest, speichert Wärme' },
      { id: 'dielen', name: 'Holzdielen', text: 'warm am Fuß, braucht Luft darunter' },
      { id: 'kies', name: 'Kies', text: 'einfach, gut für Pflanzen' },
    ],
  };
  // … and the shape of the house at a wall as gbau/gb_passung.js measured it: plain numbers, nothing else gets into a plan
  const n2 = (v, a, b) => (Number.isFinite(v) ? Math.round(clamp(v, a, b) * 1000) / 1000 : null);
  function wirtOk(q) {
    if (!q || !['giebel', 'traufe', 'flach'].includes(q.art) || !Array.isArray(q.uk)) return null;
    const uk = q.uk
      .filter(e => Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1]))
      .slice(0, 120)
      .map(e => [n2(e[0], -9, 9), n2(e[1], 0, 9)]);
    if (uk.length < 2) return null;
    const f = q.first && [q.first.x, q.first.z, q.first.tan].every(Number.isFinite) ? q.first : null;
    return {
      art: q.art,
      vor: n2(q.vor, 0, 3) || 0,
      uk,
      first: f ? { x: n2(f.x, -9, 9), z: n2(f.z, 0, 9), tan: n2(f.tan, 0, 3) } : null,
      wandOk: n2(q.wandOk, 0, 9) || 0,
      oeff: (Array.isArray(q.oeff) ? q.oeff : [])
        .filter(e => e && [e.a, e.b, e.s, e.h].every(Number.isFinite))
        .slice(0, 12)
        .map(e => ({ a: n2(e.a, -9, 9), b: n2(e.b, -9, 9), s: n2(e.s, 0, 5), h: n2(e.h, 0, 5), tuer: !!e.tuer })),
    };
  }
  // v25-haerte: what of a thing's options has to be kept (full: as opts gave them): what differs from the type's own – and what would come back as something
  // else. The type's own value need not be the usual one for what was chosen: a hut with a saddle roof of 25° changed to a mono-pitch roof of 25° was
  // kept without its pitch and came back with 10°, a chestnut fence of 1.05 m with 1 m
  function knapp(typ, full) {
    const D = BY.get(typ).def,
      r = {};
    for (const k of Object.keys(full)) if (full[k] !== D[k]) r[k] = full[k];
    const w = opts(typ, r);
    for (const k of Object.keys(full)) if (!(k in r) && w[k] !== full[k]) r[k] = full[k];
    return r;
  }
  function opts(typ, o = {}) {
    const T = BY.get(typ);
    if (!T) return null;
    const D = T.def,
      fest = new Set(T.fest || []),
      r = Object.assign({}, D);
    const num = (k, a, b) => {
      if (Number.isFinite(o[k])) r[k] = clamp(o[k], a, b);
    };
    num('w', ...T.lim.w);
    num('d', ...T.lim.d);
    num('h', ...T.lim.h);
    // natur: a free form (gb_form.js) – the box is the form's, whatever w and d say
    if (T.frei) {
      const f = GBFORM.ok(o.f, T.frei) || GBFORM.ok(T.form ? T.form(r) : null, T.frei);
      if (f) Object.assign(r, { f }, GBFORM.mass(f));
      if (o.skizze === true) r.skizze = true; // natur-flaechen: its outline is being drawn at this moment – never kept (gg/gg_zeichnen.js)
    }
    const f0 = r.f;
    if (T.ok) T.ok(o, r); // natur-versorgung: a type keeps and cleans further options of its own
    // (v25-haerte: a type that straightened its line – a pipe turns in elbows – has the box of the straight one, now and when it is read again)
    if (T.frei && r.f && r.f !== f0) Object.assign(r, GBFORM.mass(r.f));
    r.w = r1(r.w);
    r.d = r1(r.d);
    r.h = Math.round(r.h * 20) / 20;
    // garten-listen: the year and the state of a planned thing (gbau/gb_projekte.js) pass through
    if (Number.isInteger(o.jahr) && o.jahr >= 2000 && o.jahr <= 2100) r.jahr = o.jahr;
    if (o.stand === 'idee' || o.stand === 'geplant' || o.stand === 'gebaut') r.stand = o.stand;
    for (const k of ['farbe', 'deck', 'wand', 'fund', 'tuer', 'fenster'])
      if (!fest.has(k) && OK[k].has(o[k])) r[k] = o[k];
    if (T.kind === 'haus' || T.id === 'sitzpavillon' || T.dachwahl) {
      if (!fest.has('dach') && ['sattel', 'pult', 'flach'].includes(o.dach)) r.dach = o.dach;
      if (!fest.has('first') && ['giebel', 'traufe'].includes(o.first)) r.first = o.first;
    }
    if (!fest.has('tuerpos') && ['links', 'mitte', 'rechts'].includes(o.tuerpos)) r.tuerpos = o.tuerpos;
    if (!fest.has('neig') && Number.isFinite(o.neig)) r.neig = o.neig;
    // another roof than the type's own and no pitch given: that roof's usual pitch
    else if (r.dach !== D.dach) r.neig = r.dach === 'pult' ? 10 : 25;
    if (r.dach === 'flach') r.neig = 2;
    else if (r.dach === 'pult') r.neig = clamp(Math.round(r.neig), 5, 25);
    else if (r.dach === 'sattel') r.neig = clamp(Math.round(r.neig), 15, 45);
    // (v25-haerte: in steps of 5 cm; the type's own stays what it is, none on a bench: what was kept once comes back as it was)
    if (Number.isFinite(o.ueb) && o.ueb !== D.ueb) r.ueb = clamp(Math.round(o.ueb * 20) / 20, 0.05, 0.6);
    if (!fest.has('veranda') && Number.isFinite(o.veranda)) r.veranda = o.veranda <= 0 ? 0 : clamp(r1(o.veranda), 1, 3);
    // a mono-pitch roof rises towards the porch: gently
    if (r.veranda > 0 && r.dach === 'pult') r.neig = Math.min(r.neig, 12);
    // a porch needs the roof to run forward: gable in front, or a mono-pitch or flat roof
    if (r.veranda > 0 && r.dach === 'sattel') r.first = 'giebel';
    if (!fest.has('regen') && typeof o.regen === 'boolean') r.regen = o.regen;
    if (!fest.has('innen') && (o.innen === 'leer' || o.innen === D.innen)) r.innen = o.innen;
    // garten-stile: the age of houses and open buildings (small things, areas, hedges stay new)
    if ((T.kind === 'haus' || T.kind === 'offen') && ['neu', 'grau', 'moos'].includes(o.alter)) r.alter = o.alter;
    // natur-last: what was made stronger against snow and storm (gbau/gb_last_bau.js)
    const stark = GBLASTBAU.norm(o.stark, T);
    if (stark) r.stark = stark;
    // echt-bauen gelaende: the choices of a wall, a terrace … (T.wahl), and what follows from them: a free wall is as thick as its height
    // asks, a wall with a bed behind it as deep as the bank needs
    for (const e of T.wahl || []) if (e.opt.some(q => q.id === o[e.k])) r[e.k] = o[e.k];
    if (T.rein) T.rein(o, r, T); // natur-linien: a type's own options, checked by itself (the gate of a line)
    if (T.gel) GBGEL.passe(T.gel, r);
    // natur-flaechen, natur-haeuser: what a type of its own file sees to, what follows from its choices (a round house is as deep as it is wide)
    if (T.passe) T.passe(r, o);
    // garten-innen (to the end mark): the loose furniture (gbau/gb_innen.js) – things { d, x, y, az, z } in the building's own frame,
    // kept when each is well formed (which things exist and where they may stand GBINNEN decides); einr: the set when there is no list
    if (Array.isArray(o.moebel)) {
      const cm = v => Math.round(v * 100) / 100;
      r.moebel = o.moebel
        .filter(
          e =>
            !!e &&
            typeof e.d === 'string' &&
            /^[a-z0-9-]{1,40}$/.test(e.d) &&
            [e.x, e.y].every(v => Number.isFinite(v) && Math.abs(v) < 12)
        )
        .slice(0, 80)
        .map(e => {
          const q = {
            d: e.d,
            x: cm(e.x),
            y: cm(e.y),
            az: Number.isFinite(e.az) ? ((Math.round(e.az) % 360) + 360) % 360 : 90,
          };
          if (Number.isFinite(e.z) && e.z > 0 && e.z < 4) q.z = cm(e.z);
          return q;
        });
    }
    if (typeof o.einr === 'string' && /^[a-z]{2,16}(-[2-9])?$/.test(o.einr)) r.einr = o.einr; // natur-innen: '-2': another variant
    // natur-innen: walls, ceiling, floor inside, the colours of the cloths, the light of the evening
    for (const k of ['iw', 'ik', 'ib', 'is', 'il'])
      if (typeof o[k] === 'string' && /^[a-z]{2,12}$/.test(o[k])) r[k] = o[k];
    // planer „Ideen“: a loose thing's own colours – its cloth, the small cloths on it, its timber (gg/gg_dinge_ton.js)
    for (const k of ['ts', 'ta', 'th']) if (typeof o[k] === 'string' && /^[0-9a-f]{6}$/.test(o[k])) r[k] = o[k];
    // garten-innen end
    // garten-anbau (V20x): the wall a lean-to leans on and the height its roof may reach there (gbau/gb_anbau.js sets both); the
    // veranda's railings
    // (V20y) a terrace that lies against a wall: the wall, and frei
    if (T.anWand) {
      r.frei = o.frei === true;
      r.an = !r.frei && typeof o.an === 'string' && /^[a-z0-9:_-]{1,24}$/i.test(o.an) ? o.an : '';
    }
    if (T.anbau) {
      r.an = typeof o.an === 'string' && /^[a-z0-9:_-]{1,24}$/i.test(o.an) ? o.an : '';
      r.traufe =
        r.an && Number.isFinite(o.traufe) && o.traufe > 0.5 && o.traufe < 9 ? Math.round(o.traufe * 100) / 100 : 0;
      // aufz: the house's roof 30 cm inside the wall's line, where it rises behind the wall (a lean-to may be set on it)
      r.aufz =
        r.traufe && Number.isFinite(o.aufz) && o.aufz > r.traufe && o.aufz < 9 ? Math.round(o.aufz * 100) / 100 : 0;
      r.gelaender = T.anbau === 'veranda' ? o.gelaender !== false : false;
      // frei: it shall stand free although a wall is near (set with Alt held)
      r.frei = o.frei === true;
      if (r.frei) r.an = '';
      r.neig = clamp(Math.round(r.neig), 5, 20);
      // echt-bauen: how a room meets its house (form: 'pult' under the eaves, 'giebel' a saddle roof under the house's verge, 'frei' a joint
      // before the roof's overhang; '' not chosen yet), the joint's width, the house's shape there as measured (gbau/gb_passung.js)
      // (passung: 'auf' too – a canopy or veranda on the house's roof; all of it only while it leans on a house)
      const FO = ['pult', 'giebel', 'frei'].concat(T.anbau === 'raum' ? [] : ['auf']);
      if (r.an && FO.includes(o.form)) r.form = o.form;
      if (FO.includes(o.formw)) r.formw = o.formw; // the form Falko chose himself
      if (r.an && Number.isFinite(o.fuge)) r.fuge = Math.round(clamp(o.fuge, 0, 3) * 100) / 100;
      if (r.an && ['hoehe', 'weg', 'schmal', 'glas', 'blech', 'offen'].includes(o.warum)) r.warum = o.warum; // why it stands before it
      if (r.an && o.giebel === true) r.giebel = true; // … the house has a gable where more would fit
      const wi = r.an ? wirtOk(o.wirt) : null;
      if (wi) r.wirt = wi;
      // (passung: taken back to a width that fits – wn: the wished one, wg: the one given for it; another width set by hand is a new wish)
      for (const [k, n, g] of [
        ['w', 'wn', 'wg'],
        ['d', 'dn', 'dg'],
      ])
        if (r.an && Number.isFinite(o[n]) && Math.abs(o[g] - r[k]) < 0.01 && o[n] > r[k] + 0.05) {
          r[n] = r1(clamp(o[n], ...T.lim[k]));
          r[g] = r[k];
        }
      // wa: a winter garden whose width was never set by hand: as wide as the gable and a path to the neighbours allow
      if (T.id === 'anbau-wintergarten' && o.wa === true && (!Number.isFinite(o.wg) || Math.abs(o.wg - r.w) < 0.01)) {
        r.wa = true;
        if (Number.isFinite(o.wg)) r.wg = r.w;
        if (Number.isFinite(o.dg) && Math.abs(o.dg - r.d) < 0.01) r.dg = r.d; // (and its depth)
      }
      if (T.id === 'anbau-wintergarten')
        for (const [k, L] of Object.entries(WG)) if (L.some(e => e.id === o[k])) r[k] = o[k];
    }
    // glass on the roof only over glass walls; a double door needs the width
    if (r.deck === 'glas' && r.wand !== 'glas') r.deck = D.deck === 'glas' ? 'schindel' : D.deck;
    if ((r.tuer === 'doppel' || r.tuer === 'doppelglas') && r.w < 2.2)
      r.tuer = r.tuer === 'doppel' ? 'einfach' : 'glas';
    // garten-oeffnung: the windows and doors of a house set one by one (oeff: [{ art, w, a, b }] – gbau/gb_oeffnung_rein.js keeps each
    // inside its wall); without the list the presets tuer, tuerpos and fenster rule as before – and again as soon as another set of
    // windows or place of the door is chosen (oeffv: the presets the list was made under). durch: the passage of a room built on
    // into its house (gbau/gb_anbau.js reads it from the house's wall)
    // echt-bauen baukasten: the parts of a free building, checked; its size is their outline (the building's middle is their middle –
    // gg/gg_frei.js keeps it so); nutz: how many people it is worked out for (2 kN/m², or 4 for many)
    if (T.id === 'frei') {
      r.teile = GBFREI.norm(o.teile);
      const h = GBFREI.huelle(r.teile);
      r.w = Math.ceil(Math.max(0.3, 2 * Math.max(-h[0], h[1])) * 10 - 1e-6) / 10;
      r.d = Math.ceil(Math.max(0.3, 2 * Math.max(-h[2], h[3])) * 10 - 1e-6) / 10;
      r.h = Math.max(0.1, Math.round(h[5] * 100) / 100);
      r.ueb = 0;
      if (typeof o.name === 'string' && o.name.trim()) r.name = o.name.trim().slice(0, 40);
      if (o.nutz === 4) r.nutz = 4;
      if (['neu', 'grau', 'moos'].includes(o.alter)) r.alter = o.alter;
    }
    // natur-waerme: boarded inside over its insulation (vs/vs_waerme_ort.js sets it while an insulation stands in the house)
    if (T.kind === 'haus' && o.innenhaut === true && r.wand !== 'glas' && r.innen !== 'sauna') r.innenhaut = true;
    if (T.kind === 'haus') {
      const oe = o.oeffv === GBOEFFREIN.stand(r) ? GBOEFFREIN.norm(o.oeff, r, T) : null,
        du = T.anbau === 'raum' ? GBOEFFREIN.durchNorm(o.durch, r) : null;
      if (oe) {
        r.oeff = oe;
        r.oeffv = o.oeffv;
      }
      if (du) r.durch = du;
    }
    GBBDAT.opts(T, o, r); // natur-budget: wood, base, copper, shutters … and the budget itself
    return r;
  }
  const typ = id => BY.get(id) || null;
  const nameOf = (L, id) => (L.find(e => e.id === id) || {}).name || id;
  // ---------------- ready-made groups to try out („um zu inspirieren“): [type, x, y in the group's frame (m), turn (°), options] ----------------
  // The group's frame is a building's: its front (local +y) looks to az − 90°. Every part stays a part of its own afterwards.
  const VORLAGEN = [
    {
      id: 'saunaplatz',
      name: 'Saunaplatz',
      text: 'Sauna mit Ruheveranda, Badezuber mit Abstand zum Holz, Außendusche und ein weicher Weg dorthin.',
      az: 270,
      items: [
        ['sauna-veranda', 0, 0, 0, {}],
        ['badezuber', 4.9, 1.6, 0, {}],
        ['dusche', -2.6, 1.2, 0, {}],
        ['mulchweg', 0, 6.1, 90, {}],
      ],
    },
    {
      id: 'gemuesegarten',
      name: 'Gemüsegarten',
      text: 'Gewächshaus mit der langen Seite zur Sonne, zwei Hochbeete in Nord-Süd-Richtung, zwei Gemüsebeete, Kompost, Wassertank, ein Weg.',
      az: 270,
      items: [
        ['gewaechshaus', 0, 0, 90, {}],
        ['gemuese', 4.8, 0.1, 0, {}],
        ['hochbeet', -2.9, -1.2, 90, {}],
        ['hochbeet', -2.9, 1.2, 90, {}],
        ['kompost', 4.8, -3.2, 0, {}],
        ['mulchweg', 2, 2.5, 0, {}],
        ['wassertank', -2.9, -3.5, 0, {}],
      ],
    },
    {
      id: 'feierabend',
      name: 'Feierabendplatz',
      text: 'Laube mit Veranda nach Westen in die Abendsonne, Feuerstelle mit Abstand davor, Staudenbeet und Brennholz zur Hand.',
      az: 0,
      items: [
        ['laube-veranda', 0, 0, 0, {}],
        ['feuerstelle', 0, 9.8, 0, {}],
        ['stauden', -4.2, 1, 90, {}],
        ['holzlager', 4.3, -0.4, 0, {}],
      ],
    },
    {
      id: 'orangerie',
      name: 'Orangerie mit Terrasse',
      text: 'Die Glasfront nach Süden, davor eine Plattenterrasse mit Pergola, links und rechts Staudenbeete.',
      az: 270,
      items: [
        ['orangerie', 0, 0, 0, {}],
        ['platten', 0, 3.8, 0, { w: 6, d: 4.4 }],
        ['pergola', 0, 4.3, 0, {}],
        ['stauden', -4.1, 3.8, 90, {}],
        ['stauden', 4.1, 3.8, 90, {}],
      ],
    },
    {
      id: 'werkhof',
      name: 'Holz und Geräte',
      text: 'Geräteschuppen, Holzlager und Kompost um eine Kiesfläche – trocken, aufgeräumt, mit der Schubkarre erreichbar.',
      az: 270,
      items: [
        ['schuppen', 0, 0, 0, {}],
        ['holzlager', 3.8, -0.2, 0, {}],
        ['kompost', -2.9, 0, 0, {}],
        ['kies', 1.9, 2.4, 0, { w: 6.4, d: 3 }],
      ],
    },
    // (asked for by this name by whoever has a house: a roof on four posts, as big as such roofs for one car are sold; such: more words for the search)
    {
      id: 'carport',
      name: 'Carport',
      text: 'Gründach auf vier Pfosten über Kies, 3,20 × 5 m: für ein Auto oder für Fahrräder und Brennholz.',
      such: 'Garage Stellplatz Parkplatz Auto Unterstand Fahrrad Einfahrt',
      az: 270,
      items: [
        [
          'sitzpavillon',
          0,
          0,
          0,
          { w: 3.2, d: 5, h: 2.4, dach: 'pult', neig: 5, ueb: 0.25, deck: 'gruen', innen: 'leer' },
        ],
        ['kies', 0, 0.25, 0, { w: 3.6, d: 5.5 }],
      ],
    },
    {
      id: 'naturgarten',
      name: 'Blumenwiese mit Teich',
      text: 'Zwei Streifen Blumenwiese, dazwischen ein Mulchweg, an einem Ende ein Sitzplatz, am anderen ein Teich mit Bank – wenig Arbeit, viel Leben.',
      az: 270,
      items: [
        ['wiese', 0, -2.6, 0, { w: 10, d: 4 }],
        ['wiese', 0, 2.6, 0, { w: 10, d: 4 }],
        ['mulchweg', 0, 0, 0, { w: 10, d: 1.2 }],
        ['sitzplatz', 6.8, 0, 0, {}],
        ['teich', -7.4, 0, 0, {}],
        ['gartenbank', -7.4, 2.6, 180, {}],
      ],
    },
  ];
  // echt-bauen baukasten: the kit's examples are groups of one thing ('frei-podest', …) – set, previewed and measured like the others
  const FREIVOR = new Map(
    GBFREIBSP.BEISPIELE.map(e => [
      'frei-' + e.id,
      { id: 'frei-' + e.id, name: e.name, text: e.text, az: 270, e, items: null },
    ])
  );
  const freiVor = id => {
    const V = FREIVOR.get(id) || null;
    if (V && !V.items)
      V.items = [
        ['frei', 0, 0, 0, { teile: GBFREIBSP.baue(V.e.id), name: V.e.id === 'leer' ? 'Eigener Bau' : V.name }],
      ];
    return V;
  };
  const vorlage = id => VORLAGEN.find(v => v.id === id) || GBMEHR.gruppen.find(v => v.id === id) || freiVor(id); // natur-bach: corners at the brook
  return {
    TYPEN,
    VORLAGEN,
    FARBEN,
    DECKUNG,
    WAENDE,
    FUNDAMENTE,
    TUEREN,
    FENSTER,
    DACH,
    opts,
    knapp,
    typ,
    nameOf,
    vorlage,
    wasser,
    amWasser, // garten-wasser2
    WG, // echt-bauen: the choices of a winter garden (roof, walls, parapet, floor)
  };
})();
