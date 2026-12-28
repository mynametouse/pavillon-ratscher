// ===================== natur-aussen: things that move by themselves or by hand (GGTUN) =====================
// A piece that K.teil() marked (gg_dinge_daten.js) is a mesh of its own, turning about its own point: the tubes of a wind chime swing and ring in the wind,
// the handle of a hand pump goes up and down and water runs. Only what is near moves (12 m), nothing before the first such thing stands.
//   GGTUN.tue(id, i, was)   'pumpen': a few strokes of the pump    → true when it began
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { GGINNEN } from './gg_innen.js';
export const GGTUN = (() => {
  const S = { teile: 0, toene: 0, pumpen: 0 };
  const W = new Map(); // mesh → { teil, id, i, s: a number of its own, naechst }
  const PUMPE = new Map(); // id:i → seconds left
  // the wind now: 0 … 1 (wetter/wx_wind.js: metres of lean at the height of a crown)
  const wind = () => {
    const X = window.WXWIND,
      a = X && X.U ? X.U.wxSw.value[0] : 0;
    return Math.max(0.12, Math.min(1, a * 2.2));
  };
  const TON = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // a chime's five notes, no two that quarrel
  function ton(at, k, laut) {
    const A = audio.raw && audio.raw();
    if (!A || A.ctx.state !== 'running') return;
    const c = A.ctx,
      sp = audio.spatial ? audio.spatial(at[0], at[1], 4) : { vol: 1, pan: 0 };
    if (sp.vol < 0.03) return;
    const t = c.currentTime + 0.01,
      f = TON[k % 6] * 1.5,
      aus = c.createGain();
    let ziel = A.sfx;
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, sp.pan));
      p.connect(A.sfx);
      ziel = p;
    }
    aus.connect(ziel);
    aus.gain.value = 1;
    // a tube's own tones: the second and third stand at 2.76 and 5.4 times the first
    for (const [m, v, d] of [
      [1, 1, 2.6],
      [2.76, 0.42, 1.3],
      [5.4, 0.16, 0.5],
    ]) {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f * m * (1 + (Math.random() - 0.5) * 0.002);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03 * v * laut * sp.vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(aus);
      o.start(t);
      o.stop(t + d + 0.05);
    }
    S.toene++;
  }
  function wasser(at, dauer) {
    const A = audio.raw && audio.raw();
    if (!A || A.ctx.state !== 'running') return;
    if (window.GGFEUER) window.GGFEUER.klang('wasser', at, dauer);
  }
  KERN.on('gginnen:ding', ({ id, i }) => {
    const t = GGINNEN.dinge(id).find(q => q.i === i);
    if (!t || !t.g) return;
    t.g.traverse(m => {
      if (!m.isMesh || !m.userData.teil) return;
      W.set(m, { teil: m.userData.teil, id, i, s: (id * 0.37 + i * 1.7) % 6.28, naechst: 1, y0: m.position.y });
      // the water of a pump runs only while one pumps
      if (m.userData.teil === 'wasser') m.visible = false;
    });
    S.teile = W.size;
  });
  function tue(id, i, was) {
    if (was !== 'pumpen') return false;
    PUMPE.set(id + ':' + i, 3.4);
    S.pumpen++;
    return true;
  }
  let uhr = 0,
    acc = 0;
  KERN.tick(dt => {
    if (!W.size) return;
    uhr += dt;
    acc += dt;
    if (acc < 0.03) return;
    const d0 = acc;
    acc = 0;
    let was = false;
    const w = wind();
    for (const [m, q] of W) {
      if (!m.parent || !m.parent.parent) {
        W.delete(m);
        S.teile = W.size;
        continue;
      }
      const e = m.matrixWorld.elements,
        d = Math.hypot(e[12] - cam.position.x, e[13] - cam.position.y, e[14] - cam.position.z),
        P = PUMPE.get(q.id + ':' + q.i) || 0;
      if (q.teil === 'windspiel') {
        if (d > 12) continue;
        const a = 0.03 + 0.11 * w,
          b = Math.sin(uhr * 1.9 + q.s) * (0.6 + 0.4 * Math.sin(uhr * 0.37 + q.s * 2));
        m.rotation.set(a * b, 0.5 * Math.sin(uhr * 0.31 + q.s), a * 0.8 * Math.sin(uhr * 1.63 + q.s * 1.7));
        q.naechst -= d0 * (0.35 + 1.6 * w * Math.abs(b));
        if (q.naechst <= 0) {
          q.naechst = 0.7 + Math.random() * 2.6;
          ton([e[12], -e[14]], Math.floor(Math.random() * 6), 0.5 + 0.5 * Math.random());
          if (Math.random() < 0.45) ton([e[12], -e[14]], Math.floor(Math.random() * 6), 0.4);
        }
        was = true;
      } else if (q.teil === 'wiegt') {
        // a bench that hangs from its frame: the wind rocks it a little
        if (d > 12) continue;
        m.rotation.x = (0.006 + 0.03 * w) * Math.sin(uhr * 2.3 + q.s) * (0.65 + 0.35 * Math.sin(uhr * 0.29 + q.s));
        was = true;
      } else if (q.teil === 'schwengel') {
        const z = P > 0 ? Math.sin((3.4 - P) * 5.6) : 0,
          soll = P > 0 ? -0.36 + 0.36 * z : 0;
        if (Math.abs(m.rotation.x - soll) > 0.002) {
          m.rotation.x += (soll - m.rotation.x) * 0.45;
          was = true;
        }
      } else if (q.teil === 'wasser') {
        const an = P > 0 && P < 2.9;
        if (m.visible !== an) {
          m.visible = an;
          was = true;
          if (an) wasser([e[12], -e[14]], 2.8);
        }
        if (an) {
          m.scale.set(0.8 + 0.25 * Math.sin(uhr * 23), 1, 0.8 + 0.25 * Math.cos(uhr * 19));
          was = true;
        }
      }
    }
    for (const [k, v] of PUMPE) {
      if (v - d0 <= 0) PUMPE.delete(k);
      else PUMPE.set(k, v - d0);
    }
    if (was) markDirty(false, true);
  }, 'gg/gg_dinge_tun');
  return { S, W, tue, wind };
})();
window.GGTUN = GGTUN;
