# Bautagebuch: echte Fotos am selben Standpunkt neben dem Modell (feat/natur-tagebuch, 23.12.2026)

> Seit V26 unter „Werkzeuge“: **Bauen: Tagebuch** ([v26-praxis.md](v26-praxis.md)).

Falko, 23.12.2026 (angekreuzt): „Bautagebuch – Echte Fotos am selben Standpunkt neben dem Modell, nur in deinem Browser“.

## Was neu ist

- **Knopf „Tagebuch“** in der Leiste (`?gg&modus=garten&tagebuch` öffnet es gleich). Es öffnet sich ein Notizbuch: links das eingeklebte Foto,
  rechts Tag, Titel, Wetter, die Worte auf Linien, Stunden, Kosten, Bau. Pfeiltasten oder die Leiste der Tage unten blättern, Esc schließt.
- **Neue Seite:** Foto hineinziehen oder auswählen. Tag und Uhrzeit kommen aus dem Foto, sonst nach dem Datum der Datei (mit Nachfrage). Mehrere Fotos
  von verschiedenen Tagen: je Tag eine Seite. Bis zu acht Fotos je Seite. Gespeichert wird von selbst beim Tippen.
- **Standpunkt finden:** Das Foto liegt halb durchsichtig über dem Garten von heute, im Licht des Aufnahmetags. Im kleinen Plan hinklicken und in die
  Blickrichtung ziehen (oder W A S D und Maus), dann eine Stelle im Foto und dieselbe im Modell anklicken, eine zweite dazu, und beides liegt
  aufeinander. Stellen lassen sich zurechtziehen, eine dritte macht es genauer, „Fein einstellen“ hat Bildwinkel, Neigung, Drehung, Höhe. Am Zeiger
  zeigt eine Lupe die Stelle vergrößert. Ab dem zweiten Foto einer Stelle liegt das frühere Foto dahinter statt des Modells (umschaltbar): Zwei
  echte Fotos lassen sich leichter und genauer aufeinanderlegen, und der Zeitraffer steht ruhig. „Mit Entwurf“ zeigt auch das Geplante, wenn es auf dem
  Foto schon steht: Etwas Nahes sagt am besten, wo man stand.
- **Vergleichen:** Schieber Foto | Modell, Überblenden, Zeitraffer aller Fotos des Standpunkts bis „so soll es werden“. Rechts steht wahlweise der
  Entwurf, das Modell von heute oder ein anderes Foto. „Licht wie im Foto“ stellt Sonne, Schatten und Laub auf Tag und Stunde der Aufnahme.
  „Foto von hier“ nimmt das nächste Foto derselben Stelle auf, „Hingehen“ stellt einen zu Fuß an die Stelle in den Garten. Foto gegen Foto und der Zeitraffer zeigen den Ausschnitt, den alle Fotos haben: Aus
  der Hand aufgenommen schauen sie ein paar Grad aneinander vorbei, so steht das Bild trotzdem still und kein Rand wandert hindurch.
- **Standpunkte:** links jede Stelle mit ihren Fotos (Mai, Juli, Oktober), rechts der Garten mit allen Standpunkten und Blickrichtungen.
- **Stunden und Kosten** je Bau neben der Schätzung aus dem Plan, Stunden je Monat, dazu, was im Plan noch nicht angefangen ist.
- **Drucken** als Heft auf A4, **Sichern** und **Laden** als eine Datei.
- **Im Garten:** je Standpunkt ein kleiner Kamerapunkt im Plan (mit Blickkegel) und im Vogelblick; zu Fuß an der Stelle „E – Fotos von hier ansehen“.
  In den Eigenschaften eines Baus: „Ins Tagebuch“ und „4 Seiten · 33 Std. · 1.228 €“.

Ausgangspunkt ist immer der Garten von heute mit der Garage (Falko, 23.12.2026: Der große Pavillon ist nur eine Idee zum Dazunehmen). Standpunkte heißen
nach dem, was heute steht („Blick zur Garage“), die kleinen Pläne zeichnen die Garage auf ihrer Platte. Wer das große Haus gerade als Idee ausprobiert,
sieht es beim Ausrichten und unter „Modell von heute“ nicht, danach steht es wieder da; „So soll es werden“ zeigt es mit.

## Datenschutz

- Alles liegt in der Datenbank des Browsers (IndexedDB `pav-tagebuch`) auf diesem Gerät. Es gibt keinen Netzzugriff; der Test prüft das.
- Fotos werden auf höchstens 1600 px verkleinert und **neu gezeichnet**: Im gespeicherten Bild steht nichts mehr von dem, was die Kamera hineinschreibt.
- Gelesen werden nur Aufnahmezeit, Brennweite und Bildgröße. Der Zeiger auf die Ortsdaten (GPS) wird nicht einmal angesehen.
- Speicher voll oder nicht verfügbar: ein Satz oben im Buch, die Seite bleibt da, „Als Datei sichern“ und „Noch einmal versuchen“. Beim Schließen des
  Fensters fragt der Browser nach, solange etwas nur im Arbeitsspeicher liegt. Weggelegtes bleibt 30 Tage zurückholbar.

## Technik

