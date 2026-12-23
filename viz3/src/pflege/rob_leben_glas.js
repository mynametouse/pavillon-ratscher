// ===================== v25-roboter 15: the greenhouse looks after its air (ROBGLASLEBEN) =====================
// How warm it is under the glass the week's plan reckons from the weather and the sun (pflege/pf_plan.js: offen 0 … 1). The wax follows slowly: the rods push
// the sashes up, in the evening the springs draw them down again. When it gets hot the cloths come down under the rafters, the fan turns while the
// sashes are open. In the Vogelblick and in the plan it stands as it should be at that hour.
//   ROBGLASLEBEN.DA   id → { offen, tuch }        .schritt(dt)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { GB3D } from '../gbau/gb_3d.js';
import { PFPLAN } from './pf_plan.js';
import { ROBGLAS } from './rob_glas.js';
import { ROBKLANG } from './rob_klang.js';
export const ROBGLASLEBEN = (() => {
  const DA = new Map(),
    NAH = 40,
    WEIT = (44 * Math.PI) / 180; // as far as a sash opens
  let t = 0;
  const Q = new THREE.Quaternion(),
    A = new THREE.Vector3(0, 0, -1), // (the thing's y axis in the group: −z)
    U = new THREE.Vector3(),
    R = new THREE.Vector3();
  // the meshes M turned by w about the thing's y through um, then moved by v (all in the thing's frame)
  function drehe(M, um, w, v = null) {
    Q.setFromAxisAngle(A, w);
    U.set(um[0], um[2], -um[1]);
    R.copy(U).applyQuaternion(Q);
    for (const m of M || []) {
      m.quaternion.copy(Q);
      m.position.copy(U).sub(R);
      if (v) {
        m.position.x += v[0];
        m.position.y += v[2];
      }
    }
  }
  // … in the plane x, z of the thing: a point turned by w about c, as drehe does it
  const um = (p, c, w) => {
    const x = p[0] - c[0],
      z = p[2] - c[2],
      cs = Math.cos(w),
      sn = Math.sin(w);
    return [c[0] + x * cs + z * sn, p[1], c[2] - x * sn + z * cs];
  };
  const M4 = new THREE.Matrix4(),
    M5 = new THREE.Matrix4(),
    M6 = new THREE.Matrix4();
  function stellen(T) {
    const { D, m } = T;
    T.L0.forEach((l, i) => {
      const w = -l.s * T.offen * WEIT,
        g = um(l.g, l.h, w),
        a0 = Math.atan2(l.g[2] - l.f[2], l.g[0] - l.f[0]),
        a1 = Math.atan2(g[2] - l.f[2], g[0] - l.f[0]);
      drehe(m['luke' + i], l.h, w);
      drehe(m['zyl' + i], l.f, a0 - a1);
      // the rod keeps to the cylinder's line, its head in the sash
      const h = um(l.g, l.f, a0 - a1);
      drehe(m['stab' + i], l.f, a0 - a1, [g[0] - h[0], 0, g[2] - h[2]]);
    });
    // the cloths: stretched along the slope from where they begin
    const f = 1 + (ROBGLAS.tuchLang(D) / ROBGLAS.TUCH.zu - 1) * T.tuch;
    for (const [i, s] of [1, -1].entries()) {
      const o = ROBGLAS.ort(D, s, ROBGLAS.TUCH.t0, 0, -0.165),
        d = [s * Math.cos(D.w), -Math.sin(D.w)]; // along the slope: x, up
      M4.set(d[0], -d[1], 0, o[0], d[1], d[0], 0, o[2], 0, 0, 1, 0, 0, 0, 0, 1);
      M5.copy(M4).invert();
      M6.makeScale(f, 1, 1);
      M4.multiply(M6).multiply(M5);
      for (const q of m['tuch' + i] || []) {
        q.matrixAutoUpdate = false;
        q.matrix.copy(M4);
        q.matrixWorldNeedsUpdate = true;
      }
      const l = ROBGLAS.TUCH.zu * (f - 1);
      for (const q of m['leiste' + i] || []) q.position.set(d[0] * l, d[1] * l, 0);
    }
    markDirty();
  }
  function aufstellen(id, L, alt) {
    const D = ROBGLAS.dach(L.B.parts);
    if (!D) return;
    const m = {};
    for (const q of L.group.children)
      if (q.userData.vsb) {
        (m[q.userData.vsb] = m[q.userData.vsb] || []).push(q);
        if (q.material.transparent) {
          q.castShadow = q.receiveShadow = false; // a pane
          q.renderOrder = 2;
        }
      }
    const e = PFPLAN.fuer(id),
      s = e ? e.offen || 0 : 0;
    const T = { id, L, D, m, L0: ROBGLAS.luken(D), offen: alt ? alt.offen : s, tuch: alt ? alt.tuch : hitze(s), w: 0 };
    DA.set(id, T);
    stellen(T);
  }
  // the cloth waits until the sashes alone do not help any more
  const hitze = s => Math.max(0, Math.min(1, (s - 0.62) / 0.3));
  function sammeln() {
    for (const [id, T] of DA)
      if (GB3D.LIVE.get(id) !== T.L) {
        const L = GB3D.LIVE.get(id);
        DA.delete(id);
        if (L && L.B.o.klima === 'wachs') aufstellen(id, L, T);
        else ROBKLANG.still('rob:' + id);
      }
    for (const [id, L] of GB3D.LIVE) if (L.B.o && L.B.o.klima === 'wachs' && !DA.has(id)) aufstellen(id, L, null);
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
    t += dt;
    const zuFuss = P.mode === 'walk';
    for (const T of DA.values()) {
      const d = Math.hypot(P.x - T.L.it.x, P.y - T.L.it.y);
      if (t > (T.takt || 0)) {
        T.takt = t + 0.8;
        const e = PFPLAN.fuer(T.id);
        T.soll = e ? Math.round((e.offen || 0) * 50) / 50 : 0;
        if (T.offen === undefined) T.offen = T.soll;
      }
      // seen: the wax takes its time · from above or from afar: as it is at that hour
      const sprung = !zuFuss || d > NAH,
        ziel = T.soll || 0,
        tz = hitze(ziel);
      if (T.offen !== ziel || T.tuch !== tz) {
        const gehe = (a, b, v) => (sprung ? b : a < b ? Math.min(b, a + v * dt) : Math.max(b, a - v * dt));
        T.offen = gehe(T.offen, ziel, 0.05);
        T.tuch = gehe(T.tuch, tz, 0.09);
        stellen(T);
      }
      const an = zuFuss && d < 16 && T.offen > 0.15;
      if (an) {
        T.w = (T.w + dt * 15) % (2 * Math.PI);
        drehe(T.m.fluegel, [0, 0, T.D.zr - 0.62], T.w);
        markDirty();
        if (d < 5) ROBKLANG.lauf('rob:' + T.id, 'maeher', T.L.it.x, T.L.it.y, 0.045, 0.7);
      }
      if (!an || d >= 5) ROBKLANG.still('rob:' + T.id);
    }
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.B.o && L.B.o.klima === 'wachs')) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_glas');
  return { DA, schritt, sammeln };
})();
window.ROBGLASLEBEN = ROBGLASLEBEN;
