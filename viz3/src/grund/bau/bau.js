// ===================== bau3d: what stands on a property and around it, in three dimensions (BAU) =====================
// Everything there is: houses, hedges, fences, walls, ways, water, areas, trees and shrubs. The thin layer over the makers and its use: bau_schicht.js.
// Who draws ground and plants himself (the big program does) takes bau_fest.js: houses and lines only.
import { BAUSCHICHT } from './bau_schicht.js';
import { BAUHAUS } from './bau_haus.js';
import { BAULINIE } from './bau_linie.js';
import { BAUBODEN } from './bau_boden.js';
import { BAUBAUM } from './bau_baum.js';
export const BAU = BAUSCHICHT.neu({ haus: BAUHAUS, linie: BAULINIE, boden: BAUBODEN, baum: BAUBAUM });
