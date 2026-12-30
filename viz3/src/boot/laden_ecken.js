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
    // natur-start: a net moved, turned, stretched: its rows read and written straight, with the sums of three's Vector3
    const Z = T.BufferAttribute.prototype,
      eben = a => schlicht(a) && a.array instanceof Float32Array;
    alt.lage = Z.applyMatrix4;
    alt.normal = Z.applyNormalMatrix;
    alt.zeigt = Z.transformDirection;
    Z.applyMatrix4 = function (m) {
      if (!eben(this)) return alt.lage.call(this, m);
      const p = this.array,
        [a, b, c, d, e, f, g, h, i, j, k, l, q, r, s, t] = m.elements;
      for (let o = 0, n = this.count * 3; o < n; o += 3) {
        const x = p[o],
          y = p[o + 1],
          z = p[o + 2],
          w = 1 / (d * x + h * y + l * z + t);
        p[o] = (a * x + e * y + i * z + q) * w;
        p[o + 1] = (b * x + f * y + j * z + r) * w;
        p[o + 2] = (c * x + g * y + k * z + s) * w;
      }
      return this;
    };
    const drehe = (p, n, a, b, c, d, e, f, g, h, i) => {
      for (let o = 0; o < n; o += 3) {
        const x = p[o],
          y = p[o + 1],
          z = p[o + 2],
          u = a * x + d * y + g * z,
          v = b * x + e * y + h * z,
          w = c * x + f * y + i * z,
          k = 1 / (Math.sqrt(u * u + v * v + w * w) || 1);
        p[o] = u * k;
        p[o + 1] = v * k;
        p[o + 2] = w * k;
      }
    };
    Z.applyNormalMatrix = function (m) {
      if (!eben(this)) return alt.normal.call(this, m);
      drehe(this.array, this.count * 3, ...m.elements);
      return this;
    };
    Z.transformDirection = function (m) {
      if (!eben(this)) return alt.zeigt.call(this, m);
      const e = m.elements;
      drehe(this.array, this.count * 3, e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]);
      return this;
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
  // natur-start: a row of a net as plain numbers of its own (Float32Array), whatever it is packed in: what three's getComponent gives number by number, and deinterleaveGeometry before it
  const TEILER = new Map([
    [Uint32Array, [4294967295, 0]],
    [Uint16Array, [65535, 0]],
    [Uint8Array, [255, 0]],
    [Int32Array, [2147483647, 1]],
    [Int16Array, [32767, 1]],
    [Int8Array, [127, 1]],
  ]);
  S.zahlen = a => {
    const k = a.itemSize,
      n = a.count,
      L = n * k,
      A = a.isInterleavedBufferAttribute ? a.data.array : a.array,
      schritt = a.isInterleavedBufferAttribute ? a.data.stride : k,
      ab = a.isInterleavedBufferAttribute ? a.offset : 0,
      t = a.normalized && !(A instanceof Float32Array) ? TEILER.get(A.constructor) : null,
      F = new Float32Array(L);
    if ((a.normalized && !t && !(A instanceof Float32Array)) || A instanceof Uint32Array || A instanceof Int32Array) {
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) F[i * k + j] = a.getComponent(i, j);
      return F;
    }
    // (first into one kind of row, all at once – whole numbers of up to sixteen bits stand in it exactly –, then the loops have only that kind)
    if (schritt === k && !ab) F.set(L === A.length ? A : A.subarray(0, L));
    else {
      const X = A instanceof Float32Array ? A : new Float32Array(A);
      for (let i = 0, o = 0, q = ab; i < n; i++, q += schritt) for (let j = 0; j < k; j++, o++) F[o] = X[q + j];
    }
    if (t) {
      const d = t[0];
      if (t[1]) for (let o = 0; o < L; o++) F[o] = Math.max(F[o] / d, -1);
      else for (let o = 0; o < L; o++) F[o] = F[o] / d;
    }
    return F;
  };
  S.an(THREE);
  return S;
})();
window.LADEECKEN = LADEECKEN; // tests
