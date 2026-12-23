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
// generator belong to the game). v25-werkstatt: its building alone can go – posts, roof, walls; the machines stay (BUILD.werkstatt.nurHaus).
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
//   GBBEST.aufPlatte(immer?)          today's garage untouched on its slab: the change that puts the draft's garage there, else null
//                                     (immer: also when the draft has moved it or taken it away)
//   GBBEST.garVon(da?, m?)            natur-haus2: the change that puts the garage with its middle at m, turned by da against today – default: exactly on
//                                     its slab. A draft's garage is kept in metres and degrees against the place of the garage of the later phases (so all
//                                     drafts hold whatever is shown); as long as today's garden is shown it is the old tin garage that stands there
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
//                                     (v25-werkstatt: { werk: true } – with the machines of the workshop, werk/platz_stueck.js)
//   GBBEST.ding(key)                  one of them, the workshop's too, or null
//   GBBEST.schluessel()               every key a draft may change: the buildings, then the small things
//   GBBEST.fest(key)                  can only be taken away
//   GBBEST.nachbar(key)               v27-nachbarn: a building of the neighbours ('h:nb-…', 'h:haus:…'): only put right, never changed by a draft – dinge() has
//                                     them with { nachbar: true } only, schluessel() never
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
// garten-bestand2: the garden of today put right, part 2 – what does not stand in reality, a tree's size, a tree the model lacks. All
// of it is the plan of the site's (site.heute – the format: gbau/gb_bestand_rein.js), holds in every draft, in „Vorher“ and in the
// game, and a draft's own changes lie on top of it:
//   a tree          GBBEST.baumFehlt(idx, on)        does not stand (hidden like a felled one, no trunk, no shade for the advisers)
//                   GBBEST.baumGroesse(idx, h, r)    its height and crown radius (drawn larger or smaller from its foot; null: as the site)
//                   GBBEST.baumNeu(art, x, y, h?, r?) → idx   a tree the model lacks, of a kind of GBBESTREIN.ARTEN: built from the
//                                                    tree kit like the garden's own, the site's tree n0 + its number – stock like the
//                                                    others (shade, advisers, ideas, felled in a draft, the leaves of the season)
//                   GBBEST.baumEntf(idx)             … taken out again          GBBEST.baumOrt(idx, { dx, dy } | null)   its place
//                   GBBEST.baumArt(idx, art)         its kind (G-022) – height kept, crown into the band of the new kind
//                   GBBEST.baumProbe(idx, [dx, dy] | null)   shown only, away from where it is kept (a drag on its way)
//                   GBBEST.baumBand(idx)             { h: [least, most], r: [least, widest crown radius at its height] }
//   a small thing   site.heute.ding[key].weg         does not stand: hidden with its colliders, floors and seats
//   a building      site.heute.ding['bau:' + key]    does not stand: away like one a draft took away (not the workshop)
//                   GBBEST.fehlt(key)                does not stand in reality ('b:' + idx, 'h:' + key, a building's key)
//                   GBBEST.korrekturen()             everything put right, for the workplace's list
// v27-ferne: every tree one sees, not only the garden's – the numbers 1 000 000 + i (a measured tree of the surroundings) and 2 000 000 + i (a shrub of today) go
// through the same functions (gbau/gb_fernbaum.js does the work, gbau/gb_fernbaum_rein.js has the format): baum (with wo: 'garten' | 'nachbar' | 'umgebung'; those
// also t: 'fern' | 'strauch' and woher, where the model has them from), baumOrt, baumGroesse, baumFehlt, baumBand, baumProbe, baumWeg, grundVon, fehlt, korrekturen.
//                   GBBEST.baumStufe(idx, 'h' | 'r', ±1)   the height or crown radius one push further
// Events: gbbest:geaendert { keys } after a change was applied.
import * as THREE from 'three';
import { V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, VEG, whenLoaded } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBLAGE } from './gb_lage.js';
import { BUILD, bldEigen, bldRects, bldSet, COL, DOORS, inRect, PHN, WALK } from '../core/geo.js';
import { rebuildGrids } from '../game/walkable.js';
import { TREEG, TREES, treeLeafLevels } from '../garden/trees.js';
import { GARAGE } from '../garden/garage.js'; // garten-umbau (V21u): the old garage on the slab
import { GBUMBAU } from './gb_umbau.js';
import { GBHUELLE } from './gb_huelle.js'; // echt-bauen umbau
import { GBBESTREIN } from './gb_bestand_rein.js';
import { GBFERN } from './gb_fernbaum.js'; // v27-ferne: the trees round the garden and today's shrubs
import { GBFERNREIN } from './gb_fernbaum_rein.js';
import { GBHAUS } from './gb_fernhaus.js'; // v27-nachbarn: the neighbours' buildings and the houses round the garden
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
  const WEG_OK = new Set(['bungalow', 'holzhaus', 'garage', 'carport', 'greenhouse', 'washhouse', 'werkstatt']); // (v25-werkstatt: the workshop's building; its machines stay)
  // garten-bestand (V20t): a small thing of today by its key in a draft ('h:tisch' → garden/heute_reg.js HEUTE 'tisch')
  const hDing = k =>
    typeof k === 'string' && k.startsWith('h:') && window.HEUTE ? window.HEUTE.get(k.slice(2)) || null : null;
  const HKEYS = () => (window.HEUTE ? [...window.HEUTE.keys()].map(k => 'h:' + k) : []);
  // v27-nachbarn: a building of the neighbours – never a draft's to change, only to be put right
  const nachbar = k => !!(hDing(k) && hDing(k).nachbar);
  // garten-richtig (V20v): a tree of today by its key in the workplace ('b:12' → the site's tree 12), null for anything else
  const bIdx = k => {
    if (typeof k !== 'string' || !k.startsWith('b:') || !/^\d+$/.test(k.slice(2))) return null;
    const i = +k.slice(2);
    if (GBFERN.art(i)) return GBFERN.da(i) ? i : null; // v27-ferne
    return window.BAUMREG && window.BAUMREG.has(i) ? i : null;
  };
  // never: a phase from that no game reaches (core/geo.js: colliders [7], walk surfaces [6], doors .ph)
  const NIE = 1e9;
  const BASE = {}, // key → the plan of the site's { dx, dy, da }, taken when a draft first changed it
    AKT = {}, // key → the change applied now
    GRUNDH = {}, // garten-richtig (V20w): 'h:' + key → { dx, dy, da } a small thing of today put right
    EFF = {}, // 'h:' + key → what is applied to it: put right and the draft's change together
    EFFB = {}, // garten-bestand2: a building's key → what is applied to it: the draft's change, away when it does not stand
    HFEHLT = new Set(), // garten-bestand2: 'h:' + key – a small thing of today that does not stand in reality
    BFEHLT = new Set(), // garten-bestand2: a building of today that does not stand in reality
    ALT = new Map(); // what a removal changed → the value before (colliders, floors, doors)
  const S = { n: 0, ms: 0, offen: false, gar: 'null' };
  let LAST = {}, // the changes last asked for (world/siteplan.js lays them on again after loading its plan: zurueck)
    VOR = false; // „Vorher“ of the workplace (gg/gg_ansicht.js): the garden of today, whatever the draft says
  const fin = v => (Number.isFinite(+v) ? +v : 0);
  const r2 = v => Math.round(v * 100) / 100;
  const winkel = a => {
    const w = ((((fin(a) + 180) % 360) + 360) % 360) - 180;
    return Math.abs(w) < 1e-6 ? 0 : r2(w);
  };
  // lage: with the garden at its real place offsets lie turned – kept finer, so that turned back they are the round ones again
  const rV = LAGE.an ? v => Math.round(v * 1e6) / 1e6 || 0 : r2;
  // lage: where a building already stands turned as today's place (its own module put it there), its plan's offsets count from there
  const heim = k => (window.SITEPLAN && SITEPLAN.heim ? SITEPLAN.heim(k) : { dx: 0, dy: 0, da: 0 });
  // k (garten-bestand V20t): a key that can only be taken away (GBBEST.fest) keeps only that
  // (v25-werkstatt: a machine of the workshop has choices of its own, o – werk/platz_stueck.js cleans them up)
  let grundDa = false; // v25-werkstatt: what was put right of the garden of today has been read
  function norm(c, k) {
    if (!c || typeof c !== 'object') return null;
    const o = { dx: rV(fin(c.dx)), dy: rV(fin(c.dy)), da: winkel(c.da), weg: !!c.weg };
    if (Math.abs(o.dx) > 400 || Math.abs(o.dy) > 400) return null;
    const H = k && c.o ? hDing(k) : null,
      // (v25-werkstatt: what differs from its real size – all of it as long as that one is not read yet)
      w = H && H.normO ? H.normO(c.o, (GRUNDH[k] || {}).o, !grundDa) : null;
    if (w) return Object.assign(o, { o: w });
    if (k && hDing(k) && hDing(k).fest) return o.weg ? { dx: 0, dy: 0, da: 0, weg: true } : null;
    return o.dx || o.dy || o.da || o.weg ? o : null;
  }
  // garten-richtig (V20w): a small thing's base and the draft's change together
  const plus = (g, c) =>
    !g
      ? c
      : !c
        ? Object.assign({ dx: g.dx, dy: g.dy, da: g.da, weg: false }, g.o && { o: g.o })
        : Object.assign(
            { dx: rV(g.dx + c.dx), dy: rV(g.dy + c.dy), da: winkel(g.da + c.da), weg: c.weg },
            (g.o || c.o) && { o: Object.assign({}, g.o, c.o) }
          );
  const gleich = (a, b) =>
    (!a && !b) ||
    (!!a &&
      !!b &&
      a.dx === b.dx &&
      a.dy === b.dy &&
      a.da === b.da &&
      a.weg === b.weg &&
      JSON.stringify(a.o || 0) === JSON.stringify(b.o || 0));
  const basis = k => {
    // garten-richtig (V20w): a small thing of today – where it was put right
    if (hDing(k)) return Object.assign({ dx: 0, dy: 0, da: 0 }, GRUNDH[k] || {});
    const B = BUILD[k];
    if (!B) return { dx: 0, dy: 0, da: 0 };
    // (garten-bestand2: one that only does not stand was not moved – it is where the plan of the site puts it, whoever moved it since)
    const e = EFFB[k];
    return e && BASE[k] && (e.dx || e.dy || e.da) ? Object.assign({}, BASE[k]) : { dx: B.dx, dy: B.dy, da: B.da };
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
  function dazu(B, R = bldEigen(B)) {
    const PL = window.PLANNER;
    if (!PL || !Array.isArray(PL.ITEMS)) return [];
    return PL.ITEMS.filter(it => it.added && !it.removed && R.some(r => inRect(r, it.x, it.y)));
  }
  function wegSetzen(k, aus) {
    const B = BUILD[k];
    if (!B || !!B.weg === aus) return false;
    if (B.nurHaus) return B.nurHaus(aus); // v25-werkstatt: only the building – what stands in it is a thing of its own (werk/platz_stueck.js)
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
    for (const it of B.items.concat(aus ? (B.wegDazu = dazu(B, bldRects(B))) : B.wegDazu || [])) {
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
    if (H.recht) return H.recht(c); // v25-werkstatt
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
    if (H.setze) return H.setze(c); // v25-werkstatt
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
    if (H.mit) H.mit(t, L, dz, aus); // v27-nachbarn: its corners lie in nets it shares (gbau/gb_fernhaus.js)
    for (const it of (H.mit && H.glb) || []) if (it.colIdx != null && COL[it.colIdx]) sperre(COL[it.colIdx], 7, aus);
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
  // garten-bestand2: without those that do not stand in reality (o.alle: with them, marked fehlt)
  // v25-werkstatt: the machines of the workshop only when asked for (o.werk), and only while today's workshop stands
  function dinge(o = {}) {
    return (
      HKEYS()
        .filter(k => o.alle || !HFEHLT.has(k))
        .filter(k => !hDing(k).werk || (o.werk && window.WSTUECK && window.WSTUECK.da()))
        // v27-nachbarn: what is the neighbours' only when asked for – no draft, no adviser clears it away; a house round the garden only once it was put
        // right (o.haus: every one that was ever pointed at)
        .filter(k => !nachbar(k) || (o.nachbar && (!hDing(k).haus || o.haus || !!GRUNDH[k] || HFEHLT.has(k))))
        .map(k => {
          const H = hDing(k),
            c = AKT[k] || null;
          return {
            key: k,
            name: H.name,
            art: H.art,
            fest: H.fest,
            weg: !!(c && c.weg),
            fehlt: HFEHLT.has(k),
            r: dingRecht(H, EFF[k] || null),
            ...(H.werk && { werk: true, typ: H.typ, o: H.S.o }),
            ...(H.nachbar && { nachbar: true, haus: !!H.haus }), // v27-nachbarn (haus: one of the houses round the garden)
          };
        })
    );
  }
  // v25-werkstatt: one small thing of today by its key ('h:…'), the workshop's too, or null
  const ding = k => (hDing(k) && dinge({ werk: true, nachbar: true, haus: true }).find(q => q.key === k)) || null;
  // ---------------- the trees of today (garden/trees.js BAUMREG, by their index in the site's list): felled in a draft, put right for good ----------------
  // A felled tree: its instances (bark, crown, every level) get an empty matrix, its trunk's collider is off. One put right (V20v):
  // its instances are shifted, its collider too. Both start from the matrix and the collider as they were built (kept at the first touch).
  // garten-bestand2: one that does not stand in reality is away like a felled one – in every draft, in „Vorher“ and in the game; one
  // whose size was put right is drawn larger or smaller from its foot.
  const rV0 = v => (LAGE.an ? Math.round(v * 1e4) / 1e4 : v); // lage
  const FELL = new Set(),
    RUECK = new Map(), // idx → [dx, dy] it is shown away from where it was built (put right, or a drag on its way)
    GRUND = new Map(), // idx → [dx, dy] put right (kept in the plan of the site)
    GROSS = new Map(), // garten-bestand2: idx → [h, r] its height and crown radius put right
    GFEHLT = new Set(), // garten-bestand2: idx – does not stand in reality
    NEUB = new Map(), // garten-bestand2: idx → { id, x, y, art, h, r } a tree the model lacks
    M0 = new Map(), // an instance → its matrix as built
    C0 = new Map(), // idx → its collider's box as built
    NEU = new Set(), // meshes whose instances changed: their bounding spheres are due
    M4 = new THREE.Matrix4();
  let NR = 0; // garten-bestand2: the number the next added tree gets
  // where the site has each tree and how large (garden/heute_frueh.js kept the places before anything was put right)
  // (lage: the list and HEUTEFIX are the drawing's; here every place is the real one – what is written back into the list is turned back)
  const ST0 = (window.SITE && window.SITE.trees) || [],
    BAUM0 = GBLAGE.poly((window.HEUTEFIX && window.HEUTEFIX.ORIG) || ST0.map(t => [t[0], t[1]])).map(p => [
      rV0(p[0]),
      rV0(p[1]),
    ]),
    N0 = BAUM0.length,
    GR0 = ST0.slice(0, N0).map(t => [t[3], t[2]]),
    FERN = 1e6; // a number given up leaves a place holder out there (the site's list has no gaps)
  const mk = (im, i) => im.uuid + ':' + i;
  const kitDick = h => Math.min(0.28, 0.06 + h * 0.012); // a kit tree's trunk (garden/trees.js)
  // garten-bestand2: how much wider and higher a tree is drawn than it was built ([across, up]) – null: as built
  function faktor(idx) {
    const g = GROSS.get(idx),
      g0 = GR0[idx];
    if (!g || !g0 || !(g0[0] > 0) || !(g0[1] > 0)) return null;
    const fh = g[0] / g0[0],
      fw = THREE.MathUtils.clamp(g[1] / g0[1], fh * 0.75, fh * 1.3);
    return Math.abs(fh - 1) < 1e-4 && Math.abs(fw - 1) < 1e-4 ? null : [fw, fh];
  }
  const LUFT = new Set(); // natur-innen: trees that are not drawn for a while (luft)
  function baumZeigen(idx) {
    const R = window.BAUMREG && window.BAUMREG.get(idx);
    if (!R) return;
    const d = RUECK.get(idx) || null,
      weg = FELL.has(idx) || GFEHLT.has(idx),
      f = faktor(idx),
      o = BAUM0[idx] || null;
    for (const [im, i] of R.inst) {
      const k = mk(im, i);
      let m0 = M0.get(k);
      if (!m0) {
        im.getMatrixAt(i, M4);
        M0.set(k, (m0 = M4.clone()));
      }
      M4.copy(m0);
      const e = M4.elements;
      // garten-bestand2: larger or smaller from its foot on the ground (the world's x east, y up, z south)
      if (f && o) {
        for (const j of [0, 4, 8]) {
          e[j] *= f[0];
          e[j + 1] *= f[1];
          e[j + 2] *= f[0];
        }
        e[12] = o[0] + (e[12] - o[0]) * f[0];
        e[13] *= f[1];
        e[14] = -o[1] + (e[14] + o[1]) * f[0];
      }
      if (d) {
        e[12] += d[0];
        e[14] -= d[1];
      }
      // felled: nothing of it is drawn (no size), where it stands – the mesh's sphere keeps its place
      if (weg || LUFT.has(idx)) for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[j] = 0; // natur-innen: LUFT
      im.setMatrixAt(i, M4);
      im.instanceMatrix.needsUpdate = true;
      NEU.add(im);
    }
    const e = R.col != null ? COL[R.col] : null;
    if (e) {
      let c0 = C0.get(idx);
      if (!c0) C0.set(idx, (c0 = e.slice(0, 4)));
      const dx = d ? d[0] : 0,
        dy = d ? d[1] : 0,
        mx = (c0[0] + c0[1]) / 2,
        my = (c0[2] + c0[3]) / 2,
        rad0 = (c0[1] - c0[0]) / 2,
        g = GROSS.get(idx),
        g0 = GR0[idx],
        // garten-bestand2: a kit tree's trunk is as thick as its height asks – the trunks of the models (apple, fir) stay
        rad = g && g0 && Math.abs(rad0 - kitDick(g0[0])) < 1e-6 ? kitDick(g[0]) : rad0;
      e[0] = mx - rad + dx;
      e[1] = mx + rad + dx;
      e[2] = my - rad + dy;
      e[3] = my + rad + dy;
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
  // natur-innen: these trees are not drawn for as long, nothing else about them changes – their crowns hang over a house one furnishes from above
  // (gg/gg_einrichten.js); null: all of them again
  function luft(L) {
    const soll = new Set(L || []),
      neu = [...new Set([...LUFT, ...soll])].filter(idx => LUFT.has(idx) !== soll.has(idx));
    if (!neu.length) return;
    for (const idx of neu) {
      if (soll.has(idx)) LUFT.add(idx);
      else LUFT.delete(idx);
      baumZeigen(idx);
    }
    kugeln();
    markDirty(true);
  }
  // a tree's instances that came later (a model tree loads after the draft was laid on)
  function baeumeNach() {
    let n = 0;
    for (const idx of new Set([...FELL, ...RUECK.keys(), ...GROSS.keys(), ...GFEHLT])) {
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
  // what a tree of today is called (site.js: [x, y, crown radius, height, kind]; an added tree: its kind of GBBESTREIN.ARTEN)
  const BAUMNAME = { alder: 'Erle', cherry: 'Kirschbaum', apple: 'Apfelbaum', willow: 'Weide', tree: 'Laubbaum' };
  for (const [k, A] of Object.entries(GBBESTREIN.ARTEN)) BAUMNAME[k] = BAUMNAME[k] || A.name;
  function baum(idx) {
    if (GBFERN.art(idx)) return GBFERN.baum(idx); // v27-ferne
    const t = window.SITE && window.SITE.trees && window.SITE.trees[idx];
    if (!t || !(window.BAUMREG && window.BAUMREG.has(idx))) return null;
    const o = BAUM0[idx] || [t[0], t[1]],
      d = RUECK.get(idx) || null,
      g0 = GR0[idx] || [t[3], t[2]];
    return {
      idx,
      x: d ? r2(o[0] + d[0]) : o[0],
      y: d ? r2(o[1] + d[1]) : o[1],
      xs: o[0],
      ys: o[1],
      r: t[2],
      h: t[3],
      name: BAUMNAME[t[4]] || (g0[0] > 12 ? 'Großer Baum' : 'Baum'),
      weg: FELL.has(idx),
      richtig: GRUND.has(idx),
      // garten-bestand2
      h0: g0[0],
      r0: g0[1],
      gross: GROSS.has(idx),
      fehlt: GFEHLT.has(idx),
      neu: NEUB.has(idx),
      wo: GBFERN.wo(o[0] + (d ? d[0] : 0), o[1] + (d ? d[1] : 0)), // v27-ferne: 'garten' | 'nachbar' | 'umgebung'
    };
  }
  // ---------------- garten-bestand2: trees the model lacks – built like a near tree of garden/trees.js, one set of meshes each ----------------
  const NEUM = new Map(), // idx → { art, ms: its meshes, lod: its two sets of levels, col: index in COL, ib: the bark that carries its place, da }
    ZW = new Map(), // leaf cards of the kit → their twin for the added trees
    AUF = new THREE.Vector3(0, 1, 0),
    Q4 = new THREE.Quaternion(),
    S4 = new THREE.Vector3(),
    FARBE = new THREE.Color();
  const kitOf = art => {
    const A = GBBESTREIN.ARTEN[art];
    return (A && TREES[A.kit]) || null;
  };
  // the same turn and the same shade of green whenever a tree is built: from its number
  const wuerfel = (id, k) => {
    const v = Math.sin((id + 1) * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  // The leaf cards of a kind are shared by every tree of that kind in the game – never changed. The added trees draw a twin of
  // them: the same vertices, an index of its own in a shuffled order, so that the season can thin their crowns (the first share of
  // the cards is drawn) as garden/laub_jahr.js does for the trees the garden was built with.
  function zwilling(g, kit) {
    let t = ZW.get(g);
    if (t) return t;
    if (!g.index) return g;
    t = new THREE.BufferGeometry();
    for (const [n, a] of Object.entries(g.attributes)) t.setAttribute(n, a);
    const ix = g.index.array.slice(),
      n = Math.floor(ix.length / 6);
    let s = 20261215;
    const z = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(z() * (i + 1));
      if (i === j) continue;
      for (let q = 0; q < 6; q++) {
        const v = ix[i * 6 + q];
        ix[i * 6 + q] = ix[j * 6 + q];
        ix[j * 6 + q] = v;
      }
    }
    t.setIndex(new THREE.BufferAttribute(ix, 1));
    t.boundingBox = g.boundingBox ? g.boundingBox.clone() : null;
    t.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null;
    t.name = (g.name || 'leaves') + ' (added trees)';
    t.userData.karten = n;
    t.userData.kit = kit;
    ZW.set(g, t);
    return t;
  }
  function neuBauen(t) {
    const A = GBBESTREIN.ARTEN[t.art],
      K = kitOf(t.art);
    if (!K || !K.bg || !K.lg) return null;
    const LG = treeLeafLevels(K),
      ib = new THREE.InstancedMesh(K.bg, K.bark, 1),
      il = new THREE.InstancedMesh(zwilling(LG[0], A.kit), K.leaf, 1),
      ms = [ib, il],
      hell = 0.86 + wuerfel(t.id, 1) * 0.2;
    il.setColorAt(0, FARBE.setRGB(hell, hell, hell));
    il.instanceMatrix = ib.instanceMatrix;
    // three levels each for bark and crown, as a near cell of the garden's trees
    const lv = [1, 2].map(j => [
      new THREE.InstancedMesh(j === 1 ? K.bgMid : K.bgFar, K.bark, 1),
      new THREE.InstancedMesh(zwilling(LG[j], A.kit), K.leaf, 1),
    ]);
    for (const [b, l] of lv) {
      b.instanceMatrix = l.instanceMatrix = ib.instanceMatrix;
      l.instanceColor = il.instanceColor;
      ms.push(b, l);
    }
    for (const im of ms) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.frustumCulled = true;
      im.userData.noMerge = true;
      if (im.material === K.leaf) im.customDepthMaterial = K.depth;
    }
    COL.push([0, 0, 0, 0, 0, 4, 'tree', undefined, undefined]);
    return {
      art: t.art,
      kit: A.kit,
      ms,
      ib,
      farbe: il.instanceColor,
      hell,
      lod: [
        { ms: [ib, lv[0][0], lv[1][0]], d: [30, 110], sh: 1 },
        { ms: [il, lv[0][1], lv[1][1]], d: [30, 110], sh: 1 },
      ],
      col: COL.length - 1,
      da: false,
    };
  }
  // an added tree where and as large as t says (built at the first time, shown again after it was taken out)
  function neuStellen(idx, t) {
    let R = NEUM.get(idx);
    if (R && R.art !== t.art) {
      // (a felling in this draft belongs to the draft, not to the kind: it stays across the new kind)
      const weg = FELL.has(idx);
      neuWeg(idx);
      NEUM.delete(idx);
      if (weg) FELL.add(idx);
      R = null;
    }
    if (!R) {
      R = neuBauen(t);
      if (!R) return false;
      NEUM.set(idx, R);
    }
    const K = kitOf(t.art),
      sy = t.h / K.H,
      sx = THREE.MathUtils.clamp(t.r / K.R, sy * 0.75, sy * 1.3),
      rad = kitDick(t.h);
    Q4.setFromAxisAngle(AUF, wuerfel(t.id, 0) * 6.283);
    M4.compose(V(t.x, t.y, 0), Q4, S4.set(sx, sy, sx));
    R.ib.setMatrixAt(0, M4);
    R.ib.instanceMatrix.needsUpdate = true;
    M0.set(mk(R.ib, 0), M4.clone());
    C0.set(idx, [t.x - rad, t.x + rad, t.y - rad, t.y + rad]);
    if (!R.da) {
      R.da = true;
      for (const im of R.ms) TREEG.add(im);
      for (const L of R.lod) VEG.add(L);
    }
    window.BAUMREG.set(idx, { inst: [[R.ib, 0]], col: R.col });
    RUECK.delete(idx);
    baumZeigen(idx);
    LAUBK = '';
    return true;
  }
  function neuWeg(idx) {
    const R = NEUM.get(idx);
    if (!R || !R.da) return;
    R.da = false;
    for (const im of R.ms) TREEG.remove(im);
    for (const L of R.lod) {
      const i = VEG.lod.indexOf(L);
      if (i >= 0) VEG.lod.splice(i, 1);
    }
    if (COL[R.col]) sperre(COL[R.col], 7, true);
    window.BAUMREG.delete(idx);
    FELL.delete(idx);
    RUECK.delete(idx);
    C0.delete(idx);
    M0.delete(mk(R.ib, 0));
  }
  // What the season asks of the added trees' leaves (garden/laub_jahr.js works the year out and sets the trees the garden was built
  // with; these follow it): how many of their cards are drawn, and their colour – each tree's own shade times the season's factor.
  let LAUBK = '';
  function laub() {
    const LJ = window.LAUBJAHR;
    if (!NEUM.size || !LJ || !LJ.jetzt || !LJ.blatt) return;
    let J = null;
    try {
      J = LJ.jetzt();
    } catch (e) {}
    if (!J || J.aus || J.doy == null || !J.arten) return;
    const k = J.doy + ':' + [...NEUM].map(([i, R]) => i + R.art + (R.da ? 1 : 0)).join(',');
    if (k === LAUBK) return;
    LAUBK = k;
    let neu = false;
    for (const g of ZW.values()) {
      const Z = J.arten[g.userData.kit];
      if (!Z) continue;
      const n = g.userData.karten | 0,
        zahl = !Z.sichtbar ? 0 : Z.anteil >= 1 ? Infinity : Math.max(1, Math.round(n * Z.anteil)) * 6;
      if (g.drawRange.count !== zahl) {
        g.setDrawRange(0, zahl);
        neu = true;
      }
    }
    for (const R of NEUM.values()) {
      let B = null;
      try {
        B = LJ.blatt(R.kit);
      } catch (e) {}
      const f = B && Array.isArray(B.faktor) ? B.faktor : null;
      if (!f || !R.farbe) continue;
      const a = R.farbe.array;
      for (let i = 0; i < 3; i++) {
        const v = R.hell * f[i];
        if (Math.abs(a[i] - v) > 1e-5) {
          a[i] = v;
          R.farbe.needsUpdate = true;
          neu = true;
        }
      }
    }
    if (neu) markDirty(true);
  }
  // ---------------- garten-richtig (V20v): the trees put right ----------------
  const gleichM = (A, B) =>
    A.size === B.size && [...A].every(([i, d]) => B.has(i) && B.get(i)[0] === d[0] && B.get(i)[1] === d[1]);
  const steht = i => !!(window.BAUMREG && window.BAUMREG.has(i)) && i < N0 && !!BAUM0[i];
  // garten-bestand2: a tree's size in its limits ([h, r]; 0: as the site has it) – null when that is the size the site has
  function grossOk(i, g) {
    const g0 = GR0[i];
    if (!g || !g0 || !(g0[0] > 0) || !(g0[1] > 0)) return null;
    const h = g[0] ? GBBESTREIN.hoehe(g[0]) : g0[0],
      r = GBBESTREIN.krone(g[1] || g0[1], h, g0[1] / g0[0]);
    return h === g0[0] && r === g0[1] ? null : [h, r];
  }
  // (an added tree: of the kit's shape – garden/trees.js draws a crown between three quarters and a third more of it)
  function neuOk(t) {
    const K = kitOf(t.art);
    if (!K || !(K.H > 0) || !(K.R > 0)) return null;
    const h = GBBESTREIN.hoehe(t.h);
    return { id: t.id, x: t.x, y: t.y, art: t.art, h, r: GBBESTREIN.krone(t.r, h, K.R / K.H) };
  }
  const neuGleich = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y && a.art === b.art && a.h === b.h && a.r === b.r;
  const baumZ = () => ({ M: new Map(GRUND), G: new Map(GROSS), F: new Set(GFEHLT), N: new Map(NEUB), nr: NR });
  // L: the stored list (everything of the trees: places, sizes, those that do not stand, those added) – or a Map(index → [dx, dy]):
  // the places of the site's trees alone, the rest stays. o.probe: shown only (a drag on its way – grund(grundState()) or the next
  // real call puts back what is kept)
  // lage: the site names some trees at other places than the drawing did (garden/site_lage.js: measured on the aerial photo, both lists in
  // the same order). A tree put right in the other list is named by its place there – it gets the name it has here and stays where it was put.
  function namen(L) {
    const S = window.SITE || {},
      W = window.SITELAGE || {},
      A = LAGE.an ? W.namen || (W.alt && W.alt.trees) : S.echt && S.echt.trees;
    if (!Array.isArray(L) || !Array.isArray(A)) return L;
    const nah = (p, q) => !!p && !!q && Math.hypot(p[0] - q[0], p[1] - q[1]) <= 0.3,
      alt = GBLAGE.poly(A.map(t => [t[0], t[1]]));
    return L.map(e => {
      if (!Array.isArray(e) || e.length < 4 || !e.slice(0, 4).every(Number.isFinite)) return e;
      if (BAUM0.some(b => nah(b, e))) return e;
      const i = alt.findIndex(p => nah(p, e)),
        b = i >= 0 ? BAUM0[i] : null,
        weg = r2(e[2]) || r2(e[3]); // (one that only got another size or does not stand was not moved)
      return b ? [b[0], b[1], weg ? r2(e[0] + e[2] - b[0]) : 0, weg ? r2(e[1] + e[3] - b[1]) : 0, ...e.slice(4)] : e;
    });
  }
  function grund(L, o = {}) {
    const nurOrte = L instanceof Map, // (v27-ferne: such a map says nothing about the trees round the garden)
      Z = nurOrte ? Object.assign(baumZ(), { M: new Map(L) }) : GBBESTREIN.baumLies(namen(L), BAUM0),
      vorher = JSON.stringify(grundState());
    if (!nurOrte && !o.probe) GBFERN.setze(L); // v27-ferne: the list names them too
    for (const [i, d] of [...Z.M]) if (!steht(i) || !(d[0] || d[1]) || Math.hypot(d[0], d[1]) > 80) Z.M.delete(i);
    const anders = !gleichM(Z.M, RUECK);
    if (anders) {
      for (const idx of new Set([...RUECK.keys(), ...Z.M.keys()])) {
        const a = RUECK.get(idx),
          b = Z.M.get(idx);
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
    GRUND.clear();
    for (const [i, d] of Z.M) GRUND.set(i, d);
    if (!nurOrte) {
      // garten-bestand2: sizes, the trees that do not stand, the added ones
      const neuG = new Map(),
        neuF = new Set(),
        zeig = new Set();
      for (const [i, g] of Z.G) {
        const q = steht(i) ? grossOk(i, g) : null;
        if (q) neuG.set(i, q);
      }
      for (const i of Z.F) if (steht(i)) neuF.add(i);
      for (const i of new Set([...GROSS.keys(), ...neuG.keys()])) {
        const a = GROSS.get(i),
          b = neuG.get(i);
        if (!(a && b && a[0] === b[0] && a[1] === b[1])) zeig.add(i);
      }
      for (const i of new Set([...GFEHLT, ...neuF])) if (GFEHLT.has(i) !== neuF.has(i)) zeig.add(i);
      GROSS.clear();
      for (const [i, g] of neuG) GROSS.set(i, g);
      GFEHLT.clear();
      for (const i of neuF) GFEHLT.add(i);
      for (const idx of [...NEUB.keys()])
        if (!Z.N.has(idx)) {
          neuWeg(idx);
          NEUB.delete(idx);
        }
      for (const [idx, t0] of Z.N) {
        const t = neuOk(t0);
        if (t && neuGleich(NEUB.get(idx), t) && NEUM.get(idx) && NEUM.get(idx).da) continue;
        if (t && neuStellen(idx, t)) NEUB.set(idx, t);
        else if (NEUB.has(idx)) {
          neuWeg(idx);
          NEUB.delete(idx);
        }
      }
      NR = Math.max(Z.nr | 0, ...[...NEUB.values()].map(t => t.id + 1), 0);
      for (const i of zeig) baumZeigen(i);
      kugeln();
      // (a tree added in winter is bare at once)
      if (NEUM.size) laub();
    }
    // the site's list has each tree where it stands and as large as it is; the added trees follow the site's own
    const T = (window.SITE && window.SITE.trees) || [];
    let hoch = N0;
    for (const idx of NEUB.keys()) hoch = Math.max(hoch, idx + 1);
    if (T.length >= N0) T.length = hoch;
    T.forEach((t, i) => {
      if (i >= N0 || !BAUM0[i] || !t) return;
      const d = GRUND.get(i),
        g = GROSS.get(i),
        g0 = GR0[i];
      const q = d ? [r2(BAUM0[i][0] + d[0]), r2(BAUM0[i][1] + d[1])] : BAUM0[i],
        o = LAGE.an ? LAGE.zurueck(q[0], q[1]).map(rV0) : q; // lage: the list is the drawing's
      t[0] = o[0];
      t[1] = o[1];
      if (g0) {
        t[3] = g ? g[0] : g0[0];
        t[2] = g ? g[1] : g0[1];
      }
    });
    if (T.length >= N0)
      for (let i = N0; i < hoch; i++) {
        const t = NEUB.get(i);
        T[i] = t ? [...LAGE.zurueck(t.x, t.y), t.r, t.h, t.art] : [FERN, FERN, 0, 0, 'leer'];
      }
    if (!anders && JSON.stringify(grundState()) === vorher) return false;
    rebuildGrids();
    markDirty(true);
    KERN.emit('gbbest:geaendert', { keys: ['heute'] });
    return true;
  }
  const grundState = () => GBBESTREIN.baumListe(baumZ(), BAUM0).concat(GBFERN.liste());
  const grundVon = idx =>
    GBFERN.art(idx)
      ? GBFERN.ort(idx) // v27-ferne
      : GRUND.has(idx)
        ? { dx: GRUND.get(idx)[0], dy: GRUND.get(idx)[1] }
        : null;
  // ---------------- garten-bestand2: one tree put right – through the stored list, so one path checks and applies everything ----------------
  function baumAend(fn) {
    const Z = baumZ();
    fn(Z);
    return grund(GBBESTREIN.baumListe(Z, BAUM0).concat(GBFERN.liste()));
  }
  // v27-ferne: the same for a measured tree of the surroundings or a shrub of today (c: { dx, dy }, { h, r } or { weg })
  const fernAend = (idx, c) => GBFERN.da(idx) && grund(GBBESTREIN.baumListe(baumZ(), BAUM0).concat(GBFERN.mit(idx, c)));
  // where it stands: a tree of the site { dx, dy } from where the site has it (null: there); an added tree is moved by { dx, dy }
  const baumOrt = (idx, c) =>
    GBFERN.art(idx)
      ? fernAend(idx, { dx: (c && c.dx) || 0, dy: (c && c.dy) || 0 })
      : baumAend(Z => {
          if (idx < N0) {
            if (c && (c.dx || c.dy)) Z.M.set(idx, [r2(c.dx), r2(c.dy)]);
            else Z.M.delete(idx);
          } else {
            const t = Z.N.get(idx);
            if (t && c && (c.dx || c.dy)) Z.N.set(idx, Object.assign({}, t, { x: r2(t.x + c.dx), y: r2(t.y + c.dy) }));
          }
        });
  // its height and crown radius (h or r null: as it is; both null for a tree of the site: as the site has it)
  const baumGroesse = (idx, h, r) =>
    GBFERN.art(idx)
      ? fernAend(idx, h == null && r == null ? { h: 0, r: 0 } : (b => b && { h: h ?? b.h, r: r ?? b.r })(baum(idx)))
      : baumAend(Z => {
          if (idx < N0) {
            const b = baum(idx);
            if (!b) return;
            if (h == null && r == null) Z.G.delete(idx);
            else Z.G.set(idx, [h == null ? b.h : h, r == null ? b.r : r]);
          } else {
            const t = Z.N.get(idx);
            if (t) Z.N.set(idx, Object.assign({}, t, { h: h == null ? t.h : h, r: r == null ? t.r : r }));
          }
        });
  const baumFehlt = (idx, on) =>
    GBFERN.art(idx)
      ? fernAend(idx, { weg: !!on })
      : baumAend(Z => {
          if (idx >= N0) return;
          if (on) Z.F.add(idx);
          else Z.F.delete(idx);
        });
  // a tree the model lacks → its index in the site's list, or -1
  function baumNeu(art, x, y, h, r) {
    const A = GBBESTREIN.ARTEN[art],
      K = kitOf(art);
    if (!A || !K || !Number.isFinite(x) || !Number.isFinite(y)) return -1;
    let idx = -1;
    baumAend(Z => {
      const id = Z.nr;
      idx = N0 + id;
      Z.N.set(idx, { id, x: r2(x), y: r2(y), art, h: h || A.h, r: r || A.r });
      Z.nr = id + 1;
    });
    return NEUB.has(idx) ? idx : -1;
  }
  // (its number is not given again: a draft that felled it does not fell the next one)
  const baumEntf = idx => baumAend(Z => void Z.N.delete(idx));
  const baumArt = (idx, art) =>
    baumAend(Z => {
      const t = Z.N.get(idx);
      if (t && GBBESTREIN.ARTEN[art] && kitOf(art) && t.art !== art) Z.N.set(idx, Object.assign({}, t, { art }));
    });
  // shown only, away from where it is kept (a drag on its way): d = [dx, dy] from where the site has a tree of the site, from where
  // it stands for an added one – null: where it is kept
  function baumProbe(idx, d, o = {}) {
    if (GBFERN.art(idx)) return GBFERN.probe(idx, d) && (markDirty(o.schatten !== false), true); // v27-ferne
    if (!(window.BAUMREG && window.BAUMREG.has(idx))) return false;
    const a = RUECK.get(idx) || null,
      b = d && (d[0] || d[1]) ? [d[0], d[1]] : null;
    if ((!a && !b) || (a && b && a[0] === b[0] && a[1] === b[1])) return false;
    if (b) RUECK.set(idx, b);
    else RUECK.delete(idx);
    baumZeigen(idx);
    kugeln();
    markDirty(o.schatten !== false);
    return true;
  }
  // the limits of its size: { h: [least, most], r: [least, widest crown radius at the height it has] }
  function baumBand(idx) {
    if (GBFERN.art(idx)) return GBFERN.band(idx); // v27-ferne
    const b = baum(idx);
    if (!b) return null;
    const K = b.neu ? kitOf(NEUB.get(idx).art) : null,
      q = K ? K.R / K.H : b.r0 / b.h0;
    return { h: [GBBESTREIN.H_MIN, GBBESTREIN.H_MAX], r: GBBESTREIN.kroneBand(b.h, q), q };
  }
  // v27-ferne: one push of − / +: the height ('h') or crown radius ('r') it asks for
  function baumStufe(idx, was, d) {
    const b = baum(idx),
      B = baumBand(idx);
    if (!b || !B) return null;
    if (b.t) return was === 'h' ? GBFERNREIN.hoeheSchritt(b.t, b.h, d) : GBFERNREIN.kroneSchritt(b.t, b.r, d, b.h, B.q);
    return was === 'h' ? GBBESTREIN.hoeheSchritt(b.h, d) : GBBESTREIN.kroneSchritt(b.r, d, b.h, B.q);
  }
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
    if (FELL.size || RUECK.size || GROSS.size || GFEHLT.size) baeumeNach();
    // garten-bestand2: the added trees wear the season
    if (NEUM.size) laub();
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
    for (const k of Object.keys(LAST)) if (nachbar(k)) delete LAST[k]; // v27-nachbarn
    return anwenden(VOR ? {} : LAST, o);
  }
  // luftbild: one building or small thing at c on its way (a drag), nothing kept – against the garden shown now (in „Vorher“ today's)
  const probe = (k, c, o) => anwenden(Object.assign({}, VOR ? {} : LAST, { [k]: c }), o);
  // ---------------- natur-haus2: the garage of today (garden/garage.js: the old tin one, 4 × 4 m) ----------------
  // Falko, 23.12.2026: „grundsätzlich wollen wir vom jetzigen Heute-Stand ausgehen, wo die Garage noch da steht“. Before, a draft that moved it put the
  // garage of the later phases in its place – longer, a flat roof with solar modules, not the one that stands in his garden.
  const heuteGar = () => !!BUILD.garage && (window.PHASE | 0) < PHN.garage;
  // the heading of the later garage's door as it was built
  const KOPF = () => GARAGE.headOf(GARAGE.GAR.sued) + BUILD.garage.da;
  // where the old one stands with a change c: { c: its middle, az: the heading of its door } – null: on its slab
  function garOrt(c) {
    if (!c || !(c.dx || c.dy || c.da)) return null;
    const b = basis('garage'),
      [px, py] = BUILD.garage.pivot;
    return { c: [px + b.dx + c.dx, py + b.dy + c.dy], az: KOPF() - b.da - c.da };
  }
  function garVon(da = 0, m = LAGE.nach(2, 2)) {
    const b = basis('garage'),
      [px, py] = BUILD.garage.pivot;
    return {
      dx: rV(m[0] - px - b.dx),
      dy: rV(m[1] - py - b.dy),
      da: winkel(KOPF() - b.da - LAGE.az(0) + da),
    };
  }
  const garRecht = c => {
    const o = garOrt(c);
    return o ? { c: o.c, az: (((o.az + 90) % 360) + 360) % 360, hx: 2, hy: 2 } : LAGE.kasten([0, 4, 0, 4]);
  };
  // the footprint of 'garage' for everybody (core/geo.js bldRects): as long as today's garden is shown the square under the old one's walls
  if (BUILD.garage) BUILD.garage.jetzt = () => (heuteGar() ? [GARAGE.recht()] : null);
  // it moved from the frame A to where it stands now: the furniture added by hand inside it goes along (as in a building: bldSet's B.extra)
  function garMit(A) {
    const PL = window.PLANNER,
      Z = GARAGE.lage(),
      dreh = ((Math.atan2(Z.s, Z.c) - Math.atan2(A.s, A.c)) * 180) / Math.PI;
    if (!PL || !Array.isArray(PL.ITEMS) || !PL.applyItem || !heuteGar()) return;
    for (const it of PL.ITEMS) {
      if (!it.added || it.removed || !it.root) continue;
      const x = it.x - A.cx,
        y = it.y - A.cy,
        lx = x * A.c + y * A.s,
        ly = -x * A.s + y * A.c;
      if (lx < 0 || lx > 4 || ly < 0 || ly > 4) continue;
      it.x = Z.cx + lx * Z.c - ly * Z.s;
      it.y = Z.cy + lx * Z.s + ly * Z.c;
      it.rot = ((((it.rot || 0) + (it.kind === 'glb' ? dreh : -dreh)) % 360) + 360) % 360;
      PL.applyItem(it);
    }
  }
  function anwenden(want, o = {}) {
    const t0 = performance.now(),
      keys = [];
    for (const k of KEYS) {
      const B = BUILD[k];
      if (!B) continue;
      let c = norm(want[k]);
      if (c && c.weg && !WEG_OK.has(k)) c = c.dx || c.dy || c.da ? Object.assign(c, { weg: false }) : null;
      // garten-bestand2: one that does not stand in reality is away whatever the draft says
      const e = BFEHLT.has(k) ? Object.assign({ dx: 0, dy: 0, da: 0 }, c, { weg: true }) : c,
        had = AKT[k] || null,
        hadE = EFFB[k] || null;
      if (gleich(c, had) && gleich(e, hadE)) continue;
      // (as long as nothing moved it here, it is where the plan of the site puts it)
      if (!hadE || !BASE[k] || !(hadE.dx || hadE.dy || hadE.da)) BASE[k] = { dx: B.dx, dy: B.dy, da: B.da };
      const b = BASE[k],
        t = e ? { dx: rV(b.dx + e.dx), dy: rV(b.dy + e.dy), da: rV(b.da + e.da) } : b;
      // taken away before it moves back (its parts move hidden), brought back after it stands
      if (!e || !e.weg) wegSetzen(k, false);
      if (t.dx !== B.dx || t.dy !== B.dy || t.da !== B.da) {
        B.extra = dazu(B);
        bldSet(k, t.dx, t.dy, t.da);
        B.extra = null;
      }
      if (e && e.weg) wegSetzen(k, true);
      if (c) AKT[k] = c;
      else delete AKT[k];
      if (e) EFFB[k] = e;
      else {
        delete EFFB[k];
        delete BASE[k];
      }
      keys.push(k);
    }
    // garten-umbau (V21u): the garage that still stands on the slab in construction phase 0 is none of BUILD – it goes with the garage of the draft
    // (GARAGE.entwurf: '' as it is, 'weg' taken away, 'neu' moved; natur-haus2: it stands there itself)
    {
      const e = EFFB.garage || null,
        A = GARAGE.lage();
      if (GARAGE.entwurf(!e ? '' : e.weg ? 'weg' : 'neu', garOrt(e))) garMit(A);
    }
    // garten-bestand (V20t): the small things of today
    for (const k of HKEYS()) {
      const H = hDing(k),
        // the fence and the stepping stones can only be taken away
        c = norm(want[k], k);
      // garten-richtig (V20w): on top of where it was put right
      const e0 = plus(GRUNDH[k] || null, c),
        // garten-bestand2: one that does not stand in reality is away whatever the draft says
        e = HFEHLT.has(k) ? Object.assign({ dx: 0, dy: 0, da: 0 }, e0, { weg: true }) : e0,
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
    // echt-bauen umbau: other openings in a building's walls (want.oeff, gbau/gb_huelle.js) – not in one that is away
    if (GBHUELLE.setze(want.oeff, k => !!(EFFB[k] && EFFB[k].weg))) keys.push('oeff');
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
    const gj = JSON.stringify(EFFB.garage || null);
    if (gj !== S.gar) {
      S.gar = gj;
      GARAGE.n++;
    }
    terrasseGras();
    rebuildGrids();
    if (window.footHideApply) window.footHideApply();
    S.n++;
    S.ms = r2(performance.now() - t0);
    markDirty(true);
    KERN.emit('gbbest:geaendert', { keys });
    return true;
  }
  // the trees of the site that stand (gplan/gplan.js site() leaves the felled ones out – garten-bestand2: and those that do not
  // stand in reality)
  const baumWeg = idx => (GBFERN.art(idx) ? GBFERN.fehlt(idx) : FELL.has(idx) || GFEHLT.has(idx));
  // inside something that is away – taken away in the draft or not standing in reality (garten-bestand2)
  const inWeg = (x, y, pad = 0.15) => {
    // garten-bestand (V20t): a small thing taken away – nothing to do on it (its seat)
    for (const k in EFF) {
      const H = EFF[k].weg ? hDing(k) : null;
      if (H && inRect(dingRecht(H, EFF[k]), x, y, pad)) return true;
    }
    for (const k in EFFB) {
      // (natur-haus2: today's garage taken down – the slab is there to be built on, what stands on it now can be used; its own doors and lamps are off)
      if (!EFFB[k].weg || !BUILD[k] || BUILD[k].nurHaus || (k === 'garage' && heuteGar())) continue;
      for (const r of bldRects(BUILD[k])) if (inRect(r, x, y, pad)) return true;
    }
    return false;
  };
  // heute (Falko, 23.12.2026): in phase 0 the old garage stands on the slab. As long as the draft has not touched it: the change that puts the draft's
  // garage exactly there – from there a drag, the arrows and a turn go on. null: it does not stand on the slab.
  function aufPlatte(immer) {
    if (!heuteGar() || (!immer && (GARAGE.stand || BFEHLT.has('garage')))) return null;
    return Object.assign(garVon(), { weg: false });
  }
  // the footprint with a change (default: the one applied) – where it would stand, for previews and the ideas
  function rechtecke(k, aend) {
    // garten-richtig (V20v): a tree – the square round its trunk that takes it, where the tree is shown
    const bi = bIdx(k);
    if (bi != null) {
      const b = baum(bi),
        g = baumGriff([0, 0, b ? b.r : 0]);
      return b ? [{ c: [b.x, b.y], az: 0, hx: g, hy: g }] : [];
    }
    const H = hDing(k);
    if (H) return [dingRecht(H, aend === undefined ? EFF[k] || null : plus(GRUNDH[k] || null, norm(aend, k)))];
    const B = BUILD[k];
    if (!B) return [];
    // natur-haus2: null is its slab, a change where that puts the old one
    if (k === 'garage' && heuteGar()) return [garRecht(aend === undefined ? AKT[k] || null : norm(aend))];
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
  // garten-bestand2: and those that do not stand in reality – small things and buildings (site.heute.ding, gbau/gb_bestand_rein.js)
  function grundDing(obj) {
    grundDa = true;
    GBHAUS.lade(obj); // v27-nachbarn: the houses round the garden it names are things of today from here on
    const hk = HKEYS(),
      Z = GBBESTREIN.dingLies(obj, {
        dinge: hk.map(k => k.slice(2)),
        fest: hk.filter(k => hDing(k).fest).map(k => k.slice(2)),
        bauten: KEYS.filter(k => WEG_OK.has(k) && BUILD[k]),
        groesse: (k, q) => (H => (H && H.normO ? H.normO(q) : null))(hDing('h:' + k)), // v25-werkstatt
      }),
      neu = {};
    for (const k of hk) if (Z.lage[k.slice(2)]) neu[k] = Z.lage[k.slice(2)];
    const hf = hk.filter(k => Z.fehlt.includes(k.slice(2))),
      bf = KEYS.filter(k => Z.bau.includes(k));
    if (
      JSON.stringify([neu, hf, bf]) ===
      JSON.stringify([GRUNDH, hk.filter(k => HFEHLT.has(k)), KEYS.filter(k => BFEHLT.has(k))])
    )
      return false;
    for (const k of Object.keys(GRUNDH)) delete GRUNDH[k];
    for (const k of hk) if (neu[k]) GRUNDH[k] = neu[k];
    HFEHLT.clear();
    for (const k of hf) HFEHLT.add(k);
    BFEHLT.clear();
    for (const k of bf) BFEHLT.add(k);
    S.offen = true;
    return anwenden(VOR ? {} : LAST);
  }
  const grundDingState = () =>
    GBBESTREIN.dingListe({
      lage: Object.fromEntries(Object.entries(GRUNDH).map(([k, g]) => [k.slice(2), g])),
      fehlt: [...HFEHLT].map(k => k.slice(2)),
      bau: [...BFEHLT],
    });
  // garten-bestand2: does not stand in reality – a tree ('b:' + index), a small thing ('h:' + key), a building
  const fehlt = k =>
    bIdx(k) != null
      ? GBFERN.art(bIdx(k))
        ? GBFERN.fehlt(bIdx(k)) // v27-ferne
        : GFEHLT.has(bIdx(k))
      : hDing(k)
        ? HFEHLT.has(k)
        : BFEHLT.has(k);
  // … and everything that was put right, for the list of the workplace: { key, art: 'bau' | 'ding' | 'baum', name, lage: { dx,
  // dy, da } | null, gross: [h, r] | null, fehlt, neu }
  function korrekturen() {
    const out = [];
    for (const k of KEYS) {
      if (!BUILD[k]) continue;
      const b0 = basis(k),
        h = heim(k),
        b = { dx: r2(b0.dx - h.dx), dy: r2(b0.dy - h.dy), da: r2(b0.da - h.da) },
        lage = b.dx || b.dy || b.da ? { dx: b.dx, dy: b.dy, da: b.da } : null;
      if (lage || BFEHLT.has(k))
        out.push({ key: k, art: 'bau', name: NAMEN[k], lage, gross: null, fehlt: BFEHLT.has(k), neu: false });
    }
    for (const k of HKEYS()) {
      const g = GRUNDH[k] || null;
      if (g || HFEHLT.has(k))
        out.push({
          key: k,
          art: 'ding',
          name: hDing(k).name,
          lage: g ? { dx: g.dx, dy: g.dy, da: g.da } : null,
          gross: null,
          groesse: !!(g && g.o), // v25-werkstatt: another size than the model's
          ...(nachbar(k) && { nachbar: true }), // v27-nachbarn
          fehlt: HFEHLT.has(k),
          neu: false,
        });
    }
    for (const i of [...new Set([...GRUND.keys(), ...GROSS.keys(), ...GFEHLT, ...NEUB.keys()])].sort((a, b) => a - b)) {
      const b = baum(i),
        d = GRUND.get(i) || null;
      if (!b) continue;
      out.push({
        key: 'b:' + i,
        art: 'baum',
        name: b.name,
        lage: d ? { dx: d[0], dy: d[1], da: 0 } : null,
        gross: GROSS.has(i) || b.neu ? [b.h, b.r] : null,
        fehlt: b.fehlt,
        neu: b.neu,
      });
    }
    // v27-ferne
    for (const q of GBFERN.korrekturen()) {
      const b = GBFERN.baum(q.idx);
      if (b)
        out.push({
          key: 'b:' + q.idx,
          art: 'baum',
          name: b.name,
          lage: q.lage,
          gross: q.gross ? [b.h, b.r] : null,
          fehlt: q.fehlt,
          neu: false,
          wo: b.wo,
        });
    }
    return out;
  }
  // garten-richtig (V20v): what this browser's plan of the site put right, from the start – garten-bestand2: places, sizes, the
  // trees that do not stand and the added ones (garden/heute_frueh.js read the places before the ground was painted)
  {
    const st = GBLAGE.site(), // (lage: in the frame of now)
      L = st && st.v === 1 && st.heute && typeof st.heute === 'object' ? st.heute.baum : null;
    try {
      if (Array.isArray(L) && L.length) grund(L);
    } catch (e) {
      console.warn('gb_bestand: the trees put right', e);
    }
  }
  // (V20w) the small things once everything is built (the plan of the site lays its own on when a published plan is newer)
  whenLoaded(() => {
    grundDa = true;
    if (Object.keys(GRUNDH).length || HFEHLT.size || BFEHLT.size) return;
    try {
      const st = GBLAGE.site();
      if (st && st.v === 1 && st.heute && typeof st.heute === 'object') grundDing(st.heute.ding);
    } catch (e) {}
  });
  return {
    KEYS,
    S,
    zurueck,
    vorher,
    probe, // luftbild
    baum,
    baumWeg,
    luft, // natur-innen
    grund,
    grundState,
    grundVon,
    grundDing,
    grundDingState,
    // garten-bestand2
    N0,
    baumOrt,
    baumGroesse,
    baumFehlt,
    baumNeu,
    baumEntf,
    baumArt,
    baumProbe,
    baumBand,
    baumStufe, // v27-ferne
    fehlt,
    fehltOk: k => (bIdx(k) != null ? bIdx(k) < N0 || !!GBFERN.art(bIdx(k)) : !!hDing(k) || WEG_OK.has(k)),
    korrekturen,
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
          .join('|') +
        // garten-bestand2: sizes, trees that do not stand, added trees
        (GROSS.size || GFEHLT.size || NEUB.size
          ? ';' + JSON.stringify(GBBESTREIN.baumListe({ M: new Map(), G: GROSS, F: GFEHLT, N: NEUB, nr: 0 }, BAUM0))
          : '') +
        GBFERN.key // v27-ferne
      );
    },
    name: k =>
      NAMEN[k] ||
      (hDing(k) && hDing(k).name) ||
      (bIdx(k) != null && baum(bIdx(k)) && baum(bIdx(k)).name) ||
      (BUILD[k] && BUILD[k].short) ||
      k,
    wegOk: k => WEG_OK.has(k) || (!!hDing(k) && !nachbar(k)),
    nachbar, // v27-nachbarn
    fest: k => !!(hDing(k) && hDing(k).fest),
    dinge,
    ding, // v25-werkstatt
    schluessel: () => KEYS.concat(HKEYS().filter(k => !nachbar(k))),
    terrasseVerlegt,
    setze,
    // (garten-bestand2: a building that does not stand in reality is not the plan of the site's to move either – world/siteplan.js
    // leaves alone what has a change here)
    aend: k =>
      AKT[k] ? Object.assign({}, AKT[k]) : BFEHLT.has(k) ? { dx: 0, dy: 0, da: 0, weg: false, fehlt: true } : null,
    alle: () => JSON.parse(JSON.stringify(AKT)),
    weg: k => (bIdx(k) != null ? FELL.has(bIdx(k)) : !!(AKT[k] && AKT[k].weg)),
    inWeg,
    basis,
    rechtecke,
    aufPlatte,
    garVon, // natur-haus2
    norm,
  };
})();
window.GBBEST = GBBEST;
