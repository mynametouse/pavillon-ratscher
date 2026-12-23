# Hecken, Zäune und Trockenmauern entlang freier Linien (`natur-linien`)

Stand 23.12.2026, Zweig `feat/natur-linien`. Falko: „… Zäune … letztendlich alles ist sehr gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch
organische Strukturen“, „möglichst sehr realistisch“, „wirklich schöne kleine Details“.

## Was neu ist

Im Regal „Hecken und Zäune“ stehen drei Dinge, die man mit der Maus zieht statt in geraden Stücken setzt, mit einer Karte je Sorte:

- **Zaun** (`zaun-frei`): Kastanienstaketen am Draht, Staketenzaun, Flechtzaun aus Weide oder Hasel, alter Spaltzaun, Astzaun, Lattenzaun, Koppelzaun, Jägerzaun, Sichtschutz aus Leisten,
  Maschendraht. Holz frisch, vergraut oder bemoost. Ein Tor (geht auf, in der Machart des Zauns: Weidetor, Gitter, Äste, Leisten, Stahlrohr mit Draht) oder eine
  Lücke an jeder Stelle: Abschnitt „Durchgang“ in den Eigenschaften (`gg/gg_linien.js`), Stelle und Weite mit dem Regler. Am Zaun auf Wunsch Kletterrosen (gefüllte
  Blüten) oder Clematis: Sie steigen am Pfosten auf, liegen am Zaun entlang und hängen zum Teil darüber; nichts wächst durch die Bretter. Oder Efeu: eine grüne Wand, auch
  im Winter. Am Fuß bleibt etwas Gras stehen, wo der Mäher nicht hinkommt (abwählbar, für Kies und Pflaster).
- **Hecke** (`hecke-frei`): Schnitthecke, Wolkenhecke, Buchs-Einfassung; **Blütenhecke** aus einzelnen Sträuchern (Holunder, Hundsrose, Flieder, Hasel, Schneeball,
  Weigelie, Spierstrauch, Felsenbirne, Kornelkirsche, Falscher Jasmin – jeder mit eigener Größe, Haltung, Blütezeit und Beeren); **Benjeshecke** aus Schnittgut zwischen
  zwei Reihen Pfählen; **Lavendelband**, Pflanze für Pflanze: jede anders groß und geneigt, auf
  dünnen Stielen graue Knospen im Juni, violette Ähren im Juli, im August geschnitten, im Winter silbergrau.
- **Trockenmauer** (`mauer-frei`): Trockenmauer, Sitzmauer, Weinbergmauer, Friesenwall und **Mauer mit Hangbeet** (vorn Stein, 13 cm je Meter
  zum Hang geneigt, dahinter Erde mit Beet und Wiese, an beiden Enden auslaufend); Sandstein, roter Sandstein, Kalkstein, Schiefer, Feldsteine; nur Stein, etwas Grün
  oder reich bewachsen (Thymian, Mauerpfeffer, Polster-Glockenblume, Steinkraut, Streifenfarn und Moos in den Fugen, Wurmfarn am Fuß) oder von Efeu überwachsen. Die
  Sitzmauer trägt Sitze aus Eichenbrettern, etwa alle fünf Meter einen, dort wo sie am geradesten läuft (abwählbar): Man geht hin und setzt sich darauf (Taste E, Blick
  zu der Seite, von der man kam). Eine Lücke bekommt auf beiden Seiten Kopfsteine.

**Anschlüsse.** Wo ein Ende auf etwas trifft, schließt es an: zwei Zäune teilen sich einen Pfosten (auch mitten im anderen, am Tor dessen Pfosten), ein Zaun endet im Laub der
Hecke, vor den Steinen der Mauer, mit dem letzten Pfosten an Hauswand, Garage oder am Drahtzaun von heute; Hecken und Mauern füllen die Ecke und werden an einer schrägen Wand schräg
geschnitten; frei wachsende Sträucher bleiben einen halben Meter vor dem Haus. Das Ende darf 45 cm (am Haus 60 cm) daneben liegen. Was nur daran entlangläuft – ein neuer Zaun über dem
alten, ein Zaun vor der Hecke –, bleibt, wie es gezeichnet ist. Beim Zeichnen fängt die Hauswand das Ende („schließt hier an“), mit Alt fängt nichts.

