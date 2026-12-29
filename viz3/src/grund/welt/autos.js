// ===================== planer: the cars of the guests (GRUNDAUTOS) =====================
// In a garden from a map nobody drives until somebody is invited. So the traffic's cars (verkehr/vk_werk.js: 100 kB of program, one worker, three programs for the graphics) come
// when the first party with cars begins, not with the page – and their programs are asked for before the first of them turns the corner (render/render.js warmUp).
//   SITE.autos() → a promise of VKMOD, null: they cannot be had (the party goes on without; gg/gg_gaeste_szene.js)
import * as THREE from 'three';
import { BASE, COARSE, scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { warmUp } from '../../render/render.js';
export const GRUNDAUTOS = (() => {
  let P = null;
  async function hole() {
    try {
      const m = await import(new URL('lazy/autos.js', new URL(BASE, document.baseURI)).href),
        K = m.vkWerk({
          THREE,
          scene,
          COARSE,
          markDirty,
          werker: new URL('lazy/verkehr-bau.js', new URL(BASE, document.baseURI)).href,
        });
      for (const o of scene.children.filter(q => /^verkehr/.test(q.name))) warmUp(o, true);
      return (window.VKMOD = K);
    } catch (e) {
      console.warn('autos', e);
      P = null; // (the next party asks again)
      return null;
    }
  }
  window.SITE.autos = () => (P = P || hole());
  return { da: () => !!window.VKMOD };
})();
window.GRUNDAUTOS = GRUNDAUTOS;
