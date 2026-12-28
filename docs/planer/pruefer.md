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

## Zweite Runde, 28.12.2026: aus der Sicht verschiedener Menschen

Mit echten Klicks von der Startseite aus, sechs Gärten von 200 m² bis zum Vierseithof, dazu die drei Beispiele. Tests: `planer_pruefer`, `planer_alles`, `unit/planer_alles`, `unit/planer_blick`, `unit/planer_pruefer`, `unit/planer_einkauf`, `unit/planer_massblatt`.

| Was auffiel | Ursache | Jetzt |
|---|---|---|
| Von oben war ein breiter Garten angeschnitten, ein Haus stand oft vor dem Garten, am Hang sah man gegen die Böschung | Ausschnitt und Richtung waren für den einen Garten geschätzt | `gg/gg_im_bild.js` rechnet Entfernung und Mitte genau, `grund/pruefer/blick_von_oben.js` sucht die beste von acht Seiten (freie Fläche vor den Häusern, Hang zugewandt, Sonne im Rücken) |
| „Abend am Bach“ stellte seine Bank 100 km weit weg | Ein Garten ohne Bach bekam das ferne Ersatzwasser als Ufer | `GBUFER.da()`: ohne Bachbett kein Angebot „Am Bach“; `SITE.amBach` (Bach, Graben oder Fluss bis 8 m an der Grenze) entscheidet über die Bilder „Am Bach“ |
| Überall zwei gleiche Preise, „gekauft“ und „mit eigenem Holz“ | der andere Garten hat eigenen Wald | der zweite Preis steht nur, wo er niedriger ist und der Garten eigenes Holz hat (`SITE.eigenHolz`, hier `false`) |
| Auf langsamen Rechnern ging ein kurzer Klick manchmal verloren | gemessen wurde, wann das Programm dran war, nicht wann gedrückt wurde | die Zeit kommt vom Ereignis selbst (`e.timeStamp`), in allen acht Werkzeugen |
| Das Fenster „Entwurf A“ blieb über dem Garten stehen, während man weiterbaute | nur das eigene Kreuz schloss es | ein Druck auf Garten, Regal oder Eigenschaften schließt es, ein halb getippter Name bleibt |
| Den Boden konnte man nur einmal prüfen | nach den drei Fragen fehlte der Weg zurück | „Noch einmal prüfen“ |
| „Garten teilen“ war im 3D-Garten kaum zu finden | nur hinter dem Plus neben „Entwurf A“ | steht auch im Menü |
| Ein Bild lang ein Zeichenfehler im Plan (`NaN`) | Marke der Himmelsrichtung vor der ersten Kamera | gezeichnet, sobald die Kamera steht |
| Wer einen geteilten Link öffnete, sah im Fenster nur Haus und Bäume, nicht was geplant ist | die Zeichnung des Geplanten hinterlässt erst der 3D-Garten, der Link hat dafür keinen Platz | `RISSPLAN.ausPlan` zeichnet direkt aus dem Plan; am Link ändert sich nichts, alte Links zeigen es auch |
| Vor einem geschickten Garten stand „Willkommen im Garten“ | für den Planer war das ein erster Besuch wie jeder andere | beim ersten Öffnen steht man sofort im Garten (`PLANER_GAST`), der Willkommen kommt beim nächsten Mal |
| Wer die Adresse aus der Browserzeile statt des Links bekam, sah für immer den Ladebalken; ebenso ohne WebGL oder ohne Netz | die Meldung lag hinter dem Ladebild, und was sie nach vorn holt, gehört zum Programm, das nicht kam | ein Fenster sagt, was los ist und wie es weitergeht (`laden.js` `halte`), und geht von selbst, falls der Garten doch noch kommt |
| Nach dem Hinstellen blieb die Bibliothek blass, bis die Maus ruhte | jede Bewegung stellte die Uhr zurück, die sie zurückholt | die Uhr läuft einmal (`gg_nur.js`) |
| Der gedruckte Plan eines ganzen Gartens war über zwei Seiten zerschnitten, hundert rote Zahlen lagen aufeinander, alles Geplante war gleich grün | die Zeichnung war für ein Dutzend Dinge gemacht | `gbau/gb_massblatt.js`: ein Blatt im größten üblichen Maßstab, der passt (1 : 50 bis 1 : 5000, mit dem Lineal zu messen), Flächen in ihrer Farbe, eine Nummer für alles Gleiche, Bäume mit Buchstaben, Weg, Hecke, Mauer, Bach von heute in Grau, der Eingang |
| Nirgends stand, was man insgesamt bestellt | die Liste ging Ding für Ding | `gbau/gb_einkauf.js`: alles einmal, nach Händler, Kies in m³ und Tonnen, Holz nach Querschnitt mit Metern und Längen, Stauden nach Art. Die Summe ist die der Liste |
| Gartenplan 26 Seiten, Materialliste 15 | jedes der 21 gleichen Beete stand einzeln da, Pflanzen dreimal | 10 und 4 Seiten: Gleiches steht zusammen unter der Nummer des Plans, liegt alles in einem Jahr, entfällt die Liste nach Jahren |
| Hügelerde, Kräutererde und Dränagekies wogen nichts, ein Komposteimer eine Tonne; die Stauden in Mauerfugen und gelieferter Füllboden kosteten nichts | Zeilen ohne passenden Preis oder mit dem falschen Gewicht | `gb_liste.js`, `gb_kauf.js`; eine Prüfung geht alle Dinge des Katalogs durch |
| Es gab keinen Ort, der sagt, was alles geht und wie man es ausprobiert (F2) | nur diese Dokumente | `alles.html`, siehe unten |
| „Im Plan“ in „Plan & Listen“ war rechts abgeschnitten und nannte 60 einzelne Zeilen ohne Preis; beim Blättern verschwand das × | zwei Spalten mit Maßen | Gleiches in einer Zeile, das Teuerste zuerst, mit Preis, ein Klick zeigt das nächste davon (`imPlan` in `gg_rahmen.js`); der Kopf des Fensters bleibt stehen |
| Wer keine eigene Säge hat, dem fehlte auf dem Einkaufszettel fürs Wochenende das Holz | „Eigenes Holz“ war voreingestellt | der Knopf steht nur, wo es eigenes Holz gibt (`SITE.eigenHolz`), sonst wird jeder Balken eingekauft; ebenso im Bauheft und bei den Preisen der Vorlagen |
| Mauern, Stufen und ebene Flächen kosteten auf der Karte „0 €/m²“ | der Preis kommt von einem ebenen Musterstück | „Preis je nach Hang“, „nur Erdarbeit“ oder „ab …“ (`zeile`, `ab` an der Karte in `formen_typen.js`) |
| „Weide am Bach“ in Gärten ohne Bach | Name aus dem anderen Garten | nur, wo ein Bach läuft (`SITE.amBach`) |

