# Garten gestalten – echtes Aussehen am Laptop (feat/garten-echt)

Falko, 15.12.2026, nach dem Ausprobieren von V20u–V21f am Laptop (Dell Latitude 7290, Onboard-Grafik – Grafikstufe „mittel“ oder
„schnell“): **„Sieht nicht echt genug aus“.** Bisher hatte niemand den Gartenmodus auf diesen Stufen angesehen; die Bilder der letzten
Tage sind auf „hoch“ entstanden. Auftrag: `docs/plans/auftraege/garten-echt.md`.

## Stand

- 16.12. 00:10 – Befund mit Bildern (unten), erste Verbesserung gepusht: Geplantes sitzt auf dem Boden (grün, Lauf 49673965827,
  vom Lead übernommen).
- 16.12. 05:40 – Block 2: der Rasen von oben, der Schattenkasten im Vogelblick, die Pflanzen des Gartenplaners (unten, 4).
- 16.12. 02:00 – zweite: der Garten von heute sitzt genauso (Gebäude und Bäume im Gartenmodus); runde Kiesbetten laufen flach aus;
  mit `kern/garten-b` zusammengeführt – grün, Lauf 49688818412 (02c69b090: garten_echt 21/21 auf „mittel“ und „schnell“, alle
  Nachbarn grün).
- 23.12. – E4.7: die Hecke wird zur Blattwand – Füllsträucher im dichten Gürtel zwischen den Hauptsträuchern,
  ruhigere Höhen (2,6–3,4 m), höchstens 30 % mehr Sträucher; Test `viz3/test/garten_hecken.py` (zwei Bilder, Abschnitt 5).

## Wie hingeschaut wurde

`viz3/test/garten_echt_blick.py` richtet einen Garten ein, wie Falko es tut – die fertige Ecke „Feierabendplatz“ (Laube mit Veranda,
Feuerstelle, Staudenbeet, Holzlager), ein rotes Gartenhaus, ein Pultdachhaus, Staketenzaun mit Gartentor, Schnitthecke, Gartenteich
mit Bank, Hochbeet, Gemüsebeet, Sitzplatz, acht geplante Pflanzen; ringsum der Bestand – und macht je Stufe 22 Bilder: Plan (ganzer
Garten, nah), Vogelblick (ganzer Garten, Feierabendplatz, Teich), zu Fuß in Augenhöhe (Laube, Feuerstelle, Teich, Zaun, Wand aus der
Nähe, rotes Haus), 13:00 und 19:30 Uhr am 1. Juni, bei Sonne („klar“) und unter grauem Himmel („bedeckt“).

**Wichtig für jeden, der Bilder beurteilt:** der Testbrowser hat keine Grafikkarte. Ohne Grafikkarte nimmt die Seite auf *jeder* Stufe
eine Schattenkarte von 1024² mit hartem Filter und lässt die Schatten in der Ferne weg (`render/render.js` `GLINFO.soft`,
`foto/schatten_glsl.js`). Das Skript ersetzt deshalb vor dem Laden den Namen des Renderers (wie „Intel UHD Graphics 620“); die Stufe hat
dann ihre eigene Schattenkarte, den weichen Filter und die fernen Schatten – so, wie der Laptop sie zeichnet. Ohne das zeigen
Testbilder von „hoch“ und „mittel“ dasselbe wie „schnell“.

## Was die Stufen verlieren (aus dem Code, im Test nachgemessen)

| | hoch | mittel | schnell |
|---|---|---|---|
| Bild in Ruhe (Pixel je CSS-Pixel) | bis 1,5 (auf dem Laptop bei 100 % Skalierung: 1) | 1 | **0,8** – gerechnet wird aber mit 1 (siehe „Für den Lead“ 2) |
| Schattenkarte der Sonne (±16 m um den Blickpunkt) | 4096² (0,8 cm je Texel) | 2048² (1,6 cm) | 1024² (3,1 cm) |
| Schatten in der Ferne (±96 m, ±640 m) | an | an (halbe Größe) | **aus** |
| Umgebungsverdeckung (N8AO) | „Medium“ | „Performance“ | **aus** |
| Bewuchs: Detailstufen, kleine Dinge | voll | näher gröber (0,8 / 0,75) | 0,6 / 0,55 |
| Texturen, anisotrope Filterung (8×), Tonwert (AgX), Kantenglättung (SMAA) | gleich auf allen Stufen | | |
| in Bewegung | eigene, kleinere Auflösung ohne Verdeckung und Kantenglättung – auf allen Stufen | | |

