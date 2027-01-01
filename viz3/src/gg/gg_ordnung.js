// ===================== natur-ordnung: what stands where in „Garten planen“ (GGORD, pure) =====================
// Falko: „super einfach und effizient zu steuern und übersichtlich … ohne überladen zu wirken“ (15.12.2026), „Wo finde ich im Menü die vorgefertigten
// Gärten?“ (20.12.), „versuche aber das Spiel nicht zu überladen“ (22.12.). The modules go on handing in their shelves, buttons, tools and sections as they
// always did (GG.bibliothek.regal, GG.leiste.knopf, GG.werkzeug, GG.eigenschaften.teil); this file alone says where each of them is shown:
//   FACH                 the eight shelves one sees, each fed by one or more of the shelves handed in
//   platz(e)             a card { regal, id, art, gruppe, typ, ding, pflanze } → { fach, gruppe, rang }; what nobody knows stands in „Dinge“ under its own name
//   ordne(L, ort, o)     the cards of one shelf → its groups in order, one card per kind of thing (gg/gg_familie.js: its variants open on the card itself)
//   gruppe(fach, name)   the name a group has now, asked for by an earlier one („Zäune und Tore“, „Kissen und Betten“)
//   finde(q, L)          the search: everyday words („Klo“, „Hütte“), plurals, a slip of the finger; the best first
//   WERKZEUG, REITER, SPALTEN    the window „Werkzeuge“: ten tools, their parts, their columns (v26-praxis)
//   kopf(id, zu, dazu), reiter(id)    the head of a tool's window: name, tabs, ×
// A new topic: hand in the shelf as before and, if its things belong somewhere else than „Dinge“, add a line to REGAL, TYP or EINZELN below.
import { GGFAM } from './gg_familie.js';
export const GGORD = (() => {
  // ---------------------------------------------------------------- the eight shelves ----------------------------------------------------------------
  // regal: the shelf handed in that gives this one its head and its old name; offen: its groups stand open one under the other (photos first)
  const FACH = [
    { id: 'gaerten', name: 'Gärten', titel: 'Vorlagen für den ganzen Garten', regal: 'ideen', offen: true },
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
    // v26-menue: a family stands in one place, whichever shelf its cards were handed in with (the miniature pond is a pond, the rain barrel a tank)
    einrichtung: ['dinge', 'wege', 'technik'],
    stamm: ['dinge', 'wege'],
    versorgung: ['technik', 'bauten', 'wege'],
    bestand: ['heute'],
  };
  // asked for by the name of a shelf handed in (GG.bibliothek.zeige): the group to open, and for things whether outside or inside
  const ZIEL = {
    selbst: { gruppe: 'Selbst bauen' },
    hecken: { gruppe: 'Zaun, Hecke, Mauer' },
    gelaende: { gruppe: 'Zaun, Hecke, Mauer' },
    bach: { gruppe: 'Teich und Bach' },
    ausstattung: { ort: 'draussen' },
    einrichtung: { ort: 'drinnen' },
    spass: { ort: 'draussen', gruppe: 'Spiel und Spaß' },
    stamm: { suche: 'eigener Stamm' }, // (what is made of one's own trunk stands with its kind now: the search shows all of it)
    versorgung: { gruppe: 'Strom' },
  };
  // ---------------------------------------------------------------- the groups on them ----------------------------------------------------------------
  // (v26-menue: at most eight on a shelf, none of one or two cards)
  const GRUPPE = {
    bauten: {
      haeuser: 'Häuser',
      anbauten: 'Anbauten',
      sauna: 'Sauna und Baden',
      offen: 'Offene Bauten',
      selbst: 'Selbst bauen',
    },
    wege: {
      wege: 'Wege und Plätze',
      beete: 'Beete und Wiesen',
      wasser: 'Teich und Bach',
      grenzen: 'Zaun, Hecke, Mauer',
    },
    pflanzen: {
      obst: 'Obstbäume',
      beeren: 'Beeren und Nüsse',
      gemuese: 'Gemüse',
      kraeuter: 'Kräuter',
      blumen: 'Blumen',
      baeume: 'Bäume',
      straeucher: 'Sträucher',
      gilden: 'Gilden',
    },
    dinge: {
      sitzen: 'Sitzen und Tische',
      licht: 'Licht',
      kueche: 'Feuer und Küche',
      toepfe: 'Töpfe und Ranken',
      stoffe: 'Betten und Stoffe',
      deko: 'Deko',
      tiere: 'Für Tiere',
      spiel: 'Spiel und Spaß',
      geraet: 'Haus und Werkzeug',
    },
    technik: {
      strom: 'Strom',
      wasser: 'Wasser',
      waerme: 'Wärme',
      pflege: 'Pflege',
      werkstatt: 'Werkstatt',
      fertigung: 'Fertigung',
    },
    // (v27: the trees first – that is what mostly is not right yet)
    heute: {
      baeume: 'Bäume von heute',
      gebaeude: 'Gebäude',
      grenze: 'Grenze und Zäune',
      kleines: 'Kleines von heute',
      nachbarn: 'Nachbarn',
      richtig: 'Richtiggestellt',
    },
  };
  // the names groups had before (links, „Was ist neu?“, tests) → where their things stand now; a shelf's own first
  const FRUEHER = {
    'wege/Wege': 'Wege und Plätze',
    'wege/Plätze': 'Wege und Plätze',
    'wege/Beete': 'Beete und Wiesen',
    'wege/Rasen und Wiese': 'Beete und Wiesen',
    'wege/Teich und Wasser': 'Teich und Bach',
    'wege/Am Bach': 'Teich und Bach',
    'wege/Hecken': 'Zaun, Hecke, Mauer',
    'wege/Zäune und Tore': 'Zaun, Hecke, Mauer',
    'wege/Mauern und Hügel': 'Zaun, Hecke, Mauer',
    'bauten/Glashäuser': 'Häuser',
    'pflanzen/Kletterpflanzen': 'Beeren und Nüsse',
    'dinge/Sitzen': 'Sitzen und Tische',
    'dinge/Tische': 'Sitzen und Tische',
    'dinge/Feuer und Grill': 'Feuer und Küche',
    'dinge/Ofen und Küche': 'Feuer und Küche',
    'dinge/Kissen und Betten': 'Betten und Stoffe',
    'dinge/Regale und Kisten': 'Haus und Werkzeug',
    'dinge/Werkzeug': 'Haus und Werkzeug',
    'dinge/Regale und Werkzeug': 'Haus und Werkzeug', // (since the dryer, the bins and the letter box stand there too)
    'heute/Hier steht ein Baum': 'Bäume von heute',
  };
  const gruppe = (f, name) => FRUEHER[f + '/' + name] || name || '';
  // a group with fewer cards than this in what is shown (things for outside, or for inside) joins another
  const KLEIN = 4,
    ZU = { 'Betten und Stoffe': 'Deko', 'Für Tiere': 'Deko' };
  // a type of the catalogue by its own group (GBKAT.TYPEN[].gruppe)
  const TYP = {
    Häuser: 'bauten/haeuser',
    Anbauten: 'bauten/anbauten',
    Sauna: 'bauten/sauna',
    Glashäuser: 'bauten/haeuser',
    'Offene Bauten': 'bauten/offen',
    'Flächen und Beete': 'wege/wege',
    'Hecken und Zäune': 'wege/grenzen',
    Gelände: 'wege/grenzen',
    'Am Bach': 'wege/wasser',
    'Garten und Ausstattung': 'dinge/deko',
    Verrücktes: 'dinge/spiel',
    'Aus dem eigenen Stamm': 'dinge/deko',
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
    tisch: 'sitzen',
    schlafen: 'stoffe',
    licht: 'licht',
    ofen: 'kueche',
    regal: 'geraet',
    pflanze: 'toepfe',
    deko: 'deko',
    geraet: 'geraet',
    feuer: 'kueche',
    wasser: 'deko',
    draussen: 'deko',
  };
  // single things that belong elsewhere than their kind (what is in a family stands where the family stands: gg/gg_familie.js)
  const EINZELN = {
    // the catalogue
    badezuber: 'bauten/sauna',
    hochbeet: 'wege/beete',
    fruehbeet: 'wege/beete',
    wasserlauf: 'wege/wasser',
    quellstein: 'wege/wasser',
    schwellenstufen: 'wege/wege',
    nistkasten: 'dinge/tiere', // natur-tierchen
    futterhaus: 'dinge/tiere',
    'fert-fraese': 'technik/fertigung',
    'fert-arm': 'technik/fertigung',
    'fert-armplatz': 'technik/fertigung', // V42
    'fert-tauchbad': 'technik/fertigung',
    'fert-raeucherkiste': 'technik/fertigung',
    'fert-aggregat': 'technik/strom',
    'fert-laser': 'technik/fertigung',
    'fert-kamera': 'technik/fertigung',
    'fert-fraestisch': 'technik/fertigung', // V42
    'fert-fraesplatz': 'technik/fertigung', // V50
    'fert-waesserhaube': 'technik/fertigung',
    'fert-raeucherschrank': 'technik/fertigung',
    'fert-oeltisch': 'technik/fertigung',
    'fert-rollwagen': 'technik/fertigung',
    'fert-hubtisch': 'technik/fertigung',
    'fert-zelt': 'technik/werkstatt',
    'ws-packtisch': 'technik/fertigung',
    // the loose things
    sonnenschirm: 'dinge/sitzen',
    vogeltraenke: 'dinge/tiere',
    katzenkorb: 'dinge/tiere',
    'sz-fernrohr': 'dinge/spiel',
    kindertisch: 'dinge/spiel',
    // (gg/gg_alltag_dinge.js; what is in a family stands where the family stands)
    'al-trampolin': 'dinge/spiel',
    'al-spielhaus': 'dinge/spiel',
    'al-kaninchenstall': 'dinge/tiere',
    'al-hundehuette': 'dinge/tiere',
    'al-waermepumpe': 'technik/waerme',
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
    if (s === 'kletter') return ertrag ? 'beeren' : 'straeucher'; // (v26-menue: grapes and kiwi berries stand with the berries)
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
    if (r === 'bestand') {
      const f = GGFAM.von(e);
      if (f) return stelle(f.platz);
      const n = gruppe('heute', e.gruppe) || GRUPPE.heute.gebaeude,
        i = Object.values(GRUPPE.heute).indexOf(n);
      return { fach: 'heute', gruppe: n, rang: i < 0 ? 90 : i };
    }
    if (r === 'pflanzen') {
      const f = GGFAM.von(e);
      return stelle(
        f ? f.platz : 'pflanzen/' + (e.art === 'gilde' ? 'gilden' : e.pflanze ? pflanze(e.pflanze) : 'blumen')
      );
    }
    // v26-menue: a card of a family stands where the family stands
    const f0 = GGFAM.von(e);
    if (f0) return stelle(f0.platz);
    const w =
      // (a loose thing may have the name of one of the catalogue: it stays among the things; the everyday things have names of their own)
      (id !== k && EINZELN[id]) ||
      (EINZELN[k] && (!e.ding || EINZELN[k].startsWith('dinge/') || k.startsWith('al-')) ? EINZELN[k] : '') ||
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
  // the cards of one shelf in their groups. L: cards with e.platz (platz(e)); ort: things for 'draussen', 'drinnen' or ''; o.wahl(family) → the variant taken
  // last; o.einzeln: every variant for itself (the search) → [{ name, karten: [e] }], the card of a family carries e.fam, e.arten, e.eigen, e.gewaehlt
  function ordne(L, ort, o = {}) {
    const E = L.filter(e => !GGFAM.alt(e) && !(ort === 'draussen' && e.ding && DOPPELT_DRAUSSEN.has(e.id))),
      nr = new Map(E.map((e, i) => [e, i])),
      reihe = e => (e.fam ? GGFAM.FAMILIEN.indexOf(e.fam) : 1000 + (e.ding && e.ding.neu ? 0 : 1000) + nr.get(e)),
      G = new Map(),
      K = o.einzeln ? E : GGFAM.karten(E, o);
    for (const e of K) {
      const p = e.platz;
      if (!G.has(p.gruppe)) G.set(p.gruppe, { name: p.gruppe, rang: p.rang, karten: [] });
      const g = G.get(p.gruppe);
      g.rang = Math.min(g.rang, p.rang);
      g.karten.push(e);
    }
    // a handful that would be a shelf of its own
    if (ort && !o.einzeln)
      for (const [von, zu] of Object.entries(ZU)) {
        const g = G.get(von),
          z = G.get(zu);
        if (g && z && g.karten.length < KLEIN) {
          z.karten.push(...g.karten);
          G.delete(von);
        }
      }
    // inside a group: the kinds in their order, new things, the rest as they came
    return [...G.values()]
      .sort((a, b) => a.rang - b.rang)
      .map(g => ({
        name: g.name,
        karten: o.einzeln ? g.karten : g.karten.slice().sort((a, b) => reihe(a) - reihe(b)),
      }));
  }
  // ---------------------------------------------------------------- the search ----------------------------------------------------------------
  // everyday words → words that stand on the cards (both sides without umlauts and endings: norm, stamm)
  const WORTE = [
    ['huette gartenhuette gartenhaus datsche haeuschen bungalow', 'laube blockbohlenhaus schuppen gartenhaus'],
    ['klo wc toilette abort plumpsklo', 'toilettenhaeuschen toilette trenntoilette'],
    [
      'pool swimmingpool schwimmbad schwimmbecken schwimmen baden planschen poolleiter',
      'aufstellpool planschbecken badezuber teich',
    ],
    ['whirlpool jacuzzi badefass', 'badezuber'],
    ['couch sofa', 'sofa tagesbett sessel'],
    ['stuhl sitz sitzgelegenheit sitzmoebel', 'stuhl sessel hocker bank'],
    ['lampe leuchte beleuchtung licht', 'licht lampe laterne leucht kerze'],
    ['abend gemuetlich romantisch stimmung', 'laterne kerze lichterkette feuer abend'],
    ['grillen bbq barbecue smoker', 'grill feuerstelle kesselfeuer'],
    ['lagerfeuer feuerplatz', 'feuer'],
    ['pfad weg gehweg gartenweg fussweg', 'weg pfad trittstein'],
    ['pflaster steinplatten gehwegplatten', 'naturstein trittstein'],
    // v65-dinge (one and many: „Betonstein“ and „Betonsteine“ have not the same stem)
    ['pflasterstein pflastersteine steinpflaster hofpflaster kopfsteinpflaster', 'pflaster naturstein'],
    ['betonstein betonsteine betonpflaster verbundstein verbundsteine verbundpflaster', 'pflaster'],
    ['harke laubrechen', 'rechen'],
    ['holzhaus holzhaeuschen', 'gartenhaus blockbohlenhaus gartenlaube baumhaus'],
    ['klinkerpflaster ziegelpflaster ziegelweg backstein', 'klinker'],
    ['auffahrt garagenzufahrt garageneinfahrt hofzufahrt', 'einfahrt carport'],
    ['federball badminton volleyball handball ballspiel', 'fussballtor tischtennisplatte basketballkorb rasenflaeche'],
    ['wetterstation barometer regenmesser hygrometer', 'thermometer'],
    ['laubsauger laubblaeser laubbesen laubharke', 'rechen laubhaufen besen'],
    ['buehne podium theater', 'freiluftkino holzterrasse holzdeck'],
    ['boot kahn ruderboot kanu', 'steg naturteich'],
    ['schirmstaender schirmfuss', 'sonnenschirm ampelschirm'],
    ['tafel malwand maltafel', 'tafel'],
    ['holzzaun', 'lattenzaun staketenzaun jaegerzaun koppelzaun weidenzaun'],
    ['werkzeugschrank werkzeughaus', 'geraeteschuppen'],
    ['rosenlaube weinlaube', 'rosenbogen pergola'],
    ['schotter kiesel', 'kies splitt'],
    ['terrasse', 'terrasse platz deck'],
    ['sitzecke essplatz', 'sitzplatz garnitur tafel'],
    ['dach unterstand ueberdachung regenschutz', 'vordach pavillon veranda holzlager pergola'],
    ['terrassendach terrassenueberdachung', 'vordach veranda pergola pavillon markise'],
    ['treibhaus', 'gewaechshaus orangerie'],
    ['wintergarten', 'wintergarten orangerie'],
    ['sichtschutz blickschutz windschutz sichtschutzzaun', 'sichtschutz hecke flechtzaun'],
    ['tor pforte tuer', 'tor'],
    ['bruecke steg', 'bruecke steg wackelbruecke'],
    ['strom solar photovoltaik pv akku', 'solar strom powerstation'],
    ['wasser brunnen pumpe', 'wasser brunnen pumpe tank tonne'],
    ['heizung heizen', 'ofen kessel waerme'],
    ['kind kinder spielen spielplatz', 'kinder spiel schaukel sand murmel tipi'],
    ['biene hummel', 'biene insekten'],
    ['vogel', 'vogel'],
    ['tier haustier', 'insekten vogel biene kaninchen hund huehner igel katze'],
    ['obst frucht obstbaum', 'apfel birne kirsche pflaume zwetsche mirabelle quitte pfirsich'],
    ['pflaume zwetschge', 'zwetsche mirabelle reneklode pflaume'],
    [
      'laubbaum hausbaum schattenbaum',
      'winterlinde feldahorn bergahorn stieleiche rotbuche hainbuche eberesche walnuss',
    ],
    ['nadelbaum tanne fichte', 'kiefer laerche eibe fichte'],
    ['blume', 'blume bluete stauden wiese'],
    ['liegewiese spielwiese', 'blumenrasen rasenhuegel rasenflaeche'],
    ['rose', 'rose'],
    ['gras', 'rasen wiese gras'],
    ['hochbeet beet blumenbeet gemuesebeet', 'beet'],
    ['kompost', 'kompost'],
    ['holz brennholz scheite', 'holz scheit'],
    ['werkzeug geraet', 'werkzeug spaten axt leiter schuppen'],
    ['musik radio', 'radio gitarre ukulele musik'],
    ['huepfburg', 'trampolin'],
    ['klettern klettergeruest kletterwand', 'kletterkuppel spielturm'],
    ['buddelkiste buddelkasten sandkiste', 'sandkasten sandspielzeug'],
    ['werkstatt werkeln basteln', 'werkbank hobelbank schuppen werkzeug'],
    ['berg huegel erdhaufen', 'huegel terrasse'],
    ['stein felsen', 'stein'],
    ['weihnachten advent', 'weihnacht lichterkette laterne kerze'],
    ['weihnachtsbaum christbaum tannenbaum', 'fichte'],
    ['pavillon', 'pavillon'],
    [
      'parkplatz auto stellplatz garage zufahrt hofeinfahrt hof',
      'carport einfahrt stellplatz gepflastert kiesplatz splittplatz natursteinplatz',
    ],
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
    ['tiny tinyhaus tinyhouse minihaus', 'schaeferwagen kubus blockbohlenhaus'],
    ['fasssauna saunafass', 'fass sauna'],
    ['wassermuehle muehlrad', 'wasserrad'],
    ['bachufer ufer', 'bach ufer wasser'],
    ['wegzeichen schild', 'wegweiser'],
    ['vogelhaus vogelhaeuschen meisenkasten brutkasten', 'nistkasten vogelfutterhaus'],
    ['igel', 'igelhaus laubhaufen'],
    ['eidechse blindschleiche', 'lesesteinhaufen trockenmauer'],
    // the third wave: 250 words a family with a small garden would type, each tried (viz3/test/unit/natur_ordnung.test.mjs holds them)
    ['muelleimer abfall abfalleimer', 'muelltonne'],
    ['fahrradhaus fahrradschuppen fahrradgarage fahrradunterstand', 'fahrradstaender geraeteschuppen vordach'],
    ['geraetehaus geraeteschrank', 'geraeteschuppen'],
    ['kaminholz kaminholzregal brennholzregal holzunterstand', 'holzlager holzhausen brennholz'],
    ['blockhaus blockhuette', 'blockbohlenhaus'],
    ['waescheleine waeschestaender', 'waeschespinne'],
    ['klingel tuerklingel postkasten hausnummer', 'briefkasten'],
    [
      'gabione gabionen palisade hangsicherung stuetzmauer boeschung',
      'trockenmauer hangterrasse weinbergmauer hangbeet',
    ],
    ['rasenkante beetkante beeteinfassung maehkante randstein', 'stahlkante einfassung'],
    ['wpc dielen podest', 'holzterrasse holzdeck'],
    ['podest dachterrasse', 'holzterrasse'],
    ['treppe', 'schwellen'],
    ['vorgarten hauseingang', 'briefkasten muelltonnenbox natursteinweg gartentor fahrradstaender staudenbeet'],
    ['rollstuhl rollator barrierefrei kinderwagen rampe', 'plattenterrasse natursteinweg splittweg'],
    ['bierbank biertisch bierzeltgarnitur festzeltgarnitur', 'picknicktisch tafel'],
    ['kuehlschrank theke bar outdoor', 'aussenkueche kuechenmodul'],
    ['pizzaofen steinofen backofen', 'lehmofen'],
    ['gartenkamin aussenkamin', 'feuerstelle feuerschale grillplatz lehmofen'],
    ['heizstrahler heizpilz terrassenheizung', 'feuerschale feuerkorb schwedenfeuer'],
    ['schwimmteich badeteich', 'naturteich teich'],
    ['fisch goldfisch koi frosch frosche molch libelle', 'teich'],
    ['springbrunnen fontaene wasserspiel wasserfall', 'quellstein plaetscherstufe staustufe gartenbrunnen'],
    ['zisterne regenwasser regenwassertank', 'tank regenspeicher regentonne'],
    ['wassertonne regenfass', 'regentonne'],
    ['wasserhahn aussenwasserhahn wasseranschluss', 'zapfstelle'],
    ['bewaesserung giessen tropfschlauch sprinkler sprenger', 'tropfrohr mikrosprueher rasensprenger giessuhr'],
    ['schlauchwagen schlauchtrommel', 'gartenschlauch'],
    ['solaranlage solarpanel balkonkraftwerk solarzelle', 'solarmodule faltmodul powerstation'],
    ['wallbox ladestation elektroauto stromanschluss', 'steckdose'],
    ['generator notstrom', 'stromerzeuger powerstation'],
    [
      'solarleuchte solarlampe gartenbeleuchtung aussenbeleuchtung wegbeleuchtung',
      'gartenlicht wegleuchte leuchtkugel',
    ],
    ['bewegungsmelder aussenleuchte aussenlampe', 'wandleuchte wandlaterne gartenlicht'],
    ['naschhecke naschgarten beerenstrauch', 'wildobst johannisbeere himbeere stachelbeere'],
    ['totholzhecke reisighaufen', 'benjeshecke totholz'],
    ['thuja kirschlorbeer lebensbaum heckenpflanze', 'schnitthecke'],
    ['buchsbaum buchs', 'buchs wolkenhecke'],
    ['rhododendron azalee flieder forsythie zierstrauch', 'bluetenhecke'],
    [
      'kletterpflanze rankpflanze ranke rankhilfe spalier fassadengruen fassadenbegruenung wandbegruenung',
      'rankgitter rosenbogen rankbogen kletterrosen weinrebe kiwibeere',
    ],
    ['hopfen blauregen glyzinie waldrebe', 'rankgitter rankbogen'],
    ['magnolie zierkirsche zierbaum bluetenbaum', 'felsenbirne kornelkirsche vogelkirsche'],
    ['bodendecker', 'funkie walderdbeere blumenrasen lungenkraut'],
    ['bienenkasten bienenkorb imker honig', 'bienenstock'],
    ['zwinger hundezwinger', 'hundehuette maschendrahtzaun stabmattenzaun'],
    ['auslauf freilauf freigehege', 'huehnerstall kaninchenstall maschendrahtzaun'],
    ['buehne', 'holzdeck holzterrasse'],
    // (what somebody types whose house is new)
    ['kiesstreifen traufstreifen spritzschutz', 'kiesflaeche kiesweg'],
    ['erdaushub aushub mutterboden', 'rasenhuegel'],
    ['dachrinne regenrinne', 'regenspeicher regentonne'],
    ['sickermulde rigole versickerung versickern', 'regenmulde'],
    ['fledermaus fledermauskasten', 'nistkasten'],
    ['folientunnel tomatenhaus tomatendach', 'gewaechshaus fruehbeet tomaten'],
    ['anzucht aussaat saatgut', 'keimlinge fruehbeet saatgut pflanztisch'],
    ['statue skulptur figur gartenfigur', 'gartenzwerg'],
    ['deko dekoration', 'gartenzwerg windspiel windlicht laterne'],
    ['bollerwagen handwagen', 'schubkarre'],
    ['schatten sonnenschutz', 'sonnensegel markise sonnenschirm pergola'],
    // (a card says „kindersicher“, never „ungiftig“: whoever looks for „giftig“ would find it inside that word – gplan/gp_gift.js)
    ['ungiftig giftfrei unbedenklich kinderfreundlich', 'kindersicher'],
    ['karotte mohrruebe', 'moehre'],
    ['ruebe', 'moehre pastinake'],
    ['porree', 'lauch'],
    ['traube weintraube', 'tafeltraube weinrebe'],
    ['chili peperoni', 'paprika'],
    ['melisse zitronenmelisse', 'pfefferminze'],
    ['majoran', 'oregano'],
    ['brokkoli blumenkohl weisskohl rotkohl rosenkohl wirsing', 'gruenkohl kohlrabi'],
    ['rucola feldsalat kopfsalat eisbergsalat', 'pfluecksalat'],
    ['melone wassermelone', 'kuerbis gurke'],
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
  const KURZ = { wege: 'weg', tore: 'tor', rader: 'rad', hofe: 'hof', buchs: 'buchs' };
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
  // … and those of somebody who reads the page in English, where the thing on the card is called something else („letterbox“, „rain barrel“)
  const ENGLISCH = new Map();
  for (const z of `letterbox mailbox postbox: briefkasten|dustbin rubbish trash garbage: mulltonne mull|can: tonne kanne dose|sandbox: sandkasten
frame: gerust kuppel turm|kid child children playground: kinder spiel|doghouse: hundehutte|hen hens: huhn|house: haus stall kasten|feeder: futter|birdhouse: vogelhaus nistkasten
clothesline laundry: wasche|scarecrow: vogelscheuche|sundial: sonnenuhr|chess: schach|car: auto|mud: matsch|flag flagpole: fahne|blackboard chalkboard: kreidetafel|brick bricks: klinker|shed: schuppen fahrradstander unterstand|parking: stellplatz|space: platz|driveway: einfahrt|paving slab pavers: pflaster naturstein klinker|chippings: splitt|turf sod: rasen|patch: beet
railing banister handrail: gelander handlauf|stairs stairway: treppe stufe|rain: regen|poisonous toxic: giftig|barrel: tonne fass|cistern: tonne tank|faucet spigot: wasserhahn zapfstelle|fountain: brunnen quellstein
cascade: wasserfall|creek: bach|jetty pier: steg|arbour arbor bower: laube rosenbogen pergola pavillon|umbrella: schirm|sunbed: liege|obelisk: rankgitter|privacy windbreak: sichtschutz hecke
screen: sichtschutz wand|polytunnel: gewachshaus|climbing climber: kletter rankgitter|plant: pflanze|ornamental: zier gras|groundcover: bodendecker|evergreen: immergrun|bush: strauch
pot flowerpot: topf kubel|flower: blume|log: holz|store storage: lager regal|teepee tepee: tipi|veg veggies: gemuse|berries: beere|power electricity: strom|wildlife: igel insekt nistkasten`.split(
    /[|\n]/
  )) {
    const [von, zu] = z.split(': ').map(q => q.split(' ').map(stamm));
    for (const w of von) ENGLISCH.set(w, zu);
  }
  const englisch = w => (globalThis.SPRACHE && globalThis.SPRACHE.an && ENGLISCH.get(w)) || null;
  // everything in a garden can have „Garten“ in front: „Gartenstuhl“ is any chair, what bears the whole word comes first
  const auch = (w, v) => {
    const en = englisch(w);
    if (en) return [...en, ...(AUCH.get(w) || [])];
    if (AUCH.has(w) || !/^garten.{3,}/.test(v || '')) return AUCH.get(w) || [];
    const q = stamm(v.slice(6));
    return [q, ...(AUCH.get(q) || [])];
  };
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
      const w = n.split(/[^a-z0-9]+/).filter(Boolean),
        mit = w.findIndex(q => NEBEN.test(q)),
        bei = w.findIndex(q => BEIWERK.test(q)); // (r: the same as it is written, with what it is made of: „Einfahrt aus Betonpflaster“)
      // (k: what it is, „Kappsäge“ of „Kappsäge mit Rollentisch“)
      I = { n, s, t, w, k: (mit > 0 ? w.slice(0, mit) : w).map(stamm), r: bei > 0 ? w.slice(0, bei) : w };
      if (KARTEI.size > 4000) KARTEI.clear();
      KARTEI.set(k, I);
    }
    return I;
  }
  // where a word is met: 0 the name begins with it, 1 a word of the name does, 2 inside the name, 3 among its keywords, 5 in its sentence, 9 nowhere
  // (v27-menue: a tool is meant by a word that begins or ends one of its own – „Eiche“ is not „Vergleichen“, „Baum setzen“ not „Hinsetzen“)
  const trifftWerk = (I, w) => {
    if (I.n.startsWith(w)) return 0;
    if (I.w.some(q => q.startsWith(w))) return 1;
    if (I.w.some(q => q.endsWith(w)) || (w.length > 4 && I.n.includes(w))) return 2;
    if (I.s.split(/[^a-z0-9]+/).some(q => q.startsWith(w)) || (w.length > 4 && I.s.includes(w))) return 3;
    return w.length > 4 && I.t.includes(w) ? 5 : 9;
  };
  // (v: the word to look for inside another, when its stem alone is no word – „Eiche“, not „eich“, which is in every „Teich“)
  const trifft = (I, w, v = w) => {
    // (a short word only at the beginning or the end of another: „Weg“ in „Kiesweg“, not in „bewegt“)
    // (v27-menue: inside a word only behind a syllable – „Eiche“ in „Stieleiche“, not in „Teich“; „Eibe“ not in „Schreibtisch“)
    const in_ = (h, q) =>
      h.includes(q) &&
      (q.length < 4
        ? new RegExp(`(^|[^a-z0-9])${q}|${q}($|[^a-z0-9])`).test(h)
        : new RegExp(`(^|[^a-z0-9])([a-z0-9]*[aeiouy][a-z0-9]*)?${q}`).test(h));
    if (I.n.startsWith(w)) return 0;
    if (I.w.some(q => q.startsWith(w))) return 1;
    if (in_(I.n, v)) return 2;
    if (in_(I.s, v)) return 3;
    if (in_(I.t, v)) return 5;
    return 9;
  };
  // what an everyday word means, and what only looks like it: „Porree“ is „Lauch“, no „Gartenschlauch“; a „Hütte“ a „Laube“, no „Laubhaufen“
  const KEIN = { lauch: /schlauch/, laub: /\blaub(?!e)/, haus: /\bholzhausen/, rech: /drechs|sprech/ }, // (… a „Holzhausen“ is a round pile of logs, a „Lautsprecher“ no rake)
    // (and what only begins like the word that was typed)
    FREMD = { leiter: /^leitung/ };
  function suche(W, L, werk, ganz_, wie) {
    const T = [],
      trifft_ = werk ? trifftWerk : trifft,
      innen = W.map((w, i) => {
        const v = wie && wie[i];
        if (werk || !v || v === w || w.length > 4 || L.some(e => kartei(e).w.includes(w))) return w;
        return v.startsWith(w + 'e') ? w + 'e' : v;
      });
    L.forEach((e, i) => {
      // (v27-menue: a card can say what one asks for in so many words when it is meant – „Baum setzen“, „Bestand“, „Nachbar“)
      if (ganz_ && e.frage && e.frage.some(f => ganz_.startsWith(f) || (ganz_.length > 5 && f.startsWith(ganz_))))
        return void T.push({ i, p: -1 });
      const I = kartei(e);
      let p = 0;
      for (const [j, w] of W.entries()) {
        // („Klo“, „WC“: a short everyday word that stands on no card is met as a whole word only, not in „Klotz“)
        const ganz = w.length < 4 && (!!englisch(w) || (AUCH.has(w) && !AUCH.get(w).includes(w)));
        const fremd = wie && FREMD[wie[j]];
        let b = ganz ? (I.w.includes(w) ? 1 : 9) : fremd && fremd.test(I.n) ? 9 : trifft_(I, w, innen[j]);
        if (b >= 5)
          for (const z of auch(w, wie && wie[j])) {
            const t = KEIN[z] && KEIN[z].test(I.n + ' ' + I.s) ? 9 : trifft_(I, z);
            if (t < 5) b = Math.min(b, 4 + t / 10);
          }
        if (b === 9) return;
        p = Math.max(p, b);
      }
      T.push({ i, p });
    });
    return T;
  }
  // A word made of two that stands on no card: of a plant the first half says which one („Kirschbaum“, „Himbeerstrauch“), of everything else
  // the last what it is („Sonnenliege“, „Metallzaun“, „Hoftor“). w: as typed, without its stem taken → that half, or ''; HALB.vorn: the half before it, HALB.fest: the
  // last half is a word of its own here (a „Zaun“), not only the end of others („Station“)
  const HALB = { vorn: '', fest: true };
  const PFLANZE = /^(.{3,}?)(baume?|strauch(er)?|busche?|stocke?|staude|pflanze)[ns]?$/;
  const NEBEN = /^(mit|aus|fur|im|in|am|an|um|unter|unterm|auf|uber|vol+|voller|zum|und|zwei|drei)$/,
    BEIWERK = /^(mit|fur|am|an|um|unter|unterm|auf|uber|zum|im|in)$/;
  function haelfte(w, L) {
    HALB.vorn = '';
    HALB.fest = true;
    const gibt = q => suche([stamm(q)], L, false, '', [q]).length > 0,
      p = PFLANZE.exec(w);
    if (p) return gibt(p[1]) ? p[1] : '';
    const K = new Set(
        L.flatMap(e =>
          kartei(e)
            .w.filter(k => !NEBEN.test(k))
            .map(stamm)
        )
      ),
      eigen = q => AUCH.has(stamm(q)) || K.has(stamm(q)),
      // (or the end of two words at least that differ before it)
      ende = q => new Set([...K].filter(k => k.endsWith(q)).map(k => k.slice(-q.length - 1))).size > 1;
    for (let i = 3; i <= w.length - 3; i++) {
      let q = w.slice(i);
      // (three letters are a word of their own in „Hoftor“ and „Gartenweg“, not in „Traktor“)
      if (q.length === 3 && (!AUCH.has(q) || /[aiko]tor$/.test(w))) continue;
      if (!/[aeiouy]/.test(w.slice(0, i)) || !/[aeiouy]/.test(q) || !(eigen(q) || ende(stamm(q)))) continue;
      // („Buche-n-hecke“: the joint belongs to neither)
      const ohne = q.replace(/^(e?[nrs])(?=[a-z]{4})/, '');
      if (!eigen(q) && eigen(ohne)) q = ohne;
      if (!gibt(q)) continue;
      HALB.vorn = w.slice(0, w.length - q.length).replace(/^(.{4,}?[^aeiouy])(e?[ns])$/, (m, a, b) => (K.has(stamm(m)) ? m : b === 's' || b === 'n' ? a : m)); // prettier-ignore
      HALB.fest = eigen(q);
      return q;
    }
    return '';
  }
  // v65-dinge: a word made of two that stands on no card – which cards its last half brings (T) are really meant. „Federball“ is no „Schneeball“ and no „Strohballen“,
  // „Laubsauger“ no „Schleifbank mit Sauger“: only what is such a thing by its own name counts, and a plant only where the half is a plant's name. Then the first half
  // is asked: what has both comes first („Bodenleuchte“: the spot in the ground); where the last half says too little – a „Haus“, a „Station“ are dozens of things –,
  // the thing named after the first half is meant („Hühnerhaus“: the henhouse) and the rest stays away. Not so where the first half only says what it is made of,
  // how large it is or where it stands (WIE: „Holzzaun“, „Parkbank“).
  const VIELE = 12,
    WIE =
      /^(holz|stein|natur|metall|eisen|stahl|alu|beton|glas|plastik|kunststoff|ton|leder|stoff|weide|bambus|garten|terras|balkon|haus|hof|dach|wand|boden|park|kinder|mini|klein|gros|riesen|zwerg|doppel|einzel|rund|eck|klapp|roll|steh|hang|solar|led|elektro|gas|luxus|sommer|winter|herbst|sonne|regen|schatten|draussen|aussen|innen)/;
  function beide(T, h, vorn, fest, L, ist) {
    const G = L.filter(e => e.art === 'pflanze').flatMap(e => kartei(e).w.map(stamm)),
      pflanzlich =
        G.includes(h) || new Set(G.filter(k => k.endsWith(h)).map(k => k.slice(0, -h.length).slice(-4))).size > 1,
      name = T.filter(t => (pflanzlich || L[t.i].art !== 'pflanze') && ist(kartei(L[t.i]))),
      // (an everyday word brings what it means under other names: „Kinderhaus“, „Hasenstall“)
      sinn = T.filter(t => t.p >= 3 && (pflanzlich || L[t.i].art !== 'pflanze')),
      B = name.length ? [...new Set([...name, ...sinn])] : sinn,
      a = stamm(vorn),
      A = a.length < 4 ? [] : suche([a], L, false, '', [vorn]).filter(t => t.p <= 3),
      inA = new Set(A.map(t => t.i)),
      mit = B.filter(t => inA.has(t.i));
    const nach = WIE.test(vorn) ? [] : A.filter(t => t.p <= 1);
    if (!mit.length && nach.length && nach.length <= VIELE && (B.length > VIELE || !fest))
      return nach.map(t => ({ i: t.i, p: 3 }));
    const N = new Set(name),
      // (a flood of other names behind the few that are meant helps nobody)
      R = B.length > VIELE && (mit.length || name.length) ? B.filter(t => inA.has(t.i) || N.has(t)) : B;
    return R.map(t => ({ i: t.i, p: inA.has(t.i) ? 3 : N.has(t) ? 4 : 5 }));
  }
  // q as typed, L cards or tools { name, zeile, text, gruppe, such } → { treffer: [index …] best first, statt: '' or the word that was meant }
  // (o.werk: L are tools; genau: a card was asked for in its own words)
  // („nicht giftig“, „non-toxic“ ask for the opposite of the word in them)
  const HARMLOS =
    /\b(?:nicht|keine?|non|not|un)[ -]?(?:giftige?[nrs]?|toxic|poisonous)\b|\b(?:child|kid)s?[ -]?(?:safe|proof)\b/gi;
  function finde(q, L, o = {}) {
    q = String(q || '').replace(HARMLOS, 'kindersicher');
    const wie = norm(q)
        .split(/[^a-z0-9]+/)
        .filter(Boolean),
      W = wie.map(stamm);
    if (!W.length) return { treffer: [], statt: '' };
    let T = suche(W, L, o.werk, norm(q).trim().replace(/\s+/g, ' '), wie),
      statt = '';
    // („garden path“, „garden shed“: everything here is in a garden – where no card is called so, the other word counts)
    if (globalThis.SPRACHE && globalThis.SPRACHE.an && wie.includes('garden') && !T.some(t => t.p < 3)) {
      const rest = wie.filter(w => w !== 'garden'),
        T2 = rest.length ? suche(rest.map(stamm), L, o.werk, '', rest) : [];
      if (T2.length) T = T2;
    }
    // („Apfelbaum“ stands on no apple, only in the sentence of the chives beneath it: the plant that is named counts, the sentence comes after it)
    if (!o.werk && (!T.length || (wie.some(w => PFLANZE.test(w)) && !T.some(t => t.p < 5)))) {
      const satz = T,
        da = w => suche([w], L).some(t => t.p < 5 || !satz.length);
      let vorn = '',
        fest = true;
      const V = W.map((w, i) => {
        if (w.length < 6 || da(w)) return wie[i];
        const q = haelfte(wie[i], L);
        if (q && W.length === 1) [vorn, fest] = [HALB.vorn, HALB.fest];
        return q || wie[i];
      });
      // (none of them bears the word that was typed: they count like the everyday words, what is such a thing by its name before the rest)
      if (V.some((v, i) => v !== wie[i])) {
        const H = V.map(stamm),
          ist = I =>
            H.every(h => I.k.some(k => k === h || k.endsWith(h)) || I.r.some(k => k.startsWith(h) || k.endsWith(h)));
        T = suche(H, L, false, '', V);
        if (T.some(t => t.p < 5)) T = T.filter(t => t.p < 5);
        T = vorn ? beide(T, H[0], vorn, fest, L, ist) : T.map(t => ({ i: t.i, p: ist(kartei(L[t.i])) ? 4 : 5 }));
        T.push(...satz.filter(t => !T.some(q => q.i === t.i)).map(t => ({ i: t.i, p: T.length ? 6 : t.p })));
      }
    }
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
        if (w.length < 4 || suche([w], L, o.werk).length) return w;
        const max = w.length > 7 ? 2 : 1;
        let best = '',
          d0 = max + 1;
        for (const v of V) {
          // (v65-dinge: of four letters a wrong one makes another word – „Boot“ is not „Brot“ –; one missing, one too many, two swapped are slips)
          if (w.length === 4 && v.length === 4 && [...w].sort().join() !== [...v].sort().join()) continue;
          const d = abstand(w, v, Math.min(max, d0));
          if (d < d0) {
            d0 = d;
            best = v;
          }
        }
        return best || w;
      });
      T = suche(W2, L, o.werk);
      if (T.length) statt = W2.map(w => gross.get(w) || w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    // enough that is really meant: what only says the word somewhere in its sentence stays away
    const gut = T.filter(t => t.p < 5);
    if (gut.length >= 8) T = gut;
    // (asked for in so many words: beside it only what has the word in its name)
    if (T.some(t => t.p < 0)) T = T.filter(t => t.p < 3);
    return {
      treffer: T.sort((a, b) => Math.floor(a.p) - Math.floor(b.p) || a.i - b.i).map(t => t.i),
      statt,
      ...(T.length && { guete: Math.min(...T.map(t => Math.floor(t.p))) }), // (how well the best one is met, as in trifft)
      ...(T.some(t => t.p < 0) && { genau: true }),
    };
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
    // v27-fenster (lead, 23.12.2026): the walk through one day and the garden over ten years are one thing, and „Waldgarten“ got the place – ten stay ten
    zeitraffer: {
      s: 'ansehen',
      r: 20,
      name: 'Zeitraffer',
      satz: 'Ein Tag in einer Minute, zehn Jahre in einer',
      such: 'film zeit schnell',
      teile: ['rundgang', 'jahre'],
      haupt: 'jahre',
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
    // v27-fenster (Falko, 23.12.2026: „aus Waldgartenperspektive … wie die Pflanzen untereinander interagieren, ein Ökosystem bilden können“)
    waldgarten: {
      s: 'pruefen',
      r: 30,
      name: 'Waldgarten',
      satz: 'Wer wem hilft, was man davon isst, wer hier lebt',
      such: 'natur kreislauf',
      teile: ['miteinander', 'essen', 'tiere', 'aufbau'],
      bild: '<circle cx="6.2" cy="5.2" r="3.4"/><path d="M6.2 5.6v8M1.8 13.6h12.4"/><path d="M11.4 13.6V11M11.4 11.2c-1.9 0-2.7-1-2.7-2.7 1.8 0 2.7 1 2.7 2.7zM11.4 10.6c1.6 0 2.4-.9 2.4-2.4-1.6 0-2.4.9-2.4 2.4z"/>',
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
    // v25-fertigung; V52 (Falko, 27.12.2026: „Dann habe ich aber auch nochmal bei Werkzeuge, wo diese ganzen anderen Modi stehen … das ist ziemlich durcheinander“): one door to the
    // workshop, at the top beside „Garten“. The search still finds it by all its words, the window „Werkzeuge“ does not say it a second time (still)
    fertigung: {
      s: 'machen',
      r: 40,
      still: true,
      name: 'Werkstatt',
      satz: 'Von oben einrichten und zusehen',
      such: 'fraese cnc fertigung brett automatisch maschine schneidebrett stirnholz eiche einrichten halle hallenplan stirnholzbretter produktion kosten',
      bild: '<path d="M2.4 13.4h11.2M3.6 13.4V4.2h8.8v9.2"/><path d="M6.6 4.2v3h2.8v-3M8 7.2v2.3"/><path d="M5.4 11.2h5.2v2.2H5.4z"/>',
    },
    // (V69b: a picture comes in by the key beside the library's search, grund/ideen/ideen.js – nine names in the window stay nine, the search knows it)
    ideen: {
      s: 'ansehen',
      r: 35,
      still: true,
      name: 'Idee aus einem Bild',
      satz: 'Aus einem Foto wird eine Ecke oder ein Ding',
      such: 'ideen bild foto screenshot pinterest instagram pinnwand merkzettel vorbild inspiration hochladen',
      bild: '<rect x="2.2" y="3.2" width="11.6" height="9.6" rx="1.4"/><path d="M2.6 11l3.2-3.4 2.4 2.2 2.6-3 2.8 3.2"/><circle cx="5.4" cy="5.9" r=".9"/>',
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
      such: 'satellit karte foto richtigstellen grenze zaun zaeune verschieben grundstueck',
    },
    // v25-erleben: the finished garden shows itself (gg/gg_rundgang.js) – a film that has the page to itself
    rundgang: {
      g: 'zeitraffer',
      name: 'Ein Tag',
      satz: 'Rundgang: ein ganzer Tag in einer Minute',
      such: 'rundgang film tour zeigen vorfuehren ansehen durchgehen kamera',
      ohne: true,
    },
    jahre: {
      g: 'zeitraffer',
      name: 'Jahre',
      satz: 'Zusehen, wie alles wächst',
      such: 'wachsen zukunft alter jahr',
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
    // v27-fenster: one window (gg/gg_waldgarten.js), four pages
    miteinander: {
      g: 'waldgarten',
      name: 'Miteinander',
      satz: 'Wer wem hilft und wer wen stört',
      such: 'permakultur oekosystem gilde nachbarn beziehungen naehrstoffe stickstoff konkurrenz mischkultur duenger',
    },
    essen: {
      g: 'waldgarten',
      name: 'Essen',
      satz: 'Was man das Jahr über davon isst',
      such: 'essbar ernaehren selbstversorgung satt kalorien eiweiss vitamine vorrat teller nahrung',
    },
    tiere: {
      g: 'waldgarten',
      name: 'Tiere',
      satz: 'Wer hier wohnt und wem etwas fehlt',
      such: 'insekten bienen hummeln voegel igel totholz nuetzlinge lebensraum artenvielfalt',
    },
    aufbau: {
      g: 'waldgarten',
      name: 'Aufbau',
      satz: 'Die Stockwerke von der Krone bis zur Wurzel',
      such: 'schichten stockwerke kronen straeucher bodendecker luecken',
    },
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
    // (a tool nobody has given a place: nothing is known of a window of its own, so while it is on it stands under the picture)
    return { id, s: 'machen', r: 90, name: name || id, satz: '', such: '', bild: '', zeig: true };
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
  // (name: what it is called where its tool has another name)
  const kopf = (id, zu, dazu = '', name = '') =>
    `<header class="gg-kopf">${name ? `<b>${name}</b>` : reiter(id)}<span class="gg-kopf-d">${dazu}</span><button type="button" class="gg-sq sm gg-kopf-x" ${zu} title="Schließen (Esc)" aria-label="Schließen">${KREUZ}</button></header>`;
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
    'Betten und Stoffe': 'kissen-decke',
    'Wege und Plätze': 'weg-frei:kies',
    'Beete und Wiesen': 'beet-frei:stauden',
    'Teich und Bach': 'teich-frei:natur',
    'Zaun, Hecke, Mauer': 'zaun-frei:kastanie',
    'Sitzen und Tische': 'gartengarnitur',
    'Feuer und Küche': 'feuerstelle',
    'Haus und Werkzeug': 'spaten',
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
    gruppe,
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
    // (V52: a tool that has its place at the top – the workshop – is not said a second time in the window and in the search)
    still: id => !!(WERKZEUG[id] || {}).still,
  };
})();
if (typeof window !== 'undefined') window.GGORD = GGORD;
