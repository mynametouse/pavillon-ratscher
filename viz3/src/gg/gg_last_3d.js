// ===================== natur-last 5: the show „Härtetest“ in the garden – snow on the roof, timbers that bend, the storm (GGLAST3D) =====================
// Stand-ins of the chosen building in its own group, built once from the same parts (GB3D.geoOf) and moved point by point: the roof sinks with
// its rafters, the walls bulge where the roof pushes them, the timbers that carry change from calm to critical, the snow grows on the skin of
// the roof; in the storm the building shakes, its covering flutters and – when nothing holds it – it lets go of the ground for a moment.
//   buehne(L, R, alt) → { stelle(st), wo(p) → site point, weg(), stat } · st: { schnee 0 … 1, holz, boe 0 … 1, los, t, sturm, neu 0 … 1 }
//   alt: the building before a strengthening – what it did not have glows while neu > 0
// Costs only while it is shown; one mesh per material of the skin, one per kind of timber (their colours are uniforms of one program). Nothing of
// the building itself is touched: its meshes rest (visible false) and are back as they were with weg().
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { plain } from '../core/assets.js';
import { DOORS } from '../core/geo.js';
import { warmUp } from '../render/render.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGLASTREIN as R0 } from './gg_last_rein.js';
export const GGLAST3D = (() => {
  const M = {}; // the show's own materials, made at first use, kept
  const mat = (k, o) => M[k] || (M[k] = plain(o));
  const klar = () =>
      mat('klar', { color: 0xdfe6ea, roughness: 0.6, transparent: true, opacity: 0.1, depthWrite: false }),
    schnee = () => mat('schnee', { color: 0xf3f6fa, roughness: 0.97 }),
    schneeKlar = () =>
      mat('schneeKlar', { color: 0xf3f6fa, roughness: 0.9, transparent: true, opacity: 0.36, depthWrite: false });
  const eis = () =>
    mat('eis', { color: 0xdcebf6, roughness: 0.12, transparent: true, opacity: 0.74, depthWrite: false });
  const S = { builds: 0, ms: 0, msBild: 0, punkte: 0, netze: 0 };
  const GOLD = 0xffa52c, // what is new glows
    NAH = 2.6; // m before the eye that stay clear of flying leaves and snow
  const V3 = THREE.Vector3;
  function topf() {
    return { P: [], N: [], U: [], D: [], h: [], f: [] };
  }
  function netz(T, m, o = {}) {
    const g = new THREE.BufferGeometry(),
      p = new THREE.BufferAttribute(new Float32Array(T.P), 3);
    if (!o.fest) p.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', p);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(T.N), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T.U), 2));
    if (T.I) g.setIndex(T.I);
    const x = new THREE.Mesh(g, m);
    x.frustumCulled = false;
    x.castShadow = o.schatten !== false;
    x.receiveShadow = o.schatten !== false;
    if (o.reihe) x.renderOrder = o.reihe;
    S.punkte += T.P.length / 3;
    S.netze++;
    return x;
  }
  function buehne(L, R, alt = null) {
    const t0 = performance.now();
    S.punkte = S.netze = 0;
    const B = R.B || L.B, // (every part with its name)
      o = B.o,
      F = R0.feld(R, B),
      U = R0.ueberhoehung(R),
      W = R.form.wind || { d: [1, 0], kante: 1 },
      halt = R.ganz.find(e => e.id === 'halt'),
      z0 = B.facts.geschlossen ? 0.12 : 0.06,
      hT = Math.max(1.5, B.facts.wand || o.h),
      group = new THREE.Group(),
      kipp = new THREE.Group(), // everything that may let go of the ground
      out = [0, 0, 0],
      BEWEGT = []; // { mesh, basis, D, h, f, haut, glas, m }
    group.name = 'gglast:' + L.it.id;
    group.add(kipp);
    const FEST = new Map(),
      HAUT = new Map(),
      TRAG = new Map(),
      nimm = (map, k, m) => {
        if (!map.has(k)) map.set(k, Object.assign(topf(), { m }));
        return map.get(k);
      };
    const rand = R.last.rand,
      DA = alt ? new Set(alt.parts.map(R0.teilKey)) : null,
      istNeu = p => !!DA && !DA.has(R0.teilKey(p)),
      LINIEN = new Set(R.form.linien.map(l => l.p));
    let ankerNeu = false;
    // ---- the parts ----
    for (const p of B.parts) {
      const g = GB3D.geoOf(p),
        A = g.attributes;
      if (!A.position.count || A.color) {
        g.dispose();
        continue;
      }
      if (R0.amBoden(p)) {
        const an = p.bt === 'Windanker' || p.bt === 'Ankerband',
          T = nimm(FEST, an ? 'anker' : p.m, p.m);
        if (an && istNeu(p)) ankerNeu = true;
        for (const v of A.position.array) T.P.push(v);
        for (const v of A.normal.array) T.N.push(v);
        for (const v of A.uv.array) T.U.push(v);
        g.dispose();
        continue;
      }
      g.computeBoundingBox();
      const bb = g.boundingBox,
        fein = R0.schritt(p, {
          lang: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z),
          hoch: bb.max.y,
          ax: R.form.ax,
          linie: LINIEN.has(p),
          schub: !!R.form.schub,
        });
      let E = { P: A.position.array, N: A.normal.array, U: A.uv.array };
      if (fein) E = R0.feiner(E.P, E.N, E.U, fein.q, fein.w);
      const tr = R0.TRAGT.has(p.bt) && !/glas/.test(p.m),
        AW = tr ? R.form.teil.get(p) || [] : [],
        frisch = tr && istNeu(p),
        T = tr ? nimm(TRAG, R0.schluessel(AW) + (frisch ? '|neu' : ''), p.m) : nimm(HAUT, p.m, p.m),
        deck = p.bt === 'Deckung' || p.bt === 'Firstabdeckung';
      if (tr) {
        T.AW = AW;
        T.neu = frisch;
      }
      for (let i = 0; i < E.P.length; i += 3) {
        const x = E.P[i],
          y = -E.P[i + 2],
          z = E.P[i + 1];
        T.P.push(x, z, -y);
        T.N.push(E.N[i], E.N[i + 1], E.N[i + 2]);
        F(p, x, y, z, out);
        T.D.push(out[0] * U.f, out[2] * U.f, -out[1] * U.f);
        T.h.push(R0.klemm((z - z0) / (hT - z0), 0, 1.5));
        const d = deck ? Math.min(x - rand[0], rand[1] - x, y - rand[2], rand[3] - y) : 9;
        T.f.push(d < 0.55 ? (1 - Math.max(0, d) / 0.55) ** 2 : 0);
      }
      for (let i = 0; i < E.U.length; i++) T.U.push(E.U[i]);
      g.dispose();
    }
    // ---- the door leaves hang in the wall: copies that move with it ----
    const inv = L.group.matrixWorld.clone().invert(),
      TUER = [];
    for (const k of L.doors) {
      const D = DOORS[k];
      if (!D || !D.group.visible) continue;
      D.group.updateMatrixWorld(true);
      D.group.traverse(x => {
        if (!x.isMesh || !x.geometry.attributes.position || Array.isArray(x.material)) return;
        const c = x.geometry.clone(),
          n = c.index ? c.toNonIndexed() : c;
        if (n !== c) c.dispose();
        n.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld));
        const A = n.attributes,
          T = nimm(HAUT, 'tuer:' + x.material.uuid, null);
        T.mat = x.material;
        const N = A.position.count,
          sp = { ph: 6, bt: 'Tür' };
        for (let i = 0; i < N; i++) {
          const X = A.position.getX(i),
            Y = A.position.getY(i),
            Z = A.position.getZ(i);
          T.P.push(X, Y, Z);
          if (A.normal) T.N.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i));
          else T.N.push(0, 0, 1);
          if (A.uv) T.U.push(A.uv.getX(i), A.uv.getY(i));
          else T.U.push(0, 0);
          F(sp, X, -Z, Y, out);
          T.D.push(out[0] * U.f, out[2] * U.f, -out[1] * U.f);
          T.h.push(R0.klemm((Y - z0) / (hT - z0), 0, 1.5));
          T.f.push(0);
        }
        n.dispose();
      });
      TUER.push(D);
    }
    const dazu = (T, m, x) => {
      const mesh = netz(T, m, x);
      kipp.add(mesh);
      BEWEGT.push({
        mesh,
        basis: new Float32Array(T.P),
        D: new Float32Array(T.D),
        h: new Float32Array(T.h),
        f: T.f.some(v => v > 0) ? new Float32Array(T.f) : null,
        ...x,
      });
      return mesh;
    };
    let anker = null;
    for (const [k, T] of FEST) {
      const x = netz(T, k === 'anker' ? mat('t:anker', { color: 0x9aa1a4, roughness: 0.6 }) : GB3D.mat(T.m, o), {
        fest: true,
      });
      if (k === 'anker') anker = x;
      group.add(x);
    }
    for (const T of HAUT.values()) {
      const glas = T.m === 'glas' || T.m === 'dach_glas',
        haut = !T.m || R0.haut(T.m); // (a door leaf has its own material)
      dazu(T, T.mat || GB3D.mat(T.m, o), { haut, glas, schatten: !glas, reihe: glas ? 2 : 0 });
    }
    // the timbers: one material each, their colour follows how far they are used
    const HOLZ = new THREE.Color(0xc9a56f),
      FARB = [];
    let nr = 0;
    for (const T of TRAG.values()) {
      const m = mat('t:' + nr++, { color: 0xc9a56f, roughness: 0.78 });
      m.color.copy(HOLZ);
      m.emissiveIntensity = 0;
      m.emissive.setHex(GOLD);
      dazu(T, m, { holz: true });
      FARB.push({ m, L: T.AW, neu: T.neu });
    }
    // ---- the snow on the roof's skin ----
    const SCHNEE = [],
      OBEN = [], // where snow lies: { a0, a1, b0, b1, zo }
      ax = R.form.ax,
      // st: it lies on something on the ground (a barrel, a step) – that does not move, a and b are x and y; f: how high there
      // auf(a, b): a place on a plane of any slope and turn (a building from the kit)
      leg = (E, bg, { st = false, f = 1, auf = null } = {}) => {
        const T = topf(),
          up = [];
        for (let i = 0; i < E.P.length; i += 3) {
          const a = E.P[i],
            b = E.P[i + 1],
            [x, y, z] = auf ? auf(a, b) : st || ax === 'x' ? [a, b, E.P[i + 2]] : [b, a, E.P[i + 2]];
          T.P.push(x, z, -y);
          if (st) out[0] = out[1] = out[2] = 0;
          else F({ ph: 5, bt: 'Deckung', bg }, x, y, z, out);
          T.D.push(out[0] * U.f, out[2] * U.f, -out[1] * U.f);
          T.h.push(st ? 0 : R0.klemm((z - z0) / (hT - z0), 0, 1.5));
          up.push(E.H[i / 3] * f);
          T.U.push(a, b);
        }
        T.N = new Array(T.P.length).fill(0);
        // (the frame may be mirrored: the faces look up)
        const I = E.I.slice();
        const q = I.slice(0, 3).map(i => new V3(T.P[3 * i], T.P[3 * i + 1], T.P[3 * i + 2]));
        if (q[1].sub(q[0]).cross(q[2].sub(q[0])).y < 0)
          for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
        T.I = I;
        const mesh = netz(T, schnee());
        // its normals: those of the snow lying there in full
        const p = mesh.geometry.attributes.position;
        for (let i = 0; i < up.length; i++) p.setY(i, T.P[3 * i + 1] + up[i] * R.last.hoch);
        mesh.geometry.computeVertexNormals();
        for (let i = 0; i < up.length; i++) p.setY(i, T.P[3 * i + 1]);
        mesh.visible = false;
        (st ? group : kipp).add(mesh);
        SCHNEE.push({
          mesh,
          basis: new Float32Array(T.P),
          D: new Float32Array(T.D),
          h: new Float32Array(T.h),
          up: new Float32Array(up),
          st,
        });
      },
      // icicles at the lower edge of a face – at the gutter, where there is one
      eisig = (p, b, z) => {
        const ri = B.parts.find(
            q =>
              q.bt === 'Dachrinne' && q.t === 'pipe' && Math.abs(q.c[ax === 'x' ? 1 : 0] - b) < 0.2 && q.c[2] < z + 0.1
          ),
          s = Math.sign(b) || 1,
          E = R0.zapfen({
            a0: p.a0,
            a1: p.a1,
            b: ri ? ri.c[ax === 'x' ? 1 : 0] + s * (ri.r - 0.008) : b,
            z: ri ? ri.c[2] : z - 0.02,
            k: (L.it.id % 7) + s,
          }),
          T = topf(),
          up = [];
        if (!E.P.length) return;
        for (let i = 0; i < E.P.length; i += 3) {
          const [a, c, y] = [E.P[i], E.P[i + 1], E.P[i + 2]],
            [na, nb, nz] = [E.N[i], E.N[i + 1], E.N[i + 2]],
            q = ax === 'x' ? [a, c] : [c, a];
          T.P.push(q[0], y, -q[1]);
          T.N.push(ax === 'x' ? na : nb, nz, -(ax === 'x' ? nb : na));
          F({ ph: 5, bt: 'Deckung', bg: p.bg }, q[0], q[1], y, out);
          T.D.push(out[0] * U.f, out[2] * U.f, -out[1] * U.f);
          T.h.push(R0.klemm((y - z0) / (hT - z0), 0, 1.5));
          T.U.push(0, 0);
          up.push(-E.L[i / 3] / R.last.hoch);
        }
        const mesh = netz(T, eis(), { schatten: false, reihe: 1 });
        mesh.visible = false;
        kipp.add(mesh);
        SCHNEE.push({
          mesh,
          basis: new Float32Array(T.P),
          D: new Float32Array(T.D),
          h: new Float32Array(T.h),
          up: new Float32Array(up),
          eis: true,
        });
      };
    // a building from the kit: its areas lie anyhow, and a deck may be half under a roof
    if (R.last.hoch > 0.01 && R.frei)
      R.form.schnee.forEach((k, n) => {
        const auf = (a, b) => [0, 1, 2].map(i => k.o[i] + k.u[i] * a + k.v[i] * b),
          E = R0.decke({ a0: -k.hu, a1: k.hu, b0: -k.hv, b1: k.hv, zo: () => 0, k: n + 1 });
        E.H = E.H.map((h, i) => {
          const q = auf(E.P[3 * i], E.P[3 * i + 1]);
          let da = 0;
          for (const [p, r] of [
            [0, 0],
            [0.14, 0],
            [-0.14, 0],
            [0, 0.14],
            [0, -0.14],
          ])
            da += k.frei(q[0] + p, q[1] + r, q[2]) ? 0.2 : 0;
          return h * da;
        });
        leg(E, '', { auf });
        OBEN.push({ a0: -k.hu, a1: k.hu, b0: -k.hv, b1: k.hv, auf });
      });
    else if (R.last.hoch > 0.01) {
      // (a room at a gable has its roof from panes and bars: there the snow lies on the rafters' faces)
      const giebel = B.facts.anbau && B.facts.anbau.form === 'giebel',
        D = giebel
          ? R.form.flaechen.map(f => ({
              a0: f.a0 - 0.05,
              a1: f.a1 + 0.05,
              bg: f.bg,
              poly: [0, 0, ...[f.oben[1], f.oben[0]].map(q => [q[0], q[1] + 0.035])],
            }))
          : B.parts.filter(p => p.bt === 'Deckung' && p.t === 'prism');
      for (const p of D) {
        const Q = p.poly,
          [b0, b1] = [Q[3][0], Q[2][0]],
          [u, v] = [Q[3][1], Q[2][1]],
          zo = b => u + ((v - u) * (b - b0)) / (b1 - b0),
          paar = D.length > 1 || (R.last.sprung && true);
        OBEN.push({ a0: p.a0, a1: p.a1, b0, b1, zo });
        leg(
          R0.decke({
            a0: p.a0,
            a1: p.a1,
            b0,
            b1,
            zo,
            offen: [paar && u > v ? 0 : 1, paar && v > u ? 0 : 1, 1, 1],
            k: L.it.id % 7,
          }),
          p.bg
        );
        eisig(p, u < v ? b0 : b1, Math.min(u, v));
      }
      // snow on the rain barrel and on the step before the door too
      const FASS = B.parts
        .filter(p => p.bt === 'Regentonne' && p.t === 'pipe' && p.r > 0.2)
        .sort((x, y) => y.c[2] - x.c[2])
        .filter((p, i, L) => L.findIndex(q => Math.hypot(q.c[0] - p.c[0], q.c[1] - p.c[1]) < 0.1) === i);
      for (const p of FASS) leg(R0.haube(p.c[0], p.c[1], p.c[2] + p.len / 2, p.r), '', { st: true, f: 0.34 });
      for (const p of B.parts.filter(q => q.bt === 'Trittstufe' && q.t === 'box').slice(0, 3)) {
        const [a0, a1, b0, b1, , z] = p.a;
        leg(R0.decke({ a0, a1, b0, b1, zo: () => z, q: 0.1, r: 0.09, k: a0 }), '', { st: true, f: 0.24 });
      }
      if (!D.length)
        for (const p of B.parts.filter(q => q.bt === 'Auflageholz')) {
          const a = p.a;
          OBEN.push({ a0: a[0], a1: a[1], b0: a[2], b1: a[3], zo: () => a[5] });
          leg(
            R0.decke({
              a0: a[0] - 0.09,
              a1: a[1] + 0.09,
              b0: a[2],
              b1: a[3],
              zo: () => a[5],
              q: 0.09,
              k: a[0],
              r: 0.11,
            }),
            'a'
          );
        }
    }
    // ---- a wind sock on the roof tells how hard it blows and from where ----
    const SACK = windsack(R, B, W.d);
    if (SACK) kipp.add(SACK.g);
    const LAUB = blaetter(R, B, W.d);
    group.add(LAUB.mesh);
    const STAUB = OBEN.length ? staub(R, OBEN, ax, W.d) : null;
    if (STAUB) kipp.add(STAUB.mesh);
    // … and a tarpaulin hung between the posts of an open roof beats in the gusts
    const PLANE = B.facts.geschlossen || R.frei ? null : plane(B, W.d);
    if (PLANE) kipp.add(PLANE.mesh);
    // ---- in place: the building's own meshes rest ----
    const war = new Map(),
      INNEN = []; // its furniture stays, and goes along when the house lets go of the ground
    for (const c of L.group.children) {
      if (/^gginnen:/.test(c.name)) {
        INNEN.push({ c, p: c.position.clone(), q: c.quaternion.clone() });
        continue;
      }
      war.set(c, c.visible);
      c.visible = false;
    }
    let geht = false;
    for (const D of TUER) D.group.visible = false;
    L.group.add(group);
    // the translucent look and the snow compiled before they are first seen
    const probe = new THREE.Group(),
      box = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    for (const m of [klar(), schnee(), schneeKlar(), eis(), ...FARB.map(f => f.m).slice(0, 1)]) {
      const x = new THREE.Mesh(box, m);
      x.castShadow = x.receiveShadow = true;
      probe.add(x);
    }
    warmUp(probe);
    box.dispose();
    S.builds++;
    S.ms = +(performance.now() - t0).toFixed(1);
    // ---------------------------------------------------------------- one picture ----------------------------------------------------------------
    const dW = [W.d[0], -W.d[1]], // the storm's way in three's x and z
      eS = R.ganz.filter(e => e.id.startsWith('steif')).reduce((m, e) => Math.max(m, e.eta), 0),
      weit = B.facts.geschlossen ? 0.014 : 0.025 + 0.055 * Math.min(2.2, eS), // how far the eaves sway in the full gust (drawn)
      achse = new V3(0, 1, 0).cross(new V3(dW[0], 0, dW[1])),
      E0 = new V3(dW[0] * W.kante, z0, dW[1] * W.kante),
      Qk = new THREE.Quaternion(),
      C = new THREE.Color(),
      AUGE = new V3();
    let holzWar = null,
      zuletzt = '';
    function setze(X, s, sw, sx, sz, t, fl, hoch) {
      const { basis, D, h } = X,
        p = X.mesh.geometry.attributes.position,
        a = p.array,
        n = basis.length;
      if (X.up) {
        const u = X.up;
        for (let i = 0, j = 0; i < n; i += 3, j++) {
          const k = h[j] * sw;
          a[i] = basis[i] + D[i] * s + k * sx;
          a[i + 1] = basis[i + 1] + D[i + 1] * s + u[j] * hoch;
          a[i + 2] = basis[i + 2] + D[i + 2] * s + k * sz;
        }
      } else if (X.f && fl > 0) {
        const f = X.f;
        for (let i = 0, j = 0; i < n; i += 3, j++) {
          const k = h[j] * sw,
            w = f[j] ? f[j] * fl * (0.55 + 0.45 * Math.sin(t * 31 + basis[i] * 5.1 + basis[i + 2] * 3.7)) : 0;
          a[i] = basis[i] + D[i] * s + k * sx;
          a[i + 1] = basis[i + 1] + D[i + 1] * s + w;
          a[i + 2] = basis[i + 2] + D[i + 2] * s + k * sz;
        }
      } else
        for (let i = 0, j = 0; i < n; i += 3, j++) {
          const k = h[j] * sw;
          a[i] = basis[i] + D[i] * s + k * sx;
          a[i + 1] = basis[i + 1] + D[i + 1] * s;
          a[i + 2] = basis[i + 2] + D[i + 2] * s + k * sz;
        }
      p.needsUpdate = true;
    }
    function stelle(st) {
      const t1 = performance.now(),
        s = st.schnee,
        v = st.boe || 0,
        t = st.t || 0,
        // leaning with the wind, and shaking round that
        sw = v > 0.02 ? weit * (0.7 * v * v + 0.3 * v * Math.sin(t * 9.1) * (0.6 + 0.4 * Math.sin(t * 2.3))) : 0,
        fl = v > 0.25 ? 0.035 * (v - 0.25) : 0,
        key = s.toFixed(3) + (sw || fl ? '|' + t : '');
      if (key !== zuletzt) {
        zuletzt = key;
        for (const X of BEWEGT) setze(X, s, sw, dW[0], dW[1], t, fl, 0);
      }
      for (const X of SCHNEE) {
        // (icicles come when it has lain a while)
        const k = X.eis ? R0.klemm((s - 0.4) / 0.6, 0, 1) : s;
        X.mesh.visible = k > 0.012;
        if (X.mesh.visible) setze(X, s, sw, dW[0], dW[1], t, 0, R.last.hoch * k);
      }
      // the skin translucent or not
      const holz = !!st.holz;
      if (holz !== holzWar) {
        holzWar = holz;
        for (const X of BEWEGT)
          if (X.haut) {
            if (!X.mat0) X.mat0 = X.mesh.material;
            X.mesh.material = holz ? klar() : X.mat0;
            X.mesh.castShadow = X.mesh.receiveShadow = !holz;
            X.mesh.renderOrder = holz ? 3 : 0;
          }
        for (const X of SCHNEE) {
          if (X.eis || X.st) continue;
          X.mesh.material = holz ? schneeKlar() : schnee();
          X.mesh.castShadow = X.mesh.receiveShadow = !holz;
          X.mesh.renderOrder = holz ? 4 : 0;
        }
      }
      // colours: from bare wood to what the timber has to bear; what has just been built in glows, breathing
      const glut = (st.neu || 0) * (0.6 + 0.35 * Math.sin(t * 5.5));
      for (const f of FARB) {
        const e = R0.genutzt(f.L, s, v);
        C.setHex(R0.hex(R0.farbe(e)));
        f.m.color.copy(HOLZ).lerp(C, (st.farbe ?? 1) * (e > 0 ? 1 : 0.35));
        if (f.neu && glut) f.m.color.lerp(C.setHex(GOLD), 0.8 * st.neu);
        f.m.emissiveIntensity = f.neu ? glut : 0;
      }
      if (anker) {
        const e = halt ? halt.eta * v * v : 0,
          m = anker.material;
        C.setHex(R0.hex(R0.farbe(e)));
        m.color.setHex(0x9aa1a4).lerp(C, v > 0.1 ? 0.8 : 0);
        m.emissive.setHex(GOLD);
        m.emissiveIntensity = ankerNeu ? glut : 0;
      }
      // it lets go of the ground: tips, lifts, slides – as far as one must see it
      const los = st.los || 0,
        wie = halt ? halt.wie : '';
      let dreh = 0,
        hoch = 0,
        schub = 0;
      if (wie === 'kippen') dreh = 0.12 * los * (0.85 + 0.15 * Math.sin(t * 6));
      else if (wie === 'abheben') {
        hoch = 0.13 * los * (0.8 + 0.2 * Math.sin(t * 7));
        dreh = 0.03 * los;
      } else if (wie === 'rutschen') {
        schub = 0.2 * los;
        dreh = 0.012 * los * (1 + Math.sin(t * 11));
      }
      // what holds still tugs at its anchors in the hardest gust
      if (!los && v > 0.7) dreh = 0.0016 * (v - 0.7) * (1 + Math.sin(t * 17));
      Qk.setFromAxisAngle(achse, dreh);
      kipp.quaternion.copy(Qk);
      kipp.position.copy(E0).sub(E0.clone().applyQuaternion(Qk));
      kipp.position.x += dW[0] * schub;
      kipp.position.z += dW[1] * schub;
      kipp.position.y += hoch;
      const jetzt = dreh !== 0 || hoch !== 0 || schub !== 0;
      if (jetzt || geht)
        for (const { c, p, q } of INNEN) {
          c.quaternion.copy(Qk).multiply(q);
          c.position.copy(p).applyQuaternion(Qk).add(kipp.position);
          c.updateMatrixWorld(true);
        }
      geht = jetzt;
      if (SACK) SACK.takt(v, t, !!st.sturm);
      // (nothing flies right before the eye: it would be as large as a door)
      AUGE.copy(cam.position);
      group.worldToLocal(AUGE);
      LAUB.takt(v, t, !!st.sturm, AUGE);
      if (STAUB) STAUB.takt(st.sturm ? st.ts || 0 : -1, t, AUGE);
      if (PLANE) PLANE.takt(v, t);
      S.msBild = +(performance.now() - t1).toFixed(2);
    }
    const _p = new V3();
    // a place of the building (its own frame) now, as a site point
    function wo(q) {
      _p.set(q[0], q[2], -q[1]);
      kipp.updateWorldMatrix(true, false);
      _p.applyMatrix4(kipp.matrixWorld);
      return [_p.x, -_p.z, _p.y];
    }
    function weg() {
      for (const [c, v] of war) c.visible = v;
      for (const D of TUER) D.group.visible = true;
      for (const { c, p, q } of INNEN) {
        c.position.copy(p);
        c.quaternion.copy(q);
        c.updateMatrixWorld(true);
      }
      if (group.parent) group.parent.remove(group);
      group.traverse(x => {
        if (x.isMesh) x.geometry.dispose();
      });
    }
    return { group, stelle, wo, weg, U, stat: { punkte: S.punkte, netze: S.netze, ms: S.ms } };
  }
  // red and white, half a metre long: hangs at rest, stands out straight in the full gust
  function windsack(R, B, d) {
    const F = R.form.flaechen;
    if (!F.length) return null;
    const r = R.last.rand,
      g = new THREE.Group(),
      top = (B.facts.first || 2.5) + 0.02,
      // on the windward end of the ridge (or the high edge)
      x = d[0] ? -d[0] * (Math.abs(d[0] > 0 ? r[0] : r[1]) - 0.25) : (r[0] + r[1]) / 2 + 0.0,
      y = d[1] ? -d[1] * (Math.abs(d[1] > 0 ? r[2] : r[3]) - 0.25) : 0,
      mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.95, 8), GB3D.mat('stahl', B.o));
    mast.position.set(x, top + 0.38, -y);
    mast.castShadow = true;
    g.add(mast);
    const N = 6,
      M2 = 10,
      ringe = [],
      teil = k => {
        const T = { P: new Float32Array(((M2 * 6 * N) / 2) * 3), N: new Float32Array(((M2 * 6 * N) / 2) * 3) },
          ge = new THREE.BufferGeometry();
        ge.setAttribute('position', new THREE.BufferAttribute(T.P, 3).setUsage(THREE.DynamicDrawUsage));
        ge.setAttribute('normal', new THREE.BufferAttribute(T.N, 3).setUsage(THREE.DynamicDrawUsage));
        ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((T.P.length / 3) * 2), 2));
        const m = new THREE.Mesh(
          ge,
          k
            ? mat('sack1', { color: 0xf4f2ea, roughness: 0.8, side: THREE.DoubleSide })
            : mat('sack0', { color: 0xd2402c, roughness: 0.8, side: THREE.DoubleSide })
        );
        m.frustumCulled = false;
        g.add(m);
        return { T, ge };
      },
      paar = [teil(0), teil(1)],
      w = new V3(d[0], 0, -d[1]),
      q = new V3(),
      s1 = new V3(),
      s2 = new V3(),
      auf = new V3(0, 1, 0);
    const P0 = new V3(x, top + 0.84, -y);
    function takt(v, t) {
      // each ring hangs a little lower than the one before, less the harder it blows
      const c = P0.clone();
      ringe.length = 0;
      for (let i = 0; i <= N; i++) {
        const hebt = R0.klemm(1.35 * v - 0.13 * i, 0, 1),
          w1 = 0.06 * v * Math.sin(t * 13 - i * 1.3) * i;
        q.copy(w).multiplyScalar(0.05 + 0.95 * hebt);
        q.y = -(1 - hebt) * 0.95 + w1;
        q.normalize();
        s1.copy(q).cross(auf);
        if (s1.lengthSq() < 0.02) s1.set(-w.z, 0, w.x);
        s1.normalize();
        s2.copy(q).cross(s1).normalize();
        ringe.push({ c: c.clone(), r: 0.085 - 0.007 * i, s1: s1.clone(), s2: s2.clone() });
        c.addScaledVector(q, 0.105);
      }
      const ecke = (R1, k) => {
        const a = (k / M2) * Math.PI * 2;
        return R1.c
          .clone()
          .addScaledVector(R1.s1, Math.cos(a) * R1.r)
          .addScaledVector(R1.s2, Math.sin(a) * R1.r);
      };
      const n = [0, 0];
      for (let i = 0; i < N; i++) {
        const { T } = paar[i % 2];
        for (let k = 0; k < M2; k++) {
          const a = ecke(ringe[i], k),
            b = ecke(ringe[i], k + 1),
            e = ecke(ringe[i + 1], k),
            f = ecke(ringe[i + 1], k + 1);
          for (const v3 of [a, b, e, b, f, e]) {
            const j = 3 * n[i % 2]++;
            T.P[j] = v3.x;
            T.P[j + 1] = v3.y;
            T.P[j + 2] = v3.z;
            const nr = v3.clone().sub(ringe[i].c).normalize();
            T.N[j] = nr.x;
            T.N[j + 1] = nr.y;
            T.N[j + 2] = nr.z;
          }
        }
      }
      for (const { ge } of paar) {
        ge.attributes.position.needsUpdate = true;
        ge.attributes.normal.needsUpdate = true;
      }
    }
    takt(0, 0);
    return { g, takt };
  }
  // a sheet tied to the beam behind, a metre and a quarter long, loose below: hangs at rest, stands out and beats in the storm
  function plane(B, d) {
    const L = B.parts
      .filter(p => p.t === 'box' && p.bt === 'Pfette' && p.a[3] - p.a[2] < 0.3)
      .sort((a, b) => a.a[2] - b.a[2])[0];
    if (!L) return null;
    const PF = B.parts
        .filter(
          p => p.t === 'box' && p.bt === 'Pfosten' && Math.abs((p.a[2] + p.a[3]) / 2 - (L.a[2] + L.a[3]) / 2) < 0.1
        )
        .map(p => (p.a[0] + p.a[1]) / 2)
        .sort((a, b) => a - b),
      x0 = (PF[0] ?? L.a[0]) + 0.62,
      x1 = Math.min(x0 + 1.7, (PF[1] ?? L.a[1]) - 0.62),
      y = L.a[3] + 0.015,
      z = L.a[4] + 0.02;
    if (x1 - x0 < 0.7) return null;
    const n = 12,
      m = 9,
      lang = 1.25,
      g = new THREE.PlaneGeometry(x1 - x0, lang, n, m),
      p = g.attributes.position;
    p.setUsage(THREE.DynamicDrawUsage);
    const mesh = new THREE.Mesh(g, mat('plane', { color: 0x47718a, roughness: 0.55, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    const w = [d[0], -d[1]],
      quer = Math.abs(d[1]); // blowing onto it, or along it
    let war = -1;
    function takt(v, t) {
      if (v < 0.01 && war === 0) return;
      war = v < 0.01 ? 0 : 1;
      for (let j = 0; j <= m; j++) {
        const s = j / m,
          auf = Math.min(1.35, 1.9 * v * v) * (0.35 + 0.65 * quer);
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            k = j * (n + 1) + i,
            wv = 0.13 * v * s * Math.sin(t * 15 - s * 5.2 + u * 4.1) + 0.05 * v * s * Math.sin(t * 27 + u * 9),
            c = Math.cos(auf * s) * lang * s,
            h = Math.sin(auf * s) * lang * s;
          p.setXYZ(k, x0 + (x1 - x0) * u + w[0] * h * 0.9 + (1 - quer) * wv, z - c + wv * 0.6 * v, -y + w[1] * h + wv);
        }
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    }
    takt(0, 0);
    return { mesh, takt };
  }
  // the snow the storm takes off the roof: flakes that start all over it in the first three seconds and are gone downwind
  function staub(R, OBEN, ax, d) {
    const n = 150,
      P = new Float32Array(n * 9),
      ge = new THREE.BufferGeometry(),
      N = new Float32Array(P.length);
    for (let i = 0; i < N.length; i += 3) N[i + 1] = 1;
    ge.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    ge.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 6), 2));
    const mesh = new THREE.Mesh(ge, mat('staub', { color: 0xf6f9fc, roughness: 1, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.visible = false;
    const Z = (i, k) => {
        const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
        return v - Math.floor(v);
      },
      F = Array.from({ length: n }, (_, i) => {
        const O = OBEN[Math.floor(Z(i, 1) * OBEN.length)],
          a = O.a0 + (O.a1 - O.a0) * Z(i, 2),
          b = O.b0 + (O.b1 - O.b0) * Z(i, 3),
          q = O.auf ? O.auf(a, b) : ax === 'x' ? [a, b, O.zo(b)] : [b, a, O.zo(b)];
        return {
          p: [q[0], q[2] + R.last.hoch * (0.4 + 0.6 * Z(i, 4)), -q[1]],
          ab: 0.35 + 2.3 * Z(i, 5),
          v: 4 + 5 * Z(i, 6),
          r: 0.03 + 0.05 * Z(i, 7),
          h: Z(i, 8) - 0.35,
        };
      });
    function takt(ts, t, auge) {
      mesh.visible = ts > 0.3 && ts < 4.4;
      if (!mesh.visible) return;
      F.forEach((f, i) => {
        const u = ts - f.ab,
          l = f.v * u * (0.6 + 0.5 * u),
          x = f.p[0] + d[0] * l + 0.15 * Math.sin(t * 6 + i),
          y = f.p[1] + 0.9 * f.h * u + 0.12 * Math.sin(t * 8 + 2 * i),
          z = f.p[2] - d[1] * l + 0.15 * Math.cos(t * 5 + i),
          da = u > 0 && u < 1.6 && Math.hypot(x - auge.x, y - auge.y, z - auge.z) > NAH,
          r = da ? f.r * (1 - u / 1.7) : 0,
          w = t * 9 + i;
        for (let k = 0; k < 3; k++) {
          const g = w + (k * 2 * Math.PI) / 3,
            j = i * 9 + k * 3;
          P[j] = x + r * Math.cos(g);
          P[j + 1] = y + r * Math.sin(g);
          P[j + 2] = z + r * Math.sin(g * 0.7 + i);
        }
      });
      ge.attributes.position.needsUpdate = true;
    }
    return { mesh, takt };
  }
  // leaves and dust the gusts carry past: small double-sided flakes in one mesh
  function blaetter(R, B, d) {
    const n = 54,
      P = new Float32Array(n * 6 * 3),
      ge = new THREE.BufferGeometry(),
      N = new Float32Array(P.length);
    for (let i = 0; i < N.length; i += 3) N[i + 1] = 1;
    ge.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    ge.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 12), 2));
    const mesh = new THREE.Mesh(ge, mat('laub', { color: 0x8a6a35, roughness: 1, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.visible = false;
    const Z = (i, k) => {
        const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
        return v - Math.floor(v);
      },
      weit = 9 + Math.max(B.o.w, B.o.d),
      w = [d[0], -d[1]],
      q = [-w[1], w[0]];
    let s = 0,
      ta = 0;
    function takt(v, t, sturm, auge) {
      mesh.visible = sturm && v > 0.12;
      const dt = Math.min(0.1, Math.max(0, t - ta));
      ta = t;
      if (!mesh.visible) return;
      s += dt * (4 + 17 * v);
      for (let i = 0; i < n; i++) {
        const lauf = (s * (0.7 + 0.6 * Z(i, 1)) + Z(i, 2) * 2 * weit) % (2 * weit),
          a = lauf - weit,
          c = (Z(i, 3) - 0.5) * 2 * weit * 0.75 + 0.5 * Math.sin(t * 2.1 + i),
          h = 0.15 + 2.9 * Z(i, 4) ** 1.6 + 0.35 * Math.sin(t * 3.3 + i * 1.7),
          x = w[0] * a + q[0] * c,
          z = w[1] * a + q[1] * c,
          y = Math.max(0.06, h),
          r = Math.hypot(x - auge.x, y - auge.y, z - auge.z) > NAH ? 0.016 + 0.02 * Z(i, 5) : 0,
          al = t * (5 + 7 * Z(i, 6)) + i,
          ca = Math.cos(al) * r,
          sa = Math.sin(al) * r,
          l = r * 1.6,
          E = [
            [-l * w[0] - ca * q[0], sa, -l * w[1] - ca * q[1]],
            [l * w[0] - ca * q[0], sa, l * w[1] - ca * q[1]],
            [l * w[0] + ca * q[0], -sa, l * w[1] + ca * q[1]],
            [-l * w[0] + ca * q[0], -sa, -l * w[1] + ca * q[1]],
          ];
        [0, 1, 2, 0, 2, 3].forEach((e, k) => {
          const j = (i * 6 + k) * 3;
          P[j] = x + E[e][0];
          P[j + 1] = y + E[e][1];
          P[j + 2] = z + E[e][2];
        });
      }
      ge.attributes.position.needsUpdate = true;
    }
    return { mesh, takt };
  }
  return { buehne, S, M };
})();
window.GGLAST3D = GGLAST3D;
