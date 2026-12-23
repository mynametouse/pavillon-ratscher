// ===================== v25-roboter 24: the wheelbarrow comes along (ROBKARRELEBEN) =====================
// E beside it: „Komm mit“, and it drives the way one walked, a good metre behind; E again: it stays where it is. It never leads, it leans with the ground, its wheels
// turn as far as the ground runs by under them. On steps, on decks and in houses it waits outside. Back in the plan it stands where it was put.
//   ROBKARRELEBEN.DA   id → { Z: { x, y, az, v, spur }, folgt }        .komm(id, on)        .schritt(dt)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { GB3D } from '../gbau/gb_3d.js';
import { ROBKARRE } from './rob_karre.js';
import { ROBKLANG } from './rob_klang.js';
import { ROBSCHATTEN } from './rob_schatten.js';
export const ROBKARRELEBEN = (() => {
  const DA = new Map(),
    { sin, cos, atan2, hypot, PI, min } = Math;
  let gesagt = false;
  function aufstellen(id, L, alt) {
    const m = {};
    for (const q of L.group.children) if (q.userData.vsb) (m[q.userData.vsb] = m[q.userData.vsb] || []).push(q);
    const o = GB3D.toSite(L.r, 0, 0),
      v = GB3D.toSite(L.r, 0, 1),
      T = {
        id,
        L,
        m,
        dreh: (L.B.extra && L.B.extra.vs && L.B.extra.vs.dreh) || {},
        heim: [o[0], o[1], (atan2(v[0] - o[0], v[1] - o[1]) * 180) / PI],
        folgt: false,
        lage: [0, 0, 0],
      };
    T.Z = ROBKARRE.neu(...T.heim);
    if (alt && alt.heim.every((q, i) => Math.abs(q - T.heim[i]) < 0.01)) Object.assign(T, { Z: alt.Z, folgt: alt.folgt, lage: alt.lage }); // prettier-ignore
    T.S = ROBSCHATTEN.neu(L, ['karre', 'radL', 'radR'].flatMap(n => m[n] || []), 0.9, 0.4, () => [T.Z.x, L.gz + T.lage[0], -T.Z.y]); // prettier-ignore
    DA.set(id, T);
    stelle(T, 1);
    KERN.act({
      id: 'rob:' + id,
      r: 1.7,
      prio: 2.3, // (before „anfassen“: gg/gg_griff.js)
      label: () => {
        if (PLAY.seat || P.mode !== 'walk' || (window.GGSCHAU && window.GGSCHAU.an)) return null;
        return T.folgt ? 'Karre stehen lassen' : 'Karre mitnehmen';
      },
      pos: () => [T.Z.x, T.Z.y],
      run: () => komm(id, !T.folgt),
    });
  }
  function komm(id, an) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    T.folgt = !!an;
    T.Z.spur.length = 0;
    T.Z.wartet = !an;
    ROBKLANG.einmal('klock', T.Z.x, T.Z.y, 0.25, an ? 1.9 : 1.5);
    if (an && !gesagt) {
      gesagt = true;
      PLAY.think('Sie fährt meinen Weg nach, einen guten Meter hinter mir. Beide Hände frei.', 4600);
    }
  }
  const Q = new THREE.Quaternion(),
    Q1 = new THREE.Quaternion(),
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    U = new THREE.Vector3(),
    E = new THREE.Euler(),
    X = new THREE.Vector3(1, 0, 0);
  function stelle(T, e) {
    const { L, Z } = T,
      r = (Z.az * PI) / 180,
      f = [sin(r), cos(r)],
      g = (s, q) => KERN.ground(Z.x + f[0] * s + f[1] * q, Z.y + f[1] * s - f[0] * q) - L.gz,
      M = ROBKARRE.masse(),
      l = g(M.achse, -M.spur),
      k = g(M.achse, M.spur),
      h = g(-0.35, 0),
      // its two big wheels and the small ones behind stand on the ground
      soll = [(l + k) / 2, atan2((l + k) / 2 - h, 0.4), atan2(l - k, 2 * M.spur)];
    for (let i = 0; i < 3; i++) T.lage[i] += (soll[i] - T.lage[i]) * e;
    // into the axes of the thing: where it was put it looks along +y (three: −z)
    const R = L.r,
      dx = Z.x - R.cx,
      dy = Z.y - R.cy,
      lx = dx * R.c + dy * R.s,
      ly = -dx * R.s + dy * R.c;
    Q.setFromEuler(E.set(T.lage[1], (-(Z.az - T.heim[2]) * PI) / 180, -T.lage[2], 'YXZ'));
    A.set(lx, T.lage[0], -ly);
    for (const m of T.m.karre || []) {
      m.quaternion.copy(Q);
      m.position.copy(A);
    }
    for (const [n, w] of [
      ['radL', Z.links],
      ['radR', Z.rechts],
    ]) {
      const u = T.dreh[n].um;
      U.set(u[0], u[2], -u[1]);
      B.copy(U).applyQuaternion(Q).add(A);
      Q1.setFromAxisAngle(X, -w % (2 * PI)).premultiply(Q);
      U.applyQuaternion(Q1);
      for (const m of T.m[n] || []) {
        m.quaternion.copy(Q1);
        m.position.copy(B).sub(U);
      }
    }
    markDirty();
  }
  function heim(T) {
    T.folgt = false;
    T.Z = ROBKARRE.neu(...T.heim);
    ROBSCHATTEN.an(T.S, false);
    stelle(T, 1);
  }
  function weg(T) {
    ROBSCHATTEN.weg(T.S);
    KERN.unact('rob:' + T.id);
    ROBKLANG.still('rob:' + T.id);
    DA.delete(T.id);
  }
  function sammeln() {
    for (const [id, T] of DA) if (!GB3D.LIVE.has(id)) weg(T);
    for (const [id, L] of GB3D.LIVE)
      if (L.it.typ === 'pf-karre') {
        const T = DA.get(id);
        if (T && T.L === L) continue;
        if (T) weg(T);
        aufstellen(id, L, T);
      }
  }
  function schritt(dt) {
    for (const T of DA.values()) {
      // (a thing with plants is built anew every week, without a word: gbau/gb_3d.js)
      const L = GB3D.LIVE.get(T.id);
      if (L && L !== T.L) {
        sammeln();
        break;
      }
    }
    dt = min(dt, 0.1);
    for (const T of DA.values()) {
      const Z = T.Z;
      if (P.mode !== 'walk') {
        if (T.folgt || hypot(Z.x - T.heim[0], Z.y - T.heim[1]) > 0.02) heim(T);
        continue;
      }
      if (!T.folgt && !Z.v && !Z.w) continue;
      // (only where the ground itself is walked on: no steps, no decks, no rooms)
      if (T.folgt && !PLAY.seat && Math.abs(P.feet - KERN.ground(P.x, P.y)) < 0.22) ROBKARRE.merke(Z, P.x, P.y);
      if (!T.folgt) Z.wartet = true;
      const l = Z.spur.length ? Z.spur[Z.spur.length - 1] : [Z.x, Z.y],
        nah = hypot(P.x - l[0], P.y - l[1]) < 1.2,
        faehrt = ROBKARRE.folge(Z, nah ? P.x : l[0], nah ? P.y : l[1], dt);
      ROBSCHATTEN.an(T.S, faehrt || T.folgt);
      if (faehrt) {
        stelle(T, min(1, dt * 8));
        ROBKLANG.lauf('rob:' + T.id, 'motor', Z.x, Z.y, 0.05 + 0.07 * min(1, Z.v), 0.5 + 0.55 * Z.v + 0.002 * Math.abs(Z.w)); // prettier-ignore
        T.laut = true;
      } else if (T.laut) {
        T.laut = false;
        ROBKLANG.still('rob:' + T.id);
      }
    }
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.it.typ === 'pf-karre')) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_karre');
  return { DA, schritt, sammeln, komm };
})();
window.ROBKARRELEBEN = ROBKARRELEBEN;
