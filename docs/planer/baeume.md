# Paket C: Bäume und Hecken im Luftbild, Schritt 3 „Das habe ich gefunden“

Ordner `viz3/src/grund/baeume/`. Probe ohne Netz: `…/planer/probe/baeume.html?garten=1` (erfundene Gärten 1, 2, 3 …). Tests: `viz3/test/unit/planer_baeume_finde.test.mjs` (Finden), `planer_baeume_funde.test.mjs` (Liste dahinter),
`viz3/test/planer_baeume.py` (Bedienung mit Maus und Tasten).

## Aufruf

```js
BAEUME.finde(bild, { infrarot, haeuser, grenze }); // bild wie von karte.bild(); → [{ typ: 'baum' | 'strauch' | 'hecke', x, y, krone | linie, breite, hoehe, sicher, quelle: 'luftbild' }]
BAEUME.krone(bild, x, y, { typ }); // → { x, y, krone, hoehe } | null: die Krone unter einem Klick
FUNDE.baue(el, karte, paket, { fertig(paket), bild, monat, finde }); // → { paket(), gesucht, suche(), waehle(id), zustand(), weg() }
MUSTER.garten(nr, { kahl, rauschen }); // → { bild, paket, wahrheit, sonne }: erfundenes Luftbild mit bekannter Wahrheit
```

`sicher` unter 0,5 heißt „nicht sicher“ und wird gestrichelt gezeichnet. `hoehe` ist nur aus der Krone geschätzt (`geschaetzt: true` im Paket).

## Aufbau

| Datei | Was |
|---|---|
| `baeume_finde.js` | `BAEUME`: Bild → Felder → „Laub“ je Pixel → Kronen → mit Hecken abgleichen |
| `baeume_hecken.js` | `HECKEN`: Bänder in 24 Richtungen, Enden anpassen, Stücke verbinden |
| `baeume_raster.js` | `RASTER`: glätten, mitteln, halbieren |
| `baeume_muster.js` | `MUSTER`: erfundene Gärten von oben, mit Sonne, Schlagschatten, Rauschen; auch als Infrarotbild und mit kahlen Bäumen |
| `funde.js`, `funde_stil.js` | `FUNDE`: Seitenleiste und Zeichnung auf der Karte |
| `funde_rein.js` | `FUNDEREIN`: die Liste ohne Seite, mit Rückgängig; Arten, Maße, Einrasten |
| `musterkarte.js` | Karte ohne Netz für Probe und Test, dieselbe Schnittstelle wie `KARTE` |

## So wird gefunden

Kein gelerntes Modell und kein fremder Code, nur Rechnen. Drei Stufen, jede mit einer kurzen Liste von Gewichten (Zahlen im Quelltext):

1. **Laub je Pixel** (17 Merkmale): wie grün, wie körnig in alle Richtungen, wie dunkel, auf welcher Seite es dunkel ist. Körnigkeit ist der kleinere Eigenwert des Strukturtensors: Eine Dachkante oder ein Schattenrand ändert sich nur quer zu sich und zählt nicht, Blätter ändern sich überall.
2. **Kronen** (14 Merkmale, Radius 0,55 bis 8,2 m): innen Laub, außen keins, hell gewölbt, Schatten dahinter, ein Rand ringsum. Danach sucht `anpassen` den Rand in 24 Richtungen und legt den Kreis hinein.
3. **Hecken** (19 Merkmale): ein Band, das laubiger ist als beide Seiten, mindestens gut doppelt so lang wie breit, nicht aus Kronen zusammengesetzt, nicht am Dach entlang. An der Grenze zählt es etwas mehr.

Die **Richtung der Schatten** steht in keinem Bild dabei. `schatten` probiert sieben Richtungen: Wo sehen die Kronen am sichersten aus, auf welcher Seite von Laub und bekannten Dächern ist es dunkel? Angenommen wird nur, dass Schatten ungefähr nach Norden fallen (geflogen wird um Mittag).

## Wie gut

Stand 27.12.2026, Schattenrichtung aus dem Bild gelesen. „Sicher“ heißt `sicher` ab 0,5.

