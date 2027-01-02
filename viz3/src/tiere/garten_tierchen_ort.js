// ===================== natur-tierchen 5: where a small animal stands – floors, the height of the grass, real surfaces, trunks (GTORT) =====================
// A robin on the back of the bench, a tit on the ridge, a lizard on the wall's top stone, a squirrel on the bark: each touches what is really
// drawn there. A ray straight down onto the thing's own meshes says where its top is; a trunk is cut into slices once, so that whoever climbs
// it follows its lean and its girth. The grass comes from the vegetation's own map and year (bewuchs/), with what was mown.
// On a phone the rays have a share of the time and no more (darf): a bird that looked for a seat cast thirty-six in one picture, a frog that looked for the edge of its pond a hundred and more, each
// through all corners of a thing, some of them fetched back from the graphics card – and the walk stood still for a tenth of a second and longer. Whoever gets no ray now finds nothing now; the
// search for a seat goes on where it stopped.
//   GTORT.boden(x, y)            the ground, or a low floor on it (terrace, slab, deck: at most 45 cm)
//   GTORT.gras(x, y, doy)        how high the grass stands there (m); 0 on paving, paths, earth
//   GTORT.oben(root, x, y)       { z, n: [x, y, z] } the topmost solid surface of a group at (x, y), or null
//   GTORT.warte(q)               a place to sit on a thing { root, x, y, s, c, hx, hy, dach? }: { x, y, z } or null (looked for once, kept)
//   GTORT.stamm(t)               the slices of a tree of today ({ i: its index, x, y, h }), or null
//   GTORT.amStamm(t, ang, h)     { x, y, nx, ny, lx, ly }: the bark in the direction ang (from east, counter-clockwise) at the height h, lx, ly the lean
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { GERAET } from '../boot/geraet.js';
import { surfaces } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { GRASS } from '../garden/grass.js';
import { BAUMREG } from '../garden/trees.js';
import { MOTION } from '../render/render.js';
import { BWKARTE } from '../bewuchs/bw_karte.js';
import { BWPHAENO } from '../bewuchs/bw_phaeno.js';
export const GTORT = (() => {
  const S = { strahlen: 0, staemme: 0, warten: 0 }; // warten: rays that were not allowed
  const TAU = Math.PI * 2;
  function boden(x, y) {
    let g = KERN.ground(x, y);
    if (!Number.isFinite(g)) g = 0;
    let z = g;
    for (const [s] of surfaces(x, y)) if (s > z && s < g + 0.45) z = s;
    return z;
  }
  function gras(x, y, doy) {
    const c = BWKARTE.codeAt(x, y) & 31,
      k = BWPHAENO.K[c];
    if (!c || !k) return 0;
    let h = BWPHAENO.heightAt(k, doy);
    // the garden's own lawn stands as high as it was last mown (garden/grass.js)
    const M = GRASS.MOW;
    if (c === 18 && M) {
      const cx = Math.floor((x - M.x0) / M.c),
        cy = Math.floor((y - M.y0) / M.c),
        tc = cx < 0 || cy < 0 || cx >= M.nx || cy >= M.ny ? NaN : M.grid[cy * M.nx + cx];
      if (tc >= 0) h *= Math.min(1, M.keep.lawn + ((1 - M.keep.lawn) * Math.max(0, CLOCK.t - tc)) / M.grow);
    }
    return Number.isFinite(h) ? h : 0;
  }
  // a phone: a tenth of the time while the view moves, half of it while it stands still; what is not used adds up, to a few milliseconds
  let rest = 3,
    restT = 0;
  function darf() {
    if (!GERAET.leicht) return true;
    const t = performance.now(),
      bewegt = t - MOTION.lastMove < 250;
    rest = Math.min(bewegt ? 3 : 12, rest + (t - restT) * (bewegt ? 0.1 : 0.5));
    restT = t;
    if (rest > 0) return true;
    S.warten++;
    return false;
  }
  const ray = new THREE.Raycaster(),
    _o = new THREE.Vector3(),
    _d = new THREE.Vector3(0, -1, 0),
    _n = new THREE.Vector3(),
    _m = new THREE.Matrix3();
  const fest = o => {
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    // (a pond's water is drawn as a transparent material – it counts; a soft shade on the ground does not)
    return !!m && m.visible !== false && (!m.transparent || /wasser/.test(m.name || ''));
  };
  function oben(root, x, y, von = 14) {
    if (!root || !darf()) return null;
    S.strahlen++;
    const t = performance.now();
    _o.set(x, von, -y);
    ray.set(_o, _d);
    ray.near = 0;
    ray.far = von + 3;
    let T = null;
    try {
      T = ray.intersectObject(root, true);
    } catch (e) {
      return null; // (a mesh whose geometry is not there yet)
    } finally {
      rest -= performance.now() - t;
    }
    for (const h of T) {
      if (!h.object.isMesh || !h.face || !fest(h.object)) continue;
      _n.copy(h.face.normal).applyMatrix3(_m.getNormalMatrix(h.object.matrixWorld)).normalize();
      const m = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material;
      return { z: h.point.y, n: [_n.x, -_n.z, Math.abs(_n.y)], nass: /wasser/.test(m.name || '') };
    }
    return null;
  }
  const welt = (q, lx, ly) => [q.x + lx * q.s - ly * q.c, q.y + lx * q.c + ly * q.s];
  // open water of a pond: no lily pad and no stone over it, a hand's breadth all round (the newt is seen from above). A few rays each time it is
  // asked, what was found is kept
  function offen(q, n = 2) {
    if (!q.root) return [];
    const L = q.offen || (q.offen = []);
    for (let k = 0; k < n && L.length < 14 && darf() && (q.gesucht = (q.gesucht || 0) + 1) < 60; k++) {
      const w = Math.random() * 6.2832,
        r = 0.35 + 0.5 * Math.sqrt(Math.random()),
        p = welt(q, Math.cos(w) * q.hx * r, Math.sin(w) * q.hy * r),
        h = oben(q.root, p[0], p[1]);
      if (!h || !h.nass) continue;
      if (
        [
          [0.09, 0],
          [-0.09, 0],
          [0, 0.09],
          [0, -0.09],
        ].every(d => {
          const e = oben(q.root, p[0] + d[0], p[1] + d[1]);
          return e && e.nass;
        })
      )
        L.push({ x: p[0], y: p[1], z: h.z });
    }
    return L;
  }
  function warte(q) {
    if (!q.root) return null;
    if (!q.warten) q.warten = [];
    if (q.warten.length < 4 && (q.versuche || 0) < 11) {
      // of a few places the highest one: the ridge, the back of the bench, the top stone
      const n = q.dach ? 9 : 6,
        such = q.such || (q.such = { k: 0, b: null });
      for (; such.k < n && darf(); such.k++) {
        const lx = (Math.random() * 2 - 1) * q.hx * 0.92,
          ly = q.dach ? ((such.k / 8) * 2 - 1) * q.hy * 0.9 : (Math.random() * 2 - 1) * q.hy * 0.92,
          p = welt(q, lx, ly),
          h = oben(q.root, p[0], p[1]);
        if (h && h.n[2] > (q.dach ? 0.45 : 0.6) && h.z > 0.22 && (!such.b || h.z > such.b.z))
          such.b = { x: p[0], y: p[1], z: h.z };
      }
      if (such.k >= n) {
        q.versuche = (q.versuche || 0) + 1;
        q.such = null;
        if (such.b) q.warten.push(such.b);
      }
    }
    return q.warten.length ? q.warten[Math.floor(Math.random() * q.warten.length)] : null;
  }
  // ---------- trunks ----------
  const H0 = 0.12,
    DH = 0.22,
    NB = 12;
  const LAUB = /leaves|leaf|twig|branch|crown|laub/i;
  function stamm(t) {
    if (t.prof !== undefined) return t.prof;
    t.prof = null;
    const R = BAUMREG.get(t.i),
      L = R
        ? R.inst.filter(
            ([m]) =>
              m &&
              m.geometry &&
              m.material &&
              !(m.material.alphaTest > 0) &&
              !m.material.transparent &&
              !LAUB.test((m.name || '') + (m.material.name || ''))
          )
        : [];
    if (!L.length) return null;
    const oben2 = Math.min(6.6, t.h * 0.64),
      n = Math.max(2, Math.floor((oben2 - H0) / DH) + 1),
      P = Array.from({ length: n }, () => []),
      M = new THREE.Matrix4(),
      v = new THREE.Vector3();
    for (const [m, i] of L) {
      m.getMatrixAt(i, M);
      M.premultiply(m.matrixWorld);
      const p = m.geometry.attributes.position,
        ix = m.geometry.index,
        W = new Float32Array(p.count * 3);
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(M);
        W[k * 3] = v.x;
        W[k * 3 + 1] = -v.z;
        W[k * 3 + 2] = v.y;
      }
      const cnt = ix ? ix.count : p.count,
        at = k => (ix ? ix.getX(k) : k) * 3;
      for (let k = 0; k + 2 < cnt; k += 3) {
        const T = [at(k), at(k + 1), at(k + 2)],
          z0 = W[T[0] + 2],
          z1 = W[T[1] + 2],
          z2 = W[T[2] + 2],
          lo = Math.min(z0, z1, z2),
          hi = Math.max(z0, z1, z2);
        if (hi < H0 || lo > oben2) continue;
        for (let s = Math.max(0, Math.ceil((lo - H0) / DH)); s < n && H0 + s * DH <= hi; s++) {
          const h = H0 + s * DH;
          for (let e = 0; e < 3; e++) {
            const a = T[e],
              b = T[(e + 1) % 3],
              za = W[a + 2],
              zb = W[b + 2];
            if (za > h === zb > h) continue;
            const f = (h - za) / (zb - za);
            P[s].push(W[a] + (W[b] - W[a]) * f, W[a + 1] + (W[b + 1] - W[a + 1]) * f);
          }
        }
      }
    }
    // up the trunk: at a fork it follows the limb that is nearest to where it was
    const Q = [];
    let cx = t.x,
      cy = t.y,
      lim = 0.75;
    for (const A of P) {
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9,
        c = 0;
      for (let k = 0; k < A.length; k += 2) {
        if (Math.hypot(A[k] - cx, A[k + 1] - cy) > lim) continue;
        x0 = Math.min(x0, A[k]);
        x1 = Math.max(x1, A[k]);
        y0 = Math.min(y0, A[k + 1]);
        y1 = Math.max(y1, A[k + 1]);
        c++;
      }
      if (c < 5) break;
      const mx = (x0 + x1) / 2,
        my = (y0 + y1) / 2,
        r = new Array(NB).fill(0);
      let rm = 0;
      for (let k = 0; k < A.length; k += 2) {
        const dx = A[k] - mx,
          dy = A[k + 1] - my,
          d = Math.hypot(dx, dy);
        if (Math.hypot(A[k] - cx, A[k + 1] - cy) > lim) continue;
        const b = Math.floor(((Math.atan2(dy, dx) + TAU) % TAU) / (TAU / NB)) % NB;
        r[b] = Math.max(r[b], d);
        rm = Math.max(rm, d);
      }
      for (let b = 0; b < NB; b++) if (!r[b]) r[b] = Math.max(r[(b + 1) % NB], r[(b + NB - 1) % NB]) || rm * 0.8;
      Q.push({ x: mx, y: my, r });
      cx = mx;
      cy = my;
      lim = Math.max(0.08, rm * 1.45 + 0.03);
    }
    if (Q.length < 4) return null;
    S.staemme++;
    t.prof = { Q, bis: H0 + (Q.length - 1) * DH };
    return t.prof;
  }
  const rad = (q, a) => {
    const u = ((((a % TAU) + TAU) % TAU) / TAU) * NB - 0.5,
      i = Math.floor(u),
      f = u - i;
    return q.r[(i + NB) % NB] * (1 - f) + q.r[(i + 1 + NB) % NB] * f;
  };
  function amStamm(t, ang, h) {
    const nx = Math.cos(ang),
      ny = Math.sin(ang),
      p = stamm(t);
    if (!p) return { x: t.x + nx * t.st, y: t.y + ny * t.st, nx, ny, lx: 0, ly: 0, bis: 3 };
    const u = Math.max(0, Math.min(p.Q.length - 1.001, (h - H0) / DH)),
      i = Math.floor(u),
      f = u - i,
      a = p.Q[i],
      b = p.Q[i + 1],
      r = rad(a, ang) * (1 - f) + rad(b, ang) * f;
    return {
      x: a.x + (b.x - a.x) * f + nx * r,
      y: a.y + (b.y - a.y) * f + ny * r,
      nx,
      ny,
      lx: (b.x - a.x) / DH + (nx * (rad(b, ang) - rad(a, ang))) / DH,
      ly: (b.y - a.y) / DH + (ny * (rad(b, ang) - rad(a, ang))) / DH,
      bis: p.bis,
    };
  }
  Object.assign(S, { boden, gras, oben, offen, warte, stamm, amStamm, welt });
  return S;
})();
window.GTORT = GTORT;
