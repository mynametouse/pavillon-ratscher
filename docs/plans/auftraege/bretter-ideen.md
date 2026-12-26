# Neue Ideen für schnellere Bretter: in den Zwilling einbauen (V47)

> **Erledigt.** Stand 26.12.2026, 09:30: Der Straßen-Chat hat diesen Auftrag selbst gebaut, er kommt mit V47. Bitte nicht mehr anfangen. Was daraus wurde: `docs/features/natur-fertigung.md`, Abschnitt „V47: Neue Ideen“.

Auftrag des Straßen-Chats vom 26.12.2026 für **einen zweiten Chat** in einem anderen Konto von Falko. Du arbeitest allein auf dem Zweig `feat/bretter-ideen`; der Straßen-Chat macht
gleichzeitig die drei Filme und führt danach alles zusammen, prüft und veröffentlicht. Du schreibst nie auf `src`, `kern/*`, `live` oder `gh-pages`, startest und stoppst keine Läufe von
Hand, kein `--force`.

**Falko, 26.12., 0:30:** „Denk einmal mit mir tiefer darüber nach, wie wir noch effizienter Bretter produzieren können. Mache Vorschläge.“ Er hat sieben Vorschläge bekommen und am
26.12. um 3:48 angeklickt: „Neue Ideen für schnellere Bretter – die sieben Vorschläge von heute Nacht. Ich baue sie dafür zuerst in den Zwilling ein.“ Danach zeigt sie der Film.

## Zuerst lesen (und nicht mehr)

1. `CLAUDE.md`, `docs/WORKFLOW.md` (bauen, testen, Rezepte), `git show origin/src:docs/PARALLEL.md` (Kopf und Absprachen).
2. `docs/features/natur-fertigung.md` (der Zwilling der Werkstatt), `docs/plans/auftraege/zusehen.md` (die Bühne für neue Szenen und ihre Werkbank ohne Browser).
3. Kopfkommentare von `viz3/src/fert/fert_wege.js` (Schritte, Wege, TIPPS, STUFEN), `fert_ablauf.js` (Rechnung), `gg/gg_fertigung_station.js`.

Start: `git fetch origin && git switch -c feat/bretter-ideen origin/kern/stil-umbau` (das ist V46, was online ist).

## Was entsteht

Heute stecken in einem mittleren Brett (40 × 25 × 3 cm mit Saftrille und Schweizer Kante) rund 88 Minuten, mit den schon eingebauten Tipps („Schneller“) rund 46. Die neuen Ideen brauchen
**keine neue Maschine** und kommen auf rund 38. Alle Zeiten sind gerechnet, nicht gemessen: im Programm als „Versuch“ kennzeichnen (`neu: 'Versuch'`).

| Idee | Weg in `fert_wege.js` | Rechnung |
|---|---|---|
| Ein scharfes Band für jeden Block, dafür nur 1,5 mm Zugabe | kein neuer Schritt: `wege: { zugabe: 1.5 }`. In `fert_ablauf.js`: bei `zugabe ≤ 1,5` reicht ein Sägeband höchstens für **einen** Block (Verbrauch entsprechend teurer, etwa +1,9 € je Brett), die Zeit des Trommelschleifers sinkt mit der Zugabe wie bisher | Anschaffung 60–120 € (Bänder auf Vorrat) |
| Den Block hobeln, **rundum schleifen und die Ecken runden**, solange er ein Stück ist | Schritt `format`, neuer Weg **`fein`**, Name „Den Block hobeln, rundum schleifen, die Ecken runden“, `da`, `auch: ['hobel']`, m 0,4, fix 0,4, block etwa 29 min, `seiten: true` | im Schritt „Schleifen“ und „Feinschliff“ fällt der Anteil der Kanten weg, zusammen etwa −3 min je Brett gegen `hobel`; Anschaffung 0–160 € |
| **V-Nut rundum**, genau dort, wo die Säge schneidet: jedes Brett kommt mit gebrochener Kante heraus | Schritt `kante`, neuer Weg **`vnut`**, Name „V-Nut um den Block, ehe die Säge kommt“, `da`, m 0,2, fix 0,2, block 15 min, kw 0,7, vb 0,2 | etwa −3 min je Brett; Anschaffung 25–60 € (V-Fräser und eine Führung); Fehlerquelle (`f`): die Säge muss auf einen halben Millimeter genau durch die Mitte der Nut laufen, also Sägeblattbreite und Vorschub vorher an einem Reststück prüfen |
| **Sechs Bretter als Feld** im Feinschliff | Schritt `fein`, neuer Weg **`feld`**, Name „Sechs Bretter als Feld, 150 und 240“, `da`, `auch: ['kurz']`, m 10, fix 1,2, a 8,6, scheiben 0,44 | etwa −2 min je Brett; Anschaffung 10–30 € (Rahmen aus Leisten, Antirutschmatte) |

Die übrigen drei der sieben Vorschläge gibt es schon als Wege (alle Bretter hintereinander durch die Trommel, Leim mit der Rolle, Abschluss bei 240): nicht doppelt bauen, nur prüfen, dass sie
in der neuen Stufe mitgenommen sind.

### Daten und Rechnung

- `fert_wege.js`: eigene Liste **`IDEEN`** neben `TIPPS` (gleiche Form: `{ id, name, wege, eur, wie, ohne }`; ids `band`, `rundum`, `vnut`, `feld`), dazu eine Stufe
  `IDEE = { id: 'ideen', name: 'Neue Ideen', wege: „Schneller“ + alle IDEEN }`. **Nicht** in `STUFEN` einreihen (viele Stellen zählen auf Reihenfolge und Anzahl), sondern über eine neue
  Funktion `FABLAUF.stufeVon(id)` finden, die STUFEN und IDEE kennt. `stand(ids)` muss die neuen ids verstehen (was abgehakt ist, gehört zu „Heute“).
