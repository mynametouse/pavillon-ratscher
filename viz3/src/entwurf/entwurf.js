// ===================== entwurf 0: whole gardens for any plot (ENTWURF, pure) =====================
// Falko, 28.12.2026, 0:51: „… etwas allgemein Brauchbares, so dass der allgemeine Gartenplaner für alle möglichen Grundstücke individuelle Vorschläge fürs gesamte Grundstück liefern kann“.
// Everything here is calculated, no AI and no network: read the plot → take a leading thought → share out the whole plot → plant and furnish → judge → keep the best of several drawings.
//   ENTWURF.lies(site, info)                       L, what is there (ENTLAGE)
//   ENTWURF.liste(L, antworten)                    the ideas for this plot, the best first: [{ K, wert, warum }]
//   ENTWURF.zeichne(L, K, antworten, o)            D, the finished design of one idea        o: { versuche: how many drawings to choose from (6), abstand, saat }
//   ENTWURF.vorschlaege(site, { antworten, info, anzahl, abstand })   the designs, the best first (calculates some seconds: in a worker, or with schrittweise)
//   ENTWURF.schrittweise(site, o)                  the same as a generator: yields every design as soon as it is there
//   ENTWURF.mitEcke(D, id, ort)                    the same garden with a ready-made corner in it (ort [x, y], or where it fits best), or null; D.ecke says where it is
//   ENTWURF.ohneEcke(D, id)                        … and without it
//   D: { K, L, W, guete, flaechen, beete, wege, bauten, baeume, straeucher, hecken, moebel, text: { idee, warum: [..] } }
import { ENTLAGE } from './entwurf_lage.js';
import { ENTPLAN } from './entwurf_plan.js';
import { ENTKONZEPT } from './entwurf_konzept.js';
import { ENTPFLANZ } from './entwurf_pflanzung.js';
import { ENTGUETE } from './entwurf_guete.js';
import { ENTFRAGEN } from './entwurf_fragen.js';
import { ENTECKEN } from './entwurf_ecken.js';
export const ENTWURF = (() => {
  // the drawings of one idea differ in which side things lean to, how deep the frame is and how big the middle
  const VARIANTEN = [{}, { spiegel: true }, { mitte: 1.25 }, { spiegel: true, mitte: 1.25 }, { rand: 0.75 }, { spiegel: true, rand: 0.75 }, { mitte: 0.78 }, { spiegel: true, mitte: 0.78, rand: 1.2 }]; // prettier-ignore
  function liste(L, antworten = {}) {
    const A = ENTKONZEPT.fuer(L),
      w = antworten.wofuer || [],
      wer = antworten.wer || [];
    // what somebody wishes for moves an idea up or down, but never makes a bad one good
    for (const a of A) {
      let p = 0;
      if (w.includes('gemuese') && a.K.id === 'ernte') p += 0.14;
      if (w.includes('natur') && (a.K.id === 'fluss' || a.K.id === 'wild')) p += 0.12;
      if (wer.includes('kinder') && a.K.id === 'achse') p -= 0.15;
      if (antworten.pflege === 'wenig' && a.K.id === 'wild') p += 0.1;
      if (antworten.pflege === 'wenig' && (a.K.id === 'achse' || a.K.id === 'ernte')) p -= 0.14;
      a.wert = Math.max(0, Math.min(1, a.wert + p));
    }
    return A.sort((a, b) => b.wert - a.wert);
  }
  function zeichne(L, K, antworten = {}, o = {}) {
    const W = ENTFRAGEN.programm(L, K, antworten),
      V = o.variante ? [o.variante] : VARIANTEN,
      n = Math.max(1, Math.min(V.length, o.versuche || 6));
    W.ecken = (o.ecken || [])
      .map(e => ENTECKEN.fuer(e.id, e.m, e.g))
      .filter(Boolean)
      .map(e => ({ ...e, wert: (k, m) => ENTECKEN.wert(ENTECKEN.finde(e.id), L, k, m) }));
    let best = null;
    for (let i = 0; i < n; i++) {
      let D;
      try {
        D = ENTPLAN.entwirf(L, K, W, V[i]);
      } catch (e) {
        if (o.streng) throw e;
        continue;
      }
      D.guete = ENTGUETE.miss(D);
      if (!best || D.guete.punkte > best.guete.punkte) best = D;
    }
    // a wish that found no room: the open middle gives way, step by step, until it does
    if (best && !o.variante && best.guete.teile.some(t => t.id === 'wunsch' && t.wert < 1))
      for (const v of [{ mitte: 0.66 }, { mitte: 0.66, spiegel: true }, { mitte: 0.48, rand: 0.8 }, { mitte: 0.34, rand: 0.7, spiegel: true }, { mitte: 0.2, rand: 0.6 }]) { // prettier-ignore
        const D = ENTPLAN.entwirf(L, K, W, v);
        D.guete = ENTGUETE.miss(D);
        if (D.guete.punkte > best.guete.punkte) best = D;
        if (best.guete.teile.every(t => t.id !== 'wunsch' || t.wert === 1)) break;
      }
    if (!best) return null;
    ENTPFLANZ.pflanze(best, o);
    ENTPFLANZ.richte(best);
    best.guete = ENTGUETE.miss(best);
    best.text = text(best);
    best.wunsch = { antworten, o };
    return best;
  }
  // the same drawing again with other corners: nothing else moves, ways and planting close round them
  const neu = (D, ecken) => zeichne(D.L, D.K, D.wunsch.antworten, { ...D.wunsch.o, variante: D.o, ecken });
  function mitEcke(D, id, ort) {
    const alt = D.wunsch.o.ecken || [],
      E = neu(D, [...alt.filter(e => e.id !== id), { id, m: ort ? D.L.R.lok(ort[0], ort[1]) : null }]);
    return E && E.raum['ecke-' + id] ? E : null;
  }
  const ohneEcke = (D, id) => neu(D, (D.wunsch.o.ecken || []).filter(e => e.id !== id));
  // a design in words: the idea, then why everything lies where it lies
  function text(D) {
    const seen = new Set(),
      warum = [];
    for (const f of D.flaechen) {
      if (!f.grund || f.m2 < 1.5 || seen.has(f.name)) continue;
      seen.add(f.name);
      warum.push({ was: f.name, m2: Math.round(f.m2), satz: f.grund });
    }
    const B = D.baeume || [];
    for (const b of B)
      if (!seen.has(b.wozu)) {
        seen.add(b.wozu);
        const n = B.filter(x => x.wozu === b.wozu);
        warum.push({ was: n.length > 1 ? `${n.length} Bäume: ${[...new Set(n.map(x => x.name))].join(', ')}` : b.name, satz: b.grund }); // prettier-ignore
      }
    return { name: D.K.name, idee: D.K.idee, warum };
  }
  function* schrittweise(site, o = {}) {
    const L = ENTLAGE.lies(site, o.info || {}),
      A = liste(L, o.antworten).slice(0, o.anzahl || 7);
    for (const a of A) {
      const D = zeichne(L, a.K, o.antworten, o);
      if (D) yield Object.assign(D, { eignung: a.wert, eignungSatz: a.warum });
    }
  }
  const vorschlaege = (site, o = {}) =>
    [...schrittweise(site, o)].sort((a, b) => b.guete.punkte * (0.6 + 0.4 * b.eignung) - a.guete.punkte * (0.6 + 0.4 * a.eignung)); // prettier-ignore
  return { lies: ENTLAGE.lies, liste, zeichne, schrittweise, vorschlaege, mitEcke, ohneEcke, ecken: ENTECKEN.passend, text, VARIANTEN }; // prettier-ignore
})();
