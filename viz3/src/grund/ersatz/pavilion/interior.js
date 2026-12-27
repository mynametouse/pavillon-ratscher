// planer: no pavilion – what the rest of the program takes from its interior: the counter of the furniture's keys, the stove's glow, and the lights other places borrow
// (KERN.lights: planned lamps, a fire). LIGHTS has the two of the tower at its end, by number (game/home.js) – they are in no scene: every lamp costs each pixel
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
export const ITEMKEY = { n: 0 };
export const glowMat = new THREE.MeshBasicMaterial({ color: 0x0c0907 });
window.LIGHTS = [5, 3.6, 3.5, 7, 4.5, 0, 0].map(weit => {
  const l = new THREE.PointLight(0xffd09a, 0, weit, 2);
  l.position.set(0, -50, 0);
  if (weit) scene.add(l);
  return l;
});
KERN.lights.pool(
  [0, 3, 4, 2, 1].map(i => window.LIGHTS[i]),
  { home: () => false, restore: () => {} }
);
