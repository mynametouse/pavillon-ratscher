# V25 – Zusammenführung (feat/natur-v25)

Grundlage: V24 (live seit 23.12.2026, 07:15). Hier steht nur, was beim Zusammenführen entschieden wurde; die Themen haben ihre eigenen Beschreibungen (`natur-<thema>.md`).

## Drin

| Thema | Stand | Worum es geht |
|---|---|---|
| haerte | 176f30b0 | alles einmal benutzt: Kopien mit Kabeln und Rohren, genaue Orte, Rückgängig ohne Leerschritte, Nachbau in node |
| menue | f686770b | eine Ordnung für alle Fenster, „Nur der Garten“ (G), Startseite, Knöpfe am gewählten Ding |
| sinn | 198735de | was schwebte oder ineinander steckte; Sträucher von heute weichen; Leitungen im Boden |
| blick | 1b034e8f | Rasen, Wiesen, Erde, Felder, Kies, Abendton, Schnee auf allem, Eiche am Baumhaus, Nachbarhof |
| roboter | 50201c50 | Mähroboter mit Streifen und Station, Beetroboter, Ventilkasten |
| stimmig | f09c916e | ein Gedanke je Garten, Rücken für jeden Platz, eine Pflanzung, ein Ton für alle Häuser |
| maschinen | 38a22677 | zwanzig Holzmaschinen im Regal „Technik“ |

## Nahtstellen

- **Pflanzung der Beete** (`gb_ideen_natur.js`, `pflanzungFuer`): die Regel von `stimmig` (eine Pflanzung je Garten, eine zweite am Hauptplatz, Farn im Schatten), gerechnet mit der Sonne von heute aus
  `sinn` (`s6h`, ohne den Pavillon, den es nicht gibt). Farn in voller Sonne nur unter einer geplanten Krone.
- **Gehölze der Stile:** die Auswahl von `stimmig` (Felsenbirne, Feldahorn, Hainbuche); sie enthält keine Eibe, damit ist auch der Fund von `sinn` erledigt.
- **Planer öffnen** (`gb_modus.js`): `menue` wählt die Ansicht beim Öffnen, `haerte` sagt danach einmal, wenn ein Entwurf Dinge aus einer neueren Fassung enthält.
