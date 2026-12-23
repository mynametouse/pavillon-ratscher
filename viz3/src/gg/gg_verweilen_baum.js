// ===================== natur-verweilen: a hammock between two trees (GGVBAUM) =====================
// Falko, 23.12.2026: „auch tagsüber in der Hängematte liegen, die Seele baumeln lassen“ – and where else than between trees. A hammock set down so that a
// tree of today stands beyond either end (GGVREIN.zwischen: up to 3 m from the hook, near its line) needs no stand: the larch bow goes, two ropes run on
// to the trunks, a strap round each. Moved away from the trees it stands in its bow again. Lying in it one swings slower: the ropes hold higher up.
// Looked at twice a second at most, worked out only when a hammock or the trees changed; two meshes, no new material.
//   GGVBAUM.S  { haengt: how many hang between trees }   .pruefe(): look now   .wort(id, n): its name there, for the label of gg/gg_nutzen.js
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { GPLAN } from '../gplan/gplan.js';
import { GGINNEN } from './gg_innen.js';
import { GGVREIN } from './gg_verweilen_rein.js';
import { GGKOERPER } from './gg_verweilen_koerper.js';
import { GGMATTE } from './gg_verweilen_matte.js';
export const GGVBAUM = (() => {
  const V = GGVREIN,
    K = GGKOERPER,
    S = { haengt: 0, gerechnet: 0, rinde: 0 };
  const _m = new THREE.Matrix4(),
    _v = new THREE.Vector3();
  // the trees of today that can bear one: { x, y, r: the trunk at the height of a chest (garden/trees.js) }
  const baeume = () =>
    (GPLAN.site().trees || [])
      .filter(t => (t[3] || 0) > 3)
      .map(t => ({ x: t[0], y: t[1], r: Math.min(0.28, 0.06 + t[3] * 0.012) * 0.9 }));
  // The bark itself: no trunk is a straight post – it leans, forks, is thicker on one side. A few rays from the hook at the tree's own net (garden/trees.js
  // BAUMREG: which instance draws which tree of today), the first that meets wood wins.
  const RC = new THREE.Raycaster(),
    HOLZ = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), // (never drawn: rays meet both sides of the bark)
    _a = new THREE.Vector3(),
    _b = new THREE.Vector3(),
    _d = new THREE.Vector3();
  // of a tree's net only what lies 0.6 to 2.8 m above the ground: a few hundred triangles instead of all its boughs
  function brusthoehe(G, sy) {
    const P = G.attributes.position,
      I = G.index ? G.index.array : null,
      n = I ? I.length : P.count,
      idx = [];
    for (let k = 0; k < n; k += 3) {
      const [a, b, c] = I ? [I[k], I[k + 1], I[k + 2]] : [k, k + 1, k + 2],
        h = P.getY(a) * sy;
      if (h > 0.6 && h < 2.8) idx.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', P);
    g.setIndex(idx);
    if (!G.boundingSphere) G.computeBoundingSphere();
    g.boundingSphere = G.boundingSphere;
    return g;
  }
  function netze(x, y) {
    const L = [];
    for (const reg of (window.BAUMREG || new Map()).values())
      for (const [im, i] of reg.inst) {
        if (!im || !im.getMatrixAt || !im.geometry || (im.material && im.material.alphaTest > 0)) continue;
        im.getMatrixAt(i, _m);
        if (Math.abs(_m.elements[12] - x) + Math.abs(_m.elements[14] + y) > 0.6) continue;
        const M = new THREE.Mesh(
          brusthoehe(im.geometry, Math.hypot(_m.elements[4], _m.elements[5], _m.elements[6])),
          HOLZ
        );
        M.matrixAutoUpdate = false;
        M.matrixWorld.copy(im.matrixWorld).multiply(_m);
        L.push(M);
      }
    return L;
  }
  function rinde(g, e, s) {
    const t = _v.set(e.m[0], 0, -e.m[1]).applyMatrix4(g.matrixWorld),
      M = netze(t.x, -t.z);
    if (!M.length) return e;
    _a.set(s * V.HAKEN.x, V.HAKEN.z, 0).applyMatrix4(g.matrixWorld);
    for (const [quer, hoch] of [
      [0, 0],
      [0, -0.2],
      [0.12, 0],
      [-0.12, 0],
      [0.12, -0.25],
      [-0.12, -0.25],
      [0.25, -0.1],
      [-0.25, -0.1],
      [0, 0.25],
      [0.38, -0.2],
      [-0.38, -0.2],
    ]) {
      _b.set(e.m[0], e.p[2] + hoch, -e.m[1] - quer).applyMatrix4(g.matrixWorld);
      const l = _d.copy(_b).sub(_a).length();
      RC.set(_a, _d.multiplyScalar(1 / l));
      RC.near = 0.2;
      RC.far = l + 0.6;
      const H = RC.intersectObjects(M, false);
      if (!H.length) continue;
      // round the trunk at this height, twice: its middle and its thickness where the strap goes
      const c = H[0].point.clone().addScaledVector(RC.ray.direction, 0.08);
      let r = 0.1;
      for (let n = 0; n < 2; n++) {
        const P = [];
        for (let i = 0; i < 12; i++) {
          const w = (i / 12) * 2 * Math.PI;
          _d.set(Math.cos(w), 0, Math.sin(w));
          RC.set(_b.copy(c).addScaledVector(_d, 0.55), _d.clone().negate());
          RC.near = 0;
          RC.far = 0.55;
          const h = RC.intersectObjects(M, false)[0];
          if (h) P.push(h.point);
        }
        if (P.length < 6) break;
        const y = c.y;
        c.set(0, 0, 0);
        for (const p of P) c.addScaledVector(p, 1 / P.length);
        c.y = y;
        r = P.reduce((q, p) => q + Math.hypot(p.x - c.x, p.z - c.z), 0) / P.length;
      }
      r = Math.max(0.05, Math.min(0.34, r));
      // the rope meets it on the hook's side
      const p = c.clone().add(_d.set(_a.x - c.x, 0, _a.z - c.z).setLength(r)),
        inv = _m.copy(g.matrixWorld).invert();
      p.applyMatrix4(inv);
      c.applyMatrix4(inv);
      S.rinde++;
      return { p: [p.x, -p.z, p.y], m: [c.x, -c.z], r };
    }
    return e;
  }
  // a rope from the hook to the bark, two turns of it round itself at the hook; hangs through a hand's breadth on three metres
  function seil(e, s) {
    const a = [s * V.HAKEN.x, 0, V.HAKEN.z],
      l = Math.hypot(e.p[0] - a[0], e.p[1], e.p[2] - a[2]),
      P = (t, d) => ({
        p: [0, 1, 2].map(i => a[i] + (e.p[i] - a[i]) * t - (i === 2 ? 4 * t * (1 - t) * 0.012 * l * l : 0)),
        a: d,
        b: d,
        u: t,
      }),
      L = [
        K.rohr(
          [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => P(t, 0.0062)),
          [0, 1, 0.01],
          { seg: 7 }
        ),
      ];
    // … spliced: thicker for a hand's length at either end
    for (const [t0, t1] of [
      [0.01, 0.16 / l],
      [1 - 0.13 / l, 0.995],
    ])
      L.push(
        K.rohr(
          [P(t0, 0.006), P(t0 + (t1 - t0) * 0.15, 0.0105), P(t0 + (t1 - t0) * 0.85, 0.0105), P(t1, 0.006)],
          [0, 1, 0.01],
          { seg: 7 }
        )
      );
    return L.map(n => GGMATTE.KIT.feldUv(n, GGMATTE.KIT.FELD.seil));
  }
  // the strap round the trunk: a flat band, a little higher where the rope pulls it
  function gurt(e) {
    const R = [],
      w0 = Math.atan2(e.p[1] - e.m[1], e.p[0] - e.m[0]);
    for (let i = 0; i <= 22; i++) {
      const w = (i / 22) * 2 * Math.PI;
      R.push({
        p: [
          e.m[0] + Math.cos(w0 + w) * (e.r + 0.006),
          e.m[1] + Math.sin(w0 + w) * (e.r + 0.006),
          e.p[2] + 0.02 * (1 - Math.cos(w)),
        ],
        a: 0.0035,
        b: 0.024,
        u: i / 22,
      });
    }
    return GGMATTE.KIT.feldUv(K.rohr(R, [0, 0, 1], { seg: 8 }), GGMATTE.KIT.FELD.seil);
  }
  function haenge(t, Z) {
    const g = t.g,
      U = g.userData;
    for (const m of U.vwSeile || []) {
      g.remove(m);
      m.geometry.dispose();
    }
    U.vwSeile = null;
    U.vwBaum = null;
    // the stand is what reaches the ground
    for (const m of g.children) {
      if (!m.isMesh || m.userData.vwBleibt) continue;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox.min.y + m.position.y <= 0.2) m.visible = !Z;
    }
    if (Z) {
      Z = [rinde(g, Z[0], -1), rinde(g, Z[1], 1)];
      const netz = K.zusammen([...seil(Z[0], -1), ...seil(Z[1], 1)]),
        mach = (n, bleibt) => {
          const m = new THREE.Mesh(GGMATTE.KIT.geo(n), GGMATTE.KIT.stoffBunt());
          m.castShadow = m.receiveShadow = true;
          m.userData.noMerge = true;
          m.userData.vwBleibt = bleibt;
          m.name = 'matte:' + (bleibt ? 'gurt' : 'baumseil');
          g.add(m);
          return m;
        };
      // (the ropes swing with whoever lies in it: gg/gg_verweilen_matte.js draws them then; the straps stay)
      U.vwSeile = [mach(netz, false), mach(K.zusammen(Z.map(gurt)), true)];
      U.vwBaum = { H: (Z[0].p[2] + Z[1].p[2]) / 2, netz };
    }
    markDirty(true);
  }
  function pruefe() {
    let n = 0,
      B = null;
    for (const E of GGINNEN.ALL.values())
      for (const t of E.things) {
        if (t.e.d !== 'haengematte' || !t.g) continue;
        if (GGMATTE.an && GGMATTE.Z.ding === t) {
          n += t.g.userData.vwBaum ? 1 : 0;
          continue; // not while somebody lies in it
        }
        B = B || baeume();
        t.g.updateWorldMatrix(true, false);
        const sig = [
          ...t.g.matrixWorld.elements.map(v => Math.round(v * 100)),
          B.length,
          Math.round(B.reduce((s, b) => s + b.x * 3 + b.y, 0) * 10),
        ].join();
        if (t.g.userData.vwSig !== sig) {
          t.g.userData.vwSig = sig;
          S.gerechnet++;
          _m.copy(t.g.matrixWorld).invert();
          haenge(
            t,
            V.zwischen(
              B.map(b => {
                _v.set(b.x, 0, -b.y).applyMatrix4(_m);
                return { x: _v.x, y: -_v.z, r: b.r };
              })
            )
          );
        }
        if (t.g.userData.vwBaum) n++;
      }
    S.haengt = n;
  }
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 0.5) return;
    acc = 0;
    if (!GGINNEN.ALL.size) return;
    try {
      pruefe();
    } catch (e) {
      console.warn('gg/gg_verweilen_baum', e);
      acc = -20;
    }
  }, 'gg/gg_verweilen_baum');
  // what it is called while it hangs between trees
  const wort = (id, n) => {
    const t = n.d === 'haengematte' && GGINNEN.dinge(id).find(q => q.i === n.i);
    return t && t.g && t.g.userData.vwBaum ? 'Hängematte zwischen den Bäumen' : '';
  };
  return { S, pruefe, wort };
})();
window.GGVBAUM = GGVBAUM;
