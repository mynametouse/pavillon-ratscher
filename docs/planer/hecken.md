# Hecken im Luftbild (F17, Paket 1)

Ein kleines, selbst gelerntes Netz sieht auf dem Luftbild, wo eine Hecke steht. Was es an einer Seite der Grenze sicher sieht, ist in „Was steht an deiner Grenze?“ schon angekreuzt.
Es läuft im Browser neben der Seite, ohne Dienst und ohne Schlüssel. Fehlen die Gewichte oder dauert es zu lange, sucht der Finder wie vorher (`baeume.md`).

## Aufruf

```js
HECKENNETZ.finde(bild, o);        // wie BAEUME.finde, die Hecken kommen vom Netz: HOCHFUND.finde(bild, f, hoch, { ort, sucht: HECKENNETZ.finde }) in viz3/planer/weiter.js
HECKENNETZ.karte(bild);           // → { P, W, L, G, b, h, m: 0.5, x0, y0 } | null: für jeden halben Meter, wie sehr es nach Hecke und nach Gehölz aussieht, wie hell und wie grün es ist
HECKENSPUR.suche(K, { haeuser }); // Karte → [{ a, b, breite, s, l }], rein; .anGrenze .ecken .seite .ohne siehe Dateikopf
BAEUME.nebenbei(bild, o);         // wie BAEUME.finde, aber ein Schritt nach dem anderen: dazwischen kommt die Seite dran (Maus, Tasten, Bild)
NETZSCHNELL.rechne(x, n, lagen, bytes); // wie SCHREBERNETZ.rechne, dieselben Zahlen, fünfmal so schnell; null, wo der Browser es nicht kann
RINGFOTO.gesehen(G, dinge);       // → { seiten, dinge, haken }: welche Seiten der Grenze das Foto schon beantwortet
RINGFOTO.antwort(G, dinge, art, seiten, alle); // was eine Antwort an den Hecken vom Foto ändert
```

| Datei (`viz3/src/grund/baeume/`) | Was |
|---|---|
| `hecken_netz.js` | Foto auf 25 cm bringen, in Stücken durchs Netz, eigener Worker |
| `netz_schnell.js` | die Faltung in WebAssembly, vier Zellen auf einmal (745 Bytes, aus `tools/planer/hecken/falte.wat`). Kann der Browser das nicht, rechnet `SCHREBERNETZ` aus `karte/schreber_netz.js` |
| `hecken_spur.js` | aus der Karte werden Linien: Ein Gartentor beendet keine Hecke, eine Einfahrt schon; auf Dächern steht keine; an der Grenze läuft sie genau an der Grenze entlang, auch um ihre Biegungen (vier von zehn Grundstücken haben eine), je Seite eine. Hecken, die fast zusammenstoßen, treffen sich (unten: Ecken). Läuft sie hinter den Nachbargärten weiter, wird sie an der Ecke des Grundstücks geteilt: ein Stück gehört in den Garten, der Rest den Nachbarn |
| `ringsum_foto.js` | was angekreuzt ist und was eine Antwort daran ändert |
| `baeume_finde.js` | nimmt mit `o.hecken` die Karte des Netzes, sonst wie bisher; `nebenbei` hält die Seite nicht auf |
| `viz3/planer/netz/hecken.json`, `.bin` | die Gewichte (111 kB), Herkunft in `LIESMICH_hecken.txt` |
| `tools/planer/hecken/` | holen, beschriften, lernen, messen, eichen |

## Bedienung

- „An 2 von 4 Seiten zeigt das Foto eine Hecke, sie sind schon angekreuzt. Und an den anderen?“ Im Bild steht auf jeder solchen Seite ein grünes Häkchen, die offenen leuchten gelb wie bisher. Eine Antwort gilt für die
  offenen; die angekreuzten gelten damit als bestätigt.
- Ein Klick auf eine angekreuzte Seite fragt nach dieser einen, „Hecke“ ist gedrückt. Zaun, Mauer oder Nichts nimmt die Hecke weg; die anderen Seiten werden weiter gefragt. Steht sie um eine Ecke, bleibt der Rest.
- Ist nichts mehr offen, genügt „Stimmt“.
- Angekreuzt wird nur, was sicher ist. Das Unsichere hat wie bisher sein Fragezeichen.
- **Solange das Foto angesehen wird,** geht alles andere schon: Türen, Dach, von Hand zeichnen, eine Seite der Grenze anklicken. Wo jemand „Zaun“ gesagt hat, setzt das Foto danach keine Hecke mehr hin. Nur die Frage nach der
  ganzen Grenze und die Fragezeichen warten. Was man dabei getan hat, nimmt Strg+Z auch danach noch zurück; Gefundenes bleibt.

## Wie gut

