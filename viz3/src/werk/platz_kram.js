// ===================== v26-stimmig (23.12.2026): what lies about at the workshop, as one thing of today a draft can clear away (WKRAM) =====================
// The blue tarpaulins over the band mill and the sander, the offcuts under a blue sheet, the blue sacks with the frame and the white boxes stand in the axis of
// every main way. In the garden of today they belong; in a finished garden the workshop is tidy: one sees the machines. It is a thing of today like the washing
// post (garden/heute_reg.js HEUTE, key 'kram'): taken away in a draft (GBAU.state.best['h:kram'] = { weg: true }), never moved, back with „Wie heute“.
// The sheets are groups of their own (garden/workshop.js WORKS.rein); the rest is part of the merged nets and leaves them the first time it is cleared away
// (werk/platz_loesen.js), as a machine does that a draft moves. Nothing is built, nothing runs per frame. Today's garden only (phase 0).
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD, COL } from '../core/geo.js';
import { HEUTE } from '../garden/heute_reg.js';
import { SAW_PH, WORKS } from '../garden/workshop.js';
export const WKRAM = (() => {
  const NIE = 1e9, // a phase no game reaches
    Bw = () => BUILD.werkstatt,
    // where it lies in the workshop as built [x0, x1, y0, y1, z0, z1]: the offcuts on their pallet, the sacks with frame and boxes, the box before the mill
    S = {
      key: 'kram',
      kasten: [
        [-9.75, -7.75, -40.6, -38.55, 0.004, 1.4],
        [1.3, 3.5, -40.6, -38.8, 0.004, 1.2],
        [-0.63, -0.17, -38.53, -38.15, 0.004, 0.33],
      ],
      g: null,
      weg: false,
    },
    STAPEL = /^(stack|junk)$/,
    col = [];
  if (Bw())
    for (const e of COL) if (e && e[8] === SAW_PH && STAPEL.test(e[6]) && Bw().rotSet.has(e[9])) col.push([e, e[7]]);
  function lege() {
    const B = Bw();
    if (S.weg && !S.g && window.WLOESEN) S.g = window.WLOESEN.heraus(B.root, S, B.pivot);
    if (S.g) S.g.visible = !S.weg;
    for (const [e, ph] of col) e[7] = S.weg || B.weg ? NIE : ph;
    WORKS.rein(S.weg);
  }
  function setze(c) {
    const weg = !!(c && c.weg);
    if (weg === S.weg) return;
    S.weg = weg;
    lege();
    markDirty(true);
  }
  const leer = new THREE.Group();
  if (Bw())
    HEUTE.set('kram', {
      key: 'kram',
      name: 'Planen und Säcke an der Werkstatt',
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
  // (the lean-to taken down puts its colliders to sleep and wakes them again: once more after every change)
  KERN.on('gbbest:geaendert', () => S.weg && lege());
  return {
    get weg() {
      return S.weg;
    },
    S,
    col,
    setze,
  };
})();
window.WKRAM = WKRAM;
