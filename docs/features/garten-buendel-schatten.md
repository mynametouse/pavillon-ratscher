# Garten gestalten – eine billigere Schattenkarte der Sonne (feat/garten-buendel-schatten)

Block 3b „Zeichenaufrufe bündeln“ (16.12.2026, Falko 04:40: „Ok dann los“). Falko am Laptop (Dell Latitude 7290, Onboard-Grafik,
Stufe „mittel“ oder „schnell“): **„Greifen und Abstecken hakt“**, **„Flüssiger und echter“**. Auftrag:
`docs/plans/auftraege/garten-buendel-schatten.md` (gemeinsamer Teil `garten-buendel.md`).

## Stand

- 16.12. 07:33 – erste Stufe gepusht (067ad903a): leere Instanz-Netze und Schatten unter zwei Texeln fallen aus dem Durchgang der
  Sonne. Lokal 24/25 (der eine Fehler war der Test selbst: er zählte die Programme der Idee mit – korrigiert).
- 16.12. 07:50 – zweite Stufe: **Bündel** – die Teile eines Dings, das seine Form behält, als ein Netz im Durchgang der Sonne.
  Lokal: Plan 547 → 260 Aufrufe, Vogelblick 74 m 471 → 226, die Karte Texel für Texel gleich.

## Was neu ist

Die Schattenkarte der Sonne wird neu gezeichnet, wenn die Sonne weiterwandert, etwas Neues steht, der Kasten seine Größe ändert –
und beim Ziehen eines Dings. Jedes Teil im Kasten war darin ein eigener Zeichenaufruf: jede Türleiste, jedes Bein einer Bank, jedes
Brett eines geplanten Hauses. Jetzt, im Durchgang der Sonne (nur in ihm):

1. **Bündel.** Die Teile eines Dings, das seine Form behält – eine Tür, ein geplantes Ding, ein Gebäude oder ein kleines Ding von
   heute, jede Gruppe unter der Szene –, zeichnen als **ein** Netz (nur die Lage der Ecken, im eigenen Rahmen des Dings). Die
   Tiefen-Karte braucht von einem Teil nichts als seine Dreiecke; es sind genau dieselben Dreiecke. Vor jedem Durchgang wird jedes
   Bündel geprüft: das Ding noch in der Szene und gezeigt, jedes Teil wie beim Bauen (gezeigt, wirft Schatten, dasselbe Material,
   dieselbe Geometrie, dieselbe Lage im Ding). Bewegt sich das Ding als Ganzes (gezogen, eine Tür schwenkt), folgt das Netz.
   Ändert sich ein Teil (eine Phase, eine Variante, ein Innenraum, die Farbe eines Umbaus, ein neues Teil), gilt das Bündel nicht
   mehr: im selben Durchgang zeichnen die Teile wie vorher, ein neues Bündel entsteht, wenn das Ding 1,5 s ruhig war (öfter
   geändert: länger). Gebaut wird in `KERN.tick`, höchstens 4 ms je Schritt; durch die Szene gesehen wird nur, wenn sich etwas
   geändert hat (Geometrien, Kinder der Szene), höchstens alle 2,5 s. **Zu Fuß keine Bündel** (dort verschiebt `CULL` kleine Teile
   ständig zwischen den Ebenen; der Kasten ist mit ±16 m ohnehin klein).
2. **leer** – Instanz-Netze ohne Instanz (die Sträucher des Bewuchses halten ihre Netze bereit, von weitem sind die meisten leer;
   three zeichnete sie trotzdem): 41 Aufrufe in jeder Ansicht.
3. **klein** – ein einzelnes Netz (in keinem Bündel), dessen Schatten kleiner als etwa zwei Texel der Karte ist, wie sie gerade ist
   (Durchmesser seiner Hüllkugel unter zwei Texeln). Ein Texel ist die Breite des Kastens durch die Größe der Karte:

