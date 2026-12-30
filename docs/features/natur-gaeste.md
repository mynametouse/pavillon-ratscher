# Gäste und Gartenfest (`feat/natur-gaeste`)

> Seit V26 unter „Werkzeuge“: **Genießen: Gäste** ([v26-praxis.md](v26-praxis.md)).
> Seit dem 28.12.2026 auf jedem Grundstück im allgemeinen Planer, mit Hängen, Reihenhäusern und Straßen aus der Karte: [../planer/gaeste.md](../planer/gaeste.md).

Falko, 22.12.2026, 23:32: „Gäste und Gartenfest – bis zwölf Leute kommen, nehmen deine Wege, sitzen, grillen. Du siehst, ob Platz und Wege reichen.“
In der Nacht zum 23.12. dazu: „stimmungsvolle Effekte mit Gästen oder Lichter am Abend und lustige Interaktionen, aber auch realistische Simulationen bei
typischen Partys wie Toilettenbedarfe, Essen mitbringen, kochen, grillen, Lagerfeuer, Musik, parken, anreisen, abreisen, übernachten“ und „wirkliche
Gäste-Szenarien, von denen es auch unterschiedliche geben kann … integriere es übersichtlich in das Spiel“.
Auftrag: `docs/plans/auftraege/natur-gaeste.md`, gemeinsamer Teil `natur-gemeinsam.md`. Arbeitet in einer eigenen Sitzung mit eigenem Rechner.

## Was neu ist

**Einladen.** Knopf „Gäste“ (im Fenster „Werkzeuge“ unter „Ansehen“), im Spielmenü die Szene „Gartenfest mit Freunden“. Neun Anlässe für 2, 4, 8 oder 12
Gäste: Kaffee am Nachmittag, Offener Garten, Kindergeburtstag · Grillabend, Runder Geburtstag, Weinabend, Filmabend, Glühwein im Schnee, Sommerfest über
Nacht. Auf Wunsch kommen Hubert und Ronald dazu (es gibt sie dann nur einmal), oder es regnet mittendrin. „Einkaufszettel“ rechnet aus, was man braucht und
was es kostet.

**Was sie tun.**

- **Anreisen:** mit dem Auto, dem Rad oder zu Fuß den Weg am Bach entlang; sie parken hintereinander am Rand (3,05 m bleiben frei), steigen aus, holen
  Salat, Kuchen, Getränkekiste, Zelt heraus und gehen über die Brücke. Steht man selbst im Garten, kommen sie zur Begrüßung zu einem.
- **Essen:** Mitgebrachtes landet auf dem Tisch, Geschirr geht in die Küche. Der Grill braucht seine Zeit: anzünden, Flammen, nach einer Viertelstunde
  Glut, wenden, die Fertigen rufen die Hungrigen. Wer noch nichts hatte, wird ans Buffet geholt, und das nächste Spiel wartet, bis alle gegessen haben.
- **Kochen:** Beim Sommerfest über Nacht hängt ein Kessel am Dreibein. Erst schneiden zwei oder drei am Tisch Gemüse, dann rühren sie zwei Stunden
  abwechselnd, dann gibt es für jeden eine Schüssel Gulasch. Der Kessel bleibt warm, bis alle schlafen gehen.
- **Müssen:** jeder ein paar Mal am Abend. Gibt es eine Toilette, stehen sie Schlange; sonst Haus oder Busch.
- **Miteinander:** im Kreis stehen, sitzen, am Feuer wärmen, Kinder laufen, schaukeln, spielen im Sand.
- **Programm nach Anlass:** Anstoßen, Ständchen mit Kerzen, Rede, Gruppenfoto, Tanz, Polonaise durch den Garten, Wikingerschach, Topfschlagen, Schatzsuche,
  Gitarre und Stockbrot am Feuer, ein kleiner Stummfilm auf der Leinwand („Der Hase und der Mond“, selbst gezeichnet), Zelte aufbauen, schlafen, Frühstück,
  Zelte einpacken, Rundgang. Fehlt der Platz dafür, steht das in der Auswertung.
