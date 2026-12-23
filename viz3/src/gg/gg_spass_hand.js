// ===================== natur-spass 3b: hands that hold (GGSPHAND) =====================
// On any figure's skeleton (canonical bone names, core/rig.js): the arms reach a point, the hand lies across what runs there, fingers and thumb
// close round it; a ball lies in the palm; the back bends as far as the hands need. Works on the bones in the world, whatever movement the
// figure is just doing – F: { g (looks along its −z), B: name → bone, sv: Map bone → its turn before (game/avatar.js puts them back) }.
//   GGSPHAND.halte(F, H, frei)   H: { l, r: hold with this hand, L, R: where, dl, dr: where the thumb points (null: a ball), zu, vor, ell, ball, beuge }
//   GGSPHAND.kippe(F, K)         seated on something that swings: K { p, phi, knie, ruecken }
import * as THREE from 'three';
export const GGSPHAND = (() => {
  const _a = new THREE.Vector3(),
    _b = new THREE.Vector3(),
    _c = new THREE.Vector3(),
    _d = new THREE.Vector3(),
    _p = new THREE.Vector3(),
    _q = new THREE.Quaternion(),
    _w = new THREE.Quaternion(),
    _x = new THREE.Quaternion();
  // a bone turned about a direction of the world
  function drehe(F, bone, achse, w) {
    if (!bone || !w) return;
    if (!F.sv.has(bone)) F.sv.set(bone, bone.quaternion.clone());
    _q.setFromAxisAngle(achse, w);
    bone.getWorldQuaternion(_w);
    _w.premultiply(_q);
    bone.parent.getWorldQuaternion(_x).invert();
    bone.quaternion.copy(_x.multiply(_w));
    bone.updateMatrixWorld(true);
  }
  // the lowest bone of the back that does not carry the legs too (in some skeletons they hang on it)
  function rumpf(F) {
    const B = F.B;
    for (const b of [B.Spine, B.Spine1, B.Spine2]) {
      let p = b && B.LeftUpLeg;
      while (p && p !== b) p = p.parent;
      if (b && !p) return b;
    }
    return null;
  }
  // the figure sits upright over its feet (game/avatar.js); on something that swings it turns about its hips
  function kippe(F, K) {
    F.g.rotation.order = 'YXZ';
    F.g.rotation.x = K.phi;
    F.g.updateMatrixWorld(true);
    const h = F.B.Hips && F.B.Hips.getWorldPosition(_p);
    if (h) {
      F.g.position.add(_a.copy(K.p).sub(h));
      F.g.updateMatrixWorld(true);
    }
    F.g.getWorldQuaternion(_x);
    const quer = new THREE.Vector3(1, 0, 0).applyQuaternion(_x);
    drehe(F, rumpf(F), quer, K.ruecken);
    drehe(F, F.B.LeftLeg, quer, K.knie);
    drehe(F, F.B.RightLeg, quer, K.knie);
  }
  // standing, bent forward over what one works at; the head stays up a little
  function beuge(F, w) {
    F.g.getWorldQuaternion(_x);
    const quer = new THREE.Vector3(1, 0, 0).applyQuaternion(_x);
    drehe(F, rumpf(F), quer, -w);
    drehe(F, F.B.Neck, quer, w * 0.35);
  }
  // how much too short the arms are for what the hands should hold
  function fehlt(F, H) {
    let m = -1;
    for (const [seite, ziel] of [
      ['Left', H.l && H.L],
      ['Right', H.r && H.R],
    ]) {
      const [a, b, c, d] = ['Arm', 'ForeArm', 'Hand', 'HandMiddle1'].map(n => F.B[seite + n]);
      if (!ziel || !a || !b || !c || !d) continue;
      const [A, U, E, K] = [a, b, c, d].map(k => k.getWorldPosition(new THREE.Vector3()));
      m = Math.max(m, A.distanceTo(ziel) - A.distanceTo(U) - U.distanceTo(E) - 0.6 * E.distanceTo(K));
    }
    return m;
  }
  // turn a bone so that what points from it along von points along nach (world directions)
  function richte(F, bone, von, nach) {
    if (!F.sv.has(bone)) F.sv.set(bone, bone.quaternion.clone());
    _q.setFromUnitVectors(_c.copy(von).normalize(), _d.copy(nach).normalize());
    bone.getWorldQuaternion(_w);
    _w.premultiply(_q);
    bone.parent.getWorldQuaternion(_x).invert();
    bone.quaternion.copy(_x.multiply(_w));
    bone.updateMatrixWorld(true);
  }
  // two bones to a point, the elbow down and out
  function arm(F, H, A, M, E, ziel, s) {
    const a = A.getWorldPosition(new THREE.Vector3()),
      m = M.getWorldPosition(new THREE.Vector3()),
      e = E.getWorldPosition(new THREE.Vector3()),
      l1 = a.distanceTo(m),
      l2 = m.distanceTo(e),
      d = _a.copy(ziel).sub(a),
      D = Math.min(l1 + l2 - 0.005, Math.max(0.08, d.length()));
    d.normalize();
    // the elbow's side: away from the body and down (or as who asks says: outwards, down, back)
    F.g.getWorldQuaternion(_x);
    const [aus, ab, zurueck] = H.ell || [0.8, 0.6, 0];
    _p.set(s * aus, -ab, zurueck).applyQuaternion(_x);
    _p.addScaledVector(d, -_p.dot(d)).normalize();
    const c = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))),
      k = _b
        .copy(a)
        .addScaledVector(d, l1 * c)
        .addScaledVector(_p, l1 * Math.sqrt(1 - c * c)),
      knick = k.clone();
    richte(F, A, m.clone().sub(a), knick.sub(a));
    M.getWorldPosition(m);
    E.getWorldPosition(e);
    richte(F, M, e.clone().sub(m), ziel.clone().sub(m));
  }
  // a hand holds something: how it lies (fingers' direction f, the line from the little finger to the thumb t), as game/avatar.js grip
  const lage = (E, K) => {
    const p = b => b.getWorldPosition(new THREE.Vector3()),
      h = p(E),
      f = p(K.m).sub(h),
      l = f.length();
    f.normalize();
    const t = p(K.i).sub(p(K.k));
    t.addScaledVector(f, -t.dot(f)).normalize();
    return { f, t, l };
  };
  // the arm s (−1 left, 1 right) to a point, the hand closed round what runs there along the direction daumen (null: only half closed, as
  // round a ball)
  function hand(F, H, seite, ziel, s, daumen) {
    const B = F.B,
      A = B[seite + 'Arm'],
      M = B[seite + 'ForeArm'],
      E = B[seite + 'Hand'];
    if (!A || !M || !E) return;
    arm(F, H, A, M, E, ziel, s);
    const K = { m: B[seite + 'HandMiddle1'], i: B[seite + 'HandIndex1'], k: B[seite + 'HandPinky1'] };
    if (!H.zu || !K.m || !K.i || !K.k) return;
    if (daumen) {
      // the hand goes on from the forearm, reaching forward a little, across what it holds
      const l = lage(E, K).l,
        f = E.getWorldPosition(new THREE.Vector3()).sub(M.getWorldPosition(_b)).normalize();
      F.g.getWorldQuaternion(_x);
      f.add(_c.set(0, 0, -H.vor).applyQuaternion(_x));
      f.addScaledVector(daumen, -f.dot(daumen)).normalize();
      const ruecken = new THREE.Vector3().crossVectors(f, daumen).multiplyScalar(s);
      // what is held lies in the palm, the wrist before it
      arm(
        F,
        H,
        A,
        M,
        E,
        ziel
          .clone()
          .addScaledVector(f, -l * 0.8)
          .addScaledVector(ruecken, l * 0.26),
        s
      );
      const L = lage(E, K),
        von = new THREE.Matrix4().makeBasis(L.f, L.t, new THREE.Vector3().crossVectors(L.f, L.t)),
        nach = new THREE.Matrix4().makeBasis(f, daumen, new THREE.Vector3().crossVectors(f, daumen));
      if (!F.sv.has(E)) F.sv.set(E, E.quaternion.clone());
      _q.setFromRotationMatrix(nach.multiply(von.transpose()));
      E.getWorldQuaternion(_w);
      _w.premultiply(_q);
      E.parent.getWorldQuaternion(_x).invert();
      E.quaternion.copy(_x.multiply(_w));
      E.updateMatrixWorld(true);
    }
    const { f, t } = lage(E, K),
      quer = t.multiplyScalar(s),
      laengs = f.multiplyScalar(-s);
    for (const n of ['Index', 'Middle', 'Ring', 'Pinky'])
      [1.1, 1.25, 0.75].forEach((w, i) => drehe(F, B[seite + 'Hand' + n + (i + 1)], quer, w * H.zu));
    [0.3, 0.45, 0.5].forEach((w, i) => drehe(F, B[seite + 'HandThumb' + (i + 1)], laengs, w * H.zu));
    // a ball lies in front of the palm, where the hand really is
    if (H.ball && !daumen) {
      const L = lage(E, K),
        c = E.getWorldPosition(new THREE.Vector3())
          .addScaledVector(L.f, L.l * 0.95)
          .addScaledVector(new THREE.Vector3().crossVectors(L.f, L.t), -s * (H.ball.r + 0.017));
      H.ball.setze([c.x, -c.z, c.y]);
    }
  }
  // both hands; frei: standing, so the back may bend
  function halte(F, H, frei = true) {
    if (frei && H.beuge) {
      // so far as asked, and on until the hands reach what they hold (the figure's own movement may bend it already)
      beuge(F, H.beuge);
      for (let i = 0; i < 8 && fehlt(F, H) > 0; i++) beuge(F, H.beuge * 0.2);
    }
    // (the figure looks along −z of its group: its left is −x)
    if (H.l) hand(F, H, 'Left', H.L, -1, H.dl);
    if (H.r) hand(F, H, 'Right', H.R, 1, H.dr);
  }
  return { halte, kippe, beuge, rumpf };
})();
if (typeof window !== 'undefined') window.GGSPHAND = GGSPHAND;
