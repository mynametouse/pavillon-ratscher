# Garten gestalten – eine billigere Schattenkarte der Sonne (feat/garten-buendel-schatten)

Block 3b „Zeichenaufrufe bündeln“ (16.12.2026, Falko 04:40: „Ok dann los“). Falko am Laptop (Dell Latitude 7290, Onboard-Grafik,
Stufe „mittel“ oder „schnell“): **„Greifen und Abstecken hakt“**, **„Flüssiger und echter“**. Auftrag:
`docs/plans/auftraege/garten-buendel-schatten.md` (gemeinsamer Teil `garten-buendel.md`).

## Stand

- 16.12. 07:33 – erste Stufe gepusht (067ad903a): leere Instanz-Netze und Schatten unter zwei Texeln fallen aus dem Durchgang der
  Sonne. Lauf 49735869795: alle Jobs grün (auch `garten_buendel_schatten`), nur `garten_echt:schnell` vom nächsten Push abgebrochen.
- 16.12. 07:53 – zweite Stufe (77876dc58): **Bündel** – die Teile eines Dings, das seine Form behält, als ein Netz im Durchgang der
  Sonne. **Grün auf Actions: Lauf 49738858991** (08:18; `garten_buendel_schatten` 39/39 und alle elf Nachbarn, smoke).
- 16.12. 08:20 – dritte Stufe: lose Netze direkt unter der Szene in Zellen von 20 m gebündelt, auch Netze mit mehreren
  Materialien; jedes Material mit Alpha-Test bleibt draußen, das Material wird je Durchgang mitgeprüft. Lokal 39/39:
  **Vogelblick 74 m 471 → 176 Aufrufe, Plan 92 m 547 → 210**, die Karte Texel für Texel gleich. **Grün auf Actions: Lauf
  49742761429** (0733a602f, alle Jobs).
- 16.12. 08:50 – vierte Stufe: auf „schnell“ zeigte der Test (jetzt mit den Programmen jedes Bildes) im ersten Bild mit Bündeln ein
  Tiefen-Programm mehr. Ursache: three wählt das Programm des gemeinsamen Tiefen-Materials nur, wenn die Art des Netzes wechselt
  (Instanzen ja/nein, Alpha-Test ja/nein), und zwar mit dem Netz, das dann als erstes kommt – fällt genau dieses aus, wählt das nächste
  ein anderes. Jetzt geht ein ausgelassener Aufruf an so einer Stelle ohne Zeichnen an three (Programm wie vorher, kein Puffer, kein
  Zeichnen); die Netze der Bündel nehmen das Material eines ihrer Teile. Danach auf „schnell“ kein neues Programm. Test auch auf
  „schnell“ (`tests.txt`), Abend jetzt 17:30 (um 19:30 lag kaum noch direkte Sonne auf dem Garten).
- 16.12. 08:55 – fünfte Stufe, Wunsch des Leads: **nichts von `GBBUENDEL` bündeln** (`gbau/gb_buendel.js` von `buendel-plan` zeichnet
  alle geplanten Dinge als ein Netz je Material unter `GBBUENDEL.ROOT`, parkt die Netze der Dinge und schreibt seine Ecken an Ort und
  Stelle neu): solange es an ist, kein Bündel unter einer `gbau`-Gruppe oder unter `ROOT`; ein geparktes Netz (leere eigene
  Hüllkugel) ist nie Teil eines Bündels. **Nur gezeichnete Teile** (`o.layers.test(cam.layers)`: `render/fern.js` von `buendel-fern`
  legt kleine Netze auch im Vogelblick auf Ebene 29; wechselt eines, verfällt das Bündel). „klein“ lässt geplante Dinge und die
  Netze von `GBBUENDEL` drin. `feat/garten-buendel-plan` (a0209f7bc) ist in diesen Zweig zusammengeführt und mit getestet.
  Ein ausgelassener Aufruf geht nur noch dort ohne Zeichnen an three, wo three das Programm neu wählen würde (die Bedingungen von
  `WebGLRenderer.setProgram` nachgebildet; vorher an jedem Wechsel der Art, ~46 je Durchgang). Gepusht e5b224d92 (09:16), lokal
  39/39 auf „mittel“ (mit `GBBUENDEL`); Lauf 49751521939 auf Actions stand beim Bericht noch aus. **Lauf 49747323417 (Stufe 4,
  13b5d35be): alle 15 Jobs grün, auch `garten_buendel_schatten:schnell`.** Lokal auch „schnell“ 39/39 (e5b224d92).