Alles folgt dem Boden, Pfosten stehen senkrecht. Pfosten sitzen in den Abständen des Handwerks, in der Kurve enger, damit gerade Riegel aufliegen.

## Technik

- `gbau/gb_linie.js` (GBLINIE, rein): die Linie als Weg (`linie`, `at(s)`), Pfosten (`posten`), Netze aus Körpern (`loft`, `rohr`, `scheit`, `rundpfosten`, `riegel`,
  `latte`, `karte`), Schnitthecken (`koerper`, `belaubt`), Tore (`torblatt`), Berater (`rat`), Sorten für den Katalog.
- `gb_linie_zaeune.js` sechs der Zaunarten · `gb_linie_mauer.js` (LINIENMAUER) die Mauern: Schichten und Fugen aus `GBGEL.lagen` (nie Fuge auf Fuge), jeder Stein ein eigener
  Körper mit unebener Ansicht, eigenem Ton, dunklen Fugen; beide Seiten neigen sich nach innen (10 cm je Meter), Binder, Kopfsteine, Decksteine; lange Mauern in verzahnten
  Stücken von 7 m · `gb_linie_busch.js` (LINIENBUSCH) Sträucher, Benjeshecke, Kletterpflanzen · `gb_linie_farn.js` (LINIENFARN) Farne und Efeu ·
  `gb_linie_lavendel.js` (LINIENLAVENDEL) eine eigene Pflanze von `gb_gruen.js` mit eigenem Aufbau (`ARTEN.ln_lavendel.baue`).
- `gb_linie_stoss.js` (GBSTOSS, rein bis auf `haeuser` und `setze`): Ein Ding wird aus seinen eigenen Angaben gebaut und kennt seine Nachbarn nicht. Deshalb rechnet GBSTOSS bei jeder
  Planänderung (`gb_modus.js`, vor dem Bauen) aus, wer wen trifft, und schreibt es in die Angabe `o.stoss`, die niemand wählt: um wie viel ein Ende gekürzt, wohin es geführt wird, ob dort schon
  ein Pfosten steht, wo einer stehen muss. Fest bleibt, was fester ist: Haus vor Mauer vor Hecke vor Zaun, von zwei gleichen das ältere. `linie(f, q, stoss)` führt den Weg danach.
- Alles sind Teile `K.netz` mit Farbe je Ecke, nach Material zusammengefasst: ein Zaun 1–3, eine Mauer 1 (dazu die Pflanzen), eine Blütenhecke 5–8 Zeichenaufrufe.
- `gb_linie_bild.js` (GBLINBILD): zwei neue Shader-Programme (Holz/Rinde/Stein und Blätter). Bilder `hecke.webp`, `wild.webp`, `mauer.webp` (je 512 px, unter 85 kB, erst geladen, wenn sie jemand braucht) aus CC0-Fotos,
  zusammengesetzt mit `tools/garten/linien_laub.py`. Was in den Fugen wächst, sind Pflanzen von `natur-flaechen` (`gruen`), vier Arten kommen dazu (`ln_…`).
- Jahreszeit: Blätter kommen und gehen über die Alpha-Schwelle, Blüten und Beeren sind je Monat ein Material, das nur in seiner Zeit sichtbar ist.
- Haken in fremden Dateien (mit `natur-linien` markiert): `gb_3d.js` (Material, Torflügel, Schatten), `gb_echt_rein.js` (weicher Schatten am Boden), `gb_regeln.js`,
  `gb_liste.js` (Preise), `gb_masse.js`, `gb_katalog.js` (`rein`), `gb_aufbau.js` (eigene Schritte), `gg_zeichnen.js`.

## Kosten

Linie von 11,7 m. Zeichenaufrufe aus dem Lauf 51207785190 (Stufe „mittel“, echter Platz), Dreiecke und Rechenzeit fürs Bauen (einmal, beim Setzen) mit Node:

