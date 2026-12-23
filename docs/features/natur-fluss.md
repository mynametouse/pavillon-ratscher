# Flüssig (natur-fluss, 23.12.2026)

Falko, 23.12.2026, 05:44: „Natürlich muss es immer noch flüssig laufen.“ Hier steht, was ein Bild und was der Start kosten, wie man es misst und was dagegen getan wurde. Alles hier soll man **nicht sehen** –
bis auf eines: Ein Garten, der auf einen Klick kommt, entsteht jetzt vor den Augen, vom Haus nach außen.

## V26: Es bleibt nie stehen

Falko, 23.12.2026, 12:49: „Schön glätten, zusammenführen, Ordnung reinbringen.“ Gemessen wird gegen V25b (038b0b80), auf demselben Rechner.

- **Ein Klick auf einen fertigen Garten hält das Bild nicht mehr an.** Den Entwurf rechnet jetzt ein eigener Faden neben der Seite, und er baut auch die Dinge selbst (ein langer Weg oder ein eingerichtetes Baumhaus braucht bis zu
  einer halben Sekunde, das Auspacken auf der Seite einige Millisekunden). Es ist **derselbe Garten**: Alle zehn sind Zeichen für Zeichen gleich, ob im Faden oder auf der Seite gerechnet (Lauf 51332247487, `natur_fluss:stehen`).
  Ruht der Zeiger auf einer Karte, rechnet der Faden diesen Garten schon voraus. Dasselbe gilt für Stil-Gärten, „Noch eine“ und die Bilder im Regal „Ideen“.
- **Man sieht ihn entstehen:** erst Boden und Wege, dann was gebaut wird, dann was wächst. Jede Stufe blendet weich über die vorige. Braucht ein Bild länger als 90 ms, bleibt es bei einer Überblendung.
- **Weniger Zeichenaufrufe im fertigen Garten**, ohne dass etwas fehlt: Bäume, Hecken und Autos derselben Art kommen in einem Aufruf statt einem je Zelle, und von oben fällt weg, was kleiner als vier Bildpunkte ist.
- **Tisch-CNC 32.572 → 11.964 Dreiecke.** Rundungen, Fasen und Schrauben sind jetzt so fein, wie man sie aus Armlänge sieht. Keine Maschine der Fertigung hat mehr als 12.000.
- **Ruhiger Ladebildschirm** (von `natur-laden`): ein Bild des Gartens, ein Balken, ein Satz. Das Protokoll steckt hinter einem Knopf. Auf dem Windows-Rechner kostet er nichts (unten).

| Datei | Aufgabe |
|---|---|
| `lazy/entwurf.js` (neu) | der Faden: Entwurf, Standplätze, Bauten, Halme der Wiesen, die gemalten Blätter. Der angeklickte Garten geht vor; ein vorausgerechneter wird aufgegeben, sobald ein anderer gefragt ist |
| `gbau/gb_entwurf.js` (neu) | `GBENTWURF`: die Seite dazu. `GBIDEEN.erzeugeLangsam` fragt zuerst hier; ohne Worker rechnet die Seite wie bisher. Zwei Minuten nach dem letzten Garten wird der Faden beendet |
| `render/instanzen.js` (neu) | `INSTANZEN`: gleiche Form, gleiches Material, gleicher Zustand → ein Aufruf; die Zellen selbst bleiben, wie sie sind (aus mit `?noinstanzen`) |
| `render/fern.js`, `render/fern_rein.js` | von oben: Grenze 1,9 statt 1,5 Punkte Radius; nicht brennende Lampen zählen bei Tag wie jedes andere Ding; `userData.fernO`: Kleines unter einem Dach nur aus der Nähe |
| `gbau/gb_3d.js`, `gg/gg_ideen.js` | `vorbau` holt die Bauten aus dem Faden und setzt Netze Teil für Teil zusammen; `steige` in drei Stufen |
| `gbau/gb_buendel.js`, `gbau/gb_weg3d.js`, `garden/boden_echt.js`, `garden/boden_rein.js`, `bewuchs/bw_karte.js`, `gg/gg_bachrand.js`, `gbau/gb_haus_bunt.js`, `game/walkable.js` | was nach dem Hinstellen folgt, in kleinen Schritten |
| `fert/fert_netz.js`, `fert/fert_mod_fraese.js` | Feinheit nach sichtbarer Größe |
| `boot/laden_bild.js` (neu), `shell/css/laden.css` (neu), `boot/boot.js` | der Ladebildschirm |
| `core/haeppchen.js` (neu) | `HAEPPCHEN.ms(6)`: wie lange ein Häppchen Arbeit zwischen zwei Bildern dauern darf. Wo ein Bild sehr lange dauert, ein Fünftel davon, höchstens 90 ms |

