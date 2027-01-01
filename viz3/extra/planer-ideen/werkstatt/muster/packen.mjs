// The pattern book as one file: the patterns written here and those in plaene/muster/, as short as they go → viz3/planer/blick/muster.json      node packen.mjs [--nur id,id] [nach.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HIER = path.dirname(fileURLToPath(import.meta.url)),
  VIZ = path.resolve(HIER, '../../../..'),
  ORT = path.join(HIER, '../../plaene/muster');
// how a picture of each is called in English (the eye compares with these sentences, id_auge.js); for patterns that do not say it themselves
const LOOKS = {
  holzsessel: 'an adirondack chair|a muskoka chair',
  'stuhl-holz': 'a wooden garden armchair|a teak chair|a wooden chair with armrests',
  'stuhl-bistro': 'a folding metal bistro chair|a small metal garden chair',
  'lounge-sofa': 'a wicker outdoor sofa with cushions|an outdoor lounge couch',
  'lounge-sessel':
    'a wicker armchair with cushions|a rattan garden armchair|an upholstered armchair|an outdoor lounge chair with thick cushions',
  liege: 'a wooden sun lounger|a sun lounger with a cushion|a chaise longue by a pool',
  'tisch-holz': 'a rectangular wooden garden table|a wooden dining table',
  'tisch-rund': 'a round garden table|a small round metal table',
  picknicktisch: 'a wooden picnic table with attached benches',
  hochbeet: 'a wooden raised garden bed with plants|a raised vegetable bed made of boards',
  pflanzkasten: 'a rectangular planter box with flowers|a window box with flowers',
  feuerschale: 'a metal fire bowl with burning wood|a fire pit bowl on legs',
  kamin: 'an outdoor stone fireplace with a chimney|a brick barbecue fireplace',
  laterne: 'a metal and glass lantern with a candle|a lantern standing on the ground',
  feuerkorb: 'a fire basket with burning logs|a metal brazier',
  'lounge-holz': 'a wooden garden sofa with cushions|an outdoor sofa made of wood',
  'tisch-bistro': 'a folding metal bistro table|a small square metal garden table',
  'schirm-ampel': 'a cantilever parasol with a side post|a hanging patio umbrella',
  'brunnen-schale': 'a stone fountain with one large bowl and falling water|a garden fountain in a water basin',
  grill: 'a kettle barbecue grill|a charcoal grill on legs',
  nistkasten: 'a wooden nesting box with a round hole|a birdhouse on a pole',
  'spielhaus-stelzen':
    'a wooden playhouse for children on stilts|a kids playhouse on stilts|a playhouse on posts with a ladder',
  'fass-halb': 'a half whiskey barrel planter|a half wooden barrel with plants or water',
};
// what it is called in the garden: nothing the picture may not show (English: viz3/src/grund/sprache/en/gg.json)
const NAMEN = {
  gewaechshaus: 'Gewächshaus',
  'haus-giebel': 'Gartenhaus',
  'haus-traufe': 'Gartenhaus',
  'haus-pult': 'Gartenhaus',
  'laube-sitz': 'Laube mit Bank',
  'pavillon-dach': 'Pavillon',
  'pavillon-sechs': 'Pavillon',
  'pavillon-acht': 'Pavillon',
  'pavillon-stoff': 'Stoffpavillon',
  bank: 'Gartenbank',
  'bogen-holz': 'Rankbogen',
  'bogen-metall': 'Rosenbogen',
  pergola: 'Pergola',
  'pergola-wand': 'Pergola',
  rankgitter: 'Rankgitter',
  'schaukel-bock': 'Schaukel',
  sichtschutz: 'Sichtschutz',
  'tor-eisen': 'Gartentor',
  'tor-holz': 'Gartentor',
  'zaun-latten': 'Lattenzaun',
  feuerkorb: 'Feuerkorb',
  feuerschale: 'Feuerschale',
  haengesessel: 'Hängesessel',
  hochbeet: 'Hochbeet',
  hollywood: 'Hollywoodschaukel',
  holzsessel: 'Breiter Holzsessel',
  insektenhotel: 'Insektenhotel',
  kamin: 'Gartenkamin',
  laterne: 'Laterne',
  liege: 'Sonnenliege',
  'lounge-holz': 'Gartensofa',
  'lounge-sessel': 'Loungesessel',
  'lounge-sofa': 'Loungesofa',
  pflanzkasten: 'Pflanzkasten',
  picknicktisch: 'Picknicktisch',
  pizzaofen: 'Pizzaofen',
  schirm: 'Sonnenschirm',
  'schirm-ampel': 'Ampelschirm',
  strandkorb: 'Strandkorb',
  'stuhl-bistro': 'Gartenstuhl',
  'stuhl-holz': 'Gartenstuhl',
  'tisch-bistro': 'Bistrotisch',
  'tisch-holz': 'Gartentisch',
  'tisch-rund': 'Runder Tisch',
  'topf-eckig': 'Pflanzkübel',
  'topf-rund': 'Blumentopf',
  'topf-vase': 'Steinvase',
  vogelbad: 'Vogeltränke',
  'brunnen-schalen': 'Schalenbrunnen',
  'brunnen-schale': 'Gartenbrunnen',
  grill: 'Kugelgrill',
  wagen: 'Schäferwagen',
  vogelhaus: 'Vogelhaus',
  sandkasten: 'Sandkasten',
  fass: 'Holzfass',
  'laterne-pfosten': 'Gartenlaterne',
  holzlager: 'Holzlager',
  spielhaus: 'Spielhaus',
  nistkasten: 'Nistkasten',
  'spielhaus-stelzen': 'Stelzenhaus',
  'fass-halb': 'Halbes Fass',
  korbsessel: 'Korbsessel',
  feuerring: 'Feuerstelle',
  'schuppen-pult': 'Geräteschuppen',
  haengematte: 'Hängematte',
  bruecke: 'Gartenbrücke',
  kompost: 'Komposter',
  bienenstock: 'Bienenstock',
  tipi: 'Tipi',
  trampolin: 'Trampolin',
};
// a detail that makes another outline of it is a pattern of its own: { its id: [the pattern, the detail, its value] }
const EIGEN = {
  'schirm-ampel': ['schirm', 'mast', 'side'],
  nistkasten: ['vogelhaus', 'form', 'nestbox'],
  'spielhaus-stelzen': ['spielhaus', 'stand', 'stilts'],
  'fass-halb': ['fass', 'cut', 'half'],
  'brunnen-schale': ['brunnen-schalen', 'tiers', '1'],
};
// what stands in gardens too and has no pattern (yet): who is nearer to one of these is not built as something else. As soon as there is a pattern of that name the sentences are its own
export const KEINS = {
  figur: 'a stone statue|a garden figurine|a garden gnome|an animal sculpture',
  baum: 'a tree|a bush|a shrub|plants',
  rad: 'a bicycle|a cart',
  haus: 'a residential house|a two-storey house with windows|a building',
  mauer: 'a stone wall|a brick wall',
  wasser: 'a swimming pool|a lake|a river',
  weg: 'a stone path|paving stones|stone steps',
  auto: 'a car',
  mensch: 'a person|a child',
  tier: 'a dog|a cat|a bird',
  lichter: 'string lights|a candle',
  trog: 'a large rock|boulders',
  'laterne-pfosten': 'a garden lamp post|a street lantern on a pole',
  'haus-turm': 'a stone garden house with a tower roof|a brick summerhouse',
  spielhaus: 'a wooden playhouse for children on stilts|a small playhouse',
  folientunnel: 'a polytunnel greenhouse|a plastic hoop house',
  'brunnen-haus': 'a stone wishing well with a little roof|an old well',
  'brunnen-schalen': 'a tiered stone fountain|a classical garden fountain with bowls',
  vogelbad: 'a stone bird bath on a pedestal|a bird bath|a shallow bowl of water on a column',
  'topf-rund':
    'a terracotta flower pot with a plant|a round plant pot|a succulent in a flower pot|a round stone bowl planted with flowers',
  'topf-vase': 'a large stone urn planter on a pedestal|a tall garden vase',
  'topf-eckig': 'a square planter with a shrub|a tall square plant pot',
  strandkorb: 'a hooded beach chair|a roofed wicker beach chair',
  haengesessel: 'a hanging egg chair on a stand|a hanging wicker chair',
  hollywood: 'a garden swing seat with a canopy|a porch swing with a roof',
  wagen: "a shepherd's hut on wheels|a wooden caravan on wheels",
  insektenhotel: 'an insect hotel|a wooden bug house',
  schirm: 'a garden parasol|a large patio umbrella',
  sandkasten: 'a wooden sandbox|a sandpit with a wooden frame',
  vogelhaus: 'a birdhouse on a pole|a bird feeder house',
  fass: 'a wooden barrel|a rain barrel',
  pizzaofen: 'a domed outdoor pizza oven|a clay bread oven',
  grill: 'a kettle barbecue grill|a gas barbecue',
  bienenstock: 'a wooden beehive|a stack of beehive boxes',
  kompost: 'a wooden compost bin',
  holzlager: 'a firewood rack with stacked logs|a log store with a roof',
  bruecke: 'a small arched wooden garden bridge',
  tipi: 'a teepee tent|a garden play tent',
  trampolin: 'a garden trampoline with a safety net',
  haengematte: 'a hammock on a stand|a hammock',
  steinkugel: 'a stone ball|a round stone sphere',
  geraet: 'a watering can|a garden hose|a lawn mower|garden tools',
  oeffnung: 'a window|a house door|a doorway',
  beet: 'a flower bed|flowers|a hedge',
  essen: 'food on a table|a plate of food',
  treppe: 'stairs|a ladder',
  saeule: 'a stone column|a wooden post|a tree trunk',
  stoff: 'a blanket|a towel|clothes',
  kiste: 'a cardboard box|a plastic box',
  spielzeug: 'a plastic toy',
  boot: 'a boat',
  rauchgrill: 'a barrel smoker grill|a gas barbecue with a lid',
};
// one family: what its sentences cannot tell apart its outline does (bau_muster.js like: { the other: so much further off }). Up to 0.8 they are the same kind of thing
// (bau_sicher.js counts them together), beyond that a neighbour that comes into question too
const FAMILIE = {
  'haus-giebel': { 'schuppen-pult': 0.3, 'haus-pult': 0.5 },
  'haus-traufe': { 'haus-giebel': 0, 'schuppen-pult': 0.3, 'haus-pult': 0.5 },
  'haus-pult': { 'haus-giebel': 0.6, 'schuppen-pult': 0.6 },
  'kubus-sauna': { 'kubus-zimmer': 0.3, 'haus-pult': 0.5 },
  'kubus-zimmer': { 'haus-pult': 0.2, 'kubus-buero': 0.3 },
  'kubus-buero': { 'kubus-zimmer': 0.3 },
  'pavillon-sechs': { 'pavillon-dach': 0.6, 'pavillon-acht': 0.3 },
  'pavillon-acht': { 'pavillon-dach': 0.6, 'pavillon-sechs': 0.3 },
  'brunnen-schale': { 'brunnen-schalen': 0.6, vogelbad: 1.2 },
  feuerschale: { feuerkorb: 1 },
  feuerkorb: { feuerschale: 1 },
  'schirm-ampel': { schirm: 0.8 },
  'tor-feld': { 'tor-holz': 0.8 },
  'lounge-holz': { 'lounge-sofa': 1 },
  'topf-eckig': { 'topf-rund': 1.2 },
  'schuppen-pult': { 'haus-giebel': 0.4, 'haus-pult': 0.6 },
  nistkasten: { vogelhaus: 0.5 },
  'spielhaus-stelzen': { spielhaus: 0.5 },
  'fass-halb': { fass: 0.8 },
  korbsessel: { 'lounge-sessel': 0.6 },
  feuerring: { feuerschale: 0.8 },
  'hochbeet-stein': { hochbeet: 1 },
  'hochbeet-tisch': { hochbeet: 0.8 },
  hochbeet: { 'hochbeet-stein': 1.2, 'hochbeet-tisch': 1.2 },
  lehmofen: { pizzaofen: 0.5 },
  pizzaofen: { lehmofen: 0.5 },
  'tor-einfahrt': { 'tor-eisen': 0.8 },
  'tor-eisen': { 'tor-einfahrt': 0.8 },
  futterspender: { vogelhaus: 1 },
  schaukelbank: { hollywood: 1, 'schaukel-bock': 1.2 },
  hollywood: { schaukelbank: 1 },
  steinbank: { bank: 1.5 },
  stammbank: { bank: 1.5 },
  palettensofa: { 'lounge-holz': 1 },
  gartenschrank: { 'schuppen-pult': 1 },
  spielturm: { 'spielhaus-stelzen': 1, 'schaukel-bock': 1.2 },
  sitzgruppe: { 'tisch-holz': 1, 'tisch-rund': 1.2, 'tisch-bistro': 1.2 },
  badefass: { fass: 1.2 },
};
// how much such things differ in breadth and depth (bau_muster.js give); the others: 0.3 and 0.25
const GIVE = {
  holzsessel: [0.1, 0.1],
  'stuhl-holz': [0.12, 0.1],
  'stuhl-bistro': [0.12, 0.12],
  'lounge-sessel': [0.14, 0.12],
  'lounge-sofa': [0.25, 0.12],
  liege: [0.12, 0.15],
  bank: [0.25, 0.12],
  'tisch-rund': [0.2, 0.05],
  'tisch-holz': [0.3, 0.2],
  picknicktisch: [0.2, 0.1],
  feuerschale: [0.15, 0.03],
  feuerkorb: [0.12, 0.03],
  laterne: [0.12, 0.05],
  kamin: [0.2, 0.15],
  strandkorb: [0.1, 0.1],
  wagen: [0.2, 0.12],
  haengesessel: [0.1, 0.1],
  hollywood: [0.12, 0.12],
  'schaukel-bock': [0.25, 0.15],
  'laube-sitz': [0.2, 0.2],
  hochbeet: [0.4, 0.3],
  pflanzkasten: [0.4, 0.2],
  'pavillon-sechs': [0.12, 0.05],
  'pavillon-acht': [0.12, 0.05],
  'topf-rund': [0.3, 0.3],
  'topf-eckig': [0.3, 0.3],
  'topf-vase': [0.2, 0.2],
  vogelbad: [0.2, 0.2],
  'brunnen-schalen': [0.2, 0.2],
  schirm: [0.2, 0.2],
  'schirm-ampel': [0.2, 0.2],
  'lounge-holz': [0.25, 0.12],
  'tisch-bistro': [0.2, 0.1],
  grill: [0.12, 0.1],
  pizzaofen: [0.15, 0.12],
};
export async function buch() {
  const L = [];
  for (const d of fs.readdirSync(HIER).filter(f => f.endsWith('.mjs') && f !== 'packen.mjs').sort()) L.push(...Object.values(await import('./' + d)).filter(m => m && m.parts)); // prettier-ignore
  for (const d of fs.existsSync(ORT)
    ? fs
        .readdirSync(ORT)
        .filter(f => f.endsWith('.json'))
        .sort()
    : []) {
    const {
      kind,
      auch = [],
      name: _,
      guess: __,
      view: ___,
      looks = LOOKS[d.slice(0, -5)] || KEINS[d.slice(0, -5)],
      ...p
    } = JSON.parse(fs.readFileSync(path.join(ORT, d), 'utf8'));
    L.push({
      id: d.slice(0, -5),
      ...(looks ? { looks } : {}),
      kinds: p.kinds || Object.fromEntries([[kind, 1], ...auch.map(k => [k, 0.6])]),
      ...p,
    });
  }
  for (const [id, [von, k, v]] of Object.entries(EIGEN)) {
    const m = L.find(q => q.id === von);
    if (!m || L.some(q => q.id === id)) continue;
    // (it no longer looks the same from everywhere)
    const { turns: _, ...p } = m;
    L.push({ ...p, id, looks: LOOKS[id], vary: { ...m.vary, [k]: [v] } });
    m.vary = { ...m.vary, [k]: m.vary[k].filter(w => w !== v) };
  }
  for (const m of L) {
    if (GIVE[m.id] && !m.give) m.give = GIVE[m.id];
    if (!m.name) m.name = NAMEN[m.id] || '';
    // (the family wins over the single name a variant was written with)
    if (FAMILIE[m.id]) m.like = FAMILIE[m.id];
  }
  return L;
}
const rund = v => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : Array.isArray(v) ? v.map(rund) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, rund(w)])) : v); // prettier-ignore
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // (the sentences go into the words of the eye, worte.py)
  const L = await buch(),
    mit = process.argv.includes('--looks'),
    nach = process.argv.slice(2).find(a => a.endsWith('.json')) || path.join(VIZ, 'planer/blick/muster.json'),
    t = JSON.stringify(
      mit
        ? { muster: L.map(({ id, looks }) => ({ id, looks })), keins: Object.fromEntries(Object.entries(KEINS).filter(([id]) => !L.some(m => m.id === id)).map(([id, s]) => ['-' + id, s])) } // prettier-ignore
        : rund(L.map(({ looks, size, ...m }) => m))
    );
  fs.writeFileSync(nach, t);
  console.log(L.length, 'patterns,', t.length, 'bytes:', L.map(m => m.id).join(' '));
}
