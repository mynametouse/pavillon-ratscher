# Gestaltungsvorschläge in acht Stilen (Branch `feat/garten-gestalt`)

Falko, 19.12.2026, 23:35: „komplette Gestaltungsvorschläge … für den gesamten Garten out of the box … Garten-Designs, die zwar
Bisheriges aufgreifen, aber den Garten völlig neu designen und neue Stile verpassen … basierend auf bestehenden Gebäuden (Achtung: die
Garage steht aktuell noch an ursprünglichem Ort, es gibt noch keinen Pavillon, der ist nur eine Idee)“. Gewählt: alle acht Stile.

## Bedienung

Bibliothek → **Ideen** → ganz oben **„Stile – der ganze Garten neu gestaltet“**: acht Karten mit Skizze (Bauerngarten, Naturgarten,
japanisch inspiriert, modern und klar, englischer Landhausgarten, Selbstversorger, mediterran winterhart, skandinavisch Wald). Ein Klick
legt den ganzen Garten in diesem Stil in einen neuen Entwurf (wie eine Idee: Bauphase 0, die Garage auf der Platte, kein Pavillon, die
Gebäude von heute bleiben) und zeigt ihn im Vogelblick. **„Noch eine“** zeichnet danach den nächsten Vorschlag im selben Stil (nächster
Seed). Alles lässt sich danach bearbeiten wie jeder Entwurf; Kosten, Pflanzliste und Maßplan kommen aus dem Rahmen.

## Was einen Stil macht (`viz3/src/gbau/gb_ideen_daten.js` `GESTALT`, rein)

Ein Stil ist ein eigenes Thema (`stuecke` wie bei `THEMEN`) plus sein Aussehen: Farbschema der Bauten (`stil`, dazu `STILE_MEHR`: Weiß,
Ocker), Wegbelag (`weg`), was den freien Boden füllt (`fuell`: Rasen oder Wiese) und seine Pflanzen (`pal`). Nur Pflanzen aus der
Datenbank, die im Tal wachsen – „japanisch“ ist mit Eibe, Kiefer und Kirschblüte nachempfunden, „mediterran“ ohne Rosmarin (−8 °C).

| Stil | Hauptstück (neu) | Farben | Weg | Boden |
|---|---|---|---|---|
| Bauerngarten | `wegekreuz`: vier Beete (Gemüse, Stauden) zwischen zwei Wegen, niedrige Hecke, Kräuter und Blumen ringsum | Tannengrün | Mulch | Wiese |
| Naturgarten | Teich, `gehoelz` (heimische Bäume und Sträucher), Wildhecke, Insekten | Lärche | Mulch | Wiese |
| Japanisch inspiriert | Teich, `kiesgarten` (Kies unter 20 m² je Fläche, Trittsteine, Eibe und Felsenbirne), Holzdeck | Schwarz | Kies | Rasen |
| Modern und klar | `achse`: Terrasse, Rasen zwischen Schnitthecken, langes Wasserbecken, ein Solitär | Grau | Platten | Rasen |
| Englischer Landhausgarten | `rabatten`: großer Rasen mit Staudenbeeten zu beiden Seiten, Bank; Rosenbögen, Pergola mit Wein | Weiß | Kies | Rasen |
| Selbstversorger | Küchengarten (wie das Thema) | Lärche | Mulch | Wiese |
| Mediterran, winterhart | `kiesgarten` mit Lavendel, Thymian, Salbei; Pergola mit Wein; Quitte, Mispel | Ocker | Kies | Wiese |
| Skandinavisch, Wald | `lichtung`: Wiese zwischen Kiefer, Lärche, Eberesche …, Waldboden darunter, Holzdeck; Sauna | Schwedenrot | Mulch | Wiese |

Zum Schluss füllt `restFuellen` den freien Boden mit dem Boden des Stils (Stücke ab 3 × 2,5 m). Die Regeln der Ideen gelten weiter:
nichts, wovor die Berater warnen; Wege als Netz vom Tor; derselbe Seed derselbe Garten. Ohne `gestalt` ändert sich an den Ideen nichts
(gleiche Zufallsfolge, die ausgesuchten Gärten bleiben).

## Mit Umbau (V21u, Teil 1 und 2; Falko, 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“)

