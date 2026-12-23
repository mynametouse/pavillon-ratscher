# Wärme: Öfen, Brennholz, Dämmung (Versorgung, Teil `waerme`)

Falko, 22.12.2026, 23:32: „Wir haben auch Holz aus dem Wald, oben aus der Klinge, also diese ganze Infrastruktur, um möglichst in eigentlich allen Jahreszeiten sich aufhalten zu können …“
Auftrag: `docs/plans/auftraege/versorgung-gemeinsam.md`, Teil `waerme`. Branch `feat/natur-waerme`: `feat/natur-v24` und was seitdem dazukam.

## Was neu ist

- **Regal „Technik“, Gruppe Wärme, elf Dinge:** Kaminofen in vier Modellen (Stahl, klein, Guss, Speicherofen), Speicherofen mit Kachelbank, Holzherd, Badeofen, Ofen mit
  Wassertasche, Holzkessel, Pufferspeicher, Raketenofen, Holzhausen (runder Brennholzstapel), Dämmung als aufgeschnittenes Wandstück, Kohlenmonoxid-Melder.
- **Ein Ofen passt sich dem Gebäude an.** Er steht auf dessen Boden, bekommt Funkenschutzplatte, Hitzeschutzblech, Zuluft durch den Boden, Rauchrohr und gedämmten Schornstein durch genau
  dieses Dach. Die Mündung liegt 40 cm über dem First, über einem Zeltdach 80 cm. Der Blechkragen liegt auf der Deckung, die Blende unter der Decke, beide mit der Neigung des Dachs.
  Das Rohr geht zwischen zwei Sparren hindurch: „Ofen hineinstellen“ und die Versorgung suchen den Platz danach aus; steht ein Ofen darunter, sagt es die Tafel und rückt ihn auf einen Klick.
  Das gilt für geplante Häuser, Bungalow, Holzhaus und Waschhaus.
- **Eigenschaften → „Wärme“** bei jedem geschlossenen Gebäude: ein Januarmorgen als Kurve („1,2 Stunden bis 18 Grad“), wo die Wärme hingeht (Balken), Dämmen mit einem Klick, Holz im Jahr, was
  bei Frost zu tun ist, Annahmen. „Ofen hineinstellen“ sucht den besten Platz an der Wand; „Platz schaffen“ räumt Möbel weg, die näher als 40 cm stehen.
- **Die sechs neuen Häuser** (Schäferwagen, Jurte, Rundhaus, Teehaus, Baumhaus, Fass-Sauna) rechnen mit ihrem eigenen Aufbau und ihrem eingebauten Ofen. Statt „Dämmen mit einem Klick“ steht da,
  was bei ihnen hilft; Teehaus und Baumhaus gelten als Platz für die warme Zeit.
- **Gedämmte Häuser sind innen verschalt** (Wände, Giebel, Dachschräge) statt mit offenen Ständern. Hat ein Raum schon eine Innenverkleidung, bleibt sie.
- **Die Öfen brennen:** Holz einlegen, anzünden, nachlegen; weiche Flammen hinter der Scheibe, warmes Licht, Knistern, Rauch aus dem Schornstein. Ein Ofen aus der Einrichtung zählt beim Heizen mit.
- **Bauanleitung** für jedes Gerät („Zuschauen“, „Selbst bauen“). Steht das Gerät in einem Haus, zeigt es beim Zuschauen nur Boden und Möbel, danach ist alles wieder da – bei geplanten Häusern
  ebenso wie bei Bungalow, Holzhaus und Waschhaus. Die Leute gehen über diesen Boden und um die Möbel herum. Das Feuer brennt erst im letzten Schritt.
- **Holzlager:** Der Holzhausen sagt, wie viele Raummeter er fasst und wie lange sie trocknen müssen.
- **Sonne durchs Glas** zählt als Wärme mit, warmes Wasser aus dem Feuer kostet Holz.

![Ein geplantes Blockbohlenhaus an einem Januarabend, der Ofen brennt](natur-waerme/winterabend.jpg)

![Innen: gedämmt und verschalt, das Rohr geht zwischen zwei Sparren durchs Dach](natur-waerme/stube.jpg)

![„Wärme“ beim Bungalow von heute, mit 16 cm Holzfaser gerechnet](natur-waerme/januarmorgen.jpg)

## Technik

