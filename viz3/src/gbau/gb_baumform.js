// ===================== the shapes of trees and shrubs and what they wear (GBBAUMFORM) =====================
// One place for the trees that stand today (gbau/gb_baumart.js) and those of a plan (gplan/gplan_3d.js; Falko, 28.12.2026: „neue Baumsorten … die sollen auch im
// Privatgartenprojekt zur Verfügung stehen“): a shape is grown once, when the first of them needs it (a few hundredths of a second), whoever asks.
//   GBBAUMFORM.form(name)   the kit's kind of that shape { bg, bgMid, bgFar, lg, gbStufen: its leaves near, from 30 m, from 110 m, bark, leaf, depth, H, R, … } or null: a key of
//                           GBBAUMREIN.BAU, one of GBSUEDFORM.FORM (palms, prickly pear, agave: K.fest, they have no boughs), or one of the garden's own (garden/trees.js TREES)
//   GBBAUMFORM.da(name)     is it grown already?
//   GBBAUMFORM.kleid(L)     L = { form, bild?, laub, rinde? } (GBBAUMREIN.LOOK) → { stoff: a leaf material of its own in the colour that makes the crown look like `laub`, grund: its
//                           picture, farbe: that colour, mittel: the mean of its leaves as they are shown (linear), rinde: its bark, tiefe: the material of its leaves' shadow }
//   GBBAUMFORM.S            { gebaut: how many shapes, ms: the longest of them } (tests)
import * as THREE from 'three';
import { patchSV } from '../core/assets.js';
import { blattStoff, buildTreeKind, treeLeafLevels, TREES } from '../garden/trees.js';
import { BAUMARTEN } from '../garden/baum_arten.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { getBarkTexture, getLeafTexture } from '../eztree/textures.js';
import { GBBAUMREIN } from './gb_baumart_rein.js';
import { GBSUEDFORM } from './gb_suedform_rein.js';
export const GBBAUMFORM = (() => {
  const { BAU, stofffarbe } = GBBAUMREIN,
    HILF = { karten: BAUMARTEN.karten, wuchs: BAUMARTEN.wuchs, borke: BAUMARTEN.borke, kraft: BAUMARTEN.kraft },
    FORM = new Map(), // shape → the kit's kind, or null when it cannot be built
    S = { ms: 0, gebaut: 0 },
    // the picture of the garden's own shapes; whose shadow has the outline of which picture
    BILD = {
      oakA: 'laub_eiche',
      oakB: 'laub_eiche',
      ash: 'laub_esche',
      birke: 'laub_birke',
      weide: 'laub_weide',
      pine: 'pine',
    },
    TIEFE = {
      laub_eiche: 'oakA',
      laub_rund: 'kirsche',
      laub_esche: 'ash',
      laub_weide: 'weide',
      laub_birke: 'birke',
      pine: 'pine',
    };
  // (the trunk is the first branch of every bark net, ring by ring: garden/trees.js barkLOD)
  const NACH = {
    // a pollard's head: the trunk swells at the top and is closed above
    kopf(K) {
      for (const [g, kSec, kSeg] of [
        [K.bg, 1, 1],
        [K.bgMid, 0.5, 0.5],
        [K.bgFar, 0.34, 0.4],
      ]) {
        const ns = kSec === 1 ? 9 : Math.max(1, Math.round(9 * kSec)),
          ng = kSeg === 1 ? 12 : Math.max(3, Math.round(12 * kSeg)),
          A = g.attributes.position;
        for (let m = 0; m <= ns; m++) {
          const u = m / ns,
            f = u > 0.97 ? 0.3 : u > 0.6 ? 1 + 0.55 * Math.sin(((u - 0.6) / 0.37) * Math.PI * 0.62) : 1;
          let x = 0,
            y = 0,
            z = 0;
          for (let k = 0; k < ng; k++) {
            const v = m * (ng + 1) + k;
            x += A.getX(v) / ng;
            y += A.getY(v) / ng;
            z += A.getZ(v) / ng;
          }
          for (let k = 0; k <= ng; k++) {
            const v = m * (ng + 1) + k,
              // (years of cutting: no two knobs alike)
              q = u > 0.6 && u < 0.97 ? f * (1 + 0.16 * Math.sin(((k % ng) / ng) * 18.85 + m)) : f;
            A.setXYZ(v, x + (A.getX(v) - x) * q, u > 0.97 ? y + 0.25 : A.getY(v), z + (A.getZ(v) - z) * q);
          }
        }
        A.needsUpdate = true;
        g.computeVertexNormals();
      }
    },
    // the upper stem and the boughs of a Scots pine are fox-red
    kiefer(K) {
      for (const g of [K.bg, K.bgMid, K.bgFar]) {
        const C = g.attributes.color,
          A = g.attributes.position;
        if (!C) continue;
        for (let i = 0; i < C.count; i++) {
          const t = THREE.MathUtils.smoothstep(A.getY(i) / K.H, 0.3, 0.58);
          C.setXYZ(i, C.getX(i) * (1 + 0.75 * t), C.getY(i) * (1 + 0.02 * t), C.getZ(i) * (1 - 0.38 * t));
        }
        C.needsUpdate = true;
      }
    },
  };
  // what has no boughs: its solid net in the place of the bark, its fronds in that of the leaves, both in the leaves' shader program – the solid one lies „flat“ (nothing of it dissolves when
  // seen from its edge) and without the grain that stands for small leaves far away
  function ohneAeste(name) {
    const F = GBSUEDFORM.baue(name),
      netz = N => {
        const g = new THREE.BufferGeometry(),
          q = N || { pos: new Float32Array(9), nor: new Float32Array(9), uv: new Float32Array(6), col: new Float32Array(9), idx: new Uint16Array(0) }; // prettier-ignore
        for (const [n, A, k] of [
          ['position', q.pos, 3],
          ['normal', q.nor, 3],
          ['uv', q.uv, 2],
          ['color', q.col, 3],
        ])
          g.setAttribute(n, new THREE.BufferAttribute(A, k));
        g.setIndex(new THREE.BufferAttribute(q.idx, 1));
        g.computeBoundingBox();
        g.computeBoundingSphere();
        return g;
      },
      [bg, bgMid, bgFar] = F.fest.map(netz),
      gbStufen = F.laub.map(netz),
      bild = getLeafTexture(F.bild),
      eigen = () => blattStoff(bild, 0xffffff, { px: 256 }),
      bark = blattStoff(getLeafTexture(F.haut || F.bild), 0xffffff, { px: 256, flach: 1 });
    bark.userData.korn.value = [0, 0, 50, 0];
    // where its blossom and fruit sit (gplan/gplan_3d.js spitzen asks for it)
    Object.assign(gbStufen[0].userData, { gpSpitzen: F.sitze, gpKahl: F.sitze, gpKarte: 0 });
    return {
      fest: true,
      bg,
      bgMid,
      bgFar,
      lg: gbStufen[0],
      gbStufen,
      bark,
      leaf: eigen(),
      depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bild, alphaTest: 0.5 }),
      H: F.H,
      R: F.R,
      items: [],
      hoch: F.hoch,
      strauch: false,
      eigen,
    };
  }
  function form(name) {
    if (FORM.has(name)) return FORM.get(name);
    const t0 = performance.now(),
      B = BAU[name];
    let K = null;
    try {
      K = B
        ? buildTreeKind({
            key: 'gb-' + name,
            preset: B.preset,
            seed: B.seed,
            tint: 0xffffff,
            hoch: B.hoch,
            look: B.look,
            viertel: B.viertel, // (undefined: the whole picture)
            raum: B.raum,
            mod: o => B.mod(o, HILF),
          })
        : GBSUEDFORM.FORM[name]
          ? ohneAeste(name)
          : TREES[name] || null;
      if (K && B && B.nach) NACH[B.nach](K);
      if (K && !K.fest) K.gbStufen = treeLeafLevels(K);
    } catch (e) {
      console.warn('Baumform', name, e);
      K = null;
    }
    FORM.set(name, K);
    S.gebaut++;
    S.ms = Math.max(S.ms, Math.round(performance.now() - t0));
    return K;
  }
  const da = name => FORM.has(name);
  // ---------------- what it wears ----------------
  function kleid(L) {
    const K = form(L.form),
      bild = L.bild || null,
      eigen = BAU[L.form] || K.fest ? null : bild, // (a shape grown here has its picture already)
      stoff = K.eigen();
    if (bild && !K.fest && !(BAU[L.form] && bild === 'pine')) stoff.map = getLeafTexture(bild);
    const nenn = bild || BILD[L.form] || (K.strauch ? 'laub_hecke' : 'laub_rund'),
      farbe = stofffarbe(nenn, L.laub);
    stoff.color.setRGB(...farbe);
    let rinde = K.bark;
    if (L.rinde) {
      const [typ, ton, x, y] = L.rinde,
        T = n => getBarkTexture(typ, n, { x, y });
      rinde = patchSV(
        BAUMLICHT.holz(
          new THREE.MeshStandardMaterial({
            color: ton,
            map: T('color'),
            normalMap: T('normal'),
            roughnessMap: T('roughness'),
            aoMap: T('ao'),
            roughness: 1,
            envMapIntensity: 1.1,
            vertexColors: true,
          })
        )
      );
    }
    return {
      stoff,
      grund: stoff.map,
      farbe,
      // (the mean of its leaves as they are shown: what an instance's colour multiplies)
      mittel: BAUMLICHT.satt(GBBAUMREIN.MITTEL[nenn] || GBBAUMREIN.MITTEL.laub_rund, farbe).map((v, i) => v * farbe[i]),
      rinde,
      tiefe: (eigen && TREES[TIEFE[eigen]] && TREES[TIEFE[eigen]].depth) || K.depth,
    };
  }
  return { form, da, kleid, S };
})();