**V25b neben V26** (Lauf 51340062963, derselbe GitHub-Rechner nacheinander, 1280 × 631, Stufe mittel, in Bewegung, die Zeichenbefehle gehen ins Leere):

| Lage | Aufrufe V25b | V26 | Rechenzeit je Bild (ms) V25b | V26 |
|---|---|---|---|---|
| vom Tor zu Fuß | 485 | 423 | 20,2 | 18,7 |
| zwischen den Häusern | 319 | 304 | 14,1 | 12,3 |
| Wiese | 377 | 331 | 13,5 | 13,7 |
| abends | 336 | 320 | 13,5 | 13,3 |
| Schnee | 328 | 308 | 13,6 | 12,0 |
| Planer | 509 | **338** | 14,9 | 13,2 |
| Garten von oben (Plan) | 446 | **265** | 27,3 | 22,6 |
| Stil-Garten im Planer | 537 | **355** | 16,4 | 13,2 |
| Stil-Garten zu Fuß | 406 | 397 | 16,4 | 14,9 |
| fertiger Garten zu Fuß | 398 | 368 | 17,8 | 14,1 |
| fertiger Garten abends | 403 | 376 | 16,6 | 13,6 |

Der fertige Garten im Planer fehlt in der Tabelle: Der Test maß ihn 8,5 s nach dem Klick, da entstand er in V26 noch (er wartet jetzt, bis er steht). Im Blick nach dem Hinstellen braucht die Szene im node-Nachbau
**480 Aufrufe**; der Browser lag bei gleichem Stand um 21 darüber (`wer`, Lauf 51340062963), dazu 14 Durchgänge: gerechnet rund 515 (V25b: 617 bis 620). **Das Ziel 450 ist damit nicht erreicht.**

**Eine Regel, die wieder heraus ist:** V26 ließ von weit oben auch die Netze ganzer Räume weg und zählte dabei Wände als Einrichtung. Dem gelben Haus und der braunen Hütte fehlten im Vogelblick die Wände. Zahlen im Nachbau: 414 mit der falschen
Regel, 480 ohne. Wer es noch einmal versucht: nur benannte Möbel (`haus2:sofa…`, `haus2:teppich…`), nie nach der Lage; und `natur_fluss:oben` laufen lassen, das sieht fehlende Wände.
Die 136 Shader-Programme sind Zeichen für Zeichen dieselben wie in V25b.

**Ohne Grafikkarte** zeichnet der Prozessor auch die Bilder und lässt dem Faden wenig übrig. Braucht er länger als 10 s für einen Garten oder antwortet er 30 s lang gar nicht, übernimmt die Seite wie in V25b.

**Zwei Fallen, falls jemand am Faden weiterbaut:** Was ein Modul erst auf der Seite anmeldet, kennt der Faden nicht (die Pflanzen am Wegrand meldet `gb_weg3d.js` an; ohne sie blieben die Wege kahl – jetzt steht die Anmeldung auch in
`lazy/entwurf.js`, und Unbekanntes baut die Seite). Und: Dinge am Bach und lose Dinge (`ding`) baut weiter die Seite, sie brauchen den Bach und das geladene Modell.

## Was in V25 neu war

- **Ein fertiger Garten hält die Seite nicht mehr an.** Bisher stand sie dabei bis zu 2,8 Sekunden. Jetzt werden Bauten, Beete, Bäume und gemalte Oberflächen vorab in Häppchen von 12 ms gebaut, danach erscheinen je Bild ein
  paar Dinge, vom Bungalow nach außen, dazu die Zeile „Der Garten entsteht … 12 von 56“. Am Ende steht derselbe Garten da wie vorher.
  (Bei Stil-Gärten und Ideen sieht man ihm dabei zu. Bei den zehn fertigen Gärten liegt seit V25b so lange das Bild des alten Gartens darüber und blendet dann über, `render/blende.js` von `erleben`.)
