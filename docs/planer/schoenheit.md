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
- Beschriftungen im 3D-Garten: `viz3/shell/css/ruhig.css` schreibt die kleinen Überschriften der Fenster so, wie man schreibt, in der Textschrift und mindestens 12 px groß, statt in Schreibmaschinen-Großbuchstaben mit 10,5 px. Es gilt nur, wo die Seite `<html data-look="ruhig">` sagt (`bauen3d.py`).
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

## Wege, Höfe und Terrassen von heute

Das gemalte Bodenbild (`grund/welt/boden_bild.js`) hat rund acht bis dreizehn Bildpunkte je Meter, von der Terrassentür aus war eine Terrasse damit ein cremefarbener Fleck. Seit 28.12.2026 liegt darauf, was es ist:

- `grund/welt/belag_rein.js` wählt aus: auf dem eigenen Grundstück alles, was das Paket an Wegen und Flächen kennt; ringsum (bis 75 m) nur in erfundenen Gärten, denn auf echtem Land liegt dort das Luftbild. Wiese und Rasen zeichnet weiter der Boden.
- Umrisse, Bordsteine und Ränder macht `grund/bau/` (`BAUBODEN.netz` mit `gitter: BAUGITTER.fremd(…)`), genau auf den Dreiecken des Bodens, 2 bis 7 cm darüber. Wo der Boden geformt wird (`boden:geformt`), wird neu gelegt.
- `grund/welt/belag_stoff.js` ist ein Material mit einem Programm für alle zehn Arten. Steine und Fugen sind gerechnet, das Korn kommt aus den Fotos, die der Boden ohnehin trägt: kein Bild mehr auf der Karte, ein Zeichenaufruf, 10.000 bis 40.000 Dreiecke. **Achtung:** Die Fotos des Bodens kommen erst nach dem ersten Bild. Ein Shader muss darum das Objekt `DETAIL.U` nehmen, nicht `{ value: DETAIL.tex }`, sonst bleibt alles grau.
- Darunter malt `boden_bild.js` 14 cm schmaler und in der Farbe des Belags, damit kein heller Rand hervorschaut.

## Grenze im Vogelblick

`grund/welt/grenzlinie.js` legt die Grenze als feine Strichlinie auf den Boden, in Farbe und Takt wie im Plan. Sie ist von überall gleich breit und nur im Vogelblick des Gartenmodus zu sehen, nicht zu Fuß, nicht in „Genießen“ und nicht auf Fotos oder im gedruckten Gartenplan (`GAME.shot` lässt sie weg; für ein Bild mit Linie also `page.screenshot`). Ihr Programm entsteht erst nach dem ersten Bild, denn dort sind nur 57 erlaubt (`planer_tempo`).

## Karten der eigenen Häuser im Regal „Heute“

Jedes Haus des Pakets zeigt auf seiner Karte sich selbst: den Ausschnitt aus dem Luftbild mit seinem Umriss, ohne Foto den Ausschnitt aus dem kleinen gezeichneten Plan (`LUFTWELT.umriss(id)`, `GGLUFT.ausschnitt(r, id)`). Vorher stand dort für jedes Haus dasselbe Strichzeichen.

## Was an gemeinsamen Modulen anders ist

| Modul | Änderung | im anderen Garten |
|---|---|---|
| `gbau/gb_modus.js` | Dinge ohne eigene Planfarbe bekommen `#8fbf6a` (vorher `fill="undefined"`, also schwarz) | gleich, nur dieser Fehler ist weg; nichts einzuschalten |
| `grund/tempo/fein.js`, `hoch.js` | ein Foto, das noch wartet, ist hell statt schwarz | läuft dort noch nicht |
| `shell/css/ruhig.css` | ruhige Beschriftungen in den Fenstern des Gartenmodus, größere Namen in der Schnellleiste, „Stimmt hier alles?“ als Karte mit Bild links | nichts, bis `<html>` dort `data-look="ruhig"` bekommt |
| `gg/gg_bibliothek.js`, `gg/gg_luftbild.js` | ein Ding von heute mit `art: 'haus'` bekommt den Ausschnitt auf seine Karte, wie bisher schon die Häuser der Nachbarn | gleich: dort gibt es im eigenen Garten kein solches Ding |
| `grund/bau/bau_linie_teile.js` | die Stirnseiten einer Hecke von fern haben eigene Ecken, das Laub liegt dort quer statt in die Breite gezogen | läuft dort noch nicht |
| `grund/bau/bau_boden.js`, `bau_boden_gitter.js` | `H.gitter`: worauf etwas liegt, kann ein fremdes Netz sein (`BAUGITTER.fremd`) | ohne den Wert wie bisher |
| `grund/formen/formen_rein.js`, `grund/welt/gelaende.js` | geben zusätzlich `fein` und `raster` heraus | liest dort niemand |
| `grund/welt/belag*.js`, `grenzlinie*.js` | neu, siehe oben | laden dort nicht. Die Grenzlinie kennt keinen Ort (sie fragt `GBLAGE.garten` und `KERN.terrain`) und braucht nur einen Platz in der Ladefolge nach `gg/gg_ansicht.js`; `NACHHER` kommt aus `grund/tempo/hoch.js` |
