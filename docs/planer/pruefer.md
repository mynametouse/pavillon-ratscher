# Paket M · `planer/pruefer`: als neuer Mensch durch alles gehen

Eigene Dateien: `viz3/planer/naht_pruefer.py` (was im 3D-Garten zu ändern war), `viz3/test/planer_pruefer.py` (ein Test, eine Seite, etwa 35 s).
So wird geprüft: `garten.html?beispiel=hang` wie ein Besucher (ohne `?gg`, `navigator.webdriver` aus), Fenster 1280 × 631, Maus und Tastatur.
„Genießen“ fängt die Maus: Ein Testbrowser ohne Fenster schickt sich dann selbst über 100.000 Mausereignisse je Sekunde, auch auf einer leeren Seite, der Speicher
wächst um 70 MB je Sekunde und das Bild steht. Das ist kein Fehler des Planers. Vorher `Element.prototype.requestPointerLock = function () {}` setzen.

## Gefunden und behoben

| Was einem neuen Menschen passierte | Ursache | Jetzt |
|---|---|---|
| Beim Laden sah man 20 Sekunden lang ein verschwommenes Foto und die Leiste der alten Ansicht | Bild und Leiste des anderen Gartens | der Plan des eigenen Grundstücks (`laden.js`, `RISS`), ein Satz, ein Balken |
| Das Willkommen kam, während man schon arbeitete | kommt nach einer festen Zeit | nicht mehr, sobald die Maus einmal gedrückt war; seit dem 31.12.2026 gar kein Fenster mehr, sondern eine Karte unter dem Garten (`grund/pruefer/ankunft.js`) |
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
| Wer den Sandkasten neben Kirschlorbeer, Eibe oder Goldregen stellte, erfuhr nichts davon; auch ein Teich neben der Rutsche blieb ohne Wort | Was giftig ist, sticht oder ertrinken lässt, stand in keiner Liste | `gplan/gp_gift.js`: „giftig“ auf der Karte, ein Satz im Fenster der Pflanze, „ungiftig“ und „kindersicher“ in der Suche, Hinweise des Beraters an Spielgeräten und Ställen ([giftpflanzen.md](../features/giftpflanzen.md)) |
| Wer seinen Kleingarten anklickte, bekam die ganze Anlage als „Garten“, und der Berater sprach von Baugenehmigung und Grenzabstand des Landes | Das Kataster kennt keine Parzellen, und dass dort eine Anlage liegt, wusste niemand | Schritt 2 sagt es und bietet das Zeichnen an, Schritt 3 nennt die Anlage, der Berater rechnet mit 24 m² Laube und einem Drittel Obst und Gemüse ([kleingarten.md](../features/kleingarten.md)) |
| Wer neu baut, stand in Schritt 3 vor einem leeren Grundstück: Das Haus fehlt ein bis zwei Jahre lang in Luftbild und Karten, und ohne Haus kennt kein Entwurf Terrasse und Weg zur Tür | Einzeichnen ließ sich nur ein Schuppen | Werkzeug „Haus“ mit Länge, Tiefe, Etagen, Dach und Abstand zur Grenze; ohne Haus fragt Schritt 3 danach. Bäume auf dem Bauplatz verschwinden mit dem Haus und kommen wieder, wenn es weiterrückt ([baeume.md](baeume.md)) |
| Wer schon geplant hatte und dann sah, dass die Grenze falsch ist, ein Baum fehlt oder das Haus inzwischen steht, musste von vorn anfangen | die Karte kannte nur neue Gärten | „Grundstück ändern“ am Garten und im Menü des 3D-Gartens: Grenze, Haus, Bäume und Wege berichtigen, der Entwurf bleibt (`aendern.md`) |
| Wer im dritten Schritt Haus und Bäume gesetzt hatte und noch einmal zur Grenze zurückging, fand danach nichts mehr davon | die Grenze begann jedes Mal einen neuen Garten | Alles Gesetzte bleibt und wird nach der neuen Grenze sortiert (`AENDERN.umgrenzt`) |

## Dritte Runde, 30.12.2026: ein Besucher geht den ganzen Weg, auch an echten Orten

