// ===================== planer: a 3D model somebody has as a file (IDMODELL) =====================
// GLB is what makers of furniture, museums and every service that turns a picture into a model hand out. Dropped into the planner such a file stands in the garden like any other
// thing. It stays in this browser (id_lager.js 'formen'), like the pictures; a shared garden shows a plain body of its size and colour in its place (id_eigen.js).
//   IDMODELL.kennt(file)          is it one                        await IDMODELL.neu(file) → its record, kept; throws { grund: 'gross' | 'kaputt' | 'leer' }
//   IDMODELL.baue(R, q)           its body for id_eigen.js, q.mass[1] metres tall
// Files are made for a screen of their own, a garden holds many things: what has more than DREIECKE triangles is thinned out beside the page (grund/lazy/ideen.js op 'duenn', the
// simplifier of meshoptimizer, MIT), its pictures come down to 1024 pixels, parts of one plain colour become one.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ANISO, ohneKnochen, plain, toFloatAttrs } from '../../core/assets.js';
import { T } from '../grund_text.js';
import { IDAUGE } from './id_auge.js';
import { IDBILD } from './id_bild.js';
import { IDEIGEN } from './id_eigen.js';
import { IDTEILE } from './id_teile.js';
export const IDMODELL = (() => {
  const DREIECKE = 45000,
    KANTE = 1024,
    HOECHSTENS = 160e6,
    kennt = f => !!f && (/\.(glb|gltf)$/i.test(f.name || '') || /^model\/gltf/.test(f.type || '')),
    fehler = grund => Object.assign(new Error('Modell: ' + grund), { grund });
  // ---------------- its pictures, made small ----------------
  async function bildchen(tex, art) {
    const im = tex && tex.image;
    if (!im || !im.width) return null;
    const f = Math.min(1, KANTE / Math.max(im.width, im.height)),
      c = IDBILD.flaeche(im.width * f, im.height * f),
      g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, c.width, c.height);
    let blob = await IDBILD.blob(c, 'image/webp', art === 'karte' ? 0.86 : 0.9);
    // (a browser that writes no WebP gives a PNG: large; what has nothing clear in it goes as JPEG)
    if (blob && blob.type !== 'image/webp' && blob.size > 4e5 && art !== 'karte') blob = await IDBILD.blob(c, 'image/jpeg', 0.9);
    return { blob, c };
  }
  const kreis = (m, k, wie) => (m[k] && m[k].wrapS === THREE.ClampToEdgeWrapping ? 1 : 0) | (wie || 0);
  async function stoff(m, schon) {
    const hol = async (tex, art) => {
      if (!tex) return null;
      const k = tex.source.uuid + art;
      if (!schon.has(k)) schon.set(k, bildchen(tex, art));
      return schon.get(k);
    };
    const [karte, normal, rauh] = [await hol(m.map, 'karte'), await hol(m.normalMap, 'normal'), await hol(m.roughnessMap || m.metalnessMap, 'rauh')]; // prettier-ignore
    let muster = null;
    if (karte) {
      const k = IDBILD.klein(karte.c, 256);
      muster = { b: k.width, h: k.height, px: IDBILD.px(k) };
    }
    const deck = m.transparent && m.opacity < 0.98 ? Math.max(0.15, m.opacity) : 1;
    return {
      farbe: m.color ? m.color.toArray() : [0.8, 0.8, 0.8],
      r: m.roughness ?? 0.85,
      m: m.metalness ?? 0,
      karte: karte && karte.blob,
      normal: normal && normal.blob,
      ns: m.normalScale ? m.normalScale.toArray() : [1, 1],
      rauh: rauh && rauh.blob,
      alpha: m.alphaTest > 0 || (m.transparent && deck === 1 && !!karte) ? 0.5 : 0,
      deck,
      zwei: m.side === THREE.DoubleSide,
      fest: kreis(m, 'map'),
      muster,
    };
  }
  // ---------------- the file ----------------
  async function teile(datei) {
    const roh = await datei.arrayBuffer(),
      L = new GLTFLoader();
    L.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await new Promise((gut, schlecht) => L.parse(roh, '', gut, schlecht)).catch(e => {
        console.warn('ideen/id_modell', e && e.message);
        throw fehler('kaputt');
      }),
      wurzel = gltf.scene || (gltf.scenes && gltf.scenes[0]);
    if (!wurzel) throw fehler('leer');
    ohneKnochen(wurzel);
    wurzel.updateMatrixWorld(true);
    const M = [],
      schon = new Map(),
      aus = [];
    wurzel.traverse(o => o.isMesh && o.visible && o.geometry.attributes.position && M.push(o));
    for (const o of M) {
      const g0 = o.geometry,
        G = Array.isArray(o.material) ? g0.groups.map(q => [o.material[q.materialIndex], q.start, q.count]) : [[o.material, 0, Infinity]]; // prettier-ignore
      const g = toFloatAttrs(g0.clone());
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(o.matrixWorld);
      const pos = g.attributes.position.array,
        n = pos.length / 3,
        alle = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i),
        spiegel = o.matrixWorld.determinant() < 0;
      for (const [m, von, wieviel] of G) {
        if (!m) continue;
        const idx = alle.slice(von, Math.min(alle.length, von + wieviel));
        if (spiegel) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
        let uv = g.attributes.uv ? g.attributes.uv.array.slice() : null;
        if (uv && m.map && m.map.matrixAutoUpdate) {
          // (a picture that is moved or repeated on its part: the points take that over)
          m.map.updateMatrix();
          const e = m.map.matrix.elements;
          if (e.some((v, i) => Math.abs(v - (i % 4 ? 0 : 1)) > 1e-6))
            for (let i = 0; i < uv.length; i += 2) [uv[i], uv[i + 1]] = [e[0] * uv[i] + e[3] * uv[i + 1] + e[6], e[1] * uv[i] + e[4] * uv[i + 1] + e[7]]; // prettier-ignore
        }
        const c = g.attributes.color,
          far = c ? Float32Array.from({ length: n * 3 }, (_, i) => c.getComponent((i / 3) | 0, i % 3)) : null;
        const st = await stoff(m, schon);
        // (GLTFLoader turns the bumps of a part without tangents; here every part goes without)
        if (g0.attributes.tangent) st.ns[1] *= -1;
        aus.push({ pos: pos.slice(), nor: g.attributes.normal.array.slice(), uv, far, idx, stoff: st });
      }
    }
    if (!aus.some(t => t.idx.length)) throw fehler('leer');
    return aus.filter(t => t.idx.length);
  }
  async function duenner(L) {
    const n = IDTEILE.dreiecke(L);
    if (n <= DREIECKE) return L;
    const aus = [];
    for (const t of L) {
      const ziel = Math.max(80, Math.round((t.idx.length / 3) * (DREIECKE / n))),
        q = await IDAUGE.duenn(t, ziel);
      aus.push(q ? { ...t, ...q } : t);
    }
    return aus;
  }
  async function neu(datei) {
    if (datei.size > HOECHSTENS) throw fehler('gross');
    const roh = await teile(datei),
      vorher = IDTEILE.dreiecke(roh),
      L = IDTEILE.fasse(await duenner(roh)),
      [u, o] = IDTEILE.kasten(L),
      gross = o.map((v, k) => v - u[k]);
    if (!(gross[1] > 0)) throw fehler('leer');
    // (metres, says the format; many a model is simply one or two units tall)
    const hoch = gross[1] > 0.04 && Math.max(...gross) < 12 ? Math.min(6, gross[1]) : 1,
      mass = IDTEILE.stelle(L, hoch),
      B = IDTEILE.skizze(L, 256),
      c = IDBILD.flaeche(B.b, B.h);
    c.getContext('2d').putImageData(new ImageData(B.px, B.b, B.h), 0, 0);
    for (const t of L) delete t.stoff.muster;
    return IDEIGEN.dazu({
      art: 'modell',
      hoehe: hoch,
      was: 'ding',
      name: String(datei.name || '').replace(/\.[a-z]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 60) || T('3D-Modell'), // prettier-ignore
      mass,
      farbe: B.farbe,
      bild: await IDBILD.blob(c, 'image/png'),
      glb: L,
      dreiecke: [vorher, IDTEILE.dreiecke(L)],
    });
  }
  // ---------------- its body ----------------
  const kante = v => (v ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping);
  async function karte(blob, farbig, fest) {
    if (!blob) return null;
    const t = new THREE.Texture(await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    if (farbig) t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.wrapS = t.wrapT = kante(fest);
    t.anisotropy = ANISO;
    t.needsUpdate = true;
    return t;
  }
  async function baue(R, q) {
    const G = new THREE.Group(),
      schon = new Map(),
      einmal = (blob, farbig, fest) => {
        const k = blob ? blob.size + '|' + farbig + '|' + fest : '';
        if (blob && !schon.has(k)) schon.set(k, karte(blob, farbig, fest));
        return blob ? schon.get(k) : null;
      };
    for (const t of R.glb) {
      const s = t.stoff,
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(t.nor, 3));
      if (t.uv) g.setAttribute('uv', new THREE.BufferAttribute(t.uv, 2));
      if (t.far) g.setAttribute('color', new THREE.BufferAttribute(t.far, 3));
      g.setIndex(new THREE.BufferAttribute(t.idx, 1));
      const [map, normalMap, rauh] = [await einmal(s.karte, true, s.fest), await einmal(s.normal, false, s.fest), await einmal(s.rauh, false, s.fest)]; // prettier-ignore
      const m = plain({
        roughness: s.r,
        metalness: s.m,
        ...(map ? { map } : {}),
        ...(normalMap ? { normalMap } : {}),
        ...(rauh ? { roughnessMap: rauh, metalnessMap: rauh } : {}),
        ...(t.far ? { vertexColors: true } : {}),
        ...(s.alpha ? { alphaTest: s.alpha } : {}),
        ...(s.deck < 1 ? { transparent: true, opacity: s.deck, depthWrite: false } : {}),
        ...(s.zwei ? { side: THREE.DoubleSide } : {}),
      });
      m.color.setRGB(...s.farbe);
      if (normalMap) m.normalScale.set(...s.ns);
      m.name = 'eigen';
      G.add(new THREE.Mesh(g, m));
    }
    const f = q.mass[1] / R.mass[1],
      A = new THREE.Group();
    G.scale.setScalar(f);
    A.add(G);
    return A;
  }
  IDEIGEN.S.modell = baue;
  return { kennt, neu, baue, teile, DREIECKE };
})();
