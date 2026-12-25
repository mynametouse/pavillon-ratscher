// ===================== garten-jahr: the garden's things through the year – reeds at the pond, plants in pots (DINGEJAHR) =====================
// Falko, 15.12.2026: „Sieht nicht echt genug aus“. With the trees bare and the lawn olive, a few things of the garden still said June
// in January. Two of them follow the game's date here, set whenever LAUBJAHR applies a day (once a game day, and when the date jumps –
// nothing per frame, no shader program, nothing shared):
//   reeds and bulrushes   the planned ponds' and brooks' reeds (gbau/gb_3d.js materials w_halm, w_kolben – the garden mode's own,
//                         used by nothing else): green from late May to mid-September, turning to straw through October, standing
//                         pale through the winter and on 15 April, the bulrushes' heads a little paler (LAUBREIN.schilf)
//   plants in pots        the two potted plants on the pavilion's roof terrace (pavilion/interior.js placeGLB plant_a, plant_b at the
//                         terrace's height) are tender: outside from the Ice Saints to the first frosts (LAUBREIN.kuebel), inside the
//                         rest of the year – their leaves leave the terrace (the meshes' own visibility, the clay pots stay). The
//                         same models inside the pavilion and the bungalow stay green.
// `?nolaubjahr` leaves everything as built.
//   DINGEJAHR.jetzt()   { doy, schilf: 0 green … 1 straw, halm: the reeds' colour (hex), kuebel: { n: leaf meshes on the terrace,
//                         draussen } } (tests)
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { LAUBREIN } from './laub_jahr_rein.js';
import { LAUBJAHR } from './laub_jahr.js';
export const DINGEJAHR = (() => {
  const STROH = { w_halm: 0xb3a283, w_kolben: 0x6b5a4a },
    TERRASSE = 5.0, // m: the roof terrace (5.95 m); the plants inside stand on the floors below
    S = { doy: null, schilf: 0, halm: null, kuebel: { n: 0, draussen: true }, geranien: { n: 0, draussen: true } },
    BASIS = new Map(), // a material → its colour as built
    ZIEL = new THREE.Color(),
    BOX = new THREE.Box3();
  let KUEBEL = [];
  let GERANIE = [];
  function schilf(d) {
    const G = window.GB3D;
    if (!G || !G.mat) return false;
    const k = LAUBREIN.schilf(d);
    let neu = false;
    for (const key of Object.keys(STROH)) {
      let m = null;
      try {
        m = G.mat(key, {});
      } catch (e) {
        m = null;
      }
      if (!m || !m.color) continue;
      if (!BASIS.has(m)) BASIS.set(m, m.color.clone());
      ZIEL.copy(BASIS.get(m)).lerp(new THREE.Color(STROH[key]), key === 'w_kolben' ? k * 0.6 : k);
      if (!ZIEL.equals(m.color)) {
        m.color.copy(ZIEL);
        neu = true;
      }
      if (key === 'w_halm') S.halm = m.color.getHexString();
    }
    S.schilf = Math.round(k * 1000) / 1000;
    return neu;
  }
  // the leaves of the potted plants on the roof terrace (looked for again while none is found: the models load after the garden)
  function kuebelSuchen() {
    const L = [];
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material,
        nm = [o.name, m && m.name, m && m.map && m.map.name].join(' ');
      if (!/potted_plant/i.test(nm) || !/lea(f|ves)/i.test(nm)) return;
      BOX.setFromObject(o);
      if (BOX.min.y > TERRASSE) L.push(o);
    });
    return L;
  }
  // the geraniums of the bungalow's window boxes (looked for again while none is found: the bungalow is planned in)
  function geranieSuchen() {
    const L = [];
    scene.traverse(o => {
      if (o.userData && o.userData.geranie === 'kasten') L.push(o);
    });
    return L;
  }
  function kuebel(d) {
    if (!KUEBEL.length) KUEBEL = kuebelSuchen();
    const raus = LAUBREIN.kuebel(d);
    let neu = false;
    for (const o of KUEBEL)
      if (o.visible !== raus) {
        o.visible = raus;
        neu = true;
      }
    S.kuebel = { n: KUEBEL.length, draussen: raus };
    return neu;
  }
  function geranien(d) {
    if (!GERANIE.length) GERANIE = geranieSuchen();
    const raus = LAUBREIN.kuebel(d);
    let neu = false;
    for (const o of GERANIE)
      if (o.visible !== raus) {
        o.visible = raus;
        neu = true;
      }
    S.geranien = { n: GERANIE.length, draussen: raus };
    return neu;
  }
  function setze(d) {
    S.doy = d;
    const a = schilf(d),
      b = kuebel(d),
      c = geranien(d);
    // (the leaves in pots and the geraniums cast shadows)
    if (b || c) markDirty(true);
    return a || b || c;
  }
  LAUBJAHR.folge(setze);
  return { jetzt: () => JSON.parse(JSON.stringify(S)) };
})();
window.DINGEJAHR = DINGEJAHR;
