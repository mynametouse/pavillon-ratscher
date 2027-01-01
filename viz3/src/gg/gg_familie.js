// ===================== v26-menue: one card per kind of thing (GGFAM, pure – imports nothing) =====================
// Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen.“ What a person calls by the same word is one card – a bench, a fence, a string of
// lights –, and what it can be like are its variants („Ausführungen“): shown in place on the card, and in the properties of a thing that stands already.
//   L        the families: id, name, place on the shelves (GGORD.GRUPPE), one sentence, the cards in a good order (the first is the one taken at first)
//   ALT      kinds of the first time that came in straight pieces: on no shelf and in no search any more – a plan that holds one loads and changes as ever –,
//            and the card that has taken their place
//   key(e)   how a card { art, id } is written here: its id; a plant with p/ before it, and one loose thing that shares its id with a building with d/
//   A card belongs to one family at most; a card without one stands on its shelf as before.
//   v27: „Baum, der schon da steht“ is a family whose kinds are handed in (GGBEST.regal: art 'heutebaum', forty of them – gbau/gb_bestand_rein.js ARTEN); its
//   strip has a row of parts on top (TEILE, by the kind's `teil`), one of them is shown at a time
export const GGFAM = (() => {
  const L = [
    // ---------------------------------------------------------------- ways, beds, water, borders ----------------------------------------------------------------
    [
      'weg',
      'Weg',
      'wege/wege',
      'Frei gezogen, in jedem Bogen',
      'weg-frei:kies weg-frei:kies-stein weg-frei:splitt weg-frei:mulch weg-frei:platten weg-frei:pflaster weg-frei:klinker weg-frei:tritt weg-frei:bohlen weg-frei:gras weg-frei:hirnholz weg-frei:holzpflaster',
    ],
    // v65-dinge: a driveway, and beside it the car one tries it with
    [
      'einfahrt',
      'Einfahrt',
      'wege/wege',
      'Trägt ein Auto, vom Tor bis zur Garage',
      'weg-frei:einfahrt weg-frei:einfahrt-klinker weg-frei:einfahrt-gitter',
    ],
    ['auto', 'Auto, geparkt', 'wege/wege', 'Ausprobieren, ob der Platz reicht', 'al-auto al-auto-rot al-auto-weiss'],
    [
      'platz',
      'Terrasse und Platz',
      'wege/wege',
      'Fester Boden zum Sitzen, rund oder eckig',
      'platz-frei:platten platz-frei:pflaster platz-frei:klinker platz-frei:rasengitter platz-frei:kies platz-frei:splitt platz-frei:holz holzdeck hirnplatz',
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
      'beet-frei:stauden beet-frei:rosen beet-frei:bauern beet-frei:falter beet-frei:praerie beet-frei:graeser beet-frei:weiss beet-frei:schatten beet-frei:kraeuter beet-frei:essbar beet-frei:waldboden beet-frei:steingarten beet-frei:kiesbeet beet-frei:teppich beet-frei:polster beet-frei:gemuese',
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
      'Frei gezogen, folgt jeder Biegung',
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
    [
      'schatten',
      'Sonnenschutz',
      'dinge/sitzen',
      'Schatten für heiße Nachmittage',
      'sonnenschirm al-ampelschirm al-sonnensegel al-markise',
    ],
    ['saunabank', 'Saunabank', 'dinge/sitzen', 'Zwei Stufen, oben ist es am wärmsten', 'saunabank saunabank-kurz'],
    [
      'essplatz',
      'Tisch mit Stühlen',
      'dinge/sitzen',
      'Alles zum Essen draußen, auf einmal',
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
      'wegleuchten leuchtkugeln leuchtgraeser bodenstrahler baustrahler fackeln lichterbogen stammlampe',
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
      'haengelampe papierlampe korblampe glaslampe stehlampe tischlampe wandlampe wandleuchte ledleiste werkstattlampe saunalampe',
    ],
    // ---------------------------------------------------------------- fire and kitchen ----------------------------------------------------------------
    [
      'feuerstelle',
      'Feuerstelle',
      'dinge/kueche',
      'Rundherum sitzen, bis es dunkel ist',
      'feuerstelle feuerschale feuerkorb lagerfeuer schwedenfeuer kesselfeuer',
    ],
    ['grill', 'Grill', 'dinge/kueche', 'Grillen für zwei oder für alle', 'grill d/grill al-gasgrill steingrill'],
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
    ['kochecke', 'Kochecke', 'dinge/kueche', 'Für drinnen, klein und fertig', 'kuechenzeile waschtisch'],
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
    ['decke', 'Wolldecke', 'dinge/stoffe', 'Für den Abend und die Wiese', 'sz-wolldecke deckenstapel sz-wiesendecke'],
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
    ['uhr', 'Uhr, Thermometer', 'dinge/deko', 'Wie spät, wie warm', 'wanduhr sanduhr klimamesser al-sonnenuhr'],
    [
      'malen',
      'Malsachen',
      'dinge/deko',
      'Ein Bild vom Garten',
      'staffelei malzeug leinwaende farbeimer al-kreidetafel',
    ],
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
      'Blumenkasten',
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
    [
      'unterschlupf',
      'Unterschlupf',
      'dinge/tiere',
      'Für Igel, Eidechse und Kröte',
      'igelhaus laubhaufen steinhaufen sz-totholz',
    ],
    [
      'bienenstock',
      'Bienenstock',
      'dinge/tiere',
      'Honig aus dem eigenen Garten',
      'sz-bienenstock sz-bienenstock-ocker sz-bienenstock-blau sz-smoker',
    ],
    ['schaukel', 'Schaukel', 'dinge/spiel', 'Für kleine und große Leute', 'schaukel riesenschaukel schwebebank'],
    [
      'sandkasten',
      'Sandkasten',
      'dinge/spiel',
      'Burgen bauen, mit Matsch kochen',
      'sandkasten al-matschkueche sz-sandspielzeug',
    ],
    ['tipi', 'Tipi', 'dinge/spiel', 'Ein Haus für Kinder', 'sz-tipi kinderzelt'],
    [
      'klettern',
      'Spielgeräte',
      'dinge/spiel',
      'Klettern, rutschen, turnen',
      'al-spielturm al-rutsche al-wippe al-kletterkuppel al-reck al-slackline',
    ],
    ['pool', 'Pool', 'dinge/spiel', 'Kühl an heißen Tagen', 'al-planschbecken al-pool'],
    [
      'ballspiel',
      'Ballspiel',
      'dinge/spiel',
      'Fußball, Tischtennis, Basketball',
      'al-tor al-tischtennis al-basketball',
    ],
    ['spielzeug', 'Spielzeug', 'dinge/spiel', 'Für Regentage', 'bauklotz brettspiel teddy al-schach'],
    // ---------------------------------------------------------------- about the house ----------------------------------------------------------------
    [
      'muelltonne',
      'Mülltonnen',
      'dinge/geraet',
      'Hinter Lärche versteckt oder frei auf Rollen',
      'al-tonnenbox al-tonnenbox-drei al-tonne al-tonne-papier al-tonne-bio al-tonne-gelb',
    ],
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
      'Spaten, Rechen, Hacke, Schubkarre',
      'spaten rechen hacke schubkarre besen kehrblech',
    ],
    ['hackklotz', 'Hackklotz', 'dinge/geraet', 'Aus Stamm wird Brennholz', 'sz-hackklotz hackklotz axt'],
    ['leiter', 'Leiter', 'dinge/geraet', 'An den Baum oder frei', 'leiter stehleiter'],
    ['giessen', 'Gießkanne', 'dinge/geraet', 'Für trockene Tage', 'giesskanne schlauch'],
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
      'Leimtisch',
      'technik/werkstatt',
      'Verleimen unter Druck',
      'ws-leimtisch fert-leimplatz ws-presse fert-leimstation',
    ],
    [
      'holzregal',
      'Holzregal',
      'technik/werkstatt',
      'Für Bretter, Platten und Rohlinge',
      'ws-kragarm ws-trockenregal ws-plattenwagen fert-palette fert-wagen fert-magazin',
    ],
    [
      'werkbank',
      'Werkbank',
      'technik/werkstatt',
      'Hier wird gehobelt und gespannt',
      'ws-hobelbank fert-schleifbank sz-hobelbank werkbank',
    ],
    // (V42: what stands at the places of the board shop)
    [
      'raeuchern',
      'Räuchern',
      'technik/fertigung',
      'Dunkle Eiche ganz ohne Beize',
      'fert-raeucherkiste fert-raeucherschrank',
    ],
    ['oelen', 'Ölen', 'technik/fertigung', 'Auftragen, trocknen, fertig', 'fert-oeltisch fert-tauchbad'],
    ['rollwagen', 'Rollwagen', 'technik/fertigung', 'Rollen statt tragen', 'fert-rollwagen fert-hubtisch'],
    ['greifarm', 'Greifarm', 'technik/fertigung', 'Einlegen, wenden, schleifen', 'fert-arm fert-armplatz'],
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
    // ---------------------------------------------------------------- today ----------------------------------------------------------------
    // ('*art': every card of this art, in the order it is handed in)
    [
      'bestandsbaum',
      'Baum, der schon da steht',
      'heute/baeume',
      'Er steht in echt und fehlt hier: Art wählen, dann an seinen Platz setzen',
      '*heutebaum',
    ],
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
  const FAMILIEN = L.map(([id, name, platz, satz, karten]) =>
      karten.startsWith('*')
        ? { id, name, platz, satz, karten: [], alle: karten.slice(1), breit: true }
        : { id, name, platz, satz, karten: karten.split(' ') }
    ),
    NACH = new Map(FAMILIEN.map(f => [f.id, f])),
    VON = new Map(FAMILIEN.flatMap(f => f.karten.map(k => [k, f]))),
    ALLE = new Map(FAMILIEN.filter(f => f.alle).map(f => [f.alle, f]));
  for (const f of FAMILIEN) f.haupt = f.karten[0] || '';
  // the parts of a long strip: what a kind says (GBBESTREIN.ARTEN[].gruppe) → what stands on its button
  const TEILE = { laub: 'Laub', nadel: 'Nadel', obst: 'Obst', strauch: 'Strauch' };
  // loose things that share their id with a building of the catalogue
  const DOPPELT = new Set(['grill']);
  const key = e => {
    const id = String(e.id);
    return e.art === 'pflanze'
      ? 'p/' + id
      : e.art === 'heutebaum'
        ? 'h/' + id
        : e.art === 'moebel' && DOPPELT.has(id)
          ? 'd/' + id
          : id;
  };
  // … and back: { art: 'pflanze' | 'moebel' | '' (a building, or a thing that has no double), id }
  const lies = k =>
    k.startsWith('p/')
      ? { art: 'pflanze', id: k.slice(2) }
      : k.startsWith('d/')
        ? { art: 'moebel', id: k.slice(2) }
        : k.startsWith('h/')
          ? { art: 'heutebaum', id: k.slice(2) }
          : { art: '', id: k };
  const von = e => ALLE.get(e.art) || VON.get(key(e)) || null;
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
  // what stands under the picture of a variant and on the second line of its card: what makes it different, without the word of the card. The full name stays in
  // the search, the lists and the heading of the properties. „key=name“, one line per family; one that is missing has its own name
  const KURZ = new Map(
    [
      'weg-frei:kies=Kies|weg-frei:kies-stein=Kies und Steine|weg-frei:splitt=Splitt, Stahl|weg-frei:mulch=Rindenmulch|weg-frei:platten=Naturstein|weg-frei:pflaster=Pflaster|weg-frei:klinker=Klinker|weg-frei:tritt=Trittsteine|weg-frei:bohlen=Bohlen|weg-frei:gras=Gemäht|weg-frei:hirnholz=Baumscheiben|weg-frei:holzpflaster=Holzpflaster',
      'weg-frei:einfahrt=Betonpflaster|weg-frei:einfahrt-klinker=Klinker|weg-frei:einfahrt-gitter=Rasengitter',
      'platz-frei:platten=Naturstein|platz-frei:pflaster=Pflaster|platz-frei:klinker=Klinker|platz-frei:rasengitter=Rasengitter|platz-frei:kies=Kies|platz-frei:splitt=Splitt|platz-frei:holz=Holz im Bogen|holzdeck=Holz, eckig|hirnplatz=Hirnholz',
      'rasen-frei:kraeuter=Mit Blumen|rasen-frei:stahl=Mit Stahlkante',
      'wiese-frei:bunt=Bunt|wiese-frei:margerite=Margeriten|wiese-frei:mohn=Mohn|wiese-frei:hoch=Hohes Gras',
      'beet-frei:stauden=Stauden|beet-frei:rosen=Rosen|beet-frei:bauern=Bauerngarten|beet-frei:falter=Für Falter|beet-frei:praerie=Prärie|beet-frei:graeser=Gräser|beet-frei:weiss=Weiße Blüten|beet-frei:schatten=Schatten|beet-frei:kraeuter=Kräuter|beet-frei:essbar=Essbar|beet-frei:waldboden=Waldboden|beet-frei:steingarten=Steingarten|beet-frei:kiesbeet=Kiesbeet|beet-frei:teppich=Bodendecker Schatten|beet-frei:polster=Bodendecker Sonne|beet-frei:gemuese=Gemüse',
      'kompost=Zwei Kammern|pf-trommel=Trommel',
      'teich-frei:natur=Naturnah|teich-frei:kies=Mit Kiesufer|teich-frei:wild=Wild|zinkwannenteich=Zinkwanne',
      'staustufe=Feldsteine|ufer-stufe=Kleiner Bogen',
      'ufer-bruecke=Bohlenbrücke|ufer-tritte=Trittsteine|holzsteg=Holzsteg',
      'ufer-kraeuter=Kräuterstufen|ufer-steingarten=Steingarten|ufer-wild=Wilde Kräuter|ufer-wurzel=Wurzelstock',
      'hecke-frei:schnitt=Geschnitten|hecke-frei:wild=Blühend|hecke-frei:wolke=Wolken|hecke-frei:buchs=Buchs|hecke-frei:lavendel=Lavendel|hecke-frei:benjes=Aus Reisig',
      'zaun-frei:kastanie=Kastanie|zaun-frei:zaun=Staketen|zaun-frei:lattenzaun=Latten|zaun-frei:jaegerzaun=Jägerzaun|zaun-frei:weidenzaun=Weide|zaun-frei:haselzaun=Hasel|zaun-frei:koppelzaun=Koppel|zaun-frei:spaltzaun=Spaltholz|zaun-frei:astzaun=Äste|zaun-frei:rosen=Kletterrosen|zaun-frei:sichtschutz=Leisten|zaun-frei:maschendraht=Maschendraht|stabmatte=Stabmatten',
      'gartentor=Für Leute|einfahrtstor=Für das Auto',
      'mauer-frei:trocken=Trocken gesetzt|mauer-frei:sitz=Zum Sitzen|mauer-frei:kalk=Weinberg|mauer-frei:hang=Mit Hangbeet|mauer-frei:friesen=Friesenwall|mauer-frei:efeu=Alt, mit Efeu',
      'huegel-frei:rasen=Rasen|huegel-frei:wiese=Blüten|huegel-frei:beet=Stauden',
      'laube=Ohne Veranda|laube-veranda=Mit Veranda',
      'sauna=Saunahaus|sauna-veranda=Mit Veranda|fass-sauna=Fass',
      'dusche=Mit Holzrost|vs-dusche=Solarsäule',
      'gartenbank=Lärche|sz-gartenbank=Alt und grau|bank=Holz|steinbank=Stein|stammbank=Auf Klötzen|halbstammbank=Halber Stamm|baumbank=Um den Baum|truhenbank=Truhe',
      'holzstuhl=Holz|gartenstuhl=Kunststoff|bauernstuhl=Bauernstuhl|schaukelstuhl=Schaukelstuhl',
      'lehnsessel=Holz, breit|sessel=Gepolstert|fellsessel=Mit Schaffell',
      'sofa-klein=Klein|strohsofa=Strohballen',
      'hocker=Holz|klapphocker=Klappbar|schemel=Schemel|dreibein=Melkschemel|fussbank=Fußbank|sitzkloetze=Drei Klötze|drechselhocker=Gedrechselt|skulptursitz=Aus dem Stamm',
      'haengematte=Im Gestell|haengesessel=Hängesessel|haengetuch=Sitz aus Tuch',
      'sonnenliege=Holz, Polster|liegestuhl=Liegestuhl',
      'sonnenschirm=Schirm|al-ampelschirm=Ampelschirm|al-sonnensegel=Segel|al-markise=Markise',
      'al-auto=Graublau|al-auto-rot=Rot|al-auto-weiss=Weiß',
      'saunabank=Zwei Stufen|saunabank-kurz=1,50 m',
      'gartengarnitur=Zwei Stühle|sitzplatz=Sitzplatz|picknicktisch=Picknicktisch|tafel=Tafel für sechs',
      'tisch-holz=Holz|tisch-rund=Rund|stirntisch=Hirnholz|baumtisch=Baumtisch|bocktisch=Auf Böcken',
      'beistelltisch=Klein|baumscheibe=Baumscheibe|sz-klotz=Holzklotz|tisch-niedrig=Niedrig|nachttisch=Nachttisch|blumenhocker=Für Blumen|saunahocker=Für die Sauna',
      'pflanztisch=Zum Pflanzen|schreibtisch=Zum Schreiben|wandklapptisch=Klappbar',
      'lichterkette-frei:birnen=Birnen|lichterkette-frei:punkte=Feine Punkte|lichterkette-frei:lampions=Lampions|lichterkette-frei:laternen=Laternen|lichterkette-frei:baum=Im Baum|lichterkette-frei:laub=Mit Rosen|lichterkette-pfosten=An Pfosten|lichterkette=Zwei Bögen',
      'laterne=Holz|sturmlaterne=Sturmlaterne|laternen-gruppe=Drei Stück|laterne-haken=Am Haken|wandlaterne=An der Wand|petroleumlampe=Petroleum|sz-rotlicht=Rotes Licht',
      'wegleuchten=Drei Stück|leuchtkugeln=Kugeln|leuchtgraeser=Gräser|bodenstrahler=Strahler|baustrahler=Baustrahler|fackeln=Fackeln|lichterbogen=Weidenbogen|stammlampe=Aus dem Stamm',
      'glaeser-licht=Einmachgläser|kerze=Im Leuchter|windlichter=Drei im Glas|kerzenkranz=Kranz|lichterglas=Lichterglas|wasserschale=Schwimmend',
      'papierlampe=Papier|korblampe=Korb|glaslampe=Glas|wandlampe=Mit Gelenkarm|wandleuchte=An der Wand|ledleiste=LED-Leiste|werkstattlampe=Werkstatt|saunalampe=Sauna',
      'feuerstelle=Steinring|feuerschale=Schale|feuerkorb=Korb|lagerfeuer=Lagerfeuer|schwedenfeuer=Schwedenfeuer|kesselfeuer=Mit Kessel',
      'grill=Klinker|d/grill=Kugelgrill|al-gasgrill=Gasgrill|steingrill=Naturstein',
      'hirnkueche=Gerade|hirnkueche-ecke=Über Eck|hirnkueche-bogen=Im Bogen|kuechenmodul=Ein Modul',
      'geschirrreihe=Schalen, Tassen|becher=Zwei Becher',
      'kuechenzeile=Kleine Küche|waschtisch=Waschtisch',
      'sz-fruehstueck=Frühstück|sz-wein=Wein|picknick=Picknick|teetablett=Tee|brotbrett=Brot|apfelschale=Äpfel',
      'bett-einzel=Einzelbett|bett-doppel=Doppelbett|etagenbett=Etagenbett|tagesbett-kissen=Mit Kissen|tagesbett=Tagesbett|schlafmatte=Matratze',
      'kissen-decke=Mit Decke|kissen=Zwei Stück|sz-kissen=Salbeigrün|sz-kissen-rost=Rostrot|sz-kissen-leinen=Leinen|bodenkissen=Für den Boden|sitzpuff=Gestrickt',
      'sz-wolldecke=Gefaltet|deckenstapel=Stapel|sz-wiesendecke=Im Gras',
      'teppich=Flicken|kelim=Gewebt|rundteppich=Rund|rundteppich-klein=Rund, klein|schaffell=Fell am Boden|sz-schaffell=Auf den Stuhl',
      'vorhang-leinen=Leinen|vorhang=Kariert|vorhang-kurz=Leinen, kurz',
      'handtuch=Hakenleiste|badetuecher=Badetücher|bademantel=Bademantel',
      'bild-wald=Waldrand|bild-see=Bergsee|bild-winter=Dorf im Schnee|bilder-klein=Fünf kleine|bild=Im Holzrahmen',
      'strauss-wiese=Wiese, Kanne|strauss-rosen=Rosen|strauss-dahlien=Dahlien|sonnenblumen-eimer=Sonnenblumen|krug=Tulpen|wiesenstrauss=Wiese, Krug|vase=Vase',
      'tuerkranz=Mit Rosen|trockenkranz=Getrocknet',
      'lichterkette-frei:wimpel=Selbst gespannt|sz-wimpelkette=An Pfosten|wimpelkette=Zwei Meter',
      'sz-gitarre=Für draußen|gitarre=Dunkler Hals',
      'sz-buch=Mit Brille|lesezeug=Aufgeschlagen|buecher=Alte Bände|buecherreihe=Mit Topf',
      'plattenspieler=Plattenspieler|klimamesser=Thermometer',
      'staffelei=Staffelei|leinwaende=Leinwände|farbeimer=Farben, Pinsel|al-kreidetafel=Kreidetafel',
      'rosenbogen-alt=Voller Rosen|rosenbogen=Über dem Weg',
      'zitrone=Zitrone|olive=Olive|lorbeer=Lorbeer|feige=Feige|fasshortensie=Hortensie|blumenkarre=Holzkarre|stiefelblumen=Gummistiefel',
      'fensterblatt=Groß|topfpflanze=Im Topf|haengepflanze=Hängend|kakteen=Kakteen',
      'blumenkasten=Lärchenkasten|geranien=Tonkasten|blumenampel=Ampel am Haken|wandampel=Ampel am Haus',
      'pflanzkasten=Alte Bretter|pflanzkasten-hoch=Auf Beinen|hohlstamm=Hohler Stamm',
      'kraeuter=Töpfe|kraeuterkisten=Kistentreppe|sz-kraeuterspirale=Spirale|fensterkraeuter=Am Fenster|kraeuterleiste=Zum Trocknen|sz-kraeuterkorb=Erntekorb',
      'tomatendach=Tomatendach|tomate=Tomate',
      'terrakotta-gruppe=Viele Größen|tontopf=Einer|topfstapel=Gestapelt',
      'anzuchtschalen=Keimlinge|saatkasten=Saatgut',
      'insektenhaus=Schindeldach|insektenhotel=Selbst bauen',
      'steinhaufen=Steinhaufen',
      'sz-bienenstock=Drei Zargen|sz-bienenstock-ocker=Ocker|sz-bienenstock-blau=Zwei Zargen|sz-smoker=Smoker',
      'schaukel=Zwei Sitze|riesenschaukel=Riesig|schwebebank=Bank am Balken',
      'sandkasten=Kasten|al-matschkueche=Matschküche|sz-sandspielzeug=Spielzeug',
      'sz-tipi=Für Kinder|kinderzelt=Spielzelt',
      'al-spielturm=Turm|al-rutsche=Rutsche|al-wippe=Wippe|al-kletterkuppel=Kuppel|al-reck=Reck|al-slackline=Slackline',
      'al-planschbecken=Planschbecken|al-pool=Aufstellpool',
      'al-tor=Fußballtor|al-tischtennis=Tischtennis|al-basketball=Basketball',
      'bauklotz=Bauklötze|brettspiel=Mühle|al-schach=Gartenschach',
      'al-tonnenbox=Box für zwei|al-tonnenbox-drei=Box für drei|al-tonne=Restmüll|al-tonne-papier=Papier|al-tonne-bio=Bio|al-tonne-gelb=Verpackungen',
      'regal-klein=Klein|buecherregal=Bücher|regal-faecher=Mit Fächern|regal-vorrat=Vorräte|kistenregal=Obstkisten|regal-stahl=Stahl und Holz|wandregal-buecher=An der Wand|wandregal-kueche=Küchenbord',
      'saunakuebel=Saunakübel',
      'sz-hackklotz=Mit Axt|hackklotz=Auf Beinen',
      'leiter=Zum Anlegen|stehleiter=Zum Aufstellen',
      'schlauch=Schlauch',
      'werkzeugkasten=Kasten|werkzeugkiste=Kiste|werkzeugwand=Wand|schraubenglaeser=Schrauben',
      'vs-modul=Fest|vs-falt=Faltbar',
      'vs-brunnen=Mit Pumpe|schwengelpumpe=Mit Schwengel',
      'vs-regentank=Am Fallrohr|wassertank=Auf Podest|vs-erdtank=In der Erde|vs-wassertank=Im Haus',
      'vs-filter=An der Wand|vs-tischfilter=Auf dem Tisch',
      'vs-tropf=Tropfrohr|vs-regner=Regner|pf-mikro=Sprüher',
      'vs-ofen=Kaminofen|vs-ofenbank=Mit Bank|vs-herd=Holzherd|vs-wasserofen=Wassertasche|holzofen=Klein und rund|kaminofen=Sichtfenster|saunaofen=Saunaofen',
      'vs-holzhausen=Holzhausen|holzkiste=Kiste',
      'ws-tischkreissaege=Tischsäge|ws-formatsaege=Formatsäge|ws-kappsaege=Kappsäge|ws-blockbandsaege=Für Stämme',
      'ws-trommelschleifer=Trommel|ws-breitband=Breitband|ws-kantenschleifer=Kanten',
      'ws-absaugung=Gerät|ws-rohr=Rohr',
      'ws-leimtisch=Mit Zwingen|fert-leimplatz=Für den Block|ws-presse=Presse|fert-leimstation=Warme Presse',
      'ws-kragarm=Kragarme|ws-trockenregal=Zum Trocknen|ws-plattenwagen=Plattenwagen|fert-palette=Palette|fert-wagen=Trockenwagen|fert-magazin=Magazin',
      'ws-hobelbank=Hobelbank|fert-schleifbank=Schleifbank|sz-hobelbank=Mit Werkzeug|werkbank=In Gebrauch',
      'fert-raeucherkiste=Kiste|fert-raeucherschrank=Schrank',
      'fert-oeltisch=Tisch|fert-tauchbad=Tauchbad',
      'fert-rollwagen=Für Bretter|fert-hubtisch=Für den Block',
      'fert-arm=Arm auf Säule|fert-armplatz=Zubehör',
    ]
      .join('|')
      .split('|')
      .map(q => q.split('='))
  );
  // (a sort of fruit: the name of the sort)
  const kurz = (k, name, sorte) => KURZ.get(k) || sorte || name;
  return {
    FAMILIEN,
    ALT,
    KURZ,
    TEILE,
    kurz,
    familie: id => NACH.get(id) || null,
    von,
    alt,
    key,
    lies,
    karten,
    karte,
    arten,
  };
})();
if (typeof window !== 'undefined') window.GGFAM = GGFAM;
