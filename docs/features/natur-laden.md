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
- **Ladebildschirm** (`shell/panel_3d.html` `#ladebild`, `shell/css/laden.css`, `boot/laden_bild.js` → `LADEBILD`): ein Bild des heutigen Gartens (eigene Aufnahme aus
  dem Modell, `extra/natur-laden/dist/laden/garten.webp`), ein Balken und ein kurzer Satz, was gerade kommt. Der Balken läuft in jedem Abschnitt so lange, wie der
  beim letzten Start auf diesem Rechner dauerte; er bewegt sich auch, während die Seite rechnet (nur `transform` und `opacity`), aber nur etwa zweimal je Sekunde
  (`steps`). **Nichts auf dem Ladebildschirm darf sich dauernd bewegen**: Ein langsam näherkommendes Bild wurde sechzigmal je Sekunde neu gezeichnet und nahm der
  Grafik die Zeit für den Garten; auf GitHub (dort zeichnet der Prozessor) dauerte der Start damit 50 statt 28 s. Das Protokoll liegt hinter dem Knopf
  „Protokoll“ und nennt die Schritte in Klartext (`LADEZEIT.name`); `?diag=1` öffnet es gleich. Die technische Zeile `#loading` bleibt für die Tests im Hintergrund;
  Meldungen, die man lesen muss (Laden gescheitert, Grafik zurückgesetzt), liegen über dem Bild (`body.lade-meldung`).
- **Dateien kommen, während der Code läuft** (`shell/vorladen.js`, hinter dem Programm in der Seite): vorher schickte der Browser erst nach dem Ende des Programms
  nach den Bildern, die Leitung stand so lange leer. Die Liste ist die des letzten Starts dieser Version (`pav-ladeliste-v1`), sonst
  `extra/natur-laden/ladeliste.json`. Nur auf der Website; auf Testservern mit `?vorladen=1`, nirgends mit `?vorladen=0`.
- **`LADEMALEN`** (`boot/laden_malen.js`): Körner und Sprenkel des Bodens gehen direkt in die Bildpunkte statt als 140 000 einzelne Zeichenbefehle, weiche Flecken werden
  nur in ihrem Kasten verwischt.
- **Bilder gehen hoch, während die Grafikkarte Programme übersetzt** (`render/render.js` `compileShown` → `nebenher`): Vorher wartete die Seite erst auf alle Programme
  und lud dann die Bilder hoch. Ohne `KHR_parallel_shader_compile` (GitHub, Software-Grafik) wird kein Programm mehr einzeln abgefragt; das dauert dort gleich lang, aber die Tests
  gehen so denselben Weg wie eine echte Grafikkarte.
  Im Test spielt ein Skript die Erweiterung nach. `LADESHADER.frueh` (Programme schon bestellen, während die Dateien kommen) läuft nur mit der Erweiterung, also mit
  einer echten Grafikkarte; auf GitHub steht dort 0, das ist so gewollt (`?frueh=1` erzwingt es).
- **Der Ladebildschirm geht erst weg, wenn das erste Bild fertig ist.** Vorher ging er, während die Grafik noch rechnete, und man sah ein stehendes Bild. Das Protokoll
  nennt beide Teile („erstes Bild: … ms Seite, … ms Grafikkarte“).
- **`laden_klon`** (`BufferGeometry.clone`): eine Kopie baut nicht mehr erst einen Standardkörper derselben Klasse, um ihn wegzuwerfen. **`baum_krone.licht`** nimmt seine
  Richtungen ohne Zwischenlisten (600 MB Abfall je Start). Der zweite Grasring wird nur gerechnet, wo ihn jemand pflanzt (`?nobewuchs`). Alle Netze der Szene sind dabei
  gleich geblieben (Zahlenvergleich über 2435 Netze; verschieden sind nur fliegende Vögel und was nach der Uhr entsteht).
