// ===================== v25-roboter 17: the harvest net at work (ROBERNTELEBEN) =====================
// From July to October something falls now and then: an apple drops into the net, jumps, rolls round the trunk down the valley, along the chute and lands with a dull
// blow among its like. Who shakes the tree gets a whole rain of them. The crate fills; full it is carried away. Only on foot and near.
//   ROBERNTELEBEN.DA   id → { voll: 0 … 1, F: apples on their way }   .falle(id, n)  n apples at once   .schritt(dt)   .bild(id)  as on its card
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { CLOCK } from '../time/clock.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { PFPLAN } from './pf_plan.js';
import { ROBFORM } from './rob_form.js';
import { ROBERNTE } from './rob_ernte.js';
import { ROBKLANG } from './rob_klang.js';
export const ROBERNTELEBEN = (() => {
  const DA = new Map(),
    TOPF = 9, // so many apples can be on their way at once
    NAH = 18;
  let t = 0,
    nr = 0;
  const h01 = (...v) => ROBFORM.wurf(...v);
  function aufstellen(id, L, alt) {
    const o = GBKAT.opts(L.it.typ, L.it.o),
      m = {};
    for (const q of L.group.children) if (q.userData.vsb) (m[q.userData.vsb] = m[q.userData.vsb] || []).push(q);
    const muster = (m.apfel || [])[0],
      K = ROBERNTE.masse(o).kiste,
      T = {
        id,
        L,
        o,
        M: ROBERNTE.masse(o),
        m,
        F: [],
        topf: [],
        c: [K.x + 0.05, K.y + 0.02, K.z + 0.27],
        bald: 3,
        warte: [],
      };
    if (muster) {
      muster.visible = false;
      for (let i = 0; i < TOPF; i++) {
        const q = new THREE.Mesh(muster.geometry, muster.material);
        q.castShadow = q.receiveShadow = true;
        q.visible = false;
        q.name = 'rob apfel';
        q.raycast = () => {};
        L.group.add(q);
        T.topf.push(q);
      }
    }
    // how full it is by today: somebody was here a few days ago
    T.voll = alt ? alt.voll : 0.25 + 0.6 * h01(Math.floor(CLOCK.t / 1440), id, 3);
    DA.set(id, T);
    fuellen(T);
    KERN.act({
      id: 'rob:' + id,
      r: 1.9,
      prio: 2.3, // (before „anfassen“: gg/gg_griff.js)
      label: () => {
        if (PLAY.seat || P.mode !== 'walk' || (window.GGSCHAU && window.GGSCHAU.an) || !reif(T)) return null;
        if (amBaum(T)) return T.F.length + T.warte.length < 3 ? 'Am Ast rütteln' : null;
        return T.voll > 0.97 ? 'Volle Kiste wegtragen' : null;
      },
      pos: () =>
        amBaum(T) ? GB3D.toSite(L.r, T.M.stamm[0], T.M.stamm[1]) : GB3D.toSite(L.r, T.M.kiste.x, T.M.kiste.y),
      run: () => {
        if (amBaum(T)) return void falle(id, 7);
        T.voll = 0.08;
        fuellen(T);
        ROBKLANG.einmal('klock', L.it.x, L.it.y, 0.5, 0.8);
        PLAY.think('Gut zwanzig Kilo, und kein einziges Mal gebückt. Die leere Kiste steht schon bereit.', 4600);
      },
    });
  }
  const amBaum = T => {
    const s = GB3D.toSite(T.L.r, T.M.stamm[0], T.M.stamm[1]),
      k = GB3D.toSite(T.L.r, T.M.kiste.x, T.M.kiste.y);
    return Math.hypot(P.x - s[0], P.y - s[1]) < Math.hypot(P.x - k[0], P.y - k[1]);
  };
  const reif = T => {
    const e = PFPLAN.fuer(T.id);
    if (T.immer) return true;
    return !!e && (e.an || !/Winterpause/.test(e.warum));
  };
  function fuellen(T) {
    const da = reif(T);
    for (const q of T.m.haufen || []) {
      q.visible = da && T.voll > 0.02;
      q.position.y = -0.165 * (1 - T.voll);
    }
    markDirty();
  }
  function falle(id, n = 1) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    for (let i = 0; i < n; i++) T.warte.push(t + (n > 1 ? 0.15 + 2.4 * h01(nr + i, 5) : 0));
  }
  // for its card (tools/garten/bilder.py): the crate full, four apples on their way
  function bild(id) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    T.voll = 0.9;
    T.immer = true;
    fuellen(T);
    for (const [i, s] of [1.1, 1.9, 2.4, 3.2].entries()) {
      if (!los(T)) break;
      const f = T.F[T.F.length - 1];
      f.t = Math.min(s + 0.2 * i, f.L[f.L.length - 1][0] - 0.3);
    }
    weiter(T, 0.001);
  }
  function los(T) {
    const q = T.topf.find(e => !e.visible);
    if (!q) return false;
    const k = ++nr,
      M = T.M,
      a = 6.283 * h01(k, 1),
      r = 0.45 + 0.95 * Math.sqrt(h01(k, 2)),
      x = Math.max(-M.hw + 0.25, Math.min(M.hw - 0.25, M.stamm[0] + r * Math.cos(a))),
      y = Math.max(M.y0 + 0.2, Math.min(M.y1 - 0.3, M.stamm[1] + r * Math.sin(a)));
    T.F.push({
      q,
      t: 0,
      L: ROBERNTE.rolle(T.o, x, y, 2.5 + 0.8 * h01(k, 3), k),
      a: new THREE.Vector3(h01(k, 4) - 0.5, 0, h01(k, 5) - 0.5).normalize(),
      ton: 0,
    });
    q.visible = true;
    return true;
  }
  const Q = new THREE.Quaternion(),
    C = new THREE.Vector3();
  function weiter(T, dt) {
    for (let i = T.F.length - 1; i >= 0; i--) {
      const f = T.F[i],
        vor = ROBERNTE.wo(f.L, f.t);
      f.t += dt;
      const p = ROBERNTE.wo(f.L, f.t),
        ende = f.t >= f.L[f.L.length - 1][0];
      Q.setFromAxisAngle(f.a, p[4] + f.t * (f.ton ? 0 : 2));
      C.set(T.c[0], T.c[2], -T.c[1]).applyQuaternion(Q);
      f.q.quaternion.copy(Q);
      f.q.position.set(p[1] - C.x, p[3] - C.y, -p[2] - C.z);
      const [wx, wy] = GB3D.toSite(T.L.r, p[1], p[2]);
      // the first blow into the net
      if (!f.ton && p[3] > vor[3]) {
        f.ton = 1;
        ROBKLANG.einmal('plumps', wx, wy, 0.4, 1.25);
      }
      if (ende) {
        ROBKLANG.einmal('plumps', wx, wy, 0.5, 0.95 + 0.3 * h01(nr, i));
        f.q.visible = false;
        T.F.splice(i, 1);
        T.voll = Math.min(1, T.voll + 0.018);
        fuellen(T);
      }
    }
    markDirty();
  }
  function weg(T) {
    for (const q of T.topf) if (q.parent) q.parent.remove(q);
    KERN.unact('rob:' + T.id);
    DA.delete(T.id);
  }
  function sammeln() {
    for (const [id, T] of DA) if (!GB3D.LIVE.has(id)) weg(T);
    for (const [id, L] of GB3D.LIVE)
      if (L.it.typ === 'pf-netz') {
        const T = DA.get(id);
        if (T && T.L === L) continue;
        if (T) weg(T);
        aufstellen(id, L, T);
      }
  }
  let takt = 0;
  function schritt(dt) {
    for (const T of DA.values()) {
      // (a thing with plants is built anew every week, without a word: gbau/gb_3d.js)
      const L = GB3D.LIVE.get(T.id);
      if (L && L !== T.L) {
        sammeln();
        break;
      }
    }
    t += dt;
    const zuFuss = P.mode === 'walk',
      neu = t > takt;
    if (neu) takt = t + 1;
    for (const T of DA.values()) {
      if (neu) {
        T.reif = reif(T);
        for (const q of T.m.haufen || []) if (q.visible !== (T.reif && T.voll > 0.02)) fuellen(T);
      }
      const d = Math.hypot(P.x - T.L.it.x, P.y - T.L.it.y);
      if (!zuFuss || d > NAH || !T.L.group.visible) continue;
      if (T.reif && T.voll < 1 && (T.bald -= dt) < 0) {
        T.bald = 6 + 16 * h01(nr, T.id, 8);
        T.warte.push(t);
      }
      while (T.warte.length && Math.min(...T.warte) <= t) {
        const i = T.warte.indexOf(Math.min(...T.warte));
        T.warte.splice(i, 1);
        if (!los(T)) break;
      }
      if (T.F.length) weiter(T, Math.min(dt, 0.1));
    }
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.it.typ === 'pf-netz')) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_ernte');
  return { DA, schritt, sammeln, falle, bild };
})();
window.ROBERNTELEBEN = ROBERNTELEBEN;
