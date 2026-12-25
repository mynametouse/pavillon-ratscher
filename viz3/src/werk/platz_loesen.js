// ===================== v25-werkstatt (23.12.2026): one piece of the workshop taken out of the merged nets (WLOESEN) =====================
// The lean-to of today is drawn as one net per material (render/zmerge.js; the small things: garden/details_haus2.js) – as long as nothing in it is moved, that
// is as cheap as it gets. When a draft moves the table saw or a bench for the first time, its triangles get nets of their own: the corners stay where they are
// in memory (both nets share the attributes), only the lists of triangles are divided. A triangle belongs to a piece when its middle lies in one of the piece's
// boxes [x0, x1, y0, y1, z0, z1] (the workshop as built, garden/workshop.js) and its corners not far outside – a box ends just above the floor and before the
// wall, so sawdust, pavers, posts and what hangs on the wall stay with the building.
//   WLOESEN.heraus(root, S, V0)   the piece S { kasten: [box …], P, stoff: only from the nets of this material, immer: also from those that stay when
//                                 building begins (v26-stimmig) } out of the nets under root (its frame: the workshop as built minus V0 = its pivot)
//                                 → a group (child of root) with the nets, standing where they stood; null when nothing of it is there
//   WLOESEN.n                     triangles taken out so far, .ms the longest it took
import * as THREE from 'three';
export const WLOESEN = (() => {
  const st = { n: 0, ms: 0, netze: 0 };
  const M = new THREE.Matrix4(),
    INV = new THREE.Matrix4();
  // the nets that can hold parts of a piece: today's (they end with phase 1), not instanced, not in a group that is something of its own
  function netze(root, immer) {
    const out = [];
    const geh = (o, tief) => {
      for (const k of o.children) {
        if (k.userData.eigen || k.userData.mergeRoot || k.userData.glb || k.isLight) continue;
        if (k.isMesh && !k.isInstancedMesh && !k.isSkinnedMesh && k.geometry && k.geometry.attributes.position) {
          const u = k.userData;
          if ((u.merged || u.haus2) && (immer || u.phEnd != null) && !Array.isArray(k.material)) out.push(k);
        } else if (tief < 2) geh(k, tief + 1);
      }
    };
    geh(root, 0);
    return out;
  }
  // its corners in the workshop as built, once for each net (nothing in it moves against the building)
  function orte(me, V0) {
    if (me.userData.wsOrt) return me.userData.wsOrt;
    const p = me.geometry.attributes.position,
      e = M.copy(INV).multiply(me.matrixWorld).elements,
      a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      a[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12] + V0[0];
      a[i * 3 + 1] = -(e[2] * x + e[6] * y + e[10] * z + e[14]) + V0[1];
      a[i * 3 + 2] = e[1] * x + e[5] * y + e[9] * z + e[13];
    }
    return (me.userData.wsOrt = a);
  }
  // … and none of its corners lies far outside: a post, a wall, a cable that only passes by stays with the building
  const RAND = 0.06;
  function ganz(A, a, b, c, k) {
    for (const i of [a, b, c])
      for (let q = 0; q < 3; q++) {
        const v = A[i * 3 + q];
        if (v < k[q * 2] - RAND || v > k[q * 2 + 1] + RAND) return false;
      }
    return true;
  }
  function kugel(geo, idx) {
    const p = geo.attributes.position,
      B = new THREE.Box3(),
      v = new THREE.Vector3();
    for (const i of idx) B.expandByPoint(v.fromBufferAttribute(p, i));
    const c = B.getCenter(new THREE.Vector3());
    let r = 0;
    for (const i of idx) r = Math.max(r, v.fromBufferAttribute(p, i).distanceTo(c));
    geo.boundingBox = B;
    geo.boundingSphere = new THREE.Sphere(c, r);
  }
  function heraus(root, S, V0) {
    const t0 = performance.now(),
      g = new THREE.Group();
    root.updateMatrixWorld(true);
    INV.copy(root.matrixWorld).invert();
    // (the box round all of them first: most triangles fall out with one comparison)
    const K = S.kasten,
      G = [0, 2, 4].flatMap(i => [Math.min(...K.map(k => k[i])), Math.max(...K.map(k => k[i + 1]))]);
    for (const me of netze(root, S.immer)) {
      if (S.stoff && me.material !== S.stoff) continue;
      const geo = me.geometry,
        ix = geo.index ? geo.index.array : null,
        n = ix ? ix.length : geo.attributes.position.count,
        A = orte(me, V0),
        drin = [],
        rest = [];
      for (let t = 0; t < n; t += 3) {
        const a = ix ? ix[t] : t,
          b = ix ? ix[t + 1] : t + 1,
          c = ix ? ix[t + 2] : t + 2,
          x = (A[a * 3] + A[b * 3] + A[c * 3]) / 3,
          y = (A[a * 3 + 1] + A[b * 3 + 1] + A[c * 3 + 1]) / 3,
          z = (A[a * 3 + 2] + A[b * 3 + 2] + A[c * 3 + 2]) / 3;
        const ja =
          x > G[0] &&
          x < G[1] &&
          y > G[2] &&
          y < G[3] &&
          z > G[4] &&
          z < G[5] &&
          K.some(k => x > k[0] && x < k[1] && y > k[2] && y < k[3] && z > k[4] && z < k[5]) &&
          ganz(A, a, b, c, G);
        (ja ? drin : rest).push(a, b, c);
      }
      if (!drin.length) continue;
      const neu = new THREE.BufferGeometry();
      for (const [k, q] of Object.entries(geo.attributes)) neu.setAttribute(k, q);
      neu.setIndex(new THREE.BufferAttribute(new Uint32Array(drin), 1));
      kugel(neu, drin);
      const m = new THREE.Mesh(neu, me.material);
      m.name = me.name;
      m.castShadow = me.castShadow;
      m.receiveShadow = me.receiveShadow;
      m.renderOrder = me.renderOrder;
      m.visible = me.visible;
      // (fort: the building it comes from may be hidden just now, a piece comes and goes by its own group – v45-aufbau: the odds and ends stayed away for good)
      m.userData = Object.assign({}, me.userData, { wsOrt: undefined, noMerge: true, wsStueck: true, fort: false });
      m.matrixAutoUpdate = false;
      m.matrix.copy(INV).multiply(me.matrixWorld);
      g.add(m);
      // (counted on: who draws copies of the nets – render/farb_buendel.js, render/schatten_wahl.js – looks at the version, and would go on drawing the
      // machine where it stood)
      const v = geo.index ? geo.index.version : 0,
        neuIx = new THREE.BufferAttribute(new Uint32Array(rest), 1);
      neuIx.version = v + 1;
      geo.setIndex(neuIx);
      st.n += drin.length / 3;
      st.netze++;
    }
    st.ms = Math.max(st.ms, performance.now() - t0);
    if (!g.children.length) return null;
    g.name = 'werk:' + (S.key || '');
    g.userData.eigen = true;
    root.add(g);
    return g;
  }
  return Object.assign(st, { heraus });
})();
window.WLOESEN = WLOESEN;
