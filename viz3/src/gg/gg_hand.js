// ===================== echt-bauen: the people who build – they stand, walk, carry, kneel, climb, and their hands work (GGHAND) =====================
// Falko, 22.12.2026: „… zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück … umsetzen.“
// Everything in site coordinates: x east, y north, z up (metres, absolute), directions in compass degrees (0 north, 90 east), times in seconds.
//
//   GGHAND.umgebung({ scene, lade, boden, dirty, mat, cam })   once: where the figures live, how files load, the ground, materials, camera
//       lade(art, name) → Promise: ('figur', 'player_m') → { scene } · ('clips', 'pclips_m') → JSON · ('modell', 'rusted_spade_01') → Object3D
//       boden(x, y) → z · dirty() → draw again · mat({ color, roughness, metalness }) → material (app: core/assets.js plain) · cam: camera | null
//   F = GGHAND.figur('falko' | 'christoph' | 'sarah' | 'ronald')   loads on first call; F.da() → true when it can be seen
//   F.g                       the figure as a group in the scene; F.g.visible belongs to the caller; hidden or far away nothing is worked out
//   per picture, in this order:
//   F.stelle(x, y, z, az)     stands there at once (z: height of the feet)
//   F.geh([x, y, z, az?], dt) the place on its way now: steps from the way covered, looks where it goes; a jump over 1 m is like stelle
//   F.traegt(obj, { l, r, lokal? } | null)   the hands on a part that the caller moves; l, r: [x, y, z] in site coordinates (lokal: true → in the
//                             part's own frame, then once is enough); without points it takes hold at the edge by itself
//   F.griff(art, { an, n, teil, seite, dauer, boden }, t)   works at an = [x, y, z], n = [nx, ny] from there to the person; t: seconds since it began
//       seite: 'oben' | 'vorn' | 'unten' – from where the tool works (else: from above below chest height, from the front above it)
//       → { treffer: how many blows so far, tief: 0…1 how far the tool is in, rel: [dx, dy, dz] a part being set is still away from its place }
//   F.ruhe([x, y, z]?)        stands and looks there
//   F.takt(dt)                works out the picture
//   GGHAND.schlaege(art) → { takt: seconds of one round, bei: [seconds of the blows in a round] }  (sounds)
//   GGHAND.abstand(art, h) → metres from `an` at which the figure stands best (h: height of `an` over the feet)
//   F.mess → { hand: metres hand–grip, spitze: metres tool–place, gelenk: degrees of the wrist } of the last picture (tests, workbench)
import * as THREE from 'three';
import { GGRIG } from './gg_hand_rig.js';
export const GGHAND = (() => {
  const { clamp, glatt } = GGRIG;
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const D2R = Math.PI / 180;
  const PERSON = {
    falko: { name: 'Falko', figur: 'player_m', clips: 'pclips_m', h: 1.8 },
    christoph: { name: 'Christoph', figur: 'player_christoph', clips: 'pclips_m', h: 1.78 },
    sarah: { name: 'Sarah', figur: 'player_sarah', clips: 'pclips_f', h: 1.68 },
    ronald: { name: 'Ronald', figur: 'ronald_rb', clips: 'pclips_m', h: 1.76 },
  };
  const WER = ['falko', 'christoph', 'sarah', 'ronald']; // GRIFF.wer
  let U = null;
  const FIG = {};
  function umgebung(u) {
    U = Object.assign({ boden: () => 0, dirty: () => {}, mat: o => new THREE.MeshStandardMaterial(o), cam: null }, U || {}, u);
    return U;
  }
  function figur(id) {
    const key = typeof id === 'number' ? WER[id] : id;
    if (FIG[key]) return FIG[key];
    const P = PERSON[key];
    if (!P) return null;
    const F = (FIG[key] = neu(P));
    if (U && U.lade)
      Promise.all([U.lade('figur', P.figur), U.lade('clips', P.clips)])
        .then(([gl, set]) => {
          F.baue(gl.scene, set, { h: P.h });
          U.dirty();
        })
        .catch(e => {
          F.fehler = String((e && e.message) || e);
          console.warn('gg_hand', key, e);
        });
    return F;
  }
  function neu(P) {
    const g = new THREE.Group();
    g.name = 'bautrupp ' + P.name;
    if (U && U.scene) U.scene.add(g);
    const S = { x: 0, y: 0, z: 0, az: 0, weg: 0, w: 0, da: false, modus: 'ruhe', t: 0 };
    let R = null,
      A = null,
      B = null;
    const F = {
      g,
      name: P.name,
      mass: P,
      fehler: null,
      da: () => S.da,
      baue(model, set, o) {
        R = F.rig = GGRIG.baue(model, set, o);
        g.add(R.g);
        A = R.pose();
        B = R.pose();
        model.traverse(x => {
          if (x.isMesh) {
            x.castShadow = !!(U && U.schatten);
            x.frustumCulled = false;
          }
        });
        S.da = true;
      },
      stelle(x, y, z, az) {
        S.x = x;
        S.y = y;
        S.z = z;
        if (az != null) S.az = az;
      },
      takt(dt) {
        if (!R) return;
        S.t += dt;
        const idle = R.clip('idle');
        R.probe(idle, S.t, A);
        R.setze(A);
        R.schreibe();
        g.position.set(S.x, S.z, -S.y);
        g.rotation.y = -S.az * D2R;
      },
    };
    return F;
  }
  return { umgebung, figur, PERSON, WER };
})();
if (typeof window !== 'undefined') window.GGHAND = GGHAND;
