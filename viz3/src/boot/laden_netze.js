// ===================== LADENETZE: many parts written straight into one net (natur-laden, 23.12.2026) =====================
// render/zmerge.js joins some thousand small static meshes per material once at the start. It used to unfold each one (toNonIndexed), copy it, move
// the copy into place and copy that once more into the net: four passes and three throw-away arrays a part. Here every corner is read once, moved
// and written where it belongs – the same numbers, bit for bit (test/unit/natur_laden.test.mjs compares with three's own way).
//   fuege([{ g, m, von, n }])  g: a geometry with position, normal, uv; m: its matrix or null; von, n: which corners, counted unfolded
//                              → { p, n, u } for one BufferGeometry without index
import * as THREE from 'three';
export const LADENETZE = (() => {
  const N3 = new THREE.Matrix3();
  const schlicht = (a, k) =>
    !!a && !a.isInterleavedBufferAttribute && a.itemSize === k && !a.normalized && a.array instanceof Float32Array;
  function fuege(T) {
    let N = 0;
    for (const t of T) N += t.n;
    const P = new Float32Array(N * 3),
      Q = new Float32Array(N * 3),
      U = new Float32Array(N * 2);
    let o3 = 0,
      o2 = 0;
    for (const t of T) {
      let { g, m } = t;
      const A = g.attributes;
      if (!schlicht(A.position, 3) || !schlicht(A.normal, 3) || !schlicht(A.uv, 2)) {
        // (packed or interleaved numbers: three's own way for this part)
        g = g.index ? g.toNonIndexed() : g.clone();
        if (m) g.applyMatrix4(m);
        P.set(g.attributes.position.array.subarray(t.von * 3, (t.von + t.n) * 3), o3);
        Q.set(g.attributes.normal.array.subarray(t.von * 3, (t.von + t.n) * 3), o3);
        U.set(g.attributes.uv.array.subarray(t.von * 2, (t.von + t.n) * 2), o2);
        o3 += t.n * 3;
        o2 += t.n * 2;
        continue;
      }
      const p = A.position.array,
        q = A.normal.array,
        u = A.uv.array,
        ix = g.index ? g.index.array : null,
        bis = t.von + t.n;
      if (!m) {
        for (let i = t.von; i < bis; i++, o3 += 3, o2 += 2) {
          const v = ix ? ix[i] : i;
          P[o3] = p[v * 3];
          P[o3 + 1] = p[v * 3 + 1];
          P[o3 + 2] = p[v * 3 + 2];
          Q[o3] = q[v * 3];
          Q[o3 + 1] = q[v * 3 + 1];
          Q[o3 + 2] = q[v * 3 + 2];
          U[o2] = u[v * 2];
          U[o2 + 1] = u[v * 2 + 1];
        }
        continue;
      }
      const e = m.elements,
        f = N3.getNormalMatrix(m).elements;
      for (let i = t.von; i < bis; i++, o3 += 3, o2 += 2) {
        const v = ix ? ix[i] : i;
        let x = p[v * 3],
          y = p[v * 3 + 1],
          z = p[v * 3 + 2];
        const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
        P[o3] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
        P[o3 + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
        P[o3 + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
        x = q[v * 3];
        y = q[v * 3 + 1];
        z = q[v * 3 + 2];
        const a = f[0] * x + f[3] * y + f[6] * z,
          b = f[1] * x + f[4] * y + f[7] * z,
          c = f[2] * x + f[5] * y + f[8] * z,
          l = 1 / (Math.sqrt(a * a + b * b + c * c) || 1);
        Q[o3] = a * l;
        Q[o3 + 1] = b * l;
        Q[o3 + 2] = c * l;
        U[o2] = u[v * 2];
        U[o2 + 1] = u[v * 2 + 1];
      }
    }
    return { p: P, n: Q, u: U };
  }
  return { fuege };
})();
