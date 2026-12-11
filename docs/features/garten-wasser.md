# Garten gestalten – Wasser: runder Teich, langer Teich, Teich in freier Form, Bachlauf (V21f)

Falko, 10.12.2026: „Teiche und Gewässer anlegen …, verschiedene Zäune“. Dies ist Schritt 5 der Reihenfolge im Projektdokument
`claude/pavillon-gartenplaner.md`, zweiter Teil (die Zäune: `garten-zaeune.md`, V21e). Bisher gab es einen Gartenteich in einer Form.

## Was neu ist

Im Regal **„Flächen & Wege“** stehen neben dem Gartenteich vier weitere Karten, jede mit Bild aus dem Modell:

| Wasser | gebaut als | Größen | gesetzt |
|---|---|---|---|
| **Runder Teich** | eine große Wasserscheibe mit zwei Buchten; vom Tümpel (2 × 2 m, rund 900 Liter) bis 4,5 × 4,5 m | 1,6–6 m | als Fläche (zwei Ecken) |
| **Langer Teich** | eine Kette von Wasserscheiben mit geschwungenem Ufer – am Zaun entlang, vor einer Hecke | 4–14 m lang, 1,6–4 m breit | als Fläche |
| **Teich in freier Form** | Stück für Stück **abgesteckt**: an jedem Klick eine Ecke, jedes Stück läuft ins nächste | Stücke 1,5–8 m, 1,6–4,5 m breit | als Linie |
| **Bachlauf** | abgesteckt wie der Teich; schmales Kiesbett, kleine Feldsteine am Rand und im Wasser, **fließendes Wasser** | Stücke 1,5–4 m, 0,6–1,5 m breit (Rinnsal, Bach, breiter Bach) | als Linie |

- **Aufbau wie der Gartenteich (V21b):** stilles dunkles Wasser, ein handbreit tieferer Kiesstreifen, gerundete Feldsteine auf der
  Wasserlinie, Kiesel, Schilf, Rohrkolben und Seerosen – alles waagerecht, am Hang auf einem Damm. Wasser, Bogen und Kiesstreifen
  bleiben innerhalb der Breite des Platzes (dort ist der Rasen weg).
- **Abgesteckte Stücke laufen ineinander.** Das Wasser eines Stücks reicht von Ende zu Ende und eine halbe Scheibe darüber hinaus;
  am Knick liegt die Endscheibe des einen auf der Anfangsscheibe des nächsten. Steine, Kiesel und Schilf halten Abstand von den
  Enden (dort liegt am Knick das Wasser des Nachbarn) – sauber bis etwa 50° Knick; die beiden Enden eines Teichs sind flache
  Kiesufer (ein Ausstieg für Igel). Der Rasen ist auch unter den halben Scheiben weg.
- **Ein abgesteckter Teich ist ein Wasser:** Stücke, deren Enden sich treffen (bis 60 cm), liegen auf **einer Höhe** – der höchsten
  ihrer eigenen; auch nachdem ein Stück verschoben oder entfernt wurde. Fällt das Gelände unter einem Stück um mehr als 30 cm,
  sagt der Berater „… ein Teich braucht einen ebenen Platz“.
- **Ein Bachlauf läuft in Stufen.** Jedes Stück (höchstens 4 m) liegt waagerecht auf seiner eigenen Höhe – so wird ein Bachlauf
  gebaut: eine Treppe flacher Becken, die ihr Wasser halten, wenn die Pumpe steht. Das Wasser läuft sichtbar vom ersten Pflock zum
  nächsten (etwa 30 cm in der Sekunde). Fällt ein Stück um mehr als 25 cm, rät der Berater zu kürzeren Stücken.
- **Berater:** für jeden Teich die Liter und die drei Tiefenzonen (Tümpel: „darf im Sommer flach werden“; freie Form: „in sanften
  Bögen abstecken – an scharfen Ecken wirft die Folie Falten“), Laub unter Bäumen, Gewässerrandstreifen am Bach. Für den
  Bachlauf: Folie mit Kapillarsperre, Becken und Stufen, Pumpenleistung je Bachbreite, das Becken am Ende.
