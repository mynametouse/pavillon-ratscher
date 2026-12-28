// ===================== planer: the 3D garden leaves its plan for the card on the shelf (riss_plan.js) =====================
// Into the garden's own room (gp-<id>-riss-v1): once the garden is there, a moment after something has changed and when the page is left – only if the drawing is another one.
import { KERN } from '../../core/kern.js';
import { SAVE } from '../../core/save.js';
import { GPLAN } from '../../gplan/gplan.js';
import { GPMODEL } from '../../gplan/gplan_model.js';
import { GBAU } from '../../gbau/gb_modus.js';
import { RISSPLAN } from './riss_plan.js';
export const RISSMERKEN = (() => {
  const KS = SAVE.key('pav-riss-v1', { owner: 'planer', kind: 'text', def: '' }),
    WARTE = 2500;
  let uhr = 0,
    offen = false;
  // (a thing this version does not know, or a pipe in the ground: not in the picture)
  function bau(it) {
    try {
      return it.typ === 'leitung' ? null : GBAU.built(it);
    } catch (e) {
      return null;
    }
  }
  function pflanze(q) {
    const db = GPLAN.data && GPLAN.data.db,
      p = db && db.byId.get(q.id);
    if (!p) return null;
    return {
      art: GPMODEL.isTree(p) ? 'baum' : p.schicht === 'strauch' ? 'strauch' : 'staude',
      d: GPMODEL.sizeAt(p, 999, GPMODEL.seedOf(q)).w,
    };
  }
  function jetzt() {
    clearTimeout(uhr);
    if (!offen || !window.PAV_LOADED) return;
    // (plants are planned, but what they are has not been loaded yet: the drawing there is stays until then, 'gplan:daten')
    if (GPLAN.state.items.length && !(GPLAN.data && GPLAN.data.db)) return;
    offen = false;
    const L = RISSPLAN.formen({ items: GBAU.state.items, pflanzen: GPLAN.state.items }, { bau, pflanze }),
      t = L.length ? RISSPLAN.text(L) : '';
    if (t !== SAVE.get(KS)) SAVE.set(KS, t);
  }
  function bald() {
    offen = true;
    clearTimeout(uhr);
    uhr = setTimeout(() => (window.PAV_LOADED ? jetzt() : bald()), WARTE);
  }
  for (const e of ['gbau:geaendert', 'gplan:geaendert', 'gbau:entwurf', 'gplan:daten']) KERN.on(e, bald);
  // (before the page takes the garden back to the shelf: planer/laden.js listens without „capture“)
  addEventListener('pagehide', jetzt, true);
  document.addEventListener('visibilitychange', () => document.hidden && jetzt(), true);
  bald();
  return { jetzt, bald };
})();
