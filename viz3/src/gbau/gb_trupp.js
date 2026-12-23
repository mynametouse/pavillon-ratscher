// ===================== natur-trupp: how many build along – what goes on at the same time, what one does alone, how long it takes (GBTRUPP, pure) =====================
// Falko, 22.12.2026, 23:04: „… einstellen können, wie viele Personen mitbauen. 1 Person, 2, 3, 4 noch mehr Optionen haben beim Bauen.“ A WERKPLAN
// (docs/plans/auftraege/echt-bauen.md) says what is done in which order; here is what a crew of one to six makes of it:
//   plan(W, { n, tempo, werkzeug, wetter, start })  → the timetable: working hours, days, the clock of every step, what stands when, one sentence
//   schau(W, s)      → what a step asks for: { arbeit (minutes of one person), breit (how many find room to work), hebt (hands for the heaviest
//                      part), kg, teil, lang, rahmen (kg of a wall to raise), anteil: { saegen, schrauben, … } }
//   dauer(W, s, o)   → minutes on the clock for this step with this crew
//   rat(W, s, n)     → { art, text } what to do where hands are missing – or who is in the way when there are too many; null: nothing special
//   haende(kg, m)    → how many people carry a part of this weight and length
//   vergleich(W, o)  → the same work with one … six: [{ n, tage, stunden, ganz (working days with a clock) }], alsText: „Allein etwa 21 Tage, zu
//                      zweit 12, zu dritt 9“   hilfe(W, o) → the steps for which one alone needs somebody or a trick: [{ i, s, n, kg, text, muss }]
// All numbers are assumed (rules of thumb for people who do not build every day) and are called so where they are shown.
export const GBTRUPP = (() => {
  const MAX = 6;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ZU = ['', 'Allein', 'Zu zweit', 'Zu dritt', 'Zu viert', 'Zu fünft', 'Zu sechst'];
  // ---------------------------------------------------------------- the choices ----------------------------------------------------------------
  // tempo: a pause more and six hours a day, or eight hours and short breaks · werkzeug: what lies in one's own shed, or machines for the days
  // one needs them · wetter: dry, or a day of rain in between
  const TEMPO = {
    ruhig: {
      name: 'gemütlich',
      k: 1.12,
      ab: 9,
      pausen: [
        [10.5, 0.33],
        [12.5, 1],
        [15.25, 0.33],
      ],
      bis: 16.66,
    },
    zuegig: {
      name: 'zügig',
      k: 0.95,
      ab: 8,
      pausen: [
        [10, 0.25],
        [12.5, 0.5],
      ],
      bis: 16.75,
    },
    abend: {
      name: 'bis zum Abend',
      k: 1,
      ab: 8,
      pausen: [
        [10, 0.25],
        [12.5, 0.75],
        [16, 0.33],
      ],
      bis: 19.33,
    },
  };
  // how long a kind of work takes with it, against one's own tools (hand saw, cordless screwdriver, spade); cm the cuts are exact to
  const WERKZEUG = {
    eigen: { name: 'eigenes Werkzeug', k: {}, genau: 3 },
    geliehen: {
      name: 'geliehene Maschinen',
      k: { saegen: 0.4, schneiden: 0.5, schrauben: 0.55, haemmern: 0.4, graben: 0.45, mischen: 0.45, stampfen: 0.4 },
      genau: 1,
    },
  };
  const WETTER = { trocken: { name: 'trocken' }, regen: { name: 'mit einem Regentag' } };
  const DEF = { n: 4, tempo: 'zuegig', werkzeug: 'eigen', wetter: 'trocken', start: 1 };
  const wahl = o => ({
    n: clamp(Math.round((o && o.n) || DEF.n), 1, MAX),
    tempo: o && TEMPO[o.tempo] ? o.tempo : DEF.tempo,
    werkzeug: o && WERKZEUG[o.werkzeug] ? o.werkzeug : DEF.werkzeug,
    wetter: o && WETTER[o.wetter] ? o.wetter : DEF.wetter,
    start: o && Number.isInteger(o.start) ? ((o.start % 7) + 7) % 7 : DEF.start,
  });
  // ---------------------------------------------------------------- what a step asks for ----------------------------------------------------------------
  // The plan's minutes are the clock of its own crew (step.leute, one to four): of them somebody always holds, looks or waits
  const WIRK0 = [0, 1, 1.7, 2, 2.2];
  const TRAEGT = new Set(['holen', 'tragen', 'setzen', 'legen', 'halten', 'schauen']);
  // the share of a grip in the time of a step
  const WIEGT = {
    saegen: 5,
    schneiden: 3,
    graben: 6,
    schaufeln: 4,
    mischen: 5,
    stampfen: 3,
    giessen: 3,
    streichen: 5,
    schrauben: 2,
    haemmern: 2,
    bohren: 2,
    messen: 1.5,
    wasserwaage: 1.5,
    setzen: 2,
    legen: 2,
    holen: 1.5,
    tragen: 1.5,
    abziehen: 3,
  };
  const laengste = T => (T.mass && T.mass.length ? Math.max(...T.mass) / 100 : 0);
  // 25 kg is what one person should lift now and then; a part of more than three metres swings where one goes
  const haende = (kg, m = 0) => Math.max(kg <= 25 ? 1 : kg <= 60 ? 2 : kg <= 95 ? 3 : 4, m > 3 ? 2 : 1);
  // a wall goes up at its upper edge: half its weight, and the lift goes over the head
  const haendeRahmen = kg => clamp(Math.ceil((kg * 0.55) / 16), 2, 4);
  const TEILE = new WeakMap(),
    SCHAU = new WeakMap();
  const teile = W => {
    let M = TEILE.get(W);
    if (!M) TEILE.set(W, (M = new Map(W.teile.map(T => [T.id, T]))));
    return M;
  };
  // the ground one works on (m²): how many people fit on it
  function flaeche(W) {
    let M = TEILE.get(W);
    if (M && M.f) return M.f;
    M = teile(W);
    const b = [1e9, -1e9, 1e9, -1e9],
      nimm = (x, y) => {
        b[0] = Math.min(b[0], x);
        b[1] = Math.max(b[1], x);
        b[2] = Math.min(b[2], y);
        b[3] = Math.max(b[3], y);
      };
    for (const s of W.schritte) for (const g of s.griffe || []) if (g.an && !g.ort) nimm(g.an[0], g.an[1]);
    return (M.f = b[0] < b[1] ? Math.max(1, (b[1] - b[0]) * (b[3] - b[2])) : 4);
  }
  function schau(W, s) {
    let q = SCHAU.get(s);
    if (q) return q;
    const M = teile(W),
      G = s.griffe || [],
      setzt = (s.setzt || []).map(id => M.get(id)).filter(Boolean);
    // the places one works at, a good metre apart
    const stellen = [];
    const anteil = {};
    let summe = 0;
    for (const g of G) {
      const w = (WIEGT[g.art] || 1) * (g.schnell ? 0.6 : 1);
      anteil[g.art] = (anteil[g.art] || 0) + w;
      summe += w;
      if (g.an && !g.ort && !stellen.some(p => Math.hypot(p[0] - g.an[0], p[1] - g.an[1]) < 1.1)) stellen.push(g.an);
    }
    for (const k in anteil) anteil[k] /= summe || 1;
    // (what is let in, filled or stands there as a solid block of the model is carried by nobody)
    const fest = setzt.filter(
      T => T.lager !== 'schuett' && !/wasser|sand|erde/i.test(T.m || '') && !((T.kg || 0) > 300)
    );
    let hebt = 1,
      kg = 0,
      teil = null,
      lang = 0,
      schwer = 0;
    for (const T of fest) {
      const l = laengste(T),
        h = haende(T.kg || 0, T.lager === 'klein' ? 0 : l);
      lang = Math.max(lang, l);
      if (h > 1) schwer++;
      if (h > hebt || (h === hebt && (T.kg || 0) > kg)) {
        hebt = h;
        teil = T;
      }
      kg = Math.max(kg, T.kg || 0);
    }
    const rahmen = s.richtet ? s.richtet.teile.reduce((a, id) => a + ((M.get(id) || {}).kg || 0), 0) : 0;
    if (rahmen) hebt = Math.max(hebt, haendeRahmen(rahmen));
    // room: a helper more for every second place, one for sawing and fetching; a small thing has room for few
    const holz = fest.some(T => T.lager === 'holz' || T.lager === 'bretter' || T.lager === 'platten'),
      f = flaeche(W),
      breit = clamp(
        Math.min(1 + stellen.length * 0.55 + (holz && fest.length > 3 ? 1 : 0) + (rahmen ? 1 : 0), 1.8 + f / 2.6),
        1.6,
        MAX
      );
    q = {
      arbeit: (s.minuten || 0) * WIRK0[clamp(s.leute || 1, 1, 4)],
      breit,
      stellen: stellen.length,
      hebt,
      kg,
      teil,
      lang,
      schwer,
      rahmen,
      holz,
      anteil,
      hand: 1 - [...TRAEGT].reduce((a, k) => a + (anteil[k] || 0), 0), // the share done with a tool
      hoch: Math.max(0, ...G.map(g => (g.an ? g.an[2] : 0))),
    };
    SCHAU.set(s, q);
    return q;
  }
  // ---------------------------------------------------------------- how much a crew gets done ----------------------------------------------------------------
  // the first two do nearly twice as much as one; every further hand a little less; who finds no room stands in the way
  const HAND = [1, 0.95, 0.78, 0.66, 0.52, 0.44];
  function wirk(n, breit) {
    let w = 0;
    for (let k = 0; k < n; k++) {
      const platz = clamp(breit - k, 0, 1);
      w += HAND[k] * platz - (1 - platz) * 0.05;
    }
    return Math.max(1, w);
  }
  // minutes on the clock for a step
  // vor: minutes of this step's work that are done already
  function dauer(W, s, o, vor = 0) {
    const c = wahl(o),
      q = schau(W, s),
      T = TEMPO[c.tempo],
      Z = WERKZEUG[c.werkzeug].k;
    let a = q.arbeit;
    if (!a) return 0;
    // a machine shortens only its own share of the work
    let k = 1;
    for (const art in Z) k -= (q.anteil[art] || 0) * (1 - Z[art]);
    a = Math.max(0, a * Math.max(0.35, k) - vor);
    let m = a * (0.08 + 0.92 / wirk(c.n, q.breit));
    // hands that are missing cost ways, props and a second go
    if (c.n < q.hebt)
      m += (q.rahmen ? 35 : 6 * Math.min(12, Math.max(1, q.schwer))) * (q.hebt - c.n) * (c.n === 1 ? 1 : 0.4);
    return Math.max(5, m * T.k);
  }
  // ---------------------------------------------------------------- what the crew does about it ----------------------------------------------------------------
  const kilo = v => Math.round(v) + ' kg';
  function rat(W, s, n) {
    const q = schau(W, s),
      T = q.teil,
      name = T ? T.name : '';
    if (q.rahmen) {
      if (n === 1)
        return q.rahmen > 95
          ? {
              art: 'haelften',
              text: `Der Rahmen wiegt ${kilo(q.rahmen)}. Allein in zwei Hälften bauen, jede für sich aufrichten und in der Mitte zusammenschrauben.`,
            }
          : {
              art: 'bock',
              text: 'Unten eine Anschlaglatte festschrauben, damit nichts wegrutscht. Die Oberkante erst auf einen Bock heben, umgreifen, dann ganz hochdrücken. Die Strebe hängt schon an einer Schraube.',
            };
      if (n === 2 && q.rahmen > 40)
        return {
          art: 'bock',
          text: 'Zu zweit in zwei Anläufen: erst auf Böcke heben, umgreifen, dann hochdrücken. Unten hält eine Anschlaglatte.',
        };
      if (n >= 4)
        return { art: 'alle', text: 'Alle an die Oberkante, einer zählt an. So steht die Wand in einem Zug.' };
    }
    if (n < q.hebt && T) {
      const platte = T.lager === 'glas' || T.lager === 'platten' || T.lager === 'blech';
      if (T.tuer || /^tür/i.test(name) || (/^tür\b/i.test(s.titel) && q.kg > 15))
        return {
          art: 'keil',
          text: `${name}, ${kilo(T.kg)}: auf zwei Keile stellen und mit dem Fuß anheben, bis die Bänder ineinandergreifen.`,
        };
      if (q.kg > 60)
        return {
          art: 'rolle',
          text:
            n === 1
              ? `${name} wiegt ${kilo(T.kg)}, das hebt keiner allein. Auf Rundhölzern rollen und mit einem Balken kippen, oder für eine Stunde jemanden holen.`
              : `${name} wiegt ${kilo(T.kg)}. ${ZU[n]} auf Rundhölzern rollen, nur zum Schluss heben.`,
        };
      if (T.lager === 'stein')
        return {
          art: 'karre',
          text: `${name} wiegt ${kilo(T.kg)}: kippen statt heben, die letzten Meter mit der Schubkarre.`,
        };
      // long, but light: only the far end is missing a hand
      if (q.kg <= 15)
        return q.hoch > 1.7
          ? {
              art: 'haken',
              text: 'Ein Nagel oder Haken trägt das ferne Ende, solange du das andere ausrichtest und festschraubst.',
            }
          : {
              art: 'mitte',
              text: 'In der Mitte fassen und auf der Schulter tragen. Am Ziel erst das eine Ende ablegen, dann das andere.',
            };
      if (platte)
        return {
          art: 'gurt',
          text: `${kilo(T.kg)} am Tragegurt: Schulter und Beine tragen, nicht der Rücken. Unten eine Leiste als Anschlag anschrauben, darauf absetzen.`,
        };
      if (q.hoch > 1.7)
        return {
          art: 'stuetze',
          text: 'Eine Stütze mit Knagge neben den Pfosten schrauben: erst das eine Ende auflegen, dann hinübergehen und das andere heben.',
        };
      if (q.lang < 2.3)
        return {
          art: 'teile',
          text: `Zusammengebaut wiegt das ${kilo(T.kg)}: in Teilen hintragen und erst am Platz zusammenschrauben.`,
        };
      return {
        art: 'ziehen',
        text: 'Ein Ende auf die Schulter, das andere zieht über den Boden nach. Zum Setzen hält eine Zwinge das erste Ende.',
      };
    }
    if (n === 1 && q.lang > 1.9 && q.holz && q.hand > 0.15)
      return q.hoch > 1.7
        ? { art: 'zwinge', text: 'Eine Zwinge hält das eine Ende, während du das andere festschraubst.' }
        : { art: 'anschlag', text: 'Eine Anschlaglatte trägt das Brett, dann sind beide Hände zum Schrauben frei.' };
    if (n > q.breit + 0.75 && n > 2) {
      const frei = Math.max(1, Math.round(n - q.breit));
      return {
        art: 'eng',
        text: `Hier ist Platz für ${['', 'einen', 'zwei', 'drei', 'vier', 'fünf'][clamp(n - frei, 1, 5)]}. ${frei === 1 ? 'Einer legt schon das Nächste zurecht' : q.holz ? 'Die anderen sägen das Nächste zu' : 'Die anderen legen das Nächste zurecht'}, und jemand kocht Kaffee.`,
      };
    }
    return null;
  }
  // ---------------------------------------------------------------- the timetable ----------------------------------------------------------------
  const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
    KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const uhrText = h => {
    const m = Math.round(h * 12) * 5; // to five minutes: nobody builds by the minute
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  };
  const tageszeit = h => (h < 11.5 ? 'vormittag' : h < 14 ? 'mittag' : h < 17 ? 'nachmittag' : 'abend');
  // a step that rain stops: roof, paint, concrete, soil – and everything outside while there is no roof
  const nass = s =>
    /dach|schindel|deck|streich|beton|graben|löcher|aushub|fassade|schalung/i.test(s.titel + ' ' + (s.phase || ''));
  function plan(W, o = {}) {
    const c = wahl(o),
      T = TEMPO[c.tempo],
      A = [];
    let tag = 0, // days since the first one
      h = T.ab,
      std = 0,
      vorrat = 0, // minutes of work that hands without room did for the steps to come: boards sawn and painted, parts laid ready
      regenTag = -1,
      warten = 0;
    const tage = new Set(),
      wt = t => (c.start + t) % 7,
      // no noise on a Sunday
      ruhetag = t => wt(t) === 0,
      morgen = () => {
        do tag++;
        while (ruhetag(tag));
        h = T.ab;
        // one day of rain, the third day of work: roof, paint, concrete and soil wait for the next one, the rest goes on under the tarpaulin
        if (c.wetter === 'regen' && regenTag < 0 && tage.size >= 2) regenTag = tag;
      };
    while (ruhetag(tag)) tag++;
    // the hour after a break that begins now or is on
    const nachPause = v => {
      for (const [a, d] of T.pausen) if (v >= a - 1e-6 && v < a + d - 1e-6) return a + d;
      return v;
    };
    W.schritte.forEach((s, i) => {
      const q = schau(W, s),
        vor = q.holz ? Math.min(vorrat, q.arbeit * 0.3) : 0,
        min = dauer(W, s, c, vor);
      vorrat = Math.min(420, vorrat - vor + Math.max(0, c.n - q.breit) * min * 0.45);
      let m = min / 60;
      h = nachPause(h);
      // what does not get far before the evening begins the next morning
      if (h > T.bis - 0.4 && m > 0.4) morgen();
      const ab = { tag, h };
      const L = [];
      while (m > 1e-6) {
        h = nachPause(h);
        if (h >= T.bis - 1e-6 || (tag === regenTag && nass(s))) {
          morgen();
          continue;
        }
        const zug = tag === regenTag ? 0.75 : 1; // (with wet hands)
        const p = T.pausen.find(q => q[0] > h + 1e-6),
          bis = Math.min(p ? p[0] : 24, T.bis),
          d = Math.min(m / zug, bis - h);
        L.push({ tag, a: h, b: h + d });
        tage.add(tag);
        h += d;
        m -= d * zug;
        std += d;
      }
      A.push({ i, ab: L.length ? { tag: L[0].tag, h: L[0].a } : ab, bis: { tag, h }, min: Math.round(min), L });
      if (s.warten > 0 && i < W.schritte.length - 1) {
        warten += s.warten;
        let bis = tag * 24 + h + s.warten;
        // a few hours: something else is done meanwhile, or one stops for today
        if (s.warten < 20 && h + s.warten > T.bis) bis = Math.max(bis, 0);
        while (tag * 24 + h < bis - 1e-6) {
          if (tag * 24 + T.bis > bis) {
            h = Math.max(h, bis - tag * 24);
            break;
          }
          morgen();
          if (tag * 24 + h >= bis) break;
        }
      }
    });
    const letzt = A.length ? A[A.length - 1].bis : { tag: 0, h: T.ab };
    // what stands when: the frame of the house, the roof
    const marken = [];
    const bisPh = f => {
      let k = -1;
      W.schritte.forEach((s, i) => {
        if (f(s)) k = i;
      });
      return k;
    };
    const gerippe = bisPh(s => s.ph === 4 || (s.ph === 3 && /Tragwerk|gerüst/i.test(s.phase || ''))),
      dach = bisPh(s => s.ph === 5);
    if (gerippe >= 0 && gerippe < A.length - 1)
      marken.push({ art: 'gerippe', name: 'steht das Gerippe', i: gerippe, ...A[gerippe].bis });
    if (dach >= 0 && dach < A.length - 1)
      marken.push({ art: 'dach', name: 'ist das Dach zu', i: dach, ...A[dach].bis });
    const E = {
      ...c,
      schritte: A,
      stunden: std,
      pstunden: std * c.n,
      tage: tage.size,
      kalender: letzt.tag + 1,
      warten,
      regenTag,
      ende: letzt,
      marken,
      wochentag: t => TAGE[wt(t)],
      kurztag: t => KURZ[wt(t)],
    };
    // the clock at the share k of step i → { tag (1 …), kurz, name, h, text }
    E.uhr = (i, k = 0) => {
      const q = A[clamp(i, 0, A.length - 1)];
      if (!q) return { tag: 1, kurz: KURZ[wt(0)], h: T.ab, text: '' };
      const zu = i >= A.length ? 1 : clamp(k, 0, 1);
      let rest = q.L.reduce((a, e) => a + e.b - e.a, 0) * zu,
        t = q.bis.tag,
        u = q.bis.h;
      for (const e of q.L) {
        if (rest <= e.b - e.a + 1e-9) {
          t = e.tag;
          u = e.a + rest;
          break;
        }
        rest -= e.b - e.a;
      }
      return { tag: t + 1, kurz: KURZ[wt(t)], name: TAGE[wt(t)], h: u, text: `${KURZ[wt(t)]} ${uhrText(u)}` };
    };
    E.satz = satz(E);
    return E;
  }
  const mehrzahl = (n, a, b) => n + ' ' + (n === 1 ? a : b),
    woche = (E, t) => Math.floor((t + ((E.start + 6) % 7)) / 7) + 1;
  // „Zu zweit fertig in 5 Tagen. Samstag mittags steht das Gerippe.“
  function satz(E) {
    const M = E.marken[0],
      lang = E.kalender > E.tage;
    let t;
    if (E.tage <= 1) t = `${ZU[E.n]} in ${stunden(E.stunden)} fertig.`;
    else
      t = `${ZU[E.n]} in ${mehrzahl(E.tage, 'Tag', 'Tagen')} fertig${lang && E.warten >= 20 ? `, mit Wartezeit in ${E.kalender}` : ''}.`;
    if (M)
      t += ` Am ${E.wochentag(M.tag)}${tageszeit(M.h)}${woche(E, M.tag) > 1 ? ` der ${woche(E, M.tag)}. Woche` : ''} ${M.name}.`;
    return t;
  }
  const stunden = h =>
    h < 0.9
      ? Math.max(10, Math.round((h * 60) / 5) * 5) + ' Minuten'
      : h < 1.25
        ? 'einer Stunde'
        : String(Math.round(h * 2) / 2).replace('.', ',') + ' Stunden';
  // ---------------------------------------------------------------- one … six beside each other ----------------------------------------------------------------
  const VERGL = new WeakMap();
  function vergleich(W, o = {}) {
    const c = wahl(o),
      k = [c.tempo, c.werkzeug, c.wetter, c.start].join();
    let e = VERGL.get(W);
    if (!e || e.k !== k) {
      const L = [];
      for (let n = 1; n <= MAX; n++) {
        const E = plan(W, { ...c, n });
        L.push({ n, tage: E.tage, stunden: E.stunden, kalender: E.kalender });
      }
      VERGL.set(W, (e = { k, L }));
    }
    return e.L;
  }
  // „Allein etwa 21 Tage, zu zweit 12, zu dritt und zu viert 9, zu sechst 8.“ – who does not make it faster is not named
  function alsText(W, o) {
    const L = vergleich(W, o),
      tage = L[0].tage > 2,
      wert = e => (tage ? e.tage : Math.max(0.5, Math.round(e.stunden * 2) / 2)),
      A = [];
    for (const e of L) {
      const v = A[A.length - 1];
      if (v && wert(v.e) <= wert(e)) continue;
      A.push({ e, t: ZU[e.n].toLowerCase() });
    }
    const zahl = v => String(v).replace('.', ',');
    return (
      A.map(({ e, t }, k) =>
        k
          ? `${t} ${zahl(wert(e))}`
          : `Allein etwa ${zahl(wert(e))} ${tage ? mehrzahl(wert(e), 'Tag', 'Tage').replace(/^\S+ /, '') : wert(e) === 1 ? 'Stunde' : 'Stunden'}`
      ).join(', ') + '.'
    );
  }
  // what one alone cannot do as it stands in the plan: for these steps somebody has to come, or a trick (rat)
  function hilfe(W) {
    const L = [];
    W.schritte.forEach((s, i) => {
      const q = schau(W, s);
      if (q.hebt < 2) return;
      const r = rat(W, s, 1);
      if (!r) return;
      L.push({
        i,
        s,
        n: q.hebt,
        kg: q.rahmen || q.kg,
        lang: q.lang,
        art: r.art,
        text: r.text,
        muss: r.art === 'rolle',
      });
    });
    return L;
  }
  // the hours of work of one thing, whatever the crew
  const arbeit = (W, o) => {
    const c = wahl({ ...o, n: 1 }),
      Z = WERKZEUG[c.werkzeug].k;
    return (
      W.schritte.reduce((a, s) => {
        const q = schau(W, s);
        let k = 1;
        for (const art in Z) k -= (q.anteil[art] || 0) * (1 - Z[art]);
        return a + q.arbeit * Math.max(0.35, k);
      }, 0) / 60
    );
  };
  return {
    MAX,
    ZU,
    TEMPO,
    WERKZEUG,
    WETTER,
    DEF,
    wahl,
    haende,
    haendeRahmen,
    schau,
    wirk,
    dauer,
    rat,
    plan,
    satz,
    vergleich,
    alsText,
    hilfe,
    arbeit,
    uhrText,
    tageszeit,
    stunden,
  };
})();
if (typeof window !== 'undefined') window.GBTRUPP = GBTRUPP;