- **Offen und wichtig:** beim Ziehen der Bank war die eine Schattenkarte mit `GBBUENDEL` und mit dieser Änderung in allen drei
  Läufen im Testbrowser *langsamer* gemessen (6,5 → 27, 17 → 32, 9 → 24 ms), obwohl sie halb so viele Aufrufe hat; ohne
  `GBBUENDEL` war sie schneller (10,2 → 5,0). Ungeklärt (Verdacht: Bündel, die nach den Änderungen von `GBBUENDEL` neu gebaut
  werden, laden ihre Ecken im nächsten Durchgang hoch; oder eine ferne Kachel im selben Bild). Vor dem Live-Stellen auf dem Laptop
  messen; im Zweifel die Bündel als Vorgabe aus (`B.an: false` in `render/schatten_wahl.js`, oder `SCHATTENWAHL.set({ buendel:
  false })`) – „leer“ und „klein“ bleiben.

## Was neu ist

Die Schattenkarte der Sonne wird neu gezeichnet, wenn die Sonne weiterwandert, etwas Neues steht, der Kasten seine Größe ändert –
und beim Ziehen eines Dings. Jedes Teil im Kasten war darin ein eigener Zeichenaufruf: jede Türleiste, jedes Bein einer Bank, jedes
Brett eines geplanten Hauses. Jetzt, im Durchgang der Sonne (nur in ihm):

1. **Bündel.** Die Teile eines Dings, das seine Form behält – eine Tür, ein geplantes Ding, ein Gebäude oder ein kleines Ding von
   heute, jede Gruppe unter der Szene; Netze direkt unter der Szene (unter 16 m Radius) mit den anderen ihrer Zelle von 20 m –,
   zeichnen als **ein** Netz (nur die Lage der Ecken, im eigenen Rahmen des Dings). Die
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

   Nicht für die Teile geplanter Dinge (Gruppen `gbau:*`, Wunsch des Leads 08:50 wegen `gbau/gb_buendel.js` von `buendel-plan`).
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
| heute, Vogelblick 74 m (±56 m) | 471 Aufrufe / 0,31 M Dreiecke | **176** / 0,31 M | 46 / 300 | 41 | 0 |
| Idee „wellness“ (32 Dinge, 4 Pflanzen), Vogelblick 74 m | 549 / 0,37 M | **216** / 0,37 M | 55 / 347 | 41 | 0 |
| dieselbe Idee, Vogelblick 30 m (±24 m) | 351 / 0,28 M | **164** / 0,29 M | 39 / 185 | 41 | 0 |
| dieselbe Idee im Plan 92 m (±92 m) | 547 / 0,37 M | **210** / 0,37 M | 56 / 349 | 41 | 3 |
| dieselbe Idee zu Fuß (±16 m) | 222 / 0,20 M | **181** / 0,20 M | – (zu Fuß keine Bündel) | 41 | 0 |
| 19:30 Uhr: Vogelblick 74 · 30 m · Plan · zu Fuß | 507 · 346 · 508 · 215 | 207 · 159 · 204 · 174 | 47 / 306 | 41 | 0–4 |
| Tür auf / zu (Holzhaus, Wohnwagen), Vogelblick 74 m | 508 / 508 | 208 / 208 | 47 / 306 | 41 | 0 |
| Phase 30 (Pavillon fertig) · Winter · Sommer | 613 · 584 · 613 | 275 · 246 · 275 | 57 / 354 | 41 | 0 |
| eine geplante Bank mit der Maus gezogen (Vogelblick 40 m, ±32 m), je Schattenkarte | 475 Aufrufe, 10,2 ms | **211**, 5,0 ms | | | |

(Stufe 2, grün auf Actions: 74 m 471 → 202, Plan 547 → 236, beim Ziehen 373 → 186 je Karte.)

**Mit `buendel-plan` zusammen** (Stufe 5, `GBBUENDEL` an; „ohne“ = nur diese Änderung aus, `GBBUENDEL` bleibt an; lokal 39/39):

