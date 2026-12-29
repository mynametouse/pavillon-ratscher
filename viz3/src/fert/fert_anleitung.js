// ===================== V42: how every purchase is put up, used and – where it goes – built by oneself (FANLEIT, pure) =====================
// Falko, 25.12.2026, 0:23: „… aber auch um was es genau geht, wie es geht. Da gerne nochmal Tipps dazu geben, wie es geht, wie es aufgebaut wird, benutzt wird jeweils und so weiter.“
// The words of the cards in the plan of purchases (fert/fert_kauf.js says what comes when, gg/gg_fertigung_kauf.js draws it).
//   FANLEIT.karte(id, J)   → { worum, aufbau: […], benutzen: […], achten: […], bauen } with the numbers of J (FABLAUF.rechne): {n} boards of a block, {neben} how they lie under the drum,
//                            {r} cm of the block left over, {kg} it weighs, {nm} how tight the nuts, {platten} its panels, {fraese} minutes of the router's program
//   FANLEIT.selbst(id)     → { was, std: hours, teile: [[what, €], …], eur: their sum, teil: true – only a part of it } or null        .IDS   all that have a card
// Pressure, open time and moisture of the wood after the data sheets of common D3 glues, dust after DGUV Information 209-044, oily cloths after DGUV FBFHB-004, distances at the table saw
// after BG BAU B 265, ammonia after the safety sheet of a 25 % solution (all read 25.12.2026). Prices of parts: about, December 2026, partly estimated.
import { FPRESSE } from './fert_presse.js';
import { FHANDF } from './fert_handfraes.js';
export const FANLEIT = (() => {
  const { round, floor, min } = Math;
  const STAUB = 'Staub von Eiche und Buche kann Krebs auslösen: absaugen und eine Maske FFP2 tragen.',
    LAPPEN =
      'Öllappen können sich selbst entzünden: einzeln im Freien ausbreiten, bis sie hart sind, oder nass in einen Metalleimer mit Deckel.';
  const K = {
    // ---------------------------------------------------------------- with the machines that are there ----------------------------------------------------------------
    serie: {
      worum:
        'Der Trommelschleifer nimmt je Durchgang nur ein Zehntelmillimeter ab. Rund 15 Durchgänge je Seite braucht es immer, mit einem Brett genauso wie mit allen. Also laufen alle {n} Rohlinge zusammen, {neben}.',
      aufbau: [
        'Vor und hinter die Maschine einen Tisch stellen, so hoch wie ihr Einzug.',
        'Zwei Stapelplätze frei machen, einen für roh, einen für geschliffen.',
        'Die Absaugung an beide Stutzen anschließen.',
        'Die Rohlinge nach Dicke ordnen, das dickste Brett zuerst.',
      ],
      benutzen: [
        'Mit dem Bleistift eine Schlangenlinie über jedes Brett ziehen.',
        'Die Höhe einmal am dicksten Brett einstellen: Die Walze berührt es gerade eben.',
        'Einer gibt hinein, einer nimmt ab, ohne Lücke zwischen den Brettern.',
        'Nach jeder Runde ein Zehntelmillimeter tiefer.',
        'Ist die Linie überall weg, ist die Seite plan. Dann alle wenden.',
      ],
      achten: [
        'Stirnholz brennt schnell. Riecht es verbrannt: weniger zustellen, Band sauber machen.',
        'Stirnholz nie durch einen Dickenhobel schieben. Es kann zerspringen und zurückschlagen.',
        'Finger weg vom Einzug: nur mit dem nächsten Brett nachschieben.',
        STAUB,
      ],
    },
    gang: {
      worum:
        'Den ersten feinen Schliff macht die Maschine gleich mit. Ihr wechselt die Bänder einmal je Block, von Hand bleiben nur Kanten und Rille.',
      aufbau: [
        'Stecker ziehen, die groben Bänder abwickeln.',
        'Vorn ein 80er, hinten ein 120er Band aufziehen, stramm und ohne Falte.',
        'Ein Reststück durchlaufen lassen: Greifen beide Walzen, passt die Höhe.',
      ],
      benutzen: [
        'Erst alle Bretter fertig plan schleifen, dann die Bänder wechseln.',
        'Noch zwei Durchgänge je Seite mit ganz wenig Zustellung.',
        'Kanten und Rille von Hand nachziehen, dann wässern.',
        'Mit 150 auf dem Exzenterschleifer weiter, bis die geraden Riefen weg sind.',
      ],
      achten: [
        'Feines Korn wird schneller heiß: lieber ein Durchgang mehr als einmal zu tief.',
        'Im Streiflicht prüfen, ehe es weitergeht. Eine Riefe holt später niemand mehr heraus.',
        STAUB,
      ],
    },
    fein: {
      worum:
        'Unter Öl sieht man zwischen 240 und 320 kaum einen Unterschied. Und je feiner die Fläche, desto weniger Öl nimmt das Holz auf. Der letzte Gang fällt also weg.',
      aufbau: [
        'Zwei Bretter aus demselben Block nehmen.',
        'Eins bis 240 schleifen, eins bis 320, beide gleich ölen.',
        'Nach dem Trocknen nebeneinander ins Streiflicht legen und mit den Fingern vergleichen.',
      ],
      benutzen: [
        'Nach dem Wässern erst 150, dann 240.',
        'Nach jedem Korn den Staub absaugen.',
        'Schräg gegen das Licht schauen: Sind noch Kringel da, mit demselben Korn weiter.',
        'Rille und Kanten zum Schluss von Hand mit 240.',
      ],
      achten: [
        'Kein Korn auslassen: Kringel vom 120er bekommt 240 kaum noch weg.',
        'Nicht drücken. Das Gewicht der Maschine reicht.',
        STAUB,
      ],
    },
    klotz: {
      worum:
        'Tiefer als fünf Zentimeter über der Schiene kommt das Band nicht. Hier bleiben {r} cm Block übrig. Auf einen Holzklotz geschraubt, werden daraus noch Bretter.',
      aufbau: [
        'Einen Klotz aus Bauholz zuschneiden, 10 cm hoch, Ober- und Unterseite eben.',
        'Vier Löcher ganz durch den Klotz bohren und unten für die Schraubenköpfe erweitern.',
        'Schrauben nehmen, die höchstens 1,5 cm in den Block reichen.',
      ],
      benutzen: [
        'Den Klotz unter den Rest schrauben.',
        'Zusammen zwischen die Schienen stellen und an die Querstrebe spannen.',
        'Weitersägen, solange das Holz über den Schrauben dick genug ist.',
        'Abschrauben und den Klotz für den nächsten Block aufheben.',
      ],
      achten: [
        'Das Band darf nie eine Schraube treffen: Einschraubtiefe vor jedem Block nachmessen.',
        'Den Rest nie mit der Hand halten, immer spannen.',
      ],
    },
    ganz: {
      worum:
        'Beim Globus gibt es Eiche 80 × 60 und 80 × 40, aber keine Platte mit 50 cm. Also bleiben die Platten ganz, und erst die Scheibe wird geteilt. Aus den Streifen, die dabei abfallen, klebt ihr weitere Bretter.',
      aufbau: [
        'Groß 50 × 30: 17 Platten 80 × 60. Mittel 40 × 25: 14 Platten 80 × 40. Klein 30 × 20: 11 Platten 80 × 60.',
        'Beim ersten Kauf Breite und Dicke der Platten nachmessen.',
        'An die Schiebelade der Kreissäge einen festen Klotz als Anschlag schrauben: 49,5 cm für Groß, 29,7 cm für Klein.',
        'Zum Kleben eine ebene Platte mit Backpapier, drei Zwingen und eine gerade Leiste bereitlegen.',
      ],
      benutzen: [
        'Der große Block hat 17 Lagen, so lange wartet der Leim nicht: erst 9 Platten verleimen und eine Stunde ruhen lassen, dann 8 darauf.',
        'Vom Block Scheiben sägen wie immer, den Rest auf einen Klotz schrauben.',
        'Groß: jede Scheibe bei 49,5 cm durchsägen, dann ist der Streifen genau 10 cm breit. Klein: jede Scheibe halbieren. Mittel bleibt, wie es ist.',
        'Fünf Streifen noch roh nebeneinander verkleben, jeden zweiten umgedreht. Danach laufen alle Bretter gleich weiter.',
      ],
      achten: [
        'Die Fugen zwischen den Streifen müssen dicht sein, sonst zieht Wasser hinein. Erst ein Probebrett kleben.',
        'Der große Block wiegt rund 100 Kilo: nicht heben, sondern kippen und auf Rohren schieben, oder ein Werkstattkran.',
        'Auf 80 × 60 cm drücken zehn Zwingen nur schwach. Mehr Zwingen und Kanthölzer längs unter die Balken, oder der Pressrahmen.',
        'Holz, Leim und Werkstatt sollten 15 bis 20 Grad haben.',
      ],
    },
    schraeg: {
      worum:
        'Eine Lade führt das Brett am schrägen Sägeblatt vorbei. Das Blatt stellt ihr nur einmal auf 45 Grad, dann laufen alle {n} Bretter hintereinander, jedes viermal gedreht.',
      aufbau: [
        'Eine Grundplatte zuschneiden, etwas größer als das größte Brett.',
        'Unten eine Leiste anschrauben, die ohne Spiel in der Nut des Sägetischs läuft.',
        'Oben einen Anschlag und zwei Griffe anschrauben, die Griffe weit weg vom Blatt.',
        'Einmal leer durchsägen: Die Kante der Platte zeigt jetzt genau, wo das Blatt schneidet.',
      ],
      benutzen: [
        'Das Blatt schräg stellen und mit dem Winkel nachmessen.',
        'An einem Reststück die Höhe der Fase einstellen.',
        'Brett an den Anschlag, Hände an die Griffe, langsam und ohne Halt durchschieben.',
        'Eine Vierteldrehung, die nächste Seite.',
      ],
      achten: [
        'Rückschlag: nie in der Flucht des Blattes stehen, der Spaltkeil bleibt dran.',
        'Die kleinen Abschnitte liegen unter dem schrägen Blatt und können fliegen. Erst ausschalten, warten, dann wegnehmen.',
        'Mit den Händen mindestens 12 cm Abstand zum Blatt. Keine Handschuhe an der laufenden Säge.',
      ],
      bauen: {
        was: 'Eine Lade für alle Brettgrößen',
        std: 2,
        teile: [
          ['Multiplex 12 mm, 60 × 50 cm', 14],
          ['Hartholzleiste für die Nut, 60 cm', 2],
          ['Zwei Griffe', 6],
          ['Schrauben und Wachs', 3],
        ],
      },
    },
    grob: {
      worum:
        'Der Trommelschleifer hat zwei Walzen, und mit zwei gleichen Bändern bleibt der hinteren wenig zu tun. Vorn ein 40er, hinten das 80er: Die erste nimmt ab, die zweite glättet. So reichen etwa halb so viele Durchgänge (geschätzt).',
      aufbau: [
        'Schleifband als Rolle kaufen, Korn 40, so breit wie das alte.',
        'Das alte Band als Muster auflegen und die schrägen Enden übertragen.',
        'Von der Rückseite mit dem Messer schneiden.',
        'Stramm aufwickeln, Kante an Kante, beide Enden festklemmen.',
      ],
      benutzen: [
        'Zuerst mit einem Reststück ausprobieren, wie viel Zustellung geht.',
        'Alle Rohlinge hintereinander planen.',
        'Zum Schluss zwei Durchgänge ohne Zustellung, sie nehmen die tiefen Riefen.',
        'Dann die Bänder für den 120er Gang wechseln.',
      ],
      achten: [
        'Riefen vom 40er sitzen tief. Sie müssen weg sein, ehe das nächste Korn kommt.',
        'Bänder nicht übereinander wickeln: An der dicken Stelle reißen sie.',
        'Wird der Motor hörbar langsamer, war es zu viel auf einmal.',
        STAUB,
      ],
    },
    rahmen: {
      worum:
        'Ein Rahmen fällt über das Brett und sitzt von selbst: kein Ausrichten, keine Zwingen. An seinem Innenrand läuft die Kantenfräse entlang. Für jede Brettgröße braucht ihr einen.',
      aufbau: [
        'Eine Platte zuschneiden, rundum 10 cm größer als das Brett.',
        'Innen ein Fenster aussägen: so groß wie die Mitte der Rille, rundum dazu der halbe Kopierring.',
        'Unten vier Leisten anschrauben, einen Millimeter weiter auseinander, als das Brett groß ist.',
        'Die Ecken zwischen den Leisten offen lassen, dort fallen die Späne heraus.',
        'An einem Reststück fräsen und rundum nachmessen.',
      ],
      benutzen: [
        'Ecken aussaugen, Rahmen auflegen, bis er satt sitzt.',
        'Die Fräse erst laufen lassen, dann eintauchen.',
        'Innen im Uhrzeigersinn herum, in zwei Gängen, den zweiten nur noch dünn.',
        'Ausschalten, warten, bis der Fräser steht, dann abheben.',
      ],
      achten: [
        'In den Ecken nicht stehen bleiben: Dort brennt das Holz.',
        'Ein stumpfer Fräser macht dunkle Stellen, die man kaum herausschleift.',
        'Kabel hinter sich führen, Brille und Gehörschutz auf, Stecker ziehen beim Fräserwechsel.',
      ],
      bauen: {
        was: 'Ein Rahmen für eine Brettgröße',
        std: 2,
        teile: [
          ['Multiplex 12 mm, 70 × 55 cm', 17],
          ['Vier Leisten, 2 × 2 cm', 3],
          ['Kopierring für die Kantenfräse', 12],
          ['Schrauben', 2],
        ],
      },
    },
    zugabe: {
      worum:
        'Was krumm aus der Säge kommt, müsst ihr abschleifen. Mit scharfem Band und guter Führung reichen 2 mm mehr als das fertige Brett statt 3. Das ist ein Drittel weniger Planschleifen.',
      aufbau: [
        'Ein scharfes Band auflegen und nach der Anleitung der Säge spannen.',
        'Die Bandführung so dicht an den Block stellen, wie es geht.',
        'Nachmessen: Das Band steht überall gleich hoch über beiden Schienen.',
        'Eine Probescheibe sägen und an allen vier Ecken messen. Mehr als ein halber Millimeter Unterschied ist zu viel.',
      ],
      benutzen: [
        'Langsam und gleichmäßig schieben, nicht mitten im Schnitt anhalten.',
        'Bei stehender Säge Harz und Leim vom Band wischen.',
        'Jede fünfte Scheibe nachmessen.',
        'Wird der Schnitt wellig: Band wechseln, nicht fester schieben.',
      ],
      achten: [
        'Bandwechsel nur mit gezogenem Stecker und mit Handschuhen, das Band springt auf.',
        'Am laufenden Band keine Handschuhe.',
      ],
    },
    block: {
      worum:
        'Zwei Seiten des Blocks sind nach dem Pressen schon glatt, an den anderen stehen Platten und Leim über. Der Elektrohobel zieht sie eben, ehe der Block in die Säge geht. Danach hat jedes Brett fertige Seiten, und das Besäumen fällt weg.',
      aufbau: [
        'Den Block auf den Leimtisch spannen, eine unebene Seite nach oben.',
        'Leimperlen mit einem alten Stecheisen abstoßen: Sie machen die Messer stumpf.',
        'Den Hobel auf einen halben Millimeter stellen.',
        'Langes Lineal und Winkel danebenlegen.',
      ],
      benutzen: [
        'Längs hobeln, 80 cm am Stück, Bahn neben Bahn.',
        'Nach jeder Lage Lineal und Winkel anlegen.',
        'Zum Schluss ein Gang mit einem Zehntelmillimeter.',
        'Runde Ecken gleich am ganzen Block fräsen, viermal 80 cm.',
      ],
      achten: [
        'Nur längs zur Faser. Auf dem Hirnholz reißt der Hobel aus.',
        'Ein schiefer Block macht alle Bretter schief: den Winkel wirklich messen.',
        'Den Hobel erst ablegen, wenn die Welle steht.',
      ],
    },
    // ---- V47: the four ideas beyond them ----
    rundum: {
      worum:
        'Was sonst an jedem Brett einzeln geschliffen wird, macht ihr am ganzen Block: vier lange Seiten, vier lange Ecken, immer mit der Faser. Danach fallen {n} Bretter mit fertigen Seiten aus der Säge.',
      aufbau: [
        'Den gehobelten Block auf dem Leimtisch lassen, die nächste Seite nach oben.',
        'Exzenterschleifer mit 80er, 120er und 150er Scheiben und die Absaugung bereitlegen.',
        'In die Kantenfräse einen Abrundfräser mit Anlaufring, Radius wie am fertigen Brett.',
      ],
      benutzen: [
        'Jede Seite längs in Bahnen: erst 80, dann 120, dann 150.',
        'Den Block wenden, bis alle vier Seiten glatt sind.',
        'Zuletzt die vier langen Ecken fräsen, je 80 cm in einem Zug.',
      ],
      achten: [
        'Erst schleifen, dann runden: Sonst rollt der Teller über die Ecke.',
        'An den Enden nicht abheben, sonst werden die äußeren Bretter ballig.',
        'Nach dem Wässern stehen auch hier Fasern auf. Die Seiten bekommen beim Feinschliff noch einen kurzen Gang.',
        STAUB,
      ],
    },
    vnut: {
      worum:
        'Eine V-förmige Nut läuft rund um den Block, genau dort, wo die Säge schneidet. Das Band teilt sie in der Mitte, und jedes Brett hat oben und unten schon seine gebrochene Kante.',
      aufbau: [
        'Einen V-Nutfräser mit 90 Grad in die Kantenfräse spannen.',
        'Eine Leiste auf das Maß Rohling plus Sägeschnitt bringen: Sie rückt die Führung von Nut zu Nut weiter.',
        'Die erste Linie rundum anreißen, mit dem Winkel über alle vier Seiten.',
        'An einem Reststück eine Nut fräsen, sägen und nachsehen, ob beide Hälften gleich breit sind.',
      ],
      benutzen: [
        'Nut für Nut rundum, der Block dreht sich dreimal.',
        'So tief, dass von der Fase nach dem Planen noch genug bleibt.',
        'Beim Sägen das Band auf die Mitte der ersten Nut stellen und danach jedes Mal um dasselbe Maß tiefer.',
      ],
      achten: [
        'Läuft das Band aus der Mitte, ist eine Kante zu fein und die andere zu grob: Teilung prüfen, ehe der nächste Schnitt kommt.',
        'Von außen in den Block hinein fräsen, an den Ecken langsam: So bricht nichts aus.',
        STAUB,
      ],
      bauen: {
        was: 'Führung aus Multiplex mit Anschlagleiste',
        std: 1.5,
        teile: [
          ['Multiplex 12 mm, 40 × 90 cm', 14],
          ['Hartholzleiste auf Maß', 6],
          ['Schrauben, zwei kleine Zwingen', 12],
        ],
        schritte: [
          'Eine Platte so breit wie die Grundplatte der Fräse sägen, quer dazu eine Anschlagleiste im rechten Winkel anschrauben.',
          'Eine zweite Leiste auf das Maß Rohling plus Sägeschnitt hobeln und unter die Platte setzen: Sie greift in die Nut davor.',
          'Drei Nuten auf einem Reststück fräsen und den Abstand mit dem Messschieber nachmessen.',
        ],
      },
    },
    feld: {
      worum:
        'Sechs Bretter liegen dicht an dicht in einem Rahmen aus Leisten, darunter eine Antirutschmatte. Der Schleifer läuft über alle hinweg wie über eine Tischplatte. So kippt er an keiner Kante, und ihr spannt nichts mehr einzeln.',
      aufbau: [
        'Den Rahmen auf die Werkbank legen, die Matte hinein.',
        'Sechs Bretter aus demselben Block nehmen: Sie sind gleich dick.',
        'Zwei Keile an die offene Seite schieben, bis nichts mehr wackelt.',
      ],
      benutzen: [
        'Mit 150 längs und quer über alle sechs, dann den Staub absaugen.',
        'Mit 240 dasselbe, danach alle wenden.',
        'Rille und Kanten zum Schluss von Hand, jedes Brett einmal rundum.',
      ],
      achten: [
        'Spürt ihr eine Stufe zwischen zwei Brettern, das höhere herausnehmen und zum Schluss für sich schleifen.',
        'Die Scheibe nach jedem Feld ansehen: Eine glatte Scheibe poliert nur noch.',
        STAUB,
      ],
      bauen: {
        was: 'Rahmen mit zwei Keilen und Matte',
        std: 1,
        teile: [
          ['Leisten 20 × 25 mm, 4 m', 9],
          ['Antirutschmatte', 7],
          ['Schrauben, Keile aus Resten', 3],
        ],
        schritte: [
          'Zwei Leisten im Winkel auf eine Platte schrauben, etwas niedriger als die fertigen Bretter.',
          'Gegenüber zwei lose Leisten und je einen Keil vorsehen.',
          'Die Matte auf das Maß des Rahmens schneiden.',
        ],
      },
    },
    // V50: Falko's own thought (26.12.2026, 20:55)
    glatt: {
      worum:
        'Eure Idee: Nach dem Planen läuft jedes Brett noch einmal durch die Trommel, vorn mit 120, hinten mit 150. Von Hand bleiben nur Kanten und Rille, und nach dem Wässern reicht ein Gang mit 240.',
      aufbau: [
        'Ein 120er Band auf die vordere, ein 150er auf die hintere Walze ziehen.',
        'Vor und hinter die Maschine einen Tisch stellen, so hoch wie ihr Einzug.',
        'Mit einem Reststück die Höhe suchen: Die Walze berührt es gerade eben.',
      ],
      benutzen: [
        'Rille und Kanten sind schon gefräst. Alle Bretter hintereinander, je Seite drei ganz dünne Durchgänge.',
        'Kanten, Schräge und Rille von Hand mit 150 glätten.',
        'Wässern und anderthalb Stunden trocknen lassen.',
        'Einmal mit 240 über alles, die Rille nicht vergessen.',
      ],
      achten: [
        'Feines Korn brennt im Hirnholz schnell. Riecht es verbrannt: weniger zustellen, Band sauber machen.',
        'Gerade Linien der Trommel sieht man oft erst nach dem Öl. Vorher mit der Lampe flach darüber leuchten.',
        'Erst ein Brett bis nach dem Öl fertig machen, dann den ganzen Block.',
        STAUB,
      ],
    },
    band: {
      worum:
        'Ein frisches Band läuft gerade und lässt feine Spuren. Dann reicht es, die Rohlinge anderthalb Millimeter dicker zu sägen als das fertige Brett, und die Trommel hat ein Viertel weniger zu tun.',
      aufbau: [
        'Zwei Bänder mehr auf Vorrat legen, passend zur Säge.',
        'Einen Schärfdienst suchen und fragen, wie oft er ein Band nacharbeitet.',
        'Nach dem Wechsel Spannung und Führung neu einstellen.',
      ],
      benutzen: [
        'Vor jedem Block das Band wechseln, das alte gleich zum Schärfen legen.',
        'Den ersten Rohling an allen vier Ecken messen: Weicht er um mehr als einen halben Millimeter ab, langsamer schieben.',
        'Nach dem letzten Schnitt Harz und Leim vom Band wischen, ehe es zum Schärfen geht.',
      ],
      achten: [
        'Bänder springen beim Abnehmen auf: Handschuhe und Schutzbrille, und Abstand zum anderen.',
        'Wird ein Rohling bauchig, die nächsten wieder zwei Millimeter dicker sägen.',
      ],
    },
    spitzen: {
      worum:
        'Leisten, aus denen unten Schrauben herausschauen, in einem Gestell übereinander: Die Bretter liegen nur auf den Spitzen. So wässert und ölt ihr beide Seiten in einem Gang, und ein ganzer Block trocknet auf einem Quadratmeter.',
      aufbau: [
        'Latten auf 1 m sägen und alle 12 cm eine Schraube durchdrehen, bis die Spitze 8 mm herausschaut.',
        'Zwei Seitenteile mit Auflagen im Abstand von 12 cm bauen und verbinden.',
        'Rollen darunter, zwei davon mit Bremse.',
        'Je Fach zwei Latten einlegen, Spitzen nach oben, so weit auseinander wie das halbe Brett.',
      ],
      benutzen: [
        'Wässern: beide Seiten gleich nass sprühen, auflegen, ein bis zwei Stunden trocknen.',
        'Ölen: Oberseite und Kanten rollen, auf die Spitzen wenden, die andere Seite rollen.',
        'Nach 20 bis 30 Minuten den Überstand abnehmen, oben und unten.',
        'Von unten nach oben einräumen, dann tropft nichts auf fertige Bretter.',
        'Zwei Tage liegen lassen.',
      ],
      achten: [
        LAPPEN,
        'Ist nur eine Seite nass, wird das Brett krumm.',
        'Leere Latten herausnehmen: Die Spitzen sind scharf.',
      ],
      bauen: {
        was: 'Ein Gestell für 24 Bretter',
        std: 4,
        teile: [
          ['16 Latten, je 1 m', 16],
          ['130 Schrauben, 4 × 45 mm', 8],
          ['Kantholz 6 × 6 cm, 10 m', 28],
          ['Vier Rollen, zwei mit Bremse', 20],
          ['Sprühflasche und Ölroller', 12],
        ],
      },
    },
    packen: {
      worum:
        'Ein Tisch, an dem nur geprüft und gepackt wird, alles liegt im Griff. Eine Ecke mit den Brettmaßen zeigt sofort, ob es passt. Flaches Licht von der Seite zeigt jeden Kringel.',
      aufbau: [
        'Einen Tisch von 160 × 80 cm aufstellen, 90 cm hoch.',
        'Zwei Leisten als Ecke aufschrauben und die drei Brettgrößen anzeichnen.',
        'Eine Lichtleiste an die Seite, eine Handbreit über dem Tisch.',
        'Darunter ein Fach für jede Kartongröße, daneben die Papierrolle.',
        'Lineal, Messschieber, Klebeband und Pflegezettel an feste Plätze.',
      ],
      benutzen: [
        'Alle Bretter eines Blocks hintereinander prüfen.',
        'In die Ecke legen: Maß und Winkel stimmen oder nicht.',
        'Ins flache Licht kippen und mit der Hand darüberfahren.',
        'Gutes einschlagen und in den Karton. Was zweifelhaft ist, geht zurück an die Bank.',
      ],
      achten: [
        'Erst packen, wenn das Öl trocken ist, sonst klebt das Papier fest.',
        'Weit weg vom Schleifen aufstellen: Staub auf dem Öl bleibt für immer.',
        'Die Ecke selbst ab und zu nachmessen.',
      ],
      bauen: {
        was: 'Tisch mit Prüfecke und Licht',
        std: 5,
        teile: [
          ['Tischplatte 160 × 80 cm, 27 mm', 48],
          ['Kantholz für das Gestell, 9 m', 30],
          ['Lichtleiste, 1 m, mit Netzteil', 22],
          ['Leisten und Winkel', 10],
          ['Papierhalter, Haken, Schrauben', 14],
        ],
      },
    },
    presse: {
      worum:
        'Kleine Balken biegen sich unter den Zwingen: Am Rand drückt es, in der Mitte bleibt die äußere Fuge fast ohne Druck. Der Rahmen verteilt die Kraft auf die ganze Fläche. Zeit spart er kaum, aber die Fugen halten.',
      aufbau: [
        'Je drei Lagen Multiplex zu zwei Druckplatten verleimen.',
        'Beide mit Paketband abkleben, sonst leimen sie mit fest.',
        'Zehn Balken zusägen und an beiden Enden schlitzen, 18 mm breit.',
        'Hinten und an der Stirnseite einen Anschlag anschrauben.',
        'Gewinde fetten und alles einmal trocken zusammensetzen, mit der Uhr daneben.',
      ],
      benutzen: [
        'Zu zweit leimen, einer rollt, einer legt: Der Leim bleibt höchstens zehn Minuten offen.',
        'Druckplatte, Längshölzer und Balken auflegen, Stangen von der Seite in die Schlitze.',
        'Vorn zwei Leisten mit Keilen dagegen, dann verrutscht nichts.',
        'Von der Mitte nach außen anziehen, in drei Runden, zuletzt mit {nm} Newtonmetern.',
        'Nach fünf Minuten nachziehen, dann vier Stunden Ruhe.',
      ],
      achten: [
        'Tritt nirgends Leim aus, war es zu wenig oder er war schon zu trocken.',
        'Nasser Leim und blankes Eisen machen Eiche schwarz: Stangen vom Holz weghalten, Leim gleich abwischen.',
        'Unter 10 Grad bindet der Leim schlecht ab. Im Winter Holz und Leim vorher ins Warme holen.',
      ],
      bauen: {
        was: 'Ein Rahmen für alle drei Brettgrößen',
        std: 8,
        teile: FPRESSE.TEILE.map(t => [`${t.n} ${t.was}, ${t.mass}`, t.eur]),
      },
    },
    // ---------------------------------------------------------------- new things ----------------------------------------------------------------
    staub: {
      worum:
        'Beim Schleifen von Stirnholz entsteht viel feiner Staub, und Staub von Eiche und Buche kann Krebs auslösen. Eine Absaugung mit Feinfilter holt ihn weg, ehe ihr ihn einatmet, und Bänder und Scheiben halten länger. Habt ihr schon eine, klickt auf „Haben wir jetzt“.',
      aufbau: [
        'Eine Absaugung mit Filterpatrone nehmen: Ein Stoffsack lässt gerade den feinen Staub durch.',
        'Am Trommelschleifer beide Stutzen mit einem Y-Stück anschließen, der Schlauch kurz und glatt.',
        'An die Handgeräte einen Sauger der Staubklasse M, mit einem Schlauch, der sich nicht auflädt.',
        'Davor einen Vorabscheider: Die Späne bleiben im Eimer, der Filter bleibt frei.',
      ],
      benutzen: [
        'Erst die Absaugung einschalten, ein paar Sekunden später die Maschine. Das schont auch den Stromerzeuger.',
        'Nach dem Ausschalten eine halbe Minute nachlaufen lassen.',
        'Lässt der Zug nach, den Filter abrütteln.',
        'Den Boden saugen, nicht fegen und nicht mit Druckluft abblasen.',
      ],
      achten: [
        'Beim Leeren und bei langem Schleifen trotzdem eine Maske FFP2.',
        'Funken und Holzstaub brennen: nie Metall und Holz mit demselben Sauger.',
        'Keine Öllappen in den Sack.',
      ],
      bauen: {
        was: 'Ein Vorabscheider für den Sauger',
        teil: true,
        std: 1,
        teile: [
          ['Zyklonaufsatz aus Kunststoff', 28],
          ['Eimer mit dichtem Deckel, 30 Liter', 9],
          ['Dichtband, Schrauben, Schlauchstück', 8],
        ],
      },
    },
    hub: {
      worum:
        'Ein fahrbarer Tisch mit Fußpumpe trägt den Block vom Leimtisch zur Säge. Niemand hebt mehr {kg} Kilo. Einer allein legt ein und spannt um, und auch der Rest auf dem Klotz wird noch zu Brettern.',
      aufbau: [
        'Vorher messen: Er muss so hoch kommen wie der Leimtisch und so tief wie die Schienen. Einfache heben bis rund 80 cm, mit doppelter Schere bis 130 cm. 150 kg Tragkraft reichen.',
        'Eine Holzplatte aufschrauben, vorn mit einer Leiste, damit nichts abrutscht.',
        'Zwei runde Hölzer dazulegen, auf ihnen rollt der Block.',
        'Den Weg zur Säge mit Platten oder Bohlen eben machen: Kleine Rollen bleiben im Gras stecken.',
      ],
      benutzen: [
        'An den Leimtisch fahren, Bremse zu, auf gleiche Höhe pumpen.',
        'Den Block auf die Rundhölzer schieben, nicht heben.',
        'Ablassen und langsam fahren, die Last so tief wie möglich.',
        'Vor den Schienen die Bremse zu, hinüberschieben, dann über die Strebe aufkippen.',
      ],
      achten: [
        'Bremse zu, ehe der Block rutscht.',
        'Nie unter die gehobene Platte greifen: Die Schere quetscht.',
        'Nur auf festem, ebenem Boden. Auf der Wiese kippt er.',
        'Gebraucht kaufen lohnt sich: Pumpt er hoch und hält eine Stunde, ist er dicht.',
      ],
    },
    walze: {
      worum:
        'Eine Walze mit Behälter. Der Leim läuft gleichmäßig auf die Platte, in einem Zug statt mit Rolle und Eimer. Das spart rund zehn Minuten je Block, und der Leim ist schneller unter Druck.',
      aufbau: [
        'Ein Gerät mit rund 18 cm Breite nehmen, die Walze aus Gummi, alles andere ohne blankes Eisen.',
        'Auf Pappe einstellen, bis der Leim die Fläche weiß deckt und nichts läuft. Das sind rund 150 g je m².',
        'Einen Eimer Wasser und eine Bürste neben den Leimtisch stellen.',
      ],
      benutzen: [
        'Den Behälter halb füllen.',
        'In geraden Bahnen über die Platte, bis an den Rand.',
        'Je Fuge nur eine Seite einstreichen und gleich auflegen.',
        'Nach dem Block die Walze herausnehmen und auswaschen.',
      ],
      achten: [
        'Eine angetrocknete Walze macht Streifen. In den Pausen feucht halten.',
        'Lohnt sich erst mit dem Pressrahmen: Bis zehn Zwingen sitzen, ist der Leim schon alt.',
        'Holz mit mehr als 12 Prozent Feuchte erst trocknen lassen.',
      ],
    },
    // V50 (Falko, 26.12.2026, 21:03: „… achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte“): what the scene shows grip by grip, in words
    fraesplatz: {
      worum:
        'Das Brett liegt fest in einer Ecke, bis Rille und Kanten gefräst sind, und wird einmal gewendet. Ein Rahmen führt die zweite Fräse in der Rille, eure Kantenfräse läuft mit ihrem Kugellager am Holz entlang. Eine Brücke zum Planen könnt ihr später dazubauen.',
      aufbau: [
        'Einen schweren Tisch bauen, 1,60 × 0,70 m und 84 cm hoch. Er darf sich beim Fräsen nicht rühren.',
        'Hinten und links je einen Anschlag im rechten Winkel aufschrauben, nur 2 cm hoch, damit jeder Fräser darüber weggeht.',
        'Für jede Brettgröße zwei Löcher für die Spannhebel bohren und kennzeichnen. Unter dünnere Bretter kommt eine Unterlage: So liegt jede Oberseite gleich hoch, und keine Fräse wird verstellt.',
        'Für jede Größe einen Rahmen sägen, der mit vier Leisten über das Brett fällt. Die zweite Fräse bekommt eine breite Platte aus Acryl, damit sie nie kippt.',
        'Schlauch und Kabel von oben über einen Galgen führen. Vor euren Sauger kommt ein Fass für die Späne.',
        'An einem Reststück die Tiefen einstellen und danach nicht mehr anfassen.',
      ],
      benutzen: [
        'Tisch abfegen, das geplante Brett in die Ecke drücken. Kippelt es, kommt ein dünner Keil darunter, erst dann wird gespannt.',
        'Rahmen auflegen, die Fräse laufen lassen, dann eintauchen. Zwei Runden im Uhrzeigersinn, die zweite auf volle Tiefe.',
        'Ausschalten, warten, bis der Fräser steht, dann den Rahmen abnehmen.',
        'Mit der Kantenfräse außen herum, gegen den Uhrzeigersinn.',
        'Spannhebel auf, abfegen, wenden und wieder in dieselbe Ecke. Ein Span darunter, und das Brett liegt schief. Jetzt die untere Kante.',
        'Für die Schweizer Kante geht es an die Tischkreissäge, oder mit einer dritten Fräse auf einen Klotz mit Gummimatte.',
      ],
      achten: [
        'An den Ecken steht eine Fräse nur zu einem Viertel auf dem Brett: immer innen drücken.',
        'In den Ecken der Rille nicht stehen bleiben, dort brennt das Holz.',
        'Beide Hände an die Griffe. Vor jedem Fräserwechsel den Stecker ziehen, Brille und Gehörschutz auf.',
        'Zum Fräsen von Hand gehört ein Sauger der Staubklasse M. ' + STAUB,
      ],
      // (what one buys and what one makes for the bare place, each at the middle of its price)
      bauen: {
        was: 'Tisch, Ecke, Rahmen für drei Größen, dazu die zweite Fräse',
        std: 10,
        teile: FHANDF.TEILE.filter(t => t.fuer === 'platz').map(t => [t.was, round((t.eur[0] + t.eur[1]) / 2)]),
      },
    },
    bruecke: {
      worum:
        'Zwei Winkel liegen quer über dem Brett und fahren auf Schienen, dazwischen gleitet eine große Fräse. So wird das Brett plan, ohne den Tisch zu verlassen. Probiert vorher ein 40er Band auf der vorderen Walze: Reicht das, braucht ihr keine Brücke.',
      aufbau: [
        'Zwei Schienen genau parallel zum Tisch aufschrauben, eine davor, eine dahinter.',
        'Die Brücke so hoch setzen, dass sie 3 mm über dem dicksten Rohling läuft.',
        'Eure große Oberfräse nehmen. Für einen Planfräser mit 50 mm braucht sie rund 2.000 Watt und eine 12-mm-Spannzange: Das steht auf dem Typenschild. Auf dem Schaft des Fräsers muss „MAN“ stehen, nur dann ist er für die Hand zugelassen.',
        'Den Tiefenanschlag auf zwei Stufen stellen: eine für die Oberseite, eine für die fertige Dicke.',
        'Ein Reststück planen, wenden, noch einmal planen und an allen vier Ecken messen.',
      ],
      benutzen: [
        'Zuerst rundum die Kante brechen, sonst reißt der Planfräser am Rand Holz aus.',
        'Die erste Bahn 5 mm über den Rand hinaus, dann Bahn neben Bahn, jede 4 cm weiter. Nie mehr als 1,5 mm tief.',
        'Die Brücke nach rechts schieben, dort wartet sie. Jetzt kommen Rille und obere Kante.',
        'Abfegen, wenden, wieder erst die Kante brechen, dann auf Dicke planen.',
      ],
      achten: [
        'Die Fräse auf rund 12.000 Umdrehungen herunterregeln, ein so großer Fräser ist außen sonst zu schnell.',
        'Stumpfe Schneiden verbrennen das Hirnholz: vor jedem Block ansehen, Schrauben nachziehen.',
        'Erst loslassen, wenn der Fräser steht. Beide Hände bleiben an den Griffen.',
        'Große Fräse und Sauger an zwei Steckdosen des Stromerzeugers anschließen.',
        'Ein Brett macht mehrere Liter Späne: das Fass vor dem Sauger rechtzeitig leeren.',
      ],
    },
    fraese: {
      worum:
        'Sie besäumt, plant beide Seiten, fräst Rille und Kanten und wechselt ihre Werkzeuge selbst, in rund {fraese} Minuten je Brett. Ihr legt ein, tippt die Maße, wendet einmal und schleift danach.',
      aufbau: [
        'Einen trockenen Platz unter festem Dach anzeichnen: 1,1 × 1,1 m, davor fast 1 m zum Stehen.',
        'Das Gestell in die Waage drehen, Kompressor und Sauger unten hinein.',
        'Die Fräse zu zweit aufsetzen, an den Seitenprofilen anfassen, nie am Portal.',
        'Wechsler, Luft, Absaugung und Rechner anschließen.',
        'Erste Fahrt ohne Fräser, dabei den Not-Halt ausprobieren.',
        'Den Anschlag setzen und eine Opferplatte planen.',
      ],
      benutzen: [
        'Den Rohling in die Ecke legen und spannen.',
        'Länge, Breite und Dicke eintippen, dann starten.',
        'Dabeibleiben und den Fräsern zuhören.',
        'Nach der Oberseite absaugen, wenden, wieder in dieselbe Ecke.',
        'Herausnehmen und einmal mit dem Schleifer darüber.',
      ],
      achten: [
        'Nie ohne Aufsicht: Ein stumpfer Fräser kann Späne in Brand setzen.',
        'Hände weg vom Tisch, solange sie läuft. Der Not-Halt ist in Reichweite, Brille und Gehörschutz auf.',
        'Feuchte Luft schadet Schienen und Elektronik: abdecken, im Winter trocken halten.',
      ],
    },
    sonne: {
      worum:
        'Eine Powerstation mit Solarmodulen ersetzt den Stromerzeuger. Sie läuft leise und ohne Abgase, und je Brett fällt das Benzin weg. Unter „Strom“ steht, welche Maschine wie lange läuft.',
      aufbau: [
        'Die Module nach Süden stellen, ungefähr 35 Grad steil, ohne Schatten von Bäumen.',
        'Die Gestelle gegen Sturm im Boden verankern.',
        'Die Station trocken und frostfrei aufstellen, das Kabel zu den Modulen kurz halten.',
        'Für die großen Motoren einen Sanftanlauf dazwischenstecken.',
      ],
      benutzen: [
        'Immer nur eine Maschine zugleich.',
        'Unter der Woche laden, am Wochenende arbeiten.',
        'Ist der Akku leer, hilft der Stromerzeuger beim Nachladen.',
      ],
      achten: [
        'Unter null Grad nicht laden, das schadet dem Akku.',
        'Motoren ziehen beim Anlaufen ein Vielfaches: vor dem Kauf die Spitzenleistung prüfen.',
        'Eine feste Anlage schließt nur ein Elektriker an.',
      ],
    },
    tauch: {
      worum:
        'Zwei Bretter hängen im Korb ins Öl, tropfen ab und werden abgewischt. Das spart Rollen und Pinseln, nimmt aber rund ein Viertel mehr Öl. Und selbst eine schmale Wanne will erst gefüllt sein: rund 20 Liter, also 240 €.',
      aufbau: [
        'Eine schmale Wanne aus Edelstahl auf ein Gestell setzen, rund 60 × 15 cm und 35 cm tief. Je breiter, desto mehr Öl steht herum und altert.',
        'Eine flache Wanne zum Abtropfen danebenstellen, leicht zur ersten geneigt.',
        'Einen Deckel bauen, der dicht schließt.',
        'Unter Dach, gut gelüftet, weit weg von Heizung und Flamme.',
      ],
      benutzen: [
        'Nur so viel Öl einfüllen, wie ihr in zwei Monaten verbraucht.',
        'Die Bretter langsam eintauchen, bis keine Blasen mehr kommen.',
        'Eine Viertelstunde abtropfen lassen.',
        'Rundum abwischen und auf Kante in den Trockenwagen stellen.',
      ],
      achten: [
        'Leinölfirnis zieht an der Luft eine Haut und wird zäh: Deckel immer zu.',
        LAPPEN,
        'Das Öl läuft auch auf den Boden: Pappe oder Blech unterlegen.',
      ],
      bauen: {
        was: 'Wanne mit Abtropfplatz',
        std: 6,
        teile: [
          ['Schmale Wanne aus Edelstahl', 90],
          ['Flache Wanne zum Abtropfen', 25],
          ['Korb oder Haken aus Edelstahl', 25],
          ['Kantholz für das Gestell', 30],
          ['Deckel mit Dichtung', 20],
        ],
      },
    },
    gross: {
      worum:
        'Eine Kiste für 24 statt 12 Bretter, mit einem Einschub zum Herausziehen. So passt ein ganzer Block in eine Nacht. Das Ammoniak aus dem Salmiakgeist färbt die Gerbsäure der Eiche dunkel.',
      aufbau: [
        'Den Kasten leimen und schrauben, alle Fugen innen abdichten.',
        'Einen Einschub mit Leisten bauen: Die Bretter stehen auf der Kante, zwei Finger breit Luft dazwischen.',
        'Den Deckel auf eine Gummidichtung setzen, mit Spannverschlüssen.',
        'Unten eine kleine Klappe für die Schale einsetzen.',
        'Beschläge aus Edelstahl nehmen: Ammoniak frisst Messing und Kupfer.',
      ],
      benutzen: [
        'Im Freien aufstellen, der Wind weht weg von Haus und Nachbarn.',
        'Fertig geschliffene Bretter hineinstellen, keins berührt das andere. Deckel zu.',
        'Maske, Brille und Handschuhe auf, dann die Schale durch die Klappe schieben.',
        'Über Nacht bis einen Tag stehen lassen. Bei Wärme geht es schneller.',
        'Öffnen, zurücktreten, auslüften, bis nichts mehr riecht. Erst dann ölen.',
      ],
      achten: [
        'Salmiakgeist verätzt Augen und Lunge: nur im Freien, mit Maske und Filter K, dichter Brille und Handschuhen aus Nitril oder Butyl.',
        'Nie mit Chlorreiniger oder Säure zusammenbringen.',
        'Splintholz bleibt hell. Schon beim Kauf der Platten darauf achten.',
        'Spritzer im Auge: 15 Minuten mit Wasser spülen, dann zum Arzt.',
      ],
      bauen: {
        was: 'Eine Kiste für 24 Bretter',
        std: 7,
        teile: [
          ['Siebdruckplatte 15 mm, 2,5 m²', 113],
          ['Leisten für Einschub und Rost', 16],
          ['Gummidichtung, 4 m', 8],
          ['Beschläge aus Edelstahl', 26],
          ['Schale, Leim, Schrauben', 14],
        ],
      },
    },
    schrank: {
      worum:
        'Ein dichter Schrank für 40 Bretter. Ein kleiner Lüfter verteilt das Gas, so geht es in rund zehn Stunden. Fertig zu kaufen gibt es ihn für kleine Werkstätten nicht, es ist also ein Versuch.',
      aufbau: [
        'Einen Schrank aus Siebdruckplatten bauen, alle Fugen abdichten.',
        'Den Motor des Lüfters außen anbringen, innen nur Flügel aus Kunststoff.',
        'Ein Abluftrohr mit Klappe ins Freie führen, hoch über die Köpfe.',
        'Leisten mit Kerben einsetzen, zwei Finger breit Luft zwischen den Brettern.',
      ],
      benutzen: [
        'Einen ganzen Block auf einmal einräumen.',
        'Tür zu, dann die Schale durch die Klappe schieben und den Lüfter klein stellen.',
        'Nach zehn Stunden die Abluft öffnen und eine Stunde warten.',
      ],
      achten: [
        'Salmiakgeist nur im Freien, mit Maske und Filter K, dichter Brille und Handschuhen.',
        'Kabel und Stecker haben Kupfer: Sie gehören nicht in den Schrank.',
        'Nie mit Chlorreiniger oder Säure zusammenbringen.',
      ],
      bauen: {
        was: 'Schrank für 40 Bretter',
        std: 16,
        teile: [
          ['Siebdruckplatte 15 mm, 5 m²', 225],
          ['Leisten mit Kerben', 40],
          ['Dichtung und Beschläge aus Edelstahl', 45],
          ['Lüfter mit Kunststoffflügel', 60],
          ['Rohr mit Klappe', 35],
        ],
      },
    },
    // ---------------------------------------------------------------- what others do, or what does not pay ----------------------------------------------------------------
    tisch: {
      worum:
        'Der Fräser schaut von unten durch die Platte, das Brett fährt darüber. Vier Stopps begrenzen die Saftrille, danach kommen die Kanten. Eure Kantenfräse mit 550 Watt ist dafür zu schwach, ein eigener Motor gehört dazu.',
      aufbau: [
        'Eine dicke Platte auf ein festes Gestell setzen, 90 cm hoch.',
        'Den Motor unter eine Einlegeplatte schrauben, sie liegt bündig.',
        'Einen Anschlag mit Absaugstutzen und vier Stopps anbringen.',
        'Den Schalter vorn, sofort mit dem Knie oder der Hand zu erreichen.',
      ],
      benutzen: [
        'Höhe an einem Reststück einstellen.',
        'Immer gegen die Drehung des Fräsers schieben.',
        'Für die Rille: am Stopp ansetzen, absenken, bis zum nächsten Stopp schieben.',
        'Kanten in zwei Gängen, das Hirnholz zuletzt mit wenig Abnahme.',
      ],
      achten: [
        'Mit der Drehung geschoben, reißt der Fräser das Brett aus der Hand.',
        'Die Rille entsteht unten: Man sieht nicht, was der Fräser macht.',
        'Kleine Bretter nur mit Schiebeholz.',
      ],
      bauen: {
        was: 'Tisch mit Anschlag und Motor',
        std: 8,
        teile: [
          ['Multiplex 27 mm, 80 × 60 cm', 42],
          ['Einlegeplatte mit Ringen', 35],
          ['Anschlag mit Absaugstutzen', 18],
          ['Kantholz für das Gestell', 22],
          ['Schalter mit Not-Aus', 20],
          ['Kräftiger Fräsmotor', 140],
        ],
      },
    },
    lohn: {
      worum:
        'Ein Tischler schickt eure Rohlinge durch seinen Breitbandschleifer. Der hat zehnmal so viel Kraft und schafft einen Block in etwa einer halben Stunde. Der Preis von rund 60 € je Block ist geschätzt.',
      aufbau: [
        'Vorher anrufen und fragen, ob er Stirnholz annimmt.',
        'Mehrere Blöcke sammeln, dann lohnt sich die Fahrt.',
        'Die fertige Dicke auf einen Zettel schreiben und oben auf den Stapel legen.',
      ],
      benutzen: [
        'Rohlinge auf der Kante transportieren, mit Decken dazwischen.',
        'Mit Korn 80 planen lassen, beide Seiten.',
        'Gleich vor Ort zwei Bretter nachmessen.',
      ],
      achten: [
        'Rohlinge vom Regen fernhalten: Nasses Stirnholz wird sofort krumm.',
        'Mit dem Messschieber prüfen, ehe ihr wieder fahrt.',
      ],
    },
    breitband: {
      worum:
        'Ein breites Band schleift jedes Brett in wenigen Durchgängen plan und fein. Er wiegt fast eine Tonne, braucht 400 Volt und viel Druckluft. Mit dem Stromerzeuger läuft er nicht.',
      aufbau: [
        'Betonboden, der die Last trägt, und ein festes Dach.',
        'Den Anschluss mit 400 Volt vom Elektriker legen lassen.',
        'Kompressor und große Absaugung anschließen.',
        'Das Band einhängen und den Lauf einstellen.',
      ],
      benutzen: [
        'Alle Bretter gleicher Dicke hintereinander.',
        'Erst grob auf Maß, dann das feine Band.',
        'Nach dem Wässern noch ein dünner Zug.',
        'Kanten und Rille von Hand.',
      ],
      achten: [
        'Gerade Riefen quer zum Muster sieht man erst nach dem Öl: mit dem Exzenter nacharbeiten.',
        'Nie zwei verschieden dicke Bretter zugleich.',
        STAUB,
      ],
    },
    format: {
      worum:
        'Eine große Kreissäge mit Schiebeschlitten schneidet genaue Winkel. Wenn der Block vor dem Sägen gehobelt wird, haben die Bretter schon fertige Seiten, und es bleibt kaum etwas zu besäumen.',
      aufbau: [
        'Einen ebenen Platz unter Dach suchen, rundum gut 2 m frei.',
        'Die Säge ausrichten, der Schlitten läuft parallel zum Blatt.',
        'Absaugung oben und unten anschließen.',
        'Meist braucht sie 400 Volt: vorher das Typenschild lesen.',
      ],
      benutzen: [
        'Das Brett auf den Schlitten legen, am Anschlag ausrichten und spannen.',
        'Eine Seite schneiden, wenden, die nächste.',
        'Ein Reststück hinter die letzte Ecke legen, dann bricht sie nicht aus.',
      ],
      achten: [
        'Rückschlag: Spaltkeil und Haube bleiben dran, niemand steht hinter dem Blatt.',
        'Keine Handschuhe an der laufenden Säge.',
        STAUB,
      ],
    },
    rahmenpresse: {
      worum:
        'Eine Presse aus Stahl mit Spindeln oder Handpumpe. Sie drückt gleichmäßig und ist schnell zu. Für einen Block im Monat ist sie viel Geld: Der selbst gebaute Rahmen drückt genauso gut.',
      aufbau: [
        'Prüfen, ob euer Block hineinpasst: Breite, Höhe und Länge.',
        'Auf festen Boden stellen und ausrichten.',
        'Dicke Kanthölzer oben und unten bereitlegen, sonst drückt sie Dellen ins Holz.',
      ],
      benutzen: [
        'Platten einlegen, nasse Seite nach oben, hinten und seitlich an den Anschlag.',
        'Von der Mitte nach außen zudrehen oder pumpen.',
        'Rundum muss Leim austreten.',
        'Nach vier Stunden öffnen und den Block auf den Wagen ziehen.',
      ],
      achten: [
        'Gebraucht: unter Druck stehen lassen. Fällt der Zeiger, sind die Dichtungen hin.',
        'Finger weg zwischen Balken und Holz.',
      ],
    },
    plattenwagen: {
      worum:
        'Platten stehen schräg darauf und rollen an den Leimtisch. Für einen Block sind es {platten} Platten. Die trägt man schneller, als man den Wagen belädt.',
      aufbau: [
        'Einen Boden mit vier großen Lenkrollen bauen, zwei davon mit Bremse.',
        'Zwei schräge Stützen anschrauben, die Platten lehnen sich an.',
        'Unten eine Leiste gegen das Wegrutschen.',
      ],
      benutzen: ['Beim Abladen gleich auf den Wagen stellen.', 'An den Leimtisch schieben, Bremse zu.', 'Krumme Platten dabei aussortieren.'], // prettier-ignore
      achten: [
        'Nicht tagelange stehen lassen: Schräg gelehnt werden Platten krumm. Flach lagern.',
        'Immer von beiden Seiten gleichmäßig beladen, sonst kippt er.',
      ],
      bauen: {
        was: 'Ein Wagen für einen Block',
        std: 4,
        teile: [
          ['Kantholz 6 × 6 cm, 7 m', 20],
          ['Siebdruckplatte, 120 × 40 cm', 22],
          ['Vier große Lenkrollen', 45],
          ['Schrauben und Winkel', 9],
        ],
      },
    },
    regal: {
      worum:
        'Ein fertiges Regal auf Rollen mit schmalen Leisten, 24 Bretter haben Platz. Es kann dasselbe wie das Gestell mit Spitzen, nur dass jedes Brett zum Ölen der zweiten Seite noch einmal in die Hand muss.',
      aufbau: [
        'Auf Rollen stellen, zwei mit Bremse.',
        'Einen staubfreien Platz unter Dach suchen, Luft von allen Seiten.',
        'Fächer so weit auseinander, dass eine Hand hineinpasst.',
      ],
      benutzen: [
        'Oberseite und Kanten rollen, hochkant stellen, die Unterseite rollen.',
        'Ins Fach schieben, von unten nach oben füllen.',
        'Nach 20 bis 30 Minuten halb herausziehen und den Überstand abnehmen.',
      ],
      achten: [LAPPEN, 'Voll beladen zu zweit schieben, es kippt leicht.'],
    },
    mass: {
      worum:
        'Ein Motor mit Anzeige statt der Kurbel: Vor jedem Schnitt senkt sich die Säge auf Knopfdruck um die nächste Scheibe. Fertig gibt es das für eure Säge nicht, es wäre ein Umbau.',
      aufbau: [
        'Motor und Getriebe an die Spindel der Höhenverstellung setzen.',
        'Einen Messstab mit Anzeige anbringen.',
        'Endschalter oben und unten einbauen, dann den Not-Halt.',
        'Zehn Scheiben sägen und die Dicke nachmessen.',
      ],
      benutzen: [
        'Dicke und Sägeschnitt eintippen.',
        'Schnitt, zurückschieben, Knopf drücken, nächster Schnitt.',
        'Nach jedem Bandwechsel neu einmessen.',
      ],
      achten: [
        'Nie verstellen, solange das Band im Holz ist.',
        'An der Säge nichts ändern, was ihre Schutzhauben betrifft.',
      ],
    },
    arm: {
      worum:
        'Ein Arm auf einer Säule mit einem Magazin für Rohlinge, dazu ein Halter für mehrere Greifer: einlegen, wenden, schleifen. Dünne Bretter fasst er nicht, und Schleifen mit dem Arm ist noch ein Versuch. Er passt erst zur Portalfräse.',
      aufbau: [
        'Die Säule im Beton verankern.',
        'Den Arm aufsetzen und den Halter für die Greifer in Reichweite stellen.',
        'Zaun oder Lichtvorhang um Arm und Fräse ziehen.',
        'Jeden Weg von Hand vormachen, dann ganz langsam abfahren.',
      ],
      benutzen: [
        'Das Magazin füllen, die Bretter eben und trocken.',
        'Starten und hinter die Linie treten.',
        'Die ersten drei Bretter beobachten und nachmessen.',
      ],
      achten: [
        'Niemand geht hinein, solange er läuft. Die Tür im Zaun hält alles an.',
        'Gebrauchte Arme nur mit Steuerung und Handbuch kaufen.',
      ],
    },
    laser: {
      worum:
        'Brennt Zeichen oder Namen ins Holz. Zeit spart er keine, die Gravur kommt dazu. Für ein einziges festes Zeichen reicht ein Brennstempel für 60 bis 180 €.',
      aufbau: [
        'Ein Gerät mit geschlossener Haube nehmen, Laserklasse 1.',
        'Fest und trocken aufstellen, das Abluftrohr kurz und ins Freie.',
        'Einen Anschlag einschrauben, dann liegt jedes Brett gleich.',
        'Löschdecke daneben, Rauchmelder darüber.',
      ],
      benutzen: [
        'Auf einem Reststück dieselbe Linie mit fünf Geschwindigkeiten brennen, die beste aufschreiben.',
        'Brett an den Anschlag, Haube zu, Abluft an, starten.',
        'Dabeibleiben, bis er fertig ist.',
        'Ruß mit einem feuchten Tuch abwischen.',
      ],
      achten: [
        'Nie mit offener Haube und nie ohne Aufsicht.',
        'Der Rauch reizt Augen und Lunge: Abluft immer nach draußen.',
        'Frisch geöltes Holz kann aufflammen, erst ganz trocknen lassen.',
        'Kein PVC: Beim Brennen entsteht ein giftiges Gas.',
      ],
    },
  };
  const ZAHL = { 2: 'zwei', 3: 'drei', 4: 'vier' };
  function selbst(id) {
    const b = K[id] && K[id].bauen;
    return b ? Object.assign({}, b, { eur: b.teile.reduce((n, t) => n + t[1], 0) }) : null;
  }
  function karte(id, J) {
    const k = K[id];
    if (!k) return null;
    const P = J.block,
      B = J.B,
      q = ZAHL[min(4, floor(640 / min(B.b, B.l)))],
      wert = {
        n: P.n,
        neben: q ? `${q} nebeneinander und Stoß an Stoß` : 'eins hinter dem anderen, Stoß an Stoß',
        r: (P.uebrig / 10).toLocaleString('de-DE', { maximumFractionDigits: 0 }),
        kg: round(P.kilo),
        nm: P.presse.nm,
        platten: P.platten,
        fraese: J.cnc ? round(J.cnc.min) : 23,
      },
      fuelle = t => t.replace(/\{(\w+)\}/g, (_, w) => (w in wert ? wert[w] : ''));
    return {
      worum: fuelle(k.worum),
      aufbau: k.aufbau.map(fuelle),
      benutzen: k.benutzen.map(fuelle),
      achten: k.achten.map(fuelle),
      bauen: selbst(id),
    };
  }
  return { IDS: Object.keys(K), karte, selbst };
})();
if (typeof window !== 'undefined') window.FANLEIT = FANLEIT;
