// ===================== echt-bauen spiel: sound and life of the building site in the app (the connection) =====================
// gg_schau_ton.js and gg_schau_leben.js know neither the page nor the sound engine: here they get both – the eye that looks (its place and
// its right hand for the stereo), the effects bus of audio/audio.js, the weather, the hour, the dog, the materials – and the events of KERN.
// Nothing runs until a building is shown (`schau:start`); nobody but KERN is asked to call anything.
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { markDirty, plain } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { GB3D } from '../gbau/gb_3d.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GGSCHBUCH } from './gg_schau_buch.js';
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
  // the building that is shown: its plan, its name, the end of its ridge (there the wreath is drawn up), its middle – by the id of the
  // start event, out of the planned things; worked out once
  let BAU = null;
  function bau(id) {
    if (!id || (BAU && BAU.id === id)) return BAU;
    BAU = null;
    try {
      const L = GB3D.LIVE.get(id);
      if (!L || !L.B) return null;
      // the plan the stage plays (gg/gg_schau.js), else the building's own
      const G = window.GGSCHAU,
        W =
          G && G.plan
            ? G.plan(L.B)
            : window.GBWERK && window.GBWERK.planVon
              ? window.GBWERK.planVon(L.B)
              : typeof L.B.werk === 'function'
                ? L.B.werk()
                : null,
        F = L.B.facts || {},
        welt = (x, y, z) => [...GB3D.toSite(L.r, x, y), (L.gz || 0) + z],
        f = first(L.B.parts || []);
      BAU = {
        id,
        plan: W,
        typ: (W && W.typ) || L.it.t || '',
        name: F.name || (W && W.name) || '',
        mitte: welt(0, 0, 0),
        first: f ? welt(...f) : null,
      };
    } catch (e) {
      console.warn('gg_schau_spiel', e);
    }
    return BAU;
  }
  // where the wreath hangs: at the front end of the ridge purlin (the highest long timber, no board) – or, where nothing but rafters goes
  // up to the ridge, at the top of the front pair
  const STAMM = /holz|balken|trim/;
  function first(P) {
    let h = null,
      s = null;
    for (const p of P) {
      if (!STAMM.test(p.m)) continue;
      if (p.t === 'box') {
        const [x0, x1, y0, y1, z0, z1] = p.a,
          l = Math.max(x1 - x0, y1 - y0),
          d = Math.min(x1 - x0, y1 - y0, z1 - z0);
        if (l < 1.2 || d < 0.045 || (h && (z1 < h.z - 0.02 || (z1 < h.z + 0.02 && l <= h.l)))) continue;
        h = { z: z1, l, p: y1 - y0 > x1 - x0 ? [(x0 + x1) / 2, y1 - 0.12, z1] : [x1 - 0.12, (y0 + y1) / 2, z1] };
      } else if (p.t === 'prism' && p.poly && p.a1 - p.a0 >= 0.04) {
        const o = p.poly.reduce((m, q) => (q[1] > m[1] ? q : m)),
          l = Math.max(...p.poly.map(q => Math.abs(q[0] - o[0])));
        if (l < 0.9 || (s && (o[1] < s.z - 0.02 || (o[1] < s.z + 0.02 && p.a1 <= s.a)))) continue;
        s = { z: o[1], a: p.a1, p: p.ax === 'x' ? [p.a1 - 0.02, o[0], o[1]] : [o[0], p.a1 - 0.02, o[1]] };
      }
    }
    return h && !(s && s.z > h.z + 0.25) ? h.p : s && s.p;
  }
  // where a person of the stage has the head (GGSCHAU.B.kopf); building by hand: the player's own figure is one of the four or a fifth
  const KOPF = [0, 0, 0];
  function kopf(w) {
    const B = window.GGSCHAU && window.GGSCHAU.B;
    if (!B || !B.kopf || (B.LEUTE && B.LEUTE[w] && !B.LEUTE[w].sichtbar)) return null;
    try {
      const q = B.kopf(w, KOPF);
      return q && Number.isFinite(q[0]) ? q : null;
    } catch (e) {
      return null;
    }
  }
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
    wo: kopf,
    bau,
    tempo() {
      const B = window.GGSCHAU && window.GGSCHAU.B;
      return B && B.D && B.laeuft && GGSCHBUCH.raffer ? GGSCHBUCH.raffer(B.D, B.tn) * (B.tempoK || 1) : 0;
    },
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
    kopf,
    bau,
    boden: (x, y) => KERN.ground(x, y),
    hund() {
      const H = window.HUND;
      if (!H || !H.on || !H.model || !H.model.g.visible) return null;
      return { name: H.name, x: H.x, y: H.y };
    },
  });
  GGTON.verbinde(KERN);
  GGLEBEN.verbinde(KERN);
  return { wetter, bau, first };
})();
window.GGSPIEL = GGSPIEL;
