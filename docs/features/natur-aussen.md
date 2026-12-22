# Natürlich gestalten: Dinge für draußen (`feat/natur-aussen`)

Falko, 22.12.2026: „mehr Interieur, Exterieur, Gartengestaltungsmöglichkeiten aller Couleur, die man sich nur vorstellen kann und möglichst sehr
realistisch“, „wirklich schöne kleine Details“. Auftrag: `docs/plans/auftraege/natur-gemeinsam.md` (Zeile `aussen`). Was in die Gebäude gehört, macht
seit dem Abend des 22.12. der Zweig `feat/natur-innen`; hier steht nur, was draußen steht.

## Was neu ist

| Schub | Inhalt | Stand |
|---|---|---|
| 1 | **Licht** (7): Lichterkette an zwei Pfosten, Laterne am Schäferhaken, drei Laternen, drei Bambusfackeln, Windlichter im Glas, Wegleuchten, Leuchtkugeln · **Feuer** (5): Schwedenfeuer, Feuerkorb, Kessel am Dreibein, Grillplatz aus Naturstein, Lehmofen · **Sitzen** (8): breiter Holzsessel, Holzliege mit Polster, Rundbank um den Baum, Steinbank, halber Stamm, drei Sitzklötze, Hängesessel, Sofa aus Strohballen | gebaut |

- **Der Abend:** Was solar ist (Lichterkette, Hakenlaterne, Wegleuchten, Leuchtkugeln), geht in der Dämmerung von selbst an; Fackeln, Laternen, Kerzen
  zündet man mit **E** an, Feuer schichtet man auf, zündet es an und legt nach (wie bisher in `gg/gg_nutzen.js`). Jede Lampe hat einen weichen Hof
  und eine Lichtpfütze am Boden; **Flammen bewegen sich** – Feuerzungen am Holz, stille Tropfen an Kerzen (auch an den Laternen von vorher).
- **Dinge draußen stehen jetzt auf dem Boden:** jedes für sich aufgestellte Ding (auch die bisherigen: Hängematte, Grill, Sonnenschirm …) wirft
  Schatten und hat den weichen Schatten am Fuß, den geplante Bauten schon hatten.
- **Aufstellen im Freien:** auch die Gartenbank und der Pflanztisch (sie galten als „nur an der Wand“) und Kleines wie Windlichter.
- **Suche:** jedes neue Ding hat Suchwörter („Adirondack“, „Pizza“, „Lagerfeuer“ …).

## Technik

- `gg/gg_dinge_hilf.js` (`GGHILF`, rein): womit die neuen Dinge gemacht sind – gewachsene Pfosten (krumm, unrund, mit Ästen), gespaltene Scheite
  (Rinde am Rücken), Bruchsteine mit gebrochenen Kanten und Mauern daraus, Kissen, Polster, geworfene Decken, durchhängende Seile, Halme.
- `gg/gg_dinge_licht.js`, `gg_dinge_feuer.js`, `gg_dinge_sitz.js` (rein): je `{ stoff, dinge, bau }`; `gg_dinge_daten.js` sammelt sie nur ein (Liste
  `MEHR` am Kopf). Neue Felder: `such`, `boden` (Kleines darf im Freien stehen), `daemmer` (geht in der Dämmerung an), `zuend` („Fackeln anzünden“).
- Neue Teile in `GGDATEN.geo`: `netz` mit Texturkoordinaten, flachen Flächen, Naht; `lohe` (Flamme), `hof` (Lichthof), `lache` (Lichtpfütze).
- `gg/gg_dinge_schein.js` (`GGSCHEIN`): die Flamme – ein kleiner Shader (das **einzige neue Programm**, vorgewärmt, sobald das erste Ding mit Flamme
  gebaut wird) – und der Schein (das Material der Rauchwolken, kein neues Programm; bei Tag fast unsichtbar). **Kein neues Licht:** das eine
  Gartenlicht geht zur Lampe oder zum Feuer, an dem man steht. Der Takt läuft nur, solange etwas brennt.
- `gg/gg_dinge_bilder.js` (`GGBILDER`): Bilder, die beim ersten Gebrauch gezeichnet werden (Hirnholz, Stroh, Weidengeflecht, Fell; je 256 px).
- Kleine markierte Haken (`// natur-aussen`) in `gg_innen.js` (Schatten), `gg_nutzen.js` (Dämmerung, Reichweite), `gg_feuer.js` (Reichweite, Rauch),
  `gg_einrichten.js` (Aufstellen im Freien, Suchwörter, Zeichen).

## Tests

- `node --test viz3/test/unit/natur_aussen.test.mjs`: Daten, Größe, Standfläche, Dreiecke, Meshes, Benutzen, Helfer.
- `viz3/test/natur_aussen.py`: jedes Ding auf dem Rasen (Schatten, Bild von nah), eine Ecke mit zwölf Dingen bei Tag, in der Dämmerung und nachts,
  Lampen von selbst, Fackeln mit E, Feuer, Sitzen. Bilder in `out/natur_aussen/`.
- Geändert: `garten_modelle.test.mjs` zählt Flammen und Schein nicht als Meshes bei Tag (sie werden nur gezeichnet, solange es brennt).
