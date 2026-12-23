// ===================== v25-pflege 9: what the ways to less work ask the rest of the planner (PFKIT, pure) =====================
// A thing with its options as the reckoning takes it, what it costs (the same list as everywhere, GBLISTE), whether the catalogue knows a device. A meadow of two
// hundred square metres is not built blade by blade for its price: the euros of a square metre or a metre are read from a small sample, once.
//   PFKIT.ding(typ, o)      → { typ, name, o, wand?, rinne?, streicht? }        PFKIT.eintrag(it, B) the same of a thing that stands (B: as it is built)
//   PFKIT.preis(typ, o)     → euros of one thing · PFKIT.je(typ, o) → euros a m² (areas) or a metre (ways, hedges)
//   PFKIT.groesse(typ, o)   → { m2, len, um } of a free form
//   PFKIT.neu({ S, belegt(), orte(), sonnig }) → K for PFWEGE; K.raster() is made when it is first asked for
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBBUDGET } from '../gbau/gb_budget.js';
import { PFAUF } from './pf_aufwand.js';
import { PFPLAN } from './pf_plan.js';
import { PFORT } from './pf_ort.js';
export const PFKIT = (() => {
  const P = new Map(),
    haus = T => T.kind === 'haus' || T.kind === 'offen';
  function merke(k, f) {
    if (!P.has(k)) {
      if (P.size > 3000) P.clear(); // (v26-haerte: more than a plan holds)
      P.set(k, f());
    }
    return P.get(k);
  }
  function eintrag(it, B) {
    const T = GBKAT.typ(it.typ),
      e = {
        id: it.id,
        typ: it.typ,
        name: it.name || T.name,
        x: it.x,
        y: it.y,
        az: it.az,
        eigen: it.o || {},
        o: (B && B.o) || GBKAT.opts(it.typ, it.o || {}),
      };
    if (haus(T)) {
      Object.assign(
        e,
        merke('h|' + it.typ + JSON.stringify(it.o || {}), () => {
          const H = PFAUF.haus(B || GBBAU.build(it.typ, it.o || {}));
          return Object.assign(H, { streicht: H.wand > 0 && GBBUDGET.pflege(it.typ, it.o || {}).streichen > 0 });
        })
      );
    }
    return e;
  }
  const ding = (typ, o) => eintrag({ typ, o });
  const preis = (typ, o = {}) =>
    merke('p|' + typ + JSON.stringify(o), () => {
      const B = GBBAU.build(typ, o);
      return B ? GBLISTE.summe(B).alles : 0;
    });
  function groesse(typ, o) {
    const f = o && o.f;
    if (!f) return { m2: (o.w || 1) * (o.d || 1), len: o.w || 1, um: 2 * ((o.w || 1) + (o.d || 1)) };
    const L = GBFORM.kurve(f.p, !!f.zu),
      l = GBFORM.laenge(L, !!f.zu);
    return f.zu ? { m2: Math.abs(GBFORM.inhalt(L)), len: 0, um: l } : { m2: l * (f.b || 1), len: l, um: 2 * l };
  }
  // a sample: an outline of about 16 m², a line of six metres
  function je(typ, o = {}) {
    const linie = GBKAT.typ(typ).frei === 'linie',
      q = Object.assign({}, o);
    delete q.f;
    delete q.w;
    delete q.d;
    return merke('j|' + typ + JSON.stringify(q), () => {
      const f = linie
          ? { p: [[-3, 0], [0, 0.15], [3, 0]], b: (o.f && o.f.b) || undefined } // prettier-ignore
          : { zu: true, p: GBFORM.rund(4.6, 4.4, 1) },
        B = GBBAU.build(typ, Object.assign(q, { f })),
        g = groesse(typ, B.o);
      return GBLISTE.summe(B).alles / Math.max(1, linie ? g.len : g.m2);
    });
  }
  function neu(x = {}) {
    let R = null;
    return {
      ding,
      preis,
      je,
      groesse,
      kennt: typ => !!GBKAT.typ(typ),
      // may this option have that value? (a glasshouse that airs itself came with the garden's helpers)
      kann: (typ, k, v) => !!GBKAT.typ(typ) && GBKAT.opts(typ, { [k]: v })[k] === v,
      team: L => PFPLAN.team(L),
      sonnig: x.sonnig || (() => true),
      raster: () => R || (R = PFORT.raster(x.S, x.belegt ? x.belegt() : [], { orte: x.orte ? x.orte() : [] })),
    };
  }
  return { eintrag, ding, preis, je, groesse, neu };
})();
if (typeof window !== 'undefined') window.PFKIT = PFKIT;
