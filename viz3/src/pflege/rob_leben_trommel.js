// ===================== v25-roboter 26: turning the compost drum (ROBTROMMELLEBEN) =====================
// E at the crank gives it a push: it goes round once or twice, its load slides and thuds, then it swings out with the hatch on top.
//   ROBTROMMELLEBEN.DA   id → { Z: { a, w } }       .stoss(id)       .schritt(dt)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { GB3D } from '../gbau/gb_3d.js';
import { ROBTROMMEL } from './rob_trommel.js';
import { ROBKLANG } from './rob_klang.js';
import { ROBSCHATTEN } from './rob_schatten.js';
export const ROBTROMMELLEBEN = (() => {
  const DA = new Map(),
    { PI, abs, min, floor } = Math;
  let gesagt = 0;
  function aufstellen(id, L, alt) {
    const m = L.group.children.filter(q => q.userData.vsb === 'trommel'),
      T = { id, L, m, um: ((L.B.extra && L.B.extra.vs && L.B.extra.vs.dreh) || {}).um || [0, 0, 0.8], Z: alt ? alt.Z : { a: 0, w: 0 }, halb: 0 }; // prettier-ignore
    T.S = ROBSCHATTEN.neu(L, m, 0.6, 0.8, () => [L.it.x, L.gz, -L.it.y]);
    DA.set(id, T);
    stelle(T);
    KERN.act({
      id: 'rob:' + id,
      r: 1.5,
      prio: 2.3, // (before „anfassen“: gg/gg_griff.js)
      label: () => (PLAY.seat || P.mode !== 'walk' || (window.GGSCHAU && window.GGSCHAU.an) || abs(T.Z.w) > 5 ? null : 'Trommel drehen'), // prettier-ignore
      pos: () => GB3D.toSite(L.r, 0.3, 0.3),
      run: () => stoss(id),
    });
  }
  function stoss(id) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    T.Z.w += 7.2;
    ROBKLANG.einmal('klock', T.L.it.x, T.L.it.y, 0.3, 1.1);
    if (!gesagt++)
      PLAY.think('Zwei-, dreimal in der Woche. In zwei, drei Monaten ist es Erde, und niemand hat umgegraben.', 5000);
  }
  const Q = new THREE.Quaternion(),
    X = new THREE.Vector3(1, 0, 0),
    U = new THREE.Vector3(),
    R = new THREE.Vector3();
  function stelle(T) {
    // (forward over the top, away from who turns it)
    Q.setFromAxisAngle(X, -T.Z.a % (2 * PI));
    U.set(T.um[0], T.um[2], -T.um[1]);
    R.copy(U).applyQuaternion(Q);
    for (const q of T.m) {
      q.quaternion.copy(Q);
      q.position.copy(U).sub(R);
    }
    markDirty();
  }
  function weg(T) {
    ROBSCHATTEN.weg(T.S);
    KERN.unact('rob:' + T.id);
    DA.delete(T.id);
  }
  function sammeln() {
    for (const [id, T] of DA) if (!GB3D.LIVE.has(id)) weg(T);
    for (const [id, L] of GB3D.LIVE)
      if (L.it.typ === 'pf-trommel') {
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
    for (const T of DA.values()) {
      const an = T.Z.w !== 0 || T.Z.a !== 0;
      if (!an) continue;
      ROBTROMMEL.schwung(T.Z, min(dt, 0.1));
      ROBSCHATTEN.an(T.S, T.Z.w !== 0);
      // the load falls over at every half turn
      const h = floor(T.Z.a / PI + 0.5);
      if (h !== T.halb) {
        T.halb = h;
        ROBKLANG.einmal('plumps', T.L.it.x, T.L.it.y, 0.12 + 0.05 * min(6, abs(T.Z.w)), 0.8);
      }
      stelle(T);
    }
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.it.typ === 'pf-trommel')) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_trommel');
  return { DA, schritt, sammeln, stoss };
})();
window.ROBTROMMELLEBEN = ROBTROMMELLEBEN;
