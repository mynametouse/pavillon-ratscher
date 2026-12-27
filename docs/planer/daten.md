# Häuser, Gelände und Umgebung aus offenen Diensten (Paket B, `viz3/src/grund/daten/`)

```js
import { DATEN } from '…/grund/daten/daten.js';
const r = await DATEN.hole({ ort: { lat, lon }, grenze }, { radius: 120, meldung: (text, anteil) => …, abbruch: signal });
const paket = GRUND.lies(DATEN.paket({ id, name, ort, grenze }, r)).paket;
```

Alle vier Quellen werden gleichzeitig gefragt, jede darf ausfallen: Der Rest kommt trotzdem, ein Satz in `r.hinweise` sagt, was fehlt. Geworfen wird nur beim Abbrechen (`error.art === 'abbruch'`).
Ansehen: `…/planer/probe/daten.html` (ein öffentlicher Garten je Bundesland, `?ort=th`; `?ort=muster` geht ohne Netz; `?lat=…&lon=…` überall).

| Modul | was es tut |
|---|---|
| `daten.js` `DATEN` | fragt alles, führt zusammen, hält das Paket unter 380 kB |
| `netz.js` `NETZ` | fragt die Dienste: Zeitgrenze, zweiter Versuch, Abbruch, Zählung; gleiche Adresse nur einmal |
| `haeuser.js` `HAEUSER` | 3D-Gebäude (LoD2) → Umriss, Traufe, First, Dachform, Firstrichtung, Dachflächen, Zweck |
| `gelaende.js` `GELAENDE` | Höhenkacheln (Terrarium) → `gelaende` fein und `fern`, ohne Treppen |
| `mvt.js` `MVT`, `basemap.js` `BASEMAP` | Vektorkacheln lesen; amtliche Karte → Wege, Gewässer, Hecken, Zäune, Mauern, Bäume, Flächen |
| `osm.js` `OSM` | dasselbe aus OpenStreetMap, eine einzige Overpass-Anfrage |
| `misch.js` `MISCH` | Doppeltes einmal, geteilt in `bestand` (auf dem Grundstück) und `umgebung` |
| `muster.js` `MUSTER` | ein erfundener Ort, der antwortet wie die Dienste – für Tests und ohne Netz |

## Was man wissen muss

- **Radius** zählt vom Ursprung; ein großes Grundstück bekommt mehr (40 m über die fernste Ecke hinaus).
- **Häuser der Umgebung** haben `flaechen` nur, wenn Umriss und Dachform das Dach nicht schon beschreiben. `HAEUSER.dachflaechen(haus)` liefert die Flächen in jedem Fall (oder `null`: dann ist das Dach unbekannt).
- **Pultdach:** Es fällt rechts von `az` ab, `az` geht dafür bis 360. Sonst ist `az` die Richtung des Firsts, unter 180.
- **Geschätztes** ist gekennzeichnet: `breiteGeschaetzt`, `belagGeschaetzt`, `hoeheGeschaetzt`, `geschaetzt` (Krone oder Höhe eines Baums), `dachGeschaetzt`, `funktionGeschaetzt`.
- **Flächen über die Grenze hinaus** stehen ganz in `umgebung.flaechen`, ihr innerer Teil auch in `bestand`: die Umgebung nur außerhalb der Grenze zeichnen.
- **Straßen können doppelt kommen**, als Achse (`weg`) und als Fläche (`flaeche`, art `strasse`): eins von beiden zeichnen.
- Weitere Felder: `weg.art` (strasse, fahrweg, weg, radweg, pfad, treppe, gleis), `bruecke`, `wasser.trocken`, `holz` (laub, nadel, misch), `loecher`, `haus.neigung`, `haus.kennung` (nur Bestand).

## Quellen

| Quelle | Adresse | Lizenz, Vermerk |
|---|---|---|
| basemap.de 3D-Gebäude (LoD2), jährlich | `sgx.geodatenzentrum.de/gdz_basemapde_3d_gebaeude/lod2_3857_null.json` | CC BY 4.0, „© GeoBasis-DE / BKG (Jahr)“ |
| basemap.de Web Vektor, monatlich, [Datenmodell](https://basemap.de/data/produkte/web_vektor/meta/bm_web_vektor_datenmodell.html) | `sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/{z}/{x}/{y}.pbf` | ebenso |
| Mapterhorn, Geländemodelle der Länder | `tiles.mapterhorn.com/{z}/{x}/{y}.webp` | [je Land](https://mapterhorn.com/attribution) |
| Rückfall Gelände: Terrain Tiles (25 m) | `s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` | [siehe dort](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) |
| OpenStreetMap über Overpass, zwei Server | `overpass.kumi.systems`, `overpass-api.de` | ODbL 1.0, „© OpenStreetMap-Mitwirkende“ |

Nutzungsbedingungen basemap.de: https://sgx.geodatenzentrum.de/public/gdz/lizenz/deu/nutzungsbedingungen_basemapde.pdf (gelesen 27.12.2026).

## Fallen

- Web-Mercator streckt x und y um 1/cos(Breite), Höhen nicht. „null“ heißt: Jedes Haus steht auf 0.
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
