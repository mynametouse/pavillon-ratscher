# Englisch: die zweite Sprache (`viz3/src/grund/sprache/`)

Das Programm bleibt deutsch: Es denkt, vergleicht und speichert deutsch. In Englisch übersetzt eine Schicht über der Seite jeden Text auf dem Weg zum Bildschirm, bevor der Browser ihn zeichnet.
Niemand muss dafür etwas an seinen Dateien ändern. Der deutsche Satz ist der Schlüssel, Lücken heißen `{0}` oder wie in `T('…')`.

- **Umschalten:** Knopf „English“ im Kopf der kleinen Seiten und im Menü (☰) des 3D-Gartens, ohne Neuladen, hin und zurück. Oder `?sprache=en`. Gemerkt unter `gp-sprache`. Ohne Wahl gilt immer Deutsch, egal was der Browser spricht.
- **Deutsch kostet nichts:** rund 25 kB Programm im Kopf jeder Seite, keine Tabelle, kein Beobachter. Englisch lädt eine kleine Tabelle (15 kB gepackt), der 3D-Garten dazu eine große (rund 1 MB gepackt).

| Datei | Aufgabe |
|---|---|
| `sprache/uebersetzer.js` UEBERSETZER | rein: Text → Englisch. Ganzer Satz, Satz mit Lücken, sonst zerlegt (Sätze, Punkte, Kommas, „und“, Artikel); Zahlen, Datum, Uhrzeit, Euro englisch. Lange Texte liest `reihe()` als Kette der längsten Stücke, die die Tabelle wörtlich kennt: ein Pflanzentext in 0,2 statt 8 ms, und Aufzählungen, deren Glieder selbst Kommas und ein „und“ haben, gehen auf |
| `sprache/sprache.js` SPRACHE | die Schicht: Texte, `title`, `placeholder` …, Auswahllisten, Schrift in Bildern (canvas), Rückfragen, Druckfenster, Textdateien, Zwischenablage; der Knopf |
| `sprache/finger.js` FINGERWORT | rein, bis auf `an()`: dieselben Texte für ein Gerät, das nur Finger kennt („Klick“ → „Tipp“, *click* → *tap*). Der Schlüssel bleibt der Satz aus dem Programm: Deutsch liest es die fertige Seite, Englisch erst nach dem Übersetzen |
| `sprache/masse.js` MASSE | rein: Maße und Währung nach dem Land des Grundstücks (`GRUNDSTUECK.ort.land`), nur auf Englisch: USA in Fuß, Zoll, Gallonen, Pfund, °F und Dollar; Pfund, Franken, Kronen … nur der Preis. Eingabefelder bleiben in Metern und Euro |
| `sprache/en/*.json` | die Tabellen, ein Satz je Zeile, in der Reihenfolge des Programms (`klein`: die kleinen Seiten, `klima`: Boden, Wetter, Baurecht; `woerter`: von Hand, was das Programm aus Stücken zusammensetzt) |
| `viz3/extra/planer-englisch/` | Werkzeuge: `sammeln.mjs` (welche Sätze gibt es, welche fehlen), `einpflegen.mjs` (Übersetztes aufnehmen), `bauen.mjs` (vom Bauen gerufen), `ohne.json` (sieht niemand) |
| `viz3/planer/naht_englisch.py` | Platz für den Knopf im Menü des 3D-Gartens; die Suche der Bibliothek kennt auf Englisch auch die englischen Namen |

## Neue Sätze nachziehen

```bash
bash viz3/planer/bauen.sh viz3/dist/planer
node --no-warnings viz3/extra/planer-englisch/sammeln.mjs                     # wie viele fehlen, je Datei
node --no-warnings viz3/extra/planer-englisch/sammeln.mjs --teile /tmp/blatt  # Arbeitsblätter: Nummer TAB Deutsch TAB was in die Lücken kommt
# /tmp/blatt/<name>.tsv schreiben: Nummer TAB Englisch („-“: sieht niemand)
node --no-warnings viz3/extra/planer-englisch/einpflegen.mjs /tmp/blatt       # prüft Lücken und Marken, sortiert ein
```

Einzelnes von Hand: `einpflegen.mjs datei.json` mit `{ "Deutsch": "English" }`; steht der Satz so nicht im Programm, kommt er in `woerter.json`. **`einpflegen.mjs --ordne` bitte nicht:** Es wirft auch Sätze weg, die das Programm erst beim Laufen zusammensetzt. Ein Satz ohne Englisch bleibt auf Deutsch stehen und liegt in `SPRACHE.offen`. Britische Schreibweise, einfach und freundlich, Pflanzen mit dem üblichen britischen Namen.