Gemessen am 31.12.2026 und 1.1.2027 an Grundstücken, die das Netz beim Lernen nicht gesehen hat (ganze Zellen von 2 km zurückgehalten). Eine Seite zählt, wenn an mindestens 60 % ihrer Länge eine Hecke steht.
Gezählt wird, was danach in Schritt 3 im Garten steht, nicht was irgendwo auf dem Foto gefunden ist.
Wahrheit in Sachsen: die amtlichen Laserhöhen (25 cm). In den acht anderen Ländern (BB BE BW MV NI RP SL TH): Hecken, die jemand in OpenStreetMap gezeichnet hat; ob an den übrigen Seiten keine steht, weiß dort niemand.

| | Seiten mit Hecke | sicher im Garten | mit den unsicheren | Seiten ohne | dort fälschlich sicher |
|---|---|---|---|---|---|
| Sachsen, 600 Gärten, vorher | 284 | 10 % | 20 % | 683 | 2,2 % |
| Sachsen, erster Stand | 284 | 62 % | 73 % | 683 | 6,3 % |
| Sachsen, jetzt | 284 | **71 %** | 81 % | 683 | **3,8 %** |
| acht Länder, 266 Gärten, vorher | 187 | 17 % | 30 % | – | – |
| acht Länder, erster Stand | 187 | 57 % | 65 % | – | – |
| acht Länder, jetzt | 187 | **71 %** | 76 % | – | – |

- **Hecken, die weiterlaufen.** Oft läuft eine Hecke hinter einer ganzen Reihe von Gärten entlang; ein Drittel der Länge, die an den Grenzen gefunden wird, gehört den Nachbarn. Der erste Stand sah auf dem Foto genauso viele (beide Male 70 %),
  rechnete eine solche Hecke aber ganz dem Nachbarn zu, und im Garten fehlte sie. Jetzt wird sie an der Ecke des Grundstücks geteilt. Biegt die Grenze ab und die Hecke läuft quer durch den Garten weiter, gehört auch das zum Garten.
- **Ecken.** Die erste Linie nimmt der zweiten am Kreuzungspunkt die letzten Zellen weg, darum endete die zweite 1 bis 3 m davor; meist die Hecke zwischen zwei Gärten vor der, die hinter beiden läuft. Jetzt treffen sie
  sich, auch wo eine mitten an der anderen endet: bis 1,2 m immer, außer die Karte zeigt dazwischen gar nichts, bis 4 m nur, wo sie durchgehend Hecke zeigt. Sonst liegt dort ein Tor oder ein Weg, und die Lücke bleibt.
  Offen sind in Sachsen noch 60 solche Stellen statt 179, in den acht Ländern 20 statt 93; bis 1,2 m sind es 5 statt 84. Von den geschlossenen kennt der Laser 103: An 92 steht Hecke, an 11 nicht.
  Was dadurch im Garten steht: an 202 statt 200 Seiten richtig, an 26 statt 25 falsch.
  Danach teilt `RINGSUM.teile` jede Hecke am Grundstück: Was hier steht, gehört zum Garten, der Rest den Nachbarn. Dabei darf an der Ecke nichts verloren gehen. Eine, die wegführt, wird an der Ecke geteilt und nicht 2 m
  dahinter, und was nur am Ende einer anderen ansetzt, ist nicht dieselbe Hecke (`gleicheHecke` in `funde_rein.js`). Nachmessen nach jeder Änderung daran: Sonst sind es statt 81 schnell 186 offene Stellen.
- **Lieber eine Hecke zu wenig als eine, die es nicht gibt.** Wie streng geurteilt wird, ist eine Zahl (die erste in `GEWICHT`). Über Kreuz gemessen, jede Hälfte der sächsischen Gärten mit dem, was die andere gelehrt hat:

  | Strenge | Sachsen gefunden | dort fälschlich | acht Länder gefunden |
  |---|---|---|---|
  | 0,75 | 74 % | 5,6 % | 73 % |
  | **1,05** (jetzt) | 70 % | 3,7 % | 71 % |
  | 1,35 | 61 % | 2,9 % | 67 % |

- **Was „fälschlich“ heißt:** 54 solche Seiten des ersten Standes habe ich im Bild angesehen. An knapp der Hälfte steht doch etwas, meist eine niedrige Hecke, die der Laser nicht kennt oder die erst später kam. Die übrigen sind Schatten an Wänden und
  Schuppen, Grasränder an Straßen, Mauern mit Grün davor.
- **Die alten Reihen** (`baeume.md`): erfundene Gärten 91 → 90 % sicher (mit den unsicheren 91 → 96 %), obwohl das Netz nie einen gemalten gesehen hat. Wohngärten in Thüringen 25 → 60 % (45 → 96 %); dort kennt der Finder die
  Grenze nicht. Kennt er sie wie im Planer, sind es 97 %. In Schlossgärten hält es die
  niedrigen Einfassungen der Beete für Hecken.
