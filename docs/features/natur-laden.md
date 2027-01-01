# Schneller Start (natur-laden, 23.12.2026)

**Ausgang.** Falkos Laptop (Intel-Grafik, Chrome) brauchte am 23.12. um 02:25 mit V22h **91 s** bis zum Garten; bis „Aufbau 36/56“ vergingen 64 s, und das
Ladeprotokoll sagte nicht, wofür – es behielt nur die letzten 40 Schritte.

## Was die Zeit gekostet hat

| Posten | was da geschah |
|---|---|
| **Die Welt lief beim Laden mit** | Die Bildschleife rechnete schon während des Ladens bis zu 60-mal je Sekunde die halb gebaute Welt: Nachbarn, Halme, Tiere, Autos. Die Karte des Rasens (`BODENECHT`) wurde dabei bei jeder Änderung neu gerechnet, je Mal ein bis zwei Sekunden. |
| Module | Bäume, Bungalow, Atelier, Gewächshaus, Kombi: Netze aus tausenden Teilen, alles auf einem Kern |
| Erdachtes Land | 58 000 Ecken Rauschen und 5 000 Waldkugeln, die weggeworfen wurden, sobald das echte Gelände da war |
| Zusammenlegen (`zmerge`) | jedes Teil entfaltet, kopiert, verschoben, noch einmal kopiert |
| Übersetzen der Shader | `compile()` suchte für jedes der rund 660 Materialien die ganze Szene nach Lampen ab |
| Bilder | wurden erst beim Hochladen entpackt, eines nach dem anderen auf dem Hauptthread |
| Erstes Bild | Schatten- und Bildprogramme einzeln übersetzt; vorbereitet wurde der fertige Pavillon, gezeigt der Garten von heute |
| Grafikkarte testen | bei jedem Besuch neu, davor alles für die höchste Stufe vorbereitet |

## Was jetzt gilt

- **`LADEZEIT`** (`boot/laden_zeit.js`): Summen je Abschnitt (Seite, Module, Dateien, Aufbau, Shader, Texturen, erstes Bild, Grafikkarte testen, Vorlauf), davon der
  Anteil, in dem die Seite rechnet; die teuersten Module und Aufbau-Schritte; Zahl und Größe der Dateien, wie viele aus dem Speicher kamen. Steht im
  Fehlerbericht (Menü → Hilfe), im „Protokoll“ des Ladebildschirms und in `pav-loadlog` (`z`).
- **Beim Laden steht die Welt still** (`game/game.js`). Ab der Grafikvorbereitung läuft sie höchstens ein Drittel der Zeit, kurz vor dem Öffnen rechnet
  `vorlauf()` (`boot/boot.js`, höchstens 2,5 s) fertig, was in Scheiben entsteht: Der Rasen ändert sich nicht mehr vor den Augen.
- **Der Garten von heute wird vorbereitet**, nicht der Pavillon. Dessen Bilder gehen nach dem Öffnen einzeln hoch, nur wenn die Kamera steht (`LADEBILDER.nach`).
- **`LADEBILDER`**: die nächsten Bilder entpackt der Browser neben der Seite, höchstens zehn auf Vorrat. Pixel gleich (Test). `?nobilder` schaltet es ab.
- **`LADESHADER`**: die Programme von Schatten, Umgebungsverdeckung, Farbabschluss und Kantenglättung entstehen mit den anderen. `?noshaderfrueh` schaltet es ab.
- **`LADESTUFE`**: die gemessene Grafikstufe gilt 14 Tage (hoch) oder 3 Tage (mittel, schnell), solange Grafikkarte, Bildschirmdichte und ungefähr die Fenstergröße
  gleich sind. `?stufe=neu` misst neu; die Wahl von Hand steht darüber.
- **`LADENETZE`, `laden_rundbox`**: dieselben Zahlen Bit für Bit (`viz3/test/unit/natur_laden.test.mjs`), nur ohne Umwege.
- Die gemeinsamen Zufallszahlen laufen unverändert weiter: Bäume, Gras und Blumen stehen, wo sie standen.

## Laden ohne Wegwerfdinge (V61)

Beim Suchen nach dem Speicher des Handys (`docs/features/auf-dem-handy.md`) zeigte sich, wo die Zeit beim Laden bleibt: Der Browser legte bis zum ersten Bild **8,8 GB** kleine Dinge an, die er gleich wieder wegwarf. Jedes davon kostet Rechenzeit, und auf einem Handy steht der Speicher dafür kurz doppelt da. Jetzt sind es **5,1 GB**.

