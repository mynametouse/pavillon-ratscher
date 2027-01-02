// ===================== planer: the law of the garden's own state in the adviser of the 3D garden (ORTSRECHT, pure) =====================
// The adviser (gbau/gb_regeln.js, gb_linie.js, gb_masse.js, the ideas, gplan/) was written for one garden in Thuringia; planer/naht_klima.py lets it ask here instead.
// The state is that of the packet (globalThis.GRUNDSTUECK), read at every question: the program beside the page (lazy/entwurf.js) sets it the same way. Abroad, and
// where it is not known, no hedge and no tree is judged, and a building near the boundary only gets the hint to ask. So it is in a colony of allotments, where the club's rules hold
// (gbau/gb_kleingarten.js). The numbers: recht.js
// Advice is [level, key, text, why] as in gb_regeln.js; the keys stay the other garden's, gb_zonen.js and gb_ideen.js know them.
//   ORTSRECHT.land() → 'HE' | ''      ORTSRECHT.wo() → 'in Hessen' | ''
//   ORTSRECHT.feld(points, packet) → is there a field, a meadow or a pasture within 4 m of one of them? null: nobody knows what lies next door
//   hedges      heckenrat({ name, h, mitte, tiefe, eng, P }) → advice | null   mitte: its middle line to the boundary (m), tiefe: how deep it is, eng: along a curve, P: points of it
//               heckenstufe(h, mitte, tiefe) → 'warn' | 'hint' | 'ok'          heckenplatz(h, tiefe) → how far off its middle has to stand so that nothing is said
//   buildings   bauabstand() → m      baurat({ name, d, f: facts, lang, dach }) → { rat: advice, anGrenze: m of building at the boundary } | null      baustufe(d, f)
//               grenzsumme(all of them, the longest) → advice | null      genehmigung([{ typ, name, f }]) → advice | null      pergola() → advice | null
//   plants      daten({ pflanzen, regeln, gilden }) → the same with the state's distances. Where the law goes by the height, a plant's category gets its distance behind it:
//               'baum-stark-cm833'
import { GBFORM } from '../../gbau/gb_form.js';
import { KLEINGARTEN } from '../../gbau/gb_kleingarten.js';
import { RECHT } from './recht.js';
import { T } from '../grund_text.js';
export const ORTSRECHT = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    ohnePunkt = t => t.replace(/\.\s*$/, ''),
    // a sentence of the law with its paragraph
    mitP = s => `${ohnePunkt(s.text)} (${s.paragraf}).`;
  const kolonie = () => KLEINGARTEN.gilt((globalThis.GRUNDSTUECK || {}).kleingarten);
  const land = () => {
    const l = ((globalThis.GRUNDSTUECK || {}).ort || {}).bundesland;
    return RECHT.LAENDER.includes(l) && !kolonie() ? l : '';
  };
  const wo = () => RECHT.wo(land()),
    // (the numbers of Italy's civil code stand in docs/planer/klima.md; who is asked there is the municipality)
    italien = () => ((globalThis.GRUNDSTUECK || {}).ort || {}).land === 'IT';

  // ---------------- hedges ----------------
  // is there a field beside these places (without them: anywhere beside the plot)? null: nobody knows what lies next door
  const NEBEN = 4; // (a path may run between)
  function feld(P, G = globalThis.GRUNDSTUECK || {}) {
    const F = G.umgebung && G.umgebung.flaechen;
    if (!Array.isArray(F)) return null;
    const Q = P && P.length ? P : G.grenze || [];
    return F.some(
      f => /^(acker|wiese|weide)$/.test(f.art) && Q.some(q => GBFORM.abstand(f.umriss, q[0], q[1]) > -NEBEN)
    );
  }
  function hecke(h, mitte, tiefe, P) {
    const r = RECHT.hecke(land(), h);
    if (!r || !r.m) return null;
    const d = Math.max(0, r2(r.seite ? mitte - tiefe / 2 : mitte));
    return { ...r, d, stufe: d < r.m - 1e-6 ? 'warn' : r.doppelt && d < 2 * r.m && feld(P) !== false ? 'hint' : 'ok' }; // prettier-ignore
  }
  const heckenstufe = (h, mitte, tiefe) => (hecke(h, mitte, tiefe) || { stufe: 'ok' }).stufe;
  function heckenplatz(h, tiefe) {
    const r = RECHT.hecke(land(), h) || { m: 0 };
    return Math.max(tiefe / 2, r.m * (r.doppelt && feld() !== false ? 2 : 1) + (r.seite ? tiefe / 2 : 0)) + 0.05;
  }
  function heckenrat({ name, h, mitte, tiefe, eng, P }) {
    const r = hecke(h, mitte, tiefe, P);
    if (!r || r.stufe === 'ok') return null;
    const w = { name, h: r2(h), d: r.d, m: r.m, wo: wo() },
      acker = r.doppelt && RECHT.fakten(land()).find(f => f.id === 'landwirtschaft'),
      warn = eng
        ? '{name}, {h} m hoch: an der engsten Stelle {d} m von der Grenze – {wo} sind es mindestens {m} m.'
        : r.seite
          ? '{name}, {h} m hoch: ihre Seite steht {d} m von der Grenze – {wo} sind es mindestens {m} m.'
          : '{name}, {h} m hoch: ihre Mitte steht {d} m von der Grenze – {wo} sind es mindestens {m} m.',
      // (without its own distance: the same sentence for every piece of a hedge, so it is said once)
      hint = '{name}: Der Abstand zur Grenze reicht ({wo} {m} m). Neben Acker oder Weide ist es das Doppelte.';
    return [
      r.stufe,
      'hecke-grenze',
      T(r.stufe === 'warn' ? warn : hint, w),
      [mitP(r), r.messung, acker && mitP(acker)].filter(Boolean).join(' '),
    ];
  }

  // ---------------- buildings ----------------
  const bauabstand = () => (RECHT.grenzbau(land()) || { min: 3 }).min;
  function weite(f) {
    const g = RECHT.grenzbau(land());
    return g && f.geschlossen ? r2(Math.max(g.min, g.faktor * f.wandMittel)) : bauabstand();
  }
  const hindernis = f =>
    RECHT.nichtAnGrenze(land(), { hoehe: f.wandMittel, raum: f.raum, feuer: !!f.feuer, aufenthalt: !!f.aufenthalt });
  const baustufe = (d, f) => (d >= weite(f) - 1e-6 ? 'ok' : land() && f.geschlossen && hindernis(f) ? 'warn' : 'hint');
  function baurat({ name, d, f, lang, dach }) {
    const m = weite(f);
    if (d >= m - 1e-6) return null;
    const g = RECHT.grenzbau(land()),
      w = { name, d: r2(d), m, wo: wo() },
      rat = (stufe, key, text, warum, anGrenze = 0) => ({ anGrenze, rat: [stufe, key, T(text, w), warum] }),
      nah = '{name}: {d} m von der Grenze.';
    if (kolonie()) return rat('hint', 'grenze-offen', '{name}: {d} m vom Rand deines Gartens.', T('Wie viel Abstand nötig ist, steht in der Gartenordnung des Vereins.')); // prettier-ignore
    if (italien())
      return rat('hint', 'grenze-offen', nah, T('In Italien müssen zwischen zwei Gebäuden mindestens 3 m liegen (Art. 873 Codice civile), und die Gemeinde kann mehr verlangen. Frag vorher dort, im „Ufficio Tecnico“, und am besten auch die Nachbarn.')); // prettier-ignore
    if (!g)
      return rat('hint', 'grenze-offen', nah, T('Wie nah ein Bau an die Grenze darf, regelt das Recht vor Ort. Frag vorher beim Bauamt und am besten auch die Nachbarn.')); // prettier-ignore
    if (!f.geschlossen)
      return rat('hint', 'grenze-offen', nah, dach
        ? T('Mit Dach zählt auch ein offener Bau meist als Gebäude.') + ' ' + mitP(g.grenze)
        : T('Offene Bauten ohne Dach wie Pergolen brauchen in der Regel keinen Abstand; Rücksicht auf die Nachbarn (Schatten, Einblick) lohnt trotzdem.')); // prettier-ignore
    const grund = hindernis(f);
    return grund
      ? rat('warn', 'grenze-3m', '{name}: nur {d} m von der Grenze – {m} m Abstand halten.', T('{grund} gilt {wo} der volle Abstand:', { grund, wo: wo() }) + ' ' + mitP(g.abstand)) // prettier-ignore
      : rat('hint', 'grenze-ok', '{name}: {d} m von der Grenze – als kleines Gebäude ohne Aufenthaltsraum {wo} dort zulässig.', mitP(g.grenze), lang); // prettier-ignore
  }
  function grenzsumme(summe, laengste) {
    const g = RECHT.grenzbau(land());
    if (!g) return null;
    const w = { s: r2(summe), l: g.laenge, g: g.gesamt, wo: wo() };
    if (summe > g.gesamt + 1e-6)
      return ['warn', 'grenze-9m', T('An der Grenze stehen zusammen {s} m Gebäude – {wo} sind auf dem ganzen Grundstück {g} m erlaubt.', w), mitP(g.grenze)]; // prettier-ignore
    if (summe > (g.laenge || Infinity) + 1e-6)
      return [laengste > g.laenge + 1e-6 ? 'warn' : 'hint', 'grenze-9m', T('An der Grenze stehen zusammen {s} m Gebäude – {wo} sind je Grenze {l} m erlaubt.', w), mitP(g.grenze)]; // prettier-ignore
    return null;
  }
  // does what is planned need a permit? B: the closed buildings
  function genehmigung(B) {
    if (kolonie()) return null; // (KLEINGARTEN.rat speaks for the whole plan)
    const n = B.length,
      w = { n, name: B[0].name, wo: wo() },
      aus = (stufe, text, ...warum) => [stufe, 'aussenbereich', T(text, w), warum.join(' ')];
    if (italien())
      return aus(
        'hint',
        n > 1
          ? 'Baugenehmigung: Frag vor dem Bauen bei der Gemeinde („Ufficio Tecnico“), ob die {n} geplanten Gebäude eine brauchen.'
          : '{name}: Frag vor dem Bauen bei der Gemeinde („Ufficio Tecnico“), ob es dafür eine Genehmigung braucht.',
        T('Was ohne Genehmigung geht, legen in Italien Staat, Region und Gemeinde fest. Dieser Hinweis ersetzt keine Rechtsberatung.') // prettier-ignore
      );
    if (!land())
      return aus(
        'hint',
        n > 1
          ? 'Baugenehmigung: Frag vor dem Bauen beim Bauamt, ob die {n} geplanten Gebäude eine brauchen.'
          : '{name}: Frag vor dem Bauen beim Bauamt, ob es dafür eine Genehmigung braucht.',
        T(
          'Kleine Gartenhäuser sind in vielen Ländern frei, größere meist nicht. Dieser Hinweis ersetzt keine Rechtsberatung.'
        )
      );
    const je = B.map(({ typ, name, f }) =>
        RECHT.frei(land(), RECHT.kind(typ) || 'schuppen', { name, raum: f.raum, flaeche: f.grund, feuer: !!f.feuer, aufenthalt: !!f.aufenthalt })), // prettier-ignore
      zu = je.filter(e => e.gruende.length),
      regeln = L => [...new Set(L.filter(e => e.regel).map(e => mitP(e.regel)))];
    if (!zu.length)
      return aus(
        'gut',
        n > 1
          ? 'Die {n} geplanten Gebäude sind klein genug: Im Ort brauchen sie {wo} keine Genehmigung.'
          : '{name}: In dieser Größe braucht es {wo} im Ort keine Genehmigung.',
        ...regeln(je),
        T(
          'Außerhalb des Orts (§ 35 Baugesetzbuch) gilt das meist nicht: Frag dort vorher beim Bauamt. Abstände und Bebauungsplan gelten überall.'
        )
      );
    w.k = zu.length;
    return aus(
      'hint',
      n === 1
        ? '{name}: Dafür braucht es {wo} voraussichtlich eine Genehmigung.'
        : zu.length === n
          ? 'Die {n} geplanten Gebäude brauchen {wo} voraussichtlich eine Genehmigung.'
          : zu.length === 1
            ? 'Eins der {n} geplanten Gebäude braucht {wo} voraussichtlich eine Genehmigung.'
            : '{k} der {n} geplanten Gebäude brauchen {wo} voraussichtlich eine Genehmigung.',
      ...zu.slice(0, 3).map(e => e.gruende[0].text),
      ...regeln(zu),
      T(
        'Vor dem Bauen beim Bauamt nachfragen, eine Bauvoranfrage klärt es verbindlich. Dieser Hinweis ersetzt keine Rechtsberatung.'
      )
    );
  }
  function pergola() {
    if (kolonie()) return null;
    const r = land() ? RECHT.frei(land(), 'pergola').regel : null,
      trotzdem = T('Abstände, Gewässerschutz und Naturschutz gelten trotzdem.');
    if (r) return ['gut', 'pergola', T('Pergolen ohne Dach und Terrassen brauchen {wo} meist keine Genehmigung.', { wo: wo() }), mitP(r) + ' ' + trotzdem]; // prettier-ignore
    return [
      'gut',
      'pergola',
      T('Pergolen ohne Dach und Terrassen brauchen meist keine Genehmigung.'),
      (land()
        ? T('So sieht es die Musterbauordnung vor (§ 61 Abs. 1 Nr. 15), dein Bundesland kann abweichen.')
        : T('Das regelt das Recht vor Ort.')) +
        ' ' +
        trotzdem,
    ];
  }

  // ---------------- plants ----------------
  function daten(roh) {
    const alt = roh.regeln,
      R = RECHT.regeln(land()),
      // advice for any garden stays, the law of the other garden's state and what is true of its place only go
      rat = alt.fakten.filter(f => !/^thuernrg/.test(f.quelle) && !['klima-region', 'ziegen-verbiss'].includes(f.id)),
      fakten = R ? R.fakten : [],
      wasser = fakten.find(f => f.id === 'grenzabstand-ausnahmen' && /Gewässer|Ufer/.test(f.text)),
      leer = { text: kolonie() ? T('Grenzabstände regelt die Gartenordnung des Vereins') : T('Grenzabstände regelt das Recht vor Ort'), abstand_m: 0, paragraf: '–' }, // prettier-ignore
      G = new Map(
        R
          ? R.grenzabstand.map(g => [g.id, { ...g, text: ohnePunkt(g.text) }])
          : alt.grenzabstand.map(g => [g.id, { ...g, ...leer }])
      ),
      arten = roh.pflanzen.arten.map(p => {
        const g = G.get(p.nachbarrecht);
        if (!g || !(g.stufen || g.anteil || g.mehr)) return p;
        const m = RECHT.abstand(land(), g.id, { hoehe: p.hoehe_m[1] }).m;
        if (m === g.abstand_m) return p;
        const id = `${g.id}-cm${Math.round(m * 100)}`;
        if (!G.has(id)) G.set(id, { ...g, id, abstand_m: m });
        return { ...p, nachbarrecht: id };
      });
    return {
      ...roh,
      pflanzen: { ...roh.pflanzen, arten },
      regeln: {
        ...alt,
        ...(R
          ? { stand: R.stand, messung: R.messung }
          : { messung: T('Gemessen wird meist von der Mitte des Stammes.') }),
        quellen: { ...alt.quellen, ...(R ? R.quellen : {}) },
        grenzabstand: [...G.values()],
        fakten: [...fakten, ...(wasser ? [{ ...wasser, id: 'grenzabstand-gewaesser' }] : []), ...rat],
      },
    };
  }
  return { land, wo, feld, heckenrat, heckenstufe, heckenplatz, bauabstand, baurat, baustufe, grenzsumme, genehmigung, pergola, daten }; // prettier-ignore
})();
