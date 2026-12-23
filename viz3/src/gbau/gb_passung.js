// ===================== echt-bauen passung: the houses as what is built on to them needs them (GBPASSUNG) =====================
// Reads the model for gbau/gb_passung_rein.js (GBPASSREIN: the measuring and the choice, pure): the walls of the buildings of today where
// they really stand (garden/site_base.js HAUSWAENDE, handed out by the garden modules – the outline in the plan is up to 30 cm wider),
// moved with the building in a draft; the pavilion with its cantilevered upper floor; planned closed houses from their own construction.
// The grid of a wall (what juts out of the house over every 5 cm of the plan) is measured on the triangles of the finished garden once,
// when something first comes near that wall, and kept: a building moved or shown in another phase needs no second look.
//   GBPASSUNG.haeuser(items, ohne, built)  the houses something may be built on to: [{ key, name, P: outline, W: [wall …] }] – a wall:
//                                { a, b, n, art, oeff, R: its grid (measured when asked) } in the site's frame
//   GBPASSUNG.tabu(items, it, built)       what stands in the way: [{ key, name, trifft(P, weg?) }] – weg: P is a path around it, not its roof
//   GBPASSUNG.vorab()                      measures all walls ahead in idle moments (gbau/gb_anbau.js: when a type is taken in hand)
//   GBPASSUNG.neu(key)                     a building of today has got another shape: its walls are measured anew
//   GBPASSUNG.S                            { ms, n }: the time the measuring took so far, the walls measured (tests)
import * as THREE from 'three';
import { BUILD, PHN } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { HAUSWAENDE } from '../garden/site_base.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBPASSREIN as PR } from './gb_passung_rein.js';
import { GBREGELN } from './gb_regeln.js';
export const GBPASSUNG = (() => {
  const PH = Math.max(...Object.values(PHN)), // the finished garden: what is planned leans on the houses as they will be
    TRI = new Map(); // key → the triangles of a building higher than 1.5 m, in the site's frame where it first stands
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
  // (modell: as the model has them; else a wall measured at the house itself is bent to its measures – echt-bauen assistent)
  function waendeHeute(key, modell) {
    const B = BUILD[key],
      L = HAUSWAENDE[key];
    if (!B || !L) return [];
    return L.map((w, i) => {
      const a = B.tf(w.a[0], w.a[1]),
        b = B.tf(w.b[0], w.b[1]),
        c = B.tf(w.a[0] + w.n[0], w.a[1] + w.n[1]),
        W = { a, b, n: [c[0] - a[0], c[1] - a[1]], art: w.art, oeff: w.oeff },
        tri = () => dreiecke(key);
      return (
        (!modell && window.GBASSIMASS && window.GBASSIMASS.wand(key + ':' + i, W, w, tri)) || PR.mitGitter(W, w, tri)
      );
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
  // lage: the drawing's walls and triangles where the pavilion really stands
  const hierW = w => {
    if (!LAGE.an) return w;
    const a = LAGE.nach(w.a[0], w.a[1]),
      n = LAGE.nach(w.a[0] + w.n[0], w.a[1] + w.n[1]);
    return { a, b: LAGE.nach(w.b[0], w.b[1]), n: [n[0] - a[0], n[1] - a[1]] };
  };
  const hierT = T => {
    if (LAGE.an)
      for (let i = 0; i + 2 < T.length; i += 3) {
        const p = LAGE.nach(T[i], T[i + 1]);
        T[i] = p[0];
        T[i + 1] = p[1];
      }
    return T;
  };
  function waendePavillon() {
    const A = window.VARIANT === 'A',
      k = A ? 'A' : 'B',
      T = () => PAV['T' + k] || (PAV['T' + k] = hierT(PR.dreiecke(A ? PAV.parts.concat(PAV.turm) : PAV.parts)));
    return PAV.W.map((w0, i) => {
      const w = hierW(w0),
        r = (PAV.ruhe[k + i] = PAV.ruhe[k + i] || Object.assign({}, w));
      return PR.mitGitter({ a: w.a, b: w.b, n: w.n, art: 'wand', oeff: [] }, r, T);
    });
  }
  // heute (23.12.2026): in phase 0 the old tin garage stands on the slab – thin sheet metal, nothing holds on it
  // (natur-haus2: or where a draft put it: its walls stand where it stands, measured where it was built)
  const BLECH = { T: null, ruhe: {} };
  function waendeBlech() {
    const T = () => BLECH.T || (BLECH.T = hierT(PR.dreiecke([box(0, 4, 0, 4, 0, 2.3)]))),
      f = window.GARAGE.GAR.alt.toW,
      o = f(0, 0);
    return PAV.W.map((w0, i) => {
      const r = (BLECH.ruhe[i] = BLECH.ruhe[i] || Object.assign({}, hierW(w0))),
        n = f(w0.n[0], w0.n[1]);
      return PR.mitGitter(
        { a: f(...w0.a), b: f(...w0.b), n: [n[0] - o[0], n[1] - o[1]], art: 'blech', oeff: [] },
        r,
        T
      );
    });
  }
  const heute = () => !!window.GARAGE && (window.PHASE | 0) < PHN.garage;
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
        W: L.some(h => h.key === b.key)
          ? []
          : b.key === 'pavillon'
            ? waendePavillon()
            : b.key === 'garage' && heute()
              ? waendeBlech()
              : waendeHeute(b.key),
      });
    for (const it of items || []) {
      if (it.id === ohne) continue;
      const B = built(it);
      if (B && B.facts.geschlossen)
        L.push({
          key: 'p:' + it.id,
          name: B.facts.name,
          P: GBREGELN.corners(it, GBREGELN.wallRect(B)),
          W: PR.geplant(it, B),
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
  // what stands in the way of a thing built on: the other buildings of today (their outline, 20 cm more for the roof), and what was planned
  // before it – closed houses, canopies, verandas; what is planned later makes room itself
  function tabu(items, it, built) {
    const L = [],
      site = GPLAN.site ? GPLAN.site() : null;
    for (const b of (site && site.buildings) || []) {
      // (the pavilion's outline has its cantilever in it already)
      const P0 = b.key === 'pavillon' ? b.foot : weiter(b.foot, 0.2);
      L.push({ key: b.key, name: b.name, box: PR.kasten(P0), trifft: (P, weg) => PR.trifft(P, weg ? b.foot : P0) });
    }
    for (const q of items || []) {
      if (!it || q.id === it.id || (it.id && q.id > it.id)) continue;
      const B = built(q);
      if (!B || !(B.facts.geschlossen || B.facts.anbau)) continue;
      const P0 = GBREGELN.corners(q, B.foot.roof || GBREGELN.wallRect(B));
      L.push({ key: 'p:' + q.id, name: B.facts.name, box: PR.kasten(P0), trifft: P => PR.trifft(P, P0) });
    }
    return L;
  }
  // a building of today has got another shape (rebuilt in a draft): it is measured anew when something comes near it again
  function neu(key) {
    TRI.delete(key);
    for (const w of HAUSWAENDE[key] || []) delete w.gitter;
  }
  // measured ahead, one wall at a time while nothing else is to do – when a canopy or a room is taken from the library: the first wall it
  // comes near then holds nothing up
  let vor = false;
  function vorab() {
    if (vor) return;
    vor = true;
    const L = haeuser([], 0, null).flatMap(h => h.W),
      bald = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 60)),
      eine = () => {
        const w = L.shift();
        if (!w) return;
        if (w.R) PR.first(w.R);
        bald(eine);
      };
    bald(eine);
  }
  const modellwand = (key, i) => waendeHeute(key, true)[i]; // echt-bauen assistent
  return { haeuser, tabu, dreiecke, neu, vorab, modellwand, S: PR.S };
})();
window.GBPASSUNG = GBPASSUNG;
