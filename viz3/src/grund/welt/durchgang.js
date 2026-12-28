// ===================== planer: what stands along a line today opens where a new way goes through (DURCHGANG, pure) =====================
// A hedge, a wall, a fence of the packet is open where a way of today crosses it (grund/bau/bau_luecke.js). The ways of the draft count as well, drawn by hand or part of a whole
// garden: as soon as one crosses a line, that line is built again with an opening as wide as the way, and closed again when the way is moved, taken away or not shown.
//   DURCHGANG.wege             [{ linie, breite, weiter }]   the ways as grund/bau/ asks for them (always the same list)
//   DURCHGANG.dazu(d, neu)     a line that stands: { id, typ, linie }; neu(): build it again (haeuser.js the walls, linien.js hedges and fences; again whenever its line changed)
//   DURCHGANG.weg(id)          it is gone
//   DURCHGANG.setze(items)     the things of the draft (gbau/gb_3d.js)                        → true: something was built again
//   DURCHGANG.zeige(an)        false: the garden as it is today                               → "
//   DURCHGANG.ohne(set)        ids that are not there yet (the year that is shown), or null   → "
import { GBFORM } from '../../gbau/gb_form.js';
import { BAULUECKE } from '../bau/bau_luecke.js';
export const DURCHGANG = (() => {
  const wege = [],
    LINIEN = new Map(), // id → { d, neu, auf: the openings it was built with }
    WEITER = 0.25; // a way that ends so near before the middle of a line wants through; one that ends at a hedge does not
  let liste = [],
    an = true,
    fehlt = null;
  const offen = d => JSON.stringify(BAULUECKE.spannen(d.linie, { typ: d.typ }, { wege }).map(s => s.map(v => Math.round(v * 50)))); // prettier-ignore
  function wirke() {
    const W = an ? liste.filter(it => !(fehlt && fehlt.has(it.id))) : [];
    wege.splice(
      0,
      wege.length,
      ...W.map(it => ({ linie: GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.3)), breite: it.o.f.b || 1.2, weiter: WEITER })) // prettier-ignore
    );
    let neu = false;
    for (const L of LINIEN.values()) {
      const auf = offen(L.d);
      if (auf === L.auf) continue;
      L.auf = auf;
      L.neu();
      neu = true;
    }
    return neu;
  }
  return {
    wege,
    dazu: (d, neu) => void LINIEN.set(d.id, { d, neu, auf: offen(d) }),
    weg: id => void LINIEN.delete(id),
    setze(items) {
      liste = items.filter(it => it.typ === 'weg-frei' && it.o && it.o.f && it.o.f.p && it.o.f.p.length > 1);
      return wirke();
    },
    zeige(v) {
      an = v;
      return wirke();
    },
    ohne(v) {
      fehlt = v;
      return wirke();
    },
  };
})();
if (typeof window !== 'undefined') window.DURCHGANG = DURCHGANG;