## Befund: was zuerst „Modell“ sagt (nach Wirkung, Stufen „mittel“ und „schnell“)

1. **Nichts sitzt auf dem Boden, sobald die Sonne nicht scheint.** Steht eine Wolke vor der Sonne oder ist der Himmel grau (das
   Wetter kommt aus echten Daten – schon bei „heiter“ steht oft eine Wolke davor: dann fällt das direkte Licht auf 7 %), wirft
   nichts einen Schatten, und der Rasen läuft gleich hell bis an jede Wand: Häuser,
   Hochbeete, Bänke, Hecken, Bäume stehen wie aufgeklebt. Auf „mittel“ zeichnet die Umgebungsverdeckung nur eine feine Linie, auf
   „schnell“ gar nichts. In der Wirklichkeit ist der Boden unter und dicht an allem dunkler – er sieht weniger Himmel.
   Bilder: `out/garten_echt_blick/mittel-bedeckt/vogel_teich_13.jpg`, `fuss_haus_13.jpg`, `vogel_ganz_13.jpg`.
2. **Im Vogelblick über den ganzen Garten (so beginnt der Modus) enden die Schatten 16 m um den Pavillon.** Die Schattenkarte der Sonne
   deckt im Vogelblick immer nur ±16 m; auf „schnell“ steht dahinter alles ohne Schatten (die halbe Ansicht), auf „mittel“ und „hoch“
   kommen dort die groben fernen Kacheln. Im Plan wächst der Kasten mit dem Ausschnitt – im Vogelblick nicht.
   Bild: `out/garten_echt_blick/schnell/vogel_ganz_13.jpg` neben `mittel/vogel_ganz_13.jpg`.
3. **Auf „schnell“ ist das stehende Bild unscharf, ohne dass es etwas spart.** Das Bild wird in voller Größe gerechnet und dann auf
   80 % verkleinert angezeigt (der Composer behält seine Größe, nur die Leinwand schrumpft).
4. **Der Rasen ist von oben eine gleichmäßig helle, gelbgrüne Fläche** – ohne Flecken, Mähspuren, Trittstellen; im Vogelblick das
   halbe Bild. (Gehört nicht zu diesem Auftrag: Rasen und Jahreszeiten hat der Agent `jahr`, den Boden der Lead.)
5. **Kleinigkeiten an Geplantem:** der Rand runder Kiesflächen (Feuerstelle) ist eine senkrechte Kante mit verschmiertem Bild; weiße
   Leisten und Fensterrahmen sind glatte Farbflächen; Geplantes ist fabrikneu (dafür gibt es „Alter“). Bretter, Schindeln, Kies,
   Wasser, Hecke halten auf „mittel“ und „schnell“, was sie auf „hoch“ zeigen (gleiche Texturen, gleiche Filterung) – da geht nichts
   verloren.

## Was neu ist

### 1 Geplantes sitzt auf dem Boden (`gbau/gb_echt_rein.js`, `gbau/gb_echt.js`)

Unter und um jedes geplante Ding, das steht, liegt ein **weicher Schatten auf dem Boden**:

- unter einem Haus dunkel (man sieht es im Spalt über den Fundamenten), an der Wandlinie etwa zwei Drittel davon, nach gut einem
  Meter ausgelaufen; unter einem Dach auf Pfosten heller, unter den offenen Latten einer Pergola nur ein Hauch;
