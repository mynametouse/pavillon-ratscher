# Realismus-Kandidaten — freie CC0-Modelle & -Texturen (Garten/Dorf)

Auftrag **A-2026-12-18-007** (Folge von A-2026-12-18-005, kompakt und berichtigt).
Zweck: freie (CC0) 3D-Modelle und PBR-Texturen für Garten, Laube, Schuppen, Gewächshaus und Dorfbild sammeln und bewerten, bevor etwas heruntergeladen oder eingebaut wird.

**Budget** (docs/features/garten-modelle.md): max. **8000 Dreiecke** nach Simplifikation, max. **700 KB** (1k-glTF). Pro Modell: `dreiecke_im_budget` / `kb_im_budget`.
**passt_zu** (nur erlaubte Werte): laube, sauna, schuppen, glas, draussen, garten, dorf.
**Prüfung:** Fakten am 17./18.12.2026 gegen API-Antworten nachgeprüft (api.polyhaven.com, ambientcg.com/api/v2); nur Metadaten, keine Downloads.

## 1. Die 15 besten Vorschläge (für einen Garten in Südthüringen)

Kriterien: passt in ein thüringisches Garten-/Dorfbild (keine tropischen Bäume), CC0, nach Simplifikation nutzbar.

| # | Asset | Art | Dreiecke | 1k-glTF (KB) | Budget (8k / 700 KB) | Verwendung |
|---|-------|-----|----------|--------------|----------------------|------------|
| 1 | Painted Wooden Bench | Sitzbank (Landhaus-Stil) | 630 | 1943.0 | KB über | Laube/Gartenweg |
| 2 | Wooden Stool 01 | Hocker | 10.946 | 939.2 | beides über | Laube/Garten |
| 3 | Metal Stool 01 | Metallhocker | 8.334 | 2233.4 | beides über | Schuppen |
| 4 | Potted Plant 02 | Topfpflanze | 69.806 | 2572.9 | beides über | Laube/Gewächshaus |
| 5 | Shrub 03 | Strauch (Wiesencharakter) | 16.955 | 1590.6 | beides über | Garten |
| 6 | Fir Sapling | Tannen-Jungbaum (Hofbaum) | 433.021 | 24827.7 | beides über | Garten/Hof |
| 7 | Tree Stump 01 | Baumstumpf (Moos, Wurzeln) | 41.046 | 3847.3 | beides über | Garten |
| 8 | Rusted Spade 01 | Spaten (verwittert) | 11.436 | 2366.4 | beides über | Schuppen/Gartenecke |
| 9 | Garden Hose Wall Mounted 01 | Gartenschlauch an Wand | 11.684 | 2524.4 | beides über | Schuppen |
| 10 | Wooden Lantern 01 | Holzlaterne (Kerze) | 8.321 | 3680.4 | beides über | Gartenweg/Terrasse |
| 11 | Roofing Tiles 013 A (ambientCG) | Dachziegel-Textur | – | – | – | Dach (regionaler Tonziegel-Stil – Einschätzung) |
| 12 | Plaster 007 (ambientCG) | Putz-Textur | – | – | – | Fassade (z. B. Kalkputz – Einschätzung) |
| 13 | Corrugated Steel 009 (ambientCG) | Wellblech-Textur | – | – | – | Dach/Fassade (Blechschuppen) |
| 14 | Rock 051 (ambientCG) | Stein-Textur | – | – | – | Sockel/Fassade (Bruchstein – Einschätzung) |
| 15 | Concrete 034 (ambientCG) | Beton-Textur | – | – | – | Fassade/Sockel (Betonstein) |

- **Potted Plant 02** hat **69 806 Dreiecke** und damit **nicht ohne Weiteres** das Dreieck-Budget (Simplifikation nötig).
- **Fir Sapling** ersetzt die in 005 genannten tropischen/küstenahen Bäume (Jacaranda, Island Tree) als Hofbaum-Vorschlag.
- **Large Iron Gate** (gusseisernes Doppeltor) statt des urbanen Maschendrahtzauns als Tor-Kandidat.

## 2. Modelle (64, Poly Haven, CC0)

