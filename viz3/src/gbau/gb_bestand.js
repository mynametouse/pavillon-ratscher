// ===================== garten-bestand (V20s): the buildings of today, changed in a draft (GBBEST) =====================
// Falko, 9.12.2026: „Es soll auch alles Bestehende in einem bestimmten Modus verschiebbar sein und wenn wirklich komplett anders aussehen
// können. Wenn man neue Gartenideen generiert. Also alles soll grundsätzlich verschiebbar sein und veränderbar.“
// A draft of the garden mode (gbau/gb_modus.js) may change the buildings of today (core/geo.js BUILD: the garage, the workshop, the wooden
// house, the bungalow, the greenhouse, the wash house, the carport): move and turn them – metres and degrees on top of where the plan of
// the site puts them (world/siteplan.js: Falko's own corrections, kept per browser or published) – or take them away. The change lives in
// the draft (GBAU.state.best = { [key]: { dx, dy, da, weg } }), so undo, the drafts, copies, saving and the ideas carry it, and it shows
// wherever the draft's planned things stand. The plan of the site itself never takes a draft's change: world/siteplan.js saves
// GBBEST.basis(key).
// Moving goes through bldSet like the plan view's own moving (doors, colliders, floors, the models inside follow). A building taken away
// is hidden with everything that belongs to it: its group, its door leaves, the models placed in it; its colliders and floors, its doors
// and every action whose place lies in it (game/play.js asks GBBEST.inWeg), its lamps (garden/garten_in.js), its grass cut-out
// (garden/grass.js) and its place in the site the advisers, the ideas and the sun map read (gplan/gplan.js site()). Nothing of it is
// thrown away: brought back, it stands as before. The workshop can be moved but not taken away (its machines, the sawmill and the
// generator belong to the game).
//   GBBEST.KEYS                       the buildings that can change, in the order of the library
//   GBBEST.name(key)                  'Holzhaus' …
//   GBBEST.wegOk(key)                 may be taken away
//   GBBEST.setze(best, { leicht })    apply a draft's changes (idempotent; gbau/gb_modus.js after every change, load, draft, undo);
//                                     leicht: only the buildings (a drag) – the rest follows with the next full call
//   GBBEST.aend(key)                  the change applied now { dx, dy, da, weg } or null
//   GBBEST.weg(key)                   taken away now
//   GBBEST.inWeg(x, y, pad?)          inside a building taken away
//   GBBEST.basis(key)                 where the plan of the site puts it { dx, dy, da }
//   GBBEST.rechtecke(key, aend?)      its footprint rectangles with a change (default: the one applied) – for previews and the ideas
//   GBBEST.norm(c)                    a change cleaned up, or null for none
//   GBBEST.zurueck()                  every change taken back – returns them for setze (world/siteplan.js around loading its plan)
//   GBBEST.vorher(on)                 „Vorher“ of the workplace: the buildings of today as they are, until vorher(false)
//   best.baeume = [idx …]             trees of today felled (their index in the site's list, garden/trees.js BAUMREG): hidden, no trunk
//   GBBEST.baum(idx)                  { idx, x, y, r, h, name, weg } of a tree of today, or null   GBBEST.baumWeg(idx)   GBBEST.baeume
// garten-bestand (V20t): the small things of today (garden/heute_reg.js HEUTE: the table with its chairs, the benches, the tank, the
// slab terrace, the young trees …) under 'h:' + their key – moved and turned around their turning point (their group, their colliders
// and floors as turned boxes like the buildings' own, their seats), or taken away (hidden, colliders and floors „never“, no action on
// them – inWeg). The fence at the field path and the stepping stones can only be taken away. The slab terrace keeps the grass out where
// it lies (garden/grass.js GRASS.bare); its place of today grows again (bewuchs/bw_karte.js asks GBBEST.terrasseVerlegt()).
//   GBBEST.dinge()                    [{ key: 'h:…', name, art, fest, weg, r: footprint now }] in the order of the garden
//   GBBEST.schluessel()               every key a draft may change: the buildings, then the small things
//   GBBEST.fest(key)                  can only be taken away
// garten-richtig (V20v): a tree of today put right – Falko, 10.12.2026: „die großen Bäume … stehen ja teilweise nicht an der echten
// Position, aber könnte ich mit ein paar Klicks an die richtige schieben und dann eben muss ich auch speichern können“ – everywhere and
// for good: the planner, every draft, the game, other devices. A grown tree is not moved in a plan (it is felled and planted anew), so
// moving one is no change of a draft: it says where the tree really stands. That is part of the plan of the site (world/siteplan.js
// keeps it in this browser and publishes it; garden/heute_frueh.js: the format), kept and applied here:
//   GBBEST.grund(L, o?)               the trees put right, all of them (the stored list [[x0, y0, dx, dy] …]); o.probe: only shown (a
//                                     drag), o.schatten false: without a new shadow map → true when something moved
//   GBBEST.grundState()               the list to store          GBBEST.grundVon(idx)   { dx, dy } of one tree, or null
// The trees are built where the site has them; one put right has its instances (bark, crown, every level) shifted and its trunk's
// collider too, the bounding spheres of its meshes are worked out anew, and its place in the site's list (window.SITE.trees) is the
// right one – so the advisers, the ideas, the sun map and the game read it there. A tree is named 'b:' + its index for the workplace
// (name, rechtecke, weg); a draft holds no such key.
//   GBBEST.baum(idx)                  … x, y: where it stands; xs, ys: where the site has it; richtig: put right
//   GBBEST.baumKey                    felled trees and trees put right as a text (gplan/gplan.js: its picture of the site)
// garten-richtig (V20w): a small thing of today put right the same way – where it really stands and how it is turned, for every
// draft and the game: a base { dx, dy, da } under the draft's change (both together are what is applied; both turn about the thing's
// turning point, so they add up). Kept with the plan of the site (site.heute.ding = { key: { dx, dy, da } }). The buildings' base is
// the plan of the site's own (BUILD's dx, dy, da).
//   GBBEST.grundDing(obj)             the small things put right, all of them → true when something moved
//   GBBEST.grundDingState()           the object to store         GBBEST.basis('h:…')   one thing's base
// garten-umbau (V20z): best.umbau = { [key]: { farbe?, dach? } } – a building's new coat of paint and roof covering in a draft; applied
// by gbau/gb_umbau.js with every setze („Vorher“ takes it back like the rest).
// Events: gbbest:geaendert { keys } after a change was applied.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { SAVE } from '../core/save.js';
import { BUILD, bldRects, bldSet, COL, DOORS, inRect, WALK } from '../core/geo.js';
import { rebuildGrids } from '../game/walkable.js';
import { GBUMBAU } from './gb_umbau.js';
export const GBBEST = (() => {
  const NAMEN = {
    bungalow: 'Bungalow',
    holzhaus: 'Holzhaus',
    werkstatt: 'Werkstatt',
    garage: 'Garage',
    carport: 'Carport',
    greenhouse: 'Gewächshaus',
    washhouse: 'Waschhaus',
  };
  const KEYS = Object.keys(NAMEN);
  const WEG_OK = new Set(['bungalow', 'holzhaus', 'garage', 'carport', 'greenhouse', 'washhouse']);
  // garten-bestand (V20t): a small thing of today by its key in a draft ('h:tisch' → garden/heute_reg.js HEUTE 'tisch')
  const hDing = k =>
    typeof k === 'string' && k.startsWith('h:') && window.HEUTE ? window.HEUTE.get(k.slice(2)) || null : null;
  const HKEYS = () => (window.HEUTE ? [...window.HEUTE.keys()].map(k => 'h:' + k) : []);
  // garten-richtig (V20v): a tree of today by its key in the workplace ('b:12' → the site's tree 12), null for anything else
  const bIdx = k => {
    if (typeof k !== 'string' || !k.startsWith('b:') || !/^\d+$/.test(k.slice(2))) return null;
    const i = +k.slice(2);
    return window.BAUMREG && window.BAUMREG.has(i) ? i : null;
  };
  // never: a phase from that no game reaches (core/geo.js: colliders [7], walk surfaces [6], doors .ph)
  const NIE = 1e9;
  const BASE = {}, // key → the plan of the site's { dx, dy, da }, taken when a draft first changed it
    AKT = {}, // key → the change applied now
    GRUNDH = {}, // garten-richtig (V20w): 'h:' + key → { dx, dy, da } a small thing of today put right
    EFF = {}, // 'h:' + key → what is applied to it: put right and the draft's change together
    ALT = new Map(); // what a removal changed → the value before (colliders, floors, doors)
  const S = { n: 0, ms: 0, offen: false };
  let LAST = {}, // the changes last asked for (world/siteplan.js lays them on again after loading its plan: zurueck)
    VOR = false; // „Vorher“ of the workplace (gg/gg_ansicht.js): the garden of today, whatever the draft says
  const fin = v => (Number.isFinite(+v) ? +v : 0);
  const r2 = v => Math.round(v * 100) / 100;
  const winkel = a => {
    const w = ((((fin(a) + 180) % 360) + 360) % 360) - 180;
    return Math.abs(w) < 1e-6 ? 0 : r2(w);
  };
  // k (garten-bestand V20t): a key that can only be taken away (GBBEST.fest) keeps only that
  function norm(c, k) {
    if (!c || typeof c !== 'object') return null;
    const o = { dx: r2(fin(c.dx)), dy: r2(fin(c.dy)), da: winkel(c.da), weg: !!c.weg };
    if (Math.abs(o.dx) > 400 || Math.abs(o.dy) > 400) return null;
    if (k && hDing(k) && hDing(k).fest) return o.weg ? { dx: 0, dy: 0, da: 0, weg: true } : null;
    return o.dx || o.dy || o.da || o.weg ? o : null;
  }
  // garten-richtig (V20w): a small thing's base and the draft's change together
  const plus = (g, c) =>
    !g
      ? c
      : !c
        ? { dx: g.dx, dy: g.dy, da: g.da, weg: false }
        : { dx: r2(g.dx + c.dx), dy: r2(g.dy + c.dy), da: winkel(g.da + c.da), weg: c.weg };
  const gleich = (a, b) =>
    (!a && !b) || (!!a && !!b && a.dx === b.dx && a.dy === b.dy && a.da === b.da && a.weg === b.weg);
  const basis = k => {
    // garten-richtig (V20w): a small thing of today – where it was put right
    if (hDing(k)) return Object.assign({ dx: 0, dy: 0, da: 0 }, GRUNDH[k] || {});
    const B = BUILD[k];
    if (!B) return { dx: 0, dy: 0, da: 0 };
    return AKT[k] && BASE[k] ? Object.assign({}, BASE[k]) : { dx: B.dx, dy: B.dy, da: B.da };
  };
  // ---------------- what belongs to a building (found once: the lists of the core only grow) ----------------
  const TEILE = new Map();
  function teile(k) {
    let q = TEILE.get(k);
    if (q) return q;
    const B = BUILD[k],
      own = new Set(B.rots.map(r => r.o));
    q = { col: [], walk: [] };
    COL.forEach((e, i) => {
      if (e && e[9] && own.has(e[9])) q.col.push(i);
    });
    WALK.forEach((e, i) => {
      if (e && e[9] && own.has(e[9])) q.walk.push(i);
    });
    TEILE.set(k, q);
    return q;
  }
  // a value set to „never“ and the one before kept (by the array or object and the index)
  function sperre(o, i, an) {
    let m = ALT.get(o);
    if (an) {
      if (!m) ALT.set(o, (m = {}));
      if (!(i in m)) m[i] = o[i];
      o[i] = NIE;
    } else if (m && i in m) {
      o[i] = m[i];
      delete m[i];
      if (!Object.keys(m).length) ALT.delete(o);
    }
  }
  // the furniture added by hand inside it (pavilion/plan.js) – it moves along as in the plan view (world/siteplan.js moveBld)
  function dazu(B) {
    const PL = window.PLANNER;
    if (!PL || !Array.isArray(PL.ITEMS)) return [];
    const R = bldRects(B);
    return PL.ITEMS.filter(it => it.added && !it.removed && R.some(r => inRect(r, it.x, it.y)));
  }
  function wegSetzen(k, aus) {
    const B = BUILD[k];
    if (!B || !!B.weg === aus) return false;
    B.weg = aus;
    B.root.visible = !aus;
    const T = teile(k);
    for (const i of T.col) sperre(COL[i], 7, aus);
    for (const i of T.walk) sperre(WALK[i], 6, aus);
    for (const q of B.doors) {
      const D = DOORS[q.key];
      if (!D) continue;
      if (aus) {
        D.t = 0;
        D.target = 0;
      }
      sperre(D, 'ph', aus);
      if (D.group) D.group.visible = !aus;
    }
    for (const it of B.items.concat(aus ? (B.wegDazu = dazu(B)) : B.wegDazu || [])) {
      if (it.removed) continue;
      if (it.root) it.root.visible = !aus;
      if (it.colIdx != null && COL[it.colIdx]) sperre(COL[it.colIdx], 7, aus);
      if (it.walkIdx != null && WALK[it.walkIdx]) sperre(WALK[it.walkIdx], 6, aus);
    }
    if (!aus) B.wegDazu = null;
    // the descriptors the lamps, seats and jobs of the garden buildings are placed by (garden/garten_kit.js: their .b)
    for (const d of B.descs) d.b.weg = aus;
    return true;
  }
  // ---------------- garten-bestand (V20t): the small things of today, moved, turned or taken away ----------------
  const YA = new THREE.Vector3(0, 1, 0),
    QV = new THREE.Vector3(),
    ORIG = new Map(); // a collider or floor of a small thing that a draft moved → its box, heights and turn of today
  const hoehe = (x, y) => {
    const g = KERN.ground(x, y);
    return Number.isFinite(g) ? g : 0;
  };
  // where a point of the thing goes with a change (turned counter-clockwise by da around its turning point, then moved)
  function lageVon(H, c) {
    const t = c || { dx: 0, dy: 0, da: 0 },
      th = (t.da * Math.PI) / 180,
      co = Math.cos(th),
      si = Math.sin(th),
      [px, py] = H.c;
    return {
      th,
      f: (x, y) => [px + (x - px) * co - (y - py) * si + t.dx, py + (x - px) * si + (y - py) * co + t.dy],
    };
  }
  function dingRecht(H, c) {
    const { f } = lageVon(H, c),
      t = c || { da: 0 };
    return { c: f(H.r0.c[0], H.r0.c[1]), az: H.r0.az - t.da, hx: H.r0.hx, hy: H.r0.hy };
  }
  // a collider (col) or floor laid where the thing stands now: its box of today in its own frame, turned and moved with the thing –
  // or exactly as it was
  function lege(e, bewegt, L, dz, col) {
    let o = ORIG.get(e);
    if (!bewegt) {
      if (o) {
        for (let i = 0; i < 4; i++) e[i] = o[i];
        e[4] = o[4];
        if (col) e[5] = o[5];
        e[9] = o.rot;
        ORIG.delete(e);
      }
      return;
    }
    if (!o) {
      o = e.slice(0, 6);
      o.rot = e[9];
      ORIG.set(e, o);
    }
    let cx, cy, a0, B4;
    if (o.rot) {
      cx = o.rot.cx;
      cy = o.rot.cy;
      a0 = Math.atan2(o.rot.s, o.rot.c);
      B4 = [o[0], o[1], o[2], o[3]];
    } else {
      cx = (o[0] + o[1]) / 2;
      cy = (o[2] + o[3]) / 2;
      a0 = 0;
      B4 = [o[0] - cx, o[1] - cx, o[2] - cy, o[3] - cy];
    }
    const p = L.f(cx, cy),
      a = a0 + L.th;
    for (let i = 0; i < 4; i++) e[i] = B4[i];
    e[9] = { cx: p[0], cy: p[1], c: Math.cos(a), s: Math.sin(a) };
    e[4] = o[4] + dz;
    if (col) e[5] = o[5] + dz;
  }
  function dingSetzen(H, c) {
    const t = c || { dx: 0, dy: 0, da: 0, weg: false },
      L = lageVon(H, t),
      bewegt = !!(t.dx || t.dy || t.da),
      p = L.f(H.c[0], H.c[1]),
      dz0 = bewegt ? hoehe(p[0], p[1]) - hoehe(H.c[0], H.c[1]) : 0,
      // the ground where it stands now (the garden is flat: only on the brook's bank does a thing go up or down)
      dz = Math.abs(dz0) < 0.02 ? 0 : dz0,
      aus = !!t.weg,
      R = H.root;
    // the group: turned about the vertical through the turning point, then moved (the world's x east, z south)
    R.quaternion.setFromAxisAngle(YA, L.th);
    QV.set(H.c[0], 0, -H.c[1]).applyQuaternion(R.quaternion);
    R.position.set(H.c[0] - QV.x + t.dx, dz, -H.c[1] - QV.z - t.dy);
    R.updateMatrixWorld(true);
    R.visible = !aus;
    for (let i = H.col[0]; i < H.col[1]; i++) {
      if (!COL[i]) continue;
      lege(COL[i], bewegt, L, dz, true);
      sperre(COL[i], 7, aus);
    }
    for (let i = H.walk[0]; i < H.walk[1]; i++) {
      if (!WALK[i]) continue;
      lege(WALK[i], bewegt, L, dz, false);
      sperre(WALK[i], 6, aus);
    }
    // its seats (garden/garten_kit.js GSEATS: placed by their descriptor .b) go along; taken away, inWeg hides them
    for (const q of H.seats) {
      q.s.b.c = L.f(q.c0[0], q.c0[1]);
      q.s.b.az = q.az0 - t.da;
      q.s.b.weg = aus;
    }
  }
  // the slab terrace keeps the grass out where it lies now (its place of today: bewuchs/bw_karte.js)
  function terrasseGras() {
    const H = hDing('h:terrasse'),
      c = EFF['h:terrasse'];
    if (!H || !window.GRASS || !GRASS.bare) return;
    const r = c && !c.weg ? dingRecht(H, c) : null;
    GRASS.bare('heute:terrasse', r ? Object.assign({}, r, { hx: r.hx + 0.2, hy: r.hy + 0.2 }) : null);
  }
  const terrasseVerlegt = () => !!EFF['h:terrasse'];
  function dinge() {
    return HKEYS().map(k => {
      const H = hDing(k),
        c = AKT[k] || null;
      return { key: k, name: H.name, art: H.art, fest: H.fest, weg: !!(c && c.weg), r: dingRecht(H, EFF[k] || null) };
    });
  }
  // ---------------- the trees of today (garden/trees.js BAUMREG, by their index in the site's list): felled in a draft, put right for good ----------------
  // A felled tree: its instances (bark, crown, every level) get an empty matrix, its trunk's collider is off. One put right (V20v):
  // its instances are shifted, its collider too. Both start from the matrix and the collider as they were built (kept at the first touch).
  const FELL = new Set(),
    RUECK = new Map(), // idx → [dx, dy] it is shown away from where the site has it (put right, or a drag on its way)
    GRUND = new Map(), // idx → [dx, dy] put right (kept in the plan of the site)
    M0 = new Map(), // an instance → its matrix as built
    C0 = new Map(), // idx → its collider's box as built
    NEU = new Set(), // meshes whose instances changed: their bounding spheres are due
    M4 = new THREE.Matrix4();
  const mk = (im, i) => im.uuid + ':' + i;
  function baumZeigen(idx) {
    const R = window.BAUMREG && window.BAUMREG.get(idx);
    if (!R) return;
    const d = RUECK.get(idx) || null,
      weg = FELL.has(idx);
    for (const [im, i] of R.inst) {
      const k = mk(im, i);
      let m0 = M0.get(k);
      if (!m0) {
        im.getMatrixAt(i, M4);
        M0.set(k, (m0 = M4.clone()));
      }
      M4.copy(m0);
      // the world's x east, z south
      if (d) {
        M4.elements[12] += d[0];
        M4.elements[14] -= d[1];
      }
      // felled: nothing of it is drawn (no size), where it stands – the mesh's sphere keeps its place
      if (weg) for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) M4.elements[j] = 0;
      im.setMatrixAt(i, M4);
      im.instanceMatrix.needsUpdate = true;
      NEU.add(im);
    }
    const e = R.col != null ? COL[R.col] : null;
    if (e) {
      let c0 = C0.get(idx);
      if (!c0) C0.set(idx, (c0 = e.slice(0, 4)));
      const dx = d ? d[0] : 0,
        dy = d ? d[1] : 0;
      e[0] = c0[0] + dx;
      e[1] = c0[1] + dx;
      e[2] = c0[2] + dy;
      e[3] = c0[3] + dy;
      sperre(e, 7, weg);
    }
  }
  // the bounding spheres of the meshes whose instances changed – and of those that draw the same instances (the crown and the
  // further levels share the bark's matrices: garden/trees.js, core/assets.js instanceVariants). The camera's cut and the levels by
  // distance go by them.
  function kugeln() {
    for (const im of NEU)
      for (const m of im.parent ? im.parent.children : [im])
        if (m.isInstancedMesh && m.instanceMatrix === im.instanceMatrix) {
          m.computeBoundingSphere();
          if (m.boundingBox) m.computeBoundingBox();
        }
    NEU.clear();
  }
  function baumSetzen(idx, weg) {
    if (!(window.BAUMREG && window.BAUMREG.has(idx)) || weg === FELL.has(idx)) return false;
    if (weg) FELL.add(idx);
    else FELL.delete(idx);
    baumZeigen(idx);
    return true;
  }
  // a tree's instances that came later (a model tree loads after the draft was laid on)
  function baeumeNach() {
    let n = 0;
    for (const idx of new Set([...FELL, ...RUECK.keys()])) {
      const R = window.BAUMREG && window.BAUMREG.get(idx);
      if (!R || R.inst.every(([im, i]) => M0.has(mk(im, i)))) continue;
      baumZeigen(idx);
      n++;
    }
    if (n) {
      kugeln();
      markDirty(true);
    }
  }
  // a list of felled trees cleaned up: known ones, each once, in order
  const baeumeOf = L =>
    Array.isArray(L)
      ? [...new Set(L.filter(i => Number.isInteger(i) && i >= 0 && window.BAUMREG && window.BAUMREG.has(i)))].sort(
          (a, b) => a - b
        )
      : [];
  // what a tree of today is called (site.js: [x, y, crown radius, height, kind])
  const BAUMNAME = { alder: 'Erle', cherry: 'Kirschbaum', apple: 'Apfelbaum', willow: 'Weide', tree: 'Laubbaum' };
  function baum(idx) {
    const t = window.SITE && window.SITE.trees && window.SITE.trees[idx];
    if (!t || !(window.BAUMREG && window.BAUMREG.has(idx))) return null;
    const o = BAUM0[idx] || [t[0], t[1]],
      d = RUECK.get(idx) || null;
    return {
      idx,
      x: d ? r2(o[0] + d[0]) : o[0],
      y: d ? r2(o[1] + d[1]) : o[1],
      xs: o[0],
      ys: o[1],
      r: t[2],
      h: t[3],
      name: BAUMNAME[t[4]] || (t[3] > 12 ? 'Großer Baum' : 'Baum'),
      weg: FELL.has(idx),
      richtig: GRUND.has(idx),
    };
  }
  // ---------------- garten-richtig (V20v): the trees put right ----------------
  const BAUM0 = (window.HEUTEFIX && window.HEUTEFIX.ORIG) || [];
  const gleichM = (A, B) =>
    A.size === B.size && [...A].every(([i, d]) => B.has(i) && B.get(i)[0] === d[0] && B.get(i)[1] === d[1]);
  // L: the stored list, or a Map(index → [dx, dy]). o.probe: shown only (a drag on its way – grund(grundState()) or the next real
  // call puts back what is kept)
  function grund(L, o = {}) {
    const M = L instanceof Map ? new Map(L) : window.HEUTEFIX ? window.HEUTEFIX.lese(L) : new Map();
    for (const [i, d] of [...M])
      if (!(window.BAUMREG && window.BAUMREG.has(i)) || !BAUM0[i] || !(d[0] || d[1]) || Math.hypot(d[0], d[1]) > 80)
        M.delete(i);
    const anders = !gleichM(M, RUECK);
    if (anders) {
      for (const idx of new Set([...RUECK.keys(), ...M.keys()])) {
        const a = RUECK.get(idx),
          b = M.get(idx);
        if (a && b && a[0] === b[0] && a[1] === b[1]) continue;
        if (b) RUECK.set(idx, b);
        else RUECK.delete(idx);
        baumZeigen(idx);
      }
      kugeln();
    }
    if (o.probe) {
      if (anders) markDirty(o.schatten !== false);
      return anders;
    }
    const neu = !gleichM(M, GRUND);
    GRUND.clear();
    for (const [i, d] of M) GRUND.set(i, d);
    // the site's list has each tree where it stands
    const T = (window.SITE && window.SITE.trees) || [];
    T.forEach((t, i) => {
      if (!BAUM0[i]) return;
      const d = GRUND.get(i);
      t[0] = d ? r2(BAUM0[i][0] + d[0]) : BAUM0[i][0];
      t[1] = d ? r2(BAUM0[i][1] + d[1]) : BAUM0[i][1];
    });
    if (!anders && !neu) return false;
    rebuildGrids();
    markDirty(true);
    KERN.emit('gbbest:geaendert', { keys: ['heute'] });
    return true;
  }
  const grundState = () => (window.HEUTEFIX ? window.HEUTEFIX.liste(GRUND) : []);
  const grundVon = idx => (GRUND.has(idx) ? { dx: GRUND.get(idx)[0], dy: GRUND.get(idx)[1] } : null);
  // how far a pointer may be from the trunk to take a chosen tree (its crown's inner part, at least a metre)
  const baumGriff = t => Math.max(1, (t[2] || 0) * 0.6);
  // a phase change shows again what has a phase (game/walkable.js applyVisibility): what is taken away stays hidden
  function nachPhase() {
    for (const k of KEYS) {
      const B = BUILD[k];
      if (!B || !B.weg) continue;
      B.root.visible = false;
      for (const q of B.doors) if (DOORS[q.key] && DOORS[q.key].group) DOORS[q.key].group.visible = false;
      for (const it of B.items.concat(B.wegDazu || [])) if (it.root && !it.removed) it.root.visible = false;
    }
  }
  KERN.on('phase', nachPhase);
  // models that come later (a model of the building loads after the draft was laid on, a thing set into it): hidden and without collider
  // too – looked at twice a second while something is taken away
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 0.5) return;
    acc = 0;
    if (FELL.size || RUECK.size) baeumeNach();
    for (const k of KEYS) {
      const B = BUILD[k];
      if (!B || !B.weg) continue;
      for (const it of B.items.concat(B.wegDazu || [])) {
        if (it.removed) continue;
        if (it.root && it.root.visible) it.root.visible = false;
        if (it.colIdx != null && COL[it.colIdx] && COL[it.colIdx][7] !== NIE) sperre(COL[it.colIdx], 7, true);
        if (it.walkIdx != null && WALK[it.walkIdx] && WALK[it.walkIdx][6] !== NIE) sperre(WALK[it.walkIdx], 6, true);
      }
    }
  }, 'gbau/gb_bestand');
  // ---------------- applying a draft's changes ----------------
  // o.leicht: only the buildings themselves (a drag: gg/gg_bestand.js) – colliders, floors and grass follow at the next full call
  function setze(best, o = {}) {
    LAST = JSON.parse(JSON.stringify(best && typeof best === 'object' ? best : {}));
    return anwenden(VOR ? {} : LAST, o);
  }
  function anwenden(want, o = {}) {
    const t0 = performance.now(),
      keys = [];
    for (const k of KEYS) {
      const B = BUILD[k];
      if (!B) continue;
      let c = norm(want[k]);
      if (c && c.weg && !WEG_OK.has(k)) c = c.dx || c.dy || c.da ? Object.assign(c, { weg: false }) : null;
      const had = AKT[k] || null;
      if (gleich(c, had)) continue;
      if (!had) BASE[k] = { dx: B.dx, dy: B.dy, da: B.da };
      const b = BASE[k],
        t = c ? { dx: r2(b.dx + c.dx), dy: r2(b.dy + c.dy), da: r2(b.da + c.da) } : b;
      // taken away before it moves back (its parts move hidden), brought back after it stands
      if (!c || !c.weg) wegSetzen(k, false);
      if (t.dx !== B.dx || t.dy !== B.dy || t.da !== B.da) {
        B.extra = dazu(B);
        bldSet(k, t.dx, t.dy, t.da);
        B.extra = null;
      }
      if (c && c.weg) wegSetzen(k, true);
      if (c) AKT[k] = c;
      else {
        delete AKT[k];
        delete BASE[k];
      }
      keys.push(k);
    }
    // garten-bestand (V20t): the small things of today
    for (const k of HKEYS()) {
      const H = hDing(k),
        // the fence and the stepping stones can only be taken away
        c = norm(want[k], k);
      // garten-richtig (V20w): on top of where it was put right
      const e = plus(GRUNDH[k] || null, c),
        eNeu = !gleich(e, EFF[k] || null);
      if (gleich(c, AKT[k] || null) && !eNeu) continue;
      if (eNeu) dingSetzen(H, e);
      if (c) AKT[k] = c;
      else delete AKT[k];
      if (e) EFF[k] = e;
      else delete EFF[k];
      keys.push(k);
    }
    // the trees: felled what the draft fells, the others stand
    const soll = new Set(baeumeOf(want.baeume));
    let bm = false;
    for (const idx of [...FELL]) if (!soll.has(idx)) bm = baumSetzen(idx, false) || bm;
    for (const idx of soll) if (!FELL.has(idx)) bm = baumSetzen(idx, true) || bm;
    if (bm) keys.push('baeume');
    kugeln();
    // garten-umbau (V20z): a building's new coat of paint and new roof covering (want.umbau, gbau/gb_umbau.js)
    const um = GBUMBAU.setze(want.umbau);
    if (o.leicht) {
      if (keys.length) {
        S.offen = true;
        // garten-tempo (V20u): a drag asks for the shadow map only now and then (o.schatten false: a frame without a new one)
        markDirty(o.schatten !== false);
      }
      return keys.length > 0 || um;
    }
    // (a new look alone moves nothing: no grids, no grass – only the word that something changed)
    if (!keys.length && !S.offen) {
      if (um) KERN.emit('gbbest:geaendert', { keys: ['umbau'] });
      return um;
    }
    if (um) keys.push('umbau');
    S.offen = false;
    terrasseGras();
    rebuildGrids();
    if (window.footHideApply) window.footHideApply();
    S.n++;
    S.ms = r2(performance.now() - t0);
    markDirty(true);
    KERN.emit('gbbest:geaendert', { keys });
    return true;
  }
  // the trees of the site that stand (gplan/gplan.js site() leaves the felled ones out)
  const baumWeg = idx => FELL.has(idx);
  const inWeg = (x, y, pad = 0.15) => {
    for (const k in AKT) {
      if (!AKT[k].weg) continue;
      // garten-bestand (V20t): a small thing taken away – nothing to do on it (its seat)
      const H = hDing(k);
      if (H) {
        if (inRect(dingRecht(H, EFF[k] || AKT[k]), x, y, pad)) return true;
        continue;
      }
      if (!BUILD[k]) continue;
      for (const r of bldRects(BUILD[k])) if (inRect(r, x, y, pad)) return true;
    }
    return false;
  };
  // the footprint with a change (default: the one applied) – where it would stand, for previews and the ideas
  function rechtecke(k, aend) {
    // garten-richtig (V20v): a tree – the square round its trunk that takes it, where the tree is shown
    const bi = bIdx(k);
    if (bi != null) {
      const b = baum(bi),
        g = baumGriff(window.SITE.trees[bi]);
      return b ? [{ c: [b.x, b.y], az: 0, hx: g, hy: g }] : [];
    }
    const H = hDing(k);
    if (H) return [dingRecht(H, aend === undefined ? EFF[k] || null : plus(GRUNDH[k] || null, norm(aend, k)))];
    const B = BUILD[k];
    if (!B) return [];
    const b = basis(k),
      c = aend === undefined ? AKT[k] || null : norm(aend),
      dx = b.dx + (c ? c.dx : 0),
      dy = b.dy + (c ? c.dy : 0),
      da = b.da + (c ? c.da : 0),
      [px, py] = B.pivot,
      th = (da * Math.PI) / 180,
      cs = Math.cos(th),
      sn = Math.sin(th),
      f = (x, y) => [px + (x - px) * cs - (y - py) * sn + dx, py + (x - px) * sn + (y - py) * cs + dy];
    return B.rects.map(q => ({ c: f(q.c0[0], q.c0[1]), az: q.az0 - da, hx: q.hx, hy: q.hy }));
  }
  // every change taken back (the plan of the site as it is saved); returns what was asked for, to lay it on again with setze
  function zurueck() {
    const L = LAST;
    anwenden({});
    return L;
  }
  // „Vorher“: the buildings of today as they are; „Nachher“: the draft's changes again
  function vorher(on) {
    if (VOR === !!on) return false;
    VOR = !!on;
    return anwenden(VOR ? {} : LAST);
  }
  // ---------------- garten-richtig (V20w): the small things of today put right ----------------
  function grundDing(obj) {
    const neu = {};
    if (obj && typeof obj === 'object' && !Array.isArray(obj))
      for (const k of HKEYS()) {
        const H = hDing(k),
          c = H.fest ? null : norm(obj[k.slice(2)]);
        if (c && (c.dx || c.dy || c.da)) neu[k] = { dx: c.dx, dy: c.dy, da: c.da };
      }
    if (JSON.stringify(neu) === JSON.stringify(GRUNDH)) return false;
    for (const k of Object.keys(GRUNDH)) delete GRUNDH[k];
    Object.assign(GRUNDH, neu);
    S.offen = true;
    return anwenden(VOR ? {} : LAST);
  }
  const grundDingState = () =>
    Object.fromEntries(Object.entries(GRUNDH).map(([k, g]) => [k.slice(2), { dx: g.dx, dy: g.dy, da: g.da }]));
  // garten-richtig (V20v): what this browser's plan of the site put right, from the start (garden/heute_frueh.js read it)
  if (window.HEUTEFIX && window.HEUTEFIX.START.size) grund(window.HEUTEFIX.START);
  // (V20w) the small things once everything is built (the plan of the site lays its own on when a published plan is newer)
  whenLoaded(() => {
    if (Object.keys(GRUNDH).length) return;
    try {
      const st = JSON.parse(SAVE.raw('pav-site') || 'null');
      if (st && st.v === 1 && st.heute && typeof st.heute === 'object') grundDing(st.heute.ding);
    } catch (e) {}
  });
  return {
    KEYS,
    S,
    zurueck,
    vorher,
    baum,
    baumWeg,
    grund,
    grundState,
    grundVon,
    grundDing,
    grundDingState,
    baeumeOf,
    get baeume() {
      return [...FELL].sort((a, b) => a - b);
    },
    // felled trees and trees put right as a text (gplan/gplan.js: its picture of the site is kept until this changes)
    get baumKey() {
      return (
        [...FELL].sort((a, b) => a - b).join(',') +
        ';' +
        [...GRUND]
          .sort((a, b) => a[0] - b[0])
          .map(([i, d]) => i + ':' + d[0] + ',' + d[1])
          .join('|')
      );
    },
    name: k =>
      NAMEN[k] ||
      (hDing(k) && hDing(k).name) ||
      (bIdx(k) != null && baum(bIdx(k)) && baum(bIdx(k)).name) ||
      (BUILD[k] && BUILD[k].short) ||
      k,
    wegOk: k => WEG_OK.has(k) || !!hDing(k),
    fest: k => !!(hDing(k) && hDing(k).fest),
    dinge,
    schluessel: () => KEYS.concat(HKEYS()),
    terrasseVerlegt,
    setze,
    aend: k => (AKT[k] ? Object.assign({}, AKT[k]) : null),
    alle: () => JSON.parse(JSON.stringify(AKT)),
    weg: k => (bIdx(k) != null ? FELL.has(bIdx(k)) : !!(AKT[k] && AKT[k].weg)),
    inWeg,
    basis,
    rechtecke,
    norm,
  };
})();
window.GBBEST = GBBEST;