`viz3/test/planer_rundgang.py` geht wie jemand, der die Seite zum ersten Mal sieht, und macht von jedem Schritt ein Bild: Startseite, Beispiel (Laptop und Handy), Regal, eine Vorlage, „Hineingehen“,
„Genießen“, Abend, Plan, Listen, „Meine Gärten“. Die Teile `horn`, `schiller`, `foerster`, `liebermann`, `esters`, `muenter` beginnen im Suchfeld: öffentliche Museen mit Garten in fünf Ländern (nur auf
GitHub, sie brauchen das Netz; Nordrhein-Westfalen und Hamburg antworten von dort nicht).

| Was auffiel | Ursache | Jetzt |
|---|---|---|
| Ein fertig gelegter Garten hatte sofort „7 Hinweise“ in Orange | der Berater nannte alles einen Hinweis, auch „Mit Pfahl pflanzen“ | drei Sorten: Warnung, Hinweis, **Tipp**. Tipps zählen für sich („✓ 4 Tipps“), stehen unter „Gut zu wissen“, machen keine Zeichen im Plan (`GPRULES.RAT`, `GBREGELN.RAT`, `GBHREIN.gruppen` mit `rat`) |
| Derselbe Strauch stand viermal in der Liste | je Gerät eine eigene Zeile | „Zwei Sträucher von heute weichen (…)“ in einer Zeile |
| Der Hängemattengarten hatte auf sieben von acht Grundstücken keine Hängematte, der Tafelgarten keine Tafel, der Waldgarten keine Apfelinsel | die offene Mitte wählte ihren Platz zuerst, für die Ecke der Vorlage blieb nur ein schmaler Rand | findet die Ecke neben der Mitte keinen Platz, wählt sie zuerst, am Rand der Mitte, und die Mitte legt sich darum (`entwurf_plan.js`). Kleine Gärten bekommen die Hängematte allein (`entwurf_pflanzung.js` `matte`). Test: `unit/planer_kern` |
| „Hineingehen“ führte manchmal vor eine Mauer oder an den Rand mit dem Rasen des Nachbarn im Bild | es ging immer zum ersten Stück der Vorlage | es bleibt dabei, wenn man dort etwas sieht, sonst führt es zum schönsten der übrigen (`GBIDBLICK.wahl`). Test: `unit/planer_hinein` |
| Beim Ankommen verdeckten Leisten, Karte und Kärtchen den Garten | – | erst ist nur der Garten da, die Leisten kommen mit der ersten Bewegung (`GGNUR.ankunft`) |
| Am Handy führte aus der Vorlage nichts hinein | die Bibliothek klappt zu | neben „Bibliothek“ stehen der Name des Gartens und „Hineingehen“ |
| Karten von Regengarten, Kleinem Hof und Gartenzimmer ohne Foto | die Fotos waren an Falkos Liste gebunden | Fotos für alle |
| Bei einer Suche mit mehreren Treffern lag die Erklärung zur Grenze unter der Liste | – | „Oder war ein anderer Ort gemeint?“, die übrigen hinter einer Zeile |
| Ein Klick neben das Haus nahm still die Straße als Grundstück, kein Garten passte darauf | – | „Die Fläche ist etwa 180 m lang und nur 7 m breit, vielleicht eine Straße oder ein Weg.“ (`grenze.js` `streifen`) |
| Ein Apfel des Entwurfs stand für den Berater zu dunkel | Motor und Berater messen Bäume etwas verschieden | der Motor hält beim Wählen etwas mehr Sonne in der Hand (`sonne: 0.44`, `dunkel: 0.72`) |

Gesehen, noch offen: Hecken erkennt das Luftbild oft nicht. Flachdächer der Zwanzigerjahre werden als Walmdach geraten. Rotlaubige Bäume gelten nicht als Baum. Schieferdächer wirken abends sehr blau.

### Am Handy (28.12.2026)

390 × 780, nur mit dem Finger, von der Startseite über Karte und Fundliste in den 3D-Garten, dort jedes Werkzeug. Tests: `planer_karte` und `planer_pruefer`, jeweils letzter Teil.

