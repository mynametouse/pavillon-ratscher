# Wärme: Öfen, Brennholz, Dämmung (Versorgung, Teil `waerme`)

Falko, 22.12.2026, 23:32: „Wir haben auch Holz aus dem Wald, oben aus der Klinge, also diese ganze Infrastruktur, um möglichst in eigentlich allen Jahreszeiten sich aufhalten zu können …“
Auftrag: `docs/plans/auftraege/versorgung-gemeinsam.md`, Teil `waerme`. Branch `feat/natur-waerme` (enthält `feat/natur-versorgung`).

## Was neu ist

- **Regal „Versorgung“, Gruppe Wärme, elf Dinge:** Kaminofen in vier Modellen (Stahl, klein, Guss, Speicherofen), Speicherofen mit Kachelbank, Holzherd, Badeofen, Ofen mit
  Wassertasche, Holzkessel, Pufferspeicher, Raketenofen, Holzhausen (runder Brennholzstapel), Dämmung als aufgeschnittenes Wandstück, Kohlenmonoxid-Melder.
- **Ein Ofen passt sich dem Gebäude an.** Er steht auf dessen Boden, bekommt Funkenschutzplatte, Hitzeschutzblech, Rauchrohr und gedämmten Schornstein durch genau dieses Dach; die Mündung
  liegt 40 cm über dem First. Das gilt für geplante Häuser, Bungalow, Holzhaus und Waschhaus.
- **Eigenschaften → „Wärme“** bei jedem geschlossenen Gebäude: ein Januarmorgen als Kurve („1,2 Stunden bis 18 Grad“), wo die Wärme hingeht (Balken), Dämmen mit einem Klick, Holz im Jahr, was
  bei Frost zu tun ist, Annahmen. „Ofen hineinstellen“ sucht den besten Platz an der Wand; „Platz schaffen“ räumt Möbel weg, die näher als 40 cm stehen.
- **Gedämmte Häuser sind innen verschalt** (Wände, Giebel, Dachschräge) statt mit offenen Ständern.
- **Die Öfen brennen:** Holz einlegen, anzünden, nachlegen; Feuer hinter der Scheibe, warmes Licht, Knistern, Rauch aus dem Schornstein.
- **Bauanleitung** für jedes Gerät („Zuschauen“, „Selbst bauen“). Steht das Gerät in einem geplanten Haus, zeigt das Haus beim Zuschauen nur seinen Boden, danach ist alles wieder da.
  Die Leute gehen über diesen Boden und um die Möbel herum; was an Wand und Decke hängt, ist so lange weg.
- **Holzlager:** Der Holzhausen sagt, wie viele Raummeter er fasst und wie lange sie trocknen müssen.
- **Sonne durchs Glas** zählt als Wärme mit, warmes Wasser aus dem Feuer kostet Holz.

## Technik

| Datei | Inhalt |
|---|---|
| `vs/vs_waerme_haus.js` `VSWHAUS` | Wärmeverlust aus Maßen und Aufbau (DIN EN ISO 6946, DIN EN 12831), Dämmung, Taupunkt (Glaser), Aufheizen (Ofen, Luft, Innenhaut als drei Speicher), Auskühlen |
| `vs/vs_waerme_holz.js` `VSWHOLZ` | Heizwerte, Raummeter, Trocknen, Arbeitszeit, Ertrag der Klinge |
| `vs/vs_waerme.js` `VSWAERME` | Geräte, die Stunde für den Kern (`start`, `rechne`, `pruefe`), `hausjahr` für ein Gebäude |
| `vs/vs_waerme_bau.js` `VSWBAU` | das Aussehen, die Innenschalung |
| `vs/vs_waerme_werk.js` `VSWWERK` | Bauschritte in Worten |
| `vs/vs_waerme_ort.js` `VSWORT` | Boden, Dach, Mündung, Flächen aus dem Gebäude (`GBAU.changed`) |
| `vs/vs_produkte_waerme.js` | Produkte mit Preis, Datum und Quelle |
| `gg/gg_waerme.js` `GGWAERME` | Abschnitt „Wärme“, Feuer |

Das Jahr rechnet Stunde für Stunde mit dem Wetter des Kerns. Die Temperatur im Haus läuft mit: Wer in ein kaltes Haus kommt, heizt es erst auf; nachts bleibt nur Glut (35 % der Leistung), ein
Speicherofen gibt weiter. Aufheizen in den ersten drei Stunden zählt nicht als Mangel.

**Quellen:** Feuerungsverordnung (Muster: § 3 Luft 4 m³ je kW, § 4 (7) 40 cm, § 4 (8) Platte 50/30 cm), 1. BImSchV § 19 (Mündung, gelesen 23.12.2026), LfL-Merkblatt 12 (Heizwerte),
LWF-Merkblatt 20 (Trocknen, Spalten), Händlerseiten in `vs_produkte_waerme.js`.

**Annahmen:** Aufbau der Wände von Bungalow, Holzhaus und Waschhaus (Bretter ohne Dämmung), Luftwechsel, Stunden je Raummeter, Zuwachs 8 Festmeter je Hektar und Jahr auf 2,3 ha, ein Drittel davon
Brennholz, Größe des Ofens im Bungalow (5 kW), mehrere Gewichte und Wirkungsgrade (steht am Produkt), Kleinmaterial. Die Thüringer Fassung der Feuerungsverordnung habe ich nicht im Wortlaut gelesen.

## Kosten

Ein Ofen: 8–14 Zeichenaufrufe, 1 100–3 700 Dreiecke. Holzhausen: 6 Aufrufe, 14 000 Dreiecke. Keine neuen Lichter (das geliehene Gartenlicht). Nichts läuft, solange kein Gerät im Entwurf steht.

## Geänderte Tests

- `garten_masse`: Ein Gerät mit fester Größe hat keine Griffe (0 statt 2 oder 8).
- `tools/garten/bilder.py`: bei kleinen Geräten Gras weg, längere Brennweite, Schwelle 0,9.

## Noch offen

- `GBWERK.pruefe` meldet bei Öfen auf einem erhöhten Hausboden „hängt in der Luft“: Die Prüfung kennt nur den Erdboden (`ruht` in `gb_werk.js`). Der Film läuft trotzdem.
- Die Thüringer Feuerungsverordnung im Wortlaut gegen die Muster-Fassung prüfen.

## Für den Lead

Kleine Stellen in Dateien anderer: `gb_3d.js` (Materialien `vsw_*`), `gb_bau.js` und `gb_katalog.js` (`innenhaut`), `gb_modus.js` (`VSWORT.passe` in `changed`), `gb_mehr_versorgung.js`
(Kartenbild je Gerät), `gg_feuer.js` (`raum`), `gg_schau_rein.js`, `gg_schau_kern.js`, `gg_schau.js` (`innen`: der Boden des Hauses, in dem das Gerät steht), `gg_versorgung_ort.js` (Abstand zur Wand aus `vs.abstand`), `modules.txt`, `shell/parts.txt`.
Reihenfolge in `modules.txt`: `vs/`-Dateien vor dem Katalog, nur `vs_waerme_ort.js` nach `gb_bau`.

## Tests

`viz3/test/unit/natur_waerme.test.mjs`, `viz3/test/natur_waerme.py`.

Stand 23.12.2026, 01:55, nach dem Zusammenführen mit Strom und Wasser: Einzeltests 971 von 971, `natur_waerme` 10 von 10, `garten_schau` 20 von 20, `garten_versorgung` 27 von 27 (eigener Rechner).
