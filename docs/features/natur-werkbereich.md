# Der Bereich „Werkstatt“ (V44)

Falko, 25.12.2026, 13:06: „… ich glaube, es wäre sinnvoll, wenn es für den Werkstattplan und den Aufbau der Werkstatt und Optimierung der Werkstatt sozusagen extra Bereich gäbe, wo ich meine Werkstatt Stück für Stück
aufbauen kann und optimieren kann.“ 14:34: „… ein stimmiges Gesamterlebniskonzept … mit … stimmiger Steuerung und klaren Funktionen, die gemeinsam gut integriert sind.“ Der ganze Wortlaut: `docs/plans/auftraege/werkstatt-bereich.md`.

## Was man sieht

- **Oben in der Leiste stehen jetzt drei Bereiche: Garten · Werkstatt · Genießen.** Der Knopf „Garten genießen“ unten ist dafür weg. Die Regeln dahinter: `docs/plans/erlebnis.md`.
- **1 Auswählen:** fünf fertige Werkstätten, alle hinten am Südrand, die Garage gehört immer dazu. Ein Klick stellt sie in den eigenen Garten, geliehen: gespeichert wird erst mit „Das ist unsere Werkstatt“. Dazu Ausstattung (Heute,
  Schneller, seit V49 Ideen, seit V50 Fräsplatz von Hand, Mit Fräse), das Ziel (Bretter im Jahr, wie viele Leute, welche Größe), fünf Blicke, „So ist es heute“, Kosten zum Bauen und für Geräte, Minuten und Kosten je Brett, was im Weg ist.
- **2 Hallenplan:** der Grundriss so herum, wie man davor steht (Hof unten, Hecke oben). Drei Ebenen: Weg des Holzes mit Nummern, Lager und Wände, Strom Luft Wärme. Ein Klick auf einen Platz fliegt hin; Dach und Wände sind solange ab.
- **3 Aufbauen:** sechs oder sieben Etappen mit Tagen und Leuten, einzeln oder im Schnelldurchlauf; seit V45 mit Menschen, von Anfang bis Ende (`docs/features/natur-aufbau.md`).
- **4 Arbeiten:** „Vom Block zum Brett“ spielt an den Maschinen dieser Halle, die Wege gehen durch die Tore. Tafel: Minuten, Kosten, Arbeitstage im Jahr für jede Ausstattung.
- **Eigene Stände** lassen sich speichern und wieder aufstellen, auch mit allem, was man seither darin verschoben hat.

| Werkstatt | Halle | Bauen (eigenes Holz und gebraucht … alles neu) | Mit Fräse |
|---|---|---|---|
| Klein anfangen | Unterstand bleibt am Südzaun, die Garage kommt daneben, Hof davor | 850 … 2.400 € | nein, zu eng |
| Offene Scheune | 9,5 × 5,5 m, vorn und seitlich offen | 3.600 … 8.200 € | ja |
| L-Form mit Hof | 9 × 5,5 m und Hofdach 5,4 × 4 m | 8.200 … 14.900 € | ja |
| Halle mit Giebeldach | 10 × 5,5 m | 6.300 … 12.500 € | ja |
| Lange Halle | 11 × 5,5 m | 6.300 … 12.700 € | ja |

Gerechnet mit der Preisliste des Planers, dazu Garage umsetzen (390 bis 1.060 €), Boden, Ofen, Regale, Verteiler. Die Geräte stehen extra: Schneller 850 bis 1.830 €, Mit Fräse 8.600 bis 10.900 €. Falkos Grenze sind 10.000 € ohne
Maschinen; mit eigenem Holz bleiben alle darunter, ganz neu gekauft nicht.

1.000 Bretter im Jahr (40 × 25 cm, zu zweit, acht Stunden am Tag): heute rund 90 Arbeitstage, Schneller 50, Ideen 40, Mit Fräse 30. Gerechnet mit den Zeiten der Fertigung, nicht gemessen.

## Der Platz am Südzaun und dichte Hallen (V51)

Falko, 27.12.2026, 9:35: „… die alte werkstatt wird in den filmen zwar gezeigt ist aber im planer selbst unsichtbar samt ihrer maschinen … In manchen ausgangsplänen steht die alte werkstatt auch nicht dort wo sie heute eigentlich steht (am südzaun)
sonst mittiger mit fläche weiter südlich. dadurch plant der planer anscheinend manchmal auch die garage an der falschen stelle … Außerdem ist die angedockte garage … an vielen stellen luftoffen“.

- **Unsichtbar:** Wer eine Halle übernommen und die Seite neu geladen hatte, verlor den Unterstand mit allen Maschinen in jedem Entwurf (`gbau/gb_bestand.js`: Das Ereignis des Seitenstarts blendete ihn aus, nichts blendete ihn wieder ein). Dasselbe
  passierte, wenn man den Bereich mitten im Aufbaufilm schloss. Jetzt hat der Entwurf sein Wort und der Film seines (`werk/platz_stueck.js` `leihe`), und wer den Bereich schließt, beendet erst den Film.