- **Der Start wartet nur noch auf das, was man zuerst sieht.** Statt auf rund 190 Shader-Programme wartet der Ladeschirm auf 45 (alles, was größer als ungefähr 40 × 40 Punkte zu sehen ist). Der Rest entsteht, während man schon
  schaut; was noch fehlt, erscheint kurz danach. Insgesamt sind es jetzt 137 statt 189 Programme, und jedes ist um ein Fünftel bis ein Viertel schneller übersetzt.
- **Der Start geht auch weiter, wenn niemand hinsieht.** In einem verdeckten Tab oder bei dunklem Bildschirm streckte der Browser jede kleine Wartezeit auf eine volle Sekunde, und der Start wartet einige hundert Mal.
  Im Test (Lauf 51288307593) dauert er dort **37 statt 158 Sekunden**.
- **Neue Dinge halten kein Bild mehr an.** Braucht etwas ein Programm, das es noch nicht gibt (Planer, Pflanzplan, fertiger Garten), wird es nebenher übersetzt. So lange fehlt das Ding oder trägt noch sein altes Material.
- **Weniger Arbeit je Bild**: weniger Zeichenaufrufe, in Bewegung gut 40 % weniger Dinge im Durchgang durch die Szene (4149 → 2390), am Tag keine Lampenrechnung je Bildpunkt, keine Schattensuche auf Flächen, die von der Sonne weg zeigen.

## Technik

| Datei | Aufgabe |
|---|---|
| `boot/laden_takt.js` (neu) | `LADETAKT`: Warten, das ein verdeckter Tab nicht streckt (die Uhr eines Workers; aus mit `?noladetakt`) |
| `render/programme.js` (neu) | `PROGRAMME`: Programme nebenher (`KHR_parallel_shader_compile`), ein Ding ohne fertiges Programm wird ausgelassen (aus mit `?noprogramme`; ohne Grafikkarte immer aus) |
| `boot/laden_shader.js`, `render/render.js` | was der erste Blick braucht, nach der Fläche im Bild geordnet; der Rest danach im Hintergrund |
| `core/head.js` | alle Lampen, der Scheinwerfer und die Sonne durch eine Schleife; die Lichtrechnung steht einmal statt dreimal im Text; Lampen erst ab der ersten, die brennt (`csmQ.w`) |
| `foto/schatten_glsl.js` | Fern- und Weitkachel des Schattens durch eine Schleife, der Nachschlag steht einmal statt viermal im Text |
| `core/assets.js`, `core/head.js` | Schattenkarten ohne Ableitungen gelesen (`textureLod`): Direct3D rechnet dann nur den Zweig, der gebraucht wird |
| `render/werte.js` | 19 weitere Werte, die für alle Materialien gleich sind, gehen einmal je Bild an die Grafikkarte |
| `core/matrizen.js` | in Bewegung werden versteckte Zweige der Szene übersprungen (jedes achte Bild ganz) |
| `render/farb_buendel.js`, `render/zmerge.js` | große, mittlere und kleine Teile in einem Netz (Ausschnitt je nach Abstand); geleerte Gruppen ruhen |
| `gbau/gb_3d.js` | `vorbau()` baut vorab, `langsam()`/`steige()` stellt je Bild ein paar Dinge hin |
| `gbau/gb_buendel.js` | Netze der geplanten Dinge über mehrere Bilder verteilt; freistehende Modelle (Stühle, Tische, Laternen) sind jetzt dabei |
| `gg/gg_ideen.js`, `gg/gg_fertig.js` | `zeigeLangsam()`: Reihenfolge vom Bungalow aus, Zeile mit dem Stand |
| `viz3/build.py` | in three: Programm noch nicht fertig → auslassen; gleicher Shader-Text bei jedem Start; Fehlerprotokolle nur nach einem Fehler (drei Rückfragen an die Grafikkarte je Programm weniger) |

Es kommt kein Shader-Programm dazu. Die Bilder sind dieselben: `natur_fluss:vergleich` und `natur_fluss:bilder` legen den Stand davor daneben.

## Kosten, V24 neben diesem Stand

Lauf 51272891463, derselbe GitHub-Rechner nacheinander, 1280 × 631, Stufe mittel, in Bewegung; die Zeichenbefehle gehen dort ins Leere, es zählen Aufrufe und Rechenzeit der Seite. Die Dreiecke sind gleich geblieben (1,9 bis 3,0 Mio.).