| Was auffiel | Ursache | Jetzt |
|---|---|---|
| Neben den Knöpfen oben rechts nahm die Karte keinen Klick an, auch am Laptop | das unsichtbare Feld um die Knöpfe lag darüber, am Handy über einem Viertel der Karte | nur die Knöpfe selbst fangen den Klick |
| Eine gesetzte Ecke sprang unter dem Finger weg | die Karte wird kleiner, wenn die Tafel darunter wächst, und hielt ihre Mitte fest | sie hält ihre Oberkante fest (`groesse` in `karte.js`) |
| Neue Punkte in der Grenze gingen am Handy nicht | das Plus einer Seite kam nur unter der Maus | Finger sehen es an jeder langen Seite, dazu größere Ziele; liegen die Punkte eng, bleibt es bei der Maus, sonst verböge jedes Schieben die Grenze |
| Das Bautagebuch ließ sich nicht schließen, eine Seite war 90 Bildpunkte breit | als Doppelseite für einen großen Bildschirm gebaut | Seiten untereinander, Kopf in drei Zeilen; Foto-Standpunkt und Vergleich mit dem Bild oben und der Tafel darunter (`gg_tagebuch.css`, ab 700 px abwärts) |
| Aus „Genießen“ kam man nicht mehr heraus | „Zurück zum Planen“ blendete nach fünf Sekunden aus, zurück holte es die Maus oder Esc | mit dem Finger bleibt es stehen |
| Der Garten begann in der alten Ansicht, 24 Werkzeugfenster ragten aus dem Bild | der Gartenmodus startete erst ab 1024 px | er startet von selbst (`GGFREIN.passt`), Fenster über die ganze Breite (`ruhig.css`) |
| Überall „Klick“, „Maus“, „Strg+Z“ | die Texte sind für die Maus | `sprache/finger.js` `FINGERWORT` liest jeden Text der Seite für Finger, deutsch und englisch. Geht das nicht von selbst („Klick links auf …“, am Handy steht es unten), hat der Eintrag eigene Worte (`finger:` in `alles_liste.js`, `GGFINGER.an() ? … : …` in den Modulen) |

**Etwas Neues mit Fenster?** `planer_pruefer` öffnet jedes Werkzeug am Handy und meldet, was hinausragt, was abgeschnitten ist, ob das × mit dem Finger geht und ob noch von der Maus die Rede ist.

### Pflanzen nach dem Ort, nicht nach dem Lehm des ersten Gartens

Der Blühkalender schlug überall Pflanzen „für deinen Lehmboden“ vor, der Waldgarten prüfte auf Lehm, der Winterschutz rechnete mit −15 °C. `gp_bluete.js`, `gp_waldgarten_luecken.js` und `gp_kalender.js` fragen jetzt `STANDORT` (`grund/klima/standort.js`); ohne ihn gilt der andere Garten wie bisher. Test: `unit/planer_vorschlaege_ort`.

## „Was alles geht“ (`alles.html`)

Alles Fertige zum Ausprobieren, für Falko (F2) und für jeden, der fragt, was der Planer kann. Eine Kachel öffnet das Beispiel „Garten am Hang“ (immer dasselbe, aus dem Regal) gleich an der richtigen Stelle,
unten steht in einer dunklen Leiste, was zu klicken ist, „Weiter“ führt durch alles, „Liste“ zurück. Der Browser merkt sich, was man gesehen hat (`gp-alles`).

- Der Weg dorthin: die vierte Karte unter „Zum Ausprobieren“ auf der Startseite, und das Menü im 3D-Garten.
- **Etwas Neues ist fertig?** Ein Eintrag in `src/grund/pruefer/alles_liste.js` (was es ist, was man davon hat, was zu klicken ist, der Haken daran, wo es aufgeht; `finger`: was am Handy zu tippen ist, wo links und rechts nicht stimmen), ein Zeichen in `alles_seite.js` `BILD`, eine Zeile in `test/planer_alles.py` `DA`. `nur: () => …` zeigt einen Eintrag nur dem, für den er gilt (die Karte „Ratscher“: `ZURUECK.gemerkt`).
- `alles_3d.js` öffnet im 3D-Garten Regal, Werkzeug oder Fenster (`garten.html?…&zeig=<id>`), räumt vorher auf und sorgt für das, was der Eintrag braucht: einen leeren Entwurf zum Hinstellen oder den fertigen Abendgarten zum Ansehen. Entwürfe, in denen schon etwas steht, bleiben unberührt.
- Die Leiste hat einen eigenen Platz unter dem Bild, weil jede Ecke im Bild schon einem Fenster gehört.
- Der Test geht mit der Maus alles durch und prüft auch, dass jedes Wort in „…“ wirklich auf dem Bildschirm steht.

