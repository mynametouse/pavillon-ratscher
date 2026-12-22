// ===================== natur: paths, beds, meadows, places, mounds, hedges, fences, walls in free forms (FORMEN, pure – gathered by gb_mehr.js) =====================
// Three sections, one per topic – each a list like FORMEN itself ({ typen: (H, KLEIN) => [ … ], klein: { id: (K, T0, o, B) => B }, ganz: { … } }), in its
// own block, so that three branches can write here at once. What a type with a free form says beside the usual (id, name, gruppe, kind: 'klein',
// text, def: H({ … }), gr: [], lim, fest: KLEIN):
//   frei: 'linie' | 'flaeche'   it is drawn by hand (gg/gg_zeichnen.js): a centre line of width o.f.b, or a closed outline
//   breit: [least, usual, greatest]     a line's width in metres (for the tool's slider and its two handles)
//   fl: true                    it lies on the ground (what stands on it is taken first); a hedge, a fence, a wall: not
//   wahl: [{ k, name, def, opt: [{ id, name, text }] }]   its choices as in gb_katalog.js: Belag, Rand, Bepflanzung … → o.belag, o.rand
//   karten: [{ id, name, text, o: { … }, f?: { p, b } }]  one card of the library per entry instead of one for the type (picture bau-<type>-<id>)
//   regal: the heading its cards stand under (shelf „Flächen & Wege“ or „Hecken & Zäune“, by gruppe)
//   zeichen: { fuell: '#c9c2b2' }   its colour while it is drawn
// ---------------- paths (natur-wege) ----------------
import { GBWEG } from './gb_weg.js';
const WEGE = GBWEG.SORTEN;

// ---------------- areas (natur-flaechen) ----------------
import { GBFLAECHE } from './gb_flaeche.js';
const FLAECHEN = GBFLAECHE.SORTEN;

// ---------------- lines (natur-linien) ----------------
import { GBLINIE } from './gb_linie.js';
const LINIEN = GBLINIE.SORTEN;

// ---------------- all of them ----------------
const TEILE = [WEGE, FLAECHEN, LINIEN];
export const FORMEN = {
  typen: (H, KLEIN) => TEILE.flatMap(t => (t.typen ? t.typen(H, KLEIN) : [])),
  klein: Object.assign({}, ...TEILE.map(t => t.klein || {})),
  ganz: Object.assign({}, ...TEILE.map(t => t.ganz || {})),
};