**Was `--liste` nicht zeigt:** Kurze Stücke rund um eine Lücke („{n} von {alle}“, „rund {0}“, „{0} m breit“) hält das Werkzeug für Programm. `sammeln.mjs --luecken` zeigt sie mit dem Englisch, das die Seite daraus macht, jede Lücke mit einer 3 gefüllt. Einmal durchlesen, sobald viele neue Texte dazugekommen sind: „3 from 3“ fällt nur dort auf.

**Wie die Schicht einen Satz zusammensetzt**, wenn er nicht als Ganzes in der Tabelle steht: Von allen Sätzen mit Lücken gewinnt der, der am meisten selbst sagt; eine Lücke, die über ein Satzzeichen reicht, hat meist zu viel genommen und zählt weniger. Passt keiner, wird an Punkt, Doppelpunkt, Komma und „und“ geteilt. Zwei Lücken nebeneinander: Eine Zahl nimmt ihre Einheit mit. Eine Überschrift mit ihrer Summe dahinter („Teich und Bach<span>930 €</span>“) wird als Überschrift und Summe gelesen, nicht als ein Satz.

**Die Suche der Bibliothek** kennt auf Englisch die englischen Namen und Gruppen (`naht_englisch.py`) und Alltagswörter, die auf keiner Karte stehen (`ENGLISCH` in `gg/gg_ordnung.js`: „letterbox“, „rain barrel“, „climbing frame“). „garden“ vor einem Wort zählt nur, wenn eine Karte so heißt.

## Für andere Pakete

- Nicht übersetzen (Namen, die jemand gewählt hat): `translate="no"` am Element. Straßennamen auf der Karte bleiben von selbst.
- Text, der in ein Eingabefeld geschrieben wird: `window.SPRACHE ? SPRACHE.u(text) : text`. Felder fasst die Schicht nicht an.
- Nach dem Umschalten kommt am Fenster das Ereignis `sprache` (für Bilder mit Schrift, die neu gemalt werden müssen).
- Zwei Wörter, ein Schlüssel: „Schwalbenschwanz“ ist Falter und Holzverbindung, „Birnen“ sind Obst und Leuchtmittel. Dann im deutschen Satz genauer werden; für die Beschriftungen des 3D-Gartens macht das `naht_englisch.py` (aus „Birnen“ wird dort „Glühbirnen“, aus dem Reiter „Platz“ „Wo es passt“, aus „Stufen“ am Filter „Filterstufen“).
  Wer ein einzelnes Hauptwort neu auf den Schirm bringt, schaut nach, was es auf Englisch schon heißt (`grep '^"Mulde"' viz3/src/grund/sprache/en/*.json`): Die Bodenmulde hieß einen Tag lang „Barrow tray“, der Tonboden „Sound“.
- Pflanzentexte sammelt `sammeln.mjs` so, wie der Planer sie zeigt: nach `naht_worte.py` und nach `STANDORT.WORTE` (`klima/standort.js`).

## Testen

```bash
node --no-warnings --test viz3/test/unit/planer_englisch.test.mjs
bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_englisch planer_englisch_3d:weg
```

`planer_englisch_3d` läuft ohne Vögel und nach den ersten Bildern mit stehendem Bild (`FREEZE`): sonst wartet auf Rechnern ohne Grafikkarte jede Abfrage auf das nächste Bild. `planer_englisch_3d:alles` öffnet jedes Ding, jede Pflanze, jede Liste und schreibt nach `out/planer_englisch_3d/offen.json`, was noch deutsch ist. `:weg` schreibt jede Zeile, die ein Besucher sieht, einmal nach `out/planer_englisch_3d/gesehen.txt`: Das liest sich in zehn Minuten durch, und falsche Bedeutungen fallen nur so auf. Fehlende Sätze sind nur auf dem Zweig `planer/englisch` ein Fehler, anderswo erst ab 40. Auf GitHub läuft auf `planer/englisch` nur die Schicht selbst (`viz3/extra/planer-englisch/tests.txt`), die ganzen Seiten stehen in `viz3/planer/tests.txt`.

## Fehlt

- Stimmen: Sie sprechen deutsch.
- Die Wechselkurse in `masse.js` sind die Referenzkurse der EZB vom 18.12.2026 und stehen fest im Programm; neben den Preisen steht der Kurs mit Tag. Die Preise selbst sind Richtwerte für Deutschland.
- Der Assistent setzt heute immer `land: 'DE'` (`grund/karte/grenze.js`). Sobald er das Land eines Grundstücks im Ausland einträgt, gelten dort dessen Maße und Währung von selbst.
