// ===================== tempo: the photos of materials come when something made of them is seen (BILDER) =====================
// The program makes the materials of everything one can build when it starts, and every one of them used to ask for its three photos at once – a hundred files, for cushions and
// saunas nobody has placed. In a garden with SITE.tempo they wait (core/assets.js VORRAT): the colours of what stands in the garden come before the first picture, its relief and shine
// while the shader programs are made – and those of all the rest not at all, until something made of them comes into the garden (31.12.2026: they followed one after another, six of the
// thirty megabytes of a first visit, for nobody). Until its photo is there a surface has the photo's mean colour (FEIN.farbe).
//   BILDER.jetzt()    the photos of what the scene shows → Promise      BILDER.offen()   how many of them are not there yet (0 where nothing waits)
//   BILDER.fuer(x)    those of things that will be shown in a moment: a mesh, a group, a material or a list of them → Promise      BILDER.fehlt(x)   does one of them wait?
//   BILDER.ruhig(ms)  → Promise: what the scene shows and what was asked for is there, or ms have passed – before a picture is taken, before a whole garden is shown
import * as THREE from 'three';
import { LM, VORRAT, whenLoaded } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { NACHHER, TEMPO } from './an.js';
import { FEIN } from './fein.js';
import { HOCH } from './hoch.js';
export const BILDER = (() => {
  const EIGEN = new THREE.LoadingManager(), // (the big one counts the start)
    KOMMT = new Map(); // the source of a texture → Promise: its photo is on its way
  let acc = 0,
    himmel = false;
  const wartend = () => new Map([...VORRAT].map(r => [r.tex.source, r])); // (every copy of a texture has its source)
  function hole(r, manager = EIGEN) {
    const q = r.tex.source,
      p = r.hol(manager).then(() => KOMMT.delete(q));
    KOMMT.set(q, p);
    return p;
  }
  function gesucht(auchFein = true, x = null) {
    const L = new Set();
    if (!VORRAT.size) return L;
    const W = wartend();
    for (const t of HOCH.getragen(x)) {
      const r = W.get(t.source);
      if (r && (auchFein || !r.fein)) L.add(r);
    }
    return L;
  }
  const jetzt = (manager = EIGEN, auchFein = true) => Promise.all([...gesucht(auchFein)].map(r => hole(r, manager))),
    ruhig = (ms = 4000) =>
      Promise.race([Promise.all([jetzt(), ...KOMMT.values()]), new Promise(r => setTimeout(r, ms))]);
  function fuer(x) {
    for (const r of gesucht(true, x)) hole(r);
    return KOMMT.size ? Promise.all([...HOCH.getragen(x)].map(t => KOMMT.get(t.source))) : Promise.resolve();
  }
  const fehlt = x => !!gesucht(true, x).size || (!!KOMMT.size && [...HOCH.getragen(x)].some(t => KOMMT.has(t.source)));
  const api = { jetzt, gesucht, fuer, fehlt, ruhig, offen: () => gesucht().size + KOMMT.size };
  if (!TEMPO.an) return api;
  // (relief and shine do not ask before their time)
  FEIN.gefragt = t => {
    if (!NACHHER.los && FEIN.wartet(t)) return false;
    const r = wartend().get(t.source);
    if (r) hole(r);
    return true;
  };
  jetzt(LM, false); // the last module but the start itself: everything that stands from the beginning is in the scene
  whenLoaded(() => {
    jetzt();
    NACHHER.jetzt();
  });
  KERN.tick(dt => {
    if (!window.PAV_LOADED || (acc += dt) < 0.4) return;
    acc = 0;
    jetzt(); // (also what stands behind the camera: one turns round, and it is there)
    if (!himmel && !KOMMT.size && window.DN) {
      himmel = true;
      DN.update(true); // and last the sky of the next hours
    }
  }, 'grund/bilder');
  return api;
})();
window.BILDER = BILDER;
