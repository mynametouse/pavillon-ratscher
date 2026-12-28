// ===================== entwurf 0: whole gardens for any plot (ENTWURF, pure) =====================
// Falko, 28.12.2026, 0:51: „… etwas allgemein Brauchbares, so dass der allgemeine Gartenplaner für alle möglichen Grundstücke individuelle Vorschläge fürs gesamte Grundstück liefern kann“.
// Everything here is calculated, no AI and no network: read the plot → take a leading thought → share out the whole plot → plant and furnish → judge → keep the best of several drawings.
//   ENTWURF.lies(site, info)                       L, what is there (ENTLAGE)
//   ENTWURF.liste(L, antworten)                    the templates for this plot (ENTVORLAGEN), the best first: [{ K, wert, warum }]
//   ENTWURF.zeichne(L, K, antworten, o)            D, the finished design of one idea        o: { versuche: how many drawings to choose from (6), abstand, saat }
//   ENTWURF.schritte(L, K, antworten, o)           the same as a generator with a pause after every drawing; its return value is D        o.saat: 0, 1, 2 … another version
//   ENTWURF.alle(L, antworten, o)                  all the gardens as a generator: every idea drawn once, then the weaker ones better; yields { sagt: [sentence, values], D?, rest? } after
//                                                  every drawing (D: those that are there by now, when one was added or bettered); its return value is the choice, the best first
//                                                  o.nur: the id of an idea, only this one, drawn as it is among all of them
//   ENTWURF.vorschlaege(site, { antworten, info, anzahl, abstand })   the designs, the best first (calculates some seconds: in a worker, or with schrittweise)
//   ENTWURF.schrittweise(site, o)                  the same as a generator: yields every design as soon as it is there
//   ENTWURF.mitEcke(D, id, ort)                    the same garden with a ready-made corner in it (ort [x, y], or where it fits best), or null; D.ecke says where it is
//   ENTWURF.ohneEcke(D, id)                        … and without it
//   D: { K, L, W, guete, flaechen, beete, wege, bauten, baeume, straeucher, hecken, moebel, text: { idee, warum: [..] } }
import { ENTLAGE } from './entwurf_lage.js';
import { ENTPLAN } from './entwurf_plan.js';
import { ENTVORLAGEN } from './entwurf_vorlagen.js';
import { ENTPFLANZ } from './entwurf_pflanzung.js';
import { ENTGUETE } from './entwurf_guete.js';
import { ENTFRAGEN } from './entwurf_fragen.js';
import { ENTECKEN } from './entwurf_ecken.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTWURF = (() => {
  // the drawings of one idea differ in which side things lean to, how deep the frame is and how big the middle
  const VARIANTEN = [{}, { spiegel: true }, { mitte: 1.25 }, { spiegel: true, mitte: 1.25 }, { rand: 0.75 }, { spiegel: true, rand: 0.75 }, { mitte: 0.78 }, { spiegel: true, mitte: 0.78, rand: 1.2 }]; // prettier-ignore
  // what somebody wishes for moves a template up or down, but never makes a bad one good
  const NEIGUNG = {
    wer: { kinder: { familiengarten: 0.2 }, gaeste: { tafelgarten: 0.16, abendgarten: 0.05, hof: 0.04 }, zwei: { haengematte: 0.06, rosengarten: 0.06, abendgarten: 0.06 }, alt: { rosengarten: 0.05 } }, // prettier-ignore
    wofuer: { gemuese: { selbstversorger: 0.18, bauerngarten: 0.1, waldgarten: 0.05 }, obst: { waldgarten: 0.12, selbstversorger: 0.1, bauerngarten: 0.05 }, spiel: { familiengarten: 0.18 }, wasser: { wassergarten: 0.18, naturgarten: 0.1, japanisch: 0.06 }, feuer: { abendgarten: 0.16, familiengarten: 0.08, skandinavisch: 0.08 }, natur: { naturgarten: 0.18, waldgarten: 0.1, wassergarten: 0.05 } }, // prettier-ignore
    haus: { sauna: { skandinavisch: 0.18 }, gewaechs: { selbstversorger: 0.12 }, pavillon: { tafelgarten: 0.06, landhaus: 0.06 } }, // prettier-ignore
    pflege: { wenig: { kiesgarten: 0.16, hof: 0.08, haengematte: 0.12, naturgarten: 0.08, waldgarten: 0.08, modern: 0.05, selbstversorger: -0.14, bauerngarten: -0.12, landhaus: -0.12, rosengarten: -0.08 }, viel: { landhaus: 0.08, bauerngarten: 0.08, selbstversorger: 0.06, rosengarten: 0.06 } }, // prettier-ignore
  };
  function liste(L, antworten = {}) {
    const A = ENTVORLAGEN.fuer(L, antworten);
    for (const a of A) {
      let p = 0;
      for (const [f, N] of Object.entries(NEIGUNG))
        for (const id of [].concat(antworten[f] || [])) p += (N[id] && N[id][a.K.id]) || 0;
      if ([].concat(antworten.wer || []).includes('kinder') && a.K.form === 'achse') p -= 0.15;
      a.wert = Math.max(0, Math.min(1, a.wert + p));
    }
    return A.sort((a, b) => b.wert - a.wert);
  }
  // one idea drawn: a generator that stops after every drawing, so that a page can breathe in between; the last thing it says (return) is the design
  function* schritte(L, K, antworten = {}, o = {}) {
    const L0 = L;
    const W = ENTFRAGEN.programm(L, K, antworten),
      V = o.variante ? [o.variante] : VARIANTEN,
      n = Math.max(1, Math.min(V.length, o.versuche || 6));
    if (W.neu) L = ENTLAGE.ohneWege(L);
    // the corners the template brings, as many as the garden has room for – or those somebody has chosen
    const eigen = o.ecken || ENTECKEN.vonVorlage(K, L, W);
    W.ecken = eigen
      .map(e => {
        const E = ENTECKEN.fuer(e.id, e.m, e.g);
        return E && { ...E, haupt: !!e.haupt };
      })
      .filter(Boolean)
      .map(e => ({ ...e, wert: (k, m) => ENTECKEN.wert(ENTECKEN.finde(e.id), L, k, m) }));
    // (a garden too small for the corner the template is about has what that would bring, as small as it goes)
    const kern = !o.ecken && K.ecken && ENTECKEN.BRINGT[K.ecken[0][0]];
    if (kern && !eigen.some(e => e.haupt) && !(kern === 'wasser' && W.kinder)) W[kern] = true;
    let best = null;
    const probiere = v => {
      let D;
      try {
        D = ENTPLAN.entwirf(L, K, W, v);
        if (!D) return;
        D.guete = ENTGUETE.miss(D);
      } catch (e) {
        if (o.streng) throw e;
        return;
      }
      if (!best || D.guete.punkte > best.guete.punkte) best = D;
    };
    for (let i = 0; i < n; i++) {
      // („another version“: the same idea, beginning with another drawing)
      probiere(V[(i + (o.saat || 0)) % V.length]);
      yield i;
    }
    // no second seat, or only a bench: a slightly smaller middle often makes room for one (the better drawing stays)
    const ohnePlatz = () => best && best.L.typ.garten > 130 && !(best.raum.ziel && !best.raum.ziel.bank) && !best.raum.haeuschen && !best.raum.feuer; // prettier-ignore
    if (!o.variante)
      for (const v of [{ mitte: 0.8 }, { mitte: 0.7, spiegel: true }, { mitte: 0.6 }]) {
        if (!ohnePlatz()) break;
        probiere(v);
        yield n;
      }
    // a wish that found no room: the open middle gives way, step by step, until it does
    const offen = () => best && best.guete.teile.some(t => t.id === 'wunsch' && t.wert < 1);
    if (!o.variante)
      for (const v of [
        { mitte: 0.66 },
        { mitte: 0.66, spiegel: true },
        { mitte: 0.48, rand: 0.8 },
        { mitte: 0.34, rand: 0.7, spiegel: true },
        { mitte: 0.2, rand: 0.6 },
      ]) {
        // prettier-ignore
        if (!offen()) break;
        probiere(v);
        yield n;
      }
    if (!best) {
      // (these lines have no room here: the others that suit the theme)
      if (!o.variante && !o.festeForm)
        for (const form of K.anders || []) {
          const D = yield* schritte(L0, ENTVORLAGEN.mitForm(K, form), antworten, { ...o, festeForm: true });
          if (D) return D;
        }
      return null;
    }
    ENTPFLANZ.pflanze(best, o);
    // (what a template cannot be without and what found no room here: the tree of the court, the hedges across)
    if ((K.hofbaum && !best.raum.hofbaum) || (K.kulissen && !best.hecken.some(h => h.quer))) return null;
    ENTPFLANZ.richte(best);
    best.guete = ENTGUETE.miss(best);
    best.text = text(best);
    // (what found no room is no part of it: the window shows the corners that are there)
    best.wunsch = { antworten, o: { ...o, ecken: eigen.filter(e => best.raum['ecke-' + e.id]) } };
    return best;
  }
  function* alle(L, antworten = {}, o = {}) {
    const A = liste(L, antworten).filter(a => !o.nur || a.K.id === o.nur),
      S = [];
    let rest = A.length;
    function* male(a, versuche, sagt) {
      const g = schritte(L, a.K, antworten, { ...o, versuche });
      for (;;) {
        yield { sagt };
        const s = g.next();
        if (s.done) return s.value && Object.assign(s.value, { eignung: a.wert, eignungSatz: a.warum });
      }
    }
    // first every idea once: all of them are there in a moment …
    for (const [i, a] of A.entries()) {
      const sagt = ['Zeichne Entwurf {i} von {n} …', { i: i + 1, n: A.length }],
        D = yield* male(a, 1, sagt);
      rest--;
      if (D) S.push(D);
      yield { sagt, D: S.slice(), rest };
    }
    // … then the weaker ones get more drawings to choose from
    for (const [i, alt] of S.entries()) {
      if (alt.guete.punkte > 92) continue;
      const sagt = ['Suche eine bessere Fassung von „{name}“ …', { name: ENTWORTE.T(alt.K.name) }],
        D = yield* male(
          A.find(a => a.K.id === alt.K.id),
          6,
          sagt
        );
      if (!D || D.guete.punkte < alt.guete.punkte + 2) continue;
      S[i] = D;
      yield { sagt, D: S.slice(), rest };
    }
    // (what stays keeps its place – what suits the plot best came first, and somebody may be pointing at one already)
    const gut = auswahl(S);
    return S.filter(D => gut.includes(D));
  }
  function zeichne(L, K, antworten, o) {
    const g = schritte(L, K, antworten, o);
    for (;;) {
      const s = g.next();
      if (s.done) return s.value;
    }
  }
  // the same drawing again with other corners: nothing else moves, ways and planting close round them
  const neu = (D, ecken) => zeichne(D.L, D.K, D.wunsch.antworten, { ...D.wunsch.o, variante: D.o, ecken });
  function mitEcke(D, id, ort) {
    const alt = D.wunsch.o.ecken || [],
      E = neu(D, [...alt.filter(e => e.id !== id), { id, m: ort ? D.L.R.lok(ort[0], ort[1]) : null }]);
    return E && E.raum['ecke-' + id] ? E : null;
  }
  const ohneEcke = (D, id) =>
    neu(
      D,
      (D.wunsch.o.ecken || []).filter(e => e.id !== id)
    );
  // what of today a new way goes through, in whole sentences
  const DURCH = {
    mauer: 'Ein neuer Weg geht durch die Mauer von heute. Dort bekommt sie eine Öffnung, {n} m breit.',
    hecke: 'Ein neuer Weg geht durch die Hecke von heute. Dort bekommt sie eine Öffnung, {n} m breit.',
    zaun: 'Ein neuer Weg geht durch den Zaun von heute. Dort bekommt er eine Öffnung, {n} m breit.',
  };
  // a design in words: the idea, then why everything lies where it lies
  function text(D) {
    const T = ENTWORTE.T,
      seen = new Set(),
      warum = [];
    for (const f of D.flaechen) {
      if (!f.grund || f.m2 < 1.5 || seen.has(f.name)) continue;
      seen.add(f.name);
      warum.push({ was: T(f.name), m2: Math.round(f.m2), satz: typeof f.grund === 'function' ? f.grund(f) : f.grund });
    }
    const B = D.baeume || [];
    for (const b of B)
      if (!seen.has(b.wozu)) {
        seen.add(b.wozu);
        const n = B.filter(x => x.wozu === b.wozu),
          namen = [...new Set(n.map(x => T(x.name)))].join(', ');
        warum.push({ was: n.length > 1 ? T('{n} Bäume: {namen}', { n: n.length, namen }) : namen, satz: b.grund });
      }
    const quer = (D.hecken || []).filter(h => h.quer).length;
    if (quer)
      warum.push({ was: T(quer > 1 ? 'Hecken quer im Garten' : 'Hecke quer im Garten'), satz: T(quer > 1 ? 'Jede reicht nur bis über die Mitte, einmal von links, einmal von rechts. Der Weg geht um sie herum, und hinter jeder beginnt ein neuer Raum.' : 'Sie reicht nur bis über die Mitte. Der Weg geht um sie herum, und dahinter beginnt ein neuer Raum.') }); // prettier-ignore
    if ((D.ranken || []).length)
      warum.push({ was: T('Grüne Wände'), satz: T('Ein Streifen Erde von {cm} cm und ein Gerüst reichen, dann wächst an der Wand ein ganzes Beet nach oben.', { cm: 40 }) }); // prettier-ignore
    if (D.abendbank)
      warum.push({ was: T('Bank in der Abendsonne'), satz: T('Terrasse und Sitzplatz liegen abends im Schatten, hier scheint die Sonne noch rund {n} Stunden.', { n: D.abendbank }) }); // prettier-ignore
    const weg = D.L.rueckbau;
    if (weg) {
      const n = weg.wege,
        satz = weg.terrasse
          ? n > 1
            ? 'Die Terrasse und {n} Wege von heute kommen weg.'
            : n
              ? 'Die Terrasse und der Weg von heute kommen weg.'
              : 'Die Terrasse von heute kommt weg.'
          : n > 1
            ? '{n} Wege von heute kommen weg.'
            : 'Der Weg von heute kommt weg.';
      warum.push({ was: T('Kommt weg'), satz: T(satz, { n }) + ' ' + T('Guter Belag lässt sich wieder verwenden.') });
    }
    for (const typ of Object.keys(DURCH)) {
      const Q = D.durch.filter(q => q.typ === typ);
      if (Q.length) warum.push({ was: T('Durchgang'), satz: T(DURCH[typ], { n: Math.max(...Q.map(q => q.b)) }) });
    }
    if (D.W.hund) warum.push({ was: T('Für den Hund'), satz: T('Rundum ein Zaun von 1,20 m, meist in der Hecke versteckt. Keine Eibe, kein Goldregen, kein Kirschlorbeer.') }); // prettier-ignore
    return { name: T(D.K.name), idee: T(D.K.idee), warum };
  }
  function* schrittweise(site, o = {}) {
    const L = ENTLAGE.lies(site, o.info || {}),
      A = liste(L, o.antworten).slice(0, o.anzahl || 7);
    for (const a of A) {
      const D = zeichne(L, a.K, o.antworten, o);
      if (D) yield Object.assign(D, { eignung: a.wert, eignungSatz: a.warum });
    }
  }
  // the best first; a weak one is left out where there are enough good ones to choose from
  function auswahl(A) {
    const rang = D => D.guete.punkte * (0.6 + 0.4 * (D.eignung ?? 1)),
      S = A.slice().sort((a, b) => rang(b) - rang(a)),
      gut = S.filter(D => D.guete.punkte >= 75);
    return gut.length > 3 ? gut : S;
  }
  const vorschlaege = (site, o = {}) => auswahl([...schrittweise(site, o)]);
  return { lies: ENTLAGE.lies, liste, schritte, alle, zeichne, schrittweise, vorschlaege, auswahl, mitEcke, ohneEcke, ecken: ENTECKEN.passend, text, VARIANTEN }; // prettier-ignore
})();