- eng am Fuß von allem, was auf dem Boden steht: Pfosten, Hochbeet, Badezuber, Regentonne, Stufe, Sitzklötze und Steine der
  Feuerstelle, Heckenkörper; flacher unter dem, was dicht über dem Boden hängt (Holzdeck, Sitzfläche einer Bank);
- **nichts** unter dem, was selbst der Boden ist: Kies- und Plattenflächen, Beete, Rasen, Wiese, Mulchweg, Teich, Bachlauf;
- **tiefer unter grauem Himmel als in der Sonne** (dort tun die Schlagschatten die Arbeit, der Himmel liefert nur einen Teil des Lichts).

Er bewegt sich mit dem Ding (Ziehen, Drehen), verschwindet mit ihm („Vorher | Nachher“, Jahresregler, „Aufbau zeigen“) und wird nie
gegriffen: ein Klick auf den Rasen neben dem Haus bleibt ein Klick auf den Rasen.

### 2 Der Garten von heute sitzt genauso (`gbau/gb_echt.js` `heute`)

Solange „Garten gestalten“ läuft, haben auch die **Gebäude von heute** (Bungalow, Holzhaus, Garage, Werkstatt, Waschhaus; Carport als
Dach auf Pfosten, Gewächshaus als Glashaus) und die **Bäume** ihren Schatten am Boden: um jedes Gebäude wie um ein geplantes Haus,
unter jeder Krone ein weicher runder Fleck (je größer und niedriger die Krone, desto dunkler), am Stammfuß ein kleiner dunkler. Ein
geplantes Haus mit Bodenschatten neben einem Bungalow ohne hätte sonst andersherum falsch ausgesehen.

- Er folgt dem Entwurf: ein versetztes Gebäude nimmt ihn mit, ein weggenommenes oder ein gefällter Baum hat keinen mehr, ein
  richtiggestellter Baum hat ihn am richtigen Platz (die Liste ist `GPLAN.site()`).
- Er folgt der **Jahreszeit**: unter kahlen Kronen (Winter) nur noch ein Drittel.
- Nicht am Pavillon – sein Boden trägt gebackenes Himmelslicht. Nicht außerhalb des Gartens (Nachbarhäuser, Dorf).
- Mit „Beenden“ ist er weg; vor dem Modus läuft nichts.

### 3 Runde Kiesbetten laufen flach aus (`gbau/gb_3d.js`, markiert)

Das Kiesbett der Feuerstelle hatte einen senkrechten, 4 cm hohen Rand, auf dem das Kiesbild zu Streifen verschmiert war. Es läuft
jetzt in einer flachen Schulter (8 cm) aus – Kies, der am Rand liegt.

### 4 Block 2 (16.12. früh): der Rasen von oben, der Schattenkasten im Vogelblick, die Pflanzen des Gartenplaners

- **Der Rasen von oben ist nicht mehr eine Farbe** (`garden/rasen_echt.js`, rein; einmal beim Laden in das Übersichtsbild des
  Bodens gemalt – `garden/env.js`, eine markierte Stelle nach der Füllung des Gartens): trockenere und sattere Stellen von 2–6 m
  (etwa eine je 9 m²), dunkler und satter unter jeder bleibenden Krone und in einem Streifen am Bach, heller und gelber auf dem
  Trampelpfad vom Tor am Pavillon vorbei zur Werkstatt (unterbrochen, mal deutlicher, mal kaum) und vor den Türen (Holzhaus,
  Gewächshaus, Bungalow, Waschhaus, Pavillon, Werkstatt, Carport). Von oben (Plan, Vogelblick ab etwa 25 m) zeigt der Boden genau
  dieses Bild; aus der Nähe ändert es die Helligkeit des Rasenfotos nur ein wenig (±5 %). Keine neue Textur, kein neues Programm,
  nichts je Bild; eigene Zufallszahlen (die gemeinsame Folge der Seite verschiebt sich nicht). `?noecht`: wie vorher.
