// ===================== natur-aussen: what hangs on a house outside (GGWAND) =====================
// Falko, 23.12.2026: „auch Beleuchtung, ob jetzt an den Gebäuden, … auf den Wiesen“. A lamp, a wreath: something with its back to a wall. Outside a house it
// takes hold of the wall under the pointer – of the houses of today and of the planned ones, at the height one points to –, its front looking away from it.
//   GGWAND.unter(rc, d)   rc a THREE.Raycaster, d a thing with wand and hoch → [x, y, z of its foot] in site metres with .wand = { az, z, tief }, or null
//   GGWAND.haengt(d)      does this thing belong on a wall outside
// It hangs on bare wall: pointed at a window, a shutter, a door – open or shut –, at a chair before the wall, a lamp goes to the nearest free place of that
// wall, a flower box below the window; what hangs there already is in the way too. Only a wreath (tuer) hangs on a shut door, and goes with it when that opens.
//   in the data: haft [half width, from, to] – what of it touches the wall, metres over its foot (else its whole back) –, unter: rather below than beside
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { bldRects, BUILD, DOORS, inRect, rectCorners } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBHUELLE } from '../gbau/gb_huelle.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GGDATEN } from './gg_dinge_daten.js';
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
    // (the tin garage of today is a group of its own, garden/garage.js – natur-haus2: on the slab or where a draft put it)
    const heute = (window.PHASE | 0) < 1 && window.GARAGE ? window.GARAGE.alt : null;
    for (const B of Object.values(BUILD)) {
      const root = B && (B.key === 'garage' && heute ? heute : B.root);
      if (root && !B.weg && da(root) && bldRects(B).some(nah)) L.push(root);
    }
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
  // the outer walls of these houses, as lines on the ground with the direction they look to: [{ a, b, n }]
  function waende(L) {
    const W = [],
      rund = F => {
        const m = [0, 1].map(i => F.reduce((v, q) => v + q[i], 0) / F.length);
        F.forEach((a, i) => {
          const b = F[(i + 1) % F.length],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
          if (((a[0] + b[0]) / 2 - m[0]) * n[0] + ((a[1] + b[1]) / 2 - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
          W.push({ a, b, n });
        });
      };
    for (const k of GBHUELLE.keys())
      if (BUILD[k] && L.includes(BUILD[k].root)) for (const w of GBHUELLE.waende(k)) W.push({ a: w.a, b: w.b, n: w.n });
    for (const l of GB3D.LIVE.values()) if (L.includes(l.group)) rund(GBREGELN.corners(l.it, GBREGELN.wallRect(l.B)));
    if (L.some(g => g.name === 'garage-alt')) rund(rectCorners(GRASS.platz()));
    return W;
  }
  const grund = (x, y) => (KERN.ground ? KERN.ground(x, y) || 0 : 0);
  // where a ray meets the outside of such a wall: [x, y, z, nx, ny, how far away, a, b: its ends], or null. weit: how far away the first thing stands that it hits (a pane, a slat of a
  // shutter, a chair before the wall, or something inside, seen through an open door)
  function zurWand(rc, L, weit) {
    const o = rc.ray.origin,
      d = rc.ray.direction,
      ox = o.x,
      oy = -o.z,
      dx = d.x,
      dy = -d.z;
    let best = null;
    for (const w of waende(L)) {
      const f = dx * w.n[0] + dy * w.n[1];
      if (f > -0.03) continue;
      const t = ((w.a[0] - ox) * w.n[0] + (w.a[1] - oy) * w.n[1]) / f;
      if (t < 0.1 || t > weit + 2.6 || t < weit - 9 || (best && t >= best[5])) continue;
      const x = ox + dx * t,
        y = oy + dy * t,
        l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1,
        u = ((x - w.a[0]) * (w.b[0] - w.a[0]) + (y - w.a[1]) * (w.b[1] - w.a[1])) / l,
        z = o.y + d.y * t - grund(x + w.n[0] * 0.5, y + w.n[1] * 0.5);
      if (u < -0.1 || u > l + 0.1 || z < -0.1 || z > 3.4) continue;
      best = [x, y, o.y + d.y * t, w.n[0], w.n[1], t, w.a, w.b];
    }
    return best;
  }
  const N = new THREE.Vector3(),
    M = new THREE.Matrix3(),
    A = new THREE.Vector3(),
    MI = new THREE.Matrix4();
  // ---- the wall round a point as it stands there (gg_dinge_wand_rein.js), kept while one points at it ----
  let KT = null; // { p, n, K, ab, uhr, nix: the things that found no room on it }
  // (panes, dirt on the boards, ivy, the shine of a lamp: seen through – behind a pane the wall is missing, and that is what counts)
  const klar = m => !m || m.transparent || m.alphaTest > 0 || m.transmission > 0 || m.polygonOffset;
  // p on the wall, n where it looks to, ab: its two ends (not known: three metres to either side)
  function karte(L, p, n, ab) {
    const jetzt = performance.now();
    if (KT && jetzt - KT.uhr < 20000) {
      const dx = p[0] - KT.p[0],
        dy = p[1] - KT.p[1];
      if (
        KT.n[0] * n[0] + KT.n[1] * n[1] > 0.999 &&
        Math.abs(dx * n[0] + dy * n[1]) < 0.2 &&
        (ab
          ? KT.ab && ab.every((q, i) => Math.hypot(q[0] - KT.ab[i][0], q[1] - KT.ab[i][1]) < 1e-3)
          : !KT.ab && Math.abs(-dx * n[1] + dy * n[0]) < 1.5)
      )
        return KT;
    }
    const b = p[2] - grund(p[0] + n[0] * 0.5, p[1] + n[1] * 0.5),
      e = [-n[1], n[0]],
      E = ab ? ab.map(q => (q[0] - p[0]) * e[0] + (q[1] - p[1]) * e[1]) : [-3, 3],
      U0 = Math.max(-9, Math.min(...E) - 0.2),
      U1 = Math.min(9, Math.max(...E) + 0.2),
      K = REIN.neu(U0, U1, -b, 3.3 - b), // (z counted from the point; b: how high over the ground it lies)
      stoffe = new Map(),
      stoff = m => {
        if (!stoffe.has(m.uuid)) stoffe.set(m.uuid, stoffe.size + 1);
        return stoffe.get(m.uuid);
      };
    const mesh = (o, art, mat, geo) => {
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      A.copy(geo.boundingSphere.center).applyMatrix4(mat);
      const r = geo.boundingSphere.radius * mat.getMaxScaleOnAxis(),
        cx = A.x - p[0],
        cy = -A.z - p[1],
        cu = cx * e[0] + cy * e[1];
      if (Math.abs(cx * n[0] + cy * n[1]) > r + 0.45 || cu < U0 - r || cu > U1 + r) return;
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
        tri = (von, bis, m) => {
          const st = stoff(m);
          for (let k = von; k + 2 < bis; k += 3) {
            const i = (ix ? ix.getX(k) : k) * 3,
              j = (ix ? ix.getX(k + 1) : k + 1) * 3,
              l = (ix ? ix.getX(k + 2) : k + 2) * 3,
              d0 = V[i + 2],
              d1 = V[j + 2],
              d2 = V[l + 2];
            if ((d0 > 0.4 && d1 > 0.4 && d2 > 0.4) || (d0 < -0.2 && d1 < -0.2 && d2 < -0.2)) continue;
            if ((V[i] < U0 && V[j] < U0 && V[l] < U0) || (V[i] > U1 && V[j] > U1 && V[l] > U1)) continue;
            REIN.male(K, [V[i], V[i + 1], d0], [V[j], V[j + 1], d1], [V[l], V[l + 1], d2], art, st);
          }
        },
        ende = ix ? ix.count : P.count,
        m0 = Array.isArray(o.material) ? o.material[0] : o.material;
      if (G) {
        for (const g of G)
          if (!klar(o.material[g.materialIndex]))
            tri(g.start, Math.min(ende, g.start + g.count), o.material[g.materialIndex]);
      } else if (!klar(m0)) tri(0, ende, m0);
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
    // a door is in the way shut and open: its leaf where it stands when it is shut
    for (const D of Object.values(DOORS)) {
      if (!D.group || !D.pos || !da(D.group) || Math.hypot(D.pos[0] - p[0], D.pos[1] - p[1]) > 10) continue;
      if (D.kind === 'hinge' && D.a && D.w) {
        const [q0, q1] = [0, D.w].map(t => {
          const x = D.hx + D.a[0] * t - p[0],
            y = D.hy + D.a[1] * t - p[1];
          return [x * e[0] + y * e[1], x * n[0] + y * n[1]];
        });
        if (Math.abs(q0[1]) < 0.4 && Math.abs(q1[1]) < 0.4)
          feld(K, q0[0], q1[0], D.z - p[2], (D.z1 || D.z + 2) - p[2], 2);
      } else geh(D.group, 2);
    }
    // … and what hangs there already
    for (const l of GB3D.LIVE.values()) {
      const I = l.B.innen,
        q = I && I.haengt && I.liste && I.liste[0],
        d = q && GGDATEN.byId.get(q.d);
      if (!d || !l.group.visible) continue;
      const c = GB3D.toSite(l.r, q.x || 0, q.y || 0),
        x = c[0] - p[0],
        y = c[1] - p[1],
        z = l.gz + (I.raum ? I.raum.zf : 0) + (q.z || 0) - p[2],
        f = d.haft || [d.mass[0] / 2, 0, d.mass[1]],
        u = x * e[0] + y * e[1],
        h = Math.max(f[0], d.mass[0] / 2 - 0.02);
      if (Math.abs(x * n[0] + y * n[1]) < 0.6 && u > U0 - 1 && u < U1 + 1) feld(K, u - h, u + h, z + f[1], z + f[2], 3);
    }
    KT = { p, n, K, ab, uhr: jetzt, nix: new Set() };
    return KT;
  }
  // a rectangle that is taken, from u0 to u1, z0 to z1
  function feld(K, u0, u1, z0, z1, art) {
    const [a, b] = [Math.min(u0, u1), Math.max(u0, u1)],
      t = 0.45;
    REIN.male(K, [a, z0, t], [b, z0, t], [b, z1, t], art);
    REIN.male(K, [a, z0, t], [b, z1, t], [a, z1, t], art);
  }
  for (const e of ['gbau:geaendert', 'phase', 'gbau:entwurf']) KERN.on(e, () => (KT = null));
  function unter(rc, d) {
    const L = haeuser(rc);
    if (!L.length) return null;
    const H = [],
      weit = rc.far,
      genau = !(d.mass[0] > 0); // (the hook of a string of lights: only what is there, where it is – gg_dinge_kette.js)
    rc.far = 26;
    for (const g of L)
      g.traverse(o => {
        if (o.isMesh && o.geometry && da(o) && !o.userData.schein && o.name !== 'gg-schein')
          rc.intersectObject(o, false, H);
      });
    rc.far = weit;
    H.sort((a, b) => a.distance - b.distance);
    const h = H.find(q => q.face);
    let steil = false;
    if (h) {
      N.copy(h.face.normal).applyNormalMatrix(M.getNormalMatrix(h.object.matrixWorld)).normalize();
      steil = Math.abs(N.y) <= 0.35;
      if (N.dot(rc.ray.direction) > 0) N.negate();
    }
    const tuer = !!d.tuer && !!h && steil && !!h.object.userData.door, // a wreath stays on the door it is held to
      w = genau || tuer ? null : zurWand(rc, L, h ? h.distance : 12);
    let x, y, hz, nx, ny;
    if (w) [x, y, hz, nx, ny] = w;
    else {
      // the first thing hit must be a wall (upright), seen from outside
      if (!steil) return null;
      const n = Math.hypot(N.x, N.z) || 1;
      nx = N.x / n;
      ny = -N.z / n;
      x = h.point.x;
      y = -h.point.z;
      hz = h.point.y;
      if (!genau && !tuer && innen(x, y)) return null;
    }
    const boden = grund(x + nx * 0.5, y + ny * 0.5),
      hoch = d.mass[1],
      tief = d.mass[2] / 2 + 0.004;
    let z = Math.max(boden + 0.15, hz - hoch * 0.55);
    if (!genau && !tuer) {
      // bare wall there? else the nearest place of this wall that is
      const Q = karte(L, [x, y, hz], [nx, ny], w && [w[6], w[7]]);
      if (Q.nix.has(d.id)) return null;
      const r = d.haft || [d.mass[0] / 2, 0, hoch],
        ex = -Q.n[1],
        ey = Q.n[0],
        u = (x - Q.p[0]) * ex + (y - Q.p[1]) * ey,
        q = REIN.platz(Q.K, u, z - Q.p[2], r, { unter: d.unter });
      if (!q) {
        Q.nix.add(d.id);
        return null;
      }
      z += q[1];
      x = Q.p[0] + ex * (u + q[0]) + Q.n[0] * q[2];
      y = Q.p[1] + ey * (u + q[0]) + Q.n[1] * q[2];
    }
    const p = [x + nx * tief, y + ny * tief, z];
    p.wand = {
      az: ((((Math.atan2(nx, ny) * 180) / Math.PI + 90) % 360) + 360) % 360,
      z: z - grund(p[0], p[1]),
    };
    return p;
  }
  // inside a house of today: no wall to hang something on outside
  const innen = (x, y) =>
    GBHUELLE.keys().some(k => {
      const w = BUILD[k] && !BUILD[k].weg && da(BUILD[k].root) ? GBHUELLE.wandBei(k, x, y) : null;
      return !!w && w.ab < -0.35 && w.d < 4;
    });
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
