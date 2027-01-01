# Kommt das ganze Haus heraus, und nur das Haus?

Gemessen an 30 freien Fotos von Gartenhäusern, Saunen, Pavillons und Gewächshäusern (`fotos.txt`, Open Images, CC BY), je ein Tipp auf Wand, Glas oder Tür und Dach. Die Fotos selbst liegen nicht im Repo.

- `wahr.py`: die wahren Umrisse von Hand, in Zehnteln des Bildes. `T` muss drin sein, `D` darf drin sein (Dachüberstand, Geländer), `X` sind die drei Tipps. Steg, Deck, Rampe und Treppe gehören nicht zum Haus.
- `roh.py`: macht aus den Fotos die Bildpunkte, die der Arbeiter bekommt.
- `ganzN.mjs`: lässt den echten Arbeiter (`lazy/ideen.js`) ohne Browser laufen. Vier zugleich: `for k in 0 1 2 3; do node ganzN.mjs $k 4 g.json & done`, rund 90 Sekunden.
- `werte.py g.json`: zählt ganz, zu viel (mehr als 8 % des Hauses kommen dazu), zu wenig (mehr als 15 % fehlen).
- `alleN.mjs`, `orakel.py`, `deck.py`: alle probierten Umrisse, was im besten Fall ginge, und die Regel von `id_haus.js` in Varianten.

| Stand 1.1.2027 | ganz | zu viel | zu wenig | beides |
| --- | --- | --- | --- | --- |
| alte kleine Schere | 33 | 8 | 47 | 2 |
| TinySAM, dritter Umriss | 66 | 3 | 21 | 0 |
| `IDGANZ` allein | 72 | 14 | 2 | 2 |
| mit `id_haus.js` | 80 | 6 | 3 | 1 |

Der richtige Umriss war in 81 von 87 Fällen unter den probierten. Was noch schiefgeht: eine Spiegelung im Wasser, ein Zaun in der Flucht der Wand, eine Rampe in der Farbe des Hauses. Die Pfade in den Dateien zeigen auf den Rechner, auf dem gemessen wurde (`/tmp/haeuser`).
