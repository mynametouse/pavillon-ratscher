# Fertige Gärten auf jedem Grundstück (Paket I, `viz3/src/grund/entwuerfe/`)

> **Seit V56 (28.12.2026)** steht im Regal eine Vorlagenbibliothek für beide Seiten: `viz3/src/entwurf/entwurf_vorlagen.js`, fünfzehn Gärten, jedes Thema einmal (`docs/features/entwurf.md`; Falko, 28.12. 15:52). Die 19 Gärten unten zeigt das Regal nicht mehr. Neue Themen kommen in jene Liste. Das Recht, die Höhen, die Stufen und das Urteil (`ENTWLAGE`, `ENTWHANG`, `ENTWSTUFEN`, `ENTWPRUEF`) benutzt der Motor weiter, über `entw_motor.js`.

Die 19 Gärten im Regal „Gärten“ (elf „Zum Wohlfühlen“, acht Stile) zeichnete derselbe Generator wie im Garten von Ratscher (`viz3/src/gbau/gb_ideen*.js`). Er kannte nur ein Grundstück. Auf einem Grundstück des Planers (`site.belag` ist da, `grund_ideen.js`) springen diese Module ein, eingehängt über `viz3/planer/naht_entwuerfe.py`; ohne `site.belag` bleibt alles, wie es war.

| Modul | was es tut |
|---|---|
| `entw_lage.js` `ENTWLAGE` | das Grundstück, wie ein Garten es braucht: Belag und Wege von heute, Höhen, welche Tür in den Garten führt, Grenzabstände des Bundeslands (`recht`), Abstand zum Bach (ein Teich ist keiner) |
| `entw_stuecke.js` `ENTWSTUECKE` | Terrasse an der Gartentür (sonst an einer anderen Wand), Hauptweg zum Sitzplatz am Ende, Weg vom Tor, Wege zu allen Türen, Platz am vorhandenen Teich, Bank in der Abendsonne, eigene Stücke für kleine Gärten |
| `entw_hang.js` `ENTWHANG` | am Hang: ebene Flächen unter Plätzen, Hütten, Bänken als Dinge `boden-eben` (Paket K), Böschung oder, wo sie keinen Platz hat, Trockenmauer. Sie stehen immer in `idee.eben` und kommen unter die Dinge des Gartens, sobald der Katalog den Typ kennt |
| `entw_pruef.js` `ENTWPRUEF` | Urteil über einen fertigen Garten: Berater, Haus, Grenze, Baum, Belag, Teich, Wege, Terrasse, Abendsonne, eben, leer |
| `entw_wahl.js` `ENTWWAHL` | zeichnet, urteilt, bessert Kleines aus, fragt sonst den nächsten Startwert (höchstens vier, 6 s); `idee.passt` sagt, was herauskam |
| `entw_worte.js` `ENTWWORTE` | Texte der Karten und der Anfang jedes Gartentextes: nur, was wirklich darin steht |
| `entw_muster.js` `ENTWMUSTER` | fünf erfundene Grundstücke (`ORTE`: reihe, steil, hof, teich, klein) und `zufall(saat)` |

## Ganze Gärten für dieses Grundstück (`viz3/src/entwurf/`)

Im Regal stehen die fünfzehn Vorlagen, für das Grundstück gezeichnet, was am besten passt zuerst: Haus, Türen, Sonne, Hang, Bäume und Wege von heute bestimmen, was wohin kommt, und jede Fläche hat eine Aufgabe. Der Motor kam vom Ratscher-Chat und gehört seit 28.12.2026 dem Planer. Wie er denkt, steht im Skill `gartenentwurf`, wie man ihn ruft und erweitert in `.claude/skills/gartenentwurf/referenz/motor.md`.

| Teil | was es tut |
|---|---|
| `grund/entwuerfe/entw_motor.js` `ENTWMOTOR` | gibt dem Motor, was nur der Planer weiß (`haken`: Grenzrecht des Landes, Klima, Urteil der Berater), macht aus einem Entwurf Dinge für den 3D-Garten (`idee`), rechnet Preis und Stunden (`karte`) und läuft im Arbeiter neben der Seite (`lauf`) |
| `grund/entwurf_ein.js` `ENTEIN` | die Karten der Gruppe „Vorlagen“, der Kopf des Regals, das Fenster „Vorschläge für dein Grundstück“ mit Fragen, Gründen und fertigen Ecken; Wünsche liegen beim Garten (`pav-entwurf-wunsch-v1`) |
| `viz3/planer/naht_entwurf.py` | die Nähte in `gb_ideen`, `gb_entwurf`, `gg_ideen` und im Arbeiter; dazu: Formen weiter als 80 m vom Haus gehen nicht mehr verloren |

