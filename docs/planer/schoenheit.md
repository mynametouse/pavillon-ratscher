# Aussehen: Seiten, Schrift, Bilder der Startseite

Seit 28.12.2026. Eine Gestaltung für alle Seiten: Startseite („Meine Gärten“), Karte, 3D-Garten.

## Farben und Schrift

| Name in `viz3/planer/stil.css` | Wert | wofür |
|---|---|---|
| `--papier` | `#eceee8` | Seite, Kopf |
| `--grund` | `#f6f7f3` | Flächen, auf denen man etwas tut |
| `--platte` | `#e2e5dd` | Umschalter, Hinterlegtes |
| `--tinte` | `#23241f` | Schrift und der eine dunkle Knopf für den nächsten Schritt |
| `--leise` | `#5f635a` | Nebensätze |
| `--linie`, `--rand` | `#cfd3c8`, `#c9cdc1` | Trennlinien, Ränder |
| `--gelb` | `#ffd24a` | nur die Auswahl auf der Karte |

- Je Ansicht gibt es **einen** dunklen Knopf. Grün und Gelb sind keine Knopffarben.
- Überschriften: Zen Kaku Gothic New, Text: IBM Plex Sans. Beide liegen in `viz3/planer/schrift/` (OFL, `LIZENZ.txt`), keine Seite fragt einen Schriftdienst. `head.html` des 3D-Gartens bekommt sie über `naht_schoenheit.py`.
- Handy: unter 700 px liegt die Karte oben, das Feld darunter. Im 3D-Garten stehen unter 620 px die Knöpfe unten in zwei Reihen (`schale/header.html`).

## Startseite

`grund/ablage/gaerten.js` `willkommen()`: Wer noch keinen Garten hat, sieht den fertigen Garten bei Tag und am Abend und sucht gleich dort seine Adresse (`neu.html#suche=…`). Wer einen hat, sieht seine Gärten; die Beispiele stehen darunter.
Die Bilder in `viz3/planer/beispiele/start/` macht das Programm selbst:

```bash
bash viz3/planer/bauen.sh viz3/dist/planer
bash tools/browser_lock.sh python3 tools/planer/startbilder.py            # alle fünf, gut zwei Minuten
bash tools/browser_lock.sh python3 tools/planer/startbilder.py --nur hang # eins davon
```

Neu aufnehmen, wenn Häuser, Pflanzen, Licht oder Beispiele deutlich anders aussehen. Größe und Schriften prüft `planer_start_bilder.test.mjs`.

## Beispielgärten

`tools/planer/beispiele.mjs` baut sie. `nachbar()` gibt jedem Nachbarhaus Einfahrt, Weg, Terrasse, Beete, Schuppen und Hecke oder Zaun, `gehwege()` den Gehweg. Alles davon steht in `umgebung`; Grenze und Bestand der Beispiele sind unverändert.
Ein Beispiel als Link ist dadurch rund 1.300 bis 1.900 Zeichen lang (vorher 700 bis 1.600).

## Was an gemeinsamen Modulen anders ist

| Modul | Änderung | im anderen Garten |
|---|---|---|
| `gbau/gb_modus.js` | Dinge ohne eigene Planfarbe bekommen `#8fbf6a` (vorher `fill="undefined"`, also schwarz) | gleich, nur dieser Fehler ist weg; nichts einzuschalten |
| `grund/tempo/fein.js`, `hoch.js` | ein Foto, das noch wartet, ist hell statt schwarz | läuft dort noch nicht |
