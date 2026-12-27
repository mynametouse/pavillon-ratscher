// ---------------- workshop: LED battens with a motion sensor (on after dark while someone is in the shed) – today one LED floodlight ----------------
import * as THREE from 'three';
import { scene, V } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { BUILD } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { SFX } from '../game/play.js';
import { DN } from '../time/daynight.js';
import { SAW_PH } from './workshop.js';
export const WLAMP = (() => {
  const Bw = window.BUILD && BUILD.werkstatt,
    g = new THREE.Group();
  g.name = 'wlamp';
  if (Bw) {
    Bw.root.add(g);
    g.position.copy(V(-Bw.pivot[0], -Bw.pivot[1], 0));
  } else scene.add(g);
  const light = new THREE.PointLight(0xfff0dc, 0, 12, 1.5);
  light.position.copy(V(-1.5, -38.72, 2.3));
  g.add(light);
  const tube = new THREE.MeshStandardMaterial({
      color: 0xf2f2ee,
      emissive: 0xfff4e6,
      emissiveIntensity: 0,
      roughness: 0.35,
    }),
    housing = new THREE.MeshStandardMaterial({ color: 0xb9bdc0, metalness: 0.4, roughness: 0.45 });
  for (const x of [-4.44, -0.52, 1.44]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.05, 1.25), housing);
    h.position.copy(V(x, -38.72, 2.42));
    g.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 1.18), tube);
    t.position.copy(V(x, -38.72, 2.388));
    g.add(t);
  }
  const sensor = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.3 })
  );
  sensor.position.copy(V(-0.52, -36.95, 2.35));
  g.add(sensor);
  // the battens hang in the hall, which comes with phase 1 (garden/workshop.js); the light stays in the scene (dark) so no shader recompiles
  for (const o of g.children) if (o.isMesh) o.userData.ph = SAW_PH;
  // today (phase 0) a flat LED floodlight hangs from a rafter of the lean-to (photos IMG_7276/7280): the same light, moved there
  const flood = new THREE.Group();
  {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.05, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.5 })
    );
    flood.add(frame);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.16), tube);
    face.position.y = -0.028;
    flood.add(face);
    flood.position.copy(V(-3.1, -39.3, 2.08));
    flood.rotation.x = 0.35; // turned a little towards the front
    for (const o of flood.children) {
      o.userData.ph = 0;
      o.userData.phEnd = SAW_PH;
      o.castShadow = true;
    }
    g.add(flood);
  }
  const LP = [V(-3.1, -39.3, 1.95), V(-1.5, -38.72, 2.3)]; // the light's place per phase: today under the floodlight, from phase 1 in the hall
  let lph = -1;
  const S = { on: false, k: 0, away: 0, wach: false },
    wp = new THREE.Vector3();
  // v25-werkstatt: the lean-to taken down in a draft – the floodlight hangs in the workshop planned instead (o: { x, y, z, a } as the workshop was built,
  // werk/platz.js says where); without one (false) there is none; null: from its rafter, as today
  const FL = { p: flood.position.clone(), o: null };
  function haenge(o) {
    if (JSON.stringify(o) === JSON.stringify(FL.o)) return;
    FL.o = o;
    flood.position.copy(o ? V(o.x, o.y, o.z) : FL.p);
    flood.rotation.set(o ? 0 : 0.35, o ? o.a : 0, 0);
    lph = -1;
  }
  window.TICKS.push(dt => {
    const ph = (window.PHASE | 0) < SAW_PH ? 0 : 1;
    if (ph !== lph) {
      lph = ph;
      light.position.copy(ph === 0 && FL.o ? V(FL.o.x, FL.o.y, FL.o.z - 0.13) : LP[ph]);
      for (const o of flood.children) o.visible = ph === 0 && FL.o !== false;
      markDirty(true);
    }
    const dark =
      window.DN && DN.active
        ? DN.state && DN.state.sunEl < 4
        : window.MODE_NOW === 'dusk' || window.MODE_NOW === 'night';
    light.getWorldPosition(wp);
    const near =
      typeof P !== 'undefined' && P.mode === 'walk' && Math.hypot(P.x - wp.x, P.y + wp.z) < 6.6 && P.feet < 3;
    if (near || S.wach)
      S.away = 0; // (V53: wach – somebody looks at the workshop or a film plays in it: gg/gg_werk_licht.js)
    else S.away += dt;
    const want = dark && (near || S.wach || (S.on && S.away < 20)) && !(ph === 0 && FL.o === false);
    if (want !== S.on) {
      S.on = want;
      if (want && window.SFX && SFX.click) SFX.click();
    }
    const k = S.on ? 1 : 0;
    if (Math.abs(S.k - k) > 0.001) {
      S.k += Math.sign(k - S.k) * Math.min(Math.abs(k - S.k), dt * 5);
      light.intensity = 7.5 * S.k;
      tube.emissiveIntensity = 2.2 * S.k;
      markDirty();
    }
  });
  return { light, S, haenge };
})();
window.WLAMP = WLAMP;
