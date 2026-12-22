// ===================== echt-bauen passung: the houses as what is built on to them needs them (GBPASSUNG) =====================
// Reads the model for gbau/gb_passung_rein.js (GBPASSREIN: the measuring and the choice, pure): the walls of the buildings of today where
// they really stand (garden/site_base.js HAUSWAENDE, handed out by the garden modules – the outline in the plan is up to 30 cm wider),
// moved with the building in a draft; the pavilion with its cantilevered upper floor; planned closed houses from their own construction.
// The grid of a wall (what juts out of the house over every 5 cm of the plan) is measured on the triangles of the finished garden once,
// when something first comes near that wall, and kept: a building moved or shown in another phase needs no second look.
//   GBPASSUNG.haeuser(items, ohne, built)  the houses something may be built on to: [{ key, name, P: outline, W: [wall …] }] – a wall:
//                                { a, b, n, art, oeff, R: its grid (measured when asked) } in the site's frame
//   GBPASSUNG.tabu(items, it, built)       what stands in the way: [{ key, name, trifft(P) }]
//   GBPASSUNG.S                            { ms, n }: the time the measuring took so far, the walls measured (tests)
import * as THREE from 'three';
import { BUILD, PHN } from '../core/geo.js';
import { HAUSWAENDE } from '../garden/site_base.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from './gb_katalog.js';
import { GBOEFFREIN } from './gb_oeffnung_rein.js';
import { GBPASSREIN as PR } from './gb_passung_rein.js';
import { GBREGELN } from './gb_regeln.js';
export const GBPASSUNG = (() => {
  const S = { ms: 0, n: 0 },
    PH = Math.max(...Object.values(PHN)), // the finished garden: what is planned leans on the houses as they will be
    TRI = new Map(), // key → the triangles of a building higher than 1.5 m, in the site's frame where it first stands
    PLAN = new WeakMap(); // a construction → its triangles, its walls' grids
  for (const [k, L] of Object.entries(HAUSWAENDE)) if (BUILD[k]) BUILD[k].oeff = L;
  // ---------------- the buildings of today ----------------
  const steht = (o, root) => {
    for (let q = o; q && q !== root; q = q.parent) {
      const { ph, phEnd } = q.userData;
      if (ph !== undefined ? !(ph <= PH && (phEnd === undefined || PH < phEnd)) : !q.visible) return false;
    }
    return true;
  };
  function dreiecke(key) {
    if (TRI.has(key)) return TRI.get(key);
    const B = BUILD[key],
      root = B.root,
      out = [],
      V = new THREE.Vector3(),
      M = new THREE.Matrix4(),
      R = new THREE.Matrix4(),
      I = new THREE.Matrix4(),
      E = new Float64Array(9);
    root.updateWorldMatrix(true, true);
    R.copy(root.matrixWorld).invert();
    root.traverse(o => {
      const g = o.isMesh && o.geometry,
        p = g && g.attributes.position;
      if (!p || !steht(o, root)) return;
      const ix = g.index,
        n = ix ? ix.count : p.count;
      for (let k = 0, K = o.isInstancedMesh ? o.count : 1; k < K; k++) {
        M.multiplyMatrices(R, o.matrixWorld);
        if (o.isInstancedMesh) {
          o.getMatrixAt(k, I);
          M.multiply(I);
        }
        for (let i = 0; i + 2 < n; i += 3) {
          let hoch = false;
          for (let c = 0; c < 3; c++) {
            V.fromBufferAttribute(p, ix ? ix.getX(i + c) : i + c).applyMatrix4(M);
            E[c * 3] = B.pivot[0] + V.x;
            E[c * 3 + 1] = B.pivot[1] - V.z;
            E[c * 3 + 2] = V.y;
            if (V.y > PR.MASS.ZMIN) hoch = true;
          }
          if (hoch) out.push(...E);
        }
      }
    });
    const T = Float32Array.from(out);
    if (T.length) TRI.set(key, T);
    return T;
  }
  // a wall with its grid, measured when first asked for; ruhe: the wall where the building first stands (what is kept is measured there)
  function mitGitter(W, ruhe, tri) {
    Object.defineProperty(W, 'R', {
      get() {
        if (ruhe.gitter) return ruhe.gitter;
        const t0 = performance.now(),
          T = tri();
        if (!T || !T.length) return null;
        ruhe.gitter = PR.raster(ruhe, T);
        S.n++;
        S.ms = Math.round((S.ms + performance.now() - t0) * 10) / 10;
        return ruhe.gitter;
      },
    });
    return W;
  }
  function waendeHeute(key) {
    const B = BUILD[key],
      L = HAUSWAENDE[key];
    if (!B || !L) return [];
    return L.map(w => {
      const a = B.tf(w.a[0], w.a[1]),
        b = B.tf(w.b[0], w.b[1]),
        c = B.tf(w.a[0] + w.n[0], w.a[1] + w.n[1]);
      return mitGitter({ a, b, n: [c[0] - a[0], c[1] - a[1]], art: w.art, oeff: w.oeff }, w, () => dreiecke(key));
    });
  }
  // ---------------- the pavilion: the ground floor's walls under the cantilever, its struts, the roof's edge (pavilion/house_base.js) ----------------
  const box = (x0, x1, y0, y1, z0, z1) => ({ t: 'box', a: [x0, x1, y0, y1, z0, z1] }),
    strebe = (ax, a0, wand, aus) => ({
      t: 'prism',
      ax,
      a0,
      a1: a0 + 0.15,
      poly: [
        [wand, 2],
        [wand + aus * 0.9, 2.62],
        [wand + aus * 0.9, 2.78],
        [wand, 2.16],
      ],
    });
  const PAV = {
    parts: [
      box(0, 4, 0, 4, 0, 2.65),
      box(-0.92, 4.92, -0.92, 4.92, 2.65, 5.4),
      box(-1.42, 5.42, -1.42, 5.42, 5.39, 6),
      strebe('x', 0.2, 0, -1),
      strebe('x', 2.42, 0, -1),
      strebe('x', 0.52, 4, 1),
      strebe('x', 3.32, 4, 1),
      strebe('y', 0.25, 0, -1),
      strebe('y', 2.92, 0, -1),
      strebe('y', 0.25, 4, 1),
      strebe('y', 3.6, 4, 1),
    ],
    // the stair tower of variant A at the east side
    turm: [box(4, 6.6, 0.15, 3.85, 0, 8)],
    W: [
      { a: [4, 0], b: [0, 0], n: [0, -1] },
      { a: [0, 4], b: [4, 4], n: [0, 1] },
      { a: [0, 0], b: [0, 4], n: [-1, 0] },
      { a: [4, 4], b: [4, 0], n: [1, 0] },
    ],
    ruhe: {},
  };
  function waendePavillon() {
    const A = document.body.dataset.variant === 'A',
      k = A ? 'A' : 'B',
      T = () => PAV['T' + k] || (PAV['T' + k] = PR.dreiecke(A ? PAV.parts.concat(PAV.turm) : PAV.parts));
    return PAV.W.map((w, i) => {
      const r = (PAV.ruhe[k + i] = PAV.ruhe[k + i] || Object.assign({}, w));
      return mitGitter({ a: w.a, b: w.b, n: w.n, art: 'wand', oeff: [] }, r, T);
    });
  }
  // ---------------- planned houses ----------------
  // its four walls in its own frame (gbau/gb_bau.js haus: v front, h back, l and r), a to b along +x of what is built on
  function waendeGeplant(it, B) {
    let P = PLAN.get(B);
    if (!P) {
      const { hx, hy } = B.foot,
        li = GBOEFFREIN.liste(B.o, GBKAT.typ(it.typ)),
        // (a type without a list, a sauna: its door in the front wall)
        L = li
          ? GBOEFFREIN.masse(li, B.o)
          : B.foot.door
            ? [{ w: 'v', a0: B.foot.door[0], a1: B.foot.door[1], s: 0, h: 1.95, tuer: true }]
            : [],
        ops = (w, spiegel, h) =>
          L.filter(q => q.w === w)
            .map(q => ({
              a: spiegel ? h - q.a1 : h + q.a0,
              b: spiegel ? h - q.a0 : h + q.a1,
              s: q.tuer ? 0.25 : 0.25 + q.s,
              h: 0.25 + q.h,
              tuer: !!q.tuer,
            }))
            .sort((p, q) => p.a - q.a);
      P = {
        T: null,
        W: [
          { a: [-hx, hy], b: [hx, hy], n: [0, 1], oeff: ops('v', false, hx) },
          { a: [hx, -hy], b: [-hx, -hy], n: [0, -1], oeff: ops('h', true, hx) },
          { a: [-hx, -hy], b: [-hx, hy], n: [-1, 0], oeff: ops('l', false, hy) },
          { a: [hx, hy], b: [hx, -hy], n: [1, 0], oeff: ops('r', true, hy) },
        ],
      };
      PLAN.set(B, P);
    }
    const a = (it.az * Math.PI) / 180,
      c = Math.sin(a),
      s = Math.cos(a),
      G = ([x, y]) => [it.x + x * c - y * s, it.y + x * s + y * c],
      art = B.o.wand === 'glas' ? 'glas' : 'wand';
    return P.W.map(w =>
      mitGitter(
        { a: G(w.a), b: G(w.b), n: [w.n[0] * c - w.n[1] * s, w.n[0] * s + w.n[1] * c], art, oeff: w.oeff },
        w,
        () => P.T || (P.T = PR.dreiecke(B.parts))
      )
    );
  }
  // ---------------- all of them ----------------
  function haeuser(items, ohne, built) {
    const L = [],
      site = GPLAN.site ? GPLAN.site() : null;
    // (a building of several parts: all its walls with the first, the others only as what lies inside)
    for (const b of (site && site.buildings) || [])
      L.push({
        key: b.key,
        name: b.name,
        P: b.foot,
        W: L.some(h => h.key === b.key) ? [] : b.key === 'pavillon' ? waendePavillon() : waendeHeute(b.key),
      });
    for (const it of items || []) {
      if (it.id === ohne) continue;
      const B = built(it);
      if (B && B.facts.geschlossen)
        L.push({
          key: 'p:' + it.id,
          name: B.facts.name,
          P: GBREGELN.corners(it, GBREGELN.wallRect(B)),
          W: waendeGeplant(it, B),
        });
    }
    return L;
  }
  // an outline of four corners made wider by g on every side
  const weiter = (P, g) => {
    const u = [P[1][0] - P[0][0], P[1][1] - P[0][1]],
      v = [P[3][0] - P[0][0], P[3][1] - P[0][1]],
      a = g / (Math.hypot(...u) || 1),
      b = g / (Math.hypot(...v) || 1);
    return P.map((p, i) => {
      const s = i === 1 || i === 2 ? a : -a,
        t = i > 1 ? b : -b;
      return [p[0] + u[0] * s + v[0] * t, p[1] + u[1] * s + v[1] * t];
    });
  };
  // what stands in the way of a thing built on: the other buildings of today (their outline, 20 cm more for the roof), and closed houses
  // planned before it – what is planned later makes room itself
  function tabu(items, it, built) {
    const L = [],
      site = GPLAN.site ? GPLAN.site() : null;
    for (const b of (site && site.buildings) || [])
      L.push({ key: b.key, name: b.name, trifft: P => PR.trifft(P, weiter(b.foot, 0.2)) });
    for (const q of items || []) {
      if (!it || q.id === it.id || (it.id && q.id > it.id)) continue;
      const B = built(q);
      if (!B || !B.facts.geschlossen) continue;
      const P0 = GBREGELN.corners(q, B.foot.roof || GBREGELN.wallRect(B));
      L.push({ key: 'p:' + q.id, name: B.facts.name, trifft: P => PR.trifft(P, P0) });
    }
    return L;
  }
  return { haeuser, tabu, dreiecke, S };
})();
window.GBPASSUNG = GBPASSUNG;
