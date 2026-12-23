# Selbst Hand anlegen: anzeichnen, sägen, einpassen, ins Wasser stellen, bohren, schrauben, nageln

Falko, 23.12.2026: „Selbst Hand anlegen“. Wer beim Bauen zuschaut oder zu Fuß mitbaut, kann den Handgriff selbst machen, aus den eigenen
Augen, mit der Maus und einer Taste. Was gelingt oder schief wird, bleibt am Bau. Am Ende jedes Handgriffs steht ein Satz, den man beim
echten Bauen braucht.

## Was neu ist

**Beim Zuschauen** steht in der Leiste des Films der Knopf „Selbst machen“ (Taste M). Der Film hält an, die Kamera fliegt in die eigenen
Augen, die anderen schauen zu. **Zu Fuß** (Knopf „Zu Fuß mitbauen“) gibt E an der Stelle den Handgriff in die eigenen Hände: jede Art einmal
je Schritt, die Wiederholungen macht die Figur. Wer das nicht will, schaltet in den Einstellungen der Baustelle „Geschicklichkeit“ aus. N lässt
einen Handgriff aus, Esc bricht ab. Wer nichts davon drückt, schaut zu wie bisher.

| Handgriff                   | So geht es                                                                                                                                                                                                                      | Was man lernt                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Anzeichnen                  | Zollstock an die Kante schieben (über zwei Meter: Maßband einhängen), Zahl vom Zettel „Laut Plan“ suchen, Klick macht den Strich, Winkel anlegen, Klick zieht die Linie. Kreuz aufs Abfallstück                                 | Daneben gemessen heißt daneben gesägt: Der Fehler steht danach in Millimetern da   |
| Sägen                       | Der Daumen führt das Blatt an den Strich, dann Maus vor und zurück. Späne fallen, die Fuge wächst, das Stück fällt ab, das Hirnholz ist zu sehen                                                                                | Ruhige lange Züge schneiden gerade, Hetzen macht die Kante rau und reißt unten aus |
| Einpassen, Balken zu zweit  | Am anderen Ende hält jemand aus dem Trupp. Den Balken mit der Maus führen, bis sein Bleistiftstrich auf den Riss trifft; er folgt schwer und spät. Der andere sagt an: „Noch einen Finger nach links“, „Passt!“. Klick lässt ab | Riss auf Riss, einer sagt an, keine Finger darunter                                |
| Ins Wasser stellen, liegend | Die Wasserwaage liegt auf dem echten Balken. Maus hoch schiebt den Keil hinein, runter zieht ihn heraus. Die Blase läuft zum höheren Ende und braucht einen Moment. Klick: So bleibt er                                         | Rechts höher, links höher; erst warten, dann urteilen                              |
| Ins Lot stellen             | Waage senkrecht an Pfosten, Wand, Brett oder Rohr, Maus links und rechts drückt oben. Klick setzt die Strebe. Beim Pfosten danach um die Ecke und noch einmal                                                                   | Ein Pfosten steht erst, wenn er in zwei Richtungen steht                           |
| Vorbohren                   | Spitze auf das Kreuz, halten bohrt. Der Winkel daneben zeigt, wo senkrecht ist                                                                                                                                                  | Schief gebohrt zieht die Schraube das Brett weg                                    |
| Schrauben                   | Halten schraubt. Der Kopf zieht das Brett heran, dann loslassen                                                                                                                                                                 | Zu lange gedreht reißt das Holz aus                                                |
| Nageln                      | Die linke Hand hält den Nagel. Halten holt aus, loslassen schlägt: einmal sacht, dann dreimal kräftig                                                                                                                           | Neben den Kopf geschlagen wird er krumm                                            |

**Fehler sind nicht schlimm.** Jede Karte sagt freundlich, was herauskam, was es bedeutet und wie man es ausbessert: Kante nachsägen, neues
Holz, noch einmal ausrichten, zweites Loch daneben, dickere Schraube, krummen Nagel ziehen. „So lassen“ geht auch.

**Das Ergebnis bleibt.** Ein schiefer oder zu kurzer Schnitt ist am Teil auf der Bühne zu sehen, auch beim nächsten Zuschauen
(Speicher `pav-selbst-v1`: Zahl der Handgriffe je Art, Schnitt je Teil).

