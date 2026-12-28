# Ideen und Stil-Gärten, die von selbst schwingen – und „Natürlicher machen“ (`feat/natur-ideen`)

> **Seit V56 (28.12.2026)** stehen alle ganzen Gärten in einer Liste, `viz3/src/entwurf/entwurf_vorlagen.js`, jedes Thema einmal: `docs/features/entwurf.md`. Die acht Stile hier sind darin aufgegangen; dieser Generator zeichnet sie noch, wenn „Bestand darf sich ändern“ gewählt ist. „Natürlicher machen“ gilt unverändert.

Falko, 22.12.2026, 22:54: „… dass jetzt alles sehr … typisch planerisch aussieht. Kieswege zum Beispiel, aber auch sonstige Wege, Zäune, Häuser,
letztendlich alles ist sehr gerade, eckig, kantig, rechtwinklig. … oder sich eben so auch in den Vorschlägen ansonsten organisch vorbereitet sein. Das
ist eine wichtige Sache“. Auftrag: `docs/plans/auftraege/natur-gemeinsam.md`, Ablauf der Nacht vom 23.12.: V23a.

## Was neu ist

- **Alle acht Stil-Gärten sind in freien Formen angelegt** (vorher Quadratmeter-Raster). Ein Hauptweg schwingt vom Tor durch den ganzen Garten zur
  Werkstatt, am Hauptstück des Gartens vorbei und dort, wo Platz ist, einmal auf die andere Seite. Schmalere Wege zweigen wie Äste ab – zu jeder Tür von
  heute und zu jedem Platz –, an der Mündung wie ein Trichter geöffnet. In den Innenbögen liegen Beete (der Bogen hat so seinen Grund), Wiesen füllen die
  Räume zwischen den Wegen und lassen ringsum einen gemähten Streifen.
- Was die Stile trägt, in weichen Formen:

  | Stil | Hauptstück |
  |---|---|
  | Bauerngarten | rundes Rondell: Kräuterbeet in der Mitte, Ringweg, vier Beete, niedrige Hecke, zwei Ausgänge |
  | Naturgarten | Teich wie eine Niere, Bank in seiner Bucht, flacher Hügel aus dem Aushub (sobald es `huegel-frei` gibt), Rundweg durch die Wiese |
  | Englischer Landhausgarten | ein Rasen wie ein See, an beiden Ufern Staudenbeete bis zwei Meter tief, Rosenbögen über dem Weg |
  | Weich und modern (früher „Modern und klar“) | Rasen mit einer großen Bucht, ein Band aus Gräsern, dahinter eine Wolkenhecke, rundes Holzdeck |
  | Skandinavisch, Wald | Lichtung mit wandernder Kante, Bäume zu zweit und zu dritt, rundes Deck mit Bank |
  | Japanisch, Mediterran | Kiesflächen wie Nieren (je unter 20 m²), mit Steinen gefasst, Ufer bepflanzt; Trittsteine bzw. Splittwege |
  | Selbstversorger | Glashaus und Hochbeete wie bisher, Wege und Beete ringsum in Bögen |

- **„Natürlicher machen“** – im Regal „Ideen“ steht oben eine Zeile, solange der gezeigte Entwurf noch gerade Teile hat: ein Klick macht aus Wegstücken,
  Rechteckbeeten, Wiesen und Heckenzeilen sanfte Bögen am selben Platz, gleich groß, mit denselben Pflanzen. Regler „ruhig – verspielt“, danach
  verschiebbar; alles ist **ein** Schritt von „Rückgängig“. Dasselbe gibt es in den Eigenschaften eines einzelnen Wegs, Beets, einer Wiese oder Hecke.

## Technik

| Datei | Inhalt |
|---|---|
| `gbau/gb_natuerlich.js` (`GBNATUR`, rein) | Grund lesen (Raster 0,25 m), der Weg, den man gehen würde (Dijkstra über freien Grund, die Trampelpfade von heute billiger), Schwingen mit Abstand zu allem, Abzweige unter 30–50°, weiche Umrisse (weiche Minima von Abständen, Marching Squares), Nieren; der **Adapter** `ding(art, Punkte, Wahl)` → freie Form des Katalogs oder, solange es sie nicht gibt, die alte an ihrer Stelle; das Umwandeln eines Plans `entwurf()` |
| `gbau/gb_ideen_natur.js` (`GBIDNATUR`, rein) | Rezepte für Gärten mit `organ`: Hauptweg, Abzweige, Beete am Weg, Wiesen, Hecken an der Grenze, Teich, Sitzplatz mit Beet im Rücken, Rondell, Rosenbogen, Gehölzgruppen |
| `gbau/gb_ideen_natur2.js` (`GBIDNATUR2`, rein) | Hauptstücke der anderen sechs Stile (Rasen wie ein See, weich und modern, Lichtung, Kiesgarten) und `nachziehen()`: was ein Rezept noch gerade gelegt hat, bekommt zum Schluss seinen Umriss |
| `gg/gg_natuerlich.js` (`GGNATUR`) | Zeile im Regal, Abschnitt in den Eigenschaften, Regler |

