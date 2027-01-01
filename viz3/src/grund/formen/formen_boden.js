// ===================== planer: the shaped ground in the 3D garden (FORMEN) =====================
// The earthworks of the draft shown (formen_rein.js) change the very ground of the garden: where they work the net of the land is cut open and a finer one drawn in its
// place, in the same material and at the same place of its picture; GELAENDE.hoehe, KERN.ground and KERN.terrain give its heights. Whoever asks for the ground asks here,
// so what is planned stands on it by itself (gbau/gb_3d.js lays its things anew when setze() says that the ground changed); what the packet brought goes along through
// formen_mit.js. Loads right after grund/welt/gelaende.js, before anything takes GELAENDE.hoehe.
//   FORMEN.setze(things)           the things of the draft shown → true when the ground changed. Writes into each earthwork what it moves (o.erd, formen_typen.js)
//   FORMEN.zeige(on)               „Vorher“ and back → true when the ground changed        FORMEN.ohne(ids | null)   the same for single things (the slider of the years)
//   FORMEN.hoehe(x, y)  .grund(x, y)   the ground now, the land as the packet has it       FORMEN.hub(x, y)   by how much it was raised
//   FORMEN.stand(id)               the height a level area's own measures count from, or null
//   FORMEN.K, .FLICK               the chain of works and the patch that is drawn, or null
//   FORMEN.haeuser()               the outlines of the houses as they stand now: under them nothing is dug
//   event 'boden:geformt' { kasten: [[x0, x1, y0, y1] …], vor(x, y) }   where the ground changed just now, and the ground before
import * as THREE from 'three';
import { GBFORM } from '../../gbau/gb_form.js';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { BUILD } from '../../core/geo.js';
import { KERN } from '../../core/kern.js';
import { GELAENDE } from '../welt/gelaende.js';
import { GELAENDEREIN } from '../welt/gelaende_rein.js';
import { FORMENGELAENDER } from './formen_gelaender.js';
import { FORMENREIN } from './formen_rein.js';
import { ERDE } from './formen_typen.js';
export const FORMEN = (() => {
  const WEITE = 240, // the near ground (grund/welt/gelaende.js)
    SCHRITT = 1.5,
    P = window.GRUNDSTUECK || {},
    land = GELAENDE.hoehe,
    netz0 = GELAENDE.netz;
  let NAH = null, // the geometry garden/env.js laid down
    BODEN = null, // … and its mesh
    N = null, // the same land as a net of small cells, with its slopes
    K = null,
    B = null,
    haut = null, // the patch
    liste = [],
    an = true,
    weg = null,
    KEY = '',
    nr = 0,
    HAUS = '';
  const hoehe = (x, y) => (B ? B.hoehe(x, y) : land(x, y));
  Object.assign(GELAENDE, { hoehe, grund: land, netz: () => (NAH = netz0()) });
  KERN.provide('ground', hoehe, 6);
  KERN.provide('terrain', hoehe, 6);

  // ---------------- the net of the land ----------------
  const attr = (a, n) => new THREE.BufferAttribute(a, n);
  // the net that is drawn, with the beds of its brooks; a level garden has only a few large cells and gets small ones
  function netz() {
    if (N) return N;
    const g = NAH && NAH.attributes,
      s = g ? g.position.array[3] - g.position.array[0] : 1e3;
    if (s > SCHRITT * 1.01) {
      N = GELAENDEREIN.netz(land, WEITE, SCHRITT);
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', attr(N.pos, 3));
      G.setIndex(attr(N.ix, 1));
      G.computeVertexNormals();
      N.nrm = G.attributes.normal.array;
    } else N = { weite: WEITE, schritt: s, n: Math.round(WEITE / s), pos: g.position.array, uv: g.uv.array, nrm: g.normal.array, ix: NAH.index.array, hoehe: land }; // prettier-ignore
    // the cells cut finer for the bed of a brook or a pond
    const m = (N.n + 1) ** 2,
      z = v => Math.min(N.n - 1, Math.max(0, Math.floor((v + WEITE / 2) / N.schritt)));
    N.bett = new Set();
    for (let t = 0; t < N.ix.length; t += 3) {
      const [a, b, c] = [N.ix[t], N.ix[t + 1], N.ix[t + 2]];
      if (a < m && b < m && c < m) continue;
      const mitte = q => (N.pos[a * 3 + q] + N.pos[b * 3 + q] + N.pos[c * 3 + q]) / 3;
      N.bett.add(z(mitte(1)) * N.n + z(mitte(0)));
    }
    return N;
  }
  // the slope the net is shaded with at a place: its corners' normals, blended over the triangle there; in a bed that of the land itself
  function neigung(x, y) {
    const { n, schritt: s, nrm } = N,
      u = (x + WEITE / 2) / s,
      v = (y + WEITE / 2) / s,
      k = Math.max(0, Math.min(n - 1, Math.floor(u))),
      j = Math.max(0, Math.min(n - 1, Math.floor(v))),
      a = u - k,
      b = v - j;
    if (N.bett.has(j * n + k))
      return [(land(x + 0.3, y) - land(x - 0.3, y)) / 0.6, (land(x, y + 0.3) - land(x, y - 0.3)) / 0.6];
    const c = (j * (n + 1) + k) * 3,
      e = c + (n + 1) * 3,
      m = [0, 1, 2].map(q => {
        const C = nrm[c + q],
          G = nrm[e + 3 + q];
        return a >= b ? C + (nrm[c + 3 + q] - C) * (a - b) + (G - C) * b : C + (nrm[e + q] - C) * (b - a) + (G - C) * a;
      });
    return [-m[0] / m[2], -m[1] / m[2]];
  }
  function zeichne() {
    if (!BODEN && NAH) scene.traverse(o => !BODEN && o.isMesh && o.geometry === NAH && (BODEN = o));
    if (!BODEN) return;
    // (a level garden: from the first work on on small cells)
    if (B && BODEN.geometry.attributes.position.count !== N.pos.length / 3) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', attr(N.pos, 3));
      g.setAttribute('normal', attr(N.nrm, 3));
      g.setAttribute('uv', attr(N.uv, 2));
      BODEN.geometry.dispose();
      BODEN.geometry = g;
    }
    if (N && BODEN.geometry.attributes.position.count === N.pos.length / 3) {
      BODEN.geometry.setIndex(attr(B ? B.rest : N.ix, 1));
      if (!BODEN.geometry.boundingSphere) BODEN.geometry.computeBoundingSphere();
    }
    if (haut) {
      haut.geometry.dispose();
      haut.visible = false;
    }
    if (!B || !B.zellen.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attr(B.pos, 3));
    g.setAttribute('normal', attr(B.nrm, 3));
    g.setAttribute('uv', attr(B.uv, 2));
    g.setIndex(attr(B.ix, 1));
    if (!haut) {
      haut = new THREE.Mesh(g, BODEN.material);
      haut.name = 'gelaende-form';
      haut.receiveShadow = true;
      haut.castShadow = BODEN.castShadow;
      haut.renderOrder = BODEN.renderOrder;
      haut.layers.mask = BODEN.layers.mask;
      haut.userData.noMerge = true;
      haut.position.copy(BODEN.position);
      haut.quaternion.copy(BODEN.quaternion);
      haut.scale.copy(BODEN.scale);
      BODEN.parent.add(haut);
    }
    haut.geometry = g;
    haut.material = BODEN.material;
    haut.visible = true;
    haut.updateMatrixWorld(true);
  }

  // ---------------- the works of the draft ----------------
  // the houses of the property where they stand now (grund/welt/haeuser.js: one may have been moved or taken away), and the neighbours'
  function haeuser() {
    const eigen = (P.bestand || []).filter(d => d.typ === 'haus' && !(BUILD[d.id] && BUILD[d.id].weg));
    return [
      ...eigen.map(d => (BUILD[d.id] ? d.grundriss.map(q => BUILD[d.id].tf(q[0], q[1])) : d.grundriss)),
      ...((P.umgebung && P.umgebung.haeuser) || []).map(d => d.grundriss),
    ].filter(G => G && G.length > 2);
  }
  // with every option it was not given (a mound set with one click has no outline of its own), without what the last work moved
  const voll = it => {
    const { erd, ...o } = (window.GBKAT && window.GBKAT.opts(it.typ, it.o)) || it.o || {};
    return { id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, o };
  };
  function wirke() {
    const L = an ? liste.filter(it => !(weg && weg.has(it.id))).map(voll) : [],
      H = L.length ? haeuser() : [],
      haus = JSON.stringify(H.map(F => F.map(q => [Math.round(q[0] * 100), Math.round(q[1] * 100)]))),
      key = L.length ? JSON.stringify(L) + haus + (wege.length ? JSON.stringify(wege) : '') : '';
    if (key === KEY) return false;
    KEY = key;
    const alt = K ? K.werke : [],
      B0 = B;
    if (L.length) {
      K = FORMENREIN.aus(L, netz().hoehe, { bleibt: H, wege });
      // (of a way with steps not the box round it counts but the way)
      const m2 = K.werke.reduce((s, { art, L, b, kasten: k }) => s + (art === 'stufen' ? GBFORM.laenge(L) * (b + 1.5) : (k[1] - k[0]) * (k[3] - k[2])), 0), // prettier-ignore
        grob = m2 < 160 ? 8 : m2 < 900 ? 6 : m2 < 2500 ? 4 : 3;
      // small works finely, whole hillsides in cells of half a metre (beside the bed of a brook in fifths, as it is cut)
      B = FORMENREIN.flicken(N, K, {
        neigung,
        // (steps are a foot deep: no cell wider than a hand's span beside them)
        fein: N.bett.size
          ? m2 < 160
            ? 10
            : 5
          : Math.max(grob, K.werke.some(W => W.laeufe && W.laeufe.length) ? 6 : 0),
      });
    } else K = B = null;
    zeichne();
    // the boxes in which something is another way now: those of the works that came, went or changed – or lie on one that did (or all, when a house was moved)
    for (const W of K ? K.werke : []) W.wer = JSON.stringify([L.find(it => it.id === W.id), W.z, W.kasten]);
    const da = new Set((K ? K.werke : []).map(W => W.wer)),
      war = new Set(alt.map(W => W.wer)),
      kasten = [
        ...alt.filter(W => HAUS !== haus || !da.has(W.wer)),
        ...(K ? K.werke : []).filter(W => HAUS !== haus || !war.has(W.wer)),
      ].map(W => W.kasten);
    HAUS = haus;
    markDirty(true);
    nr++;
    if (kasten.length) KERN.emit('boden:geformt', { kasten, vor: (x, y) => (B0 ? B0.hoehe(x, y) : land(x, y)) });
    return true;
  }
  // the hedges, fences and walls of the draft: where one of them stands at an edge there is no railing, nor where nobody walks above it (gehbar)
  let wehr = [],
    gehbar = [],
    wehrS = '[]',
    wege = []; // the ways that end on a stair, where it has a landing
  function wehre(dinge) {
    wehr = FORMENGELAENDER.wehren(dinge);
    gehbar = FORMENGELAENDER.gehbar(dinge);
    const s = JSON.stringify([wehr, gehbar]),
      neu = s !== wehrS;
    wehrS = s;
    return neu;
  }
  // what each work moves, for its list, its costs, its walls
  function miss() {
    if (!K) return;
    K.werke.forEach((W, i) => {
      const it = liste.find(q => q.id === W.id);
      if (it && it.typ !== 'huegel-frei') it.o.erd = ERDE.miss(K, i, it, wehr, gehbar);
    });
  }
  function setze(dinge) {
    FORMENREIN.folge(dinge);
    liste = dinge.filter(FORMENREIN.ist);
    wege = FORMENREIN.seitwege(dinge);
    const neu = wirke(),
      w = wehre(dinge);
    // (a thing read from a plan, a copy, another draft: the measures are those of this very land)
    if (neu || w || liste.some(it => it.typ !== 'huegel-frei' && !it.o.erd)) miss();
    return neu;
  }
  function zeige(v) {
    an = !!v;
    return wirke();
  }
  function ohne(ids) {
    weg = ids && ids.size ? new Set(ids) : null;
    return wirke();
  }
  const werk = id => (K ? K.werke.find(W => W.id === id) || null : null);
  const stand = it => {
    const W = werk(it.id);
    return W && W.stand ? W.stand(it.x, it.y) : null;
  };
  return {
    setze,
    zeige,
    ohne,
    hoehe,
    grund: (x, y) => (N ? N.hoehe(x, y) : land(x, y)),
    hub: (x, y) => (B ? hoehe(x, y) - land(x, y) : 0),
    stand,
    werk,
    haeuser,
    // how often the ground took another shape: who remembers heights asks for it (render/nah.js)
    get nr() {
      return nr;
    },
    get K() {
      return K;
    },
    get FLICK() {
      return B;
    },
  };
})();
window.FORMEN = FORMEN;
