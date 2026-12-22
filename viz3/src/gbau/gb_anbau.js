// ===================== garten-anbau (V20x): the wall a lean-to leans on (GBANBAU) =====================
// Falko, 10.12.2026: „… bestehende Gebäude verändern … oder erweitern zu können, denn das passiert ja auch im echten Leben, dass man
// Bestehendes verändert, vielleicht Anbauten macht. Anbauten finde ich sogar wichtiger als verschieben.“ A lean-to of the catalogue
// (GBKAT type with `anbau`: the canopy, the veranda – gbau/gb_bau.js builds them) belongs at a wall: set down within reach of a
// building that stands – one of today or a planned closed house – it takes hold of the nearest wall: its back flush on the wall's line,
// turned square to it, slid along so that it stays within the wall where it fits. Its roof may reach as high as the house's eaves allow:
// measured on the model of a building of today (a ray from above just inside the wall's line – the roof's skin there), taken from the
// construction of a planned one.
//   GBANBAU.wand(w, d, x, y, hosts, reich?)   the wall for a lean-to w wide and d deep whose middle is at (x, y), among
//                                             hosts [{ key, name, P: footprint polygon }] → { x, y, az, key, name, a, b, n } | null
//                                             (pure: gbau/gb_anbau_rein.js)
//   GBANBAU.hosts(items, ohne, built)         the buildings a lean-to may lean on: those of today as the planner's site has them
//                                             (the pavilion too), planned closed houses as 'p:' + id
//   GBANBAU.ort(it, x, y, items, built)       where the lean-to `it` would stand when it is moved to (x, y): { x, y, az, an, name } | null
//   GBANBAU.anlegen(it, items, built)         the same for where it stands, with the height under the eaves:
//                                             { x, y, az, an, traufe, name } | null (no wall within reach: it stands free)
//   GBANBAU.traufe(key, a, b, n, items, built, span?)  how high a roof may reach at that wall (m above the ground), 0: no limit known
// garten-oeffnung: a room built on to a planned house has a passage into it where that house's wall has one (a passage or a door of
// its list, gbau/gb_oeffnung_rein.js): anlegen writes the same opening into the room's own options (durch) – its back wall is then
// open at the same place – and takes it out again when the house, its wall or the room's place no longer give one.
import * as THREE from 'three';
import { BUILD } from '../core/geo.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from './gb_katalog.js';
import { GBREGELN } from './gb_regeln.js';
import { GBANBAUREIN } from './gb_anbau_rein.js';
import { GBOEFFREIN } from './gb_oeffnung_rein.js';
export const GBANBAU = (() => {
  const { REICH, wand } = GBANBAUREIN,
    r2 = v => Math.round(v * 100) / 100;
  function hosts(items, ohne, built) {
    const L = [],
      S = GPLAN.site ? GPLAN.site() : null;
    for (const b of (S && S.buildings) || [])
      if (b.foot && b.foot.length > 2) L.push({ key: b.key, name: b.name, P: b.foot });
    for (const it of items || []) {
      if (it.id === ohne) continue;
      const B = built(it);
      if (B && B.facts.geschlossen)
        L.push({ key: 'p:' + it.id, name: B.facts.name, P: GBREGELN.corners(it, GBREGELN.wallRect(B)) });
    }
    return L;
  }
  // the roof's skin of a building of today just inside a wall's line, at its lowest along the stretch t0 … t1 of the wall (shares of
  // its length) the lean-to covers. Where nothing is found 6 cm inside (a footprint wider than the walls) the rays go further in.
  const RC = new THREE.Raycaster(),
    AB = new THREE.Vector3(0, -1, 0),
    VON = new THREE.Vector3();
  function dachAn(root, a, b, n, t0 = 0.08, t1 = 0.92, tiefen = [0.06, 0.2, 0.4]) {
    if (!root) return 0;
    root.updateMatrixWorld(true);
    RC.far = 40;
    for (const rein of tiefen) {
      let min = Infinity;
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const t = t0 + (t1 - t0) * f,
          x = a[0] + (b[0] - a[0]) * t - n[0] * rein,
          y = a[1] + (b[1] - a[1]) * t - n[1] * rein;
        RC.set(VON.set(x, 30, -y), AB);
        const hit = RC.intersectObject(root, true).find(q => q.object.visible);
        if (hit && hit.point.y > 1.2) min = Math.min(min, hit.point.y);
      }
      if (Number.isFinite(min)) return min;
    }
    return 0;
  }
  // how high a lean-to's roof may reach at a wall: under the eaves of the house. span: { x, y, w } – where the lean-to stands and how
  // wide it is (default: the whole wall)
  function traufe(key, a, b, n, items, built, span) {
    if (typeof key === 'string' && key.startsWith('p:')) {
      const it = (items || []).find(q => 'p:' + q.id === key),
        B = it ? built(it) : null;
      // a planned house: the top of its (lower) walls – a lean-to's roof ends under its eaves
      return B ? r2(B.facts.wand - 0.02) : 0;
    }
    const Bd = BUILD[key],
      le = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let t0 = 0.08,
      t1 = 0.92;
    if (span) {
      const tm = ((span.x - a[0]) * (b[0] - a[0]) + (span.y - a[1]) * (b[1] - a[1])) / (le * le),
        hw = span.w / 2 / le;
      t0 = Math.max(0.04, tm - hw);
      t1 = Math.min(0.96, tm + hw);
    }
    const z = Bd && Bd.root && Bd.root.visible ? dachAn(Bd.root, a, b, n, t0, t1) : 0;
    // under the roof's build-up at the wall
    if (z > 1.2) {
      // where the roof rises behind the wall (the eaves' side): its skin 30 cm inside the wall's line – a lean-to may be set on it
      const z3 = dachAn(Bd.root, a, b, n, t0, t1, [0.36]);
      if (span) span.aufz = z3 > z + 0.04 ? r2(z3) : 0;
      return r2(z - 0.15);
    }
    // nothing measured (the pavilion, a building not shown in this phase): well under its height as the site has it
    const S = GPLAN.site ? GPLAN.site() : null,
      h = Math.max(0, ...((S && S.buildings) || []).filter(q => q.key === key).map(q => q.h || 0));
    return h > 2.2 ? r2(Math.min(h - 0.6, 3.2)) : 0;
  }
  // a lean-to (anbau) or a terrace that lies against a wall (anWand, V20y)
  const istAnbau = it => !!(it && GBKAT.typ(it.typ) && (GBKAT.typ(it.typ).anbau || GBKAT.typ(it.typ).anWand));
  function ort(it, x, y, items, built) {
    const oo = it.o || {},
      o = GBKAT.opts(it.typ, oo),
      T = GBKAT.typ(it.typ);
    if (!istAnbau(it) || oo.frei) return null;
    // garten-anbau (V20y): a terrace under 1.5 m deep is a path and keeps its place; an old one does not jump to a wall
    // (only one just set or dragged – frischAnbau – or one that already leans on a wall may take it)
    if (T.anWand && (o.d < 1.5 || (!oo.an && !it.frischAnbau))) return null;
    const r = wand(o.w, o.d, x, y, hosts(items, it.id, built));
    return r ? { x: r.x, y: r.y, az: r.az, an: r.key, name: r.name, a: r.a, b: r.b, n: r.n } : null;
  }
  // garten-oeffnung: a thing's frame in the site – its middle and the unit vector of its x axis (as GB3D.rotOf)
  const rahmen = q => {
    const a = (q.az * Math.PI) / 180;
    return { x: q.x, y: q.y, c: Math.sin(a), s: Math.cos(a) };
  };
  // garten-oeffnung: the passage a room standing at r (the wall anlegen found) has into its planned house: { haus, wand, a, sp } –
  // the house's item, which of its walls the room stands at, the room's middle along that wall, and the passage there as the room's
  // back wall has it (sp: { a, b, h, i, art } | null). null: no planned house there, or one that takes no openings.
  function durchLage(it, r, items) {
    if (!r || typeof r.an !== 'string' || !r.an.startsWith('p:')) return null;
    const T0 = GBKAT.typ(it.typ),
      h = (items || []).find(q => 'p:' + q.id === r.an),
      T = h ? GBKAT.typ(h.typ) : null;
    if (!T0 || T0.anbau !== 'raum' || !T) return null;
    const oH = GBKAT.opts(h.typ, h.o),
      list = GBOEFFREIN.liste(oH, T),
      oR = GBKAT.opts(it.typ, Object.assign({}, it.o || {}, { an: r.an }));
    if (!list) return null;
    const H = rahmen(h),
      Rm = rahmen({ x: r.x, y: r.y, az: r.az }),
      // (the middle of the room's back wall lies on the house's wall)
      W = GBOEFFREIN.wandBei(oH, H, r.x + (oR.d / 2) * Rm.s, r.y - (oR.d / 2) * Rm.c);
    return { haus: h, T, oH, oR, list, wand: W.w, a: W.a, sp: GBOEFFREIN.spiegel(list, oH, H, Rm, oR, W.w) };
  }
  function durchSetzen(it, r, items) {
    if (!it.o) return;
    const D = durchLage(it, r, items);
    if (D && D.sp) it.o.durch = { a: D.sp.a, b: D.sp.b, h: D.sp.h };
    else delete it.o.durch;
  }
  function anlegen(it, items, built) {
    const r = ort(it, it.x, it.y, items, built);
    if (!r) {
      durchSetzen(it, null, items); // garten-oeffnung: it stands free – no passage
      return null;
    }
    // (where it stands already to the centimetre it stays: no creeping from rounding)
    if (Math.hypot(r.x - it.x, r.y - it.y) < 0.012 && Math.abs(((r.az - it.az + 540) % 360) - 180) < 0.03) {
      r.x = it.x;
      r.y = it.y;
      r.az = it.az;
    }
    // (a terrace has no roof to fit)
    if (!GBKAT.typ(it.typ).anbau) return r;
    const span = { x: r.x, y: r.y, w: GBKAT.opts(it.typ, it.o || {}).w, aufz: 0 };
    r.traufe = traufe(r.an, r.a, r.b, r.n, items, built, span);
    r.aufz = span.aufz;
    durchSetzen(it, r, items); // garten-oeffnung: the passage into a planned house, as its wall has it
    return r;
  }
  return { REICH, wand, hosts, ort, anlegen, traufe, istAnbau, durchLage };
})();
window.GBANBAU = GBANBAU;
