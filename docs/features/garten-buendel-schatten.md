# Garten gestalten – eine billigere Schattenkarte der Sonne (feat/garten-buendel-schatten)

Block 3b „Zeichenaufrufe bündeln“ (16.12.2026, Falko 04:40: „Ok dann los“). Falko am Laptop (Dell Latitude 7290, Onboard-Grafik,
Stufe „mittel“ oder „schnell“): **„Greifen und Abstecken hakt“**, **„Flüssiger und echter“**. Auftrag:
`docs/plans/auftraege/garten-buendel-schatten.md` (gemeinsamer Teil `garten-buendel.md`).

## Stand

- 16.12. 07:20 – erste Stufe: der Schattendurchgang der Sonne lässt leere Instanz-Netze und Schatten unter zwei Texeln aus
  (`render/schatten_wahl.js`, `SCHATTENWAHL`); Test `garten_buendel_schatten`. Läuft.

## Was neu ist

Die Schattenkarte der Sonne wird neu gezeichnet, wenn die Sonne weiterwandert, etwas Neues steht, der Kasten seine Größe ändert –
und **beim Ziehen eines Dings ein paar Mal in der Sekunde**. Jedes Ding im Kasten war darin ein eigener Zeichenaufruf, auch wenn sein
Schatten nur ein, zwei Texel deckt. Jetzt lässt der Durchgang der Sonne (nur er) aus, was nichts Sichtbares in die Karte zeichnet:

- **leer** – Instanz-Netze ohne eine Instanz (die Sträucher des Bewuchses halten ihre Netze bereit, von weitem sind die meisten
  leer; three zeichnete sie trotzdem: 41 Aufrufe in jeder Ansicht);
- **klein** – ein einzelnes Netz, dessen Schatten kleiner als etwa zwei Texel der Karte ist, wie sie gerade ist (Durchmesser seiner
  Hüllkugel unter zwei Texeln). Ein Texel ist die Breite des Kastens durch die Größe der Karte:

| Ansicht („mittel“, Karte 2048²) | Kasten | Texel | was ausfallen darf (Hüllkugel-Durchmesser unter) |
|---|---|---|---|
| zu Fuß | ±16 m | 1,6 cm | 3 cm |
| Vogelblick 30 m | ±24 m | 2,3 cm | 5 cm |
| Vogelblick 74 m (über dem ganzen Garten) | ±56 m | 5,5 cm | 11 cm |
| Plan 92 m | ±92 m | 9,0 cm | 18 cm |

  Auf „schnell“ (1024²) doppelt so viel, auf „hoch“ (4096²) die Hälfte. Unter dem weichen Filter war ein solcher Schatten ein blasser
  Fleck von höchstens ein, zwei Bildpunkten. Kommt man näher, wird der Kasten kleiner – und der Schatten ist wieder da (die Regel gilt
  je Durchgang, gegen den Kasten von dann).

Am Netz selbst ändert sich nichts (`castShadow`, `visible`, Ebenen bleiben): der Aufruf wird im Durchgang übersprungen. Türen,
Phasen, Varianten, Innenräume, Jahreszeiten, der Umbau, `GBECHT` und `CULL` sehen die Szene wie vorher. Die fernen Kacheln
(`foto/schatten.js`) zeichnen mit dem eigenen Durchgang von three und wählen selbst. `?nobuendelschatten`: alles aus (Notbremse).

## Kosten (Schattendurchgang der Sonne, „mittel“ wie auf der Grafikkarte, Gartenmodus mit Szenario `gartenbau`)

| Ansicht | ohne | mit | ausgelassen: leer / klein |
|---|---|---|---|
| heute, Vogelblick 74 m (±56 m) | 471 Aufrufe / 0,31 M Dreiecke | 402 / 0,31 M | 41 / 28 |
| heute, Vogelblick 30 m (±24 m) | 259 / 0,20 M | 218 / 0,20 M | 41 / 0 |
| Idee „wellness“ (32 Dinge, 4 Pflanzen), Vogelblick 74 m | 547 / 0,37 M | 478 / 0,37 M | 41 / 28 |
| dieselbe Idee im Plan 92 m (±92 m) | 547 / 0,37 M | 460 / 0,37 M | 41 / 46 |

(Lokal gemessen, Hilfsskript wie `viz3/test/aufrufe.py`, aber nur die Aufrufe der Sonnenkamera. Die Zahlen des Auftrags – 287 / 323 /
659 – stammen aus `aufrufe.py` ohne Grafikkarten-Namen und ohne gestarteten Gartenmodus: dort bleibt der Kasten im Vogelblick bei
±16 m, weil `GBECHT.kasten` nur im laufenden Modus wächst, und die fernen Kacheln zählen mit.)

## Technik

| Datei | Inhalt |
|---|---|
| `render/schatten_wahl.js` (neu) | `SCHATTENWAHL`: hüllt `R.shadowMap.render` (nach dem Hüller von `core/assets.js`, vor dem von `foto/schatten.js`); nur wenn die Karte der Sonne fällig ist, ersetzt es für die Dauer des Durchgangs `R.renderBufferDirect` durch einen Filter und reicht alles andere an die Funktion weiter, die vorher da war (auch an den Zähler eines Tests). `state()`, `schalte(an)` |
| `modules.txt` | eine Zeile nach `garden/env.js` |

- Kein neues Shader-Programm, keine neue Geometrie, kein Takt: nur ein Vergleich je Aufruf im Durchgang der Sonne.
- Ein Netz, das ohne Rücksicht auf den Kasten gezeichnet wird (`frustumCulled = false`), bleibt immer drin – seine Hüllkugel kann
  veraltet sein.

## Geänderte Tests

Keine.

## Noch offen

- (wird ergänzt)

## Tests

- `viz3/test/garten_buendel_schatten.py` (`mittel`, wie auf der Grafikkarte): Vogelblick 74 m und 30 m, Plan 92 m, zu Fuß; je
  drei Bilder (ohne, ohne noch einmal, mit) um 13 und 19:30 Uhr; Aufrufe und Dreiecke; mittlere Pixelabweichung; eine geplante Bank
  mit der Maus gezogen; Programme; `?nobuendelschatten`.
- Nachbarn in `viz3/extra/garten-buendel-schatten/tests.txt`.

## Für den Lead

- `modules.txt`: die Zeile steht schon im Zweig (nach `garden/env.js`, Block `# feat/garten-buendel-schatten`).
