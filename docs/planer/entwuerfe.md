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
- **Ein Hof, der zu groß ist** (1.1.2027): Seit die Seite Höfe im Luftbild findet, gab es Grundstücke, auf denen jede Vorlage grau blieb. Liegt hinter dem Haus mehr als ein Drittel des Gartens unter Pflaster (`hofVon` in `entwurf_lage.js`: über 35 Prozent und 25 m², keine Garage und kein Carport dahinter), ist die vorgeschlagene Antwort auf „Was wird aus dem, was schon da ist?“ jetzt „Der Hof darf kleiner werden“. Vor der Tür bleibt eine Terrasse davon, neben und vor dem Haus bleibt alles. Der Plan sagt unter „Kommt weg“, wie viele Quadratmeter es sind und dass Aufnehmen und Abfahren nicht in den Kosten stehen. In 3D verschwinden die Steine dort wirklich (`schoenheit.md`, „Wege, Höfe und Terrassen von heute“). Auf Grundstücken ohne so einen Hof ändert sich kein Plan. Test: `planer_hof_kleiner.test.mjs`.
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

Jede Vorlage auf steile und große Grundstücke gelegt und beurteilt wie von einem Landschaftsarchitekten (Skill `gartenentwurf`). Was nicht überzeugt, wird hier auch besser gemacht und in kleinen Ständen an den Hauptthread gegeben: Vorschlag 1 bis 3 sind seit dem 1.1.2027, 3:10 Uhr, live. Vorschlag 4 (kein oranger Hinweis, keine zu hohe Stufe) und 5 (große Grundstücke, großer Teich) liegen beim Hauptthread.

**So wird geprüft**

- `node --no-warnings tools/planer/gutachten_zahlen.mjs [Grundstück …] [--baeume]`: ohne Browser, 15 s je kleines Grundstück. Je Garten: Ist das Hauptstück da (die erste Ecke der Vorlage, `K.ecken[0]`)? Sieht man es von der Terrasse? Wie viel Boden wird für Rasen eingeebnet, wie viel Wasser gibt es, wird unter alten Bäumen gegraben (`--baeume` stellt drei erfundene in den Garten)? Je Grundstück: wie ähnlich sich die Gärten sind (Anteil des belegten Bodens, der in zwei Gärten dasselbe trägt).
- `AUS=<Ordner> bash tools/browser_lock.sh python3 tools/planer/gutachten.py <Grundstück>[:Vorlage,…] …`: sechs Bilder je Garten im echten 3D-Garten (schräg von oben, Grundriss, aus der Terrassentür, zurück zum Haus, am Hauptstück, an der höchsten Mauer oder längsten Treppe), 30 bis 40 s je Garten (ohne Grafikkarte vorher `source tools/ci/lavapipe.sh`: Ein Grundstück ist dann nach einer halben Minute da statt nach fünf), dazu Punkte, Preis, Erde, Mauern, Stufen. Grundstücke: die gezeichneten der Abnahme und alle des Prüffelds (`node --no-warnings tools/planer/abnahme_orte.mjs` nennt die Namen).
- `node --no-warnings tools/planer/gutachten_hinweise.mjs [Ort …] [--ideen a,b] [--zugleich 4] [--liste]`: ohne Browser. Wie viele fertige Gärten kommen mit einem orangen Hinweis an? Gezählt wird, was die Berater des Programms gegen den Plan sagen (`gbau/gb_hinweis_rein.js`), nicht, was nur gut zu wissen ist. Ein Ort aus der Abnahme dauert zwischen fünf Sekunden und drei Minuten, alle 51 zusammen rund zwanzig Minuten.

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

**Nach Vorschlag 1 und 2** (gleiche Messung)

| Grundstück | Hauptstück da | Gärten gleich zu | Rasen eingeebnet | Anteil der Erdarbeit unter alten Bäumen | Preis je m² |
|---|---|---|---|---|---|
| eben1800 | 16 von 17, von der Terrasse zu sehen 7 statt 5 | 21 % | – | – | |
| hang600-quer15 | 11 von 16 | 43 % | – | 22 % | |
| hang3000-quer20 | 14 von 16 | 18 % | 20 m² | 13 % | |
| hang800-ab25 | 15 von 16 (vorher 6) | 22 % | 7 m² | 31 % | 48,80 € (vorher 72,30 €) |
| hang900-auf30 | 15 von 16 (vorher 1) | 33 % | 6 m² | 4 % | 43,10 € (vorher 64,70 €) |
| hang800-ab45 | 13 von 16 (vorher 0) | 28 % | 0 m² | 38 % | 75,70 € (vorher 105,30 €) |

