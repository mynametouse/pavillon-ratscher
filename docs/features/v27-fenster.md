# V27 Fenster „Waldgarten“: wer wem hilft, was man davon isst, wer hier wohnt

Zweig `feat/natur-praxis`. Falko, 23.12.2026: „aus Waldgartenperspektive … und aus Ökosystemperspektive, wie die Pflanzen untereinander interagieren … ich möchte mich auch
von dem Garten ernähren können“. Gerechnet wird in `GPWALD` ([Rechnung](natur-waldgarten.md)), die Angaben je Pflanze stehen in `waldgarten.json`; hier ist nur, was man
davon sieht.

## Wo es ist

„Werkzeuge“ → Spalte „Prüfen“ → **Waldgarten**, vier Reiter in einem Fenster links. Es bleiben zehn Werkzeuge: „Rundgang“ und „Jahre“ sind zusammen **„Zeitraffer“**
(ein Tag, zehn Jahre). Die alten Namen führen weiter hin, die Suche kennt beide.

- **Miteinander:** Im Bild liegen Linien von Pflanze zu Pflanze: grün gibt etwas, orange nimmt etwas weg, dick heißt viel. Die Maus auf einer Linie sagt den Satz dazu. Wer eine
  Pflanze anklickt, sieht nur noch ihre Linien und links, was ihr hilft, was sie stört und was sie weitergibt. Ohne Wahl: drei Dinge, die gut laufen, und drei, die fehlen.
- **Essen:** Kilo im Jahr, wie viele Tage zwei Menschen davon satt werden, Energie, Eiweiß und Vitamin C getrennt. Zwölf Teller zeigen, was in welchem Monat darauf liegt, frisch
  oder blasser aus dem Vorrat; der grüne Rand ist der Anteil an dem, was zwei Menschen brauchen. Darunter, was am meisten brächte.
- **Tiere:** wer hier wohnt, wer nur zum Fressen kommt, jeder mit Bild, und was fehlt, damit mehr bleiben – „Hinlegen“, „Aufhängen“, „Anlegen“.
- **Aufbau:** ein gezeichneter Schnitt durch den Garten mit seinen acht Stockwerken. Was fehlt, steht gestrichelt da.
- **Ein Regler für alle vier:** der Garten in 1 bis 20 Jahren. Das Bild geht mit; beim Schließen gilt wieder das Jahr von vorher.
- **„Setzen“** sucht den Platz (Sonne jetzt und in zehn Jahren, Platz bis ausgewachsen, Abstand zu Grenze, Weg und Bach), stellt alles in einem Schritt „Rückgängig“ hin und sagt
  oben im Fenster, was sich dadurch ändert.

Nicht doppelt: Was gerade reif ist, steht in „Gartenjahr: Ernte“, was wann blüht in „Gartenjahr: Blüte“, die Arbeit in „Pflege und Technik“. Das Fenster führt dorthin.

## Technik

| Datei | Aufgabe |
|---|---|
| `gg/gg_waldgarten.js` (GGWALD) | das Fenster: sammelt Pflanzen (`p:<Nr>`), Bäume von heute (`b:<Nr>`), Gebautes (`g:<Nr>`), fragt `GPWALD.rechne`, zeichnet die Seiten, setzt |
| `gg/gg_waldgarten_rein.js` (GGWALDREIN) | rein: welche Linien, wie sie sich biegen, Teller, Zahlen in Worten |
| `gg/gg_waldgarten_schnitt.js` (GGWALDSCHNITT) | rein: der Schnitt durch den Garten |
| `gg/gg_waldgarten_bild.js` (GGWALDBILD) | kleine Bilder: Pflanzen von ihren Karten, Ernte aus ihren Modellen, 16 Tiere aus den Körpern, die durch den Garten laufen, 19 kleine gezeichnet |
| `gg/gg_waldgarten_netz.js` (GGWALDNETZ) | die Linien über dem Bild (SVG), in allen drei Ansichten; rechnet nur, wenn sich Blick oder Linien ändern |
| `shell/css/gg_waldgarten.css` | Aussehen |

- **Vor dem ersten Öffnen passiert nichts:** keine Datei geladen, nichts gerechnet, kein Zeichenaufruf mehr. Zu ist zu: keine Linie, kein Takt.
- **Von außen:** `GG.tue('waldgarten')` (letzter Reiter), `GG.tue('miteinander' | 'essen' | 'tiere' | 'aufbau')`, `GGWALD.setze({ id, o, n })`.
- **Solange „Miteinander“ über eine gewählte Pflanze spricht,** sind ihre Eigenschaften rechts bis auf den Namen eingeklappt (`GG.melde({ spricht })`, ein Klick klappt sie auf).

## Tests

- `test/unit/v27_waldgarten.test.mjs`: Linien, Gruppen, Teller, Zahlen in Worten, Schnitt, jedes Tier hat sein Bild.
- `test/unit/v26_werkzeuge.test.mjs`, `test/v26_werkzeuge.py`: zehn Werkzeuge, alte Namen führen weiter hin.
- `test/v27_waldgarten.py`: das Fenster mit der echten Maus bei 1280 × 631, leerer Garten und kleiner Waldgarten, alle Seiten mit Bildern.
