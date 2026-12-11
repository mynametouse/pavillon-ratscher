# Garten gestalten – Realismus: das Laub folgt der Jahreszeit, die Apfelbäume tragen Kronen (V21a)

Falko, 10.12.2026 (angeklickt): echter aussehen – **Pflanzen und Bäume**, Gebäude und Material, Boden und Wasser, Licht und Schatten.
Dies ist Schritt 4 der Reihenfolge im Projektdokument `claude/pavillon-gartenplaner.md`, erster Teil. Befund aus der Durchsicht
(1. Juni, mittags): die Heckensträucher goldgelb, die alten Apfelbäume fast kahl – Herbst im Juni.

## Was neu ist

- **Die Bäume und Heckensträucher des Gartens tragen die Jahreszeit** – nach dem Datum des Spiels: kahl von Mitte November bis
  Mitte April, Austrieb bis Mitte Mai (erst wenige, frisch gelbgrüne Blätter, dann Tag für Tag mehr), im Sommer voll und grün, ab
  Anfang Oktober gelb und golden, ab Ende Oktober fällt das Laub. Jede Art hat ihre Tage (Hasel und Erle früh, Eiche und Esche
  spät; Esche und Erle werfen fast grün ab). Die Tage sind die der Thüringer Hügel (Ratscher, 375 m, Spätfrostlage) und passen zu
  den Lärchen des Waldes (`world/forest.js`).
- **Grün im Sommer.** Der Zweig des Baum-Bausatzes für Espe und einen der beiden Heckensträucher ist ein gelber Herbstzweig. Im
  Frühjahr und Sommer sind diese Arten auf das Grün getönt, das derselbe Zweig im Sommer hat; im Oktober verblasst die Tönung, und
  das Bild ist sein eigener Herbst.
- **Die alten Apfelbäume haben eine Laubkrone.** Das Modell (knorriger Stamm, kaum Blätter) bekommt über seinen Ästen die
  Blattkarten der Apfel-Art des Bausatzes, auf seine Größe gebracht. Die Krone gehört zum Baum: im Entwurf gefällt verschwindet
  sie mit ihm, richtiggestellt wandert sie mit.
- **„Jahreszeit“ im Gartenmodus** (Frühling, Sommer, Herbst, Winter) zeigt es mit einem Klick; kahle Bäume werfen auch keinen
  Laubschatten mehr – die Sonnenstunden im Winter sieht man jetzt am Boden.

## Technik

| Datei | Änderung |
|---|---|
| `garden/laub_jahr_rein.js` (neu, rein) | `LAUBREIN.zustand(doy, art)` → Phase, Anteil der Blätter, Farbfaktoren, `gelb`; `ARTEN` (Tage je Art), `gruen(r, g, b)`, `doy(date)` |
| `garden/laub_jahr.js` (neu) | `LAUBJAHR.setze(doy?)`, `jetzt()`, `blatt(art)`; Kronen der Apfelbäume; liest den Tag einmal je Spieltag und bei Datumssprüngen (`DN.e0`) |
| `modules.txt` | beide nach `time/daynight.js` |

**Nichts Geteiltes wird verändert.** Blattmaterial und Blattkarten einer Art teilen sich der Garten, die Pflanzen des Gartenplaners,
die Bäume des Dorfs, der Städte und der Zukunftswelt – jede mit eigener Färbung. `LAUBJAHR` setzt deshalb nur die eigenen
Laub-Netze des Gartens (`garden/trees.js`: in `TREEG`, in den Gruppen der Bauphasen und der Ring jenseits von 55 m):

- **Farbe:** die Instanzfarbe jedes Baums (seine Helligkeit wie gebaut) mal den Faktoren der Jahreszeit.
- **Wie viele Blätter:** die Netze bekommen einen Zwilling ihrer Blattkarten – dieselben Eckpunkte (nichts wird kopiert), ein eigener
  Index in gemischter Reihenfolge. Gezeichnet wird der erste Anteil davon; das dünnt jede Krone gleichmäßig aus. Kahl: nichts, auch
  nicht im Schatten.
- **Apfel-Modell:** dessen eigenes Blattmaterial gehört nur den Apfelbäumen und wird direkt gesetzt (Farbe, sichtbar).

`?nolaubjahr` lässt die Bäume, wie sie gebaut sind. `garden/trees.js` ist nicht verändert.

## Noch offen

- Die Bäume des Dorfs (`world/ratscher.js`) behalten ihr eines Aussehen – ihre fernen Karten sind Bilder der Sommerbäume; die Espen
  dort bleiben gelb. Eine Jahreszeit für sie braucht den Atlas neu.
- Rasen und Wiese bleiben im Winter grün; Schnee kommt vom Wetter (`wetter/`).
- Schritt 4 weiter: Boden und Wasser (der Teich ist eine flache hellblaue Scheibe), Gebäude und Material, Licht und Schatten.

## Tests

- `viz3/test/unit/garten_laub.test.mjs` (6): Phasen und Tage, Anteil, Farben, grüne Arten, `gruen()`.
- `viz3/test/garten_laub.py` (15, im Browser): 1. Juni alles voll und grün, die gelben Arten grün getönt, Geteiltes wie gebaut;
  Kronen der Apfelbäume am Platz des Baums, mit ihm gefällt und richtiggestellt; „Winter“ kahl (keine Karte gezeichnet), „Herbst“,
  „Frühling“, „Sommer“; 28. Oktober golden, das Laub fällt.
- Themenliste `viz3/extra/garten-realismus/tests.txt` (28 Tests).
