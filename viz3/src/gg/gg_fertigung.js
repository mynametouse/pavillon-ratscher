// ===================== natur-fertigung 10: „Fertigung“ – end-grain boards as automatically as it goes (GGFERTIGUNG) =====================
// Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden … Das natürlich trennen von der Gartenpflege, sondern eher
// auf die Werkstatt beziehen.“ One tool in the row, one sheet: how many minutes of work a board costs, where it jams, four ready stages, the router at work.
//   GGFERTIGUNG.zeige(bool)   .fraese(o)  puts the router into the draft if there is none and shows it at work      .zustand()  (tests)
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { toast } from '../audio/audio.js';
import { WORKS } from '../garden/workshop.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { FBRETT } from '../fert/fert_brett.js';
import { GGFRAESE } from './gg_fertigung_fraese.js';
export const GGFERTIGUNG = (() => {
  const U = { an: false, el: null, B: FBRETT.ok({}) };
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const meine = typ => (GBAU.state.items || []).find(q => q.typ === typ) || null;
  // where the router goes when there is none: a free place in or at the workshop (werk/platz.js), else before its open front
  function ort(typ) {
    const W = window.WPLATZ;
    if (W && W.platz) {
      const p = W.platz(typ, {});
      if (p) return p;
    }
    const T = window.BUILD && window.BUILD.werkstatt,
      p = T ? T.tf(-3.1, -35.6) : [0, 0];
    void WORKS;
    return { x: p[0], y: p[1], az: 90 + (T ? T.da || 0 : 0) };
  }
  function stelle(typ, name) {
    const p = ort(typ);
    let id = 0;
    const tu = () => {
        id = GBAU.add(typ, p.x, p.y, { az: p.az });
      },
      R = rahmen();
    if (R && R.verlauf && R.verlauf.gruppe) R.verlauf.gruppe(name, tu);
    else tu();
    GB3D.sync(GBAU.state.items);
    return id;
  }
  function fraese(o = {}) {
    let it = meine('fert-fraese');
    if (!it) {
      const id = stelle('fert-fraese', 'Tisch-CNC');
      it = GBAU.state.items.find(q => q.id === id);
      if (!it) return false;
      toast('Die Fräse steht jetzt an der Werkstatt.', 2600);
    }
    if (U.an) zeige(false);
    const R = rahmen();
    if (R && R.waehle) R.waehle(null);
    return GGFRAESE.zeig(it.id, Object.assign({ B: U.B }, o));
  }
  function mache() {
    if (U.el) return U.el;
    const e = (U.el = document.createElement('section')),
      R = rahmen(),
      bib = R && R.el && R.el.bib;
    e.id = 'ggfertigung';
    e.className = 'gg-fenster';
    e.dataset.platz = 'links';
    e.hidden = true;
    e.setAttribute('aria-label', 'Fertigung');
    ((bib && bib.parentNode) || ($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('[data-akt]');
      if (!b) return;
      if (b.dataset.akt === 'zu') zeige(false);
      if (b.dataset.akt === 'fraese') fraese();
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    return e;
  }
  function neu() {
    mache().innerHTML = `<header><b>Fertigung</b><button type="button" class="gg-sq sm" data-akt="zu" aria-label="Schließen">×</button></header>
<div class="gg-inhalt"><button type="button" class="gg-btn acc" data-akt="fraese">Der Fräse zusehen</button></div>`;
  }
  function zeige(v = !U.an) {
    U.an = !!v;
    neu();
    U.el.hidden = !U.an;
    if (U.an) document.body.dataset.ggfertigung = '1';
    else delete document.body.dataset.ggfertigung;
    const R = rahmen();
    if (R && R.neu) R.neu();
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.werkzeug)
      GG.werkzeug({ id: 'fertigung', name: 'Fertigung', order: 40, an: () => U.an, schalte: v => zeige(v) });
    if (GG.taste) GG.taste('escape', () => (GGFRAESE.zu(), true), { wenn: () => GGFRAESE.S.an, fenster: 'ggfraese' });
    // the frame's rule for windows (natur-menue): Esc, one window at one place, stepping back while something is dragged
    if (GG.melde) {
      GG.melde({
        id: 'ggfertigung',
        name: 'Fertigung',
        platz: 'links',
        el: () => U.el,
        offen: () => U.an,
        zu: () => zeige(false),
      });
      GG.melde({
        id: 'ggfraese',
        name: 'Die Fräse bei der Arbeit',
        platz: 'ganz',
        el: () => document.getElementById('ggfraese'),
        offen: () => GGFRAESE.S.an,
        zu: () => GGFRAESE.zu(),
      });
    } else if (GG.taste) GG.taste('escape', () => (zeige(false), true), { wenn: () => U.an });
  });
  KERN.on('gbau:modus', () => {
    if (GGFRAESE.S.an) GGFRAESE.zu();
    if (U.an) zeige(false);
  });
  return { U, zeige, fraese, meine, zustand: () => ({ an: U.an, fraese: GGFRAESE.S.an, B: U.B }) };
})();
window.GGFERTIGUNG = GGFERTIGUNG;
