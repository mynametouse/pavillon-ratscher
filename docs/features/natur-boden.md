# Der Boden des Gartens: ein Rasen wie auf dem Land (`natur-boden`)

22./23.12.2026, Helfer `boden` des Straßen-Chats, Zweig `feat/natur-boden` (ab V22h, 6e9a536b6). Falko: „Es sollte möglichst alles sehr realistisch
aussehen … alles ist sehr gerade, eckig, kantig“.

## Befund (Bilder aus 1,6 m, Vogelblick, Plan; Juni, Oktober, mittags und abends)

- Eine gelbgrüne Fläche; die Halme darauf blaugrün und einzeln – wie Haare auf einem Teppich, und wo sie aufhörten, sah man einen Ring.
- Die Grenze des Gartens wie mit dem Lineal geschnitten; auf den Wiesen der Nachbarn von oben gleichmäßig verteilte Punkte.
- Um die alte Garage ein kahles Rechteck von 8 × 6 m (der Platz des späteren Pavillons), davor Farne und Büschel in einer Reihe frei im Rasen; auf der Wiese
  ein zweites kahles Rechteck (der Platz der späteren Garage); im Plan ein dunkles Band, wo erst später ein Kiesweg liegt.
- An der Blockbandsäge eine schwarze Wolke auf dem Rasen (ihr Umriss zählte als 4 m hohes Haus).
- Pflanzlöcher als kreisrunde Scheiben; die Bachböschung ein glatter grüner Teppich.

## Was neu ist

- **Trampelpfade**, die sich ergeben: vom Tor zur Garage, zu jeder Tür, über die Wiese zur Werkstatt. Sie gehen um Häuser, Bäume und Beete herum, schwingen,
  laufen zusammen, sind mal ausgetreten bis auf die Erde, mal kaum zu sehen; nie durch den Zaun. Vor jeder Tür eine abgetretene Stelle, am Tor zwei Reifenspuren.
- **Hohes Gras, wo der Mäher nicht hinkommt**: an Wänden, Zäunen, der Grenze, um Stämme, an Beeten; auch nach dem Mähen. Das Gras wächst bis an die Wand.
- **Klee** in Flecken (von nahem Blatt für Blatt), **Moos** im Schatten und nördlich der Häuser, trockene, strohige Stellen (am meisten im August), sattes Grün am Bach.
- Gänseblümchen, Löwenzahn, Klee, Schafgarbe stehen in **Trupps** statt gleichmäßig verteilt, keine auf den Pfaden; die Grasähren feiner und seltener.
- **Laub im Herbst**: einzelne Blätter, jedes anders, ab Oktober unter den Kronen und verweht, bis Mitte November mehr, im Frühjahr weg. **Zweige** unter den Bäumen.
- **Kleine Unebenheiten**, die flaches Licht zeigt; die Pfade liegen etwas tiefer.
- **Keine harten Kanten**: die Grenze läuft weich aus, der Kiesweg (ab Bauphase 1) hat einen krummen Rand, in den das Gras wächst.
- **Bachufer** überwachsen bis ans Wasser (Hochstauden, Gras); vor der Terrasse am Wasser niedrig, Treppen, Brücke und Überfahrt frei.
- Pflanzlöcher als unregelmäßige, flache Erdhaufen. Kahle Rechtecke, Farnreihe, dunkles Band und schwarze Wolke sind weg.
- **Alles folgt dem Plan**: versetzte Häuser, gefällte Bäume, Geplantes – Pfade, Türstellen und Büschel werden neu gerechnet.

Bilder (je links vorher, rechts nachher): `natur-boden/tor.jpg`, `mitte.jpg`, `vogel.jpg`, `plan.jpg`, `bach.jpg`, `oktober_baum.jpg`; mit Gartenhaus und Beeten
`geplant.jpg`.

## Technik

| Datei | Inhalt |
|---|---|
| `garden/boden_rein.js` (neu, rein) | `BODENREIN`: `gaenge` (Wege des geringsten Aufwands auf einem 0,6-m-Raster; ein begangener Weg wird leichter), `reifen`, `stufen`/`karte` (die Karte: R Laub, G Tritt, B hohes Gras, A feucht/trocken) |
| `garden/boden_glsl.js` (neu) | `BODENGLSL`: die Textur (1024², 100 × 100 m) und **ein** Text für die Farbe des Rasens (`boTon`) – Boden und Halme fragen dieselbe Funktion, daher kein Ring |
| `garden/boden_echt.js` (neu) | `BODENECHT`: sammelt, was wo steht, rechnet in sieben Schritten, einer je Bild; neu nur, wenn sich etwas ändert (`GRASS.onFoot`, Bauphase, Zäune, Bäume) |
| `garden/env.js` | Bodenmaterial: Karte statt Laubbild (`uLit`), Farbe aus `boTon`, das Rasenfoto gibt nur noch die Körnung; weiche Ränder in Bild und Maske |
| `garden/rasen_echt.js` | unverändert; `env.js` malt daraus nur noch die trockenen und satten Stellen |
| `garden/grass.js` | `footRects` mit `pad` (Gras bis an die Wand), ohne die Garage, die noch nicht steht; `GRASS.platz`, `.kahl`, `.garageDa` |
| `garden/boden_jahr.js` | setzt `uBoJ` (Laub, Trockenheit, Abstand vom Sommer) mit dem Tag |

Kleine markierte Stellen (`// natur-boden`) in fremden Dateien: `bewuchs/bw_halm.js`, `bw_blume.js`, `bw_karte.js`, `garden/garten_heute.js` (Pflanzlöcher),
`gbau/gb_echt.js` (die Säge ist kein Haus).

