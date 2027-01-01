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
import { GBFORM } from '../gbau/gb_form.js';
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
  // a large plot takes a second or two to draw: the parts of the drawing stop often, and of these pauses only those are handed on that are worth one (a page that breathes after every
  // millisecond gets nowhere, one that breathes ten times in a second feels awake)
  const jetzt = () => (typeof performance === 'object' ? performance.now() : Date.now());
  function* ruhig(g, was) {
    for (let t = jetzt(); ;) {
      const s = g.next();
      if (s.done) return s.value;
      if (jetzt() - t < 60) continue;
      yield was;
      t = jetzt();
    }
  }
  // one idea drawn: a generator that stops after every drawing and within a long one, so that a page can breathe in between; the last thing it says (return) is the design
  function* schritte(L, K, antworten = {}, o = {}) {
    const L0 = L;
    K = ENTPFLANZ.fuerBoden(ENTPFLANZ.fuerSchreber(K, L), L);
    const W = ENTFRAGEN.programm(L, K, antworten),
      V = o.variante ? [o.variante] : VARIANTEN,
      // (a large plot has room for everything in its first drawing already, and each takes ten times as long)
      weit = L.typ.garten > 2500,
      n = Math.max(1, Math.min(V.length, o.versuche || 6, weit ? 3 : 8)),
      // (what the hedge along the border needs: on the plots of the general planner and of the skill. Falko's own garden keeps the drawings it has, its borders are fields and a brook)
      saum = o.hecken === false || !(L.site.formen || L.site.ring) ? 0 : ENTPFLANZ.randhecke(L, K, W, o).innen,
      // what it costs a narrow garden: a wide hedge with its strip on both sides is three metres of twelve. Where the open middle or a wish finds no room beside it, it is clipped as thin as it
      // goes, and where even that takes too much, the places stand at the border and a screen closes the gap behind them. (wand: gaps are closed at all)
      HECKEN = [{ hecke: saum }, { hecke: Math.min(saum, ENTPFLANZ.randhecke(L, K, W, o, { duenn: true }).innen), duenn: true }, { hecke: 0, duenn: true }]; // prettier-ignore
    if (W.neu) L = ENTLAGE.ohneWege(L);
    else if (W.hof) L = ENTLAGE.ohneHof(L);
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
    // (a hammock garden without its hammock has to be clearly better than one with it)
    const haupt = eigen.find(e => e.haupt),
      // (… and an allotment that does not feed anybody better than one that does: a third is what the law asks for)
      soll = W.schreber && Math.abs(GBFORM.inhalt(L.site.boundary)) / 3,
      // (… and between two drawings as good as each other the one with the whole hedge)
      rang = D => D.guete.punkte - (haupt && !D.raum['ecke-' + haupt.id] && !(haupt.id === 'teich' && (D.raum.wasser || {}).weiher) ? 4 : 0) - (soll ? 24 * Math.max(0, 1 - ENTPFLANZ.ertrag(D) / soll) : 0) - (saum && D.o.duenn ? (D.o.hecke ? 1 : 3) : 0); // prettier-ignore
    let H = HECKEN[0];
    const probiere = function* (v, i) {
      let D;
      try {
        D = yield* ruhig(ENTPLAN.schritte(L, K, W, { ...H, wand: saum > 0, ...v }), i);
        if (!D) return;
        D.guete = ENTGUETE.miss(D);
      } catch (e) {
        if (o.streng) throw e;
        return;
      }
      if (!best || rang(D) > rang(best)) best = D;
    };
    for (let i = 0; i < n; i++) {
      // („another version“: the same idea, beginning with another drawing)
      yield* probiere(V[(i + (o.saat || 0)) % V.length], i);
      yield i;
      // (a small garden is drawn once and right, not chosen from many)
      if (best && (best.nurVorn || best.gezeichnet)) break;
    }
    const offen = () => best && best.guete.teile.some(t => t.id === 'wunsch' && t.wert < 1);
    const schmal = saum && L.typ.breite < 18 && best && !best.nurVorn && !best.gezeichnet;
    if (!o.variante && schmal) {
      const { spiegel, rand, mitte } = best.o;
      for (const h of HECKEN.slice(1)) {
        if (best.guete.punkte > 87 && !offen()) break;
        if (h.hecke > saum - 0.1) continue;
        H = h;
        yield* probiere({ spiegel, rand, mitte }, n);
        yield n;
      }
      H = { hecke: best.o.hecke, duenn: best.o.duenn };
    }
    // no second seat, or only a bench: a slightly smaller middle often makes room for one (the better drawing stays)
    const ohnePlatz = () => best && !best.gezeichnet && best.L.typ.garten > 130 && !(best.raum.ziel && !best.raum.ziel.bank) && !best.raum.haeuschen && !best.raum.feuer; // prettier-ignore
    if (!o.variante)
      for (const v of [{ mitte: 0.8 }, { mitte: 0.7, spiegel: true }, { mitte: 0.6 }]) {
        if (!ohnePlatz()) break;
        yield* probiere(v, n);
        yield n;
      }
    // a wish that found no room: the open middle gives way, step by step, until it does – and at last the hedge of a narrow garden
    const weicht = [
      { mitte: 0.66 },
      { mitte: 0.66, spiegel: true },
      { mitte: 0.48, rand: 0.8 },
      { mitte: 0.34, rand: 0.7, spiegel: true },
      { mitte: 0.2, rand: 0.6 },
    ];
    if (!o.variante)
      for (const h of [H, ...(H.hecke && schmal ? [HECKEN[2]] : [])])
        for (const v of h === H ? weicht : weicht.slice(2)) {
          if (!offen()) break;
          yield* probiere({ ...h, ...v }, n);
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
    // (… a small garden is drawn round what its theme cannot be without: entwurf_vorn.js)
    const klar = best.nurVorn || best.gezeichnet;
    if (!klar && ((K.hofbaum && !best.raum.hofbaum) || (K.kulissen && !best.hecken.some(h => h.quer)))) return null;
    yield n;
    ENTPFLANZ.richte(best);
    best.guete = ENTGUETE.miss(best);
    best.text = text(best);
    // (what found no room is no part of it: the window shows the corners that are there)
    best.wunsch = { antworten, o: { ...o, ecken: eigen.filter(e => best.raum['ecke-' + e.id]) } };
    return best;
  }
  // o.nur: this one alone      o.teil [i, n]: every n-th from the i-th on – several workers share them (gbau/gb_entwurf.js). It says first how many there are, and gives back all it has
  // drawn: who stays is chosen from all parts together (grund/entwuerfe/entw_motor.js bleiben)
  function* alle(L, antworten = {}, o = {}) {
    const ganz = liste(L, antworten).map((a, platz) => Object.assign(a, { platz })),
      A = ganz.filter(a => (!o.nur || a.K.id === o.nur) && (!o.teil || a.platz % o.teil[1] === o.teil[0])),
      S = [];
    let rest = A.length;
    if (o.teil) yield { rest, von: ganz.length };
    function* male(a, versuche, sagt) {
      const g = schritte(L, a.K, antworten, { ...o, versuche });
      for (;;) {
        yield { sagt };
        const s = g.next();
        if (s.done) return s.value && Object.assign(s.value, { eignung: a.wert, eignungSatz: a.warum, eignungEigen: a.eigen, eignungPlatz: a.platz }); // prettier-ignore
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
    if (o.teil) return S;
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
  // a part of a large plot in words: what it is for, what stands in it, why it lies there
  function teilText(D, z) {
    const T = ENTWORTE.T,
      { L } = D,
      bei = (F, m) => {
        const k = m ? L.R.zelle(m[0], m[1]) : -1;
        return k < 0 ? 0 : F[k];
      },
      ort = (z.raeume[0] && z.raeume[0].m) || z.mitte,
      h = Math.round(bei(L.sonne, z.garten ? z.garten.m : ort)),
      abend = Math.round(bei(L.abend, ort)),
      darin = [...new Set(z.raeume.filter(f => !f.still && !f.klein).map(f => T(f.name)))],
      grund = {
        nutz: () => (h > 6 ? T('Im Mai scheint hier rund {h} Stunden die Sonne.', { h }) : ''),
        feld: () => (h > 6 ? T('Im Mai scheint hier rund {h} Stunden die Sonne.', { h }) : ''),
        obst: () => T('Jeder Baum hat rundum Platz und Licht.'),
        wiese: () => T('Zweimal im Jahr gemäht, nur der Weg hindurch bleibt kurz.'),
        teich: () =>
          z.wasser && z.wasser.bestand
            ? z.wasser.grund
            : z.wasser
              ? T('Das Wasser ist rund {m2} Quadratmeter groß, mit flachem Ufer für Vögel und Igel.', {
                  m2: Math.round(z.wasser.m2),
                })
              : '',
        wald: () => (z.nord ? T('Im Norden wirft es keinen Schatten auf die Beete.') : T('Es schließt den Garten ab und ist im Sommer der kühlste Platz.')), // prettier-ignore
        spiel: () => (bei(D.sicht, ort) ? T('Von der Terrasse aus ist alles zu sehen.') : ''),
        fest: () => (abend > 1 ? T('Abends scheint hier noch rund {h} Stunden die Sonne.', { h: abend }) : ''),
        stauden: () => T('Zwischen den Beeten geht man über Gras und hat die Blüten auf beiden Seiten.'),
        tiere: () => T('Abseits der Sitzplätze, mit Schatten unter den Sträuchern.'),
        weide: () => T('Abseits der Sitzplätze, mit Schatten unter den Sträuchern.'),
        ruhe: () => (bei(L.schau, ort) < 0.35 ? T('Von außen sieht hier niemand herein.') : ''),
        gast: () => T('Weit genug vom Haus, dass jeder seine Ruhe hat.'),
        werk: () => (L.gate && Math.hypot(ort[0] - L.R.lok(...L.gate)[0], ort[1] - L.R.lok(...L.gate)[1]) < 32 ? T('Nah am Tor, damit nichts quer durch den Garten gefahren wird.') : ''), // prettier-ignore
        wild: () => T('Hier wird fast nichts getan. Genau davon lebt sie.'),
      }[z.art];
    return { was: T(z.name), m2: Math.round(z.m2), art: z.art, satz: [T(z.a.kurz) + '.', darin.length ? T('Dabei: {namen}.', { namen: darin.join(', ') }) : '', grund ? grund() : ''].filter(Boolean).join(' ') }; // prettier-ignore
  }
  // what somebody should ask before he builds it
  function vorher(D) {
    const T = ENTWORTE.T,
      BAU = ['baumhaus', 'sauna', 'werkschuppen', 'gewaechshaus', 'pf-huehner', 'schuppen'],
      N = ((D.ausbau || {}).sachen || []).filter(s => BAU.includes(s.typ)).map(s => T(s.name)),
      w = Math.max(0, ...((D.ausbau || {}).zonen || []).map(z => (z.wasser && !z.wasser.bestand ? z.wasser.m2 : 0))),
      mauer = Math.max(0, ...D.flaechen.map(f => (f.eben === 'mauer' && f.hub ? f.hub / 2 : 0))),
      S = [];
    // (a dry wall that holds a slope pushes back: up to waist height one sets it oneself, a higher one is a matter for somebody who can reckon it)
    if (mauer > 0.8) S.push(T('Stützmauern ab einem Meter Höhe setzt ein Fachbetrieb, und für hohe braucht man oft eine Genehmigung vom Bauamt.')); // prettier-ignore
    if (N.length) S.push(T('Am Ortsrand und außerhalb brauchen auch kleine Häuser oft eine Genehmigung. Frag vor dem Bau beim Bauamt nach: {namen}.', { namen: [...new Set(N)].join(', ') })); // prettier-ignore
    // (water that stands high in the soil lifts an empty liner like a boat)
    if (w > 0 && (D.L.erde || {}).nass === 'grund') S.push(T('Das Grundwasser steht hier hoch und kann eine Teichfolie anheben. Lass dir für den Teich vorher den Wasserstand im Boden zeigen.')); // prettier-ignore
    if (w > 100) S.push(T('Ein Teich von {m2} m² braucht in vielen Gemeinden eine Anzeige oder Genehmigung. Das Bauamt sagt dir, was bei dir gilt.', { m2: Math.round(w / 10) * 10 })); // prettier-ignore
    // (where nature is protected that holds for much smaller things, too)
    const G = (D.L.site.schutz || {}).gebiete || [];
    if ((N.length || w > 0) && G.some(g => ['nsg', 'np', 'br', 'nd', 'glb', 'lsg', 'ffh', 'spa'].includes(g.art)))
      S.push(T('Hier ist die Natur geschützt: Zeig diesen Plan der Naturschutzbehörde, bevor du etwas baust.'));
    return S.length ? [{ was: T('Vorher fragen'), satz: S.join(' ') }] : [];
  }
  // what of today a new way goes through, in whole sentences
  const DURCH = {
    mauer: 'Ein neuer Weg geht durch die Mauer von heute. Dort bekommt sie eine Öffnung, {n} m breit.',
    hecke: 'Ein neuer Weg geht durch die Hecke von heute. Dort bekommt sie eine Öffnung, {n} m breit.',
    zaun: 'Ein neuer Weg geht durch den Zaun von heute. Dort bekommt er eine Öffnung, {n} m breit.',
  };
  // a design in words: the idea, then why everything lies where it lies. von: what each of these sentences is about, so that the window can show it in the plan (entwurf_orte.js)
  function text(D) {
    const T = ENTWORTE.T,
      seen = new Set(),
      warum = [],
      von = [],
      sag = (w, was) => (warum.push(w), von.push(was));
    // (V65: a building of today that stands elsewhere in this garden: where, and what is gained by it – gbau/gb_umzug.js, finished sentences)
    for (const u of D.L.site.umzug || []) sag({ was: u.was, satz: u.satz }, { haus: u.key });
    // (on a large plot first its parts, as one meets them from the terrace on)
    if (D.ausbau)
      for (const z of D.ausbau.zonen.slice().sort((a, b) => a.fern - b.fern)) sag(teilText(D, z), { zone: z.nr });
    // (the ground before a gate comes last)
    for (const f of D.flaechen.slice().sort((a, b) => !!a.tor - !!b.tor)) {
      if (!f.grund || f.m2 < 1.5 || f.zone || seen.has(f.name)) continue;
      seen.add(f.name);
      sag({ was: T(f.name), m2: Math.round(f.m2), satz: typeof f.grund === 'function' ? f.grund(f) : f.grund }, { name: f.name }); // prettier-ignore
    }
    // (what a small garden is known by: a thing that has its own reason to stand there)
    for (const q of (D.klein || {}).sachen || []) {
      if (!q.grund || seen.has(q.name)) continue;
      seen.add(q.name);
      sag({ was: T(q.name), satz: q.grund }, { sache: q.name });
    }
    const B = D.baeume || [];
    for (const b of B)
      if (!seen.has(b.wozu)) {
        seen.add(b.wozu);
        const n = B.filter(x => x.wozu === b.wozu),
          namen = [...new Set(n.map(x => T(x.name)))].join(', ');
        sag({ was: n.length > 1 ? T('{n} Bäume: {namen}', { n: n.length, namen }) : namen, satz: b.grund }, { wozu: b.wozu }); // prettier-ignore
      }
    const quer = (D.hecken || []).filter(h => h.quer).length;
    if (quer)
      sag({ was: T(quer > 1 ? 'Hecken quer im Garten' : 'Hecke quer im Garten'), satz: T(quer > 1 ? 'Jede reicht nur bis über die Mitte, einmal von links, einmal von rechts. Der Weg geht um sie herum, und hinter jeder beginnt ein neuer Raum.' : 'Sie reicht nur bis über die Mitte. Der Weg geht um sie herum, und dahinter beginnt ein neuer Raum.') }, { quer: true }); // prettier-ignore
    const z = D.einfriedung;
    if (z)
      sag({ was: T(z.name), satz: z.schreber ? T('Rundum {h} m hoch, {n} m lang, dahinter wachsen die Beeren.', { h: z.h, n: Math.round(z.m) }) + ' ' + T('Üblich sind am Weg höchstens 0,80 bis 1,25 m (Gartenordnungen von Frankfurt und Berlin), es gilt die deiner Anlage.') : T('Wo keine Hecke Platz hat, schließt er den Garten ab: {h} m hoch, {n} m lang.', { h: z.h, n: Math.round(z.m) }) + ' ' + T('Direkt auf der Grenze baut man ihn gemeinsam mit den Nachbarn.') }, { einfriedung: true }); // prettier-ignore
    if ((D.ranken || []).length)
      sag({ was: T('Grüne Wände'), satz: T('Ein Streifen Erde von {cm} cm und ein Gerüst reichen, dann wächst an der Wand ein ganzes Beet nach oben.', { cm: 40 }) }, { ranken: true }); // prettier-ignore
    if (D.abendbank)
      sag({ was: T('Bank in der Abendsonne'), satz: T('Terrasse und Sitzplatz liegen abends im Schatten, hier scheint die Sonne noch rund {n} Stunden.', { n: D.abendbank }) }, { bank: true }); // prettier-ignore
    const weg = D.L.rueckbau;
    if (weg) {
      const n = weg.wege,
        hof = weg.hof ? T('Rund {von} m² vom Garten sind heute gepflastert. {weg} m² davon kommen weg: Dort wächst etwas, und der Regen versickert. Das Aufnehmen und Abfahren steht nicht in den Kosten.', { von: weg.von, weg: weg.hof }) : '', // prettier-ignore
        satz =
          !weg.terrasse && !n
            ? ''
            : weg.terrasse
              ? n > 1
                ? 'Die Terrasse und {n} Wege von heute kommen weg.'
                : n
                  ? 'Die Terrasse und der Weg von heute kommen weg.'
                  : 'Die Terrasse von heute kommt weg.'
              : n > 1
                ? '{n} Wege von heute kommen weg.'
                : 'Der Weg von heute kommt weg.';
      sag({ was: T('Kommt weg'), satz: [satz && T(satz, { n }), hof, T('Guter Belag lässt sich wieder verwenden.')].filter(Boolean).join(' ') }, null); // prettier-ignore
    }
    for (const typ of Object.keys(DURCH)) {
      const Q = D.durch.filter(q => q.typ === typ);
      if (Q.length) sag({ was: T('Durchgang'), satz: T(DURCH[typ], { n: Math.max(...Q.map(q => q.b)) }) }, { durch: typ }); // prettier-ignore
    }
    for (const w of vorher(D)) sag(w, null);
    if (D.W.hund) sag({ was: T('Für den Hund'), satz: T('Rundum ein Zaun von 1,20 m, meist in der Hecke versteckt. Keine Eibe, kein Goldregen, kein Kirschlorbeer.') }, { zaun: true }); // prettier-ignore
    return { name: T(D.K.name), idee: T(D.K.idee), warum, von };
  }
  function* schrittweise(site, o = {}) {
    const L = ENTLAGE.lies(site, o.info || {}),
      A = liste(L, o.antworten).slice(0, o.anzahl || 7);
    for (const a of A) {
      const D = zeichne(L, a.K, o.antworten, o);
      if (D) yield Object.assign(D, { eignung: a.wert, eignungSatz: a.warum, eignungEigen: a.eigen });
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
