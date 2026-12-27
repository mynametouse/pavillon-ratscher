// ===================== V28: from the glued panels to the blanks (FBLOCK, pure) =====================
// Falko, 23.12.2026, 22:08: how the boards are really made. Panels of glued oak from the store, 18 mm thick and 80 cm long, are laid flat upon one another with
// wood glue and pressed (fert/fert_presse.js). The block is set upright into the band sawmill by two people: first a thin slice off the top so that it is straight, then blank after
// blank from above, each 3 mm thicker than the board (o.mehr, B.mehr: 2, when the band runs straight). The blade goes no higher than some 40 cm over the rails and no lower than 5 (Falko, 24.12.2026), so it takes two
// goes: standing on the ground between the rails for the upper half, on a board between them for the rest. End grain lies on top of every one of them. The sides are trimmed on the table saw today, by the router
// tomorrow; last before the oil the sanded board goes over night into a box with ammonia water.
// Millimetres, minutes, grams; nothing here knows the page.
//   FBLOCK.PLATTE .SAEGE .GROESSEN      the panels, the cuts, the three boards of the shop (finished measures)
//   FBLOCK.passend(l, b)     how the panels lie for a board: { quer, w: breadth of the panels, n: layers, l, b: the board it really becomes, rl, rb: the blank }
//   FBLOCK.plan(B)           the block of a board B { l, b, h }: panels, size, weight, glue, press, cuts, blanks (n, n1 of them in the first go), halb: how high what
//                            is moved onto the board is, what is left over        .BAND  how high over the ground the blade can be, and the board
//                            (B, { klotz: true }): with a third go, the rest screwed onto a wooden block
//   FBLOCK.bedarf(L)         [{ B, n }] so many boards → blocks, panels, glue, boards that come out
//   FBLOCK.tief(h) .dunkel(h) .durch(H)     smoking: how deep after h hours, how dark (0 … 1), hours until a board H thick is dark all through
//   FBLOCK.ablauf(B, { rauch, stunden, presse, klotz, hobeln, fraese, hand })    what one watches (gg/gg_fertigung_block.js): { schritte, d, kapitel }        .stelle(P, t, out)
//                            hand: the steps by hand between the saw and the box (fert/fert_hand.js), instead of the router; plane: the drum sander stands under a tarpaulin
//   FBLOCK.fahrten(A, o)     V42: the same story, but between two steps at different places the wood is brought from one to the other (gg/gg_fertigung_wagen.js):
//                            o = { ort(s) → id of its place, weg(a, b, was) → { P, m, von, nach, z } or null (nothing to bring: they are one, or the two carry it), dauer(f) → seconds,
//                            richte(L) (all trips, before they are timed), fraese: the router stands and has a place 'fraese', ueber: [text, tun] of a first look at the whole workshop }
//                            → A with steps { id: 'fahrt-3', fahrt: { was: 'platten' | 'block' | 'bretter' | 'arm' (panels by hand), zu, n, a, b, … }, ort }, every step with its place; A.halt: there the router
//                            takes over (s)
//   FBLOCK.zustand(L, i, B)  what the boards look like after step i: roh | fein | nass | rauch | oel      .ZUM[id]   „zum Packtisch“
import { KSAEGE } from '../werk/mod_saege_klein.js';
import { FHEBEN } from './fert_heben.js';
import { FPRESSE } from './fert_presse.js';
import { FPLATTE } from './fert_platten.js';
import { FSTATION } from './fert_station.js';
export const FBLOCK = (() => {
  const { min, max, round, floor, ceil, sqrt, exp } = Math;
  const PLATTE = { d: FPLATTE.D, l: FPLATTE.HOCH, breiten: FPLATTE.BREITEN }; // (l: the longest; how long the pieces really are says the shop: FPLATTE.wahl)
  // the kerf of the band; what the first straight cut takes at least; how much thicker a blank is than its board
  const SAEGE = { spalt: 2, oben: 10, mehr: 3 };
  // the small mill: how high over the ground the blade comes, how low, and on what the second half stands
  const BAND = (({ M, AUF }) => ({
    hoch: round((M.ok + M.hoch) * 1000),
    tief: round((M.ok + M.tief) * 1000),
    brett: round((AUF + M.brett) * 1000),
  }))(KSAEGE);
  const RAND = 1; // so much goes off all round at least, or the side does not become clean
  const DICHTE = 0.7, // g/cm³, oak as it comes from the store
    LEIM = 150, // g/m² in every joint (data sheet of a common D3 glue, looked up 23.12.2026; the same sheet: open for ten minutes at most, 0.3–0.5 N/mm² on hard wood)
    TROCKEN = 240, // minutes in the press before it is sawn (Falko, 23.12.2026)
    RAUCH = 16; // hours in the box: over night to one day (Falko)
  const GROESSEN = [
    { id: 'klein', name: 'Klein', nenn: '30 × 20', l: 300, b: 198, h: 25 },
    { id: 'mittel', name: 'Mittel', nenn: '40 × 25', l: 398, b: 250, h: 30 },
    { id: 'gross', name: 'Groß', nenn: '50 × 30', l: 498, b: 300, h: 35 },
  ];
  // The panels lie along the board's length or across it: as he does it – little is cut off, and not more joints than it needs. A board as long as the panel
  // is wide loses the millimetre all round: from 40 cm become 39.8.
  function passend(l, b) {
    let best = null;
    for (const quer of [false, true]) {
      const a = quer ? b : l,
        s = quer ? l : b,
        w = PLATTE.breiten.find(v => v >= a);
      if (!w) continue;
      const n = ceil((s + 2 * RAND) / PLATTE.d - 1e-9),
        a1 = min(a, w - 2 * RAND),
        note = (w * n * PLATTE.d) / (a1 * s) + n * 0.002;
      if (!best || note < best.note - 1e-9) best = { quer, w, n, a: a1, s, note };
    }
    if (!best) return null;
    const { quer, w, n, a, s } = best,
      t = n * PLATTE.d;
    return { quer, w, n, t, l: quer ? s : a, b: quer ? a : s, rl: quer ? t : w, rb: quer ? w : t };
  }
  // the blank is trimmed by the router: so much on either side. What would be more the table saw takes off before
  const MEIST = 3;
  function rand(l, b) {
    const P = passend(l, b);
    if (!P) return { l: RAND, b: RAND };
    return { l: min(MEIST, max(RAND, (P.rl - l) / 2)), b: min(MEIST, max(RAND, (P.rb - b) / 2)) };
  }
  // o.klotz: what is left at last is screwed onto a wooden block and clamped once more, so the blade gets at it, too – but for the screws in its foot
  const KLOTZ = { h: 100, schraube: 18 };
  function plan(B, o = {}) {
    const P = passend(B.l, B.b) || passend(PLATTE.breiten[4] - 2, 300),
      mehr = o.mehr || B.mehr || SAEGE.mehr,
      K = FPLATTE.wahl(P.w, o.laden || B.laden),
      hoch = K.l, // the block is as high as the pieces are long
      dicke = B.h + mehr,
      hub = dicke + SAEGE.spalt,
      // (the first cut: as high as the blade goes)
      oben = max(SAEGE.oben, hoch - BAND.hoch),
      n1 = floor((hoch - oben - BAND.tief) / hub + 1e-9),
      halb = hoch - oben - n1 * hub,
      n2 = max(0, floor((halb + BAND.brett - BAND.tief) / hub + 1e-9)),
      n3 = o.klotz ? max(0, floor((halb - n2 * hub - KLOTZ.schraube - SAEGE.spalt) / hub + 1e-9)) : 0,
      n = n1 + n2 + n3,
      flaeche = (P.w * hoch) / 1e6,
      m3 = (P.w * P.t * hoch) / 1e9;
    return {
      quer: P.quer,
      platten: P.n,
      w: P.w,
      t: P.t,
      l: hoch,
      kauf: K, // the panel in the shop, and how it is divided
      fugen: P.n - 1,
      fuge: flaeche, // m² each
      m2: flaeche * P.n, // of panel that is bought
      leim: round((flaeche * (P.n - 1) * LEIM) / 10) * 10,
      kilo: m3 * DICHTE * 1000,
      presse: FPRESSE.werte(P.w, hoch), // { nm, kn, druck }: how tight its ten nuts, what each pulls, N/mm² in the joints
      preis: K.eur * P.n,
      mehr,
      dicke,
      n,
      n1,
      n2: n1 + n2, // … so many before the last of it goes onto the block
      klotz: n3 > 0,
      schnitte: n + 1,
      hub,
      oben,
      halb,
      rest: halb - (n2 + n3) * hub,
      uebrig: halb - n2 * hub, // what lies there when the blade can go no lower
      nutzen: (n * B.l * B.b * B.h) / 1e9 / m3,
      fertig: [P.l, P.b, B.h],
      roh: [P.rl, P.rb, dicke],
    };
  }
  // so many boards of every size: whole blocks only
  function bedarf(L, o) {
    const Z = [];
    let leim = 0,
      fuge = 0, // m² of joints
      kilo = 0,
      preis = 0;
    const platten = new Map();
    for (const { B, n } of L) {
      if (!(n > 0)) continue;
      const P = plan(B, o),
        bl = ceil(n / P.n);
      Z.push({ B, n, P, bloecke: bl, gibt: bl * P.n, uebrig: bl * P.n - n, platten: bl * P.platten });
      leim += bl * P.leim;
      fuge += bl * P.fugen * P.fuge;
      kilo += bl * P.kilo;
      preis += bl * P.preis;
      platten.set(P.w, (platten.get(P.w) || 0) + bl * P.platten);
    }
    const L2 = [...platten].sort((a, b) => a[0] - b[0]);
    // (platten: pieces by their breadth; kauf: what one has to order for them, whole panels and their delivery – FPLATTE.kauf)
    return { zeilen: Z, leim, fuge, kilo, preis, platten: L2, kauf: FPLATTE.kauf(L2, o && o.laden) };
  }
  // ---- ammonia and the tannin of the oak: along the pores it goes ten times as deep as across them, ever slower (assumed: 4.2 mm in the first hour; the
  // shop's own words are „bis zu 1,5 cm“, which is one night) ----
  const TIEF = 4.2,
    tief = h => TIEF * sqrt(max(0, h)),
    dunkel = h => 1 - exp(-max(0, h) / 4.5),
    durch = H => (H / 2 / TIEF) ** 2;
  // ---------------------------------------------------------------- what one watches ----------------------------------------------------------------
  // d: seconds in the picture, min: minutes in the shop. The first times one sees every hand, then it goes ever faster.
  const KAPITEL = [
    ['leimen', 'Leimen'],
    ['saegen', 'Sägen'],
    ['hand', 'Von Hand'],
    ['fraesen', 'Fräsen'],
    ['rauch', 'Räuchern'],
    ['oel', 'Ölen'],
    ['gravur', 'Gravur'],
    ['packen', 'Packen'],
  ];
  // which step of the chain (fert/fert_wege.js) a step of the film belongs to
  const ZU = { teilen: 'platten', platten: 'platten', trocknen: 'leimen', ausrichten: 'leimen', auflegen: 'leimen', pressen: 'leimen', hobeln: 'format', rundum: 'format', vnut: 'kante', saeumen: 'format', 'trommel-o': 'planen-o', 'trommel-u': 'planen-u', 'fein-o': 'schleifen', 'fein-u': 'schleifen', fase: 'kante', rille: 'rille', schweizer: 'schweizer', g120: 'schleifen', wasser: 'waessern', trocken: 'waessern', k150: 'fein', k240: 'fein', k320: 'fein', kiste: 'raeuchern', schale: 'raeuchern', zu: 'raeuchern', nacht: 'raeuchern', auf: 'raeuchern', heraus: 'raeuchern', oelen: 'oelen', fertig: 'oelen' }; // prettier-ignore
  const zu = (id, wege = {}) =>
    ZU[id] ||
    (/^leim-/.test(id) || (id === 'loesen' && /^(presse|warm)$/.test(wege.leimen)) // (out of the press of a machine the block comes in the same scene)
      ? 'leimen'
      : /^(scheibe-\d+|loesen|heben|spannen|gerade|tief|ausheben|brett|drauf|wieder|klotz)$/.test(id)
        ? 'saegen'
        : '');
  const komma = (v, n = 1) => (round(v * 10 ** n) / 10 ** n).toString().replace('.', ',');
  // when everything begins, how long the chapters are
  function zeiten(A, fraese) {
    let t = 0,
      m = 0;
    for (const s of A.schritte) {
      s.t0 = t;
      s.m0 = m;
      t += s.d;
      m += s.min;
    }
    A.d = t;
    A.min = m;
    // (what is left to do by hand comes after the router)
    const REIHE = fraese === false ? KAPITEL : ['leimen', 'saegen', 'fraesen', 'hand', 'rauch', 'oel', 'gravur', 'packen'].map(k => KAPITEL.find(q => q[0] === k)); // prettier-ignore
    A.kapitel = REIHE.filter(([id]) => id === 'fraesen' || A.schritte.some(s => s.kap === id)).map(([id, wort]) => {
      const L = A.schritte.filter(s => s.kap === id),
        // (where the boards go on by hand the router is the other way)
        name = id === 'fraesen' && fraese === false ? 'Mit Fräse' : id === 'hand' && fraese !== false ? 'Schleifen' : wort; // prettier-ignore
      return L.length
        ? { id, name, t0: L[0].t0, t1: L[L.length - 1].t0 + L[L.length - 1].d }
        : { id, name, t0: -1, t1: -1 };
    });
    return A;
  }
  // o: { rauch, stunden, presse: 'zwingen' (as today) | 'rahmen', klotz, fraese: the router is what comes after the saw, hand: … or these steps (after the router: what is left of them),
  //      motor: the height of the saw goes by itself (V39), wege, min(k): the way of every step of the chain and its minutes a board – then those with a scene of their own (fert/fert_station.js) are shown there, up to the parcel }
  function ablauf(B, o = {}) {
    const P = plan(B, o),
      zw = o.presse !== 'rahmen',
      S = [],
      stunden = o.stunden || RAUCH,
      dazu = (kap, id, d, mi, text, tun, x) => S.push(Object.assign({ kap, id, d, min: mi, text, tun }, x));
    // ---- the block ----
    // (Falko, 24.12.2026, 16:22: the wide ones come 2.20 m long, „die müssen wir halt dann nochmal teilen … durch 3“: three on top of one another, as deep as the saw goes)
    const K = P.kauf,
      lang = ceil(P.platten / K.stueck);
    if (K.teile > 1)
      dazu('leimen', 'teilen', 11, lang * K.schnitte * 2 + 5, `${lang} lange Platten in je ${K.teile} Stücke sägen`, `Immer drei übereinander, die Säge läuft an der Schiene. ${lang * K.stueck} Stücke zu ${komma(K.l / 10, 0)} cm${lang * K.stueck > P.platten ? `, ${lang * K.stueck - P.platten === 1 ? 'eines bleibt' : lang * K.stueck - P.platten + ' bleiben'} übrig` : ''}.`, { hand: true }); // prettier-ignore
    dazu('leimen', 'platten', 5, 10, `${P.platten} Platten bereitlegen`, `Eiche, ${P.w / 10} × ${komma(P.l / 10, 0)} cm, 1,8 cm dick. Staub abwischen, jede kommt hinten rechts an den Anschlag.`, { hand: true }); // prettier-ignore
    for (let i = 1; i < P.platten; i++)
      dazu('leimen', 'leim-' + i, i < 3 ? 4.6 : 1.7, 0.5, i < 3 ? 'Leim auftragen, Platte darauf' : `Platte ${i + 1} von ${P.platten}`, i < 3 ? 'Dünn und bis an den Rand, mit der Rolle. Dann die nächste Platte auflegen und in die Ecke schieben.' : `Zügig: Der Leim bleibt nur rund zehn Minuten offen.`, { hand: i < 3, i }); // prettier-ignore
    // Falko, 24.12.2026, 11:30: „… gut aneinander gepresst … auf der Fläche gut verteilt … mit möglichst einfachen, aber effizienten Mitteln“: plate, timbers, beams, ten rods.
    // Under pressure the panels swim on the wet glue: before it comes they are held at the sides. No pins: the band saw goes through all of it
    const Q = P.presse;
    if (zw) {
      // (12:15: „Wir nutzen nur Schraubzwingen bisher und eben sowas wie seitliche kleine Mini-Balken“)
      dazu('leimen', 'ausrichten', 5, 2, 'Seitlich halten, damit nichts verrutscht', 'Hinten und rechts der feste Anschlag, vorn zwei Leisten mit Zwingen quer darüber, nur leicht.', { hand: true }); // prettier-ignore
      dazu('leimen', 'auflegen', 4.6, 1, 'Kleine Balken quer darüber', 'Fünf liegen schon unter dem Stapel, fünf kommen darauf, einer über dem anderen.', { hand: true }); // prettier-ignore
      dazu('leimen', 'pressen', 11, 6, 'Zehn Zwingen anziehen', 'Zu zweit, vorn und hinten zugleich. Erst alle leicht, dann von der Mitte nach außen fest.', { hand: true }); // prettier-ignore
    } else {
      dazu('leimen', 'auflegen', 7, 2, 'Druckplatte, Balken, Stangen', 'Zwei Längshölzer verteilen die Kraft auf die ganze Fläche, auch wenn sich die Balken biegen.', { hand: true }); // prettier-ignore
      dazu('leimen', 'ausrichten', 4.6, 1, 'Seitlich halten, damit nichts verrutscht', 'Hinten und rechts der feste Anschlag, vorn zwei Leisten, mit Keilen gegen die Stangen gedrückt.', { hand: true }); // prettier-ignore
      dazu('leimen', 'pressen', 12.5, 4, `Zehn Muttern, jede mit ${Q.nm} Newtonmetern`, 'Zu zweit, vorn und hinten zugleich, von der Mitte nach außen. Drei Runden: handfest, halb, ganz.', { hand: true }); // prettier-ignore
    }
    dazu('leimen', 'trocknen', 5, TROCKEN, '4 Stunden trocknen', `${komma(P.leim / 1000, 2)} kg Leim in ${P.fugen} Fugen. ${zw ? 'So lange bleibt der Block in den Zwingen.' : 'Nach fünf Minuten einmal nachziehen: Das Holz gibt etwas nach.'}`, { warten: true }); // prettier-ignore
    // ---- blank after blank, in two goes ----
    const H = FHEBEN.ZEIT.block,
      R = FHEBEN.ZEIT.rest,
      rohling = i => {
        const nah = i < 3,
          erster = i === P.n1 + 1,
          neu = i > P.n2 ? P.n2 : i > P.n1 ? P.n1 : 0, // (the goes: at the first cut of each one sees it for longer)
          letzter = i === P.n1 || i === P.n2 || i === P.n;
        dazu('saegen', 'scheibe-' + i, nah ? 7.4 : erster ? 3.4 : max(letzter ? 2.4 : 1.5, 2.6 - (i - neu) * 0.2), 1.3, `Rohling ${i} von ${P.n}`, nah ? (o.motor ? `Ein Knopfdruck, und die Säge fährt ${komma(P.hub / 10)} cm tiefer, genau auf Maß. Dann durchschieben und abnehmen.` : `Die Säge ${komma(P.hub / 10)} cm tiefer: ${komma(P.dicke / 10)} cm Holz und der Schnitt. Dann durchschieben und abnehmen.`) : erster ? 'Auf dem Brett kommt die Säge wieder heran.' : `Jeder ${komma(P.dicke / 10)} cm dick, 3 mm mehr als das fertige Brett.`, { schnitt: i, hand: nah }); // prettier-ignore
      };
    dazu('saegen', 'loesen', zw ? 5.4 : 7.5, 6, zw ? 'Zwingen, Balken und Anschlag ab' : 'Presse und Anschlag ab', 'Leimperlen mit dem Stecheisen abstoßen, sie machen das Sägeband stumpf.', { hand: true }); // prettier-ignore
    // (then no board has to be trimmed: Falko, 24.12.2026, 12:15: „… wie wir mit den bestehenden Maschinen effizienter arbeiten“)
    if (o.hobeln) dazu('saegen', 'hobeln', 9, 14, 'Den Block an zwei Seiten hobeln', 'Längs mit der Faser, bis keine Platte mehr übersteht. Dann hat jedes Brett fertige Seiten.', { hand: true }); // prettier-ignore
    // (V47: what is done once at the block instead of at every board – both have a scene of their own, fert/fert_st_idee.js)
    const we = o.wege || {};
    if (we.format === 'fein') dazu('saegen', 'rundum', 9, 14, 'Rundum schleifen, die Ecken runden', 'Einmal am Block statt an jedem Brett.', { hand: true }); // prettier-ignore
    if (we.kante === 'vnut') dazu('saegen', 'vnut', 9, 15, 'Eine V-Nut, wo die Säge schneidet', 'So kommt jedes Brett mit gebrochener Kante heraus.', { hand: true }); // prettier-ignore
    dazu('saegen', 'heben', H.steht, 5, 'Zu zweit zwischen die Schienen stellen', `${round(P.kilo)} Kilo: auf die schmale Seite rollen, hochkant kippen, bis auf den Boden hinunterlassen.`, { hand: true }); // prettier-ignore
    dazu('saegen', 'spannen', H.fort - H.steht, 3, 'Fest an die Querstrebe ziehen', 'Zwei lange Zwingen: gedreht wird am Ende der Schienen, das andere Ende greift um den Block.', { hand: true }); // prettier-ignore
    dazu('saegen', 'gerade', 7, 3, 'Oben gerade schneiden', `Höher kommt das Band nicht: rund ${komma((BAND.hoch - KSAEGE.M.ok * 1000) / 10, 0)} cm über der Schiene.`, { schnitt: 0 }); // prettier-ignore
    for (let i = 1; i <= P.n1; i++) rohling(i);
    dazu('saegen', 'tief', 3.4, 1.5, 'Tiefer geht die Säge nicht', `${komma(KSAEGE.M.tief * 100, 0)} cm über der Schiene ist Schluss. Hochkurbeln und zurückschieben.`, { hand: true }); // prettier-ignore
    dazu('saegen', 'ausheben', R.ab, 2, 'Den Rest herausheben', `Zwingen ab. Noch ${komma(P.halb / 10)} cm hoch, ${round((P.kilo * P.halb) / P.l)} Kilo.`, { hand: true }); // prettier-ignore
    dazu('saegen', 'brett', R.brett - R.ab, 1, 'Ein Brett zwischen die Schienen', 'Es liegt innen auf den Schenkeln der beiden L-Schienen.', { hand: true }); // prettier-ignore
    dazu('saegen', 'drauf', R.steht - R.brett, 2, 'Den Rest auf das Brett stellen', `So kommt er ${komma(BAND.brett / 10)} cm höher, und die Säge reicht weiter hinunter.`, { hand: true }); // prettier-ignore
    dazu('saegen', 'wieder', R.fort - R.steht, 3, 'Wieder an die Querstrebe ziehen', 'Dieselben zwei Zwingen. Jetzt fassen sie den Rest ganz unten.', { hand: true }); // prettier-ignore
    for (let i = P.n1 + 1; i <= P.n2; i++) rohling(i);
    if (P.klotz) {
      dazu('saegen', 'klotz', 7, 8, 'Den Rest auf einen Klotz schrauben', `${komma(P.uebrig / 10)} cm sind übrig, tiefer kommt das Band nicht. Auf dem Klotz reichen sie noch für ${P.n - P.n2 === 1 ? 'ein Brett' : P.n - P.n2 + ' Bretter'}.`, { hand: true }); // prettier-ignore
      for (let i = P.n2 + 1; i <= P.n; i++) rohling(i);
    }
    dazu('saegen', 'stapel', 6, 4, `${P.n} Rohlinge aus einem Block`, `${komma(P.rest / 10)} cm bleiben übrig${P.klotz ? '' : ', tiefer reicht das Band nicht'}. ${o.fraese === false ? 'Weiter geht es von Hand.' : 'Als Nächstes in die Fräse.'}`, { schau: 'stapel' }); // prettier-ignore
    // ---- as they do it today: drum sander, table saw, hand router, sander (Falko, 24.12.2026, 12:15) ----
    let plane = !!o.plane;
    for (const q of o.hand || []) {
      if (o.fraese !== false && !(o.wege && o.wege[zu(q.id)] !== 'cnc')) continue;
      // (today it stands under a blue sheet)
      if (plane && q.wo === 'trommel' && !FSTATION.fuer(zu(q.id), (o.wege || {})[zu(q.id)])) {
        plane = false;
        dazu('hand', 'plane', 6, 2, 'Die Plane ab', 'Oben anfassen, über die Maschine heben, daneben zusammenlegen. Eine nasse Plane erst abkippen: Das Wasser darf nicht auf den Tisch.', { hand: true, wo: 'trommel' }); // prettier-ignore
      }
      S.push(q);
    }
    // ---- smoked, oiled ----
    if (o.rauch) {
      dazu('rauch', 'kiste', 9.5, 10, 'Fertig geschliffen in die Kiste', 'Auf die Kante, mit Abstand: Das Gas muss an beide Seiten.', { hand: true }); // prettier-ignore
      dazu('rauch', 'schale', 7, 4, 'Salmiakgeist in die Schale', 'Draußen, mit Atemschutz (Filter K), dichter Brille und Handschuhen.', { hand: true }); // prettier-ignore
      dazu('rauch', 'zu', 2, 1, 'Deckel und Klappe zu', 'Die Dichtung hält das Gas in der Kiste.', { hand: true });
      dazu('rauch', 'nacht', 9, stunden * 60, 'Über Nacht räuchern', 'Das Ammoniak färbt die Gerbsäure im Holz dunkel.', { warten: true, stunden }); // prettier-ignore
      dazu('rauch', 'auf', 4, 45, 'Öffnen und auslüften', 'Zurücktreten, erst lüften lassen, dann hineingreifen.', {
        hand: true,
      });
      dazu('rauch', 'heraus', 6, 4, 'Dunkel bis tief ins Holz', `Nach ${stunden} Stunden rund ${komma(min(B.h / 2, tief(stunden)) / 10)} cm von jeder Seite${tief(stunden) >= B.h / 2 ? ', also ganz durch' : ''}.`, { schau: 'brett' }); // prettier-ignore
    }
    dazu('oel', 'oelen', 9, 10, 'Mit Leinölfirnis einölen', 'Nach 20 Minuten abnehmen. Ölige Lappen ausbreiten, sie können sich entzünden.', { hand: true }); // prettier-ignore
    dazu('oel', 'fertig', 7, 0, 'Fertig', 'Noch zwei Tage, bis man es anfassen kann.', { schau: 'brett' });
    // ---- people at every machine that was chosen, up to the parcel (V39) ----
    const K9 = o.wege
        ? FSTATION.kette(S, id => (id === 'teilen' ? '' : zu(id, o.wege)), B, o.wege, o.min || (() => 0), [B.gravur ? 'gravur' : '', 'kontrolle', 'verpacken'].filter(Boolean), o) // prettier-ignore
        : { L: S, fuer: new Map() },
      F = K9.L;
    return zeiten(
      {
        B,
        P,
        schritte: F,
        fuer: K9.fuer, // (steps that a scene has taken the place of → its last step)
        rauch: !!o.rauch,
        stunden,
        presse: zw ? 'zwingen' : 'rahmen',
        fraese: o.fraese !== false,
        hand: F.some(s => s.kap === 'hand'),
        wege: o.wege || null,
      },
      o.fraese
    );
  }
  // ---------------------------------------------------------------- from place to place ----------------------------------------------------------------
  // Falko, 25.12.2026, 0:17: „… es muss mit richtigen Werkzeugprozessen und so weiter von einer Prozessstelle zur nächsten kommen.“
  const ZUM = { platten: 'zu den Platten', leim: 'zum Leimtisch', saege: 'zur Säge', trommel: 'zum Trommelschleifer', kreis: 'zur Tischkreissäge', format: 'zur Formatkreissäge', breitband: 'zum Breitbandschleifer', fraese: 'zur Fräse', fraestisch: 'zum Frästisch', fraesplatz: 'zum Fräsplatz', hobelbank: 'zur Hobelbank', bank: 'zur Schleifbank', wasser: 'zum Wässern', rauch: 'zum Räuchern', oel: 'zum Ölen', gravur: 'zur Gravur', kamera: 'zur Kamera', ende: 'zum Packtisch', arm: 'zum Greifarm', tischler: 'zum Tischler' }; // prettier-ignore
  // what the scene at that place is: a cabinet is no box
  const GENAU = { schrank: 'zum Räucherschrank', grossekiste: 'zur Räucherkiste', kiste: 'zur Räucherkiste', tauchbad: 'zum Tauchbad', leisten: 'zum Öltisch', oelregal: 'zum Öltisch', nebel: 'zur Wässerhaube', brennstempel: 'zum Brennstempel', laser: 'zum Laser', laser4: 'zum Laser', leimgeraet: 'zum Leimtisch', rahmenpresse: 'zur Presse', leimstation: 'zur Leimstation' }; // prettier-ignore
  const GLATT = /^(planen|format|rille|kante|schweizer|schleifen|fein)/;
  function zustand(L, i, wege) {
    let z = 'roh';
    for (let j = 0; j <= i; j++) {
      const s = L[j],
        k = s.fahrt ? '' : s.schritt || zu(s.id, wege || {});
      if (s.kap === 'saegen')
        z = 'roh'; // (whatever was done to the block: the band leaves its lines)
      else if (k === 'oelen') z = 'oel';
      else if (z === 'oel') continue;
      else if (k === 'raeuchern') z = 'rauch';
      else if (z === 'rauch') continue;
      // (what stood there for one and a half hours is dry again)
      else if (k === 'waessern') z = s.id === 'trocken' || s.teil === 'trocken' ? 'fein' : 'nass';
      else if (GLATT.test(k) && !s.roh) z = 'fein';
    }
    return z;
  }
  const TRAGEN = 4, // so many panels at a time, 16 to 20 kilos
    ZAHL = ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];
  function fahrten(A, o) {
    const { P } = A,
      S = A.schritte,
      R = [],
      T = [],
      halt = o.fraese ? S.findLastIndex(s => s.kap === 'saegen') : -1;
    let ort = null,
      nr = 0;
    if (o.ueber)
      R.push({ kap: S[0].kap, id: 'ueberblick', d: 3, min: 0, text: o.ueber[0], tun: o.ueber[1], ort: null });
    const bringe = (nach, s, i, kap) => {
      // (no cart for the panels: they are carried, four at a time)
      const arm = ort === 'platten' && !!A.wege && A.wege.platten === 'einzeln',
        was = arm ? 'arm' : ort === 'platten' ? 'platten' : ort === 'leim' ? 'block' : 'bretter',
        w = ort && nach && ort !== nach ? o.weg(ort, nach, was, s) : null,
        leer = w && was === 'block' && o.holt && o.holt();
      if (leer) {
        const q = { kap, id: 'fahrt-' + ++nr, d: 0, min: 0.5, text: 'Den Hubwagen holen', tun: 'Er wartet vor dem Tisch an der Säge. Mit ihm muss niemand den Block tragen.', fahrt: Object.assign({ was, zu: 'roh', n: 0, a: ort, b: ort }, leer), ort }; // prettier-ignore
        T.push(q);
        R.push(q);
      }
      if (w) {
        const z = i < 0 ? 'roh' : zustand(S, i, A.wege),
          // (behind the saw the router has planed them, whether one has watched it or not)
          zuZ = nach !== 'fraese' && A.fraese && z === 'roh' ? 'fein' : z,
          n = arm ? min(TRAGEN, P.platten) : was === 'platten' ? P.platten : was === 'block' ? 1 : P.n,
          gaenge = ceil(P.platten / TRAGEN),
          wohin = GENAU[(s && s.szene) || (s && s.id)] || ZUM[nach] || 'zum nächsten Platz',
          m = max(1, round(w.m)),
          f = Object.assign({ was, zu: arm ? 'platten' : zuZ, n, a: ort, b: nach }, w),
          text = arm ? `Die Platten ${wohin} tragen` : `${was === 'platten' ? 'Mit dem Plattenwagen' : was === 'block' ? 'Auf dem Hubwagen' : 'Mit dem Rollwagen'} ${was === 'block' ? 'zum Tisch vor der Säge' : wohin}`, // prettier-ignore
          tun = arm ? `${m} m, ${P.platten} Platten in ${gaenge < 2 ? 'einem Gang' : (ZAHL[gaenge] || gaenge) + ' Gängen'}.` : was === 'platten' ? `${m} m, ${n} Platten auf einmal.` : was === 'block' ? `${m} m. ${round(P.kilo)} Kilo rollen, niemand muss sie tragen.` : `${m} m, ${n} Bretter auf einmal.`; // prettier-ignore
        // (fifty metres a minute; by hand every time there and back, half a minute to lift and lay down)
        const zeit = arm ? gaenge * (0.5 + w.m / 25) : 1 + w.m / 50,
          q = { kap, id: 'fahrt-' + ++nr, d: 0, min: round(10 * zeit) / 10, text, tun, fahrt: f, ort: nach };
        T.push(q);
        R.push(q);
      }
      if (nach) ort = nach;
    };
    for (const [i, s] of S.entries()) {
      bringe(o.ort(s), s, i - 1, s.kap);
      s.ort = ort;
      // V52 (Falko, 27.12.2026: „teilweise überlappen sich … der rollwagen und die maschinen“): where the lift table brings the block, there is no room for the trolley before the rails yet:
      // it waits in its corner and is fetched when the block stands
      const w = i && S[i - 1].szene === 'hubtisch' && s.szene !== 'hubtisch' && o.wagen && o.wagen();
      if (w) {
        const q = { kap: s.kap, id: 'fahrt-' + ++nr, d: 0, min: 0.3, text: 'Den Rollwagen an die Säge holen', tun: 'Bis der Block stand, wäre er im Weg gewesen. Gleich kommen die Rohlinge darauf.', fahrt: Object.assign({ was: 'bretter', zu: 'roh', n: 0, a: 'park:bretter', b: 'saege' }, w), ort }; // prettier-ignore
        T.push(q);
        R.push(q);
      }
      R.push(s);
      if (i === halt) {
        bringe('fraese', null, i, 'fraesen');
        A.halt = R[R.length - 1];
      }
    }
    if (o.richte) o.richte(T.map(q => q.fahrt));
    for (const q of T) q.d = o.dauer(q.fahrt);
    A.schritte = R;
    zeiten(A, A.fraese);
    A.halt = A.halt ? A.halt.t0 + A.halt.d : A.kapitel.find(k => k.id === 'saegen').t1;
    return A;
  }
  function stelle(A, t, out = {}) {
    const S = A.schritte;
    t = max(0, min(A.d, t));
    let a = 0,
      b = S.length - 1;
    while (a < b) {
      const k = (a + b + 1) >> 1;
      if (S[k].t0 <= t) a = k;
      else b = k - 1;
    }
    const s = S[a];
    out.i = a;
    out.s = s;
    out.u = s.d ? min(1, (t - s.t0) / s.d) : 1;
    out.min = s.m0 + s.min * out.u;
    return out;
  }
  return {
    PLATTE,
    SAEGE,
    BAND,
    KLOTZ,
    RAND,
    DICHTE,
    LEIM,
    TROCKEN,
    RAUCH,
    GROESSEN,
    KAPITEL,
    zu,
    passend,
    rand,
    plan,
    bedarf,
    tief,
    dunkel,
    durch,
    ablauf,
    fahrten,
    zustand,
    ZUM,
    stelle,
    komma,
  };
})();
if (typeof window !== 'undefined') window.FBLOCK = FBLOCK;
