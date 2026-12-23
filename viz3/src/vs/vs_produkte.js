// ===================== natur versorgung: the products of the three trades in one place, and what a row of the list costs (VSPROD, pure) =====================
//   VSPROD.von(key)      a product, or null            VSPROD.liste(keys)   several, cheapest first
//   VSPROD.preis(bez)    € per unit of a list row „Versorgung“: rows of a device begin with „<name of the product>“, material with its own beginning
import { VSPROD_STROM } from './vs_produkte_strom.js';
import { VSPROD_WASSER } from './vs_produkte_wasser.js';
import { VSPROD_WAERME } from './vs_produkte_waerme.js';
import { VSGRUND } from './vs_grund.js';
import { ROBPROD } from '../pflege/rob_produkte.js'; // v25-roboter
export const VSPROD = (() => {
  const L = [VSPROD_STROM, VSPROD_WASSER, VSPROD_WAERME],
    P = Object.assign({}, ROBPROD.produkte, ...L.map(e => e.produkte)),
    KL = { guenstig: 'günstig', solide: 'solide', sehrgut: 'sehr gut' };
  // trench and lines: rough prices of building merchants, December 2026 (assumption: self-dug, without work)
  const GRABEN = [
    ['Kabelsand', 3.2, 'm'],
    ['Trassenwarnband', 0.25, 'm'],
    ['Leerrohr', 1.6, 'm'],
    ['Kabelschellen', 0.9, 'm'],
    ['Leitung Modulkabel', 2.4, 'm'],
    ['Leitung Batteriekabel', 9, 'm'],
    ['Leitung Erdkabel', 3.4, 'm'],
    ['Leitung Trinkwasserrohr', 3.2, 'm'],
    ['Leitung PE-Rohr', 2.2, 'm'],
    ['Leitung Warmwasserrohr', 6.5, 'm'],
    ['Leitung Heizrohr', 24, 'm'],
    ['Leitung Abwasserrohr', 8, 'm'],
    ['Leitung Regenrohr', 6, 'm'],
    ['Leitung Rauchrohr', 95, 'm'],
    ['Leitung Datenkabel', 1.1, 'm'],
  ];
  const mat = L.flatMap(e => e.material).concat(GRABEN, VSGRUND.material, ROBPROD.material),
    CACHE = new Map();
  function preis(bez) {
    if (CACHE.has(bez)) return CACHE.get(bez);
    let v = 0,
      n = 0;
    // the longest beginning that fits wins („Akku 100“ before „Akku“)
    for (const e of [...L, ROBPROD].flatMap(q => Object.values(q.produkte)))
      if (e.name.length > n && bez.startsWith(e.name)) [v, n] = [e.eur, e.name.length];
    for (const e of mat) if (e[0].length > n && bez.startsWith(e[0])) [v, n] = [e[1], e[0].length];
    CACHE.set(bez, v);
    return v;
  }
  const GW = { strom: 0, wasser: 1, waerme: 2 },
    vonG = g => (g in GW ? L[GW[g]].produkte : P);
  return {
    alle: P,
    // (two trades may use the same key: gewerk 'strom' | 'wasser' | 'waerme' says whose)
    von: (k, gewerk) => vonG(gewerk)[k] || null,
    liste: (ks, gewerk) =>
      ks
        .map(k => vonG(gewerk)[k] && Object.assign({ key: k }, vonG(gewerk)[k]))
        .filter(Boolean)
        .sort((a, b) => a.eur - b.eur),
    preis,
    KL,
  };
})();
if (typeof window !== 'undefined') window.VSPROD = VSPROD;
