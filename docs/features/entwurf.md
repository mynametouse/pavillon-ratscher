# Ganze Gärten für jedes Grundstück (`viz3/src/entwurf/`)

Gebaut am 28.12.2026 im Straßen-Chat für den allgemeinen Gartenplaner (Falko, 28.12.2026, 0:41 und 0:51 Uhr). Seit V56 läuft der Motor auch in Falkos eigenem Garten: Beide Seiten laden dieselben Module (`viz3/src/modules.txt`: `gg/gg_ort.js`, `grund/entwurf_ein.js`) und dieselbe Liste von Vorlagen, es gibt keine Naht mehr dafür.

- **Wie man entwirft:** der Skill `.claude/skills/gartenentwurf/SKILL.md`. Claude Code lädt ihn in diesem Repo von selbst.
- **Aufruf, Optionen, Aufbau, was fehlt:** `.claude/skills/gartenentwurf/referenz/motor.md`.
- **Tests:** `node --test viz3/test/unit/entwurf.test.mjs` (rund 25 s), das große Zufallsfeld mit `ENTW_ZUFALL=300`; das Fenster im Browser `viz3/test/entwurf_fenster.py`.

- **Englisch:** jeder Satz geht ganz durch `ENTWORTE.T`, die Übersetzung aller gut 400 Texte liegt in `viz3/extra/entwurf/englisch.json` („Deutsch“: „English“, zum Einpflegen in die Tabellen des Planers). Der Test verlangt sie für jeden neuen Satz.

Warum neu und nicht am alten Generator (`gbau/gb_ideen.js`) weiter: Der setzt einzelne Dinge an gute Stellen und teilt das Grundstück nie auf. Gemessen am 28.12.2026 an sechs Beispiel-Grundstücken des Planers waren 38 bis 63 Prozent der freien Fläche gestaltet. Der neue teilt immer alles auf. Die Ecken (`gb_szenen*.js`), Beläge, Hecken, Beete und Hütten des Programms bleiben die alten.

## Eine Vorlagenbibliothek für alle (V56)

Falko, 28.12.2026, 15:52: „Ich will nur nicht, dass es 10 oder 20 verschiedene Arten von Vorlagen gibt … Ich hätte gerne eine Vorlagenbibliothek … und es sollten keine doppelt erstellt werden.“

`viz3/src/entwurf/entwurf_vorlagen.js` (ENTVORLAGEN) ist **die** Liste der ganzen Gärten, für Falkos Garten und für jedes andere Grundstück. Vorher gab es drei: elf „Zum Wohlfühlen“ (`gbau/gb_ideen_gaerten.js`), acht Stile (`gbau/gb_ideen_daten.js` GESTALT) und die Ideen des Motors. Jetzt steht jedes Thema genau einmal da. Die sieben Ideen in `entwurf_konzept.js` sind keine Auswahl mehr, sie sagen nur noch, wie die Linien laufen; eine Vorlage nennt die Linien, die ihr stehen, und das Grundstück entscheidet.

| Vorlage | Darin aufgegangen | Worum es geht |
|---|---|---|
| Waldgarten | Waldrandgarten, „Waldrand und Wiese“ | Lichtung, Inseln mit Äpfeln, Beeren, Nüssen und Pilzen |
| Naturgarten | Bienenwiese, Stil Naturgarten, „Naturnah“ | Teich, Blumenwiese, Bienenplatz, Wildhecke |
| Familiengarten | | Spielwiese, Schaukel, Feuer, Naschbeeren |
| Abendgarten | Sternengarten | Laternen, Feuer, weiße Blüten, Liegen unter den Sternen |
| Selbstversorger | Stil Selbstversorger, „Ernte zuerst“ | Gemüse, Obst, Gewächshaus, Kompost |
| Bauerngarten | Stil Bauerngarten, „Achse und Rahmen“ | gerader Weg, Gemüse, Stauden, Obstbäume |
| Rosengarten | Duftgarten | Tor aus Rosen, Lavendel, Kräuterspirale |
| Wassergarten (mit Bach am Grundstück: Bachgarten) | Bachgarten | Teich mit Steg, Plätze am Wasser |
| Tafelgarten | | lange Tafel, Grill, Lichter, Schnittblumen |
| Hängemattengarten | | Hängematte zwischen Bäumen, hohes Gras, wenig Arbeit |
| Modern | Stil Modern, „Klare Linien“, „Über Eck“ | Rasen, Gräser, gerade Kanten |
| Landhausgarten | Stil Landhaus, „Runde Räume“ | großer Rasen, Staudenbeete, Rosenbogen |
| Mediterran | Stil Mediterran | Kies, Lavendel, warme Mauer, Boule |
| Japanisch | Stil Japanisch | Wasser, Kies, Ahorn, Stille |
| Skandinavisch | Stil Skandinavisch | Holzdeck, Sauna, Birken, Feuer |
| Kiesgarten (V57) | | Kies statt Rasen, Inseln aus Gräsern und Blüten, kaum gießen; nicht am Hang |
| Regengarten (V57) | | Mulde für das Dachwasser, Kiesbett vom Fallrohr dorthin; nur wo die Seite Boden formt (`site.formen`) |
| Gartenzimmer (V57) | | halbe Hecken quer, Raum hinter Raum; nur unter 9,5 m Breite |
| Kleiner Hof (V57) | | Pflaster, ein Baum mit Rundbank, grüne Hauswand; nur bis rund 170 m² |

**Vorlagen für besondere Grundstücke (V57):** `passt(L)` sagt, ob es sie hier überhaupt gibt, `mal(L)` hebt oder senkt ihren Rang mit einem Satz dazu. Was eine solche Vorlage ausmacht, muss da sein, sonst gibt es keinen Entwurf (`entwurf.js`, `entwurf_plan.js`): der Baum im Hof, die Hecken quer, die Mulde.

