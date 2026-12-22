// ===================== echt-bauen spiel: sound and life of the building site in the app (the connection) =====================
// gg_schau_ton.js and gg_schau_leben.js know neither the page nor the sound engine: here they get both – the eye that looks (its place and
// its right hand for the stereo), the effects bus of audio/audio.js, the weather, the hour, the dog, the materials – and the events of KERN.
// Nothing runs until a building is shown (`schau:start`); nobody but KERN is asked to call anything.
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty, plain } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GGTON } from './gg_schau_ton.js';
import { GGLEBEN } from './gg_schau_leben.js';
export const GGSPIEL = (() => {
  const OHR = { p: [0, 0, 0], r: [1, 0] };
  const tagt = () => !!DN.active;
  // the weather as the texts ask for it; asked at most every five seconds (its state is a big object)
  let wx = null,
    wxT = -1e9;
  function wetter() {
    const j = performance.now();
    if (j - wxT < 5000) return wx;
    wxT = j;
    wx = null;
    const W = window.WETTER && window.WETTER.state ? window.WETTER.state() : null;
    if (W && W.w) {
      const c = W.cur || {};
      wx = {
        regen: c.rain || 0,
        schnee: c.snow || 0,
        wind: c.wind || 0,
        wolken: c.cover,
        sicht: c.vis,
        temp: W.w.temp,
      };
    }
    return wx;
  }
  const schau = (k, ...a) => {
    const G = window.GGSCHAU;
    try {
      return G && typeof G[k] === 'function' ? G[k](...a) || null : null;
    } catch (e) {
      return null;
    }
  };
  GGTON.umgebung({
    raw: () => (audio.ready() ? audio.raw() : null),
    ohr() {
      const e = cam.matrixWorld.elements;
      OHR.p[0] = e[12];
      OHR.p[1] = -e[14];
      OHR.p[2] = e[13];
      const l = Math.hypot(e[0], e[2]) || 1;
      OHR.r[0] = e[0] / l;
      OHR.r[1] = -e[2] / l;
      return OHR;
    },
    schritt: (x, y, laut) => audio.at('step_grass', x, y, { vol: laut, ref: 7, rate: 0.93 + Math.random() * 0.14 }),
    wo: w => schau('kopf', w),
  });
  GGLEBEN.umgebung({
    stage,
    cam,
    scene,
    V,
    mat: o => plain(o),
    dirty: s => markDirty(s),
    save: SAVE,
    heute: () =>
      tagt()
        ? DN.dateStr(CLOCK.t, true).replace(/^\S+, /, '')
        : new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }),
    wetter,
    stunde: () => (tagt() ? (CLOCK.t % 1440) / 60 : null),
    hell: () => (tagt() && DN.state ? DN.state.sunEl > 0 : undefined),
    // the stage's figures, if it tells where they are (GGSCHAU.kopf(who) → [x, y, z] of the head)
    kopf: w => schau('kopf', w),
    first: () => schau('first'),
    boden: (x, y) => KERN.ground(x, y),
    hund() {
      const H = window.HUND;
      if (!H || !H.on || !H.model || !H.model.g.visible) return null;
      return { name: H.name, x: H.x, y: H.y };
    },
  });
  GGTON.verbinde(KERN);
  GGLEBEN.verbinde(KERN);
  return { wetter };
})();
window.GGSPIEL = GGSPIEL;
