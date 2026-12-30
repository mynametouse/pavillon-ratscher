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

> **Seit V65 (30.12.2026)** zeichnet auch mit „Bestand darf sich ändern“ der Entwurfs-Motor: `docs/features/entwurf.md`, „V65“. Einstellungen, Farben und die Garage im Entwurf gelten weiter wie hier; das Abwägen von `umbauVarianten`/`mitUmbau` läuft nur noch in Tests (`GGIDEEN.probe`).

## Mit Umbau (V21u und V22b; Falko, 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“)

Im Regal „Gärten“ steht über den Karten der Schalter **Bestand darf sich ändern** (seit V56 ein Knopf: aus heißt, alles von heute bleibt). Ist er an, kommt je Gebäude von heute eine Zeile
mit dem, was ein Stil-Garten dort tun darf (`UMBAU_DARF`, voreingestellt nach Falkos Worten `UMBAU_VOR` in `gg/gg_ideen.js`; gespeichert im
Browser unter `pav-ideen-umbau`): Garage, Gewächshaus und Waschhaus versetzen oder abreißen, die Werkstatt ein Stück versetzen, an Holzhaus,
Bungalow und Carport anbauen, die Häuser streichen und neu decken. Holzhaus, Bungalow und Carport werden nie versetzt oder abgerissen.

- **Abwägen:** `umbauVarianten` zeichnet den Garten, wie er steht, und bis zu drei Änderungen, eine je Garten (nach dem Seed); `GBIDEEN.wert`
  bewertet sie, jede Änderung kostet etwas (`UMBAU_STRAF`). Gezeigt wird die beste, der Kartentext nennt den Eingriff.
- **Versetzen** (`opt.versetzen`, `versetze()` in `gbau/gb_ideen.js`): Platz mit 1 m Luft zu allem, nicht über dem Bach, Tür frei.
- **Anbauen** (`opt.anbau`, `anbaue()`): überdachte Terrasse, Vordach oder Schuppen als `anbau-*`-Stück; wie es ans Haus passt, rechnet der
  Planer (`gbau/gb_passung*.js`). Mindestens 3 m zur Grenze, 10 m zum Bach.
- **Die Garage auf der Platte:** In Bauphase 0 – von dort gehen die Ideen aus – steht die alte Blechgarage auf der Platte, und die ist keins
  der Gebäude in `BUILD` (dort steht die Garage der späteren Phasen). `GARAGE.entwurf(stand, ort)` in `garden/garage.js` nimmt sie mit: `'weg'`
  – die Platte ist leer, Rasenmäher und Kanister stehen darauf; `'neu'` – sie steht selbst an ihrem neuen Platz (seit 23.12.2026, vorher kam
  dort die der späteren Phasen): `docs/features/garage.md`, „Die Garage in einem Entwurf“. `gbau/gb_bestand.js` ruft es nach jeder Änderung auf.
- **Farbe und Dach (Teil 3, V22b):** Jeder Stil hat eine Farbe für die Häuser von heute und Dachdeckungen in Reihenfolge (`GESTALT[].haus` in
  `gb_ideen_daten.js`; nur deckende Farben, die Häuser sind heute gestrichen). `GBUMBAUREIN.stil` entscheidet je Gebäude: gestrichen wird, was
  die Einstellung erlaubt und die Farbe nicht schon trägt; gedeckt nur, was zu **jeder** Dachfläche passt (Ziegel ab 22°, Gründach bis 15° –
  der fast flache Anbau des Bungalows lässt nichts davon zu, sein Dach bleibt). „Dach neu decken“ ist anfangs aus, „streichen“ an. Es landet
  in `best.umbau` wie ein Umbau von Hand, also auch in Liste und Kosten. Die alte Garage auf der Platte trägt die Farbe mit
  (`GARAGE.anstrich`). Die Werkstatt hat kein „Dach“: eine spätere Bauphase baut es ohnehin neu.
- **Die versetzte Garage** ist die von heute, 4 × 4 m mit dem Tor nach Norden: der Zeichner nimmt sie, wie sie steht (`versatz`), `aendVon` rechnet
  ihren neuen Platz mit `GBBEST.garVon` in die Zahlen des Entwurfs um.
- **Karte:** gestrichene Gebäude in ihrer Farbe, versetzte an ihrem neuen Platz mit orangem Rand.
- **Regal:** Schalter, dann „Was darf sich ändern?“ und „Eigene Idee zeichnen“ zum Aufklappen (`GG.falt`), dann gleich die Karten – vorher
  lagen die fertigen Gärten unter dem Bildrand (Falko, 20.12.: „Wo finde ich im Menü die vorgefertigten Gärten?“).
- **Offen:** in Phase 0 von Hand an der Garage auf der Platte ziehen (bisher über das Regal „Bestand“).

## Testen

- `stil_umbau` (Browser): der Schalter, die Zeilen, die Karten mit Eingriff und ihr Entwurf; Farbe auf allen Häusern; die Garage auf der Platte
  abgerissen, versetzt, zurückgenommen. `node --test viz3/test/unit/stil_umbau.test.mjs`: versetzen, anbauen, bewerten, streichen und decken.

- (20.12., garten-gestalt2: Qwens Sehtest A-2026-12-20-001 – mediterran und modern am schwächsten) Mediterran füllt den freien Boden mit Kies in Stücken unter 20 m² und Kräutern dazwischen; Modern ohne Feuer und Gästehaus, mit Gehölzen; Wald mit mehr Bäumen; die Alte Feuerstelle bleibt frei (Berater „heute-klein“); der Vogelblick geht für einen Stil-Garten näher heran (46 m, Mitte des Gelegten).
- (20.12., garten-gestalt3, Falko: „wirklich tolle Beispiele … vorgefertigte Gartenideen“; Holzhaus, Bungalow und Carport bleiben, die Garage darf weg, ihr Fundament bleibt) Jeder Stil hat drei ausgesuchte Gärten (`beste` in `D.GESTALT`, die besten der Seeds 1–12, angesehen): die Karte zeigt den ersten, „Noch eine“ erst die anderen beiden, dann die übrigen. „Bestand darf weichen“ nimmt nur noch Garage, Waschhaus oder Gewächshaus weg.
- `node --test viz3/test/unit/garten_gestalt.test.mjs` (in `tools/check.sh`): acht Stile × 4 Seeds – das Hauptstück steht (3 von 4),
  keine Warnung der Berater, Bauten in den Farben des Stils; gleicher Seed gleicher Garten. `GESTALT_ZEIG=1` druckt je Garten eine Zeile.
- `natur_ideen:stile` (Browser): eine Karte je Stil, jeder Klick ein ganzer Garten im Entwurf, Berater ruhig, Bilder je Stil; „Noch eine“ im selben Stil prüft
  `garten_ideen_regal`. (Der frühere Test `garten_gestalt` sah dasselbe an und ist seit V26 weg.)
