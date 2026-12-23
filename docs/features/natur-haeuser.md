# Häuser zum Wohlfühlen: Schäferwagen, Jurte, Rundhaus, Teehaus, Baumhaus, Fass-Sauna (`feat/natur-haeuser`)

Falko, 23.12.2026 (00:06): „Auch … die Gebäude von innen, die bestehenden oder auch die neuen, sollen wesentlich detaillierter sein und liebevoll
ausgestattet und realistisch und detailreich und möglichst so, dass man sich einfach grundsätzlich wohlfühlen kann in dem Garten“. Hier entstehen
sechs neue Bauten für die Bibliothek des Planers, auch runde und gewachsene Formen. Lieber sechs, die innen und außen begeistern, als zwölf halbe.

## Was neu ist

| Bau | Was ihn ausmacht | Einstellbar (außer Größe und Farbe) |
|---|---|---|
| **Schäferwagen** | Wagen auf vier Speichenrädern mit rundem Blechdach, Koje mit Vorhang, Klapptisch am Fenster, kleiner Ofen, Kräuter an der Stange | Räder (Holzspeichen, Eisen, Gummi), Dachhaut (Stehfalz, Wellblech, Schindeln), Fensterläden, Veranda |
| **Jurte** | rundes Zelthaus auf Holzdeck: Scherengitter, Dachstangen, Lichtkranz, Filz und Segeltuch; lange Bank mit Kissen, Teetisch, Kochregal | Segeltuch (Naturweiß, Sand, Oliv), Zierband (Rostrot, Blau, ohne) |
| **Rundhaus** | Rundholz, Lehm mit eingemauerten Holzscheiten, Gründach mit Oberlicht; Lehmbank ringsum, Lehmofen, rundes Regal, Hängesessel | Wand (Lehm mit Holzscheiten oder glatt verputzt), Dach (Kräuter und Blüten oder Gras) |
| **Teehaus** | geschwungenes Schindeldach, Schiebewände mit Papier, Lattenläden, Matten, Bildnische, rundes Fenster, umlaufender Steg | Schiebewände (Papier oder Glas), Schiebeläden |
| **Baumhaus** | auf eigenen Stützen neben einer Eiche, damit der Baum nichts trägt; Hängesteg, Treppe, Netzgeländer, Korb am Flaschenzug, Schaukel; innen Koje, Truhenbank, Klapptisch | Höhe des Bodens (1,6 / 2,2 / 2,8 m), Eiche gezeigt oder ohne Baum |
| **Fass-Sauna** | liegendes Fass aus Dauben und Stahlreifen, zwei Bänke, Holzofen mit Steinen, rundes Fenster, kleine Veranda, Schwalleimer am Pfosten | Dachhaut (Schindeln oder Blech), Schwalleimer |

- **Gebaut, nicht modelliert:** jedes Haus besteht aus einzelnen, richtig verbundenen Teilen (Fundament, Schwelle, Ständer, Riegel, Rähm, Sparren,
  Schalung, Haut, Rinne oder Kette). Türen und Schiebewände gehen auf, man kann hineingehen, sich setzen, sich hinlegen, den Ofen anmachen, in
  der Sauna einen Aufguss machen.
- **Eingerichtet nach seinem Zweck:** Bettzeug, Kissen, Bücher, Geschirr, Tee, Obst, Kräuter, Blumensträuße, Kerzen, Bilder, Garderobe, Stiefel,
  Gitarre, Brennholz. Rund 45 Kleinteile, alle selbst geformt, keine geladenen Modelle.
- **Tags hell:** Durch Fenster, Glastüren, Lichtkuppel, offene Schiebewand und Zelttuch fällt Tageslicht in die Räume, am Fenster heller als in
  der Ecke.
- **Abends warmes Licht:** Lampen, Kerzen und Lichterketten beleuchten die Räume, Papierwände und Zelttuch scheinen von innen durch, vor der Tür
  stehen Laternen.
