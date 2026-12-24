// ===================== a coarse net of a model, for far away (altlasten, 23.12.2026) =====================
// Some models of others came with thousands of triangles and one single net: a goat (16,800), the trunk of an old apple tree (6,000). From the village, 230 m
// away, where a goat is five points long, they were drawn whole. vergroebert(geo, k) draws the corners of a net together on a grid of 1/k of its length: a corner
// of the new net stands for all corners of a cell that belong to the same piece of the picture; the pieces of a cell share place and bones, so nothing gapes along a
// seam. Same attributes, so the same shader program. 10 to 60 ms per net on a slow machine – made when the page stands, not in a frame that needs it.
import * as THREE from 'three';
export function vergroebert(geo, k) {
  const A = geo.attributes,
    P = A.position,
    I = geo.index,
    n = P.count,
    nI = I ? I.count : n,
    ecke = i => (I ? I.getX(i) : i),
    MIT = Object.keys(A).filter(a => a !== 'position' && a !== 'skinIndex' && a !== 'skinWeight'); // these are the mean of a cell's corners
  const U = new Uint32Array(n).map((v, i) => i), // the pieces of the picture: what hangs together by triangles
    wurzel = i => {
      while (U[i] !== i) i = U[i] = U[U[i]];
      return i;
    };
  for (let i = 0; i + 2 < nI; i += 3) {
    const a = wurzel(ecke(i));
    U[wurzel(ecke(i + 1))] = a;
    U[wurzel(ecke(i + 2))] = a;
  }
  const b = new THREE.Box3().setFromBufferAttribute(P),
    q = b.getSize(new THREE.Vector3()),
    z = Math.max(q.x, q.y, q.z) / k,
    zelle = new Array(n),
    Z = new Map();
  for (let i = 0; i < n; i++) {
    // (0.137: the grid stands a little askew – a seam lies on a model's plane of symmetry, and there its two sides must not fall into two cells by a rounding)
    const p = [P.getX(i), P.getY(i), P.getZ(i)],
      s =
        Math.floor((p[0] - b.min.x) / z + 0.137) +
        1e3 * Math.floor((p[1] - b.min.y) / z + 0.137) +
        1e6 * Math.floor((p[2] - b.min.z) / z + 0.137);
    let c = Z.get(s);
    if (!c) Z.set(s, (c = { n: 0, p: [0, 0, 0], e: 0, d: Infinity, T: new Map() }));
    c.n++;
    p.forEach((v, j) => (c.p[j] += v));
    zelle[i] = c;
  }
  for (const c of Z.values()) c.p = c.p.map(v => v / c.n);
  for (let i = 0; i < n; i++) {
    const c = zelle[i],
      d = Math.hypot(P.getX(i) - c.p[0], P.getY(i) - c.p[1], P.getZ(i) - c.p[2]);
    if (d < c.d) {
      c.d = d;
      c.e = i; // whose bones it takes
    }
  }
  const E = [],
    ix = [],
    da = new Set(),
    neu = i => {
      const c = zelle[i],
        w = wurzel(i);
      let e = c.T.get(w);
      if (!e) {
        c.T.set(w, (e = { nr: E.length, c, n: 0, M: MIT.map(a => new Array(A[a].itemSize).fill(0)) }));
        E.push(e);
      }
      return e;
    };
  for (let i = 0; i < n; i++) {
    const e = neu(i);
    e.n++;
    MIT.forEach((a, j) => e.M[j].forEach((v, m) => (e.M[j][m] = v + A[a].getComponent(i, m))));
  }
  for (let i = 0; i + 2 < nI; i += 3) {
    const e = [0, 1, 2].map(j => ecke(i + j));
    if (zelle[e[0]] === zelle[e[1]] || zelle[e[1]] === zelle[e[2]] || zelle[e[0]] === zelle[e[2]]) continue;
    const t = e.map(j => neu(j).nr),
      m = t.indexOf(Math.min(...t)),
      s = t[m] + ',' + t[(m + 1) % 3] + ',' + t[(m + 2) % 3]; // (the same three the other way round are the back of something thin: both stay)
    if (da.has(s)) continue;
    da.add(s);
    ix.push(...t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      E.flatMap(e => e.c.p),
      3
    )
  );
  MIT.forEach((a, j) => {
    const w = E.flatMap(e => {
      const v = e.M[j].map(x => x / e.n),
        l = a === 'normal' || a === 'tangent' ? Math.hypot(v[0], v[1], v[2]) || 1 : 1;
      return v.map((x, m) => (a === 'tangent' && m === 3 ? Math.sign(x) || 1 : x / l));
    });
    g.setAttribute(a, new THREE.Float32BufferAttribute(w, A[a].itemSize));
  });
  if (A.skinIndex) {
    const knochen = (a, T) =>
      new T(
        E.flatMap(e => [0, 1, 2, 3].map(m => A[a].getComponent(e.c.e, m))),
        4
      );
    g.setAttribute('skinIndex', knochen('skinIndex', THREE.Uint16BufferAttribute));
    g.setAttribute('skinWeight', knochen('skinWeight', THREE.Float32BufferAttribute));
  }
  g.setIndex(ix);
  g.boundingBox = b;
  g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
  return g;
}
