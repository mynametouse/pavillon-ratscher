// ===================== natur-gaeste 3b: the guests' faces (GGGAGESICHT) =====================
// The figures of the village (Microsoft Rocketbox, MIT) bring a whole face with them – lids, brows, cheeks, lips, a jaw, eyes –, and nobody had moved it yet. Here they smile, blink,
// speak, sing, laugh, chew, doze with closed eyes and look about (what: gbau/gb_gaeste_miene.js). The bones sit on the skin and are moved by millimetres; the directions come from
// the face itself – from eye to eye, from the mouth up to the eyes, out where the nose is –, because the bones' own axes differ from figure to figure.
//   GGGAGESICHT.neu(model) → face or null      face.zeige(W, dt, sv, eye −1 … 1)   W as GBGAMIENE.wunsch gives it, sv: the turns to be taken back before the next clip
//   face.ruhe()   back to how the file has it (somebody far away)      face.stand() → { froh, auf, ruht }
import * as THREE from 'three';
export const GGGAGESICHT = (() => {
  const _q = new THREE.Quaternion();
  const BRAUCHT = ['REye', 'LEye', 'RMouthCorner', 'LMouthCorner', 'MNose', 'MJaw', 'REyeBlinkTop', 'LEyeBlinkTop', 'REyeBlinkBottom', 'LEyeBlinkBottom']; // prettier-ignore
  function neu(model) {
    const B = {};
    model.traverse(b => {
      const m = b.isBone && /^Bip01_([LRM][A-Z][A-Za-z]+)$/.exec(b.name);
      if (m) B[m[1]] = b;
    });
    if (BRAUCHT.some(n => !B[n]) || B.REye.parent !== B.MJaw.parent) return null;
    const p = n => B[n].position,
      quer = new THREE.Vector3().subVectors(p('REye'), p('LEye')).normalize(),
      augen = new THREE.Vector3().addVectors(p('REye'), p('LEye')).multiplyScalar(0.5),
      mund = new THREE.Vector3().addVectors(p('RMouthCorner'), p('LMouthCorner')).multiplyScalar(0.5),
      hoch = new THREE.Vector3().subVectors(augen, mund);
    // (the figures' units are centimetres; whatever they are, the eyes are 6.3 of them apart)
    const cm = p('REye').distanceTo(p('LEye')) / 6.3;
    hoch.addScaledVector(quer, -hoch.dot(quer)).normalize();
    const vor = new THREE.Vector3().crossVectors(quer, hoch).normalize();
    let sinn = 1;
    if (vor.dot(new THREE.Vector3().subVectors(p('MNose'), augen)) < 0) {
      vor.negate();
      sinn = -1;
    }
    const R = {};
    for (const n in B) R[n] = B[n].position.clone();
    const spalt = R.REyeBlinkTop.distanceTo(R.REyeBlinkBottom) / cm; // between the lids
    // sideways (away from the middle), up, out – in centimetres
    const setz = (n, m, a, b, c) => {
      const o = B[n];
      if (o) o.position.copy(R[n]).addScaledVector(quer, m * a * cm).addScaledVector(hoch, b * cm).addScaledVector(vor, c * cm); // prettier-ignore
    };
    const dreh = (sv, b, achse, w) => {
      if (!sv.has(b)) sv.set(b, b.quaternion.clone());
      b.quaternion.premultiply(_q.setFromAxisAngle(achse, w));
    };
    let froh = 0,
      auf = 0,
      braue = 0,
      auge = 0,
      ruht = true;
    return {
      zeige(W, dt, sv, seh = 0) {
        ruht = false;
        froh += (W.froh - froh) * Math.min(1, dt * 5);
        auf += (W.auf - auf) * Math.min(1, dt * 22);
        braue += (W.braue - braue) * Math.min(1, dt * 7);
        auge += (seh - auge) * Math.min(1, dt * 26);
        const s = Math.max(0, froh),
          t = Math.max(0, -froh),
          z = W.zu;
        for (const [k, m] of [
          ['R', 1],
          ['L', -1],
        ]) {
          setz(k + 'MouthCorner', m, 0.8 * s - 0.35 * t, 0.75 * s - 0.28 * t, -0.5 * s + 0.12 * t);
          setz(k + 'Upperlip', m, 0.25 * s, 0.25 * s, -0.08 * s);
          setz(k + 'Cheek', m, 0.2 * s, 0.6 * s, 0.24 * s);
          setz(k + 'Caninus', m, 0.35 * s, 0.3 * s, 0.08 * s);
          setz(k + 'Masseter', m, 0.15 * s, 0.15 * s, 0);
          setz(k + 'EyeBlinkTop', m, 0, -spalt * 0.62 * z, 0.05 * z);
          setz(k + 'EyeBlinkBottom', m, 0, 0.2 * s + 0.18 * z, 0);
          setz(k + 'OuterEyebrow', m, 0, 0.45 * braue + 0.05 * s - 0.05 * t, 0);
          setz(k + 'InnerEyebrow', m, -0.08 * t, 0.5 * braue + 0.22 * t, 0);
        }
        setz('MMiddleEyebrow', 0, 0, 0.45 * braue + 0.1 * t, 0);
        setz('MUpperLip', 0, 0, 0.22 * s, -0.05 * s);
        if (auf > 0.004) dreh(sv, B.MJaw, quer, sinn * 0.28 * auf);
        if (Math.abs(auge) > 0.02) {
          dreh(sv, B.REye, hoch, auge * 0.15);
          dreh(sv, B.LEye, hoch, auge * 0.15);
        }
      },
      stand: () => ({ froh, auf, ruht }),
      ruhe() {
        if (ruht) return;
        ruht = true;
        for (const n in R) B[n].position.copy(R[n]);
        froh = auf = braue = auge = 0;
      },
    };
  }
  return { neu };
})();
if (typeof window !== 'undefined') window.GGGAGESICHT = GGGAGESICHT;
