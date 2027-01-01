# Nachgebautes in der Bibliothek, für alle

Falko, 1.1.2027, 19:22: „alle Objekte, die in 3D nachgebaut werden, sollen in einer extra Datenbank gespeichert werden, damit sie zukünftig auch in der Standardbibliothek einfach von Anfang an zur
Verfügung stehen, natürlich unter der richtigen Kategorie. Wenn es dafür absolut keine passende Kategorie gibt, dann leg sie gegebenenfalls an, aber versuch eine passende zu finden … und
übernehme das auch in Zukunft.“

Wer in einem Bild ein Ding genau nachbauen lässt, legt es damit in die Bibliothek links, zu den anderen seiner Art: die Sauna zu „Sauna und Baden“, die Laterne zu „Licht“. Auf der Karte steht
„nachgebaut“. Ein Klick nimmt es in die Hand wie jede andere Karte. Das gilt im Planer, in Falkos Garten und auf der Testseite, auch in der nächsten Sitzung und ohne Netz.

## Was liegt wo

| Was | Wo |
|---|---|
| Datenbank `gartendinge` (Cloudflare D1, EU), eine eigene: nicht bei den Antworten des Tests, die am 31.3. gelöscht werden, und nicht bei den Konten | angelegt von `tools/erprobung/cloudflare.sh`, Bindung `DINGE` nur an der Testseite; die Tabelle macht sich der Dienst selbst |
| Dienst `/api/ding` (hinlegen) und `/api/dinge` (ansehen, verwalten) | `viz3/planer/erprobung/dienst/dinge.js` |
| Das Regal im Browser: Liste holen, Karten, Bilder, hinaufschicken | `viz3/src/grund/ideen/id_regal.js` |
| Was beide Seiten gleich sehen: Kategorien, Namen säubern, Plan durchsehen, Gleiches erkennen | `viz3/src/grund/ideen/regal_rein.js` |
| Welche Kategorie | `viz3/src/grund/ideen/regal_ort.js` |
| Falkos Seite dazu: Auswertung, „Bibliothek“ | `viz3/planer/erprobung/bibliothek.js`, das Bild zeichnet `dingbild.js` aus dem Plan |

## Was hineinkommt, und was nie

- **Nur der Bauplan** (Formen, Maße, Farben, geschätzter Preis), dazu Name, Kategorie, Sprache und der Tag. **Nie das Bild,** nie die Nummer der Person, keine Uhrzeit, nichts vom Garten. Was Claude in den
  Plan dazugeschrieben hat (`guess`, `name`), wird weggelassen. Das Bild auf der Karte rechnet jeder Browser selbst aus dem Plan.
- **Der Name** wird gesäubert: keine Marken, keine Personen („Peters Bank“, „… von Erna“), keine Adressen und langen Nummern. Bleibt nichts übrig, kommt das Ding nicht hinein.
- **Muster aus unserem eigenen Buch** (`kind` im Plan) gehören nicht hierher, sie sind schon da. Dreidimensionale Dateien (GLB) und Ausgeschnittenes auch nicht: darin steckt fremde Arbeit oder ein Foto.
- **Hinlegen** darf, wer beim Test mitmacht, und Falko mit der Nummer seines eigenen Gartens. 60 Dinge je Person und Tag, 1.500 zusammen. **Ansehen** darf jeder, ohne Nummer.
- **Was vor dieser Fassung gebaut wurde,** geht nur hinauf, wenn es Falkos ist: aus seinem Garten auf GitHub oder aus einem Browser, der in der Auswertung angemeldet ist. Die anderen Tester wussten davon nichts.

## Wie es zugeht

1. Claude hat ein Ding gebaut: `IDDIREKT.fertig` schickt es hinauf, und im Fenster steht, wo es nun steht. Mit der eigenen KI Gebautes geht, sobald es in den Garten gestellt wird.
2. Dasselbe noch einmal wird kein zweites: gleicher Plan, oder gleicher Begriff, Maße auf ein Achtel, ähnliche Farbe und ähnliche Teile. Dann nimmt das neuere seinen Platz ein, unter einer
   neuen Nummer: Eine Nummer meint immer denselben Plan, und was schon in Gärten steht, bleibt, wie es ist. „Noch genauer?“ ersetzt das eigene, auch wenn es anders aussieht (dafür gibt es beim Hinlegen einen Schlüssel).
3. Wer in die Bibliothek sieht, holt die Liste (ohne Pläne, höchstens alle zehn Minuten). Ein Plan kommt erst, wenn seine Karte zu sehen ist oder das Ding in den Garten soll. Liste, Pläne und Bilder merkt sich
   der Browser.
4. Steht ein Ding im Garten, reist sein Plan mit dem Garten (`bau_mit.js`). Wird es später ausgeblendet oder gelöscht, bleibt es dort stehen.

**Die Kategorie** sucht `REGALORT.wohin` in dieser Reihenfolge: Fahrzeuge · eine Karte, die genau so heißt · große Bauten nach dem Wortende · das Ding, das im Planer für diesen Begriff steht · das Wortende
(„…leuchte“, „…bank“) · die Suche der Bibliothek · die Art des Begriffs · die Größe. Neu angelegt ist nur „Fahrzeuge“ unter „Dinge“: für Fahrrad, Boot oder Wohnwagen gab es nichts.

## Was Falko damit tun kann

In der Auswertung unter „Bibliothek“: ansehen, umbenennen, in eine andere Kategorie legen, ausblenden, wieder zeigen, löschen. Was er selbst benannt oder einsortiert hat, bleibt so, auch wenn jemand dasselbe
Ding neu baut. Ausgeblendetes kommt durch denselben Plan nicht wieder.

## Grenzen

- Der freie Plan von Cloudflare gibt einer Anfrage zehn Millisekunden. Den Plan ganz zu lesen dauert länger. Der Dienst sieht ihn deshalb nur durch (`REGALREIN.plan`: nur bekannte Felder, Zahlen und kurze Wörter,
  höchstens 400 Teile und 30.000 Zeichen). Ganz gelesen und begrenzt wird er in jedem Browser, der ihn baut (`BAUPLAN.lies`), wie jeder Plan eines Fremden.
- Auf der öffentlichen Seite gibt es die Bibliothek der nachgebauten Dinge noch nicht (404, wie beim Nachbauen).
- Fehlt die Datenbank oder antwortet der Dienst nicht, ist die Bibliothek wie ohne sie.

## Geprüft

`viz3/test/unit/planer_regal.test.mjs` (Namen, Pläne, Kategorien, Gleiches), `planer_dinge.test.mjs` (Dienst und Datenbank), `viz3/test/planer_ideen_regal.py` (im Browser, mit gespieltem Dienst: Liste, Karte, Suche, in den
Garten, hinauf, ohne Netz, am Telefon), `tools/erprobung/laufzeit.sh` (zwanzig auf einmal in Cloudflares eigener Laufzeit).