| Ansicht („mittel“, Karte 2048²) | Kasten | Texel | was ausfallen darf (Hüllkugel-Durchmesser unter) |
|---|---|---|---|
| zu Fuß | ±16 m | 1,6 cm | 3 cm |
| Vogelblick 30 m | ±24 m | 2,3 cm | 5 cm |
| Vogelblick 74 m (über dem ganzen Garten) | ±56 m | 5,5 cm | 11 cm |
| Plan 92 m | ±92 m | 9,0 cm | 18 cm |

   Auf „schnell“ (1024²) doppelt so viel, auf „hoch“ (4096²) die Hälfte. Kommt man näher, wird der Kasten kleiner – und der
   Schatten ist wieder da (die Regel gilt je Durchgang, gegen den Kasten von dann). Seit es Bündel gibt, trifft sie kaum noch etwas
   (die kleinen Teile stecken in Bündeln): im Plan 3–4 Netze.

An den Netzen der Szene ändert sich nichts (`castShadow`, `visible`, Ebenen bleiben): die Aufrufe werden im Durchgang übersprungen.
Die Netze der Bündel stehen nur während des Durchgangs in der Szene – kein Klick, kein Umriss, kein Übersetzen (`warmUp`) sieht sie;
ihr Material wird nie gezeichnet (der Tiefen-Durchgang nimmt das eigene von three). Die fernen Kacheln (`foto/schatten.js`) zeichnen
mit dem eigenen Durchgang von three und wählen selbst. `?nobuendelschatten`: alles aus (Notbremse);
`SCHATTENWAHL.set({ buendel: false })` nur die Bündel.

## Kosten (Schattendurchgang der Sonne, „mittel“ wie auf der Grafikkarte, Gartenmodus mit Szenario `gartenbau`, Sonne „klar“)

| Ansicht (13 Uhr) | ohne | mit | Bündel: Netze / Teile | leer | klein |
|---|---|---|---|---|---|
| heute, Vogelblick 74 m (±56 m) | 471 Aufrufe / 0,31 M Dreiecke | **226** / 0,31 M | 39 / 243 | 41 | 0 |
| Idee „wellness“ (32 Dinge, 4 Pflanzen), Vogelblick 74 m | 549 / 0,37 M | **263** / 0,37 M | 49 / 294 | 41 | 0 |
| dieselbe Idee, Vogelblick 30 m (±24 m) | 351 / 0,28 M | **194** / 0,29 M | 30 / 146 | 41 | 0 |
| dieselbe Idee im Plan 92 m (±92 m) | 547 / 0,37 M | **260** / 0,37 M | 49 / 292 | 41 | 3 |
| dieselbe Idee zu Fuß (±16 m) | 222 / 0,20 M | **181** / 0,20 M | – | 41 | 0 |
| 19:30 Uhr: Vogelblick 74 · 30 m · Plan · zu Fuß | 507 · 346 · 507 · 215 | 257 · 181 · 253 · 174 | 40 / 249 | 41 | 0–4 |
| eine geplante Bank mit der Maus gezogen (Vogelblick 40 m, ±32 m), je Schattenkarte | 373 | **186** | | | |

- **Die Karte selbst ist dieselbe:** ohne und mit ausgelesen und Texel für Texel verglichen – 0 Texel anders (Vogelblick, zu Fuß),
  1 Texel im Plan (9 cm); ohne zweimal gezeichnet: 0. Die Bilder: mittlere Abweichung 0,001–0,009 von 255, so viel wie zwei Bilder
  ohne Änderung voneinander abweichen; kein sichtbar anderer Bildpunkt.
- Dreiecke: gleich; im Vogelblick 30 m 2 % mehr (ein Bündel zeichnet ganz, sobald ein Teil im Kasten liegt).
- Programme: gleich (kein neues). Geometrien: +10 bis +15 (ein Netz je Bündel und Seite, hochgeladen, wenn es zum ersten Mal
  zeichnet).
