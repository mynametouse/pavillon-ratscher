// ===================== natur-aufbau 1: who does what when – a block of boards on the clock (FPLAN, pure) =====================
// Falko, 24.12.2026, 16:22: „… die Art und Weise, wie man alleine oder zu zweit die Stirnholzbretter baut … und auch gerne Zeit- und Kostenschätzung“. The chain (fert/fert_ablauf.js) knows
// the minutes of every step; here they are laid on days with a clock, for one or for two: the glue needs four hours, wet boards an hour and a half, the oil two days, and the generator
// carries one large machine at a time (Falko, 16:29: „nicht gleichzeitig, aber einzeln“) – beside it one works by hand.
//   FPLAN.plane(R, o)     R: FABLAUF.rechne(…)      o: { leute: 1 | 2, bloecke: 1 … 3, wann: 'wochenende' | 'taeglich', abend: glue the evening before, schleifer: 2 orbital sanders,
//                         auslauf: rollers behind the drum sander, stunden: a working day }
//         → { tage: [{ tag, name, von, bis, balken: [{ wer: 0 | 1, id, name, g, von, bis, paar }], warten: [{ id, name, von, bis }] }],
//             schliff, oel, trocken, ende (minutes since Monday, 0:00), stunden: [hours of each], eng: { id, name, min }, werktage, stufen: gluing in so many goes }
//   FPLAN.satz(P)         { kurz, dann }: in plain words        .uhr(t) „9:30“      .tag(t, seit) „Samstag“, „Samstag darauf“      .TAGE
// Assumed: one begins at nine, half an hour's break in the middle of a long day, four to twenty boards go on together, a whole block has room to dry. Alone one glues in two goes, because
// the glue stays open for ten minutes only.
export const FPLAN = (() => {
  const { max, min, ceil, floor, round } = Math,
    TAG = 1440,
    AB = 540, // nine o'clock
    PAUSE = 30,
    SPAET = 60, // oil on what is sanded, glue for the night: up to an hour longer
    ABEND = [1080, 1200], // gluing in the evening: from six to eight
    TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  // by hand both sides are made level first, then come the edges (fert/fert_hand.js)
  const FOLGE = ['platten', 'leimen', 'hobel', 'saegen', 'fraese', 'planen-o', 'planen-u', 'format', 'kante', 'rille', 'schweizer', 'schleifen', 'waessern', 'fein', 'raeuchern', 'oelen', 'gravur', 'kontrolle', 'verpacken']; // prettier-ignore
  const NAME = {
    platten: 'Platten',
    leimen: 'Leimen',
    hobel: 'Block hobeln',
    saegen: 'Sägen',
    fraese: 'Fräse',
    'planen-o': 'Planschleifen',
    'planen-u': 'Planschleifen',
    fraesplatz: 'Fräsplatz',
    format: 'Besäumen',
    kante: 'Kanten',
    rille: 'Saftrille',
    schweizer: 'Schweizer Kante',
    schleifen: 'Schleifen 120',
    waessern: 'Wässern',
    fein: 'Feinschliff',
    raeuchern: 'Räuchern',
    oelen: 'Ölen',
    gravur: 'Gravur',
    kontrolle: 'Kontrolle',
    verpacken: 'Verpacken',
  };
  // what a way holds while it runs: ort – the one tool there is of it; gross – a large machine at the generator; serie – all boards at once; paar – two hands more help; frei – it runs by itself
  function art(id, k) {
    if (id === 'platten') return { ort: 'leimtisch', serie: true };
    if (id === 'leimen') return { ort: 'leimtisch', serie: true, paar: true, ganz: true };
    if (id === 'saegen') return { ort: 'saege', gross: true, serie: true, paar: true, ganz: true };
    if (id === 'hobel') return { serie: true };
    if (id === 'fraese') return { ort: 'fraese', gross: true, frei: true };
    // (V50: the routing place worked by hand; board after board goes through all that is done there)
    if (k === 'bruecke' || (k === 'platz' && /^(rille|kante|schweizer)$/.test(id))) return { ort: 'fraesplatz', gross: true }; // prettier-ignore
    if (/^planen/.test(id))
      return k === 'lohn'
        ? { serie: true, frei: true }
        : k === 'breitband'
          ? { ort: 'breitband', gross: true }
          : { ort: 'trommel', gross: true, serie: k !== 'trommel', paar: k !== 'trommel' };
    if (k === 'trommel' || (k === 'fein' && id === 'schleifen')) return { ort: 'trommel', gross: true, serie: true, paar: k === 'fein' }; // prettier-ignore
    if (k === 'breitband') return { ort: 'breitband', gross: true };
    if (k === 'arm' || k === 'kamera') return { ort: 'arm', frei: true };
    if (id === 'format') return { ort: k === 'schiene' ? 'handsaege' : k === 'format' ? 'format' : 'kreissaege', gross: true }; // prettier-ignore
    if (id === 'schweizer') return k === 'hobel' ? {} : { ort: 'kreissaege', gross: true, serie: k === 'serie' };
    if (id === 'rille' || id === 'kante')
      return k === 'hand' ? {} : k === 'tisch' ? { ort: 'fraestisch', gross: true } : { ort: 'handfraese' };
    if (id === 'schleifen' || id === 'fein') return { ort: 'schleifer' };
    if (id === 'gravur') return k === 'stempel' ? {} : { ort: 'laser', frei: true };
    return {};
  }
  // who likes to do what: one stays with the machines, the other at the bench
  const MASCHINE = new Set(['hobel', 'saegen', 'fraese', 'fraesplatz', 'planen-o', 'planen-u', 'format', 'schweizer']);
  // ---------------------------------------------------------------- what is to be done with a block ----------------------------------------------------------------
  function aufgaben(R, o) {
    const n = R.block.n,
      S = R.S,
      A = [];
    const dazu = (id, m, a, r, x) => {
      if (m > 0.01 || a > 0.01)
        A.push(Object.assign({ id, name: NAME[id], g: x.g, m, a, r, w: 0, p: 0 }, art(id, x.k), x));
    };
    // (V50: what is planed under the bridge of the routing place has been trimmed before)
    const vorne = S['planen-o'].weg === 'bruecke' ? ['format'] : [],
      nach = FOLGE.indexOf('planen-o');
    for (const id of [...FOLGE.slice(0, nach), ...vorne, ...FOLGE.slice(nach).filter(q => !vorne.includes(q))]) {
      if (id === 'hobel') {
        // planing the block before the saw stands in the chain as a way of trimming the boards
        // (V47: its corners and a groove for every cut, too)
        const nut = S.kante.da && S.kante.weg === 'vnut' ? S.kante : { m: 0, a: 0 },
          fein = S.format.weg === 'fein';
        if (S.format.da && (fein || S.format.weg === 'hobel'))
          dazu('hobel', S.format.m + nut.m, S.format.a + nut.a, 0, Object.assign({ k: 'hobel', g: 'block' }, fein && { name: 'Block rundum fertig machen' })); // prettier-ignore
        else if (nut.m) dazu('hobel', nut.m, nut.a, 0, { k: 'hobel', g: 'block', name: 'V-Nuten in den Block' });
        continue;
      }
      if (id === 'fraese') {
        if (R.cnc) dazu('fraese', S.wenden.m, R.cnc.min, S['planen-o'].r + S.wenden.r, { k: 'cnc', g: 'fraes' });
        continue;
      }
      const z = S[id];
      if (
        !z ||
        !z.da ||
        z.W.cnc ||
        (id === 'format' && /^(hobel|fein)$/.test(z.weg)) ||
        (id === 'kante' && z.weg === 'vnut')
      )
        continue;
      // room to dry: a whole block at a time, unless one has said how many (a box has its size)
      const p = !z.w ? 0 : id !== 'raeuchern' && z.p === z.W.p ? max(z.p, n) : z.p;
      dazu(id, z.m, z.a, z.r, { k: z.weg, g: z.g, w: z.w, p });
    }
    // V50: at the routing place a board stays until all is done that is done there: one piece of work, not five
    const P = A.filter(q => q.ort === 'fraesplatz');
    if (P.length) {
      const e = P[0];
      for (const q of P.slice(1)) {
        for (const k of ['m', 'a', 'r']) e[k] += q[k];
        A.splice(A.indexOf(q), 1);
      }
      Object.assign(e, { id: 'fraesplatz', name: NAME.fraesplatz });
    }
    const L = A.find(q => q.id === 'leimen'),
      T = A.filter(q => q.ort === 'trommel' && q.serie);
    // alone: half of the panels, four hours, then the other half
    if (L && o.leute < 2 && R.block.platten > 8) L.stufen = 2;
    // rollers catch the boards behind the drums: alone one saves the walk round the machine between the passes
    if (o.auslauf && o.leute < 2) for (const q of T) q.m = max(q.a, q.m * AUSLAUF);
    return { n, A };
  }
  const AUSLAUF = 0.7; // so much of the work is left at the drum sander alone, with rollers behind it (assumed)
  // ---------------------------------------------------------------- the clock ----------------------------------------------------------------
  function kalender(o) {
    const T = o.stunden * 60,
      zwei = T > 300,
      F = zwei
        ? [
            [AB, AB + T / 2],
            [AB + T / 2 + PAUSE, AB + T + PAUSE],
          ]
        : [[AB, AB + T]],
      // the first working day: Saturday, or the Monday after a Sunday evening
      erst = o.wann === 'taeglich' ? 7 : 5,
      werk = d => d >= erst && (o.wann === 'taeglich' || d % 7 > 4);
    // the stretch of work t lies in, or the next one: [from, to, to – with an hour more in the evening for what one does not leave for the next day]
    function fenster(t, spaet) {
      for (let d = max(0, floor(t / TAG)); d < 400; d++) {
        if (!werk(d)) continue;
        for (const [i, [a, b]] of F.entries()) {
          const mehr = i === F.length - 1 ? SPAET : 0;
          if (d * TAG + b + (spaet ? mehr : 0) > t + 1e-6)
            return [max(t, d * TAG + a), d * TAG + b, d * TAG + b + mehr];
        }
      }
      return [t, t + T, t + T];
    }
    return { fenster, erst, T, los: erst * TAG + AB, abend: (erst - 1) * TAG + ABEND[0] };
  }
  // ---------------------------------------------------------------- one way through it ----------------------------------------------------------------
  function versuch(R, o, { lose, gleich, rolle, zug }) {
    const { n, A } = o.aufgaben,
      K = o.kalender,
      vor = A.findIndex(q => q.id === 'saegen') + 1, // up to the saw it is one block, then lots of boards
      wer = Array.from({ length: o.leute }, () => ({ frei: 0, id: '' })),
      ORT = new Map(), // tool → when each of its pieces is free again, and what was done on it last
      PLATZ = new Map(), // boards that wait: [until, how many]
      J = [],
      B = [],
      W = [];
    let gross = 0; // the generator is free for a large machine again
    const ort = k => {
      if (!ORT.has(k)) ORT.set(k, { frei: Array(k === 'schleifer' ? o.schleifer : 1).fill(0), id: '' });
      return ORT.get(k);
    };
    for (let b = 0; b < o.bloecke; b++) J.push({ b, block: true, i: 0, q: n, ab: 0, stufe: 0 });
    let t = K.los,
      schliff = 0,
      oel = 0,
      trocken = 0,
      ende = 0;
    // the evening before: the panels of the first block are glued, nothing else
    if (o.abend) {
      const j = J[0];
      let s = K.abend;
      for (const q of A.slice(0, 2)) {
        const d = q.r + (q.paar && o.leute > 1 ? (q.m * n) / 2 : (q.m * n) / (q.stufen || 1));
        for (let w = 0; w < (q.paar ? o.leute : 1); w++) B.push({ wer: w, q, von: s, bis: s + d, b: 0, paar: q.paar && o.leute > 1 }); // prettier-ignore
        s += d;
      }
      const L = A.find(q => q.id === 'leimen');
      W.push({ id: 'leimen', name: 'Leim', von: s, bis: s + L.w });
      if (L.stufen > 1) Object.assign(j, { i: A.indexOf(L), stufe: 1 });
      else j.i = A.indexOf(L) + 1;
      j.ab = s + L.w;
      ort('leimtisch').frei[0] = s + L.w;
    }
    const kann = (j, q, um) => {
      if (j.ab > um + 1e-6) return false;
      if (q.ort && min(...ort(q.ort).frei) > um + 1e-6) return false;
      if (q.gross && gross > um + 1e-6) return false;
      if (q.w && q.p && q.id !== 'leimen') {
        const voll = (PLATZ.get(q.id) || []).reduce((s, e) => s + (e[0] > um + 1e-6 ? e[1] : 0), 0);
        if (voll + j.q > q.p + 1e-6 && voll > 0) return false;
      }
      // all of a block at once: every lot has come so far
      if (q.serie && !j.block && !J.every(e => e.b !== j.b || e.block || (e.i === j.i && e.ab <= um + 1e-6)))
        return false;
      return true;
    };
    let runden = 0;
    while (J.some(j => j.i < A.length) && runden++ < 6000) {
      const [a, zu, spaet] = K.fenster(t, true);
      if (a > t + 1e-6) {
        t = a;
        continue;
      }
      let getan = false;
      for (let w = 0; w < wer.length; w++) {
        if (wer[w].frei > t + 1e-6) continue;
        const beide = wer.length > 1 && wer.every(e => e.frei <= t + 1e-6);
        let best = null;
        for (const j of J) {
          const q = A[j.i];
          if (!q || !kann(j, q, t)) continue;
          const st = j.block || q.serie ? n : j.q,
            r = q.ort && ort(q.ort).id === q.id ? 0 : q.r,
            zuZweit = !!q.paar && wer.length > 1,
            M = (q.m * st) / (q.stufen || 1),
            Z = q.a * st,
            // (a machine that runs by itself binds nobody longer than the work with it)
            d = r + (zuZweit ? max(M / 2, q.frei ? 0 : Z) : max(M, q.frei ? 0 : Z)),
            lang = r + max(zuZweit ? M / 2 : M, Z);
          if (q.id === 'oelen' || q.id === 'leimen' || q.id === 'platten') {
            if (t + d > spaet) continue; // (oil and glue do not wait for tomorrow)
          } else if (q.ganz ? t + d > zu + 20 && zu - t < K.T / 2 - 1 : zu - t < min(12, d) - 1e-6) continue;
          // two are needed: the one who is free waits a little for the other, else does something short meanwhile
          let s = q.id === 'leimen' || q.id === 'platten' ? 400 : 0;
          if (zuZweit && !beide) {
            const f = max(...wer.map(e => e.frei));
            if (f - t > 25) continue;
            s += 300;
          }
          if (wer[w].id === q.id) s += gleich;
          if (wer.length > 1 && MASCHINE.has(q.id) === (w === 0)) s += rolle;
          s += zug * j.i - j.b * 40;
          if (!best || s > best.s) best = { s, j, q, st, d, lang, zuZweit, warten: zuZweit && !beide };
        }
        if (!best) continue;
        if (best.warten) {
          wer[w].frei = max(...wer.map(e => e.frei)); // (stands ready)
          wer[w].id = '';
          getan = true;
          continue;
        }
        const { j, q, d, lang, st, zuZweit } = best,
          // over the break and the night: the same goes on afterwards
          laufe = (von, dauer) => {
            const T = [];
            let s = von,
              rest = dauer;
            while (rest > 1e-6 && T.length < 40) {
              const am = q.ganz || q.id === 'oelen' || q.id === 'platten',
                [x, y] = K.fenster(s, am),
                bis = am ? x + rest : min(y, x + rest);
              T.push([x, bis]);
              rest -= bis - x;
              s = bis + 1e-6;
            }
            return T;
          },
          T = laufe(t, max(d, 0.5)),
          e1 = T[T.length - 1][1],
          e2 = lang > d + 1e-6 ? (([, y]) => y)(laufe(t, lang).pop()) : e1;
        for (const v of zuZweit ? wer.keys() : [w]) {
          for (const [von, bis] of T) B.push({ wer: v, q, von, bis, b: j.b, paar: zuZweit });
          Object.assign(wer[v], { frei: e1, id: q.id });
        }
        if (q.gross) gross = e2;
        let bereit = e2;
        if (q.w) {
          bereit = e2 + q.w;
          if (q.id !== 'leimen') PLATZ.set(q.id, [...(PLATZ.get(q.id) || []).filter(e => e[0] > t), [bereit, st]]);
          W.push({ id: q.id, name: { leimen: 'Leim', waessern: 'Trocknen', raeuchern: 'Kiste', oelen: 'Öl' }[q.id] || q.name, von: e2, bis: bereit }); // prettier-ignore
        }
        if (q.ort) {
          const O = ort(q.ort),
            i = O.frei.indexOf(min(...O.frei));
          O.frei[i] = q.id === 'leimen' ? bereit : e2;
          O.id = q.id;
        }
        if (q.id === 'fein' || (q.id === 'schleifen' && !A.some(e => e.id === 'fein'))) schliff = max(schliff, e2);
        if (q.id === 'oelen') {
          oel = max(oel, e2);
          trocken = max(trocken, bereit);
        }
        ende = max(ende, e2);
        // on it goes
        const mit = q.serie && !j.block ? J.filter(e => e.b === j.b && !e.block) : [j];
        for (const e of mit) {
          e.ab = bereit;
          if (q.stufen && ++e.stufe < q.stufen) continue;
          e.i++;
        }
        if (j.block && j.i >= vor) {
          // the block has become boards: so many lots, none larger than what has room to dry
          const eng = min(...A.slice(vor).filter(e => e.w && e.p).map(e => floor(e.p)), n), // prettier-ignore
            k = max(lose, ceil(n / max(1, eng)));
          J.splice(J.indexOf(j), 1);
          for (let i = 0; i < k; i++) {
            const st1 = floor(((i + 1) * n) / k) - floor((i * n) / k);
            if (st1) J.push({ b: j.b, i: j.i, q: st1, ab: bereit });
          }
        }
        getan = true;
        break;
      }
      if (getan) continue;
      // nothing to do now: on to the next moment something becomes free
      let nx = Infinity;
      for (const e of wer) if (e.frei > t + 1e-6) nx = min(nx, e.frei);
      for (const j of J) if (j.ab > t + 1e-6) nx = min(nx, j.ab);
      for (const O of ORT.values()) for (const f of O.frei) if (f > t + 1e-6) nx = min(nx, f);
      for (const L of PLATZ.values()) for (const e of L) if (e[0] > t + 1e-6) nx = min(nx, e[0]);
      if (gross > t + 1e-6) nx = min(nx, gross);
      // (or the day is over)
      t = min(nx, t < zu ? zu + 1e-3 : spaet + 1e-3);
    }
    return { B, W, schliff, oel, trocken, ende, voll: runden < 6000 };
  }
  // bars of one step that follow each other are one bar
  function binde(B) {
    const L = [];
    for (const e of B.slice().sort((a, b) => a.wer - b.wer || a.von - b.von)) {
      const v = L[L.length - 1];
      if (v && v.wer === e.wer && v.b === e.b && v.q.name === e.q.name && v.paar === e.paar && e.von - v.bis < 2)
        v.bis = max(v.bis, e.bis); // prettier-ignore
      else L.push(Object.assign({}, e));
    }
    return L;
  }
  // minutes one stands about between two bars of the same day
  function luecken(L) {
    let s = 0;
    for (let i = 1; i < L.length; i++)
      if (L[i].wer === L[i - 1].wer && floor(L[i].von / TAG) === floor(L[i - 1].von / TAG)) s += max(0, L[i].von - L[i - 1].bis - PAUSE); // prettier-ignore
    return s;
  }
  function plane(R, o0 = {}) {
    const o = Object.assign({ leute: 2, bloecke: 1, wann: 'wochenende', abend: false, schleifer: 1, auslauf: false, stunden: 8 }, o0); // prettier-ignore
    o.leute = o.leute > 1 ? 2 : 1;
    o.bloecke = max(1, min(3, round(o.bloecke)));
    o.stunden = max(2, min(12, o.stunden));
    o.aufgaben = aufgaben(R, o);
    o.kalender = kalender(o);
    // several habits – how many boards go on together, whether one stays at a machine or takes the farthest lot –, the best of them
    let best = null;
    for (const lose of o.leute > 1 ? [1, 3, 4, 5] : [1, 2, 3])
      for (const gleich of o.leute > 1 ? [10] : [10, 60])
        for (const rolle of o.leute > 1 ? [45, 900] : [0])
          for (const zug of o.leute > 1 ? [0, 15, 60] : [0, 15]) {
            const v = versuch(R, o, { lose, gleich, rolle, zug }),
              L = binde(v.B),
              // (the end counts; a day with fewer changes, and without standing about, is the better one)
              wert = v.oel + v.ende * 0.3 + L.length * 2.5 + luecken(L) * 0.25 + (v.voll ? 0 : 1e6);
            if (!best || wert < best.wert - 0.5) best = { v, L, wert, lose };
          }
    const { v, L } = best,
      tage = new Map(),
      tag = d => {
        if (!tage.has(d)) tage.set(d, { tag: d, name: TAGE[d % 7], balken: [], warten: [] });
        return tage.get(d);
      };
    for (const e of L) {
      const d = floor(e.von / TAG);
      tag(d).balken.push({ wer: e.wer, id: e.q.id, name: e.q.name, g: e.q.g, von: e.von - d * TAG, bis: e.bis - d * TAG, b: e.b, paar: !!e.paar }); // prettier-ignore
    }
    for (const e of v.W)
      for (let d = floor(e.von / TAG); d * TAG < e.bis; d++) {
        const T = tage.get(d);
        if (T && min(e.bis, (d + 1) * TAG) - max(e.von, d * TAG) > 1) T.warten.push({ id: e.id, name: e.name, von: max(0, e.von - d * TAG), bis: min(TAG, e.bis - d * TAG) }); // prettier-ignore
      }
    const D = [...tage.values()].sort((a, b) => a.tag - b.tag);
    for (const T of D) {
      T.balken.sort((a, b) => a.wer - b.wer || a.von - b.von);
      T.von = min(...T.balken.map(e => e.von));
      T.bis = max(...T.balken.map(e => e.bis));
    }
    // where the time goes: the tool that is in somebody's hands longest
    const zeit = {};
    for (const e of L) if (!e.wer || !e.paar) zeit[e.q.name] = (zeit[e.q.name] || 0) + (e.bis - e.von);
    const [eng] = Object.entries(zeit).sort((a, b) => b[1] - a[1]);
    return {
      o: { leute: o.leute, bloecke: o.bloecke, wann: o.wann, abend: o.abend, stunden: o.stunden },
      n: o.aufgaben.n * o.bloecke,
      tage: D,
      los: D.length ? D[0].tag * TAG + D[0].von : 0,
      erst: o.kalender.erst,
      schliff: v.schliff,
      oel: v.oel,
      trocken: v.trocken,
      ende: v.ende,
      lose: best.lose,
      stufen: (o.aufgaben.A.find(q => q.id === 'leimen') || {}).stufen || 1,
      stunden: Array.from({ length: o.leute }, (_, w) => L.filter(e => e.wer === w).reduce((s, e) => s + e.bis - e.von, 0) / 60), // prettier-ignore
      eng: eng ? { name: eng[0], min: eng[1] } : null,
      werktage: D.filter(T => T.tag >= o.kalender.erst).length,
    };
  }
  // ---------------------------------------------------------------- in words ----------------------------------------------------------------
  const uhr = t => {
    const m = round((t % TAG) / 5) * 5;
    return `${floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  };
  // „Samstag“ within the first week, then „Samstag darauf“, then so many weeks later
  const ZAHL = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'];
  const zahl = v => ZAHL[v] || String(v);
  function tag(t, seit = 0) {
    const d = floor(t / TAG),
      w = floor((d - floor(seit / TAG)) / 7);
    return TAGE[d % 7] + (w < 1 ? '' : w < 2 ? ' darauf' : ` ${zahl(w)} Wochen später`);
  }
  function satz(P) {
    const zu = P.o.leute > 1,
      we = P.o.wann === 'wochenende',
      bis = P.tage.filter(T => T.tag >= P.erst && T.tag * TAG <= P.schliff),
      // so many weekends, or working days, until everything is sanded
      m = we ? new Set(bis.map(T => floor((T.tag - 5) / 7))).size : bis.length,
      was = P.o.bloecke > 1 ? `${zahl(P.o.bloecke)} Blöcke` : 'ein Block',
      dauer = we ? (m === 1 ? 'an einem Wochenende' : `an ${zahl(m)} Wochenenden`) : m === 1 ? 'an einem Tag' : `in ${zahl(m)} Tagen`, // prettier-ignore
      a = P.erst * TAG;
    return {
      kurz: `${zu ? 'Zu zweit' : 'Allein'} ist ${was} ${dauer} fertig geschliffen.`.replace(
        /ist (zwei|drei)/,
        'sind $1'
      ),
      dann: `Geschliffen am ${tag(P.schliff, a)} um ${uhr(P.schliff)} Uhr, das Öl trocken ${tag(P.trocken, a) === tag(P.ende, a) ? 'und' : `am ${tag(P.trocken, a)},`} alles verpackt am ${tag(P.ende, a)}.`,
    };
  }
  return { plane, satz, uhr, tag, TAGE, FOLGE, NAME, AUSLAUF, art };
})();
if (typeof window !== 'undefined') window.FPLAN = FPLAN;