- **Klein genug für einen Garten:** Kein Haus lässt sich größer als 30 m² Grundfläche ziehen (Falko, 23.12.: so ein großes Gebäude wie den
  Pavillon dürfen sie dort wohl nicht bauen). Der Berater weist trotzdem bei jedem darauf hin, dass im Außenbereich vorher das Bauamt zu fragen ist.
- **Bauschau und Bauplan** Schritt für Schritt, mit Werkzeug, Material, Achtung, Fehlern, Wartezeiten; Mengen und Preise aus den gebauten Teilen.

## Technik

| Datei (`viz3/src/gbau/`) | Inhalt |
|---|---|
| `gb_haus_kit.js` (HKIT) | Formen, die keine Quader sind: gebogene Flächen, Drehkörper, Schläuche, Tafeln, Lochwände, Schindeln, runde Böden, Ofen |
| `gb_haus_bunt.js` (HBUNT) | **ein** Bild 512 × 512 mit allen Farben und Mustern der Kleinteile (Decken, Teppiche, Buchrücken, Bilder), beim ersten Haus gemalt |
| `gb_haus_deko.js` (HDEKO) | die Kleinteile: Tasse, Kanne, Buch, Kissen, Strauß, Laterne, Lichterkette, Hängelampe, Garderobe … |
| `gb_haus_stoff.js` (HSTOFF) | Rezepte für Lehm, Rundholz, Zelttuch, Papierwand … aus den vorhandenen Materialien, kein eigenes Programm für die Grafikkarte |
| `gb_haus_schein.js` (HSCHEIN) | das Abendlicht ohne Lampe: was jede Fläche von den Lampen des Hauses bekommt, einmal gerechnet, als **ein** Zeichenaufruf darübergelegt |
| `gb_haus_werk.js` (GBWHAUS) | macht aus dem Bauplan eines Hauses (`B.bau`) die Schritte und Handgriffe der Bauschau |
| `gb_haus_schaefer / jurte / rundhaus / tee / baum / fass .js` | je ein Haus: `typ(H)` für den Katalog, `baue(K, T0, o)` für die Teile |
| `gb_mehr_haeuser.js` (HAEUSER) | die Liste der Häuser, ihre Preise, ein Gedächtnis für die letzten sechs Bauten |

- `T.ganz: true` heißt: kein Haus aus dem Fachwerk-Baukasten, sondern eines mit eigenem Aufbau. `T.wahl` sind seine eigenen Einstellungen,
  `T.passe(r, o)` hält Maße zusammen, die zusammengehören (rund bleibt rund).
- Frei geformte Teile sind `{ t: 'stein', netz: { pos, nor, uv, n } }`. `HKIT.dreh` lässt an Spitzen das zweite, unsichtbare Dreieck weg.
- **Licht ohne Lampen** (`HSCHEIN`): `B.licht` nennt Ort, Stärke und Weite jeder Lampe, `B.lichtRaum` den Innenraum (`box`, `rund` oder `tonne`),
  `B.tag` Besonderes für den Tag (offene Front, leuchtendes Tuch). Aus den Scheiben der Teile wird, was tags hereinkommt. Beides wird je Haus
  einmal gerechnet, in Portionen von 7 ms je Bild, damit nichts ruckelt, sobald man näher als 25 m kommt oder es dunkel wird. Über denselben
  Dreiecken liegen dann zwei Farbsätze: abends der eine, tags (näher als 17 m) der andere.
  Laternen draußen scheinen nicht durch das Haus und nicht durch die Dachhaut.
- Kleines im Haus wird ab 34 m Entfernung nicht mehr gezeichnet und wirft keinen Schatten der Sonne.

## Kosten

Dreiecke und Materialien je Haus in Standardgröße (gezählt aus den Teilen, `mittel`):

