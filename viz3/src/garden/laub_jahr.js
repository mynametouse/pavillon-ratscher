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
//                    view and in the shadows (garten-jahr: the bare crowns' meshes move to the layer no camera draws – not even an
//                    empty draw call is left of them)
//   the yellow twig  the tree kit's aspen twig is a yellow autumn twig: in spring and summer the kinds that wear it (the aspen, one of
//                    the two hedge bushes) are tinted to the green the same twig has in summer (LAUBREIN.gruen, measured once from
//                    the picture); in October the tint fades and the picture is its own autumn
// The old apple trees are a model of their own (Poly Haven „island_tree_02“: a gnarled trunk with a wind-swept crown of few leaves –
// in June they stood nearly bare). natur-baeume: each wears a crown of leaf sprays that grow on the model's own boughs (garden/baum_apfel.js,
// in the leaf material of the kit's apple kind, garden/trees.js TREES.apple) – one more set of instances of the tree (BAUMREG – felled or
// put right in the garden mode it goes with the tree) that follows the year as kind 'apple'. The model's own large single leaves are
// not drawn (a material of the model alone, found by name).
// Blossom and fruit (LAUBREIN.bild): in their weeks the leaf cards of the garden's fruit trees and hedge shrubs show another picture – the same
// spray in bloom, with apples, cherries, berries – loaded when it is needed first. Those kinds stand in this garden only.
// Bare crowns (LAUBREIN.KAHLREIS): in winter the cards show a bare twig instead of leaves and throw no shadow – before, a bare tree was a few thick
// limbs, the kit's twigs are not drawn beyond 30 m. For all this the garden's own meshes wear a leaf material of their own (K.eigen: the same
// program) – the village, the towns and the planner draw with the kind's, which never changes.
// Every tree is a few days ahead of its kind or behind it: in October one is gold already, its neighbour still green.
// The day is read from the clock once a game day and whenever the date jumps (the garden mode's „Jahreszeit“, the clock's months).
// `?nolaubjahr` keeps the trees as they were built.
// The village's trees (world/ratscher.js – 3D crowns within 100 m, beyond that cards) follow the same date since garten-jahr:
// garden/dorf_jahr.js (DORFJAHR) sets the village's own meshes whenever this module applies a day (folge). It also keeps what V21c
// did here: a quarter of the village's broadleaf trees are the kit's aspen and wore the yellow twig – a golden-brown treeline behind
// the garden in June.
//   LAUBJAHR.setze(doy?)   apply a day of the year (default: the clock's) → true when something changed
//   LAUBJAHR.jetzt()       { doy, kronen, arten: { kind: { phase, sichtbar, anteil, gelb, gruen: tinted green } }, traegt: { kind: 'bluete' |
//                          'frucht' } } (tests)
//   LAUBJAHR.blatt(kind)   what the kind's leaves wear now: the factor on the colours, cards drawn, the colour that shows (tests)
//   LAUBJAHR.dorf()        the village's aspens (DORFJAHR.espen()): { nah: 3D crowns tinted, fern: cards given another picture, art:
//                          the aspen's number among the village's kinds, ersatz: the numbers drawn instead, komp: the tint } (tests)
//   LAUBJAHR.folge(fn)     fn(doy) is called whenever a day is applied (the village's trees, the ground) – returns true when it
//                          changed something; .bildMittel(tex), .gelbesBild(mat), .zwillingNeu(geo): this module's tools for them
import * as THREE from 'three';
import { QS, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { LAGE } from '../core/gartenrahmen.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { TREEG, TREES } from './trees.js';
import { BAUMSPAET } from '../grund/tempo/baum_spaet.js';
import { leafTextureLater } from '../eztree/textures.js'; // natur-baeume
import { BAUMAPFEL } from './baum_apfel.js'; // natur-baeume
import { BAUMKRONE } from './baum_krone.js'; // natur-baeume
import { BAUMLICHT } from './baum_licht.js'; // natur-baeume
import { LAUBREIN } from './laub_jahr_rein.js';
export const LAUBJAHR = (() => {
  const AUS = QS.has('nolaubjahr'),
    KRONE = 'apple crowns';
  // kind → { art, K, farben: [{ attr, base }] the instance colours as built, geos: the twins of its leaf cards, netze: its leaf
  //          meshes, komp: the yellow twig's tint to green | null, mat: the model's own leaf material (the apple model), col, hell,
  //          f: the factor now }
  const ART = new Map(),
    ZW = new Map(), // leaf cards → their twin
    FARB = new Set(); // instance colours taken (the levels of detail share one)
  let TAG = null,
    DOY = null,
    bereit = false;
  const STAND = {},
    TRAEGT = {}, // natur-baeume: kind → 'bluete' | 'frucht'
    S0 = { kronen: 0 },
    FOLGE = [], // garten-jahr: who follows the day (garden/dorf_jahr.js, garden/boden_jahr.js)
    tmp = new THREE.Color();
  const lin = (r, g, b) => tmp.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  // the mean colour of a leaf picture (linear), as it is and with its yellow leaves turned green (LAUBREIN.gruen) – both as the leaf material shows
  // them under the tint `farbe` (natur-baeume: BAUMLICHT.satt); bild: the picture's own
  function bildMittel(tex, farbe) {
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
      if (!n) return null;
      const ton = farbe ? [farbe.r, farbe.g, farbe.b] : undefined,
        bild = roh.map(v => v / n);
      return {
        bild,
        roh: BAUMLICHT.satt(bild, ton),
        gruen: BAUMLICHT.satt(
          gruen.map(v => v / n),
          ton
        ),
      };
    } catch (e) {
      return null;
    }
  }
  const gelbesBild = m => !!(m.map && m.map.image && /aspen_color/i.test(m.map.image.src || m.map.name || ''));
  // the cards of a set of leaves in a shuffled order (a card: two triangles, six entries of the index) – always the same shuffle.
  // Drawing the first share of the index then thins the crown evenly.
  function mische(geo) {
    // (natur-baeume: a shrub's stems lie at the beginning of its mesh – garden/trees.js einNetz – and stay there)
    const holz = geo.userData.holz | 0,
      ix = geo.index.array.subarray(holz),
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
    t.userData.holz = g.userData.holz;
    ZW.set(g, mische(t));
    return t;
  }
  // garten-jahr: a twin for somebody else's meshes of the same cards (the village's trees keep their own days: their own draw range)
  function zwillingNeu(g) {
    if (!g || !g.index) return null;
    const t = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(g.attributes)) t.setAttribute(n, a);
    t.setIndex(g.index.clone());
    if (!g.boundingBox) g.computeBoundingBox();
    if (!g.boundingSphere) g.computeBoundingSphere();
    t.boundingBox = g.boundingBox.clone();
    t.boundingSphere = g.boundingSphere.clone();
    t.name = (g.name || 'leaves') + ' (season, village)';
    return mische(t);
  }
  // a crown of leaves for each of the old apple trees, grown on the model's boughs (BAUMAPFEL): where the tree was built – the site's own
  // place (garden/heute_frueh.js), whatever was put right since –, turned and sized as the model stands
  function apfelKronen() {
    const K = TREES.apple,
      REG = window.BAUMREG;
    if (!K || !K.leaf || !REG) return null;
    const L = [],
      M = new THREE.Matrix4(),
      N = new THREE.Matrix4(),
      P = new THREE.Vector3(),
      Q = new THREE.Quaternion(),
      S = new THREE.Vector3(),
      { min, max } = BAUMAPFEL.STAMM,
      ORIG = (window.HEUTEFIX && window.HEUTEFIX.ORIG) || [],
      lose = new Set();
    for (const [idx, R] of REG) {
      const e = R.inst.find(([im]) => {
        const m = Array.isArray(im.material) ? im.material[0] : im.material;
        return !!m && /^island_tree_02$/i.test(m.name || '');
      });
      if (!e) continue;
      const [im, i] = e;
      if (!im.geometry.boundingBox) im.geometry.computeBoundingBox();
      const gb = im.geometry.boundingBox,
        gr = gb.getSize(new THREE.Vector3());
      im.updateMatrixWorld(true);
      im.getMatrixAt(i, M);
      M.premultiply(im.matrixWorld);
      // the model's mesh lies scaled and moved in the model's own frame (its trunk's box there: STAMM) – taken out again, what is left is how
      // the tree stands
      S.set((max[0] - min[0]) / gr.x, (max[1] - min[1]) / gr.y, (max[2] - min[2]) / gr.z);
      P.set(min[0] - gb.min.x * S.x, min[1] - gb.min.y * S.y, min[2] - gb.min.z * S.z);
      M.multiply(N.compose(P, Q.identity(), S).invert());
      M.decompose(P, Q, S);
      // (its boughs lost some crumbs that hang in the air: the same scale as the trunk's mesh or their own – measured by its box of floats)
      for (const [ast] of R.inst) {
        const m = Array.isArray(ast.material) ? ast.material[0] : ast.material;
        if (!m || !/^island_tree_02_branches$/i.test(m.name || '') || lose.has(ast.geometry)) continue;
        lose.add(ast.geometry);
        if (!ast.geometry.boundingBox) ast.geometry.computeBoundingBox();
        const b = ast.geometry.boundingBox,
          w = 4.2077 / Math.max(1e-6, b.max.x - b.min.x); // (the boughs reach 4.21 m across in the model)
        S0.lose = (S0.lose || 0) + BAUMAPFEL.ohneLose(ast.geometry, [w, w, w]);
      }
      const o = ORIG[idx] ? LAGE.nach(ORIG[idx][0], ORIG[idx][1]) : null; // (lage: the list is kept as drawn)
      L.push({ idx, m: new THREE.Matrix4().compose(o ? P.set(o[0], P.y, -o[1]) : P, Q, S), R });
    }
    if (!L.length) return null;
    const geo = BAUMAPFEL.krone({ gross: 0.44 }),
      look = { aussen: [1.12, 1.05, 0.7], dicht: 1.3 };
    BAUMKRONE.laub(geo, BAUMKRONE.licht(geo, look), look);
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
      mesh.setMatrixAt(j, t.m);
      // each tree a little lighter or darker, yellower or bluer, as the kit's trees are
      const hell = 0.88 + ((t.idx * 0.618) % 1) * 0.2,
        ton = ((t.idx * 0.414) % 1) * 2 - 1;
      mesh.setColorAt(j, tmp.setRGB(hell * (1 + 0.1 * ton), hell * (1 + 0.03 * ton), hell * (1 - 0.14 * ton)));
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
      if (!A.netze.includes(im)) A.netze.push(im);
      if (A.stoff) im.material = A.stoff; // natur-baeume
      im.userData.wirft = im.castShadow;
    }
    const c = im.instanceColor;
    if (c && !FARB.has(c)) {
      FARB.add(c);
      // (natur-baeume: how many days each tree is ahead of its kind or behind it – from its own shade of green as built, the same every time)
      const tage = Array.from({ length: c.count }, (_, i) => {
        const v = Math.sin(c.array[i * 3] * 9171.3 + c.array[i * 3 + 2] * 3313.7) * 43758.5453;
        return Math.round((v - Math.floor(v) - 0.5) * 15);
      });
      A.farben.push({ attr: c, base: Float32Array.from(c.array), tage });
    }
  }
  function sammle() {
    ART.clear();
    const nach = new Map();
    const eine = k => {
      const K = TREES[k];
      if (!K || K.spaeter || !K.leaf || !LAUBREIN.ARTEN[k]) return; // (spaeter: grown when the garden has one of it, then it comes here)
      const B = gelbesBild(K.leaf) ? bildMittel(K.leaf.map, K.leaf.color) : null,
        A = {
          art: k,
          K,
          farben: [],
          geos: [],
          netze: [],
          gelb: !!B,
          roh: B ? B.roh : null,
          komp: B ? B.roh.map((v, i) => THREE.MathUtils.clamp(B.gruen[i] / Math.max(0.004, v), 0.05, 2.6)) : null,
          mat: null,
          f: null,
          grund: K.leaf.map, // the picture of its leaves alone (natur-baeume)
          bild: null,
          stoff: K.eigen ? K.eigen() : K.leaf, // natur-baeume: the material of the garden's own – the kind's is shared, it never changes
          reisig: false,
        };
      ART.set(k, A);
      nach.set(K.leaf, A);
    };
    for (const k of Object.keys(TREES)) eine(k);
    BAUMSPAET.folge(k => (eine(k), setze()));
    // the garden's own trees and bushes (garden/trees.js): within 55 m in TREEG and its groups of the construction phases …
    // (natur-baeume: not those added in the garden mode, there from the last time – gbau/gb_bestand.js lets them follow, always in the same way)
    TREEG.traverse(o => {
      if (o.isInstancedMesh && nach.has(o.material) && !o.geometry.userData.kit) nimm(nach.get(o.material), o);
    });
    // … and the ring beyond, one mesh per kind in the scene itself (a kind's far cards with its depth material: only trees.js does that)
    for (const o of scene.children) {
      if (!o.isInstancedMesh || o.name || !nach.has(o.material)) continue;
      const A = nach.get(o.material);
      if ((o.geometry === A.K.lgFar || (A.K.eins && o.geometry === A.K.eins[1])) && o.customDepthMaterial === A.K.depth)
        nimm(A, o);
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
        netze: [],
        gelb: false,
        roh: null,
        komp: null,
        mat: m,
        col: m.color.clone(),
        // the model's leaves are dark: a lighter green
        hell: [1.25, 1.4, 1.0],
        nie: S0.kronen > 0, // natur-baeume: never drawn – the crown of sprays is there instead
        f: null,
      });
    });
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
  // natur-baeume: a kind's leaf cards show the picture `name` (blossom, fruit, bare twigs) or its leaves alone again (null) – true when it changed
  // at once; a picture not needed before is loaded first, then the day is applied again
  function zeige(A, name) {
    if (A.bild === name) return false;
    const setz = (t, korn) => {
      A.bild = name;
      A.reisig = name === 'laub_reisig';
      A.stoff.map = t;
      if (A.stoff.userData.korn) A.stoff.userData.korn.value = korn;
    };
    if (!name) {
      setz(A.grund, BAUMLICHT.KORN.laub);
      return true;
    }
    let da = false;
    leafTextureLater(name, t => {
      if (da === null) return DOY != null && setze(DOY); // (it came later)
      da = true;
      setz(t, name === 'laub_reisig' ? BAUMLICHT.KORN.reisig : BAUMLICHT.KORN.laub);
    });
    if (!da) da = null;
    return !!da;
  }
  function setze(doy) {
    if (AUS || !bereit) return false;
    const d = doy == null ? doyJetzt() : doy;
    let neu = false,
      schatten = false;
    for (const [k, A] of ART) {
      const Z = LAUBREIN.zustand(d, A.art),
        // (the yellow twig is its own autumn: LAUBREIN.faktor)
        { f, gruen } = LAUBREIN.faktor(Z, A.komp),
        B = A.K ? LAUBREIN.bild(d, A.art) : null, // natur-baeume: blossom, fruit
        laub = Z.anteil; // (… what the leaves alone would be: others follow it – gbau/gb_bestand.js)
      A.laub = f.slice();
      if (B && B.voll && Z.sichtbar) {
        Z.anteil = Math.max(Z.anteil, B.voll);
        // (as bright whatever the kind's tint; its colour the leaf material keeps off the white petals – garden/baum_licht.js)
        const c = A.K.leaf.color;
        f.fill(B.hell / Math.max(0.2, 0.3 * c.r + 0.6 * c.g + 0.1 * c.b));
      }
      if (A.K && zeige(A, !Z.sichtbar ? 'laub_reisig' : B ? B.bild : null)) neu = true;
      // (bare twigs: drawn as soon as their picture is there, in their own colour)
      const reisig = !Z.sichtbar && !!A.reisig;
      if (reisig) {
        const c = A.K.leaf.color,
          t = LAUBREIN.KAHLREIS.arten[A.art] || LAUBREIN.KAHLREIS.ton;
        [c.r, c.g, c.b].forEach((v, i) => (f[i] = t[i] / Math.max(0.2, v)));
      }
      const anders = !A.f || Math.abs(A.f[0] - f[0]) + Math.abs(A.f[1] - f[1]) + Math.abs(A.f[2] - f[2]) > 1e-4;
      // (natur-baeume: each tree by its own days; while its kind is in full green or bare they are all the same)
      const eigen = Z.sichtbar && !(B && B.voll) && (Z.phase !== 'sommer' || Z.f > 0.8);
      if (anders || eigen || A.eigen) {
        A.f = f.slice();
        A.eigen = eigen;
        for (const { attr, base, tage } of A.farben) {
          const a = attr.array;
          let g = f;
          for (let i = 0; i < a.length; i++) {
            if (eigen && i % 3 === 0) g = LAUBREIN.faktor(LAUBREIN.eigen(d, A.art, tage[i / 3]), A.komp).f;
            const v = base[i] * g[i % 3];
            if (Math.abs(a[i] - v) > 1e-5) neu = true;
            a[i] = v;
          }
          attr.needsUpdate = true;
        }
      }
      // how many of the cards are drawn (bare: none)
      for (const g of A.geos) {
        const n = g.userData.laubKarten | 0,
          holz = g.userData.holz | 0,
          anteil = reisig ? LAUBREIN.KAHLREIS.anteil : Z.sichtbar ? Z.anteil : 0,
          zahl = !anteil ? holz : anteil >= 1 ? Infinity : holz + Math.max(1, Math.round(n * anteil)) * 6;
        if (g.drawRange.count !== zahl) {
          g.setDrawRange(0, zahl);
          neu = true;
          schatten = true;
        }
      }
      // garten-jahr: a bare crown without its twigs' picture is not drawn at all (the layer of core/assets.js CULL that no camera draws)
      const lage = Z.sichtbar || reisig ? 1 : 1 << ((window.CULL && window.CULL.BIT) || 29);
      for (const im of A.netze) {
        const l = im.geometry.userData.holz ? 1 : lage; // (a shrub's bare stems stay)
        if (im.layers.mask !== l) {
          im.layers.mask = l;
          neu = true;
        }
        // (bare twigs throw no shadow worth drawing: the winter sun reaches the ground)
        const w = im.userData.wirft && (Z.sichtbar || !!im.geometry.userData.holz);
        if (im.castShadow !== w) {
          im.castShadow = w;
          neu = schatten = true;
        }
      }
      // the apple model's own leaves
      if (A.mat) {
        const c = A.mat.color;
        const da = Z.sichtbar && !A.nie;
        if (A.mat.visible !== da) {
          A.mat.visible = da;
          neu = true;
          schatten = true;
        }
        if (anders) c.setRGB(A.col.r * f[0] * A.hell[0], A.col.g * f[1] * A.hell[1], A.col.b * f[2] * A.hell[2]);
      }
      if (B) TRAEGT[k] = B.was;
      else delete TRAEGT[k];
      STAND[k] = {
        phase: Z.phase,
        sichtbar: Z.sichtbar,
        anteil: Math.round(laub * 100) / 100,
        gelb: Math.round(Z.gelb * 100) / 100,
        gruen,
      };
    }
    DOY = d;
    // garten-jahr: the village's trees and the ground follow the same day
    for (const fn of FOLGE) {
      try {
        if (fn(d)) neu = true;
      } catch (e) {
        console.warn('laub_jahr: folge', e);
      }
    }
    if (neu || schatten) markDirty(schatten);
    return neu || schatten;
  }
  const jetzt = () => ({
    doy: DOY,
    aus: AUS,
    kronen: S0.kronen,
    arten: JSON.parse(JSON.stringify(STAND)),
    traegt: { ...TRAEGT },
  });
  // what a kind's leaves wear now (tests): the factor on its trees' colours, how many cards are drawn of how many, the mean colour
  // of its picture and the colour that shows (picture × the kind's tint × factor; sRGB 0…255) – and what is shared, as built
  function blatt(k) {
    const A = ART.get(k);
    if (!A) return null;
    const F = A.laub || A.f || [1, 1, 1],
      r3 = v => Math.round(v * 1000) / 1000,
      srgb = c => [c.r, c.g, c.b].map(v => Math.round(v * 255)),
      K = A.K;
    let bild = null,
      wirkt = null;
    if (K && A.grund) {
      const B = bildMittel(A.grund, K.leaf.color);
      if (B) {
        const c = new THREE.Color(B.bild[0], B.bild[1], B.bild[2]);
        bild = srgb(c.clone().convertLinearToSRGB());
        c.setRGB(B.roh[0], B.roh[1], B.roh[2]);
        c.multiply(K.leaf.color);
        c.setRGB(c.r * F[0], c.g * F[1], c.b * F[2]);
        wirkt = srgb(c.convertLinearToSRGB());
      }
    }
    return {
      faktor: F.map(r3),
      baeume: A.farben.reduce((n, s) => n + s.attr.count, 0),
      karten: A.geos.map(g => [
        Number.isFinite(g.drawRange.count) ? (g.drawRange.count - (g.userData.holz | 0)) / 6 : g.userData.laubKarten,
        g.userData.laubKarten,
      ]),
      gelb: A.gelb,
      // natur-baeume: bare twigs instead of leaves; the factor as shown (blossom, twigs), the picture now
      reisig: !!A.reisig,
      zeigt: (A.f || [1, 1, 1]).map(r3),
      traegt:
        A.stoff && A.stoff.map && A.stoff.map.image
          ? String(A.stoff.map.image.src || '')
              .split('/')
              .pop()
          : null,
      schatten: A.netze.some(im => im.castShadow && !im.geometry.userData.holz),
      bild,
      wirkt,
      modell: A.mat ? { sichtbar: A.mat.visible, farbe: [A.mat.color.r, A.mat.color.g, A.mat.color.b].map(r3) } : null,
      // shared with the rest of the game: never changed
      geteilt: K
        ? {
            farbe: K.leaf.color.getHex(),
            sichtbar: K.leaf.visible && (!K.depth || K.depth.visible),
            karten: [K.lg, K.lgFar, K.lgFar2].every(g => !g || !Number.isFinite(g.drawRange.count)),
            bild: A.grund ? A.grund.name || (A.grund.image && A.grund.image.src) || '' : '',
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
    });
    KERN.tick(() => {
      if (!bereit) return;
      const t = tagJetzt();
      if (t === TAG) return;
      TAG = t;
      setze();
    }, 'garden/laub_jahr');
  }
  // (V21c's record of the village's aspens, kept by garden/dorf_jahr.js since garten-jahr)
  const dorf = () =>
    window.DORFJAHR && window.DORFJAHR.espen
      ? window.DORFJAHR.espen()
      : { nah: 0, fern: 0, art: null, ersatz: null, komp: null };
  const folge = fn => {
    if (typeof fn === 'function' && !FOLGE.includes(fn)) FOLGE.push(fn);
  };
  // natur-baeume: kit – the tree kit's kinds (tests)
  return {
    setze,
    jetzt,
    blatt,
    dorf,
    folge,
    bildMittel,
    gelbesBild,
    zwillingNeu,
    aus: AUS,
    tag: () => DOY,
    kit: () => TREES,
    stoff: k => (ART.has(k) ? ART.get(k).stoff : TREES[k] ? TREES[k].leaf : null), // natur-baeume: what the garden's own wear (tests)
  };
})();
window.LAUBJAHR = LAUBJAHR;
