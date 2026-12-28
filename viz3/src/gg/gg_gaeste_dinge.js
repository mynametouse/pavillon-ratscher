// ===================== natur-gaeste 3b: what guests carry, hold, play with and sleep in (GGGADING) =====================
// Cakes, bowls, crates, presents, plates and cups, a guitar, the blocks of Wikingerschach, tents, bicycles, an open kettle grill, a fire bowl, a sheet for the film, balloons:
// small shapes of our own, each merged to one or two meshes. All of them share the same few materials – plain ones whose colour sits in the corners, of the kind the
// garden's paths have – so there is no program of their own, no texture (but the film), and nothing exists before the first party.
//   GGGADING.neu(name, v = 0) → THREE.Group      a copy of a thing (v: which colours); its frame: x right, y to the front (three's −z), z up, on the ground
//   GGGADING.M() → the shared materials { matt, glanz, glut, licht }       GGGADING.weg()   everything given back
//   GGGADING.legt(o, boden, r) → o      it leans as the ground under it does (what lies on the grass, a chair)
//   GGGADING.unter(art, x, y, az, boden) → { z, g }     … or it stands level (table, grill, fire bowl): z its height, g: what lies under its feet, or null
//   GGGADING.sacht(o) → o       it is seen as soon as its programs are made (beside the page; at once where they exist)      GGGADING.sieh()   … asked in every frame
//   GGGADING.film(ctx, t, w, h)    the little silent film „Der Hase und der Mond“, t seconds into it (drawn on a canvas)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { R } from '../core/head.js';
import { markDirty, plain } from '../core/assets.js';
import { warmUp } from '../render/render.js';
export const GGGADING = (() => {
  const S = { arten: 0, da: 0 };
  let MAT = null;
  const M = () =>
    MAT ||
    (MAT = {
      matt: plain({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.75 }),
      glanz: plain({ vertexColors: true, roughness: 0.25, metalness: 0, envMapIntensity: 0.9 }),
      glut: plain({ color: 0x24100a, emissive: 0xff5a16, emissiveIntensity: 0, roughness: 1 }),
      licht: plain({ color: 0xf8e2b8, emissive: 0xffb45e, emissiveIntensity: 5, roughness: 0.4 }),
    });
  const C = new THREE.Color();
  // ---------------------------------------------------------------- shapes ----------------------------------------------------------------
  function t(geo, f, x = 0, y = 0, z = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo,
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    g.translate(x, z, -y);
    C.set(f);
    for (let i = 0; i < n; i++) {
      a[i * 3] = C.r;
      a[i * 3 + 1] = C.g;
      a[i * 3 + 2] = C.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); // prettier-ignore
    return g;
  }
  const kiste = (w, d, h, f, x = 0, y = 0, z = 0, az = 0) =>
    t(new THREE.BoxGeometry(w, h, d).rotateY((-az * Math.PI) / 180), f, x, y, z + h / 2);
  const zyl = (r1, r0, h, f, x = 0, y = 0, z = 0, n = 18) =>
    t(new THREE.CylinderGeometry(r1, r0, h, n), f, x, y, z + h / 2);
  const kug = (r, f, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, n = 10) =>
    t(new THREE.SphereGeometry(r, n, Math.max(5, Math.round(n * 0.7))).scale(sx, sz, sy), f, x, y, z);
  const ring = (r, d, f, x, y, z, n = 24) => t(new THREE.TorusGeometry(r, d, 6, n).rotateX(Math.PI / 2), f, x, y, z);
  const AUF = new THREE.Vector3(0, 1, 0),
    _q = new THREE.Quaternion(),
    _v = new THREE.Vector3();
  // a rod from a to b ([x, y, z] in the thing's frame)
  function stab(a, b, r, f, n = 7, r2 = r) {
    const p = new THREE.Vector3(a[0], a[2], -a[1]),
      q = new THREE.Vector3(b[0], b[2], -b[1]),
      l = p.distanceTo(q),
      g = new THREE.CylinderGeometry(r2, r, l, n);
    g.applyQuaternion(_q.setFromUnitVectors(AUF, _v.copy(q).sub(p).normalize()));
    g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
    return t(g, f);
  }
  // a handful of small round things in a circle
  const viele = (n, r, g, F, x, y, z, flach = 1) =>
    Array.from({ length: n }, (_, i) => {
      const a = i * 2.4,
        q = r * Math.sqrt((i + 0.5) / n);
      return kug(g * (0.85 + ((i * 7) % 5) * 0.07), F[i % F.length], x + Math.cos(a) * q, y + Math.sin(a) * q, z + ((i * 3) % 4) * g * 0.22 * flach, 1, 1, flach, 6); // prettier-ignore
    });
  const WEISS = 0xf2efe6,
    HOLZ = 0xa9793f,
    DUNKEL = 0x2b2a27,
    STAHL = 0x9aa0a2;
  const schale = (r, h, f, z = 0) => [zyl(r, r * 0.6, h, f, 0, 0, z, 24)];
  const teller = z => [zyl(0.115, 0.075, 0.016, WEISS, 0, 0, z, 22), zyl(0.075, 0.075, 0.004, 0xe4e0d5, 0, 0, z + 0.014, 20)]; // prettier-ignore
  const torte = z => {
    const L = [zyl(0.165, 0.15, 0.014, WEISS, 0, 0, z, 24), zyl(0.13, 0.13, 0.035, 0x8a5a2e, 0, 0, z + 0.014, 28), zyl(0.13, 0.13, 0.03, 0xf4e6cc, 0, 0, z + 0.049, 28), zyl(0.13, 0.13, 0.03, 0x8a5a2e, 0, 0, z + 0.079, 28), zyl(0.134, 0.134, 0.022, 0xfaf0dc, 0, 0, z + 0.109, 28)]; // prettier-ignore
    for (let i = 0; i < 12; i++) L.push(kug(0.016, i % 2 ? 0xb01c2c : 0x3b2a5a, Math.cos(i * 0.5236) * 0.108, Math.sin(i * 0.5236) * 0.108, z + 0.14, 1, 1, 1, 7)); // prettier-ignore
    return L;
  };
  const KERZEN = [0xd8443a, 0x3f7fb5, 0xe7b43a, 0x5f9c57, 0xb566a4, 0xe07a34, 0x3aa39a, 0xd96a8c];
  // ---------------------------------------------------------------- the things: v → { matt, glanz, glut, licht } ----------------------------------------------------------------
  const A = {
    // ---- brought along
    kuchen: v => ({
      matt: [
        kiste(0.42, 0.3, 0.012, STAHL, 0, 0, 0),
        kiste(0.42, 0.012, 0.03, STAHL, 0, 0.145, 0),
        kiste(0.42, 0.012, 0.03, STAHL, 0, -0.145, 0),
        kiste(0.012, 0.3, 0.03, STAHL, 0.205, 0, 0),
        kiste(0.012, 0.3, 0.03, STAHL, -0.205, 0, 0),
        kiste(0.39, 0.27, 0.034, 0xc08a45, 0, 0, 0.012),
        ...viele(34, 0.15, 0.016, v % 2 ? [0xe3bd75, 0xd7a659, 0xf0d9a6] : [0x5c2747, 0xd7a659, 0xe9c987], 0, 0, 0.046, 0.6), // prettier-ignore
      ],
    }),
    torte: () => ({ matt: torte(0) }),
    torteK: () => ({
      matt: [...torte(0), ...KERZEN.map((f, i) => zyl(0.005, 0.005, 0.07, f, Math.cos(i * 0.785 + 0.2) * 0.07, Math.sin(i * 0.785 + 0.2) * 0.07, 0.13, 6))], // prettier-ignore
      licht: KERZEN.map((f, i) => kug(0.009, 0xffffff, Math.cos(i * 0.785 + 0.2) * 0.07, Math.sin(i * 0.785 + 0.2) * 0.07, 0.218, 0.8, 0.8, 2, 7)), // prettier-ignore
    }),
    blumen: v => {
      const F = [[0xe8b93a, 0xf3e9d2, 0xd8663a], [0xb65a8e, 0xf3dfe6, 0x7a5aa6], [0xd4483c, 0xf0d36a, 0xffffff]][v % 3]; // prettier-ignore
      return {
        matt: [
          t(new THREE.CylinderGeometry(0.1, 0.025, 0.24, 14, 1, true), 0xd9c7a2, 0, 0, 0.12),
          t(new THREE.CylinderGeometry(0.097, 0.022, 0.24, 14, 1, true).scale(1, 1, -1), 0xcbb88f, 0, 0, 0.12),
          ...viele(16, 0.1, 0.03, [0x4f7a35, 0x64914a, 0x3f6a2c], 0, 0, 0.245),
          ...viele(13, 0.1, 0.034, F, 0, 0, 0.29),
        ],
      };
    },
    getraenke: v => {
      const L = [];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          const x = -0.143 + i * 0.095,
            y = -0.098 + j * 0.098;
          L.push(zyl(0.036, 0.036, 0.2, v % 2 ? 0x4a2f18 : 0x2f5d3a, x, y, 0.02, 10), zyl(0.013, 0.034, 0.05, v % 2 ? 0x4a2f18 : 0x2f5d3a, x, y, 0.22, 10), zyl(0.014, 0.013, 0.04, 0xc8b06a, x, y, 0.27, 8)); // prettier-ignore
        }
      const f = v % 2 ? 0x7c2f2a : 0x3f6fa0;
      return {
        matt: [
          kiste(0.4, 0.3, 0.02, f),
          kiste(0.4, 0.016, 0.24, f, 0, 0.142, 0.02),
          kiste(0.4, 0.016, 0.24, f, 0, -0.142, 0.02),
          kiste(0.016, 0.3, 0.1, f, 0.192, 0, 0.02),
          kiste(0.016, 0.3, 0.1, f, -0.192, 0, 0.02),
          kiste(0.016, 0.3, 0.05, f, 0.192, 0, 0.21),
          kiste(0.016, 0.3, 0.05, f, -0.192, 0, 0.21),
        ],
        glanz: L,
      };
    },
    obst: () => ({ matt: [...schale(0.15, 0.07, 0x7a9aa8), ...viele(16, 0.11, 0.036, [0xb8302c, 0xe0a92e, 0x7ea23a, 0xd97a2b], 0, 0, 0.08), ...viele(6, 0.05, 0.034, [0xb8302c, 0xe0c23a], 0, 0, 0.125)] }), // prettier-ignore
    geschenk: v => {
      const [f, b] = [[0xb8433a, 0xf0e2b4], [0x3f7a8c, 0xf5f0e2], [0xd9a93a, 0x7a2f4f], [0x6d8f4e, 0xf5e6c8]][v % 4], w = 0.24 + (v % 3) * 0.04, h = 0.15 + (v % 2) * 0.07; // prettier-ignore
      return {
        matt: [kiste(w, 0.21, h, f), kiste(w + 0.004, 0.03, h + 0.004, b), kiste(0.03, 0.214, h + 0.004, b), kug(0.036, b, 0.034, 0, h + 0.022, 1.2, 0.5, 0.8, 8), kug(0.036, b, -0.034, 0, h + 0.022, 1.2, 0.5, 0.8, 8), kug(0.014, b, 0, 0, h + 0.02)], // prettier-ignore
      };
    },
    salat: v => ({ matt: [...schale(0.165, 0.09, v % 2 ? 0xe8e2d2 : 0x7d9b86), ...viele(26, 0.135, 0.028, v % 2 ? [0xeadb9d, 0xf2ead0, 0xd9c274, 0x7ea04a] : [0x6d9a3c, 0x8bb450, 0x587f2e, 0xc23a30], 0, 0, 0.088, 0.7), ...viele(9, 0.09, 0.02, [0xc23a30, 0xf5f1df, 0x4b7429], 0, 0, 0.115, 0.7)] }), // prettier-ignore
    schuessel: () => A.salat(1),
    brot: () => {
      const L = [kiste(0.4, 0.2, 0.018, HOLZ)];
      L.push(kug(0.1, 0xb77a3c, -0.02, 0, 0.07, 1.6, 0.9, 0.75, 14));
      for (let i = 0; i < 4; i++) L.push(kiste(0.012, 0.1, 0.012, 0xe6c79a, -0.1 + i * 0.055, 0, 0.136, 25));
      return { matt: L };
    },
    nachtisch: () => ({ glanz: [...schale(0.14, 0.085, 0xdfe9ea), zyl(0.13, 0.1, 0.03, 0x9c1c33, 0, 0, 0.03, 22), zyl(0.134, 0.13, 0.024, 0xf6ead4, 0, 0, 0.06, 22), ...viele(9, 0.1, 0.017, [0xb01c2c, 0x6d1230], 0, 0, 0.09)] }), // prettier-ignore
    wein: v => ({ glanz: [zyl(0.037, 0.037, 0.2, 0x1f3320, 0, 0, 0, 16), zyl(0.013, 0.036, 0.05, 0x1f3320, 0, 0, 0.2, 14), zyl(0.014, 0.013, 0.07, v % 2 ? 0x7a1d2a : 0xc9b05a, 0, 0, 0.25, 12), zyl(0.0378, 0.0378, 0.08, 0xeee4c8, 0, 0, 0.055, 16)] }), // prettier-ignore
    kaese: () => ({
      matt: [
        kiste(0.42, 0.25, 0.018, HOLZ),
        t(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 20, 1, false, 0, 5), 0xf1e4b8, -0.1, 0.02, 0.043),
        t(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 3, 1, false, 0, 6.283).scale(1, 1, 0.6), 0xe8bb4c, 0.05, -0.05, 0.048), // prettier-ignore
        kiste(0.07, 0.06, 0.045, 0xe7e0d0, 0.06, 0.07, 0.018, 20),
        ...viele(20, 0.055, 0.013, [0x5a2140, 0x74305a], 0.155, 0.03, 0.03),
        ...viele(8, 0.03, 0.013, [0x5a2140, 0x74305a], 0.155, 0.03, 0.05),
      ],
    }),
    popcorn: () => {
      const L = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283;
        L.push(kiste(0.05, 0.006, 0.17, i % 2 ? 0xf3ede0 : 0xc23a30, Math.cos(a) * 0.092, Math.sin(a) * 0.092, 0, 90 - (a * 180) / Math.PI)); // prettier-ignore
      }
      return { matt: [zyl(0.09, 0.088, 0.15, 0xf3ede0), ...L, ...viele(26, 0.092, 0.017, [0xfaf3dc, 0xf3e3ae, 0xffffff], 0, 0, 0.165)] }; // prettier-ignore
    },
    decke: v => ({ matt: [0, 1, 2, 3].map(i => kiste(0.4 - i * 0.006, 0.3, 0.028, [[0x8a4238, 0xd9c9a8], [0x44617a, 0xdfd8c4], [0x61754a, 0xe4d9b8]][v % 3][i % 2], 0, i * 0.004, i * 0.029)) }), // prettier-ignore
    plaetzchen: () => ({ matt: [zyl(0.12, 0.12, 0.05, 0xa8322e, 0, 0, 0, 24), zyl(0.122, 0.122, 0.012, 0xd9b45a, 0, 0, 0.045, 24), ...viele(16, 0.095, 0.021, [0xd9a45c, 0xc98a45, 0xeccf9a, 0x6b3f22], 0, 0, 0.062, 0.45)] }), // prettier-ignore
    stollen: () => ({ matt: [kiste(0.38, 0.18, 0.016, HOLZ), kug(0.1, 0xb27f49, 0, 0, 0.055, 1.55, 0.78, 0.6, 14), kug(0.1, 0xf6f2ea, 0, 0, 0.066, 1.5, 0.7, 0.56, 14)] }), // prettier-ignore
    kaffee: () => ({ glanz: [zyl(0.06, 0.075, 0.17, WEISS, 0, 0, 0, 20), zyl(0.02, 0.062, 0.03, WEISS, 0, 0, 0.17, 18), kug(0.014, 0x6b4a2c, 0, 0, 0.212), stab([0.06, 0, 0.09], [0.13, 0, 0.16], 0.016, WEISS, 8, 0.01), ring(0.045, 0.009, WEISS, -0.09, 0, 0.09, 16).rotateX(Math.PI / 2).translate(0, 0.09, 0.09)] }), // prettier-ignore
    geschirr: () => ({ matt: [...Array.from({ length: 6 }, (_, i) => zyl(0.112, 0.075, 0.012, WEISS, (i % 3) * 0.004, 0, i * 0.014, 20)), zyl(0.038, 0.03, 0.07, 0xdcd3bf, 0.02, 0.01, 0.086, 12), zyl(0.038, 0.03, 0.07, 0x9fb3b0, -0.045, -0.02, 0.086, 12)] }), // prettier-ignore
    broetchen: () => ({ matt: [...schale(0.17, 0.08, 0xb98b4e), ...viele(11, 0.12, 0.042, [0xd19a52, 0xc78a40, 0xddb06a], 0, 0, 0.085, 0.72)] }), // prettier-ignore
    kessel: () => ({
      glanz: [
        zyl(0.15, 0.14, 0.2, 0x3b4f63, 0, 0, 0, 26),
        zyl(0.152, 0.15, 0.012, 0xe9e4d6, 0, 0, 0.2, 26),
        zyl(0.138, 0.138, 0.004, 0x4a0f1c, 0, 0, 0.196, 24),
        ...[0.4, 2.2, 4.3].map(w => zyl(0.03, 0.03, 0.004, 0xd9902f, Math.cos(w) * 0.07, Math.sin(w) * 0.07, 0.2, 14)),
        stab([0.03, 0.02, 0.12], [0.15, 0.06, 0.42], 0.006, STAHL, 6),
      ],
    }),
    eier: () => ({ matt: [...schale(0.11, 0.045, 0x8fa7a2), ...viele(8, 0.075, 0.024, [0xf3e6d2, 0xe2b98e, 0xf7f1e6], 0, 0, 0.052, 1.2)] }), // prettier-ignore
    zelt: v => {
      const f = [0x5d7447, 0xb98a3c, 0x55708a][v % 3];
      return { matt: [stab([-0.3, 0, 0.13], [0.3, 0, 0.13], 0.12, f, 14), stab([-0.31, 0, 0.13], [-0.3, 0, 0.13], 0.1, DUNKEL, 14), stab([0.3, 0, 0.13], [0.31, 0, 0.13], 0.1, DUNKEL, 14), stab([-0.15, 0, 0.13], [-0.12, 0, 0.13], 0.124, DUNKEL, 14), stab([0.12, 0, 0.13], [0.15, 0, 0.13], 0.124, DUNKEL, 14)] }; // prettier-ignore
    },
    // ---- plates, cups
    'teller-kuchen': v => ({ matt: [...teller(0), t(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 3).scale(1, 1, 0.7), v % 2 ? 0xc08a45 : 0x8a5a2e, 0, 0, 0.044), t(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 3).scale(1, 1, 0.7), v % 2 ? 0xe7c987 : 0xfaf0dc, 0, 0, 0.074)] }), // prettier-ignore
    'teller-salat': () => ({ matt: [...teller(0), ...viele(9, 0.045, 0.02, [0x6d9a3c, 0x8bb450, 0xc23a30], 0.03, 0.01, 0.028, 0.7), ...viele(7, 0.04, 0.019, [0xeadb9d, 0xf2ead0], -0.035, -0.01, 0.028, 0.7)] }), // prettier-ignore
    'teller-wurst': () => ({ matt: [...teller(0), stab([-0.085, 0.01, 0.034], [0.085, -0.012, 0.034], 0.014, 0x9c5a2a, 8), ...viele(6, 0.032, 0.018, [0xeadb9d, 0x8bb450], 0.03, 0.045, 0.026, 0.7), kug(0.014, 0xd9a51f, -0.045, 0.035, 0.024, 1.3, 1, 0.4, 7), kiste(0.05, 0.035, 0.026, 0xd9a55a, -0.02, -0.055, 0.018, 20)] }), // prettier-ignore
    // a bowl of goulash and a slice of bread on its rim
    'teller-gulasch': () => ({ matt: [...schale(0.082, 0.056, 0xe9e2d2), zyl(0.074, 0.074, 0.003, 0x6b2412, 0, 0, 0.049, 22), ...viele(8, 0.05, 0.014, [0x8a3a1c, 0xb8542a, 0xd9a55a, 0xc23a22], 0, 0, 0.052, 0.6), kiste(0.075, 0.05, 0.014, 0xc99a5c, 0.075, 0.03, 0.058, 25)] }), // prettier-ignore
    'teller-kaese': () => ({ matt: [...teller(0), kiste(0.05, 0.035, 0.025, 0xe8bb4c, -0.02, 0.01, 0.018, 15), kiste(0.04, 0.04, 0.02, 0xf1e4b8, 0.035, -0.02, 0.018, 40), ...viele(5, 0.02, 0.01, [0x5a2140], 0.03, 0.04, 0.026)] }), // prettier-ignore
    'teller-popcorn': () => ({ matt: [...schale(0.085, 0.07, 0xc23a30), ...viele(16, 0.07, 0.015, [0xfaf3dc, 0xf3e3ae], 0, 0, 0.07)] }), // prettier-ignore
    'teller-keks': () => ({ matt: [...teller(0), ...viele(5, 0.045, 0.02, [0xd9a45c, 0xc98a45, 0x6b3f22], 0, 0, 0.022, 0.45)] }), // prettier-ignore
    'teller-fruehstueck': () => ({ matt: [...teller(0), kug(0.036, 0xd19a52, -0.03, 0.01, 0.038, 1.2, 1, 0.7, 9), kug(0.02, 0xf3e6d2, 0.045, 0.03, 0.036, 1, 1, 1.25, 8), kiste(0.045, 0.045, 0.006, 0xe8bb4c, 0.03, -0.035, 0.018, 20)] }), // prettier-ignore
    'glas-tasse': v => ({ glanz: [zyl(0.04, 0.03, 0.075, [WEISS, 0x9fb3b0, 0xd8c39c][v % 3], 0, 0, 0, 16), zyl(0.036, 0.036, 0.003, 0x4a2a16, 0, 0, 0.074, 14), ring(0.02, 0.006, [WEISS, 0x9fb3b0, 0xd8c39c][v % 3], 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0.045, 0.04, 0)] }), // prettier-ignore
    'glas-bier': () => ({ glanz: [zyl(0.036, 0.032, 0.115, 0xd99a2e, 0, 0, 0, 14), zyl(0.0365, 0.036, 0.022, 0xfdf6e4, 0, 0, 0.115, 14)] }), // prettier-ignore
    'glas-wein': v => ({ glanz: [zyl(0.028, 0.03, 0.003, 0xdfe6e4, 0, 0, 0, 14), zyl(0.0035, 0.0035, 0.07, 0xdfe6e4, 0, 0, 0.003, 6), zyl(0.036, 0.012, 0.045, v % 3 ? 0x6d1424 : 0xe2cf7a, 0, 0, 0.073, 14), t(new THREE.CylinderGeometry(0.032, 0.036, 0.04, 14, 1, true), 0xdfe6e4, 0, 0, 0.138)] }), // prettier-ignore
    'glas-saft': () => ({ glanz: [zyl(0.032, 0.027, 0.095, 0xe08a24, 0, 0, 0, 14), t(new THREE.CylinderGeometry(0.033, 0.032, 0.015, 14, 1, true), 0xdfe6e4, 0, 0, 0.102)] }), // prettier-ignore
    'glas-limo': () => ({ glanz: [zyl(0.032, 0.027, 0.1, 0xd9dfa0, 0, 0, 0, 14), stab([0.005, 0, 0.05], [0.028, 0, 0.16], 0.003, 0xc23a30, 6), kug(0.016, 0xe8d23c, 0.03, 0, 0.1, 1, 0.4, 1, 8)] }), // prettier-ignore
    'glas-becher': v => ({ matt: [zyl(0.042, 0.036, 0.085, [0x7c2f2a, 0x3b4f63, 0x5d7447][v % 3], 0, 0, 0, 16), zyl(0.037, 0.037, 0.003, 0x5a1420, 0, 0, 0.084, 14), ring(0.022, 0.007, [0x7c2f2a, 0x3b4f63, 0x5d7447][v % 3], 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0.048, 0.044, 0)] }), // prettier-ignore
    // ---- in the hand
    zange: () => ({ matt: [stab([-0.012, 0, 0], [-0.03, 0.34, -0.02], 0.007, STAHL, 6, 0.012), stab([0.012, 0, 0], [0.03, 0.34, -0.02], 0.007, STAHL, 6, 0.012), kug(0.016, DUNKEL, 0, -0.005, 0)] }), // prettier-ignore
    stockbrot: () => ({ matt: [stab([0, 0, 0], [0, 1.05, -0.12], 0.008, 0x7a5a38, 6, 0.005), ...Array.from({ length: 6 }, (_, i) => kug(0.022, i % 2 ? 0xd9b06a : 0xc4924a, Math.cos(i * 2.2) * 0.006, 0.86 + i * 0.032, -0.098 - i * 0.0036, 1, 0.8, 1, 7))] }), // prettier-ignore
    telefon: () => ({ glanz: [kiste(0.15, 0.009, 0.074, 0x23262a, 0, 0, -0.037), kiste(0.02, 0.004, 0.02, 0x0c0d0f, -0.055, 0.006, 0.006)] }), // prettier-ignore
    loeffel: () => ({ matt: [stab([0, 0, 0], [0, 0.3, -0.05], 0.009, HOLZ, 7), kug(0.028, HOLZ, 0, 0.32, -0.054, 0.8, 1.2, 0.35, 9)] }), // prettier-ignore
    // the long wooden spoon of the kettle; a knife; a board with what is being cut
    kelle: () => ({ matt: [stab([0, -0.09, 0], [0, 0.6, 0], 0.011, HOLZ, 8), kug(0.042, HOLZ, 0, 0.63, 0, 0.85, 1.25, 0.4, 10)] }), // prettier-ignore
    messer: () => ({ matt: [stab([0, -0.05, 0], [0, 0.06, 0], 0.011, 0x4a2f1c, 8)], glanz: [kiste(0.003, 0.17, 0.026, 0xcfd4d6, 0, 0.145, -0.02)] }), // prettier-ignore
    brett: v => ({
      matt: [
        kiste(0.27, 0.15, 0.014, 0xb98b4e),
        ...[
          () => [kug(0.032, 0xd9a24a, -0.09, 0.02, 0.04, 1, 1, 0.9, 11), kug(0.03, 0xc98a3a, -0.095, -0.035, 0.038, 1, 1, 0.9, 11), ...Array.from({ length: 9 }, (_, i) => ring(0.012 + (i % 3) * 0.005, 0.0022, 0xf4efe2, 0.0 + (i % 5) * 0.024, -0.035 + ((i * 7) % 5) * 0.018, 0.018, 12))], // prettier-ignore
          () => [kug(0.034, 0xc22a1c, -0.085, 0.01, 0.042, 1, 0.95, 1.1, 11), stab([-0.085, 0.01, 0.075], [-0.08, 0.012, 0.095], 0.004, 0x4f7a35, 6), ...Array.from({ length: 12 }, (_, i) => kiste(0.034, 0.007, 0.006, i % 4 ? 0xc22a1c : 0xe0662a, 0.0 + (i % 4) * 0.028, -0.045 + Math.floor(i / 4) * 0.034, 0.014, i * 37))], // prettier-ignore
          () => [kug(0.03, 0xb99a62, -0.09, 0.03, 0.038, 1.3, 1, 0.85, 10), kug(0.027, 0xa98a55, -0.085, -0.035, 0.036, 1.2, 1, 0.85, 10), ...Array.from({ length: 14 }, (_, i) => kiste(0.017, 0.017, 0.014, i % 3 ? 0xeadb9d : 0xf2e6b8, -0.02 + (i % 5) * 0.026, -0.045 + Math.floor(i / 5) * 0.034, 0.014, i * 23))], // prettier-ignore
        ][v % 3](),
      ],
    }),
    // a scarf round the eyes
    binde: () => ({ matt: [t(new THREE.CylinderGeometry(0.112, 0.112, 0.055, 22, 1, true).scale(0.86, 1, 1.05), 0x44617a, 0, 0, 0.05), stab([0.02, -0.12, 0.05], [0.05, -0.2, -0.02], 0.016, 0x44617a, 6), stab([-0.02, -0.12, 0.05], [-0.05, -0.19, -0.04], 0.016, 0x44617a, 6)] }), // prettier-ignore
    wurfholz: () => ({ matt: [stab([0, -0.15, 0], [0, 0.15, 0], 0.021, 0xc9a066, 10)] }),
    gitarre: () => {
      const bauch = (r, x, sx, f, d) => t(new THREE.CylinderGeometry(r, r, d, 26).rotateX(Math.PI / 2).scale(sx, 1, 1), f, x, 0, 0); // prettier-ignore
      return {
        glanz: [
          bauch(0.19, -0.13, 0.95, 0x9a5a24, 0.1),
          bauch(0.145, 0.1, 1, 0x9a5a24, 0.1),
          kiste(0.16, 0.098, 0.25, 0x9a5a24, -0.01, 0, -0.125),
          t(new THREE.CylinderGeometry(0.182, 0.182, 0.004, 26).rotateX(Math.PI / 2).scale(0.95, 1, 1), 0xd9a55a, -0.13, 0.052, 0), // prettier-ignore
          t(new THREE.CylinderGeometry(0.138, 0.138, 0.004, 26).rotateX(Math.PI / 2), 0xd9a55a, 0.1, 0.052, 0),
          t(new THREE.CylinderGeometry(0.046, 0.046, 0.003, 20).rotateX(Math.PI / 2), 0x1a100a, 0.03, 0.056, 0),
          kiste(0.02, 0.012, 0.11, 0x3a2414, -0.17, 0.058, -0.055),
          kiste(0.44, 0.024, 0.05, 0x5a3820, 0.44, 0.05, -0.025),
          kiste(0.13, 0.018, 0.066, 0x3a2414, 0.71, 0.045, -0.033),
          ...[-0.012, -0.004, 0.004, 0.012].map(z => stab([-0.17, 0.066, z], [0.66, 0.068, z], 0.0009, 0xe8e2d0, 4)),
        ],
      };
    },
    // ---- games
    klotz: () => ({ matt: [kiste(0.075, 0.075, 0.16, 0xcaa36a)] }),
    koenig: () => ({ matt: [kiste(0.095, 0.095, 0.27, 0xbb8f52), ...[[-0.03, -0.03], [0.03, -0.03], [0.03, 0.03], [-0.03, 0.03]].map(([x, y]) => kiste(0.028, 0.028, 0.045, 0xbb8f52, x, y, 0.27)), kiste(0.097, 0.097, 0.02, 0xb8433a, 0, 0, 0.2)] }), // prettier-ignore
    pflock: () => ({ matt: [stab([0, 0, 0], [0, 0, 0.24], 0.012, 0xcaa36a, 7)] }),
    topf: () => ({ glanz: [zyl(0.095, 0.105, 0.13, 0xb8433a, 0, 0, 0, 22), zyl(0.097, 0.095, 0.006, 0x2b2a27, 0, 0, 0.13, 22), kiste(0.29, 0.03, 0.012, 0x2b2a27, 0, 0, 0.03)] }), // prettier-ignore
    truhe: () => ({
      matt: [
        kiste(0.42, 0.28, 0.2, 0x7a4f28),
        t(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-0.9), 0x8a5c30, 0, -0.13, 0.27), // prettier-ignore
        kiste(0.43, 0.29, 0.02, 0xc9a23a, 0, 0, 0.05),
        kiste(0.05, 0.02, 0.07, 0xc9a23a, 0, 0.145, 0.12),
      ],
      glanz: viele(26, 0.15, 0.02, [0xe0b83a, 0xb8433a, 0x3f7fb5, 0x5f9c57, 0xf0d36a], 0, 0, 0.205),
    }),
    zettel: () => ({ matt: [stab([0, 0, 0], [0, 0, 0.95], 0.012, 0x8a6a42, 7), kiste(0.24, 0.006, 0.17, 0xf5ecd2, 0, 0.016, 0.76), kiste(0.1, 0.004, 0.014, 0xb8302c, 0, 0.021, 0.84, 0), kiste(0.014, 0.004, 0.1, 0xb8302c, 0, 0.021, 0.8)] }), // prettier-ignore
    ballons: v => {
      const F = [[0xc9403a, 0xe7b43a, 0x3f7fb5], [0x5f9c57, 0xe07a34, 0xb566a4], [0xe7b43a, 0xd96a8c, 0x3aa39a]][v % 3], L = [], K = []; // prettier-ignore
      F.forEach((f, i) => {
        const a = i * 2.1 + v,
          x = Math.cos(a) * 0.14,
          y = Math.sin(a) * 0.14,
          z = 1.75 + i * 0.16;
        L.push(kug(0.14, f, x, y, z, 1, 1, 1.22, 16), zyl(0.004, 0.016, 0.02, f, x, y, z - 0.19, 8));
        K.push(stab([0, 0, 0.9], [x, y, z - 0.18], 0.002, 0xe8e2d0, 4));
      });
      return { glanz: L, matt: [...K, stab([0, 0, 0], [0, 0, 0.95], 0.012, 0x8a6a42, 7)] };
    },
    // ---- a blanket on the ground
    lager: v => {
      const F = [[0x8a4238, 0xd9c9a8], [0x44617a, 0xdfd8c4], [0x61754a, 0xe4d9b8], [0xb0803a, 0xeadfc6]][v % 4], L = [kiste(0.92, 0.84, 0.014, F[0], 0, 0, 0.006)]; // prettier-ignore
      for (const x of [-0.3, 0, 0.3]) L.push(kiste(0.07, 0.844, 0.0155, F[1], x, 0, 0.006));
      for (const y of [-0.26, 0.02, 0.3]) L.push(kiste(0.924, 0.05, 0.0165, F[1], 0, y, 0.006));
      return { matt: L };
    },
    // ---- a kettle grill, open: the lid hangs at its side
    kugelgrill: () => {
      const kugel = (y0, f) => {
        const g = new THREE.SphereGeometry(0.285, 26, 10, 0, 6.283, Math.PI / 2, Math.PI / 2).scale(1, 0.82, 1);
        return t(g, f, 0, 0, y0);
      };
      const innen = new THREE.SphereGeometry(0.275, 26, 10, 0, 6.283, Math.PI / 2, Math.PI / 2).scale(1, 0.78, 1);
      innen.scale(-1, 1, 1); // (seen from inside)
      const beine = [0, 120, 240].map(w => {
        const a = (w * Math.PI) / 180;
        return stab([Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.62], [Math.cos(a) * 0.29, Math.sin(a) * 0.29, w === 0 ? 0 : 0.09], 0.011, STAHL, 7); // prettier-ignore
      });
      const L = [];
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.04,
          l = Math.sqrt(Math.max(0, 0.268 * 0.268 - x * x));
        L.push(stab([x, -l, 0.826], [x, l, 0.826], 0.0028, 0xb9bdbf, 5));
      }
      const glut = [];
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          q = 0.19 * Math.sqrt((i + 0.5) / 26);
        glut.push(t(new THREE.DodecahedronGeometry(0.03 + (i % 3) * 0.004, 0), 0xffffff, Math.cos(a) * q, Math.sin(a) * q, 0.72)); // prettier-ignore
      }
      return {
        glanz: [kugel(0.82, 0x26282a), ring(0.285, 0.008, 0x3a3d40, 0, 0, 0.822, 34)],
        matt: [
          t(innen, 0x3a3632, 0, 0, 0.82),
          ...L,
          ring(0.27, 0.004, 0xb9bdbf, 0, 0, 0.826, 34),
          ...beine,
          stab([-0.13, 0.25, 0.09], [-0.13, 0.3, 0.09], 0.085, DUNKEL, 14),
          stab([-0.13, -0.25, 0.09], [-0.13, -0.3, 0.09], 0.085, DUNKEL, 14),
          // the lid at the left
          t(new THREE.SphereGeometry(0.285, 24, 8, 0, 6.283, 0, Math.PI / 2).scale(1, 0.62, 1).rotateZ(1.25), 0x26282a, -0.4, 0, 0.66), // prettier-ignore
        ],
        glut,
      };
    },
    wurst: () => ({ matt: [stab([-0.075, 0, 0], [0.075, 0, 0], 0.0145, 0xffffff, 9), kug(0.0145, 0xffffff, -0.075, 0, 0, 1, 1, 1, 7), kug(0.0145, 0xffffff, 0.075, 0, 0, 1, 1, 1, 7)] }), // prettier-ignore
    steak: () => ({ matt: [kug(0.055, 0xffffff, 0, 0, 0, 1.15, 0.85, 0.24, 11)] }),
    spiess: () => ({ matt: [stab([-0.12, 0, 0], [0.12, 0, 0], 0.002, 0xc9a066, 5), ...[0xc23a30, 0x8bb450, 0xe8bb4c, 0xc23a30, 0xf2ead0].map((f, i) => kiste(0.028, 0.03, 0.026, f, -0.07 + i * 0.035, 0, -0.013))] }), // prettier-ignore
    // ---- a bowl for the fire, wood in it, stones for those who have none
    feuerschale: () => {
      const L = [];
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        L.push(stab([Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.2], [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.46], 0.035, i % 2 ? 0x5a4028 : 0x3a2a1c, 8)); // prettier-ignore
      }
      return {
        matt: [
          t(new THREE.SphereGeometry(0.42, 28, 8, 0, 6.283, Math.PI * 0.62, Math.PI * 0.38), 0x4a3a30, 0, 0, 0.5),
          t(new THREE.SphereGeometry(0.41, 28, 8, 0, 6.283, Math.PI * 0.62, Math.PI * 0.38).scale(-1, 1, 1), 0x2e2622, 0, 0, 0.51), // prettier-ignore
          ring(0.392, 0.014, 0x5a4636, 0, 0, 0.345, 36),
          ...[0, 120, 240].map(w => stab([Math.cos((w * Math.PI) / 180) * 0.22, Math.sin((w * Math.PI) / 180) * 0.22, 0.16], [Math.cos((w * Math.PI) / 180) * 0.3, Math.sin((w * Math.PI) / 180) * 0.3, 0], 0.014, 0x3a302a, 7)), // prettier-ignore
          ...L,
        ],
        glut: Array.from({ length: 16 }, (_, i) => t(new THREE.DodecahedronGeometry(0.035, 0), 0xffffff, Math.cos(i * 2.4) * 0.17 * Math.sqrt((i + 0.5) / 16), Math.sin(i * 2.4) * 0.17 * Math.sqrt((i + 0.5) / 16), 0.2)), // prettier-ignore
      };
    },
    // ---- a tripod over a small fire, a kettle hangs from it on a chain; dark red stew in it
    dreibein: () => {
      const L = [],
        fern = w => [Math.cos(w) * 0.7, Math.sin(w) * 0.7, 0];
      for (const w of [0.5, 2.594, 4.689]) L.push(stab(fern(w), [Math.cos(w) * -0.03, Math.sin(w) * -0.03, 1.74], 0.013, 0x2f3032, 8)); // prettier-ignore
      L.push(ring(0.034, 0.008, 0x2f3032, 0, 0, 1.69, 14));
      for (let i = 0; i < 11; i++) L.push(t(new THREE.TorusGeometry(0.017, 0.0036, 5, 10).scale(0.72, 1.35, 1).rotateY(i % 2 ? Math.PI / 2 : 0), 0x4a4c4e, 0, 0, 1.655 - i * 0.037)); // prettier-ignore
      // the bail of the kettle
      const B = Array.from({ length: 13 }, (_, i) => {
        const w = Math.PI * (i / 12);
        return [Math.cos(w) * 0.262, 0, 0.78 + Math.sin(w) * 0.47];
      });
      for (let i = 0; i < 12; i++) L.push(stab(B[i], B[i + 1], 0.0065, 0x3a3c3e, 6));
      // stones round the fire, wood, embers
      for (let i = 0; i < 11; i++) {
        const w = i * 0.571 + (i % 3) * 0.05;
        L.push(kug(0.085 + ((i * 5) % 4) * 0.012, [0x8b857c, 0x77736c, 0x9a938a][i % 3], Math.cos(w) * 0.43, Math.sin(w) * 0.43, 0.045, 1.25, 0.95, 0.72, 8)); // prettier-ignore
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        L.push(stab([Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.03], [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.19], 0.032, i % 2 ? 0x4a3422 : 0x2c211a, 8)); // prettier-ignore
      }
      const aussen = new THREE.SphereGeometry(0.265, 28, 10, 0, 6.283, Math.PI * 0.5, Math.PI * 0.5).scale(1, 0.92, 1),
        innen = new THREE.SphereGeometry(0.255, 28, 8, 0, 6.283, Math.PI * 0.5, Math.PI * 0.5).scale(-1, 0.9, 1);
      return {
        matt: [
          ...L,
          t(aussen, 0x24262a, 0, 0, 0.79),
          t(innen, 0x3a3634, 0, 0, 0.79),
          ring(0.262, 0.009, 0x3c3f43, 0, 0, 0.79, 34),
          ...viele(17, 0.2, 0.021, [0x8a3a1c, 0xb8542a, 0x6e2a16, 0xd9a55a, 0xc23a22], 0, 0, 0.738, 0.5),
        ],
        glanz: [zyl(0.243, 0.243, 0.004, 0x6b2412, 0, 0, 0.735, 30)],
        glut: Array.from({ length: 18 }, (_, i) => t(new THREE.DodecahedronGeometry(0.034, 0), 0xffffff, Math.cos(i * 2.4) * 0.24 * Math.sqrt((i + 0.5) / 18), Math.sin(i * 2.4) * 0.24 * Math.sqrt((i + 0.5) / 18), 0.035)), // prettier-ignore
      };
    },
    // ---- a tent for two: a tunnel over three poles, the cloth drawn in a little between them, the door in front
    zeltauf: v => {
      const F = [[0x66804c, 0x4d6339], [0xc4934a, 0xa3732f], [0x5f7d99, 0x47617a]][v % 3], // prettier-ignore
        BO = [[-1.12, 0.3, 0.22], [-0.95, 0.66, 0.78], [-0.45, 0.78, 1.08], [0.35, 0.8, 1.14], [0.86, 0.76, 1.04]], // prettier-ignore
        K = new THREE.CatmullRomCurve3(BO.map(q => new THREE.Vector3(...q))),
        m = 26, // round the arch
        n = 20; // along it
      const SP = Array.from({ length: n + 1 }, (_, k) => {
        const q = K.getPoint(k / n),
          e = 1 - 0.022 * Math.sin((((k / n) * 4) % 1) * Math.PI) ** 2;
        return [q.x, q.y * e, q.z * e];
      });
      const pt = (k, i, e = 1) => {
        const w = Math.PI * (i / m),
          [y, a, h] = SP[k];
        return [Math.cos(w) * a * e, y, Math.pow(Math.max(0, Math.sin(w)), 0.82) * h * e];
      };
      const D3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const nm = (k, i) => {
        const a = D3(pt(Math.min(n, k + 1), i), pt(Math.max(0, k - 1), i)),
          b = D3(pt(k, Math.min(m, i + 1)), pt(k, Math.max(0, i - 1))),
          c = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]],
          p = pt(k, i),
          l = Math.hypot(...c) * (c[0] * p[0] + c[2] * (p[2] + 0.1) < 0 ? -1 : 1) || 1;
        return c.map(q => q / l);
      };
      // three bands of cloth, one above the other, and the door: with a lamp inside the lower ones glow more
      const BD = [0, 1, 2, 3].map(() => ({ pos: [], nor: [], col: [] }));
      const dreieck = (P3, N3, f, k) => {
        P3.forEach((q, j) => {
          const w = N3[j] || N3[0];
          BD[k].pos.push(q[0], q[2], -q[1]);
          BD[k].nor.push(w[0], w[2], -w[1]);
          C.set(f);
          BD[k].col.push(C.r, C.g, C.b);
        });
      };
      const band = i => (Math.min(i, m - 1 - i) < 5 ? 0 : Math.min(i, m - 1 - i) < 9 ? 1 : 2);
      for (let k = 0; k < n; k++)
        for (let i = 0; i < m; i++) {
          const E = [[k, i], [k, i + 1], [k + 1, i + 1], [k + 1, i]], // prettier-ignore
            [a, b, c, d] = E.map(q => pt(...q)),
            [na, nb, nc, nd] = E.map(q => nm(...q)),
            f = i > 6 && i < m - 7 ? F[0] : F[1];
          dreieck([a, d, b], [na, nd, nb], f, band(i));
          dreieck([b, d, c], [nb, nd, nc], f, band(i));
        }
      // front: a rim of cloth and in it the lighter door; back
      const tuer = i => {
          const q = pt(n, i, 0.8);
          return [q[0], q[1] + 0.03, Math.max(0.05, q[2])];
        },
        VOR = [[0, 1, 0]],
        HINT = [[0, -1, 0]];
      for (let i = 0; i < m; i++) {
        dreieck([pt(n, i), tuer(i + 1), pt(n, i + 1)], VOR, F[1], band(i));
        dreieck([pt(n, i), tuer(i), tuer(i + 1)], VOR, F[1], band(i));
        dreieck([[0, SP[n][0] + 0.045, 0.05], tuer(i + 1), tuer(i)], VOR, 0xd8cdb2, 3);
        dreieck([[0, SP[0][0], 0.02], pt(0, i), pt(0, i + 1)], HINT, F[1], 0);
      }
      const stoff = BD.map(({ pos, nor, col }) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        return g;
      });
      const L = [];
      for (const [x, y] of [[1, 1.35], [-1, 1.35], [0.85, -1.6], [-0.85, -1.6]]) L.push(stab([x * 0.62, y > 0 ? 0.7 : -0.9, y > 0 ? 0.72 : 0.5], [x * 1.12, y, 0.02], 0.004, 0xe8e2d0, 4), stab([x * 1.12, y, 0], [x * 1.16, y, 0.1], 0.006, STAHL, 5)); // prettier-ignore
      // the poles in their sleeves, the zip of the door
      for (const k of [5, 10, 15, 20])
        for (let i = 0; i < m; i += 2) L.push(stab(pt(k, i, 1.008), pt(k, i + 2, 1.008), 0.008, F[1], 5));
      for (let i = 2; i < m - 2; i++) {
        const [a, b] = [tuer(i), tuer(i + 1)];
        L.push(stab([a[0], a[1] + 0.006, a[2]], [b[0], b[1] + 0.006, b[2]], 0.006, 0x4a4438, 4));
      }
      return { stoff0: [stoff[0]], stoff1: [stoff[1]], stoff2: [stoff[2]], stoff3: [stoff[3]], matt: L };
    },
    // ---- a bicycle: its front looks along y
    rad: v => {
      const f = [0x2f5d50, 0x7c2f2a, 0x2f4866, 0xc9a23a, 0x3a3d40][v % 5],
        L = [],
        rad = (y, z) => {
          L.push(t(new THREE.TorusGeometry(0.335, 0.018, 7, 34).rotateY(Math.PI / 2), DUNKEL, 0, y, z), t(new THREE.TorusGeometry(0.312, 0.007, 5, 34).rotateY(Math.PI / 2), STAHL, 0, y, z)); // prettier-ignore
          for (let i = 0; i < 9; i++) L.push(stab([0, y, z], [0, y + Math.cos(i * 0.698) * 0.31, z + Math.sin(i * 0.698) * 0.31], 0.0016, STAHL, 4)); // prettier-ignore
        };
      rad(-0.52, 0.35);
      rad(0.54, 0.35);
      L.push(
        stab([0, -0.09, 0.3], [0, -0.22, 0.84], 0.016, f),
        stab([0, -0.09, 0.3], [0, 0.36, 0.78], 0.02, f),
        stab([0, -0.19, 0.74], [0, 0.35, 0.86], 0.016, f),
        stab([0.03, -0.52, 0.35], [0.02, -0.2, 0.76], 0.009, f),
        stab([-0.03, -0.52, 0.35], [-0.02, -0.2, 0.76], 0.009, f),
        stab([0.035, -0.52, 0.35], [0.03, -0.09, 0.3], 0.01, f),
        stab([-0.035, -0.52, 0.35], [-0.03, -0.09, 0.3], 0.01, f),
        stab([0, 0.33, 0.93], [0, 0.4, 0.68], 0.017, f),
        stab([0.045, 0.41, 0.66], [0.045, 0.54, 0.35], 0.011, f),
        stab([-0.045, 0.41, 0.66], [-0.045, 0.54, 0.35], 0.011, f),
        stab([0, 0.33, 0.92], [0, 0.35, 1.03], 0.012, STAHL),
        stab([-0.28, 0.24, 1.05], [0, 0.36, 1.03], 0.011, STAHL),
        stab([0.28, 0.24, 1.05], [0, 0.36, 1.03], 0.011, STAHL),
        kug(0.075, 0x4a2f1c, 0, -0.24, 0.92, 0.95, 1.7, 0.42, 10),
        stab([0, -0.21, 0.8], [0, -0.23, 0.9], 0.012, STAHL),
        zyl(0.09, 0.09, 0.012, STAHL, 0, -0.09, 0.3, 14).rotateZ(0),
        kiste(0.3, 0.09, 0.02, DUNKEL, 0, -0.09, 0.29),
        kiste(0.26, 0.2, 0.14, 0xb98b4e, 0, 0.5, 0.86),
        kiste(0.05, 0.03, 0.04, 0xf3e8c8, 0, 0.44, 0.78)
      );
      return { matt: L };
    },
    // ---- two poles and a sheet; the small projector on its box
    leinwand: () => ({
      matt: [
        stab([-1.62, 0, 0], [-1.62, 0, 2.5], 0.03, 0x8a6a42, 9),
        stab([1.62, 0, 0], [1.62, 0, 2.5], 0.03, 0x8a6a42, 9),
        stab([-1.62, 0, 2.44], [1.62, 0, 2.44], 0.014, 0x8a6a42, 7),
        kiste(3.1, 0.012, 1.76, 0xf4f1e8, 0, 0, 0.64),
        kiste(3.12, 0.02, 0.03, 0xd9d3c2, 0, 0, 0.62),
        stab([-1.62, 0, 2.4], [-2.2, 0.4, 0.02], 0.004, 0xe8e2d0, 4),
        stab([1.62, 0, 2.4], [2.2, 0.4, 0.02], 0.004, 0xe8e2d0, 4),
      ],
    }),
    projektor: () => ({ matt: [kiste(0.4, 0.34, 0.36, 0x9a7445), kiste(0.22, 0.2, 0.08, 0xe7e4dc, 0, 0, 0.36)], glanz: [stab([0.05, 0.1, 0.4], [0.05, 0.12, 0.4], 0.024, 0x11151a, 14)] }), // prettier-ignore
    // ---- a hired toilet: a plain cabin with a door in front
    haeuschen: () => ({
      matt: [
        kiste(1.1, 1.1, 0.12, 0x6a6f70),
        kiste(1.06, 0.05, 2.05, 0x7f9a86, 0, -0.505, 0.12),
        kiste(0.05, 1.06, 2.05, 0x7f9a86, -0.505, 0, 0.12),
        kiste(0.05, 1.06, 2.05, 0x7f9a86, 0.505, 0, 0.12),
        kiste(1.06, 0.05, 2.05, 0x8fab96, 0, 0.505, 0.12),
        kiste(0.72, 0.03, 1.82, 0xdfe5da, 0, 0.535, 0.2),
        kiste(1.16, 1.16, 0.06, 0xe6e6de, 0, 0, 2.17),
        kiste(0.8, 0.8, 0.1, 0xe6e6de, 0, 0, 2.23),
        zyl(0.05, 0.05, 0.4, 0x6a6f70, -0.4, -0.4, 2.2, 10),
        kiste(0.04, 0.05, 0.1, DUNKEL, 0.27, 0.56, 1.1),
        // a heart, as it should be
        kug(0.05, 0x5a3820, -0.035, 0.55, 1.74, 1, 0.3, 1, 10),
        kug(0.05, 0x5a3820, 0.035, 0.55, 1.74, 1, 0.3, 1, 10),
        kiste(0.085, 0.03, 0.085, 0x5a3820, 0, 0.55, 1.655, 0),
      ],
    }),
  };
  // ---------------------------------------------------------------- made once, copied ----------------------------------------------------------------
  const BAU = new Map();
  const tuch = () => plain({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.75, emissive: 0xffffff, emissiveIntensity: 0 }); // prettier-ignore
  function neu(name, v = 0) {
    const f = A[name];
    if (!f) return null;
    const k = name + ':' + (f.length ? v % 60 : 0);
    let B = BAU.get(k);
    if (!B) {
      const T = f(v);
      B = [];
      for (const m of ['stoff0', 'stoff1', 'stoff2', 'stoff3', 'matt', 'glanz', 'glut', 'licht'])
        if (T[m] && T[m].length) {
          const g = T[m].length > 1 ? mergeGeometries(T[m], false) : T[m][0];
          for (const q of T[m]) if (q !== g) q.dispose();
          B.push({ geo: g, m });
        }
      BAU.set(k, B);
      S.arten++;
    }
    const g = new THREE.Group();
    g.name = 'fest ' + name;
    g.userData.ding = name;
    for (const { geo, m } of B) {
      // (a tent has a cloth of its own: it glows when somebody inside has a light on)
      const x = new THREE.Mesh(geo, m.startsWith('stoff') ? tuch() : M()[m]);
      x.userData.teil = m;
      x.userData.noMerge = true;
      x.castShadow = m !== 'licht' && m !== 'glut';
      x.receiveShadow = true;
      g.add(x);
    }
    S.da++;
    return g;
  }
  function weg() {
    WARTET.length = 0;
    for (const B of BAU.values()) for (const { geo } of B) geo.dispose();
    BAU.clear();
    if (MAT) for (const k in MAT) MAT[k].dispose();
    MAT = null;
    S.arten = S.da = 0;
  }
  // ---------------------------------------------------------------- the film ----------------------------------------------------------------
  // „Der Hase und der Mond“, ninety seconds, silent: a hare wants the moon, tries this and that, and in the end it comes to him
  const TITEL = ['Der Hase', 'und der Mond'];
  function hase(c, x, y, s, t, blick = 1) {
    c.save();
    c.translate(x, y);
    c.scale(s * blick, s);
    c.fillStyle = '#e9e2d2';
    const h = Math.sin(t * 9) * 2;
    for (const [px, py, rx, ry, w] of [
      [0, 0, 20, 14, 0],
      [18, -14 + h * 0.3, 11, 9, 0],
      [12, -34, 4, 14, -0.25],
      [20, -35, 4, 14, 0.12],
      [-20, -4, 6, 6, 0],
      [-9, 12 + h, 9, 5, 0],
      [14, 12 - h, 7, 4, 0],
    ]) {
      // prettier-ignore
      c.beginPath();
      c.ellipse(px, py, rx, ry, w, 0, 6.3);
      c.fill();
    }
    c.fillStyle = '#2a2622';
    c.beginPath();
    c.arc(22, -16, 1.8, 0, 6.3);
    c.fill();
    c.restore();
  }
  function film(c, t, w, h) {
    const X = w / 512;
    c.save();
    c.scale(X, X);
    const H = h / X,
      sz = t < 7 ? 0 : t < 27 ? 1 : t < 46 ? 2 : t < 66 ? 3 : t < 86 ? 4 : 5,
      nacht = c.createLinearGradient(0, 0, 0, H);
    nacht.addColorStop(0, '#16233c');
    nacht.addColorStop(1, sz > 3 ? '#4a5a78' : '#31466a');
    c.fillStyle = nacht;
    c.fillRect(0, 0, 512, H);
    c.fillStyle = '#dfe6f2';
    for (let i = 0; i < 46; i++) {
      const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
      c.globalAlpha = 0.25 + a * 0.6;
      c.fillRect((i * 97) % 512, (i * 53) % (H * 0.62), 1.6, 1.6);
    }
    c.globalAlpha = 1;
    // the moon: a face that looks where the hare is
    const mond = (x, y, r, schlau) => {
      const g = c.createRadialGradient(x, y, r * 0.4, x, y, r * 2.4);
      g.addColorStop(0, 'rgba(255,240,190,.55)');
      g.addColorStop(1, 'rgba(255,240,190,0)');
      c.fillStyle = g;
      c.fillRect(x - r * 2.5, y - r * 2.5, r * 5, r * 5);
      c.fillStyle = '#fbeec2';
      c.beginPath();
      c.arc(x, y, r, 0, 6.3);
      c.fill();
      c.fillStyle = '#7a6840';
      for (const d of [-0.32, 0.32]) {
        c.beginPath();
        if (schlau && d > 0) c.fillRect(x + (d - 0.12) * r, y - r * 0.12, r * 0.26, r * 0.06);
        else c.arc(x + d * r, y - r * 0.12, r * 0.08, 0, 6.3);
        c.fill();
      }
      c.strokeStyle = '#7a6840';
      c.lineWidth = r * 0.06;
      c.beginPath();
      c.arc(x, y + r * 0.08, r * 0.36, 0.35, 2.8);
      c.stroke();
    };
    const huegel = (v, f, y, a) => {
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(0, H);
      for (let x = 0; x <= 512; x += 16) c.lineTo(x, y + Math.sin((x + v) * 0.013) * a + Math.sin((x + v) * 0.031) * a * 0.35); // prettier-ignore
      c.lineTo(512, H);
      c.fill();
    };
    const boden = (x, v, y, a) => y + Math.sin((x + v) * 0.013) * a + Math.sin((x + v) * 0.031) * a * 0.35;
    if (sz === 0) {
      mond(256, H * 0.4, 62, false);
      c.fillStyle = '#fbf4e0';
      c.textAlign = 'center';
      c.font = '600 34px Georgia, serif';
      TITEL.forEach((s, i) => c.fillText(s, 256, H * 0.74 + i * 38));
    } else if (sz === 5) {
      mond(256, H * 0.42, 70, true);
      c.fillStyle = '#fbf4e0';
      c.textAlign = 'center';
      c.font = '600 40px Georgia, serif';
      c.fillText('Ende', 256, H * 0.86);
    } else {
      const v = sz === 1 ? t * 46 : 120;
      mond(
        sz === 4 ? 300 : 396,
        sz === 4 ? Math.min(H * 0.6, H * 0.2 + (t - 66) * 9) : 66,
        34,
        sz === 3 && t % 4 < 0.6
      );
      huegel(v * 0.4, '#24385a', H * 0.62, 22);
      huegel(v, '#1c2c46', H * 0.78, 16);
      const u = t % 1.1,
        sprung = sz === 1 ? Math.sin((u / 1.1) * Math.PI) * 34 : 0,
        hx = sz === 1 ? 170 : sz === 2 ? 320 : sz === 3 ? 210 : 214,
        hy = boden(hx, v, H * 0.78, 16) - 12;
      if (sz === 2) {
        // a ladder that is too short
        c.strokeStyle = '#a98a5a';
        c.lineWidth = 4;
        const l = Math.min(1, (t - 27) / 6) * 110;
        c.beginPath();
        c.moveTo(340, hy + 10);
        c.lineTo(362, hy + 10 - l);
        c.moveTo(356, hy + 10);
        c.lineTo(378, hy + 10 - l);
        for (let i = 0; i < l; i += 14) {
          c.moveTo(340 + i * 0.2, hy + 10 - i);
          c.lineTo(356 + i * 0.2, hy + 10 - i);
        }
        c.stroke();
        const k = Math.max(0, Math.min(1, (t - 34) / 8));
        hase(c, 350 + k * 20, hy - k * 92 + (t > 43 ? (t - 43) * (t - 43) * 40 : 0), 0.9, t);
      } else if (sz === 3) {
        // he fishes for it with a rod
        c.strokeStyle = '#a98a5a';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(hx + 16, hy - 8);
        c.quadraticCurveTo(hx + 70, hy - 90, hx + 120 + Math.sin(t) * 12, hy - 110);
        c.stroke();
        c.strokeStyle = '#cfd6e2';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(hx + 120 + Math.sin(t) * 12, hy - 110);
        c.lineTo(384 + Math.sin(t * 1.7) * 14, 92);
        c.stroke();
        hase(c, hx, hy, 1, t * 0.4);
      } else hase(c, hx, hy - sprung, 1, t);
      if (sz === 4 && t > 76) {
        c.fillStyle = '#e98fa0';
        for (let i = 0; i < 3; i++) {
          const q = (t * 0.6 + i * 0.33) % 1;
          c.globalAlpha = 1 - q;
          c.font = '22px Georgia, serif';
          c.fillText('♥', 246 + i * 16, hy - 40 - q * 50);
        }
        c.globalAlpha = 1;
      }
    }
    // old film: a flicker, a scratch
    c.fillStyle = `rgba(255,240,210,${(0.03 + 0.03 * Math.sin(t * 37)).toFixed(3)})`;
    c.fillRect(0, 0, 512, H);
    if (Math.floor(t * 3) % 7 === 0) {
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.fillRect((t * 311) % 512, 0, 1, H);
    }
    c.restore();
  }
  // ---------------------------------------------------------------- on a slope ----------------------------------------------------------------
  // what lies on the grass leans as the ground does, a chair as well; nothing below two and a half per cent. boden(x, y): its height, r: how far to look
  const NEIG = new THREE.Quaternion(),
    SENK = new THREE.Vector3(),
    OBEN = new THREE.Vector3(0, 1, 0);
  function legt(o, boden, r = 0.5) {
    const x = o.position.x,
      y = -o.position.z,
      gx = (boden(x + r, y) - boden(x - r, y)) / (2 * r),
      gy = (boden(x, y + r) - boden(x, y - r)) / (2 * r);
    if (!(Math.hypot(gx, gy) > 0.025)) return o;
    o.quaternion.premultiply(NEIG.setFromUnitVectors(OBEN, SENK.set(-gx, 1, gy).normalize()));
    return o;
  }
  // what glasses, fire or hot fat stand on is stood level, as one does it: the highest foot on the ground, offcuts of planks under the others (a grill, a fire: paving slabs)
  const GRAD = Math.PI / 180,
    bein = (r, W) => W.map(w => [Math.cos(w * GRAD) * r, Math.sin(w * GRAD) * r]);
  const FUESSE = {
    tisch: { p: [[-0.46, -0.27], [0.46, -0.27], [0.46, 0.27], [-0.46, 0.27]], b: 0.17, d: 0.045, f: [0xb08a58, 0x9c774a, 0xc09a68] }, // prettier-ignore
    kugelgrill: { p: [[0.29, 0], [-0.13, 0.275], [-0.13, -0.275]], b: 0.2, d: 0.05, f: [0x8f8b84, 0x9b978f, 0x85817a] }, // prettier-ignore
    feuerschale: { p: bein(0.3, [0, 120, 240]), b: 0.2, d: 0.05, f: [0x8f8b84, 0x9b978f, 0x85817a] },
    dreibein: { p: bein(0.74, [0, 45, 90, 135, 180, 225, 270, 315]), f: [0x8b857c, 0x77736c, 0x9a938a] }, // (its fire burns on the ground: a level place of earth, stones round it)
  };
  function unter(art, x, y, az, boden) {
    const D = FUESSE[art],
      a = az * GRAD,
      H = D.p.map(([u, v]) => boden(x + u * Math.sin(a) - v * Math.cos(a), y + u * Math.cos(a) + v * Math.sin(a))),
      z = Math.max(...H);
    if (z - Math.min(...H) < 0.025) return { z: boden(x, y), g: null };
    const L = [],
      tief = z - Math.min(...H);
    if (art === 'dreibein') {
      L.push(zyl(0.76, 0.8, tief + 0.05, 0x5d4c3a, 0, 0, -tief - 0.055, 26));
      for (let i = 0; i < 24; i++) {
        const w = i * 15 + ((i * 7) % 5),
          p = [Math.cos(w * GRAD) * 0.77, Math.sin(w * GRAD) * 0.77],
          h = z - boden(x + p[0] * Math.sin(a) - p[1] * Math.cos(a), y + p[0] * Math.cos(a) + p[1] * Math.sin(a));
        for (let k = 0; k < Math.ceil(h / 0.1); k++) L.push(kug(0.1 + ((i * 5 + k) % 4) * 0.01, D.f[(i + k) % 3], p[0], p[1], -0.05 - k * 0.1, 1.15, 0.9, 0.62, 8)); // prettier-ignore
      }
    }
    if (D.b)
      D.p.forEach(([u, v], i) => {
        const h = z - H[i];
        if (h < 0.012) return;
        const n = Math.max(1, Math.round(h / D.d)),
          d = h / n;
        // (the lowest goes a little into the ground, which falls away under it)
        for (let k = 0; k < n; k++) L.push(kiste(D.b + (k % 2) * 0.012, D.b * 0.86 + ((k + i) % 3) * 0.012, k ? d - 0.002 : d + 0.05, D.f[(i + k) % 3], u, v, k ? H[i] - z + k * d : H[i] - z - 0.05, ((i * 5 + k * 7) % 9) - 4)); // prettier-ignore
      });
    if (!L.length) return { z, g: null };
    const m = new THREE.Mesh(L.length > 1 ? mergeGeometries(L, false) : L[0], M().matt),
      g = new THREE.Group();
    m.userData.noMerge = true;
    m.castShadow = m.receiveShadow = true;
    g.name = 'fest unterlage';
    g.add(m);
    return { z, g };
  }
  // ---------------------------------------------------------------- nothing jerks ----------------------------------------------------------------
  // A material that nobody has used yet costs its program, on some computers half a second. So they are asked for together and made beside the page, and until then what
  // needs them is not drawn – instead of holding up the frame that shows it first.
  const WARTET = [];
  function sacht(o) {
    const vorher = new Set(R.info.programs);
    warmUp(o, true);
    const L = R.info.programs.filter(p => !vorher.has(p));
    if (L.length) {
      o.visible = false;
      WARTET.push({ o, L, bis: performance.now() + 9000 });
    }
    return o;
  }
  const fertig = p => {
    try {
      return !p.isReady || p.isReady() !== false;
    } catch (e) {
      return true; // (given back in the meantime)
    }
  };
  function sieh() {
    for (let i = WARTET.length - 1; i >= 0; i--) {
      const q = WARTET[i];
      if (performance.now() < q.bis && !q.L.every(fertig)) continue;
      q.o.visible = true;
      WARTET.splice(i, 1);
      markDirty(true);
    }
  }
  return { S, M, A, neu, weg, film, legt, unter, sacht, sieh, t, stab, kug, kiste, zyl };
})();
window.GGGADING = GGGADING;
