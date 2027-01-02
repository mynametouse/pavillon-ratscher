// ===================== garden planner 4: the planned plants in the 3D garden (GP3D) =====================
// Nothing at start: the group, the shapes and the instanced meshes are made on the first sync. V55: a tree or shrub has the shape, the leaves and the bark of its
// kind (gplan/gp_gehoelz_rein.js says which, gplan/gp_gehoelz.js draws them, near and far); perennials and ground cover without a picture of their own are a low
// clump of a bush (kraut). Their materials are made the way the garden's are, so the shader programs are the ones the garden already has (tested:
// test/gartenplaner.py). Foliage, spring and autumn colour through the instance colour (like the garden trees), bare twigs in winter; blossom and fruit as small
// dots on the leaf cards of the crown, in the material of the books in the bungalow (garden/garten_kit.js bookMesh: plain + instance colour). Trunks of trees
// from 5 years on stop the walker (COL).
// Planting in the game (gplan/gplan_game.js): the hole with its heap of soil, the vole basket, the stake, the tree disc or the mulch – simple
// shapes in that same material with instance colours; plants in containers (the nursery, the stock) stand on pots of it.
import * as THREE from 'three';
import { scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { COL } from '../core/geo.js';
import { BAUMLICHT } from '../garden/baum_licht.js'; // v26-blick
import { buildTreeKind, thinCards, TREES } from '../garden/trees.js';
import { rebuildGrids } from '../game/walkable.js';
import { GPMODEL as M } from './gplan_model.js';
import { GPBLFORM } from './gp_bluete_form.js';
import { GPBLNAH } from './gp_bluete_nah.js'; // v26-blick
import { ARTENNEU } from '../grund/klima/arten_neu.js'; // V54
import { GPHOLZ } from './gp_gehoelz.js'; // V55
import { GPGEHOELZ } from './gp_gehoelz_rein.js';
export const GP3D = (() => {
  const S = { built: false, G: null, kinds: {}, meshes: {}, ncol: 0, stats: {}, karten: null, kartenCode: null };
  // garten-pflanzen (V20s), natur-stauden: the perennials, herbs, vegetables, bulbs and ground covers of the plan stand as the plants of the planned beds do
  // (gbau/gb_staude.js: small models near, their pictures far; window.GBKARTEN loads later). Two kinds without a model of their own borrow the
  // nearest in look: columbine – cranesbill, garlic – the leek. (k_…: the names of the kitchen
  // plants in gplan/gp_ernte_arten.js, known to GBSTAUDE as well)
  const KARTE = {
    'beinwell-bocking-14': 'k_beinwell',
    schnittlauch: 'schnittlauch',
    narzisse: 'narzisse',
    baerlauch: 'baerlauch',
    kapuzinerkresse: 'kapuzinerkresse',
    schafgarbe: 'schafgarbe',
    rhabarber: 'rhabarber',
    walderdbeere: 'erdbeere',
    weissklee: 'weissklee',
    waldmeister: 'waldmeister',
    knoblauch: 'lauch',
    gartenerdbeere: 'k_erdbeere',
    tomate: 'tomate',
    buschbohne: 'buschbohne',
    erbse: 'erbse',
    zucchini: 'zucchini',
    kuerbis: 'kuerbis',
    kartoffel: 'kartoffel',
    moehre: 'moehre',
    zwiebel: 'zwiebel',
    pfluecksalat: 'k_salat',
    mangold: 'mangold',
    gruenkohl: 'gruenkohl',
    lauch: 'lauch',
    petersilie: 'petersilie',
    dill: 'dill',
    thymian: 'thymian',
    salbei: 'k_salbei',
    rosmarin: 'rosmarin',
    minze: 'minze',
    liebstoeckel: 'liebstoeckel',
    lavendel: 'lavendel',
    ringelblume: 'ringelblume',
    sonnenblume: 'sonnenblume',
    phlox: 'phlox',
    sonnenhut: 'sonnenhut_rot',
    akelei: 'storchschnabel',
    // v27-wissen: the new plants of the forest garden (v27-arten: with a model of their own where another plant stood for them, gbau/gb_gruen_arten.js)
    'ewiger-kohl': 'gruenkohl',
    'guter-heinrich': 'guter_heinrich',
    topinambur: 'topinambur',
    meerrettich: 'meerrettich',
    pastinake: 'pastinake',
    'dicke-bohne': 'dicke_bohne',
    feuerbohne: 'feuerbohne',
    winterheckenzwiebel: 'heckenzwiebel',
    etagenzwiebel: 'etagenzwiebel',
    sauerampfer: 'sauerampfer',
    suessdolde: 'suessdolde',
    knoblauchsrauke: 'knoblauchsrauke',
    brennnessel: 'brennnessel',
    giersch: 'giersch',
    pimpinelle: 'pimpinelle',
    kuemmel: 'kuemmel',
    maedesuess: 'maedesuess',
    rotklee: 'rotklee',
    zaunwicke: 'zaunwicke',
    suesslupine: 'rittersporn',
    gundermann: 'gundermann',
    taubnessel: 'taubnessel',
    taglilie: 'taglilie',
    funkie: 'funkie',
    fetthenne: 'fetthenne',
    lungenkraut: 'lungenkraut',
    schluesselblume: 'schluesselblume',
    straussenfarn: 'farn',
    beetrose: 'rose', // V54 (a shrub by its data, but no bush: the bed's own rose)
  };
  // V54: the sixty plants found for the general planner say themselves which model comes nearest (docs/BASIS.md: one library for both)
  for (const a of ARTENNEU.arten)
    if (/^(staude|gras|zwiebel)$/.test(a.darstellung.typ) && !KARTE[a.id]) KARTE[a.id] = ARTENNEU.mehr[a.id].modell;
  let kartenWarten = false;
  const m4 = new THREE.Matrix4(),
    mB = new THREE.Matrix4(), // v26-blick
    mH = new THREE.Matrix4(), // V55: the boughs, whatever the leaves do
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    xAxis = new THREE.Vector3(1, 0, 0),
    q2 = new THREE.Quaternion(),
    v4 = new THREE.Vector3(),
    sc = new THREE.Vector3(),
    v3 = new THREE.Vector3(),
    col = new THREE.Color(),
    tmp = new THREE.Color(),
    ref = new THREE.Color('#6b8a3a');
  // own kinds, built on first use (the garden's kinds are taken as they are)
  const OWN = {
    // perennials, ground cover, bulbs: a low, leafy clump
    kraut: {
      key: 'gp-kraut',
      preset: 'Bush 2',
      seed: 913,
      raum: false,
      tint: 0xc9d6a0,
      mod: o => {
        o.leaves.count = 24;
        o.leaves.size = 2.5;
      },
    },
  };
  function kind(k) {
    if (S.kinds[k]) return S.kinds[k];
    let K = null;
    if (OWN[k]) {
      try {
        K = buildTreeKind(OWN[k]);
      } catch (e) {
        console.warn('Gartenplaner: Baumart', k, e);
      }
    } else K = TREES[k] || null;
    if (!K) K = TREES.ash || TREES.oakA || null;
    if (K && !K.gpLeaf) K.gpLeaf = K.lg.index && K.lg.index.count > 24000 ? thinCards(K.lg, 0.6, 1.25) : K.lg;
    return (S.kinds[k] = K);
  }
  const shapeOf = p => {
    if (KARTE[p.id]) return 'herb';
    const t = p.darstellung && p.darstellung.typ;
    if (t === 'laubbaum' || t === 'obstbaum' || t === 'nadelbaum') return 'tree';
    if (t === 'strauch' || t === 'kletter') return 'bush';
    if (!t) return M.isTree(p) ? 'tree' : p.schicht === 'strauch' ? 'bush' : 'herb';
    return 'herb';
  };
  function im(geo, mat, cap, colour, depth) {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.count = 0;
    if (colour) m.setColorAt(0, col.setRGB(1, 1, 1));
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.noMerge = true;
    if (depth) m.customDepthMaterial = depth;
    S.G.add(m);
    return m;
  }
  function build() {
    if (S.built) return !!S.G;
    S.built = true;
    const base = TREES.oakA || TREES.ash || Object.values(TREES)[0];
    if (!base) return false;
    S.G = new THREE.Group();
    S.G.name = 'gplan';
    S.G.userData.noMerge = true;
    scene.add(S.G);
    S.dotMat = plain({ roughness: 0.7 });
    S.dotGeo = new THREE.IcosahedronGeometry(1, 1); // (v25-sinn: a berry is round)
    return true;
  }
  // an instanced mesh per slot, made anew with twice the room when more plants are planned
  function slot(name, cap, make) {
    const cur = S.meshes[name];
    if (cur && cur.instanceMatrix.count >= cap) return cur;
    if (cur) {
      S.G.remove(cur);
      cur.dispose();
    }
    return (S.meshes[name] = make(Math.max(8, cap * 2)));
  }
  const done = m => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  };
  // mean colour of a kind's leaf picture times its material colour (linear) – what the instance colour multiplies
  function avgOf(K, mat) {
    if (K && K.gpAvg) return K.gpAvg;
    const img = mat.map && mat.map.image;
    if (!img || !img.width) return ref;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data;
      let r = 0,
        gg = 0,
        b = 0,
        n = 0;
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3] > 128) {
          r += d[i];
          gg += d[i + 1];
          b += d[i + 2];
          n++;
        }
      if (!n) return ref;
      const a = new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
      // (v26-blick: as the leaf material shows it, with a part of its saturation gone – reckoned without that, every planned shrub turned a dusty blue-green)
      a.setRGB(...BAUMLICHT.satt(a.toArray(), mat.color.toArray())).multiply(mat.color);
      if (K) K.gpAvg = a;
      return a;
    } catch (e) {
      return ref;
    }
  }
  // v25-blick: the greens of the plant database are picked from a palette – with so little red in them that a tree under the blue sky turned turquoise. A
  // living leaf keeps about half as much red as green and little blue; what is really blue-grey (lavender, rosemary) stays, a needle half
  function lebend(c, nadel) {
    if (!(c.g > c.r) || !(c.g > c.b)) return;
    if (!nadel && c.b > c.r * 1.08) return;
    c.r = Math.max(c.r, c.g * (nadel ? 0.5 : 0.54));
    c.b = Math.min(c.b, c.g * (nadel ? 0.44 : 0.27));
    // (v26-blick: and none is as pure a green as a palette's: a fifth grey, then it stands beside the garden's own trees as one of them)
    const l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b;
    c.setRGB(l + 0.8 * (c.r - l), l + 0.8 * (c.g - l), l + 0.8 * (c.b - l));
  }
  // V55: … and they are the colours of leaves, not of crowns: a currant came out as pale as a lettuce, a beech almost black. A crown in June is as dark as the
  // garden's own trees are (gbau/gb_baumart_rein.js LOOK: 0.09 to 0.2), the lighter and the darker ones less far apart
  function krone(c) {
    const l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b;
    // (a purple plum, a copper beech: only a green crown gets lighter, theirs turned scarlet)
    c.multiplyScalar(Math.min(c.r > c.g ? 1 : 9, (0.135 * (l / 0.135) ** 0.55) / Math.max(0.01, l)));
  }
  // instance colour that turns the leaf picture (mean avg) towards a target colour
  // (hell: how many times brighter than the picture at most – V54: petals are brighter than any leaf)
  function tint(hex, avg, k = 1, blatt = 0, hell = 4) {
    col.set(hex);
    if (blatt) lebend(col, blatt === 2);
    if (blatt) krone(col);
    // (V55: a purple plum is not green at all: down to a tenth of the picture, not to a third)
    const r = Math.max(0.1, col.r / Math.max(0.01, avg.r)),
      g = Math.max(0.1, col.g / Math.max(0.01, avg.g)),
      b = Math.max(0.1, col.b / Math.max(0.01, avg.b));
    // (v26-blick: too bright for the picture – darker as a whole. Each channel cut off by itself lost the hue: in April fruit trees came out bluish,
    // in October every planned tree was green instead of ochre)
    return col.setRGB(r, g, b).multiplyScalar(k * Math.min(1, hell / Math.max(r, g, b)));
  }
  // foliage of the month: the plant's own green, fresh light green while budding, its autumn colour
  function leafColour(p, s, seed, avg) {
    const C = M.colours(p, s.month),
      k = 0.92 + 0.14 * M.hash01(seed + 'c'),
      silber = s.leaf === 'voll' && shapeOf(p) !== 'herb' && GPGEHOELZ.wie(p).silber,
      // V54: a cherry grown for its flowers, a forsythia: in April the crown has the colour of its blossom, the leaves come after it
      decke = s.bloom && C.bloom ? GPBLFORM.wie(p.id).decke || 0 : 0;
    if (silber) return tint(C.leaf, avg, k);
    if (decke) return tint('#' + tmp.set(C.leaf).lerp(new THREE.Color(C.bloom), decke).getHexString(), avg, k, 0, 9);
    if (s.leaf === 'austrieb')
      return tint('#' + tmp.set(C.leaf).lerp(new THREE.Color('#b9d97a'), 0.45).getHexString(), avg, k, 1);
    if (s.leaf === 'herbst') return tint(C.leaf, avg, k, 0, 7);
    return tint(C.leaf, avg, k, p.darstellung && p.darstellung.typ === 'nadelbaum' ? 2 : 1);
  }
  // V55: the month in which a fruit tree is all blossom (gbau/gb_baumart_rein.js LOOK bl.voll: the garden's own do the same) – apple and apricot in the second of
  // their months, the rest in the first. A quince or a medlar has single large flowers among its leaves, a peach pink ones: those hang on the twigs as ever
  const VOLL =
    /^(apfel|wildapfel|zierapfel|aprikose|birne|zwetsche|mirabelle|reneklode|suesskirsche|sauerkirsche|vogelkirsche)/;
  function vollBluete(p, s) {
    if (!s.bloom || !VOLL.test(p.id)) return false;
    const [a, b] = p.bluete.monate;
    return s.month === (/apfel|aprikose/.test(p.id) ? b : a);
  }
  // … and what has a picture of its own for that time: an almond on bare wood, a bougainvillea in its bracts all summer
  const eigeneBluete = (p, s) => {
    const v = s.bloom && GPGEHOELZ.wie(p).voll;
    return !!v && M.inMonths(s.month, v[1]);
  };
  // how large the crown of leaves is drawn while they come and fall (v26-blick: in April at 0.93 instead of 0.85 – the boughs stuck out of it like spears)
  const laubMass = k => (k <= 0.01 ? 0 : 1 - 0.3 * (1 - k) * (1 - k));
  const WAHL = new Map(); // natur-jahre
  // v26-blick: where blossom sits: near the tips of the outer twigs, where one sees it (any card's middle, as for fruit, hides three of four flowers inside the
  // crown). For each of some 700 cards: how many of all the others lie before it, seen from outside; the free ones, well mixed: [x, y, z …] in the leaves' own space
  // (V55: only those before which there is nothing – of a dense crown's freest two fifths most were hidden still; and nothing blooms on the leaves that lie on the ground)
  function spitzen(geo) {
    if (geo.userData.gpSpitzen) return geo.userData.gpSpitzen;
    const idx = geo.index ? geo.index.array : null,
      P = geo.attributes.position,
      n = Math.floor((idx ? idx.length : P.count * 1.5) / 6),
      step = Math.max(1, Math.floor(n / 700)),
      Q = new Float32Array(n * 3),
      B = new Float32Array(n), // how wide the card is
      c = [0, 0, 0],
      W = [];
    for (let k = 0; k < n; k++) {
      const i = idx ? idx[k * 6] : k * 4; // (eztree/tree.js generateLeaf: 0 and 3 are the corners at the tip, 1 and 2 those at the foot)
      for (let d = 0; d < 3; d++) {
        const a = P.getComponent(i, d),
          b = P.getComponent(i + 3, d);
        Q[k * 3 + d] = 0.4 * (a + b) + 0.1 * (P.getComponent(i + 1, d) + P.getComponent(i + 2, d));
        c[d] += Q[k * 3 + d] / n;
        B[k] += (a - b) * (a - b);
      }
      B[k] = Math.sqrt(B[k]);
    }
    if (!geo.boundingBox) geo.computeBoundingBox();
    const y0 = Math.max(0, geo.boundingBox.min.y),
      yb = y0 + 0.24 * (geo.boundingBox.max.y - y0);
    for (let a = 0; a < n; a += step) {
      const x = Q[a * 3],
        y = Q[a * 3 + 1],
        z = Q[a * 3 + 2],
        l = Math.hypot(x - c[0], y - c[1], z - c[2]) || 1,
        ux = (x - c[0]) / l,
        uy = (y - c[1]) / l,
        uz = (z - c[2]) / l;
      if (y < yb) continue;
      let f = 0;
      for (let b = 0; b < n; b++) {
        const ex = Q[b * 3] - x,
          ey = Q[b * 3 + 1] - y,
          ez = Q[b * 3 + 2] - z,
          s = ex * ux + ey * uy + ez * uz,
          w = 0.45 * B[b];
        if (s > 0.33 * w && ex * ex + ey * ey + ez * ez - s * s < w * w) f++;
      }
      W.push([f, a / step, a]);
    }
    W.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const frei = W.filter(w => !w[0]).length,
      L = W.slice(0, Math.max(1, Math.min(frei < 60 ? 60 : frei, Math.round(W.length * 0.4))));
    L.sort((a, b) => ((a[1] * 0.618034) % 1) - ((b[1] * 0.618034) % 1));
    geo.userData.gpKarte = B.reduce((a, b) => a + b, 0) / n;
    const orte = L => new Float32Array(L.flatMap(w => [...Q.subarray(w[2] * 3, w[2] * 3 + 3)]));
    geo.userData.gpKahl = orte(W.sort((a, b) => ((a[1] * 0.618034) % 1) - ((b[1] * 0.618034) % 1))); // (without leaves nothing hides them)
    return (geo.userData.gpSpitzen = orte(L));
  }
  // n bunches on them, in world space through the leaves' matrix, a little out from the middle of the crown (x, y, z)
  function blueten(out, geo, mat, n, size, hex, seed, [cx, cy, cz], mind = 0.03, kahl = false) {
    const C = (spitzen(geo), kahl ? geo.userData.gpKahl : geo.userData.gpSpitzen),
      nc = C.length / 3,
      los = Math.floor(M.hash01(seed + 'b') * nc),
      // (a tenth of a card before it)
      vor = Math.max(mind, 0.07 * (geo.userData.gpKarte || 0) * Math.hypot(...[4, 5, 6].map(k => mat.elements[k])));
    for (let i = 0; i < Math.min(n, nc); i++) {
      const j = (los + i) % nc;
      v3.set(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]).applyMatrix4(mat);
      const l = vor / (Math.hypot(v3.x - cx, v3.y - cy, v3.z - cz) || 1);
      out.push([
        v3.x + (v3.x - cx) * l,
        v3.y + (v3.y - cy) * l,
        v3.z + (v3.z - cz) * l,
        size * (0.8 + 0.4 * ((j * 0.618034) % 1)),
        hex,
      ]);
    }
  }
  // fruit: n dots on the leaf cards of the crown (deterministic), in world space through the plant's matrix (V55: where one sees them, like the blossom – on any
  // card, as before, nine of ten hung inside a leafy bush: a currant in July bore nothing)
  function dotsOn(out, geo, mat, n, size, hex, seed) {
    const C = spitzen(geo),
      nc = C.length / 3;
    if (!nc) return;
    // natur-jahre: which cards, how large – drawn by lot once per plant (the time-lapse asks every frame)
    let W = WAHL.get(seed);
    if (!W || W.length < n * 2) {
      W = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        W[i * 2] = M.hash01(seed + ':' + i);
        W[i * 2 + 1] = 0.8 + 0.4 * M.hash01(seed + 's' + i);
      }
      if (WAHL.size > 1500) WAHL.clear();
      WAHL.set(seed, W);
    }
    for (let i = 0; i < n; i++) {
      const j = Math.floor(W[i * 2] * nc);
      v3.set(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]).applyMatrix4(mat);
      out.push([v3.x, v3.y, v3.z, size * W[i * 2 + 1], hex]);
    }
  }
  // the plan in 3D. list: [{ p, x, y, age (null: not in the ground in the year shown), seed, vis (the plant stands; default true), picked
  // (harvested this year: no fruit), parts ({ w, hole, korb, pfahl, disc, mulch } round a plant in the ground) }];
  // o: { month, pots: [{ p, x, y, z, seed }] plants at planting size in containers (the pot's foot at z) }
  function sync(list, o = {}) {
    const pots = o.pots || [],
      live = list.filter(e => e.vis !== false && e.age !== null),
      props = list.filter(e => e.parts);
    if (!live.length && !props.length && !pots.length) {
      if (S.G) S.G.visible = false;
      setCols([]);
      S.stats = { trees: 0, bushes: 0, dots: 0, cols: 0, parts: 0, pots: 0 };
      markDirty(true);
      return;
    }
    if (!build()) return;
    S.G.visible = true;
    if (!o.flott && window.GGERNTE) GGERNTE.sitzeNeu(); // natur-ernte
    const month = o.month || 6;
    const kraut = [],
      holz = [], // V55: trees and shrubs
      dots = [],
      bl = [], // the plants in bloom: { … L: their bunches } (gplan/gp_bluete_nah.js)
      cols = [],
      potList = [],
      karten = [],
      kueche = []; // natur-ernte
    // a plant in a container: planting size, standing on its pot
    for (const c of pots) {
      const pot = potSize(c.p);
      potList.push([c.x, c.y, c.z, pot]);
      live.push({ p: c.p, x: c.x, y: c.y, z0: c.z + pot.h * 0.92, age: 0, seed: c.seed, pot: true, picked: true });
    }
    const KUE = window.GBGRUEN3D && window.GPKUECHE; // natur-ernte
    for (const e of live) {
      const p = e.p,
        s = M.sizeAt(p, e.age, e.seed),
        se = M.season(p, month),
        z0 = e.z0 !== undefined ? e.z0 : KERN.ground(e.x, e.y),
        sh = shapeOf(p);
      // natur-jahre: pressed by its neighbours a plant stays smaller; between two months the leaves are between, too
      if (e.kraft < 1) {
        s.h *= 0.5 + 0.5 * e.kraft;
        s.w *= e.kraft;
      }
      if (o.monatF) {
        const m0 = Math.floor(o.monatF),
          k0 = M.season(p, ((m0 + 11) % 12) + 1).k,
          k1 = M.season(p, (m0 % 12) + 1).k;
        se.k = k0 + (k1 - k0) * (o.monatF - m0);
      }
      // natur-ernte: the kitchen garden as real small plants (gp_ernte_arten.js, built by the plant builder of the free beds)
      if (sh === 'herb' && KUE && KUE.fuer(p.id, KARTE[p.id])) {
        kueche.push({ e, s, z0 });
        continue;
      }
      // a perennial with a picture of the bed atlas: its picture of the day (it knows the year itself)
      const GK = window.GBKARTEN;
      if (sh === 'herb' && KARTE[p.id] && GK) {
        if (GK.bereit) {
          // natur-ernte: what was pulled is missing, what was cut is shorter (gg/gg_ernte.js)
          const da = !o.flott && !e.pot && window.GGERNTE ? GGERNTE.rest(e) : 1;
          if (da <= 0) continue;
          s.h *= da;
          karten.push({ e, s, z0, art: KARTE[p.id] });
          continue;
        }
        if (!kartenWarten) {
          kartenWarten = true;
          GK.lade().then(() => view3dNeu && view3dNeu());
        }
      }
      // perennials that die back: gone in winter, low while budding
      if (sh === 'herb') {
        if (se.k <= 0) continue;
        s.h *= 0.35 + 0.65 * se.k;
      }
      (sh === 'herb' ? kraut : holz).push({ e, s, se, z0, sh, c: M.crown(p, s) });
      if (sh === 'tree' && e.age >= 5 && !e.pot) cols.push([e.x, e.y, Math.max(0.08, M.crown(p, s).tr)]);
    }
    // one plant: its boughs and its leaves (setze), blossom and fruit on its leaf cards. K: { H, R, gpLeaf: the cards, avg: their mean colour }
    const eine = (K, { e, s, se, z0, sh, c }, setze) => {
      // a climber grows up a wall or a trellis: narrow and tall
      const climb = e.p.darstellung && e.p.darstellung.typ === 'kletter',
        sy = s.h / K.H,
        sx = climb
          ? THREE.MathUtils.clamp((s.w * 0.22) / K.R, sy * 0.25, sy * 0.6)
          : THREE.MathUtils.clamp(s.w / 2 / K.R, sy * 0.5, sy * 1.8);
      q.setFromAxisAngle(up, M.hash01(e.seed + 'r') * 6.283);
      m4.compose(V(e.x, e.y, z0), q, sc.set(sx, sy, sx));
      mH.copy(m4);
      const C = M.colours(e.p, month),
        // (V54: a magnolia opens its flowers on bare wood)
        kk = se.bloom && se.leaf === 'austrieb' && GPBLFORM.wie(e.p.id).kahl ? 0 : laubMass(se.k);
      const small = sh === 'herb',
        eigen = !small && eigeneBluete(e.p, se),
        voll = !small && (eigen || vollBluete(e.p, se)),
        EG = !o.flott && !e.pot && window.GGERNTE; // natur-ernte: real fruit, hung on the leaves of this very crown (gg/gg_ernte.js)
      // (V55: where one sees it – among all the cards of a dense crown most of it hung inside)
      if (EG) EG.sitze(e, spitzen(K.gpLeaf), m4);
      if (se.bloom && C.bloom) {
        const F = GPBLFORM.wie(e.p.id, small),
          L = [];
        const mitte = [e.x, z0 + s.h * 0.55, -e.y];
        // (v26-blick: young leaves are drawn as a smaller crown, the blossom belongs on that one – it hung in the air around it; on bare wood on the twigs)
        blueten(
          L,
          K.gpLeaf,
          kk > 0.5 && kk < 1 ? mB.compose(V(e.x, e.y, z0), q, sc.set(sx * kk, sy, sx * kk)) : m4,
          Math.round(THREE.MathUtils.clamp(c.r * c.r * (small ? 60 : 22), small ? 5 : 14, 150) * F.n * (e.bluete || 1)), // (natur-jahre)
          voll && !eigen ? 0 : eigen ? F.s * 0.5 : F.s, // (V55: a white crown needs no bunches from afar; near by its own flowers open on it)
          C.bloom,
          e.seed,
          mitte,
          climb ? 0.13 : undefined, // (V55: pressed flat against its wall a climber's leaves lie close: what blooms hangs before them)
          kk <= 0
        );
        bl.push({
          id: e.p.id,
          seed: e.seed,
          hex: C.bloom,
          x: e.x,
          y: e.y,
          z: z0,
          c: mitte,
          r: c.r,
          f: F.f,
          L,
        });
      }
      if (se.fruit && C.fruit && !e.picked && e.age >= M.bearingAge(e.p) && !(EG && EG.zeichnet(e)))
        dotsOn(
          dots,
          K.gpLeaf,
          m4,
          // (v25-sinn: the berries of a shrub are small and many – a rose hip was as large as an apple)
          Math.round(THREE.MathUtils.clamp(c.r * c.r * (e.p.schicht === 'strauch' ? 16 : 7), 6, 60)),
          e.p.schicht === 'strauch' ? 0.017 : 0.042,
          C.fruit,
          e.seed + 'f'
        );
      // (V55: a crown without leaves is a bush of bare twigs, a fruit tree in full bloom a white cloud: its cards stay, with another picture)
      const bild = small ? '' : eigen ? 'eigen' : kk <= 0 ? 'reisig' : voll ? 'bluete' : '';
      if (!bild && kk < 1) m4.compose(V(e.x, e.y, z0), q, sc.set(sx * kk, sy * (kk ? 1 : 0), sx * kk));
      setze(mH, m4, bild ? null : leafColour(e.p, se, e.seed, K.avg), bild);
    };
    // trees and shrubs, each in its own shape; one whose shape is still growing comes a moment later (GPHOLZ.neu)
    let nt = 0,
      nb = 0;
    GPHOLZ.beginne(S.G);
    for (const x of holz) {
      x.sh === 'tree' ? nt++ : nb++;
      const A = GPHOLZ.satz(x.e.p, x.s.h);
      if (A.da)
        eine({ H: A.H, R: A.R, gpLeaf: A.laub, avg: A.mittel }, x, (mb, ml, f, bild) => A.stelle(mb, ml, f, bild));
    }
    GPHOLZ.fertig();
    // perennials without a picture of their own: the clump
    if (kraut.length || S.kinds.kraut) {
      const K = kind('kraut');
      if (K) {
        const bark = slot('kraut:b', kraut.length, n => im(K.bg, K.bark, n, false)),
          leaf = slot('kraut:l', kraut.length, n => im(K.gpLeaf, K.leaf, n, true, K.depth)),
          k = { H: K.H, R: K.R, gpLeaf: K.gpLeaf, avg: avgOf(K, K.leaf) };
        kraut.forEach((x, i) =>
          eine(k, x, (mb, ml, f) => {
            bark.setMatrixAt(i, mb);
            leaf.setMatrixAt(i, ml);
            leaf.setColorAt(i, f);
          })
        );
        bark.count = leaf.count = kraut.length;
        done(bark);
        done(leaf);
        nb += kraut.length;
      }
    }
    // blossom and fruit (already in world space)
    const tupfen = (name, L, geo) => {
      if (!L.length && !S.meshes[name]) return;
      const dm = slot(name, L.length, n => {
        const m = new THREE.InstancedMesh(geo, S.dotMat, n);
        m.setColorAt(0, col.setRGB(1, 1, 1));
        m.castShadow = false;
        m.receiveShadow = true;
        m.userData.noMerge = true;
        S.G.add(m);
        return m;
      });
      L.forEach(([x, y, z, s, hex], i) => {
        m4.compose(v3.set(x, y, z), q.setFromAxisAngle(up, (i * 2.4) % 6.283), sc.set(s, s, s));
        dm.setMatrixAt(i, m4);
        dm.setColorAt(i, col.set(hex));
      });
      dm.count = L.length;
      dm.visible = L.length > 0;
      done(dm);
    };
    tupfen('dots', dots, S.dotGeo);
    GPBLNAH.setze(S.G, bl, o); // v26-blick
    const nk = drawKarten(karten, month, o.flott);
    drawKueche(kueche, month, o.flott); // natur-ernte
    const np = drawParts(props, potList);
    if (!o.flott) setCols(cols); // natur-jahre: not while the years run
    S.stats = {
      trees: nt,
      bushes: nb,
      dots: dots.length + bl.reduce((a, b) => a + b.L.length, 0),
      cols: cols.length,
      parts: np,
      pots: potList.length,
      karten: nk,
      kueche: kueche.length, // natur-ernte
    };
    markDirty(true);
  }
  // natur-ernte: all kitchen plants of the plan as one mesh of the plant builder (one draw call, the program of the free beds), as they stand on the
  // day of the garden's calendar – or in the middle of another month shown. While the years run (flott) the meshes of a month are kept.
  const KBILD = new Map();
  let KSTAB = [];
  function drawKueche(L, month, flott) {
    const G3 = window.GBGRUEN3D,
      KUE = window.GPKUECHE;
    KSTAB = [];
    if (S.kueche) S.kueche.visible = !!L.length;
    if (!L.length || !G3 || !KUE) return 0;
    const heute = window.GBKARTEN ? GBKARTEN.doy() : 0,
      mitte = Math.round((month - 1) * 30.44 + 15),
      doy = !flott && Math.abs(heute - mitte) <= 16 ? heute : mitte,
      { liste, staebe } = KUE.liste(L, doy, flott ? null : window.GGERNTE);
    KSTAB = staebe;
    const key =
      doy +
      liste
        .map(q => '|' + q.art + (flott ? '' : q.x.toFixed(2) + ',' + q.y.toFixed(2)) + q.h.toFixed(1) + q.k)
        .join('');
    let g = KBILD.get(key);
    if (!g) {
      if (!flott || KBILD.size > 30) {
        for (const q of KBILD.values()) q.dispose();
        KBILD.clear();
      }
      g = G3.geo({
        liste,
        tag: doy,
        fein: THREE.MathUtils.clamp(Math.sqrt(140 / Math.max(1, liste.length)), 0.35, 1) * (flott ? 0.6 : 1),
      });
      g.computeBoundingSphere();
      KBILD.set(key, g);
    }
    if (!S.kueche) {
      const m = (S.kueche = new THREE.Mesh(g, G3.material()));
      m.name = 'gplan-kueche';
      m.castShadow = m.receiveShadow = true;
      m.userData.noMerge = true;
      S.G.add(m);
    }
    S.kueche.geometry = g;
    return liste.length;
  }
  // the perennials as pictures: one mesh in the shared material of the beds' pictures; a ground cover is several plants over its width
  // natur-jahre: while the years run (flott) the pictures of a month are kept: once the perennials are grown every May is the same May
  const VORRAT = new Map();
  function vorratWeg() {
    for (const V0 of VORRAT.values()) for (const g of V0.g) if (g) g.dispose();
    VORRAT.clear();
  }
  function drawKartenFlott(L, month) {
    const GK = window.GBKARTEN;
    if (!L.length || !GK || !GK.bereit) return drawKarten(L, month);
    const key = month + L.map(q => '|' + q.e.i + ':' + Math.round(q.s.h * 12) + ',' + Math.round(q.s.w * 6)).join('');
    let V0 = VORRAT.get(key);
    const ST = window.GBSTAUDE; // natur-stauden: the kept beds show their pictures of this month
    if (V0 && V0.g.some(g => g && !ST.gilt(g, Math.round((month - 1) * 30.44 + 15)))) {
      VORRAT.delete(key);
      V0 = null;
    }
    if (!V0) {
      if (VORRAT.size > 40) {
        for (const k of ['karten', 'kartenCode'])
          if (S[k]) {
            S.G.remove(S[k]);
            S[k] = null;
          }
        vorratWeg();
      }
      drawKarten(L, month);
      V0 = { g: [S.karten && S.karten.geometry, S.kartenCode && S.kartenCode.geometry] };
      VORRAT.set(key, V0);
      return L.length;
    }
    ['karten', 'kartenCode'].forEach((k, i) => {
      if (S[k]) S[k].visible = !!V0.g[i];
      if (!V0.g[i]) return;
      if (!S[k]) {
        const m = (S[k] = ST.netz(new THREE.Mesh(V0.g[i], i ? GK.materialCode() : GK.material())));
        m.name = 'gplan-karten';
        m.userData.noMerge = true;
        S.G.add(m);
      }
      S[k].geometry = V0.g[i];
    });
    return L.length;
  }
  function drawKarten(L, month, flott) {
    if (flott) return drawKartenFlott(L, month);
    for (const key of ['karten', 'kartenCode']) {
      if (S[key]) {
        S.G.remove(S[key]);
        if (![...VORRAT.values()].some(q => q.g.includes(S[key].geometry))) S[key].geometry.dispose(); // (natur-jahre)
        S[key] = null;
      }
    }
    const GK = window.GBKARTEN;
    if (!L.length || !GK || !GK.bereit) return 0;
    const doy = Math.round((month - 1) * 30.44 + 15),
      code = [],
      atlas = [];
    for (const { e, s, z0, art } of L) {
      const h0 = GK.hoehe(art) || 0.5,
        h = THREE.MathUtils.clamp(s.h / h0, 0.45, 2.2),
        boden = e.p.schicht === 'boden',
        // natur-ernte: a tuft of carrots, onions, leeks is several plants a hand's breadth apart – there the harvest looks for them
        T = window.GPKUECHE && GPKUECHE.MEHR[e.p.id] > 1 ? GPKUECHE.liste([{ e, s, z0 }], doy, null).liste : null,
        n = T && T.length ? T.length : boden ? THREE.MathUtils.clamp(Math.round(s.w * s.w * 7), 1, 9) : 1,
        k0 = Math.floor(M.hash01(e.seed + 'k') * 1e6),
        out = GK.istCode(art) ? code : atlas;
      for (let j = 0; j < n; j++) {
        const a = M.hash01(e.seed + 'a' + j) * 6.2832,
          r = n > 1 ? Math.sqrt(M.hash01(e.seed + 'r' + j)) * s.w * 0.42 : 0,
          c = T && T.length ? [T[j].x, T[j].y, z0] : [e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, z0],
          g = GK.karte({ art, c, h, k: k0 + j }, doy);
        if (g) out.push(g);
      }
    }
    let nk = 0;
    for (const [key, geos, mat] of [
      ['karten', atlas, GK.material()],
      ['kartenCode', code, GK.materialCode()],
    ]) {
      if (!geos.length) continue;
      const geo = window.GBSTAUDE.fuege(geos); // natur-stauden: with what the near models need
      if (geo !== geos[0]) geos.forEach(g => g.dispose());
      if (!geo) continue;
      const m = window.GBSTAUDE.netz(new THREE.Mesh(geo, mat));
      m.name = 'gplan-karten';
      m.userData.noMerge = true;
      S.G.add(m);
      S[key] = m;
      nk += geos.length;
    }
    return nk;
  }
  // set by the planner (gplan/gplan.js): draws the plan again once the bed pictures have come
  let view3dNeu = null;
  // ---------------- what stands round a plant in the ground, and the pots ----------------
  // a container by the plant's size: trees 20 l, shrubs and climbers 5 l, perennials 1 l (diameter d, height h in m)
  function potSize(p) {
    if (M.isTree(p)) return { d: 0.36, h: 0.32 };
    if (p.schicht === 'strauch' || p.schicht === 'kletter') return { d: 0.24, h: 0.21 };
    return { d: 0.13, h: 0.11 };
  }
  const PART = {
    hole: '#21170f',
    heap: '#4a3726',
    korb: '#9aa1a3',
    disc: '#4a3626',
    mulch: '#7a5a3a',
    pfahl: '#a9845a',
    pot: '#26282a',
  };
  // three instanced meshes in the dots' material: lumps (hole, heap, basket, disc, mulch – a flattened ball), sticks (stakes), pots
  function partMesh(name, n, geo) {
    return slot(name, n, cap => {
      const m = new THREE.InstancedMesh(geo(), S.dotMat, cap);
      m.setColorAt(0, col.setRGB(1, 1, 1));
      m.castShadow = false;
      m.receiveShadow = true;
      m.userData.noMerge = true;
      S.G.add(m);
      return m;
    });
  }
  function drawParts(props, potList) {
    const lumps = [],
      sticks = [];
    for (const e of props) {
      const P = e.parts,
        w = P.w,
        z0 = KERN.ground(e.x, e.y),
        a = M.hash01(e.seed + 'h') * 6.283;
      if (P.hole) {
        lumps.push([e.x, e.y, z0, w / 2, 0.035, w / 2, 0, PART.hole]);
        lumps.push([
          e.x + Math.cos(a) * w * 0.95,
          e.y + Math.sin(a) * w * 0.95,
          z0 - 0.02,
          w * 0.5,
          Math.max(0.1, w * 0.3),
          w * 0.4,
          a,
          PART.heap,
        ]);
      }
      if (P.korb) lumps.push([e.x, e.y, z0 + 0.012, w * 0.38, 0.035, w * 0.38, 0, PART.korb]);
      if (P.disc) lumps.push([e.x, e.y, z0, w * 0.75, 0.03, w * 0.75, 0, PART.disc]);
      if (P.mulch) lumps.push([e.x, e.y, z0, w * 0.95, 0.045, w * 0.95, 0, PART.mulch]);
      if (P.pfahl) sticks.push([e.x - 0.14, e.y + 0.03, z0 - 0.3, 0.028, 1.9, PART.pfahl]);
    }
    for (const [x, y, z, h] of KSTAB) sticks.push([x, y, z - 0.2, 0.0125, h + 0.2, PART.pfahl]); // natur-ernte: the tomato's stake
    const L = partMesh('part:lump', lumps.length, () => new THREE.IcosahedronGeometry(1, 1));
    lumps.forEach(([x, y, z, sx, sy, sz, a, hex], i) => {
      q.setFromAxisAngle(up, a);
      m4.compose(V(x, y, z), q, sc.set(sx, sy, sz));
      L.setMatrixAt(i, m4);
      L.setColorAt(i, col.set(hex));
    });
    L.count = lumps.length;
    done(L);
    const K = partMesh('part:stick', sticks.length, () => new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0));
    sticks.forEach(([x, y, z, r, h, hex], i) => {
      m4.compose(V(x, y, z), q.identity(), sc.set(r, h, r));
      K.setMatrixAt(i, m4);
      K.setColorAt(i, col.set(hex));
    });
    K.count = sticks.length;
    done(K);
    const T = partMesh('part:pot', potList.length, potGeo);
    potList.forEach(([x, y, z, pot], i) => {
      m4.compose(V(x, y, z), q.identity(), sc.set(pot.d, pot.h, pot.d));
      T.setMatrixAt(i, m4);
      T.setColorAt(i, col.set(PART.pot));
    });
    T.count = potList.length;
    done(T);
    return lumps.length + sticks.length;
  }
  // rings of small dots on the ground (on site: the selected plant, where „hier setzen“ would put the chosen one) – the dots' material,
  // no new program; independent of the plants' visibility. rings: [{ x, y, r, hex }]
  let MARK = null,
    nMark = 0;
  function marks(rings) {
    if (!rings.length && !nMark) return;
    if (!MARK) {
      MARK = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), S.dotMat || plain({ roughness: 0.7 }), 96);
      MARK.setColorAt(0, col.setRGB(1, 1, 1));
      MARK.castShadow = false;
      MARK.receiveShadow = true;
      MARK.userData.noMerge = true;
      MARK.frustumCulled = false;
      scene.add(MARK);
    }
    let n = 0;
    for (const R of rings)
      for (let i = 0; i < 16 && n < 96; i++, n++) {
        const a = (i / 16) * Math.PI * 2,
          x = R.x + Math.sin(a) * R.r,
          y = R.y + Math.cos(a) * R.r;
        m4.compose(V(x, y, KERN.ground(x, y) + 0.05), q.identity(), sc.set(0.035, 0.035, 0.035));
        MARK.setMatrixAt(n, m4);
        MARK.setColorAt(n, col.set(R.hex));
      }
    MARK.count = nMark = n;
    MARK.instanceMatrix.needsUpdate = true;
    if (MARK.instanceColor) MARK.instanceColor.needsUpdate = true;
    markDirty();
  }
  // trunks in the walker's collision grid: own entries of COL, reused on every change (other modules keep indices into COL, so
  // entries are never removed – one no longer needed is switched off like a removed fence: top below its bottom)
  const MINE = [];
  function setCols(list) {
    if (!S.ncol && !list.length) return;
    list.forEach(([x, y, r], i) => {
      if (i >= MINE.length) {
        MINE.push(COL.length);
        COL.push([0, 0, 0, 0, 0, 4, 'gplan']);
      }
      const c = COL[MINE[i]];
      c[0] = x - r;
      c[1] = x + r;
      c[2] = y - r;
      c[3] = y + r;
      c[4] = 0;
      c[5] = 4;
    });
    for (let i = list.length; i < MINE.length; i++) COL[MINE[i]][5] = COL[MINE[i]][4] - 1;
    S.ncol = list.length;
    rebuildGrids();
  }
  // ---------------- plants in containers as sets hung on something: the world (the nursery's beds, the counter, the garden gate, set
  // down), the car's load space, the trailer, the hands. Positions in the parent's frame (V: x right/east, y ahead/north, z up); a set is
  // made anew only when it changes – a moving parent carries it along. list: [{ p, x, y, z (the pot's foot), seed, tilt (rad: lying,
  // the crown ahead), tag (a white label in the pot) }] ----------------
  const SETS = {};
  function potSet(name, parent, list, month = 6) {
    let T = SETS[name];
    if (!list.length || !parent) {
      if (T && T.G.visible) {
        T.G.visible = false;
        markDirty(true);
      }
      return 0;
    }
    if (!build()) return 0;
    if (!T) {
      T = SETS[name] = { G: new THREE.Group(), m: {} };
      T.G.name = 'gplan-' + name;
      T.G.userData.noMerge = true;
    }
    if (T.G.parent !== parent) parent.add(T.G);
    T.G.visible = true;
    const get = (key, n, geo, mat, colour, depth, shadow) => {
      const cur = T.m[key];
      if (cur && cur.instanceMatrix.count >= n) return cur;
      if (cur) {
        T.G.remove(cur);
        cur.dispose();
      }
      const m = new THREE.InstancedMesh(geo, mat, Math.max(4, n * 2));
      m.count = 0;
      if (colour) m.setColorAt(0, col.setRGB(1, 1, 1));
      m.castShadow = shadow;
      m.receiveShadow = true;
      m.userData.noMerge = true;
      if (depth) m.customDepthMaterial = depth;
      T.G.add(m);
      return (T.m[key] = m);
    };
    const byKind = new Map(),
      pots = [],
      tags = [];
    for (const c of list) {
      const herb = shapeOf(c.p) === 'herb',
        s = M.sizeAt(c.p, 0, c.seed),
        K0 = herb ? kind('kraut') : null,
        K = herb
          ? K0 && { key: 'kraut', bg: K0.bg, lg: K0.gpLeaf, rinde: K0.bark, stoff: K0.leaf, tiefe: K0.depth, H: K0.H, R: K0.R, mittel: avgOf(K0, K0.leaf) } // prettier-ignore
          : GPHOLZ.topf(c.p, s.h),
        pot = potSize(c.p),
        t = c.tilt || 0;
      // the pot: upright, or on its side with the crown ahead (raised by half its width)
      q.setFromAxisAngle(xAxis, -t);
      const z = c.z + (t ? (pot.d / 2) * Math.sin(t) : 0);
      m4.compose(V(c.x, c.y, z), q, sc.set(pot.d, pot.h, pot.d));
      pots.push(m4.clone());
      v4.set(0, pot.h * 0.92, 0).applyQuaternion(q);
      const base = V(c.x, c.y, z).add(v4);
      if (K) (byKind.get(K.key) || byKind.set(K.key, { K, L: [] }).get(K.key)).L.push({ c, s, base, qt: q.clone() });
      if (c.tag) {
        v4.set(pot.d * 0.36, pot.h + 0.06, 0).applyQuaternion(q);
        m4.compose(V(c.x, c.y, z).add(v4), q, sc.set(0.05, 0.085, 0.006));
        tags.push(m4.clone());
      }
    }
    for (const [key, m] of Object.entries(T.m)) if (/:[bl]$/.test(key) && !byKind.has(key.slice(0, -2))) m.count = 0;
    for (const [k, { K, L }] of byKind) {
      const bark = get(k + ':b', L.length, K.bg, K.rinde, false, null, true),
        leaf = get(k + ':l', L.length, K.lg, K.stoff, true, K.tiefe, true);
      L.forEach(({ c, s, base, qt }, i) => {
        const se = M.season(c.p, month),
          climb = c.p.darstellung && c.p.darstellung.typ === 'kletter',
          sy = s.h / K.H,
          sx = climb
            ? THREE.MathUtils.clamp((s.w * 0.22) / K.R, sy * 0.25, sy * 0.6)
            : THREE.MathUtils.clamp(s.w / 2 / K.R, sy * 0.5, sy * 1.8),
          kk = laubMass(se.k);
        q2.setFromAxisAngle(up, M.hash01(c.seed + 'r') * 6.283);
        q.copy(qt).multiply(q2);
        m4.compose(base, q, sc.set(sx, sy, sx));
        bark.setMatrixAt(i, m4);
        if (kk < 1) m4.compose(base, q, sc.set(sx * kk, sy * (kk ? 1 : 0), sx * kk));
        leaf.setMatrixAt(i, m4);
        leaf.setColorAt(i, leafColour(c.p, se, c.seed, K.mittel));
      });
      bark.count = leaf.count = L.length;
      done(bark);
      done(leaf);
    }
    const pm = get('pot', pots.length, potGeo(), S.dotMat, true, null, true);
    pots.forEach((m, i) => {
      pm.setMatrixAt(i, m);
      pm.setColorAt(i, col.set(PART.pot));
    });
    pm.count = pots.length;
    done(pm);
    const tm = get('tag', tags.length, tagGeo(), S.dotMat, true, null, false);
    tags.forEach((m, i) => {
      tm.setMatrixAt(i, m);
      tm.setColorAt(i, col.set('#f2f1ea'));
    });
    tm.count = tags.length;
    done(tm);
    markDirty(true);
    return list.length;
  }
  let PG = null,
    TG = null;
  const potGeo = () => PG || (PG = new THREE.CylinderGeometry(0.5, 0.38, 1, 12).translate(0, 0.5, 0)),
    tagGeo = () => TG || (TG = new THREE.BoxGeometry(1, 1, 1));
  return {
    sync,
    // v25-fluss: the model of a tree or bush made before it is planted (V55: the whip it is on the first day and what it grows into)
    vorrat(p) {
      if (!p || shapeOf(p) === 'herb') return null;
      GPHOLZ.wachse(p, M.sizeAt(p, 0).h);
      return GPHOLZ.wachse(p, M.sizeAt(p, 10).h);
    },
    // V55: the shape a plant has at a height of h metres { K: the kit's kind, H, R } (gg/gg_geist.js), null for a perennial
    gestalt: (p, h) => (p && shapeOf(p) !== 'herb' ? GPHOLZ.wachse(p, h) : null),
    vorratWeg, // natur-jahre
    potSet,
    potSize,
    sets: () =>
      Object.fromEntries(Object.entries(SETS).map(([k, T]) => [k, T.G.visible && T.m.pot ? T.m.pot.count : 0])),
    marks,
    get nMarks() {
      return nMark;
    },
    spitzen, // v27-arten: where blossom sits in a crown (gbau/gb_baumart.js)
    KARTE,
    // the planner's redraw for when the bed pictures or a shape have come (gplan/gplan.js)
    set neu(f) {
      view3dNeu = GPHOLZ.neu = f;
    },
    get group() {
      return S.G;
    },
    get stats() {
      return S.stats;
    },
  };
})();
window.GP3D = GP3D; // (V55: the bees ask it for the blossom of what is planned, tiere/insekten.js – it had never been there)