| Feld | Was es tut | Wo |
|---|---|---|
| `mitte.art: 'platz'` | gepflasterte oder gekieste Mitte statt Rasen; Pflaster stößt an die Terrasse, Kies liegt, wie das Land liegt (`entw_hang.js`) | `entwurf_plan.js` |
| `inseln` | Beete im Kies, je ein Meter Weg ringsum; der Kies wird dafür nicht ausgeschnitten, sonst sieht man die Naht (`gb_weg3d.js` lässt die Pflanzen eines Beets stehen, das ganz in einem Platz liegt) | `entwurf_plan.js` `inseln()` |
| `hofbaum` | Baum im Pflaster: Kreis aus Splitt für den Regen, Rundbank, so weit vom Nachbarn, wie das Land verlangt | `entwurf_pflanzung.js` |
| `kulissen` | Hecken quer durch den Garten, 60 % der Breite, 1,60 m hoch; kein Heckenring außen herum | `entwurf_plan.js` `quer()` |
| `mulde` | 12 % der Dachfläche bei Sand, 17 % bei Lehm, 20 % bei Ton, 25 cm tief, 3 m von Haus und Nachbar (2 m, wenn es eng ist); `rinne()` legt das Kiesbett vom Fallrohr, unter Belag ein Rohr | `entwurf_plan.js` |
| `ranken` | Kletterpflanzen an den Hauswänden, nach Sonne und Nachbarrecht | `entwurf_pflanzung.js` |
| `hang` | so viele ebene Rasenstufen am steilen Hang; ohne das Feld bleibt er Wiese | `entwurf_plan.js` `hangRasen()` |
| `baender` | Pflanzbänder quer zum Hang, ab 14 % Gefälle: jedes auf einer Höhe, höchstens vier, an einem Ende bleibt Platz zum Durchgehen. Die Liste nennt die Bepflanzung der Reihe nach, `'wolke'` ist eine geschnittene grüne Welle | `entwurf_plan.js` `baender()` |
| `mauer` | woraus am Hang Mauern und Treppen sind: `'beton'`, `'gabionen'`, `'palisaden'`; ohne das Feld Naturstein, trocken gesetzt | `entw_motor.js` `idee()` |

Zwei Grundstücke zum Ausprobieren: `ENTWMUSTER.KLEIN` (`innenhof`, `handtuch`), auch für die Fotos (`tools/planer/bilder.py`). Tests: `natur_vorlagen_klein.test.mjs`. Seit V65 gibt es sie auch mit „Bestand darf sich ändern“.

**Eine Vorlage dazu:** ein Eintrag in `LISTE` (`formen`, `ecken`, `mitte`, `belag`, `pflanz`, `programm`, `licht`), ihre Texte in `englisch.json`, dann `natur_vorlagen:<id>` laufen lassen und ihre Fotos machen (unten). Kein Thema zweimal; was fast gleich wäre, wird ein Wort in `such`.

**So kommt eine Vorlage auf ein Grundstück:** `ENTVORLAGEN.fuer(L, antworten)` sortiert die Liste für diesen Ort. `ENTWURF.zeichne` sucht zuerst der wichtigsten Ecke ihren Platz, teilt dann das ganze Grundstück auf, pflanzt, und sieht mit den Beratern der Seite nach (`ENTWMOTOR.haken`). Ist der Garten für die wichtigste Ecke zu klein, kommt das, was sie gebracht hätte, in klein.

### In Falkos eigenem Garten

Regal „Gärten“, Gruppe „Vorlagen“. Bungalow, Waschhaus, Holzhaus, Garage und Werkstatt bleiben, ebenso jeder Baum, die Hecke, der Bach, die Wege, der Tisch, das kleine Gewächshaus und der Feuerplatz von heute.

| Datei | Aufgabe |
|---|---|
| `gg/gg_ort.js` GGORT | rein: `GGIDEEN.site0()` (Falkos Zeichnung) → das Grundstück, wie der Motor es liest (Norden oben, Belag und Wege von heute, Höhen, Türen der Reihe nach), und eine Idee wieder zurück in die Zeichnung. `feld: true`: Nachbarn sind Weide und Acker, dort gilt der doppelte Abstand. `ETWA`: Preis und Stunden jeder Vorlage, wie der Browser-Test sie gemessen hat |
| `gg/gg_ideen.js` `ort()`, `heim()` | der Weg hin und her; auf der Seite des Planers ist beides nichts, dort ist das Grundstück schon so gebaut |
| `gg/gg_ideen.js` `site0()` | wird neu gelesen, sobald etwas von heute von Hand berichtigt wurde: Häuser, Grenze, Zäune, Bäume, Sträucher, kleine Dinge. Ein Baum, der „fehlt“, ist keiner mehr |
| `gg/gg_ideen.js` „Bestand darf sich ändern“ | seit V65 dieselben Vorlagen vom selben Motor, auf dem Grundstück, wie es mit versetzter Garage aussieht (unten) |
| `grund/entwurf_ein.js` ENTEIN | Regal und Fenster, für beide Seiten |
| `gg/gg_fertig.js` GGFERTIG | der Garten, der liegt: zwei Plätze zum Hinschauen, Abendlicht, „Ausruhen“ |
| `gbau/gb_ideen_blick.js` | von wo man eine Vorlage zuerst sieht: ihr eigenes Stück (`blick`, der Reihe nach in `ENTVORLAGEN.blicke()`), nichts von heute davor. Am Hang kennt es den Boden (`boden`): nicht von hinter einer Böschung, nicht über eine Mauerkante mit Geländer, nicht von weit unten |
| `grund/klima/standort.js` `hier()` | Klima und Boden für eine Seite ohne Paket |

