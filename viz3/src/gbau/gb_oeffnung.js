// ===================== garten-oeffnung: the windows and doors of a planned house, changed in the plan (GBOEFF) =====================
// The list of a house's openings (gbau/gb_oeffnung_rein.js) read from and written to the plan of the garden mode: every change is one
// step of „Rückgängig“ (GBAU.setze), the house is built anew at once. Without a list of its own a house has the openings its presets
// stand for; the first change writes them down as a list.
//   GBOEFF.von(id)                    { it, T, o, list } of a planned house that takes openings one by one, or null
//   GBOEFF.liste(id)                  [{ art, w, a, b }] | null
//   GBOEFF.dazu(id, art, w, a, b)     one more on wall w as near to a as it fits → its place in the list, −1 when it does not fit
//   GBOEFF.schiebe(id, i, a)          along its wall · GBOEFF.aendere(id, i, art, b) another kind or width · GBOEFF.weg(id, i)
//   GBOEFF.vorgabe(id)                the presets again
// Doors in side walls: gbau/gb_3d.js hangs every leaf along the building's x axis; richte() turns those that run along y (see there).
import { DOORS } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { GBKAT } from './gb_katalog.js';
import { GB3D } from './gb_3d.js';
import { GBAU } from './gb_modus.js';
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
  return { von, liste, dazu, schiebe, aendere, weg, vorgabe, richte };
})();
window.GBOEFF = GBOEFF;
window.GBOEFFREIN = GBOEFFREIN;
