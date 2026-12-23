// ===================== natur-ordnung: what stands where in „Garten planen“ (GGORD, pure – imports nothing) =====================
// Falko: „super einfach und effizient zu steuern und übersichtlich … ohne überladen zu wirken“ (15.12.2026), „Wo finde ich im Menü die vorgefertigten
// Gärten?“ (20.12.), „versuche aber das Spiel nicht zu überladen“ (22.12.). The modules go on handing in their shelves, buttons, tools and sections as they
// always did (GG.bibliothek.regal, GG.leiste.knopf, GG.werkzeug, GG.eigenschaften.teil); this file alone says where each of them is shown:
//   FACH                 the eight shelves one sees, each fed by one or more of the shelves handed in (von)
//   platz(e)             a card { regal, id, art, gruppe, typ, ding, pflanze } → { fach, gruppe, rang }; what nobody knows stands in „Dinge“ under its own name
//   ordne(L, ort)        the cards of one shelf → its groups in order, each thing once (a straight fence is a small button on the card of the drawn one)
//   finde(q, L)          the search: everyday words („Klo“, „Hütte“), plurals, a slip of the finger; the best first
//   WERKZEUG, REITER, SPALTEN    the window „Werkzeuge“: ten tools, their parts, their columns (v26-praxis)
//   kopf(id, zu, dazu), reiter(id)    the head of a tool's window: name, tabs, ×
// A new topic: hand in the shelf as before and, if its things belong somewhere else than „Dinge“, add a line to REGAL, TYP or EINZELN below.
export const GGORD = (() => {
  // ---------------------------------------------------------------- the eight shelves ----------------------------------------------------------------
  // regal: the shelf handed in that gives this one its head and its old name; offen: its groups stand open one under the other (photos first)
  const FACH = [
    { id: 'gaerten', name: 'Gärten', titel: 'Fertige Gärten', regal: 'ideen', offen: true },
    { id: 'ecken', name: 'Ecken', titel: 'Fertige Ecken', regal: 'ecken' },
    { id: 'bauten', name: 'Bauten', titel: 'Häuser, Anbauten, Sauna', regal: 'bauten' },
    { id: 'wege', name: 'Wege', titel: 'Wege, Beete, Wasser, Zäune', regal: 'flaechen' },
    { id: 'pflanzen', name: 'Pflanzen', titel: 'Bäume, Sträucher, Blumen, Gemüse', regal: 'pflanzen' },
    { id: 'dinge', name: 'Dinge', titel: 'Dinge für draußen und drinnen', regal: 'einrichtung' },
    // V24: what runs by itself or feeds the rest – power, water, heat, the garden's care, the workshop (sixteen groups on „Dinge“ were too many)
    { id: 'technik', name: 'Technik', titel: 'Strom, Wasser, Wärme', regal: 'versorgung' },
    { id: 'heute', name: 'Heute', titel: 'Was heute im Garten steht', regal: 'bestand' },
  ];
  // the signs of the shelves (16 × 16, stroked)
  const ZEICHEN = {
    gaerten:
      '<path d="M2 13.5h12"/><circle cx="5" cy="6.2" r="2.7"/><path d="M5 8.9v4.6"/><path d="M9.3 13.5c0-2.2 1-3.4 2.4-3.4s2.3 1.2 2.3 3.4"/><circle cx="11.6" cy="4" r="1.3"/>',
    ecken:
      '<path d="M8 13.8c-2.4 0-3.8-1.4-3.8-3.3 0-2.7 3-3.6 2.8-7.3 2.7 1.3 4.8 4 4.8 7.1 0 2.1-1.4 3.5-3.8 3.5z"/><path d="M8 13.6c-1 0-1.5-.7-1.5-1.5 0-1.1 1.2-1.6 1.2-2.8 1.1.7 1.8 1.7 1.8 2.8 0 .9-.6 1.5-1.5 1.5z"/>',
    bauten: '<path d="M2 7.6 8 3l6 4.6"/><path d="M3.7 6.6v6.9h8.6V6.6"/><path d="M6.7 13.5V9.7h2.6v3.8"/>',
    wege: '<path d="M5.6 14c0-3 4.6-3 4.6-6 0-2.6-3.6-2.6-3.6-5"/><path d="M9.8 14c0-3 3.7-3.2 3.7-6.2 0-2.7-3.7-2.5-3.7-4.8"/><path d="M2.4 9.4v2.2M1.4 10.5h2"/>',
    pflanzen:
      '<path d="M8 14V7.6"/><path d="M8 8.6C4.6 8.6 3 6.6 3 3.4c3.3 0 5 1.9 5 5.2z"/><path d="M8 10.6c2.9 0 4.6-1.5 4.8-4.4-3-.1-4.8 1.4-4.8 4.4z"/>',
    dinge:
      '<path d="M4 2.6v11M4 8.4h7.6v5.2"/><path d="M4 5.4h1.2"/><path d="M11.8 2.4v1.4M9.7 4.8h4.2l-.8 1.9h-2.6z"/>',
    technik: '<path d="M9 1.8 3.8 9h3.6l-.8 5.2 5.6-7.4H8.5z"/>',
    heute:
      '<path d="M8 14s-4.3-4-4.3-7.4A4.3 4.3 0 0 1 8 2.3a4.3 4.3 0 0 1 4.3 4.3C12.3 10 8 14 8 14z"/><circle cx="8" cy="6.6" r="1.5"/>',
  };
  const NACH_ID = new Map(FACH.map(f => [f.id, f]));
  // the shelves handed in → the one they are shown on
  const REGAL = {
    ideen: 'gaerten',
    ecken: 'ecken',
    bauten: 'bauten',
    selbst: 'bauten',
    flaechen: 'wege',
    hecken: 'wege',
    gelaende: 'wege',
    bach: 'wege',
    pflanzen: 'pflanzen',
    ausstattung: 'dinge',
    einrichtung: 'dinge',
    spass: 'dinge',
    stamm: 'dinge',
    versorgung: 'technik',
    bestand: 'heute',
  };
  // … and every one it can have a card on („Ausstattung“ goes to four of them): who shows a shelf asks only these
  const SPEIST = {
    ideen: ['gaerten'],
    ecken: ['ecken'],
    bauten: ['bauten'],
    selbst: ['bauten'],
    flaechen: ['wege'],
    hecken: ['wege'],
    gelaende: ['wege'],
    bach: ['wege', 'ecken'],
    pflanzen: ['pflanzen'],
    ausstattung: ['bauten', 'wege', 'dinge', 'technik'],
    versorgung: ['technik'],
    bestand: ['heute'],
  };
  // asked for by the name of a shelf handed in (GG.bibliothek.zeige): the group to open, and for things whether outside or inside
  const ZIEL = {
    selbst: { gruppe: 'Selbst bauen' },
    hecken: { gruppe: 'Zäune und Tore' },
    gelaende: { gruppe: 'Mauern und Hügel' },
    bach: { gruppe: 'Am Bach' },
    ausstattung: { ort: 'draussen' },
    einrichtung: { ort: 'drinnen' },
    spass: { ort: 'draussen', gruppe: 'Spiel und Spaß' },
    stamm: { ort: 'draussen', gruppe: 'Aus dem eigenen Stamm' },
    versorgung: { gruppe: 'Strom' },
  };
  // ---------------------------------------------------------------- the groups on them ----------------------------------------------------------------
  const GRUPPE = {
    bauten: {
      haeuser: 'Häuser',
      anbauten: 'Anbauten',
      sauna: 'Sauna und Baden',
      glas: 'Glashäuser',
      offen: 'Offene Bauten',
      selbst: 'Selbst bauen',
    },
    wege: {
      wege: 'Wege',
      beete: 'Beete',
      rasen: 'Rasen und Wiese',
      plaetze: 'Plätze',
      wasser: 'Teich und Wasser',
      bach: 'Am Bach',
      hecken: 'Hecken',
      zaeune: 'Zäune und Tore',
      mauern: 'Mauern und Hügel',
    },
    pflanzen: {
      obst: 'Obstbäume',
      beeren: 'Beeren und Nüsse',
      gemuese: 'Gemüse',
      kraeuter: 'Kräuter',
      blumen: 'Blumen',
      baeume: 'Bäume',
      straeucher: 'Sträucher',
      klettern: 'Kletterpflanzen',
      gilden: 'Gilden',
    },
    dinge: {
      sitzen: 'Sitzen',
      tische: 'Tische',
      licht: 'Licht',
      feuer: 'Feuer und Grill',
      deko: 'Deko',
      schlafen: 'Kissen und Betten',
      kueche: 'Ofen und Küche',
      regale: 'Regale und Kisten',
      toepfe: 'Töpfe und Ranken',
      wasser: 'Wasser',
      tiere: 'Für Tiere',
      spiel: 'Spiel und Spaß',
      stamm: 'Aus dem eigenen Stamm',
      geraet: 'Werkzeug',
    },
    technik: {
      strom: 'Strom',
      wasser: 'Wasser',
      waerme: 'Wärme',
      pflege: 'Pflege',
      werkstatt: 'Werkstatt',
    },
    heute: { gebaeude: 'Gebäude' },
  };
  // a type of the catalogue by its own group (GBKAT.TYPEN[].gruppe)
  const TYP = {
    Häuser: 'bauten/haeuser',
    Anbauten: 'bauten/anbauten',
    Sauna: 'bauten/sauna',
    Glashäuser: 'bauten/glas',
    'Offene Bauten': 'bauten/offen',
    'Flächen und Beete': 'wege/plaetze',
    'Hecken und Zäune': 'wege/zaeune',
    Gelände: 'wege/mauern',
    'Am Bach': 'wege/bach',
    'Garten und Ausstattung': 'dinge/deko',
    Verrücktes: 'dinge/spiel',
    'Aus dem eigenen Stamm': 'dinge/stamm',
    Strom: 'technik/strom',
    Leitungen: 'technik/strom',
    Wasser: 'technik/wasser',
    Wärme: 'technik/waerme',
    Pflege: 'technik/pflege',
    Werkstatt: 'technik/werkstatt',
  };
  // a loose thing by its kind (GGDATEN.DINGE[].kat)
  const KAT = {
    sitzen: 'sitzen',
    tisch: 'tische',
    schlafen: 'schlafen',
    licht: 'licht',
    ofen: 'kueche',
    regal: 'regale',
    pflanze: 'toepfe',
    deko: 'deko',
    geraet: 'geraet',
    feuer: 'feuer',
    wasser: 'wasser',
    draussen: 'deko',
  };
  // single things that belong elsewhere than their kind
  const EINZELN = {
    // the catalogue
    badezuber: 'bauten/sauna',
    'kissen-decke': 'dinge/schlafen',
    dusche: 'bauten/sauna',
    'weg-frei': 'wege/wege',
    trittsteine: 'wege/wege',
    mulchweg: 'wege/wege',
    'beet-frei': 'wege/beete',
    gemuese: 'wege/beete',
    stauden: 'wege/beete',
    hochbeet: 'wege/beete',
    fruehbeet: 'wege/beete',
    kompost: 'wege/beete',
    rasen: 'wege/rasen',
    wiese: 'wege/rasen',
    'rasen-frei': 'wege/rasen',
    'wiese-frei': 'wege/rasen',
    holzdeck: 'wege/plaetze',
    teich: 'wege/wasser',
    'teich-rund': 'wege/wasser',
    'teich-lang': 'wege/wasser',
    teichfrei: 'wege/wasser',
    'teich-frei': 'wege/wasser',
    wasserlauf: 'wege/wasser',
    quellstein: 'wege/wasser',
    staustufe: 'wege/wasser',
    holzsteg: 'wege/wasser',
    hecke: 'wege/hecken',
    wildhecke: 'wege/hecken',
    'hecke-frei': 'wege/hecken',
    'mauer-frei': 'wege/mauern',
    gartenbank: 'dinge/sitzen',
    sitzplatz: 'dinge/tische',
    feuerstelle: 'dinge/feuer',
    grill: 'dinge/feuer',
    wassertank: 'dinge/wasser',
    schaukel: 'dinge/spiel',
    sandkasten: 'dinge/spiel',
    rosenbogen: 'dinge/toepfe',
    'lichterkette-frei': 'dinge/licht',
    'lichterkette-frei:wimpel': 'dinge/deko',
    insektenhotel: 'dinge/tiere',
    nistkasten: 'dinge/tiere', // natur-tierchen
    futterhaus: 'dinge/tiere',
    laubhaufen: 'dinge/tiere',
    steinhaufen: 'dinge/tiere',
    igelhaus: 'dinge/tiere',
    // the loose things
    regentonne: 'dinge/wasser',
    sonnenschirm: 'dinge/sitzen',
    haengematte: 'dinge/sitzen',
    feuerschale: 'dinge/feuer',
    insektenhaus: 'dinge/tiere',
    vogeltraenke: 'dinge/tiere',
    katzenkorb: 'dinge/tiere',
    'sz-bienenstock': 'dinge/tiere',
    'sz-bienenstock-ocker': 'dinge/tiere',
    'sz-bienenstock-blau': 'dinge/tiere',
    'sz-smoker': 'dinge/tiere',
    'sz-tipi': 'dinge/spiel',
    'sz-sandspielzeug': 'dinge/spiel',
    'sz-fernrohr': 'dinge/spiel',
    kinderzelt: 'dinge/spiel',
    kindertisch: 'dinge/spiel',
    teddy: 'dinge/spiel',
    bauklotz: 'dinge/spiel',
    brettspiel: 'dinge/spiel',
    'sz-wolldecke': 'dinge/schlafen',
  };
  // a drawn thing (its shape free, by hand) and the same thing in straight pieces or with fixed measures: one card, the straight one a small button on it
  const GERADE = {
    'weg-frei:mulch': ['mulchweg', 'gerade'],
    'weg-frei:tritt': ['trittsteine', 'gerade'],
    'beet-frei:stauden': ['stauden', 'eckig'],
    'beet-frei:gemuese': ['gemuese', 'eckig'],
    'wiese-frei:bunt': ['wiese', 'eckig'],
    'rasen-frei:weich': ['rasen', 'eckig'],
    'platz-frei:platten': ['platten', 'eckig'],
    'platz-frei:kies': ['kies', 'eckig'],
    'teich-frei:natur': ['teichfrei', 'abstecken'],
    'hecke-frei:schnitt': ['hecke', 'gerade'],
    'hecke-frei:wild': ['wildhecke', 'gerade'],
    'zaun-frei:zaun': ['zaun', 'gerade'],
    'zaun-frei:weidenzaun': ['weidenzaun', 'gerade'],
    'zaun-frei:lattenzaun': ['lattenzaun', 'gerade'],
    'zaun-frei:koppelzaun': ['koppelzaun', 'gerade'],
    'zaun-frei:jaegerzaun': ['jaegerzaun', 'gerade'],
    'zaun-frei:sichtschutz': ['sichtschutz', 'gerade'],
    'zaun-frei:maschendraht': ['maschendraht', 'gerade'],
    'mauer-frei:trocken': ['trockenmauer', 'gerade'],
    insektenhaus: ['insektenhotel', 'selbst bauen'], // natur-insekten: one insect hotel on the shelf
  };
  const GERADE_SAGT = {
    gerade: 'In geraden Stücken abstecken',
    eckig: 'Rechteckig, in festen Maßen',
    abstecken: 'Ecke für Ecke abstecken',
    'selbst bauen': 'Schlichter, dafür mit Holzliste und Anleitung',
  };
  // the same thing twice in two catalogues: outside only the one built of real timber (with its wood list) is shown
  const DOPPELT_DRAUSSEN = new Set(['bank']);
  // what the plants are for (the data only know how high they grow)
  const WILD = new Set(['eberesche', 'vogelkirsche', 'wildapfel', 'speierling', 'elsbeere']),
    KEINE_BEERE = new Set([
      'korbweide',
      'weissdorn',
      'schlehe',
      'hundsrose',
      'erbsenstrauch',
      'kornelkirsche',
      'felsenbirne',
    ]),
    NICHT_KRAUT = { knoblauch: 'gemuese', lavendel: 'blumen', kapuzinerkresse: 'blumen', ringelblume: 'blumen' };
  function pflanze(p) {
    const f = p.funktionen || [],
      s = p.schicht,
      ertrag = f.includes('ertrag');
    if (s === 'kletter') return 'klettern';
    if (NICHT_KRAUT[p.id]) return NICHT_KRAUT[p.id];
    if (KEINE_BEERE.has(p.id)) return 'straeucher';
    if (s === 'baum' || s === 'kleinbaum') return ertrag && !WILD.has(p.id) ? 'obst' : 'baeume';
    if (s === 'strauch') return ertrag || /^sanddorn/.test(p.id) ? 'beeren' : 'straeucher';
    if (/erdbeere/.test(p.id)) return 'beeren';
    if (f.includes('gewuerz')) return 'kraeuter';
    return ertrag ? 'gemuese' : 'blumen';
  }
  // ---------------------------------------------------------------- a card's place ----------------------------------------------------------------
  // e: { regal: id of the shelf handed in, id, art, gruppe, typ?: { gruppe }, ding?: { kat, neu }, pflanze?: { id, schicht, funktionen } }
  const kern = id => String(id).replace(/^v:/, '').split(':')[0];
  function platz(e) {
    const r = e.regal,
      id = String(e.id),
      k = kern(id);
    // a ready-made corner stays a corner, wherever it was handed in
    if (r === 'bach' && /^v:/.test(id)) return { fach: 'ecken', gruppe: 'Am Bach', rang: 90 };
    if (r === 'ideen') return { fach: 'gaerten', gruppe: e.gruppe || '', rang: 0 };
    if (r === 'ecken') return { fach: 'ecken', gruppe: e.gruppe || 'Fertige Ecken', rang: /^v:/.test(id) ? 95 : 0 };
    if (r === 'selbst') return { fach: 'bauten', gruppe: GRUPPE.bauten.selbst, rang: 50 };
    if (r === 'bestand') return { fach: 'heute', gruppe: e.gruppe || GRUPPE.heute.gebaeude, rang: e.gruppe ? 1 : 0 };
    if (r === 'pflanzen')
      return stelle('pflanzen/' + (e.art === 'gilde' ? 'gilden' : e.pflanze ? pflanze(e.pflanze) : 'blumen'));
    const w =
      // (a loose thing may have the name of one of the catalogue: it stays among the things)
      (id !== k && EINZELN[id]) ||
      (EINZELN[k] && (!e.ding || EINZELN[k].startsWith('dinge/')) ? EINZELN[k] : '') ||
      (e.typ && TYP[e.typ.gruppe]) ||
      (e.ding && KAT[e.ding.kat] ? 'dinge/' + KAT[e.ding.kat] : '');
    if (w) return stelle(w);
    // unknown: „Dinge“ under the name it came with
    const f = REGAL[r] || 'dinge';
    return { fach: f, gruppe: e.gruppe || e.regalName || 'Sonst noch', rang: 80 };
  }
  function stelle(w) {
    const [f, g] = w.split('/'),
      G = GRUPPE[f];
    return { fach: f, gruppe: G[g], rang: Object.keys(G).indexOf(g) };
  }
  // the cards of one shelf in their groups. L: cards with e.platz (platz(e)); → [{ name, karten: [e] }], a card may carry e.auch = { wort, sagt, e }
  function ordne(L, ort) {
    const da = new Map(L.map(e => [String(e.id), e])),
      weg = new Set();
    for (const e of L) {
      const g = GERADE[e.id],
        z = g && da.get(g[0]);
      if (!z || z === e) continue;
      e.auch = { wort: g[1], sagt: GERADE_SAGT[g[1]], e: z };
      weg.add(z);
    }
    const G = new Map();
    for (const e of L) {
      if (weg.has(e) || (ort === 'draussen' && e.ding && DOPPELT_DRAUSSEN.has(e.id))) continue;
      const p = e.platz;
      if (!G.has(p.gruppe)) G.set(p.gruppe, { name: p.gruppe, rang: p.rang, karten: [] });
      const g = G.get(p.gruppe);
      g.rang = Math.min(g.rang, p.rang);
      g.karten.push(e);
    }
    const nr = new Map(L.map((e, i) => [e, i])),
      // inside a group: drawn by hand and new things first, else as they came
      vorn = e => (e.ding && e.ding.neu ? 0 : 1);
    return [...G.values()]
      .sort((a, b) => a.rang - b.rang)
      .map(g => ({ name: g.name, karten: g.karten.sort((a, b) => vorn(a) - vorn(b) || nr.get(a) - nr.get(b)) }));
  }
  // ---------------------------------------------------------------- the search ----------------------------------------------------------------
  // everyday words → words that stand on the cards (both sides without umlauts and endings: norm, stamm)
  const WORTE = [
    ['huette gartenhuette gartenhaus datsche haeuschen bungalow', 'laube blockbohlenhaus schuppen gartenhaus'],
    ['klo wc toilette abort plumpsklo', 'toilettenhaeuschen toilette trenntoilette'],
    ['pool swimmingpool schwimmbad schwimmbecken planschbecken schwimmen baden planschen whirlpool', 'badezuber teich'],
    ['couch sofa', 'sofa tagesbett sessel'],
    ['stuhl sitz sitzgelegenheit sitzmoebel', 'stuhl sessel hocker bank'],
    ['lampe leuchte beleuchtung licht', 'licht lampe laterne leucht kerze'],
    ['abend gemuetlich romantisch stimmung', 'laterne kerze lichterkette feuer abend'],
    ['grillen bbq barbecue', 'grill feuerstelle kesselfeuer'],
    ['lagerfeuer feuerplatz', 'feuer'],
    ['pfad weg gehweg', 'weg pfad trittstein'],
    ['pflaster pflastersteine steinplatten gehwegplatten', 'naturstein trittstein'],
    ['schotter kiesel', 'kies splitt'],
    ['terrasse', 'terrasse platz deck'],
    ['sitzecke essplatz', 'sitzplatz garnitur tafel'],
    ['dach unterstand ueberdachung regenschutz', 'vordach pavillon veranda holzlager pergola'],
    ['treibhaus', 'gewaechshaus orangerie'],
    ['wintergarten', 'wintergarten orangerie'],
    ['sichtschutz blickschutz', 'sichtschutz hecke flechtzaun'],
    ['tor pforte tuer', 'tor'],
    ['bruecke steg', 'bruecke steg wackelbruecke'],
    ['strom solar photovoltaik pv akku', 'solar strom powerstation'],
    ['wasser brunnen pumpe', 'wasser brunnen pumpe tank tonne'],
    ['heizung heizen', 'ofen kessel waerme'],
    ['kind kinder spielen spielplatz', 'kinder spiel schaukel sand murmel tipi'],
    ['biene hummel', 'biene insekten'],
    ['vogel', 'vogel'],
    ['tier haustier', 'insekten vogel biene'],
    ['obst frucht', 'apfel birne kirsche pflaume zwetsche mirabelle quitte'],
    ['pflaume', 'zwetsche mirabelle reneklode pflaume'],
    ['nadelbaum tanne fichte', 'kiefer laerche eibe fichte'],
    ['blume', 'blume bluete stauden wiese'],
    ['rose', 'rose'],
    ['gras', 'rasen wiese gras'],
    ['hochbeet beet blumenbeet gemuesebeet', 'beet'],
    ['kompost', 'kompost'],
    ['holz brennholz scheite', 'holz scheit'],
    ['werkzeug geraet', 'werkzeug spaten axt leiter schuppen'],
    ['musik radio', 'radio gitarre ukulele musik'],
    ['huepfburg trampolin rutsche klettergeruest', 'schaukel tipi'],
    ['werkstatt werkeln basteln', 'werkbank hobelbank schuppen werkzeug'],
    ['berg huegel erdhaufen', 'huegel terrasse'],
    ['stein felsen', 'stein'],
    ['weihnachten advent', 'weihnacht lichterkette laterne kerze'],
    ['pavillon', 'pavillon'],
    ['parkplatz auto stellplatz carport', 'platz einfahrt carport'],
    ['zelt', 'zelt tipi jurte'],
    ['bett schlafen uebernachten', 'bett schlaf'],
    ['haengematte liegen', 'haengematte liege'],
    // the second wave (V23c)
    ['zipline seilrutsche', 'seilbahn'],
    ['kino leinwand beamer film', 'freiluftkino'],
    ['boccia petanque', 'boule'],
    ['kugelbahn murmeln', 'murmelbahn'],
    ['schleuder', 'katapult'],
    ['outdoorkueche sommerkueche gartenkueche', 'aussenkueche kuechenmodul'],
    ['baumstamm holzscheibe stirnholz', 'stamm hirnholz baumscheibe'],
    ['bauwagen zirkuswagen wohnwagen', 'schaeferwagen'],
    ['fasssauna saunafass', 'fass sauna'],
    ['wassermuehle muehlrad', 'wasserrad'],
    ['bachufer ufer', 'bach ufer wasser'],
    ['wegzeichen schild', 'wegweiser'],
    ['vogelhaus vogelhaeuschen meisenkasten brutkasten', 'nistkasten vogelfutterhaus'],
    ['igel', 'igelhaus laubhaufen'],
    ['eidechse blindschleiche', 'lesesteinhaufen trockenmauer'],
  ];
  const norm = t =>
    String(t || '')
      .toLowerCase()
      .replace(/ä/g, 'a')
      .replace(/ö/g, 'o')
      .replace(/ü/g, 'u')
      .replace(/ß/g, 'ss')
      // (typed without umlauts: „Baeume“, „Zaeune“ – but „neue“, „bauen“, „Quelle“ stay)
      .replace(/([^aeoqu]|^)([aou])e/g, '$1$2');
  // the ending of a German word off: Stühle, Bäume, Häuser, Bänke, Lampen → stuhl, baum, haus, bank, lamp
  // (at least four letters stay: Mauer, Feuer, Rosen → mauer, feuer, rose)
  const KURZ = { wege: 'weg', tore: 'tor', rader: 'rad', hofe: 'hof' };
  const stamm = w => {
    if (KURZ[w]) return KURZ[w];
    for (const E of [/ern$/, /e[mnrs]$/, /[ens]$/])
      if (w.length > 4 && E.test(w) && w.replace(E, '').length > 3) return w.replace(E, '');
    return w;
  };
  const AUCH = new Map();
  for (const [von, zu] of WORTE) {
    const z = norm(zu).split(' ').map(stamm);
    for (const w of norm(von).split(' ')) {
      const s = stamm(w);
      AUCH.set(s, [...new Set([...(AUCH.get(s) || []), ...z])]);
    }
  }
  // edit distance with a limit (a letter wrong, missing, too many, two swapped)
  function abstand(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let v = Array.from({ length: b.length + 1 }, (_, i) => i),
      vv = null;
    for (let i = 1; i <= a.length; i++) {
      const w = [i];
      let min = i;
      for (let j = 1; j <= b.length; j++) {
        w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (vv && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          w[j] = Math.min(w[j], vv[j - 2] + 1);
        min = Math.min(min, w[j]);
      }
      if (min > max) return max + 1;
      vv = v;
      v = w;
    }
    return v[b.length];
  }
  // what is said about a card, once: its name, the words it can be found by, the sentence
  const KARTEI = new Map();
  function kartei(e) {
    const k = [e.name, e.zeile, e.text, e.gruppe, e.such].join('|');
    let I = KARTEI.get(k);
    if (!I) {
      const n = norm(e.name),
        s = norm([e.such, e.gruppe].join(' ')),
        t = norm([e.zeile, e.text].join(' '));
      I = { n, s, t, w: n.split(/[^a-z0-9]+/).filter(Boolean) };
      if (KARTEI.size > 4000) KARTEI.clear();
      KARTEI.set(k, I);
    }
    return I;
  }
  // where a word is met: 0 the name begins with it, 1 a word of the name does, 2 inside the name, 3 among its keywords, 5 in its sentence, 9 nowhere
  const trifft = (I, w) => {
    // (a short word only at the beginning or the end of another: „Weg“ in „Kiesweg“, not in „bewegt“)
    const in_ = (h, q) => (q.length < 4 ? new RegExp(`(^|[^a-z0-9])${q}|${q}($|[^a-z0-9])`).test(h) : h.includes(q));
    if (I.n.startsWith(w)) return 0;
    if (I.w.some(q => q.startsWith(w))) return 1;
    if (in_(I.n, w)) return 2;
    if (in_(I.s, w)) return 3;
    if (in_(I.t, w)) return 5;
    return 9;
  };
  function suche(W, L) {
    const T = [];
    L.forEach((e, i) => {
      const I = kartei(e);
      let p = 0;
      for (const w of W) {
        // („Klo“, „WC“: a short everyday word that stands on no card is met as a whole word only, not in „Klotz“)
        const ganz = w.length < 4 && AUCH.has(w) && !AUCH.get(w).includes(w);
        let b = ganz ? (I.w.includes(w) ? 1 : 9) : trifft(I, w);
        if (b >= 5)
          for (const z of AUCH.get(w) || []) {
            const t = trifft(I, z);
            if (t < 5) b = Math.min(b, 4 + t / 10);
          }
        if (b === 9) return;
        p = Math.max(p, b);
      }
      T.push({ i, p });
    });
    return T;
  }
  // q as typed, L cards or tools { name, zeile, text, gruppe, such } → { treffer: [index …] best first, statt: '' or the word that was meant }
  function finde(q, L) {
    const W = norm(q)
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .map(stamm);
    if (!W.length) return { treffer: [], statt: '' };
    let T = suche(W, L),
      statt = '';
    if (!T.length) {
      // a slip of the finger: the nearest word that stands on a card, or one of the everyday words
      const V = new Set(AUCH.keys()),
        gross = new Map();
      for (const e of L)
        for (const w of String(e.name).split(/[^A-Za-zÄÖÜäöüß0-9]+/))
          if (w.length > 3) {
            const s = stamm(norm(w));
            V.add(s);
            if (!gross.has(s)) gross.set(s, w);
          }
      const W2 = W.map(w => {
        if (w.length < 4 || suche([w], L).length) return w;
        const max = w.length > 7 ? 2 : 1;
        let best = '',
          d0 = max + 1;
        for (const v of V) {
          const d = abstand(w, v, Math.min(max, d0));
          if (d < d0) {
            d0 = d;
            best = v;
          }
        }
        return best || w;
      });
      T = suche(W2, L);
      if (T.length) statt = W2.map(w => gross.get(w) || w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    // enough that is really meant: what only says the word somewhere in its sentence stays away
    const gut = T.filter(t => t.p < 5);
    if (gut.length >= 8) T = gut;
    return { treffer: T.sort((a, b) => Math.floor(a.p) - Math.floor(b.p) || a.i - b.i).map(t => t.i), statt };
  }
  // ---------------------------------------------------------------- the window „Werkzeuge“ ----------------------------------------------------------------
  // v26-praxis (Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen“): ten tools instead of twenty. A tool is one thing, or up to three
  // parts one thinks of together (REITER). The parts keep the ids they had: whatever calls GG.tue('bluete') still arrives at the right place.
  const SPALTEN = [
    ['ansehen', 'Ansehen'],
    ['pruefen', 'Prüfen'],
    ['machen', 'Machen'],
  ];
  // id → column, place in it, name, one sentence, words it is found by, its sign; teile: its parts, haupt: the part its name opens at the first time
  const WERKZEUG = {
    vergleichen: {
      s: 'ansehen',
      r: 10,
      name: 'Vergleichen',
      satz: 'Der Entwurf, der Garten von heute, das Luftbild',
      such: 'vergleich wechsel',
      teile: ['entwurf', 'vorher', 'luftbild'],
      haupt: 'vorher',
      bild: '<rect x="2" y="3" width="12" height="10" rx="1.4"/><path d="M8 3v10M4.4 10l1.4-2 1.2 1.4M10 10l2.2-3"/>',
    },
    // v25-erleben: the finished garden shows itself (gg/gg_rundgang.js)
    rundgang: {
      s: 'ansehen',
      r: 20,
      name: 'Rundgang',
      satz: 'Ein ganzer Tag in einer Minute',
      such: 'film tour zeigen vorfuehren ansehen durchgehen tag kamera',
      bild: '<path d="M2.5 13.5c0-4 4-2.5 4-6S3 4.8 4.4 2.5"/><path d="M7.8 13.5c0-3.4 4.6-2.8 4.6-6.2"/><circle cx="12.3" cy="4.2" r="2"/>',
    },
    jahre: {
      s: 'ansehen',
      r: 30,
      name: 'Jahre',
      satz: 'Zusehen, wie alles wächst',
      such: 'wachsen zukunft zeitraffer alter',
      bild: '<path d="M8 14V6.4M8 9.4C5.4 9.4 4 8 4 5.4c2.6 0 4 1.4 4 4zM8 7.6c2.2 0 3.6-1.2 3.6-3.6C9.2 4 8 5.4 8 7.6zM3 14h10"/>',
    },
    geniessen: {
      s: 'ansehen',
      r: 40,
      name: 'Genießen',
      satz: 'Hinsetzen, Musik hören, Gäste einladen',
      such: 'ausruhen feierabend',
      teile: ['verweilen', 'musik', 'gaeste'],
      haupt: 'gaeste',
      bild: '<path d="M2 4v9M14 4v9M2 6c2 5 10 5 12 0"/>',
    },
    messen: {
      s: 'pruefen',
      r: 10,
      name: 'Messen',
      satz: 'Abstände und Längen',
      such: 'mass abstand meter laenge massband',
      zeig: true,
      bild: '<path d="M2 10.6 10.6 2 14 5.4 5.4 14z"/><path d="m4.6 8 1.4 1.4M6.8 5.8l1.4 1.4M9 3.6 10.4 5"/>',
    },
    platz: {
      s: 'pruefen',
      r: 20,
      name: 'Sonne und Platz',
      satz: 'Wo es sonnig ist, wo etwas passt, wo man läuft',
      such: 'ort stelle wohin',
      teile: ['sonne', 'zonen', 'pfade'],
      bild: '<circle cx="8" cy="8" r="2.8"/><path d="M8 1.6v1.7M8 12.7v1.7M1.6 8h1.7M12.7 8h1.7M3.5 3.5l1.2 1.2M11.3 11.3l1.2 1.2M3.5 12.5l1.2-1.2M11.3 4.7l1.2-1.2"/>',
    },
    gartenjahr: {
      s: 'machen',
      r: 10,
      name: 'Gartenjahr',
      satz: 'Was blüht, was zu tun ist, was reif wird',
      such: 'monat kalender jahreslauf',
      teile: ['bluete', 'arbeiten', 'ernte'],
      bild: '<circle cx="8" cy="8" r="1.7"/><path d="M8 6.3c-1.5-1.3-1.5-3.4 0-4.2 1.5.8 1.5 2.9 0 4.2zM8 9.7c1.5 1.3 1.5 3.4 0 4.2-1.5-.8-1.5-2.9 0-4.2zM6.3 8c-1.3 1.5-3.4 1.5-4.2 0 .8-1.5 2.9-1.5 4.2 0zM9.7 8c1.3-1.5 3.4-1.5 4.2 0-.8 1.5-2.9 1.5-4.2 0z"/>',
    },
    bauen: {
      s: 'machen',
      r: 20,
      name: 'Bauen',
      satz: 'Dieses Wochenende, alle Projekte, das Tagebuch',
      such: 'bau plan arbeit',
      teile: ['wochenende', 'projekte', 'tagebuch'],
      bild: '<path d="M2.6 13.6 8.4 7.8"/><path d="m6.8 5 2.8-2.8 4.4 4.4-1.7 1.7-1.5-1.5-1.3 1.3z"/>',
    },
    technik: {
      s: 'machen',
      r: 30,
      name: 'Pflege und Technik',
      satz: 'Wie viel Arbeit der Garten macht, Strom, Wasser, Wärme',
      such: 'haustechnik',
      teile: ['pflege', 'versorgung'],
      bild: '<path d="M3 13C3 6.5 7 3 13.5 2.5 13.5 9.5 10 13 5.5 13 4.5 13 3.8 12.7 3.3 12.2"/><path d="M2.5 14.2C4 10.5 6.5 8 10 6"/>',
    },
    // v25-fertigung
    fertigung: {
      s: 'machen',
      r: 40,
      name: 'Fertigung',
      satz: 'Stirnholzbretter, fast von selbst',
      such: 'fraese cnc werkstatt brett automatisch maschine schneidebrett stirnholz eiche',
      bild: '<path d="M2.4 13.4h11.2M3.6 13.4V4.2h8.8v9.2"/><path d="M6.6 4.2v3h2.8v-3M8 7.2v2.3"/><path d="M5.4 11.2h5.2v2.2H5.4z"/>',
    },
  };
  // the parts: g their tool, the word on the tab, one sentence, words they are found by – the names of before among them. zeig: has no window that says it
  // is on, so its name stands under the picture then (wort: what it says there). ohne: a switch, not a window – no tab
  const REITER = {
    entwurf: { g: 'vergleichen', name: 'Entwurf', satz: 'Der Garten, wie er geplant ist', such: 'geplant nachher' },
    vorher: {
      g: 'vergleichen',
      name: 'Heute',
      satz: 'Der Garten, wie er heute ist (Taste V)',
      such: 'vorher nachher vergleich ohne geplantes',
      zeig: true,
      wort: 'Garten von heute',
      durch: 'luftbild', // (the aerial photo hides the draft by itself and shows it again: one thing to switch off, not two)
    },
    luftbild: {
      g: 'vergleichen',
      name: 'Luftbild',
      satz: 'Das echte Foto von oben, Häuser richtigstellen',
      such: 'satellit karte foto richtigstellen grenze',
    },
    verweilen: {
      g: 'geniessen',
      name: 'Hinsetzen',
      satz: 'Auf Bank, Stuhl oder in die Hängematte',
      such: 'verweilen sitzen liegen haengematte lesen buch ausruhen seele baumeln',
      zeig: true,
      ohne: true,
    },
    musik: {
      g: 'geniessen',
      name: 'Musik',
      satz: 'Leise Musik im Garten',
      such: 'radio musikbox lied ton klang',
      zeig: true,
      ohne: true,
    },
    gaeste: {
      g: 'geniessen',
      name: 'Gäste',
      satz: 'Ein Fest im eigenen Entwurf',
      such: 'fest party feier besuch freunde leute einladen',
    },
    sonne: {
      g: 'platz',
      name: 'Sonne',
      satz: 'Wie viele Stunden Sonne wo',
      such: 'sonnenkarte schatten licht sonne hell',
    },
    zonen: {
      g: 'platz',
      name: 'Platz',
      satz: 'Zeigt für das gewählte Ding, wo es passt',
      such: 'platz-finder platzfinder erlaubt grenze abstand ort stelle passt',
      zeig: true,
      wort: 'Wo es passt',
    },
    pfade: { g: 'platz', name: 'Laufwege', satz: 'Wo man wirklich geht', such: 'weg trampelpfad gehen laufen' },
    bluete: {
      g: 'gartenjahr',
      name: 'Blüte',
      satz: 'Was wann blüht',
      such: 'bluehkalender blume bluete blueht monat kalender',
    },
    arbeiten: {
      g: 'gartenjahr',
      name: 'Arbeiten',
      satz: 'Was in welchem Monat zu tun ist',
      such: 'gartenkalender pflegen pflanzen schneiden duengen monat kalender aufgaben',
    },
    ernte: {
      g: 'gartenjahr',
      name: 'Ernte',
      satz: 'Was reif ist, vom Beet auf den Teller',
      such: 'ernten gemuese obst kochen korb reif',
    },
    wochenende: {
      g: 'bauen',
      name: 'Wochenende',
      satz: 'Wer kommt, was ihr schafft',
      such: 'dieses wochenende samstag sonntag heute wetter regen einkaufen helfer plan arbeit naechstes',
    },
    projekte: {
      g: 'bauen',
      name: 'Projekte',
      satz: 'Was wann gebaut wird',
      such: 'reihenfolge jahr kosten arbeit zeitplan',
    },
    tagebuch: {
      g: 'bauen',
      name: 'Tagebuch',
      satz: 'Echte Fotos und Stunden festhalten',
      such: 'bautagebuch foto notiz stunden',
    },
    // v25-pflege
    pflege: {
      g: 'technik',
      name: 'Pflege',
      satz: 'Wie viel Arbeit das macht',
      such: 'arbeit aufwand zeit stunden maehen giessen jaeten automatik roboter urlaub weniger',
    },
    versorgung: {
      g: 'technik',
      name: 'Versorgung',
      satz: 'Strom, Wasser und Wärme',
      such: 'solar leitung kabel rohr heizung akku technik',
    },
  };
  // how a button of the bar or a tool is called: a part with its tool before it, the others under their own name
  function werkzeug(id, name) {
    const w = WERKZEUG[id],
      t = REITER[id];
    if (w) return Object.assign({ id }, w);
    if (t) {
      const g = WERKZEUG[t.g];
      return Object.assign(
        { id, s: g.s, r: g.r + g.teile.indexOf(id) / 10, bild: g.bild, voll: `${g.name}: ${t.name}` },
        t
      );
    }
    return { id, s: 'machen', r: 90, name: name || id, satz: '', such: '', bild: '' };
  }
  // the tabs of a window: the parts of its tool that have a window
  const fenster = id => {
    const g = REITER[id] && WERKZEUG[REITER[id].g];
    return g ? g.teile.filter(k => !REITER[k].ohne) : [];
  };
  // the head every window of a tool has: the tool's name, the tabs of its parts, what the window itself says beside them, ×. zu: the attribute the
  // window's own × had, so that its module closes it
  const KREUZ =
    '<svg class="gg-ic" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
  function reiter(id) {
    const L = fenster(id),
      t = REITER[id];
    if (L.length < 2) return `<b>${(t || WERKZEUG[id]).name}</b>`;
    const g = WERKZEUG[t.g];
    return `<b>${g.name}</b><span class="gg-reiter" role="tablist" aria-label="${g.name}">${L.map(
      k =>
        `<button type="button" role="tab" data-reiter="${k}" aria-selected="${k === id}" title="${REITER[k].satz}">${REITER[k].name}</button>`
    ).join('')}</span>`;
  }
  const kopf = (id, zu, dazu = '') =>
    `<header class="gg-kopf">${reiter(id)}<span class="gg-kopf-d">${dazu}</span><button type="button" class="gg-sq sm gg-kopf-x" ${zu} title="Schließen (Esc)" aria-label="Schließen">${KREUZ}</button></header>`;
  // the buttons that stay in the bar itself (the season, with the clock)
  const LEISTE = new Set(['jahreszeit']);
  // the picture on the tile of a group: a card one recognizes it by at 86 px width (else the first card that has a picture)
  const TITEL = {
    Obstbäume: 'apfel-rebella', // natur-baeume: its card shows the fruit now
    'Beeren und Nüsse': 'gartenerdbeere',
    Kräuter: 'salbei',
    Blumen: 'phlox',
    Bäume: 'rotbuche',
    Sträucher: 'hundsrose',
    Licht: 'laternen-gruppe',
    Deko: 'strauss-dahlien',
    'Kissen und Betten': 'kissen-decke',
    // (a picture that is no card of the group: art/id as GBBILD.url takes them)
    'Bäume von heute': 'pflanze/winterlinde',
  };
  // ---------------------------------------------------------------- the properties ----------------------------------------------------------------
  // sections of other modules that bring no line of their own (`falt`) and are not what one looks for first: one line until it is clicked
  const TEIL = {
    tierchen: { name: 'Wen das anlockt' },
    tagebuch: { name: 'Tagebuch' },
  };
  return {
    FACH,
    ZEICHEN,
    GRUPPE,
    REGAL,
    SPEIST,
    ZIEL,
    GERADE,
    WERKZEUG,
    REITER,
    SPALTEN,
    fenster,
    reiter,
    kopf,
    LEISTE,
    TITEL,
    TEIL,
    fach: id => NACH_ID.get(id) || null,
    fachVon: regal => REGAL[regal] || 'dinge',
    platz,
    pflanze,
    ordne,
    finde,
    norm,
    stamm,
    abstand,
    werkzeug,
  };
})();
if (typeof window !== 'undefined') window.GGORD = GGORD;
