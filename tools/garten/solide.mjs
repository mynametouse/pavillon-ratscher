// natur-budget: writes viz3/src/gbau/gb_budget_solide.js – what every building of the catalogue is in the level „Solide“, as the library sets it. The ladder
// (gbau/gb_budget.js) works it out in up to 0.2 s a building; the library shows the price of all of them at once.
//   node tools/garten/solide.mjs          compares, tells what differs (exit 1)
//   node tools/garten/solide.mjs schreib  writes the file (then prettier)
// To run after a change of the ladder, of prices that move a rung, or of the sums for snow and storm; the unit test natur_budget says when.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const G = new URL('../../viz3/src/gbau/', import.meta.url),
  FILE = fileURLToPath(new URL('gb_budget_solide.js', G));
const { GBKAT } = await import(new URL('gb_katalog.js', G));
const { GBBUDGET } = await import(new URL('gb_budget.js', G));
const { GBBSOLIDE } = await import(new URL('gb_budget_solide.js', G));
const neu = {};
for (const T of GBKAT.TYPEN) {
  if (!GBBUDGET.geht(T.id)) continue;
  delete GBBSOLIDE[T.id]; // (asked of the ladder, not of the file)
  const { s, v } = GBBUDGET.solideV(T.id, {});
  neu[T.id] = { s, v };
}
const text = `// ===================== natur-budget: the buildings of the catalogue in the level „Solide“, as the library sets them (GBBSOLIDE, pure) =====================
// Written by tools/garten/solide.mjs from the ladder of gb_budget.js – do not edit by hand. s: the level, v: what it sets (null: as in the catalogue).
export const GBBSOLIDE = ${JSON.stringify(neu, null, 2)};
`;
const roh = s => s.replace(/['"\s,]/g, '');
const gleich = roh(readFileSync(FILE, 'utf8')) === roh(text);
if (process.argv[2] === 'schreib') writeFileSync(FILE, text);
console.log(gleich ? 'gleich' : process.argv[2] === 'schreib' ? 'geschrieben' : 'verschieden: node tools/garten/solide.mjs schreib');
if (!gleich && process.argv[2] !== 'schreib') process.exit(1);