| Fund | was da geschah | jetzt |
|---|---|---|
| `garden/hof_hubert.js` (2,5 GB) | Für jeden Punkt der Bodenkarte wurde jedes Haus des Nachbarn Ecke für Ecke gefragt, jede Ecke als neues Paar | je Haus eine Kiste drumherum, gefragt wird nur, wer darin liegt; ohne Paare |
| `boot/laden_ecken.js` (`LADEECKEN`) | three legt für jede Ecke eines Netzes einen Vektor an, wenn es Kisten, Kugeln und Richtungen rechnet, und kopiert ein Netz zweimal | dieselben Zahlen geradeaus aus der Reihe gerechnet, Bit für Bit gleich (`viz3/test/unit/laden_ecken.test.mjs`) |
| `garden/baum_krone.js`, `garden/stream.js`, `garden/details_haus2_netz.js` | dasselbe in eigenen Schleifen | einfache Schleifen |
| `garden/env.js` (1,1 s) | die Wege auf der Bodenmaske wurden auf der ganzen Fläche weichgezeichnet | nur in dem Kasten, in dem Wege liegen; die Maske ist gleich (Prüfsumme) |
| `build.py` `three_ohne_doppelte`, `core/detail.js` | die Zahl der Lichter wurde in jedem Zeichenprogramm in vier Durchgängen eingesetzt, und jeder Text beim Prüfen mehrmals von Kommentaren befreit | ein Durchgang, einmal je Programm |

Auf dem Chat-Rechner sank der Abschnitt „Module“ von 6,7 auf rund 5,2 Sekunden. Wie viel es auf Falkos Laptop bringt, sagt dort das Protokoll des Ladebildschirms (`LADEZEIT`).

**Wer ein Netz baut:** in Schleifen über tausende Ecken nichts anlegen, also keine `new Vector3()`, keine Paare `[x, y]`, kein Zerlegen (`const [x, y] = p`). Einmal davor anlegen, darin nur rechnen.

## Der zweite Besuch (V65)

Falko öffnet den Garten jeden Tag, und jeden Tag rechnete die Seite dieselben Bäume, Flecken und Stoffe noch einmal aus. Gemessen vom Öffnen der Adresse mit `?modus=garten` bis zu dem Moment, in dem man etwas anklicken kann.

**Wo die Zeit blieb** (späterer Besuch, Stand V64, Chat-Rechner ohne Grafikkarte, rund 21 s Arbeit der Seite):

| Posten | Sekunden | was da geschah |
|---|---|---|
| Module | 6,2 | davon Baumarten 1,1, Kleinkram an den Häusern 1,1, Wuchskarten der Wiese 0,8, Netze zusammenlegen 0,6, Trittsteine und Flecken 0,55, Rasenplätze 0,3, Kombi 0,2, Wald, Gelände, Wasser je 0,2 |
| Bilder zur Grafikkarte | 4,5 | eines nach dem anderen, erst wenn die Zeichenprogramme fertig waren |
| Zeichenprogramme | 3,4 | die Grafikkarte übersetzt, die Seite wartet und sieht zu |
| nach dem Öffnen, bis man planen kann | 2,1 | die Startseite sah alle Viertelsekunde nach, wartete 0,45 s, blendete über, flog los, und erst dann rechnete der Planer sein Licht |
| Dateien auspacken | 2,0 | 20 MB, die der Browser schon hatte, in Stücken von 64 kB durch die Seite gereicht |
| Aufbau | 1,5 | |
| erstes Bild | 0,7 | |
| Aufräumen des Browsers (in allem enthalten) | 1,5 | 6,4 GB Wegwerfdinge je Start, allein die Scheiben des Kombis 0,5 GB |

**Was jetzt anders ist**

- **Der Vorrat** (`LADEVORRAT`, `boot/laden_vorrat.js`). Was bei jedem Start gleich herauskommt, legt der erste Besuch im Browser ab: Baumarten, Flecken und Stoffe an den Häusern, Trittsteine, Muster der Maschinen, die Vorlagen im Planer. Jeder spätere nimmt es von dort, Zahl für Zahl gleich. Das sind 24 bis 32 MB, die das erste Skript der Seite liest, neben allem anderen. Ohne Platz, im privaten Fenster oder in einem alten Browser rechnet die Seite wie bisher.
- **Eine neue Fassung wirft den Vorrat nicht weg.** Zurzeit geht fast jeden Tag eine online. `boot/laden_vorrat.json` nennt zu jeder Gruppe die Quelldateien, die sie ausrechnen, `build.py` macht daraus eine Marke. Solange diese Dateien gleich bleiben, gilt das Ergebnis weiter; wird an den Bäumen etwas geändert, wachsen nur die Bäume einmal neu. Nur die Vorlagen im Planer gehören zu genau einer Fassung.
- **Der Planer öffnet sich mit der Seite** (`modus/modus.js` `vorher`, `los`). Wer „Garten planen“ will, bekommt Licht und Blick des Planers schon hinter dem Ladebild. Geht es weg, steht der Plan da, ohne Überblenden und ohne Flug. Wer beim Laden noch umwählt, findet das Licht des Spiels wieder.
- **Bilder und Zeichenprogramme nebeneinander** (`render/render.js`). Während die Grafikkarte übersetzt, gehen die Bilder des ersten Blicks hoch.
- **Netze ohne Umwege** (`boot/laden_ecken.js`, `core/assets.js`, `eztree/tree.js`, `garden/trees.js`, `garden/grass.js`, `strassen/strassen_stil.js`): dieselben Zahlen, ohne für jede Ecke etwas anzulegen.
- **Dateien am Stück** (`build.py` `three_ohne_doppelte`): Wessen Fortschritt niemand ansieht, liest der Browser selbst.
- **Beim ersten Besuch** holt ein Helfer neben der Seite die Bilder, während die Module noch laufen (`LADEBILDER.voraus`), acht auf einmal. Vorher lag die Leitung so lange still.
- **Vor dem Öffnen** wartet `vorlauf()` auf einem langsamen Rechner nicht mehr die vollen 2,5 s, wenn die Welt schon ruht.