## Für alle bedienbar (31.12.2026, `planer_zugang`)

Falko, 16:19: „… aber auch funktional und Zugänglichkeit her zum Produkt selbst.“ Der Test geht durch alle Seiten und den 3D-Garten und misst:

- **Lesbar:** Jede Schrift hebt sich mindestens 4,5 zu 1 von ihrem Grund ab (große 3 zu 1). Das Grau kleiner Worte ist darum etwas dunkler (`--muted` `#5d6158`, vorher 4,3 zu 1).
- **Mit einem Namen:** Jeder Knopf, jedes Feld und jedes Bild sagt, was es ist, auch vorgelesen.
- **Mit der Tastatur:** Tab geht von Knopf zu Knopf, und man sieht, wo man ist. Im 3D-Garten schaltete Tab bisher die Ansicht um, wer keine Maus benutzt, kam an keinen Knopf. Im allgemeinen Planer gilt das nicht mehr (`JEDER` in `gg/gg_rahmen.js`); in Falkos Garten bleibt es, wie es war.
- **Mit dem Finger:** Was man antippt, ist mindestens 24 Punkte groß oder nimmt so weit einen Tipp an. Die zwölf Monate stehen am Handy in zwei Reihen.

## Wenn Browser oder Netz nicht mitspielen (`planer_technik`)

Voller Speicher, gesperrter Speicher, derselbe Garten in zwei Fenstern, neu geladen im Augenblick nach einer Änderung, „Zurück“ im Browser, kein Netz: Der Garten geht jedes Mal auf, man kann planen, und wo nichts aufgehoben wird, sagt die Seite es.

- **Voller Speicher** ist im Test ein `localStorage`, das bis auf 64 Zeichen gefüllt ist, **gesperrter** eines, dessen Zugriff wirft (so ist es in Rahmen fremder Seiten und bei „Alle Cookies blockieren“). Jeder Zugriff auf `localStorage` oder `indexedDB` steht deshalb in `try`, auch der bloße Name.
- **Zwei Fenster:** Vor dem Speichern liest der 3D-Garten Name und Grenze neu ein. Wer sie im anderen Fenster geändert hat, behält sie.

**Drucken im Maßstab, Falle:** Ist irgendetwas breiter als das Blatt, verkleinert Chrome das ganze Dokument, und aus 1 : 400 wird still 1 : 440. `planer_pruefer` misst nach.

**Werte des Gartens** (`window.SITE`, aus `grund/grund_ort.js`), die dafür dazukamen: `punkte`, `seite`, `nurGarten`, `eigenHolz`, `amBach`, `titel`, `bauamt`, `heute` (was außer Häusern und Bäumen schon da ist), `aendern` (die Adresse der Karte, auf der Grenze und Haus zu berichtigen sind, aus `laden.js`). Fehlen sie, gilt das Verhalten des anderen Gartens. `naht_pruefer.py` ist dabei um 55 Zeilen kürzer geworden.
**Idee für später:** `SITE.bach` (Achse, Breite, Tiefe, wie `BAUBETT` sie kennt), damit Bank, Steg und Wasserstelle am eigenen Bach des Pakets ihr Ufer finden.

## Was sich dadurch in Falkos Garten ändert (F3, F4)

Das meiste steckt im gemeinsamen Programm. Diese Stellen sieht man auch unter der Hauptadresse, sobald der Stand auf `src` ist. Gespeichertes bleibt, wie es ist; die elf fertigen Gärten sehen vorher und nachher gleich aus (verglichen).

