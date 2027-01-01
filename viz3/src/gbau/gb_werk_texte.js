// ===================== echt-bauen werkplan: what is said at every step of building (GBWTEXT, pure) =====================
// Falko, 22.12.2026: „… muss mir als Laien helfen … Stück für Stück gut dokumentiert.“ One function per step: it gets the numbers of this
// very building from gbau/gb_werk.js and returns { titel, was, achten, fehler, sicher, werkzeug, material } – German, in the tone of
// gbau/gb_wg_plan.js: as a good carpenter shows it to a beginner – what is done, how one sees that it is right, the usual mistake. No
// invented standards; what the model does not draw is said („nicht gezeichnet“). Left and right: standing in the house, facing the door.
export const GBWTEXT = (() => {
  const de = (v, d = 2) => {
      const s = (+v).toFixed(d);
      return (d ? s.replace(/0+$/, '').replace(/\.$/, '') : s).replace('.', ',');
    },
    m = v => de(v) + ' m',
    cm = v => de(v * 100, Math.abs(v * 100 - Math.round(v * 100)) < 0.06 || v > 0.2 ? 0 : 1) + ' cm',
    grad = v => de(v, Math.abs(v - Math.round(v)) < 0.06 ? 0 : 1) + '°',
    WORT = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'],
    // 2 → „zwei“; above twelve digits (one: the sentence decides between „ein“, „eine“, „einen“)
    zahl = n => (n >= 2 && n <= 12 ? WORT[n] : String(n)),
    Zahl = n => {
      const s = zahl(n);
      return s[0].toUpperCase() + s.slice(1);
    },
    stk = (n, ein, viele) => (n === 1 ? ein : zahl(n) + ' ' + viele),
    kg = v =>
      v >= 1000
        ? de(v / 1000, 1) + ' t'
        : (v >= 100 ? Math.round(v / 10) * 10 : v >= 20 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v))) + ' kg',
    m3 = v => de(v, v < 0.095 ? 2 : 1) + ' m³',
    und = L => L.join(', ').replace(/, ([^,]*)$/, ' und $1'),
    auf = (v, s) => Math.ceil(v / s - 1e-9) * s;
  const BAND = 'Maßband',
    WW = 'Wasserwaage',
    AS = 'Akkuschrauber',
    SAEGE = 'Akku-Kreissäge',
    WINKEL = 'Winkel',
    LEITER = 'Leiter',
    ZWINGEN = 'Schraubzwingen';
  // titel, was, achten, fehler, sicher, werkzeug, material
  const S = (titel, was, achten, fehler, sicher, werkzeug, material) => ({
    titel,
    was,
    achten,
    fehler,
    sicher: sicher || '',
    werkzeug,
    material: material || [],
  });
  const T = {};
  // ---------------------------------------------------------------- preparing ----------------------------------------------------------------
  // c: { das, w, d, lfm, liste }
  T.vorbereiten = c =>
    S(
      'Platz prüfen, Holz sortieren',
      `${c.das} braucht ${de(c.w)} × ${m(c.d)}, dazu ringsum einen guten Meter zum Arbeiten. Zwei Böcke aufstellen und das Holz nach Querschnitt sortiert auf Kanthölzer legen, damit es trocken und gerade bleibt${c.lfm > 5 ? `, zusammen rund ${de(c.lfm, 0)} m` : ''}. Akkus und Powerstation laden, denn am Platz gibt es keinen Strom.`,
      'An jeder Kante entlangschauen. Gerade Stücke werden Pfosten und Sparren, krumme sägt man zu kurzen Riegeln.',
      'Frisch gesägtes Holz gleich verbauen. Es schwindet und verdreht sich, alles Tragende erst unter 20 % Holzfeuchte trocknen lassen.',
      'Vorher klären, ob unter dem Platz eine Leitung liegt.',
      [BAND, 'zwei Böcke', 'Holzfeuchte-Messgerät', 'Powerstation'],
      c.liste
    );
  // c: { an, w, d, diag, pfloecke, bretter, schnur }
  T.schnurgeruest = c =>
    S(
      'Schnurgerüst spannen',
      c.an
        ? `Die Hauswand ist die hintere Linie: Dort die Breite von ${m(c.w)} anzeichnen. Vorn an beiden Ecken Pflöcke einschlagen und Bretter waagerecht daran schrauben, knapp einen Meter außerhalb, damit sie beim Graben stehen bleiben. Die Schnüre rahmen genau ${de(c.w)} × ${m(c.d)} ein.`
        : `An jeder Ecke Pflöcke einschlagen und zwei Bretter waagerecht daran schrauben, knapp einen Meter außerhalb, damit sie beim Graben stehen bleiben. Die Schnüre rahmen genau ${de(c.w)} × ${m(c.d)} ein. Wo sie über die Bretter laufen, eine Kerbe sägen, dann lassen sie sich aushängen und wiederfinden.`,
      `Beide Diagonalen sind gleich lang, hier ${m(c.diag)}. Dann ist das Rechteck wirklich rechtwinklig.`,
      'Nur die vier Seiten messen. Auch ein schiefes Viereck hat vier richtige Seiten.',
      '',
      ['Hammer', BAND, WW, 'Schlauchwaage'],
      [`${c.pfloecke} Pflöcke`, `${c.bretter} Brettstücke, 70 cm`, `${auf(c.schnur, 5)} m Maurerschnur`]
    );
  // ---------------------------------------------------------------- foundations ----------------------------------------------------------------
  // c: { n, kante, tief, m3, karren, an }
  T.graben = c =>
    S(
      `${c.n} Löcher graben`,
      `Schnüre aushängen, an jedem Punkt ein Quadrat von ${de(c.kante * 100, 0)} × ${cm(c.kante)} abstechen und ${cm(c.tief)} tief graben, bis in den gewachsenen Boden. So tief friert es hier nicht. Zusammen sind das rund ${m3(c.m3)} Erde, etwa ${c.karren} Schubkarren.`,
      'Die Löcher sind unten so breit wie oben, die Sohle ist fest und ohne lose Erde.',
      'Zu flach aufhören, weil es mühsam wird. Gefriert der Boden unter dem Fundament, hebt er es an, und im Frühjahr sitzt alles schief.',
      c.an
        ? 'Am Haus immer nur ein Loch offen haben und gleich füllen, sonst gibt der Boden unter der alten Wand nach.'
        : 'Offene Löcher abdecken, wenn ihr geht.',
      ['Spaten', 'Handbagger oder Erdbohrer', 'Schubkarre'],
      ['Plane für den Aushub']
    );
  // c: { lagen, unter, m3 }
  T.schotter = c =>
    S(
      'Schotter einstampfen',
      `Schotter in Lagen von 15 cm einfüllen und jede feststampfen, bevor die nächste kommt: ${zahl(c.lagen)} Lagen je Loch, bis ${cm(c.unter)} unter den Rasen. Durch Schotter läuft das Wasser ab, deshalb kann unter dem Stein nichts gefrieren und drücken.`,
      'Der Stampfer klingt am Ende hell und hinterlässt keinen Abdruck mehr.',
      'Alles auf einmal einfüllen. Oben fühlt es sich fest an, unten setzt es sich erst unter dem fertigen Haus.',
      'Feste Schuhe tragen, der Stampfer ist schwer.',
      ['Handstampfer', 'Schaufel', 'Schubkarre'],
      [`rund ${de(c.m3 * 1.7, 1)} t Schotter 0–32`]
    );
  // c: { n, mass, kg, ueber }
  T.steine = c =>
    S(
      `${c.n} Fundamentsteine setzen`,
      `Schnüre wieder einhängen und mit den vier Ecksteinen beginnen: ${c.mass}, je ${kg(c.kg)}. In 3 cm Splitt legen und mit dem Gummihammer klopfen, bis jeder ${cm(c.ueber)} aus dem Boden schaut. ${c.n > 4 ? 'Danach die Steine dazwischen, zum Schluss' : 'Zum Schluss'} ringsum mit Erde anfüllen.`,
      'Von der Schnur bis zum Stein ist es überall gleich weit, höchstens 3 mm Unterschied. Die Latte über zwei Steinen liegt waagerecht.',
      'Die Höhe von Stein zu Stein weitergeben. Kleine Fehler summieren sich, es gilt immer die Schnur.',
      'Zu zweit und aus den Knien heben.',
      ['Gummihammer', WW, 'Latte 2 m', 'Zollstock'],
      [`${c.n} Betonsteine ${c.mass}`, `${Math.max(1, Math.ceil((c.n * 0.0048 * 1600) / 25))} Sack Splitt 2–5`]
    );
  T.schraubAnsetzen = c =>
    S(
      `${c.n} Punkte vorbohren`,
      `Von den Schnüren herunterloten und jeden der ${c.n} Punkte mit einem Hering markieren. Dort mit dem Erdbohrer 25 cm tief vorbohren. So bleibt die Schraube auf ihrem Platz und wandert beim Drehen nicht weg.`,
      'Vom ersten Hering zum letzten geschaut decken sich alle einer Reihe.',
      'Gegen einen Stein andrehen. Erst mit der Brechstange lockern, sonst steht die Schraube schief.',
      'Schraubfundamente reichen 80 cm tief. Ohne Leitungsauskunft nicht anfangen.',
      ['Erdbohrer', 'Brechstange', 'Lot', BAND],
      [`${c.n} Heringe`]
    );
  T.schraubDrehen = c =>
    S(
      `${c.n} Schraubfundamente eindrehen`,
      `Die Schraube lotrecht ansetzen und eine Stange durch den Kopf stecken. Zwei gehen im Kreis, der Dritte hält die Wasserwaage an den Schaft. Drehen, bis der Kopf ${cm(c.ueber)} aus dem Boden schaut, zuerst die vier Ecken.`,
      'Gegen Ende dreht es sich deutlich schwerer. Dann trägt der Boden, und alle Köpfe stehen gegen die Schnur gemessen gleich hoch.',
      'Zurückdrehen, um die Höhe zu verbessern. Das lockert die Erde, lieber die anderen etwas tiefer drehen.',
      '',
      ['Drehstange 1,5 m', WW, 'Schlauchwaage'],
      [`${c.n} Schraubfundamente, 80 cm lang`]
    );
  T.plattenBett = c =>
    S(
      `${c.n} Kiesbetten anlegen`,
      `An jedem Punkt die Grasnarbe abheben, 60 × 60 cm und 25 cm tief. Schotter in zwei Lagen feststampfen, darauf 4 cm Splitt abziehen. Das Bett steht am Ende ${cm(c.ueber)} über dem Rasen, damit kein Wasser darin stehen bleibt.`,
      'Der Schuh drückt keine Mulde mehr hinein, und die Latte liegt über je zwei Betten waagerecht.',
      'Die Platten auf Mutterboden legen. Er ist weich und voller Wurzeln und gibt an jeder Ecke anders nach.',
      '',
      ['Spaten', 'Schubkarre', 'Handstampfer', 'Abziehlatte'],
      [`rund ${de(c.n * 0.36 * 0.29 * 1.7, 1)} t Schotter und Splitt`]
    );
  T.plattenLegen = c =>
    S(
      `${c.n} Gehwegplatten legen`,
      `Zuerst die vier Eckplatten genau unter die Schnurkreuzung: 50 × 50 × 5 cm, je ${kg(c.kg)}. Ablegen, nicht schieben, und mit dem Gummihammer festklopfen. Die übrigen folgen zwischen den Schnüren, alle Oberkanten 12 cm über dem Boden.`,
      'Keine Platte kippelt, wenn jemand auf eine Ecke tritt.',
      'Eine zu tiefe Platte mit Holz unterlegen. Aufnehmen und Splitt darunter geben.',
      'Zu zweit kanten, Finger nie darunter.',
      ['Gummihammer', WW, 'Latte 2 m'],
      [`${c.n} Gehwegplatten 50 × 50 × 5`]
    );
  // c: { w, d, m3, karren }
  T.plattenGrund = c =>
    S(
      'Baugrube ausheben und schottern',
      `Auf ${de(c.w)} × ${m(c.d)} den Boden 35 cm tief ausheben, das sind ${m3(c.m3)} oder etwa ${c.karren} Schubkarren. Darauf 20 cm Schotter in zwei Lagen feststampfen. Er lässt Wasser durch und trägt später die Platte.`,
      'Unter der Abziehlatte schaut nirgends mehr als ein Zentimeter Licht durch.',
      'Den Mutterboden drinlassen. Er verrottet weiter, und die Platte reißt.',
      'Bohlen für die Schubkarre auslegen, volle Karren kippen auf weichem Rasen.',
      ['Spaten', 'Schaufel', 'Schubkarre', 'Handstampfer', 'Abziehlatte'],
      [`rund ${de(c.w * c.d * 0.2 * 1.7, 1)} t Schotter 0–32`]
    );
  T.plattenSchalung = c =>
    S(
      'Einschalen, Matte einlegen',
      `Schalbretter ringsum aufstellen und außen mit Pflöcken stützen, die Oberkante 12 cm über dem Rasen. Folie hineinlegen, darauf die Baustahlmatte auf Abstandhalter. Der Stahl liegt 3 cm über der Folie und hält die Platte später zusammen.`,
      `Die Bretter sind ringsum waagerecht, beide Diagonalen messen ${m(c.diag)}.`,
      'Die Matte direkt auf die Folie legen. Dort hält sie nichts und rostet.',
      'Die Drahtenden sind scharf, Handschuhe tragen.',
      ['Hammer', AS, WW, 'Bolzenschneider'],
      [
        `${auf(2 * (c.w + c.d), 1)} m Schalbrett`,
        `${auf(c.w * c.d * 1.15, 1)} m² Folie`,
        `${auf(c.w * c.d * 1.1, 1)} m² Baustahlmatte`,
      ]
    );
  T.plattenGiessen = c =>
    S(
      'Betonplatte gießen',
      `Die Platte braucht ${m3(c.m3)} Beton, rund ${de(c.m3 * 2.35, 1)} t. ${c.m3 > 0.6 ? 'So viel fertig gemischt liefern lassen, von Hand schafft man es nicht in einem Zug.' : 'Von Hand mischen: ein Teil Zement, vier Teile Kies, wenig Wasser.'} Hinten anfangen, Feld für Feld verteilen, mit einer Latte stochern und über die Schalbretter abziehen.`,
      'Beim Stochern steigen keine Blasen mehr auf, und die Oberfläche ist geschlossen.',
      'Zu viel Wasser. Der Beton läuft dann schön, wird aber nie richtig fest.',
      'Frischer Beton ätzt. Gummistiefel und Handschuhe tragen, Spritzer sofort abwaschen.',
      ['Schaufel', 'Schubkarre', 'Abziehlatte 3 m', 'Glättkelle'],
      [`${m3(c.m3)} Beton`, 'Folie zum Abdecken']
    );
  T.ausschalen = () =>
    S(
      'Beton reifen lassen, ausschalen',
      'Die Platte mit Folie abdecken und feucht halten. Nach zwei Tagen die Bretter abnehmen und ringsum mit Erde anfüllen. Die Wände erst nach etwa einer Woche daraufstellen, so lange braucht der Beton, bis er richtig trägt.',
      'Die Kanten sind glatt, ein Nagel ritzt keine Spur mehr hinein.',
      'Die Platte in der Sonne offen liegen lassen. Sie trocknet, bevor sie hart wird, und bekommt feine Risse.',
      '',
      ['Hammer', 'Nageleisen', 'Schaufel']
    );
  // ---------------------------------------------------------------- the floor ----------------------------------------------------------------
  // c: { n, l, punkte, fund }
  T.lagerholz = c =>
    S(
      `${Zahl(c.n)} Lagerhölzer legen`,
      `${c.fund === 'beton' ? 'Unter jedes Holz einen Streifen' : 'Auf jedes Fundament ein Stück'} Dachpappe, damit das Holz keine Feuchte aus dem Stein zieht. Darauf ${zahl(c.n)} Kanthölzer 8 × 5 cm, je ${m(c.l)} lang, quer zum Haus: das erste genau nach der hinteren Schnur, die anderen parallel. ${c.fund === 'schraub' ? 'Auf die Kopfplatten schrauben.' : 'Mit Winkeln im Beton verdübeln.'} Danach die Schnüre und ihre Böcke abbauen.`,
      'Überall waagerecht, und beide Diagonalen stimmen am Holz wieder überein.',
      'Holz direkt auf den Beton legen. Es fault von unten, wo man es nie sieht.',
      '',
      [AS, 'Akkubohrer mit Steinbohrer', WW, BAND],
      [
        `${c.n} Kanthölzer 8 × 5, ${m(c.l)}`,
        'Dachpappe',
        `${c.punkte} Winkel${c.fund === 'schraub' ? '' : ' mit Dübeln'}`,
      ]
    );
  // c: { n, l, ab, kreuze, ver }
  T.bodenbalken = c =>
    S(
      `${Zahl(c.n)} Bodenbalken verlegen`,
      `Quer über die Lagerhölzer ${zahl(c.n)} Balken 6 × 5 cm, je ${m(c.l)} lang, alle ${cm(c.ab)} einer, von Mitte zu Mitte gemessen. Zuerst die beiden äußeren, dazwischen eine Schnur. Jede Kreuzung bekommt eine Schraube.${c.ver > 0 ? ` Die Balken laufen ${m(c.ver)} weit unter die Veranda durch.` : ''}`,
      'Eine lange Latte quer über alle Balken berührt jeden. Wo Luft ist, ein Plättchen unterlegen.',
      'Den Abstand zwischen den Kanten messen statt von Mitte zu Mitte. Am Ende geht die Teilung nicht auf.',
      '',
      [BAND, AS, 'Latte 2 m', 'Schnur'],
      [`${c.n} Kanthölzer 6 × 5, ${m(c.l)}`, `${c.kreuze} Schrauben 6 × 90`, 'Drahtgitter gegen Mäuse, wer mag']
    );
  // c: { n, b, balken, m2 }
  T.dielen = c =>
    S(
      `${c.n} Dielen verschrauben`,
      `An der hinteren Außenkante beginnen, die Feder zeigt nach vorn. Jede Diele mit Schlagholz und Hammer dicht antreiben und auf jedem Balken zweimal schrauben. ${c.n} Reihen zu ${cm(c.b)} füllen den Boden bis unter die späteren Wände.`,
      'Alle fünf Reihen links und rechts den Rest bis zur Vorderkante messen. Ist er gleich, liegen die Dielen gerade.',
      'Mit dem Hammer direkt auf die Feder schlagen. Sie splittert, und die nächste Diele schließt nicht.',
      '',
      [AS, 'Hammer', 'Schlagholz', SAEGE],
      [`${de(c.m2 * 1.1, 1)} m² Dielen 27 mm mit Verschnitt`, `rund ${auf(c.n * c.balken * 2, 50)} Schrauben 4,5 × 60`]
    );
  T.steinboden = c =>
    S(
      'Steinboden verlegen',
      `Zuerst wasserfest verleimte Tafeln auf die Balken schrauben, denn Naturstein bricht, wenn er frei von Balken zu Balken liegt. Darauf ${c.n} Reihen Platten, hinten beginnend, mit dem Gummihammer anklopfen. Die Fugen später mit Sand füllen.`,
      'Jede Platte klingt beim Klopfen voll. Klingt sie hohl, liegt sie nicht satt auf.',
      'In der Raummitte anfangen. An der hinteren Außenkante beginnen, dort steht gleich die Schwelle.',
      'Beim Schneiden: Staubmaske, Brille, Gehörschutz.',
      ['Gummihammer', WW, 'Trennschleifer', AS],
      [`${de(c.m2, 1)} m² Natursteinplatten`, `${de(c.m2, 1)} m² Tafeln 21 mm (nicht gezeichnet)`]
    );
  // ---------------------------------------------------------------- walls ----------------------------------------------------------------
  // c: { k: 'h' | 'l' | 'r' | 'v', name, l (length), lp (posts), np, nr, kg, oeff: [„ein Fenster 80 × 90 cm“ …], bruest, diag, glas, innen
  //      (it lies on the floor), hoch (higher than the opposite wall), schalung (m² of boards put on at once), lfm }
  T.wandBauen = c => {
    const rie = c.nr ? ` und ${c.nr === 1 ? 'einem Riegel' : zahl(c.nr) + ' Riegeln'}` : '',
      X = {
        h: [
          `${c.hoch > 0 ? `Die Rückwand ist ${cm(c.hoch)} höher als die Vorderwand, damit das Dach vom Haus weg fällt. ` : ''}Auf dem fertigen Boden Schwelle und Rähm nebeneinanderlegen und alle ${zahl(c.np)} Pfosten auf beiden zugleich anzeichnen, so stehen sie später genau senkrecht. Dann die Hölzer auseinanderziehen, die Pfosten 7 × 7 cm, je ${m(c.lp)} lang, dazwischenlegen und durch Schwelle und Rähm verschrauben${c.nr ? `, zuletzt ${c.nr === 1 ? 'den Riegel' : `die ${zahl(c.nr)} Riegel`} einsetzen` : ''}.`,
          `Der liegende Rahmen misst über Kreuz beide Male ${m(c.diag)}. Erst dann die Schrauben ganz anziehen.`,
          'Zu nah am Holzende schrauben. Der Pfosten reißt auf, drei Zentimeter Abstand halten und vorbohren.',
        ],
        l: [
          `Die Seitenwand steht zwischen Rück- und Vorderwand und ist deshalb nur ${m(c.l)} lang, mit ${zahl(c.np)} Pfosten zu ${m(c.lp)}${rie}. ${c.innen ? 'Wieder auf dem Boden des Hauses zusammenbauen.' : 'Neben dem Haus auf Kanthölzern zusammenbauen.'}`,
          `Über Kreuz zweimal ${m(c.diag)}, und mit der Hand darübergestrichen steht nirgends ein Holz vor.`,
          'Die Länge nur aus dem Plan nehmen. Am Boden nachmessen, wo die Wand stehen wird, dann erst sägen.',
        ],
        r: [
          `Das Gegenstück zur linken Wand: ${m(c.l)} lang, mit ${zahl(c.np)} Pfosten${rie}. ${c.innen ? 'Der Platz auf dem Boden reicht noch.' : 'Auf dem Boden ist kein Platz mehr, also daneben auf Kanthölzern.'} Die Maße mit einer Latte von der ersten Wand übertragen, das ist genauer als jeder Zollstock.`,
          'Schwelle und Rähm sind auf den Millimeter gleich lang.',
          'Die Wand spiegelverkehrt bauen. Vorher „oben“ und „außen“ mit Kreide auf den Rahmen schreiben.',
        ],
        v: [
          `Die Vorderwand trägt die Tür: ${m(c.l)} lang, mit ${zahl(c.np)} Pfosten${rie}${c.hoch > 0 ? `, ${cm(c.hoch)} höher als die Rückwand, damit das Dach Gefälle bekommt` : ''}. Die Schwelle endet links und rechts der Tür, dort steht je ein Pfosten.`,
          `Jede Öffnung ist ringsum 1 cm größer als das, was hineinkommt. Der Rahmen misst über Kreuz zweimal ${m(c.diag)}.`,
          'Die Türöffnung zu knapp bauen. Im Herbst quillt das Holz, und die Tür klemmt bis zum Frühjahr.',
        ],
      }[c.k];
    return S(
      `${c.name} liegend zusammenbauen`,
      X[0] +
        (c.oeff.length
          ? ` ${c.k === 'v' ? 'Dazu kommt Platz für' : 'Frei bleibt Platz für'} ${und(c.oeff)}, darüber ein Sturz${c.bruest ? ', darunter ein Riegel' : ''}.`
          : '') +
        (c.schalung ? ' Hinter diese Wand kommt später niemand mehr: Ihre Bretter gleich im Liegen anschrauben.' : ''),
      X[1],
      X[2],
      '',
      [AS, WINKEL, BAND, SAEGE, ZWINGEN],
      [
        `${de(c.lfm, 0)} m Kantholz 7 × 7${c.glas ? ', gehobelt und zweimal gestrichen' : ''}`,
        `${c.np * 4 + c.nr * 4} Schrauben 6 × 140`,
        ...(c.schalung ? [`${de(c.schalung, 1)} m² Bretter`] : []),
      ]
    );
  };
  // c: { k, name, kg, haus (it stands at a house), stuetzen, licht, l, h, anker, nk }
  T.wandStellen = c => {
    const X = c.haus
      ? [
          `Den Rahmen, rund ${kg(c.kg)}, gemeinsam über die Schwelle aufrichten und an die Hauswand schieben, dazwischen ein Fugenband. Alle 60 cm ein Anker, oben, in der Mitte und unten. Die Schwelle in jeden Bodenbalken schrauben.`,
          'Die Anker sitzen in den Ständern der Hauswand. In Brettern allein hält keiner.',
          'Den Rahmen ohne Fuge anpressen. Alt und Neu bewegen sich verschieden, das Band nimmt es auf.',
          'Zu viert aufrichten, einer gibt das Kommando.',
        ]
      : {
          h: [
            `Der Rahmen wiegt rund ${kg(c.kg)}. Einer hält mit dem Fuß die Schwelle, die anderen heben am Rähm an und gehen Hand über Hand nach vorn, bis er steht. Sofort zwei schräge Stützen an Pflöcke schrauben, dann die Schwelle bündig mit der Dielenkante in jeden Bodenbalken.`,
            'Die Wasserwaage steht an zwei Pfosten senkrecht, von vorn und von der Seite. Erst dann die Stützen festziehen.',
            'Loslassen, bevor beide Stützen sitzen. Ein Windstoß genügt.',
            'Niemand steht dort, wohin die Wand fallen kann.',
          ],
          l: [
            `Den Rahmen, rund ${kg(c.kg)}, aufrichten, an die Rückwand schieben und die Ecke oben, in der Mitte und unten verschrauben. Das freie Ende hält eine Stütze nach außen.`,
            'Die Ecke schließt oben wie unten ohne Spalt, beide Rähme liegen auf einer Höhe.',
            'Nur unten verschrauben. Oben klafft die Ecke, sobald das Dach drückt.',
            'Die Stützen der Rückwand bleiben dran, auch wenn sie im Weg sind.',
          ],
          r: [
            'Gegenüber genauso: aufrichten, an die Rückwand schrauben, eine Stütze ans freie Ende. Jetzt steht ein U, das nach vorn offen ist.',
            `Vorn zwischen den Seitenwänden sind es oben und unten gleich viel, hier ${m(c.licht)}.`,
            'Die Stütze nach innen stellen. Dort wird gleich die Vorderwand zusammengebaut.',
            '',
          ],
          v: [
            `Der letzte Rahmen, rund ${kg(c.kg)}, schließt den Kasten. Aufrichten, vor die beiden Seitenwände stellen und an den Ecken verschrauben. Eine eigene Stütze braucht er nicht, die Nachbarn halten ihn.`,
            'In der Türöffnung liegt keine Schwelle, und sie ist oben so breit wie unten.',
            'Eine klaffende Ecke mit der Schraube zuziehen. Erst mit der Zwinge schließen, dann schrauben.',
            'Finger weg von den Ecken, wenn der Rahmen kommt.',
          ],
        }[c.k];
    return S(
      `${c.name} aufrichten`,
      X[0],
      X[1],
      X[2],
      X[3],
      [WW, AS, ...(c.haus ? ['Akkubohrer mit Steinbohrer', 'Ortungsgerät'] : c.stuetzen ? ['Hammer'] : [ZWINGEN])],
      c.haus
        ? [`${c.anker} Anker M10 mit Scheibe`, `${auf(2 * c.h + c.l, 1)} m Fugendichtband`]
        : [
            `${c.nk} Schrauben 8 × 120`,
            ...(c.stuetzen
              ? [`${c.stuetzen === 1 ? 'eine Latte' : zahl(c.stuetzen) + ' Latten'} als Stütze, dazu Pflöcke`]
              : []),
          ]
    );
  };
  // c: { n (walls with a diagonal), diag }
  T.aussteifen = c =>
    S(
      'Ausrichten und aussteifen',
      `Oben am Rähm über Kreuz messen und den Kasten mit einem Spanngurt ziehen, bis beide Diagonalen ${m(c.diag)} messen. Dann innen in ${c.n === 4 ? 'jede Wand' : zahl(c.n) + ' Wände'} eine Latte schräg von der Schwelle zum Rähm schrauben. Jetzt dürfen die äußeren Stützen weg.`,
      'Kräftig an einer Ecke rütteln: Das ganze Gerüst bewegt sich als ein Stück, unten gibt nichts nach.',
      'Sich auf die Bretter verlassen. Eine Bretterwand hält kaum im Winkel: Vor dem Verschalen je Wand ein Windrispenband einziehen, es ist nicht gezeichnet.',
      '',
      [BAND, 'Spanngurt', AS, WW],
      [`${zahl(c.n)} Latten`, `${c.n} Windrispenbänder 40 × 2 (bleiben drin)`]
    );
  // c: { n, l, ver }
  T.verandaPfosten = c =>
    S(
      `${Zahl(c.n)} Verandapfosten stellen`,
      `Zuerst die vorderste Diele auf die Bodenbalken schrauben, ${m(c.ver)} vor der Vorderwand. Auf ihr stehen die Pfosten 9 × 9 cm, je ${m(c.l)} lang. Unten zwei Winkel, dazu je zwei Latten als Stützen, quer zueinander.`,
      'Eine Schnur vom ersten zum letzten Pfosten berührt alle. In beide Richtungen stehen sie im Lot.',
      'Einen Pfosten zwischen zwei Balken stellen. Unter der Diele fehlt dann der Halt: Dort ein Füllholz dazwischensetzen.',
      '',
      [SAEGE, WW, AS, 'Schnur'],
      [`${c.n} Pfosten 9 × 9, ${m(c.l)}`, `${c.n * 2} Winkel`, `${c.n * 2} Latten als Stützen`]
    );
  // c: { l, kg, fuss, lf, n }
  T.verandaRaehm = c =>
    S(
      c.fuss ? 'Verandarähm und Fußpfetten auflegen' : 'Verandarähm auflegen',
      `Das Rähm 9 × 12 cm, ${m(c.l)} lang und rund ${kg(c.kg)} schwer, zu zweit auf die Pfosten heben und mit Winkeln verschrauben. ${c.fuss ? `Links und rechts verbindet je eine Fußpfette von ${m(c.lf)} das Rähm mit dem Haus. Auf ihnen stehen später die Sparren über der Veranda.` : 'Auf ihm liegen später die vorderen Enden der Sparren.'}`,
      c.fuss
        ? 'Rähm, Fußpfetten und Hauswand liegen oben in einer Ebene. Die Latte zeigt es.'
        : 'Das Rähm ist waagerecht und läuft genau parallel zur Vorderwand.',
      'Nur von oben mit einer Schraube halten. Der Wind hebt am Verandadach, Winkel halten es unten.',
      'Auf zwei Böcken stehen, nicht auf der letzten Leitersprosse.',
      ['zwei Böcke', AS, 'Latte 2 m', ZWINGEN],
      [
        `1 Kantholz 9 × 12, ${m(c.l)}`,
        ...(c.fuss ? [`2 Kanthölzer 9 × 12, ${m(c.lf)}`] : []),
        `${c.n * 2 + (c.fuss ? 8 : 0)} Winkel`,
      ]
    );
  // ---------------------------------------------------------------- the roof's frame ----------------------------------------------------------------
  // c: { l, latte (a batten on their heads), schraeg }
  T.giebelpfosten = c =>
    S(
      'Zwei Giebelpfosten stellen',
      `Auf die Mitte beider Giebelwände kommt ein Pfosten 7 × 7 cm, ${cm(c.l)} hoch. Er gibt die Firsthöhe vor. ${c.latte ? 'Oben verbindet eine Latte beide Köpfe: An ihr finden die Sparren gleich Halt.' : 'Eine Schnur von Kopf zu Kopf zeigt die Firstlinie.'}`,
      `Vom Kopf bis zu beiden Traufkanten sind es gleich viel, je ${m(c.schraeg)}.`,
      'Die Mitte schätzen. Zwei Zentimeter daneben, und kein Sparrenpaar passt mehr zusammen.',
      '',
      [BAND, WW, AS, LEITER],
      [`2 Pfosten 7 × 7, ${cm(c.l)}`, '4 Winkel', ...(c.latte ? ['1 Latte'] : ['Schnur'])]
    );
  // c: { paar, q, l, neig, n, steig, flach, rueck, glas, auf („beide Rähme“) }
  T.sparrenSaegen = c =>
    S(
      c.paar ? 'Ein Musterpaar sägen' : 'Den Mustersparren sägen',
      c.paar
        ? `Erst nur zwei Sparren sägen, ${c.q} cm und ${m(c.l)} lang. Der Schnitt am First folgt der Dachneigung von ${grad(c.neig)}, am Auflager kommt eine 2 cm tiefe Kerbe hinein, damit der Sparren satt aufliegt. Am Giebel anhalten: Passt es, ist das Paar die Schablone für alle ${c.n} Sparren.`
        : `Ein Holz ${c.q} cm, ${m(c.l)} lang, hochkant über ${c.auf} legen. ${c.rueck ? 'Hinten' : 'Vorn'} liegt es ${cm(c.steig)} höher${c.flach ? ', das sind die zwei Grad Gefälle für das Wasser' : ''}. An beiden Auflagern eine 2 cm tiefe Kerbe anzeichnen und aussägen. Dieser Sparren ist die Schablone für alle ${c.n}.`,
      c.paar
        ? 'Oben schließen die Schnittflächen ohne Spalt, unten sitzt die Kerbe satt auf dem Holz.'
        : 'Der Sparren liegt auf beiden Hölzern voll auf und wippt nicht.',
      'Zu tief kerben. Mehr als 3 cm schwächen einen Sparren von 12 cm.',
      'Das Holz liegt fest auf zwei Böcken, niemand hält es frei in der Hand.',
      [SAEGE, 'Schmiege', WINKEL, 'Stechbeitel'],
      [`${c.n} Kanthölzer ${c.q}, ${m(c.l + 0.05)}${c.glas ? ', gehobelt und gestrichen' : ''}`]
    );
  // c: { l, kg }
  T.firstpfetteGlas = c =>
    S(
      'Firstpfette auflegen',
      `Die gestrichene Pfette 8 × 13 cm, ${m(c.l)} lang und rund ${kg(c.kg)} schwer, zu zweit auf die Giebelpfosten heben. Zwei Hartholzkeile bringen sie auf Höhe, bis die Sparren sie halten.`,
      'Sie ist waagerecht und hängt in der Mitte nicht durch. Eine Schnur von Ende zu Ende zeigt es.',
      'Rohes Holz einbauen und später streichen wollen. Unter dem Glas kommt niemand mehr an die Oberseite.',
      'Einer sagt an, beide heben gleichzeitig.',
      ['zwei Böcke', AS, WW, 'Schnur'],
      [`1 Kantholz 8 × 13, ${m(c.l)}`, '2 Hartholzkeile', '4 Winkel']
    );
  // c: { glas, auf („dem Rähm“) }
  T.erstesPaar = c =>
    S(
      'Die ersten beiden Sparrenpaare',
      `Zwei stehen außen an den Traufen, einer innen unter dem First. ${c.glas ? 'Die Sparren links und rechts gegen die Firstpfette legen und verschrauben,' : 'Die Sparren oben gegeneinanderlehnen und verschrauben,'} dann jeden Fuß mit einem Anker auf ${c.auf} befestigen. Ein Paar kommt nach hinten, eins nach vorn.`,
      'Beide Paare haben dieselbe Neigung. Von der Seite gesehen deckt das vordere genau das hintere.',
      'Den Fuß nur schräg anschrauben. Der Wind drückt nicht nur, er zieht auch nach oben, dafür sind die Anker da.',
      'Die Leiter wird gehalten, solange jemand darauf steht.',
      [AS, LEITER, WW, ZWINGEN],
      ['8 Holzbauschrauben', '4 Sparrenanker mit Ankernägeln']
    );
  // c: { n, ab, glas }
  T.weiterePaare = c =>
    S(
      c.n === 1 ? 'Das mittlere Sparrenpaar' : 'Die übrigen Sparrenpaare',
      `${c.n === 1 ? 'Dazwischen noch ein Paar' : `Noch ${zahl(c.n)} Paare`} nach der Schablone, alle ${cm(c.ab)} eins. ${c.glas ? 'Der Abstand kommt vom Glas: Jede Scheibe liegt links und rechts auf einem Sparren.' : `Die Teilung vorher auf beiden Auflagern anzeichnen. Damit die Sparren ${c.offen ? 'die Pfetten' : 'die Wände'} nicht auseinanderschieben, bekommt jedes zweite Paar ein waagerechtes Brett als Zange, es ist nicht gezeichnet.`}`,
      c.glas
        ? 'Der Abstand stimmt oben und unten auf 2 mm. Erst jetzt messen und die Scheiben bestellen.'
        : 'Eine Latte quer über alle Sparren gelegt berührt jeden. Wo Luft ist, die Kerbe nacharbeiten.',
      c.glas
        ? 'Die Scheiben nach Plan bestellen. Holz weicht immer ein paar Millimeter ab.'
        : 'Den Abstand nur unten messen. Er muss oben und unten stimmen.',
      c.glas ? '' : 'Für die Zangen im Zweifel vorher einen Zimmermann fragen.',
      [AS, 'Abstandslatte', LEITER],
      [
        `${c.n * 2} Sparren`,
        `${c.n * 2} Sparrenanker`,
        ...(c.glas ? [] : [`${Math.ceil((c.n + 2) / 2)} Zangenbretter`]),
      ]
    );
  // c: { ueb }
  T.pultRand = c =>
    S(
      'Die beiden äußeren Sparren',
      'Den ersten und den letzten Sparren über den Enden der Auflager hinlegen und auf beiden Hölzern verankern. Unten und oben eine Schnur von Ende zu Ende spannen: An ihr richten sich alle anderen aus.',
      `Beide Sparren stehen gleich weit über, hier ${cm(c.ueb)}. Auch auf dem Dach messen die Diagonalen gleich.`,
      'Die hohle Seite nach oben legen. Umgekehrt drückt die Last den Sparren gerade.',
      'Zu zweit von zwei Leitern aus auflegen.',
      [LEITER, AS, 'Schnur', BAND],
      ['4 Sparrenanker mit Ankernägeln']
    );
  // c: { n, ab, glas }
  T.pultRest = c =>
    S(
      c.n === 1 ? 'Der mittlere Sparren' : 'Die übrigen Sparren',
      `${c.n === 1 ? 'Dazwischen noch ein Sparren' : `Noch ${zahl(c.n)} Sparren`}, alle ${cm(c.ab)} einer, mit der Stirn an der Schnur. Einer reicht an, zwei nehmen oben ab und schrauben auf jedes Auflager einen Anker.`,
      c.glas
        ? 'Der Abstand stimmt oben und unten auf 2 mm, danach werden die Scheiben geschnitten.'
        : 'Eine Latte quer über alle Sparren gelegt berührt jeden.',
      'Den Rest am Ende durch Schieben verteilen. Immer vom selben Rand aus messen.',
      '',
      [LEITER, AS, BAND, 'Latte 2 m'],
      [`${c.n * 2} Sparrenanker`]
    );
  // c: { n, l }
  T.querholz = c =>
    S(
      c.n > 1 ? 'Querhölzer unter das Glas' : 'Querholz unter das Glas',
      `Auf halber Höhe ${c.n > 1 ? 'jeder Dachseite' : 'der Dachfläche'} ein gestrichenes Holz 5 × 5 cm, ${m(c.l)} lang, bündig in alle Sparren einlassen und an jeder Kreuzung verschrauben. Es stützt die Scheiben in der Mitte, wenn Schnee darauf liegt.`,
      'Eine Latte von Sparren zu Sparren liegt auch auf dem Querholz auf, ohne zu wippen.',
      'Die Kerben zu weit sägen. Das Holz soll mit leichten Schlägen hineingehen.',
      '',
      ['Handsäge', 'Stechbeitel', 'Hammer', AS],
      [`${c.n > 1 ? c.n + ' Leisten' : '1 Leiste'} 5 × 5, ${m(c.l)}`]
    );
  // c: { n, latten, ueb, l, first }
  T.flugsparren = c =>
    S(
      c.latten ? 'Montagelatten und Randsparren' : 'Randsparren anbringen',
      c.latten
        ? `Quer über die Sparren ${zahl(c.latten)} Latten schrauben, sie halten Abstand und Lot. An ihren Enden, ${cm(c.ueb)} ${c.offen ? 'weiter außen' : 'vor der Wand'}, hängen die ${zahl(c.n)} Randsparren. ${c.offen ? 'Unter ihnen ist kein Holz' : 'Sie liegen auf keiner Wand auf'}, endgültig trägt sie später die Dachschalung.`
        : `Die ${zahl(c.n)} Randsparren stehen knapp vor der Wand. Sie werden ${c.first ? 'an Firstpfette und Querhölzern' : 'am Querholz'} festgeschraubt und schließen das Glasdach seitlich ab.`,
      'Die Randsparren laufen genau parallel zu ihren Nachbarn, oben wie unten derselbe Abstand.',
      c.latten
        ? 'Die Leiter an einen Randsparren lehnen. Er hängt nur an den Latten.'
        : 'Ohne Vorbohren ins Stirnholz schrauben. Dort reißt es, und die Schraube hält schlecht.',
      '',
      [AS, LEITER, ZWINGEN],
      c.latten ? [`${c.latten} Latten, ${m(c.l)}`, `${c.n * 4} Schrauben 5 × 80`] : [`${c.n * 4} Schrauben 6 × 120`]
    );
  // ---------------------------------------------------------------- the roof's skin ----------------------------------------------------------------
  // c: { seiten, b, l, ueb, m2, n, sparren }
  T.schalungStart = c =>
    S(
      'Dachschalung: die ersten Bretter',
      `Rauspund 20 mm dick, ${cm(c.b)} breit, ${m(c.l)} lang. Das erste Brett kommt unten an die Traufe${c.seiten > 1 ? ', auf beiden Seiten' : ''}, bündig mit den Sparrenenden, die Feder zeigt nach oben. Auf jedem Sparren zwei Nägel, dann das nächste dicht antreiben.`,
      `Das erste Brett ist schnurgerade und steht an beiden Seiten ${cm(c.ueb)} über.`,
      'Das erste Brett nach Augenmaß legen. Läuft es schief, wird es mit jedem weiteren schlimmer.',
      'Von der Leiter oder vom Gerüst aus arbeiten, nie frei auf den Sparren.',
      ['Hammer', AS, SAEGE, LEITER, 'Schnur'],
      [`${de(c.m2 * 1.1, 1)} m² Rauspund mit Verschnitt`, `rund ${auf(c.n * c.sparren * 2, 100)} Nägel 2,8 × 65`]
    );
  // c: { seiten, n, latten }
  T.schalungRest = c =>
    S(
      c.seiten > 1 ? 'Schalung bis zum First' : 'Schalung bis zum oberen Rand',
      `Noch ${c.n} Bretter, ${c.seiten > 1 ? 'links und rechts im Wechsel, damit das Gerüst gleichmäßig belastet wird' : 'eins nach dem anderen aufwärts'}.${c.latten ? ' Wo die Schalung eine Montagelatte erreicht, kommt die Latte ab: Jetzt halten die Bretter die Sparren.' : ''} Das letzte Brett der Länge nach passend sägen.`,
      `Alle fünf Reihen an beiden Seiten bis zum ${c.seiten > 1 ? 'First' : 'oberen Rand'} messen. Kleine Unterschiede auf die nächsten Bretter verteilen.`,
      'Zwei Stöße übereinandersetzen. Wer ein Brett verlängert, stößt es auf einem Sparren und in jeder Reihe woanders.',
      'Nasse Schalung ist glatt wie Eis. Bei Regen aufhören.',
      ['Hammer', SAEGE, LEITER, BAND],
      []
    );
  // c: { lt, lo, nt, no, neig }
  T.randbretter = c =>
    S(
      'Traufbretter und Windbretter',
      `${c.nt > 1 ? 'Die Traufbretter, je' : 'Das Traufbrett,'} ${m(c.lt)} lang, vor die Sparrenenden schrauben, danach die Windbretter an die Seiten: ${m(c.lo)} lang, oben und unten im Winkel von ${grad(c.neig)} geschnitten. Sie schützen die Kanten vor Regen und Wind.`,
      'An den Ecken schließen die Bretter dicht, und alle stehen gleich hoch über die Schalung.',
      'Die Schnittflächen roh lassen. Stirnholz trinkt Wasser, vor dem Anschrauben zweimal streichen.',
      '',
      [AS, SAEGE, 'Schmiege', LEITER, 'Pinsel'],
      // (v25-praxis: how many and which – two at every rafter)
      [
        `${de(c.nt * c.lt + c.no * c.lo, 0)} m Brett 14 × 2,2`,
        `rund ${auf((c.nt * c.lt + c.no * c.lo) * 3.4, 10)} Edelstahlschrauben 4,5 × 50`,
      ]
    );
  // the layer under the roofing. c: { deck, m2, lt (all eaves), seiten, ab, reihen }
  T.unterlage = c =>
    c.deck === 'ziegel'
      ? S(
          'Unterdeckbahn und Dachlatten',
          `Die Bahn von der Traufe nach oben ausrollen, 10 cm überlappt. Auf jeden Sparren eine Konterlatte, quer darüber die Dachlatten im Abstand von ${cm(c.ab)}, ${c.seiten > 1 ? `je Dachseite ${zahl(c.reihen)}` : `${zahl(c.reihen)} Reihen`}. An ihnen hängen gleich die Ziegel. Die Latten sind nicht gezeichnet.`,
          'Zwei Ziegel zur Probe einhängen, bevor alle Latten fest sind. Erst dann stimmt der Abstand wirklich.',
          'Die Konterlatten sparen. Ohne sie steht das Wasser an den Dachlatten, und sie faulen.',
          'Auf Latten nur dort treten, wo ein Sparren darunter liegt.',
          [AS, SAEGE, 'Schlagschnur', 'Cuttermesser'],
          [`${auf(c.m2 * 1.15, 1)} m² Unterdeckbahn`, `rund ${auf(c.m2 / c.ab + c.m2 / 0.68, 5)} m Dachlatten`]
        )
      : c.deck === 'blech'
        ? S(
            'Trennlage unter das Blech',
            `Die Trennlage ${c.seiten > 1 ? 'auf beiden Seiten ' : ''}von der Traufe aufwärts ausrollen, die Stöße verkleben. Sie hält das Blech einen Fingerbreit über dem Holz, damit Tauwasser abläuft. An die Traufe zuerst das Einhangblech schrauben.`,
            'Die Bahn liegt glatt und steht unten 2 cm über das Holz.',
            'Blech direkt auf die Bretter legen. Es trommelt im Regen und schwitzt von unten.',
            'Bei Wind zu zweit: Eine offene Rolle ist ein Segel.',
            ['Cuttermesser', 'Tacker', LEITER],
            [`${auf(c.m2 * 1.1, 1)} m² Trennlage`, `${auf(c.lt, 1)} m Einhangblech`]
          )
        : S(
            'Vordeckbahn ausrollen',
            'Die Bitumenbahn waagerecht ausrollen, unten an der Traufe beginnen, jede Bahn 10 cm über die vorige. Am oberen Rand mit Breitkopfstiften heften. Unter die erste kommt ein Traufblech, es führt den Regen in die Rinne.',
            'Keine Falte und keine Blase. Beide drücken sich später durch die Deckung.',
            'Oben anfangen. Dann läuft das Wasser unter jede Bahn statt darüber.',
            'Bei Wind zu zweit: Eine offene Rolle ist ein Segel.',
            ['Cuttermesser', 'Hammer', LEITER],
            [`${auf(c.m2 * 1.15, 1)} m² Vordeckbahn`, `${auf(c.lt, 1)} m Traufblech`]
          );
  // the roofing itself. c: { deck, n (rows or sheets on one side), seiten, b (their width), l (their length), m2, kgm2 }
  T.decken = c => {
    const je = c.seiten > 1 ? ' je Dachseite' : '';
    return {
      schindel: () =>
        S(
          'Schindeln Reihe für Reihe',
          `Die unterste Lage liegt verkehrt herum, genau darauf die erste richtige Reihe. Jede weitere sitzt eine halbe Zunge versetzt und lässt ${cm(c.b)} der unteren frei, ${c.n} Reihen${je}. Vier Breitkopfstifte je Schindel, knapp über den Schlitzen.`,
          'Auf der fertigen Fläche ist kein Nagel mehr zu sehen. Alle drei Reihen mit der Schlagschnur prüfen.',
          'Bei Kälte decken. Unter 10 °C brechen die Schindeln beim Biegen, und die Klebepunkte halten nicht.',
          'Von der Leiter aus arbeiten: Lose Körner rollen unter den Schuhen wie Murmeln.',
          ['Hammer', 'Hakenklinge', 'Schlagschnur', LEITER],
          [
            `${auf(c.m2 * 1.1, 1)} m² Bitumenschindeln, rund ${kg(c.m2 * c.kgm2)}`,
            `${auf(c.m2 * 28, 100)} Breitkopfstifte`,
          ]
        ),
      pappe: () =>
        S(
          'Dachpappe legen',
          `${c.n === 1 ? 'Eine Bahn' : Zahl(c.n) + ' Bahnen'}${je} auf ${m(c.l)} zuschneiden und eine Stunde glatt liegen lassen. Unten beginnen, jede Bahn überdeckt die vorige um 10 cm. Die Naht mit Kaltkleber streichen und alle 5 cm nageln.`,
          'Beim Andrücken quillt ein schmaler Streifen Kleber aus der Naht. Dann ist sie dicht.',
          'Die Pappe scharf um die Kante knicken. Über eine Dreikantleiste gebogen reißt sie nicht.',
          'Kleberdämpfe nicht einatmen, nicht rauchen.',
          ['Hakenklinge', 'Hammer', 'Andrückrolle', LEITER],
          [`${auf(c.m2 * 1.15, 1)} m² besandete Dachpappe`, `${auf(c.m2 / 6, 1)} kg Kaltkleber`]
        ),
      blech: () =>
        S(
          'Blechbahnen verlegen',
          `${Zahl(c.n)} Bahnen${je}, jede ${cm(c.b)} breit und in einem Stück ${m(c.l)} lang. Unten einhängen, im Falz mit Haften an der Schalung befestigen und den Falz zur nächsten Bahn mit der Zange zweimal umlegen. Durch das Blech selbst geht kein einziges Loch.`,
          'Alle Falze stehen gerade und gleich hoch, unten ragt das Blech 3 cm in die Rinne.',
          'Die Bahnen oben und unten festschrauben. Blech wird in der Sonne länger und muss gleiten können.',
          'Blechkanten schneiden wie Messer: schnittfeste Handschuhe. Nasses Blech nie betreten.',
          ['Falzzange', 'Blechschere', LEITER],
          [`${c.n * c.seiten} Bahnen Stehfalzblech, ${m(c.l)}`, `${auf(c.m2 * 6, 10)} Haften`]
        ),
      well: () =>
        S(
          'Wellblech aufschrauben',
          `${Zahl(c.n)} Tafeln${je}, ${m(c.l)} lang. Auf der Seite beginnen, die vom Wetter abgewandt ist, jede Tafel überdeckt die vorige um eine Welle. Die Dichtschrauben sitzen oben auf dem Wellenberg, etwa fünf je Quadratmeter.`,
          'Die Gummischeibe ist leicht gewölbt. Quillt sie heraus, sitzt die Schraube zu fest.',
          'Unten im Wellental schrauben. Genau dort läuft das Wasser.',
          'Tafeln nur bei Windstille und zu zweit tragen, mit Handschuhen.',
          [AS, 'Blechschere', LEITER, 'Schlagschnur'],
          [`${c.n * c.seiten} Tafeln Wellblech, ${m(c.l)}`, `${auf(c.m2 * 5, 10)} Dichtschrauben`]
        ),
      ziegel: () =>
        S(
          'Ziegel decken',
          `Die Ziegel zuerst in kleinen Stapeln auf ${c.seiten > 1 ? 'beide Dachseiten' : 'die ganze Fläche'} verteilen, am Ende liegen dort ${kg(c.m2 * c.kgm2)}. Dann von der Traufe aufwärts einhängen, ${c.n} Reihen${je}, jede ${cm(c.b)} sichtbar. Am Rand hält jeden Ziegel eine Sturmklammer.`,
          'Von unten gesehen laufen die Fugen in gerader Linie nach oben.',
          c.seiten > 1
            ? 'Erst eine Seite fertig decken. Das Gewicht schiebt den Dachstuhl dann zur anderen.'
            : 'Alle Ziegel an einer Stelle stapeln. Die Sparren darunter biegen sich bleibend durch.',
          'Unter dem Dach steht niemand.',
          [LEITER, 'Schlagschnur', 'Trennschleifer', AS],
          [`rund ${auf(c.m2 * 13, 10)} Dachziegel`, 'Sturmklammern', 'Traufgitter']
        ),
    }[c.deck]();
  };
  // c: { deck, l }
  T.first = c => {
    const X = {
      schindel: [
        'Firstkappen aufnageln',
        `Aus Schindeln quadratische Kappen schneiden und über den First biegen, ${m(c.l)} weit. Jede überdeckt die vorige zur Hälfte, beginnend am Ende, das vom Wind abgewandt ist.`,
        'Nur die letzte Kappe zeigt Nägel, darauf kommt je ein Tupfer Bitumenkleber.',
        'Kalte Schindeln biegen. Sie knicken, vorher in die Sonne legen.',
        ['Hakenklinge', 'Hammer', LEITER],
        ['Schindelreste', 'Bitumenkleber'],
      ],
      pappe: [
        'Firststreifen kleben',
        `Einen 50 cm breiten Streifen Dachpappe quer über den First legen, ${m(c.l)} lang, 25 cm auf jede Seite, vollflächig kleben und am Rand nageln.`,
        'Mit der Hand darüberstreichen: keine Beule, keine lose Kante.',
        'Den Streifen stramm ziehen. Bei Frost reißt er genau an der Firstkante.',
        ['Spachtel', 'Andrückrolle', 'Hammer', LEITER],
        [`${m(c.l)} Dachpappe`, 'Kaltkleber'],
      ],
      blech: [
        'Firstblech einhängen',
        `Die oberen Enden der Bahnen 3 cm hochbiegen, das Firstblech von ${m(c.l)} darüberlegen und in Haften klemmen. Warme Luft kann hinaus, Regen nicht hinein.`,
        'Das Blech lässt sich noch ein wenig schieben. Dann kann es sich in der Sonne dehnen.',
        'Das Firstblech durchschrauben. Jedes Loch dort oben wird früher oder später undicht.',
        ['Falzzange', 'Blechschere', LEITER],
        [`${m(c.l)} Firstblech`, 'Haften'],
      ],
      well: [
        'Firsthaube aufschrauben',
        `Die Haube, ${m(c.l)} lang, greift über beide Dachseiten, darunter ein Schaumstreifen in Wellenform. Auf jedem zweiten Wellenberg verschrauben.`,
        'Von innen gegen den Himmel geschaut: Unter der Haube fällt kein Licht herein.',
        'Den Schaumstreifen weglassen. Dann weht der Schnee unter den First.',
        [AS, 'Blechschere', LEITER],
        [`${m(c.l)} Firsthaube`, 'Schaumstreifen'],
      ],
      ziegel: [
        'Firstziegel setzen',
        `Die Firstlatte aufschrauben, das Lüftungsband darüberrollen und die Firstziegel darauf klammern, ${m(c.l)} weit. Sie überlappen gegen den Wind.`,
        'Vom Giebel aus gesehen liegen alle in einer geraden Linie.',
        'In Mörtel setzen. Er reißt im Frost, Klammern halten länger.',
        [AS, 'Schnur', LEITER],
        [`${auf(c.l * 2.5, 1)} Firstziegel`, `${m(c.l)} Lüftungsband`],
      ],
    }[c.deck];
    return S(
      X[0],
      X[1],
      X[2],
      X[3],
      'Der First ist die höchste Stelle: Dachleiter einhängen, einer sichert unten.',
      X[4],
      X[5]
    );
  };
  // a green roof goes up in layers. c: { m2, kgm2, rand, sh }
  T.gruenDicht = c =>
    S(
      'Wurzelfeste Abdichtung',
      `Die Schalung sauber fegen und die Dichtbahn in einem Stück auslegen, ${auf(c.m2 * 1.2, 1)} m² mit den Rändern. Eine halbe Stunde glatt liegen lassen, dann ringsum 15 cm hochziehen und festklemmen.`,
      'Zwei Eimer Wasser daraufgießen: Alles läuft zum Rand, nichts bleibt stehen.',
      'Mit Straßenschuhen darüberlaufen. Ein Steinchen in der Sohle macht ein Loch, das niemand wiederfindet.',
      '',
      ['Besen', 'Cuttermesser', 'Andrückrolle', LEITER],
      [`${auf(c.m2 * 1.2, 1)} m² Dichtbahn, wurzelfest`, 'Randprofil']
    );
  T.gruenDraen = c =>
    S(
      'Vlies und Dränplatten',
      'Ein dickes Schutzvlies auf die Bahn, darauf die Dränplatten mit den Noppen nach unten. Sie halten einen Vorrat Wasser fest und leiten den Rest ab. Obenauf ein Filtervlies, damit keine Erde hineinschlämmt.',
      'Die Platten liegen lückenlos aneinander, das obere Vlies überlappt 10 cm.',
      'Die Dränschicht sparen. Nach jedem Regen stehen die Wurzeln dann im Wasser und faulen.',
      'Am offenen Dachrand nur von der Leiter aus arbeiten.',
      ['Cuttermesser', LEITER],
      [`${auf(c.m2 * 2.2, 1)} m² Vlies`, `${auf(c.m2, 1)} m² Dränplatten`]
    );
  T.gruenSubstrat = c =>
    S(
      'Substrat und Kiesstreifen',
      `Das Substrat in halb vollen Eimern hinaufziehen und 6 cm dick verteilen, zusammen ${m3(c.m2 * 0.06)}. Ringsum bleibt ein Streifen für Kies: Er hält den Rand frei und bremst ein Feuer.`,
      `Nass wiegt das fertige Dach rund ${c.kgm2} kg je m², hier ${kg(c.m2 * c.kgm2)}. Dafür sind die Sparren 16 cm hoch.`,
      'Alles auf einen Haufen schütten. Das drückt die Sparren an einer Stelle durch.',
      'Unter dem Seil steht niemand.',
      ['Eimer und Seil', 'Rechen', LEITER],
      [`${m3(c.m2 * 0.06)} Dachgarten-Substrat`, `${Math.max(1, Math.round(c.rand / 2))} Sack Kies 16–32`]
    );
  T.gruenSedum = c =>
    S(
      'Sedummatten ausrollen',
      `Die Matten dicht an dicht ausrollen, ${auf(c.m2, 1)} m², leicht andrücken und kräftig gießen. In den ersten vier Wochen bei Trockenheit jeden zweiten Tag wieder.`,
      'Nach zwei Wochen eine Ecke anheben. Hält sie fest, sind die Wurzeln unten angekommen.',
      'Die Matten im Sommer aufgerollt liegen lassen. Sie erhitzen sich und sterben an einem Tag.',
      '',
      ['Gießkanne', 'Cuttermesser', LEITER],
      [`${auf(c.m2, 1)} m² Sedummatten`]
    );
  // c: { n, b, l, kg, seiten }
  T.glasdach1 = c =>
    S(
      'Die erste Dachscheibe',
      `Gummiauflagen auf die Sparren kleben und unten je zwei Glashalter anschrauben. Die Scheibe, ${cm(c.b)} × ${m(c.l)} und rund ${kg(c.kg)}, zu zweit mit Saughebern von der Traufe her auflegen. Links und rechts liegt sie mindestens 1 cm auf.`,
      'Glas berührt nirgends Holz oder Schrauben, überall liegt Gummi dazwischen.',
      'Einfaches Glas nehmen. Bricht es, fällt es herunter; bei Verbundsicherheitsglas hält die Folie die Stücke fest.',
      'Über Kopf nur Verbundsicherheitsglas (VSG). Vorher einen Zimmermann oder Statiker fragen, ob Sparren und Scheibe zusammenpassen.',
      ['zwei Saugheber', AS, LEITER, 'Handschuhe'],
      ['VSG-Scheibe nach Maß', 'Gummiauflage', '2 Glashalter']
    );
  T.glasdach2 = c =>
    S(
      'Die übrigen Dachscheiben',
      `Noch ${c.n === 1 ? 'eine Scheibe' : zahl(c.n) + ' Scheiben'}, Feld für Feld${c.seiten > 1 ? ', links und rechts im Wechsel, damit das Gerüst gleichmäßig belastet wird' : ''}. Über jede Fuge kommt eine Deckleiste mit Dichtband, sie klemmt beide Ränder, ohne das Glas zu durchbohren.`,
      'Die Unterkanten aller Scheiben liegen auf einer Linie.',
      'Die Deckleisten anknallen. Das Glas braucht ein wenig Spiel, sonst springt es an einem heißen Tag.',
      'Niemand steht unter der Scheibe. Bei Wind aufhören.',
      ['zwei Saugheber', AS, LEITER, 'Schnur'],
      [`${c.n} VSG-Scheiben`, `${auf((c.n + 1) * c.l, 1)} m Deckleiste mit Dichtband`]
    );
  // where the roof meets the house. c: { l, kehle }
  T.wandanschluss = c =>
    c.kehle
      ? S(
          'Kehlrinne auf dem Hausdach',
          `Der Anbau ist höher als die Traufe des Hauses. Deren Überstand wird dort zurückgeschnitten, entlang der Wand liegt dann eine Kehlrinne aus Zink, ${m(c.l)} lang, 30 cm auf das Dach hinauf und an der Rückwand hoch. Sie führt das Wasser an beiden Enden vorbei.`,
          'Mit der Gießkanne auf das Hausdach regnen lassen: Innen läuft kein Tropfen an der Wand herunter.',
          'Die Rinne ohne Gefälle legen. Laub und Schnee stauen sich, und das Wasser sucht sich den Weg ins Haus.',
          'Bevor am alten Dach gesägt wird, einen Zimmermann fragen.',
          ['Blechschere', AS, 'Falzzange', LEITER],
          [`${m(c.l)} Zinkblech, 60 cm breit`, 'Klemmleiste', 'Dichtband']
        )
      : S(
          'Anschluss an die Hauswand',
          `Das Anschlussblech, ${m(c.l)} lang, liegt 12 cm auf der Deckung und steht 14 cm an der Hauswand hoch. Oben hält es eine Klemmleiste mit Dichtband, besser noch schiebt man es unter die Wandbretter.`,
          'Mit der Gießkanne an die Wand gießen: Innen bleibt alles trocken.',
          'Nur eine Silikonfuge ziehen. Sie reißt nach dem ersten Winter.',
          '',
          ['Blechschere', AS, LEITER],
          [`${m(c.l)} Anschlussblech`, 'Klemmleiste', 'Dichtband']
        );
  // ---------------------------------------------------------------- façade ----------------------------------------------------------------
  // c: { farbe (id), name, m2 }
  T.anstrich = c =>
    c.farbe === 'schwarz'
      ? S(
          'Fassadenbretter abflämmen',
          `Die Bretter, ${de(c.m2, 1)} m², auf die Böcke legen und mit dem Gasbrenner langsam überfahren, bis die Oberfläche schwarz ist und feine Risse zeigt. Abkühlen lassen, abbürsten, ölen. Die verkohlte Schicht schützt vor Pilz und Käfern.`,
          'Mit einem Lappen darüberreiben: Er bleibt fast sauber.',
          'Neben trockenem Gras flämmen. Kiesboden und einen windstillen Tag abwarten.',
          'Eimer Wasser und Feuerlöscher stehen daneben. Das Holz noch eine Stunde beobachten.',
          ['Gasbrenner', 'Messingbürste', 'Pinsel', 'Feuerlöscher'],
          [`${de(c.m2 / 12, 1)} l Leinöl`, 'Gasflasche']
        )
      : S(
          'Fassadenbretter vorstreichen',
          `Die Bretter, ${de(c.m2, 1)} m², auf die Böcke legen und rundum streichen, Farbton „${c.name}“, auch Kanten und Stirnseiten. Der zweite Anstrich kommt, wenn alles hängt. So zeigen sich später keine hellen Streifen, wenn das Holz schwindet.`,
          'Die Stirnseiten sind satt gestrichen. Dort zieht Holz am meisten Wasser.',
          'In der prallen Sonne streichen. Die Farbe trocknet, bevor sie einzieht, und blättert im nächsten Sommer.',
          '',
          ['Pinsel', 'Farbrolle', 'zwei Böcke'],
          [`${auf((c.m2 * 3) / 9, 1)} l Farbe für beide Anstriche`]
        );
  // boards of a façade, wall by wall. c: { teil: 'h' | 's' | 'v' | 'g' (gables, wedges), n, l, oeff, neig, keil, hoch }
  T.bodenbretter = c => {
    const wz = [AS, SAEGE, WW, ...(c.teil === 'g' ? ['Schmiege', LEITER] : ['Abstandshalter 10 mm'])],
      mat = [`${c.n} Bretter 14 × 2, bis ${m(c.l)}`, `${auf(c.n * (c.teil === 'g' ? 2 : 3), 10)} Edelstahlschrauben`];
    if (c.teil === 'h')
      return S(
        'Rückwand verschalen',
        `Das erste Brett steht senkrecht an der Ecke, die übrigen ${c.n - 1} folgen mit 1 cm Fuge, jedes ${m(c.l)} lang. Sie beginnen unter den Dielen, damit das Wasser am Boden vorbei abtropft. Je Querholz nur eine Schraube in der Mitte, dann kann das Brett arbeiten.`,
        'Jedes fünfte Brett mit der Wasserwaage prüfen. Kleine Fehler summieren sich.',
        'Zwei Schrauben nebeneinander setzen. Das Brett reißt dazwischen auf, sobald es trocknet.',
        '',
        wz,
        mat
      );
    if (c.teil === 's')
      return S(
        'Seitenwände verschalen',
        `Links und rechts zusammen ${c.n} Bretter, wieder von hinten nach vorn.${c.oeff ? ' An der Öffnung kurze Stücke darunter und darüber, seitlich bündig.' : ''} Vor dem letzten Brett den Rest oben und unten messen und das Brett der Länge nach sägen.`,
        'Alle Unterkanten liegen auf einer Linie: eine Latte als Anschlag anklemmen.',
        'Die Bretter bis auf den Rasen führen. Eine Handbreit Luft hält das Stirnholz trocken.',
        '',
        wz,
        mat
      );
    if (c.teil === 'v')
      return S(
        'Vorderwand verschalen',
        `Zuerst die ganzen Bretter links und rechts der Tür, dann die kurzen darüber${c.oeff ? ' und um das Fenster' : ''}, zusammen ${c.n}. Sie enden bündig mit der Öffnung, damit das Türfutter glatt anliegt.`,
        'Aus ein paar Schritten Abstand gesehen sind die Fugen links und rechts der Tür gleich verteilt.',
        'Bretter in die Öffnung ragen lassen. Dann passt die Tür nicht hinein, und man sägt im Stehen nach.',
        '',
        wz,
        mat
      );
    return S(
      c.keil ? 'Keile unter dem Dach schließen' : 'Giebel verschalen',
      c.keil
        ? `Über den Seitenwänden bleibt bis zum Dach ein Keil offen, am höchsten Punkt ${cm(c.hoch)}. Kurze Klötze als Halt zwischen Rähm und Sparren schrauben, dann mit ${c.n} Brettern schließen, oben schräg mit ${grad(c.neig)}.`
        : `Oben laufen die Bretter mit ${grad(c.neig)} an der Dachschräge aus. Die Schmiege am Sparren einstellen und immer zwei gleiche Stücke sägen, eins je Giebelhälfte. ${c.n} Bretter schließen beide Dreiecke.`,
      'Oben bleibt 1 cm Luft zur Dachschalung. Dort zieht Feuchte hinaus.',
      'Jede Schräge einzeln anhalten und abzeichnen. Einmal die Schmiege einstellen spart eine Stunde.',
      'Einer hält, einer schraubt, beide auf festen Leitern.',
      wz,
      mat
    );
  };
  // c: { lfm }
  T.deckleisten = c =>
    S(
      'Deckleisten über die Fugen',
      `Über jede Fuge eine Leiste 4,5 × 1,4 cm, zusammen ${de(c.lfm, 0)} m. Die Schraube geht mitten durch die Leiste und durch die Fuge ins Querholz, nie durch die Bretter darunter.`,
      'Jede Leiste deckt links und rechts gleich viel.',
      'Leiste und Bretter zusammenschrauben. Das Holz kann nicht mehr arbeiten und reißt.',
      '',
      [AS, 'Handsäge', WW, LEITER],
      [`${de(c.lfm * 1.05, 0)} m Deckleisten`, `${auf(c.lfm * 1.5, 10)} Edelstahlschrauben 4 × 45`]
    );
  // c: { teil, n (rows), m2, oeff, neig, keil, hoch, rueck }
  T.stulp = c => {
    const wz = [AS, SAEGE, WW, ...(c.teil === 'g' ? ['Schmiege', LEITER] : ['Lehre aus Restholz'])],
      mat = [`${de(c.m2 * 1.15, 1)} m² Bretter mit Überdeckung`, `${auf(c.m2 * 12, 50)} Edelstahlschrauben`];
    if (c.teil === 'h')
      return S(
        'Rückwand verschalen',
        `Unter das erste Brett eine dünne Leiste, damit es schräg steht wie alle folgenden. Dann ${c.n} Reihen aufwärts, jedes Brett greift 2 cm über das untere. Je Pfosten eine Schraube knapp über der Überdeckung, so bleibt das untere Brett beweglich.`,
        'Ein Klötzchen als Lehre macht jede Reihe gleich hoch. Alle vier Reihen die Wasserwaage anlegen.',
        'Durch beide Bretter schrauben. Das Holz kann nicht arbeiten und spaltet sich.',
        '',
        wz,
        mat
      );
    if (c.teil === 's')
      return S(
        'Seitenwände verschalen',
        `Die Höhe jeder Reihe mit der Wasserwaage um die Ecke übertragen, dann laufen die Schatten rings um das Haus durch. Je Seite ${zahl(c.n)} Reihen${c.oeff ? ', an der Öffnung in zwei Stücken' : ''}.`,
        'An der Ecke treffen sich die Unterkanten beider Wände genau.',
        'Auf jeder Seite nach eigenem Maß anfangen. Vorn passt dann keine Reihe mehr zur anderen.',
        '',
        wz,
        mat
      );
    if (c.teil === 'v')
      return S(
        'Vorderwand verschalen',
        `Vorn teilt die Tür die Reihen in zwei Stücke. Sie paarweise sägen, dann haben links und rechts dieselbe Höhe. Erst über dem Sturz laufen wieder ganze Bretter durch, zusammen ${c.n} Reihen.`,
        'Die Bretter enden bündig mit der Öffnung, später deckt das Türfutter ihre Enden ab.',
        'Zwei Bretter genau über der Türecke stoßen. Dort arbeitet das Holz am meisten, einen Pfosten weiter stoßen.',
        '',
        wz,
        mat
      );
    return S(
      c.keil ? 'Keile unter dem Dach schließen' : 'Giebel verschalen',
      c.keil
        ? `Zwischen Seitenwand und Dach bleibt ein Keil, am höchsten Punkt ${cm(c.hoch)}. Die Reihen laufen einfach weiter und werden nach ${c.rueck ? 'vorn' : 'hinten'} kürzer, ihr Ende folgt mit ${grad(c.neig)} dem Dach.`
        : `Die Reihen laufen weiter und werden nach oben kürzer. Beide Enden folgen mit ${grad(c.neig)} der Dachschräge, je Giebel ${zahl(c.n)} Reihen.`,
      'Jedes Brett vor dem Schrauben anhalten: Oben bleibt 1 cm Luft zur Dachschalung.',
      'Alle Bretter am Boden vorsägen. Kein Dach ist auf den Millimeter gleich, jede Reihe neu messen.',
      'Einer hält, einer schraubt, beide auf festen Leitern.',
      wz,
      mat
    );
  };
  // block planks go round the house course by course. c: { n, m2, b }
  T.blockErste = c =>
    S(
      'Die erste Runde Blockbohlen',
      'Die unterste Bohle ringsum setzen, die Feder nach oben. An den Ecken greifen die Bohlen mit ihren Ausschnitten überkreuz ineinander und stehen 7 cm über. Nur mit Schlagholz und Gummihammer niederklopfen.',
      'Die erste Runde liegt an allen vier Ecken auf einer Höhe. Jeder Fehler hier wandert bis unters Dach.',
      'Die Nut nach oben drehen. Der Regen steht darin wie in einer Rinne.',
      '',
      ['Gummihammer', 'Schlagholz', WW, BAND],
      [`${de(c.m2, 1)} m² Blockbohlen, ${cm(c.b)} hoch`]
    );
  T.blockRest = c =>
    S(
      `Runde 2 bis ${c.n}`,
      'Immer eine ganze Runde fertig setzen, dann die nächste. Die Bohlen nicht starr an die Pfosten schrauben, sondern in Langlöchern: Eine Blockwand setzt sich im ersten Jahr um ein bis zwei Zentimeter.',
      'Die Köpfe an den Ecken stehen senkrecht übereinander, und keine Fuge lässt Licht durch.',
      'Fenster und Tür oben satt einbauen. Dort 2 cm Luft lassen und mit Hanf füllen, sonst hängt die Wand auf dem Rahmen.',
      '',
      ['Gummihammer', 'Schlagholz', AS, WW],
      ['Schrauben mit großen Scheiben', 'Stopfhanf']
    );
  T.blockGiebel = c =>
    S(
      c.keil ? 'Keile unter dem Dach schließen' : 'Giebel aufsetzen',
      c.keil
        ? `Die letzten Bohlen laufen schräg aus. Mit ${grad(c.neig)} zuschneiden und damit die beiden Keile zwischen Seitenwand und Dach schließen.`
        : `Über dem Rähm werden die Bohlen kürzer. Beide Enden mit ${grad(c.neig)} schneiden und Reihe um Reihe bis unter den First setzen, an beiden Giebeln.`,
      'Oben bleiben 2 cm Luft zum Dach: Die Bohlen setzen sich, die Sparren nicht.',
      'Die Feder der letzten Bohle stehen lassen. Sie drückt sonst gegen die Schalung.',
      'Von zwei Leitern aus arbeiten und die Stücke anreichen lassen.',
      [SAEGE, 'Schmiege', AS, LEITER],
      [`${de(c.m2, 1)} m² Blockbohlen`]
    );
  // c: { n (corners), h }
  T.eckbretter = c =>
    S(
      'Eckbretter',
      `An ${c.n === 4 ? 'jede Ecke' : `die ${zahl(c.n)} freien Ecken`} zwei Bretter von 9 cm übereck, bis ${m(c.h)} lang. Das erste bündig an die Kante schrauben, das zweite stößt stumpf dagegen und deckt dessen Rand.`,
      'Die Kante läuft von unten bis oben schnurgerade, kein Stirnholz der Schalung schaut mehr heraus.',
      'Die Ecke auf Gehrung schneiden. Draußen öffnet sich die Fuge nach dem ersten Sommer.',
      '',
      [AS, SAEGE, WW, LEITER],
      [`${c.n * 2} Bretter 9 × 2, bis ${m(c.h)}`, `${c.n * 12} Edelstahlschrauben`]
    );
  // the glass houses. c: { n (rows), m2 }
  T.bruestung = c =>
    S(
      'Brüstung verschalen',
      `Unter den Scheiben schützt eine Brüstung von 50 cm vor Spritzwasser und Fußtritten. Ringsum ${zahl(c.n)} Reihen Bretter von unten nach oben, jedes greift 2 cm über das untere.`,
      'Die Oberkante liegt ringsum bündig mit dem Riegel. Darauf stehen gleich die Scheiben.',
      'Die Bretter innen anbringen. Außen läuft der Regen ab, innen läuft er hinein.',
      '',
      [AS, SAEGE, WW],
      [`${de(c.m2 * 1.15, 1)} m² Bretter 20 mm`, `${auf(c.m2 * 12, 50)} Edelstahlschrauben`]
    );
  // c: { b, h }
  T.scheibe1 = c =>
    S(
      'Die erste Scheibe',
      `Rundum eine Leiste in das Feld schrauben, darauf Dichtband, dann die Scheibe auf zwei Klötze stellen und mit der zweiten Leiste klemmen. Hier sind es ${cm(c.b)} × ${m(c.h)}. Ringsum bleiben 3 mm Luft zum Holz.`,
      'Das Dichtband liegt ohne Lücke an, und nichts klemmt.',
      'Die Scheiben bestellen, bevor der Rahmen steht. Jedes Feld an drei Stellen messen, das kleinste Maß zählt, davon 6 mm abziehen.',
      'Glas trägt man hochkant und mit Handschuhen.',
      [AS, 'Verglasungsklötze', 'zwei Saugheber'],
      ['1 Scheibe ESG 4 mm', 'Dichtband', 'Glasleisten']
    );
  // c: { n, m2 }
  T.scheiben = c =>
    S(
      'Die übrigen Scheiben',
      `Feld für Feld ringsum, noch ${c.n} Scheiben, zuletzt die über der Tür. Mindestens ein Feld auf jeder Seite zum Öffnen einplanen: Ein Glashaus braucht Luft, auch im Winter an sonnigen Tagen.`,
      'Von außen gesehen laufen alle Kanten auf einer Höhe.',
      'Alles fest verglasen. Ohne Lüftung wird es im Mai über 40 °C heiß.',
      'Bruchglas sofort einsammeln, feste Schuhe tragen.',
      [AS, 'Verglasungsklötze', 'zwei Saugheber', LEITER],
      [`${c.n} Scheiben, ${de(c.m2, 1)} m²`, 'Dichtband', 'Glasleisten']
    );
  // c: { n, keil }
  T.giebelglas = c =>
    S(
      c.keil ? 'Glaskeile unter dem Dach' : 'Giebeldreiecke verglasen',
      `Unter dem Dach ${c.n === 1 ? 'bleibt ein schräges Feld' : `bleiben ${zahl(c.n)} schräge Felder`}. Aus Pappe eine Schablone schneiden, danach die Scheiben zuschneiden lassen und wie die anderen in Leisten setzen.`,
      'Die Schablone passt ohne Druck und hat rundum 3 mm Luft.',
      'Beide Seiten nach derselben Schablone bestellen, ohne nachzumessen. Kein Gerüst ist ganz gleich.',
      'Von zwei Leitern aus einsetzen, unten steht niemand.',
      ['Cuttermesser', 'Pappe', AS, LEITER],
      [`${c.n} Scheiben nach Schablone`, 'Leisten', 'Dichtband']
    );
  // ---------------------------------------------------------------- windows and doors ----------------------------------------------------------------
  // c: { b, h, wo („in der Vorderwand“), fix, kg, n, innen }
  T.fenster1 = c =>
    S(
      `Das ${c.n > 1 ? 'erste ' : ''}Fenster einsetzen`,
      `Das Fenster, ${de(c.b * 100, 0)} × ${cm(c.h)}, ${c.wo} auf zwei Klötze stellen, mit Keilen ausrichten und seitlich in die Pfosten schrauben. Die Fuge mit Hanf stopfen. Außen decken drei Bretter den Spalt, unten kommt ein Fensterbrett mit Gefälle nach außen${c.innen ? ', innen ein schmales Brett' : ''}.`,
      c.fix
        ? 'Ein Becher Wasser läuft über das Fensterbrett nach außen ab, nichts bleibt in der Ecke stehen.'
        : 'Den Flügel halb öffnen und loslassen. Bleibt er stehen, ist der Rahmen im Lot.',
      'Oben fest verkeilen. Der Sturz senkt sich unter Schnee ein wenig, deshalb oben 5 mm Luft lassen.',
      c.kg > 25 ? 'Zu zweit einsetzen, einer innen, einer außen.' : '',
      [WW, 'Keile', AS, 'Stechbeitel'],
      [`1 Fenster ${de(c.b * 100, 0)} × ${cm(c.h)}`, '4 Rahmenschrauben', 'Stopfhanf', 'Bretter für außen']
    );
  T.fenster2 = c =>
    S(
      c.n === 1 ? 'Das zweite Fenster' : 'Die übrigen Fenster',
      `${c.n === 1 ? `Das zweite sitzt ${c.wo}` : `Noch ${zahl(c.n)} Fenster, ${c.wo}`}. Wieder Klötze, Keile, Schrauben, Hanf, dann die Bretter außen. Die Höhe von der Oberkante des ersten Fensters übertragen.`,
      'Von außen gesehen liegen alle Oberkanten und die Tür auf einer Linie.',
      'Die Fuge vergessen und gleich die Bretter davor schrauben. Ohne Hanf zieht es im Winter.',
      '',
      [WW, 'Keile', AS, 'Schlauchwaage'],
      [`${c.n === 1 ? '1 Fenster' : c.n + ' Fenster'}`, `${c.n * 4} Rahmenschrauben`, 'Stopfhanf', 'Bretter für außen']
    );
  // c: { b, h, nr, durch }
  T.zarge = c =>
    S(
      c.durch ? 'Durchgang zum Haus auskleiden' : c.nr ? `Rahmen der ${c.nr + 1}. Tür` : 'Türrahmen einbauen',
      c.durch
        ? `Die Schwelle schließt die Lücke in den Dielen. Danach die Futterbretter links, rechts und oben, im Licht ${de(c.b * 100, 0)} × ${cm(c.h)}. Sie decken die Fuge zwischen altem und neuem Bau.`
        : `Zuerst die Schwelle einlegen, sie schließt die Lücke in den Dielen. Dann die Futterbretter links, rechts und oben, im Licht ${de(c.b * 100, 0)} × ${cm(c.h)}. Mit Keilen ins Lot bringen und durch die Keile in die Pfosten schrauben.`,
      `Oben, in der Mitte und unten gemessen: dreimal ${de(c.b * 100, 0)} cm. Auch über Kreuz ist es gleich.`,
      c.durch
        ? 'Das Futter an beiden Bauten festschrauben. Sie bewegen sich verschieden, nur am Anbau befestigen.'
        : c.nr
          ? 'Die Schwelle höher legen als die Dielen. Jeder stolpert darüber, und die Schubkarre kommt nicht hinein.'
          : 'Den Rahmen nach dem Pfosten ausrichten. Der Pfosten darf ein wenig schief sein, der Rahmen nicht.',
      '',
      [WW, 'Keile', AS, WINKEL],
      [`${de(2 * c.h + c.b, 1)} m Futterbrett`, 'Schwelle aus hartem Holz', '8 Schrauben 6 × 100']
    );
  // c: { h, lw, dbl, glas, kg, durch, nr }
  T.tuer = c =>
    S(
      c.nr ? `Die ${c.nr + 1}. Tür einhängen` : c.dbl ? 'Doppeltür einhängen' : 'Tür einhängen',
      `${c.dbl ? 'Jeden Flügel' : 'Den Türflügel'}, ${de(c.lw * 100, 0)} × ${cm(c.h)} und rund ${kg(c.kg)}, auf Keile stellen und mit je einer Schraube an die Bänder hängen. Prüfen, dann erst alle Schrauben setzen. ${c.durch ? 'Die Tür schlägt in den Anbau auf.' : 'Die Tür geht nach außen auf, so bleibt innen Platz.'}`,
      c.nr
        ? `Beide Türen stehen offen: Es zieht einmal quer durch, und kein Blatt schlägt zu${c.nr > 1 ? '. Auch hier' : ''}.`.replace(
            '. Auch hier',
            ''
          )
        : c.dbl
          ? 'In der Mitte bleibt von oben bis unten derselbe Spalt, beide Flügel liegen in einer Ebene.'
          : 'Die Tür bleibt in jeder Stellung stehen. Fällt sie zu, ist der Rahmen nicht im Lot.',
      c.nr
        ? 'Die Bänder auf die andere Seite setzen, ohne zu überlegen. Die Tür soll zu der Seite aufgehen, wo niemand im Weg steht.'
        : 'Unten zu wenig Luft lassen. Bei Schnee und Laub geht sie dann nicht mehr auf, 8 mm reichen.',
      c.glas ? 'Glastüren nur zu zweit bewegen, Handschuhe tragen.' : '',
      [AS, 'Keile', 'Stechbeitel', WW],
      [`${c.dbl ? 6 : 3} Bänder`, 'Schloss und Griff', 'Schließblech']
    );
  // c: { h, b, n }
  T.stufe = c =>
    S(
      c.n > 1 ? 'Trittstufen vor die Türen' : 'Trittstufe vor die Tür',
      `Der Boden liegt 25 cm über dem Rasen, zu hoch für einen Schritt. ${c.n > 1 ? 'Jede Stufe' : 'Die Stufe'}, ${m(c.b)} breit und ${cm(c.h)} hoch, steht auf Gehwegplatten in Splitt und teilt die Höhe in zwei gleiche Schritte.`,
      'Auf der vorderen Kante stehen: Nichts wippt, und Wasser läuft vom Haus weg.',
      'Die Stufe am Haus festschrauben. Hebt sie der Frost, drückt sie die Schwelle hoch, 1 cm Fuge lassen.',
      '',
      ['Spaten', WW, 'Gummihammer', AS],
      [`${c.n * 2} Gehwegplatten 30 × 30`, `${de(c.b * c.n, 1)} m Bohle`]
    );
  // ---------------------------------------------------------------- porch ----------------------------------------------------------------
  // c: { n, l, balken, m2 }
  T.verandaDielen = c =>
    S(
      'Dielen auf der Veranda',
      `Vom Haus nach vorn ${c.n} Dielen, ${m(c.l)} lang, mit 5 mm Fuge, damit der Regen abläuft. Um die Pfosten herum aussägen. Auf jedem Balken zwei Schrauben aus Edelstahl, vorgebohrt, sonst reißt die Lärche.`,
      'Die Schraubenköpfe sitzen bündig und in einer Linie. Am Haus bleibt 1 cm Luft.',
      'Verzinkte Schrauben nehmen. In Lärche laufen schwarze Streifen heraus.',
      '',
      [AS, 'Bohrer mit Senker', SAEGE, 'Abstandshalter 5 mm'],
      [`${de(c.m2 * 1.05, 1)} m² Dielen 27 mm`, `${auf(c.n * c.balken * 2, 50)} Edelstahlschrauben 5 × 60`]
    );
  // c: { staebe, l, h }
  T.gelaender = c =>
    S(
      'Geländer links und rechts',
      `Je Seite zwei Holme 4 × 7 cm vom Haus zum Pfosten, der obere ${cm(c.h)} über den Dielen. Darunter ${zahl(Math.round(c.staebe / 2))} Stäbe in gleichem Abstand. Die Stäbe in einem Zug auf Länge sägen und vor dem Schrauben alle anzeichnen.`,
      'Kein Zwischenraum ist breiter als 12 cm. Dann kann kein Kind den Kopf hindurchstecken.',
      'Am einen Ende anfangen und am anderen ein schmales Restfeld behalten. Vorher die ganze Länge teilen.',
      'Kräftig am Holm rütteln, bevor sich jemand anlehnt.',
      [AS, 'Handsäge', BAND, WW],
      [`4 Holme 4 × 7, ${m(c.l)}`, `${c.staebe} Stäbe`]
    );
  // c: { b, h, wo }
  T.verandaStufe = c =>
    S(
      `Stufe vor die ${c.wo || 'Veranda'}`,
      `Mittig davor eine Stufe, ${m(c.b)} breit und ${cm(c.h)} hoch, auf Gehwegplatten in Splitt. So sind es zwei gleiche Schritte hinauf.`,
      'Beide Schritte sind auf 5 mm gleich hoch. Über ungleiche Stufen stolpert jeder.',
      'Das Holz in den Rasen legen. Nach einem Winter ist es faul und schief.',
      '',
      ['Spaten', WW, 'Gummihammer'],
      ['4 Gehwegplatten 30 × 30', `${de(c.b * 2, 1)} m Bohle`]
    );
  // ---------------------------------------------------------------- gutter ----------------------------------------------------------------
  // c: { n, l }
  T.rinne = c =>
    S(
      c.n > 1 ? 'Dachrinnen einhängen' : 'Dachrinne einhängen',
      `Den ersten Rinnenhalter am hohen Ende anschrauben, den letzten am Fallrohr ${cm(Math.max(0.01, Math.round(c.l * 0.3) / 100))} tiefer, dazwischen eine Schnur und alle 60 cm ein Halter. Dann die Rinne einhängen, ${c.n > 1 ? `an jeder Traufe ${m(c.l)}` : m(c.l) + ' lang'}.`,
      'Einen Becher Wasser am hohen Ende hineingießen. Er läuft von allein bis zum Ablauf.',
      'Die Rinne genau waagerecht hängen. Dann steht das Wasser und im Winter das Eis.',
      'Zu zweit von zwei Leitern aus, eine lange Rinne knickt sonst in der Mitte.',
      [AS, 'Schnur', LEITER],
      [`${m(c.l * c.n)} Dachrinne`, `${Math.ceil(c.l / 0.6 + 1) * c.n} Rinnenhalter`, `${c.n * 2} Endstücke`]
    );
  // c: { l, n: how many sides have one }
  T.fallrohr = c =>
    S(
      c.n > 1 ? 'Fallrohre und Regentonnen' : 'Fallrohr und Regentonne',
      `${c.n > 1 ? 'An jeder Seite den' : 'Den'} Ablauf in die Rinne setzen, das Fallrohr, ${m(c.l)}, darunterstecken und mit zwei Schellen halten. Die Tonne steht auf einer Gehwegplatte in Kies, voll wiegt sie über 200 kg. Das Regenwasser ist hier euer Wasseranschluss.`,
      'Die Tonne kippelt nicht, und das Rohr endet eine Handbreit über dem Rand, damit der Deckel aufgeht.',
      'Den Überlauf vergessen. Beim nächsten Gewitter läuft das Wasser genau ans Fundament.',
      'Den Deckel geschlossen halten, wenn Kinder im Garten sind.',
      [AS, 'Metallsäge', WW, 'Spaten'],
      c.n > 1
        ? [`${m(c.l * c.n)} Fallrohr mit Schellen`, `${c.n} Regentonnen 200 l`, `${c.n} Gehwegplatten 50 × 50`]
        : [`${m(c.l)} Fallrohr mit Schellen`, 'Regentonne 200 l', 'Gehwegplatte 50 × 50']
    );
  // ---------------------------------------------------------------- inside ----------------------------------------------------------------
  // c: { regal, garderobe, wo („an die linke Wand“), l }
  T.einbauLaube = c =>
    S(
      c.regal ? (c.garderobe ? 'Wandregal und Haken' : 'Wandregal anschrauben') : 'Hakenleiste anschrauben',
      c.regal
        ? `Zwei Bretter von ${m(c.l)} kommen ${c.wo} auf Konsolen${c.garderobe ? ', neben die Tür eine Hakenleiste in 1,6 m Höhe' : ''}. Alles in Pfosten und Riegel schrauben. Wo sie sitzen, zeigt innen das offene Gerüst.`
        : 'Neben die Tür eine Hakenleiste in 1,6 m Höhe, in die Pfosten geschraubt.',
      'Sich mit einer Hand daran hängen: Nichts gibt nach.',
      'Nur in die Bretter schrauben. Sie sind 2 cm dick, volle Blumentöpfe reißen das Regal heraus.',
      '',
      [AS, WW, BAND],
      [
        ...(c.regal ? [`2 Bretter 22 × 2,5, ${m(c.l)}`, '4 Konsolen'] : []),
        ...(c.garderobe ? ['Hakenleiste 70 cm'] : []),
      ]
    );
  // c: { l, t }
  T.einbauSchuppen = c =>
    S(
      'Regal an die Rückwand',
      `Drei Wangen an die Pfosten der Rückwand schrauben, dazwischen drei Böden über ${m(c.l)}: in 50 cm, 1,05 m und 1,6 m Höhe. Von unten nach oben auflegen und jeden Boden verschrauben.`,
      'Unter den untersten Boden passt ein Eimer. Vor dem Festschrauben ausprobieren.',
      'Das Regal frei hinstellen. Beladen kippt es nach vorn.',
      '',
      [AS, 'Handsäge', WW],
      [`${de(c.l * 3, 1)} m Regalbrett, ${cm(c.t)} tief`, '3 Wangen, 1,75 m']
    );
  // c: { liste (words), art, dinge }
  T.einraeumen = c =>
    c.art === 'orangerie'
      ? S(
          'Kübelpflanzen hineinstellen',
          `Hinein kommen: ${c.liste}. Zitrus stehen am hellsten Platz, zwischen den Kübeln bleibt eine Handbreit für die Luft.`,
          'Kein Blatt berührt die Scheiben. Dort gefriert es zuerst.',
          'Die Pflanzen von einem Tag auf den anderen umstellen. Mitte Mai und im Oktober je eine Woche halbschattig gewöhnen.',
          'Schwere Kübel mit der Sackkarre fahren.',
          ['Sackkarre', 'Gießkanne'],
          c.dinge
        )
      : S(
          c.art === 'schuppen' ? 'Geräte einräumen' : 'Einrichten',
          c.art === 'schuppen'
            ? `Jetzt zieht ein, wofür gebaut wurde: ${c.liste}. Was jede Woche gebraucht wird, hängt neben der Tür, Schweres steht unten.`
            : `Einmal durchfegen, dann alles hineintragen: ${c.liste}. Das Größte zuerst, solange noch Platz zum Drehen ist.`,
          'Tür und Fenster gehen ganz auf, nichts steht im Weg.',
          'Alles dicht an die Außenwände schieben. Zwei Finger Luft dahinter, sonst schimmelt es im Winter.',
          '',
          ['Besen', 'Handschuhe'],
          c.dinge
        );
  // c: { weg, m3, karren, lfm }
  T.beete = c =>
    S(
      'Zwei Beete einfassen',
      `Links und rechts Bretter von 23 cm Höhe aufstellen, dazwischen bleibt ein Weg von ${cm(c.weg)}. Unten Kompost, oben gute Gartenerde einfüllen, zusammen ${m3(c.m3)} oder ${c.karren} Schubkarren.`,
      'Die Erde endet drei Finger unter dem Brett. Dann schwemmt das Gießwasser nichts auf den Weg.',
      'Erde direkt gegen die Wand schütten. Sie hält das Holz nass, das Brett gehört dazwischen.',
      '',
      ['Schaufel', 'Schubkarre', AS, 'Rechen'],
      [`${de(c.lfm, 1)} m Beetbrett`, `${m3(c.m3)} Kompost und Erde`]
    );
  // c: { tomaten }
  T.pflanzen = c =>
    S(
      'Bepflanzen',
      `Links ${stk(c.tomaten, 'eine Tomate', 'Tomaten')} mit gut einem halben Meter Abstand, jede an einem Stab. Rechts Salat und Erdbeeren, sie bleiben niedrig und nehmen niemandem das Licht.`,
      'Die Tomaten stehen bis zu den ersten Blättern in der Erde. Am Stiel wachsen neue Wurzeln.',
      'Über die Blätter gießen. Unter Glas holt sich nasses Laub die Braunfäule.',
      '',
      ['Pflanzkelle', 'Gießkanne'],
      [`${c.tomaten} Tomaten mit Stäben`, 'Salat', 'Erdbeeren']
    );
  // ---- the sauna. c: { m2 }
  T.saunaDaemmen = c =>
    S(
      'Dämmen, Dampfsperre kleben',
      `Zwischen die Pfosten 5 cm Mineralwolle, darüber an Wänden und Decke Alufolie, die blanke Seite nach innen: ${de(c.m2, 0)} m². Die Bahnen 10 cm überlappen und jede Naht mit Aluband kleben. Dünne Latten darauf halten Luft hinter der Verkleidung. ${c.strom ? 'Das Kabel zum Ofen kommt vorher in die Wand, auf die kalte Seite der Dämmung. ' : ''}Das alles ist nicht gezeichnet.`,
      'Innen eine Lampe einschalten: Von außen schimmert nirgends Licht durch eine Naht.',
      'Ein Loch übersehen. Der Dampf zieht hindurch, wird in der Wolle zu Wasser, und das Gerüst fault.',
      'Mineralwolle juckt und staubt: Handschuhe, Brille, Staubmaske.',
      ['Dämmstoffmesser', 'Tacker', 'Cuttermesser'],
      [
        `${auf(c.m2, 1)} m² Mineralwolle 50 mm`,
        `${auf(c.m2 * 1.15, 1)} m² Alufolie mit Klebeband`,
        `${auf(c.m2 * 2, 5)} m Latten`,
      ]
    );
  // c: { n, m2 }
  T.saunaWand = c =>
    S(
      'Wände verkleiden',
      `Espe oder Fichte ohne Harz, 15 mm dick, waagerecht von unten nach oben, ${c.n} Reihen ringsum. Die Klammer sitzt verdeckt in der Nut, denn ein Nagelkopf wird bei 90 °C so heiß, dass er brennt.`,
      'Unten bleiben 2 cm Luft zum Boden. Dort trocknet das Holz nach dem Aufguss.',
      'Kiefer oder Lärche nehmen. In der Hitze tropft Harz heraus.',
      '',
      ['Tacker', SAEGE, WW, 'Schlagholz'],
      [`${de(c.m2 * 1.1, 1)} m² Profilholz Espe`, 'Profilholzklammern']
    );
  // c: { n, l, m2 }
  T.saunaDecke = c =>
    S(
      'Decke verkleiden',
      `${Zahl(c.n)} Bretter von ${m(c.l)} quer über den Raum. Einer stützt mit einer Latte von unten, der andere klammert. ${c.strom ? 'Ringsum bleibt eine Fuge von 1 cm zur Wand, am Ende verdeckt sie eine Leiste.' : 'Wo später das Rohr durchgeht, bleibt ein Feld von 50 × 50 cm frei.'}`,
      'Eine lange Latte darunter gehalten zeigt: Die Decke hängt nirgends durch.',
      c.strom
        ? 'Die Bretter stramm an die Wand schieben. Beim Aufguss wird das Holz breiter und drückt sich hoch.'
        : 'Das Loch für das Rohr knapp ausschneiden. Wie viel Abstand das Holz braucht, steht auf dem Typenschild des Ofens.',
      'Arbeiten über Kopf: Schutzbrille auf und öfter abwechseln.',
      ['Tacker', SAEGE, LEITER, 'Stützlatte'],
      [`${de(c.m2 * 1.1, 1)} m² Profilholz Espe`]
    );
  // c: { to (depth of the upper bench), boecke, lfm }
  T.saunaBank = c =>
    S(
      'Zwei Bänke bauen',
      `Die obere Bank liegt 95 cm hoch und ist ${cm(c.to)} tief, die untere davor ist Stufe und Sitz zugleich. Zuerst die Böcke stellen, dann die Leisten mit 1 cm Fuge auflegen und von unten verschrauben. An die Rückwand kommen zwei Lehnbretter.`,
      'Probesitzen: Von der oberen Bank bis zur Decke bleibt gut ein Meter.',
      'Von oben schrauben. Auf einem heißen Schraubenkopf sitzt keiner zweimal.',
      '',
      [AS, SAEGE, WW, 'Schleifpapier'],
      [
        `${de(c.lfm, 0)} m Bankleisten Espe`,
        `${c.boecke} Böcke`,
        `rund ${auf(c.lfm * 4, 10)} Edelstahlschrauben 4 × 45`,
      ]
    );
  // c: { kg }
  T.saunaOfen = c =>
    S(
      'Ofenplatz und Ofen',
      `Die Steinplatte reicht 50 cm vor die Feuertür. An die Wände daneben kommen Hitzeschutzplatten mit 2 cm Luft dahinter. Dann den Ofen, rund ${kg(c.kg)}, zu dritt daraufstellen und an den Füßen ausrichten.`,
      'Die Wasserwaage auf dem Ofen steht in beide Richtungen in der Mitte, und die Feuertür bleibt offen stehen.',
      'Die Abstände schätzen. Es gilt das Maß auf dem Typenschild.',
      'Den Ofen leer tragen, Türen und Rost vorher herausnehmen.',
      [WW, 'Sackkarre', AS, BAND],
      ['Bodenplatte aus Stein', '2 Hitzeschutzplatten', 'Holzofen für Saunen']
    );
  // planer: a heater that runs on current (gbau/gb_sauna.js). c: { kg, kw }
  T.saunaStrom = c =>
    S(
      'Elektro-Ofen aufstellen',
      `Zuerst die Steinplatte, auf sie tropft beim Aufguss das Wasser. Darauf steht der Ofen mit ${de(c.kw, 1)} Kilowatt, leer wiegt er rund ${kg(c.kg)}. Bis zur Wand und zum Gitter bleibt so viel Luft, wie in seiner Anleitung steht.`,
      'Die Wasserwaage auf dem Ofen steht in beide Richtungen in der Mitte, und nirgends berührt ihn Holz.',
      'Den Ofen nach Gefühl größer kaufen. Ein Kilowatt je Kubikmeter Raum genügt, bei viel Glas etwas mehr.',
      '',
      [WW, AS, BAND],
      ['Bodenplatte aus Stein', `Elektro-Ofen für Saunen, ${de(c.kw, 1)} kW`]
    );
  T.saunaAnschluss = () =>
    S(
      'Steuerung und Anschluss',
      'Das Steuergerät hängt draußen neben der Tür, denn in die heiße Kabine gehören keine Schalter. So ein Ofen läuft mit Drehstrom: Er bekommt ein eigenes Kabel mit fünf Adern aus der Verteilung im Haus. Den Graben dafür, 60 cm tief mit einem Bett aus Sand, kann man selbst ausheben.',
      'Nach der eingestellten Zeit geht der Ofen von selbst aus.',
      'Erst die Sauna bauen und dann fragen, ob der Hausanschluss reicht.',
      'Anschließen, absichern und messen darf nur eine Elektrofachkraft.',
      ['Spaten', AS, 'Schraubendreher'],
      ['Steuergerät für den Saunaofen', 'Kabel mit fünf Adern', 'Sand und Warnband']
    );
  // c: { strom }
  T.saunaSteine = c =>
    S(
      'Saunasteine einschichten',
      c.strom
        ? 'Die Steine waschen und locker um die Heizstäbe schichten, große nach unten, kleine obenauf. Zwischen ihnen muss heiße Luft aufsteigen können.'
        : 'Die Steine waschen und locker in den Korb schichten, große nach unten, kleine obenauf. Zwischen ihnen muss heiße Luft aufsteigen können.',
      c.strom ? 'Von oben sind überall Lücken zu sehen, aber kein Heizstab.' : 'Von oben sind überall Lücken zu sehen.',
      c.strom
        ? 'Die Steine fest zwischen die Stäbe drücken. Dann verbiegen sie sich und brennen durch.'
        : 'Feldsteine vom Acker nehmen. Sie können in der Hitze platzen.',
      '',
      ['Eimer', 'Bürste'],
      ['rund 25 kg Saunasteine']
    );
  // c: { l, ueber }
  T.saunaRohr = c =>
    S(
      'Ofenrohr durch das Dach',
      `Das Rohr geht vom Ofen senkrecht durch Decke und Dach und endet ${cm(c.ueber)} darüber, zusammen ${m(c.l)}. Ab der Decke ist es doppelwandig. Auf dem Dach dichtet eine Manschette, obenauf sitzt die Regenhaube.`,
      'Jedes Rohr steckt in dem darunter. Kondenswasser läuft dann innen zurück in den Ofen und nicht außen herunter.',
      'Holz oder Dämmung ans Rohr lassen. Den Abstand vom Typenschild einhalten und mit Steinwolle füllen.',
      'Vor dem ersten Feuer nimmt der Schornsteinfeger alles ab. Am besten schon vor dem Kauf des Ofens anrufen.',
      ['Stichsäge', 'Blechschere', AS, LEITER],
      [`${m(c.l)} Ofenrohr`, 'Dachdurchführung', 'Regenhaube']
    );
  // c: { strom }
  T.saunaFertig = c =>
    c.strom
      ? S(
          'Ofengitter, Lüftung, Probeheizen',
          'Ein Gitter aus Leisten hält die Beine vom heißen Ofen fern. Frische Luft kommt unten neben dem Ofen herein, verbrauchte zieht gegenüber unter der oberen Bank ab. Zum ersten Mal eine Stunde leer und bei offener Tür heizen, bis nichts mehr riecht.',
          'Einen Streifen Papier vor das untere Gitter halten: Er weht nach innen.',
          'Die Lüftung zustopfen, um Strom zu sparen. Dann wird die Luft stickig, und das Holz trocknet nicht mehr.',
          'Nie ein Handtuch auf oder über den Ofen hängen. Die Tür geht nach außen auf und hat kein Schloss.',
          [AS, 'Handsäge', 'Lochsäge'],
          ['Leisten Espe', '2 Lüftungsgitter']
        )
      : S(
          'Ofengitter, Lüftung, Probeheizen',
          'Ein Gitter aus Leisten hält die Beine vom heißen Ofen fern. Frische Luft kommt unten neben dem Ofen herein, verbrauchte zieht gegenüber unter der oberen Bank ab. Zum ersten Mal zwei Stunden leer und bei offener Tür heizen, bis der Lack ausgebrannt ist.',
          'Ein Streichholz vor das untere Gitter halten: Die Flamme neigt sich nach innen.',
          'Die Lüftung zustopfen, um Wärme zu sparen. Dem Feuer und den Menschen fehlt dann der Sauerstoff.',
          'Die Tür geht nach außen auf und hat kein Schloss. Ein Kohlenmonoxid-Melder gehört dazu.',
          [AS, 'Handsäge', 'Lochsäge'],
          ['Leisten Espe', '2 Lüftungsgitter', 'Kohlenmonoxid-Melder']
        );
  // ---------------------------------------------------------------- done ----------------------------------------------------------------
  // c: { farbe (true: painted), name, haus, rinne }
  T.fertig = c =>
    S(
      'Nachziehen und aufräumen',
      `Nach ein paar warmen Tagen alle Schrauben nachziehen, denn das Holz ist geschwunden. ${c.farbe ? `Dann der zweite Anstrich, „${c.name}“, von oben nach unten.` : 'Lärche darf ohne Anstrich grau werden, das schadet ihr nicht.'} Böcke und Reste wegräumen, jede Schraube aus dem Rasen sammeln und sich zusammen davorsetzen.`,
      c.haus
        ? 'Nach dem ersten kräftigen Regen mit der Taschenlampe unter Dach und Boden schauen: Alles ist trocken.'
        : 'Nach dem ersten Sturm einmal rütteln: Nichts hat sich gelockert.',
      `Danach nie mehr hinschauen. Eine halbe Stunde im Jahr genügt: ${c.rinne ? 'Laub aus der Rinne, ' : ''}Schrauben nachziehen, Holz ansehen.`,
      '',
      [AS, ...(c.farbe ? ['Pinsel'] : []), 'Magnet für Schrauben', 'Besen'],
      c.farbe ? ['Farbe für den zweiten Anstrich'] : []
    );
  // parts nobody named: c: { phase, namen }
  T.weiteres = c =>
    S(
      `${c.phase}: ${c.namen.length === 1 ? c.namen[0] : 'der Rest'}`,
      `Jetzt ${c.namen.length === 1 ? 'kommt' : 'kommen'} noch ${und(c.namen)}. Alles bereitlegen und von unten nach oben einsetzen.`,
      'Jedes Teil sitzt fest auf dem, was schon steht.',
      'Oben anfangen. Dann fehlt dem Teil der Halt.',
      '',
      [AS, WW, BAND]
    );
  // ---------------------------------------------------------------- open structures ----------------------------------------------------------------
  // two props and a batten where no king post carries the ridge
  T.hilfsstuetzen = c =>
    S(
      'Zwei Hilfsstützen unter den First',
      `Ein offenes Dach hat keine Giebelwand, an der sich etwas halten könnte. Deshalb stehen für diesen Tag zwei Stützen in der Mitte, ${m(c.l)} hoch, jede mit zwei schrägen Füßen gegen das Kippen, und obenauf eine Latte. An ihr finden die Sparren Halt, bis sie verschraubt sind.`,
      'Die Latte liegt waagerecht und genau in der Mitte zwischen beiden Traufen.',
      'Die Sparren ohne Hilfe zu zweit gegeneinanderlehnen. Ein Paar steht so nie im Lot.',
      '',
      [SAEGE, WW, AS, BAND],
      ['2 Kanthölzer als Stützen', '4 Latten für die Füße', '1 Latte']
    );
  // c: { tisch, l, lfm }
  T.tisch = c =>
    S(
      c.tisch ? 'Tisch und zwei Bänke bauen' : 'Bank bauen',
      `${c.tisch ? 'Zuerst die drei Gestelle' : 'Zuerst das Gestell'} aus Kantholz verschrauben, dann die Bretter mit 1 cm Fuge auflegen, zusammen ${de(c.lfm, 0)} m. Von unten schrauben, dann bleibt die Fläche glatt und das Wasser steht in keinem Schraubenloch.`,
      'Nichts wackelt, wenn sich jemand auf die Kante setzt. Kippelt ein Bein, ein wenig davon absägen.',
      'Die Kanten scharf lassen. Einmal mit dem Schleifklotz brechen, dann splittert nichts.',
      '',
      [AS, 'Handsäge', WINKEL, 'Schleifpapier'],
      [
        `${de(c.lfm, 0)} m Bretter 9 × 2,8`,
        'Kanthölzer 5 × 5',
        `rund ${auf(c.lfm * 3, 10)} Edelstahlschrauben 4,5 × 60`,
      ]
    );
  // c: { rm }
  T.brennholz = c =>
    S(
      'Brennholz stapeln',
      `Die Scheite quer einschichten, die Schnittflächen nach vorn, gut ${de(c.rm, 1)} Raummeter. Hinten eine Handbreit Luft lassen. So zieht der Wind hindurch, und das Holz ist nach zwei Sommern trocken.`,
      'Der Stapel lehnt ganz leicht nach hinten und kippt nicht, wenn man oben ein Scheit herauszieht.',
      'Frisches Holz mit einer Plane zudecken. Es braucht Wind, unter der Plane schimmelt es.',
      'Kinder nicht auf den Stapel klettern lassen.',
      ['Handschuhe', 'Schubkarre'],
      [`${de(c.rm, 1)} Raummeter Brennholz`]
    );
  // c: { n, m3 (concrete), an, glas }
  T.betonLoecher = c =>
    S(
      `${c.n} Löcher graben`,
      `An jedem Punkt ein Loch von ${de(c.k * 100, 0)} × ${cm(c.k)} abstechen und 80 cm tief graben, bis in den gewachsenen Boden. So tief friert es hier nicht. Unten 10 cm Schotter hineingeben und feststampfen, dann läuft Wasser unter dem Beton weg.`,
      'Der Zollstock steht in jedem Loch auf derselben Tiefe, gemessen von der Schnur.',
      'Oben breit und unten spitz graben. Ein solcher Klotz hebt sich im Frost wie ein Korken.',
      c.an
        ? 'Am Haus immer nur ein Loch offen haben und gleich betonieren, sonst gibt der Boden unter der alten Wand nach.'
        : 'Offene Löcher abdecken, wenn ihr geht.',
      ['Spaten', 'Handbagger oder Erdbohrer', 'Handstampfer', 'Schubkarre'],
      [`rund ${kg(c.n * c.k * c.k * 0.1 * 1700)} Schotter 0–32`]
    );
  T.betonSchalen = c =>
    S(
      'Schalrahmen setzen',
      `Über jedes Loch einen Rahmen aus vier Brettern. Er formt den Kopf, der ${cm(c.ueber)} aus dem Boden schaut. Mit der Schnur alle ${c.n} Rahmen in eine Flucht und mit der Wasserwaage auf eine Höhe bringen.`,
      'Von oben entlang der Schnur geschaut liegen alle Rahmen genau in einer Reihe.',
      'Den Kopf bündig mit dem Rasen enden lassen. Dann steht das Holz bei jedem Regen im Wasser.',
      '',
      ['Hammer', WW, 'Handsäge', 'Schnur'],
      [`${c.n * 4} Brettstücke, 35 cm`, `${c.n * 16} Nägel 2,8 × 65`]
    );
  T.betonGiessen = c =>
    S(
      'Beton mischen und einfüllen',
      `Zusammen rund ${m3(c.m3)} Beton, von Hand in kleinen Portionen: ein Teil Zement, vier Teile Kies, nur so viel Wasser, dass die Mischung erdfeucht bleibt. Einfüllen, stochern, oben glatt abziehen${c.schuh ? ' und in jeden Kopf gleich den Pfostenschuh drücken' : ''}.`,
      c.schuh
        ? 'Die Pfostenschuhe stehen senkrecht und in einer Flucht. Danach zwei Tage warten, bevor Last darauf kommt.'
        : 'Wenn keine Blasen mehr aufsteigen und die Oberfläche geschlossen ist, ist der Beton dicht. Danach zwei Tage warten.',
      'Zu viel Wasser. Der Beton läuft dann schön, wird aber nie richtig fest.',
      'Frischer Beton ätzt. Handschuhe und Brille tragen, Spritzer sofort abwaschen.',
      ['Mischkübel', 'Schaufel', 'Eimer', 'Latte', 'Kelle'],
      [
        `${Math.ceil((c.m3 * 320) / 25)} Sack Zement`,
        `${de(c.m3 * 1.85, 1)} t Kies 0–16`,
        ...(c.schuh ? [`${c.n} Pfostenschuhe`] : []),
      ]
    );
  // c: { n, q, l, l2 (the high row), an, latten }
  T.pfosten1 = c =>
    S(
      'Der erste Pfosten',
      `Nach zwei Tagen die Schalbretter abnehmen und die Löcher verfüllen. Den Pfosten ${c.q} × ${c.q} cm auf ${m(c.l)} sägen, in den Pfostenschuh stellen und mit der Zwinge halten. Zwei Latten als Stützen anschrauben, quer zueinander, unten an Pflöcke. Dann erst den Schuh verschrauben.`,
      'Die Wasserwaage zeigt an zwei Seiten senkrecht. Nach dem Schrauben noch einmal prüfen.',
      'Nur eine Stütze setzen. In die andere Richtung kippt der Pfosten beim ersten Windstoß.',
      'Einer hält den Pfosten, bis beide Stützen fest sind.',
      [SAEGE, WW, AS, ZWINGEN, 'Hammer'],
      [`1 Pfosten ${c.q} × ${c.q}, ${m(c.l)}`, '2 Latten', '2 Pflöcke', `2 Schlossschrauben M10 × ${c.q * 10 + 40}`]
    );
  T.pfosten2 = c =>
    S(
      c.n === 1 ? 'Der zweite Pfosten' : 'Die übrigen Pfosten',
      `Noch ${c.n === 1 ? 'ein Pfosten, auch er' : zahl(c.n) + ' Pfosten, jeder'} mit zwei Stützen.${c.l2 > c.l + 0.01 ? ` Die Reihe ${c.hoch} ist ${m(c.l2)} lang, damit das Dach Gefälle bekommt.` : ''} Die Höhe nicht am Boden messen, sondern mit der Schlauchwaage vom ersten Pfosten übertragen.`,
      c.n === 1
        ? 'Eine gerade Latte über beide Köpfe gelegt liegt genau waagerecht.'
        : 'Eine Schnur vom ersten zum letzten Pfosten einer Reihe berührt alle dazwischen.',
      'Alle Pfosten gleich lang sägen, ohne die Köpfe zu messen. Kein Fundament liegt ganz genau.',
      '',
      [SAEGE, 'Schlauchwaage', AS, WW, 'Schnur'],
      [
        `${c.n} Pfosten ${c.q} × ${c.q}`,
        `${c.n * 2} Latten`,
        `${c.n * 2} Pflöcke`,
        `${c.n * 2} Schlossschrauben M10 × ${c.q * 10 + 40}`, // v25-praxis: only the first post had its bolts
      ]
    );
  // c: { n, l, kg, quer: 'Fußpfette' | 'Zange' | null, lq, steif (knee braces follow) }
  T.pfetten = c =>
    S(
      c.quer ? `Pfetten und ${c.quer}n auflegen` : c.n > 1 ? 'Pfetten auflegen' : 'Pfette auflegen',
      `${c.n > 1 ? 'Auf jede Pfostenreihe eine Pfette' : 'Auf die Pfosten kommt die Pfette'} 8 × 14 cm, ${m(c.l)} lang und rund ${kg(c.kg)} schwer. Zu zweit hinaufheben, auf jedem Pfosten mit zwei Winkeln verschrauben.${c.quer === 'Fußpfette' ? ` Links und rechts verbindet je eine Fußpfette von ${m(c.lq)} die Reihen, auf ihr stehen später die Sparren.` : c.quer === 'Zange' ? ` Zwei Zangen von ${m(c.lq)} halten die Reihen zusammen, sonst schiebt das Dach sie auseinander.` : ''}`,
      'Jede Pfette ist waagerecht und steht links und rechts gleich weit über.',
      'Die Pfette zwischen zwei Pfosten stoßen. Ein Stoß gehört genau über einen Pfosten.',
      'Auf Böcken stehen, nicht auf der letzten Leitersprosse. Einer sagt an, beide heben gleichzeitig.',
      ['zwei Böcke', AS, WW, ZWINGEN],
      [
        `${c.n > 1 ? c.n + ' Kanthölzer' : '1 Kantholz'} 8 × 14, ${m(c.l)}`,
        ...(c.quer ? [`2 Kanthölzer 8 × 14, ${m(c.lq)}`] : []),
        c.pf ? `${c.pf * 2} Winkel` : 'Winkel, zwei je Pfosten', // v25-praxis
      ]
    );
  // c: { n }
  T.kopfbaender = c =>
    S(
      'Kopfbänder einsetzen',
      `Zwischen Pfosten und Pfette ${zahl(c.n)} schräge Hölzer 7 × 7 cm unter 45°, 78 cm an der langen Kante. Sie machen aus jeder Ecke ein Dreieck, und ein Dreieck lässt sich nicht verschieben. Danach dürfen die Stützen weg.`,
      'Beide Schnittflächen liegen satt an. Kräftig am Pfosten rütteln: Nichts gibt nach.',
      'Die Kopfbänder weglassen, weil es ja schon steht. Ohne sie legt der erste Sturm das Dach um.',
      '',
      [SAEGE, AS, WINKEL, 'Bohrer 6 mm'],
      [`${c.n} Kanthölzer 7 × 7, 80 cm`, `${c.n * 4} Schrauben 6 × 160`]
    );
  // c: { n, l, ab, ueb }
  T.auflage = c =>
    S(
      'Auflagehölzer für die Ranken',
      `Quer über die Pfetten ${c.n} Hölzer 5 × 14 cm, hochkant, je ${m(c.l)} lang, alle ${cm(c.ab)} eins. An den Auflagern 2 cm tief ausklinken, dann kippen sie nicht. Sie stehen vorn und hinten ${cm(c.ueb)} über.`,
      'Alle Enden liegen in einer Linie. Eine Schnur vom ersten zum letzten zeigt es.',
      'Die Hölzer flach legen. Hochkant trägt dasselbe Holz fast das Dreifache.',
      'Zu zweit von zwei Leitern aus auflegen.',
      ['Handsäge', 'Stechbeitel', AS, LEITER, 'Schnur'],
      [`${c.n} Kanthölzer 5 × 14, ${m(c.l)}`, `${c.n * 2} Holzbauschrauben 8 × 200`]
    );
  // c: { rows, m }
  T.latten = c =>
    S(
      'Lattenwände anschrauben',
      `An Rückwand und Seiten Latten 9 × 2 cm mit 5 cm Luft dazwischen, ${c.reihen} Reihen, zusammen ${de(c.lfm, 0)} m. Unten beginnen, ein Klotz von 5 cm als Lehre hält den Abstand. Die Vorderseite bleibt offen.`,
      'Die Latten laufen an den Ecken auf gleicher Höhe um. Jetzt halten sie auch das Gerüst im Winkel.',
      'Die Wände dicht machen. Das Holz braucht Wind, sonst schimmelt es unter dem besten Dach.',
      '',
      [AS, SAEGE, WW, 'Klotz 5 cm'],
      [`${de(c.lfm * 1.05, 0)} m Latten 9 × 2`, `${auf(c.lfm * 1.6, 50)} Edelstahlschrauben`]
    );
  // c: { n, l }
  T.lagerUnten = c =>
    S(
      `${Zahl(c.n)} Lagerhölzer auf den Boden`,
      `Kanthölzer 8 × 8 cm, je ${m(c.l)} lang, auf flache Steine legen und ausrichten. Auf ihnen liegt das Brennholz eine Handbreit über der Erde, und der Wind kommt von unten heran.`,
      'Eine Latte quer über alle liegt überall auf.',
      'Paletten oder Holz direkt auf die Erde legen. Die unterste Lage ist im Frühjahr verfault.',
      '',
      ['Spaten', WW],
      [`${c.n} Kanthölzer 8 × 8, ${m(c.l)}`, 'flache Steine']
    );
  // c: { m2 }
  T.kiesboden = c =>
    S(
      'Kiesboden einbauen',
      `Die Grasnarbe abheben, ein Vlies auslegen und Kies 8–16 etwa 5 cm hoch einfüllen, zusammen ${de(c.m2 * 0.05 * 1.7, 1)} t auf ${de(c.m2, 1)} m². Mit dem Rechen eben ziehen. Regen versickert, und unter den Schuhen bleibt es sauber.`,
      'Der Kies liegt bündig mit dem Rasen, der Mäher fährt darüber.',
      'Das Vlies sparen. Nach zwei Sommern wächst mehr Löwenzahn als Kies zu sehen ist.',
      '',
      ['Spaten', 'Schubkarre', 'Rechen'],
      [`${de(c.m2 * 0.05 * 1.7, 1)} t Kies 8–16`, `${auf(c.m2 * 1.1, 1)} m² Vlies`]
    );
  // ---- lean-tos. c: { l, kg, n (anchors), h }
  T.streichbalken = c =>
    S(
      'Streichbalken an die Hauswand',
      `Die Höhe an der Wand anzeichnen: Oberkante ${m(c.h)} über dem Boden, mit der Schlauchwaage auf ganzer Länge. Den Balken 6 × 16 cm, ${m(c.l)} lang und rund ${kg(c.kg)} schwer, mit zwei Latten von unten abstützen und alle 60 cm verankern. Er trägt später die obere Hälfte des Dachs.`,
      'In einer Bretterwand sitzt jede Schraube in einem Ständer. Klopfen verrät ihn: Dort klingt es dumpf.',
      'Nur in die Bretter schrauben. Sie halten den Balken, aber nie ein Dach mit Schnee.',
      'Vor dem Bohren prüfen, ob in der Wand eine Leitung liegt. Bei alten Wänden vorher einen Zimmermann fragen.',
      ['Schlauchwaage', 'Akkubohrer', AS, 'Ringschlüssel', 'Ortungsgerät'],
      [`1 Kantholz 6 × 16, ${m(c.l)}`, `${c.n} Anker M12 mit Scheibe`, 'Dichtband hinter dem Balken']
    );
  // on the house's roof. c: { n, l, h }
  T.dachhalter = c =>
    S(
      'Pfette auf das Hausdach stellen',
      `Unter der niedrigen Traufe wäre keine Stehhöhe. Deshalb sitzen ${zahl(c.n)} Sparrenhalter aus Stahl auf dem Dach des Hauses, 30 cm hinter der Wand, jeder durch die Deckung in einen Sparren geschraubt und mit einer Manschette abgedichtet. Darauf kommt die Pfette 8 × 14 cm, ${m(c.l)} lang.`,
      'Jeder Halter sitzt genau über einem Sparren. Von innen ist die Schraubenspitze im Holz zu sehen.',
      'Zwischen zwei Sparren in die Bretter schrauben. Der Wind reißt das neue Dach mitsamt dem alten heraus.',
      'Ob das alte Dach die Last trägt, vorher einen Zimmermann fragen. Dachleiter einhängen.',
      ['Akkubohrer', 'Ringschlüssel', 'Dachleiter', WW],
      [`${c.n} Sparrenhalter mit Manschette`, `1 Kantholz 8 × 14, ${m(c.l)}`, 'Dichtmasse']
    );
  // the veranda's deck. c: { n, m, l }
  T.unterlagen = c =>
    S(
      'Auflager für das Holzdeck',
      `Unter das Deck kommen ${c.n} Betonsteine in Schotter, alle auf einer Höhe. Die Schnur läuft ${cm(c.h)} über dem Boden, das ist die Unterkante der Balken.`,
      'Eine lange Latte über drei Steinen wackelt nicht.',
      'Die Balken direkt auf die Erde legen. Ohne Luft darunter fault das Deck von unten.',
      '',
      ['Spaten', 'Handstampfer', 'Gummihammer', WW],
      [`${c.n} Betonsteine`, 'Schotter und Splitt']
    );
  // c: { n, l, ab }
  T.unterzuege = c =>
    S(
      'Unterzüge auf die Fundamente',
      `Auf jede Reihe Fundamente ein Kantholz 8 × 8 cm, ${m(c.l)} lang${c.n > 1 ? `, die Reihen liegen ${m(c.ab)} auseinander` : ''}. Darunter je ein Stück Dachpappe, dann zieht das Holz kein Wasser aus dem Beton. Mit einem Winkel und einem Dübel an jedem Fundament festmachen. Auf diesen Hölzern liegen gleich alle Balken.`,
      `${c.n > 1 ? 'Eine lange Latte quer über alle liegt überall auf' : 'Die Wasserwaage steht auf ganzer Länge in der Mitte'}. Kleine Lücken mit Plättchen aus hartem Kunststoff unterlegen.`,
      'Mit Holzkeilen unterlegen. Sie werden weich und rutschen heraus, dann federt das Deck.',
      '',
      [WW, 'Latte 2 m', 'Schlagbohrer', AS],
      [
        `${c.n > 1 ? c.n + ' Kanthölzer' : '1 Kantholz'} 8 × 8, ${m(c.l)}`,
        'Dachpappe',
        `${c.n * (Math.ceil(c.l / 1.4) + 1)} Winkel mit Dübeln`,
      ]
    );
  // c: { n, l, ab, wo }
  T.deckbalken = c =>
    S(
      `${Zahl(c.n)} Balken für das Deck`,
      `${Zahl(c.n)} Balken 6 × 12 cm hochkant auflegen, je ${m(c.l)} lang, alle ${cm(c.ab)} einer. Unter jedes Auflager ein Stück Dachpappe. Die beiden äußeren zuerst, mit einer Schnur dazwischen, dann die übrigen.`,
      c.frei
        ? 'Eine lange gerade Latte, quer über alle gelegt, berührt jeden Balken.'
        : 'Alle Oberkanten liegen in einer Ebene, mit 1 cm Gefälle je Meter vom Haus weg.',
      'Die Balken flach legen, um Höhe zu sparen. Sie federn bei jedem Schritt.',
      '',
      [AS, WW, 'Schnur', 'Latte 2 m'],
      [`${c.n} Kanthölzer 6 × 12, ${m(c.l)}`, 'Dachpappe', `${c.n * 2} Winkel`]
    );
  // c: { n, l, balken, m2, frei (not at a wall) }
  T.deckdielen = c =>
    S(
      `${c.n} Terrassendielen verschrauben`,
      `Dielen ${de(c.dick * 1000, 0)} mm dick, ${m(c.l)} lang, mit 5 mm Fuge quer über die Balken. ${c.frei ? 'Mit der ganzen Diele vorn beginnen, dort sieht man sie.' : 'Am Haus beginnen und dort 1 cm Luft lassen.'} Auf jedem Balken zwei Schrauben aus Edelstahl, vorgebohrt, sonst reißt die Lärche.`,
      'Die Schraubenköpfe liegen in einer Linie. Eine Schnur vorspannen, dann stimmt es von allein.',
      'Ohne Fuge verlegen. Beim ersten Regen quellen die Dielen und drücken sich hoch.',
      '',
      [AS, 'Bohrer mit Senker', SAEGE, 'Abstandshalter 5 mm'],
      [`${de(c.m2 * 1.08, 1)} m² Dielen mit Verschnitt`, `${auf(c.n * c.balken * 2, 50)} Edelstahlschrauben 5 × 60`]
    );
  T.blenden = c =>
    S(
      'Blenden ringsum',
      `${Zahl(c.n)} Bretter schließen die offenen Seiten. Unten ${c.luft < 0.02 ? 'bleibt ringsum' : 'bleiben ringsum'} ${cm(c.luft)} Luft zum Boden, damit es unter dem Deck trocknet${c.luft >= 0.02 && c.luft < 0.07 ? ' und trotzdem kein Ball darunterrollt' : ''}.`,
      'Die Oberkante liegt bündig mit den Dielen, niemand bleibt mit dem Schuh hängen.',
      'Alles dicht verschließen. Dann steht die Feuchte unter dem Deck.',
      '',
      [AS, SAEGE, WW],
      [`${de(c.lfm, 1)} m Blendbrett`, `rund ${auf(c.lfm * 4, 10)} Edelstahlschrauben 4,5 × 50`]
    );
  // c: { felder, staebe, h, pfosten }
  T.gelaenderDeck = c =>
    S(
      'Geländer mit offenem Zugang',
      `${c.pfosten ? `Zuerst ${zahl(c.pfosten)} kurze Pfosten, wo kein großer steht. Dann in` : 'In'} jedes Feld einen Handlauf in ${cm(c.h)} Höhe und einen Untergurt, dazwischen zusammen ${c.staebe} Stäbe. Der Zugang in der Mitte bleibt offen.`,
      'Kein Zwischenraum ist breiter als 12 cm, und am Handlauf wackelt nichts.',
      'Stäbe von außen annageln. Wer sich anlehnt, drückt sie heraus: von oben und unten verschrauben.',
      'Bevor sich jemand anlehnt, mit dem ganzen Gewicht daran ziehen.',
      [AS, SAEGE, BAND, WW],
      [`${c.felder} Handläufe und Untergurte`, `${c.staebe} Stäbe 2,8 × 2,8`, `${c.staebe * 2} Schrauben`]
    );
  return { T, S, de, m, cm, grad, zahl, Zahl, stk, kg, m3, und, auf };
})();
if (typeof window !== 'undefined') window.GBWTEXT = GBWTEXT;
