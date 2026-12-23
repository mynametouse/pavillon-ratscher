// ===================== natur-ernte 9: one's own hands while harvesting and cooking (GGERNTEHAND) =====================
// The arms of the chosen figure (zombie/z_fp.js ZFP.makeBody: the same photo-textured model, its geometry and textures shared) on a rig at the eyes, as
// the driver has them in the cockpit (vehicles/cockpit_hands.js). gg/gg_ernte.js says where each hand is in the world; without a loaded figure there are
// none and the things go into the basket by themselves.
//   GGERNTEHAND.zeig({ R: { p: Vector3 (world), z: Vector3 (from the hand to the wrist, world), y: Vector3 (the index side), pose }, L, auf }, dt)   .aus()
//     auf: 0 (left out) the trunk turns with the look, 1 it stays upright and only the head looks down   .rumpf(auf, q) its quaternion
import * as THREE from 'three';
import { cam, scene } from '../core/head.js';
import { AVATAR } from '../game/avatar.js';
import { ZFP } from '../zombie/z_fp.js';
import { warmUp } from '../render/render.js';
export const GGERNTEHAND = (() => {
  const S = { fb: null, rig: null, src: null, fehl: 0, ms: 0, an: false };
  const _q = new THREE.Quaternion(),
    _i = new THREE.Quaternion(),
    _p = new THREE.Vector3(),
    _x = new THREE.Vector3(),
    _y = new THREE.Vector3(),
    _z = new THREE.Vector3(),
    _m = new THREE.Matrix4(),
    _h = new THREE.Quaternion(),
    _u = new THREE.Quaternion();
  // how the trunk stands under the eye: with the look (0), or upright and only the head bends down over the table (1)
  function rumpf(auf, q) {
    q.copy(cam.quaternion);
    if (!auf) return q;
    _x.set(0, 0, -1).applyQuaternion(cam.quaternion);
    return q.slerp(_u.setFromAxisAngle(_y.set(0, 1, 0), Math.atan2(-_x.x, -_x.z)), auf);
  }
  function weg() {
    if (S.rig) S.rig.removeFromParent();
    if (S.fb)
      S.fb.model.traverse(o => {
        if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
      });
    S.fb = S.rig = S.src = null;
  }
  function bereit() {
    const F = AVATAR && AVATAR.ready ? AVATAR.fig : null;
    if (!F || !ZFP || typeof ZFP.makeBody !== 'function' || S.fehl > 2) return null;
    if (S.fb && S.src === F) return S.fb;
    weg();
    const t0 = performance.now(),
      rig = new THREE.Group();
    rig.name = 'ernte-haende';
    rig.position.copy(cam.position);
    rig.quaternion.copy(cam.quaternion);
    scene.add(rig);
    rig.updateMatrixWorld(true);
    const fb = ZFP.makeBody(F, rig);
    if (!fb) {
      S.fehl++;
      rig.removeFromParent();
      return null;
    }
    let rs = true;
    F.model.traverse(o => {
      if (o.isMesh) rs = o.receiveShadow;
    });
    fb.model.traverse(o => {
      if (o.isMesh) {
        o.receiveShadow = rs;
        o.castShadow = false;
      }
    });
    // only the arms: the legs would float in front of one who kneels
    for (const n of ['LeftUpLeg', 'RightUpLeg']) if (fb.B[n]) fb.B[n].scale.setScalar(0.001);
    S.fb = fb;
    S.rig = rig;
    S.src = F;
    S.ms = Math.round(performance.now() - t0);
    warmUp(rig);
    return fb;
  }
  function zeig(T, dt) {
    const fb = bereit();
    if (!fb) return false;
    S.an = true;
    S.rig.visible = true;
    S.rig.position.copy(cam.position);
    rumpf(T.auf, S.rig.quaternion);
    S.rig.updateMatrixWorld(true);
    S.rig.getWorldQuaternion(_q);
    _i.copy(_q).invert();
    for (const sd of ['R', 'L']) {
      const t = T[sd];
      if (t) {
        _p.copy(t.p).sub(S.rig.position).applyQuaternion(_i);
        _z.copy(t.z).applyQuaternion(_i).normalize();
        _y.copy(t.y).applyQuaternion(_i);
        _y.addScaledVector(_z, -_y.dot(_z)).normalize();
        _x.crossVectors(_y, _z);
        _h.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
      } else {
        // at ease: out of the picture
        _p.set(sd === 'R' ? 0.3 : -0.3, -0.85, -0.1);
        _h.identity();
      }
      ZFP.placeBodyArm(fb, sd, _p, _h, S.rig.matrixWorld, _q, !!t && t.pose !== 'relax' && t.pose !== 'offen');
      ZFP.fingers(fb, sd, t ? (t.pose === 'offen' ? 'relax' : t.pose || 'grip') : 'relax', dt);
    }
    return true;
  }
  function aus() {
    if (S.rig) S.rig.visible = false;
    S.an = false;
  }
  return { S, bereit, zeig, aus, weg, rumpf };
})();
window.GGERNTEHAND = GGERNTEHAND;
