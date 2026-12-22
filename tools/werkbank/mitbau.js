// The workbench page of building along (gg/gg_mitbau.js), only without a browser: node tools/werkbank/skizze_bild.mjs mitbau name="MIT.bis(4, 12)"
// The game's modules are stand-ins (viz3/test/unit/daten/spiel_ersatz.mjs, put in by skizze_bild.mjs), a runner plays (laeufer.mjs).
//   MIT.start(step)   MIT.bis(step, seconds)   MIT.halt(ph)   MIT.bild(o)   MIT.reihe(step, n)
import { WB } from './buehne.js';
import './schau.js';
import { geoOf } from './bau.js';
import * as E from '../../viz3/test/unit/daten/spiel_ersatz.mjs';
import { laeufer } from '../../viz3/test/unit/daten/laeufer.mjs';
import { GGSCHREIN as R } from '../../viz3/src/gg/gg_schau_rein.js';
import { GGMIT } from '../../viz3/src/gg/gg_mitbau.js';
E.GB3D.von = geoOf;
E.AVATAR.fig = null; // the builder's figure walks too
const UI = { schritt() {}, geschafft() {}, auf() {}, ziel(p) { MIT.ziel = p && p.slice(); }, klapp() {}, weg() {} };
let L = null;
const RAD = Math.PI / 180;
const MIT = {
  E,
  ziel: null,
  get L() {
    return L;
  },
  start(i = 0) {
    const B = window.SCHAU.B;
    window.GGSCHAU = { ende() {}, wechsle() {} };
    const h = B.P.heim[0],
      p = B.zuOrt(h.x, h.y);
    E.P.x = p[0];
    E.P.y = p[1];
    GGMIT.starte({ B, L: { it: { typ: 'x', x: 0, y: 0 } }, name: 'x' }, { schritt: i, ui: UI });
    L = laeufer(GGMIT, B, E, R);
    return B.W.schritte[i].titel;
  },
  // from the beginning of step i on for t seconds (or until my unit is in the phase ph)
  bis(i, t, ph) {
    if (!L || GGMIT.M.i !== i) MIT.start(i);
    const t0 = L.t;
    while (L.takt(0.05) && L.t - t0 < t) if (ph && GGMIT.M.mein && GGMIT.M.mein.ph === ph && GGMIT.M.mein.t > 0.4) break;
    return MIT.bild();
  },
  // over the shoulder, as the game's camera
  bild(o = {}) {
    const P = E.P,
      y = (o.yaw ?? P.yaw) * RAD,
      r = o.r || 3.3,
      h = P.feet + 1.62,
      side = 0.4,
      x0 = P.x + Math.cos(y) * side,
      y0 = P.y - Math.sin(y) * side;
    WB.blick([x0 - Math.sin(y) * r, y0 - Math.cos(y) * r, h + (o.hoch ?? 0.45)], [x0 + Math.sin(y) * 2, y0 + Math.cos(y) * 2, h - 0.35], o.fov || 60);
    WB.bild();
    const M = GGMIT.M,
      u = M.mein;
    return { i: M.i + 1, t: +L.t.toFixed(1), u: u && [u.art, u.ph, u.ids, u.trupp], tat: M.tat && M.tat.label, wartet: L.wartet, fehler: L.fehler };
  },
  // n pictures of step i, dt seconds apart
  reihe(i, n = 6, dt = 3, spalten = 3, o = {}) {
    MIT.start(i);
    const Z = [];
    for (let k = 0; k < n; k++)
      Z.push({
        vor: () => {
          const t0 = L.t;
          while (GGMIT.M.i === i && L.takt(0.05) && L.t - t0 < dt);
          const P = E.P,
            y = (o.yaw ?? P.yaw) * RAD,
            r = o.r || 3.3,
            x0 = P.x + Math.cos(y) * 0.4,
            y0 = P.y - Math.sin(y) * 0.4;
          Z[k].von = [x0 - Math.sin(y) * r, y0 - Math.cos(y) * r, P.feet + 2.05];
          Z[k].nach = [x0 + Math.sin(y) * 2, y0 + Math.cos(y) * 2, P.feet + 1.25];
          const M = GGMIT.M;
          Z[k].text = `${M.i + 1}  ${L.t.toFixed(0)} s  ${M.tat ? M.tat.label : M.mein ? M.mein.ph : 'wartet'}`;
        },
        von: [0, 0, 5],
        nach: [0, 0, 0],
        fov: 60,
      });
    WB.tafel(Z, spalten);
    return window.SCHAU.B.W.schritte[i].titel;
  },
};
window.MIT = MIT;
