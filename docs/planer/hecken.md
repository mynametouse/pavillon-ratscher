# Hecken im Luftbild (F17, Paket 1)

Ein kleines, selbst gelerntes Netz sieht auf dem Luftbild, wo eine Hecke steht. Was es an einer Seite der Grenze sicher sieht, ist in „Was steht an deiner Grenze?“ schon angekreuzt.
Es läuft im Browser neben der Seite, ohne Dienst und ohne Schlüssel. Fehlen die Gewichte oder dauert es zu lange, sucht der Finder wie vorher (`baeume.md`).

## Aufruf

```js
HECKENNETZ.finde(bild, o);        // wie BAEUME.finde, die Hecken kommen vom Netz: HOCHFUND.finde(bild, f, hoch, { ort, sucht: HECKENNETZ.finde }) in viz3/planer/weiter.js
HECKENNETZ.karte(bild);           // → { P, b, h, m: 0.5, x0, y0 } | null: für jeden halben Meter, wie sehr es nach Hecke aussieht
HECKENSPUR.suche(K);              // Karte → [{ a, b, breite, s, l }], rein; .anGrenze .ecken .seite .ohne siehe Dateikopf
RINGFOTO.gesehen(G, dinge);       // → { seiten, dinge, haken }: welche Seiten der Grenze das Foto schon beantwortet
RINGFOTO.antwort(G, dinge, art, seiten, alle); // was eine Antwort an den Hecken vom Foto ändert
```

| Datei (`viz3/src/grund/baeume/`) | Was |
|---|---|
| `hecken_netz.js` | Foto auf 25 cm bringen, in Stücken durchs Netz (rechnen tut `SCHREBERNETZ.rechne` aus `karte/schreber_netz.js`, nichts doppelt), eigener Worker |
| `hecken_spur.js` | aus der Karte werden Linien: Ein Gartentor beendet keine Hecke, eine Einfahrt schon; auf Dächern steht keine; an der Grenze läuft sie genau an der Grenze entlang, je Seite eine, und zwei schließen die Ecke |
| `ringsum_foto.js` | was angekreuzt ist und was eine Antwort daran ändert |
| `baeume_finde.js` | nimmt mit `o.hecken` die Karte des Netzes, sonst wie bisher |
| `viz3/planer/netz/hecken.json`, `.bin` | die Gewichte (111 kB), Herkunft in `LIESMICH_hecken.txt` |
| `tools/planer/hecken/` | holen, beschriften, lernen, messen |

## Bedienung

- „An 2 von 4 Seiten zeigt das Foto eine Hecke, sie sind schon angekreuzt. Und an den anderen?“ Im Bild steht auf jeder solchen Seite ein grünes Häkchen, die offenen leuchten gelb wie bisher. Eine Antwort gilt für die
  offenen; die angekreuzten gelten damit als bestätigt.
- Ein Klick auf eine angekreuzte Seite fragt nach dieser einen, „Hecke“ ist gedrückt. Zaun, Mauer oder Nichts nimmt die Hecke weg; die anderen Seiten werden weiter gefragt. Steht sie um eine Ecke, bleibt der Rest.
- Ist nichts mehr offen, genügt „Stimmt“.
- Angekreuzt wird nur, was sicher ist. Das Unsichere hat wie bisher sein Fragezeichen.

## Wie gut

Gemessen am 31.12.2026 an Grundstücken, die das Netz beim Lernen nicht gesehen hat (ganze Zellen von 2 km zurückgehalten). Eine Seite zählt, wenn an mindestens 60 % ihrer Länge eine Hecke steht.
Wahrheit in Sachsen: die amtlichen Laserhöhen (25 cm). In den acht anderen Ländern (BB BE BW MV NI RP SL TH): Hecken, die jemand in OpenStreetMap gezeichnet hat; ob an den übrigen Seiten keine steht, weiß dort niemand.

| | Seiten mit Hecke | sicher gesehen | mit den unsicheren | Seiten ohne | dort fälschlich sicher |
|---|---|---|---|---|---|
| Sachsen, 600 Gärten, vorher | 284 | 10 % | 22 % | 683 | 2,5 % |
| Sachsen, nachher | 284 | **71 %** | 85 % | 683 | 7,5 % |
| acht Länder, 266 Gärten, vorher | 187 | 17 % | 31 % | – | – |
| acht Länder, nachher | 187 | **72 %** | 80 % | – | – |