| Ansicht | ohne (mit GBBUENDEL) | mit | Bündel: Netze / Teile | leer | klein |
|---|---|---|---|---|---|
| heute, Vogelblick 74 m, 13 Uhr | 471 | **186** | 56 / 300 | 41 | 0 |
| Idee, Vogelblick 74 m · 30 m · Plan 92 m · zu Fuß, 13 Uhr | 509 · 312 · 508 · 196 | **224 · 167 · 217 · 155** | 56 / 300 · 36 / 140 · 57 / 304 · – | 41 | 0–3 |
| dieselben um 17:30 | 469 · 293 · 469 · 183 | 215 · 152 · 211 · 142 | 48 / 261 · 32 / 132 · 48 / 261 · – | 41 | 0–4 |
| Tür auf / zu · Phase 30 · Winter · Sommer (74 m) | 470 · 470 · 575 · 545 · 575 | 216 · 216 · 283 · 253 · 283 | | 41 | 0 |
| Bank gezogen (40 m), je Karte | 445 | **218** | | | |

Die Karte jedes Mal Texel für Texel gleich (0 Texel, im Plan 1), kein Programm mehr oder weniger.

Bilder („mittel“, Idee „wellness“, ohne/mit), angesehen, in `docs/features/garten-buendel-schatten/`:
`mittel_vogel30_1730_ohne.jpg` / `_mit.jpg` (lange Schatten der Bäume, Hecken, Häuser – gleich), `mittel_plan92_1730_ohne.jpg` /
`_mit.jpg`, `mittel_vogel74_13_ohne.jpg` / `_mit.jpg` (13 Uhr: eine Wolke halb vor der Sonne, die Schatten blass).

- **Die Karte selbst ist dieselbe:** ohne und mit ausgelesen und Texel für Texel verglichen – 0 Texel anders (Vogelblick, zu Fuß,
  Tür, Phase, Jahreszeit), 1 Texel im Plan (9 cm: ein kleines Ding unter zwei Texeln); ohne zweimal gezeichnet: 0. Die Bilder: mittlere Abweichung 0,001–0,009 von 255, so viel wie zwei Bilder
  ohne Änderung voneinander abweichen; kein sichtbar anderer Bildpunkt.
- Dreiecke: gleich; im Vogelblick 30 m 2 % mehr (ein Bündel zeichnet ganz, sobald ein Teil im Kasten liegt).
- Programme: gleich (kein neues). Geometrien: bis +18 (ein Netz je Bündel und Seite, hochgeladen, wenn es zum ersten Mal
  zeichnet); in allen Bündeln zusammen rund 140 000–190 000 Ecken (nur die Lage: gut 2 MB, dazu die Indizes) – die Netze der Szene
  bleiben, wie sie sind (das Bild braucht sie).
- Das Prüfen der Bündel vor jedem Durchgang: 0,2–0,5 ms im Testbrowser (nach einer Phase, die zehn Bündel verwirft, 1,2 ms).
- Bauen: im Mittel unter 1 ms je Bündel, das größte 8–12 ms (verteilt auf Schritte von höchstens 4 ms, außer `fertig()` im Test).
- Millisekunden im Testbrowser: ohne Grafikkarte (SwiftShader) rechnet der Prozessor auch die Dreiecke, und einzelne Messungen
  schwanken stark (eine Karte 2–32 ms); beim Ziehen je eine Karte: 10,2 → 5,0 ms (Stufe 3), mit `GBBUENDEL` aber 6,5 → 27 und
  17 → 32 ms – ungeklärt (je eine Messung; die fernen Kacheln von `foto/schatten.js` können im selben Bild fällig gewesen sein, der
  Test misst den ganzen Durchgang). In den Ansichten meist weniger, nicht immer. **Ob es auf dem Laptop schneller ist, ist nicht
  gemessen** – der Gewinn an Aufrufen ist sicher, der an Millisekunden nicht belegt. Auf
  dem Laptop kostet der Aufruf selbst (Programm, Zustand, Puffer) den Prozessor – das ist, was hier wegfällt. Nicht gemessen: die
  Zeit auf dem Laptop.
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
  Morph-Netz, kein eigenes Tiefen-Material, kein Alpha-Test (auch keiner, dessen Bild erst noch kommt – Blätter), kein
  Verschieben im Shader, kein Zuschnitt, `frustumCulled` an, ganze Geometrie; mehrere Materialien nur, wenn alle so sind und dieselbe
  Seite haben (die Dreiecke versteckter Materialien bleiben draußen). Was davon am Material hängt, wird in jedem Durchgang mitgeprüft. Nicht die Stufen der Bäume (`VEG.lod`, `VEG.far` – sie schalten im Durchgang
  selbst um). Ein Ding über 40 m Radius oder mit mehr als 60 000 Ecken ist kein Bündel; alle zusammen höchstens 600 000 Ecken.