| Datei | Inhalt |
|---|---|
| `vs/vs_waerme_haus.js` `VSWHAUS` | Wärmeverlust aus Maßen und Aufbau (DIN EN ISO 6946, DIN EN 12831), Dämmung, Taupunkt (Glaser), Aufheizen (Ofen, Luft, Innenhaut als drei Speicher), Auskühlen |
| `vs/vs_waerme_arten.js` `VSWART` | dasselbe für Häuser mit eigenem Aufbau (`T.ganz`), dazu eingebauter Ofen, was hilft, wo das Rohr hinausgeht. Ein unbekanntes Haus rechnet mit seinem Kasten |
| `vs/vs_waerme_holz.js` `VSWHOLZ` | Heizwerte, Raummeter, Trocknen, Arbeitszeit, Ertrag der Klinge |
| `vs/vs_waerme.js` `VSWAERME` | Geräte, die Stunde für den Kern (`start`, `rechne`, `pruefe`), `hausjahr` für ein Gebäude |
| `vs/vs_waerme_bau.js` `VSWBAU` | das Aussehen, die Zuluft, die Innenschalung |
| `vs/vs_waerme_werk.js` `VSWWERK` | Bauschritte in Worten |
| `vs/vs_waerme_ort.js` `VSWORT` | Boden, Mündung, Flächen aus dem Gebäude; Höhe und Neigung von Dach und Decke und die Sparren aus den Teilen, aus denen es gebaut ist (`GBAU.changed`) |
| `vs/vs_produkte_waerme.js` | Produkte mit Preis, Datum und Quelle |
| `gg/gg_waerme.js` `GGWAERME` | Abschnitt „Wärme“, Feuer, das Aufklappen der Häuser beim Zuschauen |

Das Jahr rechnet Stunde für Stunde mit dem Wetter des Kerns. Die Temperatur im Haus läuft mit: Wer in ein kaltes Haus kommt, heizt es erst auf; nachts bleibt nur Glut (35 % der Leistung), ein
Speicherofen gibt weiter. Aufheizen in den ersten drei Stunden zählt nicht als Mangel. Die Flammen sind die aller Feuer im Garten (`GGSCHEIN.frei`).

**Quellen:** Thüringer Feuerungsverordnung vom 10.8.2009, zuletzt geändert 16.6.2021, im Wortlaut gelesen am 23.12.2026: § 3 Verbrennungsluft (eine Öffnung von 150 cm² ins Freie oder zwei von 75 cm²),
§ 4 (7) 40 cm zu Brennbarem oder unter 85 °C, § 4 (8) Platte 50 cm vor und 30 cm neben der Feuerraumöffnung, § 9 (1) Mündung 40 cm über First, 80 cm bei weicher Bedachung. 1. BImSchV § 19 (Mündung).
LWF-Merkblätter 12 (Heizwerte) und 20 (Trocknen, Spalten), Händlerseiten in `vs_produkte_waerme.js`.

**Annahmen:** Aufbau der Wände von Bungalow, Holzhaus und Waschhaus (Bretter ohne Dämmung), Luftwechsel, Stunden je Raummeter, Zuwachs 8 Festmeter je Hektar und Jahr auf 2,3 ha, ein Drittel davon
Brennholz, Größe des Ofens im Bungalow (5 kW), mehrere Gewichte und Wirkungsgrade (steht am Produkt), Kleinmaterial, 75 € für das Zuluftrohr. Was die Feuerstätte darf, sagt am Ende der
Bezirksschornsteinfeger; das steht auch in den Bauschritten.

## Kosten

Ein Ofen: 8–14 Zeichenaufrufe, 1 100–3 700 Dreiecke. Holzhausen: 6 Aufrufe, 14 000 Dreiecke. Keine neuen Lichter (das geliehene Gartenlicht), kein eigenes Shader-Programm: Flammen und Rauch sind die
gemeinsamen. Nichts läuft, solange kein Gerät im Entwurf steht.

## Zusammenführen: was der Zweig enthält

`feat/natur-waerme` enthält `feat/natur-v24` (Versorgung auf V23c) und lässt sich ohne Überschneidung dorthin zurückmischen. Neu gegenüber V24:

- Der Schornstein sitzt im Dach (oben, erster Punkt unter „Ein Ofen passt sich dem Gebäude an“). Vorher war der Blechkragen waagerecht und kam bei geneigten Dächern innen durch die Bretter.
- Rundhaus und Jurte: Das eingebaute Ofenrohr endet hoch genug (`gb_haus_rundhaus.js`, `gb_haus_jurte.js`).
- Der neueste Stand von `feat/natur-strom` (b4df0f07e).
- Das Feuerlicht bleibt im Haus: Von außen stand es rot auf dem Schnee hinter der Wand (`garden/garten_in.js`: `aussen` an der Lampe, `gg_feuer.js`, `gg_waerme.js`).
- `natur_waerme` läuft ohne die weite Landschaft (`nogeo=1`): 50 statt 85 Sekunden, 0,7 GB weniger.