- **Urteil:** Jeder Garten geht durch dieselben Berater wie ein selbst geplanter und durch `ENTWPRUEF`. Was sie finden, bessert der Motor vor dem Zeigen aus (`nachsehen`); was bleibt, sind erlaubte Hinweise.
- **Tests:** `planer_vorschlaege_urteil.test.mjs` (Regeln, jede aus einem Fehler entstanden), `planer_vorschlaege.test.mjs` (Karten, Preis, Arbeiter), `planer_schnitt.test.mjs`, `entwurf.test.mjs` (der Motor allein), im Browser `planer_vorschlaege` und `entwurf_fenster`.

## Die 19 Gärten des Generators

Bis V56 standen sie im Regal, jetzt zeichnet sie dort niemand mehr. Die Tests halten den Generator und seine Prüfer am Leben, solange „Bestand darf sich ändern“ ihn braucht.

**Tests**
- `test/unit/planer_entwuerfe.test.mjs`: fünf Grundstücke × 19 Gärten. `…_zufall`: 30 zufällige, je zwei Gärten (`SAATEN=1-30 GAERTEN=19` alle 570). `…_ecke`: Berater an der einspringenden Ecke, 500 Hütten. `…_lage`: was der Generator vom Grundstück erfährt.
- `python3 viz3/test/planer_entwuerfe_kopie.py <Ordner>` schreibt die Quellen mit allen Nähten, damit node sie laden kann.

**Offen**
- Eigene Ideen nach Wunsch („Ein Garten mit …“) gehen noch den alten Weg ohne Urteil und ohne eigene Terrasse.
- `ENTWHANG.mit` ist ein Ersatz für `FORMENREIN.aus` (Paket K); mit K zusammen verglichen: 19 von 19 am steilen Hang. Liegt K in `planer/haupt`, kann das Urteil `FORMENREIN` nehmen.

## Gutachten am Hang und auf großen Grundstücken (F17, Paket 5, seit 31.12.2026)

Jede Vorlage auf steile und große Grundstücke gelegt und beurteilt wie von einem Landschaftsarchitekten (Skill `gartenentwurf`). Dieses Paket ändert nichts in `entwurf/`: Es liefert die Liste, Paket 4 arbeitet sie ein.

**So wird geprüft**

- `node --no-warnings tools/planer/gutachten_zahlen.mjs [Grundstück …] [--baeume]`: ohne Browser, 15 s je kleines Grundstück. Je Garten: Ist das Hauptstück da (die erste Ecke der Vorlage, `K.ecken[0]`)? Sieht man es von der Terrasse? Wie viel Boden wird für Rasen eingeebnet, wie viel Wasser gibt es, wird unter alten Bäumen gegraben (`--baeume` stellt drei erfundene in den Garten)? Je Grundstück: wie ähnlich sich die Gärten sind (Anteil des belegten Bodens, der in zwei Gärten dasselbe trägt).
- `AUS=<Ordner> bash tools/browser_lock.sh python3 tools/planer/gutachten.py <Grundstück>[:Vorlage,…] …`: sechs Bilder je Garten im echten 3D-Garten (schräg von oben, Grundriss, aus der Terrassentür, zurück zum Haus, am Hauptstück, an der höchsten Mauer oder längsten Treppe), 30 bis 40 s je Garten, dazu Punkte, Preis, Erde, Mauern, Stufen. Grundstücke: die gezeichneten der Abnahme und alle des Prüffelds (`node --no-warnings tools/planer/abnahme_orte.mjs` nennt die Namen).

**Vorher, auf `src` vom 31.12.2026** (Ähnlichkeit und Hauptstück mit `--baeume`; „zu sehen“ ohne)

