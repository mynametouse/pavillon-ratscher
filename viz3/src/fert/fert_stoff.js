// ===================== natur-fertigung 6: what the machines are made of, as the page draws it (FSTOFF) =====================
// The nets of fert/fert_netz.js bring a colour at every corner; here are the few surfaces they need: satin lacquer, bare metal, rubber and felt, clear panels, a
// lamp, and the board's own wood with its grain painted from the board itself (fert/fert_brett.js). Materials of the page's common kind – no program of their own.
//   FSTOFF.mat(kind)            'lack' | 'metall' | 'matt' | 'glas' | 'licht'  (gbau/gb_3d.js asks for 'fert_<kind>')
//   FSTOFF.gruppe(netze, part)  the meshes of one part of a machine as a group
//   FSTOFF.maserung(B, soon)    the board's picture: coarse at once, fine line by line in the pauses; { tex, tu(ms) → finished }
import * as THREE from 'three';
import { ANISO, plain } from '../core/assets.js';
import { FBRETT } from './fert_brett.js';
export const FSTOFF = (() => {
  const M = {},
    ART = {
      lack: () => plain({ vertexColors: true, roughness: 0.46, metalness: 0.08, envMapIntensity: 0.9 }),
      metall: () => plain({ vertexColors: true, roughness: 0.36, metalness: 0.82, envMapIntensity: 1.1 }),
      matt: () => plain({ vertexColors: true, roughness: 0.93, metalness: 0, envMapIntensity: 0.7 }),
      glas: () =>
        plain({
          color: 0xe9f3f4,
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
          roughness: 0.06,
          envMapIntensity: 1.5,
          side: THREE.DoubleSide,
        }),
      licht: () => plain({ color: 0xf4f7ff, emissive: 0xeef4ff, emissiveIntensity: 1.6, roughness: 1 }),
      nacht: () => plain({ color: 0xdfe4ea, roughness: 0.6 }),
    };
  const mat = k => {
    if (!M[k]) {
      M[k] = (ART[k] || ART.lack)();
      M[k].name = 'fert_' + k;
    }
    return M[k];
  };
  function geo(n) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n.nor, 3));
    if (n.col) g.setAttribute('color', new THREE.BufferAttribute(n.col, 3));
    if (n.uv) g.setAttribute('uv', new THREE.BufferAttribute(n.uv, 2));
    const nv = n.pos.length / 3;
    g.setIndex(new THREE.BufferAttribute(nv > 65535 ? n.idx : Uint16Array.from(n.idx), 1));
    g.computeBoundingSphere();
    return g;
  }
  function netz(n, stoff, name) {
    const m = new THREE.Mesh(geo(n), mat(stoff));
    m.name = 'fert:' + (name || stoff);
    m.castShadow = stoff !== 'glas' && stoff !== 'licht';
    m.receiveShadow = stoff !== 'glas' && stoff !== 'licht';
    if (stoff === 'glas') m.renderOrder = 2;
    m.userData.noMerge = true;
    return m;
  }
  function gruppe(R, teil) {
    const g = new THREE.Group();
    g.name = 'fert:' + teil;
    g.userData.noMerge = true;
    for (const [k, n] of Object.entries(R)) {
      const [t, s] = k.split(':');
      if (t === teil) g.add(netz(n, s, teil + ':' + s));
    }
    return g;
  }
  const frei = o =>
    o &&
    o.traverse(q => {
      if (q.isMesh && q.geometry) q.geometry.dispose();
    });
  // ---- the grain ----
  function maserung(B) {
    const fein = FBRETT.bild(B, 2),
      c = document.createElement('canvas');
    c.width = fein.W;
    c.height = fein.H;
    const x = c.getContext('2d'),
      tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = Math.min(8, ANISO || 4);
    // a first picture in a sixth of the size, spread over the whole
    const grob = FBRETT.bild(B, 1 / 3),
      g = document.createElement('canvas');
    g.width = grob.W;
    g.height = grob.H;
    const gx = g.getContext('2d'),
      gd = gx.createImageData(grob.W, grob.H);
    for (let j = 0; j < grob.H; j++) grob.zeile(j, gd.data, j * grob.W * 4);
    gx.putImageData(gd, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(g, 0, 0, c.width, c.height);
    tex.needsUpdate = true;
    let j = 0;
    const band = x.createImageData(fein.W, 8);
    // paints on for so many milliseconds; true: done
    const tu = ms => {
      if (j >= fein.H) return true;
      const t0 = performance.now();
      while (j < fein.H && performance.now() - t0 < ms) {
        const n = Math.min(8, fein.H - j);
        for (let k = 0; k < n; k++) fein.zeile(j + k, band.data, k * fein.W * 4);
        x.putImageData(band, 0, j, 0, 0, fein.W, n);
        j += n;
      }
      if (j >= fein.H) tex.needsUpdate = true;
      return j >= fein.H;
    };
    return {
      tex,
      tu,
      canvas: c,
      get fertig() {
        return j >= fein.H;
      },
    };
  }
  // the wood of a workpiece: its grain, the colours of the surface at the corners
  const holz = tex => {
    const m = plain({ map: tex, vertexColors: true, roughness: 0.66, metalness: 0, envMapIntensity: 0.6 });
    m.name = 'fert_holz';
    return m;
  };
  return { mat, geo, netz, gruppe, frei, maserung, holz };
})();
