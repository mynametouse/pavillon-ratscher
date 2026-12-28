# Landschaft bis zum Horizont (`planer/ferne`)

Das nahe Gelände (240 × 240 m) endet nicht mehr im Leeren: Von seinem Rand an liegt ein Netz mit den echten Höhen bis 15 km, bemalt mit dem, was dort liegt und steht. Bis 640 m stehen Bäume einzeln, an Waldrändern bis 1,1 km, bis 900 m Häuser als Körper, abends mit Licht in den Fenstern. Der Vogelblick geht dafür bis 420 m zurück (vorher 70 m).
`?noferne` zeigt den alten Ring, `…/planer/probe/ferne.html?ort=weimar&tag=150` die gemalten Bilder von oben.

## Woher
| was | Quelle | Lizenz |
|---|---|---|
| Höhen: Zoom 12 (± 2,4 km, alle 12 m) und Zoom 10 (± 15,6 km, alle 60 m) | Mapterhorn, Geländemodelle der Länder | je Land, siehe mapterhorn.com/attribution |
| Wald, Orte, Wasser, Wege, Häuser mit Höhenstufe, Baumreihen: Zoom 9, 12, 13 | basemap.de / BKG, Vektorkacheln | CC BY 4.0 |

Rund 15 bis 25 Kacheln, 1,5 bis 2,5 MB, einmal je Garten. Das Ergebnis liegt in der IndexedDB `gp-ferne` (die letzten acht Gärten), nicht im Paket und nicht im Link.

## Erfunden (und so gemeint)
Welche Frucht auf welchem Feld steht und wie die Felder liegen, wo in einem Wald der einzelne Baum steht und wie hoch er ist, Bäume in fremden Gärten, Dachform, Farben und Fenster der fernen Häuser, der Kirchturm. Immer gleich für denselben Ort.
Jenseits der Grenze Deutschlands kennt die Karte nichts: dort entscheiden Höhe und Steilheit (`wildnis`). Die drei Beispiele bekommen ein ganz erfundenes Land (`ferne_muster.js`), passend zum Hang ihres Gartens; dafür wird niemand gefragt.

## Dateien (`viz3/src/grund/ferne/`)
- `ferne_rein.js` Höhen, Netz, Klassen, Felder, Farben je Tag · `ferne_daten.js` Kacheln → LAND → Bild · `ferne_lager.js` Ablage · `ferne_muster.js` erfundenes Land · `ferne_dinge.js` wo Bäume und Häuser stehen
- `ferne.js` Netz, Bilder, Stoff (`window.FERNE`) · `ferne_koerper.js` Bäume und Häuser (`window.FERNEKOERPER`) · Naht: `viz3/planer/naht_ferne.py`

Aufwand: 138 000 Dreiecke in 8 Aufrufen für das Land, dazu höchstens 16 Aufrufe für Bäume und Häuser (Weimar: 7 600 Bäume, 1 100 Häuser, 81 000 Dreiecke). Zwei neue Programme und das des Bodens.

## Tests
`viz3/test/unit/planer_ferne*.test.mjs`, im Browser `planer_ferne` (`echt`, `ohne`, `beispiel`).
