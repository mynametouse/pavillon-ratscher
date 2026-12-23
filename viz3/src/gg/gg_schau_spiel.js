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
import { P as ICH } from '../game/walkable.js';
import { CAM3 } from '../game/player.js';
import { GGSCHBUCH } from './gg_schau_buch.js';
import { GGSCHREIN } from './gg_schau_rein.js';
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
        T = (window.GBKAT && window.GBKAT.typ(L.it.typ)) || {},
        welt = (x, y, z) => [...GB3D.toSite(L.r, x, y), (L.gz || 0) + z],
        f = first(L.B.parts || []);
      BAU = {
        id,
        plan: W,
        typ: (W && W.typ) || L.it.t || '',
        name: F.name || (W && W.name) || '',
        mitte: welt(0, 0, 0),
        first: f ? welt(...f) : null,
        geraet: !!(T.masch || T.auf || T.vs), // v25-maschinen: set up, not raised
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
  const buehne = () => (window.GGSCHAU && window.GGSCHAU.B) || null,
    mit = () => (window.GGMIT && window.GGMIT.M) || null; // somebody builds by hand (gg_mitbau.js)
  // where a person of the stage has the head. Watching: GGSCHAU.B.kopf. Building by hand they walk about freely, and one of the four is
  // the player's own figure – seen from outside or, through its eyes, not at all
  const KOPF = [0, 0, 0];
  function kopf(w) {
    const B = buehne(),
      M = mit(),
      a = M && M.A && M.A[w],
      da = !(B && B.LEUTE && B.LEUTE[w]) || B.LEUTE[w].sichtbar;
    if (!B || !B.kopf) return null;
    try {
      if (!a) return da && Number.isFinite(B.kopf(w, KOPF)[0]) ? KOPF : null;
      const ich = M.ich === w && !da;
      if (!da && !(ich && CAM3.on)) return null;
      const q = ich ? [ICH.x, ICH.y] : B.zuOrt(a.x, a.y);
      KOPF[0] = q[0];
      KOPF[1] = q[1];
      KOPF[2] = (ich ? ICH.feet : B.fuss(a.x, a.y, a.z)) + GGSCHREIN.LEUTE[w].h + 0.2;
      return Number.isFinite(KOPF[2]) ? KOPF : null;
    } catch (e) {
      return null;
    }
  }
  // the others while one builds by hand: they walk about freely, and their steps are heard (one's own the game makes)
  const GEHER = [];
  function geher() {
    const B = buehne(),
      M = mit();
    GEHER.length = 0;
    if (B && B.zuOrt && M && M.A) for (const a of M.DA || M.A) if (!a.ich) GEHER.push([a.w, ...B.zuOrt(a.x, a.y)]);
    return GEHER;
  }
  function teilort(id) {
    const B = buehne(),
      m = B && B.zuWelt && B.P && B.P.M && B.P.M.get(id);
    return m && m.c ? B.zuWelt(m.c, [0, 0, 0]) : null;
  }
  GGTON.umgebung({
    raw: () => (audio.ready() ? audio.raw() : null),
    ohr() {
      const e = cam.matrixWorld.elements;
      OHR.p[0] = e[12];
      OHR.p[1] = -e[14];
      OHR.p[2] = e[13];
      // watched from further than 12 m – on a phone held upright the camera stands back for the whole building – the ear goes closer to it
      if (ICH.mode === 'orbit' && ICH.tgt && ICH.r > 12) {
        const k = (12 + (ICH.r - 12) * 0.35) / ICH.r;
        for (let i = 0; i < 3; i++) OHR.p[i] = ICH.tgt[i] + (OHR.p[i] - ICH.tgt[i]) * k;
      }
      const l = Math.hypot(e[0], e[2]) || 1;
      OHR.r[0] = e[0] / l;
      OHR.r[1] = -e[2] / l;
      return OHR;
    },
    // (natur-klang: by what lies there – gravel, boards, wet grass; the recording until its sound is ready)
    schritt: (x, y, laut) =>
      (window.KLANG && window.KLANG.schrittBei(x, y, laut)) ||
      audio.at('step_grass', x, y, { vol: laut, ref: 7, rate: 0.93 + Math.random() * 0.14 }),
    wo: kopf,
    geher,
    teilort,
    bau,
    tempo() {
      const B = buehne();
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
    da(w) {
      const B = buehne();
      return !(B && B.P && B.P.da) || B.P.da.includes(w); // natur-trupp
    },
    satz(plan) {
      const E = plan && window.GGTRUPP && window.GGTRUPP.plan(plan);
      return E ? E.satz : '';
    },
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