### 2.1 Gartenmöbel & Sitzgelegenheiten

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Outdoor Table Chair Set 01 | 9.828 | 1213.3 | beides über | laube, draussen | Außen-Essplatz (faltbar, Vintage); prüfen: Schrift/Marke? |
| Painted Wooden Bench | 630 | 1943.0 | KB über | laube, garten, dorf | Sitzbank (gestrichen, Landhaus-Stil); passt zu Laube/Gartenweg |
| Wooden Stool 01 | 10.946 | 939.2 | beides über | draussen, garten | Hocker (alt, abgenutzt, rissiger Rundholz-Sitz) |
| Wooden Stool 02 | 11.146 | 2593.8 | beides über | draussen, garten | Hocker (antiker Holzfußhocker) |
| Metal Stool 01 | 8.334 | 2233.4 | beides über | draussen, laube | Metallhocker (hoch, Industriestil) |
| Metal Stool 02 | 6.532 | 2481.4 | KB über | schuppen | Metallhocker (klein, runder Sitz) |
| Metal Stool 03 | 6.576 | 2236.0 | KB über | schuppen | Metallhocker (hoch, mit Rückenlehne) |
| Bar Chair Round 01 | 14.373 | 2746.4 | beides über | laube, dorf | Hoher Hocker (Vintage, Holz, runder Sitz); eher Indoor/Biergarten |

### 2.2 Pflanzgefäße & Topfpflanzen

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Planter Box 02 | 10.944 | 2410.5 | beides über | garten, draussen | Pflanzkasten (alt, Holz); ACHTUNG: planter_box_01/03 bereits im Bestand |
| Seedling Tray 01 | 8.334 | 1983.5 | beides über | glas, garten | Anzuchtschale |
| Ceramic Pot | 3.592 | 1603.1 | KB über | glas, laube | Keramiktopf (glasiert, verwittert) |
| Ceramic Vase 01 | 2.548 | 408.6 | im Budget | glas, laube | Keramikvase; eher Indoor |
| Ceramic Vase 02 | 2.756 | 732.6 | KB über | glas, laube | Keramikvase; eher Indoor |
| Ceramic Vase 03 | 2.784 | 747.2 | KB über | glas, laube | Keramikvase; eher Indoor |
| Antique Ceramic Vase 01 | 9.408 | 513.6 | Dreiecke über | laube, glas | Antike Vase; eher Indoor |
| Potted Plant 01 | 96.030 | 6176.9 | beides über | glas, laube | Topfpflanze (gewelltes Laub, Terrakotta-Säulentopf) |
| Potted Plant 02 | 69.806 | 2572.9 | beides über | glas, laube, draussen | Topfpflanze (buntgefärbtes, herzförmiges Laub, Terrakotta-Topf) |
| Potted Plant 04 | 6.097 | 2072.9 | KB über | glas, laube | Haworthia (Sukkulent) in Keramiktopf; eher Indoor |
| Anthurium Botany 01 | 4.134 | 3164.4 | KB über | glas, laube | Anthurium (tropische Pflanze; eher Indoor/Laube) |
| Calathea Orbifolia 01 | 16.688 | 1832.2 | beides über | glas, laube | Calathea (tropische Pflanze; eher Indoor/Laube) |

### 2.3 Sträucher, Gras & Kräuter

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Shrub 02 | 52.317 | 1920.3 | beides über | garten, dorf | Strauch (mittel) |
| Shrub 03 | 16.955 | 1590.6 | beides über | garten | Strauch (klein, schlanke Stängel, Wiesencharakter) |
| Shrub 04 | 47.813 | 1862.8 | beides über | garten, dorf | Strauch (groß) |
| Dandelion 01 | 64.099 | 3027.3 | beides über | garten | Löwenzahn; ACHTUNG: prozeduraler Löwenzahn existiert (grass.js) |
| Flower Gazania | 25.819 | 2782.1 | beides über | garten | Gazanie (Namaqualand-Wildblume, Südafrika; orange) |
| Grass Bermuda 01 | 223.596 | 1416.5 | beides über | garten | Gras (Bermuda-Gras, Warmklima); ACHTUNG: prozedurales Gras existiert (grass1/2) |
| Moss 01 | 246.170 | 899.5 | beides über | garten | Moos |
| Fern 02 | 6.232 | 1119.5 | KB über | garten | Farn; ACHTUNG: prozedurale Farne existieren (grass.js) |
| Nettle Plant | 46.195 | 2419.5 | beides über | garten | Brennnessel |
| Periwinkle Plant | 67.388 | 2856.4 | beides über | garten | Immergrün (Bodendecker, kleine Blüten) |