- Was das Prüfen der Bündel je Durchgang kostet: siehe `letzt.vorMs` im Test (Stufe 2).
- Millisekunden im Testbrowser: ohne Grafikkarte (SwiftShader) rechnet der Prozessor auch die Dreiecke – dort sind 186 statt 373
  Aufrufe kaum schneller (7,6 / 7,5 ms je Karte beim Ziehen). Auf dem Laptop kostet der Aufruf selbst (Programm, Zustand, Puffer)
  den Prozessor – das ist, was hier wegfällt. Nicht gemessen: die Zeit auf dem Laptop.
- Die Zahlen des Auftrags (287 / 323 / 659) stammen aus `viz3/test/aufrufe.py` ohne Grafikkarten-Namen und ohne gestarteten
  Gartenmodus: dort bleibt der Kasten im Vogelblick bei ±16 m (`GBECHT.kasten` wächst nur im laufenden Modus), und Aufrufe der fernen
  Kacheln zählen mit. Hier nur die Sonne, im laufenden Modus (Kasten ±56 m).

## Technik

| Datei | Inhalt |
|---|---|
| `render/schatten_wahl.js` (neu) | `SCHATTENWAHL`: hüllt `R.shadowMap.render` (nach dem Hüller von `core/assets.js`, vor dem von `foto/schatten.js`); nur wenn die Karte der Sonne fällig ist: Bündel prüfen und ihre Netze in die Szene, für die Dauer des Durchgangs `R.renderBufferDirect` durch einen Filter ersetzen (er reicht alles andere an die Funktion weiter, die vorher da war – auch an den Zähler eines Tests), danach alles zurück. Bündel finden und bauen in `KERN.tick`. `state()`, `schalte(an)`, `set({ buendel, K })`, `fertig()` (Tests: Bündel sofort) |
| `render/schatten_wahl_netz.js` (neu, rein) | `SCHATTENNETZ.merge(teile)`: die Ecken der Teile in den Rahmen des Dings, Indizes verschoben; ein gespiegeltes Teil behält die Seite, die three zeichnen würde (Dreiecke gedreht) |
| `modules.txt` | zwei Zeilen nach `garden/env.js` (Block `# feat/garten-buendel-schatten`) |

- Ein Bündel nimmt nur Netze, die mit dem schlichten Tiefen-Material von three zeichnen: kein Instanz-, Skelett- oder
  Morph-Netz, kein eigenes Tiefen-Material, kein Alpha-Test mit Bild (Blätter), kein Verschieben im Shader, kein Zuschnitt,
  `frustumCulled` an, ein Material, ganze Geometrie. Nicht die Stufen der Bäume (`VEG.lod`, `VEG.far` – sie schalten im Durchgang
  selbst um). Ein Ding über 40 m Radius oder mit mehr als 60 000 Ecken ist kein Bündel; alle zusammen höchstens 600 000 Ecken.
- Je Seite des Tiefen-Materials (vorn, hinten, beide) ein Netz; sein Material trägt nur diese Seite.
- Eine Ausnahme beim Prüfen oder Bauen schaltet die Bündel aus (`state().buendel.fehler`); die Karte zeichnet dann wie vorher.

## Geänderte Tests

Keine.

## Noch offen

- (wird ergänzt)

## Tests

- `viz3/test/garten_buendel_schatten.py` (`mittel`, wie auf der Grafikkarte): Vogelblick 74 m und 30 m, Plan 92 m, zu Fuß; je
  drei Bilder (ohne, ohne noch einmal, mit) um 13 und 19:30 Uhr; Aufrufe, Dreiecke, Millisekunden; mittlere Pixelabweichung; die
  Karte ausgelesen und verglichen; eine Tür auf und zu, Phase 30, Winter und Sommer – die Karte mit Bündeln gleich der ohne; eine
  geplante Bank mit der Maus gezogen; Programme; `?nobuendelschatten`.
- `viz3/test/unit/garten_buendel_schatten.test.mjs`: das Zusammenlegen (Lage, Indizes, gespiegelte Teile, 32-Bit-Indizes).
- Nachbarn in `viz3/extra/garten-buendel-schatten/tests.txt`.

## Für den Lead

- `modules.txt`: die Zeilen stehen schon im Zweig (nach `garden/env.js`, Block `# feat/garten-buendel-schatten`).