Auf dem erfundenen Grundstück „steil“ kostet eine Vorlage im Mittel 31.950 € statt 43.130 €. hang600-quer15 hat nur 370 m² Garten; Modern, Regengarten und Selbstversorger stellen ihr Hauptstück erst ab 380 bis 420 m² auf, das ist richtig so.

**Nach Vorschlag 4**, auf allen 51 Grundstücken der Abnahme (859 Gärten): Vorher kamen 196 Gärten mit einem orangen Hinweis an (306 Hinweise), danach 19, mit dem ersten Nachtrag (Werkstätten, Schäferwagen) 3. Als die kleinen Gärten und der große Teich dazukamen, waren es wieder 18: elfmal eine Spielwiese neben dem Teich, sonst zu kleine Abstände. Mit dem zweiten Nachtrag bleibt einer, und der stimmt: im Naturgarten von tal7600 stehen zwei lose Dinge 9,6 m vom Bach.

| Hinweis | vorher | nachher | was sich geändert hat |
|---|---|---|---|
| Hütte, Ofen, Hecke oder Mauer zu nah an der Grenze | 101 | 0 | Werkhof, Sauna, Baumhaus und Feuer suchen zuerst einen Platz drei Meter innen, runde Beete und Mauern bleiben innerhalb jeder Ecke. Die offene Werkstatt steht an der Seite oder am Ende ihres Hofs, die mehr als drei Meter von der Grenze weg ist (`entwurf_ausbau.js` `werkhof`) |
| im Zehn-Meter-Streifen am Bach | 70 | 0 | Bauten, Plätze und Laternen gehen dorthin, wo es einen anderen Platz gibt |
| kleine Kinder und offenes Wasser in einem Garten | 49 | 0 | Von Spielplatz und Teich bekommt ein Garten, was zu seiner Idee passt; beides nur, wenn es jemand so will |
| Sonnenstauden unter einer Krone | 25 | 0 | Bäume halten Abstand, sonst wachsen dort Gräser oder Schattenstauden |
| Hochbeete in Ost-West-Richtung | 13 | 0 | gedreht, am Weg vor dem Haus als Kamm aus zwei bis drei Beeten |
| ein Ding im anderen oder im Weg | 15 | 0 | Werkstatt und Kompost, Strauch in der Hängematte, Baum im Weg, Weg durch den Teich |
| Ofen neben einem Gebäude oder unter einer Krone | 9 | 0 | Wo ein Holzofen zu nah an einem Haus stünde oder in diesem Land eine Genehmigung bräuchte, heizt die vorgeschlagene Sauna mit Strom (`gbau/gb_sauna.js`, `entwurf_dinge.js` `elektrisch`, `entw_motor.js` `ofen`) |
| Baurecht: Schäferwagen, Sauna | 11 | 0 | Mit Elektro-Ofen zählt eine Sauna wie ein Schuppen: Sie ist kein Aufenthaltsraum ([VG Bayreuth, 14.8.2024, B 2 K 22.692](https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2024-N-39703)), und der Hinweis am Ofen schickt trotzdem zum Bauamt. Der Satz zum Schäferwagen ist kein Einwand gegen den Plan, er steht im Planer grau unter „gut zu wissen“ (`viz3/planer/naht_klima.py` nimmt `wagen-recht` in `RAT` auf). Im Ratscher-Planer bleibt alles, wie es war |
| übrige (Quellstein ohne Bachlauf, Veranda nach Norden, Krone über dem Schuppen, Kino gegen die Abendsonne) | 13 | 0 | |

**Nach Vorschlag 5**, auf allen 51 Grundstücken der Abnahme (859 Gärten, 366 davon ab 1.300 m²). Falkos eigenes Grundstück bekommt genau die Gärten wie vorher: Alles Neue fragt, ob das Grundstück aus dem Planer kommt (`L.site.formen || L.site.ring`).

