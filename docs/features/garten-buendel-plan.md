# Garten gestalten – das Geplante in wenigen Zeichenaufrufen (feat/garten-buendel-plan)

Block 3b „Zeichenaufrufe bündeln“, 16.12.2026 morgens. Falko, 15.12. 23:10 am Laptop (Dell Latitude 7290, Onboard-Grafik):
**„Greifen und Abstecken hakt“**, **„Sieht nicht echt genug aus“**; 16.12. 04:40: **„Ok dann los“**. Auftrag:
`docs/plans/auftraege/garten-buendel-plan.md` (gemeinsamer Teil `garten-buendel.md`).

## Stand

- 16.12. 07:28 – erster Stand gepusht (Lauf 49735110472): gebündelt, Bild gleich, alle Nachbarn grün außer `garten_echt` (eine
  Speicherprüfung: ein gelöschtes Ding ließ sein leeres Bündel bis zum nächsten Zusammenführen stehen – behoben: ein Bündel nur aus
  Gelöschtem geht sofort) und dem eigenen Test (Prüfungen zu streng oder falsch gezielt: ein Rasen hat keine Netze).
- 16.12. 07:50 – zweiter Stand (4dd0d4631): das abgesetzte Ding geht ohne Zusammenführen an seine alten Plätze zurück; Test geschärft.
  **Grün, Lauf 49738310502** (08:04): `garten_buendel_plan:mittel` 21/21 und alle elf Nachbarn. Zahlen unten (aus diesem Lauf).
- 16.12. 08:11 – dritter Stand (29d44e075, Lauf 49741448565): Verstecktes („Vorher“, Jahresregler, Bauphase) behält seine Plätze
  und kommt ohne Zusammenführen zurück; ein Bündel nur aus Löchern zeichnet nichts; die Einrichtung bleibt, solange eine Lampe brennt.
  Eigener Test 21/22: die neue Prüfung „Nachher“ verglich mit einem älteren Bild, in dem die Glut der Sauna noch brannte (die geht mit
  der Zeit aus – ein Netz weniger); seit 08:31 mit dem Bild unmittelbar vor „Vorher“. Dazu `:schnell` und die Kosten des Blicks vor
  jedem Bild.
- 16.12. 08:31 – vierter Stand (a63c7e22b), **grün, Lauf 49744517208** (08:49): `garten_buendel_plan:mittel` 23/23,
  `garten_buendel_plan:schnell` 23/23 und alle elf Nachbarn. Das ist der Stand zum Zusammenführen; danach nur noch dieses Dokument.

## Was neu ist

- Jedes geplante Ding war eine eigene Gruppe mit einem Netz je Material (`gbau/gb_3d.js`) – die Idee „wellness“ (32 Dinge) kostete
  im Vogelblick 130 Zeichenaufrufe für die Dinge, 13 für ihre Bodenschatten (`GBECHT`) und 14 für die Einrichtung des Gartenhauses,
  im Schattendurchgang der Sonne 34 (im Plan 68). Jetzt zeichnet `gbau/gb_buendel.js` alle geplanten Dinge zusammen: ein Netz je
  Material und Zeichenzustand (Schatten an/aus, Reihenfolge, der Licht-Haken der Bodenschatten), die Punkte in Lagekoordinaten.
- Die Einrichtung eines geschlossenen geplanten Hauses (Wände, kein Glas) wird nicht gezeichnet, solange die Kamera draußen und mehr
  als 20 m von seinen Wänden entfernt ist und das Haus nicht gewählt ist (durchs Dach sieht man nichts davon). Offene Lauben,
  Glashäuser, das gewählte Haus und eines, in dem eine Lampe brennt (ihr Schein durchs Fenster bei Nacht), behalten sie immer.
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
  eigene Geometrie erreicht die Grafik nie. Ein geändertes Ding (anders gebaut, umgefärbt) kommt beim nächsten Bild wieder hinein,
  höchstens alle 100 ms zusammengeführt. **Beim Ziehen** (`GB3D.move`, markierte Zeile; solange `GBAU.ui.drag`/`GGGRIFF.S.zug` läuft)
  und **solange ein Griff gezogen wird** (`GGMASSE.zieht`, das Ding wird alle 120 ms neu gebaut) wird es für sich gezeichnet: sein
  Anteil im Bündel wird entartet (ein kleiner Teil-Upload, kein Zusammenführen). **Abgesetzt** (`pose`, markierte Zeile) geht es ohne
  Zusammenführen an seine alten Plätze zurück: nur seine Punkte werden mit der neuen Lage neu geschrieben (dieselben Netze, Geometrien,
  Bündel – sonst einmal zusammengeführt). **Versteckt** (Jahresregler, „Vorher“, eine Bauphase) behält es seine Plätze leer und kommt
  beim Zeigen ebenso ohne Zusammenführen zurück. Löcher (Gelöschtes, Verstecktes) schließt ein Zusammenführen erst, wenn sich 1,5 s
  nichts geändert hat; ein Bündel nur aus Löchern zeichnet nichts (kein Aufruf), eines nur aus Gelöschtem geht sofort.