**Was es bringt.** Gemessen auf GitHub (vier Kerne, sonst rechnet dort niemand), V64 und V65 wie veröffentlicht, immer im Wechsel, kleinster Wert aus zwei oder drei Besuchen; der mittlere liegt höchstens 0,4 s daneben, beim Handy vorher 1,9 s. Lauf 52772877179, `natur_start:messen`.

| Sekunden vom Öffnen bis zum Planen | vorher | jetzt | | davon Rechenzeit der Seite |
|---|---|---|---|---|
| späterer Besuch, Laptop | 28,8 | 22,9 | −21 % | 10,6 → 8,5 |
| erster Besuch nach einer neuen Fassung, Laptop | 28,3 | 23,3 | −17 % | 10,4 → 8,9 |
| allererster Besuch, 50 Mbit/s, Laptop | 32,2 | 27,4 | −15 % | 11,2 → 10,3 |
| späterer Besuch, Handy | 23,9 | 19,3 | −19 % | 7,7 → 6,5 |

Wo es beim späteren Besuch am Laptop herkommt: Dateien 12,6 → 8,9, Module 3,6 → 2,7, erstes Bild 2,7 → 0,7, nach dem Öffnen bis zum Planen 2,1 → 0,6. Zeichenprogramme und Bilder laufen jetzt nebeneinander und brauchen zusammen etwas länger, 5,3 → 6,7; dafür kommt das erste Bild sofort. Die Grafikkarte ist in diesem Vergleich nachgestellt (30 ms je Zeichenprogramm), die Sekunden auf einem echten Laptop sind andere.


**Schalter in der Adresse:** `?ohnevorrat` (alles neu rechnen), `?vorrat=neu` (Vorrat neu anlegen), `?spaeterplaner` (Planer wie früher nach dem Öffnen), `?nachbilder` (Bilder wie früher nach den Zeichenprogrammen), `?novoraus` (Bilder nicht vorausholen).

**Wer etwas in den Vorrat legen will:** `LADEVORRAT.hole(name, mach)`. Im Namen steht alles, wovon das Ergebnis außer dem Programm abhängt; die Dateien, die es ausrechnen, kommen in `boot/laden_vorrat.json`. `mach` darf keine gemeinsamen Zufallszahlen ziehen, sonst stünden Bäume und Blumen beim nächsten Mal woanders. Lohnend ab etwa 20 ms Rechnen je MB. **Wer einer dieser Dateien einen neuen `import` gibt**, bekommt von `viz3/test/unit/laden_vorrat.test.mjs` die Frage, ob er an den Zahlen mitredet: dann in die Gruppe, sonst unter „ohne Einfluss“.

**Angesehen und gelassen**

- *Das Programm teilen* (Dorf, Grenzland, Suhl, Zombies erst laden, wenn sie gebraucht werden). Die Module, die der Garten nicht braucht, kosten beim Start zusammen nur rund 0,3 s; teuer sind einzelne, und die gehören zum Garten. Zu gewinnen wären 0,3 bis 0,5 s, dafür müsste jeder Zugriff über `window` und jede Reihenfolge neu geprüft werden.
- *Die Bilder kleiner Dinge erst später.* Sie würden vor den Augen aufgehen.
- *Der Zuschnitt des Kombis* (`grenzland/gl_karosse.js`) legt je Start rund 0,5 GB kleine Listen an. Ohne sie wäre er 0,05 bis 0,1 s schneller; die Datei nutzen andere nur lesend, darum blieb sie, wie sie ist.
- ~~`SITE.tempo` im Garten einschalten~~ (`grund/tempo`): gemessen am 1.1.2027 (Lauf 53087356719, `natur_start:messen`) ist der Unterschied ±2 %, am Handy wird es 1 bis 4 % langsamer. Lohnt hier nicht. Der größte Posten beim Laden sind die Zeichenprogramme (3,6 bis 4,3 von 11 Sekunden).

