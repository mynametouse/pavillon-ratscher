# Hirnholz und der eigene Stamm (`feat/natur-hirnholz`)

Eigener Chat `hirnholz`, Nacht 22./23.12.2026 (Auftrag `docs/plans/auftraege/natur-klingenholz.md`, gemeinsamer Teil `natur-gemeinsam.md`). Falko, 22.12.,
23:32: „Klingenholz im Garten – Wege aus Hirnholz, Außenküche mit deinem Stirnholzbrett, Möbel aus dem eigenen Stamm.“ Im Modell stehen kein Name und kein Zeichen.

## Was neu ist

- **Holz, das aussieht wie gesägt.** Jedes Stück weiß, wo es im Stamm lag: An den Enden stehen die Jahresringe genau dieser Stelle, auf den Flächen die Maserung, außen
  die Rinde. Ein halbierter Stamm zeigt halbe Ringe, eine Bohle neben dem Kern flache Bögen. Eiche, Lärche, Esche, Nussbaum, Buche, Robinie – frisch, geölt, vergraut.
- **Wege und Plätze aus Hirnholz.** Neuer Belag „Hirnholz“ beim gezeichneten Weg: Baumscheiben in allen Größen wie ein Puzzle, Sand und Moos in den Fugen, oder Holzpflaster
  im Bogen. Neuer Rand „Spaltholz“ (stehende, gespaltene Robinie) auch für die anderen Beläge. Dazu „Platz aus Hirnholz“ mit freiem Umriss. Dabei steht ehrlich, wie lange
  es hält (Robinie 15 bis 20, Eiche 8 bis 12, Lärche 5 bis 8 Jahre) und dass nasses Hirnholz glatt wie Seife ist.
- **Außenküche:** gerade, über Eck, im Bogen oder als einzelne Module. Arbeitsplatte aus einer Bohle mit Baumkante, darin das Stirnholzbrett, Messerblock, Spüle, Gaskocher
  oder gemauerter Holzherd mit Rauchrohr, Regal mit Gewürzen und Haken, Dach auf zwei Pfosten.
- **Möbel und Kleines aus dem Stamm:** Bank aus halbem Stamm (mit und ohne Lehne), Baumtisch mit Schwalbenschwänzen aus Nussbaum, gedrechselter Hocker (zwei Formen),
  Bocktisch, Sitz aus einem Stück, Stufen aus Schwellen, Pflanztrog aus hohlem Stamm, Schaukelbank, leuchtender Stamm (glüht nach Sonnenuntergang), Wegweiser mit
  eingebrannten Worten, Hackklotz auf drei Beinen, Tisch mit Hirnholzfeld.
- **Regal „Stamm“** in der Bibliothek, darüber **„Was wird aus diesem Stamm?“**: Holz, Dicke, Länge und Zuschnitt wählen; der Schnittplan liegt auf dem Bild der Scheibe,
  darunter Bretter, Scheiben oder Klötze, Brennholz, Gewicht, Trockenzeit – und wofür der Stamm reicht (ein Klick nimmt das Ding in die Hand).
- **„Aus welchem Stamm“** rechts bei jedem dieser Dinge: Dicke, Länge und Holz, Festmeter, Trockenzeit, Haltbarkeit, ein Rat. Liegt im Holzlager des Spiels ein passender
  Stamm, steht es dabei.
- **Zuschauen, Mitbauen, Bauheft** gehen für alle: eigene Baupläne mit vier bis zwölf Schritten.

## Entscheidungen

- „Hirnholz“ in den Texten für Boden und Möbel, „Stirnholzbrett“ für das Schneidebrett, weil Falko es so nennt.
- Hirnholz im Boden ist immer vergraut: Nach einem Winter sieht es so aus, ein heller Weg wäre gelogen.
- Die Stufen stehen auf ebenem Boden mit Kies darunter. Im echten Garten ist das der Hang; gezeichnet gehören sie an einen Hügel.
- Trockenzeiten sind Faustwerte (rund ein Jahr je 2,5 cm Eiche, dickere Bohlen überproportional länger, Lärche etwa zwei Drittel davon). Haltbarkeiten nach den
  Dauerhaftigkeitsklassen der Hölzer (EN 350), ebenfalls als Spanne aus Erfahrungswerten, nicht gemessen.
- Preise: Stammholz 180 € je Festmeter in Möbelqualität, angenommen. „Mit eigenem Holz“ zieht es ab.

## Technik

| Datei | Was |
|---|---|
| `gbau/gb_hirn_bild.js` (`GBHIRNBILD`, rein) | malt Scheibe, Nahbild, Längsschnitt und vier Scheiben je Bild aus Regeln: Jahre, Früh- und Spätholz, Poren, Strahlen, Kern und Splint, Risse, Sägespuren |
| `gbau/gb_hirn.js` (`GBHIRN`, rein) | Körper aus dem Stamm (`kit`: `strang`, `platte`, `feld`), Querschnitte, Beläge, Palisade |
| `gbau/gb_hirn3d.js` (`GBHIRN3D`) | Bilder als Materialien, erst grob (64 px), dann fein (512 px) zwischen den Bildern gerechnet |
| `gbau/gb_stamm.js` (`GBSTAMM`, rein) | was ein Stamm gibt, Trockenzeit, Schnittplan als Zeichnung |
| `gbau/gb_mehr_hirnholz.js` (`HIRNHOLZ`, rein) | 17 Sorten, Belag und Rand für `GBWEG` |
| `gbau/gb_hirn_werk.js` (`GBHIRNWERK`, rein) | die Baupläne, gerufen von `gb_werk_klein.js` |
| `gg/gg_hirnholz.js` (`GGHIRN`), `shell/css/gg_hirnholz.css` | Regal, Rechnung, Abschnitt rechts, Licht der Lampe |