Seit 1.1.2027 im allgemeinen Planer (`SITE.wieseHoch`, hier ohne Wirkung): `stufen(o)` nimmt `wuchs` entgegen, Flächen mit „wie hoch“ und „wie trocken“ in der Reihenfolge,
in der sie übereinander liegen. So sieht man Wiesen und die gemähten Wege darin auch von oben (`docs/planer/schoenheit.md`, Tests `planer_wiese_boden`, `planer_hang:wiese`).

## Kosten („mittel“, 1280 × 760, wolkenloser Juni mittags; Software-Grafik, Median von 12 Bildern)

| Ansicht | Zeit vorher → nachher | Aufrufe | Dreiecke |
|---|---|---|---|
| Wiese (1,6 m) | 2063 → 2030 ms | 383 → 388 | 1,564 → 1,594 M |
| Tor (1,6 m) | 1664 → 1612 ms | 582 → 586 | 1,705 → 1,709 M |
| Vogelblick | 1891 → 1851 ms | 479 → 480 | 1,743 → 1,740 M |

Kein neues Shader-Programm (dieselben Materialien, längerer Text), keine zusätzliche Textureinheit im Bodenshader (16, wie vorher), im Halm- und Blumenshader eine mehr
(7 im Vertex-Shader). Eine Textur 1024² statt des alten Laubbilds gleicher Größe. Die Karte: 150–300 ms auf zwei Testkernen, verteilt auf Bilder von höchstens 36–96 ms,
nur wenn sich etwas ändert. **Auf dem Laptop (UHD 620) nicht gemessen** – hier gibt es keine Grafikkarte.

## Tests

- `node --test viz3/test/unit/natur_boden.test.mjs` (6): Wege um Häuser, ohne Knick, der zweite nutzt den ersten; die Suche endet; geschlossener Ring; die Karte.
- `viz3/test/natur_boden.py` (12 Prüfungen, am echten Platz) mit Bildern in `out/natur_boden/`; `viz3/extra/natur-boden/tests.txt` dazu `bewuchs`, `garten_jahr`,
  `garten_jahr_boden`, `garage`. Keine bestehende Prüfung geändert.

## Entscheidungen

- Die Pfade sind geschätzt (kürzester bequemer Weg vom Tor zu den Türen), nicht nach Fotos. `boden_echt.js` `plan()` ist die eine Stelle dafür.
- Geplantes, das breiter als 1,6 m ist, wird umgangen; schmaleres (Weg, Zaun) darf der Pfad kreuzen. Um Beete in freier Form geht man herum, auf einem gezeichneten Weg
  geht man entlang (dort wird nichts abgetreten). Zu jedem geplanten Haus führt eine erste, blasse Spur. Ab 20 m gezeichneter Wege sind die Pfade von heute weg (Lead, V23a).
- Das Ufer ist nur am echten Platz (`LAGE.an`) bewachsen; „wie gezeichnet“ bleibt es kahl wie bisher.

## Noch offen

- Eine Möglichkeit, einen Pfad von Hand wegzunehmen (Pfade durch eigenes Gehen: `natur-pfade`).
- Unebenheiten nur im Licht, nicht in der Form. Steine und Krümel ganz nah: `natur-nah`.
- Die Sägefläche der Werkstatt und Huberts Seite haben keine Trampelspuren.
- `?noboden` lässt nur die Karte weg (keine Pfade, keine Büschel), nicht die neuen Farben.

## Für den Lead

0. **Zusammengeführt mit eurem V23a-Stand b1345be** (23.12., 02:30). In V23a steckt nur mein erster Zwischenstand 67debcaba; dieser Zweig bringt den Rest: Bachufer, Klee
   aus der Nähe, Zweige, Karte in Schritten, Laufzeit der Wegsuche, Pfade um Geplantes. Die Konflikte in `bw_karte.js` (`imFleck` **und** `pad`, dazu `uferCode`) und
   `boden_echt.js` (eure freien Formen und `angelegt`, meine Büschel an Geplantem) sind hier gelöst – bei Zweifel diese beiden Dateien von hier nehmen. `frisch` aus
   `natur-aussen` (bb2646d) ist schon berücksichtigt. `natur-pfade` enthält meinen Stand 17016a8, also ohne diese Zusammenführung.
1. `modules.txt`: drei neue Zeilen – `boden_rein.js`, `boden_glsl.js` vor `garden/env.js`, `boden_echt.js` nach `bewuchs/bewuchs.js` (es hängt sich an dessen `GRASS.onFoot`).
2. **`flaechen` und andere:** wer Boden belegt, meldet ihn wie bisher mit `GRASS.bare(id, rect)` bzw. `SITE_KLASSE`; Kennungen `gbau:…` gelten als Geplantes (Büschel am Rand,
   Pfade gehen herum), alle anderen als abgetretene Stelle. Freie Umrisse: in `boden_echt.js` `sammle()` ergänzen, sobald es sie als Umriss gibt.
3. **`bach`:** auf der Böschung wachsen jetzt Gras und Hochstauden; Dinge dort brauchen `GRASS.bare`, sonst steht Gras in ihnen.
4. Neue Namen an `window`: `BODENGLSL`, `BODENECHT`. Kein Speicherschlüssel, kein CSS, keine Dateien zum Laden.
5. Am Laptop ansehen: Zu Fuß am Tor und auf der Wiese, Bildrate gegen V22h.
