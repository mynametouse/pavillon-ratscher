# Natürlich gestalten: Dinge für draußen, Licht, Feuer, Dekoration (`feat/natur-aussen`)

Falko, 22.12.2026: „mehr Interieur, Exterieur, Gartengestaltungsmöglichkeiten aller Couleur …, möglichst sehr realistisch“. Falko, 23.12.2026: „schöne
Dekorationen in der Nacht, also auch Beleuchtung, ob jetzt an den Gebäuden, … auf den Wiesen, vielleicht das flackernde Lagerfeuer, … Dekos,
Blumensträuße, ja, alles was so schöne Gartendekoration, auch am Abend, stimmungsvolle Kerzen, stimmungsvolle Lichter, alles was sozusagen gemütlich macht“.
Das Erleben (liegen, lesen, Musik) macht `verweilen`, fertige Ecken macht `szenen`; was in die Gebäude gehört, macht `natur-innen`.

## Was neu ist

- **Der Abend leuchtet.** Lampen, Kerzen und Feuer beleuchten Gras, Wege, Wände, Möbel und Gesichter um sich herum warm; Flammen flackern leicht und jede
  anders. In der Dämmerung geht draußen alles von selbst an. In „Jahreszeit und Licht“ steht der Schalter **„Alle Lichter an“** (aus: alles dunkel; seit V26 auch am Bach und in den Häusern, `time/abend.js`).
- **Lichterketten von Punkt zu Punkt**, gezeichnet wie ein Weg (Regal „Einrichtung“ → „Licht“): an einem Baum mit einem Seil um den Stamm, wie er wirklich
  dasteht, an einem Haus am Haken unter der Traufe (Blechgarage von heute, Bungalow, Holzhaus, Carport, geplante Bauten), sonst an eigenen Pfosten; wo sich zwei
  Ketten treffen, hängen beide an einem Pfosten. Dazwischen hängen sie durch und schwingen im Wind. Sieben Arten: Birnen, feine Lichtpunkte, Lampions, Laternen
  am Seil, Laternen in den Ästen eines Baums, Wimpel aus Stoff, Girlande mit Rosen und Licht.
- **Licht** (12): Lichterkette an zwei Pfosten, Laterne am Schäferhaken, drei Laternen, Bambusfackeln, Windlichter im Glas, Wegleuchten, Leuchtkugeln,
  Wandlaterne, Wandleuchte (beide greifen die Hauswand unter dem Zeiger), Strahler für Bäume, Leuchtgräser, Lichterbogen.
- **Feuer** (6): Lagerfeuer mit Glut, Funken und Rauch, Schwedenfeuer, Feuerkorb, Kessel am Dreibein, Grillplatz aus Naturstein, Lehmofen; die Feuerschale von
  vorher hat jetzt gespaltene Scheite, Glut und lebendige Flammen statt spitzer Tüten, der Feuerplatz aus dem Bauregal aufgestellte Scheite mit Rinde,
  Glutstücke und einen Stapel Brennholz statt eines Kastens. Rauch steigt als eine weiche Fahne aus blassen Fäden, nur dicht über den Flammen rötlich.
- **Sitzen** (8), **Wasser** (4: Vogeltränke, Zinkwanne mit Seerosen, Schwengelpumpe – E pumpt –, Schale mit Schwimmkerzen).
- **Dekoration** (12): Rosenstrauß im Krug, Wiesenstrauß in der Kanne, Dahlien, Sonnenblumen im Eimer (jede Blüte ist als ihre Sorte zu erkennen), Türkranz,
  Kerzenkranz, Kissen und Decken, Picknick, gedeckte Tafel für sechs, Windspiel (schwingt und klingt im Wind), Insektenhotel, Rankbogen voller Rosen. Der
  Kranz hängt auch an der Haustür und geht mit ihr auf und zu.
- **Lampen finden immer Platz an der Wand:** Wer eine Wandlaterne vor ein Fenster, einen Klappladen, einen Stuhl an der Wand oder eine Tür hält (zu oder offen),
  bekommt die nächste freie Stelle dieser Wand, auch weiter weg oder zur Not darüber. Ein Blumenkasten kommt unter das Fenster. Was schon hängt, ist belegt.
  „Geht nicht“ heißt es nur, wenn die ganze Wand voll ist.
