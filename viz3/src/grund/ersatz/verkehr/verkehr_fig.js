// planer: one plain material for birds in the sky (audio/klang_zug.js, tiere/voegel.js)
import * as THREE from 'three';
let m = null;
export const VFIG = {
  mat: () => (m = m || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.9 })),
};
