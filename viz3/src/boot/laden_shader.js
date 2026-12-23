// ===================== LADESHADER: the programs nobody asked for before the first picture (natur-laden, 23.12.2026) =====================
// render/render.js compileShown makes the programs of the scene's materials side by side while the loading screen counts them. Two kinds were left
// out: the depth programs of the sun's shadow, and those of the passes over the finished picture (ambient occlusion, finish, smoothing). They were
// all made one after another in the very first picture, each one waited for – on Windows a quarter of a second apiece, behind the words „erstes
// Bild“. Here they are handed to the graphics driver with the rest: schatten() goes through what casts a shadow and asks for the very programs
// three's shadow pass will ask for; bild() goes through the first pictures once without drawing (R.renderBufferDirect only takes notes) and asks for
// those of the passes. The pictures are the same and so are the programs, only made earlier. ?noshaderfrueh switches it off.
import * as THREE from 'three';
import { cam, R, scene } from '../core/head.js';
export const LADESHADER = (() => {
  const S = { an: !/[?&]noshaderfrueh/.test(location.search), schatten: 0, bild: 0, fehler: '' };
  const LEER = new THREE.Scene(),
    // (kept: three counts who uses a program and drops one that nobody does)
    TIEFE = new Map(),
    SEITE = {
      [THREE.FrontSide]: THREE.BackSide,
      [THREE.BackSide]: THREE.FrontSide,
      [THREE.DoubleSide]: THREE.DoubleSide,
    };
  // what an object adds to a material's program (three's getParameters): how it is drawn, not what
  const art = (o, g) =>
    (o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') + (o.morphTexture ? 'm' : '') : '') +
    (o.isBatchedMesh ? 'b' : '') +
    (o.isSkinnedMesh ? 's' : '') +
    (o.isPoints ? 'p' + (g.attributes.uv ? 'u' : '') : o.isLine ? 'l' : '') +
    (g.morphAttributes && g.morphAttributes.position ? 'M' + g.morphAttributes.position.length : '') +
    (g.attributes.color ? 'f' + g.attributes.color.itemSize : '') +
    (g.attributes.tangent ? 't' : '');
  // one object with one material handed to three's compile(): the object as it is, only material and geometry are said anew
  function uebersetze(o, m, g, sc) {
    const x = Object.create(o, { material: { value: m }, geometry: { value: g } });
    R.compile({ traverse: f => f(x), traverseVisible() {} }, cam, sc);
  }
  const zahl = () => (R.info.programs || []).length;
  // the depth programs, as three's WebGLShadowMap getDepthMaterial makes its materials (rt: a render target, as in the pass)
  function schatten(rt) {
    if (!S.an || !R.shadowMap.enabled) return 0;
    const n0 = zahl(),
      ziel = R.getRenderTarget();
    try {
      R.setRenderTarget(rt);
      scene.traverseVisible(o => {
        if (!o.castShadow || !(o.isMesh || o.isLine || o.isPoints) || !o.geometry || !o.material) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m || !m.visible) continue;
          const eigen = o.customDepthMaterial,
            seite = m.shadowSide !== null && m.shadowSide !== undefined ? m.shadowSide : SEITE[m.side],
            k =
              (eigen ? eigen.uuid : '') +
              '|' +
              seite +
              (m.map ? 'm' + m.map.channel : '') +
              (m.alphaMap ? 'a' : '') +
              (m.alphaTest > 0 ? 't' : '') +
              (m.displacementMap ? 'd' : '') +
              '|' +
              art(o, o.geometry);
          if (TIEFE.has(k)) continue;
          const d = eigen || new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
          d.side = seite;
          d.alphaMap = m.alphaMap || null;
          d.alphaTest = m.alphaTest;
          d.map = m.map || null;
          d.displacementMap = m.displacementMap || null;
          TIEFE.set(k, d);
          uebersetze(o, d, o.geometry, LEER);
        }
      });
    } catch (e) {
      S.fehler = 'Schatten: ' + ((e && e.message) || e);
      console.warn('laden: Schattenprogramme', e);
    }
    R.setRenderTarget(ziel);
    S.schatten += zahl() - n0;
    return zahl() - n0;
  }
  // whole pictures (zeichne draws them): what is not one of the scene's own things – the passes' screens – gets its programs, for the target it is
  // drawn into (the last one goes to the page: another colour space, another program). No shadow pass meanwhile (it would take its map for drawn).
  function bild(zeichne) {
    if (!S.an) return 0;
    const L = new Map(),
      n0 = zahl(),
      ziel = R.getRenderTarget(),
      tm = R.toneMapping,
      rbd = R.renderBufferDirect,
      smr = R.shadowMap.render;
    const inSzene = o => {
      while (o.parent) o = o.parent;
      return o === scene;
    };
    try {
      R.shadowMap.render = () => {};
      R.renderBufferDirect = (camera, sc, g, m, o) => {
        const rt = R.getRenderTarget(),
          k = m.uuid + '|' + (rt ? 1 : 0) + '|' + art(o, g);
        if (!L.has(k) && !(rt && inSzene(o)))
          L.set(k, { g, m, o, rt, tm: R.toneMapping, sc: sc && sc.isScene ? sc : LEER });
      };
      zeichne();
    } catch (e) {
      S.fehler = 'Bild: ' + ((e && e.message) || e);
      console.warn('laden: Programme des Bildes', e);
    } finally {
      R.renderBufferDirect = rbd;
      R.shadowMap.render = smr;
    }
    try {
      for (const x of L.values()) {
        R.setRenderTarget(x.rt);
        R.toneMapping = x.tm;
        uebersetze(x.o, x.m, x.g, x.sc);
      }
    } catch (e) {
      S.fehler = 'Bild: ' + ((e && e.message) || e);
      console.warn('laden: Programme des Bildes', e);
    }
    R.toneMapping = tm;
    R.setRenderTarget(ziel);
    S.bild += zahl() - n0;
    return zahl() - n0;
  }
  return { schatten, bild, art, S };
})();
window.LADESHADER = LADESHADER; // tests