- **Pflanzen in Dingen** (12): Blumenkasten mit Geranien und Blumenampel für die Hauswand, Kräutertreppe aus Weinkisten, Blumenampel am Haken, Spalierbirne, Bohnentipi, Tomaten unter ihrem Dach, Holzkarre voll Blumen,
  bepflanzte Gummistiefel, Tontöpfe, Hortensie im Weinfass, Erdbeerturm.
- **Alter Boden:** Die Betonplatte am Tor (über dem Bach) ist verwitterter Beton mit Fugen, Moos und bröckelnden Kanten statt einer glatten Fläche, die
  Pflanzlöcher von heute sind krümelige Erde (`garden/boden_alt.js`).
- **Der Rasen bleibt Rasen:** unter Fackeln, Lampen und Bögen wächst er weiter, unter Möbeln ist er kurz; nur um eine Feuerstelle ist der Boden getreten.

## Technik

- **Licht ohne neue Lampen:** `core/assets.js` `NAHLICHT` – eine Zahlenliste (bis 14 Lampen), die alle Materialien mit `patchSV` mitlesen; brennt nichts,
  kostet sie einen Vergleich. `gg/gg_dinge_abend.js` (`GGABEND`) sammelt alle Lampen und fasst ferne zusammen (`gg_dinge_abend_rein.js`, rein, getestet).
- **Flammen, Lichthöfe, Funken, Rauch:** `gg/gg_dinge_schein.js` (`GGSCHEIN`), ein Netz, das **einzige neue Programm** (`gg-schein`). Leuchtkugeln und Lampions
  leuchten schwach und tragen vorn einen eigenen Lichthof (`vor`): hell in der Mitte, farbig am Rand, keine weiße Scheibe.
- **Dinge:** je Art eine reine Datei `{ stoff, dinge, bau }`: `gg_dinge_licht`, `_feuer`, `_sitz`, `_wasser`, `_deko`, `_topf`; `gg_dinge_daten.js` sammelt sie
  (`MEHR`). Helfer: `gg_dinge_hilf.js` (Pfosten, Scheite, Steine, Kissen, Aschefleck, Sträucher), `gg_dinge_blumen.js` (Blüten Blatt für Blatt). Neue Felder:
  `such`, `boden`, `daemmer`, `zuend`, `gross`, `kahl` (kein Gras darunter), `rasen` (steht auf dünnen Füßen im Rasen).
- **Laub und Blüten als Karten:** Teil `karte` in `GGDATEN.geo` mit zwei gezeichneten Bögen (`gg_dinge_bilder.js` `laubbogen`, `bluetenbogen`): dichtes Laub mit
  einem Zehntel der Dreiecke. Jede Karte hat eine eigene Rückseite mit derselben Normalen (der Stoff selbst ist einseitig): ohne sie war das Laub von hinten schwarz.
  Bögen mit 1024 px, auf langsamen Rechnern 512.
- **Lichterketten:** `gbau/gb_kette.js` (rein: Arten, Halt, Durchhang, Typ `lichterkette-frei`), `gg/gg_dinge_kette_rein.js` (rein: Teile), `gg/gg_dinge_kette.js`
  (`GGKETTE`: sucht Stamm und Wand im Modell, baut, schaltet). Der Typ steht wie „Ding“ neben dem Katalog (`GBMEHR.allein`), nicht in `GBKAT.TYPEN`.
- `gg/gg_dinge_wand.js` (`GGWAND`: was an Hauswand und Haustür hängt) mit `gg_dinge_wand_rein.js` (rein: die ganze Wand von vorn in Zellen von 2,5 cm, alle freien Plätze;
  Felder `haft`, `unter`, `tuer` in den Daten), `gg/gg_dinge_tun.js` (`GGTUN`: Windspiel, Pumpe).
