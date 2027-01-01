// ===================== echt-bauen „schau“: the stage – a building plan played as a film with people (GGSCHKERN) =====================
// Everything it needs is handed in, so that it runs in the app (gg/gg_schau.js) and on the workbench page (tools/werkbank/schau.js):
//   buehne(U, W, ort) → B
//   U: { scene, geoOf(part) → geometry in the building's frame, mat(key) → material, figur(w) → the figure of person w or null (gg/gg_hand.js),
//        schlaege(art, seconds) → { takt, bei } | null, boden(x, y) → z, frei(x, y) → may material lie there, hindernis() → [[x0, x1, y0, y1, z0, z1]] in
//        site metres (what hides the view), dirty(shadow), melde(name, data),
//        kamera: { lies() → { tgt, r, az, el }, setze(k), rand() → { l, r, t, b, W, H }, fov } | null }
//   W: a WERKPLAN (docs/plans/auftraege/echt-bauen.md); ort: { x, y, az, z } the building's place in site metres
//        loch() → gg/gg_loch.js feld(material) for holes with depth, auge() → where the camera is [x, y, z] | null
//   B.zu(i) · B.vor() · B.zurueck() · B.spiel(on) · B.tempo(k) · B.folge(on) · B.takt(dt) · B.ende() · B.stand() · B.bei(fn)
// All parts of the plan live in one geometry per material: a part that moves has only its own few vertices written anew – no draw call more
// than the finished building has, however many parts lie on the stacks. What moves where when: gg/gg_schau_buch.js (pure).
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GGSCHREIN as R } from './gg_schau_rein.js';
import { GGSCHBUCH as Q } from './gg_schau_buch.js';
export const GGSCHKERN = (() => {
  const RAD = Math.PI / 180;
  const GLAS = new Set(['glas', 'dach_glas']);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // ---------------------------------------------------------------- the parts in few meshes ----------------------------------------------------------------
  function puffer(U, W, folge) {
    const by = new Map(),
      TE = new Map(),
      rang = new Map(folge.map((id, i) => [id, i]));
    // parts used one after the other lie next to each other in the buffers: what moves in a moment is one short range
    const teile = W.teile.slice().sort((a, b) => (rang.get(a.id) ?? 1e6) - (rang.get(b.id) ?? 1e6));
    for (const T of teile) {
      const E = { id: T.id, stuecke: [], c: [0, 0, 0], y0: 0, z: [NaN, 0, 0, 0, 0, 0, 0, 1, 1] };
      TE.set(T.id, E);
      for (const p of T.p) {
        const g = U.geoOf(p);
        if (!g || !g.attributes.position.count) continue;
        if (!by.has(p.m)) by.set(p.m, []);
        by.get(p.m).push({ E, g });
      }
    }
    const G = new THREE.Group(),
      netze = [];
    for (const [m, L] of by) {
      let n = 0;
      for (const e of L) n += e.g.attributes.position.count;
      const pos = new Float32Array(n * 3),
        nor = new Float32Array(n * 3),
        uv = new Float32Array(n * 2);
      // natur-hirnholz: pieces with a tone per point keep it
      const fk = (L.find(e => e.g.attributes.color) || { g: { attributes: {} } }).g.attributes.color,
        col = fk ? new Float32Array(n * fk.itemSize).fill(1) : null;
      const N = { m, lo: 1e9, hi: -1, voll: false, pos: null, nor: null, mesh: null };
      let v = 0;
      for (const { E, g } of L) {
        const c = g.attributes.position.count;
        pos.set(g.attributes.position.array.subarray(0, c * 3), v * 3);
        nor.set(g.attributes.normal.array.subarray(0, c * 3), v * 3);
        if (col && g.attributes.color) col.set(g.attributes.color.array.subarray(0, c * fk.itemSize), v * fk.itemSize);
        if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), v * 2);
        E.stuecke.push({ N, v, n: c, bp: pos.slice(v * 3, (v + c) * 3), bn: nor.slice(v * 3, (v + c) * 3) });
        v += c;
        g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      N.pos = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
      N.nor = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
      N.pos.onUpload(() => (N.voll = false));
      geo.setAttribute('position', N.pos);
      geo.setAttribute('normal', N.nor);
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, fk.itemSize));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 40);
      const mesh = (N.mesh = new THREE.Mesh(geo, U.mat(m))),
        glas = GLAS.has(m) || m.endsWith('mw_klar'); // (v25-maschinen: a machine's guard)
      mesh.castShadow = mesh.receiveShadow = !glas;
      mesh.renderOrder = glas ? 2 : 0;
      mesh.name = 'schau:' + m;
      mesh.userData.noMerge = true;
      G.add(mesh);
      netze.push(N);
    }
    // the turning point of every part and its foot, in three's frame
    for (const T of teile) {
      const E = TE.get(T.id),
        m = R.masse(T);
      E.c = [m.c[0], m.c[2], -m.c[1]];
      E.y0 = m.box[4];
      E.m = m.c;
      if (T.spann) E.fest = [T.spann.von[0], T.spann.von[2], -T.spann.von[1]]; // v45-aufbau: a string: it grows from this end
    }
    // a part at its middle m, turned by q (building's frame, z up), risen to the share s of its height, or not there at all
    function setze(id, m, q, s, da) {
      const E = TE.get(id);
      if (!E) return false;
      const z = E.z;
      if (
        z[0] === m[0] &&
        z[1] === m[1] &&
        z[2] === m[2] &&
        z[3] === q[0] &&
        z[4] === q[1] &&
        z[5] === q[2] &&
        z[6] === q[3] &&
        z[7] === s &&
        z[8] === (da ? 1 : 0)
      )
        return false;
      z[0] = m[0];
      z[1] = m[1];
      z[2] = m[2];
      z[3] = q[0];
      z[4] = q[1];
      z[5] = q[2];
      z[6] = q[3];
      z[7] = s;
      z[8] = da ? 1 : 0;
      const mx = m[0],
        my = m[2],
        mz = -m[1],
        x = q[0],
        y = q[2],
        k = -q[1],
        w = q[3],
        still = x === 0 && y === 0 && k === 0,
        [cx, cy, cz] = E.c,
        a00 = 1 - 2 * (y * y + k * k),
        a01 = 2 * (x * y - w * k),
        a02 = 2 * (x * k + w * y),
        a10 = 2 * (x * y + w * k),
        a11 = 1 - 2 * (x * x + k * k),
        a12 = 2 * (y * k - w * x),
        a20 = 2 * (x * k - w * y),
        a21 = 2 * (y * k + w * x),
        a22 = 1 - 2 * (x * x + y * y);
      for (const t of E.stuecke) {
        const P = t.N.pos.array,
          Q = t.N.nor.array,
          { bp, bn, n } = t;
        let j = t.v * 3;
        if (!da) for (let i = 0; i < n * 3; i += 3, j += 3) ((P[j] = mx), (P[j + 1] = my), (P[j + 2] = mz));
        else if (still) {
          const dx = mx - cx,
            dy = my - cy,
            dz = mz - cz,
            f = s !== 1 && E.fest;
          if (f) for (let i = 0; i < n * 3; i++, j++) P[j] = f[i % 3] + (bp[i] - f[i % 3]) * s;
          else
            for (let i = 0; i < n * 3; i += 3, j += 3) {
              P[j] = bp[i] + dx;
              P[j + 1] = (s === 1 ? bp[i + 1] : E.y0 + (bp[i + 1] - E.y0) * s) + dy;
              P[j + 2] = bp[i + 2] + dz;
            }
          Q.set(bn, t.v * 3);
        } else
          for (let i = 0; i < n * 3; i += 3, j += 3) {
            const u = bp[i] - cx,
              v = bp[i + 1] - cy,
              o = bp[i + 2] - cz;
            P[j] = a00 * u + a01 * v + a02 * o + mx;
            P[j + 1] = a10 * u + a11 * v + a12 * o + my;
            P[j + 2] = a20 * u + a21 * v + a22 * o + mz;
            const e = bn[i],
              f = bn[i + 1],
              g = bn[i + 2];
            Q[j] = a00 * e + a01 * f + a02 * g;
            Q[j + 1] = a10 * e + a11 * f + a12 * g;
            Q[j + 2] = a20 * e + a21 * f + a22 * g;
          }
        if (t.v < t.N.lo) t.N.lo = t.v;
        if (t.v + n > t.N.hi) t.N.hi = t.v + n;
      }
      return true;
    }
    // what was written goes to the graphics chip with the next picture
    function schicke() {
      for (const N of netze) {
        if (N.hi < 0) continue;
        for (const a of [N.pos, N.nor]) {
          if (N.voll || a.updateRanges.length > 12 || N.hi - N.lo > N.pos.count * 0.6) {
            N.voll = true;
            a.clearUpdateRanges();
          } else a.addUpdateRange(N.lo * 3, (N.hi - N.lo) * 3);
          a.needsUpdate = true;
        }
        N.lo = 1e9;
        N.hi = -1;
      }
    }
    return { G, netze, TE, setze, schicke };
  }
  // ---------------------------------------------------------------- the building yard ----------------------------------------------------------------
  // what stands about all the time: bearers under the stacks, the rack for the panes, the table, the trestles, heaps
  function hof(U, P) {
    const L = [],
      G = new THREE.Group(),
      by = new Map();
    const box = (q, u0, u1, v0, v1, z0, z1, m = 'holz') => {
      const a = [q.o[0] + q.ux[0] * u0 + q.vx[0] * v0, q.o[1] + q.ux[1] * u0 + q.vx[1] * v0],
        b = [q.o[0] + q.ux[0] * u1 + q.vx[0] * v1, q.o[1] + q.ux[1] * u1 + q.vx[1] * v1];
      L.push({
        t: 'box',
        m,
        a: [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), z0, z1],
      });
    };
    // a leg from (u0, v, 0) to (u1, v, z): a slanting stick in the plane of u
    const bein = (q, u0, u1, v, z, d = 0.03) => {
      const p = (u, w) => [q.o[0] + q.ux[0] * u + q.vx[0] * w, q.o[1] + q.ux[1] * u + q.vx[1] * w],
        x = Math.abs(q.ux[0]) > 0.5,
        a = p(u0, v),
        b = p(u1, v),
        w = d * 1.3,
        k = x ? 0 : 1,
        s = Math.sign(b[k] - a[k]) || 1;
      L.push({
        t: 'prism',
        m: 'holz',
        ax: x ? 'y' : 'x',
        a0: a[1 - k] - d,
        a1: a[1 - k] + d,
        poly: (s > 0
          ? [
              [a[k] - w, 0],
              [a[k] + w, 0],
              [b[k] + w, z],
              [b[k] - w, z],
            ]
          : [
              [b[k] - w, z],
              [a[k] - w, 0],
              [a[k] + w, 0],
              [b[k] + w, z],
            ]
        ).map(e => e.slice()),
      });
    };
    for (const q of P.stapel) {
      if (q.tisch) {
        const w = q.w / 2;
        box(q, -w, w, 0, q.d, 0.74, 0.78, 'boden');
        for (const u of [-w + 0.06, w - 0.06])
          for (const v of [0.06, q.d - 0.06]) box(q, u - 0.03, u + 0.03, v - 0.03, v + 0.03, 0, 0.74);
        box(q, -w + 0.06, w - 0.06, 0.04, 0.08, 0.3, 0.38);
        // the box with the tools under it, a crate of screws beside
        box(q, -0.32, 0.22, 0.16, 0.44, 0.0, 0.24, 'ofen');
        box(q, -0.34, 0.24, 0.14, 0.46, 0.24, 0.27, 'zink');
        box(q, 0.34, 0.62, 0.14, 0.44, 0.0, 0.16, 'kiste');
      } else if (q.saege) {
        for (const u of [-q.w / 2 + 0.2, q.w / 2 - 0.2]) {
          box(q, u - 0.04, u + 0.04, 0, q.d, 0.66, 0.74);
          for (const v of [0.08, q.d - 0.08]) {
            bein(q, u - 0.2, u - 0.03, v, 0.68);
            bein(q, u + 0.2, u + 0.03, v, 0.68);
          }
        }
        // a plank on them to mark out and saw on
        box(q, -q.w / 2, q.w / 2, q.d / 2 - 0.14, q.d / 2 + 0.14, 0.74, 0.78, 'boden');
      } else if (q.haufen) {
        const c = [q.o[0] + q.vx[0] * (q.d / 2), q.o[1] + q.vx[1] * (q.d / 2)];
        L.push({ t: 'ball', m: q.haufen, c: [c[0], c[1], 0], r: 0.72, sz: 0.72, schuett: 3 + q.haufen.length }); // (a heap: gb_3d.js)
      } else if (q.leisten) {
        const n = q.w > 3 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const u = q.w * (-0.34 + (0.68 * i) / (n - 1));
          box(q, u - 0.04, u + 0.04, -0.04, q.d + 0.04, 0, 0.079);
          if (q.bock) {
            box(q, u - 0.03, u + 0.03, -0.05, 0.01, 0.079, Math.min(1.5, q.h * 0.85));
          }
        }
        if (q.bock)
          box(q, -q.w * 0.36, q.w * 0.36, -0.05, 0.0, Math.min(1.42, q.h * 0.8) - 0.07, Math.min(1.42, q.h * 0.8));
      }
    }
    for (const p of L) {
      const g = U.geoOf(p);
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(g);
    }
    for (const [m, l] of by) {
      const g = l.length > 1 ? BufferGeometryUtils.mergeGeometries(l, false) : l[0];
      if (l.length > 1) for (const e of l) e.dispose();
      if (!g) continue;
      g.computeBoundingSphere();
      const me = new THREE.Mesh(g, U.mat(m));
      me.castShadow = me.receiveShadow = true;
      me.userData.noMerge = true;
      me.name = 'schau-hof:' + m;
      G.add(me);
    }
    return G;
  }
  // natur-trupp: what helps where hands are missing, in its own frame (x to the right, y ahead, z up): a trestle of the height h across the
  // way, a batten of the length l along it
  function hilfsding(U, e) {
    const L = [];
    if (e.art === 'bock') {
      const h = e.h;
      L.push({ t: 'box', m: 'holz', a: [-0.42, 0.42, -0.045, 0.045, h - 0.09, h] });
      for (const x of [-0.32, 0.32]) {
        for (const s of [-1, 1])
          L.push({ t: 'stab', m: 'holz', von: [x, s * h * 0.28, 0], bis: [x, s * 0.03, h - 0.06], q: [0.045, 0.045] });
        L.push({ t: 'stab', m: 'holz', von: [x, -h * 0.17, h * 0.4], bis: [x, h * 0.17, h * 0.4], q: [0.025, 0.06] });
      }
    } else if (e.art === 'latte')
      L.push({ t: 'box', m: 'schal', a: [-0.03, 0.03, -e.l / 2 + 0.1, e.l / 2 - 0.1, 0, e.h] });
    else if (e.art === 'gabel') {
      // on both sides of the post and a hand higher than its top
      for (const s of [-1, 1])
        L.push({
          t: 'box',
          m: 'schal',
          a: [
            s > 0 ? e.l + 0.004 : -e.l - 0.028,
            s > 0 ? e.l + 0.028 : -e.l - 0.004,
            -0.05,
            0.05,
            -0.24,
            Math.min(0.12, e.h * 0.8),
          ],
        });
    } else if (e.art === 'zwinge') {
      // a screw clamp: the bar upright beside the timbers, two jaws across, the spindle with its wooden grip
      L.push({ t: 'box', m: 'stahl', a: [0.052, 0.062, -0.012, 0.012, -0.13, 0.16] });
      L.push({ t: 'box', m: 'stahl', a: [-0.05, 0.062, -0.011, 0.011, 0.078, 0.1] });
      L.push({ t: 'box', m: 'stahl', a: [-0.05, 0.062, -0.011, 0.011, -0.1, -0.078] });
      L.push({ t: 'stab', m: 'stahl', von: [-0.04, 0, -0.2], bis: [-0.04, 0, -0.05], q: [0.011, 0.011] });
      L.push({ t: 'stab', m: 'holz', von: [-0.04, 0, -0.31], bis: [-0.04, 0, -0.2], q: [0.028, 0.028] });
    }
    const G = new THREE.Group(),
      by = new Map();
    for (const p of L) {
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(U.geoOf(p));
    }
    for (const [m, l] of by) {
      const g = l.length > 1 ? BufferGeometryUtils.mergeGeometries(l, false) : l[0];
      if (l.length > 1) for (const q of l) q.dispose();
      const me = new THREE.Mesh(g, U.mat(m));
      me.castShadow = me.receiveShadow = true;
      me.userData.noMerge = true;
      G.add(me);
    }
    G.name = 'schau-hilfe:' + e.art;
    G.position.set(e.x, e.z || 0, -e.y);
    G.rotation.y = -e.az * RAD;
    return G;
  }
  // a wheelbarrow, in the frame of who pushes it (x to his right, y ahead, z up)
  function karre(U) {
    const G = new THREE.Group(),
      by = new Map(),
      L = [
        { t: 'pipe', m: 'reifen', ax: 'x', c: [0, 1.5, 0.19], len: 0.085, r: 0.19, cap: true },
        { t: 'pipe', m: 'zink', ax: 'x', c: [0, 1.5, 0.19], len: 0.2, r: 0.045, cap: true },
        { t: 'box', m: 'zink', a: [-0.24, 0.24, 0.72, 1.3, 0.4, 0.415] },
        {
          t: 'prism',
          m: 'zink',
          ax: 'x',
          a0: -0.31,
          a1: 0.31,
          poly: [
            [1.28, 0.4],
            [1.29, 0.4],
            [1.5, 0.68],
            [1.485, 0.68],
          ],
        },
        {
          t: 'prism',
          m: 'zink',
          ax: 'x',
          a0: -0.31,
          a1: 0.31,
          poly: [
            [0.72, 0.4],
            [0.735, 0.4],
            [0.675, 0.62],
            [0.66, 0.62],
          ],
        },
      ];
    for (const s of [-1, 1]) {
      const w = [
        [0.23, 0.4],
        [0.245, 0.4],
        [0.345, 0.65],
        [0.33, 0.65],
      ].map(([b, z]) => [b * s, z]);
      L.push({ t: 'prism', m: 'zink', ax: 'y', a0: 0.68, a1: 1.45, poly: s > 0 ? w : w.reverse() });
      L.push({ t: 'stab', m: 'holz', von: [0.27 * s, 0.2, 0.66], bis: [0.075 * s, 1.52, 0.2], q: [0.036, 0.05] });
      L.push({ t: 'stab', m: 'stahl', von: [0.2 * s, 0.76, 0.5], bis: [0.24 * s, 0.68, 0.01], q: [0.03, 0.03] });
    }
    for (const p of L) {
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(U.geoOf(p));
    }
    for (const [m, l] of by) {
      const g = l.length > 1 ? BufferGeometryUtils.mergeGeometries(l, false) : l[0];
      if (l.length > 1) for (const e of l) e.dispose();
      const me = new THREE.Mesh(g, U.mat(m));
      me.castShadow = me.receiveShadow = true;
      me.userData.noMerge = true;
      G.add(me);
    }
    const V = new THREE.Mesh(
      U.geoOf({ t: 'ball', m: 'kies', c: [0, 1.04, 0.47], r: 0.27, sz: 0.62, det: 2, knorrig: 4 }),
      U.mat('kies')
    );
    V.castShadow = true;
    V.userData.noMerge = true;
    G.add(V);
    G.name = 'schau:karre';
    // echt-bauen hand: who pushes it lifts it at the shafts – everything turns round the wheel's axle
    const I = new THREE.Group();
    I.position.set(0, 0.19, -1.5);
    for (const e of [...G.children]) {
      e.position.set(0, -0.19, 1.5);
      I.add(e);
    }
    G.add(I);
    return { G, voll: V, kipp: I };
  }
  // ---------------------------------------------------------------- a stand-in for a person ----------------------------------------------------------------
  // until the figure of gg/gg_hand.js has loaded (or where there is none): a plain jointed doll with the same calls
  const FARBE = [0x4a6b8a, 0x8a5a3a, 0x7a4a6b, 0x4f7048, 0x5a7fa8, 0x4a4f55];
  function puppe(U, w) {
    const g = new THREE.Group(),
      M = [FARBE[w % FARBE.length], 0xd9b28f, 0x3a3f45].map(
        c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })
      ),
      h = R.LEUTE[w].h,
      teil = (geo, m) => {
        const e = new THREE.Mesh(geo, M[m]);
        e.castShadow = true;
        g.add(e);
        return e;
      },
      stock = m => teil(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), m);
    teil(new THREE.CylinderGeometry(0.17, 0.14, h * 0.34, 12), 0).position.y = h * 0.66;
    teil(new THREE.SphereGeometry(0.105, 14, 10), 1).position.y = h * 0.92;
    const beine = [stock(2), stock(2)],
      arme = [stock(0), stock(0)],
      S = { x: 0, y: 0, z: 0, az: 0, weg: 0, hl: null, hr: null, t: 0, g: null },
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      hoch = new THREE.Vector3(0, 1, 0);
    const zwischen = (e, p, q) => {
      const d = q.clone().sub(p),
        l = d.length() || 1e-3;
      e.position.copy(p).addScaledVector(d, 0.5);
      e.scale.set(1, l, 1);
      e.quaternion.setFromUnitVectors(hoch, d.divideScalar(l));
    };
    U.scene.add(g);
    return {
      g,
      da: () => true,
      puppe: true,
      stelle(x, y, z, az) {
        S.x = x;
        S.y = y;
        S.z = z;
        if (az != null) S.az = az;
      },
      geh(p) {
        S.weg += Math.hypot(p[0] - S.x, p[1] - S.y);
        this.stelle(p[0], p[1], p[2], p[3]);
        S.g = null;
      },
      traegt(o, G) {
        S.hl = o && G ? G.l : null;
        S.hr = o && G ? G.r : null;
      },
      griff(art, o, t) {
        S.g = { art, an: o.an, t };
      },
      ruhe() {
        S.g = null;
      },
      takt() {
        g.position.set(S.x, S.z, -S.y);
        g.rotation.y = -S.az * RAD;
        g.updateMatrixWorld(true);
        const s = Math.sin(S.weg * 4.2) * 0.26;
        beine.forEach((e, i) =>
          zwischen(e, a.set(i ? 0.09 : -0.09, h * 0.5, 0), b.set(i ? 0.09 : -0.09, 0.03, (i ? s : -s) * 1))
        );
        arme.forEach((e, i) => {
          const z = i ? S.hr : S.hl;
          a.set(i ? 0.2 : -0.2, h * 0.8, 0);
          if (z) g.worldToLocal(b.set(z[0], z[2], -z[1]));
          else if (S.g && S.g.an) {
            g.worldToLocal(b.set(S.g.an[0], S.g.an[2] + Math.abs(Math.sin(S.g.t * 5)) * 0.08, -S.g.an[1]));
            b.x += i ? 0.06 : -0.06;
          } else b.set(i ? 0.24 : -0.24, h * 0.47, (i ? -s : s) * 0.8);
          const d = b.clone().sub(a);
          if (d.length() > 0.68) b.copy(a).addScaledVector(d.normalize(), 0.68);
          zwischen(e, a.clone(), b);
        });
      },
      weg() {
        U.scene.remove(g);
        g.traverse(o => o.isMesh && o.geometry.dispose());
        for (const m of M) m.dispose();
      },
    };
  }
  // ---------------------------------------------------------------- the stage ----------------------------------------------------------------
  function buehne(U, W, ort) {
    const A = ort.az * RAD,
      c = Math.sin(A),
      s = Math.cos(A),
      gz = ort.z != null ? ort.z : U.boden(ort.x, ort.y);
    const zuOrt = (x, y) => [ort.x + x * c - y * s, ort.y + x * s + y * c],
      vonOrt = (x, y) => {
        const dx = x - ort.x,
          dy = y - ort.y;
        return [dx * c + dy * s, -dx * s + dy * c];
      },
      azOrt = az => az + ort.az - 90;
    const frei = (x, y) => {
      const q = zuOrt(x, y);
      return U.frei ? U.frei(q[0], q[1]) : true;
    };
    // the trestles, the heap, the tub of the plan: not where something stands
    if (U.frei) W = R.stelleUm(W, frei);
    const P = R.plane(W, { frei, da: U.leute }); // natur-trupp: who is there (persons of R.LEUTE)
    // holes with depth (gg/gg_loch.js) instead of the plan's dark plates; the footing with the same name fills its hole
    const LOCH = U.loch && W.teile.some(T => /^loch/.test(T.id)) ? { F: U.loch(), M: new Map() } : null;
    if (LOCH)
      for (const T of W.teile)
        if (/^loch/.test(T.id)) {
          const b = P.M.get(T.id).box,
            f = T.id.replace(/^loch/, 'fund');
          LOCH.M.set(T.id, {
            x0: b[0],
            x1: b[1],
            y0: b[2],
            y1: b[3],
            z: b[5],
            tief: 0,
            voll: 0,
            stoff: null,
            ganz: T.tief || (/^loch-h/.test(T.id) ? 0.95 : 0.9),
            fund: P.T.has(f) ? f : null,
          });
          // echt-bauen gelaende: a basin with a shaped bottom, and the hole this one turns into (dug deeper, lined, filled)
          Object.assign(LOCH.M.get(T.id), {
            mulde: T.mulde || null,
            nach: T.nach && P.T.has(T.nach) ? T.nach : null,
            von: T.von || 0,
          });
        }
    // natur waerme: the inside of the house the device stands in – its floor, its furniture
    if (U.innen)
      R.drinnen(P, (x, y) => {
        const q = zuOrt(x, y);
        return U.innen(q[0], q[1]);
      });
    const N = W.schritte.length,
      Z = puffer(U, LOCH ? { teile: W.teile.filter(T => !LOCH.M.has(T.id)) } : W, P.folge),
      G = new THREE.Group(),
      S = Q.neuerStand(),
      HOERER = [];
    G.name = 'schau';
    G.position.set(ort.x, gz, -ort.y);
    G.rotation.y = -(ort.az - 90) * RAD;
    const HOF = hof(U, P),
      KARREN = P.karren.map(() => karre(U));
    G.add(HOF, Z.G, ...KARREN.map(k => k.G));
    if (LOCH) G.add(LOCH.F.g);
    U.scene.add(G);
    G.updateMatrixWorld(true);
    // what hides the view, as boxes in the building's frame
    const kasten = b => {
      // (v45-aufbau: a wall by its corners, b.ecken – its box is then taken in the frame of the building, not of the garden)
      const E = (
          b.ecken || [
            [b[0], b[2]],
            [b[1], b[2]],
            [b[1], b[3]],
            [b[0], b[3]],
          ]
        ).map(q => vonOrt(q[0], q[1])),
        x = E.map(q => q[0]),
        y = E.map(q => q[1]);
      // (a crown is round: its box stays as wide as it is, however the building is turned)
      if (b[6]) {
        const m = vonOrt((b[0] + b[1]) / 2, (b[2] + b[3]) / 2),
          r = (b[1] - b[0]) / 2;
        return [m[0] - r, m[0] + r, m[1] - r, m[1] + r, b[4] - gz, b[5] - gz, 1];
      }
      return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y), b[4] - gz, b[5] - gz];
    };
    const HIND = (U.hindernis ? U.hindernis() : []).map(kasten),
      HOLZ = (U.gebaelk ? U.gebaelk() : []).map(kasten); // V65: the timbers of a hall one looks into from above
    const B = {
      W,
      P,
      G,
      S,
      Z,
      ort,
      gz,
      N,
      i: 0,
      tf: 0, // seconds of the film in this step, tn: the natural time there
      tn: 0,
      D: null,
      laeuft: false,
      tempoK: 1,
      folgt: true,
      fertig: false,
      hand: null, // somebody builds along (gg/gg_mitbau.js): it moves people and parts itself
      naechstes: null,
      schatten: 0,
    };
    // ---- the people ----
    // (by person; the four of the plan always, the helpers when they come)
    const LEUTE = [],
      kennt = () => {
        while (LEUTE.length < Math.max(4, ...P.da.map(w => w + 1)))
          LEUTE.push({ w: LEUTE.length, fig: null, pup: null, traeger: new THREE.Object3D(), sichtbar: false });
        for (const e of LEUTE) e.sichtbar = P.da.includes(e.w);
      };
    kennt();
    function figur(w) {
      const e = LEUTE[w];
      if (!e.fig && U.figur) e.fig = U.figur(w);
      const da = !!(e.fig && e.fig.da());
      if (da) {
        if (e.pup) {
          e.pup.weg();
          e.pup = null;
        }
        e.fig.g.visible = e.sichtbar;
        return e.fig;
      }
      if (!e.pup) e.pup = puppe(U, w);
      e.pup.g.visible = e.sichtbar;
      return e.pup;
    }
    const _an = [0, 0, 0],
      _l = [0, 0, 0],
      _r = [0, 0, 0],
      _bl = [0, 0, 0],
      _pos = [0, 0, 0, 0],
      _n = [0, 0],
      _zi = [0, 0, 0],
      _ort = [0, 0],
      _zu = [0, 0, 0],
      // ort: where he stands, zu: the head of the one he does it with (natur-trupp)
      _gr = { an: _an, n: _n, teil: null, dauer: 0, boden: 0, ziel: null, ort: _ort, zu: null, becher: false, film: 0 },
      _hd = { l: _l, r: _r };
    const zuWelt = (p, o) => {
      o[0] = ort.x + p[0] * c - p[1] * s;
      o[1] = ort.y + p[0] * s + p[1] * c;
      o[2] = gz + p[2];
      return o;
    };
    // the feet: on the floor of the building, or on the ground of the garden
    const fuss = (x, y, z) => {
      const q = zuOrt(x, y),
        g = U.boden(q[0], q[1]);
      return z > 0.03 ? Math.max(gz + z, Math.abs(g - gz) < 0.3 ? g : -1e9) : g;
    };
    // natur-trupp: on to the next screw close by on one's knees: the hands are there already, body and feet follow (gg/gg_hand.js uebergang)
    const _ru = { tut: 'griff', t: 0, hand: false, ding: null, einhand: false, blick: null };
    const rutscht = (o, q) => Object.assign(_ru, { x: q.x, y: q.y, z: o.z, az: q.az1, g: q.g, seg: q });
    // one person of the state o put into the picture
    function zeigePerson(w, o, dt, rang) {
      if (!rang && !o.g && o.seg && o.seg.rutsch) o = rutscht(o, o.seg.rutsch);
      const f = figur(w),
        q = zuOrt(o.x, o.y),
        z = fuss(o.x, o.y, o.z),
        az = azOrt(o.az);
      if (o.tut === 'geh' && !rang) {
        _pos[0] = q[0];
        _pos[1] = q[1];
        _pos[2] = z;
        _pos[3] = az;
        f.geh(_pos, dt);
      } else f.stelle(q[0], q[1], z, az);
      if (o.hand && o.ding) {
        const t = LEUTE[w].traeger,
          X = o.ding === 'karre' ? null : o.ding,
          p = X && S.teile.get(X.id);
        if (p) {
          zuWelt(p.m, _an);
          t.position.set(_an[0], _an[2], -_an[1]);
          t.quaternion.set(p.q[0], p.q[2], -p.q[1], p.q[3]).premultiply(G.quaternion);
        } else t.position.set(q[0], z, -q[1]);
        t.userData.kasten = X ? X.m : null; // the part's middle, axes and lengths: the hands choose their hold by it
        t.updateMatrixWorld(true);
        zuWelt(o.l, _l);
        zuWelt(o.r, _r);
        _hd.l = o.einhand ? null : _l;
        f.traegt(t, _hd);
      } else f.traegt(null);
      if (o.g) {
        const g = o.g;
        zuWelt(g.an, _an);
        _n[0] = g.n[0] * c - g.n[1] * s;
        _n[1] = g.n[0] * s + g.n[1] * c;
        // (looking and checking: from the ground, however high it is)
        if (g.art === 'schauen') _an[2] = Math.min(_an[2], z + 1.55);
        _gr.teil = g.teil;
        _gr.dauer = g.film || g.b - g.a; // (natur-trupp: a sign takes the film's seconds, not those of the time lapse)
        _gr.film = g.film || (B.D ? (g.b - g.a) / Math.max(0.5, Q.raffer(B.D, B.tn)) : 0);
        _gr.boden = z;
        _ort[0] = q[0];
        _ort[1] = q[1];
        _gr.becher = !!g.becher;
        const p2 = g.mit && g.mit.length ? S.leute[g.mit[0]] : null;
        _gr.zu = null;
        if (p2 && !rang) {
          zuWelt([p2.x, p2.y, 0], _zu);
          _zu[2] = fuss(p2.x, p2.y, p2.z) + R.LEUTE[g.mit[0]].h * 0.93;
          _gr.zu = _zu;
        }
        // where the middle of a part being set will be: how near and how high its people stand
        _gr.ziel =
          (g.art === 'setzen' || g.art === 'legen') && !g.ab && g.teil && P.M.has(g.teil)
            ? zuWelt(R.masseJetzt(P, g.teil, B.i).c, _zi)
            : null;
        f.griff(g.art, _gr, g.film ? (o.t / Math.max(0.1, g.b - g.a)) * g.film : o.t);
      } else if (o.tut !== 'geh') {
        const hoch = U.blick && U.blick(); // echt-bauen spiel: at the topping-out who has nothing to do looks up to the wreath
        if (hoch) f.ruhe(hoch);
        else if (o.blick) f.ruhe(zuWelt(o.blick, _bl));
        else f.ruhe();
      }
      if (f.behalte) f.behalte(!!(o.seg && o.seg.werk)); // natur-trupp: the hammer stays in the hand from nail to nail
      f.takt(dt);
    }
    // ---- the parts as they are before step i ----
    const NULLQ = [0, 0, 0, 1];
    function bau(i) {
      for (const T of W.teile) {
        const st = R.zustand(P, T.id, i),
          p = P.pose.get(T.id),
          m = P.M.get(T.id);
        const L = st === 'steht' ? R.lage(P, T.id, i) : null;
        if (L) Z.setze(T.id, L.m, L.q, 1, true);
        else if (st === 'steht') Z.setze(T.id, m.c, NULLQ, 1, true);
        else if (
          st === 'nie' ||
          !p ||
          (st === 'zurueck' && (m.lager === 'klein' || B.fertig)) ||
          (m.lager === 'schuett' && !T.wo)
        )
          Z.setze(T.id, m.c, NULLQ, 1, false);
        else Z.setze(T.id, p.m, p.q, 1, !p.verdeckt);
      }
    }
    // the holes: dug by the share s, then gravel at the bottom, then concrete up to the top; false: closed again
    function loecher() {
      if (!LOCH) return;
      for (const [id, L] of LOCH.M) {
        const o = S.teile.get(id),
          st = R.zustand(P, id, B.i);
        let s = o ? (o.da ? o.s : 0) : st === 'steht' ? 1 : 0;
        // echt-bauen gelaende: such a hole is not closed in between – it stays as it is until the next one is there
        if (L.nach && st === 'steht') {
          const q = S.teile.get(L.nach);
          s = q && q.da && q.s > 0.02 ? 0 : 1;
        }
        if (s < 0.01) {
          LOCH.F.weg(id);
          continue;
        }
        const f = L.fund && S.teile.get(L.fund),
          fs = L.fund ? (f ? (f.da ? f.s : 0) : R.zustand(P, L.fund, B.i) === 'steht' ? 1 : 0) : 0;
        // (a hole is closed at the end by filling it: it does not get shallower)
        const zu = o && st === 'steht' && !L.nach;
        L.tief = Math.max(L.von, L.ganz * (zu ? 1 : s));
        L.voll = zu ? L.ganz * (1 - s) : fs > 0 ? 0.1 + (L.ganz - 0.1) * fs : L.fund && s > 0.98 ? 0.1 : 0; // (gravel only where a footing comes)
        L.stoff = zu && !(fs > 0) ? null : fs > 0 ? 'beton' : L.voll ? 'schotter' : null;
        LOCH.F.setze(id, L);
        // the finished footing shows when the concrete has come up
        if (f && fs < 0.985) Z.setze(L.fund, f.m, f.q, 1, false);
      }
      if (U.auge) {
        const k = U.auge(),
          q = vonOrt(k[0], k[1]);
        _an[0] = q[0];
        _an[1] = q[1];
        _an[2] = k[2] - gz;
        LOCH.F.takt(_an);
      }
    }
    const sag = was => {
      for (const f of HOERER) f(was, B);
    };
    const melde = (n, d) => U.melde && U.melde(n, d);
    // ---- to a step: at once as it is before it; from the step before it goes on without a cut ----
    function zu(i, o = {}) {
      i = clamp(i | 0, 0, N);
      const weiter = o.weiter && B.D && B.D.i === i - 1,
        // v45-aufbau: at the first step they come from where the plan says (the gate; the film before this one)
        start = weiter ? B.D.ende : !i && W.ankunft ? R.ankunft(P, W.ankunft) : null,
        vor = B.D && W.schritte[B.D.i],
        neu = W.schritte[i];
      if (B.naechstes && B.naechstes.i === i && B.naechstes.von === (weiter ? B.D : null)) {
        B.naechstes.E.weiter(); // (natur-trupp: the rest of it, if there is any)
        B.D = B.naechstes.D;
      } else {
        B.D = Q.drehbuch(P, i, start);
        if (!B.hand) Q.entzerrer(P, B.D).weiter();
      }
      B.naechstes = null;
      B.i = i;
      B.fertig = i >= N;
      B.tf = 0;
      B.tn = 0;
      B.kam = null;
      S.teile.clear();
      bau(i);
      if (HOF.visible !== !(B.fertig || W.ohneHof)) HOF.visible = !(B.fertig || W.ohneHof);
      U.dirty(true);
      if (vor && neu && vor.phase !== neu.phase && weiter)
        melde('schau:phase', { von: vor.phase, zu: neu.phase, rast: !!(B.D && B.D.rast) }); // natur-trupp: rast
      if (B.fertig) {
        if (weiter && vor) melde('schau:phase', { von: vor.phase, zu: '' });
      } else melde('schau:schritt', { nr: i + 1, n: N, schritt: neu, sprung: !weiter });
      sag('schritt');
      if (B.hand) {
        loecher();
        Z.schicke();
      } else zeige(0);
      return true;
    }
    const vor = () => (B.i < N ? zu(B.i + 1) : false),
      zurueck = () => zu(B.tf > 1.6 && !B.fertig ? B.i : Math.max(0, B.i - 1));
    function spiel(an) {
      an = an === undefined ? !B.laeuft : !!an;
      if (an && B.fertig) zu(0);
      if (B.laeuft === an) return an;
      B.laeuft = an;
      melde('schau:pause', { an: !an });
      sag('spiel');
      U.dirty();
      return an;
    }
    // ---- what is heard and counted: handles that begin, blows, parts that sit ----
    function ereignisse(a, b) {
      const D = B.D;
      if (b <= a || b - a > 3) return;
      for (const g of D.griffe) griffTakt(g, a, b, Q.raffer(D, g.a) * B.tempoK);
      for (const e of D.setzt || []) if (e.t >= a && e.t < b) sitzt(e.id);
    }
    // the grip g (from g.a to g.b) between the moments a and b: its beginning, its blows
    function griffTakt(g, a, b, takt = 1) {
      if (g.a >= a && g.a < b)
        melde(g.neben ? 'schau:neben' : 'schau:griff', {
          wer: g.wer,
          art: g.art,
          an: zuWelt(g.an, [0, 0, 0]),
          teil: g.teil,
          takt,
          dauer: g.b - g.a,
        }); // echt-bauen spiel: dauer
      if (g.neben || g.b <= a || g.a >= b) return;
      const q = U.schlaege && U.schlaege(g.art, g.b - g.a);
      if (!q || !(q.takt > 0)) return;
      const u = a - g.a,
        v = Math.min(b, g.b) - g.a;
      for (const e of q.bei) {
        const n = Math.floor((v - e) / q.takt);
        if (n >= 0 && n * q.takt + e >= Math.max(0, u)) {
          melde('schau:schlag', { art: g.art, an: zuWelt(g.an, [0, 0, 0]) });
          return;
        }
      }
    }
    function sitzt(id) {
      melde('schau:teil', { id, name: P.T.get(id).name, kg: Math.round(P.M.get(id).kg * 10) / 10 });
      B.schatten = 1;
    }
    // natur-trupp: trestles and battens of this step, there from a to b
    const HILF = { D: null, L: [] };
    function hilfen(t) {
      if (HILF.D !== B.D) {
        for (const e of HILF.L) {
          G.remove(e.g);
          e.g.traverse(o => o.isMesh && o.geometry.dispose());
        }
        HILF.D = B.D;
        HILF.L = ((B.D && B.D.hilfen) || []).map(q => {
          const g = hilfsding(U, q);
          g.visible = false;
          G.add(g);
          return { q, g };
        });
      }
      for (const { q, g } of HILF.L) {
        const da = t >= q.a && t < q.b;
        if (g.visible !== da) {
          g.visible = da;
          B.schatten = 1;
        }
      }
    }
    // v45-aufbau: a flat dolly under what rides on one, as long as it is off the ground
    const ROLL = new Map();
    function rollbretter() {
      for (const T of W.teile) {
        if (!T.roll || T.roll === 'raeder') continue; // (wheels of its own)
        const o = S.teile.get(T.id),
          m = P.M.get(T.id),
          hoch = o ? o.m[2] - (m.c[2] - m.box[4]) : 0,
          an = !!o && o.da && hoch > 0.02 && hoch < 0.2;
        let g = ROLL.get(T.id);
        if (!g && !an) continue;
        if (!g) {
          const w = Math.min(0.62, (m.box[1] - m.box[0]) * 0.8) / 2,
            d = Math.min(0.62, (m.box[3] - m.box[2]) * 0.8) / 2;
          g = new THREE.Group();
          for (const p of [
            { t: 'box', m: 'boden', a: [-w, w, -d, d, -0.028, 0] },
            ...[-1, 1].flatMap(a =>
              [-1, 1].map(b => ({
                t: 'pipe',
                m: 'zink',
                ax: 'x',
                c: [a * (w - 0.05), b * (d - 0.05), -0.047],
                r: 0.022,
                len: 0.03,
                cap: true,
              }))
            ),
          ]) {
            const me = new THREE.Mesh(U.geoOf(p), U.mat(p.m));
            me.castShadow = me.receiveShadow = true;
            me.userData.noMerge = true;
            g.add(me);
          }
          g.name = 'schau-rollbrett';
          G.add(g);
          ROLL.set(T.id, g);
        }
        g.visible = an;
        if (!an) continue;
        g.position.set(o.m[0], hoch, -o.m[1]);
        g.quaternion.set(o.q[0], o.q[2], -o.q[1], o.q[3]);
      }
    }
    // natur-trupp: the boards still on his shoulder while he kneels down with one of them – with the body as it is drawn, not as he stands
    const _mi = [0, 0, 0];
    function mitIhm(o) {
      const e = LEUTE[o.bei],
        v = e && e.fig && e.fig.senkt && e.sichtbar ? e.fig.senkt(o.art === 'schulter') : null;
      if (!v) return o.m;
      _mi[0] = o.m[0] + v[0] * c + v[1] * s;
      _mi[1] = o.m[1] - v[0] * s + v[1] * c;
      _mi[2] = o.m[2] + v[2];
      return _mi;
    }
    // ---- the picture of this moment ----
    function zeige(dt) {
      const D = B.D;
      B.tn = Q.natur(D, B.tf);
      Q.stand(P, D, B.tn, S);
      for (const o of S.teile.values()) Z.setze(o.id, o.bei < 0 ? o.m : mitIhm(o), o.q, o.s, o.da);
      rollbretter();
      loecher();
      hilfen(B.tn);
      Z.schicke();
      KARREN.forEach((k, j) => {
        const o = S.karren[j];
        k.G.visible = o.da && !B.fertig;
        k.G.position.set(o.x, o.z, -o.y);
        k.G.rotation.y = -o.az * RAD;
        k.kipp.rotation.x = -(o.hub || 0); // echt-bauen hand
        k.voll.visible = !!o.voll;
        if (o.voll) k.voll.scale.setScalar(0.35 + 0.65 * o.rest);
      });
      for (const w of P.da) zeigePerson(w, S.leute[w], dt);
    }
    // natur-trupp: other people on the site, from now on: the step they are in begins anew
    function besetze(da) {
      if (!da.length || (da.length === P.da.length && da.every((w, k) => w === P.da[k]))) return false;
      R.besetze(P, da);
      kennt();
      for (const e of LEUTE) {
        if (e.sichtbar) continue;
        if (e.fig) {
          e.fig.traegt(null);
          e.fig.g.visible = false;
        }
        if (e.pup) e.pup.weg();
        e.pup = null;
      }
      B.D = B.naechstes = null;
      if (!B.hand) zu(B.i);
      sag('leute');
      return true;
    }
    function takt(dt) {
      if (!B.D || B.hand) return;
      if (B.laeuft) {
        const a = B.tn;
        B.tf += dt * B.tempoK;
        const ende = B.tf >= B.D.dauer;
        if (ende) B.tf = B.D.dauer;
        const b = Q.natur(B.D, B.tf);
        zeige(Math.max(0, b - a));
        ereignisse(a, b);
        if (B.schatten > 0) {
          B.schatten = 0;
          U.dirty(true);
        } else U.dirty();
        if (ende) {
          if (B.fertig) {
            B.laeuft = false;
            sag('spiel');
          } else if (B.i === N - 1 && U.weiter && U.weiter())
            B.laeuft = false; // v45-aufbau: another film goes on from here
          else zu(B.i + 1, { weiter: true });
        } else if (!B.naechstes && B.i < N && B.tf > B.D.dauer * 0.55) {
          // the next step's screenplay in good time, so that nothing stops between two steps
          const D = Q.drehbuch(P, B.i + 1, B.D.ende);
          B.naechstes = { i: B.i + 1, von: B.D, D, E: Q.entzerrer(P, D) };
        } else if (B.naechstes) B.naechstes.E.weiter(3); // natur-trupp: who steps aside where – a little with every picture
      } else {
        // people breathe while the film rests; drawn only when somebody else asks for a picture
        for (const w of P.da) zeigePerson(w, S.leute[w], 0, 1);
      }
      kamera(dt);
      if (LOCH && !B.laeuft) loecher();
    }
    // ---------------- the camera: quiet, always towards what is being done ----------------
    const _ra = [0, 0, 0, 0],
      VOR = Q.neuerStand();
    const K = { da: false, v: [0, 0, 0, 0, 0, 0], t: 0, z: null, mit: [0, 0] };
    function ansicht() {
      const q = U.kamera.rand ? U.kamera.rand() : { l: 0, r: 0, t: 0, b: 0, W: 1366, H: 768 },
        fov = U.kamera.fov || 45,
        tan = Math.tan((fov / 2) * RAD),
        w = Math.max(200, q.W - q.l - q.r),
        h = Math.max(160, q.H - q.t - q.b);
      const eng = (2 * Math.atan(tan * Math.min(h / q.H, w / q.H))) / RAD;
      // weit: how much farther away than for a picture lying across
      return { q, tan, eng, weit: clamp(0.31 / Math.sin((eng / 2) * RAD), 1, 2.4) };
    }
    function kamera(dt) {
      if (!U.kamera || !B.folgt || !B.D) return;
      const k = U.kamera.lies(),
        V = ansicht();
      if (!B.kam) {
        const s0 = Q.rahmen(P, B.D, S, Math.sin((V.eng / 2) * RAD), [0, 0, 1], _ra, V.weit)[3]; // (so far off it will be)
        B.kam = Q.blick(P, B.D, { az: k.az - ort.az + 90, hind: HIND, weit: V.weit, holz: HOLZ, r: s0 });
      }
      // where they will be in a moment: the camera is there when they are
      // (v45-aufbau: with somebody who goes a long way it goes along itself, see below)
      const S1 =
          B.laeuft && !B.D.held ? Q.vorschau(B.D, Q.natur(B.D, Math.min(B.D.dauer, B.tf + 1.1 * B.tempoK)), VOR) : S,
        q = Q.rahmen(P, B.D, S1, Math.sin((V.eng / 2) * RAD), B.kam.c, _ra, V.weit);
      q[3] = Math.min(q[3], B.kam.max || 13);
      if (B.laeuft) K.t += dt;
      let hoch = B.kam.el;
      const vorher = q[3];
      // (v45-aufbau: he goes in at a door: one looks over the walls from above)
      if (naeher(q, B.kam.az, hoch) > 4 && B.D.held)
        for (const e of [40, 56]) {
          const r = q[3];
          q[3] = vorher;
          if (naeher(q, B.kam.az, e) < 5) {
            hoch = e;
            break;
          }
          q[3] = r;
        }
      // V65: from one place to the next it goes over the rafters, not through them: one that comes within the next second lifts it
      if (HOLZ.length && dt > 0) {
        const p = U.auge && U.auge(),
          v = K.auge;
        if (p) {
          const f = v ? 1 / dt : 0,
            nah = [0, 0.35, 0.7, 1].some(s => {
              const q = vonOrt(p[0] + (v ? (p[0] - v[0]) * f * s : 0), p[1] + (v ? (p[1] - v[1]) * f * s : 0));
              _k[0] = q[0];
              _k[1] = q[1];
              _k[2] = p[2] - gz + (v ? (p[2] - v[2]) * f * s * 0.4 : 0);
              return Q.steckt(_k, HOLZ, 0.45);
            });
          K.hub = clamp((K.hub || 0) + (nah ? 80 : -16) * dt, 0, 36);
          K.auge = [p[0], p[1], p[2]];
        }
        hoch = Math.max(hoch, Math.min(62, hoch + (K.hub || 0)));
      }
      // a slow drift keeps the depth of the scene alive
      const az = B.kam.az + (B.laeuft ? Math.sin(K.t * 0.16) * 5 : 0),
        a = azOrt(az) * RAD,
        mpp = (2 * q[3] * V.tan) / V.q.H,
        re = ((V.q.r - V.q.l) / 2) * mpp,
        ho = ((V.q.t - V.q.b) / 2) * mpp,
        z = zuWelt(q, _bl),
        el = hoch * RAD;
      // v45-aufbau: the crowns between are left out of the picture as far as the work reaches
      if (U.kamera.durch) U.kamera.durch(z, q[3] * V.tan * 1.05);
      // the middle of the free part of the picture, not of the whole: right of the look and up in the picture
      z[0] += -Math.cos(a) * re - Math.sin(a) * Math.sin(el) * ho;
      z[1] += Math.sin(a) * re - Math.cos(a) * Math.sin(el) * ho;
      z[2] += Math.cos(el) * ho;
      const om = 1.25 * (B.tempoK > 1 ? 1.4 : 1),
        d = Math.min(0.05, dt);
      const ist = [k.tgt[0], k.tgt[1], k.tgt[2], k.r, k.az, k.el];
      // v45-aufbau: as fast as he goes (smoothed over a third of a second), so that he does not run out of the picture where time is lapsed
      if (B.D.held && B.laeuft && dt > 0) {
        const w = Math.min(1, dt / 0.3),
          l = K.z;
        for (let i = 0; i < 2; i++) {
          const v = l && Math.abs(z[i] - l[i]) < 3 ? (z[i] - l[i]) / dt : 0;
          K.mit[i] += (v - K.mit[i]) * w;
          ist[i] += K.mit[i] * dt;
        }
        K.z = [z[0], z[1]];
      } else {
        K.z = null;
        K.mit[0] = K.mit[1] = 0;
      }
      const soll = [z[0], z[1], z[2], q[3], k.az + R.dreh(k.az, azOrt(az)), hoch];
      let still = true;
      for (let rest = dt; rest > 1e-4; rest -= d) {
        const h = Math.min(d, rest);
        for (let i = 0; i < 6; i++) {
          K.v[i] += (om * om * (soll[i] - ist[i]) - 2 * om * K.v[i]) * h;
          ist[i] += K.v[i] * h;
        }
      }
      for (let i = 0; i < 6; i++) if (Math.abs(ist[i] - soll[i]) > 0.004 || Math.abs(K.v[i]) > 0.004) still = false;
      if (still && !B.laeuft) return;
      U.kamera.setze({ tgt: [ist[0], ist[1], ist[2]], r: ist[3], az: ist[4], el: ist[5] });
      U.dirty();
    }
    // the camera would stand in or behind something one cannot see through (leaves are left out): nearer, and more towards the middle of the work
    const FEST = HIND.filter(c => !c[6]),
      GROSS = HIND.filter(c => c[6] && c[5] - c[4] > 4); // (big trees: leaves are left out, boughs are not)
    const _k = [0, 0, 0];
    function naeher(q, az, el) {
      if (!FEST.length) return 0;
      const r0 = q[3],
        e = el * RAD,
        ux = Math.sin(az * RAD) * Math.cos(e),
        uy = Math.cos(az * RAD) * Math.cos(e),
        uz = Math.sin(e);
      const c0 = [q[0], q[1]];
      let frei = 0;
      for (let n = 0; n < 5; n++) {
        const r = Math.max(4.6, r0 * (1 - n * 0.14));
        _k[0] = q[0] + ux * r;
        _k[1] = q[1] + uy * r;
        _k[2] = q[2] + uz * r;
        q[3] = r;
        const drin = Q.steckt(_k, FEST, 0.7) || Q.steckt(_k, GROSS, -0.4) || (B.D.held && HOLZ.length > 0 && Q.steckt(_k, HOLZ, 0.3)); // prettier-ignore
        if (!drin && !frei) frei = r;
        if (!drin && Q.freieSicht(_k, q, FEST)) return n;
        if (n > 1 && !B.D.held) for (let i = 0; i < 2; i++) q[i] += (B.kam.c[i] - q[i]) * 0.3;
      }
      // (v45-aufbau: from nowhere quite free – the work is right at a wall: then from as far as before, not from so near that one sees nothing round it)
      q[0] = c0[0];
      q[1] = c0[1];
      q[3] = frei || q[3];
      return 5;
    }
    // the camera at its place at once (tests, pictures, after a jump far away)
    function springe() {
      if (!U.kamera) return;
      const f = B.folgt;
      B.folgt = true;
      K.v.fill(0);
      for (let i = 0; i < 160; i++) kamera(0.05);
      B.folgt = f;
    }
    function folge(an) {
      B.folgt = an === undefined ? !B.folgt : !!an;
      K.v.fill(0);
      B.kam = null;
      sag('kamera');
      U.dirty();
      return B.folgt;
    }
    function ende() {
      B.D = null;
      hilfen(0);
      U.scene.remove(G);
      for (const N2 of Z.netze) N2.mesh.geometry.dispose();
      for (const g of [HOF, ...KARREN.map(k => k.G)]) g.traverse(o => o.isMesh && o.geometry.dispose());
      for (const e of LEUTE) {
        if (e.fig) {
          e.fig.traegt && e.fig.traegt(null);
          e.fig.g.visible = false;
        }
        if (e.pup) e.pup.weg();
        e.pup = null;
      }
      if (LOCH) LOCH.F.frei();
      HOERER.length = 0;
      B.D = null;
      U.dirty(true);
    }
    return Object.assign(B, {
      zu,
      vor,
      zurueck,
      spiel,
      takt,
      zeige,
      bau,
      ende,
      folge,
      springe,
      zuOrt,
      vonOrt,
      zuWelt,
      azOrt,
      fuss,
      figur,
      LEUTE,
      besetze,
      hilfen,
      zeigePerson,
      loecher,
      HIND, // V53: the site lights stand where nothing is before them
      griffTakt,
      sitzt,
      melde,
      hind: HIND,
      HOF,
      KARREN,
      tempo(k) {
        B.tempoK = k;
        sag('tempo');
      },
      bei(f) {
        HOERER.push(f);
      },
      // above the head of person w, in site metres (name tags)
      kopf(w, o) {
        const q = S.leute[w];
        zuWelt([q.x, q.y, 0], o);
        o[2] = fuss(q.x, q.y, q.z) + R.LEUTE[w].h + 0.2;
        return o;
      },
      // film seconds before each step and of all – lengths of steps not played yet are guessed from the number of their parts
      dauerVon: i =>
        i < N ? clamp(6 + ((W.schritte[i].setzt || []).length + (W.schritte[i].griffe || []).length) * 1.1, 6, 15) : 0,
    });
  }
  return { buehne, puppe };
})();
if (typeof window !== 'undefined') window.GGSCHKERN = GGSCHKERN;
