// ===================== natur-fertigung 18: the arm at work (GGFARM) =====================
// Falko: „… oder noch weiter automatisiert“. Where the planned arm and the magazine stand beside the router as „Einrichten“ puts them (FPLATZ.ZELLE), nobody
// lays the blank in: the arm lifts the uppermost one off the stack, lays it into the corner of the stop, turns it over in the air and puts the finished one down
// on the little table. V27c: the router is open, its board lies in one corner – the yoke comes in from above, the gantry waits at the back. The ways of the hand
// are reckoned in fert/fert_arm.js, the joints follow from them (FZELLE.winkel); the board hangs in the yoke, not the other way round.
//   GGFARM.da(id, B)         the arm and the magazine that serve router `id`: { arm, mag (ids), tisch: [x, y] } or null – too heavy or too thin a board: hands lay it in
//   GGFARM.baue(G, wer, L)   the living arm into the rig G of the router; L: { A, T, m, l, b } the board's middle in the corner and on the little table, half its
//                            thickness, its length and breadth (machine's metres)
//   GGFARM.stelle(id, u)     where everything is in step id at u (0 … 1) → { c: [x, y, z], th, roll } of the board (the angle of its long axis, its turn about that),
//                            all through the three steps the arm does, else null        .hat(id, u)  -1 not yet · 0 holds it · 1 no more        .stapel()  the blank that waits
//   GGFARM.zu()
import * as THREE from 'three';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { WPREIN } from '../werk/platz_rein.js';
import { FARM } from '../fert/fert_arm.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FFRAESE } from '../fert/fert_mod_fraese.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
export const GGFARM = (() => {
  const { sin, cos, atan2, hypot } = Math;
  const TEILE = ['fest', 'dreh', 'ober', 'unter', 'hand', 'hebel', 'greif', 'vorn', 'hinten'];
  const S = { an: false, still: [], g: {}, H: null, Q: [0, 0, 0], az: 0, W: null, lage: null, weit: 0, D: FARM.D };
  // ---------------------------------------------------------------- who serves this router ----------------------------------------------------------------
  function da(id, B = null) {
    const L = GBAU.state.items || [],
      R = L.find(q => q.id === id);
    if (!R || (B && FZELLE.kann(FBRETT.roh(B)))) return null;
    const bei = (typ, soll) => {
      let best = null;
      for (const q of L) {
        if (q.typ !== typ) continue;
        const p = WPREIN.lokal(R, q.x, q.y),
          d = hypot(p[0] - soll[0], p[1] - soll[1]);
        if (d < 0.3 && (!best || d < best.d)) best = { d, id: q.id, dreh: WPREIN.n360(q.az - R.az) };
      }
      return best;
    };
    const arm = bei('fert-arm', FPLATZ.ZELLE.arm),
      mag = bei('fert-magazin', FPLATZ.ZELLE.magazin);
    if (!arm || !mag || (mag.dreh > 12 && mag.dreh < 348) || !GB3D.LIVE.get(arm.id) || !GB3D.LIVE.get(mag.id))
      return null;
    // (its box in the catalogue and the machine's own zero are a little apart)
    const [x, y] = FPLATZ.ZELLE.tisch;
    return { arm: arm.id, mag: mag.id, tisch: [x, y - (FFRAESE.VERSATZ || 0)] };
  }
  // ---------------------------------------------------------------- the living arm ----------------------------------------------------------------
  const _m = new THREE.Matrix4(),
    _x = new THREE.Vector3(),
    _y = new THREE.Vector3(),
    _z = new THREE.Vector3();
  function baue(G, wer, L) {
    zu();
    const A = GB3D.LIVE.get(wer.arm).group,
      Mg = GB3D.LIVE.get(wer.mag).group,
      inv = new THREE.Matrix4().copy(G.matrixWorld).invert();
    const H = (S.H = new THREE.Group());
    H.name = 'fert:arm-lebt';
    H.userData.noMerge = true;
    A.updateWorldMatrix(true, false);
    Mg.updateWorldMatrix(true, false);
    new THREE.Matrix4().multiplyMatrices(inv, A.matrixWorld).decompose(H.position, H.quaternion, H.scale);
    G.add(H);
    // the way its own x axis looks, in the rig's frame (x, −z)
    _x.set(1, 0, 0).applyQuaternion(H.quaternion);
    S.az = atan2(-_x.z, _x.x);
    S.Q = [H.position.x, -H.position.z, H.position.y];
    const N = FZELLE.arm({ l: L.l });
    for (const t of TEILE) {
      const g = (S.g[t] = FSTOFF.gruppe(N, t));
      g.matrixAutoUpdate = false;
      H.add(g);
    }
    S.still = [];
    A.traverse(m => {
      if (m.isMesh && m.visible) {
        m.visible = false;
        S.still.push(m);
      }
    });
    // the uppermost blank of the stack, seen from the rig
    _x.set(FZELLE.MAG.x[0], FZELLE.MAG.oben, 0);
    _m.multiplyMatrices(inv, Mg.matrixWorld);
    _x.applyMatrix4(_m);
    _y.set(1, 0, 0).transformDirection(_m);
    S.W = FARM.neu({ Q: S.Q, A: L.A, T: L.T, M: [_x.x, -_x.z, _x.y - L.m], ax: atan2(-_y.z, _y.x), b: L.b });
    S.an = true;
    stelle('', 0);
  }
  function setze(o) {
    const c = cos(S.az),
      s = sin(S.az),
      L = FARM.D,
      p = [o.W[0] + L * cos(o.g) - S.Q[0], o.W[1] + L * sin(o.g) - S.Q[1], o.W[2] - S.Q[2]],
      w = FZELLE.winkel([p[0] * c + p[1] * s, -p[0] * s + p[1] * c, p[2]], o.g - S.az),
      P = FZELLE.pose(w, o.auf);
    for (const t of TEILE) {
      const M = P[t],
        g = S.g[t];
      // rows in the machine's frame (z up) → three's frame
      _x.set(M[0], M[6], -M[3]);
      _y.set(M[2], M[8], -M[5]);
      _z.set(-M[1], -M[7], M[4]);
      g.matrix.makeBasis(_x, _y, _z).setPosition(M[9], M[11], -M[10]);
      g.matrixWorldNeedsUpdate = true;
    }
    S.lage = o;
    S.weit = w.weit;
  }
  function stelle(id, u) {
    if (!S.H) return null;
    const o = S.W.stelle(id, u);
    setze(o);
    return o.c ? { c: o.c, th: o.th, roll: o.roll } : null;
  }
  const hat = (id, u) => (S.W && S.W.WEG[id] ? S.W.stelle(id, u).hat : 0),
    stapel = () => S.W.stapel;
  function zu() {
    for (const m of S.still) m.visible = true;
    S.still = [];
    if (S.H) {
      S.H.removeFromParent();
      FSTOFF.frei(S.H);
    }
    S.H = null;
    S.g = {};
    S.W = S.lage = null;
    S.an = false;
  }
  return { S, da, baue, stelle, hat, stapel, zu };
})();
window.GGFARM = GGFARM;
