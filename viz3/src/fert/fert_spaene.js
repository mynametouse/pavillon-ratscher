// ===================== V27c: chips of the router and its hose (FSPAENE) =====================
// Chips are crumbs of end grain in one instanced mesh: most of them whirl inside the ring of bristles and go up the hose, some slip out at the edges, fly and lie
// where they fall. The hose is one net that is bent anew whenever the machine moves. Everything in the rig's frame (three's axes).
//   FSPAENE.neu(B)    { m, streue(n, x, y, z, wz, raus), lauf(dt, sog, boden), weg(nur), z, da }   raus: the share that slips out; sog: [x, y, z] of the stub or null
//   FSPAENE.schlauch(r, n)    { m, biege(points) }   a soft tube through the points (THREE.Vector3)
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
  // ---------------------------------------------------------------- the hose ----------------------------------------------------------------
  const _t = new THREE.Vector3(),
    _n1 = new THREE.Vector3(),
    _n2 = new THREE.Vector3(),
    _c = new THREE.Vector3();
  function schlauch(r, n = 64) {
    const k = 10,
      pos = new Float32Array((n + 1) * (k + 1) * 3),
      nor = new Float32Array(pos.length),
      col = new Float32Array(pos.length),
      idx = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= k; i++) {
        const o = (j * (k + 1) + i) * 3,
          c = j % 2 ? 0.2 : 0.4; // clear plastic with a wire wound round it
        col[o] = c;
        col[o + 1] = c * 1.04;
        col[o + 2] = c * 1.05;
        if (j < n && i < k) {
          const a = j * (k + 1) + i;
          idx.push(a, a + 1, a + k + 1, a + 1, a + k + 2, a + k + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, FSTOFF.mat('matt'));
    m.name = 'fert:schlauch';
    m.frustumCulled = false;
    m.castShadow = true;
    m.userData.noMerge = true;
    const kurve = new THREE.CatmullRomCurve3([], false, 'centripetal');
    let alt = '';
    function biege(P) {
      // (nothing moved: nothing to do)
      const key = P.map(p => p.x.toFixed(4) + p.y.toFixed(4) + p.z.toFixed(4)).join();
      if (key === alt) return;
      alt = key;
      kurve.points = P;
      let first = true;
      for (let j = 0; j <= n; j++) {
        kurve.getPoint(j / n, _c);
        kurve.getTangent(j / n, _t);
        if (first) {
          _n1.set(1, 0, 0);
          if (Math.abs(_t.x) > 0.9) _n1.set(0, 0, 1);
          first = false;
        }
        // the ring goes on turning with the last one: no twist where the hose stands upright
        _n1.addScaledVector(_t, -_n1.dot(_t)).normalize();
        _n2.crossVectors(_t, _n1);
        const q = r * (j % 2 ? 0.955 : 1.03);
        for (let i = 0; i <= k; i++) {
          const w = (i / k) * 2 * PI,
            o = (j * (k + 1) + i) * 3,
            c = cos(w),
            s = sin(w);
          for (const [e, a, b, p] of [
            [0, _n1.x, _n2.x, _c.x],
            [1, _n1.y, _n2.y, _c.y],
            [2, _n1.z, _n2.z, _c.z],
          ]) {
            nor[o + e] = a * c + b * s;
            pos[o + e] = p + nor[o + e] * q;
          }
        }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }
    return { m, biege };
  }
  return { neu, schlauch };
})();
