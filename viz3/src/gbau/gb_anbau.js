// ===================== garten-anbau (V20x): the wall a lean-to leans on (GBANBAU) =====================
// Falko, 10.12.2026: „… bestehende Gebäude verändern … oder erweitern zu können, denn das passiert ja auch im echten Leben, dass man
// Bestehendes verändert, vielleicht Anbauten macht. Anbauten finde ich sogar wichtiger als verschieben.“ A lean-to of the catalogue
// (GBKAT type with `anbau`: the canopy, the veranda – gbau/gb_bau.js builds them) belongs at a wall: set down within reach of a
// building that stands – one of today or a planned closed house – it takes hold of the nearest wall: its back flush on the wall's line,
// turned square to it, slid along so that it stays within the wall where it fits.
// echt-bauen passung (22.12.2026): how it meets the house – under the eaves, under the gable's verge, on the roof, free before the
// overhang – is measured on the house's own shape and chosen by gbau/gb_passung_rein.js, so that nothing ever cuts through it:
//   GBANBAU.wand(w, d, x, y, hosts, reich?)   the wall for a thing w wide and d deep whose middle is at (x, y) – a terrace
//                                             (pure: gbau/gb_anbau_rein.js)
//   GBANBAU.hosts(items, ohne, built)         the houses something may lean on (GBPASSUNG.haeuser: their real walls)
//   GBANBAU.ort(it, x, y, items, built)       where the thing `it` would stand when it is moved to (x, y): { x, y, az, an, name, a, b, n,
//                                             o: the options that go with the place (form, fuge, traufe, aufz, wirt, w …) } | null
//   GBANBAU.anlegen(it, items, built)         the same for where it stands | null (no wall within reach: it stands free)
//   GBANBAU.formen(it, items, built)          every way of building at the wall it stands at, for the properties: [{ form, name, geht,
//                                             grund, w, licht … }] | null
// garten-oeffnung: a room built on to a planned house has a passage into it where that house's wall has one (a passage or a door of
// its list, gbau/gb_oeffnung_rein.js): anlegen writes the same opening into the room's own options (durch) – its back wall is then
// open at the same place – and takes it out again when the house, its wall or the room's place no longer give one. (passung: a door a
// building of today has there leads into the room the same way.)
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GBPASSREIN } from './gb_passung_rein.js';
import { GBPASSUNG } from './gb_passung.js';
import { GBANBAUREIN } from './gb_anbau_rein.js';
import { GBOEFFREIN } from './gb_oeffnung_rein.js';
export const GBANBAU = (() => {
  const { REICH, wand } = GBANBAUREIN,
    r2 = v => Math.round(v * 100) / 100,
    hosts = (items, ohne, built) => GBPASSUNG.haeuser(items, ohne, built);
  // a lean-to (anbau) or a terrace that lies against a wall (anWand, V20y)
  const istAnbau = it => !!(it && GBKAT.typ(it.typ) && (GBKAT.typ(it.typ).anbau || GBKAT.typ(it.typ).anWand));
  // the options it was wished with: a width taken back to fit (wn: the wished one, wg: the one given for it) counts as wished
  const wunsch = it => {
    const o = GBKAT.opts(it.typ, it.o || {});
    if (o.wn) o.w = o.wn;
    return o;
  };
  // whether gbau/gb_wg.js builds the winter garden at a gable (its options as the place gives them)
  function giebelGeht(it, o) {
    const B = GBBAU.build(it.typ, Object.assign({}, it.o || {}, o));
    return !!(B && B.facts.anbau && B.facts.anbau.form === 'giebel');
  }
  // the options that go with a place: how it is built there, what was measured
  function passend(it, o, q) {
    const { W, F, H } = q,
      r = {
        an: H.key,
        form: F.form,
        fuge: F.fuge,
        traufe: F.traufe || 0,
        aufz: F.aufz || 0,
        wirt: GBPASSREIN.wirt(W.R, W, F.s, F.w, o.d),
        w: F.w,
      };
    if (F.w < o.w - 0.05) Object.assign(r, { wn: o.w, wg: F.w });
    return r;
  }
  function suche(it, x, y, items, built, opt) {
    const T = GBKAT.typ(it.typ),
      o = wunsch(it),
      H = hosts(items, it.id, built),
      tabu = GBPASSUNG.tabu(items, it, built);
    let q = GBPASSREIN.ort(T, o, x, y, H, tabu, opt);
    // (without its module the winter garden is built like a room: as if there were no gable form)
    if (q && q.F.form === 'giebel' && !giebelGeht(it, passend(it, o, q)))
      q = GBPASSREIN.ort(T, o, x, y, H, tabu, Object.assign({}, opt, { giebel: false }));
    return q && { q, o };
  }
  function ort(it, x, y, items, built) {
    if (!istAnbau(it) || (it.o && it.o.frei)) return null;
    // a terrace: flush against the wall, nothing to fit
    if (!GBKAT.typ(it.typ).anbau) {
      const o = GBKAT.opts(it.typ, it.o || {}),
        r = wand(o.w, o.d, x, y, hosts(items, it.id, built));
      return r ? { x: r.x, y: r.y, az: r.az, an: r.key, name: r.name, a: r.a, b: r.b, n: r.n, o: { an: r.key } } : null;
    }
    const f = suche(it, x, y, items, built);
    if (!f) return null;
    const { q, o } = f;
    return {
      x: r2(q.x),
      y: r2(q.y),
      az: r2(q.az),
      an: q.H.key,
      name: q.H.name,
      a: q.W.a,
      b: q.W.b,
      n: q.W.n,
      F: q.F,
      o: passend(it, o, q),
    };
  }
  function formen(it, items, built) {
    if (!it || !GBKAT.typ(it.typ) || !GBKAT.typ(it.typ).anbau || (it.o && it.o.frei)) return null;
    const f = suche(it, it.x, it.y, items, built);
    return f ? f.q.L.map(e => Object.assign({ gewaehlt: e === f.q.F }, e)) : null;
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
    // (passung: a room with a joint before the house has none)
    const f = r && r.o,
      D = f && f.form === 'frei' ? null : durchLage(it, r, items);
    if (D && D.sp) it.o.durch = { a: D.sp.a, b: D.sp.b, h: D.sp.h };
    else delete it.o.durch;
    // passung: a building of today has a door there – the room's back wall is open at the same place
    const t =
      f && f.form === 'pult' && !String(r.an).startsWith('p:') && GBKAT.typ(it.typ).anbau === 'raum'
        ? f.wirt.oeff.find(q => q.tuer && q.a > -f.w / 2 + 0.2 && q.b < f.w / 2 - 0.2)
        : null;
    if (t)
      it.o.durch = { a: r2((t.a + t.b) / 2), b: r2(t.b - t.a), h: r2(Math.max(1.6, Math.min(2.2, t.h - GBPASSREIN.MASS.ZF))) };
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
    if (GBKAT.typ(it.typ).anbau) durchSetzen(it, r, items); // garten-oeffnung: the passage into the house, as its wall has it
    return r;
  }
  return { REICH, wand, hosts, ort, anlegen, formen, istAnbau, durchLage };
})();
window.GBANBAU = GBANBAU;
