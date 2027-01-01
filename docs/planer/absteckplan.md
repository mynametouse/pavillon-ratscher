# Der Absteckplan: jeden Punkt mit zwei Maßbändern finden

Falko, 31.12.2026 (F17, Paket 6): „Zu jedem Beet, Weg und Baum die Entfernung von zwei Hausecken: Mit zwei Maßbändern findet man so jeden Punkt. Ein Blatt in der Mappe und eine Liste zum Abhaken am Handy“

**Vorher** sagte die Mappe, was gebaut wird und wie groß es ist, aber kein Blatt, wo im Garten es hinkommt.
**Jetzt** steht nach „So entsteht der Garten“ das Blatt „Abstecken“ mit allen Pflöcken und danach „Abstecken: die Maße in Metern“: zu jedem Pflock zwei Ecken und zwei Längen, in der Reihenfolge, in der gebaut wird. Ein Code auf dem Blatt öffnet dieselbe Liste am Handy: ein Pflock nach dem anderen, groß, mit Karte, zum Abhaken.

## Wie man es benutzt

Zwei halten je ein Maßband an die genannten Ecken, der Dritte zieht beide straff. Wo sich die zwei Längen treffen, kommt der Pflock hin. Gerade Linien mit der Schnur, runde mit dem Gartenschlauch, dann Sand darauf.
Zuerst misst man das Haus nach („Zur Probe“). Ist es etwas länger als im Plan, trägt man die gemessene Länge am Handy ein, und alle Längen rechnen sich um.

## Wie der Planer rechnet

- **So wenige Pflöcke wie möglich.** Ein Kreis braucht nur die Mitte und eine Schnur, ein Weg nur seine Mittellinie, ein Hochbeet nur die lange Kante, ein Quader die vier Ecken und die Diagonale zur Probe. Bei freien Formen liegt ein Schlauch durch die Pflöcke höchstens 10 bis 30 cm neben der geplanten Linie, je nach Ding (`GENAU`). Liegt eine Kante am Haus, am Weg oder an einem anderen Beet, bekommt sie keinen Pflock, die Liste sagt „sonst am Weg“.
- **So wenige Ecken wie möglich.** Jede weitere Ecke kostet einen Gang ums Haus. Gewählt werden Paare von Ecken, bei denen kein Band durchs Haus oder durch eine Hecke geht und sich die Bänder nicht zu flach kreuzen (`paare`).
- **Wie genau es wird.** Geschätzt, dass man ein Band auf 1 cm genau anhält und abliest und dass es 1,5 mm je Meter nachgibt; je flacher sich die Bänder kreuzen, desto mehr macht das aus (`fehler`). Die Liste nennt den mittleren und den größten Wert.
- **Weit weg vom Haus** kommen zwei Hilfspflöcke auf dem Weg dorthin, sorgfältig gemessen, und von ihnen geht es weiter, so wie Vermesser es tun. Direkt an der Wand heißt es „Wand, 3,00 ab A“.
- **Am Hang** ist ein straffes Band länger als die Strecke im Plan. Gerechnet wird, wie es über dem Boden liegt: für Erdarbeiten über den Boden von heute, für alles andere über den fertigen. Macht es überall weniger als 3 cm aus, zählt der Garten als eben.
- **Noch kein Haus:** Dann gelten die Ecken der Grenze.
- Rasen und Wiese sind, was übrig bleibt, und bekommen keine Pflöcke.

Gerechnet an 21 Entwürfen auf neun erfundenen Grundstücken (31.12.2026):

| Grundstück | Pflöcke | die Hälfte auf | alle auf | Codes |
|---|---|---|---|---|
| Reihenhaus, 168 m² | 31 bis 36 | 6 bis 8 cm | 13 cm | 1 |
| Schrebergarten, 300 m² | 79 | 7 bis 8 cm | 24 cm | 1 |
| kleiner Garten, 301 m² | 64 bis 71 | 5 bis 7 cm | 20 cm | 1 |
| L-Form, 777 m² | 139 bis 162 | 5 bis 6 cm | 21 cm | 1 |
| steiler Hang, 889 m² | 119 bis 147 | 5 bis 6 cm | 22 cm | 2 |
| eben, 974 m² | 131 bis 140 | 5 bis 6 cm | 22 cm | 1 |
| Hang, 1.557 m² | 201 bis 203 | 4 bis 5 cm | 19 cm | 3 |
| Hof, 3.278 m² | 215 bis 354 | 5 bis 7 cm | 37 cm | 2 bis 4 |
| großes Land, 8.000 m² | 499 bis 560 | 7 cm | 40 cm | 5 |

