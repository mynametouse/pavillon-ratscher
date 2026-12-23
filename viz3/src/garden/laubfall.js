// ===================== v25-blick: leaves come down (LAUBFALL) =====================
// From October to the end of November the trees of the garden lose their leaves (garden/laub_jahr.js thins the crowns, garden/baum_boden.js
// lays the litter) – and nothing ever fell. Now, in the wind, a leaf lets go here and there near where one stands: it swings down turning, lies a moment on
// the lawn and is gone. A gust brings a handful. In the colours the crowns wear that day.
// One draw call of at most 28 leaves of six triangles, only in these weeks, only on foot in the garden and only while the wind draws pictures anyway: this
// module never asks for one. The material is the litter's (its solid paint, garden/baum_licht.js wood: u beyond 1.5) – no shader program more.
//   LAUBFALL.S   { an, da: leaves in the air or just down, von: how strong the fall is today 0 … 1 }     ?nolaubfall   off
import * as THREE from 'three';
import { cam, QS } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { WXWIND } from '../wetter/wx_wind.js';
import { BAUMLISTE, TREEG } from './trees.js';
import { LAUBJAHR } from './laub_jahr.js';
import './baum_boden.js';
export const LAUBFALL = (() => {
  const N = 28,
    WEIT = 24,
    S = { an: !QS.has('nolaubfall'), da: 0, von: 0 },
    L = Array.from({ length: N }, () => ({ t: -1, liegt: 0, c: [1, 1, 1] })),
    M = new THREE.Matrix4(),
    O = new THREE.Vector3(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    G = new THREE.Vector3(),
    C = new THREE.Color();
  let im = null,
    nah = [],
    wann = 0,
    los = 0;
  // a leaf: pointed at both ends, folded along its middle rib, on average 8 cm long
  function form() {
    const g = new THREE.BufferGeometry(),
      p = [
        0, 0, -0.5, -0.27, 0.07, -0.08, 0, 0, 0, 0.27, 0.07, -0.08, 0, -0.05, 0.5, -0.2, 0.05, 0.22, 0.2, 0.05, 0.22,
      ],
      n = p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2).fill(2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 1, 5, 2, 2, 6, 3, 5, 4, 2, 2, 4, 6]);
    g.computeVertexNormals();
    return g;
  }
  function bau() {
    const v = TREEG.parent && TREEG.parent.getObjectByName('under the trees: rund');
    if (!v) return false;
    im = new THREE.InstancedMesh(form(), v.material, N);
    im.name = 'laubfall';
    im.count = 0;
    im.visible = false;
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = true;
    im.userData.noMerge = true;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < N; i++) im.setColorAt(i, C.setRGB(1, 1, 1));
    TREEG.parent.add(im);
    return true;
  }
  // how much falls on a day of the year: the first in October, most from the 20th to the 8th of November, the last at the end of November
  const staerke = d => {
    const s = (a, b) => Math.min(1, Math.max(0, (d - a) / (b - a)));
    return s(272, 292) * (1 - s(312, 333));
  };
  // the paint under these leaves is the brown of wood: divided out again
  const FARBEN = [
    [0.62, 0.36, 0.05],
    [0.5, 0.22, 0.05],
    [0.3, 0.17, 0.06],
    [0.42, 0.42, 0.07],
    [0.56, 0.14, 0.05],
  ].map(c => [c[0] / 0.142, c[1] / 0.114, c[2] / 0.086]);
  function neu(q) {
    const t = nah[(Math.random() * nah.length) | 0];
    if (!t) return false;
    const a = Math.random() * 6.283,
      r = t.r * Math.sqrt(Math.random());
    q.x = t.x + Math.cos(a) * r;
    q.y = t.y + Math.sin(a) * r;
    const b = KERN.ground(q.x, q.y);
    if (!Number.isFinite(b)) return false;
    q.b = b + 0.02;
    q.z = b + t.h * (0.3 + 0.5 * Math.random());
    q.t = 0;
    q.liegt = 0;
    q.p = Math.random() * 6.283;
    q.w = 1.5 + Math.random() * 1.4; // how fast it swings
    q.v = 0.62 + Math.random() * 0.5; // … and falls (m/s)
    q.d = (Math.random() - 0.5) * 5; // … and turns
    q.g = 0.062 + Math.random() * 0.045;
    q.c = FARBEN[(Math.random() * FARBEN.length) | 0];
    return true;
  }
  function takt(dt) {
    if (!S.an || !(S.von > 0)) return;
    const wind = WXWIND.S.a + WXWIND.S.g;
    if (P.mode !== 'walk' || (!im && !bau())) {
      if (im && im.visible) im.visible = false;
      return;
    }
    dt = Math.min(dt, 0.1);
    const ex = cam.position.x,
      ey = -cam.position.z;
    if ((wann -= dt) < 0) {
      wann = 2;
      nah = BAUMLISTE.filter(t => t.kind !== 'pine' && !/^bush/.test(t.kind) && Math.hypot(t.x - ex, t.y - ey) < WEIT);
    }
    // the next one lets go: about one in two seconds in a breeze on the strongest day, more in a gust
    los += nah.length && wind > 0.012 ? dt * S.von * (0.25 + 9 * wind) * (0.4 + 1.2 * Math.random()) : 0;
    let n = 0;
    const wx = WXWIND.U.wxSwD.value[0],
      wy = -WXWIND.U.wxSwD.value[1];
    for (const q of L) {
      if (q.t < 0) {
        if (los < 1 || !neu(q)) continue;
        los -= 1;
      }
      q.t += dt;
      if (q.z > q.b) {
        const s = Math.sin(q.p + q.t * q.w),
          c = Math.cos(q.p + q.t * q.w);
        q.z = Math.max(q.b, q.z - dt * q.v * (0.55 + 0.9 * s * s));
        q.x += dt * (0.75 * c * Math.cos(q.p) * q.v + wx * (0.25 + 6 * wind));
        q.y += dt * (0.75 * c * Math.sin(q.p) * q.v + wy * (0.25 + 6 * wind));
        Q.setFromEuler(E.set(0.9 * s, q.p + q.t * q.d, 0.7 * c));
      } else {
        if ((q.liegt += dt) > 7) {
          q.t = -1;
          continue;
        }
        Q.setFromEuler(E.set(0.08, q.p + q.d, 0.1));
      }
      const g = q.g * Math.min(1, 7 - q.liegt);
      im.setMatrixAt(n, M.compose(O.set(q.x, q.z, -q.y), Q, G.set(g, g, g)));
      im.instanceColor.setXYZ(n, ...q.c);
      n++;
    }
    los = Math.min(los, 5);
    S.da = im.count = n;
    im.visible = n > 0;
    if (!n) return;
    im.instanceMatrix.needsUpdate = true;
    im.instanceColor.needsUpdate = true;
  }
  if (S.an) {
    LAUBJAHR.folge(d => {
      S.von = staerke(d);
      if (!S.von && im) im.visible = false;
      return false;
    });
    KERN.tick(takt, 'garden/laubfall');
  }
  return { S, staerke, L };
})();
window.LAUBFALL = LAUBFALL;
