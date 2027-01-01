# Die Startseite (F17, Paket 8)

Die erste Seite der öffentlichen Fassung: Sie zeigt in einer Minute, was der Planer kann, und nimmt gleich die Adresse an. Bis Falko öffnet, bleibt sie zu (`konto/dienst/tor.js`, mit `?ansehen` kommt man hinein).
Alles liegt in `viz3/planer/erprobung/startseite/`, sie rührt an keine Datei des Planers.

## Was man sieht

| Stelle | Inhalt |
|---|---|
| Erster Blick | links die Worte und das Adressfeld, rechts der Garten am Abend, darunter die Minute mit dem Zollstock |
| Zollstock | 60 cm, je Zentimeter eine Sekunde. Man zieht daran, klickt auf ein Kapitel oder geht mit den Pfeiltasten Sekunde für Sekunde |
| „Film mit Ton ansehen“ | der Produktfilm (2:14 Minuten, mit Stimme, `produktfilm.md`) in einem Fenster über der Seite, mit demselben Abspieler wie auf der ersten Seite des Planers. Der Knopf steht nur da, wo der Film neben der Seite liegt (`planer/film/`), geholt wird er erst mit dem Klick |
| Ideen | aus Pinterest, Instagram oder einem Foto. Mit der Maus: Bild kopieren, Strg + V. Am Handy: Bildschirmfoto, auswählen. Der Knopf öffnet den Eingang des Planers (`src/grund/ideen/id_eingang.js`), Strg + V geht auf der ganzen Seite |
| Vier Gärten | die Beispielgärten, ohne Adresse |
| Mappe | was gedruckt herauskommt |
| Gut zu wissen | woher die Daten kommen, dass es Schätzungen sind, was man braucht, wo die Gärten bleiben |

**Der Name** steht an einer einzigen Stelle: `name` in `marke.json`, dort steht auch die eigene Domain. Dieselbe Datei liest die Landingpage der Testphase (`landingpage.md`). Seit dem 1.1.2027, 21:48, heißt das Werkzeug **Plotanica** (Falkos Wahl; was geprüft ist und was noch fehlt: `landingpage.md`, „Der Name“). „Gartenplaner“ war der Arbeitstitel und bleibt das Wort für die Sache.

## Die Minute

| Sekunde | Kapitel | Bild |
|---|---|---|
| 0 | Adresse | Flug über dem Luftbild nach unten, die Grenze zeichnet sich selbst |
| 10 | Garten von heute | aus dem Luftbild wird der Garten in 3D, die Kamera kippt in den Vogelblick |
| 20 | Vorschläge | „Selbstversorger“, „Modern“, „Naturgarten“ laufen nacheinander in einer Welle vom Haus über das Grundstück |
| 35 | Hindurchgehen | zu Fuß die Steinstufen hinauf; bei 39 setzt ein Klick einen Apfelbaum, er wächst zehn Jahre |
| 43 | Abend, Winter | die Uhr läuft bis 21.47 Uhr, die Lichterkette geht an; bei 47 liegt Schnee |
| 50 | Plan | die gedruckten Blätter liegen auf einem Tisch in der Blumenwiese, die Kamera fährt darüber |

Alles darin ist der Planer selbst, Bild für Bild aufgenommen. Zugefügt sind nur: die gelbe Linie, der weiche Rand der Welle, das kleine Schild am Apfelbaum, die Überblendungen und am Schluss die Blätter und der Zollstock auf dem Tisch. Kontrast und Farben sind im Schnitt etwas angehoben, am Abend am meisten (`ton` in `dreh/schnitt.py`).
Die Blätter sind die, die der Planer von diesem Garten druckt, nur ihre Linien sind kräftiger, weil sie in der Sonne liegen. Im Planer selbst gibt es sie nicht auf einem Tisch.
Die Worte dazu stehen nicht im Film, sondern in `minute.js` neben dem Knopf: Sie bleiben auf jedem Bildschirm lesbar, und eine andere Sprache braucht keinen neuen Film.

**Der Garten** ist der eines öffentlichen Museums in Murnau am Staffelsee (Falko, 31.12.2026, 20:42: „Echter Garten, Museum in Murnau“). Die Seite nennt das Museum nicht beim Namen. Was darin geplant ist, ist erfunden.
Die amtlichen 3D-Dächer (LoD2) dürfen wir nicht speichern. Bei der Aufnahme ist ihr Dienst darum gesperrt, Höhe und Dach des Hauses stehen von Hand im Paket (`dreh/garten.json`).

