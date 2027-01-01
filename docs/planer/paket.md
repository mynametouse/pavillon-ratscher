# Ein Garten als Paket: was hineinpasst und was für Ratscher noch fehlt

Stand 28.12.2026, zu Falkos Anweisung F4. Ein Garten ist eine Datei. Das Programm bekommt sie und baut daraus Boden, Häuser, Wege, Bäume und Umgebung.
Format und Prüfung: `viz3/src/grund/grund_schema.js` (`GRUND.lies`), daraus wird `window.SITE` (`grund_ort.js`). Beispiele: `viz3/planer/beispiele/*.json`.

Grundregeln: Meter, x nach Osten, y nach Norden, Ursprung = `ort`. Höhen zählen vom Boden an der Stelle. Richtungen sind Kompassgrad (0 Nord, 90 Ost).
Jede neue Angabe ist freiwillig; fehlt sie, ist es wie heute. Was das Programm an einem Ding nicht kennt, bleibt im Paket stehen, es geht nichts verloren.

## 1. Passt heute schon

| Ratscher | Im Paket | Beim Umrechnen beachten |
| --- | --- | --- |
| `site.garden` | `grenze` | ohne doppelten Endpunkt, gegen den Uhrzeiger (die Prüfung dreht es selbst) |
| Bodenhöhe `zB(x, y)` | `gelaende { x0, y0, schritt, nx, ny, z: [cm] }`, dazu `fern` (gröber) | Schritt 0,5 m im Garten, 5 m in der Ferne; höchstens 2000 × 2000 Punkte |
| `site.trees` + `echt.trees` + `namen` | `bestand: { typ: 'baum', x, y, krone, hoehe, art, name }` | `krone` ist der **Durchmesser**, bei euch steht der Radius; `art` deutsch (`erle`, `weide`, `eiche` …) |
| Zaun mit Tor | `{ typ: 'zaun', linie, hoehe, breite, art, tor: Meter entlang der Linie bis zur Mitte des Tors }` | ein Tor je Linie; `art` latten, holz, bretter, staketen oder jaegerzaun wird Holz, alles andere Maschendraht |
| Hecken, Mauern | `{ typ: 'hecke' oder 'mauer', linie, hoehe, breite, art }` | |
| Tor ohne Zaun | `tor: [x, y]`, eine Stelle der Grenze | freiwillig; ein Tor im Zaun geht vor, ohne beides gilt die Stelle am nächsten Weg (`karte.md`, „Tor“) |
| Wege, Hof, Terrasse, Beete | `{ typ: 'weg', linie, breite, belag }`, `{ typ: 'flaeche', umriss, art }` | Belag: asphalt, pflaster, platten, kies, erde, gras, holz |
| Gebäude als Umriss | `{ typ: 'haus', name, funktion, grundriss, traufe, first, dach, az, flaechen }` | `az` ist die Richtung des Firsts; `flaechen` das Dach genau, falls es keins der acht üblichen ist |
| Bach als Linie | `{ typ: 'wasser', art: 'bach', linie, breite }` | Ufer und Bett macht das Programm, siehe unten |
| Nachbarn, Straßen, Wald | `umgebung { radius, haeuser, baeume, wege, wasser, flaechen, linien }` | dieselben Dinge wie im Garten; Bäume kurz als `[x, y, krone, hoehe, art]` |
| Klima, Boden, Quellen | `klima`, `boden`, `quellen` | |
| was die Ämter über den Ort wissen | `nass`, `schutz`, `bplan`, `kleingarten` | findet Schritt 3 selbst, ohne Angabe fehlen nur die Hinweise dazu; Aufbau in `karte.md`. In `bplan.plaene[]` sind `plan`, `text` und `gruende` Links |

## 2. Fehlt, und so würde ich es ergänzen

Geordnet danach, wie viel es für Ratscher ausmacht. „Alle“ heißt: Davon hat jeder Garten etwas, das baue ich zuerst.

