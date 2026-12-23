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
  const D2R = Math.PI / 180,
    SEITEN = ['L', 'R'];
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
    ORDER.push(
      [S + 'Shoulder', 'Neck'],
      [S + 'Arm', S + 'Shoulder'],
      [S + 'ForeArm', S + 'Arm'],
      [S + 'Hand', S + 'ForeArm']
    );
    ORDER.push([S + 'UpLeg', 'Spine'], [S + 'Leg', S + 'UpLeg'], [S + 'Foot', S + 'Leg'], [S + 'ToeBase', S + 'Foot']);
  }
  const KERN = ORDER.length + 1; // joints worked out in space; the fingers only turn
  for (const S of ['Left', 'Right'])
    for (const f of FING)
      for (let k = 1; k <= 3; k++) ORDER.push([S + 'Hand' + f + k, k > 1 ? S + 'Hand' + f + (k - 1) : S + 'Hand']);
  // the finger poses that no clip has: bend of the three joints (degrees; thumb, index … little finger)
  const HAND = {
    faust: [
      [40, 30, 30],
      [62, 70, 40],
      [66, 74, 42],
      [70, 76, 42],
      [72, 74, 40],
    ],
    rund: [
      [26, 18, 18],
      [34, 42, 24],
      [38, 46, 26],
      [42, 48, 27],
      [46, 50, 26],
    ], // round a thick handle, an edge
    spitz: [
      [0, 4, 10],
      [41, 44, 32],
      [42, 44, 33],
      [40, 40, 22],
      [36, 36, 20],
    ], // the tips of thumb, index and middle finger meet (searched)
    flach: [
      [4, 2, 0],
      [4, 5, 3],
      [3, 5, 3],
      [4, 6, 3],
      [6, 8, 4],
    ],
    // natur-trupp: thumb up, the others closed
    daumen: [
      [-18, -8, -6],
      [62, 74, 42],
      [66, 76, 44],
      [70, 76, 42],
      [72, 74, 40],
    ],
    haken: [
      [14, 10, 6],
      [30, 62, 34],
      [32, 64, 36],
      [34, 64, 36],
      [36, 62, 34],
    ], // the fingers under an edge
    kante: [
      [16, 10, 6],
      [30, 14, 8],
      [31, 15, 8],
      [32, 16, 8],
      [34, 17, 8],
    ], // the edge of a plate between thumb and fingers
    zeig: [
      [34, 30, 26],
      [6, 8, 5],
      [62, 70, 40],
      [68, 74, 42],
      [70, 74, 40],
    ], // the index finger points
    locker: [
      [10, 8, 6],
      [14, 20, 12],
      [17, 23, 13],
      [20, 25, 14],
      [23, 27, 14],
    ],
    abzug: [
      [30, 20, 20],
      [18, 28, 16],
      [46, 52, 30],
      [50, 54, 31],
      [54, 56, 30],
    ], // the index finger at the trigger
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
    for (const k of ['Spine1', 'Spine2', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'])
      if (!n[k]) throw new Error('gg_hand: joint ' + k);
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
        h0: h.clone(), // the hinge at rest (for the arms below: in the frame of the hand)
        aw: 0, // the chosen place of the elbow on its circle
        sw: new V3(), // where the elbow looked in the picture before (swDa: there is one), and in this one
        swNeu: new V3(),
        swDa: false,
        hq: new QT(), // the hand's frame in the picture before and in this one, with the turn of the thing it held
        hqNeu: new QT(),
        hw: new QT(),
        hwNeu: new QT(),
        hwAn: false,
        hwAnNeu: false,
        eR: M.wq.clone().invert().multiply(E.wq), // the end against the lower bone at rest
      };
    }
    const arm = {
        L: glied('LeftArm', 'LeftForeArm', 'LeftHand', 1),
        R: glied('RightArm', 'RightForeArm', 'RightHand', 1),
      },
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
      arm[sd].h0.applyQuaternion(basis(f, t, new QT()).invert());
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
    // the thumb of the captured hand for the other poses too (it lies across the palm there); a thicker handle: the same hand, more open
    for (const sd of ['L', 'R']) {
      const h = hand[sd].haltung,
        F = hand[sd].fing;
      if (!h.greif) h.greif = h.rund;
      else
        F.forEach((x, i) => {
          h.rund[i].copy(x.j.ruhe).slerp(h.greif[i], x.fi ? 0.8 : 0.7);
          if (x.fi) return;
          h.abzug[i].copy(h.greif[i]);
          h.faust[i].copy(h.greif[i]);
          h.haken[i].copy(x.j.ruhe).slerp(h.greif[i], 0.35);
          h.kante[i].copy(x.j.ruhe).slerp(h.greif[i], 0.55);
          h.spitz[i]
            .copy(x.j.ruhe)
            .slerp(h.greif[i], 0.42)
            .multiply(new QT().setFromAxisAngle(x.ax, HAND.spitz[0][x.k - 1] * D2R));
        });
      if (h.greif !== h.rund) F.forEach((x, i) => x.fi > 1 && h.abzug[i].copy(h.greif[i]));
    }
    // where thumb and index finger meet in that pose, in the hand's bone
    for (const sd of ['L', 'R']) {
      const h = hand[sd],
        S = sd === 'L' ? 'Left' : 'Right',
        inv = new QT();
      setze(ruhe);
      h.fing.forEach((x, i) => x.j.q.copy(h.haltung.spitz[i]));
      fk(0, NB);
      inv.copy(h.H.wq).invert();
      const spitze = f => {
        const j = n[S + 'Hand' + f + 3];
        return j.off
          .clone()
          .setLength(j.off.length() * 0.85 + 0.004)
          .applyQuaternion(j.wq)
          .add(j.wp);
      };
      h.kneif = spitze('Thumb').add(spitze('Index')).multiplyScalar(0.5).sub(h.H.wp).applyQuaternion(inv);
    }
    setze(ruhe);
    fk(0, NB);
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
    function gelenk(sd, P, qH, r, out, kneif) {
      const h = hand[sd];
      _q4.copy(qH).multiply(h.iq); // the hand bone's turn
      if (kneif) out.copy(h.kneif);
      else
        out
          .copy(h.f)
          .multiplyScalar(h.L * 0.78)
          .addScaledVector(h.innen, 0.012 + r);
      out.applyQuaternion(_q4).negate().add(P);
      return _q4;
    }
    // ---- the shoulder girdle goes with the arm: up when the hand is high, forward when it reaches far (P: where the hand goes) ----
    const brust = { hoch: new V3(), vor: new V3(), links: new V3() },
      brustR = n.Spine2.wq.clone().invert();
    function brustkorb() {
      _q.multiplyQuaternions(n.Spine2.wq, brustR);
      brust.links.set(1, 0, 0).applyQuaternion(_q);
      brust.hoch.set(0, 1, 0).applyQuaternion(_q);
      brust.vor.set(0, 0, 1).applyQuaternion(_q);
    }
    const SCH = { L: n.LeftShoulder, R: n.RightShoulder };
    function schulter(sd, P) {
      const S = SCH[sd],
        A = arm[sd],
        k = sd === 'L' ? 1 : -1;
      fkJ(S);
      fkJ(A.A);
      if (!P) return;
      _a.subVectors(P, A.A.wp);
      const d = _a.length() / A.L;
      _a.multiplyScalar(1 / Math.max(0.05, _a.length()));
      const hoch = clamp(_a.dot(brust.hoch) + 0.2, 0, 1.2) * 0.36 * glatt((d - 0.4) / 0.5),
        vor =
          (clamp(_a.dot(brust.vor), -0.4, 1) * 0.3 + clamp(-_a.dot(brust.links) * k, 0, 1) * 0.16) *
          glatt((d - 0.45) / 0.55);
      dreh(S, brust.vor.x, brust.vor.y, brust.vor.z, hoch * k);
      dreh(S, brust.hoch.x, brust.hoch.y, brust.hoch.z, -vor * k);
      fkJ(A.A);
    }
    // ---- an arm so that its hand holds: Z = { P the handle's middle, t its way towards the index finger, f the fingers' way or null (free to turn
    // round the handle), r its radius, flach: the palm lies on something at P (fl: the way it presses) }. The elbow finds the swivel where
    // the wrist stays straight; the forearm takes half of the hand's twist. Afterwards: mess[sd] = { d: hand–handle, w: wrist angle, tw: twist } ----
    const mess = { L: { d: 0, w: 0, tw: 0 }, R: { d: 0, w: 0, tw: 0 } };
    const _P = new V3(),
      _W = new V3(),
      _pole = new V3(),
      _p1 = new V3(),
      _side = new V3(),
      _el = new V3(),
      _fa = new V3(),
      _tt = new V3(),
      _ff = new V3(),
      _best = new V3(),
      _qH = new QT(),
      _qB = new QT(),
      _qD = new QT();
    const TILT0 = -0.16,
      TILT1 = 0.5; // how far a handle may lie aslant in the palm (rad)
    const tilt = g0 => clamp(g0 * 0.85, TILT0, TILT1);
    const kost = new Float32Array(16);
    const _hn = new V3(),
      _hz = new V3(),
      _hf = new V3(),
      _hh = new V3();
    // how far the forearm would have to be twisted for the hand (rad): elbow–wrist along _fa, the elbow on the side q of the way to the hand
    function drall(G, q, frei) {
      _hh.crossVectors(q, _u).normalize(); // the hinge of the elbow there
      if (frei) {
        _hf.copy(_fa).addScaledVector(_tt, -_fa.dot(_tt)).normalize();
        _hz.crossVectors(_hf, _tt);
        _hn.copy(_hf).multiplyScalar(G.h0.x).addScaledVector(_tt, G.h0.y).addScaledVector(_hz, G.h0.z);
      } else _hn.copy(G.h0).applyQuaternion(_qH);
      _hz.crossVectors(_hh, _hn);
      return Math.atan2(_hz.dot(_fa), _hh.dot(_hn) - _hh.dot(_fa) * _hn.dot(_fa));
    }
    // the strain of the arm with its elbow turned by a on its circle (scratch of schwenk: _u, _p1, _side)
    const SW = { k: 1, x: 0, h: 0, d: 0, aus: 1, frei: false, G: null };
    function muehe(a) {
      const { k, x, h, d, aus, G } = SW,
        c = Math.cos(a),
        s = Math.sin(a) * aus;
      _best.copy(_p1).multiplyScalar(c).addScaledVector(_side, s);
      _el.copy(_u).multiplyScalar(x).addScaledVector(_best, h); // the elbow against the shoulder
      _fa.copy(_u).multiplyScalar(d).sub(_el).normalize();
      let w;
      if (SW.frei) {
        const ga = Math.asin(clamp(_fa.dot(_tt), -1, 1));
        w = (ga - tilt(ga)) / 0.42;
      } else w = Math.max(0, Math.acos(clamp(_fa.dot(_ff), -1, 1)) - 0.25) / 0.5; // (a wrist gives a quarter of a right angle without effort)
      const nat = a / 0.95,
        innen = Math.max(0, -_el.dot(brust.links) * k - 0.04) / 0.1,
        fluegel = Math.max(0, _el.y - Math.max(0, _u.y * d - 0.05) + 0.06) / 0.11, // an elbow above shoulder and hand tires at once
        dreh = Math.max(0, Math.abs(drall(G, _best, SW.frei)) - 1.25) / 0.6;
      return w * w + nat * nat + innen * innen + fluegel * fluegel + dreh * dreh;
    }
    const A0 = -0.6,
      DA = 0.22,
      NA = 12;
    // the elbow on its circle, from a little inside to well outside: weit – the whole range is looked through, else only round the last choice
    function schwenk(sd, G, W, frei, weit) {
      const k = sd === 'L' ? 1 : -1;
      _u.subVectors(W, G.A.wp);
      const d = clamp(_u.length(), Math.abs(G.L1 - G.L2) + 0.02, G.L * 0.9985);
      _u.normalize();
      const x = (G.L1 * G.L1 - G.L2 * G.L2 + d * d) / (2 * d),
        h = Math.sqrt(Math.max(0, G.L1 * G.L1 - x * x));
      _pole
        .copy(brust.hoch)
        .multiplyScalar(-0.86)
        .addScaledVector(brust.links, 0.42 * k)
        .addScaledVector(brust.vor, -0.32);
      _p1.copy(_pole).addScaledVector(_u, -_pole.dot(_u));
      if (_p1.lengthSq() < 1e-6) _p1.copy(brust.vor).multiplyScalar(-1).addScaledVector(_u, _u.dot(brust.vor));
      _p1.normalize();
      _side.crossVectors(_u, _p1); // the second axis of the circle; its sign: outward for this arm
      const aus = Math.sign(_side.dot(brust.links) * k) || 1;
      SW.k = k;
      SW.x = x;
      SW.h = h;
      SW.d = d;
      SW.aus = aus;
      SW.frei = frei;
      SW.G = G;
      // round the last choice
      let da = 0.14,
        m = clamp(G.aw, A0, A0 + DA * (NA - 1)),
        y1 = muehe(m),
        y0 = muehe(m - da),
        y2 = muehe(m + da);
      if (y0 < y1 && y0 <= y2) {
        m -= da;
        y2 = y1;
        y1 = y0;
        y0 = muehe(m - da);
      } else if (y2 < y1) {
        m += da;
        y0 = y1;
        y1 = y2;
        y2 = muehe(m + da);
      }
      if (weit) {
        let bi = -1,
          bk = y1 * 0.8 - 0.05; // something else only if it is clearly better
        for (let i = 0; i < NA; i++) {
          kost[i] = muehe(A0 + i * DA);
          if (kost[i] < bk) {
            bk = kost[i];
            bi = i;
          }
        }
        if (bi >= 0) {
          da = DA;
          m = A0 + bi * DA;
          y1 = kost[bi];
          y0 = bi ? kost[bi - 1] : muehe(m - da);
          y2 = bi < NA - 1 ? kost[bi + 1] : muehe(m + da);
        }
      }
      const q = y0 - 2 * y1 + y2;
      let a = m;
      if (q > 1e-6) a += clamp((da * 0.5 * (y0 - y2)) / q, -da, da);
      a = clamp(a, A0 - 0.1, A0 + DA * (NA - 1) + 0.1);
      G.aw = a;
      _best
        .copy(_p1)
        .multiplyScalar(Math.cos(a))
        .addScaledVector(_side, Math.sin(a) * aus);
      if (R.dt > 0 && G.swDa) {
        // the elbow swings there from where it was in the picture before, it does not jump from one good place to another
        _p1.copy(G.sw).addScaledVector(_u, -G.sw.dot(_u));
        if (_p1.lengthSq() > 1e-3) {
          _p1.normalize();
          _side.crossVectors(_p1, _best);
          const w = Math.atan2(_side.dot(_u), clamp(_p1.dot(_best), -1, 1)),
            mx = Math.min(1.2, R.dt * 5);
          if (Math.abs(w) > mx) _best.copy(_p1).applyAxisAngle(_u, Math.sign(w) * mx);
        }
      }
      G.swNeu.copy(_best);
      _el.copy(_u).multiplyScalar(x).addScaledVector(_best, h);
      _fa.copy(_u).multiplyScalar(d).sub(_el).normalize(); // the forearm's way
      return _best;
    }
    function greife(sd, Z) {
      const G = arm[sd];
      schulter(sd, Z.P);
      _P.copy(Z.P);
      const frei = !Z.f && !Z.fl;
      if (Z.fl) {
        // a flat hand: the palm presses along fl, the fingers along f
        _ff.copy(Z.f).addScaledVector(Z.fl, -Z.f.dot(Z.fl)).normalize();
        if (sd === 'R') _tt.crossVectors(_ff, Z.fl);
        else _tt.crossVectors(Z.fl, _ff);
      } else {
        _tt.copy(Z.t);
        if (Z.f) _ff.copy(Z.f);
        else {
          _ff.subVectors(_P, G.A.wp);
          _ff.addScaledVector(_tt, -_ff.dot(_tt));
          if (_ff.lengthSq() < 1e-6) _ff.copy(brust.vor).addScaledVector(_tt, -_tt.dot(brust.vor));
          _ff.normalize();
        }
      }
      basis(_ff, _tt, _qH);
      let pole = null;
      const weit = !(R.dt > 0) || !G.swDa || (bildNr + (sd === 'L' ? 0 : 4)) % 8 === 0;
      if (!(R.dt > 0) || !G.swDa) G.aw = 0;
      for (let it = 0; it < (frei ? 3 : 1); it++) {
        gelenk(sd, _P, _qH, Z.r || 0, _W, Z.kneif);
        pole = schwenk(sd, G, _W, frei, weit && !it);
        if (frei) {
          const ga = Math.asin(clamp(_fa.dot(_tt), -1, 1)),
            de = tilt(ga);
          _bv.copy(_fa).addScaledVector(_tt, -_fa.dot(_tt));
          if (_bv.lengthSq() > 1e-6) {
            _bv.normalize();
            _ff.copy(_bv).multiplyScalar(Math.cos(de)).addScaledVector(_tt, Math.sin(de));
            _bv2.copy(_tt).multiplyScalar(Math.cos(de)).addScaledVector(_bv, -Math.sin(de));
            basis(_ff, _bv2, _qH);
          }
        }
      }
      if (!frei) {
        // a wrist gives only so far: beyond it the hand lies a little aslant on the handle (a flat one hardly)
        const w = Math.acos(clamp(_fa.dot(_ff), -1, 1)),
          mehr = Math.min((w - 1.15) * 0.85, Z.fl ? 0.3 : 0.75);
        if (mehr > 0) {
          _bv.crossVectors(_ff, _fa).normalize();
          _qH.premultiply(_q.setFromAxisAngle(_bv, mehr));
          _ff.applyQuaternion(_q);
        }
      }
      // the hand does not slip round what it holds, it turns on it – or over to the next thing – no faster than a hand can
      if (R.dt > 0 && G.swDa) {
        _qB.copy(G.hq);
        if (Z.qw && G.hwAn) _qB.premultiply(_q.copy(G.hw).invert()).premultiply(Z.qw);
        const w = 2 * Math.acos(Math.min(1, Math.abs(_qB.dot(_qH)))),
          mx = R.dt * 9;
        if (w > mx) {
          _qH.copy(_qB.slerp(_qH, mx / w));
          _ff.set(1, 0, 0).applyQuaternion(_qH);
        }
      }
      G.hqNeu.copy(_qH);
      G.hwAnNeu = !!Z.qw;
      if (Z.qw) G.hwNeu.copy(Z.qw);
      _qB.copy(gelenk(sd, _P, _qH, Z.r || 0, _W, Z.kneif));
      pole = schwenk(sd, G, _W, false, false);
      _pole.copy(pole);
      knick(G, _W, _pole);
      strecke(G);
      // half of the hand's twist into the forearm
      _qD.copy(G.M.wq).invert().multiply(_qB).multiply(_q.copy(G.eR).invert());
      let tw = 2 * Math.atan2(_qD.x * G.ax.x + _qD.y * G.ax.y + _qD.z * G.ax.z, _qD.w);
      if (tw > Math.PI) tw -= 2 * Math.PI;
      if (tw < -Math.PI) tw += 2 * Math.PI;
      // (beyond a right angle and a half the share runs back to nothing at half a turn, where one way round goes over into the other)
      const tb = Math.abs(tw);
      G.M.q.multiply(
        _q.setFromAxisAngle(
          G.ax,
          Math.sign(tw) * (tb < 1.75 ? tb * 0.55 : (0.9625 * (Math.PI - tb)) / (Math.PI - 1.75))
        )
      );
      G.M.wq.multiplyQuaternions(G.M.p.wq, G.M.q);
      setzeW(G.E, _qB);
      const q = mess[sd];
      q.d = G.E.wp.distanceTo(_W); // how far the wrist is from where the handle wants it
      _bv.set(1, 0, 0).applyQuaternion(_qH);
      q.w = Math.acos(clamp(_bv.dot(_fa), -1, 1)) / D2R;
      q.tw = tw / D2R;
    }
    const _bv = new V3(),
      _bv2 = new V3();
    let bildNr = 0;
    // the picture is done: from here the elbows go on in the next one
    function bildEnde() {
      bildNr++;
      for (const sd of SEITEN) {
        const G = arm[sd];
        G.sw.copy(G.swNeu);
        G.hq.copy(G.hqNeu);
        G.hw.copy(G.hwNeu);
        G.hwAn = G.hwAnNeu;
        G.swDa = G.sw.lengthSq() > 0.5;
      }
    }
    // where the handle's middle is in a hand that has been worked out (the tests, a thing that hangs in the hand)
    function faust(sd, r, out) {
      const h = hand[sd];
      return out
        .copy(h.f)
        .multiplyScalar(h.L * 0.78)
        .addScaledVector(h.innen, 0.012 + r)
        .applyQuaternion(h.H.wq)
        .add(h.H.wp);
    }
    const R = {
      g,
      inner,
      model,
      list,
      n,
      NB,
      KERN,
      K0,
      s: o.s,
      y0: o.y0,
      clip,
      pose,
      probe,
      mische,
      setze,
      lies,
      schreibe,
      fk,
      fkJ,
      dreh,
      setzeW,
      ruhe,
      arm,
      bein,
      hand,
      knick,
      strecke,
      setzeBein,
      finger,
      gelenk,
      brust,
      brustkorb,
      schulter,
      greife,
      faust,
      mess,
      bildEnde,
      dt: 0, // dt: seconds since the picture before, 0: a cut
      ellbogen: _e,
      ende: _w,
      scharnier: _n,
    };
    // the sole under the ankle, the foot's turn when it stands flat and looks ahead
    R.fuss = {};
    for (const sd of ['L', 'R']) {
      const F = bein[sd].E,
        Z = n[(sd === 'L' ? 'Left' : 'Right') + 'ToeBase'],
        d = Z ? Z.wp.clone().sub(F.wp) : new V3(0, 0, 1);
      R.fuss[sd] = {
        q: F.wq.clone(),
        h: F.wp.y,
        yaw: Math.atan2(d.x, d.z),
        zeh: Math.hypot(d.x, d.z),
        zehH: Z ? Z.wp.y : 0.03,
      };
    }
    // sizes: hips, shoulders, trunk
    R.mass = {
      huefte: (bein.L.A.wp.y + bein.R.A.wp.y) / 2,
      rumpf: n.LeftArm.wp.y - bein.L.A.wp.y,
      schulter: n.LeftArm.wp.y,
      breite: Math.abs(n.LeftArm.wp.x - n.RightArm.wp.x),
      kopf: n.Head.wp.y,
      wurzel: n.Root.wp.y,
      hueftX: Math.abs(bein.L.A.wp.x - n.Root.wp.x),
    };
    return R;
  }
  return { baue, basis, clamp, glatt, SEITEN, HAND, FING };
})();
