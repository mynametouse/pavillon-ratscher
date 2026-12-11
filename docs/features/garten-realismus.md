# Garten gestalten – Realismus: Laub nach der Jahreszeit, Laubkronen für die Apfelbäume (V21a), der Gartenteich (V21b), die Espen des Dorfs (V21c), Kies, Mulch, Erde mit Körnung (V21d)

Falko, 10.12.2026 (angeklickt): echter aussehen – **Pflanzen und Bäume**, Gebäude und Material, Boden und Wasser, Licht und Schatten.
Dies ist Schritt 4 der Reihenfolge im Projektdokument `claude/pavillon-gartenplaner.md`. Befund aus der Durchsicht (1. Juni,
mittags): die Heckensträucher goldgelb, die alten Apfelbäume fast kahl – Herbst im Juni; der Gartenteich eine flache türkise
Scheibe mit zwanzigflächigen grauen Kugeln.

## V21a – Pflanzen und Bäume: was neu ist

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

## V21a – Technik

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

## V21b – Boden und Wasser: der Gartenteich

- **Stilles, dunkles Wasser, in dem sich der Himmel spiegelt** – statt der türkisen Scheibe. Von oben dunkelgrün, flach gesehen
  hell vom Himmel, mit feinen Wellen, die kaum wandern.
- **Ein Ufer.** Rund ums Wasser ein handbreit tieferer Streifen Kies (20 cm, der Folienrand liegt darunter), auf der Wasserlinie
  **Feldsteine**: gerundet, jeder anders geformt, in vielen Größen und drei Grautönen, halb im Ufer; dazwischen bleibt jede fünfte
  Stelle offen, dahinter liegen faustgroße Kiesel.
- **Alles liegt waagerecht.** Wasser, Kiesstreifen, Steine, Schilf und Rohrkolben liegen auf einer Höhe – auf fallendem Gelände auf
  dem Damm, nicht den Hang hinunter (vorher folgten die Steine dem Boden und verschwanden auf der Talseite im Damm).
- **Stückliste:** die Feldsteine wie sie liegen, dazu Kies 16/32 für den Uferstreifen.
- **Badezuber:** sein Wasser ist dasselbe stille Wasser, klar und dunkel, mit dem Himmel darin (vorher türkis).
- Die Bilder im Regal (`bau-teich`, `vorlage-naturgarten`, `bau-badezuber`) sind neu gerechnet.

| Datei | Änderung |
|---|---|
| `gbau/gb_bau.js` (`teich`) | Wasser und Kiesstreifen als flache Scheiben auf einer Höhe (`scheibe`, das Wasserbild in Metern: `uvm`), Damm unter dem Streifen, Feldsteine (`K.ball(…, { knorrig, s, rot })`), Kiesel, Schilf – alles `w_…` (waagerecht) |
| `gbau/gb_3d.js` | `w_wasser` und `wasser` (`stillesWasser`): eigenes Material mit dem Programm des Bachs (`garden/stream.js` – kein neues Shader-Programm), dunkelgrün, deckend, Wellen fast in Ruhe; `w_ufer`, `w_stein1–3`, `w_halm`, `w_kolben`; Teile: Scheibe ohne Rand, Feldstein (Kugel eingedrückt, gestreckt, glatte Normalen) |

**Warum Scheiben ohne Rand:** die drei Wasserscheiben überlappen. Als flache Zylinder stand der Rand der einen 1 mm über der anderen
– eine gestrichelte Linie im Wasser. Jetzt liegen sie auf einer Höhe; das Wasser schreibt keine Tiefe (wie der Bach) und deckt.

## V21c – die Baumreihe hinter dem Garten: die Espen des Dorfs sind im Sommer grün

Ein Viertel der Laubbäume des Dorfs (`world/ratscher.js`, aus den gemessenen Kronen) ist die Espe des Bausatzes – mit dem gelben
Herbstzweig. Im Juni stand hinter dem Garten eine goldbraune Baumreihe. `LAUBJAHR` richtet das einmal nach dem Laden, ohne
`world/ratscher.js` zu ändern:

- **Die 3D-Kronen im Umkreis von 100 m** (`RATSCHER.mid`, Blattmaterial der Espe): Instanzfarbe mal der Tönung auf Sommergrün.
- **Die fernen Karten** (`RATSCHER.trees`, Art je Instanz im Attribut `aKind`): die Espen bekommen das Bild einer der anderen
  Laubbaumarten des Dorfs (nicht der Kiefer). Eine Karte ist Rinde und Laub in einem Bild – eine Tönung hätte die hellen Stämme blau
  gemacht.

Die Bäume des Dorfs haben weiter keine Jahreszeit (ihre Karten sind Bilder der Sommerbäume).

## V21d – Material: Kies, Mulch, Erde und Sand haben Körnung

