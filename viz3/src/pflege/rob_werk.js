// ===================== v25-roboter 9: how the garden's helpers are put up (ROBWERK, pure – imports nothing) =====================
// The words of every device on the shelf „Pflege“ for the building steps (vs/vs_werk.js: vs.phasen, vs.schritte). Short, one thought a sentence; what one
// must watch, what usually goes wrong. The robot mower's stand in vs/vs_strom_werk.js.
//   ROBWERK[id] = { phasen: [[name, short name, text of 60 – 430 characters] …], schritte: o => [ … ] }
export const ROBWERK = (() => {
  const s = (ph, titel, was, achten, fehler, x = {}) => Object.assign({ ph, titel, was, achten, fehler }, x);
  const beetroboter = {
    phasen: [
      [
        'Beet bauen und füllen',
        'Beet',
        'Ein Kasten aus Lärche mit breitem Randbrett, innen Noppenfolie, unten Äste, oben gute Erde. Er muss gerade liegen: Auf ihm laufen später die Schienen. Gepflanzt wird in Reihen mit festen Abständen, damit der Roboter jede Pflanze wiederfindet.',
      ],
      [
        'Schienen und Werkzeuge',
        'Schienen',
        'Zwei Schienen aus Aluminium liegen genau gleich weit auseinander auf den Randbrettern. Am Kopfende hängen Nadel, Brause, Hacke und Fühler in ihren Gabeln. Magnete halten jedes Werkzeug, der Roboter holt es sich selbst.',
      ],
      [
        'Portal und Anschluss',
        'Portal',
        'Ein Balken auf zwei Stützen fährt über das Beet, daran läuft ein Schlitten mit einer Stange, die auf und ab fährt. Der Kasten am Beetende braucht eine Steckdose mit Fehlerstromschutz und einen Schlauch unter Druck.',
      ],
    ],
    schritte: o => [
      s(
        1,
        'Kasten aufstellen',
        'Die Bohlen an die Eckpfosten schrauben und den Kasten in beiden Richtungen in die Waage bringen. Innen die Noppenfolie anheften.',
        'Die beiden Randbretter liegen auf voller Länge gleich hoch.',
        'Auf weichem Rasen bauen. Nach dem ersten Winter steht der Kasten schief.',
        {
          minuten: o.bett === 'flach' ? 180 : 300,
          leute: 2,
          werkzeug: ['Akkuschrauber', 'Säge', 'Wasserwaage', 'Richtschnur'],
          teile: ['Bohle', 'Folie', 'Randbrett'],
        }
      ),
      s(
        1,
        'Füllen und pflanzen',
        'Grobes nach unten, gute Erde nach oben, dann einen Tag setzen lassen. Danach in Reihen pflanzen und die Abstände aufschreiben.',
        'Zwischen Erde und Rand bleiben vier Zentimeter frei.',
        'Hohe Pflanzen setzen. Was über einen halben Meter wächst, steht dem Balken im Weg.',
        {
          minuten: 240,
          leute: 2,
          werkzeug: ['Schaufel', 'Schubkarre', 'Pflanzschnur'],
          teile: ['Erde', 'Pflanze', 'Beikraut'],
        }
      ),
      s(
        2,
        'Schienen ausrichten',
        'Die erste Schiene verschrauben, die zweite mit einem Abstandsholz daneben setzen. Zahnriemen einlegen und an beiden Enden klemmen.',
        'Das Abstandsholz passt vorn, in der Mitte und hinten gleich.',
        'Nach Augenmaß schrauben. Schon drei Millimeter reichen, und das Portal klemmt.',
        { minuten: 90, leute: 2, werkzeug: ['Akkuschrauber', 'Zollstock', 'Abstandsholz'], teile: ['Schiene'] }
      ),
      s(
        2,
        'Regal und Samenschalen anbringen',
        'Das Regal ans Kopfende schrauben und die vier Werkzeuge einhängen. Dem Roboter einmal zeigen, wo jedes hängt.',
        'Jedes Werkzeug gleitet ohne Ruck heraus.',
        'Das Regal in Reichweite kleiner Kinder lassen. Die Hacke hat Klingen.',
        { minuten: 60, leute: 1, werkzeug: ['Innensechskant'], teile: ['Werkzeugregal', 'Werkzeug'] }
      ),
      s(
        3,
        'Portal zusammenschrauben',
        'Stützen, Balken, Schlitten und Hubachse auf einem Tisch verschrauben. Zu zweit auf die Schienen setzen und die Rollen einstellen.',
        'Von Hand geschoben läuft es über die ganze Länge gleich leicht.',
        'Die Rollen fest anziehen. Sie sollen rollen, nicht schleifen.',
        {
          minuten: 360,
          leute: 2,
          werkzeug: ['Innensechskant', 'Winkel'],
          teile: ['Portal', 'Schlitten', 'Hubachse', 'Energiekette'],
        }
      ),
      s(
        3,
        'Anschließen und einfahren',
        'Kabel und Schlauch in die Ketten legen, Steuerkasten verbinden, Wasser aufdrehen. Dann fährt er das Beet einmal leer ab.',
        'Der rote Knopf hält alles sofort an. Den zuerst ausprobieren.',
        'Den Schlauch im Winter dranlassen. Vor dem ersten Frost läuft alles leer.',
        {
          minuten: 120,
          leute: 1,
          werkzeug: ['Schraubendreher', 'Schlauchschelle'],
          teile: ['Steuerkasten', 'Wasser'],
          sicher: 'Die Steckdose draußen hat einen Fehlerstromschutz.',
        }
      ),
    ],
  };
  const ventile = {
    phasen: [
      [
        'Truhe aufstellen',
        'Truhe',
        'Eine Truhe aus Lärche steht auf zwei Platten, damit das Holz trocken bleibt. Darunter kommen die Rohre aus dem Boden. Der Deckel fällt nach vorn ab und ist mit Zinkblech belegt.',
      ],
      [
        'Ventile und Uhr',
        'Ventile',
        'Erst der Hahn, dann Filter und Druckminderer, dahinter für jeden Kreis ein Ventil. Jedes bekommt sein Schild. Die Uhr öffnet morgens immer nur eins, dann reicht der Druck.',
      ],
      [
        'Deckel',
        'Deckel',
        'Der Deckel hängt an zwei Messingbändern. Auf seiner Innenseite steht, welches Ventil wohin führt. Wer in fünf Jahren etwas sucht, freut sich darüber.',
      ],
    ],
    schritte: () => [
      s(
        1,
        'Rohre herführen, Truhe stellen',
        'Die Rohre der Kreise in einer Reihe aus dem Boden kommen lassen und beschriften. Platten legen, Truhe darüberstellen.',
        'Jedes Rohr ragt gleich weit heraus und trägt seinen Namen.',
        'Erst die Truhe bauen und dann graben. Die Rohre kommen immer an der falschen Stelle heraus.',
        {
          minuten: 150,
          leute: 2,
          werkzeug: ['Spaten', 'Akkuschrauber', 'Wasserwaage'],
          teile: ['Trittplatte', 'Truhe'],
        }
      ),
      s(
        2,
        'Hahn, Filter und Druckminderer setzen',
        'In dieser Reihenfolge verschrauben, Gewinde mit Dichtfaden. Einmal kräftig spülen, bevor das erste Ventil dranhängt.',
        'Das Manometer zeigt zwei bis zweieinhalb Bar.',
        'Den Filter weglassen. Ein Sandkorn reicht, und ein Ventil geht nicht mehr zu.',
        { minuten: 60, leute: 1, werkzeug: ['Rohrzange', 'Dichtfaden'], teile: ['Filter', 'Kies', 'Verteiler'] }
      ),
      s(
        2,
        'Ventile und Uhr anschließen',
        'Ventile nebeneinander setzen, der Pfeil zeigt in Fließrichtung. Alle blauen Drähte zusammen, jeder rote auf seine Klemme an der Uhr.',
        'Von Hand geöffnet läuft jeder Kreis für sich.',
        'Zwei Kreise zur gleichen Zeit öffnen. Dann tropft es überall und gießt nirgends.',
        {
          minuten: 120,
          leute: 1,
          werkzeug: ['Schraubendreher', 'Abisolierzange'],
          teile: ['Ventil', 'Gießuhr'],
          sicher:
            'Die Ventile laufen mit ungefährlichen 24 Volt. Das Netzteil steckt in einer Dose mit Fehlerstromschutz.',
        }
      ),
      s(
        3,
        'Deckel anschlagen',
        'Bänder anschrauben, Blech über die Kanten biegen, Plan der Kreise einkleben.',
        'Vor dem ersten Frost ist die Truhe leer: Hahn zu, alle Ventile auf, Stopfen am Ende öffnen.',
        'Das Wasser im Winter stehen lassen. Es sprengt die Ventile.',
        { minuten: 45, leute: 1, werkzeug: ['Akkuschrauber', 'Blechschere'], teile: ['Deckel'] }
      ),
    ],
  };
  const fuehler = {
    phasen: [
      [
        'Mast setzen',
        'Mast',
        'Ein verzinktes Rohr in einem kleinen Fundament, frei im Garten und nicht im Schatten eines Hauses. Je freier er steht, desto ehrlicher misst er Wind und Regen.',
      ],
      [
        'Fühler anbringen',
        'Fühler',
        'Oben drehen sich die Schalen im Wind, gegenüber zeigt die Fahne, woher er kommt. Darunter sitzen der Regenmesser und ein weißer Turm aus Lamellen, in dem es immer schattig ist.',
      ],
      [
        'Funk und Boden',
        'Boden',
        'Ein Kasten mit kleinem Solarmodul schickt die Werte an die Gießuhr. Zwei Fühler stecken in der Erde, dort, wo die Wurzeln sind.',
      ],
    ],
    schritte: () => [
      s(
        1,
        'Den Platz aussuchen',
        'Einen Stab an die Stelle stecken und einen Tag lang zusehen, wann Schatten darauf fällt und ob der Wind frei hinkommt.',
        'Mittags liegt die Stelle in der Sonne, und das Beet mit den Fühlern ist nah.',
        'Ihn dorthin setzen, wo gerade Platz ist.',
        { minuten: 20, leute: 1, werkzeug: ['Markierstab'] }
      ),
      s(
        1,
        'Mast betonieren',
        'Ein Loch von vierzig Zentimetern graben, Rohr senkrecht einbetonieren und zwei Tage in Ruhe lassen.',
        'Der Mast steht mindestens drei Meter von Wand und Baum.',
        'Ihn unter die Dachtraufe stellen. Dann misst er den Regen vom Dach.',
        { minuten: 60, leute: 1, werkzeug: ['Spaten', 'Wasserwaage'], teile: ['Mast'] }
      ),
      s(
        2,
        'Fühler anschrauben',
        'Windmesser und Fahne nach oben, die Fahne nach Norden ausrichten. Regenmesser genau waagerecht, der Lamellenturm auf anderthalb Meter Höhe.',
        'Die Schalen drehen sich schon bei einem Hauch.',
        'Den Regenmesser schief anbringen. Er zählt dann zu wenig.',
        {
          minuten: 45,
          leute: 1,
          werkzeug: ['Maulschlüssel', 'Kompass'],
          teile: ['Windmesser', 'Regenmesser', 'Strahlenschutz'],
        }
      ),
      s(
        3,
        'Funkkasten und Bodenfühler',
        'Das Solarmodul nach Süden drehen, Kasten anschrauben, Fühler in feuchte Erde stecken und andrücken.',
        'Um die Fühler ist kein Hohlraum, sonst messen sie Luft.',
        'Sie neben ein Tropfrohr stecken. Dort ist es immer nass, und der Rest vertrocknet.',
        {
          minuten: 40,
          leute: 1,
          werkzeug: ['Maulschlüssel', 'Pflanzholz'],
          teile: ['Funkkasten', 'Solarmodul', 'Bodenfühler'],
        }
      ),
    ],
  };
  const mikro = {
    phasen: [
      [
        'Leitung legen',
        'Leitung',
        'Ein schwarzes Rohr von sechzehn Millimetern liegt zwischen den Reihen, vorn sitzen Filter und Druckminderer. Haken halten es am Boden, damit keine Hacke daran hängen bleibt.',
      ],
      [
        'Sprüher setzen',
        'Sprüher',
        'Alle gut einen Meter steckt ein Stab mit einem kleinen Drehkopf im Beet. Ihre Kreise überlappen zur Hälfte, so bekommt jede Stelle gleich viel.',
      ],
    ],
    schritte: o => [
      s(
        1,
        'Kreise abstecken',
        'Mit Stäben markieren, wo die Köpfe stehen: rundum einen halben Meter vom Rand und gut einen Meter auseinander.',
        'Von jedem Kopf reicht der Regen bis zum nächsten.',
        'Zu wenige Köpfe setzen. Dazwischen bleiben trockene Flecken.',
        { minuten: 20, leute: 1, werkzeug: ['Zollstock', 'Markierstab'] }
      ),
      s(
        1,
        'Rohr auslegen',
        'Das Rohr eine Stunde in die Sonne legen, dann lässt es sich glatt auslegen. Mit Haken feststecken, das Ende umknicken und klemmen.',
        'Vorn sitzt der Filter vor dem Druckminderer.',
        'Bei Kälte verlegen. Das Rohr knickt.',
        { minuten: 45, leute: o.w > 4 ? 2 : 1, werkzeug: ['Rohrschere'], teile: ['Zuleitung'] }
      ),
      s(
        2,
        'Löcher stechen, Köpfe setzen',
        'Mit der Lochzange einstechen, den dünnen Schlauch einstecken, Stab daneben in die Erde drücken. Dann aufdrehen und nachstellen.',
        'Die Köpfe stehen eine Handbreit über den Blättern.',
        'Mittags laufen lassen. Die Hälfte verdunstet, bevor sie die Erde erreicht.',
        { minuten: 60, leute: 1, werkzeug: ['Lochzange'], teile: ['Sprüher'] }
      ),
      s(
        2,
        'Probelauf mit Gläsern',
        'Vier Gläser im Beet verteilen und eine Viertelstunde laufen lassen. Dann die Höhe in den Gläsern vergleichen.',
        'In allen Gläsern steht ungefähr gleich viel, drei bis fünf Millimeter.',
        'Nach Gefühl gießen. Obendrauf ist es nass, eine Handbreit tiefer staubtrocken.',
        { minuten: 30, leute: 1, werkzeug: ['Gläser', 'Zollstock'] }
      ),
    ],
  };
  const netz = {
    phasen: [
      [
        'Pfähle setzen',
        'Pfähle',
        'Sieben Pfähle aus geschälter Robinie stehen rund um den Stamm, hinten hoch und vorn niedrig. Jeder bekommt eine Leine nach außen, denn das Netz zieht sie nach innen.',
      ],
      [
        'Netz spannen',
        'Netz',
        'Das Netz ist in der Mitte geschlitzt und wird um den Stamm gelegt. Eine Manschette aus Stoff schützt die Rinde. Es fällt nach vorn ab und hat dort seine tiefste Stelle.',
      ],
      [
        'Rinne und Kisten',
        'Kiste',
        'An der tiefsten Stelle liegt eine halbe Holzröhre, darunter steht die Kiste mit Stroh. Was fällt, rollt von selbst hinein. Ist sie voll, kommt die leere an ihren Platz.',
      ],
    ],
    schritte: () => [
      s(
        1,
        'Pfähle einschlagen',
        'Angespitzte Pfähle rund um die Krone vierzig Zentimeter tief einschlagen, hinten lang, vorn kurz.',
        'Von hinten nach vorn fällt die Linie um gut siebzig Zentimeter.',
        'Nah am Stamm schlagen. Dort liegen die dicken Wurzeln.',
        { minuten: 60, leute: 2, werkzeug: ['Vorschlaghammer', 'Pfahleisen'], teile: ['Pfahl'] }
      ),
      s(
        2,
        'Netz um den Stamm legen',
        'Den Schlitz hinter dem Stamm zusammenbinden, dann reihum die Ränder an den Pfählen festmachen. Erst locker, am Ende straff.',
        'Ein Apfel, irgendwo hineingelegt, rollt nach vorn.',
        'Es stramm wie ein Trampolin spannen. Dann springen die Früchte wieder hinaus.',
        { minuten: 45, leute: 2, werkzeug: ['Leiter', 'Schnur'], teile: ['Netz'] }
      ),
      s(
        3,
        'Rinne und Kiste stellen',
        'Die Rinne auf zwei Böcke legen, vorn etwas tiefer. Kiste darunter, eine Handbreit Stroh hinein.',
        'Kein Apfel fällt tiefer als eine Handlänge.',
        'Das Stroh sparen. Jede Druckstelle fault nach zwei Wochen.',
        { minuten: 30, leute: 2, werkzeug: ['Säge', 'Akkuschrauber'], teile: ['Rinne', 'Kiste'] }
      ),
      s(
        3,
        'Alle paar Tage nachsehen',
        'Volle Kiste wegtragen, leere hinstellen. Was daneben liegt, nimmt der Rollsammler auf, ohne dass man sich bückt.',
        'Nur Unverletztes kommt ins Lager, der Rest wird Mus oder Saft.',
        'Das Fallobst liegen lassen. Es zieht Wespen und Wühlmäuse an.',
        { minuten: 15, leute: 1, werkzeug: ['Hände'], teile: ['Rollsammler', 'Beerenkamm', 'Apfel'] }
      ),
    ],
  };
  const erntearm = {
    phasen: [
      [
        'Trog und Tomaten',
        'Trog',
        'Ein langer Trog aus Lärche, innen mit Folie, unten mit Löchern. Fünf Tomaten stehen in einer Reihe an Stäben. So hängen die Früchte alle auf einer Seite, und der Arm muss nicht suchen, wo er hindurchgreift.',
      ],
      [
        'Schiene',
        'Schiene',
        'Vor dem Trog liegt eine Schiene aus Aluminium auf drei Stützen. Ein Zahnriemen zieht den Wagen hin und her. Sie muss genau waagerecht liegen, sonst greift die Hand am Ende daneben.',
      ],
      [
        'Wagen, Arm, Kamera',
        'Arm',
        'Auf dem Wagen steht ein leichter Arm mit drei Gelenken und einer Hand aus drei weichen Fingern. Die Kamera darüber vergleicht das Rot. Die Kiste fährt mit. Für eine Tomate braucht er etwa zehn Sekunden.',
      ],
    ],
    schritte: () => [
      s(
        1,
        'Trog bauen und bepflanzen',
        'Bretter zu einem Kasten schrauben, Folie hinein, unten Löcher bohren. Erde mit Kompost füllen, Mitte Mai die Pflanzen an ihre Stäbe setzen.',
        'Zwischen zwei Pflanzen passt ein Unterarm.',
        'Dichter pflanzen. Dann verdecken Blätter die Früchte, und die Kamera sieht nichts.',
        { minuten: 210, leute: 2, werkzeug: ['Akkuschrauber', 'Säge', 'Bohrer'], teile: ['Pflanztrog', 'Erde'] }
      ),
      s(
        2,
        'Schiene ausrichten',
        'Drei Platten legen, Stützen aufschrauben, Schiene darauf. Mit der Wasserwaage prüfen und mit dünnen Blechen ausgleichen.',
        'Der Wagen bleibt an jeder Stelle stehen, wenn man ihn loslässt.',
        'Die Schiene am Trog festschrauben, ohne sie abzustützen. Der Trog arbeitet mit jedem Gießen.',
        { minuten: 90, leute: 2, werkzeug: ['Innensechskant', 'Wasserwaage'], teile: ['Schiene'] }
      ),
      s(
        3,
        'Wagen und Arm aufsetzen',
        'Wagen einschieben, Riemen einhängen und spannen. Den Arm auf den Wagen schrauben, Kiste einhängen.',
        'Ohne Strom lässt sich der Arm mit zwei Fingern bewegen.',
        'Einen starken Arm nehmen. Er soll nachgeben, wenn jemand davorsteht.',
        {
          minuten: 120,
          leute: 2,
          werkzeug: ['Innensechskant', 'Drehmomentschlüssel'],
          teile: ['Wagen', 'Arm', 'Hand'],
          sicher: 'Der rote Knopf hält alles an. Kinder und Haare bleiben aus seiner Reichweite, solange er arbeitet.',
        }
      ),
      s(
        3,
        'Anlernen',
        'Die Kamera vor eine reife und eine grüne Tomate halten. Dann langsam die erste Reihe ernten lassen und danebenstehen.',
        'Er dreht die Frucht ab, statt an ihr zu ziehen.',
        'Ihn gleich allein lassen. Es ist ein Versuch und bleibt eine Weile einer.',
        { minuten: 240, leute: 1, werkzeug: ['Rechner'], teile: ['Steuerkasten', 'Tomaten'] }
      ),
    ],
  };
  const trommel = {
    phasen: [
      [
        'Bock',
        'Bock',
        'Zwei gespreizte Beinpaare, unten verbunden, oben je ein Klotz aus Eiche als Lager. Er steht auf vier Platten. Die Achse liegt so hoch, dass unter der Trommel eine Kiste Platz hat.',
      ],
      [
        'Trommel und Kiste',
        'Trommel',
        'Die Trommel hängt an einer durchgehenden Achse und dreht sich mit einer Kurbel. Die Klappe gleitet in zwei Schienen. An beiden Enden sind Löcher, denn was darin arbeitet, braucht Luft. Darunter steht die Kiste für die Erde.',
      ],
    ],
    schritte: () => [
      s(
        1,
        'Beine zuschneiden',
        'Vier gleiche Hölzer, unten und oben im gleichen Winkel gesägt. Je zwei mit einer Querlatte verschrauben.',
        'Beide Böcke stehen von selbst und sind gleich hoch.',
        'Den Winkel nach Augenmaß sägen. Dann läuft die Trommel zur Seite.',
        { minuten: 70, leute: 1, werkzeug: ['Säge', 'Schmiege', 'Akkuschrauber'], teile: ['Bock'] }
      ),
      s(
        2,
        'Achse durch die Trommel',
        'Genau in der Mitte beider Deckel bohren, das Rohr hindurchschieben und innen mit zwei Flanschen festschrauben.',
        'Frei gedreht eiert sie nicht.',
        'Die Achse nur durchstecken. Voll wiegt sie so viel wie ein Mensch, dann dreht sich das Rohr und nicht die Trommel.',
        { minuten: 60, leute: 1, werkzeug: ['Bohrmaschine', 'Lochsäge', 'Ringschlüssel'], teile: ['Trommel'] }
      ),
      s(
        2,
        'Einhängen',
        'Zu zweit in die Lager heben, die Bügel darüberschrauben, einen Tropfen Öl hinein. Zuletzt die Kurbel.',
        'Sie bleibt mit der Klappe nach oben stehen, wenn man loslässt.',
        'Die Finger zwischen Trommel und Bock lassen.',
        { minuten: 20, leute: 2, werkzeug: ['Akkuschrauber', 'Öl'] }
      ),
      s(
        2,
        'Füllen und drehen',
        'Zwei Teile Trockenes auf einen Teil Küchenabfälle, halb voll genügt. Nach jedem Füllen drei Umdrehungen.',
        'Es riecht nach Waldboden und ist feucht wie ein ausgedrückter Schwamm.',
        'Gekochtes und Fleisch hineinwerfen. Das zieht an, was man nicht haben will.',
        { minuten: 10, leute: 1, werkzeug: ['Eimer'], teile: ['Kiste'] }
      ),
    ],
  };
  const karre = {
    phasen: [
      [
        'Gestell und Motoren',
        'Gestell',
        'Zwei Rohre tragen alles. In den großen Rädern sitzt je ein Motor in der Nabe, dahinter hängt der Akku tief zwischen den Rohren, damit nichts kippt. Der Bügel bleibt dran: Ohne Strom schiebt man sie wie jede andere.',
      ],
      [
        'Mulde',
        'Mulde',
        'Neunzig Liter aus Stahlblech, vorn flacher, damit man sie auskippen kann. Vier Schrauben mit großen Scheiben halten sie. Zwischen Blech und Rohr liegt ein Streifen Gummi, sonst klappert es.',
      ],
      [
        'Auge und Lenkung',
        'Auge',
        'Zwei Kameras nebeneinander schätzen, wie weit jemand weg ist. Der Rechner merkt sich den gegangenen Weg und lenkt, indem ein Rad schneller dreht als das andere. Kommt sie einem zu nah, bleibt sie stehen.',
      ],
    ],
    schritte: () => [
      s(
        1,
        'Rohre biegen und verschrauben',
        'Zwei gleiche Rohre biegen, mit den Querstreben verschrauben, die kleinen Räder hinten ansetzen. Dann den Bügel.',
        'Auf ebenem Boden stehen alle vier Räder auf.',
        'Schweißen, bevor alles einmal zusammengesteckt war.',
        { minuten: 150, leute: 1, werkzeug: ['Rohrbieger', 'Bohrmaschine', 'Ringschlüssel'], teile: ['Gestell'] }
      ),
      s(
        1,
        'Räder und Akku',
        'Die Räder mit ihren Motoren in die Halter schieben und sichern. Den Akku in seinen Kasten legen, Stecker noch offen lassen.',
        'Von Hand geschoben laufen beide Räder gleich leicht.',
        'Die Kabel offen am Rad entlangführen. Ein Ast reißt sie ab.',
        {
          minuten: 90,
          leute: 1,
          werkzeug: ['Ringschlüssel', 'Kabelbinder'],
          teile: ['Räder', 'Akku'],
          sicher: 'Den Akku zuletzt anschließen und nie im Regen laden.',
        }
      ),
      s(
        2,
        'Mulde aufsetzen',
        'Vier Löcher anzeichnen, bohren, entgraten. Gummistreifen auflegen, Mulde anschrauben.',
        'Voll beladen bleibt sie stehen, wenn man vorn einen Finger auflegt.',
        'Die Löcher blank lassen. Dort beginnt der Rost.',
        { minuten: 45, leute: 1, werkzeug: ['Bohrmaschine', 'Feile', 'Schraubendreher'], teile: ['Mulde'] }
      ),
      s(
        3,
        'Auge anbauen und einlernen',
        'Die Kamera vorn unter den Rand schrauben. Dann langsam vorausgehen, stehen bleiben, um eine Ecke gehen.',
        'Sie hält einen guten Meter Abstand und fährt nie weiter als man selbst.',
        'Am Hang anfangen. Erst auf dem Rasen üben, mit leerer Mulde.',
        { minuten: 180, leute: 1, werkzeug: ['Rechner', 'Schraubendreher'], teile: ['Auge'] }
      ),
    ],
  };
  const huehner = {
    phasen: [
      [
        'Stall auf Beinen',
        'Stall',
        'Ein kleines Haus aus Lärche auf vier Pfosten. Unter ihm ist es trocken, und keine Ratte wohnt gern dort. Zinkkragen an den Beinen halten Marder und Mäuse unten. Innen zwei Stangen zum Schlafen und ein Nest, das man von außen öffnet.',
      ],
      [
        'Klappe und Rampe',
        'Klappe',
        'Ein Fühler merkt, ob es hell ist, ein kleiner Motor zieht die Klappe an einer Schnur hoch und lässt sie abends wieder hinunter. Den Strom liefert das Modul auf dem Dach. Vorher gehen die Hühner von selbst hinein, das tun sie jeden Abend.',
      ],
      [
        'Futter, Wasser, Auslauf',
        'Auslauf',
        'Unter dem Haus hängt der Futterautomat, trocken und ohne Spatzen. Aus dem Eimer trinken sie an kleinen Nippeln. Beides reicht vier Hühnern eine Woche. Sandbad, Sitzast und ein Zaun aus Pfosten und Draht gehören dazu.',
      ],
    ],
    schritte: () => [
      s(
        1,
        'Beine setzen, Boden bauen',
        'Vier Platten ins Kiesbett legen, Pfosten darauf, die drei Balken anschrauben. Dann die Bodenbretter mit einem Hauch Abstand.',
        'Der Boden liegt eine gute Kniehöhe über dem Gras und ist waagerecht.',
        'Den Stall gleich auf die Erde stellen. Dann zieht bald jemand darunter ein.',
        { minuten: 180, leute: 2, werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Säge'], teile: ['Beine', 'Boden'] }
      ),
      s(
        1,
        'Wände, Fenster und Nest',
        'Die Bretter übereinander anschrauben, die Öffnung für die Klappe frei lassen. Das Fenster bekommt Draht statt Glas, außen kommt der Nestkasten daran.',
        'Es zieht nicht, wo die Stangen sind, und oben kann die feuchte Luft hinaus.',
        'Alles dicht machen. Feuchte Luft schadet Hühnern mehr als Kälte.',
        {
          minuten: 420,
          leute: 2,
          werkzeug: ['Säge', 'Akkuschrauber', 'Stichsäge'],
          teile: ['Wand', 'Fenster', 'Legenest'],
        }
      ),
      s(
        1,
        'Dach auflegen und begrünen',
        'Bretter auf die Schräge schrauben, Randleisten daran, Folie hineinlegen. Substrat zwei Finger hoch, die Fetthenne darauf.',
        'Wasser läuft nach hinten ab und steht nirgends.',
        'Dachpappe ohne Schatten nehmen. Unter ihr wird es im Sommer heiß wie im Backofen.',
        { minuten: 180, leute: 2, werkzeug: ['Akkuschrauber', 'Schere'], teile: ['Dach', 'Dachbegrünung'] }
      ),
      s(
        2,
        'Klappe, Motor und Rampe',
        'Schienen neben die Öffnung schrauben, Blech einschieben, Schnur an den Motor. Die Rampe bekommt alle zehn Zentimeter eine Leiste.',
        'Die Klappe fällt nicht, sie gleitet. Unter ihr bleibt ein Huhn unverletzt, das zu spät kommt.',
        'Die Schnur zu kurz lassen. Dann schließt die Klappe nicht ganz, und dem Marder reicht ein Spalt.',
        { minuten: 120, leute: 1, werkzeug: ['Akkuschrauber', 'Metallsäge'], teile: ['Klappe', 'Türöffner', 'Rampe'] }
      ),
      s(
        3,
        'Pfosten und Draht',
        'Pfosten einschlagen, Draht außen anheften und unten eine Handbreit nach außen in die Erde legen. Zuletzt das Tor.',
        'Der Draht liegt unten fest auf. Kein Fuchs gräbt an einer Stelle, an der er auf Draht steht.',
        'Weiten Maschendraht nehmen. Ein Marder kommt durch jedes Loch, durch das ein Ei passt.',
        { minuten: 300, leute: 2, werkzeug: ['Vorschlaghammer', 'Drahtschere', 'Akkuschrauber'], teile: ['Auslauf'] }
      ),
      s(
        3,
        'Einrichten und einziehen',
        'Stroh hinein, Futter und Wasser auffüllen, Sand ins Bad. Die Hühner abends hineinsetzen und zwei Tage im Stall lassen, dann wissen sie, wo sie wohnen.',
        'Am dritten Abend gehen alle von selbst die Rampe hinauf.',
        'Ein Huhn allein halten. Es braucht die anderen.',
        {
          minuten: 90,
          leute: 1,
          werkzeug: ['Eimer', 'Schaufel'],
          teile: ['Futterautomat', 'Tränke', 'Sandbad', 'Sitzast'],
          sicher: 'Hühner meldet man beim Veterinäramt und bei der Tierseuchenkasse an, auch vier. Sie werden geimpft.',
        }
      ),
    ],
  };
  return {
    'pf-beetroboter': beetroboter,
    'pf-ventile': ventile,
    'pf-fuehler': fuehler,
    'pf-mikro': mikro,
    'pf-netz': netz,
    'pf-erntearm': erntearm,
    'pf-huehner': huehner,
    'pf-karre': karre,
    'pf-trommel': trommel,
  };
})();
if (typeof window !== 'undefined') window.ROBWERK = ROBWERK;
