// The pattern book as one file: the patterns written here and those in plaene/muster/, as short as they go → viz3/planer/blick/muster.json      node packen.mjs [--nur id,id] [nach.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HIER = path.dirname(fileURLToPath(import.meta.url)),
  VIZ = path.resolve(HIER, '../../../..'),
  ORT = path.join(HIER, '../../plaene/muster');
// how a picture of each is called in English (the eye compares with these sentences, id_auge.js); for patterns that do not say it themselves
const LOOKS = {
  holzsessel: 'an adirondack chair|a wide low wooden armchair with a slanted back|a muskoka chair',
  'stuhl-holz': 'a wooden garden armchair|a teak chair',
  'stuhl-bistro': 'a folding metal bistro chair|a small metal garden chair',
  'lounge-sofa': 'a wicker outdoor sofa with cushions|an outdoor lounge couch',
  'lounge-sessel': 'a wicker armchair with cushions|a rattan garden armchair',
  liege: 'a wooden sun lounger|a deck chair for lying in the sun',
  'tisch-holz': 'a rectangular wooden garden table|a wooden dining table',
  'tisch-rund': 'a round garden table|a small round metal table',
  picknicktisch: 'a wooden picnic table with attached benches',
  hochbeet: 'a wooden raised garden bed with plants|a raised vegetable bed made of boards',
  pflanzkasten: 'a rectangular planter box with flowers|a window box with flowers',
  feuerschale: 'a metal fire bowl with burning wood|a fire pit bowl on legs',
  kamin: 'an outdoor stone fireplace with a chimney|a brick barbecue fireplace',
  laterne: 'a metal and glass lantern with a candle|a lantern standing on the ground',
  feuerkorb: 'a fire basket with burning logs|a metal brazier',
};
// what the eye shall know although there is no pattern of it: then it is made „räumlich“, and nothing that only looks a little like it is built
export const KEINS = {
  '-figur': 'a stone statue|a garden figurine|a garden gnome|an animal sculpture',
  '-baum': 'a tree|a bush|a shrub|plants',
  '-rad': 'a bicycle|a wheelbarrow|a cart',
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
      looks = LOOKS[d.slice(0, -5)],
      ...p
    } = JSON.parse(fs.readFileSync(path.join(ORT, d), 'utf8'));
    L.push({
      id: d.slice(0, -5),
      ...(looks ? { looks } : {}),
      kinds: p.kinds || Object.fromEntries([[kind, 1], ...auch.map(k => [k, 0.6])]),
      ...p,
    });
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
        ? { muster: L.map(({ id, looks }) => ({ id, looks })), keins: KEINS }
        : rund(L.map(({ looks, size, ...m }) => m))
    );
  fs.writeFileSync(nach, t);
  console.log(L.length, 'patterns,', t.length, 'bytes:', L.map(m => m.id).join(' '));
}