- **Der Schattenkasten der Sonne im Vogelblick wächst mit der Entfernung** (`GBECHT.kasten(r)`, `game/game.js` eine markierte
  Zeile): ±0,7 × Entfernung in Stufen von 8 m, 16–64 m. Über dem ganzen Garten (68 m, so beginnt der Modus) ±48 m statt ±16 m – auf
  „schnell“ hat jetzt das ganze Bild Schatten. Nah (bis 23 m) wie bisher. Beim Drehen um den Blickpunkt bleibt der Kasten stehen
  (keine neue Schattenkarte dafür), beim Zoomen von 68 auf 20 m springt er viermal. `?noecht`: 16 m wie vorher.
- **Die Bäume und Sträucher des Gartenplaners** haben ihren Bodenschatten wie die Bäume von heute (Größe im gezeigten Jahr,
  `GPLAN.info`), ein Netz für alle, verborgen mit ihnen („Vorher“, Schalter des Planers).

Kosten Block 2 (Lauf 49718035411, im Testbrowser wie auf einer Grafikkarte):

| | Bild | Schattenkarte, wenn sie neu gezeichnet wird | Programme, Texturen |
|---|---|---|---|
| Rasen von oben | gleich (dieselben Aufrufe und Dreiecke) | gleich | 0 neue; das Übersichtsbild war schon da (3072² auf dem Laptop) |
| Kasten ±48 m statt ±16 m, „mittel“ | gleich (1 350 Aufrufe, 2,0 M Dreiecke) | 669 statt 399 Aufrufe, 0,94 statt 0,57 M Dreiecke (+68 %) | 0 |
| dasselbe, „schnell“ | gleich (1 330, 1,93 M) | 663 statt 394, 0,92 statt 0,54 M (+69 %) | 0 |
| Pflanzen des Gartenplaners (zwei Apfelbäume) | +1 Aufruf, +44 Dreiecke | 0 | 0 |

Die Schattenkarte wird nicht in jedem Bild gezeichnet, sondern nur, wenn sich etwas ändert (die Sonne weiterwandert, etwas Neues
steht, der Kasten springt). Ein solches Bild kostet im Vogelblick über dem ganzen Garten jetzt rund 15 % mehr Dreiecke (Bild und
Karte zusammen: 2,9 statt 2,5 M); im Mittel über die Zeit weit unter einem Prozent. Nicht gemessen: die Zeit dafür auf dem Laptop und
die Malzeit beim Laden (einige hundert weiche Flecken auf das Übersichtsbild, einmal).

Bilder („mittel“, 1. Juni 13 Uhr, Sonne; vorher = `?noecht`), in `docs/features/garten-echt/`:
`mittel_plan_ganz_vorher.jpg` / `_nachher.jpg`, `mittel_plan_nah_vorher.jpg` / `_nachher.jpg`,
`mittel_vogel_ganz_vorher.jpg` / `_nachher.jpg`.

### 5 Die Hecke wird zur Blattwand (`garden/trees.js` `hedges`, E4.7)

Der dichte Gürtel (Norden, Süden, Südwest) trägt zwischen den Hauptsträuchern niedrigere Füllsträucher (1,6–2,4 m) bei
ruhigeren Höhen (2,6–3,4 m), gedeckelt auf höchstens 30 % mehr Sträucher (20 % in `trees.js`); eigener Zufallszähler, damit die
Bäume danach an ihren Plätzen bleiben.

## Technik