| | vorher | nachher |
|---|---|---|
| Hauptstück liegt vor der Terrasse, nicht neben oder hinter dem Haus | 484 | 580 |
| … und ist von dort zu sehen | 580 | 617 |
| keine offene Mitte | 66 | 25 (kleine Höfe, die wie eine Wohnung gezeichnet sind) |
| unter 80 Punkten | 25 | 6 |
| ab 1.300 m²: Hauptstück vor der Terrasse | 249 von 366 | 323 von 366 |
| ab 1.300 m²: Hecke am Rand, im Mittel | 83 m | 184 m, freiwachsend, mit Lücken für den Blick |
| ab 1.300 m²: Bäume, im Mittel | 40 | 43 |
| ab 1.300 m²: Pflege in der Saison | 6,4 Stunden in der Woche | 7,2 Stunden |
| Teich im Wassergarten und im Japanischen Garten | bis 1.300 m²: 8 bis 20 m² am Rand; darüber groß, aber weit draußen in der Wiese | 30 bis 90 m² vor der Terrasse, auf ebenem Grund ab etwa 380 m² Garten |

Was sich geändert hat:

- **Was das Thema ausmacht, sieht man von der Terrasse** (`entwurf_plan.js` `gesehen`): Das Hauptstück sucht zuerst einen Platz vor ihr, mit freiem Blick und höchstens 25 m weit weg. Weiter draußen ist eine Tafel nur noch ein Punkt in der Wiese. Findet es keinen, gilt die alte Suche.
- **Ein Garten, der vom Wasser handelt, hat einen Teich und keine Pfütze** (`entwurf_plan.js` `weiher`): Er kommt vor der Wiese an die Reihe, liegt vor der Terrasse, und sein Deck steht an dem Ufer, von dem man abends auf das Wasser sieht. Zehn Meter zum Bach, zwei zur Grenze, keine Krone darüber. In der Note zählt er zur offenen Mitte, denn über Wasser sieht man hinweg wie über Rasen. Eine Spielwiese gibt es neben ihm nicht: Wer kleine Kinder angibt, bekommt keinen Teich.
- **Ein großer Garten ist auch ein Raum** (`entwurf_pflanzung.js` `rahmenhecke`): An den fernen Grenzen wächst eine Hecke in Stücken von höchstens 26 m, dazwischen Fenster von fünf Metern. Wer das Feld sehen will, bekommt nur geschlossene Ecken. Vor jeder Ecke stehen ein oder zwei Bäume.
- **Wäldchen und Obst** (`entwurf_ausbau.js`): Im Wäldchen stehen die Bäume gut vier Meter auseinander mit Laub darunter, Obstbäume in Reihen. Eine Weide gibt es nur, wo jemand Tiere will oder die Vorlage davon lebt.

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

**Der Bach am Hang** (Wassergarten und Japanischer Garten, `entwurf_plan.js` `bach`, das Ding dazu `gbau/gb_hangbach.js`, „Bachlauf am Hang“):

