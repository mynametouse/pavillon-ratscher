// ===================== feat/garten-buendel-schatten: a cheaper sun shadow map (SCHATTENWAHL) =====================
// The sun's shadow map (garden/env.js) is drawn anew when the sun moves on, when something new stands, when its box changes size and –
// in „Garten gestalten“ – while a thing is dragged, a few times a second. Every caster in the box was a draw call in it, however few
// texels its shadow covers. This module wraps three's shadow pass of the sun's own map (after core/assets.js's wrapper, before
// foto/schatten.js's) and, in that pass only, leaves out the draw calls that put nothing into the map one could see:
//   leer   an instanced mesh with no instance to draw (the vegetation's shrubs keep their meshes ready – from afar most are empty – and
//          three issues a call for them anyway)
//   klein  a single mesh whose shadow is smaller than about two texels of the map as it is now: its bounding sphere's diameter (the
//          most its shadow can be across) under two texels. A texel is the box's width over the map's size: on „mittel“ (2048²) 1.6 cm
//          on foot (±16 m), 2.3 cm in the Vogelblick at 30 m (±24 m), 5.5 cm at 74 m (±56 m), 9 cm in the plan (±92 m); on „schnell“
//          (1024²) twice that. Under the soft filter (PCF, three taps a side) such a shadow was a faint smudge of a pixel or two at
//          most; the box shrinks as one comes closer, and the shadow is back (the rule is evaluated per pass, against the box of then).
// Nothing is changed on the meshes (castShadow, visible, layers stay as they are – CULL, doors, phases, variants, interiors, the
// seasons, the rebuild and GBECHT see the scene as before): the call is skipped inside the pass. The far tiles of foto/schatten.js
// draw with three's own pass and choose their casters themselves. ?nobuendelschatten: off (the lead's emergency brake).
//   SCHATTENWAHL.state()      { an, n, letzt: { calls, tris, leer, klein, kleinTris, ms, texel, half }, summe: { … } }   (tests)
//   SCHATTENWAHL.schalte(an)  on/off for comparisons (a new map is asked for)
import { QS, R, scene } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { sun } from '../garden/env.js';
export const SCHATTENWAHL = (() => {
  const S = {
    an: !QS.has('nobuendelschatten'),
    n: 0,
    letzt: null,
    summe: { calls: 0, tris: 0, leer: 0, klein: 0, kleinTris: 0, ms: 0 },
    K: 1, // the bounding sphere's radius under K texels: the shadow (at most its diameter) under 2 K texels
  };
  const sm = R.shadowMap,
    SC = sun.shadow.camera;
  // the pass in hand: its counts, its limit (radius, m) and the draw it hands on to (three's own, or a test's counter around it)
  let P = null,
    lim = 0,
    next = null;
  const trisOf = (geometry, object, group) => {
    const n = geometry.index
      ? geometry.index.count
      : geometry.attributes.position
        ? geometry.attributes.position.count
        : 0;
    return Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1);
  };
  // three's draw of one object (one group of it) in the pass: skipped when it puts nothing into the map one could see
  function draw(camera, scn, geometry, material, object, group) {
    if (P && camera === SC && object.castShadow) {
      if (object.isInstancedMesh) {
        if (object.count === 0) {
          P.leer++;
          return;
        }
      } else if (object.frustumCulled !== false && !object.isSkinnedMesh) {
        // (frustumCulled: a mesh drawn whatever the box is may fill its geometry later – its sphere is not to be trusted)
        const bs = geometry.boundingSphere;
        if (bs && bs.radius * object.matrixWorld.getMaxScaleOnAxis() < lim) {
          P.klein++;
          P.kleinTris += trisOf(geometry, object, group);
          return;
        }
      }
      P.calls++;
      P.tris += trisOf(geometry, object, group);
    }
    return next.call(this, camera, scn, geometry, material, object, group);
  }
  const prev = sm.render;
  sm.render = function (lights, scn, camera) {
    if (!S.an || !sm.needsUpdate || scn !== scene || lights.indexOf(sun) < 0 || !sun.castShadow)
      return prev.call(sm, lights, scn, camera);
    const texel = (SC.right - SC.left) / Math.max(1, sun.shadow.mapSize.x),
      t0 = performance.now();
    P = { calls: 0, tris: 0, leer: 0, klein: 0, kleinTris: 0, ms: 0, texel: +texel.toFixed(4), half: SC.right };
    lim = texel * S.K;
    next = R.renderBufferDirect;
    R.renderBufferDirect = draw;
    try {
      return prev.call(sm, lights, scn, camera);
    } finally {
      R.renderBufferDirect = next;
      next = null;
      P.ms = +(performance.now() - t0).toFixed(2);
      S.letzt = P;
      S.n++;
      for (const k of Object.keys(S.summe)) S.summe[k] += P[k];
      P = null;
    }
  };
  function schalte(an) {
    S.an = !!an;
    markDirty(true);
    return S.an;
  }
  const state = () => ({ an: S.an, n: S.n, K: S.K, letzt: S.letzt, summe: Object.assign({}, S.summe) });
  return { S, state, schalte };
})();
window.SCHATTENWAHL = SCHATTENWAHL;