Das Rechnen dauert 10 bis 200 Millisekunden, auf 8.000 m² eine Sekunde.

## Der Code und die Seite am Handy

- **Die Liste steckt in der Adresse**, hinter dem `#`. Kein Server sieht sie, niemand meldet sich an, und die Seite braucht kein Netz mehr, solange sie offen bleibt. Haken und nachgemessene Längen liegen nur in diesem Browser (`gp-absteck:…`).
- **Orte statt Längen:** Der Code enthält, wo die Pflöcke stehen, nicht wie weit. Nur so kann das Handy die Längen umrechnen, wenn das Haus anders ist. 140 Pflöcke brauchen 1.100 Byte.
- **So groß, dass ihn jede Kamera liest.** Nachgestellt mit schrägem Blick, Unschärfe, Rauschen und Schatten: Ein Feld braucht dreieinhalb Bildpunkte. Darum ist es mindestens einen halben Millimeter breit; ein Code hat 4,5 bis 6,8 cm. Was nicht in einen passt (über 129 Felder), kommt in mehrere, geteilt nach Arbeitsschritten.
- **Alte Codes bleiben lesbar:** Die ersten vier Bit nennen die Form der Daten. Wer sie ändert, gibt ihr eine neue Nummer und liest die alte weiter (der Einheitentest hält einen gedruckten Code vom 31.12.2026 fest).
- Ein Adressstück fehlt: Die Seite sagt es und fällt nicht um (400 zufällige und 400 beschädigte Listen im Test).
- Der Schalter heißt `abstecken` (`grund/funktionen.js`): Ohne ihn gibt es die beiden Blätter, aber keinen Code und keinen Link.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `gg/gg_papier_absteck_rein.js` GGABSTECKREIN | rein: welche Pflöcke, von welchen Ecken, wie lang (`plan(D, Z)`), Boden unter dem Band (`boden`, `band`) |
| `gg/gg_papier_absteck_liste.js` GGABSTECKLISTE | rein: packen und lesen, Worte, umrechnen auf das gemessene Haus (`gemessen`), Codes (`mappe`) |
| `gg/gg_papier_absteck.js` GGABSTECK | rein: Zeichnung und Listen auf Papier |
| `gg/gg_papier.js` | `lies()` gibt Mittellinien und Boden mit; `GGPAPIER.abstecken()` öffnet die Liste ohne Mappe |
| `gg/gg_papier_blatt.js` | reiht die Blätter ein, Link „Pflöcke abhaken“ in der Leiste |
| `viz3/planer/abstecken.html`, `.js` | die Seite am Handy, am Laptop mit Karte links und „Aufs Handy holen“ |

Beides gilt in beiden Gärten: Die Mappe von Falkos Garten hat die Blätter auch (198 Pflöcke im Naturgarten, gemessen von Holzhaus, Werkstatt, Bungalow, Waschhaus und Carport).

Prüfungen: `viz3/test/unit/planer_absteck.test.mjs` (führen die gedruckten Längen an den Ort zurück? geht ein Band durchs Haus? liest das Handy dasselbe?), im Browser `viz3/test/planer_absteck.py` (`mappe`, `handy`, `breit`).

## Offen

- Auf einem echten Handy und auf echtem Papier hat es noch niemand versucht: Code scannen, drei Pflöcke setzen.
- Ein Knopf „Pflöcke abhaken“ bei „Plan & Listen“, ohne erst zu drucken (`GGPAPIER.abstecken()` ist da).
- Hausecken, an die man nicht herankommt (Anbau des Nachbarn, dichter Busch), kann man noch nicht abwählen.