Vorher glatte Farbflächen – ein Kiesplatz las sich wie ein gestrichenes Brett. Jetzt tragen sie ein kleines Bild:

- **Kies** (Sitzplatz, Feuerstelle, Kiesfläche, Splittbett, der Uferstreifen des Teichs mit gröberen Kieseln): runde Steine, jeder
  in seinem Grau, mit heller Seite und dunklen Fugen. **Rindenmulch** (Staudenbeet, Hecke, Mulchweg): kurze Späne kreuz und quer.
  **Erde** (Gemüsebeet, Hochbeet, Frühbeet, Töpfe): Krümel und einzelne Schollen. **Sand** (Sandkasten): feines Korn.
- **Feuerstelle:** der Ring ist aus gerundeten Feldsteinen, jeder anders geformt (vorher dreizehn gleiche glatte Kugeln).
- 22 Bilder im Regal neu gerechnet (Feuerstelle, Sitzplatz, Beete, Kiesfläche, Hecken, Teich, die sechs fertigen Ecken …).

| Datei | Änderung |
|---|---|
| `gbau/gb_3d.js` | `korn(art, farbe, gross)`: das Bild wird einmal im Browser gezeichnet (256 px, ein halber Meter je Wiederholung, nahtlos, eigene Zufallszahlen – immer gleich), in der Farbe, die die Fläche hatte; Material: schlicht mit Bild – das Programm der Schindeldächer, **kein neues Shader-Programm** (im Test gezählt). Schlüssel `kies`, `fl_kies`, `w_ufer`, `mulch`, `erde`, `fl_erde`, `sand` |
| `gbau/gb_bau.js` | runde Kiesflächen mit Texturkoordinaten in Metern (`uvm`), Feuerring aus Feldsteinen (`knorrig`) |

`erde` war vorher `MAT.soil` (geteilt mit dem Garten von heute); die geplanten Dinge haben jetzt ihr eigenes Material, `MAT.soil` ist
unverändert.

## Noch offen

- Die Bäume des Dorfs (`world/ratscher.js`) haben keine Jahreszeit – im Winter ist der Garten kahl, das Dorf grün. Dafür braucht es
  den Atlas der fernen Karten je Jahreszeit.
- Der gelbe Espenzweig steckt weiter im Bausatz: Stadtgrün, Grenzland und die Säulenbäume des Gartenplaners zeichnen damit. Sauber
  wäre ein grünes Bild für alle (Vorschlag an den Kern-Chat in `docs/PARALLEL.md`).
- Rasen und Wiese bleiben im Winter grün; Schnee kommt vom Wetter (`wetter/`).
- Teiche in freier Form und ein Wasserlauf: Schritt 5.
- Gebäude: das Dach des Bungalows ist im geplanten Zustand (`todayLook`, ab Bauphase 1) eine glatte helle Fläche ohne sichtbare
  Deckung – eine Frage an Falko, was dort geplant ist. Licht und Schatten: Mittag und Abend durchgesehen, kein auffälliger Mangel.

## Tests

- `viz3/test/unit/garten_laub.test.mjs` (6): Phasen und Tage, Anteil, Farben, grüne Arten, `gruen()`.
- `viz3/test/garten_laub.py` (17, im Browser; zwei davon V21c: die Espen des Dorfs): 1. Juni alles voll und grün, die gelben Arten grün getönt, Geteiltes wie gebaut;
  Kronen der Apfelbäume am Platz des Baums, mit ihm gefällt und richtiggestellt; „Winter“ kahl (keine Karte gezeichnet), „Herbst“,
  „Frühling“, „Sommer“; 28. Oktober golden, das Laub fällt.
- V21b: `viz3/test/unit/garten_teich.test.mjs` (4): Scheiben, Kiesstreifen, Damm, alles waagerecht, Feldsteine, Stückliste.
  `viz3/test/garten_teich.py` (11, im Browser): Material und Programm des Wassers, Bild in Metern, glatte Steine, Schatten, Liste; das
  Wasser des Badezubers; am Hang alles waagerecht.
- V21d: `viz3/test/unit/garten_korn.test.mjs` (2), `viz3/test/garten_korn.py` (6, im Browser): Bilder auf allen sechs Flächenarten,
  Körnung und Farbe, kein neues Shader-Programm, Kiesbett in Metern, Feuerring.
- Themenliste `viz3/extra/garten-realismus/tests.txt` (30 Tests; `wetter` nicht – drei seiner Prüfungen schlagen am 11.12. mit und
  ohne das Laub-Modul fehl, siehe `docs/PARALLEL.md`; `zukunft_welt` und `welt_wald` liefen für V21a und V21b zweimal grün und sind
  seit V21c nicht mehr dabei – sie dauern 50 Minuten und berühren weder die Espen des Dorfs noch die Körnung).
