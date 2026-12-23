// ===================== natur-fertigung 18: the arm at work (GGFARM) =====================
// Falko: „… oder noch weiter automatisiert“. Where the planned arm and the magazine stand beside the router as „Einrichten“ puts them (FPLATZ.ZELLE), nobody
// lays the blank in: the arm lifts the uppermost one off the stack, swings round, puts it into the front place, turns the board over into the rear one and lays
// the finished one on the little table. Its joints follow from where the clamp has to be (FZELLE.winkel); the board hangs in the clamp, not the other way round.
//   GGFARM.da(id)            the arm and the magazine that serve router `id`: { arm, mag } (ids) or null
//   GGFARM.baue(G, wer, L)   the living arm into the rig G of the router; L: { A, B, T, m, l } places of the board in the rig (machine's metres)
//   GGFARM.stelle(id, u)     where everything is in step id at u (0 … 1) → { c: [x, y, z], th, roll } of the board while the arm has it, else null
//   GGFARM.zu()
import * as THREE from 'three';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { WPREIN } from '../werk/platz_rein.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
export const GGFARM = (() => {
  const { sin, cos, atan2, hypot, PI, max, min } = Math,
    glatt = t => {
      t = max(0, min(1, t));
      return t * t * (3 - 2 * t);
    };
  const TEILE = ['fest', 'dreh', 'ober', 'unter', 'hand', 'greif'],
    HAND = FZELLE.ARM.hand + FZELLE.ARM.greif; // from the wrist to the middle of the fingers
  const S = { an: false, still: [], g: {}, H: null, Q: [0, 0, 0], az: 0, keys: null, lage: null };
  // ---------------------------------------------------------------- who serves this router ----------------------------------------------------------------
  function da(id) {
    const L = GBAU.state.items || [],
      R = L.find(q => q.id === id);
    if (!R) return null;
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
    return { arm: arm.id, mag: mag.id };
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
    const N = FZELLE.arm();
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
    schluessel(L, { c: [_x.x, -_x.z, _x.y + L.m], th: atan2(-_y.z, _y.x) + PI });
    S.an = true;
    stelle('', 0);
  }
  // ---- where the wrist has to be at which moment ----
  function schluessel(L, M) {
    const D = HAND + L.l / 2 - 0.02, // from the wrist to the middle of the board
      Q = S.Q,
      // the wrist for a board with its middle at c, the clamp pointing along th
      w = (c, th = 0, roll = 0, dz = 0, zur = 0) => ({
        W: [c[0] - (D + zur) * cos(th), c[1] - (D + zur) * sin(th), c[2] + dz],
        th,
        roll,
      }),
      ruhe = { W: [Q[0] + 0.62 * cos(1.75), Q[1] + 0.62 * sin(1.75), 1.36], th: 1.75, roll: 0 },
      mth = M.th < 0 ? M.th + 2 * PI : M.th,
      { A, B, T } = L,
      vor = (c, z, roll) => w([c[0], 0.86, z], 0, roll);
    const oben = 1.13 - A[2]; // free of jaws and front bar, room to turn over
    // [share of the step, where, how it gets there: 'l' straight, 's' round its column, has it the board from here on]
    S.keys = {
      einlegen: [
        [0, ruhe],
        [0.12, w(M.c, mth, 0, 0, 0.1), 's'],
        [0.17, w(M.c, mth), 'l'],
        [0.21, w(M.c, mth), 'l', 1],
        [0.31, w(M.c, mth, 0, 0.24), 'l', 1],
        [0.6, vor(A, 1.13, 0), 's', 1],
        [0.72, w(A, 0, 0, oben), 'l', 1],
        [0.82, w(A), 'l', 1],
        [0.86, w(A, 0, 0, 0, 0.055), 'l'],
        [0.93, w([A[0], 0.86, 1.24], 0, 0, 0, 0.055), 'l'],
        [1, ruhe, 's'],
      ],
      wenden: [
        [0, ruhe],
        [0.1, w([A[0], 0.86, 1.24], 0, 0, 0, 0.055), 's'],
        [0.19, w(A, 0, 0, 0, 0.055), 'l'],
        [0.22, w(A), 'l'],
        [0.26, w(A), 'l', 1],
        [0.38, w(A, 0, 0, oben), 'l', 1],
        [0.58, w(B, 0, PI, oben), 'l', 1],
        [0.7, w(B, 0, PI), 'l', 1],
        [0.74, w(B, 0, PI, 0, 0.055), 'l'],
        [0.86, w([B[0], 0.86, 1.24], 0, PI, 0, 0.055), 'l'],
        [1, Object.assign({}, ruhe, { roll: PI }), 's'],
      ],
      entnehmen: [
        [0, Object.assign({}, ruhe, { roll: PI })],
        [0.12, w([B[0], 0.86, 1.24], 0, PI, 0, 0.055), 's'],
        [0.24, w(B, 0, PI, 0, 0.055), 'l'],
        [0.28, w(B, 0, PI), 'l'],
        [0.32, w(B, 0, PI), 'l', 1],
        [0.42, w(B, 0, PI, oben), 'l', 1],
        [0.56, vor(B, 1.13, PI), 'l', 1],
        [0.76, w(T, 0, 2 * PI, 0.3), 's', 1],
        [0.88, w(T, 0, 2 * PI), 'l', 1],
        [0.92, w(T, 0, 2 * PI, 0, 0.055), 'l'],
        [1, Object.assign({}, ruhe, { roll: 2 * PI }), 's'],
      ],
    };
    S.D = D;
    S.ruhe = ruhe;
  }
  function zwischen(a, b, k, art) {
    const mix = (p, q) => p + (q - p) * k;
    let W;
    if (art === 's') {
      const Q = S.Q,
        pol = P => {
          let f = atan2(P[1] - Q[1], P[0] - Q[0]);
          // (round its front side: from the magazine at π down to the hood at −π/2)
          if (f < -2.4) f += 2 * PI;
          return [f, hypot(P[0] - Q[0], P[1] - Q[1])];
        },
        p = pol(a.W),
        q = pol(b.W),
        f = mix(p[0], q[0]),
        // on the way it draws the board in a little and lifts it
        r = mix(p[1], q[1]),
        h = 0.1 * sin(PI * k);
      W = [Q[0] + r * cos(f), Q[1] + r * sin(f), mix(a.W[2], b.W[2]) + h];
    } else W = [0, 1, 2].map(i => mix(a.W[i], b.W[i]));
    return { W, th: mix(a.th, b.th), roll: mix(a.roll, b.roll) };
  }
  function setze(o) {
    const c = cos(S.az),
      s = sin(S.az),
      p = [o.W[0] + HAND * cos(o.th) - S.Q[0], o.W[1] + HAND * sin(o.th) - S.Q[1], o.W[2] - S.Q[2]],
      w = FZELLE.winkel([p[0] * c + p[1] * s, -p[0] * s + p[1] * c, p[2]], o.th - S.az),
      P = FZELLE.pose(w, -o.roll);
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
    const L = S.keys && S.keys[id];
    if (!L) {
      setze(S.lage && S.lage.roll ? Object.assign({}, S.ruhe, { roll: S.lage.roll }) : S.ruhe);
      return null;
    }
    let i = 1;
    while (i < L.length - 1 && u > L[i][0]) i++;
    const a = L[i - 1],
      b = L[i],
      k = glatt((u - a[0]) / max(1e-6, b[0] - a[0])),
      o = zwischen(a[1], b[1], k, b[2]);
    setze(o);
    return b[3] ? { c: [o.W[0] + S.D * cos(o.th), o.W[1] + S.D * sin(o.th), o.W[2]], th: o.th, roll: o.roll } : null;
  }
  // before the arm has it, and after: where the board lies meanwhile
  const hat = (id, u) => {
    const L = S.keys && S.keys[id];
    if (!L) return 0;
    const an = L.findIndex(q => q[3]),
      ab = L.length - 1 - [...L].reverse().findIndex(q => q[3]);
    return u <= L[an - 1][0] ? -1 : u >= L[ab][0] ? 1 : 0;
  };
  function zu() {
    for (const m of S.still) m.visible = true;
    S.still = [];
    if (S.H) {
      S.H.removeFromParent();
      FSTOFF.frei(S.H);
    }
    S.H = null;
    S.g = {};
    S.keys = S.lage = null;
    S.an = false;
  }
  return { S, da, baue, stelle, hat, zu };
})();
window.GGFARM = GGFARM;