- **Mienen:** Aus der Nähe lächeln sie, blinzeln, bewegen beim Reden und Singen den Mund, lachen, kauen, staunen, dösen mit geschlossenen Augen, gähnen
  spät am Feuer. Wer auf die Toilette muss, sieht auch so aus. Auf dem Gruppenfoto rücken alle zusammen („Noch enger!“), und einer hat immer die Augen zu.
- **Schauer:** alle laufen unters nächste Dach, einer bleibt am Grill; bei tiefer Sonne steht danach ein Regenbogen.
- **Abreisen:** verabschieden, Autos mit Licht, zuletzt die Räder. Wer über Nacht bleibt, schläft im Zelt, im Haus oder im Auto.

**Stimmung.** Lichterkette an vier Pfosten, Laternen, Kerzen, Glut, Funken, Rauch, Zelte leuchten von innen; am Winterabend liegt der Schnee im
Feuerschein. Leise Stimmen, Lachen, Gläser, Zischen, eigene kleine Melodien – alles gerechnet, keine Aufnahmen; das Radio auf ihrem Tisch spielt die Musik des Gartens (`GGMUSIK`, seit V26 die einzige).

**Mittendrin.** „Dazugehen“: mit E reden, Würstchen wenden oder im Kessel rühren, sich etwas nehmen, Holz auflegen, Stockbrot halten, beim Wikingerschach werfen. Tasten 1 bis 6:
Anstoßen, Ständchen, Tanzen, Polonaise (man führt sie an), Gruppenfoto (eine Karte zum Speichern), Garten zeigen (sie kommen mit und sagen, was sie sehen).

**Danach.** Fünf Befunde mit Nummer im Plan, weitere zum Aufklappen, und wo ein Klick hilft, der Klick: Sitzplätze, Weg zu schmal, Engstelle, Schlange am
Essen, Toilette, Parken, Grill, Rauch zum Nachbarn, Schlafplätze, Dach bei Regen, Weg zur Küche, fehlende freie Fläche (Tanz, Spiel, Zelte), Sonne um vier,
ungenutzte Plätze, Lautstärke beim Nachbarn, dunkler Heimweg. „Noch einmal“ holt dieselben Leute: So sieht man, ob eine Änderung hilft.

Ein Grillabend dauert etwa sieben Minuten; Programmpunkte lassen sich anklicken (vor und zurück), „Gleich auswerten“ rechnet sofort zu Ende. Datum, Uhr und
Wetter gehören zum Fest (Sommerfest im Juni, Glühwein im Dezember) und sind nach dem Schließen wie vorher.

## Technik

