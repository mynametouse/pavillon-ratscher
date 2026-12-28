// ===================== planer: what this property says to whoever invites guests (window.SITE.gaeste) =====================
// „Gäste“ (gg/gg_gaeste.js) asks for it at the beginning of each party: the packet as gaeste_rein.js reads it, with what the draft has changed of today's houses, with its gates and its shaped ground.
import { KERN } from '../../core/kern.js';
import { BUILD } from '../../core/geo.js';
import { GBAU } from '../../gbau/gb_modus.js';
import { GELAENDE } from './gelaende.js';
import { HAEUSER } from './haeuser.js';
import { gaesteOrt } from './gaeste_rein.js';
export const GAESTEORT = (() => {
  const S = window.SITE;
  // the ground, if there is anything of a slope in the garden and out to the street (shaped ground counts, too)
  function hoehe() {
    const X = S.garden.map(q => q[0]),
      Y = S.garden.map(q => q[1]),
      [x0, x1, y0, y1] = [Math.min(...X) - 25, Math.max(...X) + 25, Math.min(...Y) - 25, Math.max(...Y) + 25],
      s = Math.max(3, Math.hypot(x1 - x0, y1 - y0) / 40);
    let a = 1e9,
      b = -1e9;
    const geformt = GBAU.state.items.some(it => /^(boden-|huegel)/.test(it.typ));
    if (GELAENDE.flach && !geformt) return null;
    for (let y = y0; y <= y1; y += s)
      for (let x = x0; x <= x1; x += s) {
        const h = KERN.ground(x, y) || 0;
        a = Math.min(a, h);
        b = Math.max(b, h);
      }
    return b - a > 0.2 || geformt ? (x, y) => KERN.ground(x, y) || 0 : null;
  }
  const lies = () =>
    gaesteOrt(HAEUSER.mitTueren(), S, {
      da: k => !(BUILD[k] && BUILD[k].weg),
      jetzt: (k, x, y) => {
        const b = BUILD[k];
        return b && b.tf && (b.dx || b.dy || b.da) ? b.tf(x, y) : [x, y];
      },
      tore: GBAU.state.items
        .filter(it => it.typ === 'gartentor' || it.typ === 'einfahrtstor')
        .map(it => ({ x: it.x, y: it.y, b: (it.o && it.o.w) || (it.typ === 'gartentor' ? 1.1 : 3.2) })),
      hoehe: hoehe(),
    });
  S.gaeste = lies;
  return { lies };
})();
window.GAESTEORT = GAESTEORT;