**Echte Dinge.** Die Waage liegt auf dem Teil, um das es im Schritt geht: Lagerholz (mit Klotz und Keil), Fundamentstein (Latte von Stein zu
Stein, Kies unterfüllen oder tiefer klopfen), Fensterbrett, Pfosten, Türfutter, Eckbrett, Fallrohr, die ganze aufgerichtete Wand mit ihren
Stützen. Was zu hoch liegt, macht man von Bohlen auf zwei Böcken. Über alle Baupläne hat die Waage in 241 von 273 Schritten ein passendes
Teil, wo keins passt (Schotter, Teichmulde, Eckbank), wird sie nicht angeboten.

## Technik

- `gg/gg_selbst_rein.js` (GGSREIN): alle Regeln ohne Bild: Strich, Säge (Verlauf der Fuge, Rauheit, Ausriss), Libelle, Bohrer, Schraube, Nagel,
  Urteil in vier Stufen, Sätze. Welche Arbeit ein Schritt bietet: `aufgaben(W, i)`.
- `gg/gg_selbst_bild.js` (GGSBILD): Balken mit Jahrringen und Ästen, der wirklich zersägt wird, Zollstock und Band mit Druck, Winkel, Böcke,
  Bleistiftlinien, Wasserwaage mit zwei Libellen, Späne. Alles gerechnet, keine geladenen Dateien.
- `gg/gg_selbst_griffe.js` (GGSGRIFFE): die Griffe der Bauleute-Figur, die der Maus folgen statt einer Uhr. Angemeldet in `GGGRIFFE.ART`,
  `GGWERKZEUG.BAU` und `GGRIG.HAND` (gestreckte Hand), dort ist nichts geändert. `flachAuf(H, Ort, Richtung ins Holz, Richtung der Finger)` legt
  eine Hand flach auf eine Fläche, so weit davor, dass Ballen, Daumen und Fingerspitzen aufliegen und nichts ins Holz greift (gemessen an den Netzen
  von Falko, Christoph und Sarah).
- Am Pfosten drückt eine Hand an der freien Seite, die andere liegt vorn über Waage und Holz und hält beides zusammen. Vorher wird geprüft, wo
  Platz ist (`belegt`): für die Waage, für beide Hände, und bei einer Wand, welches Ende frei steht.
- `gg/gg_selbst_arme.js` (GGSARME): was man von sich selbst sieht. Aus dem Netz der Figur werden einmal die Arme herausgeschnitten, je in zwei
  Längen (bis in den Ärmel am Oberarm; kommt der den Augen zu nahe, bis unter den Ellbogen), am Schnitt rund geschlossen, das Stoffmuster läuft
  weiter. Beine, Rumpf und Kopf werden nicht gezeichnet, werfen aber weiter ihren Schatten. Gleiche Knochen, gleiches Material, kein neuer
  Schattierer. Der Arm übernimmt alle Werte an den Ecken des Netzes, auch die Farben: Ohne sie zeichnet die App ihn schwarz.
- `gg/gg_selbst_kern.js` (GGSKERN): Arbeitsplatz mit Kamera, Zeiger und Figur; Böcke, Anzeichnen, Sägen.
- `gg/gg_selbst_bau.js` (GGSBAU): Arbeiten am Bau. `wofuer` sucht das Teil, `stelle` baut den Platz. Bewegt werden die Teile der Bühne
  selbst (`B.Z.setze`), danach liegen sie wieder wie vorher.
- `gg/gg_selbst.js` (GGSELBST): Verbindung zur App: Knopf, Tasten, Kamera, Klang, Karten, Speicher, Griffe zu Fuß über `GGMIT.handwerk`.
- Fremde Dateien: eine markierte Zeile in `gg/gg_mitbau.js` (`person`), Zeilen in `modules.txt` und `parts.txt`.
- Während man arbeitet, ist die Wiese um den Platz gemäht (`GRASS.bare('selbst', …)`), danach wächst sie wieder.