- **Geteilte Dateien (markiert `// garten-buendel-plan`):** `gbau/gb_3d.js` `move` (gezogen) und `pose` (abgesetzt), je eine Zeile;
  `gg/gg_innen.js` `takt`, eine Zeile (Einrichtung aus der Ferne aus). Neue Datei `gbau/gb_buendel.js`, eine Zeile in `modules.txt`.

## Gemessen (GitHub Actions, Idee „wellness“ wie `viz3/test/aufrufe.py`: 32 Dinge, Lauf 49744517208)

| Ansicht, Stufe | Geplantes im Bild: Aufrufe ohne → mit | Einrichtung | im Schattendurchgang | Programme | Geometrien | Bild: mittlere Abweichung |
|---|---|---|---|---|---|---|
| Vogelblick 74 m, „mittel“ | 145 → **42** | 0 → 0 (noch nicht geladen) | 70 → **30** | 180 = 180 | 1287 → 1185 | 0,030 von 255 |
| Plan 92 m, „mittel“ | 145 → **42** | 14 → **0** | 70 → **30** | 182 = 182 | – (¹) | 0,053 von 255 |
| Vogelblick 74 m, „schnell“ | 145 → **42** | 0 → 0 | 70 → **30** | 173 = 173 | 1287 → 1185 | 0,025 von 255 |
| Plan 92 m, „schnell“ | 145 → **42** | 6 → **0** | 70 → **30** | 175 = 175 | – (¹) | 0,045 von 255 |

„Geplantes“ zählt alles unter den Gruppen `gbau:*` (Dinge, ihre Bodenschatten, die Bündel), ohne Türflügel (8 Aufrufe, unverändert)
und ohne die Einrichtung. Dreiecke der Dinge gleich (89 956 im Bild, 21 366 im Schattendurchgang). Deutlich abweichende Pixel (Summe
der Farbabstände > 120): eine Handvoll bis ein paar Dutzend je Bild – angesehen (vergrößert, Lauf 49738310502): eine Figur, die über
den Rasen geht, ein Tier und ein Punkt am Feldrand bewegen sich zwischen den beiden Bildern (die Welt läuft weiter); an den geplanten
Dingen weicht nichts ab, auch nicht an der Sauna, deren Einrichtung im Plan fehlt. Bilder:
`out/garten_buendel_plan/<stufe>/{vogel74,plan92}_{mit,ohne,mit2}.jpg`, `vogel74_{vorher0,nachher}.jpg` (Artefakte
`out-garten_buendel_plan-mittel`, `…-schnell`). (¹) Geometrien: gezählt wird, was je hochgeladen wurde; im Plan war vorher schon
„ohne“ gezeichnet – die Zahl sagt dort nichts. Im Vogelblick zuerst „mit“: die eigenen Geometrien der Dinge erreichen die Grafik nie.

Zeit (GitHub, Browser ohne Grafikkarte):
- das erste Zusammenführen der ganzen Idee (41 Bündel aus 144 Netzen): **54–145 ms** je nach Lauf (kalt, einmal je Sitzung, wenn das
  erste Geplante erscheint; lokal 96 ms für 25 Dinge); dieselbe Idee warm noch einmal ganz: **26 ms**;
- ein gezogenes Ding nach dem Absetzen zurück an seine Plätze: **6–7 ms**, kein Zusammenführen; während des Ziehens: kein
  Zusammenführen (gezählt, in jedem der acht Schritte);
- das Hochbeet nach dem Griff: einmal zusammengeführt, **6–10 ms**; während der Griff gezogen wird (es wird alle 120 ms neu gebaut):
  keins;
- „Vorher“/„Nachher“: kein Zusammenführen, 30 Dinge zurück an ihre Plätze, dasselbe Bild (0,024);
- der Blick vor jedem Bild (Fingerabdrücke der 32 Dinge, ohne Zusammenführen): **0,2–0,3 ms**, höchstens 3,4 ms in 64 Bildern.

## Geänderte Tests

- keine.