- **`LADEBILDER`**: die nächsten Bilder entpackt der Browser neben der Seite, höchstens zehn auf Vorrat. Pixel gleich (Test). `?nobilder` schaltet es ab.
- **`LADESHADER`**: die Programme von Schatten, Umgebungsverdeckung, Farbabschluss und Kantenglättung entstehen mit den anderen. `?noshaderfrueh` schaltet es ab.
- **`LADESTUFE`**: die gemessene Grafikstufe gilt 14 Tage (hoch) oder 3 Tage (mittel, schnell), solange Grafikkarte, Bildschirmdichte und ungefähr die Fenstergröße
  gleich sind. `?stufe=neu` misst neu; die Wahl von Hand steht darüber.
- **`LADENETZE`, `laden_rundbox`**: dieselben Zahlen Bit für Bit (`viz3/test/unit/natur_laden.test.mjs`), nur ohne Umwege.
- Die gemeinsamen Zufallszahlen laufen unverändert weiter: Bäume, Gras und Blumen stehen, wo sie standen.

## Warum Dorf, Leute, Tiere und Ferne nicht nachkommen

Geprüft am 23.12.: Von den 110 Programmen im ersten Bild gehören 102 zu Dingen innerhalb von 100 m, von 308 Bildern 302. Dorf, Leute, Tiere und Ferne kosten beim Rechnen
der Module etwa 2 % und beim Aufbau rund 1,6 von 35 s. Sie nachzuholen brächte höchstens drei Sekunden und gäbe im offenen Garten Ruckler von 0,1 bis 1 s je Schritt. Die Zeit
steckt im Garten selbst: Häuser, Bäume, ihre Einrichtung.

## Messen

**Gezählt wird, bis der Garten auf dem Bildschirm steht** („Bild steht“), nicht nur, bis der Ladebildschirm weggeht: Drei Bilder nach dem Öffnen wartet der Test, bis die
Grafik alles gezeichnet hat. Der erste Vergleich (Lauf 51228904007, 72,9 → 55,4 s) zählte nur bis zum Weggehen des Ladebildschirms und hat sich nicht bestätigt.

Lauf 51240684249 (GitHub, Software-Grafik, je zwei Starts, Sekunden, Mitte):

| | V23a | V23b (mit 63be1f55) | 38cbe998 |
|---|---|---|---|
| ungebremst, bis das Bild steht | 68,2 | 60,0 | 58,4 |
| „wie zu Hause“, bis das Bild steht | 88,0 | 84,2 | 88,9 |
| „wie zu Hause“: Module und Dateien | 20,0 | 25,1 | 18,1 |
| „wie zu Hause“: Aufbau | 9,4 | 4,7 | 4,5 |

**Eine halbierte Startzeit ist damit nicht belegt.** Kürzer sind Aufbau und Module; die Grafik kostet dort 50 bis 60 s Software-Rechnen und überdeckt es. Was es am Laptop
bringt, zeigt erst die Zeile „Startzeit“ in dessen Fehlerbericht.

## Offen

- „Wie zu Hause“ ist 38cbe998 beim Zeichnen 7 bis 12 s langsamer als die anderen. Vermutung, nicht geprüft: Das Warten auf das fertige erste Bild lässt Seite und Grafik
  nacheinander statt nebeneinander arbeiten.
- Das erste Standbild kostet die Seite selbst 3 s (ungebremst), das Bild in Bewegung danach 0,14 s. Vermutlich fragt three.js dort jedes Programm nach seinen Eingängen;
  mit einer echten Grafikkarte ginge das schon, während andere Programme noch übersetzt werden (`getUniforms()`, sobald eines fertig ist).
- Zwischen dem Ende der Module und der ersten Datei rechnet der Browser auf GitHub etwa 5 s selbst, vermutlich an den gemalten Texturen. Nicht gemessen.


- `python3 viz3/test/run.py --serve natur_laden:start` – ein Start wie auf der Website, Prüfungen.
- `natur_laden:profil` – lesbarer Bau unter dem CPU-Profil, Zeit je Modul und Funktion für jeden Abschnitt (`out/natur_laden/`).
- `natur_laden:vergleich` – die Stände aus `viz3/extra/natur-laden/basis.txt` („Name Commit“ je Zeile, der erste ist „vorher“) und dieser abwechselnd auf demselben Rechner, einmal ungebremst, einmal mit
  50 Mbit/s und langsamerem Prozessor; Bilder von vier Orten vorher und nachher.
