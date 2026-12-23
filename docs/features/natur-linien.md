# Hecken, Zäune und Trockenmauern entlang freier Linien (`natur-linien`)

Stand 23.12.2026, Zweig `feat/natur-linien`. Falko: „… Zäune … letztendlich alles ist sehr gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch
organische Strukturen“, „möglichst sehr realistisch“, „wirklich schöne kleine Details“.

## Was neu ist

Im Regal „Hecken und Zäune“ stehen drei Dinge, die man mit der Maus zieht statt in geraden Stücken setzt, mit einer Karte je Sorte:

- **Zaun** (`zaun-frei`): Kastanienstaketen am Draht, Staketenzaun, Flechtzaun aus Weide oder Hasel, alter Spaltzaun, Astzaun, Lattenzaun, Koppelzaun, Jägerzaun, Sichtschutz aus Leisten,
  Maschendraht. Holz frisch, vergraut oder bemoost. Ein Tor (geht auf, in der Machart des Zauns: Weidetor, Gitter, Äste, Leisten, Stahlrohr mit Draht) oder eine
  Lücke an jeder Stelle: Abschnitt „Durchgang“ in den Eigenschaften (`gg/gg_linien.js`), Stelle und Weite mit dem Regler. Am Zaun auf Wunsch Kletterrosen oder Clematis.
- **Hecke** (`hecke-frei`): Schnitthecke, Wolkenhecke, Buchs-Einfassung; **Blütenhecke** aus einzelnen Sträuchern (Holunder, Hundsrose, Flieder, Hasel, Schneeball,
  Weigelie, Spierstrauch, Felsenbirne, Kornelkirsche, Falscher Jasmin – jeder mit eigener Größe, Haltung, Blütezeit und Beeren); **Benjeshecke** aus Schnittgut zwischen
  zwei Reihen Pfählen; **Lavendelband**.
- **Trockenmauer** (`mauer-frei`): Trockenmauer, Sitzmauer, Weinbergmauer, Friesenwall und **Mauer mit Hangbeet** (vorn Stein, 13 cm je Meter
  zum Hang geneigt, dahinter Erde mit Beet und Wiese, an beiden Enden auslaufend); Sandstein, roter Sandstein, Kalkstein, Schiefer, Feldsteine; nur Stein, etwas Grün
  oder reich bewachsen (Thymian, Mauerpfeffer, Polster-Glockenblume, Steinkraut, Farn, Moos in den Fugen). Eine Lücke bekommt auf beiden Seiten Kopfsteine.

Alles folgt dem Boden, Pfosten stehen senkrecht. Pfosten sitzen in den Abständen des Handwerks, in der Kurve enger, damit gerade Riegel aufliegen.

## Technik

- `gbau/gb_linie.js` (GBLINIE, rein): die Linie als Weg (`linie`, `at(s)`), Pfosten (`posten`), Netze aus Körpern (`loft`, `rohr`, `scheit`, `rundpfosten`, `riegel`,
  `latte`, `karte`), Schnitthecken (`koerper`, `belaubt`), Tore (`torblatt`), Berater (`rat`), Sorten für den Katalog.
- `gb_linie_zaeune.js` sechs der Zaunarten · `gb_linie_mauer.js` (LINIENMAUER) die Mauern: Schichten und Fugen aus `GBGEL.lagen` (nie Fuge auf Fuge), jeder Stein ein eigener
  Körper mit unebener Ansicht, eigenem Ton, dunklen Fugen; beide Seiten neigen sich nach innen (10 cm je Meter), Binder, Kopfsteine, Decksteine; lange Mauern in verzahnten
  Stücken von 7 m · `gb_linie_busch.js` (LINIENBUSCH) Sträucher, Benjeshecke, Kletterpflanzen.
- Alles sind Teile `K.netz` mit Farbe je Ecke, nach Material zusammengefasst: ein Zaun 1–3, eine Mauer 1 (dazu die Pflanzen), eine Blütenhecke 5–8 Zeichenaufrufe.
- `gb_linie_bild.js` (GBLINBILD): zwei neue Shader-Programme (Holz/Rinde/Stein und Blätter). Bilder `hecke.webp`, `wild.webp` (je 512 px, unter 80 kB) aus CC0-Fotos,
  zusammengesetzt mit `tools/garten/linien_laub.py`. Was in den Fugen wächst, sind Pflanzen von `natur-flaechen` (`gruen`), vier Arten kommen dazu (`ln_…`).
- Jahreszeit: Blätter kommen und gehen über die Alpha-Schwelle, Blüten und Beeren sind je Monat ein Material, das nur in seiner Zeit sichtbar ist.
- Haken in fremden Dateien (mit `natur-linien` markiert): `gb_3d.js` (Material, Torflügel, Schatten), `gb_echt_rein.js` (weicher Schatten am Boden), `gb_regeln.js`,
  `gb_liste.js` (Preise), `gb_masse.js`, `gb_katalog.js` (`rein`), `gb_aufbau.js` (eigene Schritte), `gg_zeichnen.js`.

## Tests

- `viz3/test/unit/natur_linien.test.mjs` (16 Tests): Pfosten, Netze, Außenseiten, Höhen, Dreiecke, Gehen, Tore, Hecken, Mauern, Sträucher, Rosen, Grenzabstand.
- `viz3/test/natur_linien.py` (Browser): jede Sorte steht, Zeichenaufrufe, Programme, der Gehende hält an und kommt durchs Tor, Rasen, Berater, Bilder nah und fern.
- `viz3/test/natur_linien_bilder.py`: die Kartenbilder, gerechnet auf GitHub Actions.
- Geänderte Erwartungen: `garten_zaeune` (drei Sorten mehr im Regal), `garten_aufbau` (liegende Linien dürfen eigene Schritte mitbringen und halten dann dieselben
  Regeln), `garten_bilder` (Karten je Sorte zählen mit).