### 2.4 Bäume & Stümpfe

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Fir Sapling | 433.021 | 24827.7 | beides über | garten, dorf | Tannen-Jungbaum (3 Varianten); ACHTUNG: MODELMAN-Slot 'fir' existiert |
| Fir Sapling Medium | 2.308.249 | 76227.5 | beides über | garten, dorf | Tannen-Jungbaum (mittel) |
| Jacaranda Tree | 312.356 | 209579.4 | beides über | garten | Jacaranda (subtropischer Baum; NICHT für thüringisches Klima geeignet) |
| Island Tree 01 | 3.729.692 | 64782.5 | beides über | garten | Küstenbaum (tropisch/küstenah; NICHT typisch für Thüringen) |
| Island Tree 02 | 1.762.064 | 45090.2 | beides über | garten | Küstenbaum (tropisch/küstenah; NICHT typisch für Thüringen) |
| Tree Stump 01 | 41.046 | 3847.3 | beides über | garten, dorf | Baumstumpf (vermodert, Moos, Wurzeln); ACHTUNG: MODELMAN-Slot 'stump' existiert |
| Tree Stump 02 | 62.345 | 4364.6 | beides über | garten, dorf | Baumstumpf; ACHTUNG: MODELMAN-Slot 'stump2' existiert |

### 2.5 Tore, Zäune & Türen

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Gate Latch 01 | 5.480 | 2031.0 | KB über | dorf, schuppen | Torverschluss (geschmiedet, Landhaus-Stil) |
| Modular Chainlink Fence | 89.232 | 7121.1 | beides über | dorf | Maschendrahtzaun (modular; eher urban/Industrie) |
| Large Iron Gate | 38.140 | 3054.9 | beides über | dorf, schuppen | Gusseisernes Doppeltor (verziert, mit Spitzendekoration) |
| Large Castle Door | 12.640 | 3194.3 | beides über | dorf | Mittelalterliches Doppeltor (Bogen, Eisenbeschläge) |

### 2.6 Gartengeräte & Werkzeuge

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Garden Hose Wall Mounted 01 | 11.684 | 2524.4 | beides über | schuppen, garten | Gartenschlauch (gewickelt, an Wandhalterung); ACHTUNG: MODELMAN-Slot 'hose_reel' existiert |
| Garden Sprinkler 01 | 8.192 | 2848.7 | beides über | garten | Garten-Sprengkopf (2 Düsen, mit Rädern) |
| Rusted Spade 01 | 11.436 | 2366.4 | beides über | schuppen, garten | Spaten (verwittert, Vintage); ACHTUNG: MODELMAN-Slot 'spade' existiert |
| Trowel 01 | 5.242 | 1927.1 | KB über | schuppen, garten | Pflanzkelle (rostige Klinge) |
| Picke Dirty 01 | 6.196 | 2183.8 | KB über | schuppen, garten | Spitzhacke (verwittert) |
| Wooden Axe | 3.348 | 1982.7 | KB über | schuppen, garten | Axt; ACHTUNG: MODELMAN-Slot 'axe' existiert |
| Wooden Axe 03 | 3.886 | 2214.6 | KB über | schuppen, garten | Axt; ACHTUNG: MODELMAN-Slot 'axe' existiert |
| Hatchet | 5.250 | 1921.9 | KB über | schuppen, garten | Beil; ACHTUNG: MODELMAN-Slot 'axe' existiert |
| Compost Bag 02 | 12.096 | 2298.6 | beides über | schuppen, garten | Kompostbeutel (Dünger/Erde); ACHTUNG: MODELMAN-Slot 'compost' existiert |
| Hand Truck | 13.220 | 3104.8 | beides über | schuppen | Handwagen (Dolly) |

### 2.7 Felsen & Gestein

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Boulder 01 | 123.976 | 5636.7 | beides über | garten, dorf | Felsblock (verwittert, mit Flechten) |
| Namaqualand Boulder 02 | 183.681 | 5018.9 | beides über | garten | Felsblock (Namaqualand; Karoo/Steppe) |
| Rock 07 | 27.830 | 2132.9 | beides über | garten | Felsen |
| Rock Face 01 | 20.174 | 2978.5 | beides über | dorf, garten | Felswand |
| Moon Rock 01 | 18.668 | 1667.7 | beides über | garten | Mondgestein (Mondboden, Sci-Fi-Dekoration) |

