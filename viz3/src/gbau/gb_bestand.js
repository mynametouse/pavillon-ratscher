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
// Events: gbbest:geaendert { keys } after a change was applied.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD, bldRects, bldSet, COL, DOORS, inRect, WALK } from '../core/geo.js';
import { rebuildGrids } from '../game/walkable.js';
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
  // never: a phase from that no game reaches (core/geo.js: colliders [7], walk surfaces [6], doors .ph)
  const NIE = 1e9;
  const BASE = {}, // key → the plan of the site's { dx, dy, da }, taken when a draft first changed it
    AKT = {}, // key → the change applied now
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
  function norm(c) {
    if (!c || typeof c !== 'object') return null;
    const o = { dx: r2(fin(c.dx)), dy: r2(fin(c.dy)), da: winkel(c.da), weg: !!c.weg };
    if (Math.abs(o.dx) > 400 || Math.abs(o.dy) > 400) return null;
    return o.dx || o.dy || o.da || o.weg ? o : null;
  }
  const gleich = (a, b) =>
    (!a && !b) || (!!a && !!b && a.dx === b.dx && a.dy === b.dy && a.da === b.da && a.weg === b.weg);
  const basis = k => {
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
  // ---------------- the trees of today (garden/trees.js BAUMREG, by their index in the site's list): felled in a draft ----------------
  // A felled tree: its instances (bark, crown, every level) get an empty matrix – the one before is kept –, its trunk's collider is off.
  const FELL = new Set(),
    MATR = new Map(),
    LEER = new THREE.Matrix4().makeScale(0, 0, 0),
    M4 = new THREE.Matrix4();
  const mk = (im, i) => im.uuid + ':' + i;
  function baumSetzen(idx, weg) {
    const R = window.BAUMREG && window.BAUMREG.get(idx);
    if (!R || weg === FELL.has(idx)) return false;
    if (weg) FELL.add(idx);
    else FELL.delete(idx);
    for (const [im, i] of R.inst) {
      const k = mk(im, i);
      if (weg && !MATR.has(k)) {
        im.getMatrixAt(i, M4);
        MATR.set(k, M4.clone());
        im.setMatrixAt(i, LEER);
      } else if (!weg && MATR.has(k)) {
        im.setMatrixAt(i, MATR.get(k));
        MATR.delete(k);
      }
      im.instanceMatrix.needsUpdate = true;
    }
    if (R.col != null && COL[R.col]) sperre(COL[R.col], 7, weg);
    return true;
  }
  // a tree's instances that came later (a model tree loads after the draft was laid on)
  function baeumeNach() {
    for (const idx of FELL) {
      const R = window.BAUMREG && window.BAUMREG.get(idx);
      if (!R) continue;
      for (const [im, i] of R.inst)
        if (!MATR.has(mk(im, i))) {
          im.getMatrixAt(i, M4);
          MATR.set(mk(im, i), M4.clone());
          im.setMatrixAt(i, LEER);
          im.instanceMatrix.needsUpdate = true;
          markDirty(true);
        }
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
    return {
      idx,
      x: t[0],
      y: t[1],
      r: t[2],
      h: t[3],
      name: BAUMNAME[t[4]] || (t[3] > 12 ? 'Großer Baum' : 'Baum'),
      weg: FELL.has(idx),
    };
  }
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
    if (FELL.size) baeumeNach();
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
    // the trees: felled what the draft fells, the others stand
    const soll = new Set(baeumeOf(want.baeume));
    let bm = false;
    for (const idx of [...FELL]) if (!soll.has(idx)) bm = baumSetzen(idx, false) || bm;
    for (const idx of soll) if (!FELL.has(idx)) bm = baumSetzen(idx, true) || bm;
    if (bm) keys.push('baeume');
    if (o.leicht) {
      if (keys.length) {
        S.offen = true;
        markDirty(true);
      }
      return keys.length > 0;
    }
    if (!keys.length && !S.offen) return false;
    S.offen = false;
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
      if (!AKT[k].weg || !BUILD[k]) continue;
      for (const r of bldRects(BUILD[k])) if (inRect(r, x, y, pad)) return true;
    }
    return false;
  };
  // the footprint with a change (default: the one applied) – where it would stand, for previews and the ideas
  function rechtecke(k, aend) {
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
  return {
    KEYS,
    S,
    zurueck,
    vorher,
    baum,
    baumWeg,
    baeumeOf,
    get baeume() {
      return [...FELL].sort((a, b) => a - b);
    },
    name: k => NAMEN[k] || (BUILD[k] && BUILD[k].short) || k,
    wegOk: k => WEG_OK.has(k),
    setze,
    aend: k => (AKT[k] ? Object.assign({}, AKT[k]) : null),
    alle: () => JSON.parse(JSON.stringify(AKT)),
    weg: k => !!(AKT[k] && AKT[k].weg),
    inWeg,
    basis,
    rechtecke,
    norm,
  };
})();
window.GBBEST = GBBEST;
