// ===================== natur-gaeste 1d: what guests say (GBGAWORTE, pure) =====================
// Short lines in the bubbles over their heads: about what they stand in front of, what they brought, what is on – so that one hears what the garden does to people.
//   GBGAWORTE.satz(anlass, m, R, war) → text | null     anlass: as gb_gaeste_rein.js names it; m: { ort: { art, name }, was, a: the guest, star, i, d, wie, winter };
//                                  R: random 0 … 1; war: a Set of lines said already (none comes twice in a party while others are left)
//   GBGAWORTE.anWirt(a, F, R, war) → what somebody answers the host who speaks to him
export const GBGAWORTE = (() => {
  // about things, by their type in the plan
  const ORT = {
    hochbeet: ['Hier muss man sich nicht mehr bücken!', 'Darf man naschen?', 'Das will ich auch in der Höhe.'],
    fruehbeet: ['Da wächst der Salat ja schon im März.', 'Unter Glas haben es die Pflanzen gut.'],
    gemuese: ['Darf man naschen?', 'Alles selbst gezogen?', 'Und die Zucchini verschenkt ihr alle?'],
    gewaechshaus: ['Hier drin ist gleich Sommer.', 'Riecht nach Tomaten!', 'Darf ich mal reinschauen?'],
    haus: ['Hier drin ist gleich Sommer.', 'Darf ich mal reinschauen?'],
    teich: ['Da! Hast du den Frosch gesehen?', 'Wie tief ist der denn?', 'Hier könnte ich stundenlang sitzen.'],
    bach: ['Hört ihr das Plätschern?', 'Füße rein, Tag gerettet.', 'So ein eigener Bach, das hat was.'],
    quellstein: ['Das Plätschern macht müde. Schön müde.', 'Wo kommt denn das Wasser her?'],
    rosenbogen: ['Wie im Märchen!', 'Da muss man einfach durchgehen.', 'Riech mal!'],
    insektenhotel: ['Ausgebucht, würde ich sagen.', 'Da ist ja ordentlich Betrieb.'],
    kompost: ['Der fleißigste Platz im ganzen Garten.', 'Daraus wird mal gute Erde.'],
    sauna: ['Und wann wird eingeheizt?', 'Im Winter gleich danach in den Schnee!'],
    badezuber: ['Wer geht zuerst rein?', 'Ich habe leider meine Badehose dabei.'],
    dusche: ['Kalt, oder? Bestimmt kalt.', 'An heißen Tagen genau das Richtige.'],
    laube: ['Hier ziehe ich ein.', 'So eine Laube wollte ich immer.', 'Habt ihr die selbst gebaut?'],
    sitzpavillon: ['Hier könnte man auch bei Regen sitzen.', 'Da fehlt nur noch ein Buch.'],
    pergola: ['Wartet, bis da der Wein drüberwächst.', 'Schatten! Endlich.'],
    feuerstelle: ['Da sitzen wir nachher noch.', 'Wer hat an Stockbrot gedacht?'],
    schaukel: ['Hält die auch Erwachsene aus?', 'Nur einmal kurz. Wirklich.'],
    sandkasten: ['Wer baut mit?', 'Früher war ich Burgenmeister.'],
    stauden: ['Was blüht denn da?', 'Wie das summt!', 'Davon nehme ich mir einen Ableger mit.'],
    wiese: ['Wie das summt!', 'So eine Wiese ist nie langweilig.'],
    trockenmauer: ['Da wohnt bestimmt eine Eidechse.', 'Stein auf Stein, ganz ohne Mörtel?'],
    huegel: ['Von hier sieht man alles.', 'Zum Runterrollen ideal!'],
    tier: ['Darf man die füttern?', 'Der guckt so, als hätte er Hunger.'],
  };
  const ART = [
    [/beet|stauden|blume|kraut|kraeuter/, 'stauden'],
    [/hochbeet/, 'hochbeet'],
    [/gemuese/, 'gemuese'],
    [/fruehbeet/, 'fruehbeet'],
    [/gewaechs|orangerie|greenhouse/, 'gewaechshaus'],
    [/teich|biotop/, 'teich'],
    [/quell|brunnen|vogelbad/, 'quellstein'],
    [/^bach$|wasserlauf/, 'bach'],
    [/rosenbogen|bogen/, 'rosenbogen'],
    [/insekten|bienen/, 'insektenhotel'],
    [/kompost/, 'kompost'],
    [/sauna/, 'sauna'],
    [/zuber/, 'badezuber'],
    [/dusche/, 'dusche'],
    [/laube|haus|kubus|schuppen|anbau/, 'laube'],
    [/pavillon/, 'sitzpavillon'],
    [/pergola/, 'pergola'],
    [/feuer/, 'feuerstelle'],
    [/schaukel/, 'schaukel'],
    [/sand/, 'sandkasten'],
    [/wiese/, 'wiese'],
    [/mauer|stein/, 'trockenmauer'],
    [/huegel|terrasse/, 'huegel'],
    [/ziege|huhn|huehner|schaf|hase|igel/, 'tier'],
  ];
  const KEINER = ['Das habt ihr selbst gebaut?', 'Das will ich auch!', 'Davon mache ich ein Foto.', 'Schaut euch das an!', 'Wie seid ihr denn darauf gekommen?']; // prettier-ignore
  const STAUNT = ['Oh, schön!', 'Das ist ja toll geworden.', 'Wie lange habt ihr daran gebaut?', 'Unser Garten wird neidisch.', 'Hier bleibt man gern stehen.']; // prettier-ignore
  const BRINGT = {
    kuchen: ['Apfelkuchen, noch warm!', 'Streuselkuchen. Der Rand gehört mir.'],
    torte: ['Vorsicht, die Torte wackelt!', 'Bitte nicht wackeln. Bitte nicht wackeln.'],
    blumen: ['Die sind aus unserem Garten.', 'Hat jemand eine Vase?'],
    getraenke: ['Wohin mit der Kiste? Schnell!', 'Kalt stellen, dann wird’s ein guter Tag.'],
    obst: ['Damit auch was Gesundes dabei ist.', 'Kirschen! Kerne bitte nicht spucken.'],
    geschenk: ['Erst später auspacken!', 'Nicht schütteln!'],
    salat: ['Nudelsalat nach Omas Rezept.', 'Kartoffelsalat. Gibt’s etwa schon einen?'],
    brot: ['Frisch vom Bäcker!', 'Das Brot ist noch warm.'],
    nachtisch: ['Finger weg, das ist der Nachtisch!'],
    wein: ['Den hat mir jemand empfohlen.', 'Der muss noch atmen.'],
    kaese: ['Der riecht so, der muss so.'],
    popcorn: ['Süß und salzig, bitte nicht mischen!'],
    decke: ['Falls es kühl wird.'],
    plaetzchen: ['Selbst gebacken. Der Stern ist ein Elch.'],
    stollen: ['Der ist vom ersten Advent, jetzt ist er richtig gut.'],
    zelt: ['Angeblich in zwei Minuten aufgebaut.'],
  };
  const W = {
    hallo: [
      'Hallo! Sind wir zu früh?',
      'Da sind wir!',
      'Schön habt ihr’s hier!',
      'Hallo zusammen!',
      'Endlich mal wieder!',
    ],
    halloAuto: ['Das Auto steht am Weg, passt das?', 'Wir haben gleich gefunden!'],
    halloStrasse: ['Das Auto steht an der Straße, passt das?', 'Wir haben gleich gefunden!'],
    halloRad: ['Mit dem Rad geht’s am schnellsten.', 'Die Räder stehen am Tor.'],
    halloWinter: ['Brrr! Wo ist das Feuer?', 'Es knirscht so schön unter den Schuhen.'],
    keinPlatz: ['Rückt mal jemand zusammen?', 'Gibt’s noch einen Stuhl?', 'Dann steh ich eben.'],
    mussMal: ['Ich muss mal!', 'Wo ist denn hier das Klo?', 'Ich kann nicht mehr lange!'],
    grill: ['Das ist meine Zange. Meine!', 'Gute Glut braucht Geduld.', 'Ohne Schürze bin ich nur halb so gut.'],
    wurst: ['Die ersten sind fertig!', 'Wer will eine Rostbratwurst?'],
    kessel: ['Zwei Stunden, dann reden wir weiter.', 'Wer rührt, darf kosten.', 'Ich löse dich ab. Nicht nachwürzen!'],
    kostet: ['Mhm. Da fehlt noch Paprika.', 'Noch ein halbes Stündchen.'],
    gulasch: ['Das Gulasch ist fertig! Schüsseln holen!'],
    schnippeln: ['Ich weine nicht. Das sind die Zwiebeln.', 'Fein oder grob?', 'Wer hat das scharfe Messer?', 'In den Kessel damit!'], // prettier-ignore
    schnarch: ['Zzz …', 'Ich ruhe nur kurz die Augen aus.'],
    wespe: ['Eine Wespe! Nicht bewegen!', 'Die will nur den Kuchen.', 'Weg! Weg da!'],
    prost: ['Auf euch und auf den Garten!', 'Auf alles, was hier noch wächst!', 'Zum Wohl!'],
    flasche: ['Der hier ist etwas Besonderes.', 'Riecht nach … Garten.'],
    danke: ['Danke! Und jetzt Kuchen!', 'Ihr seid die Besten!'],
    tanz: ['Achtung, ich führe!', 'Das war mein Fuß.', 'Rück, vor, und dreh!'],
    polonaise: ['Alle hinter mir her!'],
    treffer: ['Treffer!', 'Habt ihr das gesehen?', 'Liegt!'],
    daneben: ['Der Wind war’s.', 'Knapp ist auch vorbei.', 'Ich spiel mich noch ein.'],
    gewonnen: ['Der König liegt! Gewonnen!'],
    topf: ['Hab ihn!', 'Bonbons!'],
    schatz: ['Der Schatz! Wir haben ihn!'],
    gitarre: ['Kennt ihr das noch?', 'Ich kann nur vier Griffe. Reicht.'],
    stockbrot: ['Meins brennt!', 'Außen schwarz, innen roh. Perfekt.'],
    nacht: ['Gute Nacht! Wer schnarcht, schläft draußen.', 'Hört mal, wie still es ist.'],
    morgen: ['Morgen! Gibt’s schon Kaffee?', 'Ich habe einen Igel gehört!', 'So gut habe ich lange nicht geschlafen.', 'Mein Rücken ist noch im Zelt.'], // prettier-ignore
    regen: ['Schnell, unters Dach!', 'Der Salat! Rettet den Salat!'],
    nass: ['Nur ein kleiner Schauer, sagt er.', 'Jetzt bin ich wenigstens sauber.'],
    trocken: ['Hier bleiben wir, bis es aufhört.', 'Im Trockenen klingt Regen am schönsten.'],
    regenbogen: ['Schaut mal, ein Regenbogen!', 'Ein Regenbogen! Der war bestellt.'],
    tschuess: ['Danke, das war so schön!', 'Nächstes Mal bei uns!', 'Bis bald!', 'Wir kommen wieder!'],
  };
  const PLAUSCH = [
    'Und dann stand das Reh mitten im Salat.',
    'Nein! Und was hat er gesagt?',
    'Ihr hattet auch so viele Zucchini?',
    'Weißt du noch, damals am See?',
    'Ich fange im Frühjahr mit dem Zaun an. Bestimmt.',
    'Wer hat den Kartoffelsalat gemacht?',
    'Unsere Tochter lernt jetzt Trompete.',
    'Der Maulwurf und ich, wir reden wieder.',
    'So lange saßen wir ewig nicht zusammen.',
    'Ich sag’s dir, Rindenmulch.',
    'Und das passt alles in den Kofferraum?',
    'Bei uns blüht noch gar nichts.',
    'Kommt ihr am Sonntag mit wandern?',
    'Hier könnte man auch mal heiraten.',
  ];
  const SPAET = [
    'Hört mal, wie still es ist.',
    'Schau, der Große Wagen!',
    'Noch fünf Minuten. Wirklich.',
    'Bei dem Licht sehen alle gut aus.',
    'War das eine Fledermaus?',
  ];
  // (south of the equator nobody sees the Plough in the evening)
  const SUED = SPAET.map(t => (/Große Wagen/.test(t) ? 'Schau, das Kreuz des Südens!' : t));
  const WINTER = [
    'Riecht nach Zimt!',
    'Meine Nase ist schon rot, oder?',
    'Rück näher ans Feuer.',
    'Wer hat denn den Schneemann gebaut?',
    'Noch ein Becher, dann geht’s heim.',
  ];
  const KINDER = [
    'Fang mich doch!',
    'Noch mal!',
    'Ich bin zuerst!',
    'Gibt’s noch Kuchen?',
    'Darf ich noch aufbleiben?',
    'Guck mal, was ich kann!',
  ];
  function wahl(L, R, war) {
    const frei = L.filter(t => !war.has(t)),
      t = (frei.length ? frei : L)[Math.floor(R() * (frei.length || L.length))];
    war.add(t);
    return t;
  }
  function vonOrt(q) {
    const s = String(q.art || '');
    if (ORT[s]) return ORT[s];
    // (the more precise word later in the list wins over „…beet“)
    let L = null;
    for (const [r, k] of ART) if (r.test(s)) L = ORT[k];
    return L;
  }
  function satz(anlass, m = {}, R = Math.random, war = new Set()) {
    const a = m.a || {};
    if (anlass === 'ort') return m.ort ? wahl(vonOrt(m.ort) || KEINER, R, war) : null;
    if (anlass === 'staunt') return wahl(R() < 0.5 && m.ort && vonOrt(m.ort) ? vonOrt(m.ort) : STAUNT, R, war);
    if (anlass === 'bringt') return BRINGT[m.was] ? wahl(BRINGT[m.was], R, war) : null;
    if (anlass === 'plausch')
      return wahl(
        a.kind ? KINDER : m.winter ? WINTER : m.spaet && R() < 0.5 ? (m.sued ? SUED : SPAET) : PLAUSCH,
        R,
        war
      );
    if (anlass === 'hallo') {
      if (m.winter && R() < 0.5) return wahl(W.halloWinter, R, war);
      if (R() < 0.3 && (m.wie === 'auto' || m.wie === 'rad')) return wahl(m.wie === 'auto' ? (m.strasse ? W.halloStrasse : W.halloAuto) : W.halloRad, R, war); // prettier-ignore
      return wahl(W.hallo, R, war);
    }
    if (anlass === 'singt') return m.g === 'f' ? 'Hoch soll sie leben!' : 'Hoch soll er leben!';
    if (anlass === 'rede')
      return [
        'Liebe alle, ich mache es kurz.',
        'Damals war hier nur Wiese. Und ein Maulwurf.',
        `Kurz gesagt: auf ${m.star || 'uns alle'}!`,
      ][m.i || 0];
    if (anlass === 'foto')
      return ['Alle mal herschauen!', 'Noch enger zusammen!', 'Und jetzt ein verrücktes!'][m.i || 0];
    if (anlass === 'fotoWarte') return `Wartet, ${m.name} fehlt noch!`;
    if (anlass === 'ruft') return wahl([`${m.name}, hol dir auch was!`, `${m.name}, es ist noch genug da!`, `Hat ${m.name} schon was gegessen?`], R, war); // prettier-ignore
    if (anlass === 'heiss') return m.d > 2 ? 'Kalt! Ganz kalt!' : m.d > 1.1 ? 'Wärmer … wärmer!' : 'Heiß! Heiß!';
    if (anlass === 'zettel') return m.ort ? `Der nächste Hinweis: ${m.ort.name}!` : null;
    if (anlass === 'film') return ['Psst, es geht los!', 'Wer hat das ganze Popcorn gegessen?'][m.i || 0];
    if (anlass === 'zelt') return ['Welche Stange ist A und welche B?', 'Da sind drei Heringe übrig. Egal.'][m.i || 0];
    return W[anlass] ? wahl(W[anlass], R, war) : null;
  }
  // the host speaks to somebody: what he is about just now, what he misses
  function anWirt(a, F, R = Math.random, war = new Set()) {
    const L = [],
      T = a.tun || {};
    if (a.zust === 'grillt' && F.D && F.D.kessel) L.push(F.fertig > 0 ? 'Hol dir eine Schüssel!' : 'Das braucht noch. Magst du mal rühren?', 'Das Geheimnis sind die Zwiebeln.'); // prettier-ignore
    else if (a.zust === 'grillt') L.push(F.rost.length ? 'Noch zwei Minuten, dann sind sie durch.' : 'Erst die Glut, dann die Wurst.', 'Willst du mal wenden?'); // prettier-ignore
    else if (a.zust === 'wartet' && T.S && T.S.art === 'klo') L.push('Dauert das immer so lange?', 'Ich war vor dir da!');
    else if (a.zust === 'wartet') L.push('Was könnt ihr empfehlen?', 'Ist noch genug da?');
    else if (a.pose === 'doest') L.push('Hm? Ich habe nicht geschlafen.');
    else if (a.kind) L.push('Spielst du mit?', 'Darf ich auf die Schaukel?', 'Ich hab einen Käfer gefunden!');
    else if (a.zust === 'sitzt' && a.teller) L.push('Das schmeckt!', 'Den Rezeptzettel hätte ich gern.');
    else if (a.zust === 'sitzt') L.push('Setz dich doch dazu!', 'Hier sitzt man richtig gut.', 'Ich stehe heute nicht mehr auf.');
    else if (T.ort) L.push(...(vonOrt(T.ort) || KEINER));
    else L.push('Schön, dass wir hier sind.', 'Zeigst du uns den Garten?', 'Kann ich etwas helfen?', 'Euer Garten wird jedes Mal schöner.'); // prettier-ignore
    if (a.hunger > 0 && F.grill && !F.mess.grill.wer.has(a.i)) L.push('Es riecht schon so gut!');
    if (F.mess.sitz.ohneWer.has(a.i) && a.zust !== 'sitzt') L.push('Ein paar Stühle mehr wären nicht schlecht.');
    if (F.min > a.blase - 8 && !F.klos.length && !F.N.W.wc && !a.kind) L.push('Wo ist denn hier das stille Örtchen?');
    if (F.regen) L.push('Nur Wasser von oben, das trocknet wieder.');
    return wahl(L, R, war);
  }
  return { satz, anWirt, ORT, W, BRINGT, vonOrt };
})();
if (typeof window !== 'undefined') window.GBGAWORTE = GBGAWORTE;