| Lage | Aufrufe V24 | jetzt | Rechenzeit je Bild (ms) V24 | jetzt |
|---|---|---|---|---|
| vom Tor zu Fuß | 512 | 481 | 16,4 | 15,6 |
| zwischen den Häusern | 327 | 315 | 11,5 | 11,2 |
| Wiese | 380 | 378 | 11,3 | 11,4 |
| abends | 341 | 329 | 10,9 | 10,8 |
| Planer | 536 | 506 | 12,7 | 12,1 |
| Garten von oben (Plan) | 467 | 439 | 21,0 | 20,3 |
| Stil-Garten zu Fuß | 424 | 403 | 13,0 | 12,7 |
| fertiger Garten im Planer | 726 | 684 | 13,7 | 13,5 |
| fertiger Garten zu Fuß | 436 | 415 | 12,9 | 12,4 |

Längstes Rechenstück beim Legen eines fertigen Gartens: **1248 ms → 218 ms**. Danach kamen noch die Modelle im Garten in die Netze (im node-Nachbau 639 → 600 Aufrufe, Schatten 303 → 277; noch nicht in der Tabelle).

## Der Start unter Windows

Auf Falkos Laptop übersetzt Windows jeden Shader mit Microsofts Übersetzer. Unter Linux gibt es ihn nicht, darum misst `.github/workflows/fluss-direct3d.yml` auf einem Windows-Rechner mit echtem Chrome (Software-Grafik, aber
derselbe Übersetzer, vier Kerne). Lauf 51280473169, die Seite live (V24) und dieser Zweig im Wechsel, je zweimal:

| | live (V24) | dieser Zweig |
|---|---|---|
| erster Besuch, Shader-Schritt | 32,9 und 38,4 s | 9,7 und 9,8 s |
| erster Besuch, Garten da nach | 65,6 und 67,0 s | 39,1 und 37,5 s |
| zweiter Besuch, Shader-Schritt | 21,2 und 18,2 s | 8,1 und 7,1 s |
| zweiter Besuch, Garten da nach | 44,3 und 44,4 s | 30,3 und 31,1 s |
| ein Bild, von der Software-Grafik gezeichnet | 508 bis 532 ms | 440 bis 461 ms |

Danach fielen noch zehn Programme weg (gleicher Text unter eigenem Schlüssel). Im Lauf 51283001088 dauerte der Shader-Schritt damit beim zweiten Besuch 3,4 s und beim dritten 2,8 s, der Garten war nach 22 und 20 s da.
Vermutlich passen jetzt fast alle in den Programmspeicher von Chrome; bewiesen ist das nicht (anderer Rechner als bei der Tabelle).

Die letzte Zeile sagt nichts über Falkos Laptop in Millisekunden, aber die Software arbeitet dieselben Befehle ab, die eine Grafikkarte bekäme: Je Bild sind es rund 13 % weniger.

Mit den anderen Themen von V25b gemischt (Lauf 51285536119): Shader-Schritt 27,8 → 10,6 s und 16,2 → 6,8 s, Garten nach 55 → 34 s und 34 → 27 s, 139 Programme. Ein Bild kostet dort 473 bis 480 ms, live 481 bis 493: Das Neue aus
V25 braucht den Gewinn je Bild fast auf.

Ein übliches beleuchtetes Programm brauchte dort 450 ms, alle 191 nacheinander 67,5 s, zu viert nebeneinander 32 s. Woran das lag (Lauf 51268850250):

| Teil eines üblichen beleuchteten Programms | Anteil |
|---|---|
| Schatten in der Ferne (zwei Kacheln) | 23 % |
| Schatten der Hügel | 16 % |
| Himmelslicht | 13 bis 30 % |
| Lampenschleife | 12 bis 20 % |
| naher Sonnenschatten | 10 % |
| Schatten der Figuren | 9 % |
| Vertex-Teil | 1 % |

