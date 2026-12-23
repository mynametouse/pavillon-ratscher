// ===================== laden_klon: a net is copied without building another one first (natur-laden, 23.12.2026) =====================
// three's clone() makes a new geometry of the same class: for a cylinder that is a whole cylinder of the standard size with all its corners, which
// copy() then throws away. While the houses and their things are built that happens some ten thousand times. Here the class is kept, only the
// standard shape is not worked out: same corners, groups, type and parameters. What has no parameters (a net of our own) is copied as before.
import * as THREE from 'three';
const P = THREE.BufferGeometry.prototype,
  alt = P.clone;
P.clone = function () {
  if (!this.parameters || this.isInstancedBufferGeometry) return alt.call(this);
  const g = Reflect.construct(THREE.BufferGeometry, [], this.constructor); // (a net without corners, of this class)
  g.type = this.type;
  g.copy(this);
  if (!g.parameters) g.parameters = { ...this.parameters };
  return g;
};
