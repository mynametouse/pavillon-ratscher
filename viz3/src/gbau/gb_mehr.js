// ===================== natur 0: types that live in files of their own (GBMEHR, pure) =====================
// The catalogue (gb_katalog.js) and the construction (gb_bau.js) are big files; what came on 22.12.2026 and later stands in its own file and is only
// gathered here. Such a file exports
//   { typen: (H, KLEIN) => [ … ]       catalogue entries as in gb_katalog.js (H(def): the common defaults, KLEIN: `fest` of a small thing or an area)
//     klein: { id: (K, T0, o, B) => B }    how a small thing, an area, a line is built: K the kit of gb_bau.js (box, prism, stab, pipe, plane, stein … fl for the
//                                      list), B what the rest of the program reads (top, info, bareL, walks …) – called by klein() of gb_bau.js
//     ganz: { id: (K, T0, o) => G } }  a whole building that is not a box with a roof: hands back everything build() does (as gb_wg.js)
// A type with a free form says frei: 'linie' | 'flaeche' (gb_form.js); GBKAT.opts then keeps o.f and sets o.w, o.d to its box.
import { TIERE2 } from './gb_mehr_tierchen.js'; // natur-tierchen
import { FORMEN } from './gb_mehr_formen.js';
import { HAEUSER2 } from './gb_mehr_haeuser.js';
import { AUSSEN2 } from './gb_mehr_aussen.js';
import { BACH2 } from './gb_mehr_bach.js';
import { GBHANGBACH } from './gb_hangbach.js'; // a brook of one's own down a slope
import { HIRNHOLZ } from './gb_mehr_hirnholz.js'; // natur-hirnholz
import { VERSORGUNG } from './gb_mehr_versorgung.js'; // natur-versorgung
import { PFLEGEDING } from './gb_mehr_pflege.js'; // v25-roboter
import { WERKBAU2 } from './gb_mehr_werkbau.js'; // v25-werkstatt
import { WSMASCH } from './gb_mehr_werkstatt.js'; // v25-maschinen
import { FERTIGUNG } from '../fert/fert_typen.js'; // v25-fertigung
export const GBMEHR = (() => {
  const L = [FORMEN, HAEUSER2, AUSSEN2, BACH2, HIRNHOLZ, VERSORGUNG, PFLEGEDING],
    alle = k => Object.assign({}, ...L.map(m => m[k] || {}));
  L.push(TIERE2); // natur-tierchen
  L.push(WERKBAU2); // v25-werkstatt
  L.push(WSMASCH); // v25-maschinen
  L.push(FERTIGUNG); // v25-fertigung
  L.push(GBHANGBACH.SORTEN);
  return {
    typen: (H, KLEIN) => L.flatMap(m => (m.typen ? m.typen(H, KLEIN) : [])),
    // natur-aussen: … and what is known by its id only, as a single thing is (gb_katalog.js DING): neither listed among the types nor built from parts
    allein: (H, KLEIN) => L.flatMap(m => (m.allein ? m.allein(H, KLEIN) : [])),
    klein: alle('klein'),
    ganz: alle('ganz'),
    dazu: alle('dazu'), // v25-werkstatt: what a type adds to the building the catalogue's kind makes – (K, T0, o, B)
    gruppen: L.flatMap(m => m.gruppen || []), // natur-bach: ready-made corners of a file's own things, as GBKAT.VORLAGEN
  };
})();
