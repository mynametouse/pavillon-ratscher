// ===================== natur-gaeste 2: what a garden party tells about a garden (GBGAREGELN, pure) =====================
// After the party (gb_gaeste_rein.js) five plain findings: what was measured while they walked, sat and queued, what the plan says (seats, widths),
// where the sun stands at four in the afternoon and how loud it is at the neighbours'. Each { k, lv: 'fehlt' | 'hinweis' | 'gut', titel, text, ort: [x, y] | null,
// r, abhilfe: { art, name, … } | null }. A remedy is only offered where one click really helps:
//   { art: 'bank', n, bei: [x, y] }   seats beside a place        { art: 'breiter', id, b }     a path of the draft made wider
//   { art: 'schirm', bei: [x, y] }    a sunshade at the seats     { art: 'tisch', bei: [x, y] } a second table for the food
//   { art: 'licht', L: [[x, y] …] }   lanterns along the way to the gate
//   { art: 'klo', typ, bei }          a toilet of the plan            { art: 'mietklo', bei }     a hired one, for the party only
//   { art: 'grill', bei }             a bigger grill                  { art: 'dach', n, bei }     an open roof
//   { art: 'eben', bei, w, d }        a level place in a slope        { art: 'stufen', L: [a, b] } steps from a up to b (both only where ground can be shaped: o.boden)
//   GBGAREGELN.befunde(F, o) → [five findings]      o: { sonne(x, y) → true in the sun at four, nachbarn: [{ name, x, y }], lampen: [[x, y] …], klotyp: the plan's
//                                                   toilet if it knows one, alle: true → every finding, the five that matter marked with oben,
//                                                   boden: ground can be shaped here }      nachbarn may also be { name, P: the outline of the house }
//   GBGAREGELN.laut(quellen, x, y) → dB(A)          quellen: [{ x, y, lw }]
// Sources: the noise of people from VDI 3770 (talking: sound power 65 dB(A), raised voice 70, loud 75) and, for a child at play over a longer time, 78 dB(A) (Freizeitlärmstudie
// Sachsen, umwelt.sachsen.de), spread over the ground L = Lw − 20 lg(r) − 8; beside parked cars 3.05 m must stay free (§ 12 StVO as the courts read it: 2.55 m and 25 cm
// on each side, leaflet „Enge Straßenstelle“, portawestfalica.de); a grill: charcoal glows after 15 to 25 minutes (baur.de), a load of sausages about 12; the values to go by are those of the TA Lärm no. 6.1 for villages and mixed areas (60 dB(A) by day, 45 from 22 to 6
// o'clock), for residential areas 55 and 40 (berlin.de/umwelt/themen/laerm) – for a private party a yardstick, not a law. Two people side by side need 1.20 m of path (one alone 60 cm).
import { GBGANETZ as NZ } from './gb_gaeste_netz.js';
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
  // the place of an outline that is nearest to m
  function naechst(P, m) {
    let best = null;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-9,
        t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / l)),
        q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        d = Math.hypot(q[0] - m[0], q[1] - m[1]);
      if (!best || d < best.d) best = { x: q[0], y: q[1], d };
    });
    return best;
  }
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
    const alle = sitzplaetze(N),
      S = alle.filter(s => !s.stuhl), // what belongs to the garden …
      St = alle.filter(s => s.stuhl), // … and the chairs the house put out for the day …
      De = N.sitze.filter(s => s.decke), // … and its blankets, where the ground is too steep for chairs
      aus = St.length + De.length,
      Sj = S.length ? S : alle,
      m = mitte(F);
    // ---- seats ----
    const fehlt = n - S.length;
    if (!S.length && aus) {
      const T = [];
      if (!De.length)
        T.push(St.length === 1 ? 'Für das Fest kam ein Stapelstuhl aus dem Haus.' : `Für das Fest kamen ${zahl(St.length)} Stapelstühle aus dem Haus.`); // prettier-ignore
      else if (!St.length) T.push('Für Stühle ist der Hang zu steil, deshalb lagen Decken im Gras.');
      else T.push(`Für mehr als ${zahl(St.length)} Stühle ist der Hang zu steil, deshalb lagen Decken im Gras.`);
      if (De.length && !St.length && F.G.some(a => a.alter > 60))
        T.push('Ältere Gäste setzen sich dort nicht gern hin.');
      if (n > aus)
        T.push(n - aus === 1 ? 'Für einen Gast blieb kein Platz.' : `Für ${zahl(n - aus)} Gäste blieb kein Platz.`);
      zu(n > aus || De.length ? 88 : 62, 'sitze', n > aus || De.length ? 'fehlt' : 'hinweis', 'Kein fester Platz zum Sitzen', `Im Garten steht noch kein Sitzplatz. ${T.join(' ')}`, m, 2.4, { art: 'bank', name: 'Sitzplatz dazustellen', n, bei: m }); // prettier-ignore
    } else if (!S.length)
      zu(
        F.D.winter ? 72 : 100,
        'sitze',
        'fehlt',
        'Nirgends zum Hinsetzen',
        `${gross(zahl(n))} Gäste, aber kein einziger Sitzplatz im Freien. ${F.D.winter ? 'Im Winter steht man gern am Feuer, aber nicht jeder bis zum Schluss.' : 'Sie standen oder saßen im Gras.'}`,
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
        `${zahl(S.length) === 'ein' ? 'Ein Sitzplatz' : gross(zahl(S.length)) + ' Sitzplätze'} für ${zahl(n)} Gäste. ${M.sitz.ohneWer.size ? (M.sitz.ohneWer.size === 1 ? 'Einer' : gross(zahl(M.sitz.ohneWer.size))) + (M.sitz.ohneWer.size === 1 ? ' wollte sich setzen und fand' : ' wollten sich setzen und fanden') + ' nichts frei.' : St.length ? `${gross(zahl(St.length))} ${St.length === 1 ? 'Stapelstuhl kam' : 'Stapelstühle kamen'} dazu.` : De.length ? 'Für Stapelstühle ist der Hang zu steil, deshalb lagen Decken im Gras.' : 'Alle zugleich können nicht sitzen, zum Beispiel beim Essen.'}`,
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
    if (F.D.von <= 16 * 60 + 30 && !F.D.winter && o.sonne && Sj.length) {
      const inS = Sj.filter(s => o.sonne(s.x, s.y));
      if (inS.length > Sj.length * 0.5) {
        const b = mittel(inS.map(s => [s.x, s.y])),
          c = inS.reduce((a, s) => (Math.hypot(s.x - b[0], s.y - b[1]) < Math.hypot(a.x - b[0], a.y - b[1]) ? s : a));
        zu(
          58,
          'schatten',
          'hinweis',
          'Um vier in der prallen Sonne',
          `${inS.length === Sj.length ? (Sj.length === 1 ? 'Der Sitzplatz liegt' : 'Alle Sitzplätze liegen') : `${gross(zahl(inS.length))} von ${zahl(Sj.length)} Sitzplätzen liegen`} im ${W.sued ? 'Dezember' : 'Juni'} um 16 Uhr ohne Schatten. Ein Schirm hilft sofort, ein Baum in zehn Jahren.`,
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
          `${!inS.length ? (Sj.length === 1 ? 'Der Sitzplatz liegt' : 'Alle Sitzplätze liegen') : Sj.length - inS.length === 1 ? `Einer von ${zahl(Sj.length)} Sitzplätzen liegt` : `${gross(zahl(Sj.length - inS.length))} von ${zahl(Sj.length)} Sitzplätzen liegen`} im ${W.sued ? 'Dezember' : 'Juni'} um 16 Uhr im Schatten.`,
          mittel(Sj.map(s => [s.x, s.y])),
          1.8
        );
    }
    // ---- places nobody uses ----
    const leer = [];
    W.plaetze.forEach((p, i) => {
      if (M.platz[i] < 4 && p.nutz !== false) leer.push({ name: p.name, ort: mittel(p.P), g: 'platz' });
    });
    const gr = new Map();
    for (const s of N.sitze) {
      if (s.innen || (s.gast && W.verbinde) || s.art === 'baden') continue; // (what the house put out for the day is no place of the garden)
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
          .map(q => (q.P ? naechst(q.P, m) : { x: q.x, y: q.y, d: Math.hypot(q.x - m[0], q.y - m[1]) }))
          .map(q => ({ q, d: q.d, db: laut(Q, q.x, q.y) }))
          .sort((a, c) => c.db - a.db)[0],
        db = Math.round(b.db),
        spaet = F.D.bis > 22 * 60,
        wohnt = W.gebiet === 'wohnen',
        [tags, nachts] = wohnt ? [55, 40] : [60, 45],
        fuer = wohnt ? 'für Wohngebiete' : 'für Dörfer';
      const zuLaut = spaet ? db > nachts : db > tags - 5;
      zu(
        zuLaut ? 56 : 30,
        'laut',
        zuLaut ? 'hinweis' : 'gut',
        zuLaut ? 'Bei den Nachbarn zu hören' : 'Leise genug für die Nachbarn',
        `Am nächsten Nachbarhaus (${Math.max(1, Math.round(b.d))} m) kommen etwa ${db} dB an, ${db < 35 ? 'kaum mehr als ein Flüstern' : db < 46 ? 'wie ein leises Gespräch' : db < 59 ? 'wie ein Gespräch nebenan' : 'so laut wie ein Gespräch am selben Tisch'}. ${spaet ? `Ab 22 Uhr gelten ${W.land && W.land !== 'DE' ? 'in Deutschland ' : ''}${nachts} dB als Richtwert ${fuer}${zuLaut ? ' – dann lieber leiser oder Bescheid sagen.' : '.'}` : `Tagsüber gelten ${W.land && W.land !== 'DE' ? 'in Deutschland ' : ''}${tags} dB als Richtwert ${fuer}.`}`,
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
          `Um ${Math.floor(F.D.bis / 60)} Uhr gingen die Letzten. Auf dem Weg zum Tor fehlt auf etwa ${Math.round((dunkel.length / w.length) * (W.heimLang || 0))} m das Licht.`,
          dunkel[Math.floor(dunkel.length / 2)],
          1.6,
          { art: 'licht', name: 'Laternen an den Weg stellen', L: dunkel }
        );
    }
    // ---- eaten? ----
    if (F.tisch) {
      const s = F.G.filter(a => a.gegessen).length,
        wenig = s < n * (F.D.einzeln ? 0.25 : 0.6), // (visitors of an open garden come to look, not to eat)
        was = F.D.kessel ? 'Gulasch und Salat' : ESSEN[F.D.tisch] || F.D.tisch;
      zu(
        wenig ? 42 : 12,
        'essen',
        wenig ? 'hinweis' : 'gut',
        F.D.einzeln ? (wenig ? 'Kaum jemand nahm Kuchen' : 'Kuchen für zwischendurch') : wenig ? 'Nicht alle kamen ans Essen' : 'Alle sind satt geworden', // prettier-ignore
        wenig
          ? `${!s ? 'Niemand holte sich etwas.' : s === 1 ? `Nur einer von ${zahl(n)} holte sich etwas.` : `Nur ${zahl(s)} von ${zahl(n)} holten sich etwas.`} Der Tisch steht vielleicht zu weit weg oder zu eng.`
          : s === 1
            ? `Einer von ${zahl(n)} holte sich ${was}.`
            : s < n
              ? `${gross(zahl(s))} von ${zahl(n)} holten sich ${was}.`
              : n === 2
                ? `Beide holten sich ${was}.`
                : `Alle ${zahl(n)} holten sich ${was}.`,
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
    zugang(F, zu, o);
    neigung(F, zu, o);
    grillen(F, zu, Sj);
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
    if (!F.klos.length && F.N.W.wc && F.N.W.haus && F.N.W.haus.zuP) {
      const h = F.N.W.haus,
        d = Math.round(Math.hypot(h.x - m[0], h.y - m[1])),
        ort = [h.x, h.y];
      if (!K.mal) return;
      if (K.max >= 3)
        zu(48 + K.max * 2, 'klo', 'hinweis', 'Schlange vor der Toilette', `${gross(zahl(K.max))} warteten zugleich im Flur. Bei ${zahl(n)} Gästen hilft ein zweites Bad im Haus oder ein Häuschen im Garten.`, ort, 1.8, { art: 'mietklo', name: 'Häuschen fürs Fest mieten', bei: ort }); // prettier-ignore
      else if (d > 35)
        zu(36, 'klo', 'hinweis', 'Weiter Weg zur Toilette', `Bis zur Toilette im Haus sind es ${d} m. Im Dunkeln ist das weit – ein paar Laternen am Weg helfen.`, ort, 1.8); // prettier-ignore
      else zu(13, 'klo', 'gut', 'Die Toilette im Haus reicht', `${gross(mal(K.mal))} ging jemand hinein, ${d} m vom Festplatz.`, ort, 1.8); // prettier-ignore
      return;
    }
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
  // ---- cars on the lane, in the street ----
  function ankunft(F, zu) {
    const K = F.mess.parken,
      W = F.N.W,
      St = W.strasse,
      tor = W.zugang[0];
    if (!St) {
      if (W.vonWeit) zu(28, 'parken', 'hinweis', 'Weit vom Tor', `Vom Tor bis zum Festplatz sind es etwa ${Math.round(W.vonWeit / 10) * 10} m. Alle kamen zu Fuß. Wer schwer trägt, freut sich über einen Bollerwagen.`, tor, 3); // prettier-ignore
      else if (W.verbinde) zu(26, 'parken', 'hinweis', 'Kein Auto kommt bis ans Tor', 'In der Karte führt keine befahrbare Straße bis zum Tor. Alle kamen das letzte Stück zu Fuß.', tor, 3); // prettier-ignore
      return;
    }
    const A = F.autos.filter(q => !q.rad),
      wo = A.length ? [A[0].x, A[0].y] : tor;
    if (St.naechste) return strasse(F, zu, A, wo);
    if (K.ohne)
      zu(52, 'parken', 'hinweis', K.ohne === 1 ? 'Ein Auto fand keinen Platz' : `${gross(zahl(K.ohne))} Autos fanden keinen Platz`, `Am Weg vor dem Tor ist Platz für ${zahl(St.plaetze.length)} ${St.plaetze.length === 1 ? 'Auto' : 'Autos'}. Die Übrigen parkten im Dorf und kamen zu Fuß. Fahrgemeinschaften helfen, oder eine Absprache mit dem Bauern.`, wo, 3); // prettier-ignore
    else if (A.length) {
      const frei = St.b / 2 + St.plaetze[0].o - 0.9;
      zu(frei < 3.05 ? 54 : 13, 'parken', frei < 3.05 ? 'hinweis' : 'gut', frei < 3.05 ? 'Der Weg ist zugeparkt' : 'Platz für alle Autos', `${A.length === 1 ? 'Ein Auto stand' : gross(zahl(A.length)) + ' Autos standen'} am Feldrand, daneben ${frei < 3.05 ? 'blieben nur' : 'blieben'} ${de(frei, 2)} m frei. Traktor und Rettungswagen brauchen 3,05 m.`, wo, 3); // prettier-ignore
    }
  }
  function strasse(F, zu, A, wo) {
    const K = F.mess.parken,
      St = F.N.W.strasse,
      p = St.plaetze.length;
    if (K.ohne && !p)
      zu(50, 'parken', 'hinweis', 'Vor dem Tor kann niemand parken', `${St.grund === 'schmal' ? 'Die Straße ist dort zu schmal: Neben einem Auto müssen 3,05 m frei bleiben, sonst kommen Müllauto und Rettungswagen nicht durch.' : St.grund === 'steil' ? 'Der Straßenrand hängt dort zu schräg.' : 'Zwischen Einfahrten, Kreuzungen und dem, was am Rand steht, ist keine Lücke frei.'} ${K.ohne === 1 ? 'Ein Auto parkte' : gross(zahl(K.ohne)) + ' Autos parkten'} weiter weg.`, wo, 3); // prettier-ignore
    else if (K.ohne)
      zu(46, 'parken', 'hinweis', K.ohne === 1 ? 'Ein Auto fand keinen Platz' : `${gross(zahl(K.ohne))} Autos fanden keinen Platz`, `${p === 1 ? 'Am Straßenrand vor dem Tor ist Platz für ein Auto.' : `Am Straßenrand vor dem Tor ist Platz für ${zahl(p)} Autos.`} Die Übrigen parkten weiter weg und kamen zu Fuß. Mit dem Rad oder zusammen in einem Auto geht es einfacher.`, wo, 3); // prettier-ignore
    else if (A.length)
      zu(13, 'parken', 'gut', 'Platz für alle Autos', `${A.length === 1 ? 'Ein Auto stand' : gross(zahl(A.length)) + ' Autos standen'} am Straßenrand, daneben blieben ${de(St.neben, 2)} m frei. Müllauto und Rettungswagen brauchen 3,05 m.`, wo, 3); // prettier-ignore
  }
  // ---- what one had to go through to get into the garden (gb_gaeste_ort.js verbinde) ----
  const DURCH = {
    flur: [31, 'hinweis', 'Nur durchs Haus in den Garten', 'Alle gingen vorn hinein und hinten wieder hinaus, auch mit Kuchen, Kisten und Grillkohle. Ein Gartentor nach hinten hilft, wenn dort ein Weg ist.'], // prettier-ignore
    zaun: [
      66,
      'fehlt',
      'Hier fehlt ein Tor',
      'Ein Zaun trennt diesen Teil des Gartens ab. Für das Fest wurde er hier geöffnet.',
    ],
    hecke: [
      66,
      'fehlt',
      'Hier fehlt ein Durchgang',
      'Die Hecke ist geschlossen. Für das Fest gingen alle hier hindurch.',
    ],
    mauer: [
      66,
      'fehlt',
      'Hier fehlt ein Durchgang',
      'Die Mauer trennt diesen Teil des Gartens ab. Hier fehlt eine Öffnung oder eine Treppe.',
    ],
    wasser: [66, 'fehlt', 'Hier fehlt ein Steg', 'Das Wasser trennt diesen Teil des Gartens ab. Ein Steg oder Trittsteine führen hinüber.'], // prettier-ignore
    beet: [45, 'hinweis', 'Der Weg führt durchs Beet', 'Anders kommt man nicht in diesen Teil des Gartens. Trittsteine schonen die Pflanzen und die Schuhe.'], // prettier-ignore
    ding: [50, 'hinweis', 'Hier steht etwas im Weg', 'Anders kommt man nicht in diesen Teil des Gartens. Etwas zur Seite rücken, dann ist der Weg frei.'], // prettier-ignore
  };
  DURCH.haus = DURCH.flur;
  function zugang(F, zu, o) {
    const war = new Set();
    for (const q of F.N.durch || []) {
      const wo = [q.x, q.y];
      if (q.art === 'hang') {
        const a = q.L[0],
          b = q.L[q.L.length - 1];
        zu(63, 'stufen', 'hinweis', 'Hier fehlen Stufen', 'Der Hang ist an dieser Stelle zu steil zum Gehen. Mit Kuchen und Getränken in der Hand rutscht man leicht aus.', wo, 1.8, o.boden ? { art: 'stufen', name: 'Stufen anlegen', L: [a, b] } : null); // prettier-ignore
        continue;
      }
      const D = DURCH[q.art];
      if (!D || war.has(D)) continue;
      war.add(D);
      zu(D[0], 'durch-' + q.art, D[1], D[2], D[3], wo, 1.8);
    }
  }
  // ---- what stood on a slope, or found no level place at all: [its title, „für …“, how much it matters] ----
  const EBEN = {
    tisch: ['Der Tisch steht auf Klötzen', 'einen Tisch', 90],
    grill: ['Der Grill steht auf Platten', 'einen Grill', 80],
    kessel: ['Der Boden unterm Kessel ist schief', 'den Kessel', 80],
    stuehle: ['Die Stühle stehen schief', 'Stühle', 70],
    zelt: ['Die Zelte stehen am Hang', 'Zelte', 60],
    film: ['Die Leinwand steht am Hang', 'eine Leinwand', 55],
    feuer: ['Die Feuerschale steht auf Platten', 'eine Feuerschale', 50],
    tanz: ['Tanzen am Hang', 'eine Tanzfläche', 40],
    spiel: ['Wikingerschach am Hang', 'Wikingerschach', 35],
    foto: ['', 'ein Gruppenfoto', 20],
  };
  const reihe = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0]);
  function neigung(F, zu, o) {
    const P0 = F.P0,
      // (a dance floor is laid out for every party; it matters where they mean to dance)
      gehoert = k => !['tanz', 'spiel', 'foto'].includes(k) || F.D.prog.some(p => p[1] === k),
      U = Object.keys(P0.uneben || {})
        .filter(k => EBEN[k] && gehoert(k) && !(k === 'zelt' && P0.zelte.length))
        .sort((a, b) => EBEN[b][2] - EBEN[a][2]),
      // (room for the round of chairs beside the table, a person more takes about two square metres)
      flaeche = bei => {
        const [w, d] = F.n > 8 ? [8.5, 5] : F.n > 4 ? [7, 4.6] : [5, 4];
        return o.boden ? { art: 'eben', name: 'Ebene Fläche anlegen', bei, w, d } : null;
      };
    const zuSteil = `Für ${reihe(U.map(k => EBEN[k][1]))} ist es in diesem Garten überall zu steil.`;
    if (U.length && EBEN[U[0]][2] > 65) {
      zu(101, 'eben', 'fehlt', 'Nirgends eben genug', `${zuSteil} Eine ebene Fläche im Hang schafft Platz dafür.`, P0.uneben[U[0]], 2.6, flaeche(P0.uneben[U[0]])); // prettier-ignore
      return;
    }
    const q = (P0.schief || [])
      .filter(e => EBEN[e.was] && EBEN[e.was][0] && gehoert(e.was))
      .sort((a, b) => EBEN[b.was][2] - EBEN[a.was][2])[0];
    if (q)
      zu(30 + EBEN[q.was][2] / 6 + Math.min(20, q.g * 75), 'eben', 'hinweis', EBEN[q.was][0], `Hier fällt der Boden auf einen Meter um ${Math.round(q.g * 100)} cm. ${U.length ? zuSteil : 'Eine ebenere Stelle gab es in der Nähe nicht.'}`, [q.x, q.y], 2.2, flaeche([q.x, q.y])); // prettier-ignore
    else if (U.length)
      zu(44, 'eben', 'hinweis', 'Nirgends eben genug', `${zuSteil} Eine ebene Fläche im Hang schafft Platz dafür.`, P0.uneben[U[0]], 2.6, flaeche(P0.uneben[U[0]])); // prettier-ignore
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
    // (north of the Alps the wind mostly blows from the south-west; about other places nothing is claimed)
    if (S.length && in_.length > S.length * 0.4 && F.N.W.westwind !== false)
      zu(41, 'rauch', 'hinweis', 'Der Rauch zieht zu den Gästen', `${F.N.W.verbinde ? 'In Mitteleuropa weht der Wind meist aus Südwesten.' : 'Meist weht der Wind aus Südwesten.'} ${in_.length === S.length ? (S.length === 1 ? 'Der Sitzplatz liegt' : 'Alle Sitzplätze liegen') : in_.length === 1 ? `Einer von ${zahl(S.length)} Sitzplätzen liegt` : `${gross(zahl(in_.length))} von ${zahl(S.length)} Sitzplätzen liegen`} dann im Rauch ${F.D.kessel ? 'des Feuers' : 'des Grills'}. Besser auf die andere Seite der Runde damit.`, wo, 2); // prettier-ignore
  }
  // ---- tents, beds ----
  function nacht(F, zu, m) {
    if (!F.D.bett) return;
    const B = F.mess.bett,
      z = F.zelte[0],
      wo = z ? [z.x, z.y] : m,
      wer = [
        B.zelt && (B.zelt === 1 ? 'einer im Zelt' : `${zahl(B.zelt)} im Zelt`),
        B.haus && (B.haus === 1 ? 'einer im Bett' : `${zahl(B.haus)} im Bett`),
        B.sofa && (B.sofa === 1 ? 'einer auf dem Sofa im Haus' : `${zahl(B.sofa)} auf Sofa und Matratzen im Haus`),
      ]
        .filter(Boolean)
        .join(', ');
    if (B.auto + B.ohne) {
      const T = [];
      if (B.auto) T.push(B.auto === 1 ? 'Einer schlief im Auto.' : `${gross(zahl(B.auto))} schliefen im Auto.`);
      if (B.ohne) T.push(B.ohne === 1 ? 'Einer ging noch in der Nacht nach Hause.' : `${gross(zahl(B.ohne))} gingen noch in der Nacht nach Hause.`); // prettier-ignore
      zu(57, 'schlafen', 'hinweis', 'Nicht für alle ein Schlafplatz', `${T.join(' ')} Für jedes weitere Zelt braucht es eine ebene freie Fläche von drei mal drei Metern.`, wo, 2.4); // prettier-ignore
    } else if (wer) zu(20, 'schlafen', 'gut', 'Alle haben gut geschlafen', `${gross(wer)}.${!B.zelt ? '' : (F.P0.schief || []).some(q => q.was === 'zelt') ? ' Die Zelte standen etwas schräg, aber weit genug vom Feuer.' : ' Die Zelte standen eben und weit genug vom Feuer.'}`, wo, 2.4); // prettier-ignore
  }
  // ---- a shower ----
  function wetter(F, zu, m) {
    const Q = F.mess.regen,
      D = F.N.W.dach || [];
    if (Q) {
      const n = Q.trocken + Q.nass;
      if (Q.nass)
        zu(60, 'regen', 'hinweis', 'Beim Schauer wurden sie nass', `${!Q.trocken ? 'Niemand fand' : Q.trocken === 1 ? `Einer von ${zahl(n)} fand` : `${gross(zahl(Q.trocken))} von ${zahl(n)} fanden`} ein Dach. Ein offener Sitzpavillon oder ein Vordach am Haus rettet das nächste Fest.`, m, 2.2, { art: 'dach', name: 'Offenen Sitzpavillon dazustellen', n: Q.nass, bei: m }); // prettier-ignore
      else if (Q.haus)
        zu(33, 'regen', 'hinweis', 'Bei Regen ins Haus', `${Q.haus === n && n === 2 ? 'Beide liefen' : Q.haus === n && n > 2 ? `Alle ${zahl(n)} liefen` : Q.haus > 1 ? `${gross(zahl(Q.haus))} von ${zahl(n)} liefen` : n > 1 ? `Einer von ${zahl(n)} lief` : 'Einer lief'} vor dem Schauer ins Haus. Unter einem offenen Sitzpavillon könnten sie draußen bleiben.`, m, 2.2, { art: 'dach', name: 'Offenen Sitzpavillon dazustellen', n: Q.haus, bei: m }); // prettier-ignore
      else zu(21, 'regen', 'gut', 'Der Schauer stört nicht', n === 1 ? 'Wer da war, fand ein Dach.' : n === 2 ? 'Beide fanden ein Dach.' : `Alle ${zahl(n)} fanden ein Dach.`, D[0] || m, 2.2);
    } else if (!D.length && (F.D.bett || F.D.bis) - F.D.von >= 240 && !F.D.winter)
      zu(F.N.W.rein ? 18 : 24, 'regen', 'hinweis', 'Kein Dach, falls es regnet', F.N.W.rein ? 'Fällt ein Schauer, müssen alle ins Haus. Im Garten gibt es keinen trockenen Platz.' : 'Im Garten gibt es keinen Platz, an dem alle einen Schauer abwarten können.', m, 2.2, { art: 'dach', name: 'Offenen Sitzpavillon dazustellen', n: F.n, bei: m }); // prettier-ignore
  }
  // ---- plates and bowls to and fro ----
  function wegeKueche(F, zu) {
    const K = F.mess.kueche,
      h = F.N.W.haus,
      w = Math.round(K.weit);
    if (!K.mal || !h || !w) return;
    if (w > 22)
      zu(37 + Math.min(12, (w - 22) / 3), 'kueche', 'hinweis', 'Weit bis zur Küche', `Vom Tisch bis zur Tür ${h.im || 'im ' + h.name} sind es ${w} m. ${gross(mal(K.mal))} trug jemand Schüsseln und Teller hin und her. Ein Tablett hilft, ein Servierwagen oder ein Festplatz näher am Haus.`, [h.x, h.y], 2); // prettier-ignore
    else zu(11, 'kueche', 'gut', 'Kurzer Weg zur Küche', F.D.winter ? `${w} m vom Tisch bis zur Tür ${h.im || 'im ' + h.name}, da bleibt der Glühwein heiß.` : `${w} m vom Tisch bis zur Tür ${h.im || 'im ' + h.name}, da bleibt der Kaffee heiß.`, [h.x, h.y], 2); // prettier-ignore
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
    const steil = F.P0.uneben || {};
    for (const q of Q) {
      if (!q.ging && steil[{ zelte: 'zelt', polonaise: 'tanz', topfschlagen: 'tanz' }[q.id] || q.id]) continue; // (neigung says it)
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
  // where a level area of w × d metres goes in a slope: free, not far from what asked for it, its long side along the slope, and rather where the ground falls little. Smaller where
  // there is no room. → { x, y, az, w, d, fall: metres from its upper to its lower edge } or null
  function ebene(N, bei, w, d, weit = 26) {
    if (!N.hoch) return null;
    for (const k of [1, 0.85, 0.7]) {
      const [b, t] = [w * k, d * k];
      let best = null;
      for (let i = -weit; i <= weit; i++)
        for (let j = -weit; j <= weit; j++) {
          const x = bei[0] + i,
            y = bei[1] + j,
            e = Math.hypot(i, j),
            c = N.zelle(x, y);
          if (e > weit || c < 0 || !N.gut[c] || N.weg[c] >= 0 || N.frei[c] < t / 2 - 0.3) continue;
          const gx = (N.hoch(x + t / 2, y) - N.hoch(x - t / 2, y)) / t,
            gy = (N.hoch(x, y + t / 2) - N.hoch(x, y - t / 2)) / t,
            fall = Math.hypot(gx, gy) * t,
            wert = fall * 8 + e * 0.3;
          if (best && wert >= best.wert) continue;
          const az = fall < 0.02 ? 90 : (((Math.atan2(-gy, gx) / NZ.RAD) % 180) + 180) % 180;
          if (NZ.flaeche(N, x, y, az, b + 0.6, t + 0.6)) best = { x, y, az, w: b, d: t, fall, wert };
        }
      if (best) return best;
    }
    return null;
  }
  return { befunde, laut, platzFuer, ebene, sitzplaetze, mitte, ZWEI };
})();
if (typeof window !== 'undefined') window.GBGAREGELN = GBGAREGELN;
