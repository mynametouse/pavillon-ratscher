// ===================== V29b: what the scenes of the production share (GGFKIT) =====================
// Small helpers of „Vom Block zum Brett“: a scene has a frame of its own (x, y on the ground, z up, metres) and moves its things by how far a step is through.
//   GGFKIT.ort(x, y, z, w)   that frame → three's axes        .setz(o, x, y, z)        .q4(X, Y, Z)   a turn from its three axes
//   GGFKIT.teil(t, a, b)     0 before a, 1 after b, soft between        .mix .clamp .glatt        .bogen(a, b, u, h, w)   from a to b over a hump
//   GGFKIT.viele(L, n)       one thing n times, placed one by one: { G, setz(i, p, q, s), zahl(k) }        .ausNetz(N, teil)   its meshes out of a FNETZ
//   GGFKIT.netz(g, M, name)  a mesh of this scene
import * as THREE from 'three';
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
  return { clamp, glatt, teil, mix, v3, ort, q4, AUFRECHT, setz, bogen, netz, viele, ausNetz };
})();
