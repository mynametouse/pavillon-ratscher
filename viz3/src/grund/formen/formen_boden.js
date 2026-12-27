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
//   event 'boden:geformt' { kasten: [[x0, x1, y0, y1] …] }   where the ground changed just now
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { GELAENDE } from '../welt/gelaende.js';
import { GELAENDEREIN } from '../welt/gelaende_rein.js';
import { FORMENREIN } from './formen_rein.js';
import { ERDE } from './formen_typen.js';
export const FORMEN = (() => {
  const WEITE = 240, // the near ground (grund/welt/gelaende.js)
    SCHRITT = 1.5,
    P = window.GRUNDSTUECK || {},
    // under these nothing is dug: the houses of the property and its neighbours
    haeuser = [...(P.bestand || []).filter(d => d.typ === 'haus'), ...((P.umgebung && P.umgebung.haeuser) || [])].map(d => d.grundriss).filter(G => G && G.length > 2),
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
    KEY = '';
  const hoehe = (x, y) => (B ? B.hoehe(x, y) : land(x, y));
  Object.assign(GELAENDE, { hoehe, grund: land, netz: () => (NAH = netz0()) });
  KERN.provide('ground', hoehe, 6);
  KERN.provide('terrain', hoehe, 6);

  // ---------------- the net of the land ----------------
  const attr = (a, n) => new THREE.BufferAttribute(a, n);
  function netz() {
    if (N) return N;
    N = GELAENDEREIN.netz(land, WEITE, SCHRITT);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attr(N.pos, 3));
    g.setIndex(attr(N.ix, 1));
    g.computeVertexNormals();
    N.nrm = g.attributes.normal.array;
    return N;
  }
  // the slope the net is shaded with at a place: its corners' normals, blended over the triangle there
  function neigung(x, y) {
    const { n, schritt: s, nrm } = N,
      u = (x + WEITE / 2) / s,
      v = (y + WEITE / 2) / s,
      k = Math.max(0, Math.min(n - 1, Math.floor(u))),
      j = Math.max(0, Math.min(n - 1, Math.floor(v))),
      a = u - k,
      b = v - j,
      c = (j * (n + 1) + k) * 3,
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
    // a level garden lies on a few large cells: from the first work on on small ones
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
  const ohneErd = o => {
    const { erd, ...r } = o || {};
    return r;
  };
  function wirke() {
    const L = an ? liste.filter(it => !(weg && weg.has(it.id))) : [],
      key = JSON.stringify(L.map(it => [it.id, it.typ, it.x, it.y, it.az, ohneErd(it.o)]));
    if (key === KEY) return false;
    KEY = key;
    const alt = K ? K.werke : [];
    if (L.length) {
      K = FORMENREIN.aus(L, netz().hoehe, { bleibt: haeuser });
      const m2 = K.werke.reduce((s, { kasten: k }) => s + (k[1] - k[0]) * (k[3] - k[2]), 0);
      // small works finely, whole hillsides in cells of half a metre
      B = FORMENREIN.flicken(N, K, { neigung, fein: m2 < 160 ? 8 : m2 < 900 ? 6 : m2 < 2500 ? 4 : 3 });
    } else K = B = null;
    zeichne();
    // the boxes in which something is another way now: those of the works that came, went or changed
    const s = W => JSON.stringify([W.id, W.z, W.kasten, W.n, W.tal, W.berg, W.P]),
      A = new Map(alt.map(W => [s(W), W])),
      J = new Map((K ? K.werke : []).map(W => [s(W), W]));
    const kasten = [...[...A].filter(([k]) => !J.has(k)), ...[...J].filter(([k]) => !A.has(k))].map(([, W]) => W.kasten);
    markDirty(true);
    if (kasten.length) KERN.emit('boden:geformt', { kasten });
    return true;
  }
  // what each work moves, for its list, its costs, its walls
  function miss() {
    if (!K) return;
    K.werke.forEach((W, i) => {
      const it = liste.find(q => q.id === W.id);
      if (it && it.typ !== 'huegel-frei') it.o.erd = ERDE.miss(K, i, it);
    });
  }
  function setze(dinge) {
    liste = dinge.filter(FORMENREIN.ist);
    const neu = wirke();
    // (a thing read from a plan, a copy, another draft: the measures are those of this very land)
    if (neu || liste.some(it => it.typ !== 'huegel-frei' && !it.o.erd)) miss();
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
    get K() {
      return K;
    },
    get FLICK() {
      return B;
    },
  };
})();
window.FORMEN = FORMEN;
