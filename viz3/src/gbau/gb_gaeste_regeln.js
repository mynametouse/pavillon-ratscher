// ===================== natur-gaeste 2: what a garden party tells about a garden (GBGAREGELN, pure) =====================
// After the party (gb_gaeste_rein.js) five plain findings: what was measured while they walked, sat and queued, what the plan says (seats, widths),
// where the sun stands at four in the afternoon and how loud it is at the neighbours'. Each { k, lv: 'fehlt' | 'hinweis' | 'gut', titel, text, ort: [x, y] | null,
// r, abhilfe: { art, name, … } | null }. A remedy is only offered where one click really helps:
//   { art: 'bank', n, bei: [x, y] }   seats beside a place        { art: 'breiter', id, b }     a path of the draft made wider
//   { art: 'schirm', bei: [x, y] }    a sunshade at the seats     { art: 'tisch', bei: [x, y] } a second table for the food
//   { art: 'licht', L: [[x, y] …] }   lanterns along the way to the gate
//   { art: 'klo', typ, bei }          a toilet of the plan            { art: 'mietklo', bei }     a hired one, for the party only
//   { art: 'grill', bei }             a bigger grill                  { art: 'dach', n, bei }     an open roof
//   GBGAREGELN.befunde(F, o) → [five findings]      o: { sonne(x, y) → true in the sun at four, nachbarn: [{ name, x, y }], lampen: [[x, y] …], klotyp: the plan's
//                                                   toilet if it knows one, alle: true → every finding, the five that matter marked with oben }
//   GBGAREGELN.laut(quellen, x, y) → dB(A)          quellen: [{ x, y, lw }]
// Sources: the noise of people from VDI 3770 (talking: sound power 65 dB(A), raised voice 70, loud 75) and, for a child at play over a longer time, 78 dB(A) (Freizeitlärmstudie
// Sachsen, umwelt.sachsen.de), spread over the ground L = Lw − 20 lg(r) − 8; beside parked cars 3.05 m must stay free (§ 12 StVO as the courts read it: 2.55 m and 25 cm
// on each side, leaflet „Enge Straßenstelle“, portawestfalica.de); a grill: charcoal glows after 15 to 25 minutes (baur.de), a load of sausages about 12; the values to go by are those of the TA Lärm no. 6.1 for villages and mixed areas (60 dB(A) by day, 45 from 22 o'clock) –
// for a private party a yardstick, not a law. Two people side by side need 1.20 m of path (one alone 60 cm).
export const GBGAREGELN = (() => {
  const ZWEI = 1.2;
  const de = (v, n = 1) => v.toFixed(n).replace('.', ',');
  const WORT = [
    'kein',
    'ein',
    'zwei',
    'drei',
    'vier',
    'fünf',
    'sechs',
    'sieben',
    'acht',
    'neun',
    'zehn',
    'elf',
    'zwölf',
  ];
  const ESSEN = { Salate: 'Salat und etwas vom Grill', 'Torte und Salate': 'Torte, Salat und etwas vom Grill' };
  const zahl = n => WORT[n] || String(n);
  // „einmal“, „zweimal“ … „15-mal“
  const mal = n => (n < WORT.length ? WORT[n] + 'mal' : n + '-mal');
  const gross = t => t.charAt(0).toUpperCase() + t.slice(1);
  const mittel = L => [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length];
  function laut(Q, x, y) {
    let s = 0;
    for (const q of Q) s += Math.pow(10, (q.lw - 20 * Math.log10(Math.max(1, Math.hypot(q.x - x, q.y - y))) - 8) / 10);
    return s > 0 ? 10 * Math.log10(s) : 0;
  }
  // the seats that count: no swing, no tub, nothing inside a house
  const sitzplaetze = N => N.sitze.filter(s => s.art === 'sitzen' && !s.innen);
  // where the party was: the middle of what was used most
  function mitte(F) {
    const P = [];
    for (const s of F.N.sitze) for (let i = 0; i < Math.min(3, s.mal); i++) P.push([s.x, s.y]);
    P.push(...F.mess.runden);
    if (F.tisch) P.push([F.tisch.x, F.tisch.y]);
    return P.length ? mittel(P) : F.N.W.zugang[F.N.W.zugang.length - 1];
  }
  function befunde(F, o = {}) {
    const N = F.N,
      W = N.W,
      M = F.mess,
      n = F.n,
      L = [],
      zu = (w, k, lv, titel, text, ort, r = 1.6, abhilfe = null) => L.push({ w, k, lv, titel, text, ort, r, abhilfe });
    const S = sitzplaetze(N),
      m = mitte(F);
    // ---- seats ----
    const fehlt = n - S.length;
    if (!S.length)
      zu(
        100,
        'sitze',
        'fehlt',
        'Nirgends zum Hinsetzen',
        `${gross(zahl(n))} Gäste, aber kein einziger Sitzplatz im Freien. Sie standen oder saßen im Gras.`,
        m,
        2.4,
        { art: 'bank', name: 'Sitzplatz dazustellen', n, bei: m }
      );
    else if (fehlt > 0)
      zu(
        70 + fehlt * 3,
        'sitze',
        'fehlt',
        `${gross(zahl(fehlt))} ${fehlt === 1 ? 'Sitzplatz fehlt' : 'Sitzplätze fehlen'}`,
        `${zahl(S.length) === 'ein' ? 'Ein Sitzplatz' : gross(zahl(S.length)) + ' Sitzplätze'} für ${zahl(n)} Gäste. ${M.sitz.ohneWer.size ? (M.sitz.ohneWer.size === 1 ? 'Einer' : gross(zahl(M.sitz.ohneWer.size))) + (M.sitz.ohneWer.size === 1 ? ' wollte sich setzen und fand' : ' wollten sich setzen und fanden') + ' nichts frei.' : 'Alle zugleich können nicht sitzen, zum Beispiel beim Essen.'}`,
        mittel(S.map(s => [s.x, s.y])),
        2.2,
        {
          art: 'bank',
          name: fehlt > 2 ? 'Sitzplatz dazustellen' : 'Bank dazustellen',
          n: fehlt,
          bei: mittel(S.map(s => [s.x, s.y])),
        }
      );
    else
      zu(
        22,
        'sitze',
        'gut',
        'Genug Plätze für alle',
        `${gross(zahl(S.length))} Sitzplätze für ${zahl(n)} ${n === 1 ? 'Gast' : 'Gäste'}, höchstens ${zahl(M.sitz.max)} waren zugleich besetzt.`,
        mittel(S.map(s => [s.x, s.y])),
        2.2
      );
    // ---- paths too narrow for two ----
    const eng = W.wege
      .map((w, i) => ({ w, i, m: M.weg[i] }))
      .filter(q => q.m.mal >= Math.max(3, n / 2) && q.w.b < ZWEI - 0.01)
      .sort((a, b) => b.m.eng * 5 + b.m.mal - (a.m.eng * 5 + a.m.mal));
    if (eng.length) {
      const q = eng[0],
        g = q.w.L[Math.floor(q.w.L.length / 2)],
        wo = q.m.orte.length ? q.m.orte[Math.floor(q.m.orte.length / 2)] : g;
      zu(
        48 + Math.min(20, q.m.eng * 4) + (n > 4 ? 6 : 0),
        'weg',
        'hinweis',
        'Weg zu schmal für zwei',
        `„${q.w.name}“ ist ${de(q.w.b, 2)} m breit, für zwei nebeneinander braucht es 1,20 m. ${q.m.eng ? `${gross(mal(q.m.eng))} musste einer zur Seite treten.` : `${gross(mal(q.m.mal))} ging hier jemand, alle hintereinander.`}`,
        wo,
        1.4,
        q.w.id != null && q.w.breiter
          ? { art: 'breiter', name: 'Weg auf 1,30 m verbreitern', id: q.w.id, b: 1.3 }
          : null
      );
    } else if (W.wege.some((w, i) => M.weg[i].mal > 2)) {
      const i = M.weg.reduce((b, q, j) => (q.mal > M.weg[b].mal ? j : b), 0),
        w = W.wege[i];
      if (w.b >= ZWEI)
        zu(
          15,
          'weg',
          'gut',
          'Der Hauptweg trägt',
          `„${w.name}“ wurde ${mal(M.weg[i].mal)} benutzt und ist mit ${de(w.b, 2)} m breit genug für zwei.`,
          w.L[Math.floor(w.L.length / 2)],
          1.4
        );
    }
    // ---- where they got stuck, the queue ----
    let st = null,
      sm = 0;
    for (const [k, v] of M.stau) {
      const [x, y] = k.split(',').map(Number);
      // (with the cells around it)
      let s = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) s += M.stau.get(x + i + ',' + (y + j)) || 0;
      if (s > sm && Math.hypot(x + 0.5 - W.zugang[0][0], y + 0.5 - W.zugang[0][1]) > 2.5) {
        sm = s;
        st = [x + 0.5, y + 0.5];
      }
      void v;
    }
    const tisch = F.tisch && [F.tisch.x, F.tisch.y];
    if (tisch && (M.schlange.max >= 3 || M.schlange.s > 45)) {
      zu(
        50 + M.schlange.max * 3,
        'schlange',
        'hinweis',
        'Schlange am Essen',
        `Bis zu ${zahl(M.schlange.max)} standen zugleich am Tisch an. Ein zweiter Tisch an anderer Stelle verteilt sie.`,
        tisch,
        1.8,
        { art: 'tisch', name: 'Zweiten Tisch dazustellen', bei: tisch }
      );
    } else if (st && sm > 14)
      zu(
        44 + Math.min(20, sm / 4),
        'eng',
        'hinweis',
        'Hier wird es eng',
        `An dieser Stelle kamen Gäste nicht aneinander vorbei und warteten zusammen etwa ${Math.round(sm)} Sekunden. Einen halben Meter mehr Platz lassen.`,
        st,
        1.4
      );
    // ---- the sun at four ----
    if (F.D.von <= 16 * 60 + 30 && o.sonne && S.length) {
      const inS = S.filter(s => o.sonne(s.x, s.y));
      if (inS.length > S.length * 0.5) {
        const b = mittel(inS.map(s => [s.x, s.y])),
          c = inS.reduce((a, s) => (Math.hypot(s.x - b[0], s.y - b[1]) < Math.hypot(a.x - b[0], a.y - b[1]) ? s : a));
        zu(
          58,
          'schatten',
          'hinweis',
          'Um vier in der prallen Sonne',
          `${inS.length === S.length ? (S.length === 1 ? 'Der Sitzplatz liegt' : 'Alle Sitzplätze liegen') : `${gross(zahl(inS.length))} von ${zahl(S.length)} Sitzplätzen liegen`} im Juni um 16 Uhr ohne Schatten. Ein Schirm hilft sofort, ein Baum in zehn Jahren.`,
          [c.x, c.y],
          1.8,
          { art: 'schirm', name: 'Sonnenschirm aufstellen', bei: [c.x, c.y] }
        );
      } else
        zu(
          18,
          'schatten',
          'gut',
          'Schatten am Nachmittag',
          `${inS.length ? gross(zahl(S.length - inS.length)) + ' von ' + zahl(S.length) : 'Alle'} Sitzplätze${inS.length ? 'n' : ''} liegen im Juni um 16 Uhr im Schatten.`,
          mittel(S.map(s => [s.x, s.y])),
          1.8
        );
    }
    // ---- places nobody uses ----
    const leer = [];
    W.plaetze.forEach((p, i) => {
      if (M.platz[i] < 4) leer.push({ name: p.name, ort: mittel(p.P), g: 'platz' });
    });
    const gr = new Map();
    for (const s of N.sitze) {
      if (s.innen || s.art === 'baden') continue;
      const q = gr.get(s.gr) || { name: s.name, mal: 0, P: [] };
      q.mal += s.mal;
      q.P.push([s.x, s.y]);
      gr.set(s.gr, q);
    }
    for (const q of gr.values()) if (!q.mal) leer.push({ name: q.name, ort: mittel(q.P), g: 'sitz' });
    if (leer.length) {
      leer.sort((a, b) => Math.hypot(b.ort[0] - m[0], b.ort[1] - m[1]) - Math.hypot(a.ort[0] - m[0], a.ort[1] - m[1]));
      const q = leer[0],
        d = Math.hypot(q.ort[0] - m[0], q.ort[1] - m[1]);
      zu(
        n >= 4 ? 40 : 20,
        'leer',
        'hinweis',
        'Hier war niemand',
        `„${q.name}“ blieb ${F.D.von >= 17 * 60 ? 'den ganzen Abend' : F.D.bis > 19 * 60 ? 'das ganze Fest über' : 'den ganzen Nachmittag'} leer${d > 8 ? `, ${Math.round(d)} m von den anderen entfernt` : ''}. ${d > 8 ? 'Ein Ort für ruhige Stunden zu zweit – oder näher heranholen.' : 'Vielleicht fehlt ein Tisch, Schatten oder ein Weg dorthin.'}`,
        q.ort,
        1.8
      );
    } else if (gr.size > 1)
      zu(14, 'leer', 'gut', 'Jeder Platz wurde genutzt', `Alle ${zahl(gr.size)} Sitzgruppen hatten Besuch.`, m, 2);
    // ---- the neighbours ----
    if (o.nachbarn && o.nachbarn.length) {
      const reden = M.reden / Math.max(1, F.s), // how many talk at the same time, on average
        toben = M.toben / Math.max(1, F.s), // … and how many children run about
        Q = [{ x: m[0], y: m[1], lw: F.D.laut + 10 * Math.log10(Math.max(0.5, reden)) }];
      if (toben > 0) Q.push({ x: m[0], y: m[1], lw: 78 + 10 * Math.log10(Math.max(0.05, toben)) });
      Q.push({ x: m[0], y: m[1], lw: M.moment.tanz && M.moment.tanz.ging ? 78 : 68 }); // the small radio, louder for the dance
      const b = o.nachbarn
          .map(q => ({ q, d: Math.hypot(q.x - m[0], q.y - m[1]), db: laut(Q, q.x, q.y) }))
          .sort((a, c) => c.db - a.db)[0],
        db = Math.round(b.db),
        spaet = F.D.bis > 22 * 60;
      const zuLaut = spaet ? db > 45 : db > 55;
      zu(
        zuLaut ? 56 : 30,
        'laut',
        zuLaut ? 'hinweis' : 'gut',
        zuLaut ? 'Bei den Nachbarn zu hören' : 'Leise genug für die Nachbarn',
        `Am nächsten Nachbarhaus (${Math.round(b.d)} m) kommen etwa ${db} dB an, ${db < 35 ? 'kaum mehr als ein Flüstern' : db < 46 ? 'wie ein leises Gespräch' : 'wie ein Gespräch nebenan'}. ${spaet ? `Ab 22 Uhr gelten 45 dB als Richtwert für Dörfer${zuLaut ? ' – dann lieber leiser oder Bescheid sagen.' : '.'}` : 'Tagsüber gelten 60 dB als Richtwert für Dörfer.'}`,
        [b.q.x, b.q.y],
        3
      );
      F.db = db;
    }
    // ---- the way home in the dark ----
    if (F.D.bis > 22 * 60 && !F.D.bett && o.lampen) {
      const w = W.heimweg || [];
      const dunkel = w.filter(p => !o.lampen.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 5));
      if (w.length && dunkel.length > w.length * 0.4)
        zu(
          46,
          'licht',
          'hinweis',
          'Dunkler Heimweg',
          `Um ${Math.floor(F.D.bis / 60)} Uhr gingen die letzten. Auf dem Weg zum Tor fehlt auf etwa ${Math.round((dunkel.length / w.length) * (W.heimLang || 0))} m das Licht.`,
          dunkel[Math.floor(dunkel.length / 2)],
          1.6,
          { art: 'licht', name: 'Laternen an den Weg stellen', L: dunkel }
        );
    }
    // ---- eaten? ----
    if (F.tisch) {
      const s = F.G.filter(a => a.gegessen).length;
      zu(
        s < n * 0.6 ? 42 : 12,
        'essen',
        s < n * 0.6 ? 'hinweis' : 'gut',
        s < n * 0.6 ? 'Nicht alle kamen ans Essen' : 'Alle sind satt geworden',
        s < n * 0.6
          ? `Nur ${zahl(s)} von ${zahl(n)} holten sich etwas. Der Tisch steht vielleicht zu weit weg oder zu eng.`
          : `${s === n ? 'Alle ' + zahl(n) : gross(zahl(s)) + ' von ' + zahl(n)} holten sich ${F.D.kessel ? 'Gulasch und Salat' : ESSEN[F.D.tisch] || F.D.tisch}.`,
        tisch,
        1.6
      );
    }
    if (M.weite) {
      const o2 = N.orte.filter(q => q.mal > 0).sort((a, b) => b.mal - a.mal)[0];
      if (o2)
        zu(
          16,
          'schoen',
          'gut',
          'Das haben sie sich angesehen',
          `„${o2.name}“ zog die meisten an. Zusammen gingen die Gäste ${de(M.weite / 1000, 1)} km durch den Garten.`,
          [o2.x, o2.y],
          1.8
        );
      else
        zu(
          8,
          'schoen',
          'hinweis',
          'Wenig zu sehen',
          'Unterwegs blieb niemand stehen. Ein Beet, ein kleiner Teich oder ein Rosenbogen am Weg gibt etwas zu schauen.',
          m,
          2
        );
    }
    klo(F, zu, m, o);
    ankunft(F, zu);
    grillen(F, zu, S);
    nacht(F, zu, m);
    wetter(F, zu, m);
    wegeKueche(F, zu);
    flaechen(F, zu, m);
    // what is missing first; of what is good at least one
    L.sort((a, b) => b.w - a.w);
    const gut = L.find(q => q.lv === 'gut'),
      T = L.slice(0, 5);
    if (gut && !T.includes(gut)) T[T.length - 1] = gut;
    for (const q of T) q.oben = true;
    return o.alle ? T.concat(L.filter(q => !q.oben)) : T;
  }
  // ---- the quiet place ----
  function klo(F, zu, m, o) {
    const K = F.mess.klo,
      n = F.n,
      B = (F.P0.busch || [])[0],
      lang = (F.D.bett || F.D.bis) - F.D.von;
    if (!F.klos.length) {
      if (!K.busch && !K.ohne && !K.haus && lang < 240) return;
      const wo = B ? [B.x, B.y] : m;
      zu(
        n >= 4 ? 64 + Math.min(20, n) : 38,
        'klo',
        n >= 4 && lang >= 180 ? 'fehlt' : 'hinweis',
        'Keine Toilette',
        `${K.busch ? `${gross(mal(K.busch))} verschwand jemand hinter den Büschen` : 'Ein stilles Örtchen gibt es im Plan nicht'}${K.kinder ? ', und die Kinder mussten sich gedulden' : ''}. Für ein Fest lässt sich ein Häuschen mieten, auf Dauer hilft eine Komposttoilette.`,
        wo,
        2,
        o.klotyp
          ? { art: 'klo', name: 'Toilette aufstellen', typ: o.klotyp, bei: wo }
          : { art: 'mietklo', name: 'Häuschen fürs Fest mieten', bei: wo }
      );
      return;
    }
    const S = F.klos[0],
      d = Math.round(Math.hypot(S.x - m[0], S.y - m[1])),
      ort = [S.q.x, S.q.y];
    if (K.max >= 3)
      zu(49 + K.max * 2, 'klo', 'hinweis', 'Schlange vor der Toilette', `${gross(zahl(K.max))} warteten zugleich. Bei ${zahl(n)} Gästen hilft ein zweites Häuschen – oder Geduld.`, ort, 1.8); // prettier-ignore
    else
      zu(d > 35 ? 36 : 19, 'klo', d > 35 ? 'hinweis' : 'gut', d > 35 ? 'Weiter Weg zur Toilette' : 'Die Toilette liegt richtig', `${gross(mal(K.mal))} benutzt, ${d} m vom Festplatz. ${d > 35 ? 'Im Dunkeln ist das weit – ein paar Laternen am Weg helfen.' : 'Nah genug und doch nicht mittendrin.'}`, ort, 1.8); // prettier-ignore
  }
  // ---- cars on the lane ----
  function ankunft(F, zu) {
    const K = F.mess.parken,
      St = F.N.W.strasse;
    if (!St) return;
    const A = F.autos.filter(q => !q.rad),
      wo = A.length ? [A[0].x, A[0].y] : F.N.W.zugang[0];
    if (K.ohne)
      zu(52, 'parken', 'hinweis', K.ohne === 1 ? 'Ein Auto fand keinen Platz' : `${gross(zahl(K.ohne))} Autos fanden keinen Platz`, `Am Weg vor dem Tor ist Platz für ${zahl(St.plaetze.length)} ${St.plaetze.length === 1 ? 'Auto' : 'Autos'}. Die Übrigen parkten im Dorf und kamen zu Fuß. Fahrgemeinschaften helfen, oder eine Absprache mit dem Bauern.`, wo, 3); // prettier-ignore
    else if (A.length) {
      const frei = St.b / 2 + St.plaetze[0].o - 0.9;
      zu(frei < 3.05 ? 54 : 13, 'parken', frei < 3.05 ? 'hinweis' : 'gut', frei < 3.05 ? 'Der Weg ist zugeparkt' : 'Platz für alle Autos', `${A.length === 1 ? 'Ein Auto stand' : gross(zahl(A.length)) + ' Autos standen'} am Feldrand, daneben ${frei < 3.05 ? 'blieben nur' : 'blieben'} ${de(frei, 2)} m frei. Traktor und Rettungswagen brauchen 3,05 m.`, wo, 3); // prettier-ignore
    }
  }
  // ---- how long the last one waits for his sausage, where the smoke goes ----
  function grillen(F, zu, S) {
    const g = F.grill;
    if (!g) return;
    const n = F.G.reduce((s, a) => s + (a.kind ? 1 : 2), 0),
      p = F.kohle.platz,
      r = Math.ceil(n / p),
      wo = [g.q.x, g.q.y],
      name = F.N.W.grill.name || 'Grill';
    if (F.D.kessel)
      zu(12, 'grill', 'gut', 'Ein Kessel für alle', `${gross(zahl(n))} Schüsseln auf einmal, zwei Stunden hing er dafür über dem Feuer. Wer rühren wollte, stand nie allein.`, wo, 1.6); // prettier-ignore
    else if (r >= 3)
      zu(47, 'grill', 'hinweis', 'Der Grill ist klein für so viele', `Auf den ${name} passen etwa ${p} Würste. Für ${n} Stück braucht es ${zahl(r)} Runden: Die Letzten essen gut ${(r - 1) * 12} Minuten nach den Ersten.`, wo, 1.6, F.N.W.grill.da ? null : { art: 'grill', name: 'Grillplatz dazustellen', bei: wo }); // prettier-ignore
    else zu(12, 'grill', 'gut', 'Der Grill reicht', `${n} Stück in ${r === 1 ? 'einer Runde' : zahl(r) + ' Runden'}, die Glut braucht vorher gut 20 Minuten.`, wo, 1.6); // prettier-ignore
    // most days the wind comes from the south-west (about 240°): its plume goes the other way
    const in_ = S.filter(s => {
      const d = Math.hypot(s.x - wo[0], s.y - wo[1]),
        w = ((((Math.atan2(s.x - wo[0], s.y - wo[1]) * 180) / Math.PI - 60) % 360) + 540) % 360;
      return d > 0.5 && d < 9 && Math.abs(w - 180) < 32;
    });
    if (S.length && in_.length > S.length * 0.4)
      zu(41, 'rauch', 'hinweis', 'Der Rauch zieht zu den Gästen', `Meist weht der Wind aus Südwesten. ${in_.length === S.length ? 'Alle Sitzplätze liegen' : gross(zahl(in_.length)) + ' von ' + zahl(S.length) + ' Sitzplätzen liegen'} dann im Rauch ${F.D.kessel ? 'des Feuers' : 'des Grills'}. Besser auf die andere Seite der Runde damit.`, wo, 2); // prettier-ignore
  }
  // ---- tents, beds ----
  function nacht(F, zu, m) {
    if (!F.D.bett) return;
    const B = F.mess.bett,
      z = F.zelte[0],
      wo = z ? [z.x, z.y] : m,
      wer = [B.zelt && `${zahl(B.zelt)} im Zelt`, B.haus && `${zahl(B.haus)} im Bett`].filter(Boolean).join(', ');
    if (B.auto + B.ohne)
      zu(57, 'schlafen', 'hinweis', 'Nicht für alle ein Schlafplatz', `${B.auto ? `${gross(zahl(B.auto))} ${B.auto === 1 ? 'schlief' : 'schliefen'} im Auto` : ''}${B.auto && B.ohne ? ', ' : ''}${B.ohne ? `${B.auto ? zahl(B.ohne) : gross(zahl(B.ohne))} ${B.ohne === 1 ? 'ging' : 'gingen'} noch in der Nacht nach Hause` : ''}. Für jedes weitere Zelt braucht es eine ebene freie Fläche von drei mal drei Metern.`, wo, 2.4); // prettier-ignore
    else if (wer) zu(20, 'schlafen', 'gut', 'Alle haben gut geschlafen', `${gross(wer)}. Die Zelte standen eben und weit genug vom Feuer.`, wo, 2.4); // prettier-ignore
  }
  // ---- a shower ----
  function wetter(F, zu, m) {
    const Q = F.mess.regen,
      D = F.N.W.dach || [];
    if (Q) {
      const n = Q.trocken + Q.nass;
      if (Q.nass)
        zu(60, 'regen', 'hinweis', 'Beim Schauer wurden sie nass', `${Q.trocken ? `${gross(zahl(Q.trocken))} von ${zahl(n)} fanden` : 'Niemand fand'} ein Dach. Ein offener Sitzpavillon oder ein Vordach am Haus rettet das nächste Fest.`, m, 2.2, { art: 'dach', name: 'Offenen Sitzpavillon dazustellen', n: Q.nass, bei: m }); // prettier-ignore
      else zu(21, 'regen', 'gut', 'Der Schauer stört nicht', `Alle ${zahl(n)} fanden ein Dach.`, D[0] || m, 2.2);
    } else if (!D.length && (F.D.bett || F.D.bis) - F.D.von >= 240 && !F.D.winter)
      zu(24, 'regen', 'hinweis', 'Kein Dach, falls es regnet', 'Im Garten gibt es keinen Platz, an dem alle einen Schauer abwarten können.', m, 2.2, { art: 'dach', name: 'Offenen Sitzpavillon dazustellen', n: F.n, bei: m }); // prettier-ignore
  }
  // ---- plates and bowls to and fro ----
  function wegeKueche(F, zu) {
    const K = F.mess.kueche,
      h = F.N.W.haus,
      w = Math.round(K.weit);
    if (!K.mal || !h || !w) return;
    if (w > 22)
      zu(37 + Math.min(12, (w - 22) / 3), 'kueche', 'hinweis', 'Weit bis zur Küche', `Vom Tisch bis zur Tür im ${h.name} sind es ${w} m. ${gross(mal(K.mal))} trug jemand Schüsseln und Teller hin und her. Ein Tablett hilft, ein Servierwagen oder ein Festplatz näher am Haus.`, [h.x, h.y], 2); // prettier-ignore
    else zu(11, 'kueche', 'gut', 'Kurzer Weg zur Küche', `${w} m vom Tisch bis zur Tür im ${h.name}, da bleibt der Kaffee heiß.`, [h.x, h.y], 2); // prettier-ignore
  }
  // ---- what they wanted to do and could not ----
  const FEHLT = {
    spiel: 'Kein Platz für Wikingerschach',
    foto: 'Zu eng fürs Gruppenfoto',
    tanz: 'Keine Tanzfläche',
    polonaise: 'Keine Runde für die Polonaise',
    schatzsuche: 'Zu wenig Verstecke',
    topfschlagen: 'Kein Platz zum Spielen',
    film: 'Kein Platz für die Leinwand',
    zelte: 'Kein Platz für Zelte',
    rundgang: 'Wenig zu zeigen',
    anstossen: 'Kein Platz für einen Kreis',
    staendchen: 'Kein Platz für einen Kreis',
  };
  function flaechen(F, zu, m) {
    const Q = Object.values(F.mess.moment),
      gut = [];
    for (const q of Q) {
      if (!q.ging && FEHLT[q.id] && !/noch zu wenige|gerade niemand|noch keine Kinder|genug Betten/.test(q.grund))
        zu(43, 'flaeche-' + q.id, 'hinweis', FEHLT[q.id], q.grund, m, 2.4);
      else if (q.ging && ['spiel', 'tanz', 'foto', 'film', 'topfschlagen', 'schatzsuche', 'polonaise'].includes(q.id)) gut.push(q.name); // prettier-ignore
    }
    const s = F.P0.spiel;
    if (s && s.klein && F.mess.moment.spiel && F.mess.moment.spiel.ging)
      zu(27, 'flaeche-klein', 'hinweis', 'Ein kleines Spielfeld', `Für Wikingerschach blieben ${de(s.w)} × ${de(s.d)} m Rasen. Das richtige Feld misst 5 × 8 m.`, [s.x, s.y], 3); // prettier-ignore
    if (gut.length) {
      const l = gut.length > 1 ? gut.slice(0, -1).join(', ') + ' und ' + gut[gut.length - 1] : gut[0],
        wo = s || F.P0.tanz || F.P0.foto;
      zu(
        17,
        'flaechen',
        'gut',
        'Platz zum Feiern',
        `${l}: Dafür war genug freie Fläche da.`,
        wo ? [wo.x, wo.y] : m,
        2.6
      );
    }
  }
  // a free place for something w × d near a point: nothing closed under it, on no path, a way to it. → [x, y] or null
  function platzFuer(N, bei, w, d, weg = 1.2) {
    const r = Math.hypot(w, d) / 2 + 0.15;
    let best = null,
      bd = 1e9;
    for (let c = 0; c < N.gut.length; c++) {
      if (!N.gut[c] || N.weg[c] >= 0 || N.frei[c] < r - 0.2) continue;
      const [x, y] = N.mitte(c),
        e = Math.hypot(x - bei[0], y - bei[1]);
      if (e < weg || e >= bd || e > 14) continue;
      let ok = true;
      for (let k = 0; k < 12 && ok; k++) {
        const z = N.zelle(x + Math.cos(k * 0.5236) * r, y + Math.sin(k * 0.5236) * r);
        ok = z >= 0 && !N.zu[z] && N.weg[z] < 0;
      }
      if (ok) {
        best = [x, y];
        bd = e;
      }
    }
    return best;
  }
  return { befunde, laut, platzFuer, sitzplaetze, mitte, ZWEI };
})();
if (typeof window !== 'undefined') window.GBGAREGELN = GBGAREGELN;
