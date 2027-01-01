// planer/ladegewicht: a tree is grown in a third less time (garden/baum_krone.js, eztree/tree.js), and every number of it is the one it was: the short way against the plain one, bit for bit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { BAUMKRONE } from '../../src/garden/baum_krone.js';
// (the kit is written for a bundler: names without an ending, plain JSON; and its pictures want a browser)
registerHooks({
  resolve(s, c, next) {
    if (!/\/eztree\//.test(c.parentURL || '') || !s.startsWith('.')) return next(s, c);
    if (/\/textures$/.test(s))
      return { url: 'data:text/javascript,export const getBarkTexture=()=>null,getLeafTexture=()=>null', shortCircuit: true }; // prettier-ignore
    return next(/\.\w+$/.test(s) ? s : s + '.js', c);
  },
  load(u, c, next) {
    if (!u.endsWith('.json')) return next(u, c);
    return { format: 'module', source: 'export default ' + fs.readFileSync(new URL(u), 'utf8'), shortCircuit: true };
  },
});
const { Tree } = await import('../../src/eztree/tree.js');
let s = 11;
const zuf = () => (s = (s * 16807) % 2147483647) / 2147483647,
  gleich = (a, b, was) => {
    assert.equal(a.length, b.length, was);
    for (let i = 0; i < a.length; i++)
      if (!Object.is(a[i], b[i])) assert.fail(`${was}: ${i} is ${a[i]}, it was ${b[i]}`);
  };

test('the noise of a crown remembers its lattice, and nobody can tell', () => {
  const hash = n => {
      const v = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
      return v - Math.floor(v);
    },
    plain = (x, y, z, k) => {
      const [xi, yi, zi] = [x, y, z].map(Math.floor),
        g = (a, b, c) => hash((xi + a) * 157 + (yi + b) * 311 + (zi + c) * 74 + k * 17.7),
        w = t => t * t * (3 - 2 * t),
        m = (a, b, t) => a + (b - a) * t,
        [U, V, W] = [x - xi, y - yi, z - zi].map(w);
      return (
        m(
          m(m(g(0, 0, 0), g(1, 0, 0), U), m(g(0, 0, 1), g(1, 0, 1), U), W),
          m(m(g(0, 1, 0), g(1, 1, 0), U), m(g(0, 1, 1), g(1, 1, 1), U), W),
          V
        ) *
          2 -
        1
      );
    },
    A = [],
    B = [];
  // near and far, left and right of nought, one use of it after the other as the bark takes them (and one with a broken number)
  for (let i = 0; i < 30000; i++) {
    const weit = i % 3 ? 12 : 4000,
      p = [zuf(), zuf(), zuf()].map(v => (v - 0.5) * weit),
      k = [3, 9, 4, 6, 2.5][i % 5];
    A.push(BAUMKRONE.rausch(...p, k));
    B.push(plain(...p, k));
  }
  gleich(A, B, 'noise');
});

// a crown of leaf cards in a ball, lopsided, so that its grid is no cube
function krone(n) {
  const pos = [];
  for (let i = 0; i < n; i++) {
    const r = Math.cbrt(zuf()) * 6,
      a = zuf() * 6.283,
      c = zuf() * 2 - 1,
      q = Math.sqrt(1 - c * c),
      [x, y, z] = [r * q * Math.cos(a) * 0.6, 9 + r * c * 1.3, r * q * Math.sin(a)],
      d = zuf() * 6.283;
    for (const [u, v] of [[-1, 1], [-1, 0], [1, 0], [1, 1]]) pos.push(x + u * Math.cos(d), y + v * 1.6, z + u * Math.sin(d)); // prettier-ignore
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}

test('the light in a crown is worked out where somebody asks, and is the same as everywhere at once', () => {
  const geo = krone(700),
    dicht = 1.7,
    F = BAUMKRONE.licht(geo, { dicht }),
    P = geo.attributes.position,
    n = P.count / 4,
    [x0, y0, z0, x1, y1, z1] = F.box,
    h = Math.max(x1 - x0, y1 - y0, z1 - z0) / 15,
    O = [x0 - h, y0 - h, z0 - h],
    N = [x1 - x0, y1 - y0, z1 - z0].map(v => Math.ceil(v / h) + 3),
    at = (i, j, k) => (k * N[1] + j) * N[0] + i,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    A = new Float32Array(N[0] * N[1] * N[2]),
    ecke = i => [P.getX(i), P.getY(i), P.getZ(i)],
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  assert.equal(F.s, h);
  for (let c = 0; c < n; c++) {
    const E = [0, 1, 2, 3].map(k => ecke(c * 4 + k)),
      a = weit(E[2], E[1]) * weit(E[0], E[1]) * 0.3,
      g = [0, 1, 2].map(d => (E.reduce((v, e) => v + e[d], 0) / 4 - O[d]) / h - 0.5),
      i = g.map((v, d) => klemm(Math.floor(v), 0, N[d] - 2)),
      u = g.map((v, d) => klemm(v - i[d], 0, 1));
    for (let e = 0; e < 8; e++) {
      const b = [e & 1, (e >> 1) & 1, e >> 2];
      A[at(i[0] + b[0], i[1] + b[1], i[2] + b[2])] +=
        a * (b[0] ? u[0] : 1 - u[0]) * (b[1] ? u[1] : 1 - u[1]) * (b[2] ? u[2] : 1 - u[2]);
    }
  }
  const f = (dicht * 0.5) / (h * h);
  for (let i = 0; i < A.length; i++) A[i] *= f;
  // one cell: 26 rays out to the edge of the grid
  const zelle = (i, j, k) => {
    const aus = [0, 0, 0, 0];
    let ges = 0;
    for (let ex = -1; ex <= 1; ex++)
      for (let ey = -1; ey <= 1; ey++)
        for (let ez = -1; ez <= 1; ez++) {
          const l = Math.hypot(ex, ey, ez);
          if (!l) continue;
          let t = 0.35 * A[at(i, j, k)] * l;
          for (let e = 1; t < 6; e++) {
            const q = [i + ex * e, j + ey * e, k + ez * e];
            if (q.some((v, d) => v < 0 || v >= N[d])) break;
            t += A[at(...q)] * l;
          }
          const T = Math.exp(-t),
            dy = ey / l,
            g = 0.3 + 0.7 * Math.max(0, dy) + 0.25 * (1 - Math.abs(dy));
          aus[0] += T * g;
          ges += g;
          aus[1] += T * (ex / l);
          aus[2] += T * dy;
          aus[3] += T * (ez / l);
        }
    aus[0] /= ges;
    return aus.map(Math.fround);
  };
  const probe = p => {
      const g = p.map((v, d) => klemm((v - O[d]) / h - 0.5, 0, N[d] - 1.001)),
        i = g.map(Math.floor),
        u = g.map((v, d) => v - i[d]),
        aus = [0, 0, 0, 0];
      for (let e = 0; e < 8; e++) {
        const b = [e & 1, (e >> 1) & 1, e >> 2],
          w = (b[0] ? u[0] : 1 - u[0]) * (b[1] ? u[1] : 1 - u[1]) * (b[2] ? u[2] : 1 - u[2]);
        zelle(i[0] + b[0], i[1] + b[1], i[2] + b[2]).forEach((v, q) => (aus[q] += w * v));
      }
      return aus;
    },
    q = [0, 0, 0, 0];
  // inside, at the edge and far outside, in no order; and once more what was asked before
  for (let i = 0; i < 400; i++) {
    const p = [0, 1, 2].map(d => (d === 1 ? 9 : 0) + (zuf() - 0.5) * (i % 4 ? 14 : 60)).map(Math.fround);
    gleich(F.probe(...p, q), probe(p), 'light at ' + p);
    gleich(F.probe(...p, q), probe(p), 'light once more at ' + p);
  }
});

test('the rings of a branch and the leaves on its twigs lie where they lay', () => {
  for (const art of ['Oak Medium', 'Pine Medium', 'Bush 1']) {
    const t = new Tree(),
      ringe = [];
    t.rindenstoff = t.blattstoff = () => {};
    t.loadPreset(art, true);
    t.options.seed = 4711;
    // (each branch hands its sections on: where each ring is and how it is turned)
    for (const [name, i] of [
      ['generateLeaves', 0],
      ['generateChildBranches', 2],
    ]) {
      // prettier-ignore
      const f = t[name];
      t[name] = function (...a) {
        ringe.push([this.branchMeta.at(-1), a[i].map(r => ({ ...r }))]);
        return f.apply(this, a);
      };
    }
    // (and each leaf its place and its turn; its size is what is left to find out)
    const blaetter = [],
      blatt = t.generateLeaf;
    t.generateLeaf = function (o, w) {
      const i = this.leaves.verts.length;
      blatt.call(this, o, w);
      blaetter.push([i, this.leaves.verts.length, o.clone(), w.clone()]);
    };
    t.generate();
    assert.ok(ringe.length > 20 && blaetter.length > 50, `${art}: ${ringe.length} branches, ${blaetter.length} leaves`);
    const { verts, normals, uvs } = t.branches,
      v = new THREE.Vector3();
    let n = 0;
    for (const [[off, , seg], R] of ringe)
      R.forEach((r, i) => {
        for (let j = 0; j <= seg; j++, n++) {
          const w = (2.0 * Math.PI * (j % seg)) / seg,
            a = off + i * (seg + 1) + j;
          v.set(Math.cos(w), 0, Math.sin(w)).multiplyScalar(r.radius).applyEuler(r.orientation).add(r.origin);
          gleich(verts.slice(a * 3, a * 3 + 3), v.toArray(), art + ', a corner');
          v.set(Math.cos(w), 0, Math.sin(w)).applyEuler(r.orientation).normalize();
          gleich(normals.slice(a * 3, a * 3 + 3), v.toArray(), art + ', a direction');
          gleich(uvs.slice(a * 2, a * 2 + 2), [j / seg, i % 2], art + ', a place in the picture');
        }
      });
    assert.equal(n * 3, verts.length, 'every corner was looked at');
    for (const [i, bis, o, w] of blaetter) {
      const L = t.leaves.verts,
        ecken = [[-0.5, 1], [-0.5, 0], [0.5, 0], [0.5, 1]], // prettier-ignore
        // the foot's corners say how large it is
        d = Math.hypot(L[i + 6] - L[i + 3], L[i + 7] - L[i + 4], L[i + 8] - L[i + 5]);
      for (let k = i, c = 0; k < bis; k += 3, c++) {
        const [x, y] = ecken[c % 4];
        v.set(x * d, y * d, 0).applyEuler(new THREE.Euler(0, c < 4 ? 0 : Math.PI / 2, 0)).applyEuler(w).add(o); // prettier-ignore
        for (let q = 0; q < 3; q++) assert.ok(Math.abs(L[k + q] - v.getComponent(q)) < 1e-9, art + ', a leaf');
      }
    }
  }
});