| Datei | was |
|---|---|
| `gbau/gb_gaeste_feste.js` | die neun Anlässe, wer kommt, was sie mitbringen, Einkaufszettel – rein (`GBGAFESTE`) |
| `gbau/gb_gaeste_netz.js` | der Garten als Raster (25 cm), Wegsuche, freie Flächen – rein (`GBGANETZ`) |
| `gbau/gb_gaeste_platz.js` | wohin Tisch, Grill, Feuer, Lichterkette, Tanz, Spiel, Zelte, Leinwand kommen – rein (`GBGAPLATZ`) |
| `gbau/gb_gaeste_anreise.js` | Autos und Räder auf dem Weg, parken, ein- und aussteigen – rein (`GBGAANREISE`) |
| `gbau/gb_gaeste_programm.js` | die Programmpunkte – rein (`GBGAPROG`) |
| `gbau/gb_gaeste_worte.js` | was sie sagen – rein (`GBGAWORTE`) |
| `gbau/gb_gaeste_miene.js` | was ein Gesicht gerade tut: lächeln, reden, singen, lachen, kauen, dösen, blinzeln, gähnen – rein (`GBGAMIENE`) |
| `gbau/gb_gaeste_rein.js` | die Gäste selbst: gehen, ausweichen, anstehen, essen, müssen, schlafen – rein (`GBGAESTE`) |
| `gbau/gb_gaeste_regeln.js` | Befunde und Abhilfen – rein (`GBGAREGELN`) |
| `gg/gg_gaeste_welt.js` | liest den Garten und den Weg davor (`GGGAWELT`) |
| `gg/gg_gaeste_dinge.js` | was sie tragen, halten, spielen, worin sie schlafen; der Stummfilm (`GGGADING`) |
| `gg/gg_gaeste_fig.js` | Figuren: jede Datei einmal, geteilte Bewegungen, Haltungen, Kinder mit eigenen Farben (`GGGAFIG`) |
| `gg/gg_gaeste_gesicht.js` | die Gesichtsknochen der Figuren (Lider, Brauen, Wangen, Lippen, Kiefer, Augen) in Millimetern (`GGGAGESICHT`) |
| `gg/gg_gaeste_ton.js` | Stimmen, Geräusche, Melodien, Radio (`GGGATON`) |
| `gg/gg_gaeste_stimmung.js` | Tisch, Grill, Feuer, Lichterkette, Rauch (`GGGASTIM`) |
| `gg/gg_gaeste_szene.js` | Autos, Räder, Zelte, Spiele, Leinwand, Konfetti (`GGGASZENE`) |
| `gg/gg_gaeste_spiel.js` | Sprechblasen, Mitmachen zu Fuß, Gruppenfoto (`GGGASPIEL`) |
| `gg/gg_gaeste_fenster.js` | das Fenster (`GGGAFEN`) |
| `gg/gg_gaeste.js` | Steuerung: Tag und Wetter, Takt, Plan, Abhilfen (`GGGAESTE`) |

Gleicher Startwert – gleiches Fest. Alle Zeiten, Mengen und Regeln sind ohne Seite prüfbar. Neue Lichtquellen gibt es nicht: Sind die kleinen Abendlichter
von `natur-aussen` da (`GGSCHEIN.frei`), nutzt das Fest sie, sonst die eine gemeinsame Lampe der Gartenhäuser.

**Annahmen mit Quelle** (stehen auch an der Stelle im Code): 3,05 m Fahrbahn müssen neben parkenden Autos frei bleiben (2,55 m + 2 × 25 cm, Merkblatt „Enge
Straßenstelle“, portawestfalica.de). Sprechen 65 bis 75 dB(A), spielendes Kind 78 dB(A) (Freizeitlärmstudie Sachsen, umwelt.sachsen.de). 300 bis 400 g Fleisch
je Erwachsenem, 150 bis 200 g je Kind, 200 g Salat, 150 g Brot (haus-garten-test.de). Holzkohle glüht nach 15 bis 25 Minuten (baur.de). Wikingerschach auf 5 × 8 m
(t-online.de). Kesselgulasch: 1 kg Rindfleisch, 3 Zwiebeln, 3 Paprika, 300 g Kartoffeln für vier bis sechs, eineinhalb bis zwei Stunden (berliner-kurier.de).
Preise im Einkaufszettel sind Schätzungen.

## Kosten

Zwölf Gäste, gemessen auf dem Testrechner ohne Grafikkarte: im Mittel 1,1 bis 1,8 ms Rechenzeit je Bild, höchstens 6,3 ms (Grenze im Auftrag: 6 ms). Drei
Zeichenaufrufe je Person, drei zusätzliche Zeichenprogramme. Raster des Gartens beim Einladen: 125 bis 170 ms einmalig. Stimmen und Melodien werden in
Schritten von höchstens 3 ms je Bild vorausgerechnet. Zwölf Gesichter: 0,06 ms je Bild, nur bis 14 m Entfernung. Nicht gemessen: ein Laptop mit eingebauter Grafik. Ohne Fest: nichts (kein Laden, keine Figur, kein
Takt).