### 2.8 Deko, Figuren & Sonstiges

| Asset | Dreiecke | 1k-glTF (KB) | Budget | passt_zu | Hinweis |
|-------|----------|--------------|--------|----------|---------|
| Wooden Lantern 01 | 8.321 | 3680.4 | beides über | garten, dorf | Holzlaterne (Kerzenhalter, Landhaus-Stil); ACHTUNG: MODELMAN-Slot 'lantern_t' existiert |
| Brass Diya Lantern | 12.742 | 1923.6 | beides über | laube, draussen | Messing-Öllampe (asiatisch; eher Indoor) |
| Concrete Cat Statue | 11.950 | 3025.7 | beides über | garten, draussen | Beton-Katzenfigur (Gartendekoration) |
| Horse Statue 01 | 22.388 | 1253.5 | beides über | garten, dorf | Pferde-Figur (Porzellan, weiß) |
| Rubber Duck Toy | 4.288 | 717.8 | KB über | garten, draussen | Gummi-Ente (Scherzartikel) |
| Wicker Basket 01 | 22.276 | 2666.2 | beides über | schuppen, garten | Flechtkorb (Weide, mit Zierkordel); ACHTUNG: MODELMAN-Slot 'basket' existiert |
| Metal Trash Can | 13.960 | 4877.9 | beides über | schuppen, garten | Metallmülltonne (mit Deckel, verwittert) |
| Barrel 03 | 1.473 | 560.7 | im Budget | garten, schuppen | Fass (blaues Stahlfass, Industrie); ACHTUNG: wine_barrel_01 bereits im Bestand |

## 3. Texturen (56: 40 Poly Haven, 16 ambientCG — alle CC0)

**Vor dem Einbau ansehen:** die Liste stammt aus Metadaten (Qwen, ohne Bilder gesehen zu haben). Werte wie „290x290 (API-Angabe)“ sind vermutlich die abgebildete Fläche, keine Pixel.

Poly Haven liefert 1k–8k; ambientCG-Materialien wurden am 18.12.2026 per API (ambientcg.com/api/v2) nachgeprüft (Maps + Auflösungen, soweit angegeben).

### 3.1 Poly Haven (40)

**Schiefer:** Roof Slates 02 — Dach (Schiefer, ungleichmäßig/alt), Roof Slates 03 — Dach (Schiefer, gleichmäßig), Red Slate Roof Tiles 01 — Dach (Schieferziegel, moosbewachsen)

**Dachziegel:** Clay Roof Tiles — Dach (Tonziegel, verwittert; regional: Biberschwanz/Krempziegel – Einschätzung), Clay Roof Tiles 02 — Dach (Tonziegel, versetzt; regional: Biberschwanz/Krempziegel – Einschätzung), Clay Roof Tiles 03 — Dach (Tonziegel, moosbewachsen; regional: Biberschwanz/Krempziegel – Einschätzung), Roof Tiles — Dach (Ziegel, traditionell)

**Putz:** Plastered Wall — Fassade (Putz, fleckig), White Plaster 02 — Fassade (weißer Putz, glatt), White Stucco — Fassade (Stucco, körnig), Clay Plaster — Fassade (Tonputz, gerissen)

**Holz (Fachwerk):** Rough Wood — Fachwerk (raues Holz), Dark Wood — Fachwerk (dunkles Holz), Wood Planks — Fachwerk (Bohlen, verwittert), Weathered Peeling Timber — Fachwerk (schälende Leisten)

**Bretterschalung:** Weathered Plank Siding — Fassade (Bretterschalung, verwittert), Raw Plank Wall — Fassade (Rohholz-Bretter), Dark Planks — Schuppen/Fassade (dunkle Bretter), Black Painted Planks — Fassade (schwarz gestrichene Bretter)

**Ziegel:** Red Brick — Fassade (rote Ziegel), Brick Wall 001 — Fassade (rote Ziegel, roh), Church Bricks 02 — Fassade (alte rote Ziegel, Kirche), White Bricks — Fassade (weiß gestrichene Ziegel)

**Stein:** Rubble — Sockel/Fassade (Schutt), Rock Wall — Fassade (Steinmauer, moosbewachsen), Stone Wall — Fassade (Steinwand, verwittert), Rustic Stone Wall — Fassade (rustikale Steinwand), Stacked Stone Wall — Sockel (gestapelte Steine)