- **Der Ort:** Der Unterstand steht am Südzaun (`viz3/site.json`, `echt.werkstatt` [0, 0]), zwölf Meter weiter hinten als seit V21. Alle Hallen beginnen drei Meter vor der Grenze, dort wo heute sein Vorplatz ist; die Garage steht rechts davon, unter der
  Kirsche hindurch erreichbar, ohne dass ein Stamm im Weg ist. „Klein anfangen“ lässt den Unterstand stehen und stellt nur die Garage daneben; vorher tragen zwei Leute Palette, Säcke und Kisten weg, die heute dort liegen.
- **Alte Entwürfe** (22. bis 27.12.) werden beim Laden einmal umgerechnet (`gbau/gb_rahmen.js`, die Marke `lage.w`): Was am alten Unterstand geplant war, geht mit; was jemand selbst verschoben hatte, bleibt, wo er es hingestellt hat.
- **Dicht:** Hallen mit Ofen haben `fugen: 'dicht'` (Sockelblech, Bretter zwischen den Sparren, Bürsten am Tor), der Bau zeigt den Schritt „Dicht machen“. Zur Garage daneben führt ein Durchgang mit Rahmen, Dichtband und Blech (`sr: 'durch'`), 2,5 × 2,05 m,
  genau vor ihrem Tor; ihre beiden Schiebetüren sind dann ab (`best.garage.dock`, `GARAGE.dock`). `FWERKST.durch(W)` sagt, wo das gilt. `GBMWERK.luft()` rechnet, wie viel Quadratmeter offen sind, der Test verlangt null.

## Der Fräsplatz von Hand (V50)

Die Ausstattung „Fräsplatz von Hand“ steht zwischen „Ideen“ und „Mit Fräse“: ein Tisch für Flächen, Rille und Kanten (siehe `natur-fertigung.md`, V50). In jeder Werkstatt hat er einen Platz (`fert_werkstatt_lagen.js`, p): nah an Säge und Trommel, einen Meter Abstand zum Ofen, kein Tor verstellt. Die Tischkreissäge braucht dann kein Brett mehr, sie steht abgestellt und grau im Hallenplan. In der Halle mit Giebeldach und in der langen Halle rückt dafür der Ofen ein Stück. Gesucht hat das `werkzeuge/strassen-chat/aufstellung/dazu.mjs` (Steuer-Repo).

## Die Stufe „Ideen“ (V49)

Falko, 26.12.2026, 0:30: „Denk einmal mit mir tiefer darüber nach, wie wir noch effizienter Bretter produzieren können. Mache Vorschläge.“ Die Vorschläge (`docs/features/natur-fertigung.md`) gab es seit V47 im Garten von heute; jetzt lassen sie sich
in jeder der fünf Werkstätten ansehen: dieselben Maschinen wie bei „Schneller“, aber der Block bekommt Seiten, Ecken und Nuten, bevor er zu Brettern wird, und sechs Bretter liegen als eine Fläche unter dem Schleifer.

- 40 statt 88 Minuten je Brett (Schneller 47, Mit Fräse 28), 40 € statt 64 € mit eurer Zeit; Geräte 910 bis 1.900 € statt 850 bis 1.830 €. Alles gerechnet, noch nichts probiert: Der Satz unter der Auswahl sagt es.
- `i` in `fert/fert_werkstatt_lagen.js`: nur was anders steht als in der Aufstellung mit den Maschinen von heute. Die Schleifbank ist 1,9 m lang, damit sechs Bretter nebeneinander liegen; in vier Werkstätten steht sie ein wenig anders, in der
  Langen Halle rücken Trommel und Kreissäge. Der Weg des Holzes ist 37 bis 50 m lang.
- Gesucht mit `pavillon-steuer/werkzeuge/strassen-chat/aufstellung/`, geprüft wie die anderen Aufstellungen im Test.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `fert/fert_werkstatt.js` (FWERKST) | Die fünf Werkstätten in den Koordinaten der Gartenzeichnung: Bauten, Garage, Boden, Wände mit Toren, Räume, Umriss, was aufgestellt wird, was an die Wände kommt, der Weg des Holzes |
| `fert/fert_werkstatt_lagen.js` (LAGEN) | Wo jeder Platz steht: je Werkstatt eine Aufstellung mit den Maschinen von heute und eine mit der Fräse, dazu was für die Ideen anders steht. Gefunden durch eine Suche, geprüft im Test |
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

- Menschen, die im Film „Vom Block zum Brett“ hereinkommen und gehen.
- Plätze direkt im Plan verschieben und sofort sehen, was es bringt.