- **Ideen nach Wunsch und Thema** (Knopf „Neue Idee“) werden nach dem Zeichnen umgewandelt: `GBIDEEN.schwinge()` macht aus ihren geraden Teilen dasselbe wie „Natürlicher
  machen“. Hat der Berater mehr gegen die Bögen als gegen das Gerade, bleibt der Garten gerade (bei sechs Probe-Themen einmal: ein Beet geriet unter den Apfelbaum). Die
  Gruppe „Ausgesucht“ ist noch gerade; ein Klick auf „Natürlicher machen“ hilft dort.
- Ein Stil schwingt, wenn er in `gb_ideen_daten.js` ein Feld `organ` hat (Wegbelag und -breite, was in den Beeten wächst, wie weit ein Weg schwingt …).
  `erzeuge({ organ: false })` gibt weiter die alte gerade Fassung (für Tests von „Natürlicher machen“).
- Freie Formen werden beim Suchen nicht gebaut (tausende Steine und Halme), nur ihr Umriss, ihre Maße und ihre Kosten gerechnet (`bauFrei`, `probe`).
- **Fehlt eine freie Art im Katalog** (`rasen-frei`, `platz-frei`, `teich-frei`, `huegel-frei`, Hecke „wild“, Beet „schatten“ …), steht die nächste alte dafür da oder
  gar nichts (Rasen: der Grund des Gartens ist Rasen). Kommt die Art dazu, nehmen die Gärten sie ohne weitere Änderung.
- Der Berater prüft jeden Garten wie bisher; ein Baum, der seinen Befruchter verloren hat, geht mit ihm.
- Ausgesuchte Gärten je Stil: `beste` in `gb_ideen_daten.js`, als Pläne angesehen (23.12.). Jeder trägt einen eigenen Namen, wo immer die Gebäude stehen.
- Der Hauptweg ist überall mindestens 1,1 m breit: wo eine Wand oder ein Stamm ihn einengt, schwingt er weniger oder lässt eine Biegung aus.

## Teil 2: zehn Gärten zum Wohlfühlen, bei Tag und am Abend

Seit V25 folgt jeder Garten einem Gedanken. Die Regeln dafür, die Standpunkte und das Aufräumen stehen in `docs/features/v25-stimmig.md`; die Zahlen und Namen hier sind der Stand davor.

Falko, 23.12.2026: „ich finde noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht, also auch Beleuchtung … alles was sozusagen
gemütlich macht“. Im Regal „Ideen“ stehen sie zuerst, Gruppe „Zum Wohlfühlen“.

| Garten | Charakter | Was ihn trägt | etwa |
|---|---|---|---|
| Abendgarten | Naturgarten | Feuer mit Sesseln, Stammbänken und Sitzmauer, Laternen am Weg, Tisch unter Lichterketten | 6 500 € |
| Hängemattengarten | Naturgarten | Hängematte am alten Apfelbaum, Lesesessel, hohes Gras, gemähte Wege | 12 300 € |
| Duft- und Kräutergarten | Üppiger Bauerngarten | drei runde Beete um eine Bank, Lavendel in Bögen | 15 100 € |
| Bachgarten | Bach und Waldrand | Teich mit Bank und Hügel, Bank mit Blick aufs Ufer, gemähter Weg zum Wasser | 8 400 € |
| Waldrandgarten | Bach und Waldrand | Bäume, davor Sträucher, davor ein Blumensaum; Bank unter den Kronen | 4 600 € |
| Bauerngarten mit Rosenbögen | Üppiger Bauerngarten | drei Bögen über dem Hauptweg, Obst in der Wiese, Beeren | 8 200 € |
| Bienenwiese | Naturgarten | Blumenwiese, sanfter Hügel mit Bank, Insektenhaus, Weide und Kornelkirsche | 4 100 € |
| Familiengarten | Naturgarten | Feuer und Tisch auf der einen, Spielwiese, Schaukel, Sand auf der anderen Seite des Weges | 13 900 € |
| Sternengarten | Weich und modern | rundes Holzdeck mit zwei Liegen, Gräser, tief stehende Lichter | 11 000 € |
| Garten für lange Tafeln | Weich und modern | lange Tafel unter Lichterketten, Lehmofen, später das Feuer | 7 700 € |

