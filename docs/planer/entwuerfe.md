# Fertige Gärten auf jedem Grundstück (Paket I, `viz3/src/grund/entwuerfe/`)

Die 19 Gärten im Regal „Gärten“ (elf „Zum Wohlfühlen“, acht Stile) zeichnet derselbe Generator wie im Garten von Ratscher (`viz3/src/gbau/gb_ideen*.js`). Er kannte nur ein Grundstück. Auf einem Grundstück des Planers (`site.belag` ist da, `grund_ideen.js`) springen diese Module ein, eingehängt über `viz3/planer/naht_entwuerfe.py`; ohne `site.belag` bleibt alles, wie es war.

| Modul | was es tut |
|---|---|
| `entw_lage.js` `ENTWLAGE` | das Grundstück, wie ein Garten es braucht: Belag und Wege von heute, Höhen, welche Tür in den Garten führt, Grenzabstände des Bundeslands (`recht`), Abstand zum Bach (ein Teich ist keiner) |
| `entw_stuecke.js` `ENTWSTUECKE` | Terrasse an der Gartentür (sonst an einer anderen Wand), Hauptweg zum Sitzplatz am Ende, Weg vom Tor, Wege zu allen Türen, Platz am vorhandenen Teich, Bank in der Abendsonne, eigene Stücke für kleine Gärten |
| `entw_hang.js` `ENTWHANG` | am Hang: ebene Flächen unter Plätzen, Hütten, Bänken als Dinge `boden-eben` (Paket K), Böschung oder, wo sie keinen Platz hat, Trockenmauer. Sie stehen immer in `idee.eben` und kommen unter die Dinge des Gartens, sobald der Katalog den Typ kennt |
| `entw_pruef.js` `ENTWPRUEF` | Urteil über einen fertigen Garten: Berater, Haus, Grenze, Baum, Belag, Teich, Wege, Terrasse, Abendsonne, eben, leer |
| `entw_wahl.js` `ENTWWAHL` | zeichnet, urteilt, bessert Kleines aus, fragt sonst den nächsten Startwert (höchstens vier, 6 s); `idee.passt` sagt, was herauskam |
| `entw_worte.js` `ENTWWORTE` | Texte der Karten und der Anfang jedes Gartentextes: nur, was wirklich darin steht |
| `entw_muster.js` `ENTWMUSTER` | fünf erfundene Grundstücke (`ORTE`: reihe, steil, hof, teich, klein) und `zufall(saat)` |

**Im Regal:** Einige Sekunden nach dem Laden zeichnet der Arbeiter neben der Seite einen Garten nach dem anderen; jede Karte zeigt dann den Plan auf dem eigenen Grundstück mit Preis und Lichtern. Die acht Stile folgen, sobald jemand das Regal berührt. Die Fotos des anderen Gartens und die für ihn ausgesuchten Entwürfe erscheinen nicht.

**Tests**
- `test/unit/planer_entwuerfe.test.mjs`: fünf Grundstücke × 19 Gärten. `…_zufall`: 30 zufällige, je zwei Gärten (`SAATEN=1-30 GAERTEN=19` alle 570). `…_ecke`: Berater an der einspringenden Ecke, 500 Hütten. `…_lage`: was der Generator vom Grundstück erfährt.
- `planer_entwuerfe` im Browser: Karten, ein Garten, ein Stil auf der L-Form (`ENTW_ORT=steil` für einen anderen Ort).
- `python3 viz3/test/planer_entwuerfe_kopie.py <Ordner>` schreibt die Quellen mit allen Nähten, damit node sie laden kann.

**Offen**
- Eigene Ideen nach Wunsch („Ein Garten mit …“) gehen noch den alten Weg ohne Urteil und ohne eigene Terrasse.
- `ENTWHANG.mit` ist ein Ersatz für `FORMENREIN.aus` (Paket K); mit K zusammen verglichen: 19 von 19 am steilen Hang. Liegt K in `planer/haupt`, kann das Urteil `FORMENREIN` nehmen.
