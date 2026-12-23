// ===================== natur-klang 5: the cranes one hears, seen (KLANGZUG) =====================
// Whoever hears cranes looks up: a wedge of some thirty birds, necks stretched forward, legs behind, slow deep beats, high over the garden. One mesh, one
// draw call, 20 triangles a bird, in the material the pigeons and swallows already use (verkehr/verkehr_fig.js VFIG.mat – no new shader program), made when
// the first flock comes. Only while one passes (audio/klang.js kranichTakt says where), only by day.
//   KLANGZUG.zeige([x, y, z], [dx, dy], t)   the middle of the flock, where it flies, the time in seconds · KLANGZUG.weg()
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { VFIG } from '../verkehr/verkehr_fig.js';
export const KLANGZUG = (() => {
  const N = 34,
    LINKS = 20; // the two arms of a wedge are never of one length
  // the points of a bird: to its right, forward, up (m); wings 2.2 m across. Fourth value: how much of the beat it takes (the tip most, a little later)
  const PUNKTE = [
    [0, 1, 0.05, 0], // 0 beak
    [-0.05, 0.35, 0, 0], // neck
    [0.05, 0.35, 0, 0],
    [-0.07, -0.35, 0, 0], // tail
    [0.07, -0.35, 0, 0],
    [0, -0.85, -0.02, 0], // 5 feet
    [-0.06, 0.25, 0.03, 0], // the left wing: root, elbow, tip
    [-0.06, -0.13, 0.03, 0],
    [-0.6, 0.3, 0.03, 0.55],
    [-0.6, -0.11, 0.03, 0.55],
    [-1.12, 0.02, 0.03, 1], // 10
    [0.06, 0.25, 0.03, 0], // the right one
    [0.06, -0.13, 0.03, 0],
    [0.6, 0.3, 0.03, 0.55],
    [0.6, -0.11, 0.03, 0.55],
    [1.12, 0.02, 0.03, 1], // 15
  ];
  const GRAU = [0.24, 0.25, 0.27],
    DUNKEL = [0.035, 0.035, 0.04];
  const DREIECKE = [
    [0, 1, 2, DUNKEL],
    [1, 3, 2, GRAU],
    [2, 3, 4, GRAU],
    [3, 5, 4, DUNKEL],
    [6, 7, 9, GRAU],
    [6, 9, 8, GRAU],
    [8, 9, 10, DUNKEL],
    [11, 14, 12, GRAU],
    [11, 13, 14, GRAU],
    [13, 15, 14, DUNKEL],
  ];
  const V3 = DREIECKE.length * 6; // both faces
  let M = null;
  const EIGEN = Array.from({ length: N }, (_, i) => {
    const h = v => {
      const s = Math.sin(i * 91.7 + v * 37.3) * 43758.5453;
      return s - Math.floor(s);
    };
    return { ph: h(1) * 6.28, takt: 2.1 + 0.5 * h(2), quer: h(3) - 0.5, hoch: h(4) - 0.5 };
  });
  function bau() {
    const g = new THREE.BufferGeometry(),
      pos = new Float32Array(N * V3 * 3),
      nor = new Float32Array(N * V3 * 3),
      col = new Float32Array(N * V3 * 3);
    for (let b = 0; b < N; b++)
      DREIECKE.forEach((d, i) => {
        for (let k = 0; k < 6; k++) {
          const o = (b * V3 + i * 6 + k) * 3;
          nor[o + 1] = k < 3 ? 1 : -1;
          col.set(d[3], o);
        }
      });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, VFIG.mat());
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = false;
    m.userData.noMerge = true;
    m.name = 'kraniche';
    m.visible = false;
    scene.add(m);
    M = { m, g, pos };
  }
  const Q = new Float32Array(PUNKTE.length * 3);
  function zeige(p, r, t) {
    if (!M) bau();
    const [fx, fy] = r; // forward; to the right: (fy, −fx)
    for (let b = 0; b < N; b++) {
      const E = EIGEN[b],
        links = b <= LINKS,
        platz = b === 0 ? 0 : links ? b : b - LINKS,
        seite = b === 0 ? 0 : links ? -1 : 1,
        // the line swings slowly, as a rope does
        vor = 22 - platz * 2.3 + Math.sin(t * 0.23 + platz * 0.33) * 1.6,
        quer = seite * platz * 1.75 + E.quer * 1.1 + Math.sin(t * 0.31 + platz * 0.5) * 0.7,
        hoch = E.hoch * 1.4 + Math.sin(t * 0.4 + E.ph) * 0.5,
        x = p[0] + fx * vor + fy * quer,
        y = p[1] + fy * vor - fx * quer,
        z = p[2] + hoch,
        // some beats, then a glide
        gleit = Math.sin(t * 0.21 + E.ph * 2) > 0.72 ? 0.12 : 1;
      PUNKTE.forEach(([rechts, f, u, k], i) => {
        const h = k ? u + k * (0.1 + 0.52 * gleit * Math.sin(6.2832 * E.takt * t + E.ph - k * 0.6)) : u;
        Q[i * 3] = x + fx * f + fy * rechts;
        Q[i * 3 + 1] = y + fy * f - fx * rechts;
        Q[i * 3 + 2] = z + h;
      });
      let o = b * V3 * 3;
      for (const [a, c, d] of DREIECKE)
        for (const i of [a, c, d, a, d, c]) {
          // site (x east, y north, z up) → three (x, up, south)
          M.pos[o++] = Q[i * 3];
          M.pos[o++] = Q[i * 3 + 2];
          M.pos[o++] = -Q[i * 3 + 1];
        }
    }
    M.g.attributes.position.needsUpdate = true;
    M.m.visible = true;
    markDirty();
  }
  function weg() {
    if (!M || !M.m.visible) return;
    M.m.visible = false;
    markDirty();
  }
  return { zeige, weg, da: () => !!(M && M.m.visible) };
})();
