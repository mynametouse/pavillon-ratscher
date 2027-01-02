# Häuser, Gelände und Umgebung aus offenen Diensten (Paket B, `viz3/src/grund/daten/`)

```js
import { DATEN } from '…/grund/daten/daten.js';
const r = await DATEN.hole({ ort: { lat, lon }, grenze }, { radius: 120, meldung: (text, anteil) => …, abbruch: signal });
const paket = GRUND.lies(DATEN.paket({ id, name, ort, grenze }, r)).paket;
```

OpenStreetMap braucht manchmal bis zu einer Minute. `zwischen: r => …` bekommt vorher einmal, was die anderen schon haben (`r.offen` ist dann `['osm']`, am Ende `[]`).
Alle vier Quellen werden gleichzeitig gefragt, jede darf ausfallen: Der Rest kommt trotzdem, ein Satz in `r.hinweise` sagt, was fehlt. Geworfen wird nur beim Abbrechen (`error.art === 'abbruch'`).
Ansehen: `…/planer/probe/daten.html` (ein öffentlicher Garten je Bundesland, `?ort=th`, und acht im Ausland, `?ort=kapstadt`; `?ort=muster` geht ohne Netz; `?lat=…&lon=…` überall).

| Modul | was es tut |
|---|---|
| `daten.js` `DATEN` | fragt alles, führt zusammen, hält das Paket unter 380 kB |
| `netz.js` `NETZ` | fragt die Dienste: Zeitgrenze, zweiter Versuch, Abbruch, Zählung; gleiche Adresse nur einmal |
| `haeuser.js` `HAEUSER` | 3D-Gebäude (LoD2) → Umriss, Traufe, First, Dachform, Firstrichtung, Dachflächen, Zweck |
| `gelaende.js` `GELAENDE` | Höhenkacheln (Terrarium) → `gelaende` fein und `fern`, ohne Treppen |
| `mvt.js` `MVT`, `basemap.js` `BASEMAP` | Vektorkacheln lesen; amtliche Karte → Wege, Gewässer, Hecken, Zäune, Mauern, Bäume, Flächen |
| `osm.js` `OSM` | dasselbe aus OpenStreetMap, eine einzige Overpass-Anfrage |
| `misch.js` `MISCH` | Doppeltes einmal, geteilt in `bestand` (auf dem Grundstück) und `umgebung` |
| `passend.js` `PASSEND` | was die Quellen offen lassen: übliches Dach zu einem Umriss, Höhen ab dem Boden in der Hausmitte, Stützmauern so hoch wie der Hang, Beckenränder |
| `sizilien.js` `SIZILIEN` | auf Sizilien statt `haeuser.js` und `basemap.js`: Gebäude des Katasters, Traufen, Mauern, Bäume der amtlichen Karte (`karte.md`, „Sizilien“) |
| `muster.js` `MUSTER` | ein erfundener Ort, der antwortet wie die Dienste – für Tests und ohne Netz |

## Was man wissen muss

- **Radius** zählt vom Ursprung; ein großes Grundstück bekommt mehr (40 m über die fernste Ecke hinaus).
- **Häuser der Umgebung** haben `flaechen` nur, wenn Umriss und Dachform das Dach nicht schon beschreiben. `HAEUSER.dachflaechen(haus)` liefert die Flächen in jedem Fall (oder `null`: dann ist das Dach unbekannt).
- **Pultdach:** Es fällt rechts von `az` ab, `az` geht dafür bis 360. Sonst ist `az` die Richtung des Firsts, unter 180.
- **Geschätztes** ist gekennzeichnet: `breiteGeschaetzt`, `belagGeschaetzt`, `hoeheGeschaetzt`, `geschaetzt` (Krone oder Höhe eines Baums), `dachGeschaetzt`, `funktionGeschaetzt`.
- **Flächen über die Grenze hinaus** stehen ganz in `umgebung.flaechen`, ihr innerer Teil auch in `bestand`: die Umgebung nur außerhalb der Grenze zeichnen.
- **Höhen eines Hauses** (`traufe`, `first`, `flaechen`) zählen ab dem Boden in der Mitte seines Umrisses. Ein Haus ohne Vermessung bekommt das übliche Dach seiner Größe.
- **Ausland:** Die amtlichen Dienste werden nur bis 2 km jenseits der deutschen Grenze gefragt (`LAND.bei`). Sonst kommen Häuser aus OpenStreetMap, oft ohne Höhe und Dach (geschätzt, ein Satz sagt wie viele), und `zwischen` entfällt.
- **Gelände weltweit:** 1 m in Mitteleuropa, Spanien, Frankreich, England, USA, Japan, Neuseeland, 5 bis 10 m z. B. in Italien und Australien, sonst 30 m aus dem All mit Häusern und Bäumen darin. Letzteres wird über 45 m geglättet: In neun von zehn Gärten stimmt das Gefälle dann auf 6,6 cm je m (vorher 9,2; 80 Orte in Deutschland).
- **Straßen können doppelt kommen**, als Achse (`weg`) und als Fläche (`flaeche`, art `strasse`): eins von beiden zeichnen.
- Weitere Felder: `weg.art` (strasse, fahrweg, weg, radweg, pfad, treppe, gleis), `bruecke`, `wasser.trocken`, `holz` (laub, nadel, misch), `loecher`, `haus.neigung`, `haus.kennung` (nur Bestand).