## „Was alles geht“ (`alles.html`)

Alles Fertige zum Ausprobieren, für Falko (F2) und für jeden, der fragt, was der Planer kann. Eine Kachel öffnet das Beispiel „Garten am Hang“ (immer dasselbe, aus dem Regal) gleich an der richtigen Stelle,
unten steht in einer dunklen Leiste, was zu klicken ist, „Weiter“ führt durch alles, „Liste“ zurück. Der Browser merkt sich, was man gesehen hat (`gp-alles`).

- **Etwas Neues ist fertig?** Ein Eintrag in `src/grund/pruefer/alles_liste.js` (was es ist, was man davon hat, was zu klicken ist, der Haken daran, wo es aufgeht), ein Zeichen in `alles_seite.js` `BILD`, eine Zeile in `test/planer_alles.py` `DA`.
- `alles_3d.js` öffnet im 3D-Garten Regal, Werkzeug oder Fenster (`garten.html?…&zeig=<id>`), räumt vorher auf und sorgt für das, was der Eintrag braucht: einen leeren Entwurf zum Hinstellen oder den fertigen Abendgarten zum Ansehen. Entwürfe, in denen schon etwas steht, bleiben unberührt.
- Die Leiste hat einen eigenen Platz unter dem Bild, weil jede Ecke im Bild schon einem Fenster gehört.
- Der Test geht mit der Maus alles durch und prüft auch, dass jedes Wort in „…“ wirklich auf dem Bildschirm steht.

**Drucken im Maßstab, Falle:** Ist irgendetwas breiter als das Blatt, verkleinert Chrome das ganze Dokument, und aus 1 : 400 wird still 1 : 440. `planer_pruefer` misst nach.

**Werte des Gartens** (`window.SITE`, aus `grund/grund_ort.js`), die dafür dazukamen: `punkte`, `seite`, `nurGarten`, `eigenHolz`, `amBach`, `titel`, `bauamt`, `heute` (was außer Häusern und Bäumen schon da ist). Fehlen sie, gilt das Verhalten des anderen Gartens. `naht_pruefer.py` ist dabei um 55 Zeilen kürzer geworden.
**Idee für später:** `SITE.bach` (Achse, Breite, Tiefe, wie `BAUBETT` sie kennt), damit Bank, Steg und Wasserstelle am eigenen Bach des Pakets ihr Ufer finden.

## Gesehen, noch offen

Nichts.

Behoben seit der ersten Runde: die Karten im Regal „Gärten“ behalten ihren Platz, wenn die gerechneten Gärten dazukommen (Hauptchat), die ganze Grenze ist nach dem Treffer zu sehen, kein „Hier gibt es kein Flurstück.“ mehr, wenn nur der Dienst schweigt (beides karte), und die Karte eines Gartens zeigt das Geplante (teilen).
