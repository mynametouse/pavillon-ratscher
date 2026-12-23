// ===================== v26-stimmig (23.12.2026): what lies about from building, as one thing of today a draft can clear away (WKRAM) =====================
// The blue tarpaulins over the band mill and the sander, the offcuts under a blue sheet, the blue sacks with the frame and the white boxes stand in the axis of
// every main way; at the yellow hut a raw plate leans before the window, a stepladder stands at the door with the paint; old roof tiles lean at the garage. In
// the garden of today they belong; in a finished garden the workshop is tidy – one sees the machines – and the hut is painted. One thing of today like the washing post
// (garden/heute_reg.js HEUTE, key 'kram'): taken away in a draft (GBAU.state.best['h:kram'] = { weg: true }), never moved, back with „Wie heute“.
// The sheets are groups of their own (garden/workshop.js WORKS.rein); the rest is part of the merged nets and leaves them the first time it is cleared away
// (werk/platz_loesen.js), as a machine does that a draft moves. Nothing is built, nothing runs per frame. Today's garden only (phase 0).
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { scene } from '../core/head.js';
import { MAT } from '../core/mats.js';
import { markDirty } from '../core/assets.js';
import { BUILD, COL } from '../core/geo.js';
import { BLD, worldOf } from '../garden/site_base.js';
import { HEUTE } from '../garden/heute_reg.js';
import { SAW_PH, WORKS } from '../garden/workshop.js';
export const WKRAM = (() => {
  const NIE = 1e9, // a phase no game reaches
    Bw = () => BUILD.werkstatt,
    H = BLD.holzhaus;
  // a box in the hut's own frame (garden/holzhaus.js: x to the fence, y to the north) → the box round it on the site
  const kasten = (x0, x1, y0, y1, z0, z1) => {
    const E = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => worldOf(H, x, y)); // prettier-ignore
    const G = i => [Math.min(...E.map(p => p[i])), Math.max(...E.map(p => p[i]))];
    return [...G(0), ...G(1), z0, z1];
  };
  // the pieces: whose nets, where they lie in the building as built [x0, x1, y0, y1, z0, z1], of which material alone (the wall behind stays)
  const S = {
    key: 'kram',
    haus: 'werkstatt',
    // the offcuts on their pallet, the sacks with frame and boxes, the box before the mill
    kasten: [
      [-9.75, -7.75, -40.6, -38.55, 0.004, 1.4],
      [1.3, 3.5, -40.6, -38.8, 0.004, 1.2],
      [-0.63, -0.17, -38.53, -38.15, 0.004, 0.33],
    ],
  };
  const STUECKE = [S];
  if (H) {
    const hx = H.L / 2,
      hy = H.W / 2;
    STUECKE.push(
      {
        key: 'kram-platte',
        haus: 'holzhaus',
        stoff: MAT.osb,
        kasten: [kasten(-hx - 0.36, -hx + 0.02, hy - 0.9, hy - 0.2, -0.02, 2.34)],
      },
      {
        // (its grey is one of the palette's by now, garden/garten_kit.js paletteize: told by its place, from what is there today only – no wall is)
        key: 'kram-leiter',
        haus: 'holzhaus',
        kasten: [kasten(0.05, 0.65, hy - 0.12, hy + 0.76, -0.02, 1.52)],
      },
      // the tin with its brush and the bucket on their board
      {
        key: 'kram-farbe',
        haus: 'holzhaus',
        immer: true,
        kasten: [kasten(0.82, 1.7, hy + 0.14, hy + 0.6, -0.02, 0.36)],
      }
    );
  }
  // the row of old roof tiles outside at the west wall of the garage of today (garden/details_haus2.js), beside every main way. That garage is no building of
  // BUILD but a group of its own in the drawing's frame (garden/garage.js ALTG); its collider stays – a hand's breadth at the wall
  STUECKE.push({
    key: 'kram-ziegel',
    gruppe: 'garage-alt',
    immer: true,
    kasten: [[-0.26, 0.045, 0.48, 1.08, 0.12, 0.66]],
  });
  const col = [];
  let weg = false;
  for (const [haus, was, bis] of [
    ['werkstatt', /^(stack|junk)$/, SAW_PH],
    ['holzhaus', /^eimer$/, null],
  ]) {
    const B = BUILD[haus];
    if (B)
      for (const e of COL)
        if (e && was.test(e[6]) && (bis == null || e[8] === bis) && B.rotSet.has(e[9])) col.push([e, e[7], haus]);
  }
  function lege() {
    for (const s of STUECKE) {
      if (weg && s.g === undefined && window.WLOESEN) {
        const B = BUILD[s.haus],
          r = B ? B.root : scene.children.find(o => o.name === s.gruppe);
        s.g = r ? window.WLOESEN.heraus(r, s, B ? B.pivot : [0, 0]) : null;
      }
      if (s.g) s.g.visible = !weg;
    }
    for (const [e, ph, haus] of col) e[7] = weg || BUILD[haus].weg ? NIE : ph;
    WORKS.rein(weg);
  }
  function setze(c) {
    const w = !!(c && c.weg);
    if (w === weg) return;
    weg = w;
    lege();
    markDirty(true);
  }
  const leer = new THREE.Group();
  if (Bw())
    HEUTE.set('kram', {
      key: 'kram',
      name: 'Planen, Säcke und Baureste',
      art: 'holz',
      fest: true, // (taken away, never moved)
      get root() {
        return S.g || leer;
      },
      col: [0, 0],
      walk: [0, 0],
      seats: [],
      // (small in the plan: it stands behind the lean-to where nothing is planned)
      get c() {
        return Bw().tf(2.4, -39.7);
      },
      get r0() {
        return { c: Bw().tf(2.4, -39.7), az: 0, hx: 0.4, hy: 0.4 };
      },
      setze,
    });
  // (a building taken down puts its colliders to sleep and wakes them again: once more after every change)
  KERN.on('gbbest:geaendert', () => weg && lege());
  return {
    get weg() {
      return weg;
    },
    S,
    STUECKE,
    col,
    setze,
  };
})();
window.WKRAM = WKRAM;
