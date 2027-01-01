// ===================== planer: what stands along a line today opens where a new way goes through (DURCHGANG, pure) =====================
// A hedge, a wall, a fence of the packet is open where a way of today crosses it (grund/bau/bau_luecke.js). The ways of the draft count as well, drawn by hand or part of a whole
// garden: as soon as one crosses a line, that line is built again with an opening as wide as the way, and closed again when the way is moved, taken away or not shown.
//   DURCHGANG.wege             [{ linie, breite, weiter, art? }] the ways as grund/bau/ asks for them (always the same list)
//   DURCHGANG.beete            [outline …]   the beds of the draft: the open leaf of a gate keeps clear of them (grund/bau/bau_linie_tor.js)
//   DURCHGANG.stand            a word for both: another one as soon as something in them has changed
//   DURCHGANG.tore(T, grenze)  the gates of today's garages, [{ x, y, az, breite }]: a car gets out, so what stands along the border in front of one is open there, always (haeuser.js)
//   DURCHGANG.dazu(d, neu, wie?) a line that stands: { id, typ, linie }; neu(): build it again (haeuser.js the walls, linien.js hedges and fences; again whenever its line changed)
//                              wie(): a word for what else of it the draft decides – another word, and it is built again
//   DURCHGANG.weg(id)          it is gone
//   DURCHGANG.setze(items)     the things of the draft (gbau/gb_3d.js)                        → true: something was built again
//   DURCHGANG.zeige(an)        false: the garden as it is today                               → "
//   DURCHGANG.ohne(set)        ids that are not there yet (the year that is shown), or null   → "
import { GBFORM } from '../../gbau/gb_form.js';
import { BAULUECKE } from '../bau/bau_luecke.js';
export const DURCHGANG = (() => {
  const wege = [],
    beete = [],
    LINIEN = new Map(), // id → { d, neu, wie, auf: the openings it was built with }
    WEITER = 0.25, // a way that ends so near before the middle of a line wants through; one that ends at a hedge does not
    AUS = 12; // m: farther from its gate than that the border is not where the car comes from
  let liste = [],
    betten = [],
    stand = '[[],[]]', // the ways and beds the lines were last asked about
    fest = [], // the drives of the garages of today
    an = true,
    fehlt = null;
  const offen = ({ d, wie }) => JSON.stringify(BAULUECKE.spannen(d.linie, { typ: d.typ }, { wege }).map(s => s.map(v => Math.round(v * 50)))) + (wie ? wie() : ''); // prettier-ignore
  function wirke() {
    const da = L => (an ? L.filter(it => !(fehlt && fehlt.has(it.id))) : []),
      W = da(liste);
    beete.splice(0, beete.length, ...da(betten).map(it => GBFORM.welt(it, GBFORM.kurve(it.o.f.p, true, 0.3))));
    wege.splice(
      0,
      wege.length,
      ...fest,
      ...W.map(it => ({ linie: GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.3)), breite: it.o.f.b || 1.2, weiter: WEITER })) // prettier-ignore
    );
    // (something else of the draft moved: every line knows its openings already)
    const jetzt = JSON.stringify([wege, beete]);
    if (jetzt === stand) return false;
    stand = jetzt;
    let neu = false;
    for (const L of LINIEN.values()) {
      const auf = offen(L);
      if (auf === L.auf) continue;
      L.auf = auf;
      L.neu();
      neu = true;
    }
    return neu;
  }
  // straight out of a garage's gate to a step beyond the border, if that is near
  function ausfahrt(t, G) {
    const u = [Math.sin((t.az * Math.PI) / 180), Math.cos((t.az * Math.PI) / 180)],
      an = m => [t.x + u[0] * m, t.y + u[1] * m];
    for (let m = 0.25; m <= AUS; m += 0.25) if (!GBFORM.drin(G, ...an(m))) return { linie: [an(0), an(m + 1)], breite: (t.breite || 2.5) + 0.4, weiter: 0, art: 'zufahrt' }; // prettier-ignore
    return null;
  }
  return {
    wege,
    beete,
    get stand() {
      return stand;
    },
    tore(T, grenze) {
      fest = T.map(t => ausfahrt(t, grenze)).filter(Boolean);
      return wirke();
    },
    dazu: (d, neu, wie) => void LINIEN.set(d.id, { d, neu, wie, auf: offen({ d, wie }) }),
    weg: id => void LINIEN.delete(id),
    setze(items) {
      const art = (typ, n) => items.filter(it => it.typ === typ && it.o && it.o.f && it.o.f.p && it.o.f.p.length > n);
      liste = art('weg-frei', 1);
      betten = art('beet-frei', 2);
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
