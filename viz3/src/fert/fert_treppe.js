// ===================== V35: from today's workshop to tomorrow's, one step after the other (FTREPPE, pure) =====================
// Falko, 24.12.2026, 17:17: „… dass wir anhand dieses digitalen Zwillings unserer Werkstatt … erstmal digital beobachten möchten, wie wir heute herstellen und dann Stück für
// Stück uns verbessern mit neuen Geräten, Maschinen und so weiter“. Every proposal alone says little: what the second one brings depends on the first. So they are put in a row,
// each on top of those before it, always the one next that is paid after the fewest boards. What there is to choose from, what comes first whatever it saves, and where it is
// enough: fert/fert_kauf.js (without that: first all that goes with the machines that are there, then the new ones).
//   FTREPPE.bau(E, hat, o)   E as FABLAUF.rechne takes it (its ways do not count), hat: ids that are there already (FWEGE.stand has been told)
//                            o: { L: the proposals { id, name, wege, eur?, ohne?: ways it needs, muss: in any case }, rang(t, s): lower ones first, Infinity: never,
//                              lohnt(s): is it worth a step at all, genug(s): false – this one no more, kosten(J): € of a board }
//                            → { heute: J, davor: [{ id, name, m, eur }] what they have done so far, L: [step, …], rest: [step, …] what is left, each for itself on top of all of L (and of
//                              the ways it needs), ziel: J after the last }
//     a step: { id, name, t: the proposal, rang, eur: [from, to] €, wege: only its own, alle: all ways up to here, J, minuten and jeBrett (€) it spares at this place, ab: boards until it is
//               paid (0: nothing to buy, Infinity: never), summe: [€, €] with all before it }
import { FABLAUF as A } from './fert_ablauf.js';
export const FTREPPE = (() => {
  const MIN = 0.5, // minutes a board …
    SPART = 0.5, // … or € (two boards more out of a block cost no minute less): less of both is not worth a step
    EUR = 0.02; // (whose hour is worth nothing sees the steps all the same)
  const drin = (J, w) => Object.entries(w).every(([k, v]) => J.wege[k] === v);
  // (asked again for every number of boards a month: the same ways are reckoned once)
  let merk = { k: '', M: new Map() };
  function rechner(E) {
    const k = JSON.stringify(Object.assign({}, E, { wege: null }));
    if (merk.k !== k) merk = { k, M: new Map() };
    const { M } = merk;
    return w => {
      const q = JSON.stringify(w);
      if (!M.has(q)) M.set(q, A.rechne(Object.assign({}, E, { wege: w })));
      return M.get(q);
    };
  }
  function bau(E = {}, hat = [], o = {}) {
    const mit = rechner(E),
      alle = o.L || [...A.TIPPS.filter(t => !t.gut), ...A.NEU],
      rang = o.rang || (t => (A.NEU.includes(t) ? 1 : 0)),
      genug = o.genug || (() => true),
      lohnt = o.lohnt || (s => s.jeBrett >= EUR && (s.minuten > MIN - 1e-6 || s.jeBrett >= SPART)),
      kosten = o.kosten || (J => J.kosten.alles),
      heute = mit(A.STUFEN[0].wege),
      offen = alle.filter(t => !hat.includes(t.id) && !(Object.keys(t.wege).length && drin(heute, t.wege))),
      L = [];
    const schritt = (t, J) => {
      const N = mit(Object.assign({}, J.wege, t.wege)),
        eur = t.eur || A.dazu(J, N).eur,
        jeBrett = kosten(J) - kosten(N),
        genau = jeBrett < EUR ? Infinity : (eur[0] + eur[1]) / 2 / jeBrett;
      return { id: t.id, name: t.name, t, rang: 0, eur, wege: t.wege, alle: N.wege, J: N, minuten: J.m - N.m, jeBrett, ab: Math.ceil(genau), genau, summe: null }; // prettier-ignore
    };
    // (of two that are paid at once the one that spares more)
    const eher = (a, b) =>
      a.rang !== b.rang
        ? a.rang < b.rang
        : Math.abs(a.genau - b.genau) > 1e-6
          ? a.genau < b.genau
          : a.jeBrett > b.jeBrett;
    let J = heute,
      summe = [0, 0];
    for (;;) {
      let best = null;
      for (const t of offen) {
        if (t.ohne && !drin(J, t.ohne)) continue;
        const s = schritt(t, J);
        if (!t.muss && !lohnt(s)) continue;
        s.rang = rang(t, s);
        if (s.rang === Infinity) continue;
        if (!best || eher(s, best)) best = s;
      }
      if (!best || !genug(best)) break;
      offen.splice(offen.indexOf(best.t), 1);
      J = best.J;
      best.summe = summe = [summe[0] + best.eur[0], summe[1] + best.eur[1]];
      L.push(best);
    }
    const rest = offen.map(t => schritt(t, t.ohne && !drin(J, t.ohne) ? mit(Object.assign({}, J.wege, t.ohne)) : J));
    // ---- the way so far: from December 2026 on, in the order they took it
    const davor = [];
    let w = A.ANFANG;
    if (hat.length) {
      const q = mit(w);
      davor.push({ id: '', name: 'Angefangen', m: q.m, eur: kosten(q) });
      for (const id of hat) {
        const t = alle.find(v => v.id === id);
        if (!t) continue;
        w = Object.assign({}, w, t.wege);
        const N = mit(w);
        davor.push({ id, name: t.name, m: N.m, eur: kosten(N) });
      }
      davor.pop(); // (the last of them is today)
    }
    return { heute, davor, L, rest, ziel: J };
  }
  return { bau };
})();
if (typeof window !== 'undefined') window.FTREPPE = FTREPPE;
