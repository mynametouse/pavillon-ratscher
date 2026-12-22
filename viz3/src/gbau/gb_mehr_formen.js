// ===================== natur: paths, beds, meadows, places, mounds, hedges, fences, walls in free forms (FORMEN, pure – gathered by gb_mehr.js) =====================
// ---------------- lines (natur-linien) ----------------
import { GBLINIE } from './gb_linie.js';
const LINIEN = GBLINIE.SORTEN;

// ---------------- all of them ----------------
const TEILE = [LINIEN];
export const FORMEN = {
  typen: (H, KLEIN) => TEILE.flatMap(t => (t.typen ? t.typen(H, KLEIN) : [])),
  klein: Object.assign({}, ...TEILE.map(t => t.klein || {})),
  ganz: Object.assign({}, ...TEILE.map(t => t.ganz || {})),
};