Vier Vermutungen haben sich dabei **nicht** bestätigt: Die Hinweise „X3595“ des Übersetzers kosteten keine Zeit (67,5 s mit und ohne sie). Eine Lampenzahl, die erst zur Laufzeit feststeht, bringt dem Übersetzer nichts.
Und den Text um die abgeschalteten Zweige zu kürzen (55 % davon) lohnt nicht: Ein schon bekanntes Programm braucht mit und ohne sie 11 bis 16 ms.
Und die 45 ersten Programme zum Schluss noch einmal zu machen, damit der Browser sie sicher behält, brachte nichts (zweiter Besuch 4,6 s mit, 3,4 s ohne) – wieder ausgebaut.

Woher 189 → 137 Programme kommen: 13 verwitterte Hölzer, Bleche und Steine unterschieden sich nur in Zahlen, die im Text standen (jetzt Uniforms: `uGrime`, `uSvDim` in `core/assets.js`); ein Zehntel waren Zwillinge für ein- und
zweiseitige Flächen; 15 hatten denselben Text unter eigenem Schlüssel. Was jetzt noch getrennt ist, unterscheidet sich wirklich (Farben je Eckpunkt, Instanzen, Bilder).

## Noch offen

- Rechenzeit der Seite je Bild in V25b neben V24: im Mittel +4 %, im fertigen Garten abends +37 % (12,3 → 16,8 ms).
- **Nachmessen am echten Laptop**, mit eingeschaltetem Bildschirm und dem Fenster im Vordergrund. Die 49 s vom Morgen (V23c) entstanden bei dunklem Bildschirm. Für unsichtbare Seiten streckt Chrome jede kleine Wartezeit auf eine Sekunde; vermutlich war das ein großer Teil davon.
- Vor dem ersten Shader liegt jetzt der größere Teil des Starts: das Laden und Bauen der 836 Module (auf dem Windows-Rechner beim zweiten Besuch 16 von 31 s). Am teuersten: Bäume, Bungalow, Atelier, Gewächshaus, Fahrzeuge.
- Den Planer öffnen kostet einmal 0,2 bis 0,4 s am Stück (Umbauten, Schatten am Boden, Maßlinien, Leiste).

## Am Laptop messen

`tools/pruef/fluss_laptop.js`: Bildschirm an, Fenster im Vordergrund, Seite öffnen, warten, bis der Garten da ist, die ganze Datei in die Konsole einfügen (F12) und 90 Sekunden nichts anfassen. Danach
`copy(JSON.stringify(FLUSS.ergebnis))`. Sechs Stellen: vom Tor zu Fuß, zwischen den Häusern, im Bungalow, über die Wiese, abends, im Planer. Zu jeder: Bildabstand (Mittel, 95 %, längstes), Rechenzeit der Seite je Bild, davon
Zeichnen, Zeit der Grafikkarte (wo der Browser sie nennt), Zeichenaufrufe, Dreiecke, Rechenstücke über 50 ms, die teuersten Takte der Welt, neue Programme mit Namen, Speicher. Dazu die Startzeiten aus dem Ladeprotokoll und was der
Übersetzer an den Shadern bemängelt. Es geht ab V22h, stellt den Speicher des Browsers zurück und bricht nach einer Sekunde ab, wenn der Bildschirm aus ist (unter 20 Bilder je Sekunde); der Entwurf wird nicht angefasst.

## Tests

- `viz3/test/natur_fluss.py` benutzt dieselbe Messdatei auf GitHub. Dort zeichnet der Prozessor, darum zählen Aufrufe, Dreiecke, Rechenzeit der Seite und lange Stücke. `:zahlen` (Budget), `:vergleich` (neben den Ständen aus
  `viz3/extra/natur-fluss/basis.txt`), `:bilder` (fünf Ansichten, zwei Stufen, neben dem Stand davor), `:programme` (Programme nebenher; der Testbrowser kann das nicht, der Test spielt es nach), `:entsteht` (der Garten vom Haus nach
  außen, drei Bilder unterwegs, am Ende derselbe wie in einem Zug; dann der nächste in drei Stufen), `:stehen` (vom Klick bis der Garten steht: jedes Rechenstück über 60 ms mit seinen Verursachern; alle zehn Gärten und ihre Dinge im
  Faden und auf der Seite gerechnet), `:verdeckt` (Start in einem Tab, den niemand sieht), `:profil`, `:wer`, `:laptop`.
- `viz3/test/natur_direct3d.py` läuft nur unter Windows, siehe `natur-fluss-direct3d.md`.

## Für den Lead