## Dateien

| Datei | Was sie tut |
|---|---|
| `index.html`, `start.css`, `start.js` | die Seite. `start.js` holt den Film erst, wenn ihn jemand will, in passender Größe |
| `minute.js` | Kapitel und Sätze mit ihren Sekunden, rein, mit Einheitentest |
| `film.js` | das Fenster mit dem Produktfilm, von `setzen.py` gepackt, wenn der Film da ist |
| `ideen.js` | der Eingang für Ideen, von `setzen.py` gepackt, erst geladen, wenn die Seite ruht |
| `setzen.py` | setzt die Seite in die fertige Website: `python3 viz3/planer/erprobung/startseite/setzen.py <ordner>/seite` |
| `bilder/`, `film/` | die Bilder; der Film groß (1280 Punkte breit) und klein (854, fürs Handy), beide H.264. `idee-1` bis `idee-3` kommen vom Ideen-Helfer: ein Durchlauf des Eingangs, nur mit eigenen Bildern des Planers |
| `dreh/` | womit der Film gedreht ist, siehe unten |

**Wann der Film von selbst beginnt:** am Laptop, 1,6 Sekunden nachdem die Seite steht. Nicht am Handy, nicht bei „weniger Bewegung“, nicht mit Datensparen oder langsamer Leitung, nicht wenn schon jemand tippt.
**Server ohne Teilstücke:** Cloudflare Pages schickt auf die Bitte um einen Teil die ganze Datei (200 statt 206, gemessen vom Ratscher-Chat, `produktfilm.md`). Safari zeigt dann nichts, und niemand könnte springen. `start.js` fragt darum zuerst nach zwei Bytes. Käme das Ganze, holt es den Film in einem Stück und spielt ihn aus dem Speicher; so lange schließt sich der Ring um den Knopf. Beim nächsten Besuch liegt er schon im Browser. Am Laptop wird er geholt, sobald die Seite steht, und beginnt frühestens nach 1,6 Sekunden.
**Die Adresse** steht beim Weitergehen hinter dem `#`, kein Server bekommt sie dabei zu sehen.

## Den Film neu drehen

Wenn der Planer schöner geworden ist oder ein Vorschlag anders aussieht. Etwa eine Stunde, das meiste davon rechnet die Kamera (rund 2 Sekunden je Bild, 1.525 Bilder; nebenher nichts anderes laufen lassen).

```
bash viz3/planer/bauen.sh viz3/dist/planer && SEITE=offen python3 viz3/planer/erprobung/bauen.py /tmp/offen
node tools/erprobung/server.mjs /tmp/offen 9471 &
cd viz3/planer/erprobung/startseite/dreh; B="bash ../../../../../tools/browser_lock.sh python3"
python3 luft.py                                                 # die zwei Luftbilder (Bayerische Vermessungsverwaltung)
python3 himmel.py                                               # Sekunde 0 bis 10
$B papier.py                                                    # der Garten gedruckt, Blatt für Blatt
for t in heute eins zwei drei winter plan; do $B drehen.py $t; done
python3 schnitt.py 12 27.5 46                                   # einzelne Sekunden ansehen, vor dem ganzen Schnitt
python3 schnitt.py film && python3 schnitt.py bilder            # der Film, seine zwei Dateien, die Standbilder der Seite
```

Aufnahmen liegen unterwegs in `/tmp/startseite` (`ARBEIT=…` ändert das), nichts davon gehört ins Repo.

