// ===================== LADESHADER: the programs nobody asked for before the first picture (natur-laden, 23.12.2026) =====================
// render/render.js compileShown makes the programs of the scene's materials side by side while the loading screen counts them. Two kinds were left
// out: the depth programs of the sun's shadow, and those of the passes over the finished picture (ambient occlusion, finish, smoothing). They were
// all made one after another in the very first picture, each one waited for – on Windows a quarter of a second apiece, behind the words „erstes
// Bild“. Here they are handed to the graphics driver with the rest: schatten() goes through what casts a shadow and asks for the very programs
// three's shadow pass will ask for; bild() goes through the first pictures once without drawing (R.renderBufferDirect only takes notes) and asks for
// those of the passes. The pictures are the same and so are the programs, only made earlier. ?noshaderfrueh switches it off.
// And while the files are still on their way – on a first visit or a slow line the longest part of the start, with the graphics driver idle – frueh()
// already asks for the programs of all materials that will not change any more: three's own or with the garden's light (core/assets.js patchSV) alone.
// A material whose shader is put together by other modules (ground, roads, water, leaves …) waits as before until those are built.
import * as THREE from 'three';
import { cam, COARSE, R, scene } from '../core/head.js';
import { LATE } from '../core/late.js'; // natur-fluss: LATE.applyCam
import { LADETAKT } from './laden_takt.js';
export const LADESHADER = (() => {
  const S = { an: !/[?&]noshaderfrueh/.test(location.search), frueh: 0, schatten: 0, bild: 0, fehler: '' };
  // altlasten (23.12.2026): programs that belong to no thing of the scene – a little pass of a module's own, a thing built when it is first needed. Whoever has
  // one says here how it is made; it is made with the others: before the first picture where a program holds up the page (no graphics card), else in the
  // background behind the start screen (render/programme.js rest)
  const DAZU = [];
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
  const zahl = () => (R.info.programs || []).length,
    pause = ms => LADETAKT.warte(ms), // natur-fluss
    NICHTS = THREE.Material.prototype.onBeforeCompile;
  const fest = m =>
    m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial
      ? m.userData.svPatched
        ? m.svPrev === NICHTS && m.onBeforeCompile === m.svObc
        : m.onBeforeCompile === NICHTS
      : false;
  // weiter(): the page still waits for files. Only where the driver works beside the page (KHR_parallel_shader_compile; ?frueh=1: anyway, for tests)
  // phase: the building phase it will open with – now the scene still shows the finished pavilion. Asked for are only the things that fill a part of that first
  // view worth the name, the largest first: whatever else stands in the driver's queue, the first picture waits for it (natur-fluss)
  async function frueh(weiter, phase = 0) {
    const gl = R.getContext(),
      ext = gl.getExtension('KHR_parallel_shader_compile'),
      zugleich = COARSE ? 2 : Math.max(2, Math.min(6, Math.round((navigator.hardwareConcurrency || 4) / 2)));
    if (!S.an || COARSE || (!ext && !/[?&]frueh=1/.test(location.search))) return;
    try {
      const L = [],
        lampen = [];
      scene.traverseVisible(o => o.isLight && lampen.push(o));
      const buehne = Object.create(scene, { traverseVisible: { value: f => lampen.forEach(f) } }),
        rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      const an = o => {
        const u = o.userData;
        return u.ph === undefined && u.phEnd === undefined
          ? o.visible
          : (u.ph === undefined || u.ph <= phase) && (u.phEnd === undefined || phase < u.phEnd);
      };
      try {
        LATE.applyCam();
        cam.updateMatrixWorld();
        scene.updateMatrixWorld();
      } catch (e) {} // (measured with the camera as it is, then)
      const M = new Map(),
        geh = o => {
          if (!an(o)) return;
          if ((o.isMesh || o.isPoints || o.isLine) && o.geometry && o.geometry.attributes.position && o.material)
            for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
              if (!m || !fest(m)) continue;
              const k = m.uuid + '|' + art(o, o.geometry),
                a = anteil(o, m, o.geometry, cam),
                x = M.get(k);
              if (!x) M.set(k, [o, m, a]);
              else x[2] += a;
            }
          for (const c of o.children) geh(c);
        };
      geh(scene);
      L.push(...[...M.values()].filter(x => x[2] > 0.0015).sort((a, b) => b[2] - a[2]));
      let unterwegs = [],
        t0 = performance.now();
      for (const [o, m] of L) {
        if (!weiter()) break;
        if (!o.geometry || !o.geometry.attributes.position) continue;
        const n0 = zahl(),
          ziel = R.getRenderTarget();
        R.setRenderTarget(rt);
        try {
          uebersetze(o, m, o.geometry, buehne);
        } finally {
          R.setRenderTarget(ziel);
        }
        S.frueh += zahl() - n0;
        if (ext) {
          unterwegs.push(...R.info.programs.slice(n0));
          while (unterwegs.length >= zugleich && weiter()) {
            unterwegs = unterwegs.filter(p => !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR));
            if (unterwegs.length >= zugleich) await pause(20);
          }
        }
        if (performance.now() - t0 > 8) {
          await pause(0);
          t0 = performance.now();
        }
      }
      rt.dispose();
    } catch (e) {
      S.fehler = 'früh: ' + ((e && e.message) || e);
      console.warn('laden: frühe Programme', e);
    }
  }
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
  // natur-fluss: how much of the picture a thing fills, roughly, 0 … 1: a quarter of its surface (half of it faces away, half of the rest lies askew or
  // behind something) seen from where it is. Not its bounding sphere – what render/zmerge.js and render/farb_buendel.js put together reaches all over
  // the garden, however little of it there is.
  const OF = new WeakMap(), // geometry → its surface, m² (from some 600 of its triangles)
    mitte = new THREE.Vector3(),
    ecke = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  function oberflaeche(g) {
    let s = OF.get(g);
    if (s !== undefined) return s;
    const p = g.attributes.position,
      ix = g.index,
      n = p ? Math.floor((ix ? ix.count : p.count) / 3) : 0,
      schritt = Math.max(1, Math.floor(n / 600)),
      [a, b, c] = ecke;
    let k = 0;
    s = 0;
    for (let i = 0; i < n; i += schritt, k++) {
      a.fromBufferAttribute(p, ix ? ix.getX(3 * i) : 3 * i);
      b.fromBufferAttribute(p, ix ? ix.getX(3 * i + 1) : 3 * i + 1).sub(a);
      c.fromBufferAttribute(p, ix ? ix.getX(3 * i + 2) : 3 * i + 2).sub(a);
      s += b.cross(c).length() / 2;
    }
    s = k ? (s * n) / k : 0;
    OF.set(g, s);
    return s;
  }
  function anteil(o, m, g, camera) {
    if (m.isShaderMaterial && !m.lights) return 1; // the sky
    if (!o.isMesh) return 0;
    let b = o.boundingSphere;
    if (!b || !(b.radius > 0)) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      b = g.boundingSphere;
    }
    mitte.copy(b.center).applyMatrix4(o.matrixWorld);
    const k = o.matrixWorld.getMaxScaleOnAxis(),
      r = b.radius * k,
      d = Math.max(mitte.distanceTo(camera.position) - 0.5 * r, 0.25 * r, 1) || 1,
      t = Math.tan((camera.fov * Math.PI) / 360),
      s = oberflaeche(g) * k * k * (o.isInstancedMesh ? o.count : 1);
    return Math.min(1, s / 4 / (d * d * 4 * t * t * (camera.aspect || 1))) || 0;
  }
  // … and what the first pictures show of the garden itself: [object, material, geometry, share] once per material and way of drawing it. Nothing is drawn.
  function sicht(zeichne) {
    const L = new Map(),
      rbd = R.renderBufferDirect,
      smr = R.shadowMap.render;
    try {
      R.shadowMap.render = () => {};
      R.renderBufferDirect = (camera, sc, g, m, o) => {
        if (sc !== scene) return;
        const k = m.uuid + '|' + art(o, g),
          a = anteil(o, m, g, camera),
          x = L.get(k);
        if (!x) L.set(k, [o, m, g, a]);
        else x[3] += a;
      };
      zeichne();
    } catch (e) {
      S.fehler = 'Sicht: ' + ((e && e.message) || e);
      console.warn('laden: was zu sehen ist', e);
    } finally {
      R.renderBufferDirect = rbd;
      R.shadowMap.render = smr;
    }
    return L;
  }
  return { frueh, schatten, bild, sicht, uebersetze, art, dazu: fn => DAZU.push(fn), DAZU, S };
})();
window.LADESHADER = LADESHADER; // tests
