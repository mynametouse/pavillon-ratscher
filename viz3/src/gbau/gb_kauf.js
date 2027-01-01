// ===================== v25-praxis: what the steps of a building ask for – what it costs, what it weighs, what one has already (GBKAUF, pure, imports nothing) =====================
// The timber list (gbau/gb_liste.js) prices what the model is made of. Screws, brackets, gravel, felt, paint stand only in the steps of the work plan: the
// booklet's shopping list named them without a price and hid them all in „8 %“. Here every such line gets a guide price and a weight, tools and things that
// merely move in are told from what has to be bought, and out of the weights comes how often a car trailer has to go.
//   GBKAUF.zeile({ was, menge, einheit })  → { eur | null, kg, da: true (nothing to buy: offcuts, branches, one's own), hilf }
//   GBKAUF.schraube('Edelstahlschrauben 6 × 100', n) → euro
//   GBKAUF.gehoert(was, [names of the list's rows])  → the row whose price holds it already (a door's hinges, a gutter's brackets) | null
//   GBKAUF.anteil(typ)                     share of the material that screws, gravel, felt and paint add to a building's list (gbau/gb_liste.js)
//   GBKAUF.gewicht({ was, menge, einheit })  → kg of a line of the shopping list (0: not worth a thought)
//   GBKAUF.fracht(L)                        L: [{ was, kg, lang? }] → { kg, schwer: [{ was, kg }], fahrten, liefern, text }
// All prices are assumed: usual shelf prices of December 2026 with tax for small quantities, rounded, no offer of any shop.
export const GBKAUF = (() => {
  const zahl = s => parseFloat(String(s).replace(',', '.'));
  // a screw by its size: thickness squared times length is its steel – 6 × 100 in steel about 16 cents, in stainless steel about 37
  function schraube(text, n) {
    const m = String(text).match(/(\d+(?:[.,]\d+)?)\s*×\s*(\d+)/),
      a2 = /edelstahl|a2|terrassen/i.test(text),
      v = m ? zahl(m[1]) ** 2 * zahl(m[2]) : 3000,
      stueck = Math.max(a2 ? 0.1 : 0.05, v * 0.045e-3 * (a2 ? 2.3 : 1));
    // (nobody sells three screws: the smallest pack is worth some euros)
    return Math.max(a2 ? 6 : 4, stueck * (n || 40));
  }
  // what is there already or falls off: nothing to buy
  const DA =
    /^(äste|zweige|laub|reisig|trockene?s? (scheite|laub|brennholz|buchenholz)|grasnarbe|wasser\b|seifenwasser|brettstück|schindelreste|dachpappstreifen|streifen|keile|mutterboden|füllboden|feldsteine?|flache steine?|steine \d|feste|kaffee|zeitungspapier|farbe für den zweiten|körbe|korb laub|eimer trockenes|wurzel|handvoll|gerüst|böcke|holzkiste|geschälte|gerade äste|hartholzkeile|nussbaum|rasensoden|hakenstange|kompost$|speiseöl|gesunder)/i;
  // [what, € a piece / per unit, kg a unit, how much where the step names no amount] – the first that fits
  const P = [
    // ---- loose goods
    [/^schubkarren? schotter/i, 4, 100],
    [
      /schotter|frostschutz/i,
      { t: 52, 'm³': 88, kg: 0.06, Sack: 4.5, '': 12 },
      { t: 1000, 'm³': 1700, kg: 1, Sack: 25 },
    ],
    [/fugensplitt|splitt/i, { t: 55, 'm³': 90, Sack: 4.5, '': 9 }, { t: 1000, 'm³': 1600, Sack: 25, '': 50 }],
    [
      /^(filter|drän(age)?)?kies/i,
      { t: 50, 'm³': 85, Sack: 4.5, kg: 0.06, '': 12 },
      { t: 1000, 'm³': 1700, Sack: 25, kg: 1, '': 50 },
    ],
    [/sand\b/i, { t: 42, 'm³': 65, Sack: 4, Eimer: 2, '': 6 }, { t: 1000, 'm³': 1600, Sack: 25, Eimer: 15, '': 40 }],
    [/erde und kompost|kompost und erde/i, { 'm³': 40, l: 0.12, '': 8 }, { 'm³': 1100, l: 0.9, '': 40 }],
    [/teicherde|pflanzerde|substrat/i, { 'm³': 75, l: 0.2, '': 15 }, { 'm³': 900, l: 0.8, '': 40 }],
    [/^(trass|mauer|kalk|schamotte)\S*mörtel|^mörtel/i, { Sack: 7, '': 0 }, { Sack: 30 }],
    [/zement/i, { Sack: 5.5, '': 12 }, { Sack: 25, '': 50 }],
    [/^beton$/i, 60, 500],
    // ---- slabs, stones
    [/gehwegplatten? 50 × 50/i, 7, 27],
    [/gehwegplatten? 40 × 40/i, 5, 17],
    [/gehwegplatten?/i, 3.5, 10],
    [/^betonsteine 30/i, 9, 35],
    [/^(betonsteine|kleine platten)/i, 3.5, 8],
    [/^steinplatte/i, 25, 40],
    [/^klinker/i, 0.9, 3.4],
    // ---- water and power: what the list of a well, a tank, a tap leaves to its steps (a pipe by the metre, a ring of hose, the laboratory)
    [/^brunnenrohr/i, 28, 5, 4],
    [/^filterrohr/i, 45, 4],
    [/^tonpellets/i, 16, 25],
    [/^unterwasserkabel/i, 35, 2],
    [/^pe-rohr/i, 22, 4],
    [/^rohr dn/i, 30, 8],
    [/^warnband/i, 6, 1],
    [/^kugelh[aä]hne?/i, 9, 0.3, 2],
    [/^aktivkohleblock/i, 30, 1],
    [/^brunnenwasser|^wasserprobe/i, 90, 0],
    // ---- fixings
    [/sparrenanker/i, 2.8, 0.2],
    [
      /tellerkopf|holzbauschraube|rahmenschraube|schlossschraube|schlüsselschraube|schrauben? m\d|schrauben? mit|dichtschraube|bolzen|steinschraube/i,
      q =>
        /schlossschraube|m1[0-9]|bolzen/i.test(q.was)
          ? 2.2
          : /\d\s*×\s*\d/.test(q.was)
            ? schraube(q.was, q.menge || 8) / (q.menge || 8)
            : 0.7,
      0.06,
      8,
    ],
    [/schraube/i, q => (q.menge ? schraube(q.was, q.menge) / q.menge : schraube(q.was)), 0.02],
    [/breitkopfstift/i, 0.03, 0.002],
    [/nägel|edelstahlnagel/i, q => (q.menge ? Math.max(0.03, 4 / q.menge) : 6), 0.006],
    [/pfostenschuh|stützenf[uü]ß/i, 15, 1.2],
    [/einschlaghülse/i, 9, 2],
    [/winkelverbinder/i, 1.8, 0.15],
    [/winkel mit dübel/i, 3.5, 0.2],
    [/winkel und dübel|^winkel/i, q => (q.menge ? 2.5 : 15), 0.2],
    [/windrispen/i, 9, 1.5],
    [/^(lang|laden|tür)?bänder|scharnier/i, q => (q.menge ? 11 : 30), 0.6],
    [/schloss und griff|kastenschloss/i, 35, 1],
    [/schließblech|riegel$|fensterhaken|^haken/i, 5, 0.1],
    [/konsole/i, 4, 0.3],
    [/erdanker|erdnägel|heringe/i, q => (/anker/i.test(q.was) ? 12 : 0.4), 0.1],
    [/spannschl|spanngurt|stahlseil|edelstahlseil/i, 14, 0.5],
    // ---- roof, water
    [/vordeck/i, 3.2, 1.2],
    [/traufblech|einhangblech|rinnen(ein)?hang/i, 6, 0.6],
    [/rinnenhalter/i, 4, 0.2],
    [/endstück/i, 4, 0.1],
    [/trennlage/i, 4, 0.4],
    [/^haften/i, q => (q.menge ? 0.35 : 12), 0.01],
    [/dichtbahn/i, 11, 2],
    [/dränplatte/i, 9, 1],
    [/sedummatte/i, 32, 20],
    [/bitumenkleber|kaltkleber/i, 9, 1, 1],
    [/dachpappe/i, 6, 2],
    [/noppenbahn/i, 4, 0.5],
    [/dichtband|quellband/i, 7, 0.1],
    [/stopfhanf|hanf/i, 5, 0.2],
    [/silikon|dichtmasse/i, 8, 0.4],
    // ---- paint, oil, glue
    [/farbe/i, { l: 15, '': 45 }, { l: 1.3, '': 4 }],
    [/leinöl|hartwachsöl|hartöl|holzöl|^öl|^wachs|lasur/i, { l: 24, '': 18 }, { l: 1, '': 0.8 }],
    [/leim/i, 9, 0.5],
    [/schleifpapier/i, 6, 0.1],
    // ---- fleece, wire, lines
    [/teichvlies/i, 3.5, 0.5],
    [/vlies/i, { 'm²': 1.8, '': 12 }, { 'm²': 0.2, '': 2 }],
    [/drahtgitter|mäusegitter|kaninchendraht|wühlmausgitter/i, { 'm²': 4, '': 14 }, 0.8],
    [/lüftungsgitter/i, 8, 0.3],
    [/spiralschlauch|gartenschlauch|^schlauch/i, { m: 4, '': 20 }, 0.3],
    [/schlauchschelle|^schellen/i, 4, 0.1],
    // ---- lining of a sauna, insulation
    [/mineralwolle|holzfaser/i, 6, 1.5],
    [/alufolie|dampfbremse/i, { 'm²': 2.2, '': 40 }, 0.1],
    [/profilholzklammer/i, 9, 0.4],
    [/saunasteine/i, { kg: 1.2, '': 25 }, { kg: 1, '': 20 }],
    // ---- plants
    [/jungpflanze|^salat|^erdbeeren/i, q => (q.menge ? 1.5 : 12), 0.3],
    [/samen|saat/i, 8, 0.3],
    [/pflanzkörbe/i, 12, 1],
    [/^tomaten/i, 4, 0.3],
    [/^uferpflanzen/i, 40, 2],
    [/^schildchen/i, 4, 0.1],
    [/schilf- und bambus/i, 8, 0.5],
    // ---- timber that is in no list
    [/deckleisten/i, 1.1, 0.4],
    [/^leisten 4/i, 2, 0.8],
    [/^leisten? 5 × 5/i, 8, 3],
    [/^leisten$/i, 6, 1],
    [/^tafeln 21/i, 16, 12],
    [/^gasflasche/i, 35, 10],
    [/bachlaufpumpe/i, 90, 3],
    [/stahlmatte/i, 15, 8],
    [/blendbrett|^bretter? \d|^brett /i, { m: 3.5, '': 8 }, { m: 1.6, '': 4 }],
    [/bohle/i, { m: 7, '': 14 }, { m: 5, '': 10 }],
  ];
  // only for the time of building
  const HILF = [
    [/maurerschnur/i, q => (q.menge ? 5 / q.menge : 5), 0],
    [/^schnur\b/i, q => (q.menge ? 5 / q.menge : 0), 0], // (one is there from the first step)
    [/pflöcke? als|pflock|pflöcke|holzpfl/i, 0.8, 0.5],
    [
      /latten? als stütze|latten? .*stütze|^latten?\b|dachlatte|vier latten/i,
      q => (q.einheit === 'm' ? 0.9 : 2.5),
      1.4,
    ],
    [/plane/i, 12, 1],
    [/abstützen|kanthölzer als/i, 5, 5],
  ];
  // sold with a row the list has: the price of that row holds it
  const DABEI = [
    [/^(lang|laden|tür)?bänder|schloss und griff|kastenschloss|schließblech|türblatt/i, /tür/i],
    [/rinnenhalter|endstück|schelle/i, /^dachrinne|^fallrohr/i],
    [/sedum|substrat|dränplatte|dichtbahn|randprofil/i, /gründach|begrün/i],
    [/deckleiste/i, /boden-deckel/i],
    [/haften|trennlage|einhangblech|stehfalz/i, /stehfalz/i],
    [/wellblech|dichtschraube/i, /wellblech/i],
    [/mineralwolle|alufolie|profilholzklammer/i, /innenverkleidung/i],
    [/saunasteine|(holz|elektro-)ofen für saunen|kohlenmonoxid|steuergerät für den saunaofen/i, /saunaofen/i],
    [/^kabel mit fünf adern/i, /^kabel und anschluss/i], // planer
    [/mörtel|^klinker/i, /klinker/i],
    [/schotter|zement|^kies|stahlmatte/i, /^fundament aus schotter|^punktfundamente (30|\(schraub)/i],
    [/^kies 8/i, /^kies 8\/16/i],
    [/^sand$/i, /^kabelsand/i],
    [/^natursteinplatten/i, /^bodenplatten/i],
    [/^bögen aus/i, /rosenbogen/i],
    [/einfassung|stahlband|randstein/i, /^einfassung aus/i],
    [/glashalter|glasleiste|gummiauflage|scheibe|deckleiste mit/i, /glas|scheibe|stegplatte/i],
    [/^betonsteine 30/i, /punktfundamente \(beton/i],
    [/ibc/i, /ibc/i],
    [/fensterflügel|schalung der/i, /fenster|schalung/i],
    [/badefass|holzfass|außenofen|terrassendielen und|rauchrohr|rohrstücke/i, /badefass|außenofen|treppe/i],
    [/bachlaufpumpe/i, /pumpe/i],
    [/uferpflanzen/i, /wasserpflanzen|stauden/i],
    [/^schild „/i, /hinweisschild/i],
  ];
  function gehoert(was, namen) {
    for (const [a, b] of DABEI)
      if (a.test(was)) {
        // (a downpipe belongs to the downpipe, not to the gutter)
        const kopf = t => t.split(/[ ,(]/)[0],
          L = namen.filter(e => b.test(e)),
          n = L.find(e => kopf(e) === kopf(was)) || L[0];
        if (n) return n;
      }
    return null;
  }
  // What gravel, screws, brackets, underlay and paint add to the rows of a building's list, as a share of them: counted over the work plan of every type with the
  // prices above, and five hundredths for what gets lost. The list had 8 % for all of them: a shed of 1360 € of timber and roof needs 430 € of such things, a
  // bench as much again as its wood (test/unit/v25_praxis.test.mjs counts them anew and says when a line here is out of date).
  const ANTEIL = {
    laube: 0.32,
    'laube-veranda': 0.33,
    pulthaus: 0.23,
    kubus: 0.26,
    blockhaus: 0.21,
    schuppen: 0.37,
    werkschuppen: 0.23,
    sauna: 0.17,
    'sauna-veranda': 0.2,
    gewaechshaus: 0.24,
    orangerie: 0.2,
    pergola: 0.48,
    sitzpavillon: 0.36,
    'anbau-vordach': 0.31,
    'anbau-veranda': 0.38,
    'anbau-raum': 0.22,
    'anbau-wintergarten': 0.18,
    holzlager: 0.52,
    hochbeet: 0.26,
    kompost: 0.7,
    feuerstelle: 0.1,
    sitzplatz: 0.18,
    dusche: 0.43,
    holzdeck: 0.3,
    wassertank: 0.31,
    gartenbank: 0.99,
    schaukel: 0.5,
    sandkasten: 0.21,
    rosenbogen: 0.44,
    fruehbeet: 0.61,
    grill: 0.06,
    insektenhotel: 1.3,
    kies: 0.77,
    platten: 0.15,
    teich: 0.43,
    'teich-rund': 0.41,
    'teich-lang': 0.38,
    teichfrei: 0.58,
    wasserlauf: 1.15,
    hirnkueche: 0.14,
    'hirnkueche-ecke': 0.17,
    'hirnkueche-bogen': 0.19,
    kuechenmodul: 0.31,
    hackklotz: 0.64,
    stirntisch: 0.39,
    halbstammbank: 0.31,
    baumtisch: 0.18,
    bocktisch: 0.88,
    drechselhocker: 1.3,
    schwebebank: 0.25,
    stammlampe: 0.39,
    wegweiser: 0.33,
    nistkasten: 1.33,
    futterhaus: 0.33,
    steinhaufen: 0.76,
    igelhaus: 0.17,
    'vs-brunnen': 0.32,
    'vs-druck': 0.16,
    'vs-erdtank': 0.11,
    'vs-filter': 0.09,
    'vs-toilette': 0.09,
    'vs-zapfstelle': 0.63,
    'vs-dusche': 0.24,
    'vs-spuele': 0.22,
    'vs-regner': 0.4,
  };
  const anteil = typ => ANTEIL[typ] || 0.08;
  const wert = (v, q) => (typeof v === 'function' ? v(q) : v && typeof v === 'object' ? v[q.einheit || ''] : v);
  function zeile(q) {
    const was = String(q.was || '');
    if (DA.test(was)) return { eur: 0, kg: 0, da: true };
    for (const [L, hilf] of [
      [HILF, true],
      [P, false],
    ]) {
      const e = L.find(p => p[0].test(was));
      if (!e) continue;
      const n = q.menge != null ? q.menge : e[3] || 1,
        p = wert(e[1], q),
        g = wert(e[2], q);
      if (p == null) return { eur: null, kg: g ? n * g : 0, hilf };
      return { eur: n * p, kg: g ? n * g : 0, hilf };
    }
    return { eur: null, kg: 0, hilf: false };
  }
  // ---------------------------------------------------------------- weights of the list's own rows ----------------------------------------------------------------
  const KG = [
    // stones: what the row says itself, else by their usual size (steps of 40 cm, a hand's breadth and a half high; a boulder of half a metre)
    [/etwa \d+ kg\)/, q => +/etwa (\d+) kg/.exec(q.was)[1]],
    [/^blockstufen beton/i, { m: 125 }],
    [/^blockstufen/i, { Stück: 65, m: 150 }],
    [/^(findlinge|sitzstein|vogeltränke)/i, { t: 1000, Stück: 90 }],
    [/^uferstein/i, { t: 1000 }],
    [/^trittstein/i, { Stück: 40 }],
    [/^kabelsand/i, { m: 85 }], // (a trench a foot wide, sand below and above the cable)
    [/^lehm mit stroh/i, { 'm²': 380 }],
    [/^blähton/i, { 'm²': 90, 'm³': 350 }],
    [/^punktfundamente mit/i, 3], // (the shoe; its concrete stands in the steps as cement and gravel)
    [/^punktfundamente (30|\(schraub)|^fundament aus/i, 0], // (all of it stands in the steps)
    [/^punktfundamente/i, 35],
    // v65-dinge: paving – concrete 2.3 kg to the litre, a brick 2.25 kg, a grass paver by its maker's sheet (docs/features/natur-pflaster.md)
    [/^betonpflaster/i, { 'm²': 184 }],
    [/^pflasterklinker hochkant/i, { 'm²': 198 }],
    [/^pflasterklinker/i, { 'm²': 108 }],
    [/^rasengittersteine/i, { Stück: 27 }],
    [/^randsteine aus beton, 100 × 25 × 8/i, { Stück: 46 }],
    [/^randsteine aus beton/i, { Stück: 29 }],
    [/^beton (für die randsteine|unter der randreihe)/i, { 'm³': 2300 }],
    [/^betonplatte \(/i, 360],
    [/^streifenfundament/i, 440],
    [/^(gehwegplatten|betonplatten 30)/i, 10],
    [/ziegel|biberschwanz/i, 45],
    [/schindel/i, 11],
    [/^dachpappe/i, 6],
    [/stehfalz|wellblech|trapezblech/i, 5],
    [/^natursteinplatten|^plattenbelag|naturstein\)/i, 90],
    [/glas|scheibe/i, 12],
    [/stegplatte/i, 2.7],
    [/^erde\b|(hügel|kräuter|pflanz)erde|^kompost\b/i, 1100],
    [/^(kies|wegekies|dränagekies)|splitt|schotter|^(fugen|spiel|filter)?sand\b/i, { 'm³': 1700, t: 1000, 'm²': 90 }],
    [/^füllboden anliefern|^boden abfahren/i, { 'm³': 1500 }], // (measured loose; what is dug in the own garden stays there)
    [/mulch|häcksel/i, { 'm³': 450, 'm²': 25 }], // (damp, as it comes)
    [/^feldsteine/i, 25],
    [/^trittplatten/i, 30],
    [/^stammholz/i, { 'm³': 750 }],
    [/^klinker/i, 3.4],
    [/^(mauersteine|hintermauerung|gabionensteine|decksteine|lesesteine)/i, { t: 1000, 'm³': 1700, m: 60 }],
    [/^holz-saunaofen/i, 95],
    [/^elektro-saunaofen/i, 50], // planer: with its stones and the control
    [/^doppeltür/i, 50],
    [/^(brettertür|tür)/i, 28],
    [/^fenster/i, 18],
  ];
  function gewicht(q) {
    // slabs by their size, 4 to 5 cm thick
    const m = q.einheit !== 'm²' && /^(?:gehwegplatten?|betonplatten? (?=\d)).*?(\d+) × (\d+)/i.exec(q.was);
    if (m) return ((m[1] * m[2]) / 1e4) * 105 * (q.menge || 0);
    const e = KG.find(p => p[0].test(q.was)),
      g = e && wert(e[1], q);
    return g ? g * (q.menge || 0) : 0;
  }
  // ---------------------------------------------------------------- the trailer ----------------------------------------------------------------
  // An unbraked car trailer of 750 kg weighs about 200 kg itself: some 500 kg go on it (assumed). From a good tonne of loose goods a lorry is cheaper than the way.
  const LADUNG = 500,
    LIEFERN = 1100;
  const de = v =>
    v >= 1000 ? (Math.round(v / 100) / 10).toFixed(1).replace('.', ',') + ' t' : Math.round(v / 10) * 10 + ' kg';
  function fracht(L0) {
    const L = [];
    for (const q of L0) {
      const da = L.find(e => e.was === q.was);
      if (da) da.kg += q.kg || 0;
      else L.push({ ...q });
    }
    const S = L.filter(q => q.kg > 0).sort((a, b) => b.kg - a.kg),
      kg = S.reduce((s, q) => s + q.kg, 0),
      lose = S.filter(q => q.lose).reduce((s, q) => s + q.kg, 0),
      liefern = lose >= LIEFERN,
      rest = kg - (liefern ? lose : 0),
      fahrten = rest < 60 ? 0 : Math.ceil(rest / LADUNG - 0.05),
      lang = Math.max(0, ...L.map(q => q.lang || 0)),
      loses = S.filter(q => q.lose)
        .slice(0, 2)
        .map(q => q.was)
        .join(' und '),
      T = [];
    if (kg >= 60) {
      T.push(`Zusammen etwa ${de(kg)}.`);
      if (liefern) T.push(`${loses} (${de(lose)}) liefern lassen.`);
      if (fahrten > 0) {
        const n =
          ['', 'Eine Fahrt', 'Zwei Fahrten', 'Drei Fahrten', 'Vier Fahrten', 'Fünf Fahrten', 'Sechs Fahrten'][
            fahrten
          ] || fahrten + ' Fahrten';
        T.push(
          `${liefern ? 'Für den Rest ' + n[0].toLowerCase() + n.slice(1) : n} mit dem Autoanhänger (rund ${LADUNG} kg Ladung).`
        );
      }
    }
    if (lang > 4)
      T.push(
        `Hölzer bis ${String(lang).replace('.', ',')} m: im Holzhandel auf Maß sägen lassen oder mit liefern lassen.`
      );
    return { kg, lose, loses, liefern, fahrten, lang, schwer: S.slice(0, 4), text: T.join(' ') };
  }
  return { zeile, schraube, gehoert, anteil, ANTEIL, gewicht, fracht, LADUNG, LIEFERN, kgText: de };
})();
if (typeof window !== 'undefined') window.GBKAUF = GBKAUF;
