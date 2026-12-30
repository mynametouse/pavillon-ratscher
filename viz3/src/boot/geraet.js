// ===================== V60: what kind of device is this (GERAET) =====================
// Falko, 30.12.2026, 0:54: „Arbeite parallel auch an einer vollständigen Version, die fürs Handy geeignet ist, z. B. für iPhone 12 mini“. Up to V59 a phone got the garden mode's old windows of
// October. The general planner had meanwhile learnt to be used with fingers (gg/gg_finger.js: tap for click, a button for every key; shell/css/ruhig.css: its windows on a narrow screen) – here
// Falko's own garden says, before anything else runs, that it wants the same: on whatever is used with fingers only. A laptop gets nothing of it, with a touch screen neither: its mouse counts.
//   GERAET.finger   no mouse, no trackpad: a phone or a tablet      GERAET.handy   … with the narrower side under 600 points: a phone
import { FINGERWORT } from '../grund/sprache/finger.js';
export const GERAET = (() => {
  const mq = q => !!(window.matchMedia && matchMedia(q).matches),
    finger = mq('(hover: none) and (pointer: coarse)'),
    handy = finger && Math.min(window.innerWidth, window.innerHeight) < 600,
    D = document.documentElement.dataset;
  // (the general planner says it in its page's head for everybody: viz3/planer/bauen3d.py)
  if (finger && !D.finger) {
    Object.assign(D, { finger: 'an', look: D.look || 'ruhig', figur: D.figur || 'frei' });
    // (every sentence of the program that speaks of clicking is read for fingers as it comes; there its own layer does it, in two languages: grund/sprache/sprache.js)
    FINGERWORT.an();
  }
  if (handy) D.handy = '1';
  return { finger, handy };
})();
window.GERAET = GERAET;
