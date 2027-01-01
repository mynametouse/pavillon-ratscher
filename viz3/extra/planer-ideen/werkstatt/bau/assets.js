// stands in for core/assets.js in the workbench
import * as THREE from 'three';
export const ANISO = 8;
export const plain = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