- **Karten:** Foto bei Tag und am Abend (`viz3/extra/natur-v56/dist/gaerten/v-<id>-tag.jpg`, `-abend.jpg`), Preis, Stunden Pflege je Woche (Falko, 28.12. 18:04: „die Kacheln … sollten schon schöne Bilder auch haben, anstatt diese 2D-Zeichnungen“). Gezeichnet wird erst, wenn die Maus auf einer Karte ruht oder klickt (rund 3 s). Mit Wünschen, mit Umbau und auf anderen Grundstücken liegt der gezeichnete Plan klein in der Ecke des Fotos und groß darüber, solange die Maus auf der Karte ruht.
- **Der Kopf darüber ist kurz:** zwei Reihen Knöpfe (Wünsche, Tag oder Abend, „Bestand darf sich ändern“) und eine leise Zeile (`wort()`), damit bei 1280 × 631 zwei Reihen Fotos ganz im Bild stehen. `natur_ordnung` und `garten_klar` prüfen das; wer dort etwas dazusetzt, nimmt etwas anderes weg.
- **Von Garten zu Garten (V61).** Man klickt eine Vorlage nach der anderen an und schaut. Darum:
  - **Liegt eine Vorlage, ist der Kopf kurz** (`GGIDEEN.kopf()`, Klasse `da`): ihr Name, daneben Tag oder Abend, ihr Satz, „Rundgang“, „Hineingehen“, „Warum so?“. Was seltener gebraucht wird, liegt unter „Mehr“ (Sitzplatz, Hausfarbe, Bestand, Wünsche; `GG.falt` merkt sich, wer es offen haben will). Vorher waren es zehn Knöpfe in sechs Reihen, und die nächsten Karten standen nicht mehr im Bild. Der Kopf bleibt gleich hoch, während der nächste Garten entsteht: Unter der Hand rutscht nichts.
  - **„Rückgängig“ holt den vorigen Garten zurück** (`zeigeImRahmen()`, `GG.verlauf.dazu()`, `GBAU.draftRaus/draftRein`). Vorher war sein Entwurf schon wieder leer. Solange der neue noch gezeichnet wird, hält „Rückgängig“ ihn an.
  - **Ein Garten, in dem etwas verändert wurde, behält seinen Entwurf.** Als verändert zählen jetzt auch eigene Pflanzen, versetzte und gestrichene Häuser. Vorher zählten nur Bauten: Wer drei Bäume in eine Vorlage setzte und die nächste Karte anklickte, hatte sie verloren.
  - **Jeder Entwurf weiß, welche Vorlage in ihm liegt** (`R.je`, Ereignis `ggideen:hier`): Der Kopf spricht vom Garten, den man sieht, auch nach dem Wechsel des Entwurfs und wenn er umbenannt wurde.
- **Im Plan** stehen die Namen von Weggeräumtem („Bretterstapel – entfernt“) nur, wo Platz dafür ist oder höchstens drei Dinge weg sind (`gg/gg_bestand.js`); der gestrichelte Umriss bleibt immer.
- **Neue Fotos,** wenn sich Pflanzen, Häuser oder der Motor sichtbar ändern: `natur_vorlagen:alle` (hier eine halbe Stunde, auf GitHub in fünf Teilen), dann `python3 tools/garten/vorlagen_fotos.py <Ordner …> --blatt`; es nennt auch die Zahlen für `GGORT.ETWA`. Die Fotos des allgemeinen Planers macht `tools/planer/bilder.py --nur v-<id>` auf seinen Beispiel-Grundstücken.
- **Noch nicht:** Boden formen und Stufen. Kennt der Katalog der Seite `boden-eben` nicht, zeichnet der Motor keine ebenen Plätze und keine Treppen; sobald `grund/formen/` in der Basis hängt, kommt es von selbst.
- **Der Preis** auf der Karte und in der Leiste zählt Dinge und Beete, nicht die einzelnen Bäume und Sträucher (rund 5 % mehr).
- **Tests:** `viz3/test/unit/natur_vorlagen.test.mjs`, `natur_entwurf.test.mjs` (Falkos Grundstück als Datei: `fixtures/garten_site0_echt.json`), `planer_vorschlaege_urteil.test.mjs` (dieselben Vorlagen auf den Beispiel-Grundstücken), im Browser `natur_vorlagen`, `natur_entwurf` (von Garten zu Garten: `natur_entwurf:zurueck`).

## V65 (30.12.2026): lesen, vergleichen, umbauen

**Der Plan im Fenster** (`entwurf_blatt.js` ENTBLATT, `entwurf_namen.js`, `entwurf_orte.js` ENTORTE). Auf Falkos Laptop waren die Namen vier bis fünf Punkte hoch, „Bungalow“ stand dreimal da, neben dem schmalen Plan war alles leer.