- **Wo der Staat Höhen misst** (SN, NW, MV, BB, BE), prüft `hochfund.js` jede Hecke danach noch einmal: Steht dort nichts, fällt sie weg. Das ist in der Tabelle nicht mitgezählt.
- **Breite:** Das Netz sieht jede Hecke rund 1,9 m breit. Der Laser misst an 402 davon in der Mitte 1,1 m, die mittlere Hälfte 0,9 bis 1,4 m; so breit werden sie jetzt eingezeichnet (0,8 bis 1,2 m).
- **Zeit,** gemessen mit vierfach gebremstem Prozessor in Chrome (ungefähr ein Handy der Mittelklasse; die zweite Zahl, wenn auch der Worker so langsam rechnet):

  | | die ganze Suche | so lange steht die Seite höchstens still |
  |---|---|---|
  | 60 × 60 m, ohne Netz (vorher) | 2,8 s | 2,8 s |
  | 60 × 60 m, jetzt | **1,8 bis 2,4 s** | **0,13 s** |
  | 96 × 96 m, ohne Netz (vorher) | 8,5 s | 8,5 s |
  | 96 × 96 m, jetzt | **4,1 bis 5,4 s** | **0,17 s** |

  Ungebremst 0,5 statt 0,6 s und 1,0 statt 1,6 s. Gewartet wird auf das Netz höchstens 15 s, dann sucht der Finder ohne.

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

**Wann eine Linie eine Hecke ist** (`sicher`, `zeichen` und `GEWICHT` in `hecken_spur.js`): Die Karte des Netzes allein hält manchen Mauerschatten und manchen Grasrand für eine Hecke. Darum zählt, was entlang der Linie sonst noch zu
sehen ist: wie lang, wie breit und wie gleichmäßig sie ist, ob sie an der Grenze läuft, wie sehr es darauf und daneben nach Gehölz aussieht, wie nah ein Haus steht, wie hell sie ist und wie sehr sie sich auf beiden Seiten abhebt. Sechzehn
Zahlen, geeicht an rund 1.600 Linien (850 davon Hecken) aus 210 zurückgehaltenen Ausschnitten Sachsens. Jede sagt wenig, zusammen weisen sie die Hälfte der falschen ab.
- Die Länge zählt nur zwischen 8 und 25 m. Zählte sie immer, galten kurze Striche von 5 m als sicher und lange Hecken von 70 m als unsicher. Was kürzer als 8 m ist, muss umso deutlicher sein (`KURZ_KLAR`).
- Wie grün die Linie ist, zählt nicht: Das hängt am Monat und an der Kamera des Landes, hilft in Sachsen und kostet in den acht anderen Ländern fünf Punkte.
- Auf einem matten Foto läuft die Linie etwas schief. Sie gehört trotzdem zur Grenze, wenn sie im Mittel höchstens 2 m daneben liegt und an den Enden höchstens 3,2 m (bringt zwei bis drei Punkte).

Neu lernen: `python tools/planer/hecken/lernen.py holen`, `lehren`, `gaerten`, `lernen 40`. Danach `node tools/planer/hecken/eichen.mjs /tmp/hecken 1.05` (die Zahlen für `GEWICHT`; jedes Netz zögert anders) und `node tools/planer/hecken/messen.mjs /tmp/hecken`.

## Fallen

- **Messen, was im Garten ankommt.** Das Messprogramm zählte erst, was auf dem Foto gefunden war; dass jede siebte davon nie im Garten stand, fiel erst beim Ansehen in 3D auf. `messen.mjs` geht jetzt durch `funde_rein.js` wie die Seite.
- **Ein größeres Netz bringt nichts** (nachgemessen, 226.742 statt 109.064 Gewichte und 1.790 sächsische Ausschnitte mehr): bei gleich vielen falschen 70 % in Sachsen, aber nur 64 statt 70 % in den acht anderen Ländern. Auch zwei Blicke
  auf dasselbe Foto (gespiegelt) oder beide Netze zusammen sind nicht besser. Die Grenze setzt die Wahrheit, an der gemessen wird: Knapp die Hälfte der „falschen“ ist gar nicht falsch.
- „Eine gute Zelle in der Nähe genügt“ als Lernziel macht aus Hecken Punktmuster. Es muss das ganze Stück Linie rücken.
- Baumkronen im Laserbild sehen in Streifen auch wie Hecken aus; erst Bänder in 24 Richtungen mit freiem Boden auf beiden Seiten trennen sie.
- Infrarot und Farbe helfen einer einzelnen Linie nicht mehr, das Netz hat sie schon ausgewertet (nachgemessen, kein Unterschied).
- Die Probe holt die Gewichte mit `../netz/…`, der Planer mit `netz/…`: `finde(bild, { holen })`.
- Tests: `viz3/test/unit/planer_hecken.test.mjs`, `viz3/test/planer_hecken.py` (Liste `viz3/extra/planer-hecken/tests.txt`), Probe `…/planer/probe/baeume.html?garten=4&finder=netz`.
