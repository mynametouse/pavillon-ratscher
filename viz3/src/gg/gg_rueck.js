// ===================== natur-menue: the plan keeps the whole garden in sight (GGRUECK) =====================
// Falko, 23.12.2026: „dass keine Menüs im Weg sind“. „Plan & Listen“ lay over half of the garden in the plan. While the plan shows the whole garden as the
// frame framed it (GG.planRahmen), it slides into what is free when a window opens at a side or the library folds, and back when the window goes. A plan that
// was moved or zoomed by hand stays as it is, and nothing moves because something was chosen (it would slip away under the pointer). The same when the browser's
// window is pulled to another size.
//   the windows say so with the event gg:seiten (gg/gg_fenster.js, gg/gg_bibliothek.js)
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { SITEPLAN } from '../world/siteplan.js';
export const GGRUECK = (() => {
  const T = 0.24; // s
  let GG = null,
    Z = null; // on its way: { von, nach, jetzt, t }
  const hier = () => ({ th: P.th, tx: P.tx, ty: P.ty }),
    gleich = (a, b) => Math.abs(a.th - b.th) + Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty) < 1e-6,
    setz = q => {
      P.th = q.th;
      P.tx = q.tx;
      P.ty = q.ty;
    },
    ruhig = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // the whole garden, as the frame framed it last (or on its way there)
  const ganz = () => {
    if (!GG || !GG.on || GG.ansichtNow() !== 'plan' || document.body.dataset.ggFlug) return false;
    const q = Z ? Z.jetzt : GG.planRahmen.zuletzt;
    return !!q && gleich(P, q);
  };
  function rueck() {
    const war = ganz();
    Z = null;
    if (!war) return false;
    const von = hier();
    GG.planRahmen();
    const nach = hier();
    if (gleich(von, nach) || ruhig()) return true;
    setz(von);
    Z = { von, nach, jetzt: von, t: 0 };
    markDirty(true);
    return true;
  }
  KERN.tick(dt => {
    if (!Z) return;
    // (somebody took hold of the plan meanwhile: it is his)
    if (!ganz()) return void (Z = null);
    Z.t = Math.min(1, Z.t + dt / T);
    const f = Z.t * Z.t * (3 - 2 * Z.t),
      m = k => (Z.t < 1 ? Z.von[k] + (Z.nach[k] - Z.von[k]) * f : Z.nach[k]);
    Z.jetzt = { th: m('th'), tx: m('tx'), ty: m('ty') };
    setz(Z.jetzt);
    if (Z.t >= 1) Z = null;
    markDirty(true);
    if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
  }, 'gg/gg_rueck');
  // (after the layout of what has just been drawn)
  KERN.on('gg:seiten', () => requestAnimationFrame(() => requestAnimationFrame(rueck)));
  // … and when somebody has pulled the browser's window narrower or wider
  let warte = 0;
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(warte);
      warte = setTimeout(rueck, 250);
    },
    { passive: true }
  );
  (window.GGQ = window.GGQ || []).push(g => (GG = g));
  return { rueck, ganz };
})();
window.GGRUECK = GGRUECK;
