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
- **Abends warmes Licht:** Lampen, Kerzen und Lichterketten beleuchten die Räume, Papierwände und Zelttuch scheinen von innen durch, vor der Tür
  stehen Laternen.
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
- **Abendlicht** (`HSCHEIN`): `B.licht` nennt Ort, Stärke und Weite jeder Lampe, `B.lichtRaum` den Innenraum (`box`, `rund` oder `tonne`).
  Bei Dämmerung wird für das nächste Haus einmal gerechnet, tagsüber wird nichts gezeichnet. Zelttuch (`tuch_*`) lässt einen Teil durch.
- Kleines im Haus wird ab 34 m Entfernung nicht mehr gezeichnet und wirft keinen Schatten der Sonne.

## Kosten

Dreiecke und Materialien je Haus in Standardgröße (gezählt aus den Teilen, `mittel`):

| Bau | Dreiecke | Zeichenaufrufe (Materialien) |
|---|---|---|
| Schäferwagen | 50 000 | 25 |
| Jurte | 56 000 | 22 |
| Rundhaus | 92 000 | 27 |
| Teehaus | 29 000 | 19 |
| Baumhaus | 59 000 | 23 |
| Fass-Sauna | 19 000 | 22 |

Dazu abends je Haus ein Aufruf für das Licht. Keine neuen Lampen, keine geladenen Modelle, eine neue Textur (512 × 512) für alle Häuser zusammen.

## Tests

- `viz3/test/unit/natur_haeuser.test.mjs`: jeder Bau in kleinster, mittlerer und größter Größe und mit jeder Einstellung – Teile endlich, Platz für
  die Einrichtung, begehbar, Bauplan vollständig (`GBWERK.pruefe`), Preise.
- `viz3/test/natur_haeuser.py` (Browser, auf GitHub): jedes Haus von fern, nah, innen, tags und abends; Zahl der Materialien und Dreiecke, Türen,
  Abendlicht an und wieder aus, spurlos entfernt. Bilder in `out/natur_haeuser`.
- `viz3/test/natur_haeuser_bilder.py`: die Kartenbilder der Bibliothek.
- Vier vorhandene Tests rechnen mit dem Fachwerk-Baukasten und lassen Häuser mit eigenem Aufbau (`T.ganz`) deshalb aus:
  `garten_aufbau`, `garten_aufbau_konstruktion`, `gbau` (nur die Hüllmaße) und `garten_oeffnung` (prüft jetzt, dass sie **keine** Öffnungsliste annehmen).
