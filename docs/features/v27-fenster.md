# V27 Fenster „Waldgarten“: wer wem hilft, was man davon isst, wer hier wohnt

Zweig `feat/natur-praxis`. Falko, 23.12.2026: „aus Waldgartenperspektive … und aus Ökosystemperspektive, wie die Pflanzen untereinander interagieren … ich möchte mich auch
von dem Garten ernähren können“. Gerechnet wird in `GPWALD` ([Rechnung](natur-waldgarten.md)), die Angaben je Pflanze stehen in `waldgarten.json`; hier ist nur, was man
davon sieht.

## Wo es ist

„Werkzeuge“ → Spalte „Prüfen“ → **Waldgarten**, vier Reiter in einem Fenster links. Es bleiben zehn Werkzeuge: „Rundgang“ und „Jahre“ sind zusammen **„Zeitraffer“**
(ein Tag, zehn Jahre). Die alten Namen führen weiter hin, die Suche kennt beide.

- **Miteinander:** Im Bild liegen Linien von Pflanze zu Pflanze: grün hilft, orange stört, dick heißt viel. Die Maus auf einer Linie sagt den Satz dazu. Das Bild fliegt so nah
  heran, dass die Pflanzen es füllen. Wer eine Pflanze anklickt, sieht nur noch ihre Linien und links, was ihr hilft, was sie stört und was sie weitergibt; ein Klick auf einen
  Satz geht zum Nachbarn. Ohne Wahl: drei Dinge, die gut laufen, zwei, die fehlen, die übrigen auf einen Klick.
- **Essen:** Kilo im Jahr, wie viele Tage zwei Menschen davon satt werden, Energie, Eiweiß und Vitamin C getrennt. Zwölf Teller zeigen, was in welchem Monat darauf liegt, erst
  das Frische, dann der Vorrat; der grüne Rand ist der Anteil an dem, was zwei Menschen brauchen. Darunter **„So wird mehr daraus“** mit drei Vorschlägen und, wo nötig, **„Vor dem
  Essen“**: womit man etwas verwechseln kann und was giftig ist (Bärlauch, Narzissen, Bohnen, Pilze …).
- **Tiere:** wer hier wohnt, jeder mit Bild; ein Klick sagt, warum und wozu er gut ist. Darunter, wer käme oder bliebe, wenn etwas da wäre – „Hinlegen“, „Aufhängen“, „Anlegen“.
- **Aufbau:** ein gezeichneter Schnitt durch den bepflanzten Teil des Gartens mit seinen acht Stockwerken. Was fehlt, steht gestrichelt da; ein Klick darauf zeigt, was es füllt.
  Dazu, wie viel Arbeit das alles im Jahr macht.
- **Ein Regler für alle vier:** der Garten in 1 bis 20 Jahren. Das Bild geht mit; beim Schließen gilt wieder das Jahr von vorher.
- **„Setzen“** sucht den Platz (Sonne jetzt und in zehn Jahren, Platz bis ausgewachsen, Abstand zu Grenze, Weg und Bach), stellt alles in einem Schritt „Rückgängig“ hin und sagt
  oben im Fenster, was sich dadurch ändert („20 kg mehr Ernte im Jahr, Blüten auch im Juni, ein Zuhause für Schwebfliege und Rotkehlchen“).
- **Im leeren Garten** setzt der erste Klick eine ganze Pflanzinsel: eine der Inseln aus dem Regal „Ecken“ (`GBSZENEN`, Gruppe `insel`), sonst eine Gilde um einen Obstbaum.

Nicht doppelt: Was gerade reif ist, steht in „Gartenjahr: Ernte“, was wann blüht in „Gartenjahr: Blüte“, die Arbeit in „Pflege und Technik“. Das Fenster führt dorthin.

## Technik

| Datei | Aufgabe |
|---|---|
| `gg/gg_waldgarten.js` (GGWALD) | das Fenster: sammelt Pflanzen (`p:<Nr>`), Bäume von heute (`b:<Nr>`), Gebautes (`g:<Nr>`), fragt `GPWALD.rechne`, zeichnet die Seiten, setzt |
| `gg/gg_waldgarten_rein.js` (GGWALDREIN) | rein: welche Linien, wie sie sich biegen, Teller, Zahlen in Worten |
| `gg/gg_waldgarten_schnitt.js` (GGWALDSCHNITT) | rein: der Schnitt durch den Garten |
| `gg/gg_waldgarten_bild.js` (GGWALDBILD) | kleine Bilder: Pflanzen von ihren Karten, Ernte aus ihren Modellen, 16 Tiere aus den Körpern, die durch den Garten laufen, 27 kleine gezeichnet |
| `gg/gg_waldgarten_netz.js` (GGWALDNETZ) | die Linien über dem Bild (SVG), in allen drei Ansichten; rechnet nur, wenn sich Blick oder Linien ändern |
| `shell/css/gg_waldgarten.css` | Aussehen |

- **Beete zählen mit** (`beetPaare`): `GPWALD` kennt einzelne Pflanzen, ein Beet ist ein Ding mit vielen Arten. Für „Miteinander“ werden ihm bis zu vier Arten je Beet als Pflanzen gezeigt, an der Stelle
  des Beets, die dem nächsten Baum oder Strauch am nächsten liegt; was es über sie sagt, gilt für das Beet. Über ihr Licht sagt es dort nichts, das wäre ungerecht.
- **Lücken in einem Satz** (`GGWALDREIN.kurzSatz`, `knapp`): zugeklappt steht nur, was los ist, immer als ganzer Satz; der volle Text kommt beim Überfahren und beim Aufklappen.
- **Vor dem ersten Öffnen passiert nichts:** keine Datei geladen, nichts gerechnet, kein Zeichenaufruf mehr. Zu ist zu: keine Linie, kein Takt.
- **Von außen:** `GG.tue('waldgarten')` (letzter Reiter), `GG.tue('miteinander' | 'essen' | 'tiere' | 'aufbau')`, `GGWALD.setze({ id, o, n })`.
- **Solange „Miteinander“ über eine gewählte Pflanze spricht,** sind ihre Eigenschaften rechts bis auf den Namen eingeklappt (`GG.melde({ spricht })`, ein Klick klappt sie auf).

## Tests

- `test/unit/v27_waldgarten.test.mjs`: Linien, Gruppen, Teller, Zahlen in Worten, Schnitt, jedes Tier aus `waldgarten.json` hat sein Bild.
- `test/unit/v26_werkzeuge.test.mjs`, `test/v26_werkzeuge.py`: zehn Werkzeuge, alte Namen führen weiter hin.
- `test/v27_waldgarten.py`: das Fenster mit der echten Maus bei 1280 × 631, leerer Garten, kleiner Waldgarten und der fertige Garten „Waldgarten“, alle Seiten mit Bildern.