## Quellen

| Quelle | Adresse | Lizenz, Vermerk |
|---|---|---|
| basemap.de 3D-Gebäude (LoD2), jährlich | `sgx.geodatenzentrum.de/gdz_basemapde_3d_gebaeude/lod2_3857_null.json` | **[Testlizenz 3D-Beta](https://basemap.de/data/produkte/3d/lizenzen/lizenz_basemapde_3D-Beta.pdf)**, „© GeoBasis-DE/BKG Jahr (Daten verändert)“ |
| basemap.de Web Vektor, monatlich, [Datenmodell](https://basemap.de/data/produkte/web_vektor/meta/bm_web_vektor_datenmodell.html) | `sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/{z}/{x}/{y}.pbf` | CC BY 4.0, „© GeoBasis-DE / BKG“ |
| Mapterhorn, Geländemodelle der Länder | `tiles.mapterhorn.com/{z}/{x}/{y}.webp` | [je Land](https://mapterhorn.com/attribution) |
| Rückfall Gelände: Terrain Tiles (25 m) | `s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` | [siehe dort](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |
| OpenStreetMap über Overpass, zwei Server | `overpass.private.coffee`, `ovp.dresel.systems` (dürfen von Webseiten gefragt werden; `overpass-api.de` ist nur für Kartierer) | ODbL 1.0, „© OpenStreetMap-Mitwirkende“ |

Nutzungsbedingungen basemap.de: https://sgx.geodatenzentrum.de/public/gdz/lizenz/deu/nutzungsbedingungen_basemapde.pdf (gelesen 27.12.2026).

## Fallen

- Web-Mercator streckt x und y um 1/cos(Breite). Die Höhen der 3D-Gebäude sind überall **fest um 1,62 gestreckt** (an 1127 Häusern in vier Ländern gegen den Dienst mit Gelände gemessen). „null“ heißt: 0 ist der tiefste Boden an den Wänden des Hauses.
- Die Flächen der 3D-Gebäude sagen nicht, ob sie Dach, Boden oder Unterseite sind, und ein Haus kann aus losen Teilen bestehen: Der Umriss ist, was man von oben sieht (`formen`, an 1141 Häusern in 16 Ländern geprüft).
- Nicht vermessene Häuser stehen mit genau 9 m oder 3 m und flachem Dach darin, `ehrlich` macht daraus Übliches. In der Vektorkarte ist die Höhe nur eine Klasse (3, 6, 9, 18 m).
- Die Punkte der Häuser sind 32-Bit-Zahlen, bis 700 km vom Ursprung: Sie springen um 4 cm. Deshalb werden fast gleiche Punkte vereinigt und fast rechte Winkel gerade gerichtet.
- Bilder mit Höhen dürfen im Browser nicht umgerechnet werden (`colorSpaceConversion: 'none'`, `premultiplyAlpha: 'none'`).
- Mapterhorn rundet je Stufe (3 cm bei 16, 12 cm bei 14): Sanfte Hänge kommen als Treppe an, `GELAENDE.glatt` nimmt sie heraus.
- Overpass antwortet auch bei Zeitüberschreitung mit 200, dann steht es in `remark`.

## Testen

```bash
cd viz3 && node --no-warnings --test test/unit/planer_daten*.test.mjs
bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_daten
```

`planer_daten_netz` fragt die echten Dienste, nur auf GitHub und nur auf `planer/daten` (oder mit `DATEN_NETZ=1`). Das Ergebnis je Ort steht als Hinweis am Lauf (`gh api repos/…/check-runs/<job>/annotations`).

## Offen: Lizenz der 3D-Häuser

Die Testlizenz (gelesen 27.12.2026) erlaubt den Dienst in öffentlichen Anwendungen zu Testzwecken, aber (2.3): „Die mit dem Dienst übermittelten Daten dürfen nur in Verbindung mit dem Dienst genutzt und nicht gespeichert werden.“
Im Paket sind das alle Häuser mit `quelle: 'lod2'`: Sie dürfen nicht in den gespeicherten Garten, die Datei oder den Link. Vorschlag: Gespeichert wird der Umriss aus der Vektorkarte (CC BY 4.0) mit üblichem Dach, das echte Dach kommt beim Öffnen frisch vom Dienst dazu.

## Offen (für Etappe 5)

- Ausland: `building:part`, Farben und Dachmaterial aus OpenStreetMap lesen, übliche Dächer je Gegend, Pflanzennamen warmer Gegenden (Olive, Zypresse, Palme).
- Straßen mit zwei Fahrbahnen, Brücken als Bauwerksfläche und Bäche mit „genäherter Mittellinie“ aus der Vektorkarte sind nicht eigens behandelt.
- Antwortet Mapterhorn gar nicht, vergeht Zeit, bis der Rückfall gefragt wird. Browser, die Canvas-Pixel verfälschen (Schutz vor Wiedererkennung), sind nicht geprüft.
- Bei großen Schlössern kommen mehr als 400 000 Dreiecke zusammen (Sache von `bau/` und Tempo).
