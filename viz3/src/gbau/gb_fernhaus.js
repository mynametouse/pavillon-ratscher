// ===================== v27-nachbarn (23.12.2026): the neighbours' buildings and the houses round the garden, put right (GBHAUS) =====================
// Falko, 23.12.2026: „auch die Gebäude auf den Nachbargrundstücken möchte ich bewegen können. Die müssen nicht so ausgefeilt sein, die Bewegungen, aber
// zumindest minimale Korrekturen.“ Hubert's and Ronald's buildings are things of today (garden/heute_reg.js HEUTE, `nachbar`: 'nb-werkstatt' …), every other
// house within RAND of the garden becomes one when it is first pointed at or read from the plan of the site ('haus:' + its number). Moving, turning and
// „Steht nicht (mehr)“ go the way of every small thing of today (gbau/gb_bestand.js dingSetzen, gg/gg_bestand.js) – but always as „so steht es wirklich“
// (site.heute.ding), never as a change of a draft.
// All of them are drawn in nets they share with other things (render/zmerge.js: one per material; world/village.js: one for all walls, one for all roofs;
// gebaeude/gebaeude.js: two per 400 m). A group for each would be some eighty draw calls more. So a building keeps its place in the nets, and putting it
// right moves its corners there: from a copy of how they were built, taken when it is first moved; only its own stretch goes to the graphics card again.
// What is not in a net (a stack of wood that grows, the models in the workshop) moves as what it is. With it go its colliders (dingSetzen), the walls the
// vehicles meet (world/worldcol.js), its outline (SITE.neigh: plan, shadows, view), the ground nothing grows on, and what world/village_near.js puts at a house.
//   GBHAUS.treffer(raycaster)   → { id: its key in HEUTE, distance } | null: the nearest house round the garden the ray meets (the near ones: their H.root)
//   GBHAUS.bei(x, y)            → its key, for a tap in the plan (near ones too), or null
//   GBHAUS.lade(obj)            the houses a stored site.heute.ding names become things of today (before gbau/gb_bestand.js reads it)
//   GBHAUS.an(n)                house n as a thing of today, or null           GBHAUS.alt(key, x, y)   where a point of it was before it was put right
//   GBHAUS.key                  '' or a text of what is put right (gplan/gplan.js: its picture of the site)
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { COL } from '../core/geo.js';
export const GBHAUS = (() => {
  // (by their window names: gbau/gb_bestand.js is also used without a village round it – the unit tests)
  const HEUTE = window.HEUTE || new Map(),
    W = window;
  const RAND = 250, // m round the garden's middle
    MITTE = [2, 2],
    S = { bewegt: 0, netze: 0, offen: 0, err: '' };
  const LAGE = new Map(); // key → { L, dz, aus } where it is now (away from where it was built)
  let key = '';
  // ---------------- its corners in the nets: [{ me, v0, n, p, q, t }] (first corner, how many; places, normals, directions along the wall as built) ----------------
  const STUECKE = new Map();
  let NAH = null; // key → [[mesh, first corner, corners]] of the near ones
  function nahe(k) {
    if (!NAH) {
      NAH = new Map();
      for (const me of scene.children)
        for (const [q, v0, n] of me.userData.nbT || []) {
          let L = NAH.get(q);
          if (!L) NAH.set(q, (L = []));
          // (parts one behind the other are one stretch)
          const z = L[L.length - 1];
          if (z && z[0] === me && z[1] + z[2] === v0) z[2] += n;
          else L.push([me, v0, n]);
        }
    }
    return NAH.get(k) || [];
  }
  // what fassade/fassade.js hung on the houses of the village – the windows of the long halls, the steps before the doors, all in one net: each corner with the
  // house whose walls are nearest
  let ANHANG = null; // number → [[mesh, first corner, corners]]
  function anhang(n) {
    if (!ANHANG) {
      ANHANG = new Map();
      const R = [...haeuser().values()]
        .filter(T => !T.geb)
        .map(T => ({ n: T.n, F: T.F, c: T.c, w: weite(T.F, T.c) + 1.3 }));
      for (const me of scene.children) {
        if (!me.isMesh || !/^fassade (stallfenster|stallfenster licht|stufen)$/.test(me.name)) continue;
        const P = me.geometry.attributes.position.array;
        for (let i = 0; i < P.length / 3; i++) {
          const x = P[i * 3],
            y = -P[i * 3 + 2];
          let best = null,
            bd = 1.3;
          for (const r of R) {
            if (Math.abs(x - r.c[0]) > r.w || Math.abs(y - r.c[1]) > r.w) continue;
            const d = abstand(r.F, x, y);
            if (d < bd) {
              bd = d;
              best = r.n;
            }
          }
          if (best == null) continue;
          let L = ANHANG.get(best);
          if (!L) ANHANG.set(best, (L = []));
          const z = L[L.length - 1];
          if (z && z[0] === me && z[1] + z[2] === i) z[2]++;
          else L.push([me, i, 1]);
        }
      }
    }
    return ANHANG.get(n) || [];
  }
  // how far a point is from the walls [[ax, ay, bx, by] …]
  const abstand = (F, x, y) => {
    let m = 1e9;
    for (const [ax, ay, bx, by] of F) {
      const dx = bx - ax,
        dy = by - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    return m;
  };
  const weite = (F, c) =>
    F.reduce((m, f) => Math.max(m, Math.hypot(f[0] - c[0], f[1] - c[1]), Math.hypot(f[2] - c[0], f[3] - c[1])), 0);
  // null: not built yet (gebaeude/gebaeude.js builds over the first pictures after the load)
  function haeuserStueck(T) {
    const L = [];
    for (const b of T.b) {
      if (T.geb) {
        const w = window.GEB && window.GEB.ready && b.teil ? b.teil : null;
        if (!w) return null;
        for (const [name, v0, n] of w) {
          const me = window.GEB.meshes.find(m => m.name === 'gebaeude ' + name);
          if (me && n) L.push([me, v0, n]);
        }
        continue;
      }
      const wand = W.RATSCHER.bld[0],
        Q = b.quads.map(q => q.q).sort((a, c) => a - c);
      for (const q of Q) {
        const z = L[L.length - 1];
        if (z && z[0] === wand && z[1] + z[2] === q * 4) z[2] += 4;
        else L.push([wand, q * 4, 4]);
      }
      if (b.dach && b.dach[1]) L.push([W.RATSCHER.bld[1], b.dach[0], b.dach[1]]);
    }
    return L;
  }
  function stuecke(H) {
    let L = STUECKE.get(H.key);
    if (L) return L;
    const roh = H.haus ? haeuserStueck(H.haus) : nahe(H.key);
    if (!roh) return null;
    if (H.haus && !H.haus.geb) roh.push(...anhang(H.haus.n).map(q => [...q, true]));
    L = roh.map(([me, v0, n, dran]) => {
      const A = me.geometry.attributes,
        teil = a => (a ? a.array.slice(v0 * 3, (v0 + n) * 3) : null);
      return { me, v0, n, dran: !!dran, p: teil(A.position), q: teil(A.normal), t: teil(A.aTan) };
    });
    if (H.haus && L.length) {
      // (its lowest and highest corner: before it was built its height was only a guess)
      let z0 = 1e9,
        z1 = -1e9;
      for (const s of L)
        for (let i = 1; i < s.p.length; i += 3) {
          z0 = Math.min(z0, s.p[i]);
          z1 = Math.max(z1, s.p[i]);
        }
      H.hoch = [z0, z1];
    }
    STUECKE.set(H.key, L);
    return L;
  }
  const hoch = (a, von, n) => {
    if (!a.updateRanges.some(r => r.start === von && r.count === n)) a.addUpdateRange(von, n);
    a.needsUpdate = true;
  };
  // ---------------- the size of a net with what was moved in it (what the camera sees goes by it) ----------------
  const KUGEL = new Map(), // net → { s: its sphere as built, m: Map(key → the sphere of what was moved) }
    _k = new THREE.Sphere();
  function kugel(H, me, L, dz, da) {
    const g = me.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    let q = KUGEL.get(me);
    if (!q) KUGEL.set(me, (q = { s: g.boundingSphere.clone(), m: new Map() }));
    if (da) {
      const [z0, z1] = H.hoch,
        c = L.f(H.r0.c[0], H.r0.c[1]);
      q.m.set(
        H.key,
        new THREE.Sphere(
          new THREE.Vector3(c[0], (z0 + z1) / 2 + dz, -c[1]),
          Math.hypot(H.r0.hx, H.r0.hy, (z1 - z0) / 2) + 1.5
        )
      );
    } else q.m.delete(H.key);
    g.boundingSphere.copy(q.s);
    for (const s of q.m.values()) g.boundingSphere.union(_k.copy(s));
    if (g.boundingBox) g.computeBoundingBox();
  }
  // ---------------- a building at its place: L (gbau/gb_bestand.js lageVon), dz up, or away ----------------
  function stellen(H, L, dz, aus, bewegt) {
    const T = stuecke(H);
    if (!T) return false;
    const co = Math.cos(L.th),
      si = Math.sin(L.th),
      o = L.f(0, 0),
      netze = new Set();
    for (const s of T) {
      const A = s.me.geometry.attributes,
        P = A.position.array,
        Q = s.q ? A.normal.array : null,
        W = s.t ? A.aTan.array : null,
        a = s.v0 * 3,
        n = s.n * 3;
      if (aus) {
        // (all its corners on one point: nothing is drawn, no ray meets it, no shadow)
        for (let i = 0; i < n; i += 3) {
          P[a + i] = s.p[0];
          P[a + i + 1] = s.p[1];
          P[a + i + 2] = s.p[2];
        }
      } else if (!bewegt) {
        P.set(s.p, a);
        if (Q) Q.set(s.q, a);
        if (W) W.set(s.t, a);
      } else
        for (let i = 0; i < n; i += 3) {
          const x = s.p[i],
            y = -s.p[i + 2];
          P[a + i] = x * co - y * si + o[0];
          P[a + i + 1] = s.p[i + 1] + dz;
          P[a + i + 2] = -(x * si + y * co + o[1]);
          if (Q) {
            const u = s.q[i],
              v = -s.q[i + 2];
            Q[a + i] = u * co - v * si;
            Q[a + i + 1] = s.q[i + 1];
            Q[a + i + 2] = -(u * si + v * co);
          }
          if (W) {
            const u = s.t[i],
              v = -s.t[i + 2];
            W[a + i] = u * co - v * si;
            W[a + i + 1] = s.t[i + 1];
            W[a + i + 2] = -(u * si + v * co);
          }
        }
      hoch(A.position, a, n);
      if (Q && !aus) hoch(A.normal, a, n);
      if (W && !aus) hoch(A.aTan, a, n);
      netze.add(s.me);
    }
    for (const me of netze) kugel(H, me, L, dz, bewegt && !aus);
    return true;
  }
  // ---------------- what is in no net: single meshes of the block, the models that stand in it ----------------
  const M4 = new THREE.Matrix4(),
    HIN = new THREE.Matrix4();
  function einzelne(H, L, dz, aus) {
    if (!H.lose)
      H.lose = (H.teile || [])
        .filter(o => {
          let da = false;
          if (o.parent)
            o.traverse(q => {
              if (q.isMesh) da = true;
            });
          return da;
        })
        .map(o => {
          o.updateMatrix();
          return { o, m: o.matrix.clone(), v: o.visible };
        });
    const p = L.f(0, 0);
    HIN.makeRotationY(L.th).setPosition(p[0], dz, -p[1]);
    for (const e of H.lose) {
      M4.multiplyMatrices(HIN, e.m).decompose(e.o.position, e.o.quaternion, e.o.scale);
      e.o.visible = e.v && !aus;
      e.o.updateMatrixWorld(true);
    }
    for (const it of H.glb || []) {
      // (pavilion/plan.js: what is placed by hand keeps its way from its home, the home goes with the building)
      const u =
          it.nb0 ||
          (it.nb0 = { x: it.x, y: it.y, z: it.z, rot: it.rot, o: it.orig ? Object.assign({}, it.orig) : null }),
        da = (L.th * 180) / Math.PI,
        q = L.f(u.x, u.y);
      it.x = q[0];
      it.y = q[1];
      it.z = u.z + dz;
      it.rot = (((u.rot + da) % 360) + 360) % 360;
      if (u.o) {
        const w = L.f(u.o.x, u.o.y);
        Object.assign(it.orig, { x: w[0], y: w[1], z: u.o.z + dz, rot: u.o.rot + da });
      }
      if (it.root && it.registered && window.PLANNER && window.PLANNER.applyItem) {
        window.PLANNER.applyItem(it);
        if (aus) it.root.visible = false;
      } else it.pending = Object.assign({}, it.pending, { x: it.x, y: it.y, z: it.z, rot: it.rot });
    }
  }
  // ---------------- its outline for everybody (window.SITE.neigh), its numbers in the lists of the village, the walls the vehicles meet ----------------
  const zahlen = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]]));
  function umrisse(H, L, aus) {
    for (const i of H.neigh || []) {
      const P = W.SITE.neigh[i];
      if (!P) continue;
      if (!H.n0) H.n0 = new Map();
      if (!H.n0.has(i))
        H.n0.set(
          i,
          P.map(p => p.slice())
        );
      H.n0.get(i).forEach((p, j) => {
        const q = aus ? [1e5, 1e5] : L.f(p[0], p[1]);
        P[j][0] = q[0];
        P[j][1] = q[1];
      });
    }
    if (!H.haus) return plaetze(H, L);
    const f = (x, y) => L.f(x, y),
      r = (x, y) => [x * Math.cos(L.th) - y * Math.sin(L.th), x * Math.sin(L.th) + y * Math.cos(L.th)];
    for (const b of H.haus.b) {
      const u =
        b.nb0 ||
        (b.nb0 = {
          m: zahlen(b, ['cx', 'cy']),
          bb: b.bb ? b.bb.slice() : null,
          fac: (b.fac || []).map(q => zahlen(q, ['ax', 'ay', 'bx', 'by', 'dx', 'dy', 'nx', 'ny'])),
          quads: (b.quads || []).map(q => zahlen(q, ['ax', 'ay', 'bx', 'by'])),
          f: b.f ? b.f.slice() : null,
          F: b.F ? b.F.map(q => q.slice()) : null,
        });
      [b.cx, b.cy] = f(u.m.cx, u.m.cy);
      (b.fac || []).forEach((q, i) => {
        const w = u.fac[i];
        [q.ax, q.ay] = f(w.ax, w.ay);
        [q.bx, q.by] = f(w.bx, w.by);
        [q.dx, q.dy] = r(w.dx, w.dy);
        [q.nx, q.ny] = r(w.nx, w.ny);
      });
      (b.quads || []).forEach((q, i) => {
        const w = u.quads[i];
        [q.ax, q.ay] = f(w.ax, w.ay);
        [q.bx, q.by] = f(w.bx, w.by);
      });
      if (u.f) for (let i = 0; i < u.f.length; i += 2) [b.f[i], b.f[i + 1]] = f(u.f[i], u.f[i + 1]);
      if (u.F)
        u.F.forEach((w, i) => {
          [b.F[i][0], b.F[i][1]] = f(w[0], w[1]);
          [b.F[i][2], b.F[i][3]] = f(w[2], w[3]);
        });
      if (u.bb) {
        const E = [
          [u.bb[0], u.bb[1]],
          [u.bb[2], u.bb[1]],
          [u.bb[2], u.bb[3]],
          [u.bb[0], u.bb[3]],
        ].map(p => f(p[0], p[1]));
        b.bb = [
          Math.min(...E.map(p => p[0])),
          Math.min(...E.map(p => p[1])),
          Math.max(...E.map(p => p[0])),
          Math.max(...E.map(p => p[1])),
        ];
      }
    }
    waende(H, L, aus);
  }
  // where Hubert works in it: his benches, the huts he fills (garden/hof_hubert.js HOF.sheds, HOF.huts – npc/life.js, game/quests.js ask them every time)
  function plaetze(H, L) {
    const h = W.HOF;
    if (!h) return;
    const hin = (p, q) => ([p[0], p[1]] = L.f(q[0], q[1]));
    for (const i of H.neigh) {
      const s = h.sheds && h.sheds[i];
      if (!s) continue;
      const u = s.nb0 || (s.nb0 = { at: s.at, c: s.c.slice(), u: s.u.slice(), v: s.v.slice(), b: s.bench.slice() }),
        co = Math.cos(L.th),
        si = Math.sin(L.th),
        r = q => [q[0] * co - q[1] * si, q[0] * si + q[1] * co];
      s.at = (a, b) => L.f(...u.at(a, b));
      hin(s.c, u.c);
      hin(s.bench, u.b);
      s.u = r(u.u);
      s.v = r(u.v);
    }
    if (H.key === 'nb-huetten')
      for (const s of h.huts || []) {
        const u = s.nb0 || (s.nb0 = { p: [s.x, s.y], f: s.front.slice(), l: s.look });
        [s.x, s.y] = L.f(u.p[0], u.p[1]);
        s.front = L.f(u.f[0], u.f[1]);
        s.look = u.l - L.th;
      }
  }
  // its walls among those the vehicles and the walker outside the garden meet
  function waende(H, L, aus) {
    const WCOL = W.WCOL;
    if (!WCOL || !WCOL.ready || !WCOL.stelleWand) return;
    if (!H.wand) {
      H.wand = [];
      const nah = (x, y) =>
        H.fuss.some(([ax, ay, bx, by]) => {
          const dx = bx - ax,
            dy = by - ay,
            t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
          return Math.hypot(x - ax - dx * t, y - ay - dy * t) < 0.12;
        });
      const c = H.r0.c,
        w = Math.hypot(H.r0.hx, H.r0.hy) + 1;
      WCOL.each(c[0] - w, c[1] - w, c[0] + w, c[1] + w, (s, A) => {
        const e = [A[s * 4], A[s * 4 + 1], A[s * 4 + 2], A[s * 4 + 3]];
        if (nah(e[0], e[1]) && nah(e[2], e[3])) H.wand.push([s, e]);
      });
    }
    for (const [s, e] of H.wand) WCOL.stelleWand(s, aus ? null : [...L.f(e[0], e[1]), ...L.f(e[2], e[3])]);
  }
  // ---------------- called by gbau/gb_bestand.js for every change of the thing ----------------
  const SPAET = new Map(); // key → when it was last changed: what costs more waits until it is let go
  function mit(H, t, L, dz, aus) {
    const bewegt = !!(t.dx || t.dy || t.da);
    if (bewegt || aus) LAGE.set(H.key, { L, dz, aus });
    else LAGE.delete(H.key);
    H.letzt = [t, L, dz, aus];
    // (its nets are not built yet: all of it once they are – they are built from the very numbers umrisse changes)
    if (stellen(H, L, dz, aus, bewegt)) {
      einzelne(H, L, dz, aus);
      umrisse(H, L, aus);
    } else S.offen++;
    S.bewegt = LAGE.size;
    S.netze = KUGEL.size;
    key = LAGE.size
      ? [...LAGE].map(([k, q]) => k + ':' + (q.aus ? 'weg' : [...q.L.f(0, 0), q.L.th].map(v => v.toFixed(3)))).join('|')
      : '';
    SPAET.set(H.key, performance.now());
  }
  let acc = 0;
  KERN.tick(dt => {
    if (!SPAET.size && !S.offen) return;
    acc += dt;
    if (acc < 0.25) return;
    acc = 0;
    if (S.offen && window.GEB && window.GEB.ready) {
      S.offen = 0;
      for (const H of HEUTE.values())
        if (H.haus && H.haus.geb && H.letzt && !STUECKE.has(H.key)) {
          mit(H, ...H.letzt);
          markDirty(true);
        }
    }
    const now = performance.now();
    for (const [k, t] of SPAET) {
      if (now - t < 400) continue;
      SPAET.delete(k);
      const H = HEUTE.get(k);
      if (!H) continue;
      if (H.haus) {
        // its fence, flower boxes, bins and lamp: built anew where it stands now
        for (const b of H.haus.b) {
          if (W.VNEAR && W.VNEAR.neu) W.VNEAR.neu(b);
          if (W.HAEUSER && W.HAEUSER.neu) W.HAEUSER.neu(b.id); // … and the way in, and what is behind its door
        }
        continue;
      }
      if (W.HOF && W.HOF.kahlNeu) W.HOF.kahlNeu();
      if (W.BWKARTE && W.BWKARTE.neu) W.BWKARTE.neu(); // … and the map round the camera, read while it stood elsewhere
      // no grass where it stands now. Back at its old place it needs none of this: there the map of what grows knows it (HOF.kahl, asked anew above) – kept as a
      // worn patch it wore the lawn all round it. (frisch: put there a moment ago, the ground round it is as it was)
      const q = LAGE.get(k);
      if (window.GRASS && window.GRASS.bare)
        window.GRASS.bare(
          'heute:' + k,
          q && !q.aus
            ? {
                c: q.L.f(H.r0.c[0], H.r0.c[1]),
                az: H.r0.az - (q.L.th * 180) / Math.PI,
                hx: H.r0.hx + 0.15,
                hy: H.r0.hy + 0.15,
                frisch: true,
              }
            : null
        );
    }
  }, 'gbau/gb_fernhaus');
  // ---------------- a ray ----------------
  const _a = new THREE.Vector3(),
    _b = new THREE.Vector3(),
    _c = new THREE.Vector3(),
    _p = new THREE.Vector3(),
    _s = new THREE.Sphere();
  // the nearest corner triangle of a building the ray meets → the distance, or -1
  function strahl(H, ray, bis) {
    const q = LAGE.get(H.key);
    if (q && q.aus) return -1;
    const c = q ? q.L.f(H.r0.c[0], H.r0.c[1]) : H.r0.c,
      [z0, z1] = H.hoch;
    _s.center.set(c[0], (z0 + z1) / 2 + (q ? q.dz : 0), -c[1]);
    _s.radius = Math.hypot(H.r0.hx, H.r0.hy, (z1 - z0) / 2) + 1.5;
    if (!ray.intersectsSphere(_s) || ray.origin.distanceTo(_s.center) - _s.radius > bis) return -1;
    let best = -1;
    const test = (P, i, j, k) => {
      if (ray.intersectTriangle(_a.fromArray(P, i * 3), _b.fromArray(P, j * 3), _c.fromArray(P, k * 3), false, _p)) {
        const d = ray.origin.distanceTo(_p);
        if (d <= bis && (best < 0 || d < best)) best = d;
      }
    };
    const T =
      STUECKE.get(H.key) || (H.haus ? haeuserStueck(H.haus) || [] : nahe(H.key)).map(([me, v0, n]) => ({ me, v0, n }));
    for (const s of T) {
      if (s.dran) continue;
      const g = s.me.geometry,
        P = g.attributes.position.array;
      // (a net with an index: walls, four corners each – foot and top at one end, foot and top at the other)
      if (g.index)
        for (let i = s.v0; i < s.v0 + s.n; i += 4) {
          test(P, i, i + 2, i + 1);
          test(P, i + 1, i + 2, i + 3);
        }
      else for (let i = s.v0; i + 2 < s.v0 + s.n; i += 3) test(P, i, i + 1, i + 2);
    }
    return best;
  }
  const strahlNah = H =>
    function (rc, aus) {
      const d = strahl(H, rc.ray, rc.far);
      if (d >= rc.near) aus.push({ distance: d, point: rc.ray.at(d, new THREE.Vector3()), object: H.root });
    };
  // ---------------- the houses round the garden ----------------
  let HAEUSER = null; // number → { n, b: [its records], geb, c, F: its walls from above } within RAND
  // (the old school with its turret and the house with the centre's things at its wall stay: world/village_props.js built those for this one place)
  const STEHT = new Set([215, 240]);
  function haeuser() {
    if (HAEUSER) return HAEUSER;
    const VILLAGE = W.VILLAGE;
    if (!VILLAGE || !VILLAGE.ready) return new Map();
    const M = new Map(),
      teil = VILLAGE.parts;
    for (const b of VILLAGE.bld) {
      // (a house of the centre built of several parts is one)
      const p = teil && teil.get(b.id),
        n = p ? p.of : b.id;
      let T = M.get(n);
      if (!T) M.set(n, (T = { n, b: [], geb: false }));
      T.b.push(b);
    }
    const G = window.GEB;
    if (G && G.bld) for (const b of G.bld) M.set(b.id, { n: b.id, b: [b], geb: true });
    for (const [n, T] of M) {
      T.F = kanten(T);
      const x = T.F.map(e => (e[0] + e[2]) / 2),
        y = T.F.map(e => (e[1] + e[3]) / 2);
      T.c = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
      if (!T.F.length || STEHT.has(n) || Math.hypot(T.c[0] - MITTE[0], T.c[1] - MITTE[1]) > RAND) M.delete(n);
    }
    // (kept once the buildings of gebaeude/gebaeude.js are in the list too – or there are none)
    if (!G || !G.on || (G.bld && G.bld.length) || G.err) HAEUSER = M;
    return M;
  }
  // its walls from above: [[ax, ay, bx, by] …]
  const kanten = T =>
    T.b.flatMap(b => (T.geb ? b.F.map(f => [f[0], f[1], f[2], f[3]]) : b.fac.map(f => [f.ax, f.ay, f.bx, f.by])));
  const RICHTUNG = [
    'nördlich',
    'nordöstlich',
    'östlich',
    'südöstlich',
    'südlich',
    'südwestlich',
    'westlich',
    'nordwestlich',
  ];
  function name(T) {
    const b = T.b[0],
      typ = T.geb ? b.k : b.typ,
      art = T.geb
        ? typ === 0
          ? 'Wohnhaus'
          : typ === 1
            ? b.A >= 350
              ? 'Halle'
              : 'Scheune'
            : typ === 2
              ? b.r === 0 && b.A >= 14 && b.A <= 120
                ? 'Garage'
                : 'Schuppen'
              : 'Nebengebäude'
        : typ === 0
          ? 'Wohnhaus'
          : typ === 1
            ? 'Scheune'
            : 'Nebengebäude',
      dx = T.c[0] - MITTE[0],
      dy = T.c[1] - MITTE[1],
      r = RICHTUNG[Math.round((((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360) / 45) % 8];
    return `${art}, ${Math.max(10, Math.round(Math.hypot(dx, dy) / 10) * 10)} m ${r}`;
  }
  function an(n) {
    const k = 'haus:' + n;
    if (HEUTE.has(k)) return HEUTE.get(k);
    const T = haeuser().get(+n);
    if (!T) return null;
    // the footprint along its longest wall
    let e = T.F[0];
    for (const f of T.F) if (Math.hypot(f[2] - f[0], f[3] - f[1]) > Math.hypot(e[2] - e[0], e[3] - e[1])) e = f;
    const l = Math.hypot(e[2] - e[0], e[3] - e[1]) || 1,
      u = [(e[2] - e[0]) / l, (e[3] - e[1]) / l],
      v = [-u[1], u[0]],
      us = [],
      vs = [];
    for (const f of T.F)
      for (const [x, y] of [
        [f[0], f[1]],
        [f[2], f[3]],
      ]) {
        us.push(x * u[0] + y * u[1]);
        vs.push(x * v[0] + y * v[1]);
      }
    const u0 = Math.min(...us),
      u1 = Math.max(...us),
      v0 = Math.min(...vs),
      v1 = Math.max(...vs),
      um = (u0 + u1) / 2,
      vm = (v0 + v1) / 2,
      c = [u[0] * um + v[0] * vm, u[1] * um + v[1] * vm],
      foot = Math.min(...T.b.map(b => (T.geb ? (b.zmin ?? b.z0 ?? 0) : b.foot))),
      top = Math.max(...T.b.map(b => (T.geb ? (b.z0 ?? 0) + (b.h || 6) : b.foot + b.top)));
    // the box in the garden's own list, if it is near enough for one (world/ratscher.js)
    const i = COL.findIndex(
        q => q && q[6] === 'house' && q[9] && Math.hypot(q[9].cx - c[0], q[9].cy - c[1]) < Math.max(1.5, (u1 - u0) / 4)
      ),
      root = new THREE.Group();
    root.name = 'heute:' + k;
    root.userData.heute = k;
    const H = {
      key: k,
      name: name(T),
      art: 'bau',
      root,
      c: c.slice(),
      r0: { c, az: (Math.atan2(u[0], u[1]) * 180) / Math.PI, hx: (u1 - u0) / 2, hy: (v1 - v0) / 2 },
      col: i < 0 ? [0, 0] : [i, i + 1],
      walk: [0, 0],
      seats: [],
      fest: false,
      nachbar: true,
      haus: T,
      fuss: T.F,
      hoch: [foot, top],
      neigh: [],
      glb: [],
      teile: [],
    };
    H.mit = (t, L, dz, aus) => mit(H, t, L, dz, aus);
    HEUTE.set(k, H);
    return H;
  }
  function lade(obj) {
    if (!obj || typeof obj !== 'object') return;
    for (const k of Object.keys(obj)) if (/^haus:\d+$/.test(k)) an(+k.slice(5));
  }
  function treffer(rc) {
    let best = null,
      weit = Math.min(rc.far, RAND + 400);
    for (const [n, T] of haeuser()) {
      const H = HEUTE.get('haus:' + n) || probe(T),
        d = strahl(H, rc.ray, weit);
      if (d >= rc.near) {
        weit = d;
        best = n;
      }
    }
    if (best == null) return null;
    const H = an(best);
    return H ? { id: H.key, distance: weit } : null;
  }
  // (what strahl needs of a house that is no thing of today yet)
  const PROBE = new Map();
  function probe(T) {
    let q = PROBE.get(T.n);
    if (!q) {
      const xs = T.F.flatMap(f => [f[0], f[2]]),
        ys = T.F.flatMap(f => [f[1], f[3]]),
        z0 = Math.min(...T.b.map(b => (T.geb ? (b.zmin ?? b.z0 ?? 0) : b.foot))),
        z1 = Math.max(...T.b.map(b => (T.geb ? (b.z0 ?? 0) + (b.h || 6) : b.foot + b.top))) + 4;
      q = {
        key: 'haus:' + T.n,
        haus: T,
        hoch: [z0, z1],
        r0: {
          c: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
          hx: (Math.max(...xs) - Math.min(...xs)) / 2,
          hy: (Math.max(...ys) - Math.min(...ys)) / 2,
        },
      };
      if (!T.geb || (window.GEB && window.GEB.ready)) PROBE.set(T.n, q); // (built: from here on its height is known)
    }
    return q;
  }
  const drin = (F, x, y) => {
    let c = false;
    for (const [ax, ay, bx, by] of F) if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
    return c;
  };
  // a point back to where it was before the building was put right
  function alt(k, x, y) {
    const q = LAGE.get(k);
    if (!q || q.aus) return [x, y];
    const o = q.L.f(0, 0),
      co = Math.cos(q.L.th),
      si = Math.sin(q.L.th),
      a = x - o[0],
      b = y - o[1];
    return [a * co + b * si, -a * si + b * co];
  }
  function bei(x, y) {
    let best = null;
    for (const H of HEUTE.values()) {
      if (!H.nachbar || H.haus || (LAGE.get(H.key) || {}).aus) continue;
      const [ax, ay] = alt(H.key, x, y),
        a = (H.r0.az * Math.PI) / 180,
        dx = ax - H.r0.c[0],
        dy = ay - H.r0.c[1],
        u = dx * Math.sin(a) + dy * Math.cos(a),
        v = -dx * Math.cos(a) + dy * Math.sin(a),
        g = H.r0.hx * H.r0.hy;
      if (Math.abs(u) < H.r0.hx + 0.3 && Math.abs(v) < H.r0.hy + 0.3 && (!best || g < best.g)) best = { k: H.key, g };
    }
    if (best) return best.k;
    if (Math.hypot(x - MITTE[0], y - MITTE[1]) > RAND + 40) return null;
    for (const [n, T] of haeuser()) {
      const k = 'haus:' + n;
      if ((LAGE.get(k) || {}).aus) continue;
      const p = alt(k, x, y);
      if (drin(T.F, p[0], p[1])) return an(n) ? k : null;
    }
    return null;
  }
  // Hubert's and Ronald's: the corners of the net answer the ray, not the meshes of a group
  for (const H of HEUTE.values())
    if (H.nachbar && !H.mit) {
      H.mit = (t, L, dz, aus) => mit(H, t, L, dz, aus);
      H.root.raycast = strahlNah(H);
    }
  return {
    S,
    RAND,
    LAGE,
    mit,
    treffer,
    bei,
    lade,
    an,
    alt,
    haeuser,
    stuecke: k => STUECKE.get(k) || null,
    get key() {
      return key;
    },
  };
})();
window.GBHAUS = GBHAUS;
