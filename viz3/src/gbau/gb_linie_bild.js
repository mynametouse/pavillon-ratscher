// ===================== natur-linien 2: … drawn: the materials of hedges, fences and walls, the leaf of a gate (GBLINBILD) =====================
// Two shader programs for everything that follows a line: opaque (weathered boards, bark, stone – photos of the garden's own materials with a
// colour at every corner, soil and splash at the foot, moss on the north side: core/assets.js grime) and leaves (a picture of leaf tufts put
// together from CC0 photos of single leaves, viz3/extra/natur-linien/QUELLE.md, with a colour at every corner). Nothing is loaded and nothing
// compiled before the first line stands; then both programs are warmed up at once.
//   GBLINBILD.mat(key)       the material of a part of gb_linie*.js: ln_holz, ln_rinde, ln_stein, ln_beton, ln_laub:<art>, ln_kern:<art>, ln_bluet:<time>, ln_beere:<time>
//                            art: how its leaves go through the year – hb hornbeam (keeps its dry leaves), ig evergreen, so and sk bare in winter, ef ivy and ferns
//   GBLINBILD.torblatt(d, holen)   a gate's leaf (gb_linie.js torblatt) as a group for core/geo.js hingeDoor
//   GBLINBILD.jahr(doy)      the leaves in the colours of that day
//   GBLINBILD.lade()         a promise: the leaf pictures are there
import * as THREE from 'three';
import { BASE } from '../core/head.js';
import { grime, markDirty, patchSV, pbrMat, TXL } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { LAUBJAHR } from '../garden/laub_jahr.js';
import { GBLINIE } from './gb_linie.js';
export const GBLINBILD = (() => {
  const M = new Map(),
    BILD = new Map(),
    DA = new Set(), // the pictures that are loaded
    MOOS = { value: 0.75 };
  let warm = false;
  const holzig = (tex, o, alt = [0.3, 0.38, 0.08, 0.1, MOOS]) => {
    const m = pbrMat(tex, Object.assign({ fallback: 0x5a544b, env: 0.75 }, o));
    m.vertexColors = true;
    grime(m, ...alt);
    return m;
  };
  function bild(name) {
    if (BILD.has(name)) return BILD.get(name);
    const t = TXL.load(BASE + 'gbau/linie/' + name + '.webp', () => {
      DA.add(name);
      jahr();
      markDirty(true);
      for (const f of WARTET.splice(0)) f();
    });
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    BILD.set(name, t);
    return t;
  }
  // both pictures loaded (tools/garten/bilder.py asks for them before it takes the cards' pictures)
  const WARTET = [];
  function lade() {
    const N = ['hecke', 'wild', 'mauer'];
    N.forEach(bild);
    return new Promise(ok => {
      const pruefe = () => (N.every(n => DA.has(n)) ? ok(true) : WARTET.push(pruefe));
      pruefe();
      setTimeout(() => ok(false), 20000);
    });
  }
  const BILDER = { hb: 'hecke', ig: 'hecke', sk: 'hecke', ef: 'mauer' }, // (else 'wild')
    // from which day to which flowers and berries are seen: March/April, May, June, roses, autumn
    ZEIT = { fr: [96, 128], ma: [122, 158], ju: [146, 188], ro: [150, 288], he: [232, 345] };
  function blattwerk(art, dicht) {
    const m = new THREE.MeshStandardMaterial({
      map: bild(BILDER[art] || 'wild'),
      alphaTest: 0.42,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.55,
    });
    // a skin of leaves whose corners all look about the same way shines as one body: the sun's highlight lay over the middle of a cut hedge as a pale veil,
    // as strong as the green itself (4 % mirrored of a leaf that throws back 6 to 10 %). Real leaves break it up: a fifth is left.
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.2; reflectedLight.indirectSpecular *= 0.2;'
      );
    };
    m.customProgramCacheKey = () => 'linienblatt';
    patchSV(m);
    m.userData.art = art;
    m.userData.bild = BILDER[art] || 'wild';
    m.userData.dicht = dicht;
    return m;
  }
  const NEU = {
    ln_holz: () => holzig('deck', { nrm: 1, rough: 1.25 }),
    ln_rinde: () => holzig('bark', { nrm: 1.1, rough: 1.1 }),
    ln_stein: () => holzig('flagstone', { nrm: 1.1, rough: 1.3 }),
    // smooth concrete: the fine plaster has its soft clouds and pores (the photo „concrete“ is an old floor); new, so no soil and no moss on it
    ln_beton: () => holzig('plaster_ext', { nrm: 0.4 }, [0, 0.4, 0.03, 0.06, { value: 0 }]),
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
    // shrubs that lose their leaves; the third number is the alpha test: leaves come and go by growing and thinning out, 9 – none
    so: [
      [1, [1.6, 1.5, 0.95], 9],
      [102, [1.6, 1.5, 0.95], 9],
      [103, [1.6, 1.5, 0.95], 0.94],
      [128, [1.32, 1.34, 1], 0.5],
      [156, [1, 1, 1], 0.42],
      [262, [1.02, 0.94, 0.9], 0.42],
      [286, [2.1, 1.16, 0.7], 0.45],
      [306, [2.5, 1, 0.6], 0.66],
      [318, [2.2, 0.82, 0.6], 0.95],
      [319, [2.2, 0.82, 0.6], 9],
      [366, [2.2, 0.82, 0.6], 9],
    ],
  };
  JAHR.sk = JAHR.so;
  function faerbe(m, d) {
    // (nothing of a hedge is seen before its picture has come: without it a shrub would be a bunch of dark balls)
    const da = DA.has(m.userData.bild),
      F = ZEIT[m.userData.art];
    if (F) {
      m.visible = da && d >= F[0] && d <= F[1];
      return;
    }
    const J = JAHR[m.userData.art] || JAHR.ig;
    let i = 0;
    while (i < J.length - 2 && d > J[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (d - J[i][0]) / Math.max(1, J[i + 1][0] - J[i][0]))),
      f = J[i][1].map((v, c) => v + (J[i + 1][1][c] - v) * t);
    m.color.setRGB(f[0], f[1], f[2]);
    if (J[i].length > 2) {
      const a = J[i][2] + (J[i + 1][2] - J[i][2]) * t;
      m.visible = da && a < 1;
      m.alphaTest = Math.min(a, 0.98);
    } else m.visible = da;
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
  // (holen: the planner's own materials – a wire gate has the steel and the mesh of its fence)
  function torblatt(d, holen) {
    const G = new THREE.Group();
    for (const { m, N } of GBLINIE.torblatt(d, d.dir < 0 ? -1 : 1)) {
      const me = new THREE.Mesh(
        geoVon({
          pos: new Float32Array(N.p),
          nor: new Float32Array(N.n),
          uv: new Float32Array(N.t),
          col: new Float32Array(N.c),
        }),
        m.startsWith('ln_') || !holen ? mat(m) : holen(m)
      );
      me.castShadow = m !== 'maschen';
      me.receiveShadow = true;
      G.add(me);
    }
    return G;
  }
  return { mat, torblatt, jahr, bild, lade, M };
})();
window.GBLINBILD = GBLINBILD;