| Datei | Inhalt |
|---|---|
| `gbau/gb_echt_rein.js` (neu, rein) | `GBECHTREIN`: `decke(B)` – aus den Teilen eines gebauten Dings (`GBBAU.build`), was den Boden deckt: Rechtecke und Scheiben mit Gewicht, *nah* (steht auf dem Boden oder hängt bis 70 cm darüber) und *weit* (Haus: Dachumriss; Dach auf Pfosten; hohe Dinge); `feld()` – beides auf ein Raster gemalt (8–40 cm, etwa 600 Zellen je Ding) und zweimal gemittelt; `netzVon()` – zwei Lagen Dreiecke: die enge auf dem Boden (4,5 cm), die weite eine Handbreit darüber (14 cm); `bestand()` – dasselbe für Umrisse und Bäume von heute |
| `gbau/gb_echt.js` (neu) | `GBECHT`: `sitz(group, B)` hängt das Netz als Kind in die Gruppe des Dings, `weg(group)` gibt die Geometrie zurück; `heute()` baut das eine Netz für den Garten von heute; `schalte(an)` zum Vergleichen; `S` (Zahlen); `?noecht` |
| `gbau/gb_3d.js` (drei markierte Stellen `// garten-echt`) | in `add()` nach den Netzen des Dings: `window.GBECHT.sitz(group, B)`; in `drop()`: `window.GBECHT.weg(L.group)`; in `geoOf()`: die Schulter flacher runder Betten |

- **Kein neues Shader-Programm.** Das Material ist eine Kopie des weichen Bodenschattens der Figuren (`npc/npc.js` `BLOBM`: derselbe
  Shader-Text, also dasselbe Programm; im Test gezählt: 180 → 180 auf „mittel“, 172 → 172 auf „schnell“). Der Shader kennt nur „dunkel
  in der Mitte, zum Rand aus“ – die Texturkoordinate jedes Rasterpunkts sagt, wie weit „draußen“ er liegt; so zeichnet ein Programm
  für runde Flecken jede Form. Ohne Figuren in der Szene gibt es keinen Schatten (nie ein neues Programm).
- **Kein Takt.** Gebaut wird, wenn ein Ding gebaut wird (0,2–0,6 ms je Ding; ein Haus beim ersten Mal bis 10 ms) bzw. wenn der Modus
  beginnt und sich der Bestand ändert. Wie dunkel, folgt dem Sonnenlicht in dem Augenblick, in dem ohnehin ein Bild gezeichnet wird
  (`onBeforeRender` des ersten Netzes im Bild: eine Division).
- **Warum zwei Lagen:** ein flaches Bild am Boden ließ die Halme des Rasens hell – zu Fuß sah man an der Wand nichts. Die weite Lage
  liegt 14 cm über dem Boden: was darunter steht (Halme, Sockel, Fundamentsteine), liegt von oben und aus Augenhöhe gesehen im Schatten.
- **Warum Kind der Gruppe:** so stimmen Bewegung und Sichtbarkeit von selbst. Wer die Kinder einer Gruppe durchgeht
  (`gg_aufbau`, `gg_einrichten`, `gg_projekte`, `gg_griff`), trifft auf ein Netz mehr: es hat kein Holz-Material (wird nicht
  vergraut), `raycast` ist leer (wird nicht gegriffen), und es wird mit den anderen Kindern verborgen und gezeigt.
- Der Schatten ist nicht aus Licht gerechnet, sondern aus Deckung – eine Näherung der Himmelsverdeckung (an einer Wand sieht der
  Boden den halben Himmel; in der Entfernung der Wandhöhe noch ein Siebtel weniger).

## Kosten (Stufe „mittel“, 1280 × 760; Software-Grafik – deshalb Zeichenaufrufe und Dreiecke, keine Zeiten)

Gemessen in `viz3/test/garten_echt.py` (Lauf 49688818412, je Ansicht dasselbe Bild ohne und mit; fünf geplante Dinge –
Gartenlaube, Hochbeet, Bank, Hecke, Pergola – und der Garten von heute mit 11 Gebäuden und 26 Bäumen):

