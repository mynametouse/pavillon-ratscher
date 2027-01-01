// ===================== entwurf 15: a large plot in parts, each with a use of its own (ENTBEREICH, pure) =====================
// Falko, 28.12.2026, 17:09: „also in großen gärten ist die ausstauttung aus den vorlagen sehr dünn, nur ein paar wege und wenige beete ohne nutzung des raum …“
// A house garden has rooms, a large plot has parts: what one tends every day lies at the house (that is drawn as it always was), farther out the uses get larger and calmer. Here stands which
// parts there are, how large each has to be, what it wants of its place, and how the land is shared out among them without a rest. What stands in them: entwurf_ausbau.js.
//   ENTBEREICH.ARTEN                 [{ id, name, kurz, farbe, m2: [smallest, right, largest], dehnt, … }]        ENTBEREICH.finde(id)
//   ENTBEREICH.ab                    from so many square metres of garden on a plot has parts
//   ENTBEREICH.hausgarten(m2)        how many square metres stay with the house
//   ENTBEREICH.programm(L, K, W, m2, vorgabe, land) → [{ art, m2, will }]     which parts, and how large     will: somebody asked for it (W.bereiche: { id: true | false }), land: the mask they share
//   ENTBEREICH.teile(L, Q)           → { zonen: [{ art, m, m2, Z (mask), … }], nr: cell → index + 1, schnitte }     Q: { land: mask, dT, sicht, tief(m), form, zonen: programme, haupt: the kind of part that holds its main corner, spiegel, saat }
//   ENTBEREICH.fasst(m2, r, haupt)   is a part of so many square metres large enough for a ready-made corner of this radius?
//     a part somebody has moved or fixed: { …, ort: [u, v], fest: mask }
import { ENTFORM } from './entwurf_form.js';
export const ENTBEREICH = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2)),
    zufall = (i, k) => {
      const v = Math.sin(i * 127.1 + k * 311.7 + 1.9) * 43758.5453;
      return v - Math.floor(v);
    };
  // m2: what it needs at least, what does it good, and where more of it would only be more work; dehnt: how much of what is left over it takes
  // lage(f): how well a place suits it (f: the place in numbers, see felder()), about 0 … 1;   mag: which others it likes beside it, which not
  // hang: [up to so steep it is no trouble, from so steep on it does not go] (metres of fall per metre); what else the lie of the land means for it, each 0 … 1, less than 0 it shuns:
  // steil: steep ground nobody can use otherwise, sonn: a slope towards the sun, senke: a hollow, where water and cold air gather, grund: the lowest ground of all, hoch: high up, with a view
  // (water after a cloudburst is f.nass)
  // (on a very large plot the bell of every wish has long run out: what one goes to every day still leans towards the house)
  const nah = d => clamp(1 - d / 130, 0, 1);
  const ARTEN = [
    {
      id: 'nutz', name: 'Küchengarten', kurz: 'Gemüse, Kräuter und Beeren in Beeten, mit Gewächshaus', farbe: '#c9b08a', m2: [130, 260, 640], dehnt: 0,
      lage: f => 0.42 * clamp((f.so - 4) / 7, 0, 1) + 0.42 * glocke(f.dT, 15, 22) + 0.4 * nah(f.dT) + 0.08 * (1 - f.sicht) - 0.7 * f.nass - 0.55 * f.baum - 0.3 * f.bach,
      hang: [0.05, 0.16], sonn: 0.25, senke: -0.2,
      mag: { werk: 0.35, obst: 0.6, feld: 0.7, tiere: 0.4, stauden: 0.2 },
    },
    {
      id: 'obst', name: 'Obstwiese', kurz: 'Hochstämme im Gras: Äpfel, Birnen, Kirschen, Zwetschen', farbe: '#bcd58a', m2: [260, 800, 3200], dehnt: 1,
      lage: f => 0.5 * clamp((f.so - 5) / 7, 0, 1) + 0.25 * glocke(f.dT, 45, 45) + 0.25 * (1 - f.nass) - 0.3 * f.krone,
      hang: [0.16, 0.42], steil: 0.15, sonn: 0.12, senke: -0.25,
      mag: { nutz: 0.6, tiere: 0.7, wiese: 0.4 },
    },
    {
      id: 'wiese', name: 'Blumenwiese', kurz: 'Hohes Gras voller Blüten, mit gemähtem Pfad und einer Lichtung', farbe: '#c5d98a', m2: [260, 900, 7000], dehnt: 1.5,
      lage: f => 0.4 * clamp((f.so - 4) / 7, 0, 1) + 0.3 * clamp(f.dT / 60, 0, 1) + 0.3 * f.sicht - 0.3 * f.krone,
      hang: [0.22, 0.6], steil: 0.22, sonn: 0.1,
      mag: { teich: 0.4, wald: 0.4, obst: 0.3 },
    },
    {
      id: 'teich', name: 'Teichgarten', kurz: 'Ein Naturteich mit Steg, Schilf und einem Platz am Ufer', farbe: '#9cc9dd', m2: [170, 460, 1500], dehnt: 0.25,
      lage: f => 0.5 * f.tief + 0.7 * f.nass + 0.25 * glocke(f.so, 8, 4) + 0.25 * f.sicht - 0.7 * f.baum - 0.8 * f.bach,
      hang: [0.025, 0.09], senke: 0.3, grund: 1.1,
      mag: { ruhe: 0.9, wiese: 0.4, wald: 0.2, spiel: -1, werk: -0.8, tiere: -0.3 },
    },
    {
      id: 'wald', name: 'Wäldchen', kurz: 'Lichte Bäume, ein weicher Pfad, eine Hängematte im Schatten', farbe: '#9dbf86', m2: [260, 700, 6000], dehnt: 1,
      lage: f => 0.3 * f.nord + 0.4 * f.krone + 0.25 * clamp(f.dT / 60, 0, 1) + 0.15 * f.schau + 0.15 * f.rand,
      hang: [0.4, 1.2], steil: 0.35, sonn: -0.15, senke: 0.05,
      mag: { wild: 0.6, wiese: 0.3, gast: 0.4 },
    },
    {
      id: 'spiel', name: 'Spielwiese', kurz: 'Sand, Schaukel, Hügel und Platz zum Rennen, vom Haus zu sehen', farbe: '#ecd9a4', m2: [160, 360, 900], dehnt: 0.12,
      lage: f => 0.38 * glocke(f.dT, 24, 18) + 0.4 * nah(f.dT) + 0.25 * f.sicht + 0.2 * glocke(f.so, 8, 5) + 0.1 * (1 - f.laut) - 0.3 * f.nass - 0.3 * f.tor - 0.6 * f.bach,
      hang: [0.06, 0.18], senke: -0.05,
      mag: { fest: 0.4, stauden: 0.1, teich: -1, werk: -0.8, ruhe: -0.8 },
    },
    {
      id: 'fest', name: 'Festwiese', kurz: 'Feuer, lange Tafel und Lichter für warme Abende', farbe: '#b7d37f', m2: [190, 380, 900], dehnt: 0.15,
      lage: f => 0.35 * clamp(f.ab / 3.2, 0, 1) + 0.26 * glocke(f.dT, 30, 22) + 0.2 * nah(f.dT) + 0.25 * (1 - f.schau) + 0.1 * f.sicht - 0.3 * f.nass - 0.3 * f.laut - 0.4 * f.bach,
      hang: [0.05, 0.15], senke: -0.05,
      mag: { wiese: 0.4, spiel: 0.3, stauden: 0.3, teich: 0.3, werk: -0.7, tiere: -0.6 },
    },
    {
      id: 'stauden', name: 'Staudengarten', kurz: 'Große Beete zum Hindurchgehen, von Mai bis November in Blüte', farbe: '#d9a9b8', m2: [170, 340, 900], dehnt: 0.12,
      lage: f => 0.42 * glocke(f.dT, 14, 18) + 0.3 * nah(f.dT) + 0.28 * clamp((f.so - 4) / 7, 0, 1) + 0.22 * f.sicht - 0.4 * f.nass,
      hang: [0.08, 0.28], sonn: 0.12,
      mag: { fest: 0.3, ruhe: 0.2, nutz: 0.2, werk: -0.8, tiere: -0.4 },
    },
    {
      id: 'tiere', name: 'Hühnergarten', kurz: 'Stall, Auslauf unter Sträuchern, jeden Morgen frische Eier', farbe: '#cfd9a0', m2: [130, 260, 700], dehnt: 0.1,
      lage: f => 0.32 * glocke(f.dT, 45, 28) + 0.2 * nah(f.dT) + 0.35 * (1 - f.schau) + 0.3 * (1 - f.sicht) - 0.3 * f.nass - 0.5 * f.bach,
      hang: [0.12, 0.3],
      mag: { obst: 0.8, nutz: 0.4, werk: 0.5, feld: 0.4, ruhe: -1, fest: -0.6, gast: -0.5 },
    },
    {
      id: 'weide', name: 'Weide', kurz: 'Ein paar Schafe halten das Gras kurz, Zaun und Unterstand stehen bereit', farbe: '#b9cf85', m2: [900, 1600, 6000], dehnt: 0.9,
      lage: f => 0.4 * clamp(f.dT / 60, 0, 1) + 0.3 * (1 - f.schau) + 0.3 * (1 - f.nass),
      hang: [0.22, 0.5], steil: 0.15,
      mag: { obst: 0.6, tiere: 0.6, werk: 0.3, ruhe: -0.4 },
    },
    {
      id: 'ruhe', name: 'Saunagarten', kurz: 'Sauna, Badezuber und Liegen, vor Blicken geschützt', farbe: '#d2c2a4', m2: [120, 210, 420], dehnt: 0,
      lage: f => 0.42 * (1 - f.schau) + 0.3 * clamp(f.ab / 3.2, 0, 1) + 0.2 * glocke(f.dT, 38, 24) + 0.08 * f.rand - 0.3 * f.laut - 0.4 * f.nass - 0.35 * f.baum - 0.5 * f.bach,
      hang: [0.06, 0.2], hoch: 0.1, senke: -0.1,
      mag: { teich: 1, wald: 0.4, spiel: -0.9, werk: -0.9, tiere: -1 },
    },
    {
      id: 'gast', name: 'Gästeplatz', kurz: 'Ein Schäferwagen am Feuer: Schlafen zwischen Wiese und Bäumen', farbe: '#c9b79a', m2: [230, 320, 600], dehnt: 0,
      lage: f => 0.42 * (1 - f.schau) + 0.3 * glocke(f.dT, 55, 30) + 0.18 * clamp(f.mo / 3.5, 0, 1) + 0.1 * f.rand - 0.3 * f.laut - 0.4 * f.nass - 0.4 * f.bach,
      hang: [0.07, 0.2], hoch: 0.12,
      mag: { wald: 0.6, teich: 0.5, wiese: 0.4, werk: -0.8, tiere: -0.4, spiel: -0.3 },
    },
    {
      id: 'werk', name: 'Werkhof', kurz: 'Schuppen, Holz, Kompost und Platz zum Arbeiten, nah am Tor', farbe: '#cfc6b4', m2: [90, 160, 360], dehnt: 0,
      lage: f => 0.45 * f.tor + 0.3 * (1 - f.sicht) + 0.15 * (1 - clamp(f.so / 12, 0, 1)) + 0.1 * f.rand + 0.5 * f.torweit - 0.45 * f.baum - 0.5 * f.nass - 0.5 * f.bach,
      hang: [0.035, 0.12],
      mag: { nutz: 0.35, tiere: 0.4, feld: 0.4, ruhe: -1, stauden: -0.7, fest: -0.6 },
    },
    {
      id: 'feld', name: 'Acker und Schnittblumen', kurz: 'Kartoffeln, Kürbisse, Mais und Sträuße in langen Reihen', farbe: '#d5bd83', m2: [160, 420, 1600], dehnt: 0.3,
      lage: f => 0.5 * clamp((f.so - 5) / 7, 0, 1) + 0.3 * glocke(f.dT, 42, 34) + 0.2 * (1 - f.sicht) - 0.7 * f.nass - 0.6 * f.baum,
      hang: [0.06, 0.15], sonn: 0.12,
      mag: { nutz: 0.8, werk: 0.5, obst: 0.4, tiere: 0.3 },
    },
    {
      id: 'wild', name: 'Wilde Ecke', kurz: 'Hecke, Totholz und Steine: Hier wohnen Igel, Vögel und Eidechsen', farbe: '#a7b983', m2: [110, 380, 5000], dehnt: 0.7,
      lage: f => 0.4 * clamp(f.dT / 70, 0, 1) + 0.3 * f.rand + 0.2 * f.nass + 0.15 * (1 - clamp(f.so / 12, 0, 1)) + 0.1 * (1 - f.sicht),
      hang: [0.6, 1.5], steil: 0.4, sonn: -0.05, senke: 0.1,
      mag: { wald: 0.8, teich: 0.3, wiese: 0.3, fest: -0.3, stauden: -0.4 },
    },
  ]; // prettier-ignore
  const BY = new Map(ARTEN.map(a => [a.id, a])),
    finde = id => BY.get(id) || null,
    // half the width of the room each cannot do without (metres from its middle to its edge)
    RAUM = { nutz: 3.4, feld: 4, spiel: 4, fest: 3.8, teich: 4, tiere: 3.4, werk: 2.8, ruhe: 3, gast: 3, stauden: 2.4, obst: 2.2 }; // prettier-ignore

  // from here on there are parts; below that a garden is one room beside the other, as it was
  const ab = 1300;
  const hausgarten = m2 => clamp(430 + 0.07 * m2, 520, 950);

  // what the themes of the library (entwurf_vorlagen.js) make of a large plot: how much each likes a part, over what its rooms and its planting say anyway
  const THEMA = {
    waldgarten: { obst: 0.95, wald: 0.85, wild: 0.6, wiese: 0.6, nutz: 0.5, stauden: 0.15, fest: 0.3, teich: 0.3, feld: 0, tiere: 0.25, weide: 0.1, ruhe: 0.1, gast: 0.25 },
    naturgarten: { teich: 0.95, wiese: 1, wild: 0.85, obst: 0.6, wald: 0.6, stauden: 0.35, fest: 0.35, werk: 0.25, feld: 0, tiere: 0.1, weide: 0.15, ruhe: 0.1, gast: 0.2 },
    familiengarten: { spiel: 1, fest: 0.85, obst: 0.65, wiese: 0.6, nutz: 0.55, tiere: 0.45, wald: 0.5, teich: 0.05, stauden: 0.35, feld: 0.1, weide: 0.1, ruhe: 0.1, gast: 0.25 },
    abendgarten: { fest: 1, stauden: 0.8, wiese: 0.7, teich: 0.55, ruhe: 0.55, wald: 0.5, nutz: 0.3, feld: 0, tiere: 0, weide: 0, gast: 0.3 },
    selbstversorger: { nutz: 1, obst: 0.95, feld: 0.9, tiere: 0.75, werk: 0.75, wiese: 0.5, weide: 0.35, fest: 0.3, stauden: 0.2, wald: 0.3, teich: 0.15, ruhe: 0.1, gast: 0.1 },
    bauerngarten: { nutz: 0.95, obst: 0.9, tiere: 0.7, stauden: 0.6, wiese: 0.6, werk: 0.55, weide: 0.5, feld: 0.5, fest: 0.4, wald: 0.3, teich: 0.3, wild: 0.25, ruhe: 0.05, gast: 0.15 },
    rosengarten: { stauden: 1, wiese: 0.65, obst: 0.55, wald: 0.5, fest: 0.45, teich: 0.45, nutz: 0.35, feld: 0, tiere: 0, weide: 0.1, ruhe: 0.2, gast: 0.15 },
    wassergarten: { teich: 1, wiese: 0.8, wald: 0.6, stauden: 0.5, wild: 0.5, ruhe: 0.45, fest: 0.4, nutz: 0.3, feld: 0, tiere: 0, weide: 0.1, gast: 0.3 },
    tafelgarten: { fest: 1, nutz: 0.7, obst: 0.65, stauden: 0.6, wiese: 0.6, feld: 0.35, wald: 0.4, tiere: 0.1, weide: 0.1, teich: 0.3, ruhe: 0.15 },
    haengematte: { wald: 1, wiese: 0.95, wild: 0.7, obst: 0.6, teich: 0.35, fest: 0.25, nutz: 0.2, stauden: 0.15, feld: 0, tiere: 0, weide: 0.2, ruhe: 0.3, gast: 0.3 },
    modern: { wiese: 0.85, stauden: 0.7, wald: 0.65, teich: 0.6, fest: 0.5, ruhe: 0.5, nutz: 0.35, feld: 0, tiere: 0, weide: 0.05, obst: 0.5, gast: 0.1 },
    landhaus: { stauden: 1, wiese: 0.7, obst: 0.7, teich: 0.6, wald: 0.6, nutz: 0.55, fest: 0.45, feld: 0.1, tiere: 0.2, weide: 0.35, ruhe: 0.15, gast: 0.2 },
    mediterran: { stauden: 0.9, obst: 0.85, fest: 0.75, wiese: 0.7, nutz: 0.5, wald: 0.4, ruhe: 0.3, teich: 0.2, feld: 0, tiere: 0.1, weide: 0.1, gast: 0.2 },
    japanisch: { teich: 1, wald: 0.9, stauden: 0.55, wiese: 0.5, obst: 0.4, ruhe: 0.45, wild: 0.3, nutz: 0.2, fest: 0.15, feld: 0, tiere: 0, weide: 0, gast: 0.2, werk: 0.25 },
    skandinavisch: { ruhe: 1, wald: 0.95, wiese: 0.75, fest: 0.7, teich: 0.6, wild: 0.5, obst: 0.45, gast: 0.45, nutz: 0.3, feld: 0, tiere: 0.05, weide: 0.1 },
  }; // prettier-ignore
  // which parts a ready-made corner (entwurf_ecken.js) belongs into, the best first; one that is not here, or one that wants to be near the door, stays in the house garden
  const ECKEN = {
    feuerplatz: ['fest'], grillabend: ['fest'], kaffeetafel: ['fest'], musikecke: ['fest'], kino: ['fest'], boule: ['fest', 'wiese'], kerzentisch: ['stauden', 'fest'], sueden: ['stauden', 'fest'],
    kinderecke: ['spiel'], teich: ['teich'], sterne: ['wiese'], picknick: ['wiese', 'obst'], 'insel-hummel': ['wiese', 'wild'], bienenplatz: ['obst', 'wiese'], 'insel-apfel': ['obst'], 'insel-nuss': ['obst', 'wald'],
    'insel-beeren': ['nutz', 'obst'], leseecke: ['obst', 'stauden', 'wiese'], haengematte: ['wald', 'obst'], 'insel-pilz': ['wald'], 'insel-schatten': ['wald'], trockenmauer: ['stauden'], rosenbogen: ['stauden'],
    abendbank: ['stauden', 'wiese', 'teich'], winter: ['stauden'], schaeferwagen: ['gast'], werkbank: ['werk'], kompostecke: ['werk'], bachbank: ['wiese', 'wild'],
  }; // prettier-ignore

  // what an idea has a liking for (0 … 1): its own field `bereiche`, or what its rooms, its filling, its planting and its language say
  const GRUND = { nutz: 0.55, obst: 0.6, wiese: 0.85, teich: 0.5, wald: 0.55, spiel: 0.3, fest: 0.55, stauden: 0.55, tiere: 0.12, weide: 0.05, ruhe: 0.28, gast: 0.18, werk: 0.4, feld: 0.1, wild: 0.4 }; // prettier-ignore
  function neigung(K) {
    const G = { ...GRUND },
      P = K.programm || {},
      mehr = (id, v) => (G[id] = clamp(G[id] + v, 0, 1)),
      F = K.fuell || [],
      R = K.raeume || [],
      so = (K.pflanz && K.pflanz.sonne) || [];
    F.forEach((a, i) => G[a] !== undefined && mehr(a, i ? 0.12 : 0.25));
    // (a room an idea sets early is one it cares for)
    for (const [r, z] of [
      ['kueche', 'nutz'],
      ['wasser', 'teich'],
      ['spiel', 'spiel'],
      ['feuer', 'fest'],
      ['hof', 'werk'],
    ]) {
      // prettier-ignore
      const i = R.indexOf(r);
      if (i >= 0) mehr(z, 0.14 - 0.04 * i);
    }
    if (P.gemueseMal) {
      mehr('nutz', 0.5);
      mehr('feld', 0.6);
      mehr('tiere', 0.45);
      mehr('werk', 0.25);
    }
    if (P.wasser) mehr('teich', 0.3);
    if (P.feuer) mehr('fest', 0.2);
    if (P.obst) mehr('obst', 0.2);
    if (P.haus === 'sauna') mehr('ruhe', 0.6);
    if (P.pflege === 1) {
      mehr('wild', 0.35);
      mehr('wald', 0.25);
      mehr('stauden', -0.4);
    }
    if (K.sprache === 'fluss') mehr('teich', 0.15);
    if (K.sprache === 'achse' || K.sprache === 'gerade') mehr('stauden', 0.2);
    if (so.includes('rosen') || so.includes('lavendel')) mehr('stauden', 0.25);
    // (the part its first corner belongs into has to be there, or the garden is not about what it says)
    (K.ecken || []).forEach(([id], i) => ECKEN[id] && mehr(ECKEN[id][0], i ? 0.08 : 0.3));
    return Object.assign(G, THEMA[K.id] || {}, K.bereiche || {});
  }

  // what the soil means for the parts, added to the liking: a bog bears no orchard, and where there is rock nobody ploughs
  const ERDE = {
    sand: { wiese: 0.1, wild: 0.05, teich: -0.1, feld: -0.05 },
    ton: { teich: 0.12, feld: -0.05, spiel: -0.05 },
    moor: { teich: 0.25, wild: 0.2, wald: 0.1, obst: -0.4, nutz: -0.1, feld: -0.1, weide: -0.1 },
    stein: { feld: -0.1, wild: 0.15, weide: 0.05, wiese: 0.1, teich: -0.15 },
    wasser: { teich: 0.15, wild: 0.1, obst: -0.15, spiel: -0.05 }, // the ground water stands high, or the rain does not drain away
  };
  // how the land lies: how many square metres of it are flat enough for each kind, how much of it is steep, whether there is a hollow
  function gelaende(L, land) {
    const H = L.relief,
      q2 = L.R.q * L.R.q,
      O = [];
    let [senke, nass] = [0, 0];
    for (let k = 0; k < land.length; k++) {
      if (!land[k]) continue;
      if (H) {
        O.push(H.steil[k]);
        if (H.senke[k] > 0.45 && H.steil[k] < 0.08) senke += q2;
      }
      if (L.nass && L.nass[k] > 0.4) nass += q2;
    }
    O.sort((a, b) => a - b);
    const bis = s => {
      let [p, q] = [0, O.length];
      while (p < q) {
        const m = (p + q) >> 1;
        if (O[m] <= s) p = m + 1;
        else q = m;
      }
      return p * q2;
    };
    return { da: !!H, bis: H ? bis : () => land.length * q2, steil: H ? 1 - bis(0.2) / (O.length * q2 || 1) : 0, senke, nass }; // prettier-ignore
  }

  // which parts there are, and how large. Few large ones and some small ones, never a row of equal fields
  function programm(L, K, W, m2, vorgabe, land) {
    // (somebody has shared out the land himself: his parts, his sizes)
    if (vorgabe) return vorgabe.map(z => ({ ...z }));
    const G = neigung(K),
      will = W.bereiche || {},
      // (whoever has little time gets fewer and larger ones)
      n = clamp(Math.round((W.pflege < 2 ? 0.9 : 1.1) * Math.sqrt(m2 / 100)), 2, 13),
      A = [];
    if (W.natur) for (const id of ['wiese', 'wild', 'teich']) G[id] = clamp(G[id] + 0.25, 0, 1);
    if (W.pflege < 2) for (const id of ['stauden', 'nutz', 'feld']) G[id] *= 0.5;
    if (W.kinder) G.teich *= 0.15;
    if (L.site.bach || (L.site.reserve || []).length) G.teich *= 0.5;
    // (a yard only where nobody has a shed yet)
    if (W.schuppen === false) G.werk *= 0.45;
    // (sheep want somebody every day of the year: a pasture only for an idea that is about animals, however well the slope would suit it. Else a meadow lies there, mown twice a year)
    if (!will.weide && G.weide < 0.3) G.weide = 0;
    // the land has a say of its own: what has to lie level needs level ground, what is steep becomes wood, orchard and meadow, a hollow asks for water
    const E = L.erde || {},
      erde = [E.art, E.stein && 'stein', E.nass && 'wasser'].filter(Boolean);
    for (const e of erde) for (const [id, v] of Object.entries(ERDE[e] || {})) if (G[id] > 0.05) G[id] = clamp(G[id] + v, 0, 1); // prettier-ignore
    const H = land ? gelaende(L, land) : null,
      eben = {};
    if (H && H.da)
      for (const a of ARTEN) {
        const da = H.bis(0.55 * a.hang[0] + 0.45 * a.hang[1]);
        if (a.steil && G[a.id] > 0.05) G[a.id] = clamp(G[a.id] + 0.9 * a.steil * H.steil, 0, 1);
        else if (da < 0.5 * a.m2[0]) G[a.id] *= 0.12;
        else if (da < 1.3 * a.m2[0]) G[a.id] *= 0.7;
        // (no larger than the ground that suits it, and a rim of what lies round it)
        eben[a.id] = Math.max(a.m2[0], 1.25 * da);
      }
    if (H && G.teich > 0.05 && (H.senke > 60 || H.nass > 60)) G.teich = clamp(G.teich + 0.25, 0, 1);
    for (const a of ARTEN) {
      if (will[a.id] === false) continue;
      const w = !!will[a.id];
      if (!w && (G[a.id] < 0.2 || m2 < a.m2[0] * 2.2)) continue;
      A.push({ art: a.id, will: w, g: w ? 2 + G[a.id] : G[a.id] });
    }
    A.sort((a, b) => b.g - a.g);
    // so many as the land bears: every one gets what it needs, and at least one large calm area is among them
    const aus = [];
    let voll = 0;
    for (const a of A) {
      const k = finde(a.art);
      if (!a.will && aus.length >= n) continue;
      // (open water and a place for small children want a fence between them: of the two a garden gets the one its idea likes better, unless somebody asked for the other as well)
      if (!a.will && ((a.art === 'spiel' && aus.some(x => x.art === 'teich')) || (a.art === 'teich' && aus.some(x => x.art === 'spiel')))) continue; // prettier-ignore
      if (aus.length && voll + k.m2[0] > m2 * (a.will ? 1 : 0.92)) continue;
      aus.push(a);
      voll += k.m2[0];
    }
    if (!aus.some(a => finde(a.art).dehnt >= 0.7)) {
      const a = A.filter(x => finde(x.art).dehnt >= 0.7).sort((x, y) => y.g - x.g)[0] || { art: 'wiese', g: 0.5 };
      if (voll + finde(a.art).m2[0] < m2) aus.push(a);
    }
    return groessen(
      aus.map(a => (eben[a.art] && !finde(a.art).steil ? { ...a, hoechstens: eben[a.art] } : a)),
      m2,
      W
    ).map(({ hoechstens, ...z }) => z);
  }
  // the land shared out in numbers: what does each good, less where it is tight, and the calm ones take what is left
  function groessen(Z, m2, W = {}) {
    const S = Z.map(z => {
        const k = finde(z.art),
          mal = z.art === 'nutz' ? clamp((W.personen || 4) / 4, 0.7, 1.7) * (W.pflege > 2 ? 1.25 : W.pflege < 2 ? 0.7 : 1) : 1; // prettier-ignore
        return { ...z, k, max: Math.min(k.m2[2], z.hoechstens || 1e9), soll: z.fest ? z.m2 : clamp(z.m2 || Math.min(k.m2[1] * mal, z.hoechstens || 1e9), k.m2[0], k.m2[2]) }; // prettier-ignore
      }),
      summe = () => S.reduce((s, z) => s + z.soll, 0);
    if (summe() > m2) {
      // tight: everybody gives a share of what he has above the least
      const least = S.reduce((s, z) => s + (z.fest ? z.soll : z.k.m2[0]), 0),
        f = clamp((m2 - least) / Math.max(1, summe() - least), 0, 1);
      for (const z of S) if (!z.fest) z.soll = z.k.m2[0] + (z.soll - z.k.m2[0]) * f;
      const r = m2 / summe();
      if (r < 1) for (const z of S) z.soll *= r;
    } else
      for (let r = 0; r < 12; r++) {
        const frei = m2 - summe();
        if (frei < 1) break;
        const O = S.filter(z => !z.fest && !z.m2 && z.k.dehnt > 0 && z.soll < z.max - 1),
          Q = O.length ? O : S.filter(z => !z.fest),
          g = Q.reduce((s, z) => s + (z.k.dehnt || 0.1) * (0.4 + Math.min(1, z.g || 1)), 0) || 1;
        for (const z of Q) {
          const p = (frei * (z.k.dehnt || 0.1) * (0.4 + Math.min(1, z.g || 1))) / g;
          z.soll = O.length ? Math.min(z.max, z.soll + p) : z.soll + p;
        }
      }
    return S.map(({ k, soll, max, ...z }) => ({ ...z, m2: Math.round(soll) }));
  }

  // ---------------- the place in numbers, on cells of one to two metres ----------------
  function felder(L, Q) {
    const R = L.R,
      s = Math.max(1, Math.round(clamp(Math.sqrt(Q.m2 / 2600), 0.9, 2.6) / R.q)),
      M = Math.ceil(R.nu / s),
      N = Math.ceil(R.nv / s),
      zu = new Int32Array(M * N).fill(-1),
      C = [],
      H = L.relief,
      tor = L.gate ? R.lok(...L.gate) : null,
      nord = [R.U[1], R.V[1]].map(v => (L.lat < 0 ? -v : v)), // the way to the north in the house grid
      dRand = L.dG,
      dBaum = R.weite(Uint8Array.from(L.krone, k => (k ? 1 : 0))), // metres to the nearest crown that stands there already
      hoeher = Math.max(12, Math.sqrt(Q.m2) * 0.7),
      // (the lowest ground, not a dip of a single cell, and not the last metres before the border)
      unten = H ? Array.from(H.z).filter((z, k) => Q.land[k] && L.dG[k] > 4).sort((a, b) => a - b) : [], // prettier-ignore
      [z0, z1] = [unten[(unten.length * 0.01) | 0] || 0, unten[unten.length - 1] || 0],
      bach = L.site.bach && L.site.bach.line && L.site.bach.line.length > 1 ? L.site.bach.line.map(p => R.lok(p[0], p[1])) : null; // prettier-ignore
    for (let j = 0; j < N; j++)
      for (let i = 0; i < M; i++) {
        let n = 0,
          u = 0,
          v = 0,
          k0 = -1;
        for (let y = j * s; y < Math.min(R.nv, (j + 1) * s); y++)
          for (let x = i * s; x < Math.min(R.nu, (i + 1) * s); x++) {
            const k = y * R.nu + x;
            if (!Q.land[k]) continue;
            n++;
            u += x;
            v += y;
            k0 = k;
          }
        if (n * 2 < s * s) continue;
        const m = [R.u0 + (u / n + 0.5) * R.q, R.v0 + (v / n + 0.5) * R.q],
          z = R.zelle(m[0], m[1]),
          k = z >= 0 && Q.land[z] ? z : k0,
          d = Q.dT[k];
        zu[j * M + i] = C.length;
        C.push({
          i, j, m, a: n * R.q * R.q,
          so: L.sonne[k], ab: L.abend[k], mo: L.morgen[k], schau: L.schau[k], krone: L.krone[k] ? 1 : 0, baum: clamp(1 - dBaum[k] / 7, 0, 1),
          dT: d, sicht: Q.sicht[k] ? 1 : 0, rand: Math.exp(-dRand[k] / 8),
          tief: Q.tief ? Q.tief(m) : 0.4, nass: L.nass ? L.nass[k] : 0, laut: L.laut ? L.laut[k] : 0,
          tor: tor ? Math.exp(-weit(m, tor) / 26) : 0.3, torweit: tor ? clamp(1 - weit(m, tor) / 100, 0, 1) - 1 : 0,
          nord: clamp(0.5 + (0.5 * (m[0] * nord[0] + m[1] * nord[1] - Q.tm[0] * nord[0] - Q.tm[1] * nord[1])) / hoeher, 0, 1), // prettier-ignore
          st: H ? H.steil[k] : 0, sonn: H ? H.sonn[k] : 0, senke: H ? H.senke[k] : 0, hoch: H ? H.hoch[k] : 0.5, grund: H ? Math.exp(-Math.max(0, H.z[k] - z0) / Math.max(0.5, 0.09 * (z1 - z0))) : 0, // prettier-ignore
          bach: bach ? clamp(1 - (Math.min(...bach.slice(1).map((c, i) => ENTFORM.segD(m[0], m[1], bach[i], c))) - 8) / 6, 0, 1) : 0, // prettier-ignore
        }); // prettier-ignore
      }
    return { s, M, N, zu, C, g: s * R.q };
  }

  // what the lie of the land adds to a place or takes from it (0 on level ground)
  const hang = (a, f) =>
    (f.st > a.hang[0] ? -0.95 * Math.min(1.7, (f.st - a.hang[0]) / (a.hang[1] - a.hang[0])) : 0) +
    (a.steil || 0) * clamp((f.st - 0.08) / 0.22, 0, 1) +
    (a.sonn || 0) * f.sonn +
    (a.senke || 0) * f.senke +
    (a.grund || 0) * f.grund +
    (a.hoch || 0) * (f.hoch - 0.5);

  // ---------------- sharing out ----------------
  // every part has a place it leans to and a size it is to have; every cell goes to the part that is nearest, near being shifted until the sizes fit
  function* schritte(L, Q) {
    const R = L.R,
      F = felder(L, Q),
      { C } = F,
      Z = Q.zonen.map((z, i) => ({ ...z, k: finde(z.art), i, r: Math.sqrt(z.m2 / Math.PI) })),
      ganz = C.reduce((s, c) => s + c.a, 0);
    if (!C.length || !Z.length) return { zonen: [], nr: new Uint8Array(R.n), schnitte: [] };
    const wunsch = Z.reduce((s, z) => s + z.m2, 0);
    for (const z of Z) z.soll = (z.m2 * ganz) / wunsch;
    // how well each place suits each part
    const seite = Q.spiegel ? -1 : 1,
      breit = Math.max(...C.map(c => Math.abs(c.m[0]))) || 1;
    // (the part that holds what the garden is about lies where one sees it from the terrace and walks to it after supper, not behind the house; where children play it is that one: somebody on the terrace has an eye on them)
    const kind = Z.some(z => z.art === 'spiel'),
      schau = z => z.art === (kind ? 'spiel' : Q.haupt);
    for (const z of Z)
      z.wert = Float32Array.from(C, (c, i) => clamp(z.k.lage(c), -0.6, 1.4) + hang(z.k, c) + (schau(z) ? 0.4 * c.sicht + 0.35 * glocke(c.dT, 24, 18) : 0) + 0.12 * seite * (z.i % 2 ? 1 : -1) * (c.m[0] / breit) + (Q.saat ? 0.16 * (zufall(Q.saat * 13 + z.i, (i >> 3) % 97) - 0.5) : 0)); // prettier-ignore
    saeen();
    const lang2 = ganz / Z.length / Math.PI,
      n = C.length,
      K = Z.map(() => new Float32Array(n)),
      w = new Float32Array(Z.length),
      wem = new Int16Array(n);
    // whoever is fixed keeps his cells
    const fest = new Int16Array(n).fill(-1);
    for (const z of Z) if (z.fest) C.forEach((c, i) => z.fest[R.zelle(c.m[0], c.m[1])] && (fest[i] = z.i)); // prettier-ignore
    const runden = Q.runden ?? 16;
    for (let r = 0; r < runden; r++) {
      for (const z of Z)
        for (let i = 0; i < n; i++) {
          const c = C[i];
          K[z.i][i] = ((c.m[0] - z.m[0]) ** 2 + (c.m[1] - z.m[1]) ** 2) / lang2 - 0.9 * z.wert[i];
        }
      anpassen(r === runden - 1 ? 60 : 18);
      if (r === runden - 1) break;
      schieben(1 - r / runden);
      if (r % 6 === 5) yield;
    }
    yield;
    // where each begins: the choosiest one first
    function saeen() {
      const FOLGE = [
          'teich',
          'werk',
          'nutz',
          'stauden',
          'ruhe',
          'spiel',
          'fest',
          'gast',
          'tiere',
          'feld',
          'obst',
          'wald',
          'weide',
          'wiese',
          'wild',
        ],
        da = [],
        luft = (c, z) => Math.min(1, c.rd / z.r),
        rd = raumUm();
      C.forEach((c, i) => (c.rd = rd[i]));
      for (const z of Z.slice().sort(
        (a, b) => (b.ort ? 1 : 0) - (a.ort ? 1 : 0) || FOLGE.indexOf(a.art) - FOLGE.indexOf(b.art)
      )) {
        // prettier-ignore
        if (z.ort) {
          z.m = z.ort.slice();
          da.push(z);
          continue;
        }
        let best = null;
        for (let i = 0; i < C.length; i++) {
          const c = C[i];
          let x = z.wert[i] + 0.35 * luft(c, z);
          for (const o of da) {
            const d = weit(c.m, o.m),
              s = z.r + o.r;
            if (d < s) x -= 1.9 * (1 - d / s);
            const g = (z.k.mag[o.art] || 0) + (o.k.mag[z.art] || 0);
            if (g) x += 0.32 * g * Math.exp(-Math.max(0, d - s) / 14);
          }
          if (!best || x > best.x) best = { x, m: c.m };
        }
        z.m = best.m.slice();
        da.push(z);
      }
    }
    // metres from each cell to where the land ends
    function raumUm() {
      const d = new Float32Array(C.length).fill(1e9),
        { M, N, zu, g } = F,
        an = (i, j) => (i < 0 || j < 0 || i >= M || j >= N ? -1 : zu[j * M + i]);
      const lauf = (O, S) => {
        for (const [i, j] of O) {
          const c = zu[j * M + i];
          if (c < 0) continue;
          for (const [x, y, l] of S) {
            const b = an(i + x, j + y);
            d[c] = Math.min(d[c], (b < 0 ? 0 : d[b]) + l * g);
          }
        }
      };
      const O = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) O.push([i, j]);
      lauf(O, [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]]); // prettier-ignore
      lauf(O.reverse(), [[1, 0, 1], [0, 1, 1], [1, 1, 1.41], [-1, 1, 1.41]]); // prettier-ignore
      return d;
    }
    function anpassen(mal) {
      const f = new Float64Array(Z.length);
      for (let t = 0; t < mal; t++) {
        f.fill(0);
        for (let i = 0; i < n; i++) {
          let b = fest[i];
          if (b < 0) {
            let x = 1e9;
            for (let z = 0; z < Z.length; z++) {
              if (Z[z].fest) continue;
              const v = K[z][i] - w[z];
              if (v < x) {
                x = v;
                b = z;
              }
            }
          }
          wem[i] = b;
          f[b] += C[i].a;
        }
        const zug = t < mal * 0.5 ? 0.9 : 0.4;
        let gut = true;
        for (const z of Z) {
          if (z.fest) continue;
          const e = (z.soll - f[z.i]) / Math.max(z.soll, 60);
          if (Math.abs(e) > 0.03) gut = false;
          w[z.i] += zug * clamp(e, -0.7, 0.7) * (0.35 + z.soll / (ganz / Z.length)) * 0.6;
        }
        if (gut) break;
      }
    }
    // each moves to the middle of what it has, leaning to the cells that suit it, and a step towards those it likes
    function schieben(kraft) {
      const S = Z.map(() => [0, 0, 0]);
      for (let i = 0; i < n; i++) {
        const z = Z[wem[i]],
          g = C[i].a * Math.exp(1.6 * z.wert[i]),
          s = S[wem[i]];
        s[0] += C[i].m[0] * g;
        s[1] += C[i].m[1] * g;
        s[2] += g;
      }
      for (const z of Z) {
        const s = S[z.i];
        if (z.ort) {
          z.m = z.ort.slice();
          continue;
        }
        if (!s[2]) continue;
        const m = [s[0] / s[2], s[1] / s[2]];
        for (const o of Z) {
          if (o === z) continue;
          const g = (z.k.mag[o.art] || 0) + (o.k.mag[z.art] || 0),
            d = weit(o.m, m) || 1;
          if (!g) continue;
          const t = clamp(g * (g > 0 ? clamp((d - z.r - o.r) / 20, 0, 1) : clamp(1 - (d - z.r - o.r) / 30, 0, 1)) * 2.2 * kraft, -4, 4); // prettier-ignore
          m[0] += ((o.m[0] - m[0]) / d) * t;
          m[1] += ((o.m[1] - m[1]) / d) * t;
        }
        z.m = m;
      }
    }

    // ---- from the coarse cells to the ground: straight ideas cut the land in straight lines, the others let it flow
    const gerade = /^(gerade|achse|diagonal)$/.test(Q.form),
      nr = new Uint8Array(R.n),
      schnitte = [];
    if (gerade && !Q.schnell) {
      for (const c of C) c.d = dreh(c.m);
      schnitte.baum = yield* schneide(
        C.map((_, i) => i).filter(i => fest[i] < 0),
        Z.filter(z => !z.fest),
        0
      );
      schnitte.winkel = Q.form === 'diagonal' ? 45 : 0;
    }
    fein();
    yield;
    // → the cut and what lies on both sides of it: { x: across or along, d: where, l, r }, a corner cut out: { x: 2, ecke, l: in it, r }, at the end { i: the part }
    function* schneide(T, S, tiefe) {
      if (S.length === 1 || T.length < 3) {
        for (const i of T) wem[i] = S[0].i;
        return { i: S[0].i };
      }
      yield;
      const a0 = T.reduce((s, i) => s + C[i].a, 0),
        soll = S.reduce((s, z) => s + z.soll, 0);
      const W = [];
      for (const x of [0, 1]) {
        const O = T.slice().sort((p, q) => C[p].d[x] - C[q].d[x]),
          X = O.map(i => C[i].d[x]),
          s = new Float64Array(O.length + 1);
        O.forEach((i, k) => (s[k + 1] = s[k] + C[i].a));
        const V = S.slice().sort((p, q) => dreh(p.m)[x] - dreh(q.m)[x]);
        for (let t = 1; t < V.length; t++)
          for (const [A, B] of V.length < 4
            ? [
                [V.slice(0, t), V.slice(t)],
                [V.slice(-t), V.slice(0, -t)],
              ]
            : [[V.slice(0, t), V.slice(t)]]) {
            // prettier-ignore
            const will = (a0 * A.reduce((q, z) => q + z.soll, 0)) / soll,
              // the cut that gives both their size, and the straight edges near it that are there already
              K0 = X[Math.max(0, Math.min(X.length - 1, s.findIndex(v => v >= will) - 1))],
              W0 = [K0, ...(Q.kanten || []).filter(e => e.x === x && Math.abs(e.d - K0) < 8).map(e => e.d)];
            for (const d of W0) {
              const k = X.findIndex(v => v > d);
              if (k < 2 || k > O.length - 2) continue;
              const ab0 = Math.abs(s[k] - will) / Math.min(will, a0 - will);
              if (ab0 > 0.4) continue;
              const l = O.slice(0, k),
                r = O.slice(k);
              // (the parts should lie where they wanted to, and where it suits them)
              W.push({ x, d, A, B, l, r, e: form(l) + form(r) + 1.1 * ab0 + 0.7 * (abstand(A, l) + abstand(B, r)) - 0.8 * (passt(A, l) + passt(B, r)) - (d === K0 ? 0 : 0.2) }); // prettier-ignore
            }
          }
      }
      // a small part beside a big one would become a strip: it takes a corner of the land instead (two cuts at a right angle)
      if (S.length > 1)
        for (const z of S) {
          if (z.soll > 0.3 * soll) continue;
          yield;
          const will = (a0 * z.soll) / soll,
            B = S.filter(o => o !== z),
            X = T.map(i => C[i].d[0]),
            Y = T.map(i => C[i].d[1]),
            [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
          for (const sx of [1, -1])
            for (const sy of [1, -1])
              for (let j = 2; j < 11; j++) {
                // (from this corner so far across, and as deep as its size needs)
                const x = sx > 0 ? x0 + ((x1 - x0) * j) / 12 : x1 - ((x1 - x0) * j) / 12,
                  O = T.filter(i => sx * (C[i].d[0] - x) <= 0).sort((p, q) => sy * (C[p].d[1] - C[q].d[1]));
                let a = 0,
                  k = 0;
                while (k < O.length && a < will) a += C[O[k++]].a;
                if (a < will * 0.9 || k < 2 || k >= O.length) continue;
                const y = (C[O[k - 1]].d[1] + C[O[Math.min(k, O.length - 1)]].d[1]) / 2,
                  l = O.filter(i => sy * (C[i].d[1] - y) <= 0),
                  da = new Set(l),
                  r = T.filter(i => !da.has(i)),
                  ab0 = Math.abs(l.reduce((q, i) => q + C[i].a, 0) - will) / will;
                if (ab0 > 0.4 || l.length < 2 || r.length < 2 || (sy > 0 ? y > y1 - 4 : y < y0 + 4)) continue;
                W.push({ ecke: [sx, x, sy, y], A: [z], B, l, r, e: 0.12 + form(l) + form(r) + 1.1 * Math.min(ab0, 0.4) + 0.7 * (abstand([z], l) + abstand(B, r)) - 0.8 * (passt([z], l) + passt(B, r)) }); // prettier-ignore
              }
        }
      // (whether a piece hangs together is asked of the good ones only: it costs the most)
      let best = null;
      for (const w of W.sort((p, q) => p.e - q.e)) {
        if (best && w.e >= best.e) break;
        w.e += 0.8 * (bits(w.l) + bits(w.r) - 2);
        if (!best || w.e < best.e) best = w;
      }
      if (!best) {
        // (no straight cut does it: then as it flowed)
        for (const i of T) if (!S.some(z => z.i === wem[i])) wem[i] = S[0].i;
        return { frei: true };
      }
      if (best.ecke) {
        const [sx, x, sy, y] = best.ecke,
          X = best.l.map(i => C[i].d[0]),
          Y = best.l.map(i => C[i].d[1]);
        schnitte.push({
          x: 0,
          d: x,
          von: sy > 0 ? Math.min(...Y) - F.g / 2 : y,
          bis: sy > 0 ? y : Math.max(...Y) + F.g / 2,
          tiefe,
        });
        schnitte.push({
          x: 1,
          d: y,
          von: sx > 0 ? Math.min(...X) - F.g / 2 : x,
          bis: sx > 0 ? x : Math.max(...X) + F.g / 2,
          tiefe,
        });
        return { x: 2, d: 0, ecke: best.ecke, l: yield* schneide(best.l, best.A, tiefe + 1), r: yield* schneide(best.r, best.B, tiefe + 1) }; // prettier-ignore
      }
      const Y = T.map(i => C[i]).filter(c => Math.abs(c.d[best.x] - best.d) < F.g * 1.2).map(c => c.d[1 - best.x]); // prettier-ignore
      schnitte.push({ x: best.x, d: best.d, von: Math.min(...Y) - F.g / 2, bis: Math.max(...Y) + F.g / 2, tiefe });
      return {
        x: best.x,
        d: best.d,
        l: yield* schneide(best.l, best.A, tiefe + 1),
        r: yield* schneide(best.r, best.B, tiefe + 1),
      };
    }
    function dreh(m) {
      const wi = Q.form === 'diagonal' ? Math.PI / 4 : 0;
      return wi ? [m[0] * Math.cos(wi) + m[1] * Math.sin(wi), -m[0] * Math.sin(wi) + m[1] * Math.cos(wi)] : m;
    }
    // how far a piece is from a good room: long and thin, or in several bits
    function form(T) {
      const X = T.map(i => C[i].d[0]),
        Y = T.map(i => C[i].d[1]),
        a = T.reduce((s, i) => s + C[i].a, 0),
        b = Math.max(...X) - Math.min(...X) + F.g,
        h = Math.max(...Y) - Math.min(...Y) + F.g,
        voll = a / (b * h),
        lang = Math.max(b, h) / Math.min(b, h);
      return (
        0.75 * (1 - voll) +
        0.16 * Math.max(0, lang - 1.5) +
        0.28 * Math.max(0, Math.min(12.5, 0.9 * Math.sqrt(a)) - Math.min(b, h))
      );
    }
    // how well a piece of land suits the parts that would share it
    function passt(S, T) {
      let s = 0,
        n = 0;
      for (let i = 0; i < T.length; i += 5) {
        for (const z of S) s += z.wert[T[i]];
        n += S.length;
      }
      return s / (n || 1);
    }
    function bits(T) {
      const da = new Set(T),
        { M, zu } = F;
      let n = 0;
      while (da.size) {
        const S = [da.values().next().value];
        da.delete(S[0]);
        let z = 1;
        while (S.length) {
          const c = C[S.pop()];
          for (const [x, y] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            // prettier-ignore
            const i = c.i + x < 0 || c.i + x >= M || c.j + y < 0 || c.j + y >= F.N ? -1 : zu[(c.j + y) * M + c.i + x];
            if (i >= 0 && da.has(i)) {
              da.delete(i);
              S.push(i);
              z++;
            }
          }
        }
        if (z > 3) n++;
      }
      return n;
    }
    function abstand(S, T) {
      let u = 0,
        v = 0;
      for (const i of T) {
        u += C[i].m[0];
        v += C[i].m[1];
      }
      const m = [u / T.length, v / T.length],
        g = Math.sqrt(ganz);
      return S.reduce((s, z) => s + (weit(z.m, m) / g) * (z.ort ? 2 : 1), 0) / S.length;
    }
    // on the raster itself
    function fein() {
      const { M, zu, s } = F,
        welle = Q.form === 'fluss' || Q.form === 'kreis' ? 2.6 : 0,
        ziel = (u, v) => {
          let b = 0,
            x = 1e9;
          for (const z of Z) {
            if (z.fest) continue;
            const e = ((u - z.m[0]) ** 2 + (v - z.m[1]) ** 2) / lang2 - w[z.i];
            if (e < x) {
              x = e;
              b = z.i;
            }
          }
          return b;
        };
      for (let k = 0; k < R.n; k++) {
        if (!Q.land[k]) continue;
        const f = Z.find(z => z.fest && z.fest[k]);
        if (f) {
          nr[k] = f.i + 1;
          continue;
        }
        const [u, v] = R.ort(k),
          g = schnitte.baum ? imSchnitt(u, v) : -1;
        if (g >= 0) {
          nr[k] = g + 1;
          continue;
        }
        // (an edge that swings a little: nobody mows a dead straight line through a meadow)
        const p = [u + welle * Math.sin(v / 9 + 1.3) * Math.cos(u / 17), v + welle * Math.cos(u / 8 + 0.4) * Math.sin(v / 15 + 2)], // prettier-ignore
          i = Math.min(M - 1, Math.max(0, Math.floor((p[0] - R.u0) / F.g))),
          j = Math.min(F.N - 1, Math.max(0, Math.floor((p[1] - R.v0) / F.g))),
          c = zu[j * M + i];
        // (between the middles of the coarse cells: what the four round it say)
        nr[k] = (c >= 0 && s < 3 ? wem[c] : c >= 0 ? naechster(p, c) : ziel(u, v)) + 1;
      }
      bereinige();
    }
    function naechster(p, c) {
      let b = wem[c],
        x = 1e9;
      for (const z of Z) {
        if (z.fest) continue;
        const e = ((p[0] - z.m[0]) ** 2 + (p[1] - z.m[1]) ** 2) / lang2 - 0.9 * z.wert[c] - w[z.i];
        if (e < x) {
          x = e;
          b = z.i;
        }
      }
      return b;
    }
    // the same cuts again, for a place on the ground
    function imSchnitt(u, v) {
      const m = dreh([u, v]);
      let T = schnitte.baum;
      while (T.x !== undefined) T = (T.ecke ? T.ecke[0] * (m[0] - T.ecke[1]) <= 0 && T.ecke[2] * (m[1] - T.ecke[3]) <= 0 : m[T.x] <= T.d) ? T.l : T.r; // prettier-ignore
      return T.i ?? -1;
    }
    // little pieces cut off from their part go to the part they lie against
    function bereinige() {
      for (let r = 0; r < 3; r++) {
        let da = false;
        for (const z of Z) {
          if (z.fest) continue;
          const T = R.teile(nr.map(v => (v === z.i + 1 ? 1 : 0)));
          if (T.m2.length < 2) continue;
          const g = T.m2.indexOf(Math.max(...T.m2)),
            an = T.m2.map(() => new Map());
          for (let k = 0; k < R.n; k++) {
            const t = T.nr[k];
            if (t < 0 || t === g) continue;
            for (const l of [k - 1, k + 1, k - R.nu, k + R.nu]) if (nr[l] && nr[l] !== z.i + 1) an[t].set(nr[l], (an[t].get(nr[l]) || 0) + 1); // prettier-ignore
          }
          for (let k = 0; k < R.n; k++) {
            const t = T.nr[k];
            if (t < 0 || t === g || T.m2[t] > 0.35 * T.m2[g] || !an[t].size) continue;
            nr[k] = [...an[t]].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
            da = true;
          }
        }
        if (!da) break;
      }
    }
    // Beds, a field, a pitch or a pond need a room, not a strip round a yard or along a wall: whoever got only that changes places with one that is content with it
    function tauschen() {
      const breit = i => {
          const D = R.weite(nr.map(v => (v === i + 1 ? 0 : 1)));
          return D.reduce((a, b) => Math.max(a, b), 0);
        },
        frei = Z.filter(z => !z.fest && !z.ort),
        b = new Map(frei.map(z => [z, breit(z.i)])),
        m2 = new Map(frei.map(z => [z, nr.reduce((s, v) => s + (v === z.i + 1 ? 1 : 0), 0) * R.q * R.q])),
        wert = (z, y) => {
          const T = C.filter(c => nr[R.zelle(c.m[0], c.m[1])] === y.i + 1);
          return T.reduce((s, c) => s + z.wert[C.indexOf(c)], 0) / (T.length || 1);
        };
      for (const z of frei) {
        const soll = RAUM[z.art] || 0;
        if (b.get(z) >= soll) continue;
        const [y] = frei
          .filter(y => y !== z && b.get(y) >= soll && b.get(z) >= (RAUM[y.art] || 0) && m2.get(y) >= 0.7 * z.k.m2[0])
          .map(y => [y, wert(z, y) + wert(y, z) - 0.5 * Math.abs(Math.log(m2.get(y) / z.soll))])
          .sort((a, c) => c[1] - a[1])
          .map(q => q[0]);
        if (!y) continue;
        for (let k = 0; k < R.n; k++) nr[k] = nr[k] === z.i + 1 ? y.i + 1 : nr[k] === y.i + 1 ? z.i + 1 : nr[k];
        for (const M of [b, m2]) {
          const h = M.get(z);
          M.set(z, M.get(y));
          M.set(y, h);
        }
      }
    }
    tauschen();
    return fertig();
    function fertig() {
      const zonen = Z.map(z => {
        const M = nr.map(v => (v === z.i + 1 ? 1 : 0));
        let u = 0,
          v = 0,
          a = 0;
        for (let k = 0; k < R.n; k++)
          if (M[k]) {
            const p = R.ort(k);
            u += p[0];
            v += p[1];
            a++;
          }
        const { k, wert, soll, i, r, ...rest } = z;
        return { ...rest, nr: i + 1, Z: M, m: a ? [u / a, v / a] : z.m, m2: a * R.q * R.q, soll: Math.round(soll) };
      });
      return { zonen: zonen.filter(z => z.m2 > 40), nr, schnitte };
    }
  }
  const teile = (L, Q) => ENTFORM.ende(schritte(L, Q));
  // is a part large enough for a ready-made corner of this radius, with air round it? (haupt: what the garden is about may fill more of its part)
  const fasst = (m2, r, haupt) => m2 > (haupt ? 60 + 1.1 * (2 * r + 3) ** 2 : 90 + 1.4 * (2 * r + 3) ** 2);
  return { ARTEN, THEMA, ECKEN, finde, fasst, ab, hausgarten, neigung, gelaende, programm, groessen, teile, schritte };
})();