| Bilder | Bäume gefunden, sicher | mit den unsicheren | sichere, die stimmen | Hecken gefunden |
|---|---|---|---|---|
| Schlosspark und Englischer Garten in Meiningen, vier Ausschnitte, 81 Bäume von Hand markiert | 56 % | 79 % | 88 % | keine da |
| 16 erfundene Gärten | 69 % | 75 % | 100 % | 87 % |

In den Parks stehen die Kronen dicht an dicht; dort werden oft zwei zu einer. Im erfundenen Garten liegt der Durchmesser im Mittel 9 % daneben, die Mitte 36 cm. 150 × 150 m bei 20 cm brauchen rund zwei Sekunden, eine Krone unter dem Klick wenige Millisekunden.

Die Gewichte sind an von Hand markierten Ausschnitten des Thüringer Luftbilds (© GDI-Th, CC BY 4.0, Flüge im Mai und im Sommer) und an erfundenen Gärten angepasst (logistische Regression). **Offen und ehrlich:** Andere Länder, andere Kameras, kahle Bäume im April und Infrarot sind noch nicht an echten Bildern gemessen.

## Bedienung

- Ein Klick wählt, ✓ und ✕ stehen am Ding. Rand ziehen ändert die Krone, Mitte ziehen versetzt, Pfeile schieben 10 cm (mit Umschalt 1 m). Noch ein Klick auf Gewähltes nimmt das nächste darunter.
- Enter: stimmt. Entf: weg. Beides geht weiter zum nächsten Unsicheren. Esc bricht ab, auch mitten im Ziehen. Strg+Z und Strg+Y.
- Ein Werkzeug bleibt in der Hand. Baum und Strauch: Klick (Größe aus `BAEUME.krone`) oder aufziehen; ein Klick auf einen vorhandenen bestätigt ihn.
- Hecke, Zaun, Weg: Klick für Klick, Doppelklick beendet. Bei Hecke und Zaun nimmt ein Doppelklick auf eine Grenzseite die ganze Seite. Punkte rasten an Ecken, Enden und Grenze ein.
- Schuppen: 3 × 2,5 m, parallel zur nächsten Wand oder Grenze, mit Ecken und Drehgriff.
- Amtliche Häuser lassen sich nur bestätigen, entfernen und in Dach und Höhe ändern.
- Ohne Luftbild geht alles von Hand. Gewartet wird höchstens 25 s, danach auf Infrarot höchstens 6 s.

## Was im Paket landet

- Sicheres in `bestand`, Unentschiedenes in `offen`, Entferntes in `entfernt: [{ typ, x, y }]`, Bäume der Nachbarn ab `sicher` 0,5 in `umgebung.baeume`.
- Ein Stamm bis 1 m außerhalb der Grenze zählt als eigener.
- Beim zweiten Durchgang wird Unbestätigtes aus dem Luftbild ersetzt; Bestätigtes und Entferntes bleibt. Ein Baum aus Karte und Foto wird einer, mit der Krone des Fotos.
- Arten heißen deutsch (`apfel`, `birke`, `laubbaum` …). `FUNDEREIN.baumart(art)` nennt die Art des heutigen Planers.

## Fallen

- Die Karte muss auch nicht verbrauchte `pointerup` an die Schicht geben, daran erkennt sie den Klick.
- `BAEUME.krone` läuft auch beim Schweben. Nach `finde` auf demselben Bild nutzt sie dessen Felder; vorher rechnet sie 40 m um den Klick.
- Die Streuung der Helligkeit taugt nicht als Maß für Laub: Sie leuchtet an jeder Kante.
- `GBFORM.band` ist für weiche Wege. Hecken mit Ecken zeichnet `FUNDEREIN.streifen`.
- Der Browser-Test nimmt mit `?finder=wahrheit` die Wahrheit als Vorschlag, damit er die Seite prüft und nicht den Finder. Er erwartet in Garten 1, dass von den Dingen Nummer 1, 5, 9 und 13 der `wahrheit` mindestens drei im Grundstück stehen.
