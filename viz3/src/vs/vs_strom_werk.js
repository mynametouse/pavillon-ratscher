// ===================== natur-strom 6: how each device is put up, step by step (VSSWERK, pure) =====================
// Words for „Zuschauen“ and „Mitbauen“ in the format of vs/vs_werk.js: two or three phases, at least four steps, each setting the parts named with K.teil in
// vs/vs_strom_bau.js. The order is the safe one: first what carries, then the modules, last the plug – and at the station the battery before the
// modules, because a charge controller needs to know its battery first. Said to a beginner, never „du“ (as everywhere in the building plans).
export const VSSWERK = (() => {
  const s = (ph, titel, was, achten, fehler, x = {}) =>
    Object.assign({ ph, titel, was, achten, fehler, werkzeug: [], minuten: 20 }, x);
  const MODUL2 = (n, erst) =>
    [
      s(
        2,
        'Schienen festschrauben',
        'Zwei Schienen quer unter jede Reihe, bei einem Viertel und drei Vierteln der Modulhöhe. Dort trägt der Rahmen am besten.',
        'Eine Schnur von Ende zu Ende gespannt: Alle Schienen liegen in einer Ebene.',
        'Schrauben gleich fest anziehen. Erst ausrichten, dann festziehen.',
        {
          werkzeug: ['Schraubenschlüssel', 'Schnur', 'Wasserwaage'],
          minuten: 40,
          teile: ['Schiene'],
          leute: 2,
        }
      ),
      s(
        2,
        n > 1 ? `${n} Module auflegen` : 'Modul auflegen',
        'Zu zweit am Rahmen anfassen, auflegen, ausrichten. Zwischen zwei Modulen bleiben zwei Zentimeter Luft für die Klemmen und den Wind.',
        'Unterkante und Schnur laufen gleich.',
        'Auf das Glas drücken oder darauf treten. Risse in den Zellen sieht niemand, sie kosten aber Strom.',
        {
          sicher:
            'Sobald Licht auf ein Modul fällt, steht Spannung an den Steckern. Die Stecker einzeln lassen und nicht in offene Enden fassen.',
          werkzeug: ['Handschuhe'],
          minuten: 15 * n,
          teile: ['Modul'],
          fest: null,
          leute: 2,
        }
      ),
      s(
        2,
        'Klemmen setzen',
        'An den Enden kommen Endklemmen, zwischen zwei Module Mittelklemmen. Vier je Modul, gleichmäßig angezogen.',
        'Die Klemme fasst den Rahmen auf ganzer Breite.',
        'Mit dem Akkuschrauber überdrehen, dann reißt das Gewinde in der Schiene aus.',
        {
          werkzeug: ['Drehmomentschlüssel', 'Innensechskant'],
          minuten: 8 * n,
          teile: ['Klemme'],
        }
      ),
      s(
        2,
        n > 1 ? 'Module miteinander verbinden' : 'Dose und Kabel prüfen',
        n > 1
          ? 'Plus des einen in Minus des nächsten: So liegen die Module in Reihe und ihre Volt addieren sich. Die Stecker rasten hörbar ein. Kabel mit Bindern an die Schiene legen.'
          : 'Die Kabel am Rahmen entlangführen und mit Bindern befestigen. Nichts hängt durch, nichts scheuert.',
        'Mit dem Messgerät zwischen den beiden freien Enden messen: Die Spannung passt zur Rechnung, und Plus ist Plus.',
        'Stecker verschiedener Hersteller zusammenstecken. Sie passen scheinbar, werden aber warm.',
        {
          werkzeug: ['Messgerät', 'Kabelbinder'],
          minuten: 20 + 5 * n,
          teile: ['Kabel'],
          leute: 1,
        }
      ),
    ].concat(erst || []);
  const modul = {
    phasen: [
      [
        'Unterbau',
        'Unterbau',
        'Was die Module trägt und gegen den Wind hält: auf dem Boden Gestelle mit Platten als Ballast, auf dem Dach Haken in den Sparren, an der Wand Konsolen.',
      ],
      [
        'Module',
        'Module',
        'Schienen, Module, Klemmen. Danach werden die Module miteinander verbunden und die Spannung gemessen, bevor irgendetwas angeschlossen wird.',
      ],
      [
        'Kabel zum Gerät',
        'Kabel',
        'Plus und Minus laufen zusammen in einem Schutzrohr zum Gebäude. Angesteckt wird ganz zum Schluss, bei ausgeschaltetem Modulschalter.',
      ],
    ],
    schritte: o => {
      const n = +o.anz || 2,
        L = [];
      if (o.ort === 'dach')
        L.push(
          s(
            0,
            'Dach ansehen',
            'Von innen die Sparren suchen, anzeichnen und prüfen: trocken, fest, kein Durchhang. Mit Schienen wiegt die Anlage rund 13 Kilo je Quadratmeter.',
            'Jeder Haken sitzt später über einem Sparren.',
            'Auf morsches Holz bauen und hoffen.',
            { werkzeug: ['Taschenlampe', 'Maßband', 'Bleistift'], minuten: 45 }
          ),
          s(
            1,
            'Dachhaken setzen',
            'Deckung anheben, Haken mit zwei Schrauben in den Sparren, Deckung wieder darüber. Durchbohrte Stellen bekommen eine Dichtung.',
            'Der Haken liegt nicht auf der Deckung auf, eine Fingerbreite Luft bleibt.',
            'Nur in die Schalung schrauben. Beim ersten Sturm ist alles unten.',
            {
              sicher: 'Auf dem Dach nur mit Gerüst oder Gurt arbeiten, bei Nässe und Wind gar nicht.',
              werkzeug: ['Akkuschrauber', 'Leiter', 'Dichtmasse'],
              minuten: 90,
              teile: ['Haken'],
              leute: 2,
            }
          )
        );
      else if (o.ort === 'wand')
        L.push(
          s(
            0,
            'Wand ansehen',
            'Pfosten und Riegel hinter der Verschalung suchen und anzeichnen. Nur sie tragen.',
            'Zwei Konsolen stehen genau senkrecht übereinander über einem Pfosten.',
            'In Bretter ohne Holz dahinter schrauben.',
            { werkzeug: ['Wasserwaage', 'Bleistift'], minuten: 30 }
          ),
          s(
            1,
            'Konsolen anschrauben',
            'Jede Konsole mit vier Schrauben. Zwischen Wand und Modul bleibt eine Handbreit Luft, damit Regen ablaufen kann.',
            'Alle Konsolen haben dieselbe Neigung.',
            'Die Schraubenlöcher unten offen lassen, dort zieht Wasser in das Holz.',
            { werkzeug: ['Akkuschrauber', 'Wasserwaage'], minuten: 60, teile: ['Konsole'], leute: 2 }
          )
        );
      else
        L.push(
          s(
            0,
            'Platz und Richtung',
            'Von 9 bis 15 Uhr soll auch im Winter kein Schatten auf die Module fallen. Die Sonne steht dann nur eine Handbreit über dem Horizont, Schatten sind bis zu fünfmal so lang wie hoch.',
            'Mittags um halb eins zeigt der eigene Schatten genau dorthin, wo die Rückseite stehen soll.',
            'Den Platz im Juni aussuchen und den Dezember vergessen.',
            { werkzeug: ['Kompass', 'Maßband', 'Schnur'], minuten: 30 }
          ),
          s(
            1,
            'Platten legen',
            'Je Bock zwei Gehwegplatten auf ein Bett aus Splitt, alle auf gleicher Höhe. Sie sind Fundament und Ballast zugleich.',
            'Die Wasserwaage auf einer langen Latte zeigt über alle Platten dasselbe.',
            'Platten auf Gras legen, sie sinken im ersten Winter schief ein.',
            {
              werkzeug: ['Spaten', 'Gummihammer', 'Wasserwaage'],
              minuten: 60,
              teile: ['Platte'],
              art: 'legen',
              fest: 'klopfen',
              leute: 2,
            }
          ),
          ...(o.traeger === 'holz'
            ? [
                s(
                  1,
                  'Schwellen und Pfosten',
                  'Auf jede Platte kommt ein Winkel, darauf die Schwelle: So bleibt das Holz vom nassen Boden weg. Vorn ein kurzer Pfosten, hinten ein langer, mit Schlossschrauben verbunden.',
                  'Eine Schnur von Bock zu Bock liegt auf allen kurzen Pfosten auf, eine zweite auf allen langen.',
                  'Nur nageln. Wind rüttelt jeden Tag daran, Schlossschrauben mit Scheibe halten.',
                  {
                    werkzeug: ['Kappsäge', 'Bohrmaschine', 'Wasserwaage'],
                    minuten: 90,
                    teile: ['Schwelle', 'Pfosten'],
                    leute: 2,
                  }
                ),
                s(
                  1,
                  'Schräge Balken auflegen',
                  'Der Balken verbindet beide Pfosten und trägt später die Module. Eine Latte schräg dazwischen macht jedes Dreieck steif.',
                  'Eine lange Latte quer darüber gelegt berührt alle Balken.',
                  'Nach Augenmaß schrägstellen. Zwei Grad Unterschied, und die Module liegen hohl.',
                  {
                    werkzeug: ['Bohrmaschine', 'Schraubenschlüssel', 'Winkelmesser'],
                    minuten: 60,
                    teile: ['Balken', 'Strebe'],
                    leute: 2,
                  }
                ),
                s(
                  1,
                  'Ballast und Kreuz',
                  'Auf jede Schwelle eine Platte als Ballast. Hinten kommt ein Kreuz aus Latten gegen den Wind von der Seite.',
                  'Zwei gleich lange Diagonalen bedeuten: Alles steht rechtwinklig.',
                  'Am Ballast sparen. Der Wind fasst unter die Module wie unter ein Segel.',
                  { werkzeug: ['Akkuschrauber', 'Maßband'], minuten: 40, teile: ['Ballast', 'Kreuz'], leute: 2 }
                ),
              ]
            : [
                s(
                  1,
                  'Böcke aufstellen',
                  'Die Dreiecke auf die Platten dübeln. Das flache Kreuz hinten hält sie, wenn der Wind von der Seite drückt.',
                  'Zwei gleich lange Diagonalen bedeuten: Alles steht rechtwinklig.',
                  'Am Ballast sparen. Der Wind fasst unter die Module wie unter ein Segel.',
                  { werkzeug: ['Bohrhammer', 'Schraubenschlüssel'], minuten: 70, teile: ['Bock', 'Kreuz'], leute: 2 }
                ),
              ])
        );
      L.push(...MODUL2(n));
      L.push(
        s(
          3,
          'Kabel zum Gebäude führen',
          'Plus und Minus kommen zusammen in ein Schutzrohr. Im Boden liegen sie 60 Zentimeter tief in Sand, darüber das Warnband. Angesteckt wird am Gerät, erst wenn alles sitzt.',
          'Plus an Plus, Minus an Minus: vor dem Anstecken noch einmal messen.',
          'Einen Stecker unter Last ziehen. Gleichstrom reißt einen Lichtbogen, der nicht von selbst erlischt.',
          {
            sicher: 'Immer erst am Gerät oder am Modulschalter abschalten, dann trennen.',
            werkzeug: ['Messgerät', 'Seitenschneider'],
            minuten: 45,
            teile: ['Ableitung'],
            leute: 1,
          }
        )
      );
      return L;
    },
  };
  const falt = {
    phasen: [
      [
        'Aufklappen',
        'Aufklappen',
        'Das Faltmodul liegt flach im Schrank und ist in einer Minute aufgestellt. Es gehört nur bei trockenem Wetter und Wind unter Stärke vier nach draußen.',
      ],
      [
        'Anstecken',
        'Anstecken',
        'Ein Kabel zur Powerstation im Schatten. Zwei-, dreimal am Tag nachdrehen bringt ein Drittel mehr als liegen lassen.',
      ],
    ],
    schritte: [
      s(
        0,
        'Platz in der Sonne suchen',
        'Ebener Boden, kein Ast und kein Zaun wirft Schatten darauf.',
        'Der Schatten der eigenen Hand ist scharf umrissen.',
        'Halb unter einen Baum legen. Ein Viertel Schatten kostet oft mehr als die Hälfte.',
        { minuten: 2, werkzeug: ['Hände'] }
      ),
      s(
        1,
        'Aufklappen und aufstellen',
        'Die vier Felder aufschlagen, die Stützen auf der Rückseite herausziehen.',
        'Es steht von allein und kippelt nicht.',
        'An den Feldern ziehen statt am Rand.',
        { minuten: 2, werkzeug: ['Hände'], teile: ['Feld', 'Stütze', 'Griff'], fest: null }
      ),
      s(
        1,
        'Zur Sonne drehen',
        'So hinstellen, dass die Sonne gerade daraufscheint.',
        'Ein Stift, senkrecht auf das Modul gestellt, wirft fast keinen Schatten.',
        'Morgens hinstellen und abends erst wieder hinsehen.',
        { minuten: 1, werkzeug: ['Hände'] }
      ),
      s(
        2,
        'Kabel anstecken',
        'Das Kabel zur Powerstation legen, die im Schatten steht.',
        'Die Anzeige der Station nennt die Watt, die gerade hereinkommen.',
        'Über Nacht draußen lassen. Tau und Wind machen es in einem Sommer kaputt.',
        { minuten: 2, werkzeug: ['Hände'], teile: ['Ableitung'], fest: null }
      ),
    ],
  };
  const station = {
    phasen: [
      [
        'Platz',
        'Platz',
        'Ein trockener Platz im Gebäude, im Sommer kühl, im Winter möglichst frostfrei. Ein Rost hält die Kälte und die Feuchte des Bodens ab.',
      ],
      [
        'Aufstellen',
        'Aufstellen',
        'Die Station trägt man zu zweit an ihren Griffen herein. Rundum bleibt eine Handbreit Luft, denn unter Last läuft der Lüfter.',
      ],
      [
        'Anstecken',
        'Anstecken',
        'Zuerst die Module, dann die Geräte. Mehr ist es nicht, und jeder darf es: Alles hat Stecker, nichts ist fest verdrahtet.',
      ],
    ],
    schritte: o => [
      s(
        0,
        'Platz suchen',
        'Drinnen, trocken, nah an den Geräten. Lithium-Akkus mögen es zwischen 5 und 30 Grad; bei Frost laden sie nicht.',
        'Das Kabel der Module reicht ohne Verlängerung bis hierher.',
        'Die Station in die pralle Sonne stellen. Sie wird warm und schaltet ab.',
        { minuten: 10, werkzeug: ['Maßband'] }
      ),
      s(
        1,
        'Rost hinlegen',
        'Ein paar Latten auf zwei Hölzern genügen.',
        'Der Rost liegt satt auf und wackelt nicht.',
        'Auf nackten Beton stellen, dort sammelt sich im Frühjahr Schwitzwasser.',
        { minuten: 10, werkzeug: ['Hände'], teile: ['Rost'], fest: null }
      ),
      s(
        2,
        'Station hinstellen',
        `Ausgeschaltet an den Griffen tragen, mit dem Rücken gerade. ${+o.zusatz ? 'Der Zusatzakku kommt daneben und wird mit dem kurzen, dicken Kabel verbunden.' : ''}`.trim(),
        'Die Schlitze an den Seiten sind frei.',
        'Etwas darauflegen. Die Wärme muss heraus.',
        { minuten: 10, werkzeug: ['Hände'], teile: ['Gehäuse', 'Front', 'Zusatzakku'], fest: null, leute: 2 }
      ),
      s(
        3,
        'Module und Geräte anstecken',
        'Erst das Modulkabel auf der Rückseite, dann einschalten, dann ein Gerät nach dem anderen. Die Anzeige sagt, was hereinkommt und was hinausgeht.',
        'Bei Sonne steigt die Zahl der Watt, sobald das Modulkabel sitzt.',
        'Die 230 Volt eingeschaltet lassen, obwohl nichts daran hängt. Das kostet in drei Tagen bis zu einer Kilowattstunde.',
        { minuten: 10, werkzeug: ['Hände'], teile: ['Anschluss'], fest: null }
      ),
    ],
  };
  const zentrale = {
    phasen: [
      [
        'Tafel',
        'Tafel',
        'Alles sitzt auf einer Tafel, die nicht brennt: im Haus auf zwei Pfosten vor der Wand, draußen in einem belüfteten Schrank. So bleibt die Rückseite trocken und jedes Kabel sichtbar.',
      ],
      [
        'Geräte',
        'Geräte',
        'Der Strom läuft von links nach rechts: Modulschalter, Laderegler, Sicherung, Sammelschiene, Wechselrichter. Unten steht der Akku, weil er das meiste wiegt.',
      ],
      [
        'Verdrahten und prüfen',
        'Verdrahten',
        'Rot ist Plus, Schwarz ist Minus, Grün-Gelb ist Erde. Zuerst der Akku, dann die Module, zuletzt die 230 Volt. Verdrahten und Messen übernimmt eine Elektrofachkraft.',
      ],
    ],
    schritte: o => {
      const gross = o.sys !== '12';
      const platz = o.schrank
        ? [
            s(
              0,
              'Platz am Haus wählen',
              'Nah am Haus und an den Modulen, am besten im Schatten. Vor dem Schrank bleibt ein Meter frei, damit die Türen aufgehen.',
              'Vom Hausdach tropft kein Wasser auf den Schrank.',
              'Ihn neben den Grill oder das Brennholz am Ofen stellen.',
              { minuten: 30, werkzeug: ['Maßband'] }
            ),
            s(
              1,
              'Schrank aufstellen',
              'Vier Gehwegplatten auf festgestampften Splitt legen, darauf den Schrank. Hinten bleiben vier Zentimeter Luft zur Hauswand, innen ist er mit Faserzement ausgekleidet.',
              'Er steht in der Waage, sein Dach fällt nach vorn, weg vom Haus.',
              'Ihn dicht zumachen. Ohne Luft von unten nach oben wird es im Juli zu heiß für den Akku.',
              {
                minuten: 150,
                werkzeug: ['Spaten', 'Wasserwaage', 'Akkuschrauber'],
                teile: ['Schrank', 'Schrankdach', 'Schranktür', 'Leerrohr', 'Tafel'],
                leute: 2,
              }
            ),
          ]
        : [
            s(
              0,
              'Wand und Raum wählen',
              'Trocken, frostfrei, nah an den Modulen. Vor der Tafel bleibt ein Meter frei zum Arbeiten.',
              'Der Boden ist eben und trägt mindestens 120 Kilo.',
              'Einen Raum nehmen, in dem auch Benzin oder Lösungsmittel stehen.',
              { minuten: 30, werkzeug: ['Maßband'] }
            ),
            s(
              1,
              'Tafel aufstellen',
              'Zwei Pfosten, daran eine Platte aus Faserzement: Sie brennt nicht. Oben mit zwei Winkeln gegen Kippen an die Wand.',
              'Die Tafel steht lotrecht.',
              'Die Platte auf den Boden stellen, dort zieht sie Wasser.',
              { minuten: 60, werkzeug: ['Akkuschrauber', 'Wasserwaage'], teile: ['Tafel'], leute: 2 }
            ),
          ];
      return [
        ...platz,
        s(
          2,
          'Regler, Schalter, Wechselrichter anschrauben',
          'Über und unter jedem Gerät bleiben zehn Zentimeter Luft, sie werden warm. Der Modulschalter sitzt vor dem Regler: Er trennt die Module bei jeder Arbeit.',
          'Jedes Gerät hängt gerade und lässt sich nicht verschieben.',
          'Die Geräte dicht an dicht setzen. Ein heißer Wechselrichter leistet weniger und hält kürzer.',
          {
            minuten: 60,
            werkzeug: ['Akkuschrauber', 'Bleistift'],
            teile: ['Laderegler', 'Modulschalter', 'Wechselrichter'],
            leute: 2,
          }
        ),
        s(
          2,
          'Hauptsicherung und Sammelschiene',
          'Die Sicherung kommt so nah wie möglich an den Pluspol des Akkus. Sie schützt das Kabel, nicht das Gerät.',
          'Zwischen Akku und Sicherung liegt weniger als ein halber Meter Kabel.',
          'Die Sicherung weglassen. Bei einem Kurzschluss liefert der Akku mehrere tausend Ampere.',
          { minuten: 40, werkzeug: ['Akkuschrauber'], teile: ['Sicherung', 'Schiene'] }
        ),
        s(
          2,
          'Akku einsetzen',
          gross
            ? 'Die flachen Blöcke wiegen je 40 Kilo, zu zweit an den Griffen auf das untere Brett heben.' +
                (o.schrank
                  ? ' Im Schrank steht der Akku in einem gedämmten Fach mit kleiner Heizmatte: Unter 0 Grad lädt er sonst nicht.'
                  : '')
            : 'Der Block wiegt zehn Kilo und steht auf dem unteren Brett.',
          'Beide Pole bleiben abgedeckt, bis das Kabel kommt.',
          'Einen Schraubenschlüssel ohne Isolierung benutzen. Fällt er auf beide Pole, schmilzt er.',
          {
            sicher: 'Ring und Uhr ablegen, isoliertes Werkzeug nehmen.',
            minuten: 30,
            werkzeug: ['Isolierter Schraubenschlüssel'],
            teile: ['Akku'],
            fest: null,
            leute: 2,
          }
        ),
        s(
          3,
          'Verteiler und Steckdosen',
          'Im Verteiler sitzt links der Fehlerstromschutz: Er schaltet ab, wenn Strom durch einen Menschen fließt. Daneben die Automaten für jeden Stromkreis.',
          'Jeder Automat trägt einen Zettel, was an ihm hängt.',
          'Hier selbst klemmen. Ein falsch gesetzter Schutz fällt erst auf, wenn er gebraucht wird.',
          {
            sicher: 'Ab hier arbeitet die Elektrofachkraft.',
            minuten: 120,
            werkzeug: ['Isoliertes Werkzeug'],
            teile: ['Verteiler', 'Steckdose'],
          }
        ),
        s(
          3,
          'Verdrahten, erden, messen',
          'Zuerst der Akku an den Regler, dann die Module, sonst weiß der Regler nicht, welche Spannung er laden soll. Der Erdungsstab kommt neben dem Gebäude in den Boden.',
          'Der Prüfknopf am Fehlerstromschutz schaltet alles ab.',
          'Zuerst die Module anschließen. Manche Regler überleben das nicht.',
          { minuten: 240, werkzeug: ['Messgerät', 'Presszange'], teile: ['Kabel'], leute: 1 }
        ),
      ];
    },
  };
  const dose = {
    phasen: [
      [
        'Graben und Fundament',
        'Fundament',
        'Der Graben ist 70 Zentimeter tief: zehn Zentimeter Sand, das Kabel, wieder Sand, dann das Warnband. Den Graben darf jeder selbst ausheben.',
      ],
      [
        'Säule',
        'Säule',
        'Die Säule steht auf einem kleinen Fundament, das Kabel kommt von unten hinein. Anschließen und Messen übernimmt eine Elektrofachkraft.',
      ],
    ],
    schritte: [
      s(
        0,
        'Weg des Kabels festlegen',
        'Am Rand von Wegen entlang, zwei Meter weg von Bäumen. Der Weg kommt mit Maßen in den Gartenplan.',
        'In zehn Jahren findet jemand das Kabel nur mit diesem Plan wieder.',
        'Quer durch das Gemüsebeet graben.',
        { minuten: 30, werkzeug: ['Schnur', 'Maßband'] }
      ),
      s(
        1,
        'Fundament gießen',
        'Ein Loch, 30 mal 30 Zentimeter, mit einem Leerrohr in der Mitte. Beton hinein und die vier Gewindestangen ausrichten.',
        'Die Stangen stehen im Quadrat der Säule.',
        'Das Leerrohr vergessen.',
        { minuten: 60, werkzeug: ['Spaten', 'Eimer', 'Kelle'], teile: ['Fundament'], fest: null }
      ),
      s(
        2,
        'Säule aufsetzen',
        'Nach zwei Tagen ist der Beton fest genug. Säule aufsetzen und mit vier Muttern festziehen.',
        'Die Klappen zeigen zur Seite, von der man kommt.',
        'Zu früh festziehen, dann brechen die Stangen aus.',
        { minuten: 20, werkzeug: ['Schraubenschlüssel', 'Wasserwaage'], teile: ['Säule'] }
      ),
      s(
        2,
        'Dosen anschließen und prüfen',
        'Die Elektrofachkraft klemmt an, schaltet einen Fehlerstromschutz davor und misst.',
        'Nach dem Druck auf den Prüfknopf ist die Säule stromlos.',
        'Eine Verlängerung für drinnen als Dauerlösung nehmen.',
        { minuten: 60, werkzeug: ['Messgerät'], teile: ['Dose'], leute: 1 }
      ),
    ],
  };
  const licht = {
    phasen: [
      [
        'Kabel legen',
        'Kabel',
        'Zwölf Volt sind ungefährlich: Das Kabel darf eine Handbreit unter dem Rasen liegen, und jeder darf es selbst anschließen.',
      ],
      [
        'Leuchte setzen',
        'Leuchte',
        'Wenig und warmes Licht nach unten zeigt den Weg und lässt Falter und Fledermäuse in Ruhe.',
      ],
    ],
    schritte: o => {
      const st = o.leuchte === 'strahler';
      return [
        s(
          0,
          'Abends ausprobieren',
          'Mit der Taschenlampe an die Stelle gehen, bevor etwas eingegraben wird. Meist genügt halb so viel Licht wie gedacht.',
          'Vom Sitzplatz aus sieht man das Licht, aber nicht die Lampe.',
          'Am hellen Nachmittag entscheiden.',
          { minuten: 20, werkzeug: ['Taschenlampe'] }
        ),
        s(
          1,
          'Kabel in den Schlitz legen',
          'Mit dem Spaten einen Schlitz stechen, Kabel hinein, zutreten.',
          'Das Kabel liegt tiefer, als der Vertikutierer reicht.',
          'Zu dünnes Kabel nehmen. Bei zwölf Volt ist die letzte Lampe dann dunkel.',
          { minuten: 30, werkzeug: ['Spaten'], teile: st ? [] : ['Fuß'], fest: null }
        ),
        s(
          2,
          st ? 'Strahler einstecken' : 'Leuchte aufsetzen',
          st
            ? 'Den Spieß neben den Stamm in den Boden drücken und schräg nach oben richten.'
            : 'Den Pfosten auf den Fuß schrauben, die Kappe nach unten offen.',
          st
            ? 'Das Licht streift den Stamm und verliert sich in der Krone.'
            : 'Der Lichtkreis trifft den Weg, nicht die Augen.',
          'Mit dem Hammer auf die Leuchte schlagen.',
          { minuten: 10, werkzeug: ['Hände'], teile: [st ? 'Strahler' : 'Leuchte'], fest: null }
        ),
        s(
          2,
          'Anschließen und schalten',
          'Rot an Plus, Schwarz an Minus, die Verbindung in eine Dose mit Gel. Eine Schaltuhr macht um elf Uhr aus.',
          'Alle Lampen sind gleich hell.',
          'Die ganze Nacht brennen lassen. Insekten kreisen sich daran zu Tode.',
          { minuten: 20, werkzeug: ['Seitenschneider'], leute: 1 }
        ),
      ];
    },
  };
  const maeher = {
    phasen: [
      [
        'Ladestation',
        'Station',
        'Die Station steht eben am Rand der Fläche, halb im Schatten, mit zwei Metern freiem Rasen davor. Von hier fährt der Mäher los und hierher findet er zurück.',
      ],
      [
        'Mäher einrichten',
        'Mäher',
        'Erst wird die Grenze festgelegt, dann fährt er sie einmal unter Aufsicht ab. Danach mäht er jeden Tag ein paar Millimeter, das Gras bleibt als Dünger liegen.',
      ],
      // v25-roboter: (built with it only: gbau/gb_mehr_pflege.js leaves the phase out)
      [
        'Kleines Gründach',
        'Dach',
        'Vier Pfosten auf Schuhen, ein Deck mit etwas Gefälle nach hinten, darauf Folie, Drainmatte, Substrat und Fetthenne. Regen und Sonne bleiben vom Akku weg, und die Station verschwindet im Garten.',
      ],
    ],
    schritte: o => [
      s(
        0,
        'Rasen vorbereiten',
        'Einmal kurz mähen, Äste und Spielzeug wegräumen, Löcher füllen.',
        'Nichts auf der Fläche ist höher als die Hand breit ist.',
        'Den Mäher auf eine hohe Wiese schicken. Er bleibt nach zwei Metern stecken.',
        { minuten: 60, werkzeug: ['Rasenmäher', 'Rechen'] }
      ),
      s(
        1,
        'Station festpflocken',
        'Eben hinlegen und mit vier Schrauben im Boden festmachen. Das Netzteil bleibt im Trockenen.',
        'Zwei Meter gerade Einfahrt sind frei.',
        'Unter die Dachtraufe stellen.',
        { minuten: 30, werkzeug: ['Innensechskant'], teile: ['Ladestation', 'Empfänger'] }
      ),
      s(
        1,
        o.produkt === 'frei' ? 'Grenze abfahren' : 'Begrenzungskabel legen',
        o.produkt === 'frei'
          ? 'Den Mäher mit dem Telefon einmal am Rand entlangsteuern. Teich, Beete und Bach bekommen eine eigene Sperrzone.'
          : 'Das Kabel im Kreis um die Fläche legen und jeden Meter einen Haken setzen. Um Beete und Teich läuft es als Insel herum und auf derselben Spur zurück.',
        'Vom Bach bleibt ein guter Meter Abstand.',
        'Am Hang bis an die Kante gehen. Nasses Gras rutscht.',
        { minuten: 120, werkzeug: ['Hammer'] }
      ),
      s(
        2,
        'Mäher einsetzen und zusehen',
        'Die erste Runde begleiten. Danach nur am Tag mähen lassen.',
        'Er findet allein zurück und lädt.',
        'Nachts fahren lassen. Igel rollen sich ein, statt wegzulaufen.',
        { minuten: 60, werkzeug: ['Hände'], teile: ['Mäher'], fest: null, leute: 1 }
      ),
      // v25-roboter
      ...(o.haus === 'ohne'
        ? []
        : [
            s(
              3,
              'Pfosten und Rahmen stellen',
              'Die vier Pfosten in ihre Schuhe schrauben, die beiden Längshölzer auflegen und verschrauben. Hinten steht alles gut fünf Zentimeter tiefer.',
              'Über dem Mäher bleiben gut zehn Zentimeter Luft, vorn ist die ganze Breite frei.',
              'Die Pfosten direkt in den Rasen stellen. Sie ziehen Wasser und faulen von unten.',
              {
                minuten: 60,
                werkzeug: ['Säge', 'Akkuschrauber', 'Wasserwaage'],
                teile: ['Pfosten', 'Rahmen', 'Wetterseite'],
                leute: 1,
              }
            ),
            s(
              3,
              'Dach decken und bepflanzen',
              'Bretter quer aufschrauben, den Rand rundherum hochziehen. Folie ohne Falten einlegen, Drainmatte und vier Zentimeter Substrat darauf, dann die Matte mit Fetthenne andrücken und einmal kräftig gießen.',
              'Der Ablauf hinten sitzt an der tiefsten Stelle und bleibt frei.',
              'Gartenerde nehmen. Sie wird schwer, und die Fetthenne mag es mager.',
              {
                minuten: 90,
                werkzeug: ['Akkuschrauber', 'Tacker', 'Schere'],
                teile: ['Dach', 'Dachbegrünung'],
                leute: 1,
              }
            ),
          ]),
    ],
  };
  const wind = {
    phasen: [
      [
        'Fundamente',
        'Fundamente',
        'Ein Fundament für den Mast und drei Anker im Kreis. Die Anker halten den Zug, wenn eine Böe gegen das Rad drückt.',
      ],
      [
        'Mast',
        'Mast',
        'Der Mast wird liegend zusammengesteckt und zu viert aufgerichtet. Drei Seile halten ihn, bevor jemand loslässt.',
      ],
      [
        'Windrad',
        'Windrad',
        'Das Rad kommt am liegenden Mast an seinen Platz. Solange die Kabel kurzgeschlossen sind, bremst es sich selbst.',
      ],
    ],
    schritte: [
      s(
        0,
        'Ein Jahr lang messen',
        'Einen Windmesser auf die geplante Höhe setzen und mitschreiben. Unter vier Metern je Sekunde im Mittel lohnt es sich nicht.',
        'Der Wind kommt gleichmäßig und nicht in Wirbeln hinter Bäumen.',
        'Nach einem stürmischen Tag entscheiden.',
        { minuten: 60, werkzeug: ['Windmesser'] }
      ),
      s(
        1,
        'Fundament und Anker',
        'Die drei Anker stehen im gleichen Winkel zueinander, gut zwei Meter vom Mast.',
        'Alle Ösen zeigen zum Mast.',
        'Erdnägel statt Beton nehmen.',
        { minuten: 240, werkzeug: ['Spaten', 'Eimer'], teile: ['Fundament', 'Anker'], fest: null, leute: 2 }
      ),
      s(
        2,
        'Mast stellen',
        'Zwei schieben, zwei halten die Seile. Dann die Seile Stück für Stück spannen.',
        'Der Mast steht von zwei Seiten gesehen lotrecht.',
        'Ohne Seil aufrichten, nur mit Muskeln.',
        {
          sicher: 'Niemand steht in Fallrichtung. Abstand zu jeder Freileitung: doppelte Masthöhe.',
          minuten: 120,
          werkzeug: ['Seil', 'Schraubenschlüssel'],
          teile: ['Mast', 'Seil'],
          leute: 4,
        }
      ),
      s(
        3,
        'Rad anschrauben und freigeben',
        'Die Flügel gleichmäßig anziehen und von Hand drehen: Keiner steht vor.',
        'Das Rad läuft leise und dreht sich in den Wind.',
        'Im Betrieb die Kabel trennen. Ohne Last dreht das Rad durch.',
        { minuten: 90, werkzeug: ['Drehmomentschlüssel'], teile: ['Windrad'], leute: 2 }
      ),
    ],
  };
  const wasser = {
    phasen: [
      [
        'Lager am Ufer',
        'Lager',
        'Zwei Böcke aus Eiche stehen neben dem Wasser auf Steinen, nicht im Bachbett. So kann Hochwasser darunter durch.',
      ],
      [
        'Rad einhängen',
        'Rad',
        'Das Rad aus Lärche wird an Land gebaut, ausgewuchtet und als Ganzes eingehängt. Die Schaufeln tauchen eine Handbreit ein.',
      ],
      [
        'Generator',
        'Generator',
        'Das Rad dreht sich langsam, der Generator will es schneller. Dazwischen sitzt eine Übersetzung in einem trockenen Kasten.',
      ],
    ],
    schritte: [
      s(
        0,
        'Erlaubnis und Messung',
        'Zuerst mit der unteren Wasserbehörde sprechen. Dann an zwölf Tagen im Jahr messen, wie viel Wasser fließt und wie tief es fällt.',
        'Auch im trockenen August fließt genug für Fische am Rad vorbei.',
        'Im April messen und mit dem Sommer rechnen.',
        { minuten: 120, werkzeug: ['Eimer', 'Uhr', 'Maßband'] }
      ),
      s(
        1,
        'Böcke aufstellen',
        'Links und rechts vom Wasser auf großen Steinen, beide Lager genau gleich hoch.',
        'Eine Latte von Lager zu Lager liegt waagerecht.',
        'Einen Bock in das Bachbett stellen. Das erste Hochwasser nimmt ihn mit.',
        { minuten: 180, werkzeug: ['Wasserwaage', 'Spaten'], teile: ['Bock'], leute: 2 }
      ),
      s(
        2,
        'Rad einhängen',
        'Die Welle zu zweit in die Lager heben und drehen.',
        'Das Rad bleibt in jeder Stellung stehen, keine Seite ist schwerer.',
        'Trockenes Holz knapp bauen. Im Wasser quillt es und sprengt die Verbindung.',
        { minuten: 120, werkzeug: ['Hände', 'Fettpresse'], teile: ['Welle', 'Rad'], leute: 2 }
      ),
      s(
        3,
        'Generator ankuppeln',
        'Den Kasten auf die trockene Seite setzen, Welle verbinden, Kabel an den Laderegler.',
        'Vor dem Rad fängt ein Rechen Laub und Äste ab.',
        'Den Rechen im Herbst nicht jeden Tag leeren.',
        { minuten: 120, werkzeug: ['Schraubenschlüssel', 'Messgerät'], teile: ['Generator'], leute: 1 }
      ),
    ],
  };
  return {
    'vs-modul': modul,
    'vs-falt': falt,
    'vs-station': station,
    'vs-zentrale': zentrale,
    'vs-dose': dose,
    'vs-licht': licht,
    'vs-maeher': maeher,
    'vs-wind': wind,
    'vs-wasserrad': wasser,
  };
})();
