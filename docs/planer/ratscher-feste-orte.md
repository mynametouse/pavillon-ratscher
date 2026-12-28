# Was in Falkos Garten an einer festen Stelle hängt

Vom Ratscher-Chat, 28.12.2026, zu `paket.md`, Abschnitt 3, Punkt 3. Ausgelesen aus der laufenden Seite (`?lage=echt`, heutiger Stand), nicht aus dem Gedächtnis.

**Kurz:** Fast alles hängt an einem Haus, nicht an einer Stelle: Lampen, Sitzplätze, Handgriffe, Türen und Stoßkörper stehen in den Maßen ihres Hauses (`b` = Mitte und Richtung). Baut ein Baustein das Haus woanders, kommen sie mit.
Was wirklich festhängt, sind Tabellen, die ein Haus **beim Namen** kennen.

## 1. Kommt mit dem Haus mit

| Haus | Lampen | Sitzen und liegen | Handgriffe | Türen |
| --- | --- | --- | --- | --- |
| `bungalow` | Licht, Leselampe, Nachttischlampe, Sturmlaterne, Lichterkette, Kerzen, Außenlicht, Ofen | Sofa (2), Bett, Sessel | Kessel, Ofen, vier Vorhänge, Besen, Windspiel, Uhr, Kerzen, Fensterlicht | `bungalowN`, `bungalowS`, `schrankO`, `schrankW` |
| `holzhaus` | Lampe, Laterne | Bank in der Sonne, Sofa, Bett, Schaukelstuhl, Töpferscheibe | Katze, Klappsofa, Schaukeln, Scheibe, Brennofen, Glasieren, Malen | `holzhaus` |
| `carport` (mit dem Wohnwagen darunter) | Licht, Laterne | Sitzecke, Bett, Gästebett, grüner Stuhl | Sitzecke zum Bett umbauen | `caravan` |
| `greenhouse` | Lichterkette | | Tomaten ernten, ausgeizen, Setzlinge gießen | `greenhouse`, `ghvent` (Dachfenster) |
| `washhouse` | Laterne | | | `washhouse` |
| `garage` | Laterne | Hocker | Radio | (offenes Tor) |
| `werkstatt` | Arbeitslicht (`gg/gg_werk_licht.js`) | | zwölf Stücke, je einzeln versetzbar (`WORKS.stk`): Säge, Aggregat, Kreissäge, Schleifer, vier Bänke, Schubladen, Tisch, Holz, Karre | keine |

## 2. Steht frei im Garten

Im Paket unter `dinge`, mit Ort, Richtung und Maßen: Tisch mit Stühlen und Schirm, weiße Bank, Liegestuhl, Pflanztisch, Wassertank, Wäschestange, Bretterstapel, alte Feuerstelle, Trittsteine vom Tor, vier junge Gehölze und zwei Pflanzlöcher, Planen und Baureste.
Der Zaun am Feldweg mit dem Doppeltor an der Brücke steht als `zaun` im Paket (`tore`), die Plattenterrasse am Bach als `flaeche`.
**Noch nicht einzeln im Paket:** was auf dieser Terrasse steht (Bank am Bach, Stuhl, Blumentopf, Windlicht, zwei Lampen) und der Nistkasten am Baum. Sitzplätze an Tisch und Bänken hängen am Ding, nicht am Garten.

## 3. Hängt am Gelände

| Was | Woran | Für ein Paket |
| --- | --- | --- |
| Bach: Wasser, Ufer, Steg, Rauschen, Schritte im Wasser, Bachbewohner | `garden/stream_geo.js` (`STREAM`: Achse, Breite, Tiefe) | `wasser` mit `linie`, `breite`, `oben`, `tiefe`, `stand` (steht drin) |
| Vögel, Igel, Fledermäuse, Insekten | suchen sich Bäume, Hecken, Wasser und Lampen selbst (`tiere/`) | nichts |
| Wind, Regen, Schnee, Feuchte | Gelände und Dächer | nichts |

## 4. Kennt ein Haus beim Namen

Das ist die eigentliche Naht. In diesen Tabellen steht je Haus eine Zeile; ein Baustein sollte sie eines Tages selbst mitbringen:

- **Aussehen und Klang:** `audio/klang_haus.js` (Dach, Wand, Höhe, Traufen, Rinne: so klingt Regen darauf), `render/nah_heute.js` (Moos und Staub am Fuß), `render/fern.js` (von weitem geschlossen), `drinnen/raeume_heute.js` (Licht, das durch die Fenster fällt), `tiere/insekten.js` (Dachrand, um den sie fliegen).
- **Umbauen:** `gbau/gb_bestand.js` (Name, darf weg), `gbau/gb_umbau_rein.js` (Dachstoff, Farben), `gg/gg_ideen.js` (was ein ganzer Garten mit ihm darf), `world/siteplan.js` (verschieben).
- **Beraten:** `gplan/gplan.js` `BLD` (Name, Höhe), `gbau/gb_assistent.js` (Wörter im Satz), `gbau/gb_blickrat.js`, `gg/gg_pfade_plan.js` (welche Tür ein Weg sucht), `gg/gg_pflege.js`.
- **Versorgen:** `gg/gg_versorgung_ort.js`, `vs/vs_kern.js`, `vs/vs_strom_platz.js`, `vs/vs_waerme_haus.js`, `vs/vs_waerme_ort.js` (wo Wasser, Strom und Ofen hinkommen).
- **Spiele, Dorf, Filme:** `strategie/`, `zombie/`, `grenzland/`, `werk/`, `fert/`. Gehören zu `teile` und bleiben bei Ratscher.

Vorschlag für später: `KOERPER.nenne({ …, klang, dach, rand, worte, versorgung })`; die Tabellen fragen den Baustein statt einer eigenen Zeile. Dann stimmt es auch für ein Haus aus einem Umriss (`grund/bau/`), das dieselben Angaben aus `BAULOOK.von` hat.

## 5. Ein Haus als Baustein

`garden/koerper/bau.js` (`KOERPER`), als erstes das Waschhaus (`garden/koerper/waschhaus.js`):

```js
const K = KOERPER.da.get('washhouse').baue({ x, y, az, z });   // aus dem Paket: haus.stellung, z = Boden dort
K.gruppe, K.stoss, K.boeden, K.tueren, K.lampen, K.raeume      // was es in den Garten gestellt hat
K.setze(dx, dy, da);                                           // versetzen und drehen, wie jedes Haus von heute
```

Falkos Seite baut ihr Waschhaus auf demselben Weg (`garden/washhouse.js`, eine Zeile). Geprüft mit `viz3/test/koerper.py`: ein zweites Waschhaus an anderer Stelle, gedreht und 30 cm höher, mit Wänden, die halten, Tür und Laterne; das erste bleibt auf den Millimeter gleich.
Für deinen Bau: `garden/koerper/` steht in `RAUS`, damit kein anderer Garten es lädt. Zum Einhängen brauchst du daraus `bau.js` und `waschhaus.js`, dazu `garden/details_haus1_garten.js` (die Einrichtung).
Danach folgen in dieser Reihenfolge Gewächshaus, Holzhaus, Carport, Garage, Bungalow, Werkstatt; jeweils eine halbe Stunde, sobald du sagst, dass es mit dem ersten geht.
