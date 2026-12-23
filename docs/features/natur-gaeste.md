# Gäste und Gartenfest (`feat/natur-gaeste`)

Falko, 22.12.2026, 23:32: „Gäste und Gartenfest – bis zwölf Leute kommen, nehmen deine Wege, sitzen, grillen. Du siehst, ob Platz und Wege reichen.“
Auftrag: `docs/plans/auftraege/natur-gaeste.md`, gemeinsamer Teil `natur-gemeinsam.md`. Arbeitet in einer eigenen Sitzung mit eigenem Rechner.

## Was neu ist

- Knopf **„Gäste“** oben im Gartenplaner: Kaffee am Nachmittag, Grillabend, Kindergeburtstag, Weinabend – für 2, 4, 8 oder 12.
- Die Gäste kommen in kleinen Gruppen über die Brücke, winken, nehmen die Wege (auch geplante und freie), sehen sich an, was es zu sehen gibt, holen
  sich Essen, sitzen, stehen im Kreis und reden, Kinder laufen, schaukeln (die Schaukel schwingt wirklich) und spielen im Sand, einer steht am Grill.
  Niemand geht durch Wände, Beete, Wasser oder einen anderen; auf schmalen Wegen tritt einer zur Seite.
- Tisch mit Essen, Grill (wenn der Garten keinen hat), Lichterkette und Laterne stehen nur während des Fests da. In der Dämmerung gehen die Lichter an, die
  geplante Feuerstelle brennt.
- Zusehen von oben, im Plan (jeder Gast ein Punkt) oder mittendrin. Die Uhr läuft durch den Abend, ein Grillabend dauert etwa sieben Minuten; „Gleich
  auswerten“ rechnet ihn sofort zu Ende.
- Danach **fünf Befunde** mit einer Nummer im Plan und, wo ein Klick hilft, dem Klick: Sitzplätze, Weg zu schmal für zwei, Engstelle, Schlange am Essen,
  Sonne um vier, Plätze, die niemand nutzt, Lautstärke bei den Nachbarn, dunkler Heimweg.

## Technik

| Datei | was |
|---|---|
| `gbau/gb_gaeste_rein.js` | der Garten als Raster (25 cm), Wegsuche, die Gäste und was sie tun – rein, ohne Seite prüfbar (`GBGAESTE`) |
| `gbau/gb_gaeste_regeln.js` | was das Fest über den Garten sagt, Abhilfen, freie Plätze – rein (`GBGAREGELN`) |
| `gg/gg_gaeste_fig.js` | Figuren: jede Datei einmal, geteilte Bewegungen, je Person 3 Zeichenaufrufe, Kinder mit eigenen Farben (`GGGAFIG`) |
| `gg/gg_gaeste_ton.js` | leise Stimmen, Lachen, Gläser – gerechnet; kleines Radio mit gemeinfreier Musik (`GGGATON`) |
| `gg/gg_gaeste_stimmung.js` | Tisch, Essen, Grill, Lichterkette, Laternen (`GGGASTIM`) |
| `gg/gg_gaeste.js` | liest den Garten, zeigt das Fest, Fenster, Marken im Plan, Abhilfen (`GGGAESTE`) |

Gleicher Startwert – gleiches Fest: „Noch einmal einladen“ holt dieselben Leute, so sieht man, ob eine Änderung hilft.

## Kosten

Zwölf Gäste: im Mittel 1,0 bis 1,4 ms Rechenzeit je Bild, höchstens 2,2 ms (gemessen auf dem Testrechner ohne Grafikkarte), 36 Zeichenaufrufe für die
Figuren, etwa 95 000 Dreiecke. Raster des Gartens beim Einladen: 170 ms einmalig. Ohne Fest: nichts (kein Laden, keine Figur, kein Takt).

## Geänderte Stellen in fremden Dateien (markiert `natur-gaeste`)

- `gbau/gb_innen.js`: Auf dem „Sitzplatz“ (Tisch und zwei Bänke auf Kies) konnte sich niemand setzen – er war in der Liste, seine Plätze wurden aber nie
  eingetragen. Eine Zeile.

## Tests

`viz3/test/unit/natur_gaeste.test.mjs` (27), `viz3/test/natur_gaeste.py` (Browser).
