// ===================== v25-menue: four handles beside the thing itself (GGAMDING) =====================
// Without the menus (gg/gg_nur.js), or with the properties folded to their name, one can still take a thing and pull it about – and then wants to turn it, have
// a second one, be rid of it. Those three and „Mehr“, which brings the properties, stand in a small bar under what is chosen, and nowhere else. While something
// is dragged or set it is gone. (V65: on foot, too, while the mouse is free – the properties come only with „Mehr“ there.)
// The place comes from GGFENSTER.dingKasten(), a few times a second; nothing runs while nothing is chosen.
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGFENSTER } from './gg_fenster.js';
import { GGFINGER } from './gg_finger.js';
export const GGAMDING = (() => {
  let GG = null,
    el = null,
    zeigt = '';
  const W = window,
    body = document.body;
  // which of the handles this kind of thing has: a plant is not turned, what stands today has no second one
  // (F20: one made out of a picture can be smaller and larger)
  const gross = () => GG.sel.art === 'bau' && !!GBAU.eigenMass(GBAU.state.items.find(q => q.id === GG.sel.id));
  const KANN = { bau: ['dreh', 'kopie', 'weg'], pflanze: ['weg'], bestand: ['weg'], heute: ['weg'], baum: ['weg'] };
  const da = () =>
    !!GG &&
    GG.on &&
    !!GG.sel &&
    !!KANN[GG.sel.art] &&
    !GG.armiert &&
    (P.mode !== 'walk' || (!document.pointerLockElement && !GGFINGER.an() && !(W.GGZUFUSS && W.GGZUFUSS.traegt))) &&
    !body.dataset.ggweg &&
    !body.dataset.ggFlug &&
    !(W.GGNUR && W.GGNUR.besetzt) &&
    (body.dataset.gggreif === '1' ||
      (P.mode === 'walk' && !body.dataset.ggmehr) ||
      (!body.dataset.ggnur && GG.el.eig.classList.contains('klein') && !GG.el.eig.hidden));
  function mache() {
    el = document.createElement('div');
    el.id = 'ggamding';
    el.className = 'vw-bleibt';
    el.hidden = true;
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', 'Das gewählte Ding');
    const k = (id, bild, wort, titel) =>
      `<button type="button" data-ad="${id}" title="${titel}" aria-label="${titel}">${GG.ic(bild, 15)}${wort ? `<span>${wort}</span>` : ''}</button>`;
    el.innerHTML =
      k('klein', 'minus', '', 'Kleiner') +
      k('gross', 'plus', '', 'Größer') +
      k('dreh', 'rotr', '', 'Drehen um 15° (R)') +
      k('kopie', 'copy', '', 'Kopie daneben (Strg+D)') +
      k('weg', 'trash', '', 'Löschen (Entf)') +
      k('mehr', 'list', 'Mehr', 'Alle Eigenschaften zeigen');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ad]'),
        s = GG.sel;
      if (!b || !s) return;
      const a = b.dataset.ad;
      if (a === 'mehr') {
        GG.falt.setze('eig', true);
        if (P.mode === 'walk') body.dataset.ggmehr = '1';
        if (GGFENSTER.faltet) GGFENSTER.entfalte();
        const q = { art: s.art, id: s.id };
        if (W.GGNUR && W.GGNUR.an) W.GGNUR.setze(false);
        if (!GG.sel) GG.waehle(q.art, q.id);
        GG.neu();
      } else if (a === 'dreh') {
        const it = GBAU.state.items.find(q => q.id === s.id);
        if (it) GBAU.setOpt(it.id, 'az', it.az + 15);
      } else if (a === 'klein' || a === 'gross') GBAU.setze(s.id, {}, { f: a === 'gross' ? 1.1 : 1 / 1.1 });
      else if (a === 'kopie') GBAU.duplicate(s.id);
      else if (s.art === 'bau') GBAU.remove(s.id);
      else if (s.art === 'pflanze') GPLAN.remove(s.id);
      else if (W.GGBEST) W.GGBEST.entferne(s.art, s.id);
      b.blur();
    });
    for (const k2 of ['pointerdown', 'pointerup', 'dblclick', 'wheel', 'contextmenu'])
      el.addEventListener(k2, e => e.stopPropagation(), { passive: true });
    GG.el.bib.parentNode.appendChild(el);
  }
  function stelle() {
    const K = da() ? GGFENSTER.dingKasten() : null;
    if (!K || K[2] - K[0] < 1 || K[2] <= 0 || K[3] <= 0) {
      if (el && !el.hidden) el.hidden = true;
      return;
    }
    if (!el) mache();
    const art = GG.sel.art + (gross() ? '+' : '');
    if (zeigt !== art) {
      zeigt = art;
      const K2 = [...KANN[GG.sel.art], 'mehr', ...(gross() ? ['klein', 'gross'] : [])];
      for (const b of el.children) b.hidden = !K2.includes(b.dataset.ad);
    }
    const H = el.parentNode.getBoundingClientRect(),
      // the part of the picture no window stands over (without the menus all of it)
      F = body.dataset.ggnur ? [8, 8] : GGFENSTER.frei.map(v => Math.max(8, v)),
      x = (K[0] + K[2]) / 2;
    // (v25-zusammen: a thing behind a window – the bar lay on the window's words, and what it did was not to be seen)
    // (… nor beside one that lies below the picture)
    el.hidden = x < F[0] || x > H.width - F[1] || K[1] > H.height;
    if (el.hidden) return;
    const w = el.offsetWidth,
      h = el.offsetHeight,
      // (above the lever; and above the bar of tools, whose first cards it lay on)
      // (V65: the bar of tools itself – its layer covers the whole picture, and this one stood at the upper edge, far from the thing)
      G = document.querySelector('#gggriff .gg-griff-schnell'),
      g = G && !G.hidden && G.offsetHeight ? G.getBoundingClientRect().top - H.top - 8 : 1e4,
      unten = Math.min(H.height - 74, g) - h,
      // under the ring round the thing; where there is no room, over it
      luft = P.mode === 'walk' ? 14 : 44, // (on foot there is no ring round it)
      y = K[3] + luft <= unten ? K[3] + luft : Math.max(72, Math.min(K[1] - luft - h, unten));
    el.style.left = Math.round(Math.max(F[0], Math.min(x - w / 2, H.width - F[1] - w))) + 'px';
    el.style.top = Math.round(y) + 'px';
  }
  // V65: „Mehr“ on foot holds as long as the thing is chosen
  const mehrWeg = () => body.dataset.ggmehr && (P.mode !== 'walk' || !GG.sel) && (body.dataset.ggmehr = '');
  let acc = 0;
  KERN.tick(dt => {
    if (!GG || !GG.on) return;
    mehrWeg();
    acc += dt;
    // (it goes along while the view turns, a little slower when nothing is chosen)
    if (acc < (GG.sel ? 0.03 : 0.2)) return;
    acc = 0;
    stelle();
  }, 'gg/gg_amding');
  (window.GGQ = window.GGQ || []).push(g => {
    GG = g;
    KERN.on('gg:modus', d => !(d && d.on) && el && (el.hidden = true));
  });
  return {
    get offen() {
      return !!el && !el.hidden;
    },
  };
})();
window.GGAMDING = GGAMDING;