| Grundstück | Gefälle | Hauptstück da | von der Terrasse zu sehen | Gärten gleich zu | Rasen eingeebnet | gräbt unter alten Bäumen |
|---|---|---|---|---|---|---|
| eben1800 | eben | 16 von 17 | 5 von 17 | 21 % | – | – |
| land3000 | eben | 16 von 17 | 12 von 17 | 18 % | – | – |
| hang600-quer15 | 15 % quer | 11 von 16 | | 39 % | – | 16 von 16 |
| hang3000-quer20 | 20 % quer | 14 von 16 | | 22 % | 103 m² | 16 von 16 |
| hang800-ab25 | 25 % ab | 6 von 16 | | 31 % | 104 m² | 16 von 16 |
| hang900-auf30 | 30 % auf | 1 von 16 | | 41 % | 102 m² | 14 von 16 |
| hang5000-ab35 | 35 % ab | 1 von 16 | | 28 % | 80 m² | 12 von 16 |
| hang800-ab45 | 45 % ab | 0 von 16 | | 38 % | 49 m² | 15 von 16 |

**Was nicht überzeugt, das Wichtigste zuerst**

| | Befund | Stelle | Vorschlag |
|---|---|---|---|
| H1 | Am Hang fehlt das Stück, um das es geht: keine lange Tafel, keine Hängematte, kein Steg am Teich | `entwurf_plan.js` `ecke()`: `ENTHANG.engt(…, 1.9)` misst den ganzen Kreis. Bei 25 % passt nur ein Halbmesser bis 3,8 m, die Hängematte will 4,5, die Tafel 3,9 | Eben sein muss nur, wo man sitzt: eine Stufe quer zum Hang, so breit wie das Stück und so tief wie seine Möbel (2,4 bis 4 m). Was am Rand wächst, steht auf der Böschung. Pflanzinseln (`insel-…`) brauchen gar keinen ebenen Boden |
| H2 | Zwölf von fünfzehn Vorlagen werden derselbe Garten: zwei Rasenstufen übereinander, Böschung dazwischen, Sitzplatz im Eck. Landhaus und Rosengarten sind auf ab25 zu 100 % derselbe Plan | `entwurf_plan.js` `amHang`/`hangRasen` läuft vor dem Hauptstück; Zeile „the same for what the template is about“ stellt das Alte wieder her, sobald der Rasen unter 60 % fällt | Am Hang wählt das Hauptstück zuerst, auf der Stufe, die man von der Terrasse sieht. Rasenstufen nur, wo das Thema Rasen braucht (Familie zwei, Landhaus und Modern eine), sonst bleibt der Hang Wiese wie im Wald- und Naturgarten: ruhiger, halb so teuer (22.680 € statt 50.550 €), ein Drittel der Erde |
| H3 | Die Stufen schneiden unter alten Bäumen bis 0,9 m ab oder schütten auf. In 3D steht der alte Apfelbaum in der Mauer. Die App sagt selbst „Unter der Krone nicht graben“ | `entwurf_hang.js` `stufen()`, `entwurf_plan.js` `ecke()` und `setze()` | Boden unter Kronen (`L.krone`) gehört nicht zu dem, was eingeebnet werden darf |
| H4 | Auf ebenem Grund steht das Hauptstück neben dem Haus zur Straße, die Mitte des Gartens endet in leerer Wiese: Rosenbogen, Tafel, Teich mit Steg, Kerzentisch, Feuerplatz (eben1800 in 10 von 17) | `entwurf_plan.js` `ecke(haupt)` nach `mitte()` | Von der Terrasse zu sehen zählt mit: kein Haus dazwischen, nicht hinter der Terrasse. Sonst wählt es vor der Mitte |
| H5 | Zu viel Mauer: Der Familiengarten auf „steil“ hat 141 m Trockenmauer und wirkt wie eine Festung, auf auf30 stehen Mauern von 2,3 m | Terrassenmauer und Schnitt der Rasenstufe liegen übereinander; `hangRasen` `vor` | Mit H2 fällt das meiste weg. Zwischen zwei Mauern ein Pflanzstreifen, so tief wie die Mauer hoch ist; keine über 1 m, dann braucht es auch kein Geländer |
| H6 | Der Wassergarten hat weniger Wasser als andere Vorlagen: auf hang800 800 Liter, auf land3000 liegt sein Teich mit Steg neben dem Haus, der große Teich hinter dem Wäldchen | `entwurf_vorlagen.js` `wassergarten`, `entwurf_ausbau.js` | Bei ihm kommt der Teich zuerst, er ist der größte im Regal und liegt vor der Terrasse |
| H7 | Zwei parallele Wege den Hang hinunter (mediterran, bauerngarten), 29 Wege enden im Gras | `entwurf_plan.js` Wegenetz | Ein Weg in Kehren, der alle Plätze der Reihe nach erreicht |