- Zeichnung und Schrift sind getrennt: Die Zeichnung ist ein SVG ohne Namen, die Namen liegen als Text der Seite darüber, 13 Punkte hoch (Handy 12), und werden bei jeder Größe neu verteilt. Reihenfolge: Terrasse, Haus, Räume des neuen Gartens, Hütten von heute, Rest. Ein Haus aus mehreren Teilen hat einen Namen, ein Name steht auf seinem Ding oder gleich daneben, höchstens ein Viertel des Bildes ist Schrift. Was keinen Platz fand, zeigt der Zeiger.
- Lange schmale Grundstücke liegen quer, Norden links wie auf den Karten, wenn sie dadurch mindestens 15 % größer werden (`ENTORTE.lage`); die Nadel dreht mit. Falkos Garten: 10,7 statt 7,2 Punkte je Meter.
- Neben einem Garten klappen die Wünsche weg (Knopf „Wünsche angeben“ oben), unter 1440 Punkten Breite.
- `D.text.von[i]` sagt, wovon Satz i handelt; `ENTORTE.formen` macht daraus Umrisse, `ENTORTE.bei` findet zum Ort den Satz. Zeigen markiert auf der anderen Seite, auf dem Handy ein Fingertipp; dort bleibt der Plan beim Lesen oben stehen.
- Klick, Mausrad, zwei Finger, doppeltes Tippen vergrößern; in Bewegung wird nur das fertige Bild geschoben (CSS), in Ruhe neu gezeichnet. Zurück: „Ganzer Plan“ oder Escape. Mit „Warum so?“ geöffnet schließt Escape das Fenster, und die anderen Gärten werden erst gezeichnet, wenn man sie sehen will.
- Die Pläne auf den Karten sind auf das Byte dieselben.

**Eine Vorlage hat, wonach sie heißt** (`entwurf_plan.js`, „all together“). `K.ecken[0]` ist, worum es geht: die Hängematte, die lange Tafel, das Feuer, die Apfelinsel. Die offene Mitte wählte ihren Platz zuerst, für die Ecke blieb oft nur ein schmaler Rand: Auf sieben von acht Prüfgrundstücken hatte der Hängemattengarten keine Hängematte.

- Findet die Ecke nach der Mitte keinen Platz, wählt sie zuerst: klein (`r[0]`), lieber am Rand der Fläche, die die Mitte gern hätte (`ecke(e, vor)` mit `drin`/`dran`), und die Mitte legt sich darum. Bleiben ihr dann keine 60 % ihrer Größe, gilt der alte Stand. Hat jemand Wünsche angegeben, wählen die zuerst.
- Von mehreren Zeichnungen gewinnt die mit der Ecke, solange sie höchstens vier Punkte schlechter ist (`entwurf.js` `rang`).
- Auf sanftem Hang (unter 3 %) genügt der Ecke derselbe Platz wie in der Ebene, bis 6 % wächst er.
- Wo der Hain nicht passt, steht die Hängematte allein: im Gras, halb im Schatten, nah am zweiten Sitzplatz, kein Stamm darunter (`entwurf_pflanzung.js` `matte`, Stück `ent-matte`).
- Test: `unit/planer_kern`. Messen: acht Grundstücke, 17 Vorlagen, vorher und nachher im Mittel gleich viele Punkte.

**Die Karten der Übersicht** (`entwurf_hier.js` ENTHIER): der Satz der Vorlage, dann was ihr Hauptstück hier findet (Abendsonne am Feuer, Sonne am Gemüse), Stunden, Preis. Nachbarn sprechen nie vom Gleichen. Eine neue Vorlage bekommt ihren Satz über `ecken[0]` oder einen Eintrag in `STUECK`.

**Pflegestunden aus einer Hand:** `ENTGUETE.proWoche` rundet auf halbe Stunden, `ENTGUETE.pflege` hat die Worte. Vorher sagte derselbe Garten 2 h (Tabelle `GGORT.ETWA`, an einer älteren Fassung gemessen), 1,5 (neu gezeichnet) und „eine Stunde“ (Zahlen im Fenster, auf ganze Stunden gerundet). `entwurf_karten.test.mjs` zeichnet alle Vorlagen auf dem echten Boden (`fixtures/garten_boden_echt.json`) und wird rot, wenn die Tabelle mehr als eine halbe Stunde oder bei mehr als zwei Gärten abweicht. Hat das Fenster gerechnet, sagen die Karten im Regal danach dieselbe Zahl. Der Preis des Gartens, der im Entwurf liegt, steht auf der Karte und im Fenster wie oben in der Leiste (auf zehn Euro), alle anderen auf hundert.

**„Bestand darf sich ändern“** (`gbau/gb_umzug.js` GBUMZUG, rein). Vor dem Motor wird entschieden, welches Haus wo steht, für alle Vorlagen gleich, damit man sie vergleichen kann:

1. `plan()` prüft, was die Einstellungen erlauben: Garage, Gewächshaus, Waschhaus. Versetzt oder abgerissen wird nur, was im Blick von der Terrasse steht und dort mindestens acht Meter Aussicht nimmt. Heute ist das nur die Garage. Sie geht auf den ersten freien Platz aus `gb_vor_daten.js` (neben der Werkstatt, mit Durchgang, als Flügel am Werkhof); die ersten beiden liegen heute unter dem Dach der Werkstatt, darum wird es der Flügel. Darf sie nur abgerissen werden, kommt sie weg.
2. Ein neues Dach genügt: Auf der freien Betonplatte steht eine Pergola mit langem Tisch, verstärkt, wie es der Lasttest für Schnee und Sturm verlangt. Bleibt die Garage, bekommt ein Haus eine überdachte Terrasse oder ein Vordach, sofern „Terrasse, Vordach, Pergola“ erlaubt ist. „Schuppen, Lager“ baut einen Schuppen an, wo jemand es erlaubt.
3. `ort()` macht daraus das Grundstück, `GGIDEEN.ort()` gibt es dem Motor. Vor dem Tor der Garage bleiben 3,6 × 3,6 m offen (`site.vorTor`): kein Beet, kein Strauch, und reicht weder Rasen noch Wiese noch ein Weg bis dahin, führt einer hin. Regal, Fenster, Preise und Wünsche laufen ohne Sonderweg. `GGIDEEN.heim(idee, id)` legt Umzug, Anbau, Farbe der Häuser und Weggeräumtes in den Entwurf.
4. Was sich ändert und was es bringt, steht über den Karten, im Fenster als erster Satz und markiert im Plan.

