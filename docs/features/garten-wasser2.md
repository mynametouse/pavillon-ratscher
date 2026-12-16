# Garten gestalten – was Bach und Teich noch brauchen: Quellstein, Staustufe, Mündung, Holzsteg, Trittsteine

Auftrag `docs/plans/auftraege/garten-wasser2.md` (Nacht 15./16.12.2026), Zweig `feat/garten-wasser2`. V21f brachte den Bachlauf und
die Teiche; offen blieb dort: die Pumpe steht nicht in der Liste, ein Bachlauf kennt die Höhe des Teichs nicht, in den er mündet,
es gibt keine Quelle, keine Stufe, keinen Steg.

## Stand

| Zeit | Was | Geprüft |
|---|---|---|
| 16.12., 0:10 | **Quellstein** mit Pumpe, Schlauch und Becken in der Liste; der Tipp des Bachlaufs sagt, wenn einer fehlt | Unit-Tests (6), Browser-Test auf Actions – Lauf siehe „Tests“ |

## Was neu ist

### Quellstein (erster Teil)

Im Regal **„Flächen & Wege“** steht nach dem Bachlauf die Karte **Quellstein**, mit Bild aus dem Modell.

- **Aufbau:** ein gebohrter Findling, zu einem Drittel im Kiesbett; darunter liegt (unsichtbar) das Becken mit dem Abdeckgitter. Das
  Wasser quillt auf der Kuppe (eine flache Linse) und steht als schmaler Rand um den Fuß, bevor es zwischen den Kieseln versickert.
  Der Stein ist nass: dunkel und glänzend. Rund um das Bett liegen Feldsteine (sie verdecken den Beckenrand), darauf lose Kiesel.
  Alles liegt waagerecht wie ein Teich; der Findling hält die Figur auf.
- **Er ist von allen Seiten gleich** – ein Bachlauf kann an jeder Seite beginnen, gedreht werden muss nichts.
- **Seine Größe ist seine Klasse.** Mit dem Bach wachsen Stein, Becken, Pumpe und Schlauch:

  | Größe | Platz | Findling | Becken | Pumpe | Schlauch |
  |---|---|---|---|---|---|
  | allein | 1,0 m | 40 cm, etwa 70 kg | Ø 70 cm, 90 l | 600 l/h, 8 W | 13 mm, 1,5 m |
  | für ein Rinnsal | 1,2 m | 50 cm, 140 kg | Ø 90 cm, 150 l | 3500 l/h, 40 W | 25 mm, 10 m |
  | für einen Bach | 1,4 m | 60 cm, 240 kg | Ø 110 cm, 240 l | 6000 l/h, 65 W | 32 mm, 10 m |
  | für einen breiten Bach | 1,7 m | 70 cm, 390 kg | Ø 140 cm, 400 l | 10 000 l/h, 110 W | 38 mm, 10 m |

  Die drei Bach-Größen passen zu den drei Breiten des Bachlaufs (Rinnsal, Bach, breiter Bach).
- **Stückliste und Preis:** Quellstein, Wasserbecken mit Abdeckgitter, Pumpe, Spiralschlauch, Kies zum Abdecken, Feldsteine für den
  Rand – zusammen etwa 250 € (allein) bis 1000 € (breiter Bach). **Eine Pumpe je Lauf:** die Stücke des Bachlaufs tragen keine.
- **Berater:**
  - *Bachlauf ohne Quellstein:* der Tipp jedes Stücks endet mit „– ein Quellstein fehlt noch“ und sagt, dass Pumpe, Schlauch und
    Becken mit ihm in die Liste kommen. *Mit Quellstein* (an einem Ende des Laufs, bis 60 cm neben dem Bett): „… stehen beim
    Quellstein dieses Laufs in der Materialliste“. Der Satz „nicht in der Liste“ ist weg.
  - *Quellstein am Bachlauf:* rechnet nach, ob die Pumpe der Liste zum Lauf passt – Faustwert 1000 bis 1500 Liter in der Stunde je
    10 cm Wasserbreite (das breiteste Stück zählt). Passt sie: grün „… passt – 6000 Liter in der Stunde, nötig sind 4800 bis 7200“.
    Zu klein: Hinweis mit der Größe, die zu wählen ist. Zu groß: Tipp. Dazu in Zahlen: Schlauchdurchmesser (bis 4000 l/h 25 mm, bis
    8000 l/h 32 mm, darüber 38 mm), Schlauchlänge (Lauf plus 2 m – und ob die 10 m der Liste reichen), was nachläuft, wenn die
    Pumpe steht (3 cm auf der Wasserfläche des Laufs), ob das Becken das fasst, Strom im Jahr.
  - *Quellstein allein:* das Wasser läuft im Kreis; nachfüllen, Solarpumpe, Frost. In einer Bach-Größe ohne Bach: Hinweis auf „allein“.
  - *Zweiter Quellstein am selben Lauf* und *Quellstein am unteren Ende* (das Wasser läuft vom ersten Pflock zum nächsten): Hinweise.