**Beton:** Concrete Block Wall — Fassade (Betonblockwand), Ribbed Block Wall — Fassade (geriffelte Blöcke), Cracked Concrete — Fassade (gerissener Beton), Concrete Wall 009 — Fassade (Beton, außen)

**Blech (Wellblech):** Corrugated Iron — Dach/Fassade (Wellblech), Rusty Corrugated Iron — Fassade (Wellblech, rostig), Box Profile Metal Sheet — Fassade (Blech, kastenförmig), Worn Corrugated Iron — Fassade (Wellblech, abgenutzt)

**Asphalt/Teer:** Bitumen — Flachdach (Bitumen, gerissen), Asphalt 03 — Flachdach (Asphalt, verwittert), Asphalt 07 — Flachdach (Asphalt, verwittert), Aerial Asphalt 01 — Flachdach/Weg (Asphalt, flach/abgefahren)

### 3.2 ambientCG (16)

| Asset | Kategorie | Auflösung | Maps | Verwendung |
|-------|-----------|-----------|------|------------|
| Roofing Tiles 001 | Dachziegel | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness | Dach (Dachziegel) |
| Roofing Tiles 002 | Dachziegel | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness | Dach (Dachziegel) |
| Roofing Tiles 013 A | Dachziegel | 290x290 (API-Angabe) | color, displacement, normal, roughness, opacity, ambient-occlusion | Dach (Tonziegel; regionaler Biberschwanz-Stil – Einschätzung) |
| Roofing Tiles 014 A | Dachziegel | 290x290 (API-Angabe) | color, displacement, normal, roughness, opacity, ambient-occlusion | Dach (Tonziegel; regionaler Biberschwanz-Stil – Einschätzung) |
| Plaster 001 | Putz | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness | Fassade (Putz) |
| Plaster 007 | Putz | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness, ambient-occlusion | Fassade (Putz; z. B. Kalkputz – Einschätzung) |
| Painted Plaster 016 | Putz | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness, ambient-occlusion | Fassade (gestrichener Putz) |
| Rock 051 | Stein | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness, ambient-occlusion, metalness | Sockel/Fassade (Stein; Bruchstein – Einschätzung) |
| Rock 030 | Stein | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness, ambient-occlusion | Sockel/Fassade (Stein; Bruchstein – Einschätzung) |
| Bricks 085 | Ziegel | 240x120 (API-Angabe) | color, displacement, normal, roughness, ambient-occlusion | Fassade (Ziegel) |
| Bricks 097 | Ziegel | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness, ambient-occlusion | Fassade (Ziegel) |
| Corrugated Steel 005 | Blech | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness, ambient-occlusion, metalness | Dach/Fassade (Wellblech) |
| Corrugated Steel 009 | Blech | API-Antwort ohne Auflösungsangabe | color, displacement, normal, roughness, ambient-occlusion, metalness | Dach/Fassade (Wellblech) |
| Ground 107 | Boden | 280x280 (API-Angabe) | color, displacement, normal, roughness, ambient-occlusion | Boden (Erde/Schutt) |
| Ground 111 | Boden | 280x280 (API-Angabe) | color, displacement, normal, roughness, ambient-occlusion | Boden (Erde/Schutt) |
| Concrete 034 | Beton | 110x55 (API-Angabe) | color, displacement, normal, roughness | Fassade (Beton) |

## 4. Quellen & Lizenz

- **Poly Haven** — https://www.polyhaven.com — CC0 (Public Domain); API: https://api.polyhaven.com — 17./18.12.2026 abgefragt.
- **ambientCG** — https://ambientcg.com — CC0; API: https://ambientcg.com/api/v2/full_json — 18.12.2026 abgefragt (Asset-Namen, Maps, Auflösungen).
- Regionaler Kontext: `docs/plans/daten_gebaeudetypen.md` (Thüringer Schiefer, Biberschwanz/Krempziegel, Fachwerk, Kalkputz, Ratscher/Kloster Veßra).
- Bestandslisten: `viz3/extra/garten-modelle/modelle.json` (43 Modelle) und `viz3/manifests.json` (MODELMAN-Slots) — Kandidaten mit ACHTUNG-Hinweis dort prüfen, bevor eingebaut wird.
- Keine Modelle/Bilder im Repo — nur diese zwei Dokumentationsdateien.