- **Bauphasen:** Das Regal zeichnet jetzt in jeder. War die Seite mit stehendem Pavillon geöffnet, fehlte `ENTEIN` das Grundstück: Ein Klick auf eine Vorlage meldete „Der Garten ist nicht gelungen“, mit Schalter oder Wünschen blieb jede Karte bei „wird gezeichnet …“ stehen.
- **Kosten:** Mit dem Schalter werden alle Vorlagen gezeichnet (im Hintergrund, rund eine halbe Minute), Preise mit Farbe und Anbau. Die Tabelle `ETWA` gilt dort nicht.
- **Offen:** Die Werkstatt rückt nicht (kein Garten gewinnt dadurch), Gewächshaus und Waschhaus bleiben aus demselben Grund. Alle Vorlagen teilen sich eine Anordnung; eigene Ideen je Vorlage für die Platte (Sauna, Teehaus, Glashaus aus `gb_vor_daten.js`) wären der nächste Schritt. Der Umzug der Garage selbst steht nicht im Preis; der erste Satz im Fenster nennt die Gehwegplatten mit ihren Kosten (`dazu` in `gb_vor_daten.js`).
- **Tests:** `entwurf_blatt`, `entwurf_karten`, `gb_umzug` (Node), im Browser `entwurf_fenster:plan` und `stil_umbau`.

## V66 (30.12.2026): nur der Garten

> Falko, 30.12.2026, 21:53: „Manchmal geht es ja um das Grundstück und manchmal geht es eben um einen Schrebergarten in einer Kolonie. Manchmal geht es auch wirklich nur um den Garten auf einem Grundstück. Es müsste allerdings so einfach wie möglich sein …“

**Ein Schalter im Regal „Gärten“: „Nur der Garten“.** An, werden alle Vorlagen neu gezeichnet, und was vor dem Haus liegt, bleibt, wie es ist. Aus, gilt wieder das ganze Grundstück. Liegt schon eine Vorlage im Garten, wird sie gleich neu gelegt, „Rückgängig“ holt die vorige zurück. Im Fenster ist es die erste Frage („Was soll neu werden?“). Die Antwort gehört zum Garten (`pav-entwurf-wunsch-v1`, `antworten.wo`).

- **Die Grenze bleibt dieselbe.** Abstände, Nachbarn und Sonne rechnen mit dem ganzen Grundstück.
- `ENTFRAGEN.fuer(L)`: die Fragen, die dieses Grundstück stellt. `wo` kommt nur, wo ein Haus Garten und Straße trennt und davor mindestens 20 m² liegen, also nicht im Schrebergarten und nicht im Hof ohne Vorderseite.
- `W.nurGarten`: Vorne und die schmalen Streifen neben dem Haus werden eine Fläche `bleibt` (`art: 'bleibt'`, `bestand: true`, Umrisse in `teile`), `vorgarten()` entfällt. Weil die Fläche vergeben ist, kommen dort weder Beete noch Hecken noch Bäume hin. Im Plan ist sie blass und heißt „Bleibt, wie es ist“.
- Gezeichnet und angesehen: elf erfundene Grundstücke und Falkos Garten (dort bleiben 174 m² Hof), im Mittel gleich viele Punkte wie vorher.
- Tests: `unit/entwurf_nur.test.mjs`, im Browser `planer_vorschlaege:nur`.

## F17, Paket 4 (31.12.2026): Vorgärten von wenigen Metern

> Falko, F17: „Reihenhaus 6 × 20 m, Vorgarten 8 × 4 m, Schrebergarten 300 m² nach den Regeln für Kleingärten, Eckgrundstück, Hof. Jede Vorlage auf jedes legen, ansehen, nachbessern“ · „Was nicht überzeugt, wird besser gemacht, nicht herausgenommen.“

**Ein Vorgarten von 32 m² wird gezeichnet wie ein Zimmer**, auf den Zentimeter (`entwurf_vorn.js` mit `entwurf_zeichner.js`): Weg vom Tor, Platz vor der Haustür, Tonnen und Räder, ein kleiner Baum, und auf der breiteren Seite **ein Raum, den nur diese Vorlage hat** (Tabelle `ART`, Feld `raum`; gebaut in `RAUM`). Vorher suchten die Räume großer Gärten dort ihren Platz und fanden keinen.

- **`ENTVORN.nur(L)`**: Das ganze Grundstück ist ein Vorgarten. Bis 80 m², Tor an der einen, Haus an der anderen Seite. `ENTVORN.lege` zeichnet auch den Vorgarten eines Hauses auf dem Grundstück, solange er höchstens 80 m² hat und das Tor davor liegt; ein Tor neben dem Haus (Einfahrt) bleibt beim allgemeinen Weg.
- **Die Haustür steht im Modell.** Wer nur den Vorgarten plant, hat das Haus unter den Nachbarn. `HAEUSER.mitTueren()` gibt darum auch die Türen der Häuser ringsum, `ideenOrt` legt die als `nachbartueren` ab, die auf das Grundstück aufgehen. Ohne eine wird die Tür in der Mitte der Wand angenommen (`geraten`).
- **Maße:** Raum ab 3,4 m Breite, Bank ab 2,95 m Tiefe, die anderen ab 3,4 m. Baum nur, wo er 2 m von jeder Grenze steht (Bayern), sonst Obst am Spalier. Welche Bäume in Frage kommen, sagt vorher der Pflanzen-Berater (`nachsehen`), sonst stünde die Rundbank um nichts.
- **`D.klein`**: was auf den Zentimeter steht. `sachen` (Dinge, bei `baum` hängen sie am Stamm und gehen mit ihm), `baeume`, `straeucher`, `hecken`, `linien`, `belag`; `vorn` hat Rahmen und Türachse.
- **Prüfen:** `node viz3/extra/entwurf/testfeld.mjs --klein --orte vorgarten` legt jede Vorlage auf sieben Vorgärten und druckt auch, **wie verschieden die Pläne eines Grundstücks sind** (`muster` und `anders` in `messen.mjs`: Anteil der Fläche, auf dem etwas anderes liegt). Heute im Mittel 29 Prozent. `node viz3/extra/entwurf/ortpaket.mjs vorgarten-nord` macht aus einem Grundstück des Felds ein Paket für die 3D-Seite.
- **Tests:** `unit/planer_vorgaerten.test.mjs` (Weg, Tonnen, Baum, ein Drittel grün, achtzehn Themen sind achtzehn Pläne, nichts vor der Tür), im Browser `planer_klein`.

