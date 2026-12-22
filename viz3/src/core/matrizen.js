// ===================== matrizen (22.12.2026): the matrices of what does not move are not worked out anew in every picture (MATRIZEN) =====================
// three composes the matrix of every object and multiplies it with its parent's before every render – 3500 objects in the garden, 2.3 ms
// per picture on Falko's laptop, and nearly all of them stand still. Here Object3D.updateMatrixWorld composes an object's matrix only
// when its place, turn or size changed since the last time, and works out its world matrix only when its own or its parent's did.
// The results are the same numbers. What counts as a change:
//   · position, quaternion or scale differ from those the matrix was made of;
//   · someone called updateMatrix() or set matrixWorldNeedsUpdate (three's own flag), or the parent's update is forced;
//   · the parent's world matrix is another one than last time – moved, or a new parent (every world matrix worked out gets a number of
//     its own, _wv; a child keeps the number its own was made with, _pv).
// The number _wv also tells others at a glance whether an object moved (render/farb_buendel.js).
// ?nomatrizen: three's own function, as before.
import * as THREE from 'three';

export const MATRIZEN = (() => {
  const S = { an: !/[?&]nomatrizen\b/.test(location.search), n: 0 };
  const P = THREE.Object3D.prototype,
    alt = P.updateMatrixWorld;
  let lfd = 0;
  function neu(force) {
    if (this.matrixAutoUpdate) {
      const p = this.position,
        q = this.quaternion,
        s = this.scale;
      let c = this._ort;
      if (c === undefined) c = this._ort = [NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN];
      if (
        c[0] !== p.x ||
        c[1] !== p.y ||
        c[2] !== p.z ||
        c[3] !== q._x ||
        c[4] !== q._y ||
        c[5] !== q._z ||
        c[6] !== q._w ||
        c[7] !== s.x ||
        c[8] !== s.y ||
        c[9] !== s.z
      ) {
        this.updateMatrix();
        c[0] = p.x;
        c[1] = p.y;
        c[2] = p.z;
        c[3] = q._x;
        c[4] = q._y;
        c[5] = q._z;
        c[6] = q._w;
        c[7] = s.x;
        c[8] = s.y;
        c[9] = s.z;
      }
    }
    const up = this.parent;
    if (this.matrixWorldNeedsUpdate || force || (up !== null && up._wv !== this._pv)) {
      if (this.matrixWorldAutoUpdate === true) {
        if (up === null) this.matrixWorld.copy(this.matrix);
        else this.matrixWorld.multiplyMatrices(up.matrixWorld, this.matrix);
      }
      this._pv = up === null ? 0 : up._wv;
      this._wv = ++lfd;
      this.matrixWorldNeedsUpdate = false;
      force = true;
    }
    const children = this.children;
    for (let i = 0, l = children.length; i < l; i++) children[i].updateMatrixWorld(force);
  }
  function schalte(an) {
    S.an = !!an;
    P.updateMatrixWorld = S.an ? neu : alt;
    return S.an;
  }
  if (S.an) P.updateMatrixWorld = neu;
  return { S, schalte, alt, neu };
})();
window.MATRIZEN = MATRIZEN;
