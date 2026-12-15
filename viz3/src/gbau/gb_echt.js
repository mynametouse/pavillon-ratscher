// ===================== garten-echt 2: planned things sit on the ground – their soft shade, drawn (GBECHT) =====================
// Falko, 15.12.2026 (laptop, graphics tier „mittel“ / „schnell“): „Sieht nicht echt genug aus“. gbau/gb_echt_rein.js works out where
// the ground under and round a thing sees less of the sky; here that shade is drawn: one small flat mesh per planned thing, a child
// of the thing's group (it moves, hides and goes with it – gbau/gb_3d.js calls sitz() when it builds a thing and weg() when it drops
// one, two marked lines). The material is a copy of the figures' soft ground shadow (npc/npc.js: the same shader text, so the same
// program – no new one; without figures in the scene there is no shade). Nothing is loaded, nothing runs before a thing is planned,
// no tick: how dark the shade is follows the sun when a frame is drawn anyway (deep under a grey sky, lighter in sunshine, where
// the cast shadows do the work). ?noecht leaves it out; GBECHT.schalte(false) takes it away and brings it back (tests, pictures).
import * as THREE from 'three';
import { QS } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { BLOBS } from '../npc/npc.js';
import { GBECHTREIN } from './gb_echt_rein.js';
export const GBECHT = (() => {
  // S: an – drawn at all; n, tris – meshes and triangles standing; ms – the last one's arithmetic; builds; s – the strength now
  const S = { an: !QS.has('noecht'), n: 0, tris: 0, ms: 0, builds: 0, s: 0, prog: true };
  // a layer's darkest: under a grey sky (all light comes from the sky) and in full sun (a share of the light only)
  const TIEF = GBECHTREIN.TIEF,
    SONNE = 0.46,
    A0 = 0.62 * 0.875; // the blob shader's own factor in its middle (npc/npc.js BLOBM, v = 0.5)
  let MATERIAL = null,
    bild = -1;
  function material() {
    if (MATERIAL) return MATERIAL;
    const b = BLOBS.find(q => q.m && q.m.material && q.m.material.isShaderMaterial);
    if (!b) return null;
    MATERIAL = b.m.material.clone();
    MATERIAL.name = 'gbecht';
    MATERIAL.uniforms.s.value = S.s = TIEF / A0;
    return MATERIAL;
  }
  // once per frame drawn (the first of our meshes in it): the strength by the sun's light of the moment
  function licht(r) {
    const f = r && r.info ? r.info.render.frame : -2;
    if (f === bild || !MATERIAL) return;
    bild = f;
    const w = Math.min(1, Math.max(0, sun.intensity / 2.6));
    MATERIAL.uniforms.s.value = S.s = (TIEF + (SONNE - TIEF) * w) / A0;
  }
  const NIE = () => {};
  function mesh(N, name) {
    const m = material();
    if (!m || !N) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(N.pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(N.uv, 2));
    g.setIndex(new THREE.BufferAttribute(N.idx, 1));
    g.computeBoundingSphere();
    const me = new THREE.Mesh(g, m);
    me.name = name;
    me.renderOrder = -1; // before everything else that is see-through (glass, wire, water drawn later lie over it)
    me.castShadow = me.receiveShadow = false;
    me.raycast = NIE; // never picked: a click on the lawn beside a house is a click on the lawn
    me.userData.noMerge = true;
    me.userData.echt = N.n;
    me.onBeforeRender = licht;
    return me;
  }
  // gbau/gb_3d.js add(): a thing's group has its meshes – its shade on the ground joins them. → the mesh or null
  function sitz(group, B) {
    if (!S.an || !group || !B) return null;
    try {
      const t0 = performance.now(),
        me = mesh(GBECHTREIN.netz(B), 'gbecht:boden');
      S.ms = +(performance.now() - t0).toFixed(2);
      if (!me) return null;
      group.add(me);
      S.builds++;
      S.n++;
      S.tris += me.userData.echt;
      return me;
    } catch (e) {
      // never in the way of building a thing
      if (!S.err) console.warn('gbecht', e);
      S.err = String((e && e.message) || e);
      return null;
    }
  }
  // gbau/gb_3d.js drop(): the thing goes – its shade's geometry is given back
  function weg(group) {
    if (!group) return;
    for (const c of group.children.slice())
      if (c.userData && c.userData.echt) {
        group.remove(c);
        c.geometry.dispose();
        S.n--;
        S.tris -= c.userData.echt;
      }
  }
  // all planned things with (true) or without (false) their shade – for comparing; → the number of meshes standing
  function schalte(an) {
    an = !!an;
    const G = window.GB3D;
    if (an === S.an || !G || !G.LIVE) return S.n;
    S.an = an;
    for (const L of G.LIVE.values()) {
      weg(L.group);
      if (an) sitz(L.group, L.B);
    }
    markDirty();
    return S.n;
  }
  return { S, sitz, weg, schalte, material, TIEF, SONNE };
})();
window.GBECHT = GBECHT;
