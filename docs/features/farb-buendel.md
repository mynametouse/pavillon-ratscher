# farb-buendel – weniger Rechnen je Bild, schneller laden (22.12.2026)

Falko, 20.12.2026, 12:11: „Mir ist übrigens aufgefallen, dass es inzwischen relativ ruckelig ist. Das bitte beheben.“ – 22.12., 16:53: „mach so dass es
bald fertig ist, schnell wie möglich in top qualität“.

## Befund (gemessen auf zwei Laptops, 22.12.2026)

| | Intel UHD 620 (8 Threads) | Intel Core Ultra (14 Threads) |
|---|---|---|
| ein Bild im Vogelblick, 74 m | 80 ms, davon 36–42 ms JavaScript | 34 ms, davon 19–21 ms JavaScript |
| ohne die rund 500 kleinen Einzelnetze | 32 ms | – |
| ohne jeden Zeichenbefehl (alle GL-Aufrufe leer) | – | noch 17 ms: **der Prozessor bremst, nicht der Grafikchip** |
| Shader beim ersten Laden | rund 195 s für 160 Programme | rund 25 s |

Woher die Rechenzeit kommt: jedes Netz mit eigenem Material (die meisten unterscheiden sich nur in Farbe und Rauheit) ist ein eigener Aufruf; bei jedem
Materialwechsel prüft three alle rund 105 Werte des Shaders, 85 davon sind für alle gleich; 78 der 740 Aufrufe waren leer (Pflanzen ohne Exemplar).

## Was es tut

- **`render/farb_buendel.js` (`FARBBUENDEL`)** zeichnet viele kleine Netze als eines: je Art von Material (gleicher Shader), Schatten, Zeichenreihenfolge und Zelle
  von 140 m ein Netz in Weltkoordinaten; Farbe, Rauheit und Metall stecken in den Ecken (`color`, `aRM`). Materialien mit Bildern nur zusammen, wenn es
  dasselbe Material ist. Die Netze selbst bleiben, wie sie sind (Auswahl, Verschieben, Verstecken, Umfärben, Tests) – sie werden nur nicht gezeichnet, solange
  ein Bündel sie zeichnet (eigene Hüllkugel mit Radius −∞, wie in `gbau/gb_buendel.js`). Vor jedem Bild ein Blick auf jedes Teil: was sich bewegt, wird
  sofort einzeln gezeichnet und kehrt nach 0,9 s Ruhe zurück; Verstecktes hinterlässt ein Loch; neue Farbe geht ins Bündel; alles andere verlässt es. Neues
  findet ein Gang durch die Szene in kleinen Schritten (`KERN.tick`), gebaut wird, wenn das Bild ruht.
- **`render/werte.js` (`WERTE`)** gibt die gemeinsamen Werte (Lampen, Himmelslicht, Schatten, Dunst) je Shader und Bild nur einmal weiter und lässt leere
  Instanz-Netze aus. Neue gemeinsame Werte eines Shaders gehören in die Liste `ALLE` (nur, wenn sie für alle Materialien gleich sind; `WERTE.pruefe()`).
- **`core/matrizen.js` (`MATRIZEN`)** rechnet Matrizen nur neu, wenn sich Ort, Drehung oder Größe geändert haben. `_wv` ist die Nummer der Weltmatrix.
- **`core/head.js`:** die neun Lampen als Schleife statt neunmal ausgeschrieben (Direct3D übersetzt rund ein Drittel schneller).
- **`render/render.js` `compileShown`:** je nach Prozessor 3 bis 8 Shader gleichzeitig unterwegs, der nächste, sobald einer fertig ist.
- Durchsichtige Materialien mit zwei Seiten in einem Durchgang, wo man keinen Unterschied sieht (`forceSinglePass`).

## Ergebnis (Rechner der Tests, Vogelblick 74 m)

| | vorher | jetzt |
|---|---|---|
| Zeichenaufrufe Vogelblick / nah am Wohnwagen / fertiger Pavillon | 638 / 623 / 697 | 315 / 324 / 362 |
| JavaScript je Bild (nur `R.render`) | 8,2 ms | 3,2–3,4 ms |

Das Bild ist dasselbe: 180 Ansichten in drei Bauphasen mit und ohne Bündel verglichen; Unterschiede nur dort, wo schon vorher zwei Flächen in derselben Ebene
flackern.

## Abschalten

`?nofarbbuendel`, `?nowerte`, `?nomatrizen` – jeweils wie vorher; im Betrieb `FARBBUENDEL.schalte(false)`, `WERTE.schalte(false)`, `MATRIZEN.schalte(false)`.

## Test

`viz3/test/farb_buendel.py` (45 Prüfungen): derselbe Augenblick mit und ohne Bündel, Bildpunkt für Bildpunkt – Vogelblick, nah, verschoben, versteckt, umgefärbt, anderes
Material, aus der Szene, andere Ebene, Tür in Bewegung, Phase 30, fünf Orte zu Fuß, Nacht –, Zahl der Aufrufe, Matrizen gleich denen von three, nichts bleibt zurück.

## Offen

- 90 Aufrufe für Bäume und Sträucher (je Art und Stufe ein Instanz-Netz); möglich: `BatchedMesh` je Material.
- Netze mit eigenem Shader (Bewuchs, Ferne) bleiben einzeln.