| Wo | Was man sieht |
|---|---|
| Regal „Dinge“ und „Ecken“ | 30 neue Dinge und ein Carport mit Kartenbildern (`alltag.md`), die Gruppe „Regale und Werkzeug“ heißt „Haus und Werkzeug“, die Schubkarre steht bei den Gartenwerkzeugen, „Decke“ heißt „Wolldecke“ |
| Suche in der Bibliothek | Alltagswörter und zusammengesetzte Wörter finden etwas, ein Treffer springt zu seiner Gruppe, ohne Treffer kommt ein Rat |
| Berater | Hinweis, wenn um ein Spielgerät die 2 m Platz fehlen (`freiraum`), nur für Dinge mit `platz` |
| Pflanzen: Karte, Fenster, Suche | „giftig“ oder „roh giftig“ auf der Karte, im Fenster ein Satz dazu, „ungiftig“ und „kindersicher“ finden Unbedenkliches |
| Berater, neben Spielgeräten und Ställen | Hinweise auf Giftiges bis 5 m und Stachliges bis 2 m, auf einen Teich oder Pool, sobald auch etwas für kleine Kinder im Plan steht. Der Kleingarten ändert dort nichts |
| Zu Fuß | Wer zu weit weg klickt, liest „Das ist zu weit weg …“ statt eines falschen Hinweises |
| „Plan & Listen“ | Maßplan auf einem Blatt im Maßstab, mit dem Bach; Einkaufsliste nach Händlern; Gartenplan mit 10 statt 26 Seiten; „Im Plan“ mit Preisen; der Kopf mit dem × bleibt stehen (`gb_massblatt.js`, `gb_einkauf.js`, `gb_blatt.js`) |
| Preise und Gewichte | fehlende ergänzt (Erden, Kiese, Stufen, Geländer, Stauden in Mauerfugen), „nur Arbeit“ statt „0 €“, „Preis je nach Hang“ bei Mauern |
| Bautagebuch, Foto-Standpunkt | passen in Fenster unter 700 px Breite |
| Nach dem Hinstellen | die Bibliothek ist nach kurzer Zeit wieder da, auch wenn sich die Maus weiter bewegt (`gg_nur.js`) |
| Küche | „Guter-Heinrich-Salat“ statt „Guter Heinrichsalat“; die Gerichte für die neuen Erntesorten sind die aus V56 |

Neu ist auch ein Zeichenprogramm: die Netze (Bild und durchsichtig ohne `alphaTest`). Es muss vor dem Livegang einmal durch die Windows-Prüfung (`grafik.md`).

Drei ältere Prüfungen kannten den neuen Stand nicht und sind angepasst: `garten_ideen_regal` (das Regal zeigt den leeren Garten gleich), `gartenbau` (sieben statt sechs fertige Gruppen, mit dem Carport) und `natur_tagebuch` (eine der beiden Ecken lag knapp neben dem dritten Foto; das war auf dem Stand davor schon so).

## Gesehen, noch offen

- „1 Lichter“ in den Texten von `gg_ideen.js` und `gg_fertig.js` (gesperrt bis V56, F5).
- „Naturnah“ am Hang: Die Trockenmauer von heute läuft durch neue Beete. In einem kleinen Garten steht der Sandkasten des Entwurfs weit weg vom Haus (Entwurfs-Motor).

Behoben seit der ersten Runde: die Karten im Regal „Gärten“ behalten ihren Platz, wenn die gerechneten Gärten dazukommen (Hauptchat), die ganze Grenze ist nach dem Treffer zu sehen, kein „Hier gibt es kein Flurstück.“ mehr, wenn nur der Dienst schweigt (beides karte), und die Karte eines Gartens zeigt das Geplante (teilen).

## In Arbeit: „Steht schon da“ (wer schon einen Garten hat)

Befund: Eine Terrasse, ein Trampolin oder ein Teich, die es schon gibt, stehen im Regal nur als Geplantes. `o.stand: 'gebaut'` gibt es, ist aber unter „Wann“ versteckt, zählt oben weiter als Kosten und fehlt in jedem neuen Entwurf.
Plan (nichts davon ist gebaut):

- Ein Klick neben den Kosten eines Dings: „Steht schon da“ setzt `stand: 'gebaut'`. Dann zählt es nicht in `summe()` (`gg/gg_rahmen.js`), `draftSum`, `listText`, `listSeite` (`gbau/gb_modus.js`) und im Preis der Gartenkarten.
- „Heute“ zeigt es (`GB3D.sichtbar(false, bleibt)`, `GGANSICHT`), „Entwurf leeren“ lässt es stehen, neue Entwürfe und Vorlagen bekommen es mit (`entwurfNeu`), Kopien, Dateien und Links nicht noch einmal.
- Der Gartenmotor plant darum herum: ein reines Modul gibt `site0()` (`gg/gg_ideen.js`) die vorhandenen Dinge als `klein`, `belag`, `wege`, `things`, `buildings` oder `reserve`. Das braucht V56 von `src`.