- **Für andere:** `GBHIRN.belag(K, P, { art, muster: 'scheiben' | 'pflaster', L, b, k, rand })` legt den Belag in jeden Umriss; `GBHIRN.palisade(K, L, { zu, aussen })` den Rand.
  Weitere Beläge von außen: `GBWEG.MEHR[id]`, `GBWEG.MEHR_WAHL` (kleiner Haken in `gb_weg.js`).
- **Kleine Haken** (`// natur-hirnholz`): `gb_3d.js`, `gb_weg.js`, `gb_mehr.js`, `gb_liste.js`, `gb_masse.js`, `gb_werk.js`, `gb_werk_klein.js`, `gb_heft.js`, `gb_heft_bild.js`
  (das Bauheft zeichnet Teile aus `K.netz`), `gg/gg_schau_kern.js` (Teile behalten beim Zuschauen ihre Farbe je Punkt), `tools/garten/bilder.py`.

## Kosten (gemessen im Browser-Test, Stufe „mittel“)

| Ding | Zeichenaufrufe | Dreiecke |
|---|---|---|
| Außenküche gerade / über Eck / im Bogen | 15 / 19 / 13 | 7.900 / 11.900 / 12.100 |
| ein Küchenmodul | 12 | 4.300 |
| Möbel (Bank, Tische, Hocker, Sitz, Schaukelbank, Lampe, Wegweiser …) | 2–4 | 580–1.100 |
| Stufen aus Schwellen mit bewachsener Böschung | 7 | 3.800 |
| Pflanztrog | 6 | 600 |
| Weg aus Baumscheiben, 11 m × 1,2 m (430 Scheiben) | 4 | 17.300 |

- **Kein neues Shader-Programm.** Schnittholz benutzt das vorhandene Programm „Bild mit Farbe je Punkt“, Rinde das der Rinde, die eingebrannten Worte das der Pflanzenkarten.
- Küchenmodule rasten beim Anreihen von selbst aneinander ein (gemessen im Test).
- Wegweiser: bis zu sechs Schilder mit eigenen Worten (14 Zeichen); jedes lässt sich auf ein Gebäude oder ein geplantes Ding richten. Gespeichert als `schilder: [{ t, w }]`, geprüft in `rein` des Typs.
- Der Tisch mit Hirnholzfeld hat mit dem Bild „Schach“ immer acht mal acht Felder.
- Bilder: 512 × 512 je Blick, Holz und Zustand, erst wenn das erste Stück davon gebaut wird; 100 bis 330 ms Rechenzeit je Bild, in Stücken von 7 ms zwischen den Bildern.
- Das Licht der Lampe ist eines der geliehenen Lichter (`KERN.lights.borrow`), nur für die nächste Lampe unter 26 m, nur nach Sonnenuntergang.

## Geänderte Tests

- `gbau.test.mjs`: Dinge aus dem Stamm (`T.hirn`) dürfen aus einem einzigen Teil bestehen und kleiner als 0,15 m² sein (ein Hocker); die Zahlenprüfung kennt `stab`.
- `natur_wege.test.mjs`: für den Belag `hirnholz` 1.700 statt 900 Dreiecke je Meter, weil jede Scheibe ein eigener Körper ist.
- `tools/garten/bilder.py`: Dinge aus dem Stamm werden auf gemähtem Rasen fotografiert, niedrige Dinge mit einem eigenen Prüfkasten.

## Noch offen

- Der Wegweiser zeigt auf die Stelle, an der ein Ziel beim Auswählen stand. Wird es danach verschoben, muss man es neu auswählen.
- Höchstens 32 verschiedene Worte je Sitzung (sie teilen sich ein Bild), danach bleibt ein Brett leer.
- „Platz aus Hirnholz“ steht als eigenes Ding im Regal „Stamm“. Kommt `platz-frei` dazu, kann er den Belag mit einem Aufruf von `GBHIRN.belag` anbieten.
- Stämme im Holzlager des Spiels werden erkannt, aber nicht verbraucht, wenn man ein Möbel baut.

## Tests

- `viz3/test/unit/natur_hirnholz.test.mjs` (Jahresringe, Bild der Scheibe, Körper, jede Wahl jedes Dings mit Liste, Preis und Bauplan, Küche in drei Formen, Puzzle, Schnittplan).
- `viz3/test/natur_hirnholz.py` (Regal mit echter Maus, jedes Ding, Wege, Zuschauen, Nacht, Bilder in `out/natur_hirnholz/`).

## Für den Lead

- Der Zweig enthält `feat/natur-wege` (93607647f) und `kern/stil-umbau` (29b7aa98e, V23a) und damit `flaechen`, `linien`, `ideen` von dort; ohne den Haken `GBWEG.MEHR` in `gb_weg.js` gibt es den Belag nicht.
- 19 neue Bilder in `extra/garten-bilder`; `index.json` bei Zusammenstößen mit `python3 tools/garten/bilder.py --index` neu schreiben.
- `gg_schau_kern.js` (Zweig `trupp`) und `gb_heft*.js` haben je einen kleinen Haken, damit Teile mit Farbe je Punkt richtig erscheinen – nützlich auch für andere Teile aus `K.netz`.