- Kleine markierte Haken (`// natur-aussen`): `core/assets.js`, `gg_dinge.js`, `gg_dinge_daten.js`, `gg_innen.js`, `gg_nutzen.js`, `gg_feuer.js`, `gg_einrichten.js`,
  `gg_sonne.js`, `gb_innen.js`, `gb_regeln.js`, `gb_masse.js` (Lichterketten zählen nicht als Nachbar), `gb_liste.js`, `gb_katalog.js`, `gb_mehr.js`,
  `gb_bilder.js`, `gb_3d.js`, `gb_bau.js` und `gb_werk_klein.js` (Feuerplatz), `garden/boden_echt.js`, `tools/garten/bilder.py`.

## Kosten

- Ein Ding: höchstens 4 400 Dreiecke und 6 Netze, Schaustücke (Tafel, Insektenhotel, Rankbogen, Lichterbogen) bis 8 000. Eine Lichterkette von 9 m: 3 300–8 000.
- Shader-Programme an der Feuerecke: 187 bei Tag, 189 am Abend (Lauf 51205173104, `:abend`).
- Ein voller Abend am Bungalow, 26 Dinge mit 21 Lampen (Lauf 51236177020, `:haus`, mit – ohne – wieder mit): 500 statt 417 Zeichenaufrufe, 2,10 statt
  2,01 Millionen Dreiecke.
- Eine Lampe an die Wand halten: Die erste Suche an einer Wand liest sie ein, danach kostet jede weitere rund 2 ms. Das Einlesen dauerte am nachgebauten Haus
  ohne Browser rund 0,3 s auf einem überlasteten Rechner; im Browser ist es nicht gemessen.
- Der Takt läuft nur, solange etwas brennt; ohne ein einziges Ding wird nichts geladen und nichts gerechnet.

## Tests

- `natur_aussen.test.mjs` (Daten, Größe, Dreiecke), `natur_aussen_licht.test.mjs` (Lampen, Flackern), `natur_aussen_kette.test.mjs` (Halt, Durchhang, Teile, Stamm),
  `natur_aussen_wand.test.mjs` (Platz neben Fenster, Laden, Tür, weiter weg, darüber, neben dem, was schon hängt).
- `viz3/test/natur_aussen.py`: ohne Abschnitt jedes Ding bei Tag, `:abend` eine Feuerecke von Tag bis Nacht, `:haus` am Bungalow, `:nah` alles Brennende von nah,
  `:kette` Lichterketten. `natur_aussen_bilder` rechnet fehlende Kartenbilder.
- Geändert mit Grund: `garten_innen_nutzen.py` zählt Flammen in `GGSCHEIN` statt in der alten Gruppe; `garten_modelle.test.mjs`: Flammen und Schein sind keine Netze
  bei Tag, auf der Picknickdecke sitzt man tiefer. `natur_aussen.py:haus` hält Lampen an Fenster, Laden und Tür, bevor die anderen hängen (Hängendes ist
  jetzt belegt), und lässt auch den Platz über dem Fenster gelten.

## Noch offen

- Was nach Lauf 51236177020 (Stand 30b344e0) dazukam, hat noch kein Browser gezeichnet: die Suche über die ganze Wand, ovale Birnenblätter, Moos in Polstern auf
  der Betonplatte.
- Kartenbild der Spalierbirne neu rechnen (es zeigt noch die alten Blätter): Liste `viz3/extra/natur-aussen/bilder_neu.txt`, Thema `natur_aussen_bilder`; danach die Liste leeren. Die sieben Karten der gezeichneten
  Lichterketten sind Ausschnitte aus den Abendbildern von `natur_aussen:kette` (`k_nacht_…`), nicht aus dem Werkzeug.

## Für den Lead

- `gbau/gb_mehr_aussen.js`: `AUSSEN2` hat zusätzlich `allein` (Typen neben dem Katalog); in `gb_mehr.js` und `gb_katalog.js` je eine Zeile dazu.
- `core/assets.js`: der Block `NAHLICHT` gehört zu `patchSV`; nichts sonst geändert.
- `garden/boden_echt.js`, `gbau/gb_3d.js`: `frisch` – unter frisch aufgestellten Dingen kein getretener Boden, nur um Feuer.
- `tools/garten/bilder.py`: wartet auf das Rasenfoto der Bühne, zählt für Dinge auf dem Rasen den Kasten davor nicht mit, kennt Lichterketten.
- Fehlen nach dem Zusammenführen Kartenbilder, rechnet sie das Thema `natur_aussen_bilder`.