- Eine Karte zeigt den Garten bei Tag und am Abend (Knöpfe „Bei Tag | Am Abend“, beim Zeigen das andere Bild); solange es keine Fotos gibt, den Plan.
- **Ein Klick legt den Garten auf dem Grundstück von heute an** (rund eine Sekunde, in Scheiben) und in einen freien Entwurf. Nichts ist vorgezeichnet: steht ein
  Gebäude anders, passt sich der Garten an; derselbe Grund ergibt immer denselben Garten.
- „Am Abend“ stellt die Uhr auf eine knappe halbe Stunde nach Sonnenuntergang, die Lichter gehen von selbst an (`GGABEND`), das Lagerfeuer brennt (`GGFEUER`).
  „Hineingehen“ und „Zum zweiten Platz“ stellen einen zu Fuß an die schönste Stelle, der dritte Knopf setzt oder legt einen gleich hin („In die Hängematte
  legen“, „Ans Feuer setzen“, „An die Tafel setzen“ …; die Aktion des Möbels aus `gg/gg_nutzen.js`).
- Im Regal bleiben zwei Gruppen offen, die zehn Gärten und die acht Stile (`offen: 2` beim Anmelden des Regals, `gg/gg_bibliothek.js`); alles Weitere ist eingeklappt.
- Jeder Garten hat einen Satz, warum er hier passt (`hier`).

| Datei | Inhalt |
|---|---|
| `gbau/gb_ideen_gaerten.js` (`GBGAERTEN`, Daten) | die zehn Gärten: Stücke, Wege, Pflanzen, Licht, `beste` (Seeds), `zeig` (worauf man schaut), `etwa` (Preis, Lichter), `bild` (Fotos da) |
| `gbau/gb_ideen_natur3.js` (`GBIDNATUR3`, rein) | ihre Stücke: Feuerrund, Tafel, Hängeplatz, Duftrund, Waldrand, Saum, Bachufer, Bogenweg, Bienenhügel, Spielwiese, Sternplatz, Lichterweg, gemütliche Ecken |
| `gbau/gb_ideen_blick.js` (`GBIDBLICK`, rein) | von wo ein Garten zu Fuß am schönsten aussieht, bei Tag und am Abend; zählt die Lichter |
| `gg/gg_fertig.js` (`GGFERTIG`) | Karten, Tag und Abend, hineingehen |
| `tools/garten/lage_echt.mjs` | die echte Lage des Gartens (`?lage=echt`) für Node → `viz3/test/unit/fixtures/garten_site_echt.json`; `--aus DATEI` übernimmt, was die Seite selbst gelesen hat (`out/natur_gaerten/lage_im_browser.json`), `--pruefe` vergleicht mit den Modulen |
| `tools/garten/gaerten_karten.mjs` | Pläne der Karten und `etwa`; mit `--fotos ORDNER` übernimmt es die Fotos aus dem Browsertest |

- Lose Dinge (Laternen, Sessel, Hängematte) kommen aus der Bibliothek `GGDATEN`; fehlt eines, steht das nächste aus der Liste oder nichts.
- Am Bach steht nichts näher als zehn Meter an seiner Achse, Feuer hat fünf Meter zu Gebäuden und Abstand zu Kronen; der Berater hat an keinem Garten etwas auszusetzen.
- **Die Pläne aller Seeds wurden am echten Ort angesehen.** Die Lage der alten Zeichnung (`garten_site0.json`) ist eine andere: dort ist der Garten 17 m länger.
- **Node zeichnet genau, was der Browser zeichnet** (Lauf 51239308933: zehn Gärten, Teil für Teil verglichen). Dafür braucht die Fixture zweierlei: `nord`, wie die Zeichnung zur
  Sonne liegt (−20,467°; in der App setzt es `gplan/gplan.js`, ohne App liest es der Generator aus der `site`), und in `klein` alle 16 kleinen Dinge von heute. Fehlt eines, stehen
  andere Sträucher da, und Plan, Preis und Standpunkt der Karte stimmen nicht. Ändert sich, was heute im Garten steht: `natur_gaerten` laufen lassen, `lage_echt.mjs --aus …`, dann
  `gaerten_karten.mjs`.
- **Das Kleine von heute** (Tisch mit Schirm, Bänke, junge Bäume, Pflanzlöcher): Der Generator bekommt in `site.klein` dieselbe Liste wie der Berater (`GBBEST.dinge()`, Umrisse
  ohne Entwurf) und stellt nichts darauf. Wege, Beete und Plätze dürfen darunter liegen, wie beim Berater.
