// ===================== natur: more buildings for the library (HAEUSER2, pure – gathered by gb_mehr.js) =====================
// Falko, 22.12.2026: „mehr Gebäude, Optionen in der Bibliothek … möglichst sehr realistisch“ – and not all of them straight boxes. Each
// building has a file of its own (gb_haus_*.js): its entry in the catalogue (typ) and how it is built (baue: everything GBBAU.build hands back).
// Common to all of them: T.ganz (not the framed house of gb_bau.js: no windows by hand, no styles for a roof it does not have), T.wahl (its own
// choices), T.passe (what follows from them).
import { HSCHAEFER } from './gb_haus_schaefer.js';
import { HJURTE } from './gb_haus_jurte.js';
const HAEUSER = [HSCHAEFER, HJURTE];
export const HAEUSER2 = {
  typen: H => HAEUSER.map(m => m.typ(H)),
  klein: {},
  ganz: Object.fromEntries(HAEUSER.map(m => [m.typ(o => o).id, m.baue])),
};
// what is bought for them beside timber, boards, roofing: [the row's beginning, € per unit, is it wood one can saw oneself] – rough prices of
// 2026, assumed; gb_liste.js asks here first
const PREISE = [
  // wagon
  ['Speichenräder', 230, false],
  ['Eisenräder', 90, false],
  ['Gummibereifte Räder', 110, false],
  ['Achsen mit Drehschemel', 240, false],
  ['Kurbelstützen', 32, false],
  ['Bogenspanten', 38, true],
  ['Bogenblenden', 60, true],
  ['Dachdämmung', 14, false],
  ['Wanddämmung', 13, false],
  ['Bodendämmung', 15, false],
  ['Innenschalung', 17, true],
  ['Wellblech, rund gebogen', 34, false],
  ['Klappläden', 85, true],
  ['Geländer', 42, true],
  ['Kleiner Holzofen', 780, false],
  ['Koje mit Matratze', 420, false],
  ['Textilien, Geschirr', 690, false],
  // yurt
  ['Wandbank mit Polster', 760, true],
  ['Blendbretter, gebogen', 9, true],
  ['Scherengitter', 1.6, true],
  ['Gewebte Spannbänder', 3.5, false],
  ['Dachkranz', 380, false],
  ['Dachstangen', 9, true],
  ['Segeltuch', 26, false],
  ['Wollfilz', 24, false],
  ['Innentuch', 6, false],
  ['Spanngurte', 95, false],
  ['Lichtkuppel', 260, false],
];
export const hausPreis = bez => {
  const e = PREISE.find(q => bez.startsWith(q[0]));
  return e ? [e[1], e[2]] : null;
};
