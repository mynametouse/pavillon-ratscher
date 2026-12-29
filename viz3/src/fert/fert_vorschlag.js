// ===================== V42: five complete workshops to choose from (FVORSCHLAG, pure) =====================
// Falko, 25.12.2026, 0:23: „Es wäre gut, wenn du dann auch komplette Gestaltungsvorschläge machst für die unterschiedlich abgestufte Effizienz und Kostenplanung … auf Kosten achten, also
// realistisch und nicht das Teuerste nehmen.“ A stage of the production as a place in the garden: what stands where (fert/fert_halle.js, the same as in the film), what of it needs a roof
// (fert/fert_dach.js), a floor, how much power at once, what all of it costs when one buys second-hand and builds oneself, and what a board costs then in minutes and money.
//   FVORSCHLAG.geschichte(B, wege, o)   the film's story of this board as far as the plan needs it (FBLOCK.ablauf)      .folge(B, wege, o) → FHALLE.folge of it
//   FVORSCHLAG.bau({ E, stufe, plan, F, wahl, da, baum, vor })  → V         E: as FABLAUF.rechne takes it, plan, F: FHALLE.plan and .folge (or GGFHALLE.grundriss), wahl: 'noetig' | 'alles' |
//                                       'plane', da: roofs there are [[x0, x1, y0, y1] …], baum: trunks [[x, y] …], all in the frame of the mill; vor: the V of the stage before
//        V: { id, name, satz, J, plan, F, wege: [{ von, nach, P, m }], m: metres the wood goes,
//             dach: { wahl, muss, soll, da, fehlt: m² of places, L: [{ x, y, w, d, q, r }], offen: names without a roof, eur, planen },  boden: { art, m2, kies, eur, osb, satz },
//             strom: { kw, wer: [names], reicht, volt400, eur, satz },  L: [{ name, wie, eur: [€ cheap, € at most] }] the machines,
//             eur: { geraete, dach, boden, strom, alles: [€ cheap, € at most] },  zeit: { m, eur, tag },  gewinn: { m, eur, tag, kosten, ab: boards until it is paid } | null }
//   FVORSCHLAG.decke(V, wahl), .dach(V, wahl)   the roofs, and V.dach for another choice        .svg(V, { nord })   the ground plan as a drawing (classes fv-…: css/gg_fertigung_vorschlag.css)
import { FABLAUF } from './fert_ablauf.js';
import { FBLOCK } from './fert_block.js';
import { FDACH } from './fert_dach.js';
import { FHALLE } from './fert_halle.js';
import { FHANDW } from './fert_hand.js';
import { FKAUF } from './fert_kauf.js';
import { FSTROM } from './fert_strom.js';
export const FVORSCHLAG = (() => {
  const { min, max, round, abs, hypot, ceil, floor, atan2, PI } = Math,
    r10 = v => round(v / 10) * 10,
    m2 = r => (r[1] - r[0]) * (r[3] - r[2]);
  // ---------------------------------------------------------------- the story ----------------------------------------------------------------
  const weg = (id, k) =>
    FABLAUF.weg(
      FABLAUF.SCHRITTE.find(q => q.id === id),
      k
    );
  function geschichte(B, we, o = {}) {
    const b = Object.assign({}, FBLOCK.brett(B, we)),
      J = o.J || FABLAUF.rechne(Object.assign({}, o.E, { B: b, wege: we })),
      M = Object.fromEntries(J.schritte.map(q => [q.id, q.m])),
      zeit = id => M[id] || 0;
    if (we['planen-o'] !== 'cnc') b.mehr = we.zugabe || 0;
    if (we.schweizer !== 'cnc' && b.winkel < 45) Object.assign(b, { winkel: 45, flach: true });
    return FBLOCK.ablauf(b, {
      rauch: b.holz === 'raeucher',
      presse: we.leimen === 'zwingen' ? 'zwingen' : 'rahmen',
      klotz: !!(weg('saegen', we.saegen).plan || {}).klotz,
      laden: (o.E || {}).laden,
      hobeln: /^(hobel|fein)$/.test(we.format),
      motor: we.saegen === 'mass',
      fraese: we['planen-o'] === 'cnc',
      hand: FHANDW.schritte(b, we, zeit),
      wege: we,
      min: zeit,
    });
  }
  const folge = (B, we, o) => FHALLE.folge(geschichte(B, we, o), we);
  // from place to place as the trolley is pushed
  function wege(plan, F) {
    const L = [];
    let a = null;
    for (const f of F) {
      const q = plan.ort[f.ort];
      if (!q || q.aussen) continue;
      if (a && a.id !== q.id) {
        const w = FHALLE.weg(plan, a.id, q.id),
          P = w ? w.P : [a.wagen.slice(0, 2), q.wagen.slice(0, 2)];
        L.push({ von: a.id, nach: q.id, P, m: w ? w.m : hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) });
      }
      a = q;
    }
    return L;
  }
  // ---------------------------------------------------------------- the roof ----------------------------------------------------------------
  const huelle = R => [0, 1, 2, 3].map(i => (i % 2 ? max : min)(...R.map(r => r[i]))),
    STEHT = 0.7; // so far before a machine somebody stands
  // the ground of a place that shall stay dry: its furniture and who works at it
  function trocken(e) {
    const r = huelle(e.moebel.filter(q => q[4] > 0.5).concat(e.moebel.length ? [] : [[e.x, e.x, e.y, e.y]])),
      q = ((round(e.az / 90) % 4) + 4) % 4,
      m = [r[0] - 0.1, r[1] + 0.1, r[2] - 0.1, r[3] + 0.1];
    m[[3, 1, 2, 0][q]] += [1, 1, -1, -1][q] * STEHT;
    return m;
  }
  function decke(V, wahl) {
    if (wahl === 'plane') return [];
    const { plan, baum } = V,
      // (its eaves reach over the edge a little)
      da = V.da.map(r => [r[0] - 0.12, r[1] + 0.12, r[2] - 0.12, r[3] + 0.12]),
      o = {
        baum,
        da,
        satt: 1.3, // (two small ones side by side drip on whoever walks between them)
        moebel: plan.L.flatMap(e => e.moebel),
        weg: V.wege.map(w => w.P),
      },
      offen = (art, D) => plan.L.filter(e => !e.aussen && FHALLE.ORT[e.id].dach === art).map(trocken).filter(r => FDACH.unter(r, D) < 0.65), // prettier-ignore
      N = FDACH.decke(offen('muss', da), o);
    if (wahl !== 'alles') return N;
    // … and over the rest as well: what is needed grows until all is dry
    const D = N.map(q => q.r),
      M = offen('soll', [...da, ...D]);
    return M.length ? FDACH.decke([...D, ...M], Object.assign({}, o, { alles: true })) : N;
  }
  const PLANE = [29, 46], // a tarpaulin of 4 × 6 m with eyelets
    KIES = [4, 7]; // € a m²: five centimetres of chippings on fleece under a roof where no slabs lie
  function dach(V, wahl) {
    const L = decke(V, wahl),
      D = [...V.da, ...L.map(q => q.r)],
      art = v => V.plan.L.filter(e => !e.aussen && FHALLE.ORT[e.id].dach === v),
      flaeche = E => round(E.reduce((s, e) => s + m2(trocken(e)), 0)),
      drin = e => FDACH.unter(trocken(e), D) > 0.7,
      offen = [...art('muss'), ...art('soll')].filter(e => !drin(e)),
      muss = offen.filter(e => FHALLE.ORT[e.id].dach === 'muss'),
      eur = L.reduce((s, q) => (([a, b]) => [s[0] + a, s[1] + b])(FDACH.eur(q.w, q.d)), [0, 0]);
    return {
      wahl,
      muss: flaeche(art('muss')),
      soll: flaeche(art('soll')),
      da: round(art('muss').concat(art('soll')).filter(e => FDACH.unter(trocken(e), V.da) > 0.7).reduce((s, e) => s + m2(trocken(e)), 0)), // prettier-ignore
      L,
      m2: round(L.reduce((s, q) => s + q.w * q.d, 0)),
      offen: offen.map(e => FHALLE.ORT[e.id].n),
      mussOffen: muss.map(e => FHALLE.ORT[e.id].n),
      planen: wahl === 'plane' ? muss.length : 0,
      eur: wahl === 'plane' ? [muss.length * PLANE[0], muss.length * PLANE[1]] : eur,
      // (a crown that reaches over a roof has to be cut back)
      krone: V.baum.filter(([x, y, r = 0]) => L.some(q => hypot(x - min(max(x, q.r[0]), q.r[1]), y - min(max(y, q.r[2]), q.r[3])) < r - 0.4)).length, // prettier-ignore
      zelt: L.reduce((s, q) => (([a, b]) => [s[0] + a, s[1] + b])(FDACH.plane(q.w, q.d)), [0, 0]),
    };
  }
  // ---------------------------------------------------------------- floor and power ----------------------------------------------------------------
  // Slabs 50 × 50 × 5 on five centimetres of chippings over gravel, laid by oneself – at most what the planner's list says for them –; boards of OSB on pallets do for two or three years
  const PLATTEN = [22, 60],
    OSB = [12, 20];
  function boden(V) {
    const { plan, stufe } = V,
      feld = plan.w * plan.d,
      // today and with the same machines firm lawn will do; only where the trolley goes a path of slabs saves much pushing
      n = { heute: 0, schnell: 1 }[stufe] ?? 2,
      platten = n === 2 ? feld : n === 1 ? plan.w * 1.4 : 0,
      kies = n < 2 ? max(0, V.dach.m2 - platten) : 0,
      satz = [
        kies ? 'Splitt auf Vlies unter dem Dach, sonst wie heute auf dem Rasen.' : 'Wie heute auf dem Rasen. Wo es weich ist, hilft ein Brett unter den Füßen.', // prettier-ignore
        'Ein Weg aus Gehwegplatten für den Rollwagen. Die Maschinen stehen auf Splitt oder festem Rasen.',
        'Gehwegplatten auf Splitt für Fräse und Wagen, selbst verlegt.',
      ][n];
    return {
      art: n === 2 ? 'platten' : 'kies',
      m2: round(platten),
      kies: round(kies),
      eur: [0, 1].map(i => r10(PLATTEN[i] * platten + KIES[i] * kies)),
      osb: n === 2 ? OSB.map(p => r10(p * feld)) : null,
      satz,
    };
  }
  // What can run at the same time: a machine that works by itself, and the hungriest one somebody stands at; two at their machines where none works by itself
  function strom(V) {
    const { J, plan } = V,
      W = J.wege,
      M = FSTROM.MASCH,
      kw = (id, mit) => ((M[id].kurz || M[id].w) + (mit ? M[mit].w : 0)) / 1000,
      hand = [
        ['Blockbandsäge', kw('saege')],
        ...(W['planen-o'] !== 'cnc' && !/lohn|breitband/.test(W['planen-o']) ? [['Trommelschleifer', kw('trommel', 'absaugung')]] : []), // prettier-ignore
        ...(W.format === 'schlitten' || W.schweizer !== 'cnc'
          ? [['Tischkreissäge', kw('kreissaege', 'absaugung')]]
          : []),
        ...(W.schleifen !== 'arm' ? [['Schleifer mit Sauger', kw('exzenter', 'sauger')]] : []),
      ].sort((a, b) => b[1] - a[1]),
      allein = [
        ...(W['planen-o'] === 'cnc' ? [['Portalfräse', kw('fraese')]] : []),
        ...(W.leimen === 'warm' ? [['Leimstation', 3.5]] : []),
        ...(W.schleifen === 'arm'
          ? [['Greifarm mit Schleifteller', 1.2]]
          : W.wenden === 'arm'
            ? [['Greifarm', 0.35]]
            : []),
      ],
      L = allein.length ? [...allein, hand[0]] : hand.slice(0, 2),
      summe = round(L.reduce((s, q) => s + q[1], 0) * 10) / 10,
      Q = FSTROM.QUELLEN[0].ac / 1000,
      volt400 = W.leimen === 'warm' || /breitband/.test(W['planen-o'] + W.schleifen + W.fein),
      fest = W['planen-o'] === 'cnc' || volt400, // (from the router on: no drum of cable on the way of the trolley)
      m = ceil(plan.w + 6),
      eur = [0, 0],
      dazu = ([a, b]) => ((eur[0] += a), (eur[1] += b));
    if (fest) (dazu([100, 250]), dazu([r10(2.25 * m), r10(3.2 * m)])); // prettier-ignore
    if (volt400) dazu([800, 2000]);
    const zahl = v => v.toLocaleString('de-DE', { maximumFractionDigits: 1 }),
      wer = L.map(q => q[0]),
      reicht = summe <= Q;
    return {
      kw: summe,
      wer,
      reicht,
      volt400,
      m: fest ? m : 0,
      eur: eur.map(r10),
      satz:
        (reicht
          ? `${wer.join(' und ')} ziehen zusammen ${zahl(summe)} kW. Euer Stromerzeuger gibt ${zahl(Q)}, das reicht.`
          : `Euer Stromerzeuger gibt ${zahl(Q)} kW: ${wer[0]} und ${wer[wer.length - 1]} nacheinander.`) +
        (volt400 ? ' Für die Leimstation ein zweiter mit 400 Volt.' : ''),
      braucht: fest ? `Verteiler und ${m} m Erdkabel` : 'Kabeltrommel, wie heute',
    };
  }
  // ---------------------------------------------------------------- the machines ----------------------------------------------------------------
  // The cheap and honest way: second-hand where one finds it, made oneself where one can, else new in a plain version (fert/fert_kauf.js knows what is sold used)
  const KAUF = { 'ws-plattenwagen': 'plattenwagen', 'ws-trockenregal': 'regal', 'ws-presse': 'rahmenpresse', 'ws-packtisch': 'packen', 'fert-tauchbad': 'tauch', 'fert-raeucherkiste': 'gross' }, // prettier-ignore
    ALT = { 'fert-arm': [3000, 8000] }, // (an arm from a factory that has changed over)
    SELBST = /^(Leimrolle|Leimgerät|Zu zweit|Schablone|Blatt|Roller|Prüfplatz mit Anschlag|Dichter Schrank)/,
    KURZ = [
      [/^Leimrolle und Pressrahmen/, 'Pressrahmen mit zehn Stangen'],
      [/^Leimgerät mit Walze, Press/, 'Leimgerät und Pressrahmen'],
      [/^Leimgerät und Rahmenpresse/, 'Leimgerät mit Walze'],
      [/^Zu zweit, den Rest/, 'Klotz für den Rest'],
      [/^Den ganzen Block hobeln/, 'Handhobel, elektrisch'],
      [/^Alle hintereinander/, 'Schleifband mit Korn 40'],
      [/^Schablone als Rahmen/, 'Rahmen für die Saftrille'],
      [/^Blatt einmal schräg/, 'Lade für die Schweizer Kante'],
      [/^Roller, auf Leisten/, 'Gestell mit Spitzen, Roller'],
      [/^Prüfplatz mit Anschlag/, 'Prüfplatz mit Streiflicht'],
      [/^Mit dem Hubtisch/, 'Hubtisch auf Rollen'],
      [/^Säge mit elektrischer Höhe/, 'Elektrische Höhe an der Säge'],
      [/^Schleifteller am Greifarm/, 'Zubehör für den Greifarm'],
      [/^Nebel im Trockenwagen/, 'Haube mit Nebel'],
      [/^Dichter Schrank/, 'Räucherschrank mit Lüfter'],
    ];
  function geraete(J, J0) {
    const da = new Set(J0.maschinen.map(q => q.typ)),
      einmal = new Set(),
      L = [];
    for (const q of FABLAUF.dazu(J0, J).L) {
      // (the gluing table of today does, with whatever is pressed on it; one grit of belt is bought once)
      if (q.typ === 'ws-leimtisch' && da.has(q.typ)) continue;
      const k = KURZ.find(e => e[0].test(q.name)),
        name = k ? k[1] : q.name;
      if (einmal.has(name)) continue;
      einmal.add(name);
      const D = KAUF[q.typ]
          ? FKAUF.ding(KAUF[q.typ])
          : /Hubtisch/.test(name)
            ? FKAUF.ding('hub')
            : /hobel/.test(name)
              ? FKAUF.ding('block')
              : null,
        alt = (D && D.gebraucht) || ALT[q.typ],
        selbst = SELBST.test(q.name) || (D && D.bau),
        billig = alt ? ((alt[0] + alt[1]) / 2) * q.n : q.eur[0] + 0.3 * (q.eur[1] - q.eur[0]);
      L.push({ typ: q.typ, name: q.n > 1 ? `${q.n} × ${name}` : name, wie: alt ? 'gebraucht' : selbst ? 'selbst gebaut' : 'neu', eur: [r10(min(billig, q.eur[1])), r10(q.eur[1])] }); // prettier-ignore
    }
    // (in the film the boards roll from place to place from the first day on)
    L.push({ typ: 'fert-rollwagen', name: 'Rollwagen für Bretter', wie: 'selbst gebaut', eur: [110, 180] });
    return L.sort((a, b) => b.eur[0] - a.eur[0]);
  }
  // ---------------------------------------------------------------- all of it ----------------------------------------------------------------
  function bau({ E = {}, stufe = 'heute', plan, F, wahl = 'noetig', da = [], baum = [], vor = null }) {
    const S = FABLAUF.STUFEN.find(q => q.id === stufe),
      we = S ? S.wege : E.wege,
      J = FABLAUF.rechne(Object.assign({}, E, { wege: we })),
      J0 = FABLAUF.stufe('heute', E),
      V = { id: stufe, stufe, name: S ? S.name : 'Eigene Mischung', satz: S ? S.satz : '', zukunft: !!(S && S.zukunft), J, plan, F, da, baum }; // prettier-ignore
    V.wege = wege(plan, F);
    V.m = round(V.wege.reduce((s, w) => s + w.m, 0));
    V.strom = strom(V);
    V.L = geraete(J, J0);
    V.zeit = { m: J.m, eur: J.kosten.alles, tag: J.proTag };
    return waehle(V, wahl, vor);
  }
  // another roof: only that and the sum are reckoned anew
  function waehle(V, wahl, vor = V.vor) {
    V.dach = dach(V, wahl);
    V.boden = boden(V);
    const summe = L => L.reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]),
      T = { geraete: summe(V.L.map(q => q.eur)), dach: V.dach.eur, boden: V.boden.eur, strom: V.strom.eur };
    V.eur = Object.assign(T, { alles: summe(Object.values(T)).map(r10) });
    V.vor = vor;
    V.gewinn = null;
    if (vor) {
      const kosten = V.eur.alles[0] - vor.eur.alles[0],
        je = vor.zeit.eur - V.zeit.eur;
      V.gewinn = {
        name: vor.name,
        m: vor.zeit.m - V.zeit.m,
        eur: je,
        tag: V.zeit.tag - vor.zeit.tag,
        kosten,
        ab: je > 0.05 ? ceil(max(0, kosten) / je) : null,
      };
    }
    return V;
  }
  // ---------------------------------------------------------------- the drawing ----------------------------------------------------------------
  const FARBE = { platten: 'holz', leim: 'holz', saege: 'saege', trommel: 'saege', kreis: 'saege', format: 'saege', breitband: 'saege', fraese: 'fraese', arm: 'fraese', fraestisch: 'fraese', fraesplatz: 'fraese', hobelbank: 'bank', bank: 'bank', wasser: 'wasser', rauch: 'rauch', oel: 'oel', gravur: 'ende', kamera: 'ende', ende: 'ende' }, // prettier-ignore
    NAME = { platten: ['Platten'], leim: ['Leimen'], saege: ['Blockband-', 'säge'], trommel: ['Trommel-', 'schleifer'], kreis: ['Kreissäge'], format: ['Formatsäge'], breitband: ['Breitband-', 'schleifer'], fraese: ['Portalfräse'], arm: ['Greifarm'], fraestisch: ['Frästisch'], fraesplatz: ['Fräsplatz'], hobelbank: ['Hobelbank'], bank: ['Schleifbank'], wasser: ['Wässern'], rauch: ['Räuchern'], oel: ['Ölen'], gravur: ['Laser'], kamera: ['Prüfen mit', 'Kamera'], ende: ['Prüfen und', 'packen'] }; // prettier-ignore
  const f1 = v => v.toFixed(1),
    f2 = v => v.toFixed(2),
    zahl = v => v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  // a line through the points P with round corners, and little arrows on it
  function linie(P, X, Y, S) {
    const Q = P.map(p => [X(p[0]), Y(p[1])]).filter(
      (p, i, L) => !i || hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 1
    );
    if (Q.length < 2) return ['', []];
    let d = `M${f1(Q[0][0])} ${f1(Q[0][1])}`;
    for (let i = 1; i < Q.length - 1; i++) {
      const [a, b, c] = [Q[i - 1], Q[i], Q[i + 1]],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        m = hypot(c[0] - b[0], c[1] - b[1]),
        r = min(0.45 * S, l / 2, m / 2);
      d += `L${f1(b[0] - ((b[0] - a[0]) / l) * r)} ${f1(b[1] - ((b[1] - a[1]) / l) * r)}Q${f1(b[0])} ${f1(b[1])} ${f1(b[0] + ((c[0] - b[0]) / m) * r)} ${f1(b[1] + ((c[1] - b[1]) / m) * r)}`; // prettier-ignore
    }
    const e = Q[Q.length - 1];
    d += `L${f1(e[0])} ${f1(e[1])}`;
    // an arrow in the middle of every longer straight piece
    const A = [];
    for (let i = 1; i < Q.length; i++) {
      const [a, b] = [Q[i - 1], Q[i]],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        n = max(l > 1.1 * S ? 1 : 0, floor(l / (3.2 * S)));
      for (let k = 0; k < n; k++) A.push([a[0] + ((b[0] - a[0]) * (k + 0.55)) / n, a[1] + ((b[1] - a[1]) * (k + 0.55)) / n, (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI]); // prettier-ignore
    }
    return [d, A];
  }
  function svg(V, { nord = null, breite = 0, hoehe = 0 } = {}) {
    const { plan, dach: D } = V,
      E = plan.L.filter(e => !e.aussen),
      R = [plan.rahmen, ...E.flatMap(e => e.moebel), ...D.L.map(q => q.r)],
      K0 = huelle(R),
      // (a roof somewhere else in the garden would only make the plan small)
      daNah = V.da.filter(r => r[0] < K0[1] + 1.6 && r[1] > K0[0] - 1.6 && r[2] < K0[3] + 1.6 && r[3] > K0[2] - 1.6),
      K = huelle([...R, ...daNah]),
      rand = [0.45, 0.45, 0.95, 0.75], // left, right, below (the measure), above
      [x0, x1, y0, y1] = [K[0] - rand[0], K[1] + rand[1], K[2] - rand[2], K[3] + rand[3]],
      S = breite ? min(breite / (x1 - x0), (hoehe || 1e9) / (y1 - y0)) : 40,
      W = max(breite, (x1 - x0) * S), // (as wide as its place, more lawn at both sides)
      H = (y1 - y0) * S,
      X = x => (x - x0) * S + (W - (x1 - x0) * S) / 2,
      Y = y => (y1 - y) * S,
      Z = [],
      rect = (r, k, rx = 0) => Z.push(`<rect class="${k}" x="${f1(X(r[0]))}" y="${f1(Y(r[3]))}" width="${f1((r[1] - r[0]) * S)}" height="${f1((r[3] - r[2]) * S)}"${rx ? ` rx="${rx}"` : ''}/>`), // prettier-ignore
      text = (x, y, s, k, a = 'middle') =>
        Z.push(`<text class="${k}" x="${f1(x)}" y="${f1(y)}" text-anchor="${a}">${s}</text>`);
    // ---- the lawn, a dot every metre
    Z.push(`<defs><pattern id="fv-r" width="${f2(S)}" height="${f2(S)}" patternUnits="userSpaceOnUse" x="${f2(X(0) % S)}" y="${f2(Y(0) % S)}"><circle class="fv-punkt" cx="0.8" cy="0.8" r="0.8"/></pattern></defs>`); // prettier-ignore
    Z.push(
      `<rect class="fv-rasen" width="${f1(W)}" height="${f1(H)}"/><rect width="${f1(W)}" height="${f1(H)}" fill="url(#fv-r)"/>`
    );
    // ---- the crowns of the trees lie under all, their trunks on it
    for (const [x, y, r = 1.5] of V.baum)
      if (X(x) > -r * S && X(x) < W + r * S && Y(y) > -r * S && Y(y) < H + r * S)
        Z.push(`<circle class="fv-krone" cx="${f1(X(x))}" cy="${f1(Y(y))}" r="${f1(r * S)}"/>`);
    // ---- floor, roofs
    if (V.boden.art === 'platten') rect(plan.rahmen, 'fv-boden', 3);
    for (const r of V.da) rect(r, 'fv-heute', 2);
    for (const q of D.L) rect(q.r, 'fv-dach', 2);
    // ---- the places: the ground they need, what stands there
    for (const e of E) {
      const f = 'fv-f-' + (FARBE[e.id] || 'ende'),
        a = huelle([...e.moebel, ...e.moebel]);
      rect([a[0] - 0.08, a[1] + 0.08, a[2] - 0.08, a[3] + 0.08], 'fv-ort ' + f, 5);
    }
    for (const e of E) {
      const f = 'fv-f-' + (FARBE[e.id] || 'ende');
      for (const m of e.moebel.slice().sort((a, b) => a[4] - b[4]))
        rect(m, `fv-ding ${f}${m[4] > 1.2 ? ' hoch' : ''}`, 2);
    }
    for (const p of V.baum)
      Z.push(`<circle class="fv-baum" cx="${f1(X(p[0]))}" cy="${f1(Y(p[1]))}" r="${f1(max(3, 0.16 * S))}"/>`);
    // ---- the way of the wood: one drawing for a stretch it goes twice
    const gezeichnet = new Set(),
      A = [];
    for (const w of V.wege) {
      const k = [w.von, w.nach].sort().join('>');
      const [d, pf] = linie(w.P, X, Y, S);
      if (d) Z.push(`<path class="fv-weg" d="${d}"/>`);
      if (!gezeichnet.has(k)) A.push(...pf);
      gezeichnet.add(k);
    }
    const nah = [];
    for (const [x, y, w] of A) {
      if (nah.some(q => hypot(q[0] - x, q[1] - y) < 0.7 * S)) continue;
      nah.push([x, y]);
      Z.push(
        `<path class="fv-pfeil" d="M-3.6-3.4L3.4 0L-3.6 3.4" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(w)})"/>`
      );
    }
    // ---- names, and in which order the wood comes there
    const nr = new Map();
    let n = 0,
      vorher = '';
    for (const f of V.F) {
      const q = plan.ort[f.ort];
      if (!q || q.aussen || f.ort === vorher) continue;
      vorher = f.ort;
      nr.set(f.ort, [...(nr.get(f.ort) || []), ++n]);
    }
    // (one name never lies on another: it gives way by a line, up or down)
    const Q = [],
      frei = (x, y, b, h) => !Q.some(q => abs(q[0] - x) < (q[2] + b) / 2 && abs(q[1] - y) < (q[3] + h) / 2);
    for (const e of E) {
      const M = e.moebel.filter(q => q[4] > 0.25),
        // (the router with the arm beside it: its name stands on itself)
        a = e.id === 'fraese' ? e.moebel[0] : huelle(M.length ? M : e.moebel),
        T = NAME[e.id] || [FHALLE.ORT[e.id].n],
        N = nr.get(e.id) || [],
        eins = T.map(t => t.replace(/-$/, '')).join(T[0].endsWith('-') ? '' : ' '),
        quer = (a[1] - a[0]) * S,
        zeilen = T.length > 1 && quer > eins.length * 6.2 ? [eins] : T,
        b = max(...zeilen.map(t => t.length)) * 6.3,
        h = zeilen.length * 12.5 + (N.length ? 17 : 0),
        cx = min(max(X((a[0] + a[1]) / 2), b / 2 + 2), W - b / 2 - 2),
        my = Y((a[2] + a[3]) / 2),
        cy = [0, -14, 14, -26, 26, -38, 38].map(d => my + d).find(y => frei(cx, y, b, h)) ?? my;
      Q.push([cx, cy, b, h]);
      zeilen.forEach((t, i) => text(cx, cy - h / 2 + 10 + i * 12.5, t, 'fv-name'));
      if (N.length) {
        const s = N.join(' · '),
          w = max(15, s.length * 5.4 + 7),
          y = cy - h / 2 + zeilen.length * 12.5 + 2;
        Z.push(`<rect class="fv-nr" x="${f1(cx - w / 2)}" y="${f1(y)}" width="${f1(w)}" height="14" rx="7"/>`);
        text(cx, y + 10.4, s, 'fv-nrt');
      }
    }
    // ---- what the rest is: each word where nothing else is written and no wood goes
    const G = V.wege.flatMap(w => w.P.slice(1).map((q, i) => [X(w.P[i][0]), Y(w.P[i][1]), X(q[0]), Y(q[1])])),
      fern = (x, y) =>
        min(
          99,
          ...G.map(([a, b, c, d]) => {
            const l = (c - a) ** 2 + (d - b) ** 2,
              t = l ? min(1, max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0;
            return hypot(a + t * (c - a) - x, b + t * (d - b) - y);
          })
        ),
      wort = (s, k, px, L) => {
        const b = s.length * px,
          O = L.map(([x, y]) => [min(max(x, b / 2 + 4), W - b / 2 - 4), y]).filter(([x, y]) => y > 6 && y < H - 6 && frei(x, y, b, 11)), // prettier-ignore
          e = O.find(([x, y]) => [-0.45, 0, 0.45].every(u => fern(x + u * b, y) > 7)) || O[0];
        if (!e) return;
        Q.push([e[0], e[1], b, 11]);
        text(e[0], e[1] + 3.6, s, k);
      };
    // (the measure: how long, how deep)
    const [mx0, mx1] = [X(plan.rahmen[0]), X(plan.rahmen[1])],
      yb = Y(K[2]) + 0.66 * S;
    Z.push(
      `<path class="fv-mass" d="M${f1(mx0)} ${f1(yb)}H${f1(mx1)}M${f1(mx0)} ${f1(yb - 4)}v8M${f1(mx1)} ${f1(yb - 4)}v8"/>`
    );
    wort(`${zahl(plan.w)} m lang, ${zahl(plan.d)} m tief, ${round(plan.w * plan.d)} m²`, 'fv-masst', 5.6, [
      [(mx0 + mx1) / 2, yb - 9],
    ]);
    for (const r of daNah)
      if (r[1] - r[0] > 1.2) wort('Unterstand, heute', 'fv-klein', 5.2, [[X((r[0] + r[1]) / 2), Y(r[2]) + 8], [X((r[0] + r[1]) / 2), Y(r[3]) - 8]]); // prettier-ignore
    for (const q of D.L) {
      const t = `Dach ${zahl(q.w)} × ${zahl(q.d)} m`,
        h = t.length * 2.9 + 3,
        [l, m, r] = [X(q.r[0]) + h, X(q.x), X(q.r[1]) - h];
      wort(t, 'fv-dacht', 5.8, [-1, 1].flatMap(o => [l, r, m].map(x => [x, o < 0 ? Y(q.r[3]) - 8 : Y(q.r[2]) + 8])).concat([[l, Y(q.r[2]) - 8], [r, Y(q.r[2]) - 8]])); // prettier-ignore
    }
    for (const [x, y] of V.baum)
      if (X(x) > 24 && X(x) < W - 24 && Y(y) > 14 && Y(y) < H - 14)
        wort('Baum', 'fv-klein', 5.4, [[0, 14], [0, -13], [-22, 0], [22, 0]].map(o => [X(x) + o[0], Y(y) + o[1]])); // prettier-ignore
    // ---- north
    if (nord !== null) {
      const x = W - 20,
        y = 22;
      Z.push(
        `<g class="fv-nord" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(nord)})"><path d="M0-12L4.5 6L0 3L-4.5 6Z"/></g>`
      );
      text(x, y + 22, 'N', 'fv-klein');
    }
    return `<svg class="fv-plan" viewBox="0 0 ${f1(W)} ${f1(H)}" role="img" aria-label="Grundriss: ${V.name}, ${zahl(plan.w)} mal ${zahl(plan.d)} Meter">${Z.join('')}</svg>`;
  }
  return { geschichte, folge, bau, waehle, decke, dach, trocken, wege, svg, PLATTEN, OSB, PLANE, NAME };
})();
if (typeof window !== 'undefined') window.FVORSCHLAG = FVORSCHLAG;