- Gesucht wird vom Teich aus bergauf: 24 Richtungen, eine Biegung, höchstens 14 m. Er muss auf 3,6 m frei fallen, mindestens 55 cm und 7 %, nie über eine Mauer. Gewertet werden Länge, Fallhöhe, was man von der Terrasse davon sieht und wie nah er ihr kommt. Abzug gibt es, wo er den Weg von der Terrasse zu einem Platz kreuzt und wo er mitten durch die offene Mitte liefe.
- Er kommt vor den Wegen an die Reihe: Das Wasser kann nur dort laufen, wo der Hang will, ein Weg kann ausweichen. Neben ihm bleibt ein halber Meter Gras, damit ihn kein Beet verdeckt.
- Gegraben wird für ihn nichts, er liegt auf dem Hang, wie er ist (`WEICH` in `grund/entwuerfe/entw_hang.js`). Jedes Becken steht waagerecht, die Stufen macht das Gelände.
- Die Pumpe steht im Teich. Im Fenster des Dings stehen Förderhöhe, Pumpe, Kosten und Strom im Jahr, beides als Schätzung: 10 m kosten rund 1.700 € und 90 € Strom (April bis Oktober, zehn Stunden am Tag, 37 ct/kWh nach [BDEW, Oktober 2026](https://www.bdew.de/media/documents/BDEW_Strompreisanalyse_102026_1.pdf)).
- Keinen Bach gibt es, wo kleine Kinder spielen, auf ebenem Grund und in Falkos eigenem Garten.

**Grüner Boden unter den Sträuchern** (1.1.2027, Modern und Mediterran)

| | vorher | jetzt |
|---|---|---|
| steil / Modern | 169 m² Mulch | 102 m² Bodendecker, 66 m² hohes Gras |
| steil / Mediterran | 134 m² Mulch | 91 m² Bodendecker, 43 m² hohes Gras |
| hang / Modern | 83 m² Mulch | 7 m² Bodendecker, 76 m² hohes Gras |
| hang / Mediterran | 132 m² Mulch | 58 m² Kiesbeet, 7 m² Bodendecker, 67 m² hohes Gras |
| siedlung / Modern | 105 m² Mulch | 16 m² Bodendecker, 88 m² hohes Gras |
| siedlung / Mediterran | 113 m² Mulch | 46 m² Kiesbeet, 66 m² hohes Gras |

- Drei neue Bepflanzungen im Katalog (`gbau/gb_pflanzung.js`), auch zum Selbst-Setzen: „Bodendecker Schatten“, „Bodendecker Sonne“, „Kiesbeet“. Gruppen von gut 2 m², damit es ruhig aussieht.
- Bepflanzt wird, was man sieht: 4 m um Terrasse und Plätze, 1,7 m neben Wegen. Stücke unter 3 m² gehen in das größere daneben auf. Splitt liegt nur, wo der Boden flacher ist als 1 : 5.
- Jedes Beet endet jetzt an einer Stützmauer und geht dahinter weiter (`ENTWHANG.anMauern`). Vorher hing seine Erde wie ein Tuch über die Mauer, und auf dem Beton waren braune Flecken.
- Die Arbeitsstunden zählen mit (40 % eines Staudenbeets, Kiesbeet 50 %, geschätzt), die Kosten kommen aus der Stückliste.

**Ein Teich, der schon da ist** (H17, `entwurf_teich.js`, Regeln in `.claude/skills/gartenentwurf/referenz/teile.md`)

- `ENTTEICH.finde` nimmt den größten Teich aus `site.reserve`, der mindestens 3 m² hat und zu 60 % im Garten liegt. Der Teich des Nachbarn und eine Pfütze zählen nicht. Ist er zu klein und kommt ein neuer, sagt der Gartentext, warum.
- Das Hauptstück der Vorlage (Feuerplatz, lange Tafel, Hängematte) geht ans Wasser, wenn es dort gut steht und Rasen und Hütte ihren Platz behalten. Sonst ein Deck oder eine Bank für zwei.
- Durch eine Blumenwiese vor der Terrasse führt ein gemähter Streifen ans Wasser (`gasse` in `entwurf_plan.js`). Auf den Bildern in Augenhöhe war der Teich sonst nicht zu sehen.
- Auf großen Grundstücken wird der Teich die Mitte seines Teils (`teich` in `entwurf_bereiche.js`), am Hang endet der Bach in ihm.
- „Mit kleinen Kindern“: kein Platz über dem Wasser, rundum Pflanzen und ein Zaun von einem Meter mit Tor (`f.zaun`).
- Ein Pool (`art: 'becken'`) ist auch Wasser genug: Deck mit zwei Liegen im rechten Winkel zum Rand, Rasen rundum, mit kleinen Kindern Platten und Zaun.
- Regeln: `test/unit/planer_teich_da.test.mjs` (zehn, auf erfundenen Grundstücken mit einem hineingelegten Teich).

**Der Belag reicht bis an die Mauer** (H18, `ebenen` in `entw_hang.js`, Regeln: `test/unit/planer_hang_belag.test.mjs`): Wo Mauern eine Terrasse halten, endet die Ebene 4 cm hinter den Platten, am Haus und an einer Böschung bleibt es beim Fuß breit Boden. Auf drei Hängen (48 Gärten) sind es 16 % weniger Mauerfläche und 22 % weniger Geländer, ein Geländer brauchen noch 38 statt 46 Gärten. Die Punkte bleiben gleich.

**Stand 1.1.2027:** H1, H2, H6, H11, H12, H14, H17 und H18 sind erledigt (Vorschlag 1 und 2, Nachträge, der Bach am Hang, der grüne Boden, der Teich von heute, der Belag an der Mauer). H3 zum größten Teil: Gegraben wird unter alten Kronen nur noch, wo sonst gar kein Platz wäre. H5 zur Hälfte: Mauern passen zur Vorlage, Geländer stehen nur, wo die Bauordnung sie verlangt, bei 45 % bleiben es trotzdem viele. Vorschlag 5 erledigt H4, H8 und H9. Offen sind H7, H10, H13 und H15.

**Urteil je Vorlage** (Bilder von schräg oben, aus der Terrassentür und am Hauptstück; Hang: „steil“, hang800-ab25, hang3000-quer20; große Fläche: land3000, hang3000-quer20)

| Vorlage | Am Hang | Auf großer Fläche | Was noch besser werden muss |
|---|---|---|---|
| Waldgarten | **Sehr gut.** Apfelinsel mit Bank, ruhige Wiese, kaum Erdarbeit, am billigsten (21.800 €) | Auf Augenhöhe sehr gut, das Wäldchen ist jetzt eines | – |
| Naturgarten | **Sehr gut.** Bienenplatz an der Treppe, der Hang bleibt Wiese | Bienenplatz in der Wiese sehr gut | – |
| Familiengarten | **Sehr gut.** Rasenstufe zum Spielen, Feuerplatz in den Hang gegraben | Überzeugt: Küchengarten in der Achse, Feuerplatz am Ende des Wegs. Auf 20 % Gefälle teuer (103.560 €, 161 m³ Erde) | Auf geneigter Fläche eine Rasenstufe statt zwei |
| Abendgarten | Gut. Feuerplatz an der Mauer, sie wärmt am Abend | Auf Augenhöhe sehr gut | – |
| Selbstversorger | Gut. Beete und Beeren quer zum Hang | **Sehr gut**, die Beete liegen in einer langen Achse. Am Hang geht der Blick auf ein Geländer | Gemüse auf langen schmalen Stufen, die man ohne Geländer bauen darf (H10) |
| Bauerngarten | Gut. Kräuterspirale und Beete begleiten die Treppe | **Sehr gut**, auch auf 20 % Gefälle (78.900 €). Die Weide mit dem schwarzen Unterstand liegt dort im Blick | Unterstand aus hellem Holz oder mit dem Rücken zum Rand |
| Rosengarten | Gut. Rosenbogen und Rosenband | **Sehr gut**, seit Bogen und Beete in der Achse der Terrasse liegen | – |
| Wassergarten | Jetzt **gut**: Ein Bach fällt von Becken zu Becken in den Teich am Deck | Auf ebenem Grund jetzt **sehr gut**: 66 bis 88 m² Wasser vor der Terrasse, Deck am Abendufer, 98 bis 99 Punkte (30.790 € auf 3.000 m²) | |
| Tafelgarten | **Sehr gut.** Lange Tafel, Pflanzbänder quer zum Hang | Auf Augenhöhe sehr gut, auch auf 20 % Gefälle (58.190 €, 42 m Mauer) | – |
| Hängemattengarten | Gut | Gut. Die Hängematte ist auf sehr großen Flächen oft weit weg | – |
| Modern | Jetzt **sehr gut**: Beton, eine Rasenstufe, Lavendel und Katzenminze an der Böschung statt brauner Erde | **Am klarsten von allen:** gerade Achsen bis an die Grenze | – |
| Landhausgarten | Gut. Rosenbogen, Hochbeete | **Sehr überzeugend:** Bogen mit Zaun und Stauden, Küchengarten von Hecken gefasst. Auf 20 % Gefälle 92.700 € | Erdarbeit auf geneigter Fläche |
| Mediterran | **Sehr gut.** Trockenmauer, Boule, drei Reihen quer zum Hang | In Ordnung, aber eher eine Blumenwiese als der Süden | Reihen aus Lavendel und kleinen Bäumen vor der Terrasse |
| Japanisch | Gut. Grüne Welle, Wolkenhecke, Teich an der Terrasse | Auf ebenem Grund jetzt **gut**: Der Teich liegt vor der Terrasse, am Ufer Schwertlilien und Seerosen, ein Kiesweg schwingt daran vorbei. Auf 20 % Gefälle schwach | Eine eigene Ecke: Felsen, Ahorn, Kies, Laterne (H13) |
| Skandinavisch | Gut. Rote Sauna, weiter Blick | Sauna und Feuerplatz auf Augenhöhe sehr gut, auch auf 20 % Gefälle | Erledigt: Wo fünf Meter zum Haus fehlen, heizt die Sauna mit Strom (H14) |
| Regengarten | Gut. Insel mit Insektenhotel | Bank, Wasserschale, Insektenhotel sehr gut | Am Hang Mulden entlang der Höhenlinien (H15) |
| Kiesgarten | Wird am Hang nicht angeboten | Überzeugt, seit sein Kiesplatz vor der Terrasse liegt (97 statt 86 Punkte) | – |
| Gartenzimmer, Kleiner Hof | Nur für kleine Gärten, siehe Paket 4 | | |

**Was große Grundstücke gemeinsam haben** (von oben und auf Augenhöhe in fast jedem Bild): Die äußere Hälfte geht ohne Rand in das Feld des Nachbarn über, Bäume stehen einzeln statt in Gruppen oder Reihen, und was man zuerst sehen soll, steht oft neben dem Haus.

| | Befund | Stelle | Vorschlag |
|---|---|---|---|
| H8 | Kein Rahmen an den fernen Grenzen. Das Wäldchen hat 4 bis 5 Bäume auf 300 m², die Obstwiese 3 bis 6 auf 350 bis 620 m² | `entwurf_ausbau.js` `NACH` | Freiwachsende Hecke in Stücken mit Lücken für den weiten Blick, Wäldchen mit gut vier Metern Abstand und Laub darunter, Obstbäume in Reihen entlang der Höhenlinien |
| H9 | Eine „Weide“ von rund 1.000 m² mit einer Hütte mittendrin, obwohl niemand Tiere halten will | `entwurf_bereiche.js` THEMA, `entwurf_ausbau.js` `weide` | Nur auf Wunsch oder wo die Vorlage davon lebt, die Hütte mit dem Rücken zum Rand |
| H10 | Gemüse am Hang braucht ein Geländer vor dem Blick | `entwurf_hang.js` | Stufen unter einem Meter Höhe, 2,4 bis 3 m tief, davor ein Pflanzband |
| H11 | Der Wassergarten am Hang hat Wasser nur an einer Stelle | `entwurf_plan.js` `bach`, `gbau/gb_hangbach.js` | erledigt: Ein Bach kommt oben zwischen Steinen heraus und läuft in Bögen in den Teich, in 16 von 24 geprüften Hanggärten |
| H12 | Unter den Sträuchern lag in Modern und Mediterran Rindenmulch, 44 bis 169 m² je Garten, von oben braune Platten | `entwurf_pflanzung.js` `D.grund`, `gbau/gb_pflanzung.js` | erledigt: Neben Terrasse, Plätzen und Wegen wachsen Bodendecker, in Mediterran auf ebenem Boden ein Kiesbeet, weiter weg hohes Gras |
| H13 | Keine fertige Ecke ist japanisch | `entwurf_ecken.js`, Szenen | Trittsteine durch Moos, drei Felsen, Ahorn, Laterne |
| H14 | Eine Sauna mit Holzofen braucht 5 m zu jedem Gebäude, auf kleinen Eckgrundstücken sind sie nicht da | `gbau` Typ `sauna` | erledigt: Elektro-Ofen zur Wahl (`gbau/gb_sauna.js`), die Vorschläge nehmen ihn, wo die fünf Meter fehlen |
| H15 | Der Regengarten versickert am Hang wie in der Ebene in einer runden Mulde | `entwurf_plan.js` `mulde` | Flache Mulden quer zum Hang, jede läuft in die nächste über |
| H16 | „Räder machen den Schäferwagen nicht genehmigungsfrei“ zählte als Einwand gegen den Plan, ist aber nur gut zu wissen | `viz3/planer/naht_klima.py` | erledigt, nur im Planer |
| H17 | Wo schon ein Teich liegt, gräbt der Wassergarten vier Meter daneben einen zweiten, die anderen Vorlagen übersehen ihn | `entwurf_teich.js`, `entwurf_plan.js` `amTeich` | erledigt: In allen 17 Vorlagen sitzt jemand am Teich, sein Ufer ist zur Hälfte bepflanzt und zum Haus hin offen, niemand gräbt einen zweiten |
| H18 | Zwischen Terrasse und Stützmauer bleibt ein halber Meter Rasen, den kein Mäher erreicht | `grund/entwuerfe/entw_hang.js` `ebenen` | Erledigt: Der Belag reicht bis an die Mauer |
