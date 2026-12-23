// ===================== natur-strom 19: what grows wild at the foot of a wall makes room (VSSAUM) =====================
// Nettles and tufts of grass stand where no mower gets, close to garage and huts (garden/details_haus2.js saum) – one mesh with the other small things of a
// building. Who sets up a cupboard there pulls them first; without that they grew through its open doors. The triangles of plants that lie wholly in the
// place of something planned are folded up while it stands there and come back when it goes. Looked at only when something planned has changed and stands at a
// wall; nothing runs per frame.
//   VSSAUM.neu()      looks again · VSSAUM.S { weg: triangles folded up now, ms }
//   VSSAUM.falte(I, P, C, M, K)   (pure) the index I without the plants in the box K: { index, n } – P, C positions and colours, M: 12 numbers from the mesh
//                     to the frame of the box (rows), K: [half width, half depth, lower, upper edge]
import * as THREE from 'three';
import { scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKAT } from '../gbau/gb_katalog.js';
export const VSSAUM = (() => {
  const S = { weg: 0, ms: 0 };
  // leaves and blades, green or dry – no brick, no tile, no wood
  const pflanze = (r, g, b) => g > 0.82 * r && g > 1.35 * b;
  function falte(I, P, C, M, K) {
    const n = P.length / 3,
      drin = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const x = P[i * 3],
        y = P[i * 3 + 1],
        z = P[i * 3 + 2],
        u = M[0] * x + M[1] * y + M[2] * z + M[3];
      if (u < -K[0] || u > K[0]) continue;
      const v = M[4] * x + M[5] * y + M[6] * z + M[7];
      if (v < -K[1] || v > K[1]) continue;
      const h = M[8] * x + M[9] * y + M[10] * z + M[11];
      if (h > K[2] && h < K[3] && pflanze(C[i * 3], C[i * 3 + 1], C[i * 3 + 2])) drin[i] = 1;
    }
    let weg = 0,
      out = null;
    for (let i = 0; i + 2 < I.length; i += 3)
      if (drin[I[i]] && drin[I[i + 1]] && drin[I[i + 2]] && I[i] !== I[i + 1]) {
        out = out || I.slice();
        out[i + 1] = out[i + 2] = I[i];
        weg++;
      }
    return { index: out || I, n: weg };
  }
  const WAR = new Map(); // the index of a mesh → as it was (v25-haerte: not the mesh – a house built anew has another index, often a shorter one)
  let sig = '';
  // what stands at a wall, with the body it needs
  function koerper() {
    const L = [],
      haus = GPLAN.site().buildings;
    for (const k of GB3D.LIVE.values()) {
      const T = GBKAT.typ(k.it.typ);
      if (!T || T.fl || k.it.typ === 'leitung' || !k.group.visible) continue;
      if (k.B.extra && k.B.extra.vs && k.B.extra.vs.oben) continue; // (on a roof)
      const o = k.B.o,
        r = Math.hypot(o.w, o.d) / 2;
      if (!(r < 6) || !haus.some(b => GBFORM.abstand(b.foot, k.it.x, k.it.y) > -r - 0.4)) continue;
      L.push({ k, hw: o.w / 2 + 0.05, hd: o.d / 2 + 0.05, h: Math.max(0.3, Math.min(3, o.h || 2)) });
    }
    return L;
  }
  function neu() {
    const t0 = performance.now(),
      L = koerper(),
      s =
        L.map(q => [q.k.it.id, q.k.it.x, q.k.it.y, q.k.it.az, q.hw, q.hd].join()).join('|') + '|' + (window.PHASE | 0);
    if (s === sig) return;
    sig = s;
    for (const [x, i] of WAR) {
      x.array.set(i);
      x.needsUpdate = true;
    }
    WAR.clear();
    S.weg = 0;
    if (L.length) {
      const N = [];
      scene.traverse(m => {
        if (m.isMesh && /^haus2:.*:m$/.test(m.name) && m.geometry.index && m.geometry.attributes.color) N.push(m);
      });
      const c = new THREE.Vector3();
      for (const m of N) {
        m.updateWorldMatrix(true, false);
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        const R = m.geometry.boundingSphere.radius;
        for (const q of L) {
          const r = q.k.r,
            [x, y] = [q.k.it.x, q.k.it.y];
          c.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld);
          if (c.distanceTo(V(x, y, q.k.gz + 1)) > R + 3) continue;
          // three's world (x, up, −y) → the frame of the thing: along it, to its front, over its ground
          const w = m.matrixWorld.elements,
            z = (a, b, d) => [0, 1, 2, 3].map(j => a * w[j * 4] + b * w[j * 4 + 1] + d * w[j * 4 + 2]),
            u = z(r.c, 0, -r.s),
            v = z(-r.s, 0, -r.c),
            h = z(0, 1, 0);
          u[3] -= r.cx * r.c + r.cy * r.s;
          v[3] -= -r.cx * r.s + r.cy * r.c;
          h[3] -= q.k.gz;
          const G = m.geometry,
            alt = G.index.array,
            e = falte(
              alt,
              G.attributes.position.array,
              G.attributes.color.array,
              [...u, ...v, ...h],
              [q.hw, q.hd, -0.3, q.h]
            );
          if (!e.n) continue;
          if (!WAR.has(G.index)) WAR.set(G.index, alt.slice());
          alt.set(e.index);
          G.index.needsUpdate = true;
          S.weg += e.n;
        }
      }
    }
    S.ms = Math.round(performance.now() - t0);
    markDirty(true);
  }
  let wartet = false;
  KERN.on('gbau:geaendert', () => {
    if (wartet) return;
    wartet = true;
    // (one look for many changes at once)
    setTimeout(() => {
      wartet = false;
      try {
        neu();
      } catch (e) {
        console.warn('vs_strom_saum', e);
      }
    }, 120);
  });
  return { S, neu, falte, koerper };
})();
window.VSSAUM = VSSAUM;