## Für den Lead

**Beim Mischen zu beachten** (in diesem Zweig schon gelöst):
- `gg/gg_feuer.js`: Der neue Rauch (natur-verweilen) nahm `l.B.innen.raum.zf`. Ein Ofen der Versorgung hat kein `B.innen`; beim ersten Rauch gäbe es eine Ausnahme. Jetzt überall `raum(l)`.
- `gbau/gb_bau.js`: Die Versorgung gibt auch `K.stab` eine Phase. Stäbe, die ihre Phase selbst nennen (Scheite der Feuerstelle aus natur-aussen, Jacke aus natur-budget), behalten sie; sonst
  meldet `garten_werk` „hängt in der Luft“.
- Die Versorgung öffnet sich über „Werkzeuge“ (natur-ordnung); die Tests klicken mit `lib.werkzeug`.

**Gesehen, nicht angefasst:** Der Hinweis „Auch was heute im Garten steht, lässt sich verändern …“ liegt beim ersten Öffnen über dem Fenster „Werkzeuge“ und verdeckt vier Einträge.

**Kleine Stellen in Dateien anderer:** `gb_3d.js` (Materialien `vsw_*`; `boden()`: ein Ofen im Haus wird nicht zweimal auf den Boden gehoben), `gb_werk.js` (`pruefe`: Boden des Hauses, `o.zb`),
`gb_bau.js` (`innenhaut` nach der Einrichtung), `gb_katalog.js`, `gb_modus.js` (`VSWORT.passe` in `changed`), `gb_regeln.js`, `gb_mehr_versorgung.js` (Kartenbild je Gerät), `gg_feuer.js` (`raum`, `drin`), `garden/garten_in.js` (`aussen`),
`gg_schau.js`, `gg_schau_kern.js`, `gg_schau_rein.js` (`innen`: der Boden des Hauses, in dem das Gerät steht), `gg_versorgung_ort.js` (Abstand zur Wand aus `vs.abstand`), `modules.txt`, `shell/parts.txt`.
Reihenfolge in `modules.txt`: `vs/`-Dateien vor dem Katalog, nur `vs_waerme_ort.js` nach `gb_bau`.

**Geänderte Tests:** `garten_masse` (ein Gerät mit fester Größe hat keine Griffe), `gbau` (eine Leitung ist keine freie Fläche), `garten_versorgung` (Knopf unter „Werkzeuge“), `tools/garten/bilder.py`
(bei kleinen Geräten Gras weg, längere Brennweite, Schwelle 0,9).

## Noch offen

- Die Sauna im Haus rechnet mit einem festen Ofen (13 kW); wer einen anderen will, kann ihn noch nicht wählen.
- Holz aus dem Spiel (gefällte Stämme der Klinge) wandert noch nicht in den Holzhausen; beides rechnet nur mit denselben Zahlen.

## Tests

`viz3/test/unit/natur_waerme.test.mjs` (15), `viz3/test/natur_waerme.py` (19 Prüfungen: Ofen und Dämmung mit einem Klick, Rohr zwischen den Sparren, Feuer und sein Licht, Zuschauen im
geplanten Haus und im Holzhaus, alles wieder zu).

Stand 23.12.2026, 06:55, auf `feat/natur-v24` 8b7d966b4 (V24-Kandidat), auf dem eigenen Rechner: `natur_waerme` 19 von 19, `garten_innen` 24 von 24, `natur_strom_anlage` 27 von 27, `garten_versorgung` 36 von 36 (mit `nogeo=1`: Mit der weiten
Landschaft braucht die Seite im Software-Renderer über 7 GB, dann beendet der 8-GB-Rechner den Grafikprozess).

Lauf 51257794820 (8691d2b5f): `natur_waerme` und `natur_strom` grün. Rot: `natur_strom_anlage` 24 von 27 – einmal zeigte das Messgerät noch auf den vorigen Punkt (hier zweimal nicht nachstellbar), und zwei
Programme des Bachufers zählten mit (Zählung berichtigt). `smoke`: ein Zeittest des Platz-Finders über 150 ms (`garten_zonen`, langsamer Rechner).