### Hecke ohne Loch, Wege bis ans Ziel (1.1.2027)

Beobachtet auf der Seite: Neben dem Feuerplatz hatte die Hecke ein Loch von vier Metern, der Weg endete zwei Meter davor im Rasen. Gezählt: In 192 von 205 Gärten hatte die Hecke ein Loch, 69 von 197 fertigen Ecken erreichte kein Weg.

- **Der Plan kennt die Linie der Hecke.** `ENTPFLANZ.randhecke` sagt, wie weit sie in den Garten reicht (`innen`), `ENTWURF.zeichne` gibt das als `hecke` an `ENTPLAN.schritte`. Jeder Platz sucht zuerst innerhalb (`erstInnen`), erst wenn er dort keinen findet, bis an die Grenze. Ein Weg auf ihrer Linie kostet das Dreifache (`inHecke`).
- **Was übrig bleibt, wird geschlossen** (`schliesse` in `entwurf_pflanzung.js`): Sichtschutz in der Art der Vorlage (`schirm`), am Feuer Efeu an Draht (`WAND_AM_FEUER`: eine Steinmauer auf der Grenze braucht erst das Ja des Nachbarn und stand als oranger Hinweis da), neben einem Weg eine schmalere Hecke. Auf den ersten fünf Metern am Bach steht nichts (`amBach`): Hochwasser staut sich daran, und wer dort sitzt, will aufs Wasser sehen. `D.luecken` führt Buch, `zu` sagt womit. Offen bleiben Tor, Einfahrt und was heute schon dort steht.
- **Schmale Gärten unter 18 m:** Zwei breite Hecken mit ihrem Streifen sind drei von zwölf Metern. Kostet das die offene Mitte oder einen Wunsch, wird die Hecke so dünn geschnitten, wie es geht (`duenn`, 55 cm), und wenn auch das nicht reicht, stehen die Plätze an der Grenze und ein Sichtschutz schließt dahinter (`HECKEN` in `entwurf.js`). Ein Wunsch geht vor die Hecke.
- **Fertige Gärten kommen ohne orangen Hinweis** (gezählt: 666 Gärten auf 41 Grundstücken, vorher 17, jetzt 0): Gehölze halten 5 cm mehr als das Gesetz (`LUFT`), das Saunahaus 3 m zur Grenze und 5 m zum Haus, sonst kommt das kleine und dreht sich (`steht` in `richte`), Pfade einer fertigen Ecke enden vor der Hecke (`vorDerHecke`), Hochbeete, die nur von Ost nach West liegen können, sind zwei kurze.
- **Die letzten Schritte** (`angeschlossen` in `entwurf_dinge.js`): vom Weg, auch einem von heute, oder von der Kiesfläche daneben gerade auf das Ziel zu, sonst um alles herum, was dort steht (`herum`).
- **Nur wo ein Grundstück es sagt** (`site.formen`, Planer) **oder der Skill** (`site.ring`). Falkos eigener Garten behält seine Plätze; die letzten Schritte gelten für beide.
- **Test:** `unit/planer_hecke.test.mjs` misst am fertigen Garten, nicht an dem, was der Motor glaubt: Vom Feuer, von der Terrasse und jedem Sitzplatz aus geht der Blick in geraden Linien zur Grenze, und etwas muss dazwischen stehen.

### Reihenhaus, Hof und kleines Eckgrundstück (1.1.2027)

**Unter 135 m² Garten wird er eingerichtet wie eine Wohnung** (`entwurf_klein.js` mit den Teilen und Themen in `entwurf_klein_teile.js`). Vorher suchten die Räume großer Gärten dort Platz, und aus neunzehn Vorlagen wurden drei Pläne: schiefer Rasen, Bank, Schuppen. Jetzt ist das, worum es der Vorlage geht, der Garten selbst: Das Wasser liegt an der Terrasse, das Feuer am Ende, das Gemüse dort, wo sonst der Rasen wäre.