- Je Seite des Tiefen-Materials (vorn, hinten, beide) und je Art des Bildes (keins, Kanal) ein Netz; sein Material ist das eines
  seiner Teile. Daraus nimmt three, was das Tiefen-Programm ausmacht – so zeichnet das Netz mit einem Programm, das seine Teile
  ohnehin haben. (Mit einem eigenen Material ohne Bild entstand auf „schnell“ ein neues Tiefen-Programm: alle Teile dieser Seite
  hatten ein Bild. Gefunden mit dem Test, der jetzt die Programme jedes Bildes aufzählt.) Das Bild wird im Tiefen-Durchgang ohne
  Alpha-Test nur gelesen, es schneidet nichts aus.
- Eine Ausnahme beim Prüfen oder Bauen schaltet die Bündel aus (`state().buendel.fehler`); die Karte zeichnet dann wie vorher.
- **Programme:** three wählt das Programm seines gemeinsamen Tiefen-Materials nur beim Wechsel der Art (Instanzen, Alpha-Test) und
  verschlüsselt es mit den Eigenschaften des Netzes, das gerade kommt (Seite, Bild). Ein ausgelassener Aufruf an so einer Stelle wird
  deshalb ohne Zeichnen weitergereicht (`group.count = -1`: three wählt das Programm und kehrt vor dem Binden der Puffer zurück;
  `letzt.sync` zählt sie, ein paar je Durchgang). Ein Zähler, der `R.renderBufferDirect` hüllt (wie `viz3/test/aufrufe.py`), sieht
  diese paar Aufrufe mit – sie zeichnen nichts; `R.info.render.calls` zählt sie nicht.

## Geänderte Tests

Keine.

## Abgewogen (Auftrag, „Ideen“)

- **Werfer nach Größe gegen den Texel** – gemacht („klein“), je Durchgang statt beim Umspringen des Kastens: der Vergleich kostet
  nichts, und nichts muss zurückgestellt werden. Trifft seit den Bündeln kaum noch etwas.
- **Leere Instanz-Netze** – gemacht („leer“), als Filter im Durchgang, nicht in den Modulen des Bewuchses.
- **Was die fernen Schatten schon decken** – nichts zu holen: auf „mittel“ liest der Shader innerhalb des Kastens nur die Karte der
  Sonne, außerhalb nur die fernen Kacheln (±96–288 m, Texel 19–56 cm). Doppelt gezeichnet wird ein großes Ding nur in der fernen
  Kachel, und die zeichnet selten (1° Sonne, nach Änderungen 10 s Ruhe) und nur Dinge ab 1 m. Großes aus der Karte der Sonne zu
  nehmen, hieße nahe Schatten in grobe 19–56 cm-Texel zu tauschen.
- **Beim Ziehen weniger Karten** – nicht gemacht: eine geplante Bank zeichnet die Karte beim Ziehen ohnehin nur ein-, zweimal (beim
  Loslassen), Dinge von heute ein paar Mal in der Sekunde (`gg/gg_bestand.js`, nicht meine Datei). Seltener hieße: der Schatten hängt
  hinterher, und Falko sieht beim Loslassen nicht, wo er fällt. Stattdessen kostet jede Karte die Hälfte (Bündel).

## Noch offen

- **Nur den Teil der Karte neu zeichnen, den das gezogene Ding verlässt und betritt** (Schere auf das Rechteck in der Karte, nur die
  Werfer darin): beim Ziehen wären es Dutzende statt Hunderte Aufrufe. Geht mit three (die fernen Kacheln werden schon so in den
  Atlas kopiert), braucht aber die Lage des Dings vor und nach dem Schritt – nicht mehr in diesem Block.
- Zu Fuß keine Bündel (siehe oben); dort nur „leer“ (−41 Aufrufe).
- **Mit `buendel-fern` nicht zusammen getestet:** schaltet `render/fern.js` beim Drehen und Zoomen im Vogelblick kleine Netze zwischen
  den Ebenen um, verfallen die Bündel, die solche Teile haben (richtig – die Teile zeichnen dann einzeln –, aber ohne Gewinn, bis das
  Ding wieder ruhig ist). Nach dem Zusammenführen: `SCHATTENWAHL.state().buendel.verworfen` beim Drehen ansehen; wenn es ständig
  steigt, `SCHATTENWAHL.set({ buendel: false })` als Vorgabe (leer und klein bleiben).