- `garten.json`: das Paket des Gartens. `bahn.py`: der Weg der Kamera. `drehen.py`: was in welcher Aufnahme steht, wann die Wellen laufen, die Uhr, der Apfelbaum, der Tisch. `welle.py`: wo auf dem Boden jeder Bildpunkt liegt, daraus entsteht der Rand der Welle. `film.js`, `tisch.js`: was dafür im Planer selbst läuft.
- Eine Aufnahme zuerst mit einzelnen Sekunden ansehen: `$B drehen.py drei 41 46.5` dauert gut eine Minute. Bei diesen Einzelbildern fehlen die Lampen, sie gehen erst ein Bild später an.
- Die Bildmitte sitzt 14 % rechts der Mitte (`SX`): Am Laptop stehen links die Worte, am Handy schneidet das Fenster dort ab.
- `stand.py`: die Einzelbilder der Landingpage und das Vorschaubild neben einem Link (`vorschau.jpg`), ohne Film (`landingpage.md`, „Die Bilder neu aufnehmen“). Dafür genügen die ersten beiden Zeilen oben (bauen, Server).
- Lampen gehen erst mit `GGABEND.alle(true)` an, sonst wartet der Planer auf den Zufall.
- Am Ende einmal alle fünf Sekunden ansehen: `python3 schnitt.py $(seq 0 5 60)`.
- Geprobt am 31.12.2026 im gemeinsamen Stand (`planer/mit-schau` 0f75cd9cc): Garten, gedruckte Mappe und Tisch kommen genau wie im Film heraus. Der ganze Durchlauf in einem Zug ist noch nicht wiederholt.

## Was sie wiegt

Gemessen am 31.12.2026, Laptop 1280 × 631, Handy 390 × 780, vom eigenen Rechner ausgeliefert:

| | vorher (die Startseite des Planers) | jetzt |
|---|---|---|
| Laptop, bis die Seite steht | 1.085 kB | 919 kB, ohne Film |
| Handy, bis die Seite steht | 1.084 kB | 495 kB |
| Film, erst wenn er läuft | keiner | Laptop 10,9 MB, Handy 5,0 MB |

Ein Sprung an eine andere Stelle des Films dauert am Rechner ohne Grafikkarte 0,1 Sekunden, höchstens 0,25.
Der Film ist so schwer, weil sich in ihm Laub und Wiese bewegen. In den ruhigen Teilen macht das ganze Bild, an das man springen kann, die Hälfte davon aus. Darum kommt es nur alle drei Sekunden: Das und eine Stufe weniger Schärfe haben ein Sechstel gespart.
**AV1 ist ausprobiert und verworfen** (31.12.2026, SVT-AV1 und libaom, je mehrere Stufen, Bild für Bild neben dem Urbild): Bei gleichem Gewicht werden Hauskanten und Papier etwas sauberer, die Blumenwiese aber weicher; bei drei Vierteln des Gewichts fehlen die Halme. Die Messwerte (SSIM) sehen das nicht, das Auge schon.
Auf der öffentlichen Website beginnt der Film erst, wenn er ganz da ist (Cloudflare, oben): am Laptop mit 50 Mbit/s nach knapp 2 Sekunden, mit 16 Mbit/s nach 5 bis 6.

## Prüfen

`node --test viz3/test/unit/planer_startseite.test.mjs` (Kapitel und Sätze, der Name, keine Versprechen, Quellen, Gewicht) und `planer_startseite` im Browser (Laptop und Handy, Tasten, Kontrast hell und dunkel, ohne Film).
Auf `planer/startseite` läuft nur das (`viz3/extra/planer-startseite/tests.txt`).

## Einbau

`../bauen.py` baut die öffentliche Website (`SEITE=offen`) und ruft dabei `setzen.setze(ziel, ADRESSE)`. In einem Stand, in dem dieser Aufruf fehlt, leitet `/` nach `/planer/` weiter und die Startseite ist nirgends zu sehen.
`konto/dienst/tor.js` hält auch sie geschlossen, bis Falko öffnet (mit `?ansehen` kommt man hinein), und `noindex` steht im Kopf der Seite.

## Offen

- Der endgültige Name. Er steht hier an einer Stelle, dazu in `erprobung/seiten/*.html`, `bauen.py` und den Seiten des Planers.
- „Etwa 15 MB“ unter „Gut zu wissen“ stimmt ab `planer/ladegewicht` 426834dd9 (Laptop 16, Handy 10; vorher 30) und der Absteckplan ab `planer/absteckplan` eeed22aad. Die Seite gehört also zu einem Stand, in dem beide sind.
- Auf dem Tisch im Film liegt noch die Mappe ohne Absteckplan.
- Englisch: Die Seite spricht nur Deutsch. Sätze der Minute stehen in `minute.js`, die übrigen in `index.html`.
- Ein echtes iPhone hat die Seite noch nicht gesehen.
