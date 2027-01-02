# Landschaft bis zum Horizont (`planer/ferne`)

Das nahe Gelände (240 × 240 m) endet nicht mehr im Leeren: Von seinem Rand an liegt ein Netz mit den echten Höhen bis 15 km, bemalt mit dem, was dort liegt und steht. Bis 640 m stehen Bäume einzeln, an Waldrändern bis 1,1 km, bis 900 m Häuser als Körper, abends mit Licht in den Fenstern. Der Vogelblick geht dafür bis 420 m zurück (vorher 70 m).
`?noferne` zeigt den alten Ring, `…/planer/probe/ferne.html?ort=weimar&tag=150` die gemalten Bilder von oben.

## Woher
| was | Quelle | Lizenz |
|---|---|---|
| Höhen: Zoom 12 (± 2,4 km, alle 12 m) und Zoom 10 (± 15,6 km, alle 60 m) | Mapterhorn, Geländemodelle der Länder | je Land, siehe mapterhorn.com/attribution |
| Wald, Orte, Wasser, Wege, Häuser mit Höhenstufe, Baumreihen: Zoom 9, 12, 13 | basemap.de / BKG, Vektorkacheln | CC BY 4.0 |

Rund 15 bis 25 Kacheln, 1,5 bis 2,5 MB, einmal je Garten. Das Ergebnis liegt in der IndexedDB `gp-ferne` (die letzten acht Gärten), nicht im Paket und nicht im Link.

## Wer rechnet
Ein bis zwei Sekunden Arbeit. Auf der Seite standen sie Stück für Stück hinter jedem Bild des Gartens an (Weimar 24 s, Wannsee 3 min, ohne Grafikkarte gemessen). Jetzt macht sie ein Arbeiter (`viz3/src/grund/lazy/ferne.js`, Kern `ferne_werk.js`): Er fragt die Dienste, rechnet Bilder, Bäume, Netz, Häuser und Farben und übergibt die Felder ohne Kopie. Die Seite lädt nur hoch, höchstens rund 5 ms am Stück (`FERNE.stand().stueck`). Ohne Arbeiter (alter Browser, `?ohnearbeiter`) rechnet die Seite dasselbe selbst.
Solange die Karten unterwegs sind, liegt eine grüne Ebene da (`stufe: 'vorab'`); Seen und Bäche des Pakets laufen darin auf rund 110 m aus. Ohne Dienst bleibt es dabei auch am Ende so. Beim zweiten Öffnen kommt das Land aus `gp-ferne`, gleich ganz.
Am Rand des nahen Bodens liegt das Netz als Wasser über den letzten Metern, in denen das Bett des nahen Sees ausläuft (`netzen`, `wasser`), und Wasser bis 640 m ist so dunkel wie das im Garten: keine Linie im See.
Ein See, ein Spiegel (`FERNEWERK.see`): Das Paket kennt Seen bis zu seinem Radius (195 m). So weit liegt das Netz 25 cm unter ihrem Wasser, ihr Bett läuft am Rand des nahen Bodens genauso flach aus (`BAUBETT.saum`), das Wasser selbst verblasst von 125 m bis dorthin (`aus` in `bau_boden_stoff.js`, gesetzt von `welt/bach.js`), und der nahe Grund nimmt auf den letzten 60 m die Farbe des fernen Wassers an (`fernW` in `naht_ferne.py`). Das Ufer steigt erst eine Netzreihe neben dem Wasser an, sonst stünden dort Keile in Wasserfarbe.
Wald in der Nähe ist geschlossen: Bis 230 m gibt es kein Walddach, jüngere Bäume füllen die Lücken zwischen den Kronen; bis 400 m kommt das Dach dazu (`DACH` in `ferne_dinge.js`), mit Kronen im Stoff (`fKrone`).
Falle beim Testen: Der Testserver schickt eine strenge Inhaltsrichtlinie mit. Für den Arbeiter gilt sie auch bei `bypass_csp`, dann bleibt das Land leer. `planer_ferne.py` liefert seine Datei darum selbst aus.

## Erfunden (und so gemeint)
Welche Frucht auf welchem Feld steht und wie die Felder liegen, wo in einem Wald der einzelne Baum steht und wie hoch er ist, Bäume in fremden Gärten, Dachform, Farben und Fenster der fernen Häuser, der Kirchturm. Immer gleich für denselben Ort.
Jenseits der Grenze Deutschlands kennt die deutsche Karte nichts: Liegt ein Garten noch im Land, entscheiden dort Höhe und Steilheit (`wildnis`). **Liegt er selbst im Ausland,** kommt die Karte aus OpenStreetMap (Vektorkacheln von OpenFreeMap, Schema OpenMapTiles, `FERNEDATEN.worte`): Meer, Flüsse, Wald, Weinberge, Obst, Straßen und Häuser. Zwischen den Häusern einer Stadt steht dort oft nichts, `bebaut` füllt das als Siedlung. Ein Fluss, der nur nach Regen läuft, ist ein Schotterbett. Deutsche Dienste werden dann nicht gefragt.

Wo im Sommer kaum Regen fällt (`klima/sueden.js`, unter 90 mm von Juni bis August, Palermo hat 43), läuft das Jahr des Grases andersherum: Stroh von Ende Mai bis Oktober, grün im Winter, im Gebirge einen Monat später. Dasselbe gilt für den Boden und die Halme im Garten (`naht.py`). Die drei Beispiele bekommen ein ganz erfundenes Land (`ferne_muster.js`), passend zum Hang ihres Gartens; dafür wird niemand gefragt.

## Dateien (`viz3/src/grund/ferne/`)
- `ferne_rein.js` Höhen, Netz, Klassen, Felder, Farben je Tag · `ferne_daten.js` Kacheln → LAND → Bild · `ferne_lager.js` Ablage · `ferne_muster.js` erfundenes Land · `ferne_dinge.js` wo Bäume und Häuser stehen
- `ferne_werk.js` alles zusammen, vom Paket bis zu den Feldern
- `ferne.js` Arbeiter, Hochladen, Stoff (`window.FERNE`) · `ferne_koerper.js` Bäume und Häuser (`window.FERNEKOERPER`) · Naht: `viz3/planer/naht_ferne.py`

Aufwand: 138 000 Dreiecke in 8 Aufrufen für das Land, dazu höchstens 16 Aufrufe für Bäume und Häuser (Weimar: 7 600 Bäume, 1 100 Häuser, 81 000 Dreiecke). Zwei neue Programme und das des Bodens.

## Tests
`viz3/test/unit/planer_ferne*.test.mjs`, im Browser `planer_ferne` (`echt`, `arbeiter`, `ohne`, `beispiel`, `see`).
