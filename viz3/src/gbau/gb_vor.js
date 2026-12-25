// ===================== V43: the proposals, laid out on this plot (GBVOR, pure) =====================
// Falko, 25.12.2026, 12:01: „Ich brauche eine Möglichkeit, deine Vorschläge umgesetzt im Spiel zu sehen. Übrigens soll die Garage später nach hinten an die Werkstatt als zusätzlicher Raum
// gestellt werden, so dass die Betonplatte unter der jetzigen Garage frei für neue Bauten wird.“ Each proposal is a recipe (gb_vor_daten.js) in the coordinates of the garden's drawing (x to
// the right, y up, the slab of the garage 0 … 4 × 0 … 4), written with the kit of the ready-made corners (gb_szenen.js). Here it becomes things of the planner and changes to what stands today.
//   GBVOR.LISTE, .KAPITEL, .finde(id)
//   GBVOR.kette(id, da)              what is shown for it, in order: [[id, variant] …] – what it is built on first, all of them for „alles“; da: Map id → variant, kept already
//   GBVOR.bestand(id, v, rein)       its changes to today: { garage: { m: [x, y], h, frei }, dinge: { key: [x, y, turn] }, weg: [key], umbau: { key: { farbe, dach } } } or null
//   GBVOR.lege(id, v, rein)          → { items: [{ typ, x, y, az, o }], pflanzen: [{ id, x, y }], fehlt: [names that found no place], schilder: [{ x, y, z, text }], strahlen: [{ von, nach, text }] }
//   GBVOR.blicke(id, v)              the places to look from: [{ name, v: [x, y, z, r, el, az] } | { name, f: [x, y, heading, pitch] }], still in the drawing's coordinates
//        rein: { nach(x, y), az(a): from the drawing to the site (core/gartenrahmen.js LAGE), U: what stands there (as GBSZENEN.setze wants it) – what lege() sets joins it,
//                da: { id: variant } what is shown before it }
import { GBBAU } from './gb_bau.js';
import { GBBUDGET } from './gb_budget.js';
import { GBFORM } from './gb_form.js';
import { GBREGELN } from './gb_regeln.js';
import { GBSZENEN } from './gb_szenen.js';
import { GBVORDAT } from './gb_vor_daten.js';
export const GBVOR = (() => {
  const { LISTE, KAPITEL } = GBVORDAT,
    BY = new Map(LISTE.map(p => [p.id, p])),
    r2 = v => Math.round(v * 100) / 100,
    n360 = a => ((a % 360) + 360) % 360;
  const variante = (P, v) => (P.var ? (P.var.some(q => q.id === v) ? v : P.var[0].id) : '');
  // ---------------------------------------------------------------- a recipe carried out ----------------------------------------------------------------
  // the kit of the corners with what a whole garden needs beside it. w: where a thing looks, a compass heading in the drawing (0: up, 90: right), or a point
  // da: { id: variant } what stands already (the garage: where it went)
  function lies(id, v, da = {}) {
    const P = BY.get(id),
      R = { D: [], E: [], B: { dinge: {}, weg: [], umbau: {} }, S: [], Z: [] };
    const L = GBSZENEN.rezept(
      {
        id: 'vor-' + id,
        baue: K =>
          P.baue &&
          P.baue(
            Object.assign(K, {
              // today's garage: its middle, where its door looks, cleared out or not
              garage: (x, y, h = 0) => (R.B.garage = Object.assign(R.B.garage || {}, { m: [x, y], h })),
              frei: () => (R.B.garage = Object.assign(R.B.garage || {}, { frei: true })),
              versetze: (key, x, y, dreh = 0) => (R.B.dinge[key] = [x, y, dreh]),
              raeumt: key => R.B.weg.push(key),
              streiche: (key, farbe, dach) => (R.B.umbau[key] = Object.assign({ farbe }, dach && { dach })),
              // exactly there, also inside a building: nothing makes way
              fest: (typ, x, y, w = 0, o = {}) => R.D.push({ typ, x, y, w, o }),
              // a ready-made corner of the shelf that looks towards w; q.am: at the brook, the wall or the tree nearest to (x, y)
              ecke: (e, x, y, w, q = {}) => R.E.push(Object.assign({ e, x, y, w, g: 1, k: 0 }, q)),
              schild: (x, y, text, z = 3) => R.S.push({ x, y, z, text }),
              strahl: (von, nach, text) => R.Z.push({ von, nach, text }),
            }),
            v,
            da
          ),
      },
      { g: 1, k: P.k || 0 }
    );
    return { P, L, R };
  }
  function bestand(id, v, rein) {
    const { R } = lies(id, variante(BY.get(id), v), rein.da),
      B = R.B,
      o = {};
    if (B.garage)
      o.garage = Object.assign({}, B.garage.m && { m: rein.nach(...B.garage.m), h: B.garage.h }, B.garage.frei && { frei: true }); // prettier-ignore
    if (Object.keys(B.dinge).length)
      o.dinge = Object.fromEntries(Object.entries(B.dinge).map(([k, [x, y, d]]) => [k, [...rein.nach(x, y), d]]));
    if (B.weg.length) o.weg = B.weg;
    if (Object.keys(B.umbau).length) o.umbau = B.umbau;
    return Object.keys(o).length ? o : null;
  }
  // the outline of a planned thing, as the corners take it for what stands in the way
  function umriss(it) {
    const B = GBBAU.build(it.typ, it.o);
    return (
      B && {
        name: B.facts.name,
        fl: !!B.facts.flaeche && !B.facts.linie,
        P: B.foot.form ? GBFORM.welt(it, B.foot.form) : GBREGELN.corners(it, GBREGELN.wallRect(B)),
      }
    );
  }
  function lege(id, v, rein) {
    const { P, L, R } = lies(id, variante(BY.get(id), v), rein.da),
      { nach, az, U } = rein,
      items = [],
      pflanzen = [],
      fehlt = [...L.fehlt];
    const nimm = e => {
      const it = {
        typ: e.typ,
        x: r2(e.x),
        y: r2(e.y),
        az: Math.round(n360(e.az) * 10) / 10,
        // (as it comes out of the library: it bears the snow and the storm of the place)
        o: GBBUDGET.geht(e.typ) && !e.o.stufe ? GBBUDGET.solide(e.typ, e.o) : Object.assign({}, e.o),
      };
      items.push(it);
      const u = umriss(it);
      if (u) U.geplant.push(u);
    };
    const setze = (l, S, baum) => {
      const E = GBSZENEN.setze(l, S, U, baum);
      E.items.forEach(nimm);
      pflanzen.push(...E.pflanzen.map(q => ({ id: q.id, x: q.x, y: q.y })));
      fehlt.push(...E.weg);
    };
    for (const d of R.D) {
      const [x, y] = nach(d.x, d.y);
      nimm({ typ: d.typ, x, y, az: az(d.w + 90), o: d.o });
    }
    if (L.teile.length || L.pflanzen.length) {
      const [x, y] = nach(0, 0);
      setze(L, { x, y, az: az(90) });
    }
    for (const e of R.E) {
      const l = GBSZENEN.baue(e.e, { g: e.g, k: e.k });
      if (!l) continue;
      const [x, y] = nach(e.x, e.y),
        q = e.am ? GBSZENEN.anker(e.e, x, y, U, l) : null;
      setze(l, { x: q ? q.x : x, y: q ? q.y : y, az: q && q.az != null ? q.az : az(e.w + 90) }, q);
    }
    const hin = q => nach(q[0], q[1]).map(r2);
    return {
      id: P.id,
      items,
      pflanzen,
      fehlt,
      schilder: R.S.map(s => Object.assign({}, s, { x: hin([s.x, s.y])[0], y: hin([s.x, s.y])[1] })),
      strahlen: R.Z.map(s => ({ von: hin(s.von), nach: hin(s.nach), text: s.text })),
    };
  }
  // ---------------------------------------------------------------- what belongs together ----------------------------------------------------------------
  function kette(id, da = new Map(), v = '') {
    const P = BY.get(id),
      K = [],
      rein = (q, w) => {
        if (K.some(e => e[0] === q) || (da.has(q) && q !== id)) return;
        const Q = BY.get(q);
        for (const m of Q.mit || []) rein(m, da.get(m) || '');
        K.push([q, variante(Q, w)]);
      };
    if (!P) return K;
    if (P.alle) for (const [q, w] of P.alle) rein(q, da.get(q) || w || '');
    else rein(id, v || da.get(id) || '');
    return K;
  }
  const blicke = (id, v, da = {}) => {
    const P = BY.get(id);
    return typeof P.blick === 'function' ? P.blick(variante(P, v), da) : P.blick || [];
  };
  return { LISTE, KAPITEL, finde: id => BY.get(id) || null, variante, kette, bestand, lege, blicke, umriss };
})();