- **Was „fälschlich“ heißt:** 54 dieser Seiten habe ich im Bild angesehen. An knapp der Hälfte steht doch etwas, meist eine niedrige Hecke, die der Laser nicht kennt oder die erst später kam. Die übrigen sind Schatten an Wänden und
  Schuppen, Grasränder an Straßen, Mauern mit Grün davor.
- **Die alten Reihen** (`baeume.md`): Wohngärten in Thüringen 25 → 89 % sicher (mit den unsicheren 45 → 97 %), erfundene Gärten 91 → 90 % (91 → 94 %), obwohl das Netz nie einen gemalten gesehen hat. In Schlossgärten hält es die
  niedrigen Einfassungen der Beete für Hecken.
- **Wo der Staat Höhen misst** (SN, NW, MV, BB, BE), prüft `hochfund.js` jede Hecke danach noch einmal: Steht dort nichts, fällt sie weg. Das ist in der Tabelle nicht mitgezählt.
- **Breite:** Das Netz sieht jede Hecke rund 1,9 m breit. Der Laser misst an 402 davon in der Mitte 1,1 m, die mittlere Hälfte 0,9 bis 1,4 m; so breit werden sie jetzt eingezeichnet (0,8 bis 1,2 m).
- **Zeit:** 60 × 60 m 1,0 s (vorher 0,3), 96 × 96 m 2,5 s (1,0), auf dem Chat-Rechner. Gewartet wird höchstens 15 s, dann sucht der Finder ohne Netz.

**Offen und ehrlich**
- Hecken im tiefen Schatten eines Hauses sieht es selten, sehr schmale (unter etwa 60 cm) auch.
- Eine Hecke ohne Laub im Winterfoto erkennt es oft, aber nicht immer.
- Nordrhein-Westfalen, Sachsen-Anhalt, Schleswig-Holstein, Hamburg und Bremen ließen sich vom Chat-Rechner nicht abrufen, Hessen will keine Maschinen: dort ist nichts gelernt und nichts gemessen.

## So ist es gelernt

3.539 Ausschnitte von 96 × 96 m um gezeichnete Hecken in zehn Ländern (die acht, Sachsen, Bayern), nur auf dem Chat-Rechner, keiner im Repo. Zwei Lehrer:
- **Sachsen, Laserhöhen:** Eine Hecke ist ein festes Band, 0,3 bis 3 m breit, über 6 m gleich hoch (0,75 bis 4,2 m), mit niedrigem Boden auf beiden Seiten und kein flaches Dach. Dazu gezeichnete Hecken, die der Laser getroffen hat. Was
  dazwischen liegt, gilt als unbekannt.
- **Neun andere Länder, OpenStreetMap:** Eine gezeichnete Linie liegt oft einen Meter daneben. Beim Lernen darf sie über ein paar Meter dorthin rücken, wo das Netz am meisten sieht. Nirgends eine Hecke ist nur auf Straßen, Dächern,
  Feldern und Wasser sicher, sonst zählt „keine“ nur ein Viertel, und was das Netz sicher sieht und niemand gezeichnet hat, fast nichts.

`sicher` ist geeicht an 1.600 Linien aus zurückgehaltenen Ausschnitten: wie deutlich, wie breit, ob an der Grenze. Ab 0,5 stimmen dort mindestens sieben von zehn Metern nach dem strengen Laser, nach Augenmaß rund neun.

Neu lernen: `python tools/planer/hecken/lernen.py holen`, `lehren`, `gaerten`, `lernen 40`, dann `node tools/planer/hecken/messen.mjs /tmp/hecken`. Danach `GEWICHT` in `hecken_spur.js` neu eichen.

## Fallen

- „Eine gute Zelle in der Nähe genügt“ als Lernziel macht aus Hecken Punktmuster. Es muss das ganze Stück Linie rücken.
- Baumkronen im Laserbild sehen in Streifen auch wie Hecken aus; erst Bänder in 24 Richtungen mit freiem Boden auf beiden Seiten trennen sie.
- Infrarot und Farbe helfen einer einzelnen Linie nicht mehr, das Netz hat sie schon ausgewertet (nachgemessen, kein Unterschied).
- Die Probe holt die Gewichte mit `../netz/…`, der Planer mit `netz/…`: `finde(bild, { holen })`.
- Tests: `viz3/test/unit/planer_hecken.test.mjs`, `viz3/test/planer_hecken.py` (Liste `viz3/extra/planer-hecken/tests.txt`), Probe `…/planer/probe/baeume.html?garten=4&finder=netz`.
