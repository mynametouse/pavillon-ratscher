# Der Garten an seinem echten Platz (`LAGE`)

Stand 22.12.2026. Anlass: „Der Bach fließt nicht wirklich da lang, wo er in Wirklichkeit fließt … eigentlich ist vom Haus etwas mehr Platz, da der nicht
so schräg lang fließt, sondern etwas paralleler … auch wie die Nachbargrundstücke angeordnet sind.“

**Der echte Platz ist der Normalzustand** (seit 22.12.2026, nachdem Falko ihn angesehen hat: „Der scheint korrekt zu liegen“).

| Adresse | veröffentlichte Seite, Offline-Datei | Testserver (`localhost`, `127.0.0.1`), Einheitentests |
|---|---|---|
| ohne Angabe | echter Platz | wie gezeichnet, damit ältere Prüfungen ihre Zahlen behalten |
| `?lage=alt` oder `?lage=zeichnung` | wie gezeichnet | wie gezeichnet |
| `?lage=echt` | echter Platz | echter Platz |

Eine Prüfung am echten Platz braucht also `?lage=echt` in ihrer Adresse. Zum Vergleichen wechselt im Luftbild der Knopf „Alte Lage“ / „Am echten Platz
zeigen“ ([luftbild.md](luftbild.md)).

## Was nicht stimmte

Der ganze Garten stand im Modell **23,5° gegen den Uhrzeigersinn verdreht** zur Welt. Die Welt (Gelände, Luftbild, Dorf) liegt auf amtlichen Daten, der Garten
auf der ersten Handzeichnung. Seit V19u folgte der Bach östlich vom Tor der echten Rinne, westlich davon noch der Zeichnung – daher der Knick am Tor.

| | wie gezeichnet | echt |
|---|---|---|
| Winkel zwischen Bach und Hauswänden | 38–44° | 20–23°, überall gleich |
| Platte bis Böschung | 17,3 / 14,5 m | 18,1 / 16,4 m |
| Waschhaus bis Böschung | | 6 m mehr |
| Tiefe des Grabens | 1,5 m | 0,8 m (Wasser bei −0,65 m) |
| Tor | 12 m daneben | an der Überfahrt |
| Unterstand der Werkstatt | am Südzaun | am Südzaun (22. bis 27.12.2026 stand er 12 m davor, `echt.werkstatt` war [0, 12]; seit V51 [0, 0]) |
| zweite Überfahrt 13 m weiter östlich | fehlte | zwei Fahrspuren (K2) |
| Ronalds lange Scheune, zwei Dächer auf seiner Wiese | fehlten | da |
| Sonne und Schatten | 20,5° falsch | richtig |

## Wie es gebaut ist

Gedreht wird der **Garten**, nicht die Welt. Alles hängt an einem Schalter (`LAGE.an`); **ist er aus, ist jede Zahl wie vorher** (`LAGE.nach` gibt dann genau
das Gegebene zurück), alte Prüfungen gelten weiter. Nur `core/gartenrahmen.js` liest die Adresse, alle anderen fragen `LAGE.an`. `LAGE.normal` sagt, was ohne
Angabe gilt.

- `core/gartenrahmen.js` (`LAGE`): die eine Drehung. `nach(x, y)` Zeichnung → Welt, `zurueck(x, y)`, `az(grad)` für Himmelsrichtungen, `winkel` im Bogenmaß,
  `M` als Matrix, `stelle({x, y, az})`, `kasten(x0, x1, y0, y1)` als Umriss, `nord` (so viele Grad liegt Norden im Modell westlich vom wahren Norden).
- **In Zeichnungsmaßen bleiben** `SITE.garden`, `SITE.trees`, `HEUTEFIX.gemalt()` – jedes Modul dreht seine eigene Abschrift. **In der Welt liegen** `SITE.path`, `STREAM`
  und die Nachbarn (`garden/nachbarn_echt.js`, `SITE.neigh`).
- `garden/site_lage.js`: berichtigte Umrisse, Ostgrenze, Tor, Weg. `garden/stream_geo.js`, `garden/stream.js`: gerader, flacher Graben, Überfahrt am Tor.
- `garden/ronald.js` (`RONALD`): Scheune, zwei Dächer, zweite Überfahrt. `garden/hof_hubert.js`: Huberts Hof nach den amtlichen Umrissen.
- `gbau/gb_rahmen.js`: gespeicherte Pläne und eigene Häuser werden beim Laden in den neuen Rahmen gerechnet und bleiben am selben Fleck im Garten.
- `game/walkable.js` (`ORT`): Orte hängen an ihrem Gebäude (`haus`), Gemerktes bleibt in Zeichnungsmaßen (`merke`, `lies`).
- `vehicles/vehicle.js`, `vehicles/trailer.js`: auch der gemerkte Platz von Auto, Traktor und Anhänger. Wer vor der Umstellung gefahren ist, findet das Auto neben
  dem Tor, nicht quer auf dem Weg. `grenzland/gl_data.js`: Garten und Moped stehen beim Bungalow.

## Prüfen

`lage_schau` (Bilder beider Fassungen aus denselben Blicken, Winkel Bach zu Wänden), `lage_leben` (Orte, Türen, Tiere), `lage_pavillon`, `lage_dump` (Zahlenvergleich),
`lage_modi` (jeder Modus einmal am echten Platz; zu Fuß vom Tor zu jedem Ort, Auto und Traktor durchs Tor, Rasenmäher, Nacht, Nachbarn und Tiere über den Tag;
einzelne Teile als Argument, z. B. `lage_modi:orte,gang`);
Einheitentests `viz3/test/unit/lage*.test.mjs`, `nachbarn_echt.test.mjs`. Themenliste: `viz3/extra/lage/tests.txt`.

## Geschätzt oder offen

- Tiefe und Breite des Grabens am Tor; ob die zweite Überfahrt zum Garten gehört; genaue Größe der Betonplatte (die Blechgarage misst 3 × 3 m).
- Waschhaus, Carport und Holzhaus auf etwa 1 m genau (im Luftbild unter Bäumen oder jünger als das Bild). Zwei Bandmaße je Haus von den Ecken des Bungalows reichen.
- Huberts Tor, Zäune und die meisten Höhen; Überfahrten weiter unten am Bach sind nicht gebaut.
- Das gebackene Licht im Pavillon gilt noch für die alte Sonnenrichtung.
