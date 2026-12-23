// ===================== V27c: chips of the router (FSPAENE) =====================
// Chips are crumbs of end grain in one instanced mesh: most of them whirl inside the ring of bristles and go up the hose, some slip out at the edges, fly and lie
// where they fall. Everything in the rig's frame (three's axes).
//   FSPAENE.neu(B)    { m, streue(n, x, y, z, wz, raus), lauf(dt, sog, boden), weg(nur), z, da }   raus: the share that slips out; sog: [x, y, z] of the stub or null
import * as THREE from 'three';
import { FBRETT } from './fert_brett.js';
import { FSTOFF } from './fert_stoff.js';
export const FSPAENE = (() => {
  const { min, max, sin, cos, PI, hypot, random } = Math,
    NS = 900, // flying and lying ones together
    RAND = { plan: 0.014, kehl: 0.005, rund: 0.008, fase: 0.01 }; // where at the cutter they start
  function krume() {
    const g = new THREE.BufferGeometry(),
      l = 0.0044,
      b = 0.0015,
      pos = [],
      idx = [];
    // a crumb of end grain, a little curled
    for (let i = 0; i <= 3; i++) {
      const w = (i / 3 - 0.5) * 1.9,
        x = sin(w) * l * 0.5,
        y = (cos(w) - 0.8) * l * 0.42;
      pos.push(x, y, -b * 0.5, x, y, b * 0.5);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3));
    return g;
  }
  const _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _p = new THREE.Vector3(),
    _s = new THREE.Vector3(),
    _e = new THREE.Euler();
  function neu(B) {
    const mt = FSTOFF.mat('matt').clone();
    mt.side = THREE.DoubleSide;
    mt.name = 'fert_span';
    const m = new THREE.InstancedMesh(krume(), mt, NS);
    m.name = 'fert:spaene';
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    m.userData.noMerge = true;
    const f = new THREE.Color(),
      H = FBRETT.HOLZ[B.holz];
    for (let i = 0; i < NS; i++) {
      const k = 1.02 + random() * 0.4;
      // freshly cut wood is lighter than any face of it
      f.setRGB(
        min(1, (H.a[0] / 255) * k),
        min(1, (H.a[1] / 255) * k),
        min(1, (H.a[2] / 255) * k * 0.95),
        THREE.SRGBColorSpace
      );
      m.setColorAt(i, f);
    }
    const X = new Float32Array(NS * 3),
      V = new Float32Array(NS * 3),
      W = new Float32Array(NS * 3), // turn: angle, speed, size
      Z = new Uint8Array(NS), // 0 none, 1 flies, 2 lies, 3 on its way to the hose
      S = { m, z: Z, da: 0 };
    let nr = 0,
      neue = 0;
    function setz(i) {
      const s = Z[i] ? W[i * 3 + 2] : 0,
        w = W[i * 3];
      _p.set(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]);
      if (Z[i] === 2) _e.set(0, w, 0);
      else _e.set(w, w * 1.7, w * 0.6);
      _m.compose(_p, _q.setFromEuler(_e), _s.set(s, s, s));
      m.setMatrixAt(i, _m);
    }
    // n new ones at the cutter's rim (x, y, z in the rig's frame): they fly off the way it turns, clockwise seen from above
    S.streue = (n, x, y, z, wz, raus) => {
      const r = RAND[wz] || 0.006;
      for (let k = 0; k < n; k++) {
        const i = (nr = (nr + 1) % NS), // (the oldest place)
          w = random() * 2 * PI,
          aus = random() < raus,
          v = aus ? 0.5 + random() * 1.0 : 0.25 + random() * 0.5;
        Z[i] = aus ? 1 : 3;
        X[i * 3] = x + cos(w) * r;
        X[i * 3 + 1] = y + 0.001 + random() * 0.004;
        X[i * 3 + 2] = z + sin(w) * r;
        V[i * 3] = (cos(w) * 0.5 - sin(w) * 0.9) * v;
        V[i * 3 + 1] = (aus ? 0.15 : 0.3) + random() * 0.6;
        V[i * 3 + 2] = (sin(w) * 0.5 + cos(w) * 0.9) * v;
        W[i * 3] = random() * 6;
        W[i * 3 + 1] = (random() - 0.5) * 40;
        W[i * 3 + 2] = 0.7 + random() * 1.3;
        setz(i);
      }
      neue += n;
    };
    // boden(x, z): how high what lies at a place is
    S.lauf = (dt, sog, boden) => {
      let n = 0;
      for (let i = 0; i < NS; i++) {
        const z = Z[i],
          a = i * 3;
        if (!z || z === 2) continue;
        n++;
        if (z === 3 && sog) {
          const ex = sog[0] - X[a],
            ey = sog[1] - X[a + 1],
            ez = sog[2] - X[a + 2],
            l = hypot(ex, ey, ez) || 1e-6,
            v = 1.1 / max(0.3, l * 9),
            k = min(1, dt * 13);
          if (l < 0.016) {
            Z[i] = 0;
            setz(i);
            continue;
          }
          V[a] += ((ex / l) * v - V[a]) * k;
          V[a + 1] += ((ey / l) * v - V[a + 1]) * k;
          V[a + 2] += ((ez / l) * v - V[a + 2]) * k;
        } else {
          Z[i] = 1;
          V[a + 1] -= 9.8 * dt;
          V[a] *= 1 - 2.2 * dt;
          V[a + 2] *= 1 - 2.2 * dt;
        }
        for (let q = 0; q < 3; q++) X[a + q] += V[a + q] * dt;
        W[a] += W[a + 1] * dt;
        const b = boden(X[a], X[a + 2]);
        if (X[a + 1] <= b + 0.0008) {
          X[a + 1] = b + 0.0009;
          if (Z[i] === 1) Z[i] = 2;
          else V[a + 1] = 0.12 + random() * 0.2;
        }
        setz(i);
      }
      S.da = n;
      if (n || neue) m.instanceMatrix.needsUpdate = true;
      neue = 0;
    };
    // all of them away, or only those that lie in a box [x0, x1, y0, y1, z0, z1]
    S.weg = K => {
      for (let i = 0; i < NS; i++) {
        const a = i * 3;
        if (
          K &&
          !(
            Z[i] &&
            X[a] > K[0] &&
            X[a] < K[1] &&
            X[a + 1] > K[2] &&
            X[a + 1] < K[3] &&
            X[a + 2] > K[4] &&
            X[a + 2] < K[5]
          )
        )
          continue;
        Z[i] = 0;
        setz(i);
      }
      m.instanceMatrix.needsUpdate = true;
    };
    S.weg();
    return S;
  }
  return { neu };
})();