- **Ablauf in `ENTKLEIN.lege`:** Terrasse von Wand zu Wand → Weg um die Hausecke → `felder`: die größten Rechtecke vor und neben der Terrasse, jedes ein Rahmen (x von der Türseite aus, y von der Terrasse weg) → `stapel`: die Teile der Vorlage hintereinander, jedes mit kleinster und größter Tiefe. Wofür die Tiefe nicht reicht, das fällt weg, das Thema (`kern`) zuletzt → `daneben`: Passt noch etwas neben den Sitzplatz? → ein Baum. Was kein Teil nimmt, wird bepflanzt.
- **Eine Vorlage ändern:** in `ENTTEILE.THEMEN` eine Zeile: `teile` von der Terrasse bis ans Ende, `dazu` der zweite Raum, `flanke` der Streifen neben dem Haus, `weg`, `baum`, `busch`. Neue Teile kommen in `TEIL`.
- **Regeln, die für alle gelten** (jede ein Test): freier Blick von der Terrasse, der Baum steht mindestens 3,40 m weiter hinten, wo die Länge reicht · je 8 m² Pflanzung ein Strauch, in den Ecken · unter 3,4 Stunden Sonne kein Rasen, keine Rosen, kein Lavendel, unter 4,8 kein Gemüse; jede Vorlage hat dafür eine eigene Antwort mit eigenem Satz · ganz dunkle Höfe bekommen geschnittene Eiben, wo Kinder spielen Straußenfarn · Feuer nur 3,6 m vom eigenen und 3 m von jedem anderen Haus · ein alter Baum behält seinen Platz und bekommt die Bank, 1,5 m um ihn wird nichts verlegt · Sandkasten und Rasen sind eine Fläche · langer Kiesgarten: Beete greifen von beiden Seiten hinein.
- **Was heute schon dasteht** (Schuppen, Gartenhaus mit Tür, `L.tueren`): Liegt es hinter dem Sitzplatz, geht der eine Weg auf dieser Seite daran vorbei bis zur Tür (`E.weiter`), sonst zweigt er rechtwinklig dorthin ab (`ENTKLEIN.abzweig`). Nie zwei Wege nebeneinander, auch im Vorgarten nicht (`schon` in `entwurf_vorn.js`).
- **Der erste Blick** („Hineingehen“, `gbau/gb_ideen_blick.js` `wahl`): In kleinen Gärten (`idee.klein`) steht man auf der Terrasse und schaut in den Garten, nie zurück auf die Hauswand. Findet sich dort kein Platz nach allen Regeln, gilt die milde Fassung (`mild`). In großen Gärten und in Falkos Garten bleibt es beim Stück der Vorlage. Test: `unit/planer_hinein.test.mjs`.
- **Zahlen** (`testfeld.mjs --klein --orte reihe,hof,ecke`, 328 Pläne auf achtzehn Grundstücken): schwere Fehler 30 → 0. Zwischen zwei Vorlagen liegt im Mittel auf 41 Prozent der Fläche etwas anderes.
- **Das Prüffeld kennt jetzt alle Pflanzen der Seite** (`arten_neu.js`). Vorher galten ihm unbekannte als Schattenpflanzen, und es zeichnete Bäume, die der Planer nicht setzt.
- **Sichtschutz neben der Terrasse** (`nebenan` in `entwurf_pflanzung.js`): wo keine Hecke ringsum läuft und die Grenze höchstens 1,6 m neben der Terrasse liegt, an den ersten 3 bis 3,8 m auf jeder Seite, in der Art der Vorlage (`schirm`). Nicht, wo dort schon eine Hauswand, eine Mauer oder eine Hecke von heute steht. Gemessen auf achtzehn Grundstücken: vorher an keiner Seite, jetzt an allen.
- **Tests:** `unit/planer_kleine_gaerten.test.mjs`. Größere Eckgrundstücke legt weiter `entwurf_plan.js`, Schrebergärten `entwurf_schreber.js` (unten).

### Rundum zu, und ein Weg, auf dem nichts liegt (1.1.2027)

Gemessen auf bis zu 466 Plänen: Ringsum geschlossen waren 148 Gärten, jetzt 449 (die übrigen 17 sind die Vorlagen auf dem Hof `p:hof`, der nach Osten offen in der Landschaft liegt). Eine Hecke hing in 113 von 311 Gärten über einem Weg, jetzt in keinem. Von der Straße zur Terrasse war die engste Stelle 50 cm breit und in 76 von 307 Plänen unter 1,20 m, jetzt sind es 92 cm und 49 Pläne, 17 davon auf einem Grundstück, das neben dem Haus nicht mehr hergibt.

- **Niedriger Zaun, wo keine Hecke Platz hat** (`einfriedung` und `zaunart` in `entwurf_pflanzung.js`): an beiden Längsseiten eines Reihenhausgartens, neben dem Haus, und wo ein Weg der Hecke den Platz nimmt. 1 m hoch, in der Art der Vorlage (Latten, Staketen, Holz, mit Rosen oder Waldreben). Nicht vor Hauswand, Mauer, Hecke oder Zaun von heute (`site.linien`, auch vom Luftbild), nicht am Bach, mit Lücke am Tor. Im Schrebergarten läuft er ringsum und hat ein Gartentor (`docs/features/kleingarten.md`). `D.einfriedung` sagt, was der Text davon erzählt.
- **Hecke neben dem Haus:** zwei Durchgänge, erst in voller Breite, dann schmal (`hecke(vorn, schmal)`). Wo auch das den Weg enger als 1,20 m macht, steht der Zaun.
- **Weg ums Haus:** In einem Vorgarten bis 80 m² läuft er an der Hauswand entlang (`gang` und `weiter` in `entwurf_vorn.js`), nicht quer durch. In größeren sucht er sich einen Weg mit Platz (`hinaus`, `weiterAb`, `kosten` in `entwurf_plan.js`). Haben die Tonnen neben dem Weg zur Tür keinen Platz, steht ihre Box an der Straße und öffnet sich zum Weg an der Wand.
- **Beete enden an der Wegkante** (`vomWeg`): Ihr Umriss wird gerundet, nachdem die Fläche verteilt ist, und lag darum bis zu 40 cm auf dem Weg.
- **Drei Maße dafür** in `viz3/extra/entwurf/messen.mjs`: `rundum` (wie viel der Grenze an etwas endet), `aufWegen` (Meter Hecke und Beet auf neuen Wegen), `engstelle` (schmalste Stelle am Haus vorbei). Sie messen am fertigen Garten mit allen Dingen darin, nicht an dem, was der Motor glaubt.
- **Nur im Planer** (`D.o.wand`): In Falkos Garten ändert sich davon nichts.
- **Tests:** `unit/planer_kleine_gaerten.test.mjs`, `unit/planer_schrebergaerten.test.mjs`. Alle Gärten eines kleinen Grundstücks gibt `planer_kleine_hilfe.mjs`, jeden einmal gezeichnet.