- `fert_ablauf.js`: `tipps()` liefert zusätzlich `ideen` (Minuten und Euro je Brett, einzeln und zusammen), das Feld `frei` zählt sie mit.
- Die Wege müssen sich mit allen anderen Wegen vertragen: `vnut` schließt `fase` von Hand aus, `fein` schließt das Besäumen auf der Kreissäge aus, mit Fräse (`mitCnc`) bleiben beide wählbar,
  sparen dort aber nichts, was die Fräse schon macht (nichts doppelt abziehen).
- `wie`-Texte: kurz, freundlich, geduzt im Plural („ihr“), so wie die vorhandenen. Jede Idee mit einem Satz, woran man merkt, dass es klappt, und einem, was schiefgehen kann.

### Oberfläche

- Stufenknopf „Neue Ideen“ zwischen „Schneller“ und „Mit Fräse“ und eine Spalte in der Größentabelle (`gg/gg_fertigung_kette.js`, etwa Zeilen 123, 152, 430–436, 572–576, 606).
- Karten im Anschaffungsplan (`fert_kauf.js`, `fert_treppe.js`, `gg_fertigung_treppe.js` – Bilder in der Tabelle `BILD` –, Anleitungen in `fert_anleitung.js`).
- Nichts überladen: höchstens diese eine Stufe und vier Karten, kein neues Fenster. Falkos Fenster ist 1280 × 631 groß; nichts darf dort über den Rand laufen. Handy nicht beachten.

### Man sieht es: „Vom Block zum Brett“

- Neue Szenen in `fert/fert_st_idee.js` + `gg/gg_fs_idee.js` (Vorbild `packen` und `gg_fs_tisch.js`): **`blockrund`** (hobeln, schleifen, Ecken, fertig), **`vnut`** (anreißen, Nut, rundum, fertig),
  **`feld`** (legen, schleifen, wenden, zweite Körnung). Block wie in `gg_fs_leim.js` (etwa 1549–1575), Werkzeuge `FMWERK.hobel()/fraese(B)/schleifer()/tisch()`.
- Einhängen: `fert_block.js` (Tabelle ZU bei etwa 166; Schritt „hobeln“ auch für `fein`; neuer Schritt `vnut` vor dem Heben des Blocks), `fert_hand.js` (`schritte`: keine Fase bei `vnut`, kein
  Besäumen bei `fein`), `gg_fertigung_block.js` (etwa 2020/2028), `fert_vorschlag.js:42`, `fert_halle.js` (Maße der Szenen, Orte: `blockrund` und `vnut` am Leimtisch, `feld` an der Werkbank),
  `fert_lauf.js` 47/51, `fert_plan.js` 79–89.
- Hochrealistisch und logisch: ein oder zwei Menschen, Hände am Gerät, nichts taucht plötzlich auf, alles allein aus `u`. Erst mit der Werkbank ansehen (2–4 s je Bild), dann erst im Browser.

## Regeln

- Keine Marken, Typen, Händler, Firmenfarben, keine privaten Angaben ins Repo (es ist öffentlich). Kommentare Englisch, Oberfläche Deutsch. „Garten gestalten“ steht nirgends auf dem Schirm.
- Prettier, `node tools/check/lint.mjs`, `UNIT=0 bash tools/check.sh`. Neue Module in `viz3/src/modules.txt` unter der Marke `# feat/bretter-ideen`.
- Tests erweitern: `viz3/test/unit/` (`natur_fertigung`, `fert_station`, `fert_halle`, `fert_block`, `fert_treppe`, `fert_kauf`) und im Browser `natur_fertigung` (es läuft in Teilen).
- Themenliste für den Feature-Lauf: `viz3/extra/bretter-ideen/tests.txt` – der Ordner **muss heißen wie der Zweig**, sonst laufen alle Themen. Inhalt: `natur_fertigung:einrichten`, `:vorschlag`,
  `:brett`, `:block_a`, `:block_b`, `:block_c`, `:hand`, `:zusehen_a`, `:zusehen_b`, `:zusehen_c`, `:durch`, je eine Zeile.
- Commit-Autor `Claude <noreply@anthropic.com>`. Sparsam mit Credits: keine Helfer, keine doppelte Arbeit, nur lesen, was du brauchst. Rückfragen an Falko nur, wenn es wirklich nicht anders geht.

## Fertig

Fertig heißt: Feature-Lauf des Zweigs grün, Zahlen stimmig (88 → 46 → rund 38 Minuten beim mittleren Brett; was die Rechnung wirklich ergibt, zählt), die drei Szenen auf der Werkbank angesehen.
Dann eine Datei `viz3/extra/bretter-ideen/FERTIG.md` auf demselben Zweig: was gebaut ist, Minuten und Euro je Stufe für das mittlere Brett, welche Aufrufe im Browser die vier Ideen im Film
„Vom Block zum Brett“ zeigen (Wege, Szene, Schrittnummer), was offen blieb. Der Straßen-Chat schaut stündlich nach dieser Datei. Zwischenstände ruhig oft pushen. Ziel: bis 26.12., 13 Uhr;
was bis dahin nicht fertig ist, weglassen und in `FERTIG.md` nennen, die Rechnung geht vor den Szenen.
