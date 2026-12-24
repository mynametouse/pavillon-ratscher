// Stand-in for core/assets.js on the workbench (tools/werkbank/station.js): only what the machines' materials ask for
import * as THREE from "three";
export const ANISO = 4;
export const plain = (o) => {
  const { envMapIntensity, ...q } = o || {};
  const m = new THREE.MeshStandardMaterial(q);
  if (envMapIntensity !== undefined) m.envMapIntensity = envMapIntensity;
  return m;
};
export const patchSV = (m) => m;
export const markDirty = () => {};
