// ===================== garten-oeffnung: the windows and doors of a planned house, changed in the plan (GBOEFF) =====================
// The list of a house's openings (gbau/gb_oeffnung_rein.js) read from and written to the plan of the garden mode: every change is one
// step of „Rückgängig“ (GBAU.setze), the house is built anew at once. Without a list of its own a house has the openings its presets
// stand for; the first change writes them down as a list.
//   GBOEFF.von(id)                    { it, T, o, list } of a planned house that takes openings one by one, or null
//   GBOEFF.liste(id)                  [{ art, w, a, b }] | null
//   GBOEFF.dazu(id, art, w, a, b)     one more on wall w as near to a as it fits → its place in the list, −1 when it does not fit
//   GBOEFF.schiebe(id, i, a)          along its wall · GBOEFF.aendere(id, i, art, b) another kind or width · GBOEFF.weg(id, i)
//   GBOEFF.vorgabe(id)                the presets again
//   GBOEFF.durchLage(id)              a room built on: what there is to say about its passage into its house –
//                                     { kann, grund ('frei' | 'heute' | 'fest'), jetzt ('' | 'offen' | 'tuer'), haus: id }
//   GBOEFF.durchgang(id, art)         … set ('offen' | 'tuer') or closed (null): one opening through both walls at the same place –
//                                     the house has it in its list (a door's leaf hangs in the house's wall and swings into the
//                                     room), the room's back wall follows (gbau/gb_anbau.js anlegen)
// Doors in side walls: gbau/gb_3d.js hangs every leaf along the building's x axis; richte() turns those that run along y (see there).
import { DOORS } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { GBKAT } from './gb_katalog.js';
import { GB3D } from './gb_3d.js';
import { GBAU } from './gb_modus.js';
import { GBANBAU } from './gb_anbau.js';
import { GBOEFFREIN } from './gb_oeffnung_rein.js';
export const GBOEFF = (() => {
  const R = GBOEFFREIN;
  function von(id) {
    const it = GBAU.state.items.find(q => q.id === id) || null,
      T = it && GBKAT.typ(it.typ);
    if (!T || !R.kann(T)) return null;
    const o = GBKAT.opts(it.typ, it.o),
      list = R.liste(o, T);
    return list ? { it, T, o, list } : null;
  }
  const liste = id => {
    const v = von(id);
    return v ? v.list : null;
  };
  // the list written into the plan: with the mark of the presets it was made under, the option tuer as the house's door is now
  function schreib(v, list) {
    if (!list) return false;
    const glas = v.o.tuer === 'glas' || v.o.tuer === 'doppelglas',
      dbl = list[0].art === 'doppel';
    return GBAU.setze(v.it.id, {
      oeff: list,
      oeffv: R.stand(v.o),
      tuer: glas ? (dbl ? 'doppelglas' : 'glas') : dbl ? 'doppel' : 'einfach',
    });
  }
  function dazu(id, art, w, a, b) {
    const v = von(id),
      L = v && R.dazu(v.list, v.o, v.T, art, w, a, b);
    return L && schreib(v, L) ? L.length - 1 : -1;
  }
  const schiebe = (id, i, a) => {
    const v = von(id);
    return !!v && schreib(v, R.schiebe(v.list, v.o, v.T, i, a));
  };
  const aendere = (id, i, art, b) => {
    const v = von(id);
    return !!v && schreib(v, R.aendere(v.list, v.o, v.T, i, art, b));
  };
  const weg = (id, i) => {
    const v = von(id);
    return !!v && schreib(v, R.weg(v.list, i));
  };
  const vorgabe = id => {
    const v = von(id);
    return !!v && !!v.it.o.oeff && GBAU.setze(id, { oeff: null, oeffv: null });
  };
  // ---- the passage of a room built on into its house ----
  function lage(id) {
    const it = GBAU.state.items.find(q => q.id === id) || null,
      T = it && GBKAT.typ(it.typ);
    if (!T || T.anbau !== 'raum') return null;
    const o = GBKAT.opts(it.typ, it.o);
    // (it stands where anlegen put it: its own place is the wall's)
    if (!o.an) return { it, grund: 'frei' };
    if (!o.an.startsWith('p:')) return { it, grund: 'heute' };
    const D = GBANBAU.durchLage(it, { x: it.x, y: it.y, az: it.az, an: o.an }, GBAU.state.items);
    return D ? Object.assign(D, { it }) : { it, grund: 'fest' };
  }
  function durchLage(id) {
    const D = lage(id);
    if (!D) return null;
    return D.grund
      ? { kann: false, grund: D.grund, jetzt: '', haus: 0 }
      : {
          kann: true,
          grund: '',
          jetzt: D.sp ? (D.sp.art === 'durch' ? 'offen' : 'tuer') : '',
          haus: D.haus.id,
          haustuer: !!D.sp && D.sp.i === 0,
        };
  }
  function durchgang(id, art) {
    const D = lage(id),
      v = D && D.haus ? von(D.haus.id) : null,
      neu = art === 'tuer' ? 'dtuer' : art === 'offen' ? 'durch' : null;
    if (!v) return false;
    if (D.sp) {
      const i = D.sp.i,
        e = v.list[i];
      // (the house's own door stays what it is: the room simply stands before it)
      if (i === 0) return false;
      if (!neu) return schreib(v, R.weg(v.list, i));
      if (neu === 'durch')
        return (
          e.art !== 'durch' &&
          schreib(
            v,
            v.list.map((q, j) => (j === i ? Object.assign({}, q, { art: 'durch' }) : q))
          )
        );
      // a door into the room: an open passage gets a leaf (0,9 m at most), a door that led outside loses its step
      if (e.art === 'dtuer') return false;
      const b = e.art === 'doppel' ? e.b : Math.min(e.b, 0.9),
        p = R.platz(
          v.list.filter((q, j) => j !== i),
          v.o,
          e.w,
          b,
          e.a
        );
      return (
        p !== null &&
        schreib(
          v,
          v.list.map((q, j) => (j === i ? { art: e.art === 'doppel' ? 'doppel' : 'dtuer', w: q.w, a: p, b } : q))
        )
      );
    }
    if (!neu) return false;
    // a new one: as near to the room's middle as the house's wall is free – and inside the room's back wall
    const b = 0.9,
      halb = D.oR.w / 2 - R.RAND - b / 2;
    let best = null;
    for (const [p0, p1] of R.frei(v.list, v.o, D.wand, b)) {
      const lo = Math.max(p0, D.a - halb),
        hi = Math.min(p1, D.a + halb);
      if (lo > hi + 1e-9) continue;
      const c = Math.max(lo, Math.min(hi, D.a));
      if (best === null || Math.abs(c - D.a) < Math.abs(best - D.a)) best = c;
    }
    return best !== null && schreib(v, R.dazu(v.list, v.o, v.T, neu, D.wand, best, b));
  }
  // ---- a door in a side wall: its leaf runs along the building's y axis ----
  // gbau/gb_3d.js makes every leaf along the building's x axis (makeDoors: a = [dir · c, dir · s]). Until it reads a door's `ay`
  // itself (it then says GB3D.tuerQuer – the two lines stand in docs/features/garten-oeffnung.md, „Für den Lead“), the leaves of
  // side doors are turned here right after GB3D made them: whenever it has built, moved or shown its things again.
  function richte() {
    let n = 0;
    for (const L of GB3D.LIVE.values())
      for (const d of L.B.doors) {
        if (!d.ay) continue;
        const D = DOORS['gbau:' + L.it.id + ':' + d.key];
        if (!D || D.quer) continue;
        const a = [-d.dir * L.r.s, d.dir * L.r.c];
        D.a = a;
        D.theta = Math.atan2(a[1], a[0]);
        D.pos = [D.hx + (a[0] * D.w) / 2, D.hy + (a[1] * D.w) / 2];
        D.quer = true;
        // (just made: closed)
        D.group.rotation.y = D.theta;
        n++;
      }
    if (n) markDirty(true);
    return n;
  }
  if (!GB3D.tuerQuer)
    for (const f of ['sync', 'sichtbar', 'jahrSicht']) {
      const vor = GB3D[f];
      if (typeof vor !== 'function') continue;
      GB3D[f] = (...a) => {
        const r = vor(...a);
        try {
          richte();
        } catch (e) {
          console.error('GBOEFF', e);
        }
        return r;
      };
    }
  return { von, liste, dazu, schiebe, aendere, weg, vorgabe, richte, durchLage, durchgang };
})();
window.GBOEFF = GBOEFF;
window.GBOEFFREIN = GBOEFFREIN;
