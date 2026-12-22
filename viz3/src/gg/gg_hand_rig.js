// ===================== echt-bauen: the skeleton of a builder – poses from clips, hands and feet that reach (GGRIG, only three.js) =====================
// A Rocketbox figure (3ds Max Biped, core/rig.js canonBone) as a list of joints in the figure's own frame: x its left, y up, z ahead, metres,
// the origin on the ground between the feet. Everything is worked out there (no scene needed: test/unit/garten_hand.test.mjs runs it in
// Node) and written to the bones once per picture. No allocation per picture.
//   baue(model, set, { h | s, y0 })  → rig R: g (put it into the scene; it looks along −z), inner (the figure's frame: tools go in here), n (joints by name)
//   R.probe(clip, t, out) · R.setze(pose) · R.fk() · R.bein(sd, …) · R.arm(sd, …) · R.schreibe()
import * as THREE from 'three';
import { canonBone, decodeClip } from '../core/rig.js';
export const GGRIG = (() => {
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const FING = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
  const D2R = Math.PI / 180;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const glatt = s => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));
  const _m = new THREE.Matrix4(),
    _a = new V3(),
    _b = new V3(),
    _c = new V3(),
    _u = new V3(),
    _v = new V3(),
    _w = new V3(),
    _n = new V3(),
    _e = new V3(),
    _f = new V3(),
    _t = new V3(),
    _bx = new V3(),
    _by = new V3(),
    _bz = new V3(),
    _q = new QT(),
    _q2 = new QT(),
    _q3 = new QT(),
    _q4 = new QT();
  // a turn whose x is x and whose y lies as near to y as it can (right-handed)
  function basis(x, y, out) {
    _bx.copy(x).normalize();
    _by.copy(y).addScaledVector(_bx, -y.dot(_bx));
    if (_by.lengthSq() < 1e-10) _by.set(-_bx.y, _bx.x, 0.01).addScaledVector(_bx, -0.01 * _bx.z);
    _by.normalize();
    _bz.crossVectors(_bx, _by);
    return out.setFromRotationMatrix(_m.makeBasis(_bx, _by, _bz));
  }
  const ORDER = [
    ['Hips', 'Root'],
    ['Spine', 'Hips'],
    ['Spine1', 'Spine'],
    ['Spine2', 'Spine1'],
    ['Neck', 'Spine2'],
    ['Head', 'Neck'],
  ];
  for (const S of ['Left', 'Right']) {
    ORDER.push([S + 'Shoulder', 'Neck'], [S + 'Arm', S + 'Shoulder'], [S + 'ForeArm', S + 'Arm'], [S + 'Hand', S + 'ForeArm']);
    ORDER.push([S + 'UpLeg', 'Spine'], [S + 'Leg', S + 'UpLeg'], [S + 'Foot', S + 'Leg'], [S + 'ToeBase', S + 'Foot']);
  }
  const KERN = ORDER.length + 1; // joints worked out in space; the fingers only turn
  for (const S of ['Left', 'Right'])
    for (const f of FING)
      for (let k = 1; k <= 3; k++) ORDER.push([S + 'Hand' + f + k, k > 1 ? S + 'Hand' + f + (k - 1) : S + 'Hand']);
  // the finger poses that no clip has: bend of the three joints (degrees; thumb, index … little finger)
  const HAND = {
    faust: [[40, 30, 30], [62, 70, 40], [66, 74, 42], [70, 76, 42], [72, 74, 40]],
    rund: [[26, 18, 18], [34, 42, 24], [38, 46, 26], [42, 48, 27], [46, 50, 26]], // round a thick handle, an edge
    spitz: [[34, 22, 18], [44, 40, 18], [50, 46, 20], [40, 40, 22], [36, 36, 20]], // thumb and first fingers hold something small
    flach: [[4, 2, 0], [4, 5, 3], [3, 5, 3], [4, 6, 3], [6, 8, 4]],
    haken: [[14, 10, 6], [30, 62, 34], [32, 64, 36], [34, 64, 36], [36, 62, 34]], // the fingers under an edge
    locker: [[10, 8, 6], [14, 20, 12], [17, 23, 13], [20, 25, 14], [23, 27, 14]],
    abzug: [[30, 20, 20], [18, 28, 16], [46, 52, 30], [50, 54, 31], [54, 56, 30]], // the index finger at the trigger
  };

  function baue(model, set, o = {}) {
    const g = new THREE.Group(),
      inner = new THREE.Group();
    inner.rotation.y = Math.PI; // the models look along +z, the app's figures along −z
    g.add(inner);
    // ---- size: the height of the skin, or the scale handed in (Node: no skin) ----
    model.updateMatrixWorld(true);
    if (o.s) {
      model.scale.multiplyScalar(o.s);
      model.position.y = o.y0 || 0;
    } else {
      const box = new THREE.Box3().setFromObject(model, true),
        s = (o.h || 1.8) / (box.max.y - box.min.y);
      model.scale.multiplyScalar(s);
      model.position.y = (model.position.y - box.min.y) * s; // the soles on the ground, whatever it was before
      o.s = s;
      o.y0 = model.position.y;
    }
    inner.add(model);
    model.updateMatrixWorld(true);
    const B = {};
    let root = null;
    model.traverse(x => {
      if (x.name === 'Bip01') root = root || x;
      if (!x.isBone && !(x.name && /^Bip01/.test(x.name))) return;
      const c = canonBone(x.name);
      if (c && !B[c]) B[c] = x;
    });
    if (!root || !B.Hips) throw new Error('gg_hand: no Biped skeleton');
    // the frame above the root: turn, scale and shift against the figure's frame
    const P0 = { wq: new QT(), wp: new V3() },
      s0 = new V3();
    {
      let par = root.parent;
      const M = new THREE.Matrix4();
      const kette = [];
      while (par && par !== inner) {
        kette.unshift(par);
        par = par.parent;
      }
      for (const x of kette) {
        x.updateMatrix();
        M.multiply(x.matrix);
      }
      M.decompose(P0.wp, P0.wq, s0);
    }
    const K0 = s0.x;
    const list = [],
      n = {};
    const add = (name, b, p) => {
      const j = {
        i: list.length,
        name,
        b,
        p,
        q: b.quaternion.clone(),
        ruhe: b.quaternion.clone(),
        off: b.position.clone().multiplyScalar(K0),
        wq: new QT(),
        wp: new V3(),
      };
      list.push(j);
      n[name] = j;
    };
    add('Root', root, P0);
    for (const [name, p] of ORDER) if (B[name]) add(name, B[name], n[p]);
    for (const k of ['Spine1', 'Spine2', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot']) if (!n[k]) throw new Error('gg_hand: joint ' + k);
    const NB = list.length;
    const fkJ = j => {
      const p = j.p;
      j.wq.multiplyQuaternions(p.wq, j.q);
      j.wp.copy(j.off).applyQuaternion(p.wq).add(p.wp);
    };
    const fk = (von = 0, bis = KERN) => {
      for (let i = von; i < bis; i++) fkJ(list[i]);
    };
    // ---- the clips as plain arrays per joint ----
    const idx = new Map(list.map(j => [j.b.name, j.i]));
    const clips = {};
    function clip(name) {
      if (name in clips) return clips[name];
      const c = set && set.clips && set.clips[name];
      if (!c) return (clips[name] = null);
      const d = decodeClip(c),
        C = { name, d: c.d, n: c.n, fps: c.fps, loop: c.loop !== false, tr: new Array(NB).fill(null), p: null, dy: 0 };
      C.weg = (c.speed || 0) * c.d; // metres of one cycle for the size the clip was made for (set.h)
      for (const t of d.tracks) {
        const nm = t.name.slice(0, t.name.lastIndexOf('.'));
        if (/\.position$/.test(t.name)) C.p = t.values;
        else if (idx.has(nm)) C.tr[idx.get(nm)] = t.values;
      }
      return (clips[name] = C);
    }
    const NF = NB * 4 + 3; // a pose: the turns of all joints, then the root's place
    const pose = () => new Float32Array(NF);
    const ruhe = pose();
    list.forEach((j, i) => j.ruhe.toArray(ruhe, i * 4));
    n.Root.off.toArray(ruhe, NB * 4);
    function probe(C, t, out) {
      let x = C.loop ? (((t % C.d) + C.d) % C.d) * C.fps : clamp(t, 0, C.d) * C.fps;
      const i = Math.min(C.n - 2, Math.floor(x)),
        u = clamp(x - i, 0, 1);
      for (let j = 0; j < NB; j++) {
        const v = C.tr[j];
        if (v) QT.slerpFlat(out, j * 4, v, i * 4, v, i * 4 + 4, u);
        else for (let k = 0; k < 4; k++) out[j * 4 + k] = ruhe[j * 4 + k];
      }
      for (let k = 0; k < 3; k++)
        out[NB * 4 + k] = C.p ? (C.p[i * 3 + k] * (1 - u) + C.p[i * 3 + 3 + k] * u) * K0 : ruhe[NB * 4 + k];
      return out;
    }
    function mische(a, b, w, out) {
      for (let j = 0; j < NB; j++) QT.slerpFlat(out, j * 4, a, j * 4, b, j * 4, w);
      for (let k = NB * 4; k < NF; k++) out[k] = a[k] + (b[k] - a[k]) * w;
      return out;
    }
    function setze(p) {
      for (let j = 0; j < NB; j++) list[j].q.fromArray(p, j * 4);
      n.Root.off.fromArray(p, NB * 4);
    }
    function lies(out) {
      for (let j = 0; j < NB; j++) list[j].q.toArray(out, j * 4);
      n.Root.off.toArray(out, NB * 4);
      return out;
    }
    function schreibe() {
      for (let j = 0; j < NB; j++) list[j].b.quaternion.copy(list[j].q);
      root.position.copy(n.Root.off).multiplyScalar(1 / K0);
    }
    // ---- turning ----
    // a joint about an axis of the figure's frame (its parents must be worked out); below it nothing is worked out anew
    function dreh(j, ax, ay, az, w) {
      if (!j || !w) return;
      _q.copy(j.p.wq).invert();
      _t.set(ax, ay, az).applyQuaternion(_q);
      _q2.setFromAxisAngle(_t, w);
      j.q.premultiply(_q2);
      fkJ(j);
    }
    // a joint to a turn of the figure's frame
    function setzeW(j, q) {
      j.wq.copy(q);
      j.q.copy(j.p.wq).invert().multiply(q);
    }
    // ---- arms and legs: two bones, the hinge as in the rest pose ----
    setze(ruhe);
    fk(0, NB);
    const VOR = new V3(0, 0, 1);
    function glied(a, m, e, beuge) {
      const A = n[a],
        M = n[m],
        E = n[e],
        d1 = M.wp.clone().sub(A.wp),
        d2 = E.wp.clone().sub(M.wp),
        L1 = d1.length(),
        L2 = d2.length();
      d1.normalize();
      d2.normalize();
      const h = new V3().crossVectors(d1, VOR).multiplyScalar(beuge).normalize();
      return {
        A,
        M,
        E,
        L1,
        L2,
        L: L1 + L2,
        cA: basis(d1, h, new QT()).premultiply(A.wq.clone().invert()).invert(), // canonical (along, hinge) → bone
        cM: basis(d2, h, new QT()).premultiply(M.wq.clone().invert()).invert(),
        ax: d2.clone().applyQuaternion(M.wq.clone().invert()), // the lower bone's own axis
        eR: M.wq.clone().invert().multiply(E.wq), // the end against the lower bone at rest
      };
    }
    const arm = { L: glied('LeftArm', 'LeftForeArm', 'LeftHand', 1), R: glied('RightArm', 'RightForeArm', 'RightHand', 1) },
      bein = { L: glied('LeftUpLeg', 'LeftLeg', 'LeftFoot', -1), R: glied('RightUpLeg', 'RightLeg', 'RightFoot', -1) };
    // the middle joint for an end at T: returns the elbow (or knee) in _e, the hinge in _n; pole: where it points
    function knick(G, T, pole) {
      _u.subVectors(T, G.A.wp);
      let d = _u.length();
      const mx = G.L * 0.9985;
      if (d < 1e-5) _u.set(0, -1, 0);
      else _u.multiplyScalar(1 / d);
      d = clamp(d, Math.abs(G.L1 - G.L2) + 0.02, mx);
      const x = (G.L1 * G.L1 - G.L2 * G.L2 + d * d) / (2 * d),
        h = Math.sqrt(Math.max(0, G.L1 * G.L1 - x * x));
      _v.copy(pole).addScaledVector(_u, -pole.dot(_u));
      if (_v.lengthSq() < 1e-8) _v.set(0, 0, -1).addScaledVector(_u, _u.z);
      _v.normalize();
      _e.copy(G.A.wp).addScaledVector(_u, x).addScaledVector(_v, h);
      _n.crossVectors(_v, _u).normalize();
      _w.copy(G.A.wp).addScaledVector(_u, d); // the end that is reached
      return d;
    }
    const _along = new V3();
    function strecke(G) {
      // from knick: both bones along their ways, hinge _n
      _along.subVectors(_e, G.A.wp).normalize();
      setzeW(G.A, basis(_along, _n, _q3).multiply(G.cA));
      G.M.wp.copy(_e);
      _along.subVectors(_w, _e).normalize();
      setzeW(G.M, basis(_along, _n, _q3).multiply(G.cM));
      G.E.wp.copy(_w);
    }
    // a foot: ankle at T, the foot's turn qF (figure frame), the knee towards pole
    function setzeBein(sd, T, qF, pole) {
      const G = bein[sd];
      fkJ(G.A);
      knick(G, T, pole);
      strecke(G);
      if (qF) setzeW(G.E, qF);
      else fkJ(G.E);
      const z = n[(sd === 'L' ? 'Left' : 'Right') + 'ToeBase'];
      if (z) fkJ(z);
    }
    // ---- hands: the frame of a closed hand round a handle – x the fingers' way (away from the wrist), y along the handle towards the index
    // finger, z = x × y (the back of the right hand, the palm of the left) – against the hand's bone ----
    const hand = {};
    for (const sd of ['L', 'R']) {
      const S = sd === 'L' ? 'Left' : 'Right',
        H = n[S + 'Hand'],
        Mi = n[S + 'HandMiddle1'],
        I = n[S + 'HandIndex1'],
        K = n[S + 'HandPinky1'],
        f = Mi.wp.clone().sub(H.wp),
        L = f.length();
      f.normalize();
      const t = I.wp.clone().sub(K.wp);
      t.addScaledVector(f, -t.dot(f)).normalize();
      const nn = new V3().crossVectors(f, t),
        innen = sd === 'R' ? nn.clone().negate() : nn.clone(), // out of the palm
        inv = H.wq.clone().invert();
      hand[sd] = {
        H,
        L,
        gq: basis(f, t, new QT()).premultiply(inv), // hand frame in the bone
        f: f.clone().applyQuaternion(inv),
        innen: innen.clone().applyQuaternion(inv),
        fing: [],
        haltung: {},
        iq: new QT(),
      };
      hand[sd].iq.copy(hand[sd].gq).invert();
      FING.forEach((fn, fi) => {
        for (let k = 1; k <= 3; k++) {
          const j = n[S + 'Hand' + fn + k];
          if (!j) continue;
          const nx = n[S + 'Hand' + fn + (k + 1)],
            dir = nx ? nx.wp.clone().sub(j.wp) : j.wp.clone().sub(j.p.wp);
          dir.normalize();
          const ax = new V3()
            .crossVectors(dir, fi === 0 ? innen.clone().addScaledVector(t, sd === 'R' ? -0.6 : 0.6) : innen)
            .normalize()
            .applyQuaternion(j.wq.clone().invert());
          hand[sd].fing.push({ j, fi, k, ax });
        }
      });
      for (const [name, G] of Object.entries(HAND))
        hand[sd].haltung[name] = hand[sd].fing.map(x =>
          x.j.ruhe.clone().multiply(new QT().setFromAxisAngle(x.ax, G[x.fi][x.k - 1] * D2R))
        );
    }
    // the closed hand of the motion capture (the clip holdTool, the frame where the fingers are bent most) for a handle in the right hand;
    // the left hand takes the steering wheel's
    for (const [sd, names] of [
      ['R', ['holdTool', 'drive']],
      ['L', ['drive', 'holdTool']],
    ])
      for (const nm of names) {
        const C = clip(nm);
        if (!C) continue;
        let best = -1,
          bi = 0;
        const F = hand[sd].fing;
        for (let i = 0; i < C.n; i++) {
          let c = 0;
          for (const x of F) {
            const v = C.tr[x.j.i];
            if (v && x.fi) c += 2 * Math.acos(Math.min(1, Math.abs(_q.fromArray(v, i * 4).dot(x.j.ruhe))));
          }
          if (c > best) {
            best = c;
            bi = i;
          }
        }
        if (best < 1.2) continue;
        hand[sd].haltung.greif = F.map(x => (C.tr[x.j.i] ? new QT().fromArray(C.tr[x.j.i], bi * 4) : x.j.ruhe.clone()));
        break;
      }
    for (const sd of ['L', 'R']) if (!hand[sd].haltung.greif) hand[sd].haltung.greif = hand[sd].haltung.rund;
    // the fingers: pose a, or on the way from a to b
    function finger(sd, a, b, w) {
      const F = hand[sd].fing,
        A = hand[sd].haltung[a] || hand[sd].haltung.locker,
        Z = b ? hand[sd].haltung[b] || A : null;
      for (let i = 0; i < F.length; i++) {
        F[i].j.q.copy(A[i]);
        if (Z && w > 0) F[i].j.q.slerp(Z[i], w);
      }
    }
    // where the wrist has to be for a hand frame with the handle's middle at P: tief = how far from the bones the handle lies in the palm
    function gelenk(sd, P, qH, r, out) {
      const h = hand[sd];
      _q4.copy(qH).multiply(h.iq); // the hand bone's turn
      out.copy(h.f).multiplyScalar(h.L * 0.78).addScaledVector(h.innen, 0.012 + r);
      out.applyQuaternion(_q4).negate().add(P);
      return _q4;
    }
    const R = {
      g, inner, model, list, n, NB, KERN, K0, s: o.s, y0: o.y0,
      clip, pose, probe, mische, setze, lies, schreibe, fk, fkJ, dreh, setzeW, ruhe,
      arm, bein, hand, knick, strecke, setzeBein, finger, gelenk,
      ellbogen: _e, ende: _w, scharnier: _n,
    };
    // the sole under the ankle, the foot's turn when it stands flat and looks ahead
    R.fuss = {};
    for (const sd of ['L', 'R']) {
      const F = bein[sd].E,
        Z = n[(sd === 'L' ? 'Left' : 'Right') + 'ToeBase'],
        d = Z ? Z.wp.clone().sub(F.wp) : new V3(0, 0, 1);
      R.fuss[sd] = { q: F.wq.clone(), h: F.wp.y, yaw: Math.atan2(d.x, d.z), zeh: Math.hypot(d.x, d.z), zehH: Z ? Z.wp.y : 0.03 };
    }
    // sizes: hips, shoulders, trunk
    R.mass = {
      huefte: (bein.L.A.wp.y + bein.R.A.wp.y) / 2,
      rumpf: n.LeftArm.wp.y - bein.L.A.wp.y,
      schulter: n.LeftArm.wp.y,
      breite: Math.abs(n.LeftArm.wp.x - n.RightArm.wp.x),
      kopf: n.Head.wp.y,
      wurzel: n.Root.wp.y,
    };
    return R;
  }
  return { baue, basis, clamp, glatt, HAND, FING };
})();
