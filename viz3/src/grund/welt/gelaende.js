// ===================== planer: the ground of the property (GELAENDE) =====================
// The heights of the packet (window.GRUNDSTUECK.gelaende) as the ground of the 3D program: garden/env.js takes the two nets instead of its flat square, everything that
// stands, walks or is planned asks KERN.ground / KERN.terrain (core/kern.js) and gets the height of the very triangle drawn there. Loads before garden/env.js.
//   GELAENDE.hoehe(x, y)    metres above the packet's origin        GELAENDE.flach   there is no slope worth a net        GELAENDE.roh(x, y)   … without the beds of its waters
//   GELAENDE.raster         { weite, schritt, n }: the cells of the square net, each cut from its lower left to its upper right corner
//   GELAENDE.netz()  GELAENDE.ring()   the geometries, x east, y north, z up (garden/env.js lays them down)
import * as THREE from 'three';
import { KERN } from '../../core/kern.js';
import { GRUND } from '../grund_schema.js';
import { BAUBETT } from '../bau/bau_bett.js';
import { GELAENDEREIN } from './gelaende_rein.js';
export const GELAENDE = (() => {
  const h = GRUND.hoehe(window.GRUNDSTUECK),
    WEITE = 240, // the near ground's picture (garden/env.js GSZ)
    probe = [];
  for (let y = -120; y <= 120; y += 12) for (let x = -120; x <= 120; x += 12) probe.push(h(x, y));
  const flach = Math.max(...probe) - Math.min(...probe) < 0.03,
    P = window.GRUNDSTUECK,
    R = GELAENDEREIN.netz(h, WEITE, flach && !BAUBETT.nass(P) ? 30 : 1.5),
    N = BAUBETT.netz(R, P); // (with the beds of brooks and ponds)
  const geo = Q => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Q.pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(Q.uv, 2));
    g.setIndex(new THREE.BufferAttribute(Q.ix, 1));
    if (Q.nor) g.setAttribute('normal', new THREE.BufferAttribute(Q.nor, 3));
    else g.computeVertexNormals();
    return g;
  };
  KERN.provide('ground', (x, y) => N.hoehe(x, y), 5);
  KERN.provide('terrain', (x, y) => N.hoehe(x, y), 5);
  return {
    hoehe: N.hoehe,
    roh: R.hoehe,
    flach,
    raster: { weite: WEITE, schritt: R.schritt, n: R.n },
    netz: () => geo(N),
    ring: () => geo(GELAENDEREIN.ring(N, 4200)),
  };
})();
