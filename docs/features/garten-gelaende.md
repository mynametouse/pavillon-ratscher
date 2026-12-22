# Gelände bauen: Trockenmauer, Hangterrasse, Teich, Bachlauf (echt-bauen „gelaende“)

Falko, 22.12.2026: das ganze Gelände gestalten, physikalisch richtig und Schritt für Schritt baubar.

## Was es gibt

| Bau | Regal | Wahl | Werkplan |
| --- | --- | --- | --- |
| Trockenmauer (1–8 m, 0,3–1,0 m) | Gelände | frei stehend mit zwei Ansichten, oder Stützmauer mit Beet | 12 bis 21 Schritte |
| Hangterrasse (2–8 × 2–6 m, 0,3–1,0 m) | Gelände | Stützmauer Naturstein, Palisaden, Gabionen; Belag Rasen, Kies, Naturstein, Dielen; Treppe links, Mitte, rechts, keine; hinten Böschung oder Mauer; Geländer | 13 bis 23 Schritte |
| Gartenteich, Runder Teich, Langer Teich, Teich in freier Form | wie bisher | – | 10 Schritte |
| Bachlauf | wie bisher | – | 8 Schritte |
| Kiesfläche, Plattenterrasse | wie bisher | – | 7 Schritte |

Holzterrasse: ab 28 cm Höhe liegen die Balken auf Unterzügen, darunter auf Betonplatten (vorher lagen sie zwischen den Fundamenten in der Luft).

## Module

- `gbau/gb_gelaende.js` (GBGEL, rein): Steine in Lagen (`lagen`: Fugen mindestens 9 cm versetzt, Bindersteine, Steine über zwei Lagen), `netz(p)` macht aus einem Stein
  Dreiecke, `huelle(p)` den Kasten jedes Teils; Mauer, Terrasse, Palisaden, Gabionen, Treppe, Beläge, Geländer; Phasentexte, Beraterzeilen.
- `gbau/gb_mulde.js` (GBMULDE, rein): das Becken eines Teichs in Stufen (Kiesrand 10 cm, Sumpfzone 25 cm, Flachwasser 50 cm, tief, so weit die Breite es bei
  60 Grad zulässt), Aushub und Liter, und wie es von oben aussieht.
- `gbau/gb_gelaende_werk.js` (GBGELWERK, rein): die Werkpläne; `B.werk()` hängt am Bau. `pruefe(W, B)` sind die eigenen Gesetze, `GBWERK.pruefe(B, W, { streng: false })` die gemeinsamen.
- `gg/gg_mulde.js` (GGMULDE): zeichnet das Becken als Bild in seiner Öffnung; `gg/gg_loch.js` nimmt es für jedes Hilfsteil `loch-…` mit `mulde`.

## Neue Teile

- Teil `stein` (`K.stein`): Umriss `P`, zwei Enden `a0`/`a1`, Achse `ax`; sein Kasten steht in `p.a`. Material `gel_stein1` bis `gel_stein3` (Foto der Gehwegplatten, getönt), keine neuen Shader-Programme.
- Hilfsteile `loch-…` tragen zusätzlich `mulde: { D, P, stoff, von, wasser }`, `nach` (in dieses Loch geht es über, es wird nicht zugeschüttet) und `von` (so tief war es schon).
- `foot.bareL`: der Rasen weicht Rechteck für Rechteck. `B.phasen`: Namen und Texte für „Aufbau zeigen“.
- `W.geteilt`: Teile der Zeichnung, die in Stücken gebaut werden (das Kiesbett karrenweise).

## Angenommen, nicht gemessen

Schubkarre 80 Liter, gelöster Boden 25 % mehr, Naturstein 2,4 t/m³ mit 28 % Hohlraum, Anlauf 10 bis 12 cm je Meter, Fundament 30 cm Schotter, Böschung 1 : 1,5, Arbeitszeiten für Ungeübte.
Mauern über 1 m gibt es nicht, dafür braucht es einen Statiker. Der Garten ist im Modell eben; das Gelände der Welt wird nicht verändert.

## Tests

`viz3/test/unit/garten_gelaende.test.mjs`, in der App `viz3/test/garten_gelaende.py` (`bau`, `schau`, `karten`). Bilder ohne App: `tools/werkbank/gelaende.js`.

Für Version 2 liegen Erdwall, Findlinge, Treppe in der Böschung und Senkgarten als Zwischenstand auf `feat/eb-gelaende-v2` (nicht angesehen, nicht im Katalog).