Im Regal „Ideen“ steht über den Karten **Bestand bleibt / Bestand darf sich ändern**. Mit dem zweiten kommt je Gebäude von heute eine Zeile
mit dem, was ein Stil-Garten dort tun darf (`UMBAU_DARF`, voreingestellt nach Falkos Worten `UMBAU_VOR` in `gg/gg_ideen.js`; gespeichert im
Browser unter `pav-ideen-umbau`): Garage, Gewächshaus und Waschhaus versetzen oder abreißen, die Werkstatt ein Stück versetzen, an Holzhaus,
Bungalow und Carport anbauen. Holzhaus, Bungalow und Carport werden nie versetzt oder abgerissen.

- **Abwägen:** `umbauVarianten` zeichnet den Garten, wie er steht, und bis zu drei Änderungen, eine je Garten (nach dem Seed); `GBIDEEN.wert`
  bewertet sie, jede Änderung kostet etwas (`UMBAU_STRAF`). Gezeigt wird die beste, der Kartentext nennt den Eingriff.
- **Versetzen** (`opt.versetzen`, `versetze()` in `gbau/gb_ideen.js`): Platz mit 1 m Luft zu allem, nicht über dem Bach, Tür frei.
- **Anbauen** (`opt.anbau`, `anbaue()`): überdachte Terrasse, Vordach oder Schuppen als `anbau-*`-Stück; wie es ans Haus passt, rechnet der
  Planer (`gbau/gb_passung*.js`). Mindestens 3 m zur Grenze, 10 m zum Bach.
- **Die Garage auf der Platte:** In Bauphase 0 – von dort gehen die Ideen aus – steht die alte Blechgarage auf der Platte, und die ist keins
  der Gebäude in `BUILD` (dort steht die Garage der späteren Phasen). `GARAGE.entwurf(stand)` in `garden/garage.js` nimmt sie mit: `'weg'`
  – die Platte ist leer, Rasenmäher und Kanister stehen darauf; `'neu'` – die versetzte Garage steht auch in Phase 0 an ihrem neuen Platz,
  Tore, Mäher und Berater wissen es. `gbau/gb_bestand.js` ruft es nach jeder Änderung auf.
- **Offen:** Farbe der Fassade und des Dachs (Teil 3); in Phase 0 von Hand an der Garage auf der Platte ziehen (bisher über das Regal „Bestand“).

## Testen

- `stil_umbau` (Browser): der Schalter, die Zeilen, die Karten mit Eingriff und ihr Entwurf; die Garage auf der Platte abgerissen, versetzt,
  zurückgenommen. `node --test viz3/test/unit/stil_umbau.test.mjs`: versetzen, anbauen, bewerten.

- (20.12., garten-gestalt2: Qwens Sehtest A-2026-12-20-001 – mediterran und modern am schwächsten) Mediterran füllt den freien Boden mit Kies in Stücken unter 20 m² und Kräutern dazwischen; Modern ohne Feuer und Gästehaus, mit Gehölzen; Wald mit mehr Bäumen; die Alte Feuerstelle bleibt frei (Berater „heute-klein“); der Vogelblick geht für einen Stil-Garten näher heran (46 m, Mitte des Gelegten).
- (20.12., garten-gestalt3, Falko: „wirklich tolle Beispiele … vorgefertigte Gartenideen“; Holzhaus, Bungalow und Carport bleiben, die Garage darf weg, ihr Fundament bleibt) Jeder Stil hat drei ausgesuchte Gärten (`beste` in `D.GESTALT`, die besten der Seeds 1–12, angesehen): die Karte zeigt den ersten, „Noch eine“ erst die anderen beiden, dann die übrigen. „Bestand darf weichen“ nimmt nur noch Garage, Waschhaus oder Gewächshaus weg.
- `node --test viz3/test/unit/garten_gestalt.test.mjs` (in `tools/check.sh`): acht Stile × 4 Seeds – das Hauptstück steht (3 von 4),
  keine Warnung der Berater, Bauten in den Farben des Stils; gleicher Seed gleicher Garten. `GESTALT_ZEIG=1` druckt je Garten eine Zeile.
- `garten_gestalt` (Browser, `?modus=garten&gg=1`): acht Karten, jeder Klick ein ganzer Garten im Entwurf, Vogelblick, Berater ruhig,
  „Noch eine“ im selben Stil; Bilder je Stil in `out/garten_gestalt/`.
