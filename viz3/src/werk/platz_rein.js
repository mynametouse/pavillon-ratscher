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
//   WPREIN.optNorm(typ, o)  only what differs from today, only values there are → {} for none
//   WPREIN.eng(L)           what stands in the way of what: one plain sentence each        WPREIN.suche(E, L, H, nahe)   the nearest free place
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
        stand: {
          name: 'Steht auf',
          werte: ['kloetze', 'fuesse', 'fahrgestell'],
          namen: { kloetze: 'Holzklötzen', fuesse: 'Stahlfüßen', fahrgestell: 'Fahrgestell' },
        },
      },
      masse: o => ({ w: o.l, d: 1.9, h: 1.95 }),
      frei(o) {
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
      technik: o => ({
        kw: o.antrieb === 'strom' ? 5.5 : 0,
        volt: o.antrieb === 'strom' ? 400 : 0,
        anlauf: o.antrieb === 'strom' ? 3 : 1,
        luft: 0,
        db: 95,
        kg: Math.round(260 + o.l * 32),
        preis: [3500, 9000],
        quelle,
      }),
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
      // what it gives (the text at the generator says 2.8 kW: garden/garage_play.js)
      technik: () => ({ kw: 0, gibt: 2.8, volt: 230, anlauf: 1, luft: 0, db: 95, kg: 45, preis: [350, 900], quelle }),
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
  function optNorm(typ, o) {
    const T = TYP[typ],
      out = {};
    if (!T || !T.wahl || !o || typeof o !== 'object') return out;
    for (const [k, W] of Object.entries(T.wahl)) if (W.werte.includes(o[k]) && o[k] !== T.o[k]) out[k] = o[k];
    return out;
  }
  const voll = (typ, o) => Object.assign({}, TYP[typ] && TYP[typ].o, o);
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
  function eng(L) {
    const out = [],
      S = L.filter(E => !E.weg).map(E => ({ E, P: koerper(E) }));
    for (const a of S) {
      const T = [];
      for (const b of S) {
        if (a === b) continue;
        const f = schnitt(a.P, b.P);
        if (f > 0.03) {
          T.push({ mit: b.E.key, was: 'koerper', n: 10 + f, text: `${a.E.name} und ${b.E.name} stehen ineinander.` });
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
              text: `${a.E.name}: ${DAVOR[R.s]} bleiben nur ${cm(R.frei)} zum Stehen – ${b.E.name} steht im Weg.`,
            });
          else if ((q.art === 'ein' || q.art === 'aus') && fehlt > 0.25)
            T.push({
              mit: b.E.key,
              was: q.art,
              n: 1 + fehlt,
              text: `${a.E.name}: Langes Holz stößt ${q.art === 'ein' ? 'beim Zuführen' : 'am Auslauf'} nach ${cm(R.frei)} an ${b.E.name}.`,
            });
          else if (q.art === 'tuer' && fehlt > 0.1)
            T.push({
              mit: b.E.key,
              was: 'tuer',
              n: 3 + fehlt,
              text: `${a.E.name}: Die Tür geht nicht auf – ${b.E.name} steht davor.`,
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
    seite,
    koerper,
    rest,
    eng,
    suche,
  };
})();
if (typeof window !== 'undefined') window.WPREIN = WPREIN;