| | Zeichenaufrufe | Dreiecke | Rechenzeit |
|---|---|---|---|
| Zäune | 1–2, dazu 1 für das Gras am Fuß | 800 (Maschendraht) bis 21 000 (Astzaun), dazu Gras 8 000 | 5–70 ms |
| Rosen, Clematis dazu | 3 | 6 500–8 000 | 10–30 ms |
| Efeu am Zaun | 1 | 4 000 | 40 ms |
| Schnitthecke, Wolke, Buchs | 2, dazu 2 für den Mulch | 8 000–15 000 | 100–160 ms |
| Blütenhecke | bis 9, was in einem Monat blüht ist einer | 30 000 | 180 ms |
| Benjeshecke | 6 | 35 000 | 150 ms |
| Lavendelband | 3 | 2 300, dazu Pflanzen 14 500, in Knospe und Blüte 36 500 | 15–110 ms |
| Mauern | 2–3 (Stein, Farne und Efeu, Eichensitz), dazu 1 für die Pflanzen | 24 000–51 000, dazu Pflanzen 18 000–40 000 (Hangbeet, Friesenwall) | 90–200 ms |

Alle Sorten nacheinander gesetzt: acht Shader-Programme mehr (187 → 195), darin auch die für Maschendraht, Mulchstreifen (`natur-wege`) und Pflanzen (`natur-flaechen`).
Eigene sind nach Bauart zwei: eines für Holz, Rinde und Stein, eines für Blätter, Blüten und Beeren. Hecken erscheinen erst, wenn ihre Blattbilder geladen sind.

## Noch offen

- Die Kartenbilder rechnet `natur_linien_bilder` bei jedem Lauf neu; ins Repo kommen sie von Hand (Artefakt → `viz3/extra/garten-bilder/dist/gbau/bilder/`, dann
  `python3 tools/garten/bilder.py --index`).
- Im Plan von oben enden die Linien noch dort, wo sie gezeichnet wurden; der Anschluss ist nur gebaut.
- Einen gemeinsamen Pfosten bekommen nur freie Linien. An einem geraden Zaun aus Feldern (`zaun`, `lattenzaun` …) steht der letzte Pfosten daneben wie an einer Wand.
- Kletterrosen im Winter: nur das Laub geht, die Triebe bleiben – mehr nicht.

## Tests

- `viz3/test/unit/natur_linien.test.mjs` (21 Tests): Pfosten, Netze, Außenseiten, Höhen, Dreiecke, Gehen, Tore, Hecken, Mauern, Sträucher, Rosen, Efeu, Gras, Sitz, Grenzabstand.
- `viz3/test/unit/natur_linien_stoss.test.mjs` (10 Tests): gemeinsamer Pfosten bei allen Zaunarten, Abstand zur Wand aus drei Richtungen (nichts in der Wand, höchstens 6,5 cm davor), Ecken von Hecke und
  Mauer, kein Laub im Haus, nichts wird gekürzt, was nur entlangläuft.
- `viz3/test/natur_linien.py` (Browser): jede Sorte steht, Zeichenaufrufe, Programme, der Gehende hält an und kommt durchs Tor, Rasen, Berater, Bilder nah und fern.
- `viz3/test/natur_linien_bilder.py`: die Kartenbilder, gerechnet auf GitHub Actions.
- Geänderte Erwartungen: `garten_zaeune` (drei Sorten mehr im Regal), `garten_aufbau` (liegende Linien dürfen eigene Schritte mitbringen und halten dann dieselben
  Regeln), `garten_bilder` (Karten je Sorte zählen mit).

## Für den Lead

- `gb_aufbau.js`: Linien liegen (`fl: true`) und bekommen deshalb nicht den allgemeinen Bauplan; eigene Schritte (`B.phasen`) gelten trotzdem – eine Zeile am Anfang der
  Funktion.
- Wortgleich mit `natur-wege` c23a883 geändert (gibt beim Zusammenführen keinen Konflikt): `gb_bilder.js`, `tools/garten/bilder.py`, `garten_bilder.test.mjs`. Von hier kommt
  dort dazu: Karten je Sorte zählen in der Summe mit, und das Rezept der Kamera für die drei Linien.
- `modules.txt`: `gb_gruen_arten.js` und `gb_gruen.js` stehen vor `gb_linie_zaeune.js`, weil die Mauer ihre Pflanzen dort anmeldet.
