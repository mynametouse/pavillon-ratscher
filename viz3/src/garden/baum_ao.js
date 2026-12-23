// ===================== natur-baeume (23.12.2026): leaves under the screen's ambient occlusion (BAUMAO) =====================
// The still picture darkens whatever stands close together (render/render.js, n8ao: what lies within 0.4 m in front of a pixel). In a crown
// everything stands close together – a thousand cards of leaves, each half behind the next. On the tall alder beside the wooden house that took
// more than a fifth of all its light, sunlit leaves too, on top of the shade the crown has already worked out of its own (garden/baum_krone.js):
// one of the reasons why the trees stood there as black lumps. And the picture in motion is drawn without that pass – whenever one stopped, the trees
// went dark. Leaves keep a quarter of it: enough to set the crown off from the wall behind it.
// How it tells a leaf: while the pass draws the scene, the leaf material writes MARKE into the alpha channel (garden/baum_licht.js; what is solid is
// not blended), and where the pass lays its darkness over the picture it looks there – and wipes the mark away: the page's canvas has an alpha
// channel of its own, a picture that kept the mark would show no leaf brighter than it (a flat grey in the sun, seen on 23.12.2026). No draw call,
// no picture, no program more; everything else gets the same darkness as before. Without the pass („schnell“, in motion) nothing happens at all.
//   BAUMAO.an        the pass is there and knows leaves (tests) – `?baumao=aus`: as it was
import { QS } from '../core/head.js';
import { RENDER } from '../render/render.js';
import { BAUMLICHT } from './baum_licht.js';
export const BAUMAO = (() => {
  const MARKE = 0.25, // (exact in a half float)
    ANTEIL = 0.25,
    ORT = 'finalAo = mix(finalAo, 1.0, fogFactor);',
    S = { an: false },
    ao = QS.get('baumao') === 'aus' ? null : RENDER.ao;
  function setzeEin() {
    const m = ao.effectCompositerQuad && ao.effectCompositerQuad.material;
    S.an = !!m && m.fragmentShader.includes(ORT);
    if (!S.an) return;
    m.fragmentShader = m.fragmentShader.replace(
      ORT,
      `if (abs(sceneTexel.a - ${MARKE}) < 0.01) finalAo = mix(1.0, finalAo, ${ANTEIL});
        if (sceneTexel.a > 0.2) sceneTexel.a = 1.0;
        ${ORT}`
    );
    m.needsUpdate = true;
  }
  if (ao && typeof ao.configureEffectCompositer === 'function') {
    setzeEin();
    // (it builds that material anew when its settings change)
    const neu = ao.configureEffectCompositer,
      zeichne = ao.render;
    ao.configureEffectCompositer = function (...a) {
      neu.apply(this, a);
      setzeEin();
    };
    ao.render = function (...a) {
      BAUMLICHT.MARKE.value = S.an ? MARKE : 1;
      try {
        return zeichne.apply(this, a);
      } finally {
        BAUMLICHT.MARKE.value = 1;
      }
    };
  }
  return S;
})();
window.BAUMAO = BAUMAO;
