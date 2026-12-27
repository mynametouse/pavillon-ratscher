// ===================== bau3d: houses, hedges, fences and walls without ground and plants (BAUFEST) =====================
// For the big program, which has its own land, ways and trees: BAUFEST.baue(paket, { THREE, S, hoehe, nur: ['haus', 'mauer'] }) – see bau_schicht.js.
import { BAUSCHICHT } from './bau_schicht.js';
import { BAUHAUS } from './bau_haus.js';
import { BAULINIE } from './bau_linie.js';
export const BAUFEST = BAUSCHICHT.neu({ haus: BAUHAUS, linie: BAULINIE });