- Schalter, falls etwas auffällt: `?noprogramme` (alle Programme vor dem ersten Bild, wie früher), `?noladetakt`, `?nowerte`, `?nobuendelplan`, `?noinstanzen` (V26), `?nobuendelfern`.
- Fremde Dateien mit kleinen Eingriffen (Marke `v25-fluss`): `bewuchs/bw_halm.js`, `bewuchs/bw_blume.js`, `bewuchs/bw_ferne.js`, `core/head.js`, `core/assets.js`, `core/detail.js`, `core/matrizen.js`, `foto/schatten_glsl.js`, `garden/baum_licht.js`, `garden/grass.js`, `gbau/gb_3d.js`,
  `gbau/gb_buendel.js`, `gbau/gb_modus.js`, `gbau/gb_staude.js`, `gg/gg_dinge.js`, `gg/gg_fertig.js`, `gg/gg_ideen.js`, `gg/gg_rahmen.js`, `gplan/gplan_3d.js`, `render/farb_buendel.js`, `render/render.js`, `render/werte.js`,
  `render/zmerge.js`, `boot/boot.js`, `boot/laden_shader.js`, `build.py`.
- Wer ein eigenes Licht schreibt, das von hinten durchscheint (`#define RE_Direct …`), setzt dazu `#define PAV_DURCH` – sonst bekommt es auf der abgewandten Seite keine Sonne mehr.
- Wer Materialien nach ihrem Programmschlüssel gruppiert: Innenlicht (`userData.svDim`) und Verwitterung (`userData.grime`) stehen nicht mehr darin.

## V27a: Gebäude der Nachbarn und Häuser ringsum richtigstellen (`nachbarn`)

Falko, 23.12.2026: „auch die Gebäude auf den Nachbargrundstücken möchte ich bewegen können. Die müssen nicht so ausgefeilt sein, die Bewegungen, aber zumindest minimale Korrekturen.“

- **Was geht:** 19 nahe Gebäude (Hubert: 15, Ronald: 4) und 54 Häuser bis 250 m: im Vogelblick oder im Plan anklicken, ziehen, Pfeiltasten (10 cm), R (1°, mit Umschalt 5°), Entf oder „Steht nicht (mehr)“,
  „Zurück zum Grundstand“, Rückgängig. Es heißt immer „so steht es wirklich“ (`site.heute.ding['nb-…' | 'haus:' + n]`), nie Entwurf, keine Kosten, kein Abreißen.
- **Wie:** Die nahen sind Dinge von heute mit `nachbar: true` (`garden/heute_reg.js`, `hausNB` in `garden/hof_hubert.js`), die Häuser werden es, sobald man sie trifft oder der Planstand sie nennt. Sie bleiben in den
  Netzen, die sie mit anderem teilen (`userData.nbT` aus `render/zmerge.js`, `b.dach` aus `world/village.js`, `b.teil` aus `gebaeude/gebaeude.js`). `gbau/gb_fernhaus.js` (GBHAUS) verschiebt nur ihre Ecken darin und lädt
  nur dieses Stück neu hoch. Mit gehen: Kollider, Modelle darin, Umriss (`SITE.neigh`), Autowände (`WCOL.stelleWand`), Huberts Werkbänke und Hütten (`HOF`), Fenster und Stufen der Hallen, Zaun und Kästen am Haus
  (`VNEAR.neu`), Haustür und Innenplan (`HAEUSER.neu`); unter dem Gebäude wächst kein Gras.
- **Kosten:** Garten von heute gegen V26 (Lauf 51390752469): Garten 544 → 544 Zeichenaufrufe, Blick zum Hof 326 → 328, Wiese 531 → 530, Vogelblick 564 → 555, Vogelblick auf den Hof 598 → 598; Bild gleich.
- **Bleibt fest:** die alte Schule mit ihrem Türmchen (215) und das Haus mit den Sachen der Dorfmitte an der Wand (240): `world/village_props.js` hat sie nur für diesen einen Platz gebaut. Zäune, Schotter und Huberts Auto
  gehören zu keinem Gebäude und bleiben liegen.
- **Prüfen:** `PAV_MEHR=<voller dist-Ordner> node viz3/test/nachbau/nachbarn.mjs` (ohne Browser, zwei Starts), `viz3/test/natur_nachbarn.py` (echte Maus, Bilder; `aufrufe`: neben dem Stand aus `basis.txt`).
