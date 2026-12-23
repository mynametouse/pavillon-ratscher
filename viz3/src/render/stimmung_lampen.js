// ===================== natur-stimmung: the lamps of the houses come on at dusk (STIMLAMPEN) =====================
// When the light goes (time/abend.js), the lamps in the bungalow, the wooden house and the caravan, the porch lamp, the strings of lights at the porch and in the
// greenhouse and the lanterns at porch and washhouse come on by themselves while one is in the garden mode (their switches as before, garden/garten_in.js – one shared point light, no new one). By day, and when the mode ends,
// the lamps lit here go out again; one that somebody switched by hand is left alone – until the switch for all lights is used.
// Who paints what (agreed in the night of 23.12.2026): the light in the windows of the houses of today is garden/details_haus1_licht.js and
// details_haus2.js, lamps, fires and strings of lights in the garden gg/gg_dinge_abend.js. What nobody else does is done here: the panes of the
// planned houses that are not furnished glow warm (the panes' own shapes once more, in a plain warm colour) – somebody is at home in the draft.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGFEUER } from '../gg/gg_feuer.js';
import { GGINNENFENSTER } from '../gg/gg_innen_fenster.js'; // natur-innen
import { P } from '../game/walkable.js';
import { ABEND } from '../time/abend.js'; // v26
export const STIMLAMPEN = (() => {
  const LAMPEN = [
      'bungalow',
      'holzhaus',
      'wohnwagen',
      'aussen',
      'lichterkette',
      'sturmlaterne',
      'gewaechshaus',
      'waschlaterne',
    ],
    // lit by hand only, but the switch for all lights puts them out too
    KLEIN = ['leselampe', 'nachttisch', 'kerzen'];
  const S = { an: false, k: 0, meine: new Set(), acc: 0, mal: 0 };
  const PANES = []; // the glowing twins, each a child of its pane
  let GM = null,
    neu = true;
  function stoff() {
    if (GM) return GM;
    // (one white pixel as its picture: the same kind of material as the soft clouds of gg/gg_feuer.js – no program of its own)
    const w = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    w.needsUpdate = true;
    return (GM = new THREE.MeshBasicMaterial({
      map: w,
      color: 0xffb35c,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
  }
  // the panes of the planned houses one can be in (a glass house keeps its night: no lamp hangs in it)
  function sammle() {
    for (const m of PANES) if (m.parent) m.parent.remove(m);
    PANES.length = 0;
    const glas = [];
    for (const l of GB3D.LIVE.values()) {
      if (!l.B || !l.B.innen || !l.B.innen.raum || (l.B.facts && l.B.facts.glas)) continue;
      // (a furnished one shines by the lamps that burn in it, one with lamps of its own by those: natur-innen, natur-haeuser)
      if (GGINNENFENSTER.eigen(l) || GGINNENFENSTER.nimmt(l)) continue;
      l.group.traverse(o => {
        if (o.isMesh && o.material === MAT.glass && o.geometry.attributes.position) glas.push(o);
      });
    }
    for (const o of glas) {
      const m = new THREE.Mesh(o.geometry, stoff());
      m.name = 'stimmung-fenster';
      m.renderOrder = 3;
      m.castShadow = m.receiveShadow = false;
      m.userData.noMerge = true;
      m.raycast = () => {};
      o.add(m);
      PANES.push(m);
    }
  }
  function schalte(an) {
    S.an = an;
    if (an) {
      neu = true;
      for (const key of LAMPEN)
        if (GARTEN.lamps.some(l => l.key === key && !(l.b && l.b.weg)) && !GARTEN.isOn(key)) {
          GARTEN.set(key, true, true);
          S.meine.add(key);
        }
    } else {
      for (const k of S.meine) if (GARTEN.isOn(k)) GARTEN.set(k, false, true);
      S.meine.clear();
      S.k = 0;
      for (const m of PANES) m.visible = false;
    }
    markDirty();
  }
  for (const e of ['gbau:geaendert', 'phase']) KERN.on(e, () => (neu = true));
  function takt(dt) {
    if ((S.acc += dt) < 0.3) return;
    S.acc = 0;
    const garten = !!(window.GG && window.GG.on) && P.mode !== 'top',
      k = ABEND.dunkel,
      an = garten && ABEND.drin,
      alle = garten && S.mal !== ABEND.mal; // the switch for all lights was used: it goes for every lamp, also for one lit by hand
    S.mal = ABEND.mal;
    if (alle && !an) for (const key of [...LAMPEN, ...KLEIN]) if (GARTEN.isOn(key)) S.meine.add(key);
    if (an !== S.an || alle) schalte(an);
    if (!an) return;
    if (neu) {
      neu = false;
      sammle();
      markDirty();
    }
    S.k = k;
    const op = Math.round(95 * Math.sqrt(k)) / 100; // (they swell with the dusk)
    if (GM && GM.opacity !== op) {
      GM.opacity = op;
      markDirty();
    }
  }
  // the mood „Lampenabend“ lights the fires that are there (planned fire places, bowls) and puts out again what it lit
  const MEINE = [];
  KERN.on('stimmung', e => {
    if (e && e.mood === 'lampen') {
      for (const [key, q] of GGFEUER.Q)
        if (q.art === 'feuer' && !q.brennt) {
          q.holz = 1;
          if (GGFEUER.anzuenden(key)) MEINE.push(q);
        }
    } else while (MEINE.length) MEINE.pop().rest = 0.01;
  });
  KERN.tick(takt, 'render/stimmung_lampen');
  return {
    S,
    PANES,
    state: () => ({ an: S.an, k: S.k, meine: [...S.meine], scheiben: PANES.length, feuer: MEINE.length }),
  };
})();
window.STIMLAMPEN = STIMLAMPEN;
