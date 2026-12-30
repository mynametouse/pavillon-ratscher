// ===================== the garden on paper – why it is as it is, in which order it comes into being, what it asks for through the year (GGPAPIERBAU, pure) =====================
// An office for gardens hands over more than a plan and a list: the idea in words, a timetable for the site and a calendar of the work afterwards. The order is the trade's own: what is dug and
// what is heavy first, what grows after it, lawn and meadow last – whoever sows first drives over it with the barrow. D is what GGPAPIER.lies() reads out of the garden (gg/gg_papier.js), Z its
// kinds with their numbers (GGPAPIERREIN.sorten).
//   GGPAPIERBAU.schritt(d)         which step a thing belongs to: 'erde' | 'technik' | 'fest' | 'bau' | 'teich' | 'gehoelz' | 'stauden' | 'saat' | 'fertig'
//   GGPAPIERBAU.plan(D, Z, o)      → { L: [{ id, name, text, nrs, dazu, kauf, std, eur, von, bis }], monate: how many the drawing shows, start: { jahr, monat }, ende, satz, vorher: [[heading, sentence]] }
//                                    von, bis: months from the start on; o: { leute, tage: working days a month, je: hours a day }
//   GGPAPIERBAU.balken(P, q)       the bar of a step in the timetable → svg     .kopf(P) the months above it
//   GGPAPIERBAU.pflege(D, Z)       → [{ was, wie, m: [[from, to] …] months }] the work of a year, as it comes
// The hours are those of the project list (GBPROJ.arbeit: rules of thumb for people who do not do this every day), the months those for Germany; both are called estimates where they stand.
export const GGPAPIERBAU = (() => {
  const { min, max, round, ceil } = Math,
    MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], // prettier-ignore
    BUCH = 'JFMAMJJASOND',
    BB = 58, // the timetable's width and height in millimetres
    BH = 4.4;
  const f = v => (round(v * 100) / 100).toString();
  // ---------------- the steps ----------------
  // m: the months it can be done in; nach: what has to be finished before
  const SCHRITTE = [
    { id: 'erde', name: 'Boden formen', m: [[3, 11]], nach: [], text: 'Den guten Oberboden zuerst abschieben und getrennt lagern, er kommt am Ende auf die Beete. Nicht auf nassem Boden fahren.' }, // prettier-ignore
    { id: 'technik', name: 'Strom und Wasser', m: [[3, 11]], nach: ['erde'], text: 'Kabel und Rohre liegen, bevor ein Weg darüberkommt. Den Anschluss macht eine Elektrofachkraft.' }, // prettier-ignore
    { id: 'fest', name: 'Wege, Plätze und Mauern', m: [[3, 11]], nach: ['erde', 'technik'], text: 'Schotter in Lagen von 10 bis 15 cm einbauen und jede verdichten. Zwei Zentimeter Gefälle je Meter, vom Haus weg.' }, // prettier-ignore
    { id: 'teich', name: 'Teich', m: [[4, 9]], nach: ['erde'], text: 'In Stufen graben, außen flach, in der Mitte tief. Erst das Vlies, dann die Folie, dann Wasser einlassen und zuletzt den Rand abschneiden.' }, // prettier-ignore
    { id: 'bau', name: 'Bauten, Zäune, Hochbeete', m: [[3, 11]], nach: ['fest'], text: 'Erst das Fundament, dann der Rahmen, dann das Dach.' }, // prettier-ignore
    { id: 'gehoelz', name: 'Bäume, Sträucher und Hecken', m: [[10, 3]], nach: ['fest', 'bau'], text: 'Ohne Topf gekauft sind sie am billigsten, das geht nur von Oktober bis März. Loch doppelt so breit wie der Ballen, gut angießen.' }, // prettier-ignore
    { id: 'stauden', name: 'Stauden, Kräuter und Gemüse', m: [[3, 5], [9, 10]], nach: ['fest', 'bau'], text: 'Boden lockern, Wurzelunkraut herausziehen, alle Töpfe auslegen und erst dann pflanzen. Danach mulchen.' }, // prettier-ignore
    { id: 'saat', name: 'Rasen und Wiese', m: [[4, 5], [8, 10]], nach: ['fest', 'teich', 'bau'], text: 'Zuletzt, sonst fährt die Schubkarre darüber.' }, // prettier-ignore
    { id: 'fertig', name: 'Möbel, Licht und Kleines', m: [[4, 11]], nach: ['fest', 'bau'], text: 'Wenn nichts Schweres mehr durch den Garten muss.' }, // prettier-ignore
  ];
  const FINDE = new Map(SCHRITTE.map(s => [s.id, s]));
  function schritt(d) {
    const g = d.gruppe || '',
      t = d.typ || '',
      n = d.name || '';
    if (/^Teich/.test(g)) return 'teich';
    if (/^Gelände/.test(g)) return 'erde';
    if (/^Technik/.test(g)) return 'technik';
    if (/^Wege/.test(g)) return /^Gemäht/.test(n) ? 'saat' : 'fest';
    if (/^Zaun/.test(g)) return /hecke|busch|farn|lavendel/i.test(t + n) ? 'gehoelz' : /mauer/i.test(t + n) ? 'fest' : 'bau'; // prettier-ignore
    if (/^Beete/.test(g)) return /^(wiese|rasen)/.test(t) || /wiese|rasen/i.test(n) ? 'saat' : /hochbeet|kompost/i.test(t + n) ? 'bau' : 'stauden'; // prettier-ignore
    if (/^(Bauten|Für Tiere)/.test(g)) return d.kind === 'klein' && !/stall|haus|voliere/i.test(n) ? 'fertig' : 'bau';
    return 'fertig';
  }
  const drin = (m, L) => L.some(([a, b]) => (a <= b ? m >= a && m <= b : m >= a || m <= b));
  // which month (1 … 12) and year the n-th month of the site is
  const wann = (S, n) => ({ monat: ((S.monat - 1 + n) % 12) + 1, jahr: S.jahr + Math.floor((S.monat - 1 + n) / 12) });

  function plan(D, Z, o = {}) {
    const leute = o.leute || D.leute || 2,
      je = o.je || 7,
      tage = o.tage || 4,
      kraft = leute * je * tage, // hours a month
      T = String(D.tag || '')
        .split('-')
        .map(Number),
      // (the plan is on the table: a month to order and to ask, then it begins)
      S = T.length === 3 ? wann({ monat: T[1], jahr: T[0] }, 1) : { monat: 3, jahr: D.heute || 2027 },
      M = new Map();
    const fach = id => M.get(id) || M.set(id, { ...FINDE.get(id), Z: [], std: 0, eur: 0, n: 0, teil: new Map() }).get(id), // prettier-ignore
      // (whoever has spread the work over years sees every piece in its year, never before)
      dazu = (F, L, std) => {
        for (const d of L) {
          const j = max(d.jahr || S.jahr, S.jahr);
          F.teil.set(j, (F.teil.get(j) || 0) + std(d));
        }
        F.std += L.reduce((s, d) => s + std(d), 0);
      };
    for (const z of Z.dinge) {
      const L = z.L.filter(d => !d.fertig);
      if (!L.length) continue;
      const F = fach(schritt(L[0]));
      F.Z.push(z);
      dazu(F, L, d => d.std || 0);
      F.eur += L.reduce((s, d) => s + (d.eur || 0), 0);
    }
    for (const z of Z.gehoelze) {
      const L = z.L.filter(g => !g.fest);
      if (!L.length) continue;
      const F = fach(z.kraut ? 'stauden' : 'gehoelz');
      F.Z.push(z);
      F.eur += L.reduce((s, g) => s + (g.eur || 0), 0);
      // (a tree with its stake an hour and a half, a shrub half an hour)
      dazu(F, L, () => (z.kraut ? 0.1 : z.baum ? 1.5 : 0.5));
    }
    const L = SCHRITTE.map(s => M.get(s.id)).filter(Boolean);
    if (!L.length) return null;
    // ---- month by month: what is ready to be done and may be done now gets the hands there are, the first of the steps first
    const JAHRE = [...new Set(L.flatMap(s => [...s.teil.keys()]))].sort((a, b) => a - b);
    for (const s of L) if (s.std < 1) s.teil.set([...s.teil.keys()][0], 1);
    const FACH = new Map(L.map(s => [s.id, s])),
      // (what is planned for a later year holds up nothing of this one)
      fertig = (id, bis) => !FACH.has(id) || [...FACH.get(id).teil].every(([j, std]) => j > bis || std <= 0),
      LANG = 120;
    for (let n = 0; n < LANG && L.some(s => !fertig(s.id, Infinity)); n++) {
      let da = kraft;
      const { monat: m, jahr } = wann(S, n);
      for (const j of JAHRE)
        for (const s of L) {
          const rest = s.teil.get(j) || 0;
          if (j > jahr || da <= 0) break;
          if (rest <= 0 || !drin(m, s.m) || !s.nach.every(id => fertig(id, j))) continue;
          const nimm = min(da, rest);
          if (s.von === undefined) s.von = n;
          s.bis = n;
          if (!s.da) s.da = [];
          if (s.da.at(-1) !== n) s.da.push(n);
          da -= nimm;
          s.teil.set(j, rest - nimm < 1e-9 ? 0 : rest - nimm);
        }
    }
    const ende = max(...L.map(s => s.bis ?? 0)),
      e = wann(S, ende),
      std = L.reduce((s, q) => s + q.std, 0),
      wort =
        ['', 'Allein', 'Zu zweit', 'Zu dritt', 'Zu viert', 'Zu fünft', 'Zu sechst'][leute] || `Mit ${leute} Leuten`,
      zeile =
        JAHRE.length > 1
          ? `${wort} an vier Samstagen im Monat, jedes Stück in dem Jahr, für das es geplant ist: Im ${MONAT[e.monat - 1]} ${e.jahr} ist der Garten fertig.`
          : std > kraft * 0.6
            ? `${wort} an vier Samstagen im Monat ist der Garten im ${MONAT[e.monat - 1]} ${e.jahr} fertig.`
            : `${wort} ist das an wenigen Samstagen getan.`;
    for (const s of L) {
      s.nrs = s.Z.filter(z => z.nr).map(z => z.nr);
      s.dazu = s.Z.filter(z => !z.nr).map(z => (z.n > 1 ? z.n + ' × ' : '') + z.name);
      s.kauf = ((D.bestellen || {})[s.id] || []).slice(0, 5);
      // (nothing with a roof among them: raised beds and compost)
      if (s.id === 'bau' && s.Z.every(z => /^Beete/.test(z.gruppe)))
        Object.assign(s, { name: s.Z.some(z => /ompost/.test(z.name)) ? 'Hochbeete und Kompost' : 'Hochbeete', text: 'Auf ebenem Boden aufstellen, unten ein Gitter gegen Wühlmäuse. Hochbeete zuletzt mit Kompost und Erde füllen.' }); // prettier-ignore
    }
    return { L, start: S, ende, monate: max(12, ceil((ende + 1) / 6) * 6), std, kraft, satz: zeile, vorher: vorher(D, Z, L) }; // prettier-ignore
  }

  // ---------------- before the first spade ----------------
  function vorher(D, Z, L) {
    const hat = id => L.some(s => s.id === id),
      weg = D.baeume.filter(t => t[5]).length,
      // (metres of a load: a lorry brings ten cubic metres and needs a place to tip them)
      lose = ((D.einkauf || {}).gruppen || []).filter(g => g.id === 'lose').flatMap(g => g.zeilen).filter(z => z.einheit === 'm³').reduce((s, z) => s + z.menge, 0), // prettier-ignore
      A = [];
    A.push(['Abstecken', 'Den Plan mit Schnur und Sand auf den Boden zeichnen, Stühle hineinstellen und ein paar Tage so lassen. Jetzt kostet Verschieben nichts.']); // prettier-ignore
    if (hat('erde') || hat('fest') || hat('teich') || hat('bau'))
      A.push(['Leitungen', 'Vor dem Graben bei Strom-, Gas-, Wasser- und Telefonnetz nach Leitungsplänen fragen. Das ist kostenlos.']); // prettier-ignore
    if (Z.dinge.some(z => /^Bauten/.test(z.gruppe) || /^(zaun|mauer)$/.test(z.art))) A.push(['Genehmigung', `Für Hütten, hohe Zäune und Mauern vorher ${amt(D)} fragen, was hier ohne Antrag geht.`]); // prettier-ignore
    if (weg) A.push(['Fällen', `${weg > 1 ? weg + ' Bäume sollen' : 'Ein Baum soll'} weg: vorher bei der Gemeinde nach einer Baumschutzsatzung fragen und auf Nester achten, am besten von Oktober bis Februar.`]); // prettier-ignore
    if (hat('gehoelz') && !weg) A.push(['Hecken', 'Alte Hecken und Gebüsch dürfen von März bis September nicht gerodet oder stark zurückgeschnitten werden.']); // prettier-ignore
    if (lose >= 4) A.push(['Lieferung', `Rund ${round(lose)} m³ Schotter, Kies und Erde kommen mit dem Lastwagen. Platz zum Abkippen frei halten, der nah an der Baustelle liegt.`]); // prettier-ignore
    return A;
  }
  const amt = D => String(D.amt || 'das Bauamt').replace(/^der /, 'den ');

  // ---------------- the timetable ----------------
  function kopf(P) {
    const b = BB / P.monate,
      eng = P.monate > 24;
    let h = '',
      j = null;
    for (let n = 0; n < P.monate; n++) {
      const w = wann(P.start, n);
      if (!eng || n % 3 === 0)
        h += `<text x="${f((n + 0.5) * b)}" y="5.6" font-size="${P.monate > 18 ? 1.75 : 2.1}" text-anchor="middle" fill="#5f635a">${BUCH[w.monat - 1]}</text>`;
      if (w.jahr !== j) h += `<text x="${f(n * b + 0.4)}" y="2.6" font-size="2.3" font-weight="600" fill="#23241f">${w.jahr}</text>`; // prettier-ignore
      j = w.jahr;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gp-zeit" viewBox="0 0 ${BB} 6.2" style="height:6.2mm">${h}</svg>`;
  }
  function balken(P, q) {
    const b = BB / P.monate;
    let h = '';
    // (the months it can be done in: pale; when it is its turn: dark)
    for (let n = 0; n < P.monate; n++)
      if (drin(wann(P.start, n).monat, q.m)) h += `<rect x="${f(n * b)}" y=".9" width="${f(b + 0.02)}" height="2.6" fill="#e4edd6"/>`; // prettier-ignore
    for (let n = 1; n < P.monate; n++) h += `<path d="M${f(n * b)} 0V${BH}" stroke="${wann(P.start, n).monat === 1 ? '#8a8e83' : '#dcdfd5'}" stroke-width=".18"/>`; // prettier-ignore
    // (what winter or summer cuts in two is two bars)
    for (let i = 0, D = q.da || []; i < D.length;) {
      let k = i;
      while (D[k + 1] === D[k] + 1) k++;
      h += `<rect x="${f(D[i] * b + 0.15)}" y="1.1" width="${f((k - i + 1) * b - 0.3)}" height="2.2" rx="1.1" fill="#4f7a45"/>`;
      i = k + 1;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" class="gp-zeit" viewBox="0 0 ${BB} ${BH}">${h}</svg>`;
  }
  const spanne = (P, q) => {
    if (q.von === undefined) return '';
    const a = wann(P.start, q.von),
      b = wann(P.start, q.bis);
    return a.monat === b.monat && a.jahr === b.jahr ? `${MONAT[a.monat - 1]} ${a.jahr}` : `${MONAT[a.monat - 1]}${a.jahr === b.jahr ? '' : ' ' + a.jahr} bis ${MONAT[b.monat - 1]} ${b.jahr}`; // prettier-ignore
  };

  // ---------------- the year in the garden ----------------
  function pflege(D, Z) {
    const N = Z.dinge.map(z => z.gruppe + '|' + z.name + '|' + (z.L[0].typ || '')).join('\n'),
      hat = q => q.test(N),
      G = Z.gehoelze,
      obst = G.some(z => z.ernte && z.baum),
      beere = G.some(z => z.ernte && !z.baum && !z.kraut),
      A = [],
      zu = (was, wie, ...m) => A.push({ was, wie, m });
    const beete = hat(/beet-frei|Beet\|/),
      gemuese = hat(/hochbeet|Küchengarten|gemuese/i);
    if (beete) {
      zu('Stauden und Gräser abschneiden', 'Erst jetzt: In den Halmen überwintern Wildbienen und Käfer, und im Raureif sind sie schön.', [2, 3]); // prettier-ignore
      zu('Beete jäten', 'Dreimal gründlich ist leichter als jede Woche ein bisschen.', [4, 5], [6, 7], [9, 9]);
      zu('Mulch nachfüllen', 'Fünf Zentimeter halten Wasser im Boden und Unkraut klein.', [4, 4]);
    }
    if (beete || G.length) zu('Gießen im ersten Sommer', 'Einmal in der Woche viel statt jeden Tag ein wenig. Ab dem zweiten Jahr nur noch bei langer Trockenheit.', [5, 8]); // prettier-ignore
    if (hat(/wiese-frei|[Ww]iese\|/)) zu('Wiese mähen', 'Ende Juni und im Herbst, das Heu ein paar Tage liegen lassen und dann wegräumen. So bleibt sie bunt.', [6, 7], [9, 10]); // prettier-ignore
    if (hat(/rasen-frei|Rasen\|/))
      zu('Rasen mähen', 'Alle ein bis zwei Wochen, nicht kürzer als vier Zentimeter.', [4, 10]);
    if (hat(/Schnitthecke|Hainbuch|Liguster|Buchs/)) zu('Schnitthecke in Form schneiden', 'Einmal im Jahr genügt. Vorher nach Nestern sehen.', [6, 8]); // prettier-ignore
    if (hat(/Blütenhecke|Wildhecke|Beerenhecke/) || G.some(z => !z.baum && !z.kraut)) zu('Sträucher auslichten', 'Alle zwei bis drei Jahre die ältesten Triebe am Boden herausnehmen.', [1, 2]); // prettier-ignore
    if (obst)
      zu('Obstbäume schneiden', 'An einem frostfreien Tag. Im Sommer nur die steilen Wassertriebe reißen.', [1, 3]);
    if (obst || beere) zu('Ernten', 'Welche Pflanze wann trägt, steht in der Pflanzentabelle.', [6, 10]);
    if (gemuese)
      zu('Gemüse säen und pflanzen', 'Salat, Möhren und Zwiebeln ab April, Tomaten und Bohnen erst Mitte Mai.', [4, 5]);
    if (hat(/[Kk]ompost/)) zu('Kompost umsetzen', 'Den reifen auf die Beete, den halbfertigen zurück.', [3, 4]);
    if (hat(/Teich/)) zu('Teich', 'Im Frühjahr Pflanzen zurückschneiden und Algen herausfischen, im Herbst das Laub.', [3, 5], [10, 11]); // prettier-ignore
    if (hat(/[Kk]ies|[Ss]plitt/))
      zu('Kies und Splitt', 'Harken und auszupfen, was darin keimt, solange es klein ist.', [5, 5], [8, 8]);
    if (hat(/[Hh]olzdeck|[Dd]eck|Bank|Laube|Hütte|haus/))
      zu('Holz', 'Abbürsten, Schrauben nachziehen, was dunkel bleiben soll, neu ölen.', [4, 4]);
    if (hat(/Technik\|/)) zu('Wasser und Strom', 'Vor dem ersten Frost Leitungen, Tonnen und Pumpen leeren.', [11, 11]);
    if (hat(/Nistkasten|Vogel/)) zu('Nistkästen', 'Altes Nest herausnehmen, ausbürsten.', [9, 10]);
    const erst = q => min(...q.m.map(k => k[0]));
    return A.sort((a, b) => erst(a) - erst(b));
  }
  return { SCHRITTE, schritt, plan, kopf, balken, spanne, pflege, wann, MONAT };
})();
