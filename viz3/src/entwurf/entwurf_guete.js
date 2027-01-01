// ===================== entwurf 7: how good is a design? (ENTGUETE, pure) =====================
// The checklist of the skill (.claude/skills/gartenentwurf/referenz/pruefung.md) as numbers, so that a design can be compared with another one, and a change with what was there before.
//   ENTGUETE.miss(D)   → { punkte 0 … 100, teile: [{ id, name, wert 0 … 1, gewicht, satz }], maengel: [satz], zahlen: { … } }
//     D: a design, planted or not (ENTPLAN.entwirf, ENTPFLANZ.pflanze)
//   ENTGUETE.proWoche(jahr)     hours of care a year → a week in the season (April to October), in half hours: the one number every card, sentence and table says
//   ENTGUETE.pflege(h, wie)     … in words: '1,5 h Pflege' (a card), 'woche' '1,5 h Pflege je Woche', 'satz' 'Rund 1,5 Stunden Pflege je Woche.', 'zahl' 'Geschätzt 1,5 Stunden in der Woche …'
import { GBFORM } from '../gbau/gb_form.js';
import { ENTBEREICH } from './entwurf_bereiche.js';
import { GPJDAT } from '../gplan/gp_jahre_daten.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTGUETE = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    pz = v => Math.round(v * 100),
    glocke = (x, a, b, w) => (x < a ? Math.exp(-(((a - x) / w) ** 2)) : x > b ? Math.exp(-(((x - b) / w) ** 2)) : 1);
  // hours of work a square metre asks for in a year: the rates of „Jahre“ and „Pflege“ (gplan/gp_jahre_daten.js, with their sources), so that a card and the care window tell one story
  const FL = GPJDAT.FLAECHEN,
    GR = GPJDAT.GROSS,
    je = id => (FL[id].min[0] + FL[id].min[1]) / 120,
    // (lawns and meadows: beyond the first few square metres the mower is out anyway)
    maehen = (id, m2) => Math.min(m2, GR.m2) * je(id) + Math.max(0, m2 - GR.m2) * (GR[id] / 60) || 0,
    // (vegetables are watered twice a week from May to September, half a minute a square metre)
    STUNDEN = { beet: je('stauden'), gehoelz: je('wildhecke') * 0.6, kueche: je('gemuese') + 0.35, wasser: je('teich'), weg: je('kies'), terrasse: je('kies'), platz: je('kies'), spiel: je('kies'), hof: je('kies'), stell: je('kies') }, // prettier-ignore
    // (a field in rows is hoed, not weeded by hand)
    ACKER = je('gemuese') * 0.5,
    // what closes the ground weeds itself half
    DICHT = /^(graeser|praerie|schatten)$/,
    // … and under the shrubs, planted in large groups, it is as good as closed from its third summer on (pflege/pf_werte.js DICHT)
    DECKE = { teppich: 0.4, polster: 0.4, kiesbeet: 0.5 };
  // what to say when a wish finds no place
  const FEHLT = {
    obst: 'Obst braucht Sonne: Für einen Baum oder Beeren ist hier kein Platz, der genug davon hat.',
    gemuese: 'Für ein Gemüsebeet fehlt hier ein Platz mit genug Sonne.',
    spiel: 'Für einen Spielplatz in Sichtweite der Terrasse ist es hier zu eng.',
    wasser: 'Für einen Teich fehlt hier ein sonniger Platz mit Abstand zu Haus und Bäumen.',
    haus: 'Für ein Gartenhaus mit Abstand zur Grenze ist es hier zu eng.',
    feuer: 'Für offenes Feuer fehlt hier der Abstand zu Haus, Bäumen und Nachbarn.',
  };
  const WUNSCH = { gemuese: 'Gemüse', obst: 'Obst', spiel: 'Spielplatz', wasser: 'Wasser', haus: 'Gartenhaus', feuer: 'Feuerplatz' }, // prettier-ignore
    HAUS = { pavillon: 'Laube', sauna: 'Sauna', gewaechs: 'Gewächshaus', werkstatt: 'Werkstatt' };
  // V65: one garden was said to ask for 2 hours (its card, measured once: gg/gg_ort.js ETWA), for 1.5 (drawn on the ground as it is) and for one (the list of numbers, rounded to whole hours)
  const WOCHEN = 30,
    proWoche = jahr => {
      const h = jahr / WOCHEN;
      return h < 9.75 ? Math.max(0.5, Math.round(h * 2) / 2) : Math.round(h);
    };
  function pflege(h, wie) {
    const T = ENTWORTE.T;
    if (!wie) return T('{h} h Pflege', { h });
    if (wie === 'woche') return T('{h} h Pflege je Woche', { h });
    const satz = wie === 'satz';
    if (h === 0.5) return T(satz ? 'Rund eine halbe Stunde Pflege je Woche.' : 'Geschätzt eine halbe Stunde in der Woche von April bis Oktober.'); // prettier-ignore
    if (h === 1) return T(satz ? 'Rund eine Stunde Pflege je Woche.' : 'Geschätzt eine Stunde in der Woche von April bis Oktober.'); // prettier-ignore
    return T(satz ? 'Rund {h} Stunden Pflege je Woche.' : 'Geschätzt {h} Stunden in der Woche von April bis Oktober.', { h }); // prettier-ignore
  }
  function miss(D) {
    const { L, art, flaechen, raum, W } = D,
      R = L.R,
      q2 = R.q * R.q,
      S0 = [], // the parts
      M = [],
      T = ENTWORTE.T,
      teil = (id, name, gewicht, wert, satz, werte) => S0.push({ id, name, gewicht, wert: clamp(wert, 0, 1), satz: T(satz, werte) }), // prettier-ignore
      m2 = {},
      nah = {}, // … at the house alone, where a large plot has parts (entwurf_bereiche.js)
      A = D.ausbau,
      land = {}, // … and in those parts
      maske = f => {
        const m = new Uint8Array(R.n);
        for (let k = 0; k < R.n; k++) m[k] = f(k) ? 1 : 0;
        return m;
      };
    let innen = 0,
      ohne = 0,
      garten = 0;
    for (let k = 0; k < R.n; k++) {
      if (!L.innen[k] || L.bau[k] || L.wasser[k]) continue;
      innen++;
      if (D.garten[k]) garten++;
      const a = art[k] ? flaechen[art[k] - 1].art : D.rest[k] ? 'rest' : '';
      if (!a) ohne++;
      else {
        m2[a] = (m2[a] || 0) + q2;
        const wo = D.bereiche && D.bereiche.land[k] ? land : nah;
        wo[a] = (wo[a] || 0) + q2;
      }
    }
    garten *= q2;
    innen *= q2;
    // 1 the whole plot is used, nothing left lying
    teil('ganz', 'Das ganze Grundstück', 14, 1 - (ohne * q2) / innen / 0.03, '{p} Prozent der Fläche haben eine Aufgabe.', { p: pz(1 - (ohne * q2) / innen) }); // prettier-ignore
    if ((ohne * q2) / innen > 0.02) M.push(T('Es bleibt Fläche ohne Aufgabe liegen.'));
    const laeufe = flaechen.filter(f => f.art === 'weg' && f.linie),
      nurVorn = !!D.nurVorn;
    if (nurVorn) vorDerTuer();
    // … or only the few metres before a front door: nobody sits in the middle of it, one crosses it every day (entwurf_vorn.js)
    function vorDerTuer() {
      const w = laeufe.find(f => f.zuhaus),
        te = D.terrasse,
        luft = w ? weit(w.linie[0], w.linie[w.linie.length - 1]) : 0,
        lang = w ? laenge(w.linie) : 0,
        stell = flaechen.filter(f => f.art === 'stell').length,
        baum = (D.baeume || []).some(b => !b.alt),
        spalier = ((D.klein || {}).sachen || []).some(q => /^(spalierbirne|al-rankgitter)$/.test(q.ding));
      teil('wege', 'Der Weg zur Tür', 22, w ? 0.6 * clamp((w.b - 0.8) / 0.4, 0, 1) + 0.4 * clamp(2.4 - lang / (luft || 1), 0, 1) : te.m2 > 1 && L.typ.tief < 2.6 ? 1 : 0, w ? 'Vom Tor bis vor die Tür, {b} m breit und ohne Umweg.' : 'Vom Tor steht man gleich vor der Tür.', { b: w ? Math.round(w.b * 10) / 10 : 0 }); // prettier-ignore
      teil('terrasse', 'Platz vor der Tür', 10, clamp(te.m2 / 2.2, 0, 1), '{m2} m² zum Ankommen und Taschen abstellen.', { m2: Math.round(te.m2) }); // prettier-ignore
      teil('stell', 'Tonnen und Räder', 11, stell > 1 ? 1 : stell ? 0.8 : 0.35, stell > 1 ? 'Tonnen und Räder haben ihren Platz am Tor.' : stell ? 'Die Tonnen haben ihren Platz am Tor.' : 'Für Tonnen und Räder ist hier kein eigener Platz.'); // prettier-ignore
      teil('baum', 'Ein kleiner Baum', 9, baum ? 1 : spalier ? 0.8 : 0.4, baum ? 'Er zeigt schon von der Straße, wo der Eingang ist.' : spalier ? 'Für eine Krone ist es zu eng, darum wächst es an der Wand nach oben.' : 'Für einen Baum ist es hier zu eng.'); // prettier-ignore
    }
    // 2 an open middle in a clear form
    // (a court has a paved middle, a dry garden one of gravel)
    const offen = (nah.rasen || 0) + (raum.mitte && /^(wiese|platz)$/.test(raum.mitte.art) ? raum.mitte.m2 : 0),
      anteil = offen / garten,
      // (one looks out over a pond as over a lawn: where a garden is about water, or has had its pond all along, it is the other half of the middle)
      see = (raum.wasser || {}).weiher || (raum.wasser || {}).see ? raum.wasser.m2 : 0,
      // (bands of plants across a slope belong to the meadow they lie in: one looks out over them)
      mitM = raum.mitte ? new Set([raum.mitte.nr, ...flaechen.filter(f => (f.band || f.gasse) && f.in === raum.mitte.nr).map(f => f.nr)]) : null, // prettier-ignore
      mM = raum.mitte ? [...mitM].reduce((s, n) => s + flaechen[n - 1].m2, 0) : 0,
      dM = raum.mitte ? R.weite(maske(k => !mitM.has(art[k]))) : null,
      rM = dM ? dM.reduce((a, b) => Math.max(a, b), 0) : 0,
      klar = raum.mitte ? clamp((Math.PI * rM * rM) / mM / 0.55, 0, 1) : 0,
      klein = garten < 110,
      // (a small garden drawn like a flat: what its theme is about lies in the middle, water, vegetables or a place under a tree; entwurf_klein.js)
      kern = D.gezeichnet ? Object.entries(raum).filter(([k, f]) => f && f.m2 && /^(mitte|kueche|wasser|mulde|parterre|spiel|beet|baumplatz|ziel)/.test(k)).map(([, f]) => f).sort((a, b) => b.m2 - a.m2)[0] : null; // prettier-ignore
    if (kern && !nurVorn) teil('mitte', 'Mittelpunkt', 13, 0.5 + 0.5 * clamp(kern.m2 / garten / 0.1, 0, 1), '„{name}“ ist der Mittelpunkt, {m2} m² groß.', { name: T(kern.name), m2: Math.round(kern.m2) }); // prettier-ignore
    else if (!nurVorn) teil('mitte', 'Offene Mitte', 13, raum.mitte ? 0.55 * glocke(anteil + see / garten, klein ? 0.12 : 0.17, 0.5, 0.12) + 0.45 * klar : klein ? 0.6 : 0.1, raum.mitte ? 'Eine offene Fläche von {m2} m², {p} Prozent des Gartens.' : 'Keine offene Mitte, nur Wege und Beete.', { m2: raum.mitte ? Math.round(raum.mitte.m2) : 0, p: pz(anteil) }); // prettier-ignore
    if (!raum.mitte && !klein && !nurVorn && !kern) M.push(T('Eine offene Mitte fehlt.'));
    // 3 mass and void: planting between a quarter and a half
    let rest = 0;
    for (let k = 0; k < R.n; k++) if (D.rest[k] && D.garten[k]) rest++;
    const gruen = ((rest * q2) + (nah.beet || 0)) / garten; // prettier-ignore
    teil('masse', 'Pflanzung und Freiraum', 10, nurVorn ? glocke(gruen, 0.36, 0.8, 0.14) : W.schreber ? glocke(gruen, 0.34, 0.74, 0.14) : glocke(gruen, 0.22, W.pflege > 2 || D.gezeichnet ? 0.5 : 0.44, 0.14), '{p} Prozent sind bepflanzt, der Rest ist zum Gehen, Sitzen und Schauen.', { p: pz(gruen) }); // prettier-ignore
    // (thirty square metres are an hour a week, however large their share)
    // (and in an allotment beds are what one came for)
    if (gruen > (nurVorn || W.schreber ? 0.85 : 0.62) && !(D.gezeichnet && gruen * garten < 32))
      M.push(T('{p} Prozent Bepflanzung sind viel Arbeit.', { p: pz(gruen) }));
    // 4 the terrace is big enough, 5 a second place in the evening sun
    const te = D.terrasse,
      tief = Math.min(D.tb.v1 - D.tb.v0, D.tb.u1 - D.tb.u0);
    if (!nurVorn) teil('terrasse', 'Terrasse', 8, 0.6 * clamp(te.m2 / Math.min(18, garten * 0.2), 0, 1) + 0.4 * clamp((tief - 2) / 1.2, 0, 1), L.haus ? '{m2} m² an der Tür.' : '{m2} m² am sonnigsten Platz.', { m2: Math.round(te.m2) }); // prettier-ignore
    if (tief < 2.4 && !nurVorn) M.push(T('Die Terrasse ist zu schmal, um hinter einem Stuhl vorbeizugehen.'));
    const z = raum.ziel || raum.haeuschen || raum.feuer || raum.hofbaum || raum.baumplatz,
      abend = z ? feldM(L.abend, z.m) : 0,
      fern = z ? feldM(D.dT, z.m) / D.tief : 0,
      // (the pond that is there already is worth going to)
      amUfer = z && z.P && (raum.wasser || {}).see && z.P.some(p => GBFORM.abstand(raum.wasser.P, p[0], p[1]) > -1) ? 0.15 : 0; // prettier-ignore
    function feldM(F, m) {
      const k = R.zelle(m[0], m[1]);
      return k < 0 ? 0 : F[k];
    }
    if (!nurVorn) teil('ziel', 'Ein Ziel im Garten', 11, z ? (z.bank ? 0.8 : 1) * Math.min(1, 0.35 + 0.35 * clamp(abend / 2.2, 0, 1) + 0.3 * clamp(fern / 0.6, 0, 1) + amUfer) : klein ? 0.2 : 0, z ? 'Ein zweiter Platz, {m} m von der Terrasse, abends mit {h} Stunden Sonne.' : 'Kein Platz, zu dem man geht.', { m: z ? Math.round(feldM(D.dT, z.m)) : 0, h: Math.round(abend * 10) / 10 }); // prettier-ignore
    if (!z && !klein && !nurVorn) M.push(T('Es gibt keinen zweiten Sitzplatz.'));
    // 6 every room can be reached, and the ways are not longer than they need to be
    const begehbar = maske(k => {
        if (!L.innen[k] || L.bau[k]) return false;
        const a = art[k] && flaechen[art[k] - 1].art;
        return a && a !== 'wasser' && a !== 'beet';
      }),
      // (a hand's breadth between a way and a place is a step, no gap)
      bis = R.weite(begehbar),
      C = R.teile(maske(k => L.innen[k] && !L.bau[k] && !L.wasser[k] && bis[k] < 0.32)),
      bei = m => {
        let b = -1,
          d = 1.4;
        for (let u = -1.4; u <= 1.4; u += R.q) for (let v = -1.4; v <= 1.4; v += R.q) {
          const k = R.zelle(m[0] + u, m[1] + v),
            e = Math.hypot(u, v);
          if (k >= 0 && C.nr[k] >= 0 && e < d) {
            d = e;
            b = C.nr[k];
          }
        } // prettier-ignore
        return b;
      },
      von = bei([(D.tb.u0 + D.tb.u1) / 2, (D.tb.v0 + D.tb.v1) / 2]),
      orte = Object.values(raum).filter(
        f => f && f.m && !['beet', 'wasser'].includes(f.art) && f.id !== 'vornMitte' && f.id !== 'stell'
      ),
      zu = orte.filter(f => bei(f.m) !== von),
      wegM2 = nah.weg || 0;
    if (!nurVorn) teil('wege', 'Wege', 11, 0.7 * (orte.length ? 1 - zu.length / orte.length : 1) + 0.3 * glocke(wegM2 / garten, 0.02, 0.13, 0.06), zu.length ? 'Ohne Weg: {namen}.' : 'Alles ist trockenen Fußes zu erreichen.', { namen: [...new Set(zu.map(f => T(f.name)))].join(', ') }); // prettier-ignore
    for (const f of zu)
      if (f.m2 > 8 && !/^fuell/.test(f.id)) M.push(T('Zum Platz „{name}“ führt kein Weg.', { name: T(f.name) }));
    // 7 sun where sun is needed
    const S = [];
    const kueche = raum.kueche || (D.statt && D.statt.kueche);
    if (kueche) S.push(clamp((feldM(L.sonne, kueche.m) - 3.5) / 4, 0, 1));
    if (raum.ziel) S.push(clamp(abend / 1.8, 0, 1));
    if (raum.hof) S.push(1 - 0.5 * clamp((feldM(L.sonne, raum.hof.m) - 6) / 6, 0, 1));
    if (!nurVorn) teil('sonne', 'Sonne am richtigen Platz', 9, S.length ? S.reduce((a, b) => a + b, 0) / S.length : 0.7, kueche ? 'Gemüse mit {h} Stunden Sonne im Mai.' : 'Nichts steht dort, wo es Sonne bräuchte und keine hat.', { h: kueche ? Math.round(feldM(L.sonne, kueche.m)) : 0 }); // prettier-ignore
    if (kueche && feldM(L.sonne, kueche.m) < 5) M.push(T('Der Küchengarten hat zu wenig Sonne.'));
    // 8 calm: few big pieces, not many small ones
    const stuecke = flaechen.filter(
        f =>
          ['rasen', 'wiese', 'obst', 'hain'].includes(f.art) && f.id !== 'vornMitte' && !f.frei && !f.ufer && !f.zone && D.garten[mitteK(f)] // prettier-ignore
      ),
      kleine = stuecke.filter(f => f.m2 < Math.max(9, garten * 0.018) && f.id !== 'mitte').length,
      soll = 2 + garten / 260;
    function mitteK(f) {
      const p = f.m || (f.P ? R.lok(...GBFORM.mitte(f.P)) : [0, 0]),
        k = R.zelle(p[0], p[1]);
      return k < 0 ? 0 : k;
    }
    if (!nurVorn) teil('ruhe', 'Ruhiges Bild', 9, glocke(stuecke.length, 0, soll + 1, 2.5) - 0.12 * kleine, !stuecke.length ? 'Keine offene Fläche.' : stuecke.length === 1 ? 'Eine offene Fläche, nicht zerstückelt.' : kleine ? '{n} offene Flächen, davon {k} kleine.' : '{n} offene Flächen, keine davon klein.', { n: stuecke.length, k: kleine }); // prettier-ignore
    // 9 the frame: planting or hedge along the border of the garden
    let rand = 0,
      randG = 0;
    for (let k = 0; k < R.n; k++)
      if (L.innen[k] && L.dG[k] <= R.q * 1.1 && !L.bau[k] && D.garten[k]) {
        rand++;
        if (D.rest[k] || (art[k] && ['wiese', 'obst', 'hain', 'beet'].includes(flaechen[art[k] - 1].art))) randG++;
      }
    if (!nurVorn)
      teil('rahmen', 'Grüner Rahmen', 7, rand ? randG / rand / 0.85 : 1, '{p} Prozent der Grenze sind eingewachsen.', {
        p: pz(rand ? randG / rand : 1),
      });
    // 10 rain can sink in
    // (the ready-made corners of the parts are green rounds with a small firm place in them, the paths there are mown)
    const weich = A ? flaechen.reduce((s, f) => s + (f.zone && f.ecke && f.art === 'platz' ? 0.7 * f.m2 : f.zone && f.belag === 'gras' ? f.m2 : 0), 0) : 0, // prettier-ignore
      // (gravel on gravel lets most of it through: a middle of gravel counts half)
      kies = raum.mitte && raum.mitte.art === 'platz' && raum.mitte.belag === 'kies' ? raum.mitte.m2 / 2 : 0,
      hart = (['terrasse', 'platz', 'weg', 'bestand', 'hof', 'stell'].reduce((s, a) => s + (m2[a] || 0), 0) - weich - kies) / innen; // prettier-ignore
    teil('regen', 'Regen kann versickern', 4, glocke(hart, 0, nurVorn ? 0.5 : 0.27, nurVorn ? 0.16 : 0.1), '{p} Prozent sind befestigt.', { p: pz(hart) }); // prettier-ignore
    // 11 the wish list
    const will = [['gemuese', 'kueche'], ['spiel', 'spiel'], ['wasser', 'wasser'], ['haus', 'haeuschen'], ['feuer', 'feuer']].filter(([w]) => W.fest && W.fest[w]), // prettier-ignore
      fehlt = will.filter(([w, r]) => !raum[r] && !(D.statt && D.statt[r]) && !(w === 'wasser' && (L.site.reserve || []).length) && !(w === 'feuer' && raum.ziel && raum.ziel.feuerschale)); // prettier-ignore
    // (the parts somebody asked for: there with what they are there for, or not)
    for (const [id, w] of Object.entries(W.bereiche || {})) {
      if (!w || (W.fest && W.fest[{ nutz: 'gemuese', obst: 'obst', spiel: 'spiel', teich: 'wasser', fest: 'feuer' }[id]])) continue; // prettier-ignore
      will.push(['b-' + id]);
      if (!A || !A.zonen.some(z => z.art === id)) fehlt.push(will[will.length - 1]);
    }
    // (fruit has no room of its own: it stands where a tree or a berry hedge does)
    if (W.fest && W.fest.obst) {
      will.push(['obst']);
      if (!raum.obst && !(A && A.zonen.some(z => z.art === 'obst')) && !(D.baeume || []).some(b => b.wozu === 'obst') && !(D.hecken || []).some(h => h.art === 'beeren')) fehlt.push(['obst']); // prettier-ignore
    }
    const wort = w => (w === 'haus' && HAUS[W.haus]) || WUNSCH[w] || (ENTBEREICH.finde(w.slice(2)) || {}).name || w,
      satz = w =>
        (w === 'haus' &&
          W.schreber &&
          L.haus &&
          W.haus !== 'gewaechs' &&
          'In einer Kleingartenanlage steht eine Laube, höchstens 24 m² groß mit ihrem überdachten Sitzplatz (§ 3 Bundeskleingartengesetz). Ein zweites Haus ist dort nicht erlaubt.') ||
        (w === 'feuer' &&
          W.schreber &&
          'Für einen Feuerplatz von drei mal drei Metern ist hier kein Platz mehr frei.') ||
        (w === 'haus' &&
          W.haus === 'gewaechs' &&
          'Für ein Gewächshaus fehlt hier ein sonniger Platz von zwei mal drei Metern.') ||
        FEHLT[w] ||
        'Für den Bereich „{name}“ ist hier kein Platz mehr. Mach einen anderen kleiner oder lass einen weg.';
    const namen = L0 => {
        const N = L0.map(([w]) => T(wort(w)));
        return N.length > 1 ? T('{a} und {b}', { a: N.slice(0, -1).join(', '), b: N[N.length - 1] }) : N[0] || '';
      },
      da = will.filter(w => !fehlt.includes(w)),
      wuensche = [da.length && T('Mit {namen}, wie gewünscht.', { namen: namen(da) }), fehlt.length && T('Kein Platz für: {namen}.', { namen: namen(fehlt) })].filter(Boolean).join(' '); // prettier-ignore
    if (will.length) {
      teil('wunsch', 'Deine Wünsche', 14, 1 - fehlt.length / will.length, fehlt.length ? 'Nicht untergebracht: {namen}.' : 'Alles dabei, was du dir gewünscht hast.', { namen: fehlt.map(([w]) => T(wort(w))).join(', ') }); // prettier-ignore
      // (why it is missing, and what goes instead: a bowl may stand on the lawn for an evening where a fixed place is too much)
      const schale = dM && dM.some((d, k) => d > 1.2 && L.dH[k] > 5 && L.dG[k] > 3 && !L.krone[k]);
      for (const [w] of fehlt) M.push(T(w === 'feuer' && schale ? 'Für einen festen Feuerplatz ist es hier zu eng. Eine Feuerschale kann für einen Abend auf dem Rasen stehen, fünf Meter vom Haus und nicht unter Bäumen.' : satz(w), { name: T(wort(w)) })); // prettier-ignore
    }
    // (small children and open water do not go together: said, not silently left out)
    if (W.ohneWasser && !(raum.wasser || {}).zaun) M.push(T('Mit kleinen Kindern ist hier kein offenes Wasser dabei. Ein Quellstein ohne Becken geht auch mit ihnen.')); // prettier-ignore
    // the hours of a year
    // (on a large plot the rooms at the house and the parts beyond are counted apart: out there a kitchen garden is mostly the way between its beds)
    let h = maehen('rasen', m2.rasen || 0) + maehen('wiese', (m2.wiese || 0) + (m2.obst || 0) + (m2.hain || 0));
    for (const [a, v] of Object.entries(A ? nah : m2))
      if (!/^(rest|bestand|rasen|wiese|obst|hain|beet)$/.test(a)) h += v * (STUNDEN[a] || 0);
    h += (nah.beet || 0) * STUNDEN.beet;
    if (A) {
      for (const [a, v] of Object.entries(land))
        if (!/^(rest|bestand|rasen|wiese|obst|hain|beet)$/.test(a)) h += v * STUNDEN[a === 'kueche' ? 'weg' : a] || 0;
      // (a tree out there: looked after every few years)
      h += (D.baeume || A.baeume).filter(b => b.zone && b.wozu !== 'obst').length * 0.25;
    }
    if (D.beete && D.beete.length) {
      // (a bed that is an area of the design has been counted with them)
      for (const b of D.beete) if (!b.flaeche) h += b.m2 * (b.acker ? ACKER : b.pflanzung === 'gemuese' ? STUNDEN.kueche : STUNDEN[b.art] * (DICHT.test(b.pflanzung) && b.art === 'beet' ? 0.55 : 1)); // prettier-ignore
      for (const g of D.grund || []) h += g.m2 * STUNDEN.beet * (DECKE[g.art] || 0);
      for (const c of D.hecken || []) h += laenge(c.dicht || c.L) * (c.b || 0.8) * je(c.art === 'schnitt' || c.art === 'buchs' ? 'hecke' : 'wildhecke'); // prettier-ignore
      // (a fruit tree: pruned once a year)
      h += (D.baeume || []).filter(b => b.wozu === 'obst').length * 0.7;
    } else h += (m2.rest || 0) * 0.1;
    // … and on a large plot: every part has what it is there for, and one can go round
    if (A) {
      const Z = A.zonen,
        n = Z.filter(z => z.raeume.length).length,
        m =
          Math.round(flaechen.filter(f => f.art === 'weg' && f.zone).reduce((s, f) => s + laenge(f.linie), 0) / 5) * 5;
      teil('bereiche', 'Das weite Land', 14, 0.75 * (n / (Z.length || 1)) + 0.25 * (flaechen.some(f => f.ring) ? 1 : 0.4), '{n} Bereiche, jeder mit einem Ziel, dazwischen {m} m Wege.', { n: Z.length, m }); // prettier-ignore
    }
    // 12 no more work than somebody has time for: hours a week in the season (April to October, thirty weeks), as he said it – a large garden does not make more time
    const woche = h / WOCHEN,
      // (whoever has a large plot knows that it asks for more: an hour in the week for every thousand square metres)
      zeit = [1.2, 3.2, 9][clamp(W.pflege || 2, 1, 3) - 1] + (A ? D.bereiche.m2 / 1000 : 0);
    S0.push({ id: 'arbeit', name: 'Arbeit', gewicht: 8, wert: clamp(glocke(woche, 0, zeit, zeit * 0.6), 0, 1), satz: pflege(proWoche(h), 'zahl') }); // prettier-ignore
    const G = S0.reduce((s, t) => s + t.gewicht, 0),
      punkte = Math.round((100 * S0.reduce((s, t) => s + t.gewicht * t.wert, 0)) / G) - Math.min(12, M.length * 3);
    return {
      punkte: clamp(punkte, 0, 100),
      teile: S0,
      wuensche, // what somebody asked for: what of it is there, what found no room
      maengel: M,
      zahlen: { garten: Math.round(garten), offen: Math.round(offen), gruen: Math.round(gruen * garten), befestigt: Math.round(hart * innen), stundenJahr: Math.round(h / 5) * 5, stundenWoche: proWoche(h), m2, ...(A ? { land: Math.round(D.bereiche.m2) } : {}) }, // prettier-ignore
    };
  }
  const laenge = L => L.slice(1).reduce((s, p, i) => s + weit(p, L[i]), 0);
  return { miss, proWoche, pflege, STUNDEN };
})();
