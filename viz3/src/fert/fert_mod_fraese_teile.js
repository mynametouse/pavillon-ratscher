// ===================== V27c: what belongs to the gantry router (FTEILE, pure) =====================
// The tools in their holders, the fixed stop and the side clamps, the stand with what is under it, the emergency stop, the screen. The machine itself: fert_mod_fraese.js.
//   FTEILE.werkzeug(id, { r })   { netze, L }  id: plan kehl fase rund taster – the nose at z = L, the tip at z = 0, cone and stud above the nose
//   FTEILE.klemmen(l, b)         { netze, HUB }  stop and clamps round a blank of l × b mm (its middle at 0/0, z = 0 the table): parts spann (fixed), spannX, spannY (move by HUB)
//   FTEILE.gestell()             { part:surface nets, part „fest“ } the stand with two shelves, compressor and vacuum below, emergency stop, screen, hoses to the machine
import { FNETZ } from './fert_netz.js';
import { FMASS } from './fert_mass.js';
export const FTEILE = (() => {
  // (first the interface, the pieces follow)
  const leer = teil => {
    const N = FNETZ.neu();
    N.teil(teil).stoff('metall');
    return N.fertig();
  };
  return {
    werkzeug: id => ({ netze: leer('wz'), L: FMASS.LAENGE[id] }),
    klemmen: () => ({ netze: leer('spann'), HUB: FMASS.HUB }),
    gestell: () => leer('fest'),
  };
})();
