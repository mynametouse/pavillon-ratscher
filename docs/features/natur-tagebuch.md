# Bautagebuch: echte Fotos am selben Standpunkt neben dem Modell (feat/natur-tagebuch, 23.12.2026)

Falko, 23.12.2026 (angekreuzt): „Bautagebuch – Echte Fotos am selben Standpunkt neben dem Modell, nur in deinem Browser“.

## Was neu ist

- **Knopf „Tagebuch“** in der Leiste (`?gg&modus=garten&tagebuch` öffnet es gleich). Es öffnet sich ein Notizbuch: links das eingeklebte Foto,
  rechts Tag, Titel, Wetter, die Worte auf Linien, Stunden, Kosten, Bau. Pfeiltasten oder die Leiste der Tage unten blättern, Esc schließt.
- **Neue Seite:** Foto hineinziehen oder auswählen. Tag und Uhrzeit kommen aus dem Foto, sonst nach dem Datum der Datei (mit Nachfrage). Mehrere Fotos
  von verschiedenen Tagen: je Tag eine Seite. Bis zu acht Fotos je Seite. Gespeichert wird von selbst beim Tippen.
- **Standpunkt finden:** Das Foto liegt halb durchsichtig über dem Garten von heute, im Licht des Aufnahmetags. Im kleinen Plan hinklicken und in die
  Blickrichtung ziehen (oder W A S D und Maus), dann eine Stelle im Foto und dieselbe im Modell anklicken, eine zweite dazu, und beides liegt
  aufeinander. Stellen lassen sich zurechtziehen, eine dritte macht es genauer, „Fein einstellen“ hat Bildwinkel, Neigung, Drehung, Höhe.
- **Vergleichen:** Schieber Foto | Modell, Überblenden, Zeitraffer aller Fotos des Standpunkts bis „so soll es werden“. Rechts steht wahlweise der
  Entwurf, das Modell von heute oder ein anderes Foto. „Licht wie im Foto“ stellt Sonne, Schatten und Laub auf Tag und Stunde der Aufnahme.
  „Foto von hier“ nimmt das nächste Foto derselben Stelle auf.
- **Standpunkte** (Mai · Juli · Oktober je Stelle), **Stunden und Kosten** je Bau neben der Schätzung aus dem Plan, **Drucken** als Heft auf A4,
  **Sichern** und **Laden** als eine Datei.
- **Im Garten:** je Standpunkt ein kleiner Kamerapunkt im Plan (mit Blickkegel) und im Vogelblick; zu Fuß an der Stelle „E – Fotos von hier ansehen“.
  In den Eigenschaften eines Baus: „Ins Tagebuch“ und „4 Seiten · 33 Std. · 1.228 €“.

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

## Für den Lead

- Haken: eine Zeile in `gg/gg_rahmen.js` (offenes Tagebuch hat die Tasten, Marke `// natur-tagebuch`). `gg_werkzeug.js` ist unberührt: das sind die
  Werkzeuge der Bauleute, nicht die der Leiste.
- `modules.txt`: Block nach `gg/gg_heft.js`; außerdem steht `gbau/gb_weg.js` jetzt vor `gb_linie.js`, wie schon in `luft` (sonst ist `deps` rot).
- Neuer Speicherschlüssel `pav-gg-tagebuch-v1` (Licht wie im Foto, Art des Vergleichs), registriert in `gg_tagebuch_blick.js`.
