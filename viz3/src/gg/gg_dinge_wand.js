// ===================== natur-aussen: what hangs on a house outside (GGWAND) =====================
// Falko, 23.12.2026: „auch Beleuchtung, ob jetzt an den Gebäuden, … auf den Wiesen“. A lamp, a wreath: something with its back to a wall. Outside a house it
// takes hold of the wall under the pointer – of the houses of today and of the planned ones, at the height one points to –, its front looking away from it.
//   GGWAND.unter(rc, d)   rc a THREE.Raycaster, d a thing with wand and hoch → [x, y, z of its foot] in site metres with .wand = { az, z, tief }, or null
//   GGWAND.haengt(d)      does this thing belong on a wall outside
// It hangs on bare wall: pointed at a window, a shutter, a door, a lamp goes to the nearest free place beside it, a flower box below the window; where there is
// none, nowhere. Only a wreath (tuer) hangs on a shut door, and goes with it when that opens.
//   in the data: haft [half width, from, to] – what of it touches the wall, metres over its foot (else its whole back) –, unter: rather below than beside
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { bldRects, BUILD, DOORS, inRect } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBHUELLE } from '../gbau/gb_huelle.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GGWANDREIN as REIN } from './gg_dinge_wand_rein.js';
export const GGWAND = (() => {
  const haengt = d => !!(d && d.wand && d.hoch && d.neu && Array.isArray(d.passt) && d.passt.includes('draussen'));
  const da = o => {
    for (let q = o; q; q = q.parent) if (!q.visible) return false;
    return true;
  };
  // the houses a ray passes on its first 26 metres: what to look at more closely
  function haeuser(rc) {
    const o = rc.ray.origin,
      d = rc.ray.direction,
      L = [];
    const nah = r => {
      for (let t = 0.5; t < 26; t += 0.6) if (inRect(r, o.x + d.x * t, -(o.z + d.z * t), 0.5)) return true;
      return false;
    };
    for (const B of Object.values(BUILD))
      if (B && B.root && !B.weg && da(B.root) && bldRects(B).some(nah)) L.push(B.root);
    // the tin garage that stands on the slab today is none of them: a group of its own (garden/garage.js)
    const G = (window.PHASE | 0) < 1 && window.GRASS && GRASS.platz ? GRASS.platz() : null,
      A = G && nah(G) ? scene.getObjectByName('garage-alt') : null;
    if (A && da(A)) L.push(A);
    for (const l of GB3D.LIVE.values()) {
      const I = l.B.innen;
      if (!I || !I.raum || !I.raum.tuer || !l.group.visible) continue;
      const f = l.B.foot;
      if (nah({ c: [l.it.x, l.it.y], az: l.it.az, hx: f.hx, hy: f.hy })) L.push(l.group);
    }
    // … and their doors, when they are shut: each leaf is a group of its own
    if (L.length)
      for (const D of Object.values(DOORS))
        if (D.kind === 'hinge' && D.group && D.t < 0.01 && da(D.group) && nah({ c: D.pos, az: 90, hx: 0.6, hy: 0.6 }))
          L.push(D.group);
    return L;
  }
  // well behind the outer walls: seen through an open door or a missing pane, no place to hang something on outside
  function drinnen(x, y) {
    for (const k of GBHUELLE.keys()) {
      const B = BUILD[k],
        w = B && !B.weg && da(B.root) ? GBHUELLE.wandBei(k, x, y) : null;
      if (w && w.ab < -0.35 && w.d < 4) return true;
    }
    for (const l of GB3D.LIVE.values()) {
      const I = l.B.innen;
      if (!I || !I.raum || !I.raum.tuer || !l.group.visible) continue;
      const E = GBREGELN.corners(l.it, GBREGELN.wallRect(l.B)),
        m = [0, 1].map(i => E.reduce((v, q) => v + q[i], 0) / E.length);
      if (GBREGELN.inP([m[0] + (x - m[0]) * 1.25, m[1] + (y - m[1]) * 1.25], E)) return true;
    }
    return false;
  }
  const N = new THREE.Vector3(),
    M = new THREE.Matrix3(),
    A = new THREE.Vector3(),
    MI = new THREE.Matrix4();
  // ---- the wall round a point as it stands there (gg_dinge_wand_rein.js), kept while one points at it ----
  let KT = null; // { p, n, K, t0, uhr }
  // (panes, the shine of a lamp on the boards: seen through – behind a pane the wall is missing, and that is what counts)
  const klar = m => !!m && ((m.transparent && (m.opacity < 0.95 || !m.depthWrite)) || m.transmission > 0);
  function karte(L, p, n) {
    const jetzt = performance.now();
    if (KT && jetzt - KT.uhr < 20000) {
      const dx = p[0] - KT.p[0],
        dy = p[1] - KT.p[1];
      if (
        KT.n[0] * n[0] + KT.n[1] * n[1] > 0.999 &&
        Math.abs(dx * n[0] + dy * n[1]) < 0.3 &&
        Math.hypot(dx, dy) < 0.8 &&
        Math.abs(p[2] - KT.p[2]) < 1.2
      )
        return KT;
    }
    const W = 2.7,
      K = REIN.neu(-W, W, -p[3], 3.3 - p[3]), // (z counted from the point; p[3]: how high over the ground it lies)
      e = [-n[1], n[0]];
    const mesh = (o, art, mat, geo) => {
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      A.copy(geo.boundingSphere.center).applyMatrix4(mat);
      const r = geo.boundingSphere.radius * mat.getMaxScaleOnAxis(),
        cx = A.x - p[0],
        cy = -A.z - p[1];
      if (Math.abs(cx * n[0] + cy * n[1]) > r + 0.45 || Math.abs(cx * e[0] + cy * e[1]) > r + W) return;
      const P = geo.attributes.position,
        ix = geo.index,
        V = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        A.fromBufferAttribute(P, i).applyMatrix4(mat);
        const x = A.x - p[0],
          y = -A.z - p[1];
        V[i * 3] = x * e[0] + y * e[1];
        V[i * 3 + 1] = A.y - p[2];
        V[i * 3 + 2] = x * n[0] + y * n[1];
      }
      const G = geo.groups && geo.groups.length && Array.isArray(o.material) ? geo.groups : null,
        // (a furnished house has some hundred thousand triangles: what is not near the outside of this wall is passed over first)
        tri = (a, b, art1) => {
          for (let k = a; k + 2 < b; k += 3) {
            const i = (ix ? ix.getX(k) : k) * 3,
              j = (ix ? ix.getX(k + 1) : k + 1) * 3,
              l = (ix ? ix.getX(k + 2) : k + 2) * 3,
              d0 = V[i + 2],
              d1 = V[j + 2],
              d2 = V[l + 2];
            if ((d0 > 0.4 && d1 > 0.4 && d2 > 0.4) || (d0 < -0.3 && d1 < -0.3 && d2 < -0.3)) continue;
            if ((V[i] < -W && V[j] < -W && V[l] < -W) || (V[i] > W && V[j] > W && V[l] > W)) continue;
            REIN.male(K, [V[i], V[i + 1], d0], [V[j], V[j + 1], d1], [V[l], V[l + 1], d2], art1);
          }
        },
        zahl = ix ? ix.count : P.count,
        m0 = Array.isArray(o.material) ? o.material[0] : o.material;
      if (G) {
        for (const g of G) if (!klar(o.material[g.materialIndex])) tri(g.start, Math.min(zahl, g.start + g.count), art);
      } else if (!klar(m0)) tri(0, zahl, art);
    };
    const geh = (g, art) =>
      g.traverse(o => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || !da(o) || o.userData.schein) return;
        if (o.isInstancedMesh) {
          if (o.count > 400) return;
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, MI);
            mesh(o, art, MI.premultiply(o.matrixWorld), o.geometry);
          }
        } else mesh(o, art, o.matrixWorld, o.geometry);
      });
    const T = new Set(Object.values(DOORS).map(D => D.group));
    for (const g of L) if (!T.has(g)) geh(g, 0);
    for (const D of Object.values(DOORS))
      if (D.group && D.pos && da(D.group) && Math.hypot(D.pos[0] - p[0], D.pos[1] - p[1]) < 5) geh(D.group, 2);
    KT = { p, n, K, t0: REIN.ebene(K), uhr: jetzt };
    return KT;
  }
  for (const e of ['gbau:geaendert', 'phase', 'gbau:entwurf']) KERN.on(e, () => (KT = null));
  function unter(rc, d) {
    const L = haeuser(rc);
    if (!L.length) return null;
    const H = [],
      weit = rc.far;
    rc.far = 26;
    for (const g of L)
      g.traverse(o => {
        if (o.isMesh && o.geometry && da(o) && !o.userData.schein && o.name !== 'gg-schein')
          rc.intersectObject(o, false, H);
      });
    rc.far = weit;
    H.sort((a, b) => a.distance - b.distance);
    const h = H.find(q => q.face);
    if (!h) return null;
    N.copy(h.face.normal).applyNormalMatrix(M.getNormalMatrix(h.object.matrixWorld)).normalize();
    // the first thing hit must be a wall (upright), seen from outside
    if (Math.abs(N.y) > 0.35) return null;
    if (N.dot(rc.ray.direction) > 0) N.negate();
    const n = Math.hypot(N.x, N.z) || 1,
      nx = N.x / n,
      ny = -N.z / n,
      hoch = d.mass[1],
      tief = d.mass[2] / 2 + 0.004;
    let x = h.point.x,
      y = -h.point.z;
    const hz = h.point.y,
      boden = KERN.ground ? KERN.ground(x + nx * 0.5, y + ny * 0.5) || 0 : 0;
    let z = Math.max(boden + 0.15, hz - hoch * 0.55);
    // bare wall there? else the nearest place that is (a wreath stays on the door it is held to)
    if (d.mass[0] > 0 && drinnen(x, y)) return null;
    if (d.mass[0] > 0 && !(d.tuer && h.object.userData.door)) {
      const W = karte(L, [x, y, hz, hz - boden], [nx, ny]),
        r = d.haft || [d.mass[0] / 2, 0, hoch],
        ex = -W.n[1],
        ey = W.n[0],
        u = (x - W.p[0]) * ex + (y - W.p[1]) * ey,
        q = REIN.platz(W.K, u, z - W.p[2], r, { ebene: W.t0, unter: d.unter });
      if (!q) return null;
      z += q[1];
      const u1 = u + q[0],
        aus = REIN.vorn(W.K, u1, z - W.p[2], r, W.t0);
      x = W.p[0] + ex * u1 + W.n[0] * aus;
      y = W.p[1] + ey * u1 + W.n[1] * aus;
      if (z < boden + 0.1) return null;
    }
    const p = [x + nx * tief, y + ny * tief, z];
    p.wand = {
      az: ((((Math.atan2(nx, ny) * 180) / Math.PI + 90) % 360) + 360) % 360,
      z: z - (KERN.ground ? KERN.ground(p[0], p[1]) || 0 : 0),
    };
    return p;
  }
  // ---- what hangs on a door goes with it: id of the planned thing → { D: the door's record, w: how far it is open (radians), g: the thing's group } ----
  const AN = new Map();
  let neu = true;
  for (const e of ['gbau:geaendert', 'phase', 'gbau:entwurf']) KERN.on(e, () => (neu = true));
  function suche() {
    neu = false;
    for (const id of AN.keys()) if (!GB3D.LIVE.has(id)) AN.delete(id);
    for (const [id, l] of GB3D.LIVE) {
      if (l.it.typ !== 'ding' || !l.B.innen || !l.B.innen.haengt) continue;
      let gut = null;
      for (const [key, D] of Object.entries(DOORS)) {
        if (D.kind !== 'hinge' || !D.group || D.theta == null) continue;
        const dx = l.it.x - D.hx,
          dy = l.it.y - D.hy,
          u = dx * Math.cos(D.theta) + dy * Math.sin(D.theta),
          v = dy * Math.cos(D.theta) - dx * Math.sin(D.theta);
        if (u > 0.05 && u < D.w - 0.05 && Math.abs(v) < (D.thick || 0.08) / 2 + 0.16) gut = key;
      }
      const q = AN.get(id);
      if (!gut) AN.delete(id);
      else if (!q || q.key !== gut) AN.set(id, { key: gut, w: 0, g: l.group });
    }
  }
  KERN.tick(() => {
    if (neu) suche();
    for (const [id, q] of AN) {
      const l = GB3D.LIVE.get(id),
        D = DOORS[q.key];
      if (!l || !D) continue;
      const w = D.group.rotation.y - D.theta;
      if (Math.abs(w - q.w) < 1e-4 && q.g === l.group) continue;
      // (drawn on its own while it moves, as a thing one drags: gbau/gb_buendel.js)
      if (window.GBBUENDEL) window.GBBUENDEL.zieht(id);
      q.w = w;
      q.g = l.group;
      const c = Math.cos(w),
        s = Math.sin(w),
        dx = l.it.x - D.hx,
        dy = l.it.y - D.hy;
      l.group.position.x = D.hx + dx * c - dy * s;
      l.group.position.z = -(D.hy + dx * s + dy * c);
      l.group.rotation.y = (-(l.it.az - 90) * Math.PI) / 180 + w;
      l.group.updateMatrixWorld(true);
      markDirty(true);
    }
  }, 'gg/gg_dinge_wand');
  return { haengt, unter, AN };
})();
window.GGWAND = GGWAND;
