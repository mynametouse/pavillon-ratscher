# Der Bereich „Werkstatt“ (V44)

Falko, 25.12.2026, 13:06: „… ich glaube, es wäre sinnvoll, wenn es für den Werkstattplan und den Aufbau der Werkstatt und Optimierung der Werkstatt sozusagen extra Bereich gäbe, wo ich meine Werkstatt Stück für Stück
aufbauen kann und optimieren kann.“ 14:34: „… ein stimmiges Gesamterlebniskonzept … mit … stimmiger Steuerung und klaren Funktionen, die gemeinsam gut integriert sind.“ Der ganze Wortlaut: `docs/plans/auftraege/werkstatt-bereich.md`.

## Was man sieht

- **Oben in der Leiste stehen jetzt drei Bereiche: Garten · Werkstatt · Genießen.** Der Knopf „Garten genießen“ unten ist dafür weg. Die Regeln dahinter: `docs/plans/erlebnis.md`.
- **1 Auswählen:** fünf fertige Werkstätten, alle hinten am Südrand, die Garage gehört immer dazu. Ein Klick stellt sie in den eigenen Garten, geliehen: gespeichert wird erst mit „Das ist unsere Werkstatt“. Dazu Ausstattung (Heute,
  Schneller, Mit Fräse), das Ziel (Bretter im Jahr, wie viele Leute, welche Größe), fünf Blicke, „So ist es heute“, Kosten zum Bauen und für Geräte, Minuten und Kosten je Brett, was im Weg ist.
- **2 Hallenplan:** der Grundriss so herum, wie man davor steht (Hof unten, Hecke oben). Drei Ebenen: Weg des Holzes mit Nummern, Lager und Wände, Strom Luft Wärme. Ein Klick auf einen Platz fliegt hin; Dach und Wände sind solange ab.
- **3 Aufbauen:** sechs oder sieben Etappen mit Tagen und Leuten, einzeln oder der Reihe nach; dazu der Halle beim Bauen zusehen (mit Menschen, `gg/gg_schau.js`).
- **4 Arbeiten:** „Vom Block zum Brett“ spielt an den Maschinen dieser Halle, die Wege gehen durch die Tore. Tafel: Minuten, Kosten, Arbeitstage im Jahr für jede Ausstattung.
- **Eigene Stände** lassen sich speichern und wieder aufstellen, auch mit allem, was man seither darin verschoben hat.

| Werkstatt | Halle | Bauen (eigenes Holz und gebraucht … alles neu) | Mit Fräse |
|---|---|---|---|
| Klein anfangen | Unterstand und Garage umgesetzt, Hof davor | 850 … 2.400 € | nein, zu eng |
| Offene Scheune | 9,5 × 5,5 m, vorn und seitlich offen | 3.600 … 8.200 € | ja |
| L-Form mit Hof | 8 × 5,5 m und Hofdach 5,4 × 4 m | 7.900 … 14.300 € | ja |
| Halle mit Giebeldach | 10 × 5,5 m | 6.300 … 12.500 € | ja |
| Lange Halle | 11 × 5,5 m | 6.300 … 12.700 € | ja |

Gerechnet mit der Preisliste des Planers, dazu Garage umsetzen (390 bis 1.060 €), Boden, Ofen, Regale, Verteiler. Die Geräte stehen extra: Schneller 850 bis 1.830 €, Mit Fräse 8.600 bis 10.900 €. Falkos Grenze sind 10.000 € ohne
Maschinen; mit eigenem Holz bleiben alle darunter, ganz neu gekauft nicht.

1.000 Bretter im Jahr (40 × 25 cm, zu zweit, acht Stunden am Tag): heute rund 90 Arbeitstage, Schneller 50, Mit Fräse 30. Gerechnet mit den Zeiten der Fertigung, nicht gemessen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `fert/fert_werkstatt.js` (FWERKST) | Die fünf Werkstätten in den Koordinaten der Gartenzeichnung: Bauten, Garage, Boden, Wände mit Toren, Räume, Umriss, was aufgestellt wird, was an die Wände kommt, der Weg des Holzes |
| `fert/fert_werkstatt_lagen.js` (LAGEN) | Wo jeder Platz steht: je Werkstatt eine Aufstellung mit den Maschinen von heute und eine mit der Fräse. Gefunden durch eine Suche, geprüft im Test |
| `fert/fert_werkstatt_bild.js` (FWBILD) | Der Plan als Zeichnung und die Zeilen daneben |
| `fert/fert_werkstatt_bau.js` (FWBAU) | Die Etappen und was nach jeder steht |
| `gg/gg_werkbereich.js` (GGWB) | Das Fenster, das Zeigen, Übernehmen, Zurücknehmen, eigene Stände (`pav-gg-werkstatt-v1`) |
| `gg/gg_rahmen.js` `bereiche()` | Die drei Bereiche in der Leiste |
| `gg/gg_fertigung_halle.js` `umfeld()` | Der Film kennt jetzt Wände mit Toren (`FWERKST.seiten`) und die leergeräumte Garage als Raum |
| `viz3/extra/natur-werk/dist/werk/*.jpg` | Bilder der Karten, neu mit `natur_werk:bilder` |

Die Koordinaten: x nach rechts, y nach oben, Garagenplatte 0 … 4 × 0 … 4; Richtung w: 0 nach oben, 90 nach rechts. Ein Ding des Planers, das nach w schaut, hat `az = LAGE.az(w + 90)`.

**Eine Werkstatt ändern:** Zahlen in `fert_werkstatt.js` (Bau) oder `fert_werkstatt_lagen.js` (Plätze) anfassen, dann `node --test viz3/test/unit/fert_werkstatt.test.mjs`: Der Test geht jeden Weg der Geschichte und sagt, was im Weg steht.

## Nebenbei behoben

- Werkzeug, Späne und Blätter des Unterstands blieben in der Luft, wenn der Unterstand aus dem Entwurf kam: `core/assets.js` und `render/fern.js` schalteten kleine Dinge wieder ein. Jetzt fragt beides nach `userData.fort`.
- Werkzeug, das auf einer weggeräumten Bank lag, wird mit weggepackt (`werk/werk.js` `toolHome`).
- Der Berater meldet Ofen, Regal und Besen in der Halle nicht mehr als Überschneidung und lässt Garage und Halle nebeneinander zu.
- Solange etwas nur gezeigt wird, bietet der Fußgänger nichts mehr zum „Anfassen“ an.

## Prüfungen

- `viz3/test/unit/fert_werkstatt.test.mjs`: Plätze in den Räumen, nichts ineinander, jeder Weg frei, im Grundstück und in keinem Baum, Preise, Plan, Etappen, Ziel.
- `viz3/test/natur_werk.py`: Bereiche in der Leiste, jede Werkstatt im Garten, der Film findet jeden Platz und jeden Weg, Plan, Etappen, Übernehmen, ein Schritt zurück, eigener Stand, Film, Esc.

## Offen

- Menschen, die vom Tor kommen und beim Umsetzen der Garage helfen; Menschen, die im Film hereinkommen und gehen (V45).
- Plätze direkt im Plan verschieben und sofort sehen, was es bringt.