| Datei | Was |
|---|---|
| `gg_tagebuch_kamera.js` | Kamera aus Punktpaaren (rein): sieben Unbekannte, kleinste Quadrate mit Erwartungen (Platz, Augenhöhe, waagerecht, Bildwinkel), Levenberg–Marquardt, mehrere Anfänge, ab vier Paaren wird ein falscher Klick benannt; Foto über Foto als `matrix3d` |
| `gg_tagebuch_rein.js` | Einträge, Tage, Reihen, Summen, Zahlen lesen, Bilddaten lesen (JPEG, PNG, WebP) (rein) |
| `gg_tagebuch_datei.js` | ZIP schreiben und lesen: `tagebuch.json`, `Bautagebuch.txt`, `bilder/…jpg` (rein) |
| `gg_tagebuch_heft.js` | das Heft: Blätter fester Höhe, lange Texte gehen auf dem nächsten weiter (rein) |
| `gg_tagebuch_speicher.js` | IndexedDB, alles oder nichts je Seite, Rest bleibt im Speicher und wird nachgeholt |
| `gg_tagebuch_blick.js` | die Bühne über dem Modell: finden, vergleichen, Zeitraffer |
| `gg_tagebuch.js`, `gg_tagebuch_punkte.js` | das Buch, die Kamerapunkte |

- Die Kamera kommt über `CAMSET` (`game/camera.js`). Die Bildmitte des Fotos ist die Mitte der Zeichenfläche; damit rechts neben dem Bedienfeld Platz
  ist, wird die Zeichenfläche per CSS verschoben. So bleibt die Projektion gewöhnlich, und das feine Standbild funktioniert.
- Standpunkte stehen in den Koordinaten der Zeichnung (`LAGE.zurueck`), gelten also in beiden Lagen des Gartens.
- Kein neues Shader-Programm, kein Netz, keine Textur, kein Licht. Eine Stelle im Modell wird mit Strahlen auf dem Prozessor gesucht und rastet an
  Ecken ein (neun Strahlen, höchstens etwa 0,2 s).

## Kosten

- Bild: nichts. Kein Shader-Programm, kein Netz, keine Textur, kein Licht; die Fotos sind Bildelemente über der Zeichenfläche. Der Test zählt die
  Programme je Abschnitt und nennt neue mit Namen.
- Eine Stelle im Modell suchen (ein Klick beim Ausrichten): 66 bis 191 ms auf dem Testrechner, sonst rechnet nichts mit.
- Speicher im Browser: ein Foto rund 370 KB, die kleine Fassung rund 25 KB. Hundert Fotos sind also etwa 40 MB.
- Die Punkte im Vogelblick und zu Fuß sind Knöpfe über dem Bild, im Plan Teile der Zeichnung.

## Tests

- `viz3/test/unit/natur_tagebuch_kamera.test.mjs`: Kamera aus zwei, drei, vielen Paaren, unsichere Hand, unbekannte Brennweite, ein falscher Klick,
  Foto auf Foto, der gemeinsame Ausschnitt.
- `viz3/test/unit/natur_tagebuch.test.mjs`: Tage und Zahlen, Bilddaten (auch: Ortsdaten werden nicht gelesen), Reihen, Zeitraffer, Summen, Monate,
  Datei hin und zurück (auch beschädigt), zwei Tagebücher vereinen, Speicher voll oder weg, das Heft.
- `viz3/test/natur_tagebuch.py`: macht drei Fotos einer wachsenden Laube aus dem Modell selbst (mit nachgemachten Bilddaten samt Ortsangabe), legt sie an,
  findet den Standpunkt mit der Maus, vergleicht, druckt, sichert, lädt, füllt den Speicher und sucht die Punkte im Garten. Kein echtes Foto liegt im
  Repo. Läuft mit `?bauphase=0`.
- Letzter Lauf mit Bildern: 51211383975 auf `dae4c34` (23.12., 02:10), `natur_tagebuch` 73 von 73, dazu `garten_rahmen`, `garten_ansicht_gg` und
  `garten_listen` grün. Alles danach ist nur mit lint, Unit-Tests, `deps` und einer nachgestellten Seite ohne Browser geprüft (Push-Pause bis V23a).

## Noch offen

- Nur am Rechner gebaut und geprüft, wie besprochen nicht fürs Handy.
- Mit echten Fotos ist es noch nicht erprobt. Das Modell weicht vom Garten um ein paar Dezimeter ab; darum dürfen die Punktpaare das auch, und eine
  dritte Stelle in der Nähe hilft am meisten.
- HEIC-Bilder vom iPhone öffnen nur Browser, die es können (Safari). Sonst steht dort, wie man das Foto als JPEG bekommt.
- Das Tagebuch gehört zu diesem Browser. Ein anderes Gerät bekommt es über „Sichern“ und „Laden“.

## Für den Lead

- Beim Zusammenführen mit 27aeaf7 gibt es zwei kleine Konflikte, in `modules.txt` und `parts.txt`: beide Seiten behalten, `gbau/gb_weg.js` nur einmal
  (an der Stelle von 27aeaf7).
- Noch nicht als Bild gesehen: „Hingehen“, „Mit Entwurf“, das dichtere Heft, der auslaufende Bach im Plan der Standpunkte, das große Buch ab 1560 × 860.
  Der Test macht davon die Bilder `26_hingehen`, `08_mit_entwurf`, `heft.pdf`, `19_standpunkte`, `20a_gross_standpunkte`, `20b_gross_seite`.
- Haken: eine Zeile in `gg/gg_rahmen.js` (offenes Tagebuch hat die Tasten, Marke `// natur-tagebuch`). `gg_werkzeug.js` ist unberührt: das sind die
  Werkzeuge der Bauleute, nicht die der Leiste.
- `modules.txt`: Block nach `gg/gg_heft.js`; außerdem steht `gbau/gb_weg.js` jetzt vor `gb_linie.js`, wie schon in `luft` (sonst ist `deps` rot).
- Neuer Speicherschlüssel `pav-gg-tagebuch-v1` (Licht wie im Foto, Art des Vergleichs), registriert in `gg_tagebuch_blick.js`.
