// ===================== natur-erleben 2: one picture dissolves into the next (BLENDE) =====================
// Where the light, the hour or the place changes at once, the page used to jump – and showed the half-finished picture while sky, light and shadows were
// worked out anew. Here the picture of now is laid over the view, whatever is to change changes under it, and only when that is done it dissolves.
// It moves a breath nearer meanwhile (the page's compositor does that, also while the processor is busy), so that the wait does not look like a halt.
//   BLENDE.halte(kind, art)     keeps the picture of now over the view; art 'hinein': it comes nearer quickly, as one goes down into it
//   BLENDE.los(ms)              lets it dissolve
//   BLENDE.bald(o)              … by itself, as soon as the light under it is ready; o as below
//   BLENDE.ueber(fn, o)         both: fn() changes something under it; o: { ms: how long it dissolves, min: at least held (s), max: at most (s) }
//   BLENDE.an                   is one shown?    BLENDE.haelt    … and not dissolving yet?    BLENDE.kommt    it waits for what lies under it, or dissolves already
// One small canvas, made at first use; nothing runs while none is shown.
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { cv } from '../game/input.js';
import { applyCam } from '../game/camera.js';
import { DN } from '../time/daynight.js';
import { renderFrame } from './render.js';
import { PROGRAMME } from './programme.js';
export const BLENDE = (() => {
  // geht: it is dissolving
  const S = { an: false, n: 0, ms: 0, wartet: null, geht: false, immer: false };
  let el = null,
    uhr = 0;
  function halte(kind = 'still', art = '') {
    // (a frozen page draws nothing by itself: there is no picture to go on from – its test asks for it)
    if (window.FREEZE && !S.immer) return false;
    try {
      const t0 = performance.now();
      if (!el) {
        el = document.createElement('canvas');
        el.id = 'blende';
        el.setAttribute('aria-hidden', 'true');
        cv.after(el); // (over the picture, under the plan's drawing)
      }
      clearTimeout(uhr);
      const k = Math.min(1, 1600 / Math.max(1, cv.width)),
        w = Math.max(1, Math.round(cv.width * k)),
        h = Math.max(1, Math.round(cv.height * k));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      // (what WebGL drew can only be read in the same task)
      applyCam();
      renderFrame(kind);
      el.getContext('2d').drawImage(cv, 0, 0, w, h);
      el.style.transition = '';
      el.className = '';
      void el.offsetWidth; // (its slow way nearer begins anew)
      el.className = 'da ' + art;
      S.an = true;
      S.geht = false;
      S.wartet = null; // (until its holder says so)
      S.n++;
      S.ms = Math.round(performance.now() - t0);
      return true;
    } catch (e) {
      weg();
      return false;
    }
  }
  function weg() {
    clearTimeout(uhr);
    S.an = S.geht = false;
    S.wartet = null;
    if (!el) return;
    el.className = '';
    el.width = el.height = 1; // (gives its memory back)
  }
  function los(ms = 800) {
    if (!S.an || !el) return;
    S.geht = true;
    el.style.transition = `opacity ${ms}ms ease-in-out`;
    el.classList.add('weg');
    clearTimeout(uhr);
    uhr = setTimeout(weg, ms + 80);
    markDirty();
  }
  // it dissolves by itself as soon as what is under it is ready
  function bald(o = {}) {
    const fertig = o.fertig || (S.wartet && S.wartet.fertig);
    if (S.an) S.wartet = { t: 0, bilder: 0, min: o.min ?? 0.12, max: o.max ?? 2.2, ms: o.ms ?? 700, fertig };
  }
  // a picture is held and does not dissolve yet
  const haelt = () => S.an && !S.geht;
  function ueber(fn, o = {}) {
    // (a second change while a picture is held: the same one stays – and whoever holds it without a time, a garden coming up, lets it go himself)
    const dabei = haelt();
    if (!dabei) halte(o.kind);
    if (!dabei || S.wartet) bald(o);
    let r;
    try {
      r = fn && fn();
    } catch (e) {
      weg();
      throw e;
    }
    markDirty(true);
    return r;
  }
  // the light of the new hour is there: sky, the light from all sides, the shade worked out for it – and nothing is left out of the picture because its
  // shader program is still being made (render/programme.js): it would jump in afterwards
  const bereit = () => {
    try {
      return !PROGRAMME.S.offen && (!DN.active || DN.ready());
    } catch (e) {
      return true;
    }
  };
  KERN.tick(dt => {
    const w = S.wartet;
    if (!w) return;
    w.t += dt;
    w.bilder++;
    if (w.t < w.max && (w.t < w.min || w.bilder < 3 || !bereit())) return void markDirty();
    S.wartet = null;
    los(w.ms);
    if (w.fertig) w.fertig();
  }, 'render/blende');
  return {
    halte,
    los,
    bald,
    ueber,
    weg,
    bereit,
    S,
    get an() {
      return S.an;
    },
    get haelt() {
      return haelt();
    },
    get kommt() {
      return S.an && (S.geht || !!S.wartet);
    },
  };
})();
window.BLENDE = BLENDE;