Vorschau ohne Browser: `node tools/werkbank/skizze_bild.mjs selbst …` (Böcke) und `… selbstbau a="BAUS.neu('laube',5,'waage')"` (am Bau). Sie
schneidet am Auge ab wie die App und zeigt Eckenfarben; ein Werkzeugmodell lädt nach, also vor dem ersten Bild kurz warten
(`new Promise(r => setTimeout(r, 3000))`).

## Kosten

Nichts läuft, bevor man „Selbst machen“ drückt. Gemessen im Lauf 51210506822 (Laube im Garten, 1366 × 768, Stufe mittel, alle Durchgänge
zusammen):

|                            | Zeichenaufrufe | Dreiecke           | Schattierer |
| -------------------------- | -------------- | ------------------ | ----------- |
| Film, vorher               | 401 bis 415    | 1,90 bis 1,95 Mio. | 187         |
| an den Böcken              | 203            | 1,31 Mio.          | 187         |
| am Bau mit der Wasserwaage | 194            | 1,11 Mio.          | 187         |

Aus den eigenen Augen ist das Bild also halb so teuer wie der Film: Man schaut nach unten. Keine neuen Lichter, keine neuen Schattierer, keine
geladenen Dateien. Hände und Holz brauchen je Bild 0,04 ms Rechenzeit. Das Holzbild (gerechnet, nicht geladen) entsteht in Scheiben von 14 ms,
während die Kamera hinfliegt.

## Noch offen

- Tragen über den Platz macht weiter die Figur (`gg_mitbau.js`); selbst macht man das Ablassen auf den Riss, und das nur beim Zuschauen mit
  mindestens zwei Leuten im Trupp.
- Ein schiefer Schnitt ist auf der Bühne zu sehen, nicht am fertigen Bau im Garten.

## Tests

- `viz3/test/unit/natur_hand.test.mjs`: Regeln, Arbeitsplätze und alle Baupläne ohne Browser.
- `viz3/test/unit/natur_hand_app.test.mjs`: die ganze Verbindung ohne Browser: Film hält an, Handgriff für Handgriff mit Karte, Reparatur,
  Film geht dahinter weiter, zu Fuß mit E, danach liegt jedes Teil, wo es lag (Seite und Spiel aus `daten/selbst_ersatz.mjs`).
- Einmal von Hand durchgespielt (23.12.2026): alle rund 1200 Handgriffe am Bau in allen Bauplänen, kein Fehler, nichts
  bleibt zurück.
- `viz3/test/natur_hand.py` (Böcke) und `natur_hand:bau` (am Bau, dazu einmal zu Fuß) mit echter Maus, Bauphase 0; Bilder in `out/natur_hand`
  und `out/natur_hand_bau`. Zusatz `leicht` für wenig Speicher (gezeichneter Garten, niedrigste Stufe, gleiche Prüfungen), dazu einzelne Abschnitte:
  `natur_hand:bau,leicht,wand,nagel`.
- Browser auf GitHub: Lauf 51243512770 (Zweig feat/natur-zusammen mit 0ee16699): `natur_hand` 15 von 15, `garten_schau` 20 von 20,
  `natur_hand:bau` 20 von 21; rot war nur „zu Fuß“, weil der Test an einer Arbeit hängen blieb, die nicht zu den Griffen gehört (behoben).
- Browser lokal mit farbigen Armen und den Händen auf dem Holz (75a73178): `natur_hand:bau,leicht` 22 von 22 (Einpassen, Waage, Bohren, Schrauben,
  Wand, Pfosten, Nagel, zu Fuß mit E, Weiterlaufen des Films), `natur_hand:leicht` 15 von 15.

## Für den Lead

- `viz3/src/gg/gg_mitbau.js`: eine Zeile in `person()`, mit `// natur-hand` markiert. Der Zweig enthält `feat/natur-trupp` 06dd3d9.
- Nach dem Zusammenführen einmal `natur_hand`, `natur_hand:bau` und `garten_schau` laufen lassen (stehen in `viz3/extra/natur-hand/tests.txt`).
- Der Schalter „Geschicklichkeit“ der Baustelle schaltet auch die eigenen Hände zu Fuß ab; Tests, die einen Läufer E drücken lassen, setzen ihn aus.