## Geänderte Stellen in fremden Dateien (markiert `natur-gaeste`)

- `gbau/gb_innen.js`: Auf dem „Sitzplatz“ (Tisch und zwei Bänke auf Kies) konnte sich niemand setzen. Eine Zeile.
- `gg/gg_schnell.js`: Während eines Fests gehören die Zifferntasten dem Fest, die Leiste mit den acht Dingen macht Platz. Eine Zeile.
- `time/daynight.js`: Der Hinweis zur ersten Dämmerung („… Im Pavillon gehen die Lampen an …“) kommt nicht mitten im Fest. Eine Zeile.
- `modules.txt`, `shell/parts.txt`: eigene Zeilen.

## Für den Lead

- **Zusammenführen:** Der Zweig enthält V24, wie es live ist (ce1f3256), und den Folgelauf von V25a (bd44c42a); ein Merge nach `feat/natur-v25` bringt nur
  die Gäste, ohne Konflikt. Grün auf GitHub: ec337b382 (V24 + Gäste, Lauf 51279623955). Mit V25a auf dem eigenen Rechner: `natur_gaeste` 32/32, Unit-Tests
  der Gäste 76/76. In V25a steckt bisher 97bed5c9, also noch ohne Gesichter, ohne „alle werden satt“ und mit dem Fehler beim Aufstehen (siehe unten).
- **Seit 97bed5c9 behoben:** Bei 20 Bildern je Sekunde standen Gäste in andere hinein auf; wer in einer Lücke zwischen zwei Tischen feststeckte, kam bis zu
  30 Sekunden nicht heraus; beim Kaffee ging mehr als jeder Dritte ohne Kuchen heim, beim Frühstück mehr als die Hälfte leer aus.
- In V23c und V24 steckt bisher nur der erste Stand (vier Feste, ohne Anreise, Programm und Nacht).
- Das Fenster passt bei 1280 × 631 (Falkos Laptop) ohne Scrollen, der allgemeine Hinweis oben (`.toast`) rückt daneben.
- **Auch für das Dorf brauchbar:** `GGGAGESICHT.neu(model)` geht mit allen Figuren `vk_*`, `dorf_*`, `hubert_rb`, `ronald_rb`, `player_*` (gleiche
  Gesichtsknochen). Hubert, Ronald und die Leute im Dorf könnten damit beim Reden den Mund bewegen und blinzeln; bisher tun das nur die Gäste.
- Von anderen Themen benutzt, immer mit Rückfall, wenn es fehlt: `GGSCHEIN.frei` (aussen), `GGFEUER` (Feuerstelle aus dem Plan), `GGMUSIK` (verweilen:
  nie zwei Musiken zugleich), `VKMOD` (Autos des Verkehrs), `WETTER`, `LIFE`/`NPC` (Hubert und Ronald).

## Noch offen

- Die Geräusche sind nur auf Rechenfehler geprüft; gehört hat sie noch niemand.
- Auf- und Absteigen vom Rad sieht man nicht; die Kurbel dreht sich nicht mit.
- Kein Handy: Das Fest braucht den Gartenplaner ab 900 × 500 Bildpunkten.
- Außerhalb des Fests steht in dem Hinweis zur ersten Dämmerung weiter „Im Pavillon gehen die Lampen an“ (`time/daynight.js`, nicht aus diesem Thema).

## Tests

`viz3/test/unit/natur_gaeste.test.mjs` (47), `viz3/test/unit/natur_gaeste_fest.test.mjs` (29), `viz3/test/natur_gaeste.py` (Browser, 32). Themenliste
`viz3/extra/natur-gaeste/tests.txt`. Dazu einmalig durchgerechnet: 504 Feste (alle Anlässe, 2 bis 12 Gäste, je 14 Startwerte) und 392 mit anderen
Bildraten (5, 20 und 60 Bilder je Sekunde): alle kommen zu Ende, niemand kommt einem anderen näher als 30 cm.