- **Stückliste und Preis:** Teichfolie, Feldsteine wie sie liegen, Kies für den Uferstreifen, Wasserpflanzen (nur Teiche).
  **Nicht in der Liste: die Pumpe des Bachlaufs** (einmal je Lauf, 60–150 € – jedes Stück hat seine eigene Liste; der Tipp sagt es).

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_katalog.js` | vier Typen in „Flächen und Beete“; `wasser: 'teich' \| 'lauf'` je Typ, `GBKAT.wasser(id)`; `pflock: 'linie'` für die beiden abgesteckten |
| `gbau/gb_bau.js` | der Teich-Aufbau ist `gewaesser(K, D, O)` (Scheiben `D` → Wasser, Kiesstreifen, Damm, Steine, Kiesel, Schilf, Seerosen; Optionen: Wassermaterial, Breite des Streifens, Steindichte und -größe, offene Enden, Steine im Wasser); `kette(x0, x1, r, …)` legt Scheiben in eine Reihe mit Bogen; `B.bareX` (→ `foot.bareX`): Rasen frei über die Enden hinaus |
| `gbau/gb_3d.js` | `w_bach`: dasselbe Material wie das Teichwasser (das Programm des Bachs im Garten), kräftigere Wellen, 17-mal schneller – `stillesWasser(name, hex, skala, tempo)`; das Bild des Wassers ist beim Bachlauf gedreht (`uvm < 0`), so laufen die Wellen in Richtung +x des Stücks = vom ersten Pflock zum nächsten. `teichEbene()`: Stücke eines abgesteckten Teichs auf eine Höhe (nach jeder Änderung in `sync`); `drape(L, eben)`; `bare()` mit `bareX` |
| `gbau/gb_regeln.js` | Tipps für alle Teiche (`GBKAT.wasser(ty) === 'teich'`) und `bachlauf` |
| `gbau/gb_modus.js` | `teich-hang` für alle Teiche, `bach-stufe` für den Bachlauf; Farbe im Plan, Symbole |
| `gbau/gb_projekte.js`, `gb_masse.js` | Arbeitsstunden je m², Geschlecht |
| `gg/gg_griff.js` | `pflockArt`: `T.pflock === 'linie'` |
| `gg/gg_ansicht.js` | Teiche halten die Figur auf, Wasser im Bild des Plans – über `GBKAT.wasser` statt beim Namen |
| `extra/garten-bilder` | vier Bilder `bau-…jpg` |

**Kein neues Shader-Programm** (im Browser-Test gezählt). Der Gartenteich von V21b ist unverändert (dieselben Teile, im Test verglichen).

## Geänderte Tests (bestehende)

- `viz3/test/unit/gbau.test.mjs`: die Prüfung „jede Fläche hat eine fein geteilte Ebene“ nahm den Teich beim Namen aus – jetzt
  alle Gewässer (`GBKAT.wasser`).
- `viz3/test/garten_umbau.py` (eigener Commit, 6cabe5acb): Knöpfe werden über das DOM gedrückt, wenn GitHubs Rechner ohne
  Grafikkarte den Seitenaufbau anhält (zweimal lief dort der Klick nach einem zurückgehaltenen Seitenbild in die 30 s). Die
  Prüfungen sind dieselben.

## Noch offen

- **Das Gelände des Gartens ist im Modell eben** (nur der Graben des Bachs schneidet ein): Stufen eines Bachlaufs und die gemeinsame
  Höhe eines Teichs zeigen sich erst am Grabenrand – dort ist beides getestet.
- Der Plan hält Orte im 10-cm-Raster: die Enden zweier abgesteckter Stücke können bis 14 cm auseinander liegen (die Endscheiben
  überdecken das; bei Zäunen dasselbe).
- An Knicken über etwa 50° liegen einzelne Ufersteine des einen Stücks im Wasser des nächsten.
- Ein Bachlauf, der in einen Teich mündet, kennt dessen Höhe nicht (er liegt auf seiner eigenen).
- Quelle (Quellstein), Wasserfall-Stufe als eigenes Bauteil, Steg und Trittsteine; die Pumpe als Stück in der Liste.
- Die alte Draufsicht der Ideen (`gb_ideen.js`) kennt nur den Gartenteich.

## Tests

- `viz3/test/unit/garten_wasser.test.mjs` (6): Katalog; runder und langer Teich innerhalb ihres Platzes; abgesteckte Stücke von Ende
  zu Ende, Kette ohne Lücke, Steine fern der Enden; Bachlauf (Material, Richtung, kleine Steine, schmaler Streifen); Listen; Regeln.
- `viz3/test/garten_wasser.py` (15, im Browser): Regal mit fünf Gewässern und Bildern; Abstecken als Linie oder Fläche; runder und
  langer Teich still und waagerecht; Bachlauf in drei Linien (Stücke bis 4 m, Wasser läuft vom ersten Pflock zum nächsten); Stücke
  treffen sich; Rasen frei über die Enden; Tipps; dieselben Linien als Teich; den Grabenrand hinunter: Bachlauf in Stufen, Teich auf
  einer Höhe, Hinweis „ebener Platz“, nach dem Entfernen des höchsten Stücks liegt der Rest tiefer; kein neues Programm.
- `viz3/extra/garten-wasser/tests.txt`: 22 Tests der Feature-Runde.