### Schrebergarten: siebzehn Vorlagen, siebzehn Pläne (1.1.2027)

Vorher bekam jede Parzelle das Gemüse in die sonnigste Mitte und den Rest ringsum: Zehn von siebzehn Vorlagen waren derselbe Plan, der Wassergarten hatte kein Wasser. Jetzt ist der Gemüsegarten selbst das Bild, und jede Vorlage baut es anders: in Quadraten um ein Wegekreuz, in Reihen über die ganze Breite, im Kranz um die Hängematte, links und rechts einer langen Tafel.

- **Ablauf in `ENTSCHREBER.lege`:** Terrasse an der Laube, höchstens 15 m², auf der Seite des Tors → Räume: die größten Rechtecke hinter, neben und vor der Laube, jedes mit eigenem Rahmen (x nach rechts, y von der Terrasse weg) → der Weg, den es schon gibt, und alte Bäume bleiben, der Plan geht um sie herum (`E.alt`, `E.staemme`) → die Vorlage zeichnet ihren Raum (`plan(E)`), die übrigen Räume bekommen Beete und Kompost → Wünsche (`ENTPARWUNSCH.erfuelle`) → Wege bis zu jedem Platz (`anschluss`) → Obstbäume dort, wo sie den Beeten keine Sonne nehmen.
- **Dateien:** `entwurf_schreber.js` der Ablauf · `_plaene.js` welche Vorlage wo steht, Neben- und Arbeitsflächen, Bäume · `_beete.js` und `_wiese.js` die siebzehn Pläne (um Beete herum, um Wiese, Rasen oder Wasser herum) · `_teile.js` woraus sie bestehen (Reihen, Kästen, Teich, Sitzplatz, Spielplatz, Gewächshaus) · `_wunsch.js` was jemand sich dazu wünscht.
- **Ein Wunsch findet seinen Platz** (Sand, Wasser, Feuer, Gewächshaus): das beste freie Rechteck aller Räume, mit eigener Bewertung je Wunsch. Findet sich keines, weicht ein Beet, solange ein Fünftel des Gartens Gemüse bleibt. Reicht auch das nicht, steht es im Text. Wo kleine Kinder sind, liegt der Sand dort, wo die Vorlage sonst ihren Teich hat.
- **Regeln der Anlagen**, nach drei Gartenordnungen (`docs/features/kleingarten.md`): Teich bis 8 m², Gewächshaus bis 6 m², wenig Pflaster, kein Schotter ohne Pflanzen, Spielgeräte, die man an einem Nachmittag wieder abbaut, am Weg nichts über 1,25 m, kein zweites Haus.
- **Hochbeete liegen in der Sonne:** lange Kästen laufen von Nord nach Süd; wo der Platz nur quer reicht, sind es zwei kurze.
- **Zahlen vom 1.1.2027:** 40 erfundene Parzellen (`kolonie(n)` in `viz3/extra/entwurf/klein.mjs` erfindet beliebig viele), je siebzehn Vorlagen. 664 von 681 Gärten haben einen gezeichneten Plan (die übrigen macht der allgemeine Motor: Eine Parzelle ist von ihrem alten Weg in zwei Hälften geschnitten). Im Mittel 95 Punkte, 67 Prozent Obst und Gemüse, nirgends unter 20.
  Je zwei Vorlagen unterscheiden sich auf derselben Parzelle auf mindestens 6, im Mittel über 20 Prozent der Fläche. Wünsche auf vier Parzellen (je 68 Gärten): einzeln findet Sand 67-mal Platz, Wasser 68-mal, Feuer 67-mal, das Gewächshaus 63-mal; alle vier zugleich 237 von 272. Was keinen Platz findet, steht im Text.
- **Tests:** `unit/planer_schrebergaerten.test.mjs` (Zaun, freie Wege, Berater ohne Einwand, jede Vorlage auf erfundenen Parzellen, siebzehn verschiedene Gärten, Wünsche).

## Geprüft am 28.12.2026

- 840 Entwürfe auf 120 zufälligen Grundstücken (200 bis 1.600 m², jede Himmelsrichtung, Hang bis 20 %, Breite −43 bis 60 Grad): keine Fläche ohne Aufgabe, nichts über der Grenze oder im Haus, jeder Raum zu erreichen; im Mittel 95 von 100 Punkten, der schwächste 74, bei nur einer Zeichnung je Idee.
- Vierzehn gezeichnete Grundstücke von 168 m² (Stadthof) bis 3.362 m² (Bauernhof), jede Idee auf jedem: der Test, der bei jeder Änderung läuft.
- 108 Entwürfe auf den 16 Beispiel-Grundstücken des Planers, beurteilt mit dessen eigenem Prüfer (`ENTWPRUEF`) und den Beratern des Programms: keine Warnung, rund hundert kleine Hinweise.
- Das Fenster im Browser: 20 von 20 Prüfungen, längste Pause beim Rechnen rund 0,2 s.
- In der 3D-Seite des Planers (Stand 33bc77460, nur auf dem Chat-Rechner zusammengebaut): Fenster öffnen, Ecke dazu, „In den Garten legen“, auf dem Hang und auf der L-Form. Die Dateien dafür liegen in `viz3/extra/entwurf/planer/`.
- Nicht geprüft: an einem echten Grundstück mit Menschen, die dort wohnen. Die Punkte messen Regeln aus der Fachliteratur, nicht Geschmack.
