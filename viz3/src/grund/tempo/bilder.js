// ===================== tempo: the photos of materials come when something made of them is seen (BILDER) =====================
// The program makes the materials of everything one can build when it starts, and every one of them used to ask for its three photos at once – a hundred files, for cushions and
// saunas nobody has placed. In a garden with SITE.tempo they wait (core/assets.js VORRAT): the colours of what stands in the garden come before the first picture, its relief and shine
// while the shader programs are made, what is placed in the next seconds comes first of all, and the rest one after another when the garden is there.
//   BILDER.jetzt()    the photos of what the scene shows → Promise      BILDER.offen()   how many still wait (0 where nothing waits)
import * as THREE from 'three';
import { LM, VORRAT, whenLoaded } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { NACHHER, TEMPO } from './an.js';
import { HOCH } from './hoch.js';
export const BILDER = (() => {
  const EIGEN = new THREE.LoadingManager(), // (the big one counts the start)
    ZUGLEICH = 4;
  let laeuft = 0,
    acc = 0,
    himmel = false;
  function gesucht(auchFein = true) {
    const L = new Set();
    if (!VORRAT.size) return L;
    const von = new Map([...VORRAT].map(r => [r.tex.source, r])); // (every copy of a texture has its source)
    for (const t of HOCH.getragen()) {
      const r = von.get(t.source);
      if (r && (auchFein || !r.fein)) L.add(r);
    }
    return L;
  }
  const jetzt = (manager = EIGEN, auchFein = true) => Promise.all([...gesucht(auchFein)].map(r => r.hol(manager)));
  const api = { jetzt, gesucht, offen: () => VORRAT.size };
  if (!TEMPO.an) return api;
  jetzt(LM, false); // the last module but the start itself: everything that stands from the beginning is in the scene
  whenLoaded(() => {
    jetzt();
    NACHHER.jetzt();
  });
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
  return api;
})();
window.BILDER = BILDER;
