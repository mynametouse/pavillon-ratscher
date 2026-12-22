// ===================== natur-linien 2: … drawn: the materials of hedges, fences and walls, the leaf of a gate (GBLINBILD) =====================
// Two shader programs for everything that follows a line: opaque (weathered boards, bark, stone – photos of the garden's own materials with a
// colour at every corner, soil and splash at the foot, moss on the north side: core/assets.js grime) and leaves (a picture of leaf tufts put
// together from CC0 photos of single leaves, viz3/extra/natur-linien/QUELLE.md, with a colour at every corner). Nothing is loaded and nothing
// compiled before the first line stands; then both programs are warmed up at once.
//   GBLINBILD.mat(key)       the material of a part of gb_linie.js: ln_holz, ln_rinde, ln_stein, ln_laub:<art>, ln_kern:<art>
//                            art: how its leaves go through the year – hb hornbeam (keeps its dry leaves), ig evergreen, so bare in winter
//   GBLINBILD.geo(p)         the geometry of a part { t: 'linie', pos, nor, uv, col }
//   GBLINBILD.torblatt(d)    a gate's leaf (gb_linie.js torblatt) as a group for core/geo.js hingeDoor
//   GBLINBILD.jahr(doy)      the leaves in the colours of that day
import * as THREE from 'three';
import { BASE } from '../core/head.js';
import { grime, markDirty, patchSV, pbrMat, TXL } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { LAUBJAHR } from '../garden/laub_jahr.js';
import { GBLINIE } from './gb_linie.js';
export const GBLINBILD = (() => {
  const M = new Map(),
    BILD = new Map(),
    MOOS = { value: 0.75 };
  let warm = false;
  const holzig = (tex, o) => {
    const m = pbrMat(tex, Object.assign({ fallback: 0x5a544b, env: 0.75 }, o));
    m.vertexColors = true;
    grime(m, 0.3, 0.38, 0.08, 0.1, MOOS);
    return m;
  };
  function bild(name) {
    if (BILD.has(name)) return BILD.get(name);
    const t = TXL.load(BASE + 'gbau/linie/' + name + '.webp', () => markDirty(true));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    BILD.set(name, t);
    return t;
  }
  const BILDER = { hb: 'hecke', ig: 'hecke' };
  function blattwerk(art, dicht) {
    const m = patchSV(
      new THREE.MeshStandardMaterial({
        map: bild(BILDER[art] || 'hecke'),
        alphaTest: 0.42,
        vertexColors: true,
        roughness: 0.78,
        metalness: 0,
        envMapIntensity: 0.55,
      })
    );
    m.userData.art = art;
    m.userData.dicht = dicht;
    return m;
  }
  const NEU = {
    ln_holz: () => holzig('deck', { nrm: 1, rough: 1.25 }),
    ln_rinde: () => holzig('bark', { nrm: 1.1, rough: 1.1 }),
    ln_stein: () => holzig('flagstone', { nrm: 1.1, rough: 1.3 }),
  };
  function mat(key) {
    if (M.has(key)) return M.get(key);
    const [k, art] = key.split(':'),
      m = NEU[k] ? NEU[k]() : blattwerk(art, k === 'ln_kern');
    m.name = 'linie:' + key.slice(3);
    M.set(key, m);
    if (!NEU[k]) faerbe(m, LAUBJAHR.tag() ?? 160);
    if (!warm) {
      warm = true;
      const g = new THREE.Group(),
        geo = geoVon({
          pos: new Float32Array(9),
          nor: new Float32Array(9),
          uv: new Float32Array(6),
          col: new Float32Array(9),
        });
      for (const q of ['ln_holz', 'ln_laub:ig']) {
        const me = new THREE.Mesh(geo, mat(q));
        me.castShadow = me.receiveShadow = true;
        g.add(me);
      }
      warmUp(g);
      geo.dispose();
    }
    return m;
  }
  // ---------------- the year of the leaves: factors on the picture (June: 1) ----------------
  const JAHR = {
    // hornbeam: dry brown leaves through the winter, fresh in May, gold in October
    hb: [
      [1, [2.7, 0.74, 1.25]],
      [105, [2.7, 0.74, 1.25]],
      [128, [1.7, 1.6, 1.15]],
      [160, [1, 1, 1]],
      [262, [1.05, 0.96, 0.95]],
      [288, [3.4, 1.5, 0.85]],
      [312, [3.2, 0.98, 1]],
      [366, [2.7, 0.74, 1.25]],
    ],
    // evergreen: a little duller in winter
    ig: [
      [1, [1.05, 0.88, 0.95]],
      [100, [1.05, 0.9, 0.95]],
      [135, [1.25, 1.25, 1.05]],
      [170, [1, 1, 1]],
      [300, [1, 0.96, 0.98]],
      [366, [1.05, 0.88, 0.95]],
    ],
  };
  function faerbe(m, d) {
    const J = JAHR[m.userData.art] || JAHR.ig;
    let i = 0;
    while (i < J.length - 2 && d > J[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (d - J[i][0]) / Math.max(1, J[i + 1][0] - J[i][0]))),
      f = J[i][1].map((v, c) => v + (J[i + 1][1][c] - v) * t);
    m.color.setRGB(f[0], f[1], f[2]);
  }
  function jahr(d) {
    let n = 0;
    for (const m of M.values())
      if (m.userData.art) {
        faerbe(m, d ?? LAUBJAHR.tag() ?? 160);
        n++;
      }
    return n > 0;
  }
  LAUBJAHR.folge(jahr);
  // ---------------- geometry ----------------
  function geoVon(p) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(p.col, 3));
    return g;
  }
  // (a copy of the places: gb_3d.js lays them on the ground)
  const geo = p => geoVon({ pos: p.pos.slice(), nor: p.nor, uv: p.uv, col: p.col });
  function torblatt(d) {
    const G = new THREE.Group();
    for (const { m, N } of GBLINIE.torblatt(d, d.dir < 0 ? -1 : 1)) {
      if (!N.p.length) continue;
      const me = new THREE.Mesh(
        geoVon({
          pos: new Float32Array(N.p),
          nor: new Float32Array(N.n),
          uv: new Float32Array(N.t),
          col: new Float32Array(N.c),
        }),
        mat(m)
      );
      me.castShadow = me.receiveShadow = true;
      G.add(me);
    }
    return G;
  }
  return { mat, geo, torblatt, jahr, bild, M };
})();
window.GBLINBILD = GBLINBILD;