- Die Zeit auf dem Laptop ist nicht gemessen (nur im Testbrowser ohne Grafikkarte, wo der Prozessor auch die Dreiecke rechnet).
- Ein Ding, das sich ständig bewegt (Wäsche im Wind, ein Auto mit drehenden Rädern), verliert sein Bündel bei jeder Prüfung und
  bekommt erst nach immer längerer Ruhe ein neues (1,5 s × Anzahl, höchstens 30 s) – richtig, aber ohne Gewinn für dieses Ding.
- Nicht eigens geprüft: Innenräume umschalten, Farbe/Dach eines Umbaus (`gb_umbau.js`), Hover und Griffe (die Netze sind außerhalb
  des Durchgangs nicht in der Szene; ein getauschtes Material macht ein Bündel ungültig – beides folgt aus der Prüfung, getestet sind
  Tür, Phase, Jahreszeit).

## Tests

- `viz3/test/garten_buendel_schatten.py` (`mittel` und `schnell`, wie auf der Grafikkarte): Vogelblick 74 m und 30 m, Plan 92 m, zu
  Fuß; je drei Bilder (ohne, ohne noch einmal, mit) um 13 und 17:30 Uhr; Aufrufe, Dreiecke, Millisekunden; mittlere
  Pixelabweichung; die Karte ausgelesen und Texel für Texel verglichen; eine Tür auf und zu, Phase 30, Winter und Sommer – die Karte
  mit Bündeln gleich der ohne; eine geplante Bank mit der Maus gezogen; die Programme, die jedes Bild übersetzt (keins aus der
  Tiefe im Bild mit der Änderung); `?nobuendelschatten`. 39 Prüfungen.
- `viz3/test/unit/garten_buendel_schatten.test.mjs`: das Zusammenlegen (Lage, Indizes, gespiegelte Teile, 32-Bit-Indizes).
- Nachbarn in `viz3/extra/garten-buendel-schatten/tests.txt`.

## Für den Lead

- **`castShadow` wird nirgends umgeschaltet** (Frage von `buendel-plan`, 08:50): weder „klein“ noch die Bündel ändern ein Netz der
  Szene – „klein“ und die Teile eines Bündels werden nur im Durchgang der Sonne beim Zeichnen übersprungen, die Netze der Bündel sind
  eigene Netze (`schattenwahl`), nur während des Durchgangs in der Szene, nie Kinder einer `gbau:*`-Gruppe. Ein Fingerabdruck von
  `GBBUENDEL` sieht also nichts. Trotzdem nimmt „klein“ jetzt die Teile geplanter Dinge aus (`inGbau`). Die Bündel nehmen auch die
  Netze von `GBBUENDEL` auf, sobald beide Zweige zusammen sind – ändert `GBBUENDEL` seine Netze, verfällt das Bündel hier und wird
  neu gebaut, wenn das Ding ruhig ist.

- `modules.txt`: die Zeilen stehen schon im Zweig (nach `garden/env.js`, Block `# feat/garten-buendel-schatten`). Keine geteilte
  Datei angefasst (`garden/env.js` und `core/assets.js` brauchten nichts: der Hüller sitzt in meinem Modul).
- Nach dem Zusammenführen mit `buendel-plan` und `buendel-fern` neu messen: deren zusammengelegte Netze machen die Bündel kleiner
  (gut), aber ein Modul, das im Vogelblick Sichtbarkeit oder Ebenen einzelner Teile mit der Kamera umschaltet, lässt die betroffenen
  Bündel immer wieder verfallen (dann zeichnen die Teile einzeln – richtig, nur ohne Gewinn). `SCHATTENWAHL.state().buendel.verworfen`
  zählt das.
- Hinweis zum Werkzeug: das Notizverzeichnis (scratchpad) teilen sich die Hilfs-Agenten – `buendel-plan` und ich hatten beide eine
  Datei `mess.py` dort; eine Zeile von mir (Gartenmodus-Szenario, `KASTEN`) war kurz in deren Datei (07:01, gleich zurückgenommen).
  Eigene Unterordner je Agent wären sicherer.
