// ===================== v25-werkstatt (23.12.2026): today's band mill in another size (WSAEGE) =====================
// Today's mill stands as on Falko's photos (garden/workshop.js). In a draft it takes other rails, a larger or smaller opening for the log, an electric motor,
// other feet: then it is drawn by the one source of all mills in the garden (werk/mod_saege.js), in the same moving groups – the head that runs along the
// rails, the unit that goes up and down on its posts –, so the game saws with it as before.
//   SAW.modell.bett(o)   the bed, standing on the mill's own ground plan        SAW.modell.kopf(an, o)   head and unit changed over to o, or back to today's
import * as THREE from 'three';
import { V } from '../core/head.js';
import { WORKS } from '../garden/workshop.js';
import { MODFORM } from './mod_form.js';
import { MODSAEGE } from './mod_saege.js';
import { MODSTOFF } from './mod_stoff.js';
export const WSAEGE = (() => {
  const SAW = WORKS.machines.find(m => m.key === 'saw').state;
  // the model's x runs towards the parked head: south in the drawing
  const bau = (fn, o) => {
    const S = MODFORM.sammler();
    fn(S, o);
    const g = MODSTOFF.gruppe(S);
    g.rotation.y = -Math.PI / 2;
    for (const m of g.children) m.userData.noMerge = true;
    return g;
  };
  let alt = null, // today's head and unit: what is shown again
    neu = null;
  function weg() {
    if (!neu) return;
    for (const g of neu) {
      g.parent.remove(g);
      g.traverse(q => q.isMesh && q.geometry.dispose());
    }
    neu = null;
  }
  function kopf(an, o) {
    const H = SAW.head,
      U = SAW.unit;
    if (!alt) alt = [...H.children.filter(c => c !== U && c !== SAW.cover), ...U.children];
    weg();
    for (const c of alt) c.visible = !an;
    const klein = an && o.bau === 'klein',
      h = an ? MODSAEGE.masse(o).h + (klein ? 0.2 : 0) : 1.9;
    // the tarpaulin over it: as high and as wide as what stands under it
    SAW.cover.scale.set(
      klein ? 0.97 : an ? Math.max(1, (MODSAEGE.masse(o).yp + 0.12) / 0.74) : 1,
      h / 1.9,
      an ? 1.15 : 1
    );
    if (!an) return;
    const k = bau(MODSAEGE.kopf, o),
      e = bau(MODSAEGE.einheit, o);
    e.position.y = SAW.zBlade;
    H.add(k);
    U.add(e);
    neu = [k, e];
  }
  SAW.modell = {
    bett(o) {
      const g = bau(MODSAEGE.bett, o);
      g.position.copy(V(SAW.xc, SAW.ym, 0));
      return g;
    },
    kopf,
    masse: MODSAEGE.masse,
  };
  return { SAW, T: THREE.REVISION };
})();
window.WSAEGE = WSAEGE;
