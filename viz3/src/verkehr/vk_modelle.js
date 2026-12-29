// ===================== feat/verkehr-real 3: the traffic's vehicles on this page (VKMOD; what they are and how they are asked for: verkehr/vk_werk.js) =====================
import * as THREE from 'three';
import { scene, COARSE } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { VKTYPEN } from './vk_typen.js';
import { vkWerk } from './vk_werk.js';
export const VKMOD = vkWerk({
  THREE,
  scene,
  COARSE,
  markDirty,
  werker: new URL('lazy/verkehr-bau.js', document.baseURI).href,
});
window.VKMOD = VKMOD;
window.VKTYPEN = VKTYPEN;