| | Zeichenaufrufe | Dreiecke im Bild | Schattenkarte | Shader-Programme |
|---|---|---|---|---|
| je geplantes Ding | +1 | +800 … +1 700 (Laube 1 630, Hochbeet 1 322, Bank 822, Hecke 1 704, Pergola 1 342) | 0 | 0 |
| der Garten von heute | +1 | +14 936 | 0 | 0 |
| zusammen, „schnell“ (Plan · zu Fuß · Vogelblick · steil) | 414→420 · 566→572 · 557→563 · 255→261 | 0,94→0,97 M · 1,42→1,44 M · 1,25→1,27 M · 1,00→1,03 M | 630 · 291 · 301 · 301 (gleich) | 172 → 172 |
| zusammen, „mittel“ (Plan · zu Fuß · Vogelblick · steil) | 423→429 · 605→611 · 571→577 · 268→274 | 1,04→1,06 M · 1,66→1,69 M · 1,46→1,48 M · 1,08→1,10 M | keine Aufrufe der Schatten (die Unterschiede dort sind fällige ferne Kacheln) | 190 → 190 |

Im eingerichteten Garten (`garten_echt_blick`, 14 geplante Dinge): 10 Schatten mit 13 246 Dreiecken plus 14 936 für den Garten von
heute – unter 2 % der Dreiecke eines Bilds (1,5–1,9 M) und 11 von 600–1 400 Zeichenaufrufen. Bauen: 0,2–0,6 ms je Ding, der Garten
von heute 5–15 ms (Software-Grafik im Testrechner; beim Start des Modus, beim Wechsel des Tags und wenn sich der Bestand ändert).

- Speicher: je Ding zwei kleine Puffer (Orte, Texturkoordinaten) und ein Index – zusammen unter 40 kB; keine Textur.
- Auf dem Laptop nicht gemessen (hier gibt es nur Software-Grafik). Zu erwarten: nichts Spürbares – flache, ungefüllte Dreiecke ohne
  Textur, ein Programm ohne Licht; durchsichtig gezeichnet wird nur, was man vom Boden sieht.

## Bilder (vorher / nachher, dieselben Ansichten)

Für Falko (Stufe „schnell“, grauer Himmel, 1. Juni 13 Uhr – je dasselbe Bild ohne und mit; `docs/features/garten-echt/`):

| Ansicht | vorher | nachher |
|---|---|---|
| Vogelblick auf Gartenlaube, Pergola, Bank, Hochbeet | `schnell_grau_vogel_ohne.jpg` | `schnell_grau_vogel_mit.jpg` |
| zu Fuß vor der Laube | `schnell_grau_fuss_ohne.jpg` | `schnell_grau_fuss_mit.jpg` |
| steil von oben (Laube, Bank, Hochbeet, Bäume) | `schnell_grau_steil_ohne.jpg` | `schnell_grau_steil_mit.jpg` |

Weitere Bilder (Artefakte der Läufe, nicht eingecheckt): `out/garten_echt/<stufe>/a_*_ohne|mit.jpg` (dazu `b_*_sonne_*` bei Sonne),
der ganze eingerichtete Garten je Stufe und Wetter `out/garten_echt_blick/{hoch,mittel,schnell,mittel-bedeckt}/*.jpg`, die beiden
Vorschläge an den Lead `out/garten_echt_blick/schnell-vorschlag/*.jpg` (Lauf 49688818412: das Bild in 1280 statt 1024 Pixeln
Breite ist deutlich schärfer; den weiteren Schattenkasten zeigt das Mittagsbild nicht deutlich – die Sonne steht hoch, eine Wolke
halb davor; im Lauf zeichnete die Schattenkarte 769 statt 398 Aufrufe).

## Geänderte Tests

Keine bestehende Prüfung geändert.

## Noch offen

- **Schatten im Vogelblick und die Schärfe auf „schnell“** brauchen je eine Zeile in Dateien des Leads – siehe „Für den Lead“ 1 und 2.
  Was sie bringen, zeigen die Bilder `out/garten_echt_blick/schnell-vorschlag/` (von Hand gesetzt).
- **Der Rasen** (Befund 4) ist das Nächste, was „Modell“ sagt: von oben eine Fläche ohne Flecken. Vorschläge unten („Für den Lead“ 4).
- Geplante Pflanzen des Gartenplaners (`gplan/gplan_3d.js`) und die Sträucher des Bewuchses haben keinen Bodenschatten; eine
  Wildobst-Hecke hat ihn (aus der Liste ihrer Sträucher).
