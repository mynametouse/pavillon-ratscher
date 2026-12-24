// ===================== natur-korb 4: what one looks at to put something down on (GGABLAGE) =====================
// Gathers the faces that are drawn within an arm's reach of the walker – tables, benches, worktops, steps, a terrace, today's or planned, built in or set there – in
// small bites between two pictures, and asks gg_ablage_rein.js for the free place nearest to the look. The ground and the floors come from the walk itself
// (game/walkable.js floorAt). Nothing is gathered unless someone carries something and stands or walks slowly.
//   GGABLAGE.ziel(form, o)   where it would stand now: { x, y, z, az, art: 'boden' | 'platte', d } or null; o.jetzt: gather at once (a key was pressed),
//                            o.tief: look down instead of straight ahead        .unter(x, y, z)   what carries at (x, y) at or below z (m) – and is it the ground
//   GGABLAGE.takt(ms)        one bite of gathering                              .S  counted for the tests
import * as THREE from 'three';
import { cam, scene } from '../core/head.js';
import { floorAt, P } from '../game/walkable.js';
import { CAM3 } from '../game/player.js';
import { STREAM } from '../garden/stream_geo.js';
import { GGABLAGEREIN as R } from './gg_ablage_rein.js';
export const GGABLAGE = (() => {
  const { min, max, hypot, sin, cos, PI, abs } = Math;
  const WEIT = 2.7, // m round the walker
    HOCH = 1.75,
    S = { n: 0, ms: 0, sammeln: 0, netze: 0, lang: 0 };
  let T = new Float32Array(9 * 6000),
    n = 0, // numbers in use
    um = null; // { x, y, z, t } where they were gathered round
  let N2 = null, // the gathering under way
    n2 = 0;
  const _m = new THREE.Matrix4(),
    _i = new THREE.Matrix4(),
    _v = new THREE.Vector3(),
    _s = new THREE.Sphere(),
    _b = new THREE.Box3(),
    _b2 = new THREE.Box3();
  // what one can set something on: opaque, no leaves, no water, no figure
  function taugt(o) {
    if (
      !o.isMesh ||
      o.isSkinnedMesh ||
      o.userData.keineAblage ||
      (o.name && o.name.startsWith('ernte:') && !o.userData.ablage)
    )
      return false;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    return (
      !!m &&
      m.visible !== false &&
      !(m.transparent && m.opacity < 0.95) &&
      !(m.alphaTest > 0) &&
      m.depthWrite !== false &&
      !m.isShaderMaterial
    );
  }
  function liste(x, y, z) {
    const L = [],
      mx = x,
      my = z + 0.6,
      mz = -y;
    scene.traverseVisible(o => {
      if (!taugt(o)) return;
      const g = o.geometry,
        p = g && g.attributes && g.attributes.position;
      if (!p) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (o.isInstancedMesh) {
        if (o.count > 4000) return;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, _m);
          _m.premultiply(o.matrixWorld);
          _s.copy(g.boundingSphere).applyMatrix4(_m);
          if (_s.center.distanceTo(_v.set(mx, my, mz)) < _s.radius + WEIT) L.push([g, _m.clone()]);
        }
        return;
      }
      _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      // (the land itself: its faces are the walk's ground)
      if (_s.radius > 90 || _s.center.distanceTo(_v.set(mx, my, mz)) > _s.radius + WEIT) return;
      L.push([g, o.matrixWorld.clone()]);
    });
    return L;
  }
  function* sammle(x, y, z) {
    const L = liste(x, y, z);
    yield;
    // (one array for the next lot: what is asked for meanwhile is still the last one)
    if (!N2 || N2.length < T.length) N2 = new Float32Array(T.length);
    n2 = 0;
    _b2.min.set(x - WEIT, z - 0.6, -y - WEIT);
    _b2.max.set(x + WEIT, z + HOCH, -y + WEIT);
    const kasten = _b2.clone();
    let arbeit = 0;
    for (const [g, M] of L) {
      const p = g.attributes.position,
        ix = g.index ? g.index.array : null,
        a = p.isInterleavedBufferAttribute || p.normalized || !(p.array instanceof Float32Array) ? null : p.array,
        q = p.itemSize || 3,
        von = g.drawRange.start || 0,
        bis = min(von + (g.drawRange.count === Infinity ? 1e9 : g.drawRange.count), ix ? ix.length : p.count),
        e = M.elements;
      // the box in the net's own frame: most faces are out at one look
      _b.copy(kasten).applyMatrix4(_i.copy(M).invert());
      const { min: lo, max: hi } = _b;
      S.netze++;
      for (let k = von; k + 2 < bis; k += 3) {
        if (++arbeit > 9000) {
          arbeit = 0;
          yield;
        }
        const i0 = ix ? ix[k] : k,
          i1 = ix ? ix[k + 1] : k + 1,
          i2 = ix ? ix[k + 2] : k + 2;
        let ax, ay, az, bx, by, bz, cx, cy, cz;
        if (a) {
          ax = a[i0 * q];
          bx = a[i1 * q];
          cx = a[i2 * q];
          if ((ax < lo.x && bx < lo.x && cx < lo.x) || (ax > hi.x && bx > hi.x && cx > hi.x)) continue;
          az = a[i0 * q + 2];
          bz = a[i1 * q + 2];
          cz = a[i2 * q + 2];
          if ((az < lo.z && bz < lo.z && cz < lo.z) || (az > hi.z && bz > hi.z && cz > hi.z)) continue;
          ay = a[i0 * q + 1];
          by = a[i1 * q + 1];
          cy = a[i2 * q + 1];
        } else {
          ax = p.getX(i0);
          bx = p.getX(i1);
          cx = p.getX(i2);
          if ((ax < lo.x && bx < lo.x && cx < lo.x) || (ax > hi.x && bx > hi.x && cx > hi.x)) continue;
          az = p.getZ(i0);
          bz = p.getZ(i1);
          cz = p.getZ(i2);
          ay = p.getY(i0);
          by = p.getY(i1);
          cy = p.getY(i2);
        }
        if ((ay < lo.y && by < lo.y && cy < lo.y) || (ay > hi.y && by > hi.y && cy > hi.y)) continue;
        if (n2 + 9 > N2.length) {
          if (N2.length > 9 * 160000) break;
          const m = new Float32Array(N2.length * 2);
          m.set(N2);
          N2 = m;
        }
        // three's frame → the site's: x = X, y = −Z, z = Y
        const w = (X, Y, Z) => {
          N2[n2++] = e[0] * X + e[4] * Y + e[8] * Z + e[12];
          N2[n2++] = -(e[2] * X + e[6] * Y + e[10] * Z + e[14]);
          N2[n2++] = e[1] * X + e[5] * Y + e[9] * Z + e[13];
        };
        w(ax, ay, az);
        w(bx, by, bz);
        w(cx, cy, cz);
      }
    }
    [T, N2] = [N2, T];
    n = n2;
    um = { x, y, z, t: performance.now() };
    S.n = n / 9;
    S.sammeln++;
  }
  let lauf = null,
    lauf0 = null;
  const frisch = (x, y, z, alt = 6000, weg = 0.75) =>
    !!um && hypot(um.x - x, um.y - y) < weg && abs(um.z - z) < 0.3 && performance.now() - um.t < alt;
  function takt(ms = 1.6) {
    if (!lauf) {
      if (frisch(P.x, P.y, P.feet)) return true;
      lauf = sammle(P.x, P.y, P.feet);
      lauf0 = [P.x, P.y];
    } else if (hypot(P.x - lauf0[0], P.y - lauf0[1]) > 1.4) {
      lauf = null; // gone on meanwhile
      return false;
    }
    const t0 = performance.now();
    let q;
    do q = lauf.next();
    while (!q.done && performance.now() - t0 < ms);
    S.lang = max(S.lang, +(performance.now() - t0).toFixed(1));
    if (q.done) lauf = null;
    return q.done;
  }
  function ganz() {
    const t0 = performance.now();
    lauf = null;
    const L = sammle(P.x, P.y, P.feet);
    while (!L.next().done);
    S.ms = +(performance.now() - t0).toFixed(1);
  }
  const vergiss = () => (um = null);
  // the ground one walks on, and whether something may stand there (not in the brook)
  const boden = (x, y) => floorAt(x, y, P.feet + 0.3);
  const nass = (x, y) => floorAt(x, y, P.feet + 0.3) < P.feet - 0.35 || STREAM.zAt(x, y) < -0.12;
  // from the eyes along the look; behind the figure the camera is not where the eyes are
  function blick(tief) {
    const a = (P.yaw * PI) / 180,
      hoch = CAM3.on ? min(P.pitch - 12, -30) : P.pitch,
      b = ((tief ? tief : max(-88, hoch)) * PI) / 180,
      o = CAM3.on || tief ? [P.x, P.y, P.feet + (P.eyeH || 1.62)] : [cam.position.x, -cam.position.z, cam.position.y];
    return { o, d: [sin(a) * cos(b), cos(a) * cos(b), sin(b)] };
  }
  // the first ground a look meets
  function amBoden(o, d, weit) {
    if (d[2] > -0.05) return null;
    for (let t = 0.3; t < weit; t += 0.06) {
      const x = o[0] + d[0] * t,
        y = o[1] + d[1] * t,
        z = boden(x, y);
      if (o[2] + d[2] * t <= z) return { t, x, y, z, nz: 1 };
    }
    return null;
  }
  // f: { a, b, A, B, za, h } – see the head of gg_ablage_rein.js; reich: how far one gets with the arm on a top, on the ground
  function ziel(f, o = {}) {
    if (o.jetzt && !frisch(P.x, P.y, P.feet, 2500, 0.5)) ganz();
    if (!um || hypot(um.x - P.x, um.y - P.y) > 1.1) return null;
    const { o: O, d } = blick(o.tief),
      reich = o.reich || 1.3;
    const g = amBoden(O, d, 4.2);
    let h = R.strahl(T, n, O, d, g ? g.t - 0.015 : 3.2);
    const az = (P.yaw * PI) / 180;
    // its long side across the look: a turn about the vertical in the site's frame, from east to north
    const quer = -az;
    const nah = (r, x, y) => hypot(x - P.x, y - P.y) <= r;
    if (h) {
      let z = h.z,
        x = h.x,
        y = h.y;
      if (hypot(x - P.x, y - P.y) > reich + 0.55) return null;
      if (abs(h.nz) < 0.92) {
        // the edge, the front below it, or something that stands there: the top a hand's breadth on
        let best = null;
        for (const w of [0.06, 0.14, 0.24, 0.34]) {
          const q = R.strahl(T, n, [h.x + d[0] * w, h.y + d[1] * w, h.z + 0.55], [0, 0, -1], 1.1);
          if (q && abs(q.nz) > 0.92 && q.z > P.feet + 0.12 && q.z < P.feet + 1.35 && (!best || q.z < best.z - 0.02))
            best = q;
        }
        if (!best) return null;
        ({ x, y, z } = best);
      }
      if (z > P.feet + 1.32 || z < P.feet - 0.3) return null;
      // on the floor of a house, a step, the terrace: that is the ground, too
      const auf = abs(z - boden(x, y)) < 0.03;
      const F = R.feld(T, n, x, y, z, 0.62, auf ? boden : null, f.h + 0.02),
        p = R.platz(F, f, x, y, quer, {
          weit: 0.42,
          ok: (a, b) => nah(auf ? 1.55 : reich, a, b) && hypot(a - P.x, b - P.y) > (auf ? 0.42 : 0.2),
        });
      if (p) return Object.assign(p, { z, art: auf ? 'boden' : 'platte', blick: h.t });
      return null;
    }
    if (!g) return null;
    let { x, y } = g;
    // farther than the arm: before one's feet
    const D = hypot(x - P.x, y - P.y);
    if (D > 1.5) {
      if (!o.jetzt && !o.nah) return null;
      x = P.x + ((x - P.x) / D) * 0.85;
      y = P.y + ((y - P.y) / D) * 0.85;
    } else if (D < 0.5) {
      x = P.x + d[0] * (0.6 / (hypot(d[0], d[1]) || 1));
      y = P.y + d[1] * (0.6 / (hypot(d[0], d[1]) || 1));
    }
    const z = boden(x, y);
    if (abs(z - P.feet) > 0.5 || nass(x, y)) return null;
    const F = R.feld(T, n, x, y, z, 0.62, boden, f.h + 0.02),
      p = R.platz(F, f, x, y, quer, {
        weit: 0.45,
        eben: 0.05,
        ok: (a, b) => nah(1.6, a, b) && hypot(a - P.x, b - P.y) > 0.42 && !nass(a, b),
      });
    if (!p) return null;
    return Object.assign(p, { z: boden(p.x, p.y), art: 'boden', blick: g.t });
  }
  // what carries at a place, at z or below it: for a thing whose table was taken away
  function unter(x, y, z) {
    const b = floorAt(x, y, min(z, P.feet + 1.4) + 0.05);
    let best = b;
    if (um && hypot(um.x - x, um.y - y) < WEIT - 0.3) {
      const q = R.strahl(T, n, [x, y, z + 0.07], [0, 0, -1], 2.5);
      if (q && abs(q.nz) > 0.8 && q.z > best) best = q.z;
    } else return null;
    return { z: best, boden: best === b };
  }
  return {
    S,
    ziel,
    takt,
    ganz,
    vergiss,
    unter,
    blick,
    boden,
    nass,
    get T() {
      return T.subarray(0, n);
    },
    get um() {
      return um;
    },
  };
})();
window.GGABLAGE = GGABLAGE;
