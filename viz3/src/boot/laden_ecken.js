// ===================== LADEECKEN: boxes, normals and copies of nets without a detour (V61) =====================
// Counted on 30.12.2026: the start made 8.8 gigabytes of short-lived objects to build a garden of some hundred megabytes, and the browser spent a second and a half clearing them away; on a
// phone they stand in the memory until it does. Four of the places are three's own: the box and the sphere round a net and its normals read every corner through three calls and a
// vector, and a copied ball, tube or ring was first built once in its standard size and then thrown away. Here the same numbers are read straight from their row, in the same order and with
// the same sums – bit for bit (test/unit/laden_ecken.test.mjs compares with three's own way). What is packed, interleaved or bent by a second net goes three's way.
//   LADEECKEN.an(THREE) → puts them in place, once      LADEECKEN.alt   three's own (tests)
import * as THREE from 'three';
export const LADEECKEN = (() => {
  const S = { an: null, alt: {} };
  // a plain row of threes: nothing between, nothing to unpack
  const schlicht = a =>
    !!a && !a.isInterleavedBufferAttribute && !a.isGLBufferAttribute && a.itemSize === 3 && !a.normalized;
  S.an = T => {
    if (S.alt.kasten) return;
    const K = T.Box3.prototype,
      G = T.BufferGeometry.prototype,
      alt = (S.alt = {
        kasten: K.setFromBufferAttribute,
        kugel: G.computeBoundingSphere,
        richtung: G.computeVertexNormals,
        laenge: G.normalizeNormals,
        kopie: G.clone,
      });
    K.setFromBufferAttribute = function (a) {
      if (!schlicht(a)) return alt.kasten.call(this, a);
      const p = a.array;
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity;
      for (let i = 0, n = a.count * 3; i < n; i += 3) {
        const x = p[i],
          y = p[i + 1],
          z = p[i + 2];
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        z0 = Math.min(z0, z);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
        z1 = Math.max(z1, z);
      }
      this.min.set(x0, y0, z0);
      this.max.set(x1, y1, z1);
      return this;
    };
    const B = new T.Box3();
    G.computeBoundingSphere = function () {
      const a = this.attributes.position;
      if (!schlicht(a) || this.morphAttributes.position) return alt.kugel.call(this);
      if (this.boundingSphere === null) this.boundingSphere = new T.Sphere();
      const c = this.boundingSphere.center,
        p = a.array;
      B.setFromBufferAttribute(a).getCenter(c);
      const { x, y, z } = c;
      let r = 0;
      for (let i = 0, n = a.count * 3; i < n; i += 3) {
        const dx = x - p[i],
          dy = y - p[i + 1],
          dz = z - p[i + 2];
        r = Math.max(r, dx * dx + dy * dy + dz * dz);
      }
      this.boundingSphere.radius = Math.sqrt(r);
      if (isNaN(this.boundingSphere.radius)) alt.kugel.call(this); // (says so)
    };
    G.computeVertexNormals = function () {
      const a = this.attributes.position,
        ix = this.index;
      if (!schlicht(a) || (this.attributes.normal && !schlicht(this.attributes.normal)) || (ix && ix.normalized))
        return alt.richtung.call(this);
      if (this.attributes.normal) this.attributes.normal.array.fill(0, 0, this.attributes.normal.count * 3);
      else this.setAttribute('normal', new T.BufferAttribute(new Float32Array(a.count * 3), 3));
      const p = a.array,
        q = this.attributes.normal,
        N = q.array,
        I = ix && ix.array;
      for (let i = 0, n = ix ? ix.count : a.count; i < n; i += 3) {
        const A = (I ? I[i] : i) * 3,
          V = (I ? I[i + 1] : i + 1) * 3,
          C = (I ? I[i + 2] : i + 2) * 3,
          cx = p[C] - p[V],
          cy = p[C + 1] - p[V + 1],
          cz = p[C + 2] - p[V + 2],
          ax = p[A] - p[V],
          ay = p[A + 1] - p[V + 1],
          az = p[A + 2] - p[V + 2],
          x = cy * az - cz * ay,
          y = cz * ax - cx * az,
          z = cx * ay - cy * ax;
        if (!I) {
          N[A] = N[V] = N[C] = x;
          N[A + 1] = N[V + 1] = N[C + 1] = y;
          N[A + 2] = N[V + 2] = N[C + 2] = z;
          continue;
        }
        // (a triangle with two corners in one: three reads all three before it writes, so the last one counts)
        const nax = N[A] + x,
          nay = N[A + 1] + y,
          naz = N[A + 2] + z,
          nvx = N[V] + x,
          nvy = N[V + 1] + y,
          nvz = N[V + 2] + z,
          ncx = N[C] + x,
          ncy = N[C + 1] + y,
          ncz = N[C + 2] + z;
        N[A] = nax;
        N[A + 1] = nay;
        N[A + 2] = naz;
        N[V] = nvx;
        N[V + 1] = nvy;
        N[V + 2] = nvz;
        N[C] = ncx;
        N[C + 1] = ncy;
        N[C + 2] = ncz;
      }
      this.normalizeNormals();
      q.needsUpdate = true;
    };
    G.normalizeNormals = function () {
      const a = this.attributes.normal;
      if (!schlicht(a)) return alt.laenge.call(this);
      const N = a.array;
      for (let i = 0, n = a.count * 3; i < n; i += 3) {
        const x = N[i],
          y = N[i + 1],
          z = N[i + 2],
          k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
        N[i] = x * k;
        N[i + 1] = y * k;
        N[i + 2] = z * k;
      }
    };
    // a copy of a ball is a net with the same rows; its measures and its kind go along
    G.clone = function () {
      if (!this.parameters || this.isInstancedBufferGeometry) return alt.kopie.call(this);
      const g = new T.BufferGeometry();
      G.copy.call(g, this);
      g.type = this.type;
      g.parameters = Object.assign({}, this.parameters);
      return g;
    };
    // … and a copied row is copied once, not twice (its kind knows only how to begin from a list)
    for (const k of ['Int8', 'Uint8', 'Uint8Clamped', 'Int16', 'Uint16', 'Int32', 'Uint32', 'Float32']) {
      const A = T[k + 'BufferAttribute'];
      if (A)
        A.prototype.clone = function () {
          return new T.BufferAttribute(this.array, this.itemSize).copy(this);
        };
    }
  };
  S.an(THREE);
  return S;
})();
window.LADEECKEN = LADEECKEN; // tests
