# Paket M · `planer/pruefer`: als neuer Mensch durch alles gehen

Eigene Dateien: `viz3/planer/naht_pruefer.py` (was im 3D-Garten zu ändern war), `viz3/test/planer_pruefer.py` (ein Test, eine Seite, etwa 35 s).
So wird geprüft: `garten.html?beispiel=hang` wie ein Besucher (ohne `?gg`, `navigator.webdriver` aus), Fenster 1280 × 631, Maus und Tastatur.
„Genießen“ fängt die Maus: Ein Testbrowser ohne Fenster schickt sich dann selbst über 100.000 Mausereignisse je Sekunde, auch auf einer leeren Seite, der Speicher
wächst um 70 MB je Sekunde und das Bild steht. Das ist kein Fehler des Planers. Vorher `Element.prototype.requestPointerLock = function () {}` setzen.

## Gefunden und behoben

| Was einem neuen Menschen passierte | Ursache | Jetzt |
|---|---|---|
| Beim Laden sah man 20 Sekunden lang ein verschwommenes Foto und die Leiste der alten Ansicht | Bild und Leiste des anderen Gartens | der Plan des eigenen Grundstücks (`laden.js`, `RISS`), ein Satz, ein Balken |
| Das Willkommen kam, während man schon arbeitete | kommt nach einer festen Zeit | nicht mehr, sobald die Maus einmal gedrückt war |
| Laternen, Blumenkästen und Kränze fanden keine Wand | nur die Häuser des anderen Gartens hatten Wände, und nur bis 26 m | hängen an jedem Haus des Pakets, aus jeder Höhe |
| „überschneidet sich mit Haus.“ und zugleich „Hier steht heute Haus.“ | Haus als Bau und als Ding von heute | „… mit dem Haus.“, einmal |
| „Laufwege“ blieb leer (Programmfehler) | fragte nach Tor und Türen des anderen Gartens | Tor, Türen, Wege und Wasser des Pakets |
| Plan und Vogelblick: ein kleiner Garten lag in der Ferne, ein großer passte nicht ins Bild | Maße des anderen Gartens (32 × 86 m) | der Garten füllt, was die Leisten freilassen, von 200 m² bis über einen Hektar |
| „Zu Fuß“ begann irgendwo, auch mitten in einem Haus | fester Punkt des anderen Gartens | etwa elf Meter vor dem eigenen Haus, Sonne im Rücken (`src/grund/pruefer/erster_blick.js`); vor einem Schloss weiter weg |
| Bei „Meine Gärten“ tat ein Klick auf den Namen nichts | nur das Bild war ein Knopf | der Name öffnet den Garten |
| Wer einen Link auf dem Handy öffnete, sah zuerst den Katalog | die alte Ansicht beginnt im Plan mit offener Liste | der ganze Garten von oben, der Katalog wartet hinter dem Pfeil |
| „Genießen“ begann an der Hauswand mit Blick auf die Straße | Ankunft am Tor des anderen Gartens | mitten im Garten, ein paar Schritte vor dem Geplanten, mit Blick darauf |
| „Genießen“ geklickt, während ein fertiger Garten noch angelegt wurde: Man flog nach ein paar Sekunden wieder hinaus | das Anlegen endet mit dem Vogelblick | es geht hinein, sobald der Garten steht |
| „Winter“ im Fenster „Jahreszeit und Licht“ zeigte Dunkelheit, weil die Uhr auf 17:10 stand | nur der Tag wurde gestellt | wer keine Stunde gewählt hat, sieht die Jahreszeit bei Tag (13 Uhr) |
| Im Menü stand unter „Hilfe“ nur die Steuerung | | „So planst du“ und „Gut zu wissen“ stehen davor (`naht_pruefer.py`, `SEITE['menu.html']`) |

## Orte, vom Suchfeld bis in den 3D-Garten (27.12.2026, Rechner ohne Grafikkarte)

Ohne Hänger, 20 bis 35 Sekunden: Goethes Gartenhaus in Weimar, Schloss Glienicke, Schloss Rheinsberg, Schloss Weesenstein, Schloss Linderhof (Grenze aus dem
Kartenbild gelesen, 4 s), Schloss Favorite in Ludwigsburg, Schloss Marienburg, Schloss Ludwigslust, Schlossgarten Saarbrücken.
Von diesem Rechner aus nicht zu erreichen und darum nicht geprüft: Sachsen-Anhalt, Schleswig-Holstein, Nordrhein-Westfalen, Rheinland-Pfalz (Flurstücke und Luftbild).

## Gesehen, noch offen

- karte: Nach dem Treffer ist das Flurstück gewählt, aber oft größer als das Bild (Weimar, Glienicke): einmal so weit heraus, dass die ganze Grenze zu sehen ist.
- karte: Antwortet der Dienst nicht, steht nach einem Klick zusätzlich „Hier gibt es kein Flurstück.“ da. Das stimmt dann nicht.
- teilen: Die Karte eines Gartens zeigt das Grundstück, aber nichts vom Geplanten.
