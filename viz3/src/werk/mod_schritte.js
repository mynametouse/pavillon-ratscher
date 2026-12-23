// ===================== V25 maschinen: how a machine is set up, step by step (MODSCHRITTE, pure) =====================
// Words for „Zuschauen“ and the building booklet in the format of vs/vs_werk.js: two phases, four to six steps, each setting the pieces the models name with
// S.teil. The first step measures, the last one lets it run. Numbers are those of this machine in this size. Said to a beginner, never „du“.
//   MODSCHRITTE.fuer(id, M, o)   → { phasen, schritte, zwei: names of the pieces that belong to the second phase }      M: masse, frei, technik of the type
export const MODSCHRITTE = (() => {
  const de = (v, n = 2) => String(Math.round(v * 10 ** n) / 10 ** n).replace('.', ','),
    s = (ph, titel, was, achten, fehler, x = {}) =>
      Object.assign({ ph, titel, was, achten, fehler, werkzeug: [], minuten: 20 }, x);
  const PHASEN = {
    maschine: [
      [
        'Aufstellen',
        'Aufstellen',
        'Die Maschine kommt an ihren Platz, steht auf allen Füßen und liegt in der Waage. Erst dann lohnt sich alles andere, denn schief gestellt schneidet auch die beste Maschine schief.',
      ],
      [
        'Anschließen und einstellen',
        'Anschließen',
        'Strom und Absaugung kommen dazu, Anschläge und Schutz werden eingestellt. Am Ende steht ein Probelauf ohne Holz und dann ein Probestück.',
      ],
    ],
    moebel: [
      [
        'Zusammenbauen',
        'Aufbau',
        'Das Gestell entsteht aus wenigen Teilen und steht für sich, bevor Platte oder Böden dazukommen. So lässt es sich noch leicht ausrichten.',
      ],
      [
        'Einrichten',
        'Einrichten',
        'Jetzt bekommt alles seinen Platz: was man täglich greift, in Reichweite, das Schwere nach unten. Danach darf damit gearbeitet werden.',
      ],
    ],
  };
  // what one needs to lift so much
  const heben = kg =>
    kg > 700
      ? 'Mit Gabelstapler oder Kran abladen, auf Rohren oder Panzerrollen an den Platz schieben.'
      : kg > 200
        ? 'Mit dem Hubwagen fahren, die letzten Zentimeter mit einer Brechstange auf untergelegtem Holz schieben.'
        : kg > 70
          ? 'Zu zweit tragen oder mit der Sackkarre fahren, nie allein heben.'
          : 'Zu zweit ist das leicht getragen.';
  const werkHeben = kg =>
    kg > 700
      ? ['Gabelstapler', 'Rollen']
      : kg > 200
        ? ['Hubwagen', 'Brechstange']
        : kg > 70
          ? ['Sackkarre', 'Handschuhe']
          : ['Handschuhe'];

  // the pieces by name: the first step after measuring sets the base, … ; the words that are this machine's own
  const EIGEN = {
    'ws-blockbandsaege': (o, m, t) => {
      const klotz = o.stand === 'kloetze' || !o.stand,
        fuss = klotz ? 'Holzklötze' : o.stand === 'fuesse' ? 'Stahlfüße' : 'Fahrgestell';
      return [
        s(
          1,
          'Schienen legen',
          klotz
            ? `${de(m.w, 1)} m Schienen aus Stücken von einem bis zwei Metern verschrauben und auf Klötze aus trockenem Hartholz legen, etwa jeden Meter ein Paar.`
            : o.stand === 'fuesse'
              ? `${de(m.w, 1)} m Schienen aus Stücken von einem bis zwei Metern verschrauben und auf ihre Füße stellen, etwa jeden Meter ein Paar. Mit den Spindeln wird jeder Fuß für sich eingestellt.`
              : `${de(m.w, 1)} m Schienen aus Stücken von einem bis zwei Metern auf das Fahrgestell schrauben. An den Ecken die Stützen herunterkurbeln, bis die Räder kein Gewicht mehr tragen.`,
          'Eine Schnur über die ganze Länge und die Wasserwaage quer: Beide Schienen liegen auf einer Höhe, die Stöße sind glatt.',
          'Auf weichem Boden ohne Platten anfangen. Unter dem ersten Stamm sinkt eine Ecke ein, und jedes Brett wird ein Keil.',
          { teile: [fuss, 'Querträger', 'Schienen', 'Deichsel'], werkzeug: ['Wasserwaage', 'Schnur', 'Schraubenschlüssel'], minuten: 60 + 12 * m.w, leute: 2 } // prettier-ignore
        ),
        s(
          1,
          'Auflagen und Klemmen setzen',
          'Die Auflagen tragen den Stamm, hinten halten ihn Anschläge, vorn drücken Klemmen dagegen. Alle Auflagen liegen in einer Ebene.',
          'Ein gerades Brett auf alle Auflagen legen: Nirgends scheint Licht darunter durch.',
          'Klemmen höher stellen als das letzte Brett dick ist. Dann sägt das Band ins Eisen und reißt.',
          { teile: ['Auflagen'], werkzeug: ['Schraubenschlüssel', 'Richtscheit'], minuten: 30 }
        ),
        s(
          1,
          'Kopf auf die Schienen heben',
          'Den Wagen mit seinen vier Rollen von der Stirnseite auf die Schienen setzen und die Endanschläge gleich wieder anschrauben. Er rollt mit einer Hand.',
          'Alle vier Rollen tragen, die Bürsten streifen die Schienen sauber.',
          'Den Kopf ohne Endanschlag rollen lassen. Er läuft am Ende einfach hinaus.',
          { teile: ['Kopf', 'Kurbel und Griff'], werkzeug: ['Hebegurt'], minuten: 40, leute: 4, sicher: `Die Säge wiegt im Ganzen rund ${t.kg} kg. Den Kopf zu viert oder mit dem Frontlader heben, niemand steht darunter.` } // prettier-ignore
        ),
        s(
          2,
          'Sägeeinheit, Motor und Band',
          'Die Einheit auf die Spindeln setzen, das Band auflegen, Zähne in Schnittrichtung, und spannen, bis die Feder an ihrer Marke steht. Die Führungen dicht ans Band rücken, ohne dass sie drücken.',
          'Von Hand durchdrehen: Das Band läuft mitten auf den Rädern und wandert nicht.',
          'Ein stumpfes Band weiter spannen. Es läuft in Wellen, das Brett auch.',
          { teile: ['Sägeeinheit', 'Sägeband', 'Bandführung', 'Benzinmotor', 'Elektromotor'], werkzeug: ['Schraubenschlüssel', 'Fühlerlehre'], minuten: 60, leute: 2, sicher: 'Feste Handschuhe und Brille beim Band: Zusammengelegt steht es unter Spannung und springt auf.' } // prettier-ignore
        ),
        s(
          2,
          'Wasser, Probelauf, erster Stamm',
          'Der Kanister kühlt das Band und löst Harz, im Winter kommt Scheibenfrostschutz ohne Farbstoff hinein. Erst ohne Holz laufen lassen, dann einen kleinen geraden Stamm sägen.',
          'Das erste Brett an beiden Enden und in der Mitte messen: überall gleich dick.',
          'Mit dem dicksten Stamm beginnen. Mit einem kleinen merkt man Fehler, solange sie wenig kosten.',
          { teile: ['Wasser', 'Stamm', 'Späne'], werkzeug: ['Messschieber', 'Gehörschutz', 'Schutzbrille'], minuten: 45, leute: 2 } // prettier-ignore
        ),
      ];
    },
    'ws-kappsaege': [
      ['Untergestell', 'Kiste'],
      ['Rollentisch', 'Kappsäge'],
      [
        'Rollen und Sägetisch in eine Höhe',
        'Rollentische links und rechts ansetzen und an den Füßen drehen, bis ein langes gerades Brett auf Rollen und Sägetisch satt aufliegt.',
        'Das Richtscheit berührt die Rollen und den Sägetisch, nirgends wippt es.',
        'Die Rollen höher stellen als den Tisch. Das Brett klemmt das Blatt ein, sobald es durch ist.',
        ['Richtscheit', 'Schraubenschlüssel'],
      ],
      ['Anschlag', 'Kabel'],
      [
        'Anschlag eichen',
        'Ein Stück auf 50 cm kappen, nachmessen und das Maßband am Anschlag so weit schieben, dass es stimmt. Danach wird jedes Stück gleich lang.',
        'Zwei Stücke nebeneinander auf den Tisch stellen: Kein Unterschied ist zu fühlen.',
        'Den Anschlag stehen lassen, während das abgeschnittene Stück noch zwischen Blatt und Anschlag liegt. Es wird weggeschleudert.',
      ],
    ],
    'ws-tischkreissaege': [
      ['Klappgestell', 'Gehäuse', 'Handräder'],
      ['Tisch', 'Verbreiterung', 'Schiebeschlitten'],
      [
        'Tisch und Verbreiterung ausrichten',
        'Die Anbauten auf eine Höhe mit dem Tisch bringen. Danach den Abstand vom Blatt zur Nut messen, vorn und hinten: Er ist gleich.',
        'Ein Lineal über alle Teile gelegt: Es liegt überall auf, das Holz bleibt nirgends hängen.',
        'Schrauben der Verbreiterung einzeln ganz fest ziehen. Sie verzieht sich, erst alle leicht, dann alle fest.',
        ['Richtscheit', 'Schraubenschlüssel', 'Messschieber'],
      ],
      ['Sägeblatt', 'Haube', 'Parallelanschlag', 'Schiebestock', 'Schalter', 'Absaugstutzen', 'Kabel'],
      [
        'Spaltkeil, Haube und Anschlag',
        'Der Spaltkeil steht genau hinter dem Blatt, drei bis acht Millimeter davon entfernt. Der Anschlag läuft parallel, hinten höchstens einen Hauch weiter.',
        'Eine Leiste schneiden und umdrehen: Beide Kanten liegen dicht aneinander.',
        'Ohne Spaltkeil sägen. Der Schnitt schließt sich, das Blatt schlägt das Holz nach vorn zurück.',
      ],
    ],
    'ws-bandsaege': [
      ['Fuß', 'Gestell', 'Motor'],
      ['Tisch', 'Türen'],
      [
        'Am Boden festschrauben',
        'Eine Bandsäge ist hoch und schmal. Mit vier Ankern am Boden steht sie ruhig, eine Matte aus Gummi darunter schluckt das Brummen.',
        'Oben am Gehäuse drücken: Nichts wackelt, nichts kippelt.',
        'Auf den Rollen stehen lassen und so sägen. Beim Auftrennen einer Bohle zieht sie sich nach vorn.',
        ['Bohrhammer', 'Schraubenschlüssel'],
      ],
      ['Sägeband', 'Bandführung', 'Schalter', 'Absaugstutzen'],
      [
        'Band spannen und führen',
        'Bei gezogenem Stecker das Band auflegen, spannen und am Rad drehen, bis es ruhig in der Mitte läuft. Die obere Führung steht zwei Finger über dem Holz.',
        'Ein Stück Papier passt gerade zwischen Führung und Band.',
        'Das Band nach der Arbeit gespannt lassen. Es dehnt sich, und die Räder werden unrund.',
      ],
    ],
    'ws-formatsaege': [
      ['Gehäuse', 'Schaltfeld'],
      ['Schiebetisch', 'Tisch'],
      [
        'Schiebetisch einstellen',
        'Der Schiebetisch liegt einen Hauch höher als der feste Tisch und läuft genau am Blatt entlang. Das entscheidet über jede Kante.',
        'Ein Lineal über beide Tische: Am Schiebetisch liegt es auf, am festen bleibt ein Blatt Papier Luft.',
        'An allen Schrauben zugleich drehen. Immer eine nach der anderen, dazwischen messen.',
        ['Richtscheit', 'Fühlerlehre'],
      ],
      ['Sägeblatt', 'Haube', 'Parallelanschlag', 'Absaugstutzen'],
      [
        'Winkel prüfen',
        'Den Queranschlag auf 90° stellen und eine Platte ringsum in fünf Schnitten besäumen. Der fünfte Abschnitt zeigt den Fehler viermal so groß.',
        'Der letzte Streifen ist an beiden Enden gleich breit, auf ein Zehntel Millimeter.',
        'Dem Winkelmesser am Anschlag glauben. Entscheidend ist, was am Holz herauskommt.',
      ],
    ],
    'ws-hobel': [
      ['Gehäuse', 'Dickentisch', 'Motor'],
      ['Abrichttische', 'Anschlag'],
      [
        'Tische ausrichten',
        'Der hintere Tisch steht genau so hoch wie die Messer. Ein Lineal darauf wird beim Drehen der Welle von Hand gerade noch berührt, aber nicht mitgenommen.',
        'An drei Stellen prüfen: vorn, in der Mitte, hinten.',
        'Den hinteren Tisch zu tief lassen. Dann fällt das Holz am Ende ab und hat dort eine Stufe.',
        ['Richtscheit', 'Innensechskant'],
      ],
      ['Messerwelle', 'Messerschutz', 'Schaltfeld', 'Dickeneinstellung', 'Absaugstutzen'],
      [
        'Schutz und Dicke einstellen',
        'Die Brücke deckt die Messer bis auf die Breite des Holzes ab. Die Skala der Dicke mit einem Probestück und dem Messschieber abgleichen.',
        'Zwei gehobelte Leisten aufeinandergelegt: Kein Licht dazwischen.',
        'Stücke unter 25 cm Länge hobeln. Sie kippen in die Messer.',
      ],
    ],
    'ws-trommelschleifer': [
      ['Untergestell', 'Motor'],
      ['Ständer', 'Tisch'],
      [
        'Tisch parallel zur Trommel',
        'Zwei gleich dicke Leisten links und rechts auf den Tisch legen und die Trommel absenken, bis sie beide berührt. Klemmt nur eine, den Tisch nachstellen.',
        'Beide Leisten lassen sich gleich schwer herausziehen.',
        'Mit schiefem Tisch arbeiten. Das Brett wird auf einer Seite dünner, und beim zweiten Durchgang noch mehr.',
        ['Zwei Leisten', 'Schraubenschlüssel'],
      ],
      ['Schleiftrommel', 'Haube', 'Höhenverstellung', 'Schaltfeld', 'Absaugstutzen', 'Kabel'],
      [
        'Band aufziehen, langsam anfangen',
        'Das Schleifband stramm und ohne Überlappung um die Trommel wickeln, Körnung 80 zum Planen, 120 zum Fertigschleifen. Stirnholz mit wenig Vorschub und hauchdünnen Zügen.',
        'Der Motor klingt gleichmäßig, das Holz bleibt handwarm.',
        'Zu viel auf einmal abnehmen. Harz und Staub verbrennen auf dem Band, es bleiben braune Streifen.',
      ],
    ],
    'ws-breitband': [
      ['Gehäuse'],
      ['Tisch'],
      [
        'Auf festem Boden ausrichten',
        'Der Boden trägt das Gewicht auf wenigen Quadratzentimetern. Unter die Füße gehören Stahlplatten, dann mit der Maschinenwasserwaage längs und quer ausrichten.',
        'Die Blase steht in beiden Richtungen in der Mitte, alle Füße tragen.',
        'Auf Holzboden stellen. Er gibt nach, und die Schleifdicke wandert.',
        ['Wasserwaage', 'Stahlplatten', 'Schraubenschlüssel'],
      ],
      ['Schaltfeld', 'Absaugstutzen', 'Druckluft'],
      [
        'Druckluft und Band',
        'Sechs Bar trockene Luft spannen das Band und halten es in der Mitte. Der Pfeil auf der Rückseite des Bandes zeigt in Laufrichtung.',
        'Das Band pendelt ruhig zwei Finger breit hin und her.',
        'Ohne Luft einschalten. Das Band läuft zur Seite und reißt in Sekunden.',
      ],
    ],
    'ws-kantenschleifer': [
      ['Untergestell', 'Motor'],
      ['Tisch'],
      [
        'Tisch rechtwinklig zum Band',
        'Einen Winkel auf den Tisch und an das Band stellen, die Klemmen lösen und nachstellen, bis kein Licht mehr dazwischen ist.',
        'Der Winkel liegt oben und unten an, links und rechts.',
        'Nur in der Mitte des Tisches prüfen. An den Enden kann er hängen.',
        ['Winkel', 'Innensechskant'],
      ],
      ['Schleifband', 'Schalter', 'Absaugstutzen', 'Kabel'],
      [
        'Band einlaufen lassen',
        'Das Band auflegen, spannen und mit der Stellschraube führen, bis es ruhig läuft. Das Auf und Ab nutzt es über die ganze Breite und vermeidet Riefen.',
        'Die Kante wandert höchstens einen Fingerbreit.',
        'Kleine Teile gegen die Laufrichtung andrücken. Das Band reißt sie aus der Hand.',
      ],
    ],
    'ws-bohrmaschine': [
      ['Schrank', 'Fuß und Säule'],
      ['Bohrtisch', 'Bohrkopf'],
      [
        'Fuß festschrauben',
        'Der schwere Kopf sitzt weit oben. Der Fuß wird mit vier Schrauben am Boden oder auf dem Schrank befestigt.',
        'Am Kopf ziehen: Die Maschine steht, als wäre sie angewachsen.',
        'Lose stehen lassen. Verhakt sich der Bohrer, kommt die ganze Maschine herum.',
        ['Bohrhammer', 'Schraubenschlüssel'],
      ],
      ['Kabel'],
      [
        'Drehzahl und Tisch',
        'Die Drehzahl folgt dem Bohrer: dünne schnell, dicke Forstnerbohrer langsam. Unter das Holz gehört ein Opferbrett, dann reißt unten nichts aus.',
        'Der Winkel zwischen Bohrer und Tisch stimmt von vorn und von der Seite.',
        'Handschuhe tragen. Der Bohrer greift sie und zieht die Hand mit, hier sind bloße Hände sicherer.',
      ],
    ],
    'ws-absaugung': [
      ['Rahmen', 'Tonne', 'Zyklon', 'Gebläse'],
      ['Filter', 'Spänesack', 'Filtersack'],
      [
        'Säcke dicht anlegen',
        'Die Säcke über den Ring ziehen, faltenfrei, und das Spannband fest schließen. Durch jede Falte bläst feiner Staub zurück in den Raum.',
        'Mit der Hand ringsum fühlen, während sie läuft: Nirgends weht es heraus.',
        'Den Sack ganz voll werden lassen. Ab zwei Dritteln sinkt der Zug, und der Filter setzt sich zu.',
        ['Spannband'],
      ],
      ['Stutzen', 'Schalter'],
      [
        'Rohre und Schieber',
        'Kurze Wege, weite Bögen, 20 Meter in der Sekunde: So bleiben die Späne in Bewegung. Offen ist immer nur der Schieber der Maschine, die gerade läuft.',
        'Ein Taschentuch an der Haube wird angesaugt und bleibt haften.',
        'Glutnester mit einsaugen, etwa vom Schleifen auf Metall. Holzstaub brennt und kann verpuffen.',
        ['Schraubendreher', 'Schlauchschellen'],
      ],
    ],
    'ws-kompressor': [
      ['Füße und Räder', 'Kessel'],
      ['Pumpe', 'Griff'],
      [
        'Eben und luftig hinstellen',
        'Ringsum eine Handbreit Abstand, damit die Pumpe kühl bleibt. Auf Gummi gestellt wandert er nicht und brummt weniger.',
        'Er steht auf allen Füßen, das Rad ist gegen Rollen gesichert.',
        'In die Ecke neben die Schleifmaschine stellen. Er saugt den Staub an und verschleißt.',
        ['Gummimatte'],
      ],
      ['Druckminderer', 'Schlauch'],
      [
        'Druck einstellen, Wasser ablassen',
        'Am Druckminderer sechs Bar einstellen. Nach der Arbeit den Kessel entlüften und unten das Wasser ablassen, sonst rostet er von innen.',
        'Bei geschlossenem Hahn fällt der Zeiger in zehn Minuten nicht.',
        'Kleidung am Körper ausblasen. Druckluft geht durch die Haut.',
        ['Schraubenschlüssel', 'Schutzbrille', 'Gehörschutz'],
      ],
    ],
    'ws-hobelbank': [
      ['Gestell', 'Schubladen'],
      ['Platte'],
      [
        'Platte auflegen',
        'Die Platte wiegt den größten Teil der Bank. Sie liegt auf zwei Dübeln und wird nicht verleimt, so kann sie arbeiten.',
        'Eine Murmel in der Mitte bleibt liegen.',
        'Die Platte fest anschrauben. Im Winter schwindet sie und reißt.',
        ['Wasserwaage', 'Gummihammer'],
      ],
      ['Vorderzange', 'Hinterzange', 'Werkzeug', 'Brett in Arbeit'],
      [
        'Zangen einlaufen lassen',
        'Spindeln leicht fetten, Backen mit Leder bekleben. Dann hält die Bank das Brett, ohne dass es Druckstellen bekommt.',
        'Ein Blatt Papier klemmt oben und unten gleich fest.',
        'Mit aller Kraft zudrehen. Eine gute Bank hält mit zwei Fingern.',
        ['Innensechskant', 'Fett', 'Leder'],
      ],
    ],
    'ws-leimtisch': [
      ['Gestell'],
      ['Platte'],
      [
        'Platte ausrichten',
        'Die Platte ist der Maßstab: Was hier verleimt wird, wird so eben wie sie. Mit zwei geraden Leisten über die Ecken visieren und unterlegen.',
        'Beide Leisten decken sich auf ganzer Länge.',
        'Auf dem Leimtisch schlagen oder sägen. Jede Delle kommt im nächsten Brett wieder.',
        ['Richtscheit', 'Unterlegplättchen'],
      ],
      ['Zwingen im Fach', 'Leim und Pinsel', 'Rohlinge'],
      [
        'Zwingen und Leim bereitlegen',
        'Vor dem Leimen alles trocken zusammenspannen. Zwei Zwingen unten, eine oben: So wölbt sich das Brett nicht. Der Leim bleibt etwa zehn Minuten offen.',
        'An jeder Fuge tritt eine feine Perlenreihe Leim aus.',
        'Den Leim nass abwischen. Er zieht in die Poren und bleibt beim Ölen hell.',
        ['Zwingen', 'Zahnspachtel'],
      ],
    ],
    'ws-presse': [
      ['Füße'],
      ['Rahmen'],
      [
        'Rahmen lotrecht zur Lage',
        'Der Rahmen lehnt leicht nach hinten, damit die Leisten stehen bleiben. Alle Anlagen liegen in einer Flucht, sonst wird die Platte verdreht.',
        'Zwei Schnüre über Kreuz berühren sich in der Mitte.',
        'Nur zwei Füße unterlegen. Der Rahmen verzieht sich unter Druck.',
        ['Schnur', 'Unterlegplättchen'],
      ],
      ['Schlüssel', 'Handpumpe'],
      [
        'Gleichmäßig spannen',
        'Von der Mitte nach außen anziehen, zweimal herum. Der Druck von vorn hält die Leisten eben, erst danach kommt der volle Druck von oben.',
        'Überall tritt gleich viel Leim aus, die Fuge ist kaum zu sehen.',
        'Zuerst außen spannen. In der Mitte bleibt Luft, und die Fuge geht später auf.',
        ['Schraubenschlüssel', 'Schnur'],
      ],
    ],
    'ws-kragarm': [
      ['Ständer'],
      ['Arme'],
      [
        'Ständer verschrauben und ankern',
        'Die Ständer stehen lotrecht und sind mit Kreuzstreben verbunden. Jeder Fuß bekommt zwei Anker in den Boden, bei Armen auf einer Seite auch einen an der Wand.',
        'Das Lot hängt an jedem Ständer gleich weit vom Stahl.',
        'Ohne Anker beladen. Alles Gewicht hängt vorn, das Regal kippt.',
        ['Wasserwaage', 'Bohrhammer', 'Schraubenschlüssel'],
      ],
      ['Bretter'],
      [
        'Schweres nach unten',
        'Dicke Eiche unten, dünne Fichte oben. Zwischen frische Bretter kommen Leisten, genau über den Armen, damit Luft daran kommt und nichts durchhängt.',
        'Die Bretter liegen gerade, ihre Enden stehen höchstens einen halben Meter über.',
        'Einen Arm allein voll laden. Das Gewicht gehört auf alle Arme einer Reihe.',
        ['Handschuhe', 'Stapelleisten'],
      ],
    ],
    'ws-plattenwagen': [
      ['Rollen'],
      ['Wagen'],
      [
        'Rahmen auf die Rollen setzen',
        'Zwei feste Rollen hinten, zwei lenkbare vorn mit Bremse. So läuft der Wagen geradeaus und dreht auf der Stelle.',
        'Leer angeschoben rollt er drei Meter, ohne zu ziehen.',
        'Kleine harte Rollen nehmen. Ein Span auf dem Boden hält sie an, und die Platten rutschen.',
        ['Schraubenschlüssel'],
      ],
      ['Platten'],
      [
        'Auf beiden Seiten beladen',
        'Platten lehnen schräg an und stehen auf Holz, damit die Kanten heil bleiben. Immer beide Seiten abwechselnd beladen.',
        'Der Wagen neigt sich nicht, die Bremsen halten.',
        'Nur eine Seite beladen. Beim Lenken kippt der Wagen zur schweren Seite.',
        ['Handschuhe'],
      ],
    ],
    'ws-trockenregal': [
      ['Rahmen'],
      ['Leisten'],
      [
        'Leisten einlegen',
        'Die Leisten sind oben schmal zugeschnitten: Das Brett berührt sie nur auf einer Linie, Öl trocknet von beiden Seiten.',
        'Ein Brett auf jeden Boden gelegt wackelt nicht.',
        'Breite Leisten nehmen. Das Öl darunter bleibt nass und klebt.',
        ['Hobel', 'Maßband'],
      ],
      ['Bretter'],
      [
        'Bretter mit Luft einlegen',
        'Zwischen den Brettern bleibt ein Fingerbreit Luft. Nach zwölf Stunden wenden, nach zwei Tagen sind sie griffig, nach zwei Wochen ausgehärtet.',
        'Mit dem Handrücken darüberstreichen: Nichts klebt.',
        'Öllappen zerknüllt in den Eimer werfen. Sie erwärmen sich von selbst und fangen Feuer, zum Trocknen ausgebreitet ins Freie hängen.',
        ['Öltuch', 'Handschuhe'],
      ],
    ],
    'ws-packtisch': [
      ['Gestell'],
      ['Platte', 'Aufsatz'],
      [
        'Höhe einstellen',
        'Der Packtisch ist so hoch, dass die Arme beim Falten gerade nach unten zeigen, etwa 90 cm. An den Füßen lässt sich das nachstellen.',
        'Eine Viertelstunde packen, ohne dass sich der Rücken meldet.',
        'Den Küchentisch dafür nehmen. Er ist eine Handbreit zu niedrig, das merkt man nach zehn Paketen.',
        ['Maßband', 'Schraubenschlüssel'],
      ],
      ['Papierrolle', 'Kleinzeug', 'Brett und Kartons'],
      [
        'Alles in Reichweite',
        'Papier links, Karton rechts, Klebeband und Etikett in der Mitte. Zum Stirnholzbrett kommt eine Karte mit der Pflege: ölen, stehend trocknen, nie in die Spülmaschine.',
        'Ein Brett ist in zwei Minuten verpackt, ohne einen Schritt zu gehen.',
        'Bretter direkt nach dem Ölen einpacken. Das Papier klebt fest.',
        ['Messer', 'Klebeband'],
      ],
    ],
    'ws-trockenkammer': [
      ['Boden', 'Wände'],
      ['Dach', 'Türen'],
      [
        'Dicht und gedämmt schließen',
        'Zehn Zentimeter Dämmung ringsum, innen eine Folie, alle Stöße verklebt. Was die Kammer an Wärme hält, muss der Entfeuchter nicht aufbringen.',
        'Mit einer Lampe innen: Draußen ist im Dunkeln kein Licht zu sehen.',
        'Die Dämmung ohne Folie lassen. Sie saugt sich mit dem Wasser aus dem Holz voll.',
        ['Akkuschrauber', 'Klebeband', 'Messer'],
      ],
      ['Entfeuchter', 'Anzeige', 'Holzstapel'],
      [
        'Langsam trocknen',
        'Bretter auf Leisten stapeln, alle 50 cm eine, genau übereinander. Eiche verliert höchstens ein bis zwei Prozent Feuchte in der Woche, sonst reißt sie. Den Verlauf jeden Tag aufschreiben.',
        'Das Messgerät zeigt im Kern und außen fast dasselbe, am Ende acht bis zehn Prozent.',
        'Frisches Holz mit voller Leistung trocknen. Außen wird es hart, innen bleibt es nass und bekommt Risse.',
        ['Feuchtemesser', 'Stapelleisten'],
      ],
    ],
  };

  // where one of the general steps does not fit: the cyclone has a drum and no sacks, the drying chamber is built on the spot
  const ZYKLON = [
    'Tonne und Filter dicht setzen',
    'Der Deckel der Tonne sitzt luftdicht, sonst reißt der Zug die Späne wieder hoch. Den Filter in den Arm hängen und die Schale für den Feinstaub darunter festklammern.',
    'Eine Handvoll Späne einsaugen: Sie liegen danach in der Tonne und nicht im Filter.',
    'Die Tonne überlaufen lassen. Dann gehen die Späne in den Filter, und der ist nach Minuten zu.',
    ['Dichtband', 'Schraubenschlüssel'],
  ];
  const KAMMER = [
    'Boden und Wände stellen',
    'Der Boden liegt auf zwei Kanthölzern, damit Luft darunter durchzieht. Darauf kommen die Wände aus Brettern, an den Ecken verschraubt.',
    'Beide Schrägen des Bodens sind gleich lang, dann stehen die Wände im Winkel.',
    'Direkt auf die Erde stellen. Die Feuchte zieht von unten nach, und der Entfeuchter läuft umsonst.',
    ['Akkuschrauber', 'Winkel', 'Wasserwaage'],
  ];
  const STECKER = {
    'ws-absaugung': 'Erst den Stecker ziehen, dann in die Nähe des Flügelrads greifen.',
    'ws-kompressor': 'Vor jeder Arbeit am Kessel den Stecker ziehen und den Druck ganz ablassen.',
    'ws-trockenkammer': '',
  };
  function schritte(id, M, o) {
    const m = M.masse(o),
      t = M.technik(o),
      F = M.frei(o),
      E = EIGEN[id],
      moebel = !t.kw,
      p = F.flaechen.find(e => e.art === 'person').r,
      vor = p[3] - p[2],
      holz = F.lang > 0.7,
      platz = s(
        1,
        moebel ? 'Platz anzeichnen' : 'Platz messen und anzeichnen',
        `Aufriss mit Kreide auf den Boden: ${de(m.w)} × ${de(m.d)} m${moebel ? '' : `, rund ${t.kg} kg schwer`}. Davor bleiben ${de(vor, 1)} m frei${holz ? `, gerechnet für Holz bis ${de(F.lang, 1)} m Länge` : ''}.`,
        holz
          ? 'Mit dem längsten Brett in der Hand einmal um den Platz gehen: Es stößt nirgends an.'
          : 'Der Weg daran vorbei bleibt so breit wie eine Schubkarre, jede Tür geht noch auf.',
        moebel || !holz
          ? 'Bis an die Wand planen. Zum Fegen und Greifen braucht es ringsum eine Handbreit.'
          : 'Nur die Maschine messen und nicht den Weg des Holzes. Es braucht hinten so viel Platz wie vorn.',
        { werkzeug: ['Maßband', 'Kreide'], minuten: 15 }
      );
    if (typeof E === 'function') return [platz, ...E(o, m, t)];
    const [a, b, richten0, c, probe] = E,
      richten = o.groesse === 'zyklon' && id === 'ws-absaugung' ? ZYKLON : richten0,
      stellen = id === 'ws-trockenkammer' ? KAMMER : null,
      L = [platz];
    if (stellen)
      L.push(s(1, stellen[0], stellen[1], stellen[2], stellen[3], { teile: a, werkzeug: stellen[4], minuten: 180, leute: 2 })); // prettier-ignore
    else if (moebel)
      L.push(
        s(
          1,
          'Unterbau zusammensetzen',
          `Die Teile auslegen und locker verschrauben, dann stellen und erst zum Schluss festziehen. Das Ganze wiegt rund ${t.kg} kg.`,
          'Die Ecken stehen im Winkel, beide Schrägen sind gleich lang.',
          'Gleich alles fest anziehen. Der letzte Winkel passt dann nicht mehr.',
          { teile: a, werkzeug: ['Schraubenschlüssel', 'Winkel'], minuten: 45, leute: 2 }
        )
      );
    else
      L.push(
        s(
          1,
          'Hinstellen',
          `${heben(t.kg)}${holz ? ' Vorher alles abnehmen, was wackelt: Hauben, Anschläge, Tische.' : ''}`,
          'Alle Füße stehen auf, noch ohne Holz darunter.',
          'An Kurbeln, Tischen oder am Motor anfassen. Heben darf man nur am Gestell.',
          {
            teile: a,
            werkzeug: werkHeben(t.kg),
            minuten: t.kg > 200 ? 90 : 30,
            leute: 2,
            sicher: t.kg > 200 ? 'Niemand steht vor der Last, wenn sie rollt, und keine Hand kommt unter den Fuß.' : '',
          }
        )
      );
    L.push(s(1, richten[0], richten[1], richten[2], richten[3], { teile: b, werkzeug: richten[4], minuten: 40, leute: 2 })); // prettier-ignore
    if (!moebel)
      L.push(
        s(
          2,
          t.luft ? 'Strom und Absaugung' : 'Strom anschließen',
          (t.volt === 400
            ? `${de(t.kw, 1)} kW an 400 Volt: Das braucht einen Drehstromanschluss, die Leitung legt eine Elektrikerin.`
            : `${de(t.kw, 1)} kW an 230 Volt, eine eigene Steckdose mit Fehlerstromschutz. Beim Anlaufen zieht sie kurz etwa ${de(t.anlauf, 1)}-mal so viel${t.kw * t.anlauf > 4 ? ', ein kleines Stromaggregat schafft das nicht' : ''}.`) +
            (t.luft
              ? ` Der Stutzen${t.stutzen.length > 1 ? ' unten' : ''} hat ${t.stutzen[0]} mm, zusammen gehen rund ${t.luft} m³ Luft in der Stunde hindurch.`
              : ''),
          t.volt === 400
            ? 'Kurz einschalten: Die Welle dreht in Pfeilrichtung. Sonst zwei Leiter tauschen lassen.'
            : 'Das Kabel liegt nicht im Weg des Holzes und nirgends auf einer Kante.',
          t.luft
            ? 'Mit dem Haushaltssauger absaugen. Er schafft den feinen Staub, aber nicht die Menge.'
            : 'Eine Kabeltrommel aufgewickelt benutzen. Sie wird unter Last heiß.',
          {
            teile: c,
            werkzeug: ['Schraubendreher', ...(t.luft ? ['Schlauchschelle'] : [])],
            minuten: 30,
            sicher: STECKER[id] ?? 'Bei allen Arbeiten am Blatt, am Band und an den Messern ist der Stecker gezogen.',
          }
        )
      );
    L.push(
      s(2, probe[0], probe[1], probe[2], probe[3], {
        teile: moebel ? c : [],
        werkzeug: probe[4] || ['Schutzbrille', 'Gehörschutz', 'Messschieber'],
        minuten: 30,
        leute: moebel ? 2 : 1,
      })
    );
    return L;
  }
  // the pieces of the second phase (gbau/gb_aufbau.js shows a thing up to a phase)
  function zwei(id) {
    const E = EIGEN[id];
    if (typeof E === 'function') return ['Sägeeinheit', 'Sägeband', 'Bandführung', 'Benzinmotor', 'Elektromotor', 'Wasser', 'Stamm', 'Späne']; // prettier-ignore
    return E ? [...E[3], 'Späne', 'Brett', 'Leiste', 'Leisten', 'Bohle', 'Platte in Arbeit', 'Werkstück', 'Schieber'].filter(n => !E[0].includes(n) && !E[1].includes(n)) : []; // prettier-ignore
  }
  return { phasen: moebel => (moebel ? PHASEN.moebel : PHASEN.maschine), schritte, zwei, KENN: Object.keys(EIGEN) };
})();
