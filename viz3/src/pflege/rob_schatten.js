// ===================== v25-roboter 22: what moves throws its shade where it is (ROBSCHATTEN) =====================
// The sun's own shadow map is drawn anew only when the light has turned a step, every other second at the game's clock (core/assets.js FIGSH): a mower would drive away from its
// shade. What moves is therefore drawn into the figures' small depth map while it moves, as people and goats are, and goes back into the large one when it rests. On „schnell“
// there is no map for figures; there it stays as it was.
//   ROBSCHATTEN.neu(L, teile, r, cy, wo)  → H      teile: its moving meshes, put into one group; r, cy: a ball round them; wo() → [x, up, −y] where it is now
//   ROBSCHATTEN.an(H, on)       ROBSCHATTEN.weg(H)
import * as THREE from 'three';
import { markDirty } from '../core/assets.js';
import { fsAdd } from '../npc/npc_real.js';
import { RENDER } from '../render/render.js';
export const ROBSCHATTEN = (() => {
  const LEER = { visible: false };
  function neu(L, teile, r, cy, wo) {
    const g = new THREE.Group(),
      H = { g, an: false, fig: { g }, M: [] };
    g.name = 'rob beweglich';
    L.group.add(g);
    for (const m of teile) g.add(m);
    g.getWorldPosition = v => v.set(...wo());
    // (what is hidden just now may show itself later: it belongs to the figure too)
    g.traverse(m => {
      if (m.isMesh) H.M.push([m, m.castShadow, m.visible]);
    });
    for (const q of H.M) q[0].visible = true;
    fsAdd(H.fig, r, cy);
    for (const q of H.M) q[0].visible = q[2];
    H.fig.g = LEER;
    return H;
  }
  function an(H, ja) {
    ja = !!ja && RENDER.tier !== 'schnell';
    if (!H || H.an === ja) return;
    H.an = ja;
    H.fig.g = ja ? H.g : LEER;
    for (const [m, s] of H.M) m.castShadow = s && !ja;
    markDirty(true);
  }
  // (the list of figures keeps its entry: it stays hidden and lets go of the meshes' group)
  function weg(H) {
    if (!H) return;
    H.fig.g = LEER;
    H.an = false;
  }
  return { neu, an, weg };
})();
window.ROBSCHATTEN = ROBSCHATTEN;
