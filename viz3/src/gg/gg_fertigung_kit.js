// ===================== V29b: what the scenes of the production share (GGFKIT) =====================
// Small helpers of „Vom Block zum Brett“: a scene has a frame of its own (x, y on the ground, z up, metres) and moves its things by how far a step is through.
//   GGFKIT.ort(x, y, z, w)   that frame → three's axes        .setz(o, x, y, z)        .q4(X, Y, Z)   a turn from its three axes
//   GGFKIT.teil(t, a, b)     0 before a, 1 after b, soft between        .mix .clamp .glatt        .bogen(a, b, u, h, w)   from a to b over a hump
//   GGFKIT.viele(L, n)       one thing n times, placed one by one: { G, setz(i, p, q, s), zahl(k) }        .ausNetz(N, teil)   its meshes out of a FNETZ
//   GGFKIT.netz(g, M, name)  a mesh of this scene
//   GGFKIT.fahrt(L, k)       a way through many places, [[when, [number …]] …], smooth: it stops only at its ends and where it turns back
//   GGFKIT.stueck(P, x0, x1, y0, y1, z0, z1)   a piece of the block P (FBLOCK.plan), two materials: end grain above and below, its sides
import * as THREE from 'three';
import { FBLOCK } from '../fert/fert_block.js';
import { FSTOFF } from '../fert/fert_stoff.js';
export const GGFKIT = (() => {
  const { min, max, sin, PI } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    teil = (t, a, b) => glatt((t - a) / (b - a)),
    mix = (a, b, k) => a + (b - a) * k,
    v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
    ort = (x, y, z, w = v3()) => w.set(x, z, -y),
    q4 = (X, Y, Z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)),
    AUFRECHT = new THREE.Quaternion();
  function setz(o, x, y, z) {
    ort(x, y, z, o.position);
    return o;
  }
  const bogen = (a, b, u, h, w) => {
    w.lerpVectors(a, b, glatt(u));
    w.y += h * sin(PI * clamp(u, 0, 1));
    return w;
  };
  const netz = (g, M, name) => {
    const m = new THREE.Mesh(g, M);
    m.name = 'fert:' + name;
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    m.frustumCulled = false;
    return m;
  };
  // many of one thing: its meshes instanced, placed one by one
  const _m = new THREE.Matrix4(),
    _s = v3(1, 1, 1);
  function viele(L, n) {
    const G = new THREE.Group(),
      I = L.map(([g, mt]) => {
        const m = new THREE.InstancedMesh(g, mt, n);
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        m.userData.noMerge = true;
        m.count = 0;
        G.add(m);
        return m;
      });
    G.userData.noMerge = true;
    return {
      G,
      setz(i, p, q = AUFRECHT, s = 1) {
        _m.compose(p, q, typeof s === 'number' ? _s.setScalar(s) : _s.copy(s));
        for (const m of I) {
          m.setMatrixAt(i, _m);
          m.instanceMatrix.needsUpdate = true;
        }
      },
      zahl(k) {
        for (const m of I) m.count = k;
      },
    };
  }
  const ausNetz = (N, t) =>
    Object.entries(N)
      .filter(([k]) => k.startsWith(t + ':'))
      .map(([k, n]) => [FSTOFF.geo(n), FSTOFF.mat(k.split(':')[1])]);
  // a piece of the block: x along the panels' breadth, y from panel to panel, z down the grain (mm in the block, z from its foot); end grain lies on top and below
  function stueck(P, x0, x1, y0, y1, z0, z1) {
    const g = new THREE.BufferGeometry(),
      pos = [],
      nor = [],
      uv = [],
      idx = [],
      { w, t, quer } = P,
      // (V58: of a slice that is cut apart every board has the whole picture, the strip begins it anew – it repeats)
      hirn = (x, y) => (quer ? [y / t + 0.5, x / w + 0.5] : P.teil ? [(x + w / 2 - 1) / P.teil.saege, y / t + 0.5] : [x / w + 0.5, y / t + 0.5]), // prettier-ignore
      seite = (x, y, z, enden) => [enden ? (w + y + t / 2) / (w + t) : (x + w / 2) / (w + t), z / FBLOCK.PLATTE.l],
      vier = (E, n, f) => {
        const o = pos.length / 3;
        for (const [x, y, z] of E) {
          pos.push(x / 1000, z / 1000, -y / 1000);
          nor.push(n[0], n[2], -n[1]);
          uv.push(...f(x, y, z));
        }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
    vier([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], hirn); // prettier-ignore
    vier([[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], [0, 0, -1], hirn); // prettier-ignore
    const L = (x, y, z) => seite(x, y, z, false),
      E = (x, y, z) => seite(x, y, z, true);
    vier([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], [0, 1, 0], L); // prettier-ignore
    vier([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], L); // prettier-ignore
    vier([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], E); // prettier-ignore
    vier([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], [-1, 0, 0], E); // prettier-ignore
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3));
    g.setIndex(idx);
    g.addGroup(0, 12, 0);
    g.addGroup(12, 24, 1);
    return g;
  }
  // k of a way through L = [[when, [number …]] …]: smooth, it stops only at its two ends and where it turns back
  function fahrt(L, k) {
    const n = L.length;
    if (k <= L[0][0]) return L[0][1].slice();
    if (k >= L[n - 1][0]) return L[n - 1][1].slice();
    let i = 0;
    while (k > L[i + 1][0]) i++;
    const [a, A] = L[i],
      [b, C] = L[i + 1],
      h = b - a,
      t = (k - a) / h,
      u = t * t * (3 - 2 * t),
      p = t * (1 - t) * (1 - t) * h,
      q = t * t * (1 - t) * h,
      steil = (j, m) => {
        const [x0, X0] = L[m - 1],
          X1 = L[m][1],
          [x2, X2] = L[m + 1];
        return (X1[j] - X0[j]) * (X2[j] - X1[j]) > 0 ? (X2[j] - X0[j]) / (x2 - x0) : 0;
      };
    return A.map((v, j) => v + (C[j] - v) * u + (i ? steil(j, i) * p : 0) - (i + 2 < n ? steil(j, i + 1) * q : 0));
  }
  return { clamp, glatt, teil, mix, v3, ort, q4, AUFRECHT, setz, bogen, fahrt, netz, viele, ausNetz, stueck };
})();
