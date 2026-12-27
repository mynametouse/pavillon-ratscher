// ===================== planer: the photos of materials come when something made of them is seen (BILDER) =====================
// The program makes the materials of everything one can build when it starts, and every one of them used to ask for its three photos at once – a hundred files, for cushions and
// saunas nobody has placed. Now they wait (core/assets.js VORRAT, by planer/naht.py): what stands in the garden comes before the first picture, what is placed in the next
// seconds comes first of all, and the rest one after another when the garden is there.
//   BILDER.jetzt()    the photos of what the scene shows → Promise      BILDER.offen()   how many still wait
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { LM, VORRAT, whenLoaded } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
export const BILDER = (() => {
  const EIGEN = new THREE.LoadingManager(), // (the big one counts the start)
    KARTEN = ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap', 'alphaMap', 'bumpMap'],
    ZUGLEICH = 4;
  let laeuft = 0,
    acc = 0,
    himmel = false;
  function gesucht() {
    const L = new Set();
    if (!VORRAT.size) return L;
    const von = new Map([...VORRAT].map(r => [r.tex.source, r])); // (every copy of a texture has its source)
    scene.traverseVisible(o => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        for (const k of KARTEN) {
          const r = m && m[k] && von.get(m[k].source);
          if (r) L.add(r);
        }
    });
    return L;
  }
  const jetzt = (manager = EIGEN) => Promise.all([...gesucht()].map(r => r.hol(manager)));
  jetzt(LM); // the last module but the start itself: everything that stands from the beginning is in the scene
  whenLoaded(() => jetzt());
  KERN.tick(dt => {
    if (!window.PAV_LOADED || (acc += dt) < 0.4) return;
    acc = 0;
    if (!himmel && !VORRAT.size && window.DN) {
      himmel = true;
      DN.update(true); // and last the sky of the next hours
    }
    jetzt();
    for (const r of [...VORRAT].slice(0, ZUGLEICH - laeuft)) {
      laeuft++;
      r.hol(EIGEN).then(() => laeuft--);
    }
  }, 'grund/bilder');
  return { jetzt, gesucht, offen: () => VORRAT.size };
})();
window.BILDER = BILDER;
