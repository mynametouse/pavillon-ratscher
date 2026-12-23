// ===================== v26-menue: one card per kind of thing (GGFAM, pure – imports nothing) =====================
// Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen.“ What a person calls by the same word is one card – a bench, a fence, a string of
// lights –, and what it can be like are its variants („Ausführungen“): shown in place on the card, and in the properties of a thing that stands already.
//   L        the families: id, name, place on the shelves (GGORD.GRUPPE), one sentence, the cards in a good order (the first is the one taken at first)
//   ALT      kinds of the first time that came in straight pieces: on no shelf and in no search any more – a plan that holds one loads and changes as ever –,
//            and the card that has taken their place
//   key(e)   how a card { art, id } is written here: its id; a plant with p/ before it, and one loose thing that shares its id with a building with d/
//   A card belongs to one family at most; a card without one stands on its shelf as before.
export const GGFAM = (() => {
  const L = [
    // ---------------------------------------------------------------- ways, beds, water, borders ----------------------------------------------------------------
    [
      'weg',
      'Weg',
      'wege/wege',
      'Mit der Maus gezogen, in jedem Bogen',
      'weg-frei:kies weg-frei:kies-stein weg-frei:splitt weg-frei:mulch weg-frei:platten weg-frei:tritt weg-frei:bohlen weg-frei:gras weg-frei:hirnholz weg-frei:holzpflaster',
    ],
    [
      'platz',
      'Terrasse und Platz',
      'wege/wege',
      'Fester Boden zum Sitzen, rund oder eckig',
      'platz-frei:platten platz-frei:kies platz-frei:splitt platz-frei:holz holzdeck hirnplatz',
    ],
    ['rasen', 'Rasen', 'wege/beete', 'Kurz gemäht, zum Spielen und Liegen', 'rasen-frei:kraeuter rasen-frei:stahl'],
    [
      'wiese',
      'Wiese',
      'wege/beete',
      'Blüht und summt, zweimal im Jahr gemäht',
      'wiese-frei:bunt wiese-frei:margerite wiese-frei:mohn wiese-frei:hoch',
    ],
    [
      'beet',
      'Beet',
      'wege/beete',
      'Umriss ziehen, bepflanzt ist es schon',
      'beet-frei:stauden beet-frei:rosen beet-frei:bauern beet-frei:falter beet-frei:praerie beet-frei:graeser beet-frei:weiss beet-frei:schatten beet-frei:kraeuter beet-frei:steingarten beet-frei:gemuese',
    ],
    ['kompost', 'Kompost', 'wege/beete', 'Aus Schnittgut wird Erde', 'kompost pf-trommel'],
    [
      'teich',
      'Teich',
      'wege/wasser',
      'Wasser für Libellen, Frösche und Vögel',
      'teich-frei:natur teich-frei:kies teich-frei:wild zinkwannenteich',
    ],
    ['staustufe', 'Staustufe', 'wege/wasser', 'Hier plätschert der Bach', 'staustufe ufer-stufe'],
    ['uebergang', 'Bachübergang', 'wege/wasser', 'Trocken auf die andere Seite', 'ufer-bruecke ufer-tritte holzsteg'],
    [
      'ufer',
      'Bachufer',
      'wege/wasser',
      'Bepflanzt und in Stufen, dicht am Wasser',
      'ufer-kraeuter ufer-steingarten ufer-wild ufer-wurzel',
    ],
    [
      'hecke',
      'Hecke',
      'wege/grenzen',
      'Grün statt Zaun, in jeder Höhe',
      'hecke-frei:schnitt hecke-frei:wild hecke-frei:wolke hecke-frei:buchs hecke-frei:lavendel hecke-frei:benjes',
    ],
    [
      'zaun',
      'Zaun',
      'wege/grenzen',
      'Mit der Maus gezogen, folgt jeder Biegung',
      'zaun-frei:kastanie zaun-frei:zaun zaun-frei:lattenzaun zaun-frei:jaegerzaun zaun-frei:weidenzaun zaun-frei:haselzaun zaun-frei:koppelzaun zaun-frei:spaltzaun zaun-frei:astzaun zaun-frei:rosen zaun-frei:sichtschutz zaun-frei:maschendraht stabmatte',
    ],
    ['tor', 'Tor', 'wege/grenzen', 'Für Leute, Schubkarre oder Auto', 'gartentor einfahrtstor'],
    [
      'mauer',
      'Mauer',
      'wege/grenzen',
      'Naturstein ohne Mörtel, warm und trocken',
      'mauer-frei:trocken mauer-frei:sitz mauer-frei:kalk mauer-frei:hang mauer-frei:friesen mauer-frei:efeu',
    ],
    [
      'huegel',
      'Hügel',
      'wege/grenzen',
      'Der Boden selbst wird weich',
      'huegel-frei:rasen huegel-frei:wiese huegel-frei:beet',
    ],
    // ---------------------------------------------------------------- buildings ----------------------------------------------------------------
    ['laube', 'Gartenlaube', 'bauten/haeuser', 'Klein, aus Holz, mit einer Tür zum Garten', 'laube laube-veranda'],
    ['sauna', 'Sauna', 'bauten/sauna', 'Warm werden, dann in den Bach', 'sauna sauna-veranda fass-sauna'],
    ['dusche', 'Dusche', 'bauten/sauna', 'Duschen unter freiem Himmel', 'dusche vs-dusche'],
    // ---------------------------------------------------------------- to sit, to lie, to eat at ----------------------------------------------------------------
    [
      'bank',
      'Bank',
      'dinge/sitzen',
      'Zum Sitzen, für zwei oder mehr',
      'gartenbank sz-gartenbank bank steinbank stammbank halbstammbank baumbank truhenbank',
    ],
    ['stuhl', 'Stuhl', 'dinge/sitzen', 'Einer mehr am Tisch', 'holzstuhl gartenstuhl bauernstuhl schaukelstuhl'],
    ['sessel', 'Sessel', 'dinge/sitzen', 'Breit und bequem', 'lehnsessel sessel fellsessel'],
    ['sofa', 'Sofa', 'dinge/sitzen', 'Für zwei und eine Decke', 'sofa-klein strohsofa'],
    [
      'hocker',
      'Hocker',
      'dinge/sitzen',
      'Schnell dazugestellt',
      'hocker klapphocker schemel dreibein fussbank sitzkloetze drechselhocker skulptursitz',
    ],
    ['haengematte', 'Hängematte', 'dinge/sitzen', 'Liegen und schaukeln', 'haengematte haengesessel haengetuch'],
    ['liege', 'Liege', 'dinge/sitzen', 'Lang ausgestreckt in der Sonne', 'sonnenliege liegestuhl'],
    ['saunabank', 'Saunabank', 'dinge/sitzen', 'Zwei Stufen, oben ist es am wärmsten', 'saunabank saunabank-kurz'],
    [
      'essplatz',
      'Tisch mit Stühlen',
      'dinge/sitzen',
      'Alles zum Essen draußen, mit einem Klick',
      'gartengarnitur sitzplatz picknicktisch tafel',
    ],
    [
      'esstisch',
      'Esstisch',
      'dinge/sitzen',
      'Für Teller, Karten und Pläne',
      'tisch-holz tisch-rund stirntisch baumtisch bocktisch',
    ],
    [
      'beistelltisch',
      'Beistelltisch',
      'dinge/sitzen',
      'Für Glas, Buch und Lampe',
      'beistelltisch baumscheibe sz-klotz tisch-niedrig nachttisch blumenhocker saunahocker',
    ],
    [
      'arbeitstisch',
      'Arbeitstisch',
      'dinge/sitzen',
      'Zum Pflanzen, Schreiben, Basteln',
      'pflanztisch schreibtisch wandklapptisch',
    ],
    // ---------------------------------------------------------------- light ----------------------------------------------------------------
    [
      'lichterkette',
      'Lichterkette',
      'dinge/licht',
      'Von Punkt zu Punkt, von Baum zu Haus',
      'lichterkette-frei:birnen lichterkette-frei:punkte lichterkette-frei:lampions lichterkette-frei:laternen lichterkette-frei:baum lichterkette-frei:laub lichterkette-pfosten lichterkette',
    ],
    [
      'laterne',
      'Laterne',
      'dinge/licht',
      'Warmes Licht zum Hinstellen oder Hängen',
      'laterne sturmlaterne laternen-gruppe laterne-haken wandlaterne petroleumlampe sz-rotlicht',
    ],
    [
      'wegelicht',
      'Wegeleuchte',
      'dinge/licht',
      'Wenig Licht, dort wo man geht',
      'wegleuchten leuchtkugeln leuchtgraeser bodenstrahler fackeln lichterbogen stammlampe',
    ],
    [
      'kerzen',
      'Kerzen',
      'dinge/licht',
      'Flackern leise auf dem Tisch',
      'glaeser-licht kerze windlichter kerzenkranz lichterglas wasserschale',
    ],
    [
      'lampe',
      'Lampe',
      'dinge/licht',
      'Für drinnen: an der Decke, am Tisch, an der Wand',
      'haengelampe papierlampe korblampe glaslampe stehlampe tischlampe wandlampe wandleuchte werkstattlampe saunalampe',
    ],
    // ---------------------------------------------------------------- fire and kitchen ----------------------------------------------------------------
    [
      'feuerstelle',
      'Feuerstelle',
      'dinge/kueche',
      'Rundherum sitzen, bis es dunkel ist',
      'feuerstelle feuerschale feuerkorb lagerfeuer schwedenfeuer kesselfeuer',
    ],
    ['grill', 'Grill', 'dinge/kueche', 'Grillen für zwei oder für alle', 'grill d/grill steingrill'],
    [
      'aussenkueche',
      'Außenküche',
      'dinge/kueche',
      'Kochen im Garten, aus dem eigenen Stamm',
      'hirnkueche hirnkueche-ecke hirnkueche-bogen kuechenmodul',
    ],
    [
      'geschirr',
      'Geschirr',
      'dinge/kueche',
      'Was auf den Tisch und ins Regal kommt',
      'geschirrreihe teeservice emailletopf wasserkessel becher holzteller schale schneidebrett milchkanne einmachglaeser',
    ],
    ['kochecke', 'Küche und Waschtisch', 'dinge/kueche', 'Für drinnen, klein und fertig', 'kuechenzeile waschtisch'],
    [
      'brotzeit',
      'Brotzeit',
      'dinge/kueche',
      'Der Tisch ist gedeckt',
      'sz-brotzeit sz-fruehstueck sz-wein picknick teetablett brotbrett apfelschale',
    ],
    // ---------------------------------------------------------------- cloth ----------------------------------------------------------------
    [
      'bett',
      'Bett',
      'dinge/stoffe',
      'Für eine Nacht im Garten',
      'bett-einzel bett-doppel etagenbett tagesbett-kissen tagesbett schlafmatte',
    ],
    [
      'kissen',
      'Kissen',
      'dinge/stoffe',
      'Weich sitzen und liegen',
      'kissen-decke kissen sz-kissen sz-kissen-rost sz-kissen-leinen bodenkissen sitzpuff',
    ],
    ['decke', 'Decke', 'dinge/stoffe', 'Für den Abend und die Wiese', 'sz-wolldecke deckenstapel sz-wiesendecke'],
    [
      'teppich',
      'Teppich und Fell',
      'dinge/stoffe',
      'Warm unter den Füßen',
      'teppich kelim rundteppich rundteppich-klein schaffell sz-schaffell',
    ],
    ['vorhang', 'Vorhang', 'dinge/stoffe', 'Macht aus Fenstern ein Zimmer', 'vorhang-leinen vorhang vorhang-kurz'],
    ['handtuch', 'Handtücher', 'dinge/stoffe', 'Nach der Sauna, nach dem Bach', 'handtuch badetuecher bademantel'],
    // ---------------------------------------------------------------- small things that make it a home ----------------------------------------------------------------
    ['bild', 'Bild', 'dinge/deko', 'Für die leere Wand', 'bild-wald bild-see bild-winter bilder-klein bild'],
    [
      'strauss',
      'Blumenstrauß',
      'dinge/deko',
      'Frisch aus dem Garten',
      'strauss-wiese strauss-rosen strauss-dahlien sonnenblumen-eimer krug wiesenstrauss vase',
    ],
    ['kranz', 'Kranz', 'dinge/deko', 'An die Tür oder an die Wand', 'tuerkranz trockenkranz'],
    [
      'wimpelkette',
      'Wimpelkette',
      'dinge/deko',
      'Bunt für das nächste Fest',
      'lichterkette-frei:wimpel sz-wimpelkette wimpelkette',
    ],
    [
      'gitarre',
      'Gitarre',
      'dinge/deko',
      'Wer sie spielt, sitzt am Feuer',
      'sz-gitarre gitarre ukulele sz-notenstaender',
    ],
    ['radio', 'Radio', 'dinge/deko', 'Leise Musik', 'radio plattenspieler'],
    ['buch', 'Bücher', 'dinge/deko', 'Aufgeschlagen oder im Regal', 'sz-buch lesezeug buecher buecherreihe'],
    ['uhr', 'Uhr und Thermometer', 'dinge/deko', 'Wie spät, wie warm', 'wanduhr sanduhr klimamesser'],
    ['malen', 'Malsachen', 'dinge/deko', 'Ein Bild vom Garten', 'staffelei malzeug leinwaende farbeimer'],
    // ---------------------------------------------------------------- pots ----------------------------------------------------------------
    ['rosenbogen', 'Rosenbogen', 'dinge/toepfe', 'Ein Tor aus Blüten', 'rosenbogen-alt rosenbogen'],
    [
      'kuebel',
      'Kübelpflanze',
      'dinge/toepfe',
      'Groß im Topf, im Winter ins Haus',
      'zitrone olive lorbeer feige fasshortensie blumenkarre stiefelblumen',
    ],
    [
      'zimmerpflanze',
      'Zimmerpflanze',
      'dinge/toepfe',
      'Grün für drinnen',
      'fensterblatt topfpflanze haengepflanze sukkulente kakteen',
    ],
    [
      'blumenkasten',
      'Blumenkasten und Ampel',
      'dinge/toepfe',
      'Blüten am Fenster und an der Wand',
      'blumenkasten geranien blumenampel wandampel',
    ],
    [
      'pflanzkasten',
      'Pflanzkasten',
      'dinge/toepfe',
      'Ein kleines Beet aus Holz',
      'pflanzkasten pflanzkasten-hoch hohlstamm',
    ],
    [
      'kraeutertopf',
      'Kräuter im Topf',
      'dinge/toepfe',
      'Eine Handbreit neben der Küche',
      'kraeuter kraeuterkisten sz-kraeuterspirale fensterkraeuter kraeuterleiste sz-kraeuterkorb',
    ],
    [
      'naschen',
      'Naschgemüse',
      'dinge/toepfe',
      'Tomaten, Bohnen, Erdbeeren',
      'tomatendach tomate bohnentipi erdbeerturm',
    ],
    ['tontopf', 'Tontopf', 'dinge/toepfe', 'Leer, für die eigenen Pflanzen', 'terrakotta-gruppe tontopf topfstapel'],
    ['anzucht', 'Anzucht', 'dinge/toepfe', 'Vom Samen zum Keimling', 'anzuchtschalen saatkasten'],
    // ---------------------------------------------------------------- animals and play ----------------------------------------------------------------
    ['insektenhotel', 'Insektenhotel', 'dinge/tiere', 'Für Wildbienen und Florfliegen', 'insektenhaus insektenhotel'],
    ['unterschlupf', 'Unterschlupf', 'dinge/tiere', 'Für Igel, Eidechse und Kröte', 'igelhaus laubhaufen steinhaufen'],
    [
      'bienenstock',
      'Bienenstock',
      'dinge/tiere',
      'Honig aus dem eigenen Garten',
      'sz-bienenstock sz-bienenstock-ocker sz-bienenstock-blau sz-smoker',
    ],
    ['schaukel', 'Schaukel', 'dinge/spiel', 'Für kleine und große Leute', 'schaukel riesenschaukel schwebebank'],
    ['sandkasten', 'Sandkasten', 'dinge/spiel', 'Burgen bauen', 'sandkasten sz-sandspielzeug'],
    ['tipi', 'Tipi', 'dinge/spiel', 'Ein Haus für Kinder', 'sz-tipi kinderzelt'],
    ['spielzeug', 'Spielzeug', 'dinge/spiel', 'Für Regentage', 'bauklotz brettspiel teddy'],
    // ---------------------------------------------------------------- shelves and tools ----------------------------------------------------------------
    [
      'regal',
      'Regal',
      'dinge/geraet',
      'Zum Hinstellen oder an die Wand',
      'regal-klein buecherregal regal-faecher regal-vorrat kistenregal regal-stahl wandregal-buecher wandregal-kueche',
    ],
    ['kiste', 'Kiste und Korb', 'dinge/geraet', 'Für alles, was sonst herumliegt', 'klappkiste korb truhe'],
    [
      'eimer',
      'Eimer und Bottich',
      'dinge/geraet',
      'Für Wasser, Laub und Kübel',
      'zinkeimer holzeimer holzbottich saunakuebel',
    ],
    [
      'gartengeraet',
      'Gartenwerkzeug',
      'dinge/geraet',
      'Spaten, Rechen, Hacke, Besen',
      'spaten rechen hacke besen kehrblech',
    ],
    ['hackklotz', 'Hackklotz', 'dinge/geraet', 'Aus Stamm wird Brennholz', 'sz-hackklotz hackklotz axt'],
    ['leiter', 'Leiter', 'dinge/geraet', 'An den Baum oder frei', 'leiter stehleiter'],
    ['giessen', 'Gießkanne und Schlauch', 'dinge/geraet', 'Für trockene Tage', 'giesskanne schlauch'],
    [
      'werkzeugkasten',
      'Werkzeugkasten',
      'dinge/geraet',
      'Hammer, Säge, Schrauben',
      'werkzeugkasten werkzeugkiste werkzeugwand schraubenglaeser',
    ],
    // ---------------------------------------------------------------- what feeds the garden ----------------------------------------------------------------
    ['solar', 'Solarmodul', 'technik/strom', 'Strom aus der Sonne', 'vs-modul vs-falt'],
    ['brunnen', 'Brunnen', 'technik/wasser', 'Wasser aus dem eigenen Boden', 'vs-brunnen schwengelpumpe'],
    [
      'tank',
      'Wassertank',
      'technik/wasser',
      'Regen und Brunnenwasser aufheben',
      'vs-regentank regentonne wassertank vs-erdtank vs-wassertank',
    ],
    ['filter', 'Wasserfilter', 'technik/wasser', 'Aus Wasser wird Trinkwasser', 'vs-filter vs-tischfilter'],
    ['bewaesserung', 'Bewässerung', 'technik/wasser', 'Gießt, wenn niemand da ist', 'vs-tropf vs-regner pf-mikro'],
    [
      'ofen',
      'Ofen',
      'technik/waerme',
      'Wärme aus dem eigenen Holz',
      'vs-ofen vs-ofenbank vs-herd vs-wasserofen vs-badeofen vs-rakete holzofen kaminofen saunaofen',
    ],
    ['brennholz', 'Brennholz', 'technik/waerme', 'Zwei Sommer trocknen lassen', 'vs-holzhausen holzkiste'],
    [
      'saege',
      'Säge',
      'technik/werkstatt',
      'Vom Stamm bis zur letzten Leiste',
      'ws-tischkreissaege ws-formatsaege ws-bandsaege ws-kappsaege ws-blockbandsaege',
    ],
    [
      'schleifen',
      'Schleifmaschine',
      'technik/werkstatt',
      'Glatt in wenigen Zügen',
      'ws-trommelschleifer ws-breitband ws-kantenschleifer',
    ],
    ['absaugung', 'Absaugung', 'technik/werkstatt', 'Hält den Staub aus der Luft', 'ws-absaugung ws-rohr'],
    [
      'leimen',
      'Leimtisch und Presse',
      'technik/werkstatt',
      'Verleimen unter Druck',
      'ws-leimtisch ws-presse fert-leimstation',
    ],
    [
      'holzregal',
      'Holzregal und Wagen',
      'technik/werkstatt',
      'Für Bretter, Platten und Rohlinge',
      'ws-kragarm ws-trockenregal ws-plattenwagen fert-wagen fert-magazin',
    ],
    [
      'werkbank',
      'Werkbank',
      'technik/werkstatt',
      'Hier wird gehobelt und gespannt',
      'ws-hobelbank sz-hobelbank werkbank',
    ],
    // ---------------------------------------------------------------- plants: one card, its sorts ----------------------------------------------------------------
    [
      'apfel',
      'Apfel',
      'pflanzen/obst',
      'Vier Sorten, die wenig Pflege brauchen',
      'p/apfel-topaz p/apfel-rebella p/apfel-rewena p/apfel-remo',
    ],
    [
      'birne',
      'Birne',
      'pflanzen/obst',
      'Fünf Sorten von August bis zum Winter',
      'p/birne-conference p/birne-williams p/birne-clapps p/birne-concorde p/birne-vereinsdechant',
    ],
    [
      'zwetsche',
      'Zwetsche',
      'pflanzen/obst',
      'Für Kuchen und Mus',
      'p/zwetsche-wangenheim p/zwetsche-jojo p/zwetsche-stanley',
    ],
    [
      'suesskirsche',
      'Süßkirsche',
      'pflanzen/obst',
      'Zwei Sorten, die sich gegenseitig bestäuben',
      'p/suesskirsche-regina p/suesskirsche-namare',
    ],
    ['reneklode', 'Reneklode', 'pflanzen/obst', 'Süß und grün', 'p/reneklode p/reneklode-graf-althans'],
  ];
  const ALT = {
    trittsteine: 'weg-frei:tritt',
    mulchweg: 'weg-frei:mulch',
    kies: 'platz-frei:kies',
    platten: 'platz-frei:platten',
    rasen: 'rasen-frei:stahl',
    wiese: 'wiese-frei:bunt',
    stauden: 'beet-frei:stauden',
    gemuese: 'beet-frei:gemuese',
    hecke: 'hecke-frei:schnitt',
    wildhecke: 'hecke-frei:wild',
    zaun: 'zaun-frei:zaun',
    lattenzaun: 'zaun-frei:lattenzaun',
    jaegerzaun: 'zaun-frei:jaegerzaun',
    koppelzaun: 'zaun-frei:koppelzaun',
    weidenzaun: 'zaun-frei:weidenzaun',
    sichtschutz: 'zaun-frei:sichtschutz',
    maschendraht: 'zaun-frei:maschendraht',
    trockenmauer: 'mauer-frei:trocken',
    teich: 'teich-frei:natur',
    'teich-rund': 'teich-frei:natur',
    'teich-lang': 'teich-frei:natur',
    teichfrei: 'teich-frei:natur',
  };
  const FAMILIEN = L.map(([id, name, platz, satz, karten]) => ({ id, name, platz, satz, karten: karten.split(' ') })),
    NACH = new Map(FAMILIEN.map(f => [f.id, f])),
    VON = new Map(FAMILIEN.flatMap(f => f.karten.map(k => [k, f])));
  for (const f of FAMILIEN) f.haupt = f.karten[0];
  // loose things that share their id with a building of the catalogue
  const DOPPELT = new Set(['grill']);
  const key = e => {
    const id = String(e.id);
    return e.art === 'pflanze' ? 'p/' + id : e.art === 'moebel' && DOPPELT.has(id) ? 'd/' + id : id;
  };
  // … and back: { art: 'pflanze' | 'moebel' | '' (a building, or a thing that has no double), id }
  const lies = k =>
    k.startsWith('p/')
      ? { art: 'pflanze', id: k.slice(2) }
      : k.startsWith('d/')
        ? { art: 'moebel', id: k.slice(2) }
        : { art: '', id: k };
  const von = e => VON.get(key(e)) || null;
  const alt = e => (e.art === 'bau' && ALT[String(e.id)]) || '';
  // the cards of one view with every family as one card. E: cards; o.wahl(family) → the key of the variant taken last, or ''
  // → the cards, a family's as { …the variant shown, name: the family's, fam, arten: [cards], eigen: the variant's own name }; one with a single variant here
  //   (inside a house there is one kind of lantern) stays the card it is
  function karten(E, o = {}) {
    const M = new Map(),
      out = [];
    for (const e of E) {
      if (alt(e)) continue;
      const f = von(e);
      if (!f) {
        out.push(e);
        continue;
      }
      if (!M.has(f)) {
        M.set(f, []);
        out.push(f);
      }
      M.get(f).push(e);
    }
    return out.map(q => (M.has(q) ? karte(q, M.get(q), o.wahl ? o.wahl(q) : '') : q));
  }
  function karte(f, E, welche) {
    if (E.length < 2) return E[0];
    const nr = e => f.karten.indexOf(key(e)),
      arten = E.slice().sort((a, b) => nr(a) - nr(b)),
      da = k => k && arten.find(e => key(e) === k),
      e = da(welche) || da(f.haupt) || arten[0];
    return Object.assign({}, e, { name: f.name, eigen: e.name, fam: f, arten, gewaehlt: e });
  }
  // what stands small on the card (an apple has sorts)
  const arten = (n, f) =>
    n + (f && f.platz.startsWith('pflanzen/') ? (n === 1 ? ' Sorte' : ' Sorten') : n === 1 ? ' Art' : ' Arten');
  // a long name may break where it is put together (the pictures of the strip are 70 px wide): „Kastanien-staketen“
  const FUGE =
    /(?<=[A-Za-zäöüÄÖÜß]{4})(?=(?:zaun|laube|schutz|staketen|laterne|leuchte|lampe|kette|kübel|kasten|ampel|stuhl|sessel|bank|hocker|tisch|liege|matte|regal|teppich|kissen|decke|kerze|licht|ständer|haus|hütte|tränke|stein|stufe|brücke|ofen|grill|schale|korb|feuer|tonne|tank|platz|pflaster|garten|beet|weg|hecke|mauer|teich|wiese|hügel|treppe|baum|strauß|bild|rose|schrank|bett|veranda|dach|draht|leisten|schaukel|wagen|pumpe|dusche|sauna|maschine|säge|kiste|topf|vase|figur|speicher|modul)[a-zäöüß]*)/g;
  const weich = name =>
    String(name)
      .split(' ')
      .map(w => (w.length > 8 ? w.replace(FUGE, '\u00ad') : w))
      .join(' ');
  return { FAMILIEN, ALT, weich, familie: id => NACH.get(id) || null, von, alt, key, lies, karten, karte, arten };
})();
if (typeof window !== 'undefined') window.GGFAM = GGFAM;