## Noch offen

- Die Türflügel geplanter Häuser (8 Aufrufe in „wellness“) bleiben einzeln: sie drehen sich. Geschlossene Flügel könnten ins Bündel.
- Die Einrichtung wird aus der Ferne nur versteckt, nicht gebündelt: nah (unter 20 m) und am gewählten Haus kostet sie wie bisher
  (14 Aufrufe für die Sauna). Bündeln ginge auch (sie steht still), braucht aber die Modelle der Bibliothek (`GGDINGE`) im Bündel.
- Keine Unit-Tests: die reine Rechnung (Punkte und Normalen in Lagekoordinaten) ist klein; geprüft wird im Browser (Bild gleich).
- Nicht gemessen: Falkos Laptop selbst (nur die Testbrowser ohne Grafikkarte, lokal und bei GitHub); „schnell“ und „hoch“ nur über
  die Nachbartests.

## Tests

- `viz3/test/garten_buendel_plan.py` (Stufe „mittel“): die Idee „wellness“ wie `aufrufe.py`, Vogelblick 74 m und Plan 92 m je mit,
  ohne (`GBBUENDEL.schalte(false)` – derselbe Weg wie `?nobuendelplan`) und wieder mit: Aufrufe und Dreiecke des Geplanten im Bild und
  im Schattendurchgang, Programme, Geometrien, Bildvergleich (mittlere Abweichung, Anteil deutlich abweichender Pixel, wo);
  Einrichtung aus 74 m weg, nah und gewählt da; ein Ding der Idee: Strahl trifft seine Netze, nie ein Bündel; mit der echten Maus
  gewählt, gezogen (kein Zusammenführen während des Ziehens, danach zurück an seine Plätze), ein Hochbeet am Griff breiter gezogen
  (kein Zusammenführen dabei, eins danach), umgefärbt (das Bündel des neuen Materials zeichnet es), gelöscht (sein Anteil weg) und mit
  „Rückgängig“ zurück; die Tür eines geplanten Schuppens geht auf; Winter färbt das Schilf eines geplanten Teichs (dasselbe Material im
  Bündel).
- Nachbarn in `viz3/extra/garten-buendel-plan/tests.txt`: `gartenbau`, `garten_flott`, `garten_tempo`, `garten_echt:mittel`,
  `garten_griff3`, `garten_griff`, `garten_umbau`, `garten_oeffnung`, `garten_wasser2`, `garten_innen_ein`, `garten_ideen_regal`.

## Für den Lead

- Zusammenführen: neue Datei `gbau/gb_buendel.js`, eine Zeile in `modules.txt` (Block `# feat/garten-buendel-plan` nach dem Block von
  `gbau/gb_3d.js`, vor `# feat/garten-echt`), drei markierte Zeilen (`gb_3d.js` `pose` und `move`, `gg_innen.js` `takt`).
- Zu den beiden anderen Agenten: `buendel-fern` sollte die Gruppen `gbau:*` (Geplantes, auch `gbau:buendel`) nicht selbst bündeln
  oder ausblenden; die Bündel liegen auf Ebene 0 + 30, `CULL` lässt sie wegen der zweiten Ebene in Ruhe. `buendel-schatten`: schaltet
  es `castShadow` an Netzen geplanter Dinge um, baut dieses Modul die betroffenen Bündel neu (der Schalter ist Teil ihres Schlüssels) –
  besser die geplanten Dinge auslassen, ihr Schatten ist schon gebündelt (70 → 30 Aufrufe).
- Notbremse: `?nobuendelplan` (alles wie vorher), zur Laufzeit `GBBUENDEL.schalte(false)`.
- Neuer `window`-Name `GBBUENDEL` (für `docs/ARCHITECTURE.md`); kein neuer Speicher-Schlüssel.
- Grün getestet ist a63c7e22b (Lauf 49744517208); die Commits danach ändern nur dieses Dokument.
- Nicht im Browser getestet: der Abfrageschalter `?nobuendelplan` selbst (derselbe Weg wie `GBBUENDEL.schalte(false)`, der geprüft
  ist), der Jahresregler (derselbe Weg wie „Vorher“), Bauphasen, Schnitt, Feuer und Frühbeet-Deckel (über den Fingerabdruck: ein
  verstecktes Netz baut die Bündel neu – im Test geschah das einmal von selbst, als die Glut der Sauna ausging), der Wechsel der
  Woche bei den Pflanzenbildern, das Gehen in Augenhöhe mit `CULL`, ein Verlust des WebGL-Kontexts, Falkos Laptop selbst.
