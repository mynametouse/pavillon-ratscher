# Garten gestalten – das Geplante in wenigen Zeichenaufrufen (feat/garten-buendel-plan)

Block 3b „Zeichenaufrufe bündeln“, 16.12.2026 morgens. Falko, 15.12. 23:10 am Laptop (Dell Latitude 7290, Onboard-Grafik):
**„Greifen und Abstecken hakt“**, **„Sieht nicht echt genug aus“**; 16.12. 04:40: **„Ok dann los“**. Auftrag:
`docs/plans/auftraege/garten-buendel-plan.md` (gemeinsamer Teil `garten-buendel.md`).

## Stand

- 16.12. 07:28 – erster Stand gepusht (Lauf 49735110472): gebündelt, Bild gleich, alle Nachbarn grün außer `garten_echt` (eine
  Speicherprüfung: ein gelöschtes Ding ließ sein leeres Bündel bis zum nächsten Zusammenführen stehen – behoben: ein Bündel nur aus
  Gelöschtem geht sofort) und dem eigenen Test (Prüfungen zu streng oder falsch gezielt: ein Rasen hat keine Netze).
- 16.12. 07:50 – zweiter Stand: das abgesetzte Ding geht ohne Zusammenführen an seine alten Plätze zurück; Test geschärft.

## Was neu ist

- Jedes geplante Ding war eine eigene Gruppe mit einem Netz je Material (`gbau/gb_3d.js`) – die Idee „wellness“ (32 Dinge) kostete
  im Vogelblick 130 Zeichenaufrufe für die Dinge, 13 für ihre Bodenschatten (`GBECHT`) und 14 für die Einrichtung des Gartenhauses,
  im Schattendurchgang der Sonne 34 (im Plan 68). Jetzt zeichnet `gbau/gb_buendel.js` alle geplanten Dinge zusammen: ein Netz je
  Material und Zeichenzustand (Schatten an/aus, Reihenfolge, der Licht-Haken der Bodenschatten), die Punkte in Lagekoordinaten.
- Die Einrichtung eines geschlossenen geplanten Hauses (Wände, kein Glas) wird nicht gezeichnet, solange die Kamera draußen und mehr
  als 20 m von seinen Wänden entfernt ist und das Haus nicht gewählt ist (durchs Dach sieht man nichts davon). Offene Lauben,
  Glashäuser und das gewählte Haus behalten sie immer.
- Am Bild ändert sich nichts (gemessen, unten). `?nobuendelplan` schaltet alles ab (Notbremse), ebenso `GBBUENDEL.schalte(false)`.

## Technik

- **Die Dinge bleiben, wie sie sind.** Gruppen und Netze der Dinge bleiben unverändert in der Szene: der Strahl trifft sie (Wählen,
  Greifen, `GG`, `gg_ansicht`), andere Module blenden sie ein und aus, färben sie um (Jahr, Phasen, Schnitt, Feuer, Deckel des
  Frühbeets), die Tests schauen hinein. Sie werden nur nicht gezeichnet, solange ihre Kopie in einem Bündel steckt: eine eigene
  Hüllkugel, die kein Sichtkegel trifft (`mesh.boundingSphere` mit Radius −∞; three liest beim Sichtkegel zuerst
  `object.boundingSphere`, der Strahl die der Geometrie – `garden/grass.js` parkt ein Netz genauso). `visible`, Ebenen, Material und
  `castShadow` gehören anderen Modulen und werden nicht angefasst.
- **Bündel:** je Materialobjekt (nie eine Kopie – Jahreszeiten und Umbau ändern das gemeinsame Objekt), Schatten werfen/empfangen,
  `renderOrder`, `onBeforeRender` (der Licht-Haken der Bodenschatten) und Attributsatz ein Netz in `gbau:buendel`; die Punkte mit der
  Weltmatrix ihres Netzes umgerechnet (Normalen mit der Normalenmatrix). Kein neues Shaderprogramm: gleiche Materialien, gleiche
  Attribute. Das Bündel wird nie vom Strahl getroffen (`raycast` leer) und liegt zusätzlich auf Ebene 30, damit `CULL` es nicht
  verwaltet (dessen Zwischenspeicher würde die Ausdehnung der ersten Geometrie behalten).
- **Wann gebündelt wird:** vor jedem Bild (`scene.onBeforeRender`, verkettet) ein Fingerabdruck je Ding (Weltmatrizen, Materialien,
  Schalter, Geometrie-Versionen der Netze; kein Zusammenführen). Ein neues Ding kommt sofort hinein – noch vor seinem ersten Bild, seine
  eigene Geometrie erreicht die Grafik nie. Ein geändertes Ding (anders gebaut, umgefärbt, versteckt) kommt beim nächsten Bild wieder
  hinein, höchstens alle 100 ms zusammengeführt. **Beim Ziehen** (`GB3D.move`, markierte Zeile) und **solange ein Griff gezogen wird**
  (`GGMASSE.zieht`, das Ding wird alle 120 ms neu gebaut) wird es für sich gezeichnet: sein Anteil im Bündel wird entartet (ein kleiner
  Teil-Upload, kein Zusammenführen); nach dem Absetzen (`pose`, markierte Zeile) oder 0,4 s nach der letzten Bewegung einmal
  zusammengeführt. Löcher (gelöschte, gezogene Dinge) werden geschlossen, sobald nichts mehr wartet.
- **Geteilte Dateien (markiert `// garten-buendel-plan`):** `gbau/gb_3d.js` `move` (gezogen) und `pose` (abgesetzt), je eine Zeile;
  `gg/gg_innen.js` `takt`, eine Zeile (Einrichtung aus der Ferne aus). Neue Datei `gbau/gb_buendel.js`, eine Zeile in `modules.txt`.

## Gemessen (GitHub Actions, Stufe „mittel“, Idee „wellness“ wie `viz3/test/aufrufe.py`, Lauf 49735110472)

| Ansicht | Geplantes im Bild: Aufrufe ohne → mit | Einrichtung | im Schattendurchgang | Programme | Geometrien | Bild: mittlere Abweichung |
|---|---|---|---|---|---|---|
| Vogelblick 74 m | 145 → **42** | 0 → 0 (noch nicht geladen) | 70 → **30** | 180 = 180 | 1288 → 1186 | 0,03 von 255 |
| Plan 92 m | 145 → **42** | 14 → **0** | 70 → **30** | 182 = 182 | | 0,05 von 255 |

„Geplantes“ zählt alles unter den Gruppen `gbau:*` (Dinge, ihre Bodenschatten, die Bündel), ohne Türflügel (8 Aufrufe, unverändert)
und ohne die Einrichtung. Dreiecke der Dinge gleich (89 956), im Schattendurchgang gleich (21 366). Zusammenführen nach dem Absetzen
eines gezogenen Dings im ersten Stand: 15 ms (CI), lokal 38 ms – seit dem zweiten Stand ohne Zusammenführen (nur seine Bereiche).

## Geänderte Tests

- keine (Stand 07:25).

## Noch offen

- (wird gefüllt)

## Tests

- `viz3/test/garten_buendel_plan.py` (`viz3/extra/garten-buendel-plan/tests.txt` mit den Nachbarn).

## Für den Lead

- (wird gefüllt)