- **Gesetzt** wird er wie ein runder Teich als Fläche (zwei Ecken) – die Größe des Platzes wählt die Klasse; in den Eigenschaften
  stehen die vier Größen als Knöpfe.

## Technik

| Datei | Änderung (alles mit `// garten-wasser2` markiert) |
|---|---|
| `gbau/gb_katalog.js` | Typ `quellstein` nach `wasserlauf`; Tabelle `AM_WASSER`, Feld `amWasser` je Typ, `GBKAT.amWasser(id)` (`'quelle'` oder `null`) – kein Gewässer (`GBKAT.wasser` bleibt `null`) |
| `gbau/gb_bau.js` | neben `gewaesser`: `QUELLE` (die vier Klassen), `quellstein(K, o, B)`, `amWasser(K, id, o, B)` (ein Zweig in `flaeche`), `wasserplan(D)` (rein: Bachläufe als Ketten, ihre Quellsteine); der Bachlauf nennt seine Wasserbreite (`B.extra.breit`). Neu am Objekt: `GBBAU.wasserplan`, `GBBAU.QUELLE` |
| `gbau/gb_regeln.js` | `quellTipp`; der Tipp `bachlauf` fragt die Kette nach ihrem Quellstein; Import von `GBBAU` (die Reihenfolge in `modules.txt` passt: `gb_bau.js` steht davor) |
| `gbau/gb_liste.js` | 16 Preise (Stein, Becken, Pumpe, Schlauch je Klasse) |
| `gbau/gb_3d.js` | Material `w_nass` (nasser Stein: dunkel, glänzend – schlichtes Material, kein neues Programm) |
| `gbau/gb_modus.js` | Farbe in `FLC`, Zeichnung in `picFl` |
| `gbau/gb_projekte.js`, `gb_masse.js` | Arbeitsstunden (3,5 h je m² Platz: rund 7 h), Geschlecht |
| `extra/garten-bilder` | `bau-quellstein.jpg` |

**Kein neues Shader-Programm** (im Browser-Test gezählt). Kosten: 5 Zeichenaufrufe, rund 2000 Dreiecke je Quellstein.

## Geänderte Tests (bestehende)

- `viz3/test/unit/gbau.test.mjs`, Test „areas and beds“: zwei Erwartungen galten für alle Flächen und stimmen für das Zubehör am
  Wasser nicht – (1) „nichts steht im Weg“: der Findling des Quellsteins hält die Figur auf; (2) „jede Fläche hat eine fein geteilte
  Ebene“ nahm die Gewässer aus, jetzt auch das Zubehör (`T.amWasser`) – es liegt waagerecht wie sie. Für alle anderen Flächen
  gelten beide unverändert.

## Entscheidungen

- **Größenklassen statt automatischer Pumpe.** Die Stückliste entsteht allein aus den Einstellungen eines Dings; der Quellstein
  kennt beim Bauen seinen Bach nicht. Statt die Einstellungen heimlich nachzuführen, wählt man die Größe – der Berater rechnet den
  Lauf nach und nennt die passende. Die Standardgröße passt zum Standard-Bach.
- **Das Becken steht beim Quellstein in der Liste**, auch wenn es beim Bachlauf am unteren Ende eingegraben wird (der Berater sagt
  es). Ein eigenes Ding „Sammelbecken“ für das Ende gibt es nicht.
- **Rund und ohne Richtung** – kein Auslauf, der zum Bach gedreht werden müsste: die erste Wasserscheibe des Bachlaufs reicht ins Kiesbett.
- Als Fläche abgesteckt (wie der runde Teich), nicht mit einem Klick gesetzt: so wählt der Platz die Klasse, und `gg/gg_griff.js`
  bleibt unberührt.

## Noch offen

(wird am Ende der Nacht nachgetragen)

## Tests

- `viz3/test/unit/garten_wasser2.test.mjs`: Katalog; Aufbau je Klasse; Liste mit genau einer Pumpe; Ketten; Berater.
- `viz3/test/garten_wasser2.py` (im Browser, Stufe „mittel“): Regal mit Bild; Quellstein am ersten Pflock eines Bachlaufs – Höhe,
  Wasser im Programm des Bachs, kein neues Programm, Kosten; Tipps vor und nach dem Setzen; Liste mit einer Pumpe; Größe per Klick;
  der Findling hält die Figur auf; allein auf dem Rasen.
- Themenliste `viz3/extra/garten-wasser2/tests.txt`: 7 Tests.

## Für den Lead

- Neue Namen am Katalog und am Bau: `GBKAT.amWasser(id)`, Typ-Feld `amWasser`; `GBBAU.wasserplan(D)`, `GBBAU.QUELLE`.
- Kein neuer `window`-Name, kein Speicher-Schlüssel, keine Quellenzeile.