- **Bäume und Wege:** Ein neuer Baum steht 0,9 bis 2,3 m neben dem Wegrand (je nach Krone), ein Strauch mit seiner ganzen Breite; Wege weichen vorhandenen aus.
- **Der Hauptweg umgeht Engstellen:** Hilft weniger Schwung nicht, geht er auf der anderen Seite des Hauses vorbei.
- **Hügel** werden so hoch, wie ihre Breite trägt (`GBHUEGEL.feld`), höchstens 40 cm.
- **Teich:** Seine flache Seite liegt vor der Bank, das Schilf dahinter (der Teich hat dafür ein eigenes Achsenkreuz, `az`).
- **Standpunkte** (`gb_ideen_blick.js`): nichts dicht vor der Nase, keine hohen Beete dazwischen; `sicht: 'vorn'` schaut auf eine Bank, `'hinten'` über sie hinweg aufs Wasser.
- **Was andere Themen mitbringen**, steht schon in den Daten und erscheint, sobald der Katalog es kennt: Uferplätze im Bachgarten (`organ.ufer`, natur-bach), Schäferwagen im
  Hängemattengarten und Baumhaus im Familiengarten (`organ.haus`, natur-haeuser). Danach `node tools/garten/gaerten_karten.mjs` laufen lassen: Die Häuser kosten je rund 9 000 €, die
  Preise auf den Karten stimmen sonst nicht (und `natur_gaerten.test.mjs` wird rot).

## Kosten

- Rechnen: ein Garten 0,3–0,9 s Rechenzeit (node, Testrechner), im Browser in Scheiben; der Standort einmal rund 1 s.
- Regal: die zehn Karten rechnen nichts, erst der Klick legt den einen Garten an.
- Kein neuer Shader, kein Punktlicht, keine Textur: gezeichnet wird, was `gb_weg.js`, `gb_flaeche.js`, `gb_linie.js` für ihre Arten zeichnen.

## Tests

- `node --test viz3/test/unit/natur_ideen.test.mjs` – freie Formen auf dem Grundstück, nichts auf Haus, Stamm, Wasser oder aufeinander, ein Wegenetz vom Tor zur
  Werkstatt, keine Ecke im Weg, Berater zufrieden, derselbe Seed derselbe Garten; „Natürlicher machen“ an drei alten Entwürfen.
  (Der Rand des freigehaltenen Pavillon-Platzes ist für den Weg zur Garagentür keine Wand: die Garage steht heute darauf, ihre Tür 0,85 m innerhalb.)
- `garten_gestalt.test.mjs`, `garten_ideen.test.mjs`, `stil_umbau.test.mjs` – unverändert.
- `node --test viz3/test/unit/natur_gaerten.test.mjs` – die zehn Gärten am echten Ort: im Katalog, auf dem Grundstück, nichts aufeinander, jeder Platz am Weg, Berater
  zufrieden, Preis und Lichter wie auf der Karte, die Sonne wie in der App, im Text nur Bäume, die dastehen; dazu alle acht Stile am echten Ort: Hauptweg mindestens 1,1 m breit.
- Browser: `natur_gaerten[:id,id]` (Regal, Klick mit der Maus, jeder Garten bei Tag und am Abend, von oben und zu Fuß; Fotos für die Karten),
  `natur_ideen` (alle Stil-Gärten mit Bildern von oben und zu Fuß, der Knopf mit der Maus), dazu `garten_ideen_regal`, `stil_umbau`.

## Für den Lead

- `modules.txt`: `gbau/gb_ideen_natur2.js` vor `gbau/gb_ideen_natur.js` (steht drin, markiert `natur-ideen`).
- Fotos auf die Karten: Bilder des Laufs `natur_gaerten` ansehen, dann `node tools/garten/gaerten_karten.mjs --fotos <…/natur_gaerten/karten>`. Sechs Gärten haben Fotos aus Lauf
  51239308933; Bach- und Waldrandgarten (neue Varianten), Hängematten- und Familiengarten (jetzt mit Schäferwagen und Baumhaus) zeigen ihren Plan, bis sie im Browser
  gelaufen sind.
- Ändert sich der Generator oder eine freie Art, `node tools/garten/gaerten_karten.mjs` laufen lassen (Pläne und Preise der Karten).
- `modules.txt`: `gb_ideen_gaerten.js`, `gb_ideen_natur3.js`, `gb_ideen_blick.js`, `gg_fertig.js` (stehen drin, markiert `natur-ideen`).
- Der Stil „modern“ heißt jetzt „Weich und modern“ (gleiche `id`, gespeicherte Entwürfe bleiben gültig).
