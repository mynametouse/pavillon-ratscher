// ===================== garten-realismus (V21a): the garden's trees and bushes wear the season (LAUBJAHR) =====================
// Falko, 10.12.2026: Pflanzen und Bäume sind „noch nicht echt genug“. The trees and hedge bushes of the garden (garden/trees.js) follow
// the game's date: bare in winter, the first fresh leaves in April and May, green in summer, yellow and gold in October, falling in
// November (the days and colours: garden/laub_jahr_rein.js).
// A kind's leaf material and its leaf cards are shared – the garden planner's plants, the village's trees, the towns and the future
// world draw with them and colour them their own way. So nothing shared is changed; only the garden's own leaf meshes are set (the
// instanced meshes garden/trees.js made: in TREEG, in its groups of the construction phases, and the ring beyond 55 m):
//   the colour       each tree's own colour (the instance colour: its brightness as built) times the season's factors
//   how many leaves  the meshes get a twin of their leaf cards – the same vertices, an index of its own in a shuffled order – and
//                    the first share of it is drawn: that thins every crown evenly (leafing out, the fall); bare: none is drawn, in
//                    view and in the shadows
//   the yellow twig  the tree kit's aspen twig is a yellow autumn twig: in spring and summer the kinds that wear it (the aspen, one of
//                    the two hedge bushes) are tinted to the green the same twig has in summer (LAUBREIN.gruen, measured once from
//                    the picture); in October the tint fades and the picture is its own autumn
// The old apple trees are a model of their own (Poly Haven „island_tree_02“: a gnarled trunk with a wind-swept crown of few leaves –
// in June they stood nearly bare). Each gets a crown of leaves over its boughs: the leaf cards of the tree kit's apple kind
// (garden/trees.js TREES.apple, built there as the model's stand-in), sized to the model, one more set of instances of the tree
// (BAUMREG – felled or put right in the garden mode it goes with the tree). The model's own leaves (a material of the model alone,
// found by name) and the crown follow the year as kind 'apple'.
// The day is read from the clock once a game day and whenever the date jumps (the garden mode's „Jahreszeit“, the clock's months).
// `?nolaubjahr` keeps the trees as they were built.
// The village's trees (world/ratscher.js – 3D crowns within 100 m, beyond that cards with pictures of the summer trees) keep their one
// look all year. But a quarter of its broadleaf trees are the kit's aspen and wore the yellow twig: a golden-brown treeline behind
// the garden in June. Its 3D aspens get the same tint to summer green on their leaves, once; its far aspens are drawn with the
// pictures of its other broadleaf trees (a card is bark and leaves in one picture – a tint would turn the pale trunks blue) (V21c).
//   LAUBJAHR.setze(doy?)   apply a day of the year (default: the clock's) → true when something changed
//   LAUBJAHR.jetzt()       { doy, kronen, arten: { kind: { phase, sichtbar, anteil, gelb, gruen: tinted green } } } (tests)
//   LAUBJAHR.blatt(kind)   what the kind's leaves wear now: the factor on the colours, cards drawn, the colour that shows (tests)
//   LAUBJAHR.dorf()        the village's aspens: { nah: 3D crowns tinted, fern: cards given another picture, art: the aspen's number
//                          among the village's kinds, ersatz: the numbers drawn instead, komp: the tint } (tests)
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { QS, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { TREEG, TREES } from './trees.js';
import { LAUBREIN } from './laub_jahr_rein.js';
export const LAUBJAHR = (() => {
  const AUS = QS.has('nolaubjahr'),
    KRONE = 'apple crowns',
    KRONE_AB = 0.3, // the apple trees' crown of leaves begins at this share of the height
    KRONE_LAGEN = [
      // [turned by, drawn out sideways, in height]
      [0, 1.3, 1],
      [2.4, 1.45, 0.92],
    ];
  // kind → { art, K, farben: [{ attr, base }] the instance colours as built, geos: the twins of its leaf cards, komp: the yellow
  //          twig's tint to green | null, mat: the model's own leaf material (the apple model), col, hell, f: the factor now }
  const ART = new Map(),
    ZW = new Map(), // leaf cards → their twin
    FARB = new Set(); // instance colours taken (the levels of detail share one)
  let TAG = null,
    DOY = null,
    bereit = false;
  const STAND = {},
    S0 = { kronen: 0 },
    DORF = { nah: 0, fern: 0, art: null, nadel: null, ersatz: null, komp: null, n: -1 },
    tmp = new THREE.Color();
  const lin = (r, g, b) => tmp.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  // the mean colour of a leaf picture (linear), as it is and with its yellow leaves turned green (LAUBREIN.gruen)
  function bildMittel(tex) {
    const im = tex && tex.image;
    if (!im || !im.width || typeof document === 'undefined') return null;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const q = c.getContext('2d', { willReadFrequently: true });
      q.drawImage(im, 0, 0, 64, 64);
      const p = q.getImageData(0, 0, 64, 64).data,
        roh = [0, 0, 0],
        gruen = [0, 0, 0];
      let n = 0;
      for (let i = 0; i < p.length; i += 4) {
        if (p[i + 3] < 128) continue;
        lin(p[i], p[i + 1], p[i + 2]);
        roh[0] += tmp.r;
        roh[1] += tmp.g;
        roh[2] += tmp.b;
        const g = LAUBREIN.gruen(p[i], p[i + 1], p[i + 2]);
        lin(g[0], g[1], g[2]);
        gruen[0] += tmp.r;
        gruen[1] += tmp.g;
        gruen[2] += tmp.b;
        n++;
      }
      return n ? { roh: roh.map(v => v / n), gruen: gruen.map(v => v / n) } : null;
    } catch (e) {
      return null;
    }
  }
  const gelbesBild = m => !!(m.map && m.map.image && /aspen_color/i.test(m.map.image.src || m.map.name || ''));
  // the cards of a set of leaves in a shuffled order (a card: two triangles, six entries of the index) – always the same shuffle.
  // Drawing the first share of the index then thins the crown evenly.
  function mische(geo) {
    const ix = geo.index.array,
      n = Math.floor(ix.length / 6);
    let s = 20261211;
    const zufall = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      if (i === j) continue;
      for (let k = 0; k < 6; k++) {
        const t = ix[i * 6 + k];
        ix[i * 6 + k] = ix[j * 6 + k];
        ix[j * 6 + k] = t;
      }
    }
    geo.index.needsUpdate = true;
    geo.userData.laubKarten = n;
    return geo;
  }
  // the twin of a set of leaf cards: the same vertices (the attributes themselves – nothing is copied or uploaded twice), an index and
  // a draw range of its own
  function zwilling(g) {
    let t = ZW.get(g);
    if (t) return t;
    if (!g.index) return null;
    t = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(g.attributes)) t.setAttribute(n, a);
    t.setIndex(g.index.clone());
    t.boundingBox = g.boundingBox ? g.boundingBox.clone() : null;
    t.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null;
    t.name = (g.name || 'leaves') + ' (season)';
    ZW.set(g, mische(t));
    return t;
  }
  // a crown of leaves for each of the old apple trees (the model's boughs carry it): where the tree was built – the site's own
  // place (garden/heute_frueh.js), whatever was put right since –, as high as the model, turned by the tree's number. The kit's leaf
  // cards below 30 % of the height are left out (the model's trunk is bare there).
  function apfelKronen() {
    const K = TREES.apple,
      REG = window.BAUMREG;
    if (!K || !K.lg || !K.lg.index || !REG) return null;
    const L = [],
      M = new THREE.Matrix4(),
      P = new THREE.Vector3(),
      Q = new THREE.Quaternion(),
      S = new THREE.Vector3(),
      AUF = new THREE.Vector3(0, 1, 0),
      ORIG = (window.HEUTEFIX && window.HEUTEFIX.ORIG) || [];
    for (const [idx, R] of REG) {
      const e = R.inst.find(([im]) => {
        const m = Array.isArray(im.material) ? im.material[0] : im.material;
        return !!m && /^island_tree_02$/i.test(m.name || '');
      });
      if (!e) continue;
      const [im, i] = e;
      if (!im.geometry.boundingBox) im.geometry.computeBoundingBox();
      const gb = im.geometry.boundingBox;
      im.updateMatrixWorld(true);
      im.getMatrixAt(i, M);
      M.premultiply(im.matrixWorld);
      M.decompose(P, Q, S);
      const o = ORIG[idx] || null;
      // (the model's origin is its middle: its foot from the trunk's own box; the boughs reach a quarter higher than the trunk)
      L.push({
        idx,
        x: o ? o[0] : P.x,
        y: P.y + gb.min.y * S.y,
        z: o ? -o[1] : P.z,
        h: (gb.max.y - gb.min.y) * S.y * 1.25,
        R,
      });
    }
    if (!L.length) return null;
    if (!K.lg.boundingBox) K.lg.computeBoundingBox();
    const top = K.lg.boundingBox.max.y,
      pos = K.lg.attributes.position,
      ix = K.lg.index.array,
      keep = [];
    // two triangles are a card: kept when its middle lies in the crown
    for (let q = 0; q + 5 < ix.length; q += 6) {
      let y = 0;
      for (let k = 0; k < 6; k++) y += pos.getY(ix[q + k]);
      if (y / 6 >= KRONE_AB * top) for (let k = 0; k < 6; k++) keep.push(ix[q + k]);
    }
    // the kit's small tree is slimmer than the old apple trees' spreading crowns: its cards twice, turned against each other and
    // drawn out to the sides
    const eins = K.lg.clone();
    eins.setIndex(keep);
    const geo = BufferGeometryUtils.mergeGeometries(
      KRONE_LAGEN.map(([a, breit, hoch]) => eins.clone().rotateY(a).scale(breit, hoch, breit)),
      false
    );
    eins.dispose();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    geo.name = KRONE;
    // (these cards are the crowns' own: they are their own twin)
    ZW.set(geo, mische(geo));
    const mesh = new THREE.InstancedMesh(geo, K.leaf, L.length);
    mesh.name = KRONE;
    if (K.depth) mesh.customDepthMaterial = K.depth;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.noMerge = true;
    L.forEach((t, j) => {
      const f = t.h / top;
      Q.setFromAxisAngle(AUF, (t.idx * 2.399) % 6.2832);
      M.compose(P.set(t.x, t.y, t.z), Q, S.set(f, f, f));
      mesh.setMatrixAt(j, M);
      // each tree a little lighter or darker, as the kit's trees are
      mesh.setColorAt(j, tmp.setScalar(0.86 + ((t.idx * 0.618) % 1) * 0.2));
      t.R.inst.push([mesh, j]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    TREEG.add(mesh);
    S0.kronen = L.length;
    return mesh;
  }
  // a leaf mesh of the garden taken into its kind: the twin of its cards, its instances' colours as built
  function nimm(A, im) {
    const t = zwilling(im.geometry);
    if (t) {
      im.geometry = t;
      if (!A.geos.includes(t)) A.geos.push(t);
    }
    const c = im.instanceColor;
    if (c && !FARB.has(c)) {
      FARB.add(c);
      A.farben.push({ attr: c, base: Float32Array.from(c.array) });
    }
  }
  function sammle() {
    ART.clear();
    const nach = new Map();
    for (const k of Object.keys(TREES)) {
      const K = TREES[k];
      if (!K || !K.leaf || !LAUBREIN.ARTEN[k]) continue;
      const B = gelbesBild(K.leaf) ? bildMittel(K.leaf.map) : null,
        A = {
          art: k,
          K,
          farben: [],
          geos: [],
          gelb: !!B,
          roh: B ? B.roh : null,
          komp: B ? B.roh.map((v, i) => THREE.MathUtils.clamp(B.gruen[i] / Math.max(0.004, v), 0.05, 2.6)) : null,
          mat: null,
          f: null,
        };
      ART.set(k, A);
      nach.set(K.leaf, A);
    }
    // the garden's own trees and bushes (garden/trees.js): within 55 m in TREEG and its groups of the construction phases …
    TREEG.traverse(o => {
      if (o.isInstancedMesh && nach.has(o.material)) nimm(nach.get(o.material), o);
    });
    // … and the ring beyond, one mesh per kind in the scene itself (a kind's far cards with its depth material: only trees.js does that)
    for (const o of scene.children) {
      if (!o.isInstancedMesh || o.name || !nach.has(o.material)) continue;
      const A = nach.get(o.material);
      if (o.geometry === A.K.lgFar && o.customDepthMaterial === A.K.depth) nimm(A, o);
    }
    // the model of the old apple trees: its leaf materials by name (the model is the apple trees' alone; its cards stay as they are:
    // few, and not cards of two triangles)
    const seen = new Set();
    TREEG.traverse(o => {
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || seen.has(m) || !/island_tree_02_leaves/i.test(m.name || '')) return;
      seen.add(m);
      ART.set('apple:' + seen.size, {
        art: 'apple',
        K: null,
        farben: [],
        geos: [],
        gelb: false,
        roh: null,
        komp: null,
        mat: m,
        col: m.color.clone(),
        // the model's leaves are dark: a lighter green
        hell: [1.25, 1.4, 1.0],
        f: null,
      });
    });
  }
  // the village's aspens (world/ratscher.js). Its 3D crowns with the aspen's leaf material (RATSCHER.mid): their instance colours
  // times the tint to summer green. Its far cards (RATSCHER.trees, the kind of each instance in aKind): those of the aspen's kind
  // get the picture of another broadleaf kind (not the pine's). Each mesh once; looked at again when the village has built more.
  const DORF_DA = new WeakSet();
  function dorfEspen() {
    const R = window.RATSCHER,
      K = TREES.aspen;
    if (!R || !K || !K.leaf || !Array.isArray(R.mid) || !Array.isArray(R.trees)) return;
    const n = R.mid.length + R.trees.length;
    if (n === DORF.n) return;
    DORF.n = n;
    if (!DORF.komp) {
      const B = gelbesBild(K.leaf) ? bildMittel(K.leaf.map) : null;
      if (!B) return;
      DORF.komp = B.roh.map((v, i) => THREE.MathUtils.clamp(B.gruen[i] / Math.max(0.004, v), 0.05, 2.6));
    }
    const f = DORF.komp;
    let neu = false;
    for (const im of R.mid) {
      const c = im.isInstancedMesh && im.material === K.leaf ? im.instanceColor : null;
      if (!c || FARB.has(c)) continue;
      FARB.add(c);
      const a = c.array;
      for (let i = 0; i < a.length; i++) a[i] *= f[i % 3];
      c.needsUpdate = true;
      DORF.nah += c.count;
      neu = true;
    }
    // the aspen's and the pine's numbers among the village's kinds: those of a tree whose 3D bark is the kind's (the village's
    // list: oak, ash, oak, aspen, pine)
    if (DORF.art == null) {
      const nr = (Kx, sonst) => {
        const r =
          Kx && (R.treeRecs || []).find(t => t.inst && t.inst[0] && t.inst[0][0] && t.inst[0][0].material === Kx.bark);
        return r ? r.kind : sonst;
      };
      DORF.art = nr(K, 3);
      DORF.nadel = nr(TREES.pine, 4);
    }
    for (const im of R.trees) {
      const k = im.isInstancedMesh && im.geometry ? im.geometry.attributes.aKind : null;
      if (!k || DORF_DA.has(im)) continue;
      DORF_DA.add(im);
      if (!DORF.ersatz) {
        const da = new Set();
        for (const q of R.trees) {
          const kq = q.geometry && q.geometry.attributes.aKind;
          if (kq) for (let i = 0; i < kq.count; i++) da.add(Math.round(kq.getX(i)));
        }
        DORF.ersatz = [...da].filter(v => v !== DORF.art && v !== DORF.nadel).sort((x, y) => x - y);
      }
      if (!DORF.ersatz.length) continue;
      let m = 0;
      for (let i = 0; i < k.count; i++) {
        if (Math.round(k.getX(i)) !== DORF.art) continue;
        k.setX(i, DORF.ersatz[(i * 7 + 3) % DORF.ersatz.length]);
        m++;
      }
      if (m) {
        k.needsUpdate = true;
        DORF.fern += m;
        neu = true;
      }
    }
    if (neu) markDirty();
  }
  // the game's day: the clock's day and the date's offset (the clock window and the garden mode's „Jahreszeit“ set the date by DN.e0)
  const tagJetzt = () => (Number(DN.e0) || 0) + Math.floor(CLOCK.t / 1440);
  function doyJetzt() {
    try {
      return LAUBREIN.doy(new Date((DN.jdOf(CLOCK.t) - 2440587.5) * 864e5));
    } catch (e) {
      return 160;
    }
  }
  function setze(doy) {
    if (AUS || !bereit) return false;
    const d = doy == null ? doyJetzt() : doy;
    let neu = false,
      schatten = false;
    for (const [k, A] of ART) {
      const Z = LAUBREIN.zustand(d, A.art);
      let f = Z.farbe,
        gruen = false;
      if (A.komp) {
        if (Z.phase === 'herbst') {
          // the yellow twig is its own autumn: the green tint fades as the colour turns, browner as the leaves fall
          const g = Z.gelb,
            br = 1 - Z.anteil;
          f = [
            (A.komp[0] + (1 - A.komp[0]) * g) * (1 - 0.18 * br),
            (A.komp[1] + (1 - A.komp[1]) * g) * (1 - 0.36 * br),
            (A.komp[2] + (1 - A.komp[2]) * g) * (1 - 0.4 * br),
          ];
          gruen = g < 0.5;
        } else {
          f = [A.komp[0] * Z.farbe[0], A.komp[1] * Z.farbe[1], A.komp[2] * Z.farbe[2]];
          gruen = true;
        }
      }
      const anders = !A.f || Math.abs(A.f[0] - f[0]) + Math.abs(A.f[1] - f[1]) + Math.abs(A.f[2] - f[2]) > 1e-4;
      if (anders) {
        A.f = f.slice();
        for (const { attr, base } of A.farben) {
          const a = attr.array;
          for (let i = 0; i < a.length; i++) a[i] = base[i] * f[i % 3];
          attr.needsUpdate = true;
        }
        neu = true;
      }
      // how many of the cards are drawn (bare: none)
      for (const g of A.geos) {
        const n = g.userData.laubKarten | 0,
          zahl = !Z.sichtbar ? 0 : Z.anteil >= 1 ? Infinity : Math.max(1, Math.round(n * Z.anteil)) * 6;
        if (g.drawRange.count !== zahl) {
          g.setDrawRange(0, zahl);
          neu = true;
          schatten = true;
        }
      }
      // the apple model's own leaves
      if (A.mat) {
        const c = A.mat.color;
        if (A.mat.visible !== Z.sichtbar) {
          A.mat.visible = Z.sichtbar;
          neu = true;
          schatten = true;
        }
        if (anders) c.setRGB(A.col.r * f[0] * A.hell[0], A.col.g * f[1] * A.hell[1], A.col.b * f[2] * A.hell[2]);
      }
      STAND[k] = {
        phase: Z.phase,
        sichtbar: Z.sichtbar,
        anteil: Math.round(Z.anteil * 100) / 100,
        gelb: Math.round(Z.gelb * 100) / 100,
        gruen,
      };
    }
    DOY = d;
    if (neu || schatten) markDirty(schatten);
    return neu || schatten;
  }
  const jetzt = () => ({ doy: DOY, aus: AUS, kronen: S0.kronen, arten: JSON.parse(JSON.stringify(STAND)) });
  // what a kind's leaves wear now (tests): the factor on its trees' colours, how many cards are drawn of how many, the mean colour
  // of its picture and the colour that shows (picture × the kind's tint × factor; sRGB 0…255) – and what is shared, as built
  function blatt(k) {
    const A = ART.get(k);
    if (!A) return null;
    const F = A.f || [1, 1, 1],
      r3 = v => Math.round(v * 1000) / 1000,
      srgb = c => [c.r, c.g, c.b].map(v => Math.round(v * 255)),
      K = A.K;
    let bild = null,
      wirkt = null;
    if (K && K.leaf.map) {
      const B = A.roh ? { roh: A.roh } : bildMittel(K.leaf.map);
      if (B) {
        const c = new THREE.Color(B.roh[0], B.roh[1], B.roh[2]);
        bild = srgb(c.clone().convertLinearToSRGB());
        c.multiply(K.leaf.color);
        c.setRGB(c.r * F[0], c.g * F[1], c.b * F[2]);
        wirkt = srgb(c.convertLinearToSRGB());
      }
    }
    return {
      faktor: F.map(r3),
      baeume: A.farben.reduce((n, s) => n + s.attr.count, 0),
      karten: A.geos.map(g => [
        Number.isFinite(g.drawRange.count) ? g.drawRange.count / 6 : g.userData.laubKarten,
        g.userData.laubKarten,
      ]),
      gelb: A.gelb,
      bild,
      wirkt,
      modell: A.mat ? { sichtbar: A.mat.visible, farbe: [A.mat.color.r, A.mat.color.g, A.mat.color.b].map(r3) } : null,
      // shared with the rest of the game: never changed
      geteilt: K
        ? {
            farbe: K.leaf.color.getHex(),
            sichtbar: K.leaf.visible && (!K.depth || K.depth.visible),
            karten: [K.lg, K.lgFar, K.lgFar2].every(g => !g || !Number.isFinite(g.drawRange.count)),
            bild: K.leaf.map ? K.leaf.map.name || (K.leaf.map.image && K.leaf.map.image.src) || '' : '',
          }
        : null,
    };
  }
  if (!AUS) {
    whenLoaded(() => {
      let kronen = null;
      try {
        kronen = apfelKronen();
      } catch (e) {
        console.warn('laub_jahr: apple crowns', e);
      }
      sammle();
      if (kronen && !ART.has('apple')) console.warn('laub_jahr: the apple crowns have no kind');
      bereit = true;
      TAG = tagJetzt();
      setze();
      try {
        dorfEspen();
      } catch (e) {
        console.warn('laub_jahr: the village aspens', e);
      }
    });
    KERN.tick(() => {
      if (!bereit) return;
      dorfEspen();
      const t = tagJetzt();
      if (t === TAG) return;
      TAG = t;
      setze();
    }, 'garden/laub_jahr');
  }
  const dorf = () => ({
    nah: DORF.nah,
    fern: DORF.fern,
    art: DORF.art,
    ersatz: DORF.ersatz ? DORF.ersatz.slice() : null,
    komp: DORF.komp ? DORF.komp.slice() : null,
  });
  return { setze, jetzt, blatt, dorf };
})();
window.LAUBJAHR = LAUBJAHR;