**Offen**

- Auf Falkos Laptop und auf dem iPhone 12 mini ist nicht gemessen. Dort sagt es das Protokoll des Ladebildschirms (`LADEZEIT`): zweimal öffnen, das zweite Mal zählt.
- Der größte Posten ist jetzt der Abschnitt „Dateien“: 8,9 von 22,9 s auf dem Rechner von GitHub, auf dem Chat-Rechner je nach Last 4 bis 6 s. Die Dateien selbst sind früh da: In einem nachgesehenen Lauf kam die letzte große 1,6 s nach dem letzten Modul an, der Abschnitt dauerte 6,4 s. Der Rest dürfte das Auspacken der Modelle und ihrer Bilder sein; das ist noch nicht aufgeschlüsselt und wäre der nächste Schritt.
- Die Zeichenprogramme kosten so viel wie vorher.
- GitHub Pages lässt jede Datei nach zehn Minuten neu nachfragen. Am nächsten Tag sind das über 300 kurze Anfragen. Fürs Handy gibt es dagegen schon den Garten ohne Netz (`gg/gg_ohne_netz.js`), am Laptop ist er aus (`?ohnenetz=1` schaltet ihn zum Prüfen ein).

## Messen

- `python3 viz3/test/run.py --serve natur_laden:start` – ein Start wie auf der Website, Prüfungen.
- `natur_laden:profil` – lesbarer Bau unter dem CPU-Profil, Zeit je Modul und Funktion für jeden Abschnitt (`out/natur_laden/`).
- `python3 viz3/test/run.py --serve natur_start` – drei Besuche in einem Browser (erster, zweiter, ohne Vorrat): gleiche gemalte Bilder, gleiche Blicke, gleiche Zufallszahlen; der Planer steht da, sobald das Ladebild geht. `natur_start:messen` misst den Stand aus `viz3/extra/natur-v65-start/basis.txt` und diesen im Wechsel auf demselben Rechner, am besten auf GitHub, wo sonst niemand rechnet.
- `node --max-old-space-size=3500 viz3/test/nachbau/start.mjs` – dasselbe ohne Browser, Netz für Netz; nennt auch, was im Vorrat liegt, wie groß es ist und was es gekostet hat.
- `MIN=1 bash tools/start/klar.sh <name> [Quellordner]` baut einen Stand nach `out/start/<name>`, `python3 tools/start/vergleich.py out/start/<alt> out/start/<neu>` öffnet beide abwechselnd mehrmals in je einem Browserprofil und nennt je Abschnitt den kleinsten und den mittleren Wert (`--erster` für den ersten Besuch, `--fassung` für den ersten nach einer neuen Fassung, `--netz 50,25`, `--handy`, `--cpu 4`). Auf einem beschäftigten Rechner zählt die Rechenzeit der Seite („main thread, processor“), nicht die Uhr.
- `natur_laden:vergleich` – der Stand aus `viz3/extra/natur-laden/basis.txt` und dieser abwechselnd auf demselben Rechner, einmal ungebremst, einmal mit
  50 Mbit/s und langsamerem Prozessor; Bilder von vier Orten vorher und nachher.

## Wenn der Browser kein 3D-Bild gibt (V55)

Falko, 28.12.2026, 14:00 Uhr: „gerade scheint der garten nicht zu laden in 3d“. Die Seite war grau und leer. Nachgestellt mit abgeschaltetem 3D (`--disable-3d-apis`): dasselbe Bild. Nach einem Absturz der Grafik gibt Chrome einer Seite für eine Weile kein 3D mehr oder erst nach einem Neustart. Die Meldung dazu gab es, sie lag aber unsichtbar hinter dem Ladebild.

`boot/ohne_3d.js` (OHNE3D) macht jetzt den Zeichner: Geht das nicht, steht da, was passiert ist, dass nichts verloren ist, und was hilft: noch einmal versuchen, Browser neu starten (`chrome://restart` zum Kopieren), Grafikbeschleunigung einschalten. Die Seite sieht alle zehn Sekunden selbst nach und lädt neu, höchstens zweimal von allein. Dieselbe Meldung kommt, wenn das Bild mitten im Planen verloren geht und nach 15 Sekunden nicht zurück ist. Gilt auch für den allgemeinen Planer. Prüfung: `viz3/test/ohne_3d.py`.

**V61 online seit 30.12.2026, 10:05** (858679c57): Prüfpaket 52715224491, Prüfen 52715224473, Feature 52705078691 + 52711484942 + 52715185040.
