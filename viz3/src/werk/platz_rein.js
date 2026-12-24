// ===================== v25-werkstatt (23.12.2026): where a machine stands, what room it needs, what it takes – pure, imports nothing (WPREIN) =====================
// Falko, 23.12.2026: „auch die Werkstatt selbst soll bitte weiter flexibel ausgebaut werden können, beziehungsweise auch umgestellt werden können … Auch die
// Blockbandsäge hat immer die gleiche Größe. Die brauchen wir eigentlich gar nicht so lange, die würde ich gern individuell einstellen können, so wie alle
// anderen Geräte.“
// The frame of a machine is the catalogue's (gbau/gb_katalog.js): its middle at 0/0, x along its width w (compass heading az), +y its front (heading
// az − 90°) – there the person stands. A place P = { x, y, az }.
//   WPREIN.welt(P, x, y), lokal(P, X, Y), viereck(P, [x0, x1, y0, y1])      own frame ↔ metres of the garden
//   WPREIN.schnitt(A, B)    the area two convex outlines share           flaeche(A)   innen(p, A)   abstand(p, A)
//   WPREIN.SAEGE            the band mill: rails in the pieces one can buy, the longest log on them, where the log lies
//   WPREIN.TYP[typ]         the machines and the furniture of today: { name, rang, o, masse(o), frei(o), technik(o), wahl } – the same shape as the field `masch`
//                           of a catalogue type (gbau/gb_mehr_werkstatt.js brings its own; what is there comes first)
//   WPREIN.optNorm(typ, o, g)  only what differs from today (g: its real size, when it is not the model's), only values there are → {} for none
//   WPREIN.eng(L, W)        what stands in the way of what: one plain sentence each; W: walls (WPREIN.waende(G), the closed sides of a building)
//   WPREIN.suche(E, L, H, nahe)   the nearest free place
//   WPREIN.strom(L)         what the generator carries at once, what needs three phases, whether the extraction draws enough: plain sentences
//   WPREIN.ordne(L, G)      „Gute Aufstellung“: a generator, one piece per step, its return value the new places
//   WPREIN.RANG             the order of the work: storing, cutting, planing, gluing … (for „Gute Aufstellung“)
export const WPREIN = (() => {
  const GR = Math.PI / 180,
    n360 = a => ((a % 360) + 360) % 360,
    r2 = v => Math.round(v * 100) / 100,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  const welt = (P, x, y) => {
    const s = Math.sin(P.az * GR),
      c = Math.cos(P.az * GR);
    return [P.x + x * s - y * c, P.y + x * c + y * s];
  };
  const lokal = (P, X, Y) => {
    const s = Math.sin(P.az * GR),
      c = Math.cos(P.az * GR),
      dx = X - P.x,
      dy = Y - P.y;
    return [dx * s + dy * c, -dx * c + dy * s];
  };
  const viereck = (P, r) =>
    [
      [r[0], r[2]],
      [r[1], r[2]],
      [r[1], r[3]],
      [r[0], r[3]],
    ].map(q => welt(P, q[0], q[1]));
  // ---------------- outlines ----------------
  const fl2 = A => {
    let s = 0;
    for (let i = 0, j = A.length - 1; i < A.length; j = i++) s += A[j][0] * A[i][1] - A[i][0] * A[j][1];
    return s / 2;
  };
  const flaeche = A => Math.abs(fl2(A));
  // what two convex outlines share: A cut along every side of B
  function schnittVon(A, B) {
    let P = A;
    const dreh = Math.sign(fl2(B)) || 1;
    for (let i = 0; i < B.length && P.length; i++) {
      const a = B[i],
        b = B[(i + 1) % B.length],
        drin = q => ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * dreh,
        N = [];
      for (let k = 0; k < P.length; k++) {
        const p = P[k],
          q = P[(k + 1) % P.length],
          dp = drin(p),
          dq = drin(q);
        if (dp >= 0) N.push(p);
        if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
          const t = dp / (dp - dq);
          N.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }
      }
      P = N;
    }
    return P;
  }
  const schnitt = (A, B) => {
    const P = schnittVon(A, B);
    return P.length > 2 ? flaeche(P) : 0;
  };
  function innen(p, A) {
    let c = false;
    for (let i = 0, j = A.length - 1; i < A.length; j = i++) {
      const a = A[i],
        b = A[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  // how far a point lies outside an outline (0: in it)
  function abstand(p, A) {
    if (innen(p, A)) return 0;
    let m = Infinity;
    for (let i = 0, j = A.length - 1; i < A.length; j = i++) {
      const a = A[j],
        b = A[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = klemm(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      m = Math.min(m, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t));
    }
    return m;
  }
  // ---------------- the order of the work ----------------
  const RANG = ['lager', 'zuschnitt', 'hobel', 'leim', 'trocken', 'plan', 'fraes', 'schleif', 'oel', 'regal', 'neben'];
  // ---------------- the band mill ----------------
  // Its rails come in pieces of 1, 1.5 and 2 m, bolted end to end. x runs along the rails; the head rests at the end +x. The log needs 0.8 m less at that end
  // (the head, standing clear of it) and 0.4 m at the other (the blade runs out of the wood): rails − 1.2 m.
  const SAEGE = {
    L: [2.5, 3.5, 4, 5, 5.5, 6.5, 7, 8],
    STUECKE: {
      2.5: [1.5, 1],
      3.5: [2, 1.5],
      4: [2, 2],
      5: [2, 2, 1],
      5.5: [2, 2, 1.5],
      6.5: [2, 2, 1.5, 1],
      7: [2, 2, 2, 1],
      8: [2, 2, 2, 2],
    },
    HEUTE: { l: 7, durch: 70, antrieb: 'benzin', stand: 'kloetze' },
    KOPF: 0.55, // the head's place at rest: so far from the end of the rails
    // v29 (Falko, 24.12.2026: „… eben in der ganz kurzen Variante, also nicht ganz aufgebaut …“): what stands there is the small electric one, its track a single piece of
    // 1.5 m on concrete blocks (werk/mod_saege_klein.js), the end with the parked head where the photos show it. So it is in the garden mode; the game goes on sawing its
    // logs on the large one
    KLEIN: { bau: 'klein', l: 1.5, durch: 36, antrieb: 'strom230', stand: 'steine' },
    LK: [1.5, 3, 4.5],
    KOPFK: 0.51,
    // the mill with the choices o of a draft (klein: in the garden mode). A draft from before that day knows no `bau`: with nothing but other rails it is the small one now
    voll(o, klein) {
      const { HEUTE, KLEIN, LK } = SAEGE,
        alt = o && !o.bau && !LK.includes(o.l);
      if (!klein) return Object.assign({}, HEUTE, o && (o.bau === 'gross' || alt) ? o : null);
      if (o && (o.bau === 'gross' || (alt && ['durch', 'antrieb', 'stand'].some(k => k in o))))
        return Object.assign({}, HEUTE, o, { bau: 'gross' });
      return Object.assign({}, KLEIN, o && LK.includes(o.l) && { l: o.l }, o && o.antrieb === 'strom' && { antrieb: 'strom' }); // prettier-ignore
    },
    // so much nearer to the parked head than the middle of the 7 m lies its own, before the draft's way
    vor(o, klein) {
      if (SAEGE.voll(o, klein).bau !== 'klein') return 0;
      const alt = o && !o.bau && o.l && !SAEGE.LK.includes(o.l);
      return (SAEGE.HEUTE.l - SAEGE.KLEIN.l) / 2 - (alt ? (SAEGE.HEUTE.l - o.l) / 2 : 0);
    },
    VORN: 0.8,
    HINTEN: 0.4,
    stamm: l => r2(l - 1.2),
    // where a log may lie, along x: from the free end to the parked head
    zone: l => [-l / 2 + 0.4, l / 2 - 0.8],
    // the middle of a log of length L: near the head as today, and always inside the zone
    mitte(l, L = 4.2) {
      const [a, b] = SAEGE.zone(l),
        soll = b - Math.min(b - a, 4.8) / 2;
      return L >= b - a ? (a + b) / 2 : klemm(soll, a + L / 2, b - L / 2);
    },
    // the bunks: today's four on today's rails, else one every 1.35 m at most, at least two
    baenke(l) {
      if (l === 7) return [2, 0.65, -0.7, -1.45];
      const [a, b] = SAEGE.zone(l),
        x0 = a + Math.min(0.3, (b - a) * 0.2),
        x1 = b - Math.min(0.3, (b - a) * 0.2),
        n = Math.max(2, Math.ceil((x1 - x0) / 1.35) + 1);
      return Array.from({ length: n }, (_, i) => r2(x1 - ((x1 - x0) * i) / (n - 1)));
    },
    naechste: (l, d) => {
      const i = SAEGE.L.indexOf(l);
      return SAEGE.L[klemm((i < 0 ? 6 : i) + d, 0, SAEGE.L.length - 1)];
    },
  };
  // ---------------- today's machines and furniture ----------------
  // r = [x0, x1, y0, y1] in the piece's own frame. The room a person needs in front of a machine: 80 cm deep, at a bench 90 cm.
  const quelle = 'angenommen (Größenordnung der Bauart)';
  const person = (w, d, t = 0.8, b = w) => ({ art: 'person', r: [-b / 2, b / 2, d / 2, d / 2 + t] });
  const TYP = {
    'ws-blockbandsaege': {
      name: 'Blockbandsäge',
      rang: 'zuschnitt',
      o: SAEGE.HEUTE,
      wahl: {
        l: { name: 'Schienen', einheit: 'm', werte: SAEGE.L },
        durch: { name: 'Stamm bis', einheit: 'cm', werte: [50, 60, 70, 80, 90] },
        antrieb: { name: 'Antrieb', werte: ['benzin', 'strom'], namen: { benzin: 'Benzin', strom: 'Strom, 400 V' } },
        stand: {
          name: 'Steht auf',
          werte: ['kloetze', 'fuesse', 'fahrgestell'],
          namen: { kloetze: 'Holzklötzen', fuesse: 'Stahlfüßen', fahrgestell: 'Fahrgestell' },
        },
      },
      masse: o =>
        o.bau === 'klein'
          ? { w: o.l, d: 1.36, h: 1.6 }
          : { w: o.l, d: r2(1.9 + (o.durch - 70) / 100), h: r2(1.25 + o.durch / 100) },
      frei(o) {
        // (the small one: one stands beside it with the bar in the hand, the block comes over the free end of the rails)
        if (o.bau === 'klein')
          return {
            flaechen: [
              { art: 'person', r: [-o.l / 2, o.l / 2, 0.68, 1.4] },
              { art: 'ein', r: [-o.l / 2 - 1.2, -o.l / 2, -0.55, 0.55] },
            ],
            op: [o.l / 2 - 0.5, 1.05],
            ein: [-o.l / 2 - 0.6, 0],
            aus: [-0.2, -1.1],
          };
        const l = o.l,
          [a, b] = SAEGE.zone(l),
          m = SAEGE.mitte(l, 3);
        return {
          flaechen: [
            // the way beside the rails (the engine's side, where one pushes the head), the side the log comes from
            { art: 'person', r: [-l / 2, l / 2, 0.95, 1.75] },
            { art: 'ein', r: [a, b, -2.2, -0.7] },
          ],
          op: [l / 2 - 0.4, 1.3],
          ein: [m, -1.6],
          aus: [m, 1.65],
        };
      },
      technik: o =>
        o.bau === 'klein'
          ? {
              kw: 2.2,
              volt: o.antrieb === 'strom' ? 400 : 230,
              anlauf: 3,
              luft: 0,
              db: 92,
              kg: Math.round(152 + o.l * 12),
              preis: [2000, 3300],
              quelle,
            }
          : {
              // prettier-ignore
              kw: o.antrieb === 'strom' ? 5.5 : 0,
              volt: o.antrieb === 'strom' ? 400 : 0,
              anlauf: o.antrieb === 'strom' ? 3 : 1,
              luft: 0,
              db: 95,
              kg: Math.round(260 + o.l * 32),
              preis: [3500, 9000],
              quelle,
            },
    },
    'ws-tischkreissaege': {
      name: 'Tischkreissäge',
      rang: 'zuschnitt',
      o: {},
      masse: () => ({ w: 0.84, d: 0.88, h: 1.08 }),
      // the panel is pushed from the front; what is cut lands behind the blade
      frei: () => ({
        flaechen: [person(0.84, 0.88, 0.9, 1.0), { art: 'aus', r: [-0.45, 0.45, -1.34, -0.44] }],
        op: [0, 0.8],
        ein: [0, 0.95],
        aus: [0, -0.95],
      }),
      technik: () => ({ kw: 1.5, volt: 230, anlauf: 2, luft: 600, db: 98, kg: 32, preis: [250, 900], quelle }),
    },
    'ws-trommelschleifer': {
      name: 'Trommelschleifer',
      rang: 'plan',
      o: {},
      masse: () => ({ w: 0.95, d: 1.35, h: 1.3 }),
      frei: () => ({
        flaechen: [person(0.95, 1.35, 0.9), { art: 'aus', r: [-0.45, 0.45, -1.48, -0.68] }],
        op: [0, 0.98],
        ein: [0, 1.0],
        aus: [0, -1.0],
      }),
      technik: () => ({ kw: 1.5, volt: 230, anlauf: 2, luft: 800, db: 82, kg: 95, preis: [900, 2200], quelle }),
    },
    'ws-aggregat': {
      name: 'Stromaggregat',
      rang: 'neben',
      o: {},
      masse: () => ({ w: 1.0, d: 0.8, h: 0.65 }),
      frei: () => ({ flaechen: [person(1.0, 0.8, 0.7)], op: [0, 0.8], ein: [0, 0.8], aus: [0, 0.8] }),
      // what it gives (the text at the generator says the same: garden/garage_play.js; V34: his is a petrol one of 5.8 kW, one phase, a tank of 25 litres)
      technik: () => ({ kw: 0, gibt: 5.8, volt: 230, anlauf: 1, luft: 0, db: 95, kg: 80, preis: [690, 690], quelle }),
    },
    'ws-werkbank': {
      name: 'Werkbank',
      rang: 'leim',
      o: {},
      masse: o => ({ w: o.w || 1.5, d: o.d || 0.63, h: o.h || 0.86 }),
      frei(o) {
        const w = o.w || 1.5,
          d = o.d || 0.63;
        return { flaechen: [person(w, d, 0.9)], op: [0, d / 2 + 0.45], ein: [0, d / 2], aus: [0, d / 2] };
      },
      technik: () => ({ kw: 0, volt: 0, anlauf: 1, luft: 0, db: 0, kg: 60, preis: [0, 0], quelle: 'selbst gebaut' }),
    },
    'ws-schrank': {
      name: 'Schrank',
      rang: 'neben',
      o: {},
      masse: o => ({ w: o.w || 0.55, d: o.d || 0.55, h: o.h || 1.08 }),
      frei(o) {
        const w = o.w || 0.55,
          d = o.d || 0.55;
        return { flaechen: [person(w, d, 0.6)], op: [0, d / 2 + 0.4], ein: [0, d / 2], aus: [0, d / 2] };
      },
      technik: () => ({ kw: 0, volt: 0, anlauf: 1, luft: 0, db: 0, kg: 40, preis: [0, 0], quelle: 'vorhanden' }),
    },
    'ws-lager': {
      name: 'Holzlager',
      rang: 'lager',
      o: {},
      masse: o => ({ w: o.w || 1.8, d: o.d || 1.8, h: o.h || 1.06 }),
      frei(o) {
        const w = o.w || 1.8,
          d = o.d || 1.8;
        return { flaechen: [person(w, d, 0.8)], op: [0, d / 2 + 0.5], ein: [0, d / 2], aus: [0, d / 2] };
      },
      technik: () => ({ kw: 0, volt: 0, anlauf: 1, luft: 0, db: 0, kg: 0, preis: [0, 0], quelle: 'vorhanden' }),
    },
  };
  // o cleaned up: only the choices the type has, only values there are, nothing that is as today
  // (typ: a kind, or a piece of its own { wahl, o } – a bench has the measures it was built with)
  // (g: the size it really has, when that is not the model's; alles: everything there is, the same as today too)
  function optNorm(typ, o, g, alles) {
    const T = typeof typ === 'string' ? TYP[typ] : typ,
      out = {};
    if (!T || !T.wahl || !o || typeof o !== 'object') return out;
    const ist = Object.assign({}, T.o, g);
    for (const [k, W] of Object.entries(T.wahl))
      if (W.werte.includes(o[k]) && (alles || o[k] !== ist[k])) out[k] = o[k];
    return out;
  }
  const voll = (typ, o) => Object.assign({}, (typeof typ === 'string' ? TYP[typ] : typ)?.o, o);
  // the measures a bench of today can take (m): its own among them
  function bankWahl({ w, d, h }) {
    const mit = (L, v) => [...new Set([...L, v])].sort((a, b) => a - b);
    return {
      w: { name: 'Länge', einheit: 'm', werte: mit([0.8, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3], w) },
      d: { name: 'Tiefe', einheit: 'm', werte: mit([0.5, 0.6, 0.7, 0.8, 0.9], d) },
      h: { name: 'Höhe', einheit: 'm', werte: mit([0.76, 0.82, 0.86, 0.9, 0.94, 1], h) },
    };
  }
  // ---------------- electricity ----------------
  // L: the list (WPLATZ.liste()); → { gibt, volt, saetze: [plain sentences] } – what the generator carries at the same time, what needs three phases,
  // whether the dust extraction draws enough. A machine draws kw while it works and `anlauf` times that for a moment when it starts.
  const de1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
  function strom(L) {
    const S = L.filter(E => !E.weg && E.technik),
      quelle = S.find(E => E.technik.gibt),
      M = S.filter(E => E.technik.kw > 0),
      dreh = M.filter(E => E.technik.volt === 400),
      einph = M.filter(E => E.technik.volt === 230).sort((a, b) => b.technik.kw - a.technik.kw),
      saetze = [],
      nenne = A => (A.length > 2 ? A.slice(0, 2).join(', ') + ` und ${A.length - 2} weitere` : A.join(' und '));
    if (!M.length) return { gibt: quelle ? quelle.technik.gibt : 0, saetze };
    const gibt = quelle ? quelle.technik.gibt : 0;
    if (gibt) {
      const allein = einph
        .filter(E => E.technik.kw * Math.min(E.technik.anlauf || 1, 2.2) > gibt * 1.35)
        .map(E => E.name);
      let zugleich = null;
      for (let i = 0; i < einph.length && !zugleich; i++)
        for (let k = i + 1; k < einph.length; k++)
          if (einph[i].technik.kw + einph[k].technik.kw > gibt) {
            zugleich = [einph[i], einph[k]];
            break;
          }
      if (allein.length)
        saetze.push(`Das Aggregat gibt ${de1(gibt)} kW: Für ${nenne(allein)} ist es beim Anlaufen zu schwach.`);
      if (zugleich)
        saetze.push(
          `Das Aggregat gibt ${de1(gibt)} kW. ${zugleich[0].name} und ${zugleich[1].name} brauchen zusammen ${de1(zugleich[0].technik.kw + zugleich[1].technik.kw)} kW – nacheinander einschalten.`
        );
      else if (!allein.length && einph.length)
        saetze.push(`Das Aggregat gibt ${de1(gibt)} kW, das reicht für alle Maschinen mit 230 Volt.`);
    } else if (einph.length)
      saetze.push(
        `Kein Aggregat in der Werkstatt: ${nenne(einph.map(E => E.name))} ${einph.length > 1 ? 'brauchen' : 'braucht'} einen Anschluss vom Haus.`
      );
    if (dreh.length)
      saetze.push(
        `${nenne(dreh.map(E => E.name))} ${dreh.length > 1 ? 'brauchen' : 'braucht'} Drehstrom (400 Volt), den gibt das Aggregat nicht.`
      );
    // dust: one machine is sucked at a time; through hoses about half of what a fan blows free arrives
    const saug = S.filter(E => E.technik.foerdert > 0).sort((a, b) => b.technik.foerdert - a.technik.foerdert)[0],
      staub = M.filter(E => E.technik.luft > 0).sort((a, b) => b.technik.luft - a.technik.luft)[0];
    if (saug && staub && saug.technik.foerdert * 0.5 < staub.technik.luft)
      saetze.push(
        `Die Absaugung ist für ${staub.name} zu klein: Es kommen etwa ${Math.round((saug.technik.foerdert * 0.5) / 50) * 50} von ${Math.round(staub.technik.luft / 50) * 50} m³ Luft je Stunde an.`
      );
    else if (!saug && staub) saetze.push(`Keine Absaugung. ${staub.name}: Maske tragen und nach der Arbeit fegen.`);
    return { gibt, saetze };
  }
  // ---------------- what stands in the way ----------------
  // E: { key, name, x, y, az, w, d, frei: [outline …], freiR: [{ art, r }], weg } as WPLATZ.liste() has them.
  // which side of its machine an area lies on (it begins at the machine's edge), how deep it is
  function seite(r, w, d) {
    const L = { vorn: r[2] - d / 2, hinten: -r[3] - d / 2, rechts: r[0] - w / 2, links: -r[1] - w / 2 };
    const s = Object.keys(L).reduce((a, b) => (L[b] > L[a] ? b : a));
    return { s, tief: s === 'vorn' || s === 'hinten' ? r[3] - r[2] : r[1] - r[0] };
  }
  const koerper = E => viereck(E, [-E.w / 2, E.w / 2, -E.d / 2, E.d / 2]);
  // what stands in area r of A: how much of its depth is left in front of the outline Q – null: nothing in the way
  function rest(A, r, Q) {
    const { s, tief } = seite(r, A.w, A.d),
      P = schnittVon(
        Q.map(p => lokal(A, p[0], p[1])),
        [
          [r[0], r[2]],
          [r[1], r[2]],
          [r[1], r[3]],
          [r[0], r[3]],
        ]
      );
    if (P.length < 3 || flaeche(P) < 0.02) return null;
    const quer = s === 'vorn' || s === 'hinten' ? 0 : 1,
      q = P.map(p => p[quer]),
      breit = Math.max(...q) - Math.min(...q);
    if (breit < 0.12) return null;
    const t = P.map(p =>
      s === 'vorn' ? p[1] - r[2] : s === 'hinten' ? r[3] - p[1] : s === 'rechts' ? p[0] - r[0] : r[1] - p[0]
    );
    return { s, tief, frei: Math.max(0, Math.min(...t)), breit };
  }
  const cm = v => Math.round((v * 100) / 5) * 5 + ' cm';
  const DAVOR = { vorn: 'davor', hinten: 'dahinter', rechts: 'daneben', links: 'daneben' };
  // L: everything that stands there → [{ key, mit, art: 'eng', was, text }], the worst first for each piece
  // the closed sides of a building G { x, y, az, l, d (inside), offen: ['n' front, 's' back, 'o', 'w'] } as thin slabs just outside its inner faces
  function waende(G) {
    const W = [],
      t = 0.12,
      hu = G.l / 2 + 0.02 + t / 2,
      hv = G.d / 2 + 0.02 + t / 2;
    for (const [s, u, v, w, d] of [
      ['n', 0, hv, G.l, t],
      ['s', 0, -hv, G.l, t],
      ['o', hu, 0, t, G.d],
      ['w', -hu, 0, t, G.d],
    ])
      if (!(G.offen || []).includes(s)) {
        const p = welt(G, u, v);
        W.push({ key: 'wand', name: 'Wand', wand: true, x: p[0], y: p[1], az: G.az, w, d });
      }
    return W;
  }
  // W: the walls round them (waende), which stand in the way but are asked nothing themselves
  function eng(L, W = []) {
    const out = [],
      // (R: how far its body and its areas reach from its middle, r: its body alone)
      mach = E => ({
        E,
        P: koerper(E),
        r: Math.hypot(E.w, E.d) / 2,
        R: (E.freiR || []).reduce(
          (m, q) => Math.max(m, Math.hypot(Math.max(-q.r[0], q.r[1]), Math.max(-q.r[2], q.r[3]))),
          Math.hypot(E.w, E.d) / 2
        ),
      }),
      S = L.filter(E => !E.weg).map(mach),
      M = W.map(mach);
    for (const a of S) {
      const T = [];
      for (const b of [...S, ...M]) {
        if (a === b || Math.hypot(a.E.x - b.E.x, a.E.y - b.E.y) > a.R + b.r) continue;
        const f = schnitt(a.P, b.P),
          wand = !!b.E.wand,
          weg = wand ? '' : ` Im Weg: ${b.E.name}.`;
        if (f > 0.03) {
          T.push({
            mit: b.E.key,
            was: 'koerper',
            n: 10 + f,
            text: wand ? `${a.E.name} steht in der Wand.` : `${a.E.name} und ${b.E.name} stehen ineinander.`,
          });
          continue;
        }
        for (const q of a.E.freiR || []) {
          const R = rest(a.E, q.r, b.P);
          if (!R) continue;
          const fehlt = R.tief - R.frei;
          if (q.art === 'person' && R.frei < Math.min(0.6, R.tief))
            T.push({
              mit: b.E.key,
              was: 'person',
              n: 5 + fehlt,
              text: `${a.E.name}: ${DAVOR[R.s]} bleiben nur ${cm(R.frei)} zum Stehen${wand ? ', dann kommt die Wand' : ''}.${weg}`,
            });
          else if ((q.art === 'ein' || q.art === 'aus') && fehlt > 0.25)
            T.push({
              mit: b.E.key,
              was: q.art,
              n: 1 + fehlt,
              text: `${a.E.name}: Langes Holz stößt ${q.art === 'ein' ? 'beim Zuführen' : 'am Auslauf'} nach ${cm(R.frei)} an${wand ? ' die Wand' : ''}.${weg}`,
            });
          else if (q.art === 'tuer' && fehlt > 0.1)
            T.push({
              mit: b.E.key,
              was: 'tuer',
              n: 3 + fehlt,
              text: `${a.E.name}: Die Tür geht nicht auf${wand ? ', die Wand ist im Weg' : ''}.${weg}`,
            });
        }
      }
      T.sort((p, q) => q.n - p.n);
      for (const t of T) out.push({ key: a.E.key, mit: t.mit, art: 'eng', was: t.was, text: t.text });
    }
    return out;
  }
  // ---------------- a free place ----------------
  // for a piece (w, d, freiR) among L, in the outline H (or anywhere round nahe): the nearest one without anything in the way, else null
  function suche(E, L, H, nahe, o = {}) {
    const S = L.filter(q => !q.weg && q.key !== E.key).map(q => ({
        P: koerper(q),
        // where a person stands at the others is kept free too
        F: (q.freiR || []).filter(r => r.art === 'person').map(r => viereck(q, r.r)),
      })),
      az0 = Number.isFinite(o.az) ? o.az : 0,
      R = o.weit || 6,
      n = Math.ceil(R / 0.25);
    let best = null;
    for (let i = -n; i <= n; i++)
      for (let k = -n; k <= n; k++) {
        const x = nahe[0] + i * 0.25,
          y = nahe[1] + k * 0.25,
          weg = Math.hypot(i, k) * 0.25;
        if (weg > R || (best && weg >= best.n)) continue;
        for (let q = 0; q < 4; q++) {
          const P = { x, y, az: n360(az0 + q * 90) },
            m = weg + q * 0.05;
          if (best && m >= best.n) continue;
          const K = viereck(P, [-E.w / 2, E.w / 2, -E.d / 2, E.d / 2]);
          if (H && !K.every(p => innen(p, H))) continue;
          if (S.some(s => schnitt(K, s.P) > 0.005 || s.F.some(f => schnitt(K, f) > 0.12))) continue;
          const pers = (E.freiR || []).filter(r => r.art === 'person').map(r => viereck(P, r.r));
          if (pers.some(f => S.some(s => schnitt(f, s.P) > 0.12))) continue;
          best = { n: m, x: r2(x), y: r2(y), az: P.az };
        }
      }
    return best && { x: best.x, y: best.y, az: best.az };
  }
  // ---------------- „Gute Aufstellung“ ----------------
  // L: what stands there (WPLATZ.liste()), G: the building (WPLATZ.gebaeude(): x, y, az along its length, l, d, offen) → { key: { x, y, az } } of what moves.
  // Everything is reckoned in the building's own frame with quarter turns, so every area is an upright rectangle and a place is judged in a microsecond.
  // Benches and cabinets go with their backs to a closed wall, in the order of the work along it; machines stand free, with room for the person and for long
  // wood; what makes noise and fumes or takes whole logs stays outside, where it stands, unless something is in its way.
  //   ordne(L, G, { draussen: (x, y) => ok }) → a generator: one piece placed per step (the page draws in between), the result as its return value
  const DRAUSSEN = new Set(['ws-blockbandsaege', 'ws-aggregat', 'ws-lager']);
  const WAND = new Set(['leim', 'oel', 'regal', 'neben', 'lager']);
  function* ordne(L, G, o = {}) {
    const P0 = { x: G.x, y: G.y, az: G.az },
      hu = G.l / 2,
      hv = G.d / 2,
      zu = s => !(G.offen || []).includes(s), // n: front (+v), s: back, o: +u, w: −u
      // a rectangle [x0, x1, y0, y1] of a piece standing at u, v, turned by q quarter turns, in the building's frame
      legt = (r, u, v, q) => {
        const [a, b, c, d] = r;
        return q === 0
          ? [u + a, u + b, v + c, v + d]
          : q === 1
            ? [u - d, u - c, v + a, v + b]
            : q === 2
              ? [u - b, u - a, v - d, v - c]
              : [u + c, u + d, v - b, v - a];
      },
      flaeche2 = (A, B) =>
        Math.max(0, Math.min(A[1], B[1]) - Math.max(A[0], B[0])) *
        Math.max(0, Math.min(A[3], B[3]) - Math.max(A[2], B[2])),
      raus = (A, w) => (A[1] - A[0]) * (A[3] - A[2]) - flaeche2(A, w);
    const innen = [-hu, hu, -hv, hv],
      tore = G.tore || []; // before and behind a gate nothing stands: [x0, x1, y0, y1] in the building's frame
    // what takes part: with its body and its areas; the ones outside keep their place
    const S = L.filter(E => !E.weg).map(E => {
      const p = lokal(P0, E.x, E.y),
        // (a table or a barrow that stands outside today is there for a reason: only what runs on electricity comes in)
        fest =
          DRAUSSEN.has(E.typ) ||
          E.name === 'Schubkarre' ||
          (!(E.technik && E.technik.volt) && (Math.abs(p[0]) > hu + 0.25 || Math.abs(p[1]) > hv + 0.25)),
        q0 = ((Math.round((G.az - E.az) / 90) % 4) + 4) % 4,
        T = {
          E,
          fest,
          wand: WAND.has(E.rang) || (E.rang === 'leim' && E.typ === 'ws-werkbank'),
          // (huelle: what hangs over its body, a tarpaulin)
          k: ((h = E.huelle || 0) => [-E.w / 2 - h, E.w / 2 + h, -E.d / 2 - h, E.d / 2 + h])(),
          fl: (E.freiR || []).map(f => ({ art: f.art, r: f.r })),
          u: p[0],
          v: p[1],
          q: q0,
          genau: null, // (stands as it stood: any heading)
        };
      T.setz = (u, v, q) => {
        T.u = u;
        T.v = v;
        T.q = q;
        T.K = legt(T.k, u, v, q);
        T.F = T.fl.map(f => ({ art: f.art, R: legt(f.r, u, v, q) }));
      };
      T.setz(T.u, T.v, T.q);
      T.unten = T.fest ? 2 : 0;
      return T;
    });
    const rang = r => (RANG.indexOf(r) < 0 ? RANG.length : RANG.indexOf(r)),
      drin = S.filter(T => !T.fest).sort((a, b) => rang(a.E.rang) - rang(b.E.rang) || a.u - b.u);
    // where along the length each comes by the order of the work; the wood comes from the side the store stands on
    const lager = S.find(T => T.E.rang === 'lager'),
      von = lager && lager.u > 0 ? -1 : 1,
      folge = drin.filter(T => T.E.rang !== 'neben');
    folge.forEach((T, i) => (T.soll = von * (-hu + ((i + 0.5) / folge.length) * 2 * hu)));
    const kosten = (T, u, v, q, stehen) => {
      const K = legt(T.k, u, v, q),
        M = [K[0] - 0.04, K[1] + 0.04, K[2] - 0.04, K[3] + 0.04];
      let c = raus(K, innen) * 60;
      for (const Z of stehen) c += flaeche2(M, Z.K) * 120;
      for (const Z of tore) c += flaeche2(K, Z) * 25;
      if (c > 30) return c + 100;
      for (const f of T.fl) {
        const R = legt(f.r, u, v, q),
          g = f.art === 'person' || f.art === 'tuer' ? 40 : 5;
        for (const Z of stehen) c += flaeche2(R, Z.K) * g;
        // through a closed wall nobody walks and no board goes
        if (f.art === 'person') {
          if (zu('s')) c += Math.max(0, -hv - R[2]) * (R[1] - R[0]) * 40;
          if (zu('n')) c += Math.max(0, R[3] - hv) * (R[1] - R[0]) * 40;
          if (zu('w')) c += Math.max(0, -hu - R[0]) * (R[3] - R[2]) * 40;
          if (zu('o')) c += Math.max(0, R[1] - hu) * (R[3] - R[2]) * 40;
        } else {
          if (zu('s')) c += Math.max(0, -hv - R[2]) * (R[1] - R[0]) * 6;
          if (zu('n')) c += Math.max(0, R[3] - hv) * (R[1] - R[0]) * 6;
          if (zu('w')) c += Math.max(0, -hu - R[0]) * (R[3] - R[2]) * 6;
          if (zu('o')) c += Math.max(0, R[1] - hu) * (R[3] - R[2]) * 6;
        }
      }
      for (const Z of stehen)
        for (const f of Z.F) c += flaeche2(K, f.R) * (f.art === 'person' || f.art === 'tuer' ? 40 : 5);
      if (T.wand) {
        // its back at a closed wall: q 0 looks to the front (back wall), 2 to the back, 1 to −u (stands at the +u end), 3 to +u
        const d =
          q === 0
            ? zu('s')
              ? K[2] + hv
              : 9
            : q === 2
              ? zu('n')
                ? hv - K[3]
                : 9
              : q === 1
                ? zu('o')
                  ? hu - K[1]
                  : 9
                : zu('w')
                  ? K[0] + hu
                  : 9;
        c += Math.abs(d - 0.03) * 5;
      }
      if (T.soll !== undefined) c += Math.abs(u - T.soll) * (T.wand ? 0.8 : 1.6);
      return c;
    };
    // Several ways to begin – walls first, machines first, the large first, from the other end –, three rounds each; the best of them, and today's own layout
    // when nothing is better
    const war = new Map(S.map(T => [T, { u: T.u, v: T.v, q: T.q }])),
      da = S.filter(T => T.fest),
      summe = () =>
        drin.reduce(
          (c, T) =>
            c +
            kosten(
              T,
              T.u,
              T.v,
              T.q,
              S.filter(Z => Z !== T)
            ),
          0
        ),
      gross = T => (T.k[1] - T.k[0]) * (T.k[3] - T.k[2]),
      reihen = [
        [...drin.filter(T => T.wand), ...drin.filter(T => !T.wand)],
        [...drin.filter(T => !T.wand), ...drin.filter(T => T.wand)],
        drin.slice().sort((x, y) => gross(y) - gross(x)),
        drin.slice().reverse(),
      ];
    let bester = { c: summe() - 0.5, L: null };
    for (const reihe of reihen) {
      for (let runde = 0; runde < 3; runde++)
        for (const T of reihe) {
          const steht = runde ? S.filter(Z => Z !== T) : [...da, ...reihe.slice(0, reihe.indexOf(T))];
          let best = null;
          for (let q = 0; q < 4; q++) {
            const w = q % 2 ? T.k[3] - T.k[2] : T.k[1] - T.k[0],
              d = q % 2 ? T.k[1] - T.k[0] : T.k[3] - T.k[2],
              U = [],
              V = [];
            for (let u = -hu + w / 2 + 0.03; u <= hu - w / 2 - 0.029; u += 0.15) U.push(u);
            for (let v = -hv + d / 2 + 0.03; v <= hv - d / 2 - 0.029; v += 0.15) V.push(v);
            U.push(hu - w / 2 - 0.03);
            V.push(hv - d / 2 - 0.03);
            for (const u of U)
              for (const v of V) {
                const c = kosten(T, u, v, q, steht);
                if (!best || c < best.c - 1e-6) best = { c, u, v, q };
              }
          }
          if (best) T.setz(best.u, best.v, best.q);
          yield T.E.key;
        }
      const c = summe();
      if (c < bester.c) bester = { c, L: drin.map(T => [T, T.u, T.v, T.q]) };
    }
    for (const [T, u, v, q] of bester.L || drin.map(T => [T, war.get(T).u, war.get(T).v, war.get(T).q]))
      T.setz(u, v, q);
    // what stays outside makes room when the building or a machine now stands on it
    for (const T of S.filter(Z => Z.fest)) {
      const stoert = () =>
        tore.some(Z => flaeche2(T.K, Z) > 0.1) ||
        flaeche2(T.K, innen) > 0.4 * (T.E.typ === 'ws-blockbandsaege' ? 3 : 1) ||
        S.some(Z => Z !== T && flaeche2(T.K, Z.K) > 0.05);
      if (stoert()) {
        let best = null;
        for (let i = -28; i <= 28; i++)
          for (let k = -28; k <= 28; k++)
            for (let q = 0; q < 4; q++) {
              const u = i * 0.4,
                v = k * 0.4,
                weg = Math.hypot(u - T.u, v - T.v) + (q !== T.q ? 0.6 : 0);
              if (best && weg >= best.weg) continue;
              const K = legt(T.k, u, v, q);
              if (flaeche2([K[0] - 0.3, K[1] + 0.3, K[2] - 0.3, K[3] + 0.3], innen) > 0.01) continue;
              if (tore.some(Z => flaeche2(K, Z) > 0.01)) continue;
              if (
                S.some(
                  Z =>
                    Z !== T && (flaeche2(K, Z.K) > 0.001 || Z.F.some(f => f.art === 'person' && flaeche2(K, f.R) > 0.1))
                )
              )
                continue;
              const p = welt(P0, u, v);
              if (
                o.draussen &&
                ![
                  [K[0], K[2]],
                  [K[1], K[2]],
                  [K[1], K[3]],
                  [K[0], K[3]],
                ].every(e => o.draussen(...welt(P0, e[0], e[1])))
              )
                continue;
              best = { weg, u, v, q, p };
            }
        if (best) T.setz(best.u, best.v, best.q);
      }
      yield T.E.key;
    }
    const neu = {};
    for (const T of S) {
      const w = war.get(T),
        p = welt(P0, T.u, T.v);
      if (Math.hypot(w.u - T.u, w.v - T.v) < 0.04 && w.q === T.q) continue;
      // (a piece moved keeps to the building's axes)
      neu[T.E.key] = { x: r2(p[0]), y: r2(p[1]), az: n360(G.az - T.q * 90) };
    }
    return neu;
  }
  return {
    GR,
    n360,
    r2,
    klemm,
    welt,
    lokal,
    viereck,
    flaeche,
    schnitt,
    innen,
    abstand,
    RANG,
    SAEGE,
    TYP,
    optNorm,
    voll,
    bankWahl,
    strom,
    waende,
    seite,
    koerper,
    rest,
    eng,
    suche,
    ordne,
  };
})();
if (typeof window !== 'undefined') window.WPREIN = WPREIN;
