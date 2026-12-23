// ===================== v25-drinnen: the cat lies where the sun is (RAUMKATZE) =====================
// Every cat knows it: there is one warm place in a room, and it wanders. The bungalow's cat (garden/details_haus1_bungalow.js) sleeps on the bed; when the sun
// falls through a window or an open door onto a free piece of floor she lies there. One never sees her walk – she changes her place only while nobody looks,
// as cats do: one turns round and she lies there already.
// Looked at every two seconds; where the beam ends is known from the room's light (raum_rein.js strahlen). No new thing to draw but her.
//   RAUMKATZE.S { wo: 'bett' | 'sonne', p }        RAUMKATZE.schau(true)   at once, looked at or not (tests)
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { WOHNEN } from '../garden/details_haus1_bungalow.js';
import { RAUMREIN as RR } from './raum_rein.js';
import { RAUMLICHT } from './raumlicht.js';
export const RAUMKATZE = (() => {
  const S = { wo: 'bett', p: null, n: 0 };
  const RAD = 0.2, // the room she needs round her
    WEG = 0.55; // m either side of a house door's middle: there one walks
  // the place on the floor the sun warms best, in the room's own frame, or null. R: the room, w: the way to the sun, an: how open its groups are
  function platz(R, w, an) {
    for (const b of RR.strahlen(R, w, an)) {
      const e = b.c.map((v, k) => v - w[k] * b.l),
        zf = R.teile[0].box[4];
      if (e[2] > zf + 0.16) continue; // (it ends on a wall or a cupboard)
      // from the middle of the patch outwards: she lies where nothing stands
      for (const d of [0, 0.15, 0.3, 0.45, 0.6])
        for (let i = 0; i < (d ? 8 : 1); i++) {
          const x = e[0] + d * Math.cos((i * Math.PI) / 4),
            y = e[1] + d * Math.sin((i * Math.PI) / 4);
          if (d > Math.max(0.2, b.hu + 0.1)) continue;
          if (
            [0, 1, 2, 3].some(
              k =>
                RR.tiefe(R, x + (k < 2 ? (k ? RAD : -RAD) : 0), y + (k > 1 ? (k > 2 ? RAD : -RAD) : 0), zf + 0.1) < 0.02
            )
          )
            continue;
          if (
            R.moebel.some(m => m[4] < zf + 0.35 && x > m[0] - RAD && x < m[1] + RAD && y > m[2] - RAD && y < m[3] + RAD)
          )
            continue;
          if (R.oeff.some(o => o.g.startsWith('tuer') && Math.hypot(x - o.c[0], y - o.c[1]) < WEG)) continue;
          return [x, y, zf];
        }
    }
    return null;
  }
  const X = new THREE.Vector3(),
    B = new THREE.Vector3();
  // nobody looks there: far away, or well outside of what the eye sees
  function ungesehen(F, p) {
    X.set(F.cx + p[0] * F.c - p[1] * F.s, p[2] + (F.z || 0), -(F.cy + p[0] * F.s + p[1] * F.c)).sub(cam.position);
    const d = X.length();
    if (d > 11) return true;
    return X.dot(cam.getWorldDirection(B)) < d * 0.35 && d > 0.8;
  }
  let R0 = null;
  function schau(gleich) {
    const K = WOHNEN.KATZE,
      E = RAUMLICHT.ALL.get('bungalow');
    if (!K.g || !E || (E.da && !E.da())) return;
    const R = (E.sol && E.sol.R) || R0 || (R0 = E.raum()),
      so = RAUMLICHT.sonne(E),
      p = so.hell > 0.9 ? platz(R, so.w, so.an) : null,
      jetzt = S.p || K.bett.p,
      ziel = p || K.bett.p;
    // (the patch creeps on all day: she gets up when half of her lies in the shade)
    if (Math.hypot(ziel[0] - jetzt[0], ziel[1] - jetzt[1]) < 0.3) return;
    const F = E.rahmen();
    if (!gleich && !(ungesehen(F, jetzt) && ungesehen(F, ziel))) return;
    S.p = p;
    S.wo = p ? 'sonne' : 'bett';
    S.n++;
    // (on the rug or the boards; turned another way each time)
    if (p) K.lege([p[0], p[1], p[2] + 0.012], (S.n * 137) % 360);
    else K.lege(K.bett.p, K.bett.dreh);
    markDirty();
  }
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 2) return;
    acc = 0;
    schau();
  }, 'drinnen/katze');
  return { S, platz, schau };
})();
window.RAUMKATZE = RAUMKATZE;
