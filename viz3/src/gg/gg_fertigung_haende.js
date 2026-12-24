// ===================== V27c: one's own hands at the router (GGFHAND) =====================
// What the machine does not do hands do: they carry the blank to the stop and turn the board over, turn the cams of the side clamps with a key, type in the
// measures. The arms are those of gg/gg_ernte_hand.js; without a loaded figure there are none and the things go by themselves.
//   GGFHAND.tragen(o, { l, b, m, u }, dt)   both hands under the left and right edge of the board o (its own x: half the length l, z: half the breadth b, m: half as thick)
//   GGFHAND.drehen(G, p, t, dt)             the right hand turns the key in the cam at p (frame of the rig G) back and forth; t: 0 … 1 through this clamp
//   GGFHAND.greifen(G, p, dt, flach, nah)  the right hand round something at p (frame of G): a handle, or flat on a cloth
//   nah (greifen; tragen: in its measures) only what an arm really reaches is held; the hands come from below for it and go there again
//   GGFHAND.beide(G, R, L, dt)             both hands (L: null for one only), each { p, art }: 'flach' on something, 'stab' round an upright grip, 'rund' round a thick tool
//   GGFHAND.tippen(G, t, dt)                the right hand at the keyboard under the screen          .aus()    .S (tests)
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FTEILE } from '../fert/fert_mod_fraese_teile.js';
import { FSTOFF } from '../fert/fert_stoff.js';
export const GGFHAND = (() => {
  const { min, max, abs, sin, PI, sign } = Math,
    v3 = () => new THREE.Vector3(),
    glatt = t => {
      t = max(0, min(1, t));
      return t * t * (3 - 2 * t);
    };
  const S = { an: false, was: '', wer: '', da: 0 },
    HR = { p: v3(), z: v3(), y: v3(), pose: 'cradle' },
    HL = { p: v3(), z: v3(), y: v3(), pose: 'cradle' },
    _q = new THREE.Quaternion(),
    re = v3(), // to the right of the one who looks, level
    zu = v3(), // towards him
    _a = v3(),
    _b = v3();
  const HD = () => window.GGERNTEHAND;
  function blick() {
    re.set(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize();
    zu.set(0, 0, 1).applyQuaternion(cam.quaternion).setY(0).normalize();
  }
  const zeig = (T, dt, was) => {
    const da = !!HD() && HD().zeig(T, dt);
    S.an = da || S.an;
    S.was = da ? was : '';
    return da;
  };
  // from the shoulder, a hand's breadth beside and below the eye, an arm reaches about two thirds of a metre
  const AUF = 0.85, // (over a table one bends the neck, not the back)
    _r = new THREE.Quaternion(),
    LETZT = { R: v3(), L: v3() };
  const reicht = (h, sd) =>
    _a
      .set(0.19 * sd, -0.21, 0.03)
      .applyQuaternion(HD() ? HD().rumpf(AUF, _r) : cam.quaternion)
      .add(cam.position)
      .distanceTo(h.p) < (S.da ? 0.72 : 0.67);
  function nahe(T, dt, was) {
    if (S.wer !== was) S.da = 0;
    S.wer = was;
    T.auf = AUF;
    const ok = (!T.R || reicht(T.R, 1)) && (!T.L || reicht(T.L, -1));
    S.da = max(0, min(1, S.da + (ok ? 4 : -4) * dt));
    if (!S.da) return (aus(), false);
    const f = 1 - glatt(S.da);
    for (const k of ['R', 'L']) {
      const h = T[k];
      if (!h) continue;
      if (ok) LETZT[k].copy(h.p);
      else h.p.copy(LETZT[k]);
      h.p.addScaledVector(zu, 0.24 * f);
      h.p.y -= 0.32 * f;
    }
    return zeig(T, dt, was);
  }
  function tragen(o, { l, b, m, u, nah }, dt) {
    blick();
    // before it is lifted and after it is laid down the hands come and go from the side
    const weg = (nah ? 0 : 0.16 * (1 - glatt((u - 0.03) / 0.05))) + 0.16 * glatt((u - 0.93) / 0.05);
    o.getWorldQuaternion(_q);
    // the board as it lies before the eyes: its long and its short direction. One holds it at its left and right edge, nearer to oneself than its middle
    const a1 = _a.set(1, 0, 0).applyQuaternion(_q),
      a2 = _b.set(0, 0, 1).applyQuaternion(_q),
      d1 = a1.dot(re),
      d2 = a2.dot(re),
      flach = Math.sqrt(max(0, 1 - a1.y * a1.y - a2.y * a2.y)),
      vor = 0.42 * (l * abs(a1.dot(zu)) + b * abs(a2.dot(zu))),
      c1 = vor * a1.dot(zu),
      c2 = vor * a2.dot(zu),
      rand = sd =>
        min(
          abs(d1) > 0.08 ? (l * sd * sign(d1) - c1) / (sd * d1) : 9,
          abs(d2) > 0.08 ? (b * sd * sign(d2) - c2) / (sd * d2) : 9
        );
    for (const [h, sd] of [
      [HR, 1],
      [HL, -1],
    ]) {
      const w = min(0.4, rand(sd)) * sd;
      h.pose = 'cradle';
      o.getWorldPosition(h.p);
      h.p.addScaledVector(a1, c1 + w * d1).addScaledVector(a2, c2 + w * d2);
      h.p.addScaledVector(re, sd * (0.004 + weg));
      // under its lower edge, whichever face looks down just now; where it lies flat the bent fingers need room below it
      h.p.y -= m * 0.6 + flach * (m * 0.4 + (nah ? 0.044 : 0.02));
      // the wrist: outside, behind and below; the index side looks forward
      h.z.copy(re).multiplyScalar(sd * 0.62);
      h.z.y -= 0.34;
      h.z.addScaledVector(zu, 0.72).normalize();
      h.y.copy(zu).multiplyScalar(-1);
      h.y.y += 0.25;
      h.y.normalize();
    }
    return (nah ? nahe : zeig)({ R: HR, L: HL }, dt, 'tragen');
  }
  // ---- the key: a rod with a cross handle ----
  let KEY = null;
  function schluessel() {
    if (KEY) return KEY;
    const N = FNETZ.neu();
    N.teil('key').stoff('metall');
    N.zyl('z', [0, 0, 0], 0.0028, -0.004, 0.078, '#c9cdcf', { seg: 6 });
    N.stoff('matt');
    N.zyl('x', [0, 0, 0.083], 0.0085, -0.042, 0.042, '#25292c', { seg: 14, f: 0.002 });
    KEY = FSTOFF.gruppe(N.fertig(), 'key');
    KEY.name = 'fert:schluessel';
    return KEY;
  }
  function drehen(G, p, t, dt) {
    blick();
    const K = schluessel(),
      // the hand comes with it from the side one stands on, puts it down into the cam, goes round in three strokes, takes it away again
      fern = 1 - glatt(t / 0.1) + glatt((t - 0.92) / 0.08),
      hoch = 0.075 * (1 - glatt((t - 0.04) / 0.14) + glatt((t - 0.86) / 0.12)),
      w = t > 0.2 && t < 0.86 ? 0.62 * sin(((t - 0.2) / 0.66) * 3 * 2 * PI) : 0;
    if (K.parent !== G) G.add(K);
    K.visible = true;
    K.position.set(p[0], p[2] + hoch + 0.06 * fern, -p[1]);
    _b.copy(zu)
      .multiplyScalar(0.34 * fern)
      .addScaledVector(re, 0.12 * fern);
    K.position.add(_b.applyQuaternion(G.getWorldQuaternion(_q).invert()));
    // the handle lies across before one's eyes, a little turned
    _a.copy(re).transformDirection(G.matrixWorld.clone().invert());
    K.rotation.y = Math.atan2(-_a.z, _a.x) + w;
    K.updateWorldMatrix(true, false);
    HR.pose = 'grip';
    HR.p.set(0, 0.083, 0).applyMatrix4(K.matrixWorld);
    // the fist lies on the handle from above, the wrist behind and higher, the index side to the left
    HR.y.set(-1, 0, 0).transformDirection(K.matrixWorld);
    HR.z.copy(zu).multiplyScalar(0.8);
    HR.z.y += 0.6;
    HR.z.applyAxisAngle(_b.set(0, 1, 0), w * 0.45).normalize();
    return zeig({ R: HR }, dt, 'drehen');
  }
  function greifen(G, p, dt, flach, nah) {
    blick();
    if (KEY) KEY.visible = false;
    HR.p.copy(p);
    G.localToWorld(HR.p);
    HR.pose = flach ? 'offen' : 'grip';
    HR.z.copy(zu).multiplyScalar(0.86);
    HR.z.y += flach ? 0.3 : 0.55;
    HR.z.addScaledVector(re, 0.16).normalize();
    HR.y.copy(re).multiplyScalar(-1);
    if (flach) HR.y.y += 0.15;
    return (nah ? nahe : zeig)({ R: HR }, dt, 'greifen');
  }
  // each hand in its own way, both only where an arm reaches
  function beide(G, R, L, dt) {
    blick();
    if (KEY) KEY.visible = false;
    for (const [h, q, sd] of [
      [HR, R, 1],
      [HL, L, -1],
    ]) {
      if (!q) continue;
      G.localToWorld(h.p.copy(q.p));
      if (q.art === 'flach') {
        h.pose = 'offen';
        h.z
          .copy(zu)
          .multiplyScalar(0.86)
          .addScaledVector(re, 0.16 * sd);
        h.z.y += 0.3;
        h.y.copy(re).multiplyScalar(-sd);
        h.y.y += 0.15;
      } else {
        // the index side up; round a thick tool the palm comes from behind and from its own side
        const dick = q.art === 'rund';
        h.pose = dick ? 'cradle' : 'grip';
        h.z
          .copy(zu)
          .multiplyScalar(0.86)
          .addScaledVector(re, (dick ? 0.6 : 0.25) * sd);
        h.z.y -= 0.12;
        if (dick) h.p.addScaledVector(h.z, 0.036);
        h.y.set(0, 1, 0);
      }
      h.z.normalize();
      h.y.normalize();
    }
    return nahe(L ? { R: HR, L: HL } : { R: HR }, dt, 'beide');
  }
  // over the keys: a tap for every figure
  function tippen(G, t, dt) {
    blick();
    if (KEY) KEY.visible = false;
    const q = FTEILE.SCHIRM,
      an = glatt(t / 0.08) - glatt((t - 0.92) / 0.08),
      tipp = t < 0.82 ? max(0, sin(t * 62)) : t < 0.92 ? glatt((t - 0.84) / 0.05) * 1.3 : 0;
    // a finger's breadth over the tray, the hand nearer to oneself than the keys
    HR.p.set(q.p[0] + q.n[0] * 0.05, 0.985 + 0.12 * (1 - an) - 0.012 * tipp, -(q.p[1] + q.n[1] * 0.05));
    G.localToWorld(HR.p);
    HR.p.addScaledVector(re, 0.03 + 0.05 * sin(t * 23) + 0.12 * (1 - an)).addScaledVector(zu, 0.05);
    HR.pose = 'offen';
    HR.z.copy(zu).multiplyScalar(0.95);
    HR.z.y += 0.22;
    HR.z.normalize();
    HR.y.copy(re).multiplyScalar(-1);
    HR.y.y += 0.2;
    return zeig({ R: HR }, dt, 'tippen');
  }
  function aus() {
    if (KEY) KEY.visible = false;
    S.da = 0;
    if (!S.an) return;
    S.an = false;
    S.was = '';
    if (HD()) HD().aus();
  }
  // (the rig is thrown away: the key stays for the next one)
  const loese = () => KEY && KEY.removeFromParent();
  return { S, tragen, drehen, greifen, beide, tippen, aus, loese };
})();
window.GGFHAND = GGFHAND;