| Was | Vorschlag | Ohne Angabe | Für | Baut |
| --- | --- | --- | --- | --- |
| **Türen** (gebaut am 28.12.) | `haus.tueren: [{ x, y, b, h, art: 'haustuer', 'terrasse', 'neben' oder 'tor' }]`; x, y ein Punkt an der Hauswand, die Blickrichtung ergibt sich aus der Wand | `geschaetzt: true`: niemand hat sie bestätigt, sie steht aber dort, wo die Karte sie gezeigt hat (Schritt 3, seit dem 28.12.). `weg: true` an einem Eintrag: diese geschätzte Tür gibt es nicht. Eine Art, die in der Liste steht, wird nicht mehr geschätzt; jede andere schon: Haustür zur Straße, Terrassentür zum Garten, am Hang in dem Geschoss, das dort auf Gartenhöhe liegt | alle | Planer |
| **Aussehen** (gebaut am 28.12.) | `haus.aussehen: { wand: { stoff, farbe }, sockel, giebel: false oder { stoff, farbe }, dach: { stoff, farbe }, rahmen, sprossen: 0, 1 oder 2, laeden: Farbe oder false, tuer, tor, fenster: { b, h, bruestung, achse } }`; Farben `#rrggbb`, die Stoffe stehen in `grund/bau/aussehen_form.js`. Jeder Teil darf fehlen | was fehlt, wird passend zu Gegend und Nutzung erfunden und so gekennzeichnet. Im 3D-Garten stellt es jeder mit einem Klick auf sein Haus ein (`welt/haus_wahl.js`); das liegt beim Entwurf (`haus-aussehen-v1`) und geht vor | alle | Planer |
| **Kleine Dinge von heute** (Tisch, Bank, Tank, Spielgerät, Trittsteine) | neue Art `{ typ: 'ding', was: Typ im Katalog, x, y, az, o: Maße }`; gebaut mit demselben Katalog wie Geplantes, verschieben und wegnehmen wie Gebäude | nichts | alle | Planer |
| **Eigener Körper** eines von Hand gebauten Hauses | `haus.modell: 'bungalow'`. Das Paket sagt, wo und wie gedreht, ein Baustein im Programm sagt, wie es aussieht. Bei Nachbarn genauso | das Haus wird aus dem Umriss gebaut | Ratscher | beide, siehe 3. |
| **Räume** | `haus.raeume: [{ name, umriss, z: Fußboden über dem Gelände, hoehe, art }]`. Mit `modell` bringt der Baustein sein Inneres selbst mit, dann dienen sie Plan, Beratern und dem Hineingehen | Häuser sind zu | alle | Planer, nach den Türen |
| **Bach genauer** | `wasser.tiefe` (Bett unter dem Ufer), `wasser.stand` (Wassertiefe), auf Wunsch eine Höhe je Punkt der Linie `[x, y, z der Sohle]`; `durchlass: [{ x, y }]` für Rohre unter Wegen | aus der Breite geschätzt | alle | Planer |
| **Kante im Hang** | `mauer.haelt: m` (so viel höher ist der Boden dahinter) und `treppe { linie, breite, stufen, stoff }` als Bestand. Ein Raster verschmiert eine senkrechte Kante sonst über einen Schritt | Mauer steht frei im Gelände | alle | Planer, mit den Stufen |
| **Ankommen** | `start: { x, y, az }` | am Tor, sonst am Ende des längsten freien Blicks | alle | Planer |
| **Teile des Programms**, die nur dieser Garten hat (Werkstatt mit Maschinen, Dorf, Pavillon mit Bauphasen, Fahrzeuge, Spiel) | `teile: ['werkstatt', 'dorf', 'pavillon', 'spiel']`. Jeder Teil ist ein Stück, das nur geladen wird, wenn der Garten es nennt. Ins Paket kommt der Name, nicht der Inhalt | keiner | Ratscher | ihr, ich passe die Naht an |
| **Mehrere Tore** | `zaun.tore: [{ bei: m, b, art }]`, `tor` bleibt gültig | ein Tor | alle | Planer |

Das **Gebäude der Werkstatt** ist damit ein `haus` mit `modell: 'werkstatt'`, ihre Maschinen und das Sägewerk sind der Teil `werkstatt`.

## 3. Was ich von euch brauche

1. **Das Paket selbst, von einem Skript erzeugt, nicht von Hand** (Vorschlag: `viz3/extra/ratscher-paket/`, Ergebnis `viz3/gaerten/ratscher.json`): aus `site.json`, `BUILD`, `zB` und den richtiggestellten Orten, Richtungen und Größen. So bleibt es gleich, wenn Falko etwas geraderückt. Fangt mit Abschnitt 1 an, die Felder aus Abschnitt 2 tragt ihr gleich mit ein, sie stören nicht.
   Prüfen: `GRUND.lies(text)` muss ohne `fehler` und ohne `hinweise` sein.
2. **Ein Haus als Probe für `modell`**, das kleinste (Waschhaus): ein Baustein `baue({ x, y, az, z })`, der auf Zuruf baut statt beim Laden an einer festen Stelle, und Gruppe, Stoßkörper, Böden, Türen und Lampen zurückgibt. Das Verzeichnis dazu (Name → Baustein) lege ich in `viz3/src/grund/koerper.js` an, sobald der erste da ist; danach folgt ein Haus nach dem anderen.
3. **Eine Liste, was an einer festen Stelle hängt** und kein Ding im Bestand ist (Werkbank, Strom, Lampen, Sitzplätze, Geräusche), damit nichts verloren geht.
4. **Keine privaten Rohdaten:** Das Repo ist öffentlich. Ins Paket kommt nur, was heute schon in `viz3/site.json` steht, also keine Adresse und kein Flurstück; `ort` auf zwei Nachkommastellen reicht für Sonne und Klima.

## 4. Was nicht ins Paket gehört

- **Entwürfe und Speicherstände.** Falkos gespeicherte Entwürfe bleiben unter `pav-…`, der Planer fasst sie nicht an. Laufen beide einmal in einem Programm, sagt das Programm und nicht das Paket, welcher Speicherraum gilt (`SAVE.raum`, `core/save.js`).
- **Bauphasen und Ideen.** Das sind Entwürfe auf dem Bestand, nicht der Bestand.
- **Amtliche 3D-Dächer** anderer Grundstücke: Sie werden bei jedem Öffnen frisch geladen und nie gespeichert (`docs/planer/daten.md`). Bei Ratscher sind die Häuser selbst vermessen, das ist etwas anderes.

## 5. Reihenfolge

Zuerst die Türen (jeder Garten, und die Entwürfe rechnen dann mit den echten), dann kleine Dinge von heute und das Aussehen, dann Bach und Kanten, dann Räume. `modell` und `teile` fangen an, sobald der erste Baustein von euch da ist.
Ist ein Feld gebaut, rückt es hier von Abschnitt 2 nach Abschnitt 1.
