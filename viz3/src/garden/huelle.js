// ===================== echt-bauen umbau (Falko, 22.12.2026: „Umbauten in jeglicher Form“): the hulls of the buildings of today as a function of their openings (HUELLE) =====================
// A building's module (garden/washhouse.js, garden/bungalow.js …) builds its walls through this one: every wall is told once as data (where
// it runs, how thick and how high it is, its openings of today, what stands before it), its layers – boards, lining, colliders – are built
// from that and remembered, and every mesh carries the name of the part it belongs to. At load that is all: the same boxes in the same
// order as before, merged by render/zmerge.js as before (which notes where in a merged mesh each part lies) – same picture, same calls.
// When a draft opens or closes something (gbau/gb_huelle.js), baue() lets the changed parts of the merged meshes go – an index over the
// same vertices, nothing copied, nothing thrown away – and builds these walls anew with their new openings: cladding, lining, colliders,
// frames, sills, shutters, door leaves with their floor and step, the studs of the frame where the wall shows them. Taken back, every mesh
// has the geometry it was built with again.
//   const H = HUELLE.haus(key, { b, g, r, stil })     a building: its descriptor, its group, its colliders' frame, how new openings look
//   W = H.wand({ id, name, run, k, a0, a1, aus, inn, zb, zf, zw, zs, traegt, last, ops, innen, aussen })   (gbau/gb_huelle_rein.js)
//   H.lw(W, a0, a1, t0, t1, z0, z1, m, o)   a layer of boxes round the openings (site_base lw)      H.trap(…)  the gable over it (ltrap)
//   H.flaeche(W, a0, a1, z0, z1, fn)        a layer drawn piece by piece: fn(group, a0, a1, z0, z1)
//   H.lwc(W, a0, a1, t0, t1, z0, z1, doors, tag)   its colliders (site_base lwc)
//   H.kleid(id, fn)    what an opening of today wears (frame, lining, sill …)      H.tuer(id, key)   the door that hangs in it
//   H.anhang(id, f)    f(da) – something of its own that goes with it (curtains)      H.boden(id, fn)   floors fn lays (its step)
//   H.haengt(W, R, fn, id?)   what hangs on the wall over the rectangles R [[a0, a1, z0, z1] …] (a picture, shutters): it goes when a new
//                             opening needs the place, or with its own window (id)
//   H.dach(u, fn)      the roof from its overhangs u { wall: metres }: fn(group, u) – built again where a draft cuts one back
//   HUELLE.waende(key) the walls as data, with their place in the garden now       HUELLE.baue(key, stand)   the hull with these openings
//   HUELLE.stoffe(key, wall)   what it is made of: { aussen, innen: { m, grain }, rahmen, blatt, holz, schwelle } (materials)
//   HUELLE.offen(key, z)   what reaches higher than z (roof, ceiling) left out – to look in while a wall is worked on; null: all back
import * as THREE from 'three';
import { V } from '../core/head.js';
import { MAT } from '../core/mats.js';
import { scene } from '../core/head.js';
import { boardLeaf, BUILD, COL, DOORS, WALK } from '../core/geo.js';
import { cutOps } from '../pavilion/house_base.js';
import { gB, lbox, ljamb, ltrap, lw, lwin, MATS, worldOf } from './site_base.js';
import { disposeGroup, mergeGroup, paletteize } from './garten_kit.js';
export const HUELLE = (() => {
  const H = new Map();
  const TIEF = -99; // a collider or floor put out of use: far under the ground (its phase stays what others make of it)
  // everything fn adds to g gets the name of the part it belongs to
  function marke(g, tag, fn) {
    const n0 = g.children.length;
    fn();
    for (let i = n0; i < g.children.length; i++)
      g.children[i].traverse(o => {
        if (o.isMesh) o.userData.hue = tag;
      });
  }
  // ---- one layer of a wall with the openings ops, into the group G ----
  function schicht(G, W, S, ops) {
    if (S.art === 'lw') lw(G, W.run, S.a0, S.a1, S.t0, S.t1, S.z0, S.z1, ops, S.m, S.o);
    else if (S.art === 'flaeche')
      for (const [p0, p1, q0, q1] of cutOps(S.a0, S.a1, S.z0, S.z1, ops)) S.fn(G, p0, p1, q0, q1);
    else {
      // the trapezoid over the boxes (from zA at a0 to zB at a1): only an opening that reaches well into it cuts it
      const top = a => S.zA + ((S.zB - S.zA) * (a - S.a0)) / (S.a1 - S.a0),
        cut = ops.filter(o => o.h > S.z0 + 0.05 && o.a1 > S.a0 && o.a0 < S.a1).sort((p, q) => p.a0 - q.a0);
      let a = S.a0;
      const teil = (p0, p1, z) => {
        if (p1 - p0 > 1e-3 && Math.max(top(p0), top(p1)) > z + 1e-3)
          ltrap(G, W.run, p0, p1, S.t0, S.t1, z, Math.max(z, top(p0)), Math.max(z, top(p1)), S.m);
      };
      for (const o of cut) {
        teil(a, Math.max(a, o.a0), S.z0);
        teil(Math.max(S.a0, o.a0), Math.min(S.a1, o.a1), o.h);
        a = Math.min(S.a1, o.a1);
      }
      if (!cut.length) ltrap(G, W.run, S.a0, S.a1, S.t0, S.t1, S.z0, S.zA, S.zB, S.m);
      else teil(a, S.a1, S.z0);
    }
  }
  function haus(key, { b, g, r, stil }) {
    const h = {
      key,
      b,
      g,
      r,
      stil: stil || {},
      waende: [],
      kl: new Map(), // an opening of today → { tuer: its door's key, f: [what goes with it], boden: [its floors] }
      kol: [], // the walls' colliders { ids, a0, a1, t0, t1, z0, z1, tag, i0, i1 }
      deko: [], // what hangs on the walls { tag, w, R, id }
      dach: null, // { u: the overhangs of today, fn }
      netze: null, // the merged meshes that hold parts of the hull, with their ranges (found at the first change)
      einzeln: [], // … and parts that stayed meshes of their own
      neu: null, // the group of what is built anew
      tueren: [], // the doors that hang in new openings
      col: [], // own colliders and floors, used again and again
      walk: [],
      stufen: [], // the steps before new doors (boxes in the building's frame)
      schnitt: [], // what offen() leaves out now
      stand: '', // what is built now
    };
    H.set(key, h);
    const kl = id => {
      if (!h.kl.has(id)) h.kl.set(id, { tuer: null, f: [], boden: [] });
      return h.kl.get(id);
    };
    const lege = (W, S) => {
      W.schichten.push(S);
      marke(g, 'w:' + W.id, () => schicht(g, W, S, W.ops));
    };
    return {
      wand(d) {
        const W = Object.assign({ ops: [], innen: [], aussen: [], traegt: '', last: 0, zs: null }, d, {
          schichten: [],
        });
        h.waende.push(W);
        return W;
      },
      lw: (W, a0, a1, t0, t1, z0, z1, m, o) => lege(W, { art: 'lw', a0, a1, t0, t1, z0, z1, m, o }),
      trap: (W, a0, a1, t0, t1, z0, zA, zB, m) => lege(W, { art: 'trap', a0, a1, t0, t1, z0, zA, zB, m }),
      flaeche: (W, a0, a1, z0, z1, fn) => lege(W, { art: 'flaeche', a0, a1, z0, z1, fn }),
      // (W: a wall, or several in one line that share their colliders)
      lwc(W, a0, a1, t0, t1, z0, z1, doors = [], tag = 'wall') {
        const i0 = COL.length,
          L = [].concat(W);
        for (const [p0, p1, q0, q1] of cutOps(a0, a1, z0, z1, doors))
          COL.push(kasten(L[0], p0, p1, t0, t1, q0, q1, tag, r));
        h.kol.push({ ids: L.map(q => q.id), a0, a1, t0, t1, z0, z1, tag, i0, i1: COL.length });
      },
      kleid: (id, fn) => marke(g, 'o:' + id, fn),
      dach(u, fn) {
        h.dach = { u, fn };
        marke(g, 'r:', () => fn(g, u));
      },
      haengt(W, R, fn, id = null) {
        const tag = 'd:' + h.deko.length;
        h.deko.push({ tag, w: W.id, R, id });
        marke(g, tag, fn);
      },
      tuer: (id, k) => void (kl(id).tuer = k),
      anhang: (id, f) => void kl(id).f.push(f),
      boden(id, fn) {
        const i0 = WALK.length;
        fn();
        for (let i = i0; i < WALK.length; i++) kl(id).boden.push([WALK[i], WALK[i][4]]);
      },
    };
  }
  const kasten = (W, a0, a1, t0, t1, z0, z1, tag, r) =>
    W.run === 'x' ? [a0, a1, t0, t1, z0, z1, tag, null, null, r] : [t0, t1, a0, a1, z0, z1, tag, null, null, r];
  // ---------------- the merged meshes: parts of them left out ----------------
  function netze(h) {
    if (h.netze) return h.netze;
    h.netze = [];
    BUILD[h.key].root.traverse(o => {
      if (o.isMesh && o.userData.hueT) h.netze.push({ o, g0: o.geometry, t: o.userData.hueT, weg: '' });
      else if (o.isMesh && o.userData.hue) h.einzeln.push({ o, s: o.scale.clone(), aus: false });
    });
    return h.netze;
  }
  function ohne(h, weg) {
    netze(h);
    // (a mesh of its own shrinks to nothing: phases and interiors go on switching its visibility)
    for (const e of h.einzeln) {
      const aus = weg.has(e.o.userData.hue);
      if (aus === e.aus) continue;
      e.aus = aus;
      if (aus) e.o.scale.setScalar(0);
      else e.o.scale.copy(e.s);
      e.o.updateMatrix();
    }
    for (const n of h.netze) {
      const L = n.t.filter(([t]) => weg.has(t)),
        k = L.map(([t, s]) => t + s).join('|');
      if (k === n.weg) continue;
      n.weg = k;
      const alt = n.o.geometry;
      if (!L.length) n.o.geometry = n.g0;
      else {
        // (a new geometry object over the same vertices: whoever keeps the old one – the shadow's bundles – sees that it changed)
        const N = n.g0.attributes.position.count,
          bleibt = [];
        let p = 0;
        for (const [, s, c] of L.concat([['', N, 0]]).sort((x, y) => x[1] - y[1])) {
          for (; p < s; p++) bleibt.push(p);
          p = Math.max(p, s + c);
        }
        const q = new THREE.BufferGeometry();
        for (const a of Object.keys(n.g0.attributes)) q.setAttribute(a, n.g0.attributes[a]);
        q.setIndex(new THREE.BufferAttribute(N > 65535 ? new Uint32Array(bleibt) : new Uint16Array(bleibt), 1));
        q.boundingSphere = n.g0.boundingSphere ? n.g0.boundingSphere.clone() : null;
        q.boundingBox = n.g0.boundingBox ? n.g0.boundingBox.clone() : null;
        n.o.geometry = q;
      }
      if (alt !== n.g0) {
        // (only its index is its own: the vertices stay on the graphics chip)
        for (const a of Object.keys(alt.attributes)) alt.deleteAttribute(a);
        alt.dispose();
      }
    }
  }
  // ---------------- colliders and floors ----------------
  function kollision(h, Z) {
    const L = [],
      F = [];
    for (const K of h.kol) {
      const neu = K.ids.some(id => Z.wand.has(id));
      for (let i = K.i0; i < K.i1; i++) {
        const e = COL[i];
        if (!e.hue) e.hue = [e[4], e[5]];
        e[4] = neu ? TIEF : e.hue[0];
        e[5] = neu ? TIEF : e.hue[1];
      }
      if (!neu) continue;
      const Ws = K.ids.map(id => h.waende.find(q => q.id === id)),
        doors = Ws.flatMap(W => Z.wand.get(W.id) || W.ops)
          .filter(o => o.art !== 'fenster')
          .map(o => ({ a0: o.a0, a1: o.a1, s: Math.min(-0.1, o.s), h: o.h }));
      for (const [p0, p1, q0, q1] of cutOps(K.a0, K.a1, K.z0, K.z1, doors))
        L.push(kasten(Ws[0], p0, p1, K.t0, K.t1, q0, q1, K.tag, h.r));
    }
    for (const f of Z.boden) F.push([f[0], f[1], f[2], f[3], f[4], f[5], null, null, undefined, h.r]);
    const fuelle = (liste, eigen, soll, leer) => {
      while (eigen.length < soll.length) {
        const e = leer();
        liste.push(e);
        eigen.push(e);
      }
      eigen.forEach((e, i) => {
        const s = soll[i] || leer(),
          // (its phase belongs to gbau/gb_bestand.js: a building taken away)
          n = liste === COL ? 7 : 6;
        for (let j = 0; j < n; j++) e[j] = s[j];
        e[9] = h.r;
      });
    };
    fuelle(COL, h.col, L, () => [0, 0, 0, 0, TIEF, TIEF, 'wall', null, null, h.r]);
    fuelle(WALK, h.walk, F, () => [0, 0, 0, 0, TIEF, 'wood', null, null, undefined, h.r]);
  }
  // ---------------- doors ----------------
  // a door of today whose opening is closed: no leaf, no action
  const zu = () => false;
  function tuerVonHeute(h, k, da) {
    const D = DOORS[k];
    if (!D) return;
    if (!da) {
      D.t = D.target = 0;
      if (D.can !== zu) D.canAlt = D.can;
      D.can = zu;
    } else if (D.can === zu) {
      if (D.canAlt) D.can = D.canAlt;
      else delete D.can;
      delete D.canAlt;
    }
    if (D.group) D.group.visible = da && !BUILD[h.key].weg;
  }
  function tuerenWeg(h) {
    const B = BUILD[h.key];
    for (const k of h.tueren) {
      const D = DOORS[k];
      if (D && D.group) disposeGroup(D.group);
      delete DOORS[k];
      const i = B.doors.findIndex(q => q.key === k);
      if (i >= 0) B.doors.splice(i, 1);
    }
    h.tueren = [];
  }
  // a leaf hung in a new opening: at the end the hinges are on, opening outwards like every door here
  function haenge(h, W, o, leaf, { z0, z1, w }) {
    const B = BUILD[h.key],
      d0 = B.descs[0],
      b0 = { c: d0.c0, az: d0.az0 },
      am1 = o.band === 1,
      a = am1 ? o.a1 - 0.01 : o.a0 + 0.01,
      s = am1 ? -1 : 1,
      t = W.aus - W.k * 0.03,
      dir = W.run === 'x' ? [s, 0] : [0, s],
      n = W.run === 'x' ? [0, W.k] : [W.k, 0],
      [lx, ly] = W.run === 'x' ? [a, t] : [t, a],
      p = worldOf(b0, lx, ly),
      q = worldOf(b0, lx + dir[0], ly + dir[1]),
      theta0 = Math.atan2(q[1] - p[1], q[0] - p[0]),
      theta = theta0 + (B.da * Math.PI) / 180,
      [hx, hy] = B.tf(p[0], p[1]),
      ax = [Math.cos(theta), Math.sin(theta)],
      key = 'huelle:' + h.key + ':' + o.id;
    leaf.position.copy(V(hx, hy, z0));
    leaf.rotation.y = theta;
    scene.add(leaf);
    leaf.traverse(e => {
      e.userData.door = key;
    });
    DOORS[key] = {
      key,
      kind: 'hinge',
      group: leaf,
      t: 0,
      target: 0,
      theta,
      sign: dir[0] * n[1] - dir[1] * n[0] > 0 ? 1 : -1,
      hx,
      hy,
      a: ax,
      w,
      z: z0,
      z1,
      thick: 0.08,
      pos: [hx + (ax[0] * w) / 2, hy + (ax[1] * w) / 2],
      ph: null,
      var: null,
    };
    B.doors.push({ key, hx0: p[0], hy0: p[1], theta0, pos0: null });
    h.tueren.push(key);
  }
  // ---------------- what a new opening wears, unless the building says it itself (stil.fenster, stil.tuer) ----------------
  // across the wall from the outer face: t(0) = the face, t(+) outwards, t(−) inwards; a box from u0 to u1 across
  const quer = (G, W, a0, a1, u0, u1, z0, z1, m, o) => {
    const p = W.aus + W.k * u0,
      q = W.aus + W.k * u1;
    return lbox(G, W.run, a0, a1, Math.min(p, q), Math.max(p, q), z0, z1, m, o);
  };
  const dick = W => Math.abs(W.inn - W.aus);
  // the studs, header and sill rail of the frame, where the wall shows its timber inside (no lining)
  function wechsel(G, h, W, o) {
    const T = dick(W),
      z1 = o.oben - 0.02,
      kw = 0.06,
      ST = h.stil.staender || MAT.kvh,
      A = { grain: 'z', cast: false };
    quer(G, W, o.a0 - kw, o.a0, -T - kw, -T, W.zf, z1, ST, A);
    quer(G, W, o.a1, o.a1 + kw, -T - kw, -T, W.zf, z1, ST, A);
    quer(G, W, o.a0, o.a1, -T - kw, -T, o.h, Math.min(z1, o.h + (o.sturz || 12) / 100), ST, { cast: false });
    if (o.s > W.zf + 0.1) quer(G, W, o.a0, o.a1, -T - kw, -T, o.s - 0.06, o.s, ST, { cast: false });
  }
  function fenster(G, h, W, o) {
    const S = h.stil,
      T = dick(W),
      F = S.rahmen || MATS.white,
      b = o.a1 - o.a0,
      fa = 0.07;
    lwin(G, W.run, o.a0, o.a1, (W.aus + W.inn) / 2, o.s, o.h, {
      frame: F,
      fw: S.fw || 0.05,
      depth: T + 0.02,
      mull: b > 0.75 ? [(o.a0 + o.a1) / 2] : [],
    });
    // casing boards round it, a sill that throws the water off, a strip of zinc over the head
    quer(G, W, o.a0 - fa, o.a0, 0, 0.018, o.s - 0.03, o.h + fa, F, { cast: false });
    quer(G, W, o.a1, o.a1 + fa, 0, 0.018, o.s - 0.03, o.h + fa, F, { cast: false });
    quer(G, W, o.a0, o.a1, 0, 0.018, o.h, o.h + fa, F, { cast: false });
    quer(G, W, o.a0 - fa - 0.02, o.a1 + fa + 0.02, -0.02, 0.07, o.s - 0.055, o.s - 0.03, F, {});
    quer(G, W, o.a0 - fa - 0.01, o.a1 + fa + 0.01, 0, 0.035, o.h + fa, o.h + fa + 0.012, MAT.zinc, { cast: false });
    if (S.wechsel) wechsel(G, h, W, o);
    quer(G, W, o.a0 - 0.03, o.a1 + 0.03, -T - 0.09, -T, o.s, o.s + 0.02, F, { cast: false }); // the board inside
  }
  function zarge(G, h, W, o) {
    const S = h.stil,
      T = dick(W),
      F = S.zarge || MAT.frame,
      t = [W.aus + W.k * 0.005, W.inn];
    ljamb(G, W.run, o.a0, o.a1, Math.min(...t), Math.max(...t), W.zb, o.h, F, 0.04);
    if (S.wechsel) wechsel(G, h, W, o);
    // the floor runs through the wall
    quer(G, W, o.a0, o.a1, -T, 0.005, W.zf - 0.02, W.zf + 0.004, S.schwelle || MAT.oak, { cast: false });
  }
  function tuer(G, h, W, o) {
    zarge(G, h, W, o);
    const S = h.stil,
      w = o.a1 - o.a0 - 0.02,
      ho = o.h - W.zf - 0.02,
      leaf = boardLeaf(w, ho, {
        mat: S.blatt || MAT.larchIn,
        boards: S.blattBretter !== false,
        glass: S.blattGlas ? S.blattGlas(w, ho) : null,
      });
    paletteize(leaf, []);
    mergeGroup(leaf);
    haenge(h, W, o, leaf, { z0: W.zf + 0.005, z1: W.zf + 0.005 + ho, w });
  }
  // the step before a door that leads outside: a slab like those of today
  function stufe(G, h, W, o, Z) {
    const [u0, u1] = [0, 0.7],
      a0 = (o.a0 + o.a1) / 2 - 0.5,
      a1 = a0 + 1;
    quer(G, W, a0, a1, u0, u1, 0, 0.08, MAT.conc, { cast: false });
    const p = W.aus + W.k * u0,
      q = W.aus + W.k * u1,
      t0 = Math.min(p, q),
      t1 = Math.max(p, q);
    const F = W.run === 'x' ? [a0, a1, t0, t1, 0.08, 'stone'] : [t0, t1, a0, a1, 0.08, 'stone'];
    Z.boden.push(F);
    h.stufen.push(F);
  }
  // ---------------- the hull with other openings ----------------
  // stand: the openings as the draft has them [{ id, w, art, a, b, s, h, neu, sturz?, band? }] (gbau/gb_huelle_rein.js stand) – null: as
  // built; dach: overhangs cut back { side: metres }; roh: a field { w, a0, a1, s, h } of a wall left open and bare (the building plan's own
  // pieces stand there, gg/gg_huelle_schau.js). → true when something changed
  function baue(key, stand, dach, roh = null) {
    const h = H.get(key),
      B = BUILD[key];
    if (!h || !B) return false;
    const alle = h.waende.flatMap(W => W.ops.map(o => o.id)),
      da = new Set(stand ? stand.filter(e => !e.neu).map(e => e.id) : alle),
      neu = (stand || []).filter(e => e.neu),
      zuIds = alle.filter(id => !da.has(id)),
      ue = h.dach && dach && Object.keys(dach).some(q => q in h.dach.u) ? dach : null,
      k = JSON.stringify(roh ? [zuIds, neu, ue, roh] : [zuIds, neu, ue]);
    if ((h.stand || '[[],[],null]') === k) return false;
    h.stand = k;
    if (h.schnitt.length) offen(key, null);
    const Z = { wand: new Map(), boden: [] },
      weg = new Set(zuIds.map(id => 'o:' + id));
    if (ue) weg.add('r:');
    for (const W of h.waende) {
      const n = neu.filter(e => e.w === W.id),
        feld = roh && roh.w === W.id ? [Object.assign({ id: 'roh', art: 'roh', tuer: true }, roh)] : [];
      if (!n.length && !feld.length && !W.ops.some(o => !da.has(o.id))) continue;
      weg.add('w:' + W.id);
      Z.wand.set(
        W.id,
        W.ops
          .filter(o => da.has(o.id))
          .map(o => ({ id: o.id, a0: o.a0, a1: o.a1, s: o.s, h: o.h, art: o.art, tuer: o.art === 'tuer' }))
          .concat(
            n.map(e =>
              Object.assign({}, e, {
                a0: e.a - e.b / 2,
                a1: e.a + e.b / 2,
                tuer: e.art !== 'fenster',
                oben: Math.min(
                  ...W.zw
                    .filter(
                      (p, i) => i === 0 || i === W.zw.length - 1 || (p[0] > e.a - e.b / 2 && p[0] < e.a + e.b / 2)
                    )
                    .map(p => p[1])
                ),
              })
            ),
            feld
          )
      );
    }
    // what hangs where a new opening goes in
    for (const d of h.deko) {
      const n = neu.filter(e => e.w === d.w).map(e => [e.a - e.b / 2 - 0.05, e.a + e.b / 2 + 0.05, e.s, e.h]);
      if (roh && roh.w === d.w) n.push([roh.a0, roh.a1, roh.s, roh.h]);
      if (
        (d.id && !da.has(d.id)) ||
        n.some(p => d.R.some(q => p[0] < q[1] && p[1] > q[0] && p[2] < q[3] && p[3] > q[2]))
      )
        weg.add(d.tag);
    }
    ohne(h, weg);
    if (h.neu) disposeGroup(h.neu);
    h.neu = null;
    h.stufen = [];
    tuerenWeg(h);
    for (const [id, q] of h.kl) {
      q.zu = !da.has(id);
      if (q.tuer) tuerVonHeute(h, q.tuer, !q.zu);
      for (const f of q.f) f(!q.zu);
      for (const [e, z] of q.boden) e[4] = q.zu ? TIEF : z;
    }
    if (Z.wand.size || ue) {
      const G = new THREE.Group();
      G.name = 'huelle:' + key;
      h.g.add(G);
      h.neu = G;
      if (ue) {
        // (the roof in meshes of its own: offen() leaves it out as a whole)
        const D = new THREE.Group();
        h.dach.fn(D, Object.assign({}, h.dach.u, ue));
        paletteize(D, []);
        for (const me of mergeGroup(D)) me.userData.hueNeu = me.userData.hueDach = true;
        h.neuDach = D;
      }
      for (const [id, ops] of Z.wand) {
        const W = h.waende.find(q => q.id === id);
        for (const S of W.schichten) schicht(G, W, S, ops);
        for (const o of ops.filter(q => q.neu)) {
          const S = h.stil;
          o.nachbarn = ops.filter(q => q !== o);
          if (o.art === 'fenster') (S.fenster || fenster)(G, h, W, o);
          else if (o.art === 'durch') zarge(G, h, W, o);
          else (S.tuer || tuer)(G, h, W, o);
          if (o.art === 'tuer') stufe(G, h, W, o, Z);
        }
      }
      paletteize(G, []);
      for (const me of mergeGroup(G)) me.userData.hueNeu = true;
      if (h.neuDach) G.add(h.neuDach);
      h.neuDach = null;
    }
    kollision(h, Z);
    return true;
  }
  // ---------------- open at the top ----------------
  // every mesh of the building without its triangles that reach over z (metres over its ground): an index over the same vertices again.
  // The roof goes as a whole (its edge hangs lower than the walls end), a ceiling right under z too; the walls keep their tops
  const DECKE = 0.45; // a ceiling, a lower roof beside: what lies wholly in this zone under the cut
  function offen(key, z) {
    const h = H.get(key),
      B = BUILD[key];
    if (!h || !B) return false;
    for (const e of h.schnitt.splice(0)) {
      if (e.q) {
        if (e.o.geometry === e.q) e.o.geometry = e.g;
        for (const a of Object.keys(e.q.attributes)) e.q.deleteAttribute(a);
        e.q.dispose();
      } else e.o.layers.mask = e.mask;
    }
    if (z == null) return true;
    B.root.updateWorldMatrix(true, true);
    const M = h.g.matrixWorld.elements[13] + z,
      box = new THREE.Box3();
    B.root.traverse(o => {
      const g = o.isMesh && o.geometry,
        p = g && g.attributes.position;
      if (!p) return;
      const w = o.matrixWorld.elements,
        y = i => w[1] * p.getX(i) + w[5] * p.getY(i) + w[9] * p.getZ(i) + w[13];
      if (!g.boundingBox) g.computeBoundingBox();
      box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      const dach = o.userData.hueDach || o.userData.hue === 'r:';
      if (dach || o.isInstancedMesh || Array.isArray(o.material)) {
        // (several materials or many copies: as a whole, or not at all)
        if (dach || (!o.isInstancedMesh && box.min.y > M - 0.3)) {
          h.schnitt.push({ o, mask: o.layers.mask });
          o.layers.mask = 0;
        }
        return;
      }
      const T = o.userData.hueT || [],
        R0 = T.filter(([t]) => t === 'r:'),
        R1 = T.filter(([t]) => t.startsWith('w:')),
        in1 = (L, i) => L.some(([, s, c]) => i >= s && i < s + c);
      if (box.max.y <= M - DECKE && !R0.length) return;
      const ix = g.index,
        n = ix ? ix.count : p.count,
        bleibt = [];
      for (let i = 0; i + 2 < n; i += 3) {
        const a = ix ? ix.getX(i) : i,
          b = ix ? ix.getX(i + 1) : i + 1,
          c = ix ? ix.getX(i + 2) : i + 2;
        if (y(a) > M || y(b) > M || y(c) > M || (R0.length && in1(R0, a))) continue;
        if (!o.userData.hueNeu && Math.min(y(a), y(b), y(c)) > M - DECKE && !in1(R1, a)) continue;
        bleibt.push(a, b, c);
      }
      if (bleibt.length === n) return;
      const q = new THREE.BufferGeometry();
      for (const a of Object.keys(g.attributes)) q.setAttribute(a, g.attributes[a]);
      q.setIndex(new THREE.BufferAttribute(p.count > 65535 ? new Uint32Array(bleibt) : new Uint16Array(bleibt), 1));
      q.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null;
      q.boundingBox = g.boundingBox.clone();
      h.schnitt.push({ o, g, q });
      o.geometry = q;
    });
    return true;
  }
  // ---------------- the walls as data ----------------
  // where they stand now: a, b their outer corners in the garden, n the way out; the rest in the building's own frame
  // (the array carries the roof's overhangs of today: .dach { wall: metres })
  function waende(key) {
    const h = H.get(key);
    if (!h) return null;
    const L = h.waende.map(W => {
      const at = a => (W.run === 'x' ? worldOf(h.b, a, W.aus) : worldOf(h.b, W.aus, a)),
        o = worldOf(h.b, 0, 0),
        n = W.run === 'x' ? worldOf(h.b, 0, W.k) : worldOf(h.b, W.k, 0);
      return {
        id: W.id,
        name: W.name,
        run: W.run,
        k: W.k,
        a0: W.a0,
        a1: W.a1,
        aus: W.aus,
        inn: W.inn,
        zb: W.zb,
        zf: W.zf,
        zw: W.zw,
        zs: W.zs,
        kopf: W.kopf,
        traegt: W.traegt,
        last: W.last,
        first: W.first,
        ops: W.ops,
        innen: W.innen,
        aussen: W.aussen,
        a: at(W.a0),
        b: at(W.a1),
        n: [n[0] - o[0], n[1] - o[1]],
      };
    });
    L.dach = h.dach ? h.dach.u : null;
    return L;
  }
  // a building that was away and stands again shows its door leaves: those of closed openings stay out of sight
  function festige(key) {
    const h = H.get(key);
    if (h) for (const q of h.kl.values()) if (q.tuer && q.zu) tuerVonHeute(h, q.tuer, false);
  }
  // the steps before new doors where they lie in the garden now (core/geo.js inRect)
  const stufen = key => {
    const h = H.get(key);
    return ((h && h.stufen) || []).map(f => ({
      c: worldOf(h.b, (f[0] + f[1]) / 2, (f[2] + f[3]) / 2).map(v => Math.round(v * 1e3) / 1e3),
      az: h.b.az,
      hx: (f[1] - f[0]) / 2,
      hy: (f[3] - f[2]) / 2,
    }));
  };
  return {
    haus,
    waende,
    baue,
    offen,
    festige,
    stufen,
    keys: () => [...H.keys()],
    // how the building is built, for the lists and the building plan: lined inside; its boards run along the wall ('a') or upright ('z')
    stil: key => {
      const s = (H.get(key) || {}).stil || {};
      return { innen: !!s.innen, schalung: s.schalung || 'z' };
    },
    // what a wall is made of, outside and inside, and what new things in it are made of
    stoffe(key, w) {
      const h = H.get(key),
        W = h && h.waende.find(q => q.id === w);
      if (!W) return null;
      const an = c => {
          const S = W.schichten.find(
            q => q.art !== 'trap' && q.m && Math.min(Math.abs(q.t0 - c), Math.abs(q.t1 - c)) < 0.004
          );
          return S ? { m: S.m, grain: (S.o || {}).grain || null } : null;
        },
        s = h.stil,
        aussen = an(W.aus);
      return {
        aussen,
        innen: an(W.inn) || aussen,
        rahmen: s.rahmen || MATS.white,
        zarge: s.zarge || MAT.frame,
        blatt: s.blatt || MAT.larchIn,
        holz: s.staender || MAT.kvh,
        schwelle: s.schwelle || MAT.oak,
        // the building's group: its ground and how it is turned
        g: h.g,
      };
    },
    // tests: what is built anew now
    stand: key => {
      const h = H.get(key);
      if (!h) return null;
      let netz = 0,
        tris = 0;
      if (h.neu)
        h.neu.traverse(o => {
          if (o.isMesh) {
            netz++;
            tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
          }
        });
      return { stand: h.stand, netze: netz, tris, tueren: [...h.tueren], col: h.col.length, walk: h.walk.length };
    },
    // helpers for a building's own dress (garden/bungalow.js)
    quer,
    dick,
    zarge,
    haenge,
    wechsel,
  };
})();
window.HUELLE = HUELLE;
