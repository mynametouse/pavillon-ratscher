// ===================== natur-baeume (23.12.2026): the crown of the old apple trees (BAUMAPFEL) =====================
// The old apple trees are a model (Poly Haven „island_tree_02“, CC0): a gnarled trunk as in Falko's garden, real boughs – and a crown of few, large
// single leaves that hung in the air (drawn at half their number and one and a half times their size; the twigs that would carry them are too thin
// to be drawn). Its leaves are not drawn any more: a crown of leaf sprays grows on its own boughs instead. Where: worked out once from the model
// itself (cells of 0.3 m that hold leaves of its own; each spray's foot is the nearest point of a bough, its direction from there to the leaves
// and a little outwards), kept here as seven small numbers a spray.
//   BAUMAPFEL.orte()             [[x, y, z, dx, dy, dz, size 0…1] …] in the model's metres (y up, the trunk's foot at the origin)
//   BAUMAPFEL.krone(o)           → BufferGeometry: leaf cards as the kit makes them (four vertices a card, two crossed cards a spray)
//                                o: gross: a spray's length at size 1 (the model's metres), je: sprays a place, saat
//   BAUMAPFEL.ohneLose(geo, sk)  the model's boughs without the crumbs that hang in the air → how many triangles went
//   BAUMAPFEL.STAMM              the trunk's box in the model's metres – how the model's own mesh lies in its frame (garden/laub_jahr.js)
// Pure: no page, no clock (viz3/test/unit/natur_baeume.test.mjs).
import * as THREE from 'three';
export const BAUMAPFEL = (() => {
  const Q = 0.027,
    STAMM = { min: [-1.1161, -0.017, -0.4545], max: [1.24, 2.5985, 2.2641] },
    D =
      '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';
  let L = null;
  function orte() {
    if (L) return L;
    const s = atob(D);
    L = [];
    for (let i = 0; i + 6 < s.length; i += 7) {
      const b = k => ((s.charCodeAt(i + k) + 128) & 255) - 128;
      L.push([b(0) * Q, b(1) * Q, b(2) * Q, b(3) / 120, b(4) / 120, b(5) / 120, b(6) / 120]);
    }
    return L;
  }
  function krone({ gross = 0.5, je = 1, saat = 7 } = {}) {
    let s = saat;
    const z = () => (s = (s * 16807) % 2147483647) / 2147483647,
      pos = [],
      uv = [],
      idx = [],
      q = new THREE.Quaternion(),
      r = new THREE.Quaternion(),
      auf = new THREE.Vector3(0, 1, 0),
      d = new THREE.Vector3(),
      v = new THREE.Vector3();
    for (const [x, y, zz, dx, dy, dz, g] of orte())
      for (let j = 0; j < je; j++) {
        // (the spray's foot a little way back along the bough, a turn of its own, no two alike)
        d.set(dx + (z() - 0.5) * 0.7, dy + (z() - 0.5) * 0.5, dz + (z() - 0.5) * 0.7).normalize();
        const l = gross * (0.62 + 0.38 * g) * (0.78 + 0.44 * z()),
          w = z() * 6.283;
        q.setFromUnitVectors(auf, d);
        for (const a of [w, w + 1.5708]) {
          r.setFromAxisAngle(auf, a).premultiply(q);
          const b = pos.length / 3;
          for (const [e, f] of [
            [-0.5, 1],
            [-0.5, 0],
            [0.5, 0],
            [0.5, 1],
          ]) {
            v.set(e * l, (f - 0.12) * l, 0).applyQuaternion(r);
            pos.push(x + v.x, y + v.y, zz + v.z);
            uv.push(e + 0.5, f);
          }
          idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }
  // The model's boughs are some 1600 single pieces; a hundred crumbs of them hang in the air beside the crown (what carried them was left out when the
  // model was made smaller). Pieces that touch (a grid of g metres) belong together; groups of less than `min` triangles go. sk: metres per unit of
  // the geometry [x, y, z]. Changes the geometry's index → how many triangles went
  function ohneLose(geo, sk = [1, 1, 1], g = 0.05, min = 60) {
    const P = geo.attributes.position,
      I = geo.index.array,
      n = P.count,
      pa = Int32Array.from({ length: n }, (_, i) => i),
      von = i => {
        while (pa[i] !== i) {
          pa[i] = pa[pa[i]];
          i = pa[i];
        }
        return i;
      },
      zu = (a, b) => {
        a = von(a);
        b = von(b);
        if (a !== b) pa[Math.max(a, b)] = Math.min(a, b);
      },
      V = new Map(),
      N = 2048;
    for (let t = 0; t < I.length; t += 3) (zu(I[t], I[t + 1]), zu(I[t], I[t + 2]));
    for (let i = 0; i < n; i++) {
      const z = [P.getX(i), P.getY(i), P.getZ(i)].map((v, k) => Math.floor((v * sk[k]) / g) + N / 2),
        k = (z[0] * N + z[1]) * N + z[2];
      V.has(k) ? zu(i, V.get(k)) : V.set(k, i);
    }
    // (the neighbours of a cell, each pair once)
    const NACH = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 1, 0],
      [1, 0, 1],
      [0, 1, 1],
      [1, -1, 0],
      [1, 0, -1],
      [0, 1, -1],
    ].map(([a, b, c]) => (a * N + b) * N + c);
    for (const [k, i] of V)
      for (const d of NACH) {
        const j = V.get(k + d);
        if (j != null) zu(i, j);
      }
    const gross = new Map();
    for (let t = 0; t < I.length; t += 3) gross.set(von(I[t]), (gross.get(von(I[t])) || 0) + 1);
    const L = [];
    for (let t = 0; t < I.length; t += 3) if (gross.get(von(I[t])) >= min) L.push(I[t], I[t + 1], I[t + 2]);
    const weg = (I.length - L.length) / 3;
    if (weg) geo.setIndex(L);
    return weg;
  }
  return { STAMM, orte, krone, ohneLose };
})();