- Der Bodenschatten liegt waagerecht auf Höhe des Dings (der Garten ist im Modell eben); am Bachgraben schwebt er über der Böschung.
- Geplantes auf einem Holzdeck: der Schatten liegt unter den Dielen (unsichtbar).
- Weiße Leisten und Fensterrahmen bleiben glatte Farbflächen (Befund 5) – ein Brettbild darauf brächte Fugen an falsche Stellen.
- Nicht auf dem echten Laptop gesehen: alle Bilder stammen aus dem Testbrowser (Software-Grafik mit den Einstellungen der Stufe).

## Tests

- `node --test viz3/test/unit/garten_echt.test.mjs` (8, in `tools/check.sh`): Abklingen und Umkehrung; Haus (dunkel darunter, zwei
  Drittel an der Wand, aus nach zwei Metern, kein Ring); Flächen ohne Schatten; Zuber, Hochbeet, Hecke, Pavillon, Pergola, Deck, Bank;
  Feuerstelle; jeder Typ des Katalogs (höchstens 2 400 Dreiecke, zwei flache Lagen, nichts weit draußen); große Häuser und lange
  Hecken; der Garten von heute (gedrehte Umrisse, kahle Bäume, Hang, Dach auf Pfosten).
- `viz3/test/garten_echt.py` (Argument `mittel` | `schnell`, im Browser wie auf einer Grafikkarte): Stufe und Schattenkarte; aus = kein
  Schatten; ein Netz je stehendem Ding, keins für Flächen; kein neues Programm; wirft keinen Schatten, schreibt keine Tiefe; Dreiecke;
  Kosten in vier Ansichten; der Rasen einen halben Meter vor der Wand dunkler, drei Meter davor unverändert; nie gegriffen; zieht mit;
  „Vorher | Nachher“; setzen und wegnehmen hinterlässt nichts; neu gebaut = wieder einer; grau tiefer als sonnig; der Garten von heute
  (ein Netz, einmal gebaut, Winter heller, mit „Beenden“ weg); 16 Texturen.
- `viz3/test/garten_echt_blick.py` – die Bilder je Stufe und Wetter (kein Urteil, nur: jede Ansicht gezeichnet, Stufe wie verlangt).
- Themenliste `viz3/extra/garten-echt/tests.txt`: dazu die Nachbarn `gartenbau`, `garten_aufbau`, `garten_stile`, `garten_teich`,
  `garten_korn`, `garten_flott`, `garten_tempo`, `garten_bilder`, `garten_innen_ein`, `garten_listen_jahr`, `garten_griff`.

## Für den Lead

1. **(erledigt in Block 2, mit Erlaubnis des Leads)** **Schatten im Vogelblick: der Kasten der Sonne so weit, wie der Blick reicht** (`viz3/src/game/game.js`, in `physics()`,
   die Zeile für die Modellansicht). Heute deckt die Schattenkarte im Vogelblick immer ±16 m; der Modus beginnt aber 68 m entfernt
   über dem ganzen Garten (83 m lang). Auf „schnell“ (ferne Schatten aus) steht dann die halbe Ansicht ohne Schatten, auf „mittel“
   kommen dort die groben Kacheln (19 cm je Texel, kleine Dinge fehlen). Im Plan wächst der Kasten schon mit dem Ausschnitt.

   ```diff
   -    } else sunFollow(P.tgt[0], P.tgt[1]);
   +    } else sunFollow(P.tgt[0], P.tgt[1], THREE.MathUtils.clamp(P.r * 0.7, 16, 64)); // garten-echt: from far the sun's shadow box covers what the Vogelblick shows
   ```

   Bis 23 m Entfernung bleibt alles wie bisher (±16 m). Bei 68 m: ±48 m – auf „schnell“ 9 cm je Texel, auf „mittel“ 5 cm; ein
   Bildpunkt deckt dort 10 cm, die Schatten sind also nirgends gröber als das Bild. `sunFollow` rundet auf 4 m und zeichnet die Karte
   nur neu, wenn sich die Stufe ändert (wie beim Zoomen im Plan). Vorsichtiger: nur im Gartenmodus
   (`window.GBAU && GBAU.on ? … : 16`). Bild dazu: `out/garten_echt_blick/schnell-vorschlag/vogel_ganz_13.jpg` neben
   `schnell/vogel_ganz_13.jpg` (im Skript von Hand gesetzt, nicht mit dieser Zeile gebaut – `SCHATTEN` liest den Kasten aus der
   Schattenkamera, das sollte passen, ist aber so nicht getestet).

