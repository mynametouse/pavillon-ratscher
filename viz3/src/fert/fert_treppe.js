// ===================== V35: from today's workshop to tomorrow's, one step after the other (FTREPPE, pure) =====================
// Falko, 24.12.2026, 17:17: „… dass wir anhand dieses digitalen Zwillings unserer Werkstatt … erstmal digital beobachten möchten, wie wir heute herstellen und dann Stück für
// Stück uns verbessern mit neuen Geräten, Maschinen und so weiter“. Every proposal alone says little: what the second one brings depends on the first. So they are put in a row,
// each on top of those before it – first all that goes with the machines that are there, then the new ones, and always the one next that is paid after the fewest boards.
//   FTREPPE.bau(E, hat)   E as FABLAUF.rechne takes it (its ways do not count), hat: ids that are there already (FWEGE.stand has been told)
//                         → { heute: J, davor: [{ id, name, m, eur }] what they have done so far, L: [step, …], ohne: ids that spare no minutes,
//                              anders: [step, …] other ways of the same work, each for itself against today, ziel: J after the last }
//     a step: { id, name, wie, je, neu: a new machine, eur: [from, to] €, wege: only its own, alle: all ways up to here, J, minuten and jeBrett (€) it spares at this place, ab: boards
//               until it is paid (0: nothing to buy), summe: [€, €] with all before it, spaeter: true – the router does it as well, so leave it if that comes soon }
import { FABLAUF as A } from './fert_ablauf.js';
export const FTREPPE = (() => {
  const MIN = 0.5, // minutes a board: less is not worth a step
    EUR = 0.02; // (whose hour is worth nothing sees the steps all the same)
  const drin = (J, w) => Object.entries(w).every(([k, v]) => J.wege[k] === v);
  function bau(E = {}, hat = []) {
    const mit = w => A.rechne(Object.assign({}, E, { wege: w })),
      von = new Set(hat),
      heute = mit(A.STUFEN[0].wege),
      fraese = A.NEU.find(t => t.id === 'fraese').wege,
      L = [];
    let J = heute,
      summe = [0, 0];
    const lauf = neu => {
      const offen = (neu ? A.NEU : A.TIPPS).filter(t => !von.has(t.id) && !drin(J, t.wege));
      for (;;) {
        let best = null;
        for (const t of offen) {
          // (what only makes it better is no step; one belt coarser: only once they go through in one row)
          if (t.gut || (t.ohne && !drin(J, t.ohne))) continue;
          const N = mit(Object.assign({}, J.wege, t.wege)),
            eur = t.eur || A.dazu(J, N).eur,
            minuten = J.m - N.m,
            jeBrett = J.kosten.alles - N.kosten.alles;
          if (minuten < MIN || jeBrett < EUR) continue;
          const ab = (eur[0] + eur[1]) / 2 / jeBrett;
          if (!best || ab < best.ab - 1e-6 || (ab < best.ab + 1e-6 && jeBrett > best.jeBrett))
            best = { t, N, eur, minuten, jeBrett, ab };
        }
        if (!best) return offen.map(t => t.id);
        const { t, N, eur, minuten, jeBrett, ab } = best;
        offen.splice(offen.indexOf(t), 1);
        J = N;
        summe = [summe[0] + eur[0], summe[1] + eur[1]];
        L.push({
          id: t.id,
          name: t.name,
          wie: t.wie || '',
          je: t.je || '',
          neu,
          eur,
          wege: t.wege,
          alle: N.wege,
          J: N,
          minuten,
          jeBrett,
          ab: Math.ceil(ab),
          summe,
          spaeter: false,
        });
      }
    };
    const ohne = [...lauf(false), ...lauf(true)],
      // (what somebody else or another machine would do instead of a step above: against today, not on top of it)
      anders = A.NEU.filter(t => ohne.includes(t.id) && (!t.ohne || drin(heute, t.ohne))).map(t => {
        const N = mit(Object.assign({}, heute.wege, t.wege)),
          eur = t.eur || A.dazu(heute, N).eur,
          jeBrett = heute.kosten.alles - N.kosten.alles;
        return { id: t.id, name: t.name, wie: t.wie || '', je: t.je || '', neu: true, anders: true, eur, wege: t.wege, alle: N.wege, J: N, minuten: heute.m - N.m, jeBrett, ab: jeBrett > EUR ? Math.ceil((eur[0] + eur[1]) / 2 / jeBrett) : 0 }; // prettier-ignore
      }).filter(s => s.minuten >= MIN && s.jeBrett >= EUR); // prettier-ignore
    // what the router takes over again, if it comes: worth a word only where it costs something
    if (L.some(s => s.id === 'fraese'))
      for (const s of L)
        if (s.id !== 'fraese' && (s.eur[0] + s.eur[1]) / 2 >= 100)
          s.spaeter = Object.keys(s.wege).every(k => fraese[k] === 'cnc');
    // ---- the way so far: from December 2026 on, in the order they took it
    const alle = [...A.TIPPS, ...A.NEU],
      davor = [];
    let w = A.ANFANG;
    if (hat.length) {
      const q = mit(w);
      davor.push({ id: '', name: 'Angefangen', m: q.m, eur: q.kosten.alles });
      for (const id of hat) {
        const t = alle.find(v => v.id === id);
        if (!t) continue;
        w = Object.assign({}, w, t.wege);
        const N = mit(w);
        davor.push({ id, name: t.name, m: N.m, eur: N.kosten.alles });
      }
      davor.pop(); // (the last of them is today)
    }
    return { heute, davor, L, ohne, anders, ziel: J };
  }
  return { bau };
})();
if (typeof window !== 'undefined') window.FTREPPE = FTREPPE;
