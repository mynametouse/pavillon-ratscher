# Das Werkzeug: `werkzeug/garten.mjs`

Eine Datei, Node 18 oder neuer, kein Netz. `node werkzeug/garten.mjs hilfe` zeigt alle Befehle. Statt einer Datei geht überall `muster:reihenhaus`, `muster:hang` und so weiter, zum Ausprobieren.

## Die Datei des Grundstücks

JSON, Zeilen mit `//` sind Bemerkungen. Alles in Metern, x nach rechts, y nach oben. Der Nullpunkt ist frei, am einfachsten die linke untere Ecke des Plans.

| Feld | Was hineingehört |
|---|---|
| `grenze` | Ecken der Reihe nach, mindestens drei. **Pflicht** |
| `haeuser` | `grundriss`, `hoehe`, `name`, `tueren: [{ an: [x, y], art: "terrasse" \| "haustuer" \| "tuer" }]`. Das Wohnhaus zuerst. Schuppen und Garage sind weitere Einträge |
| `nord` | um wie viel Grad die Oberkante der Zeichnung im Uhrzeigersinn von Norden wegzeigt: 0 oben ist Norden, 90 oben ist Osten |
| `tor`, `strasse` | Punkt des Eingangs, Linie der Straße |
| `land` | Bundesland, für Grenzabstände. Fehlt es, gilt eine vorsichtige Regel |
| `nachbarn` | Grundrisse der Nachbarhäuser: Schatten und Einblick |
| `baeume`, `straeucher` | `an`, `krone` (Durchmesser), `hoehe`, `art`; `an`, `breite`, `hoehe` |
| `belag`, `wege`, `zaeune` | was schon da ist und bleiben soll |
| `gefaelle` | `{ nach: "S", cm_je_m: 6 }`, wohin es fällt |
| `boden`, `bach`, `ort` | `sand`, `lehm`, `ton`, `moor`; Linie und Breite; `{ lat, lon }` außerhalb von Deutschland |
| `zeigen` | Stellen, auf die jemand gezeigt hat: `kueche`, `eingang`, `blick`, `einblick`, `laut`, `nass`, `frei` |
| `schrebergarten` | `true` oder der Name der Anlage: ein Drittel Obst und Gemüse, eine Laube bis 24 m² (`grundstuecke.md`, „Schrebergarten“) |
| `wuensche` | Antworten mit den Wörtern aus `garten.mjs fragen` |

Vor einem Umbau ist `belag` das, was bleibt. Was wegsoll, lässt man weg und sagt es dazu.

## Befehle

| Befehl | Ergebnis |
|---|---|
| `lesen datei` | Befunde mit Folgen, Sonne, passende Ideen, offene Fragen |
| `entwerfen datei --aus ordner --n 3` | `vergleich.html` (alle nebeneinander), je Entwurf ein Plan (`.svg`), eine Mappe zum Drucken (`-mappe.html`, rund zehn Blätter A4: Plan, Bauzeichnung mit Maßen, Zeitplan, Pflanzen, Einkauf nach Händlern, Arbeiten im Jahr), Zahlen (`.json`), dazu `bericht.md` |
| `entwerfen datei --idee kreise` | nur diese Idee; die Kürzel stehen bei `lesen` |
| `zeichnen datei --bild plan.svg` | das Grundstück von heute, oder den eigenen Entwurf mit bepflanzten Beeten und Stückzahlen |
| `pruefen datei --bild plan.svg` | prüft den eigenen Entwurf: Flächen, Überschneidungen, Wege, Sonne, Grenzabstände, Kronen |
| `beet --m2 12 --licht sonne --boden trocken` | Pflanzen mit Stückzahl, Höhe und Blüte; `--stil` wählt eine Mischung, `--umriss "[[0,0],…]"` eine Form |
| `pflanzen --licht schatten --hoehe 1-3 --land BY` | Bäume, Sträucher, Obst und Gemüse mit Größe und Grenzabstand; `--ungiftig`, `--monat`, `--name` |
| `sonne datei --punkt 8,17` | Stunden im März, Juni und Dezember an einer Stelle |
| `recht --land TH --pflanze hainbuche --hoehe 2` | Grenzabstände mit Paragraf |

## Ein eigener Entwurf

Das Feld `entwurf` in derselben Datei (`probe --mit-entwurf` zeigt ein ganzes Beispiel). Gezeichnet wird der Reihe nach, das Letzte liegt oben: erst die Pflanzung als Grund, dann die Räume darauf. So bleibt nie eine Lücke.

- `flaechen`: `art` ist `gehoelz`, `beet`, `vorgarten`, `rasen`, `wiese`, `obst`, `terrasse`, `platz`, `kueche`, `spiel`, `hof`, `stell` oder `wasser`; dazu `name`, `P` (Ecken), bei Bedarf `rund: true` und `belag`. Ein Beet nimmt `bepflanzung`, sonst entscheidet die Sonne
- `wege`: `linie`, `breite`, `belag`
- `hecken`: `linie`, `breite`, `hoehe`
- `baeume`, `straeucher`: `an` und `id` aus `garten.mjs pflanzen`, dann kennt das Werkzeug Größe und Abstand
- `bauten`: `P`, `name`, `hoehe`, `heizt: true` für alles, worin man sitzt oder heizt

`pruefen` und ändern, bis unter „Ändern“ nichts mehr steht. Ausnahmen sind erlaubt, wenn man sie begründet: Ein reiner Pflanzengarten braucht keinen Rasen.

## Gut zu wissen

- Preise sind Richtwerte in deutschen Baumärkten und Baumschulen, ohne Arbeitslohn. Mit Firma wird es ein Mehrfaches (`kosten.md`).
- Die Pläne sind Skizzen im Maßstab. Verbindlich sind Lageplan, Bauamt und Nachbarrecht.
- Nichts verlässt den Rechner. Trotzdem gehören Adressen und Namen von Nachbarn nicht in Dateien, die man weitergibt.
