// ===================== V34: the generator at the workshop as it is (WAGG) =====================
// Falko, 24.12.2026, 16:29: the workshop runs on „dem Benzingenerator, den wir da haben“. Until now a few boxes stood for it (garden/workshop.js, from the photos: a frame of orange
// tube); now it is the model of fert/fert_mod_strom.js – frame, tank, engine, sockets, two wheels –, in the same group, so it moves with the workshop's layout and with a draft.
//   WAGG.modell            its group: the panel with the sockets towards +y      WAGG.laeuft(an)   the story lets it run (gg/gg_fertigung_aggregat.js); it runs by itself with the game's machines
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { V } from '../core/head.js';
import { WORKS } from '../garden/workshop.js';
import { FMSTROM } from '../fert/fert_mod_strom.js';
import { FSTOFF } from '../fert/fert_stoff.js';
export const WAGG = (() => {
  const GEN = WORKS.GEN,
    G = GEN.g,
    { random } = Math,
    modell = new THREE.Group();
  for (const m of [...G.children]) if (m.isMesh) m.removeFromParent();
  const N = FMSTROM.aggregat({ grob: true });
  modell.name = 'werk:aggregat';
  modell.userData.noMerge = true;
  for (const t of ['aggregat', 'zug']) modell.add(...FSTOFF.gruppe(N, t).children.slice());
  modell.position.copy(V(GEN.x, GEN.y, 0));
  G.add(modell);
  let film = false,
    still = true;
  // (one sees it work: it shakes a little on its rubbers)
  KERN.tick(() => {
    const an = film || WORKS.genOn;
    if (!an && still) return;
    still = !an;
    modell.position.set(
      GEN.x + (an ? (random() - 0.5) * 0.0011 : 0),
      an ? random() * 0.0007 : 0,
      -GEN.y + (an ? (random() - 0.5) * 0.0011 : 0)
    );
  }, 'werk/platz_aggregat');
  return { modell, GEN, laeuft: an => (film = !!an) };
})();
window.WAGG = WAGG;