2. **„schnell“: das stehende Bild in der Größe zeigen, in der es gerechnet wird** (`viz3/src/render/render.js`, `applyTier`).
   Der Composer des stehenden Bilds bekommt seine Größe einmal beim Start (Pixelverhältnis 1) und folgt der Stufe nie
   (`RENDER.composer.setPixelRatio` ruft niemand; im Test auf „schnell“: Ziel 1280 × 703, Leinwand 1024 × 562). Auf „schnell“ wird
   also in voller Größe gerechnet und das Ergebnis auf 80 % verkleinert und vom Browser wieder gestreckt – unscharf ohne Ersparnis.

   ```diff
   -  R.setPixelRatio(OFFLINE ? 1 : T.pr);
   +  // garten-echt: the still picture is computed at the composer's own pixel ratio on every tier – a smaller canvas only blurred it
   +  R.setPixelRatio(OFFLINE ? 1 : Math.max(T.pr, RENDER.composer ? RENDER.composer._pixelRatio : T.pr));
   ```

   Bewegte Bilder behalten ihre kleinere Auflösung (`sizeMotion` rechnet weiter mit `T.pr`); nur der letzte Durchgang schreibt auf
   eine größere Leinwand. `viz3/test/softgl.py` liest `pr` – dort prüfen, ob 0,8 erwartet wird. Dasselbe andersherum auf „hoch“ mit
   dichtem Bildschirm: die Leinwand ist 1,5-fach, gerechnet wird 1-fach – „hoch“ ist dort nicht schärfer als „mittel“, nur der
   Composer müsste folgen (`RENDER.composer.setPixelRatio(T.pr)`; das kostet aber das 2,25-Fache je Bild und gehört gemessen).

3. **Zeilen und Namen:** `viz3/src/modules.txt` – Block `# feat/garten-echt` nach `gbau/gb_modus.js` (zwei Module; `gb_echt.js`
   importiert `npc/npc.js`, `gplan/gplan.js`, `garden/env.js`). Neuer `window`-Name: `GBECHT` (`S`, `sitz`, `weg`, `schalte`,
   `heute`, `material`). Kein Speicher-Schlüssel, kein CSS, keine neuen Dateien zum Laden. `gbau/gb_3d.js`: drei kleine markierte
   Stellen (`add`, `drop`, `geoOf` – Zylinder), nichts in `teichEbene` oder `drape`.

4. **(erledigt in Block 2: `garden/rasen_echt.js`)** **Der Rasen**: von oben das halbe Bild und eine Farbe. Was aus dem Gartenmodus heraus ginge, ohne den
   Rasen anzufassen: nichts Gutes – es braucht Flecken im Boden selbst (`garden/env.js` Bodenbild oder `bewuchs/bw_karte.js`):
   große, weiche Helligkeitsflecken (2–6 m), dunkler und satter im Baumschatten und am Bach, heller und gelber auf dem
   Trampelpfad Tor → Pavillon → Werkstatt und vor Türen. Die Mähstreifen gibt es schon (`garden/grass.js` `TINT`), sie erscheinen
   aber nur nach dem Mähen im Spiel.

5. **Bilder des Regals** (`tools/garten/bilder.py`): die Bilder der Bauten sind ohne Bodenschatten gerechnet. Neu rechnen ist nicht
   nötig (die Prüfung vergleicht keine Pixel); bei der nächsten Gelegenheit `--art bau,vorlage --neu`.