| Bau | Dreiecke | Zeichenaufrufe (Materialien) |
|---|---|---|
| Schäferwagen | 50 000 | 25 |
| Jurte | 56 000 | 22 |
| Rundhaus | 89 000 | 27 |
| Teehaus | 28 000 | 19 |
| Baumhaus | 59 000 | 23 |
| Fass-Sauna | 19 000 | 22 |

Dazu je Haus ein Aufruf für das Licht (55 000 bis 105 000 Dreiecke, tags nur in der Nähe). Keine neuen Lampen, keine geladenen Modelle, eine neue
Textur (512 × 512) für alle Häuser zusammen, ein neues Programm für die Grafikkarte (ohne Beleuchtung, wird vorgewärmt).

## Noch offen

- Tageslicht, sanfteres Abendlicht, Bankpolster, Außenbretter am Baumhaus und die ganze Fass-Sauna sind gerechnet und grob gezeichnet, aber noch
  nicht im Browser gesehen: Bis V23a live ist, durfte kein Testlauf starten.
- Kartenbilder für Rundhaus, Teehaus, Baumhaus und Fass-Sauna fehlen noch; `garten_bilder` bleibt bis dahin rot. Sie entstehen im nächsten Lauf.
- Die Kräuter auf dem Gründach sind die vorhandenen Pflanzenbilder und wirken blass; mit den echten Stauden (`stauden`) wird das besser.

## Für den Lead

- **Zusammenführen mit V23a:** drei kleine Konflikte. `gb_3d.js` (Türblatt): erst `d.teile ? ausTeilen(d.teile, o)`, dann `d.ln ? GBLINBILD.torblatt(d)`.
  `gb_katalog.js`: zweimal dieselbe Zeile `T.passe(r, o)`, eine genügt. `gbau.test.mjs`: V23a nehmen, dazu die Zeile mit `T.ganz` und in `nums` den
  Fall `'stab'`.
- **Kartenbilder holen:** `gh run download <lauf> -n out-natur_haeuser_bilder-…`, die Bilder `bau-rundhaus`, `bau-teehaus`, `bau-baumhaus`,
  `bau-fass-sauna` (und neu `bau-schaeferwagen`, `bau-jurte`) nach `viz3/extra/garten-bilder/dist/gbau/bilder`, dann
  `python3 tools/garten/bilder.py --index`. `bau-hangterrasse` steht nur in der Liste, weil sie das Rasenfoto lädt (sonst ist das Gründach schwarz).
- **Haken in fremden Dateien** (alle mit `natur-haeuser` markiert): `gb_3d.js`, `gb_katalog.js`, `gb_liste.js`, `gb_aufbau.js`, `gb_regeln.js`,
  `gb_oeffnung_rein.js`, `gb_innen.js`, `gb_werk.js`, `gb_heft_bild.js`, `gg/gg_nutzen.js`, `gg/gg_dinge_daten.js`, `game/walkable.js`, `modules.txt`.

## Tests

- `viz3/test/unit/natur_haeuser.test.mjs`: jeder Bau in mehreren Größen und mit seinen Einstellungen – Teile endlich, Platz für
  die Einrichtung, begehbar, Bauplan vollständig (`GBWERK.pruefe`), Preise.
- `viz3/test/natur_haeuser.py` (Browser, auf GitHub): jedes Haus von fern, nah, innen, tags und abends; Zahl der Materialien und Dreiecke, Türen,
  Abendlicht an und wieder aus, spurlos entfernt. Bilder in `out/natur_haeuser`.
- `viz3/test/natur_haeuser_bilder.py`: die Kartenbilder der Bibliothek.
- Vier vorhandene Tests rechnen mit dem Fachwerk-Baukasten und lassen Häuser mit eigenem Aufbau (`T.ganz`) deshalb aus:
  `garten_aufbau`, `garten_aufbau_konstruktion`, `gbau` (nur die Hüllmaße) und `garten_oeffnung` (prüft jetzt, dass sie **keine** Öffnungsliste annehmen).
