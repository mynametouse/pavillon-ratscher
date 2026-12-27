# Bestand und Nachbarschaft in 3D (`viz3/src/grund/bau/`)

Aus dem Paket eines Grundstücks (`grund_schema.js`) werden Häuser, Pflanzen, Hecken, Zäune, Mauern, Wege, Gewässer und Flächen in 3D – mit den Modellen, Bildern und
Jahreszeiten des heutigen Planers. Ansehen: `…/planer/probe/bau3d.html?b=eben|hang|l-form` (`&licht=tag|abendsonne|daemmerung|nacht&tag=290&az=200&el=20&weit=40`).
Im großen Programm hängen sie als `src/grund/welt/haeuser.js` (Häuser, Mauern), `linien.js` (Zäune, Hecken) und `bach.js` (Gewässer).

## Aufruf

```js
const S = BAU.stoffe({ THREE, basis: '../' });              // Bilder der Website; S.zeit({ tag: 290, nacht: 1, uhr: 12.5 }) – Jahreszeit, Abend, laufendes Wasser
const B = BAU.baue(paket, { THREE, S, hoehe, fein: true }); // → { gruppe, dinge: Map(id → Object3D), umgebung, stuecke(linie), neu(id, ding | null), weg() }
scene.add(B.gruppe);
S.fertig().then(() => markDirty(true));                     // Bilder da: einmal neu zeichnen, sonst fehlen sie bis zur nächsten Bewegung
```

- `basis` ist der Weg zu `tex/`, `tree/`, `gbau/` der Website (von `/planer/` aus `../`). Statt `S` geht auch `stoff: name → Material`.
- `nur: ['haus', 'mauer']` baut nur diese Arten, `teil: 'bestand' | 'umgebung'` nur diese Hälfte.
- `oeffnungen: [[x, y, breite] …]`: Stellen, die Zaun, Hecke und Mauer offen lassen (das Tor des Besuchers). Wo ein Weg kreuzt, sind sie von selbst offen.
- `B.stuecke(d)`: die Linien, die von einem Zaun, einer Hecke, einer Mauer übrig sind (für die Kollision beim Gehen).
- `userData` eines Dings: `{ id, typ }`, beim Haus dazu `{ fuss, tueren: [{ x, y, z, az, breite, art }], geschaetzt, offen }`. `offen`: Dach auf Pfosten, man geht darunter durch.

## Aufbau

Ein Macher ist eine reine Funktion `netz(ding, H) → Sack | null`; `H = { hoehe(x, y), land: 'TH', paket, fein, fern }`. Höhen im Sack sind absolut (Gelände schon darin).
`fein: false` heißt: so wenig Dreiecke und Stoffe wie möglich, alles Nachbarliche wird je Stoff zu einem Mesh.

| Datei | Aufgabe |
|---|---|
| `bau_schicht.js` BAUSCHICHT | die dünne Schicht: aus Säcken werden Meshes; `neu({ haus, linie, boden, baum })` nimmt nur die Macher, die gebraucht werden |
| `bau.js` BAU, `bau_fest.js` BAUFEST | alle Macher; nur Häuser und Linien (für das große Programm, das Boden und Pflanzen selbst hat) |
| `bau_netz.js` BAUNETZ | rein: Sack voller Dreiecke, sortiert nach Stoffnamen; Koordinaten des Pakets (x Ost, y Nord, z hoch), uv in Metern |
| `bau_haus.js` BAUHAUS | rein: ein Haus aus Dach, Wand und Look; Dächer auf Pfosten, Innenhöfe (`loecher`) |
| `bau_dach.js`, `bau_dach_haut.js` | rein: Dachflächen aus `flaechen` oder aus Umriss + Dachform, Überstand, Haut, Rinne, Schornstein |
| `bau_look.js` BAULOOK | rein: Art und Aussehen eines Hauses, von dem nur Umriss, Höhen und Zweck bekannt sind (erfunden, aber immer gleich); `HINWEIS` sagt das |
| `bau_wand_plan.js`, `bau_wand.js` | rein: wo Fenster, Türen, Tore sitzen; Wände mit Sockel, Laibung, Zimmer dahinter |
| `bau_linie.js`, `bau_linie_teile.js` | rein: Hecken, Zäune, Mauern (aus `gbau/gb_linie*.js`), Blatt für Blatt |
| `bau_luecke.js` BAULUECKE | rein: wo eine Linie offen bleibt (Weg, Bach, Haus, Tor) |
| `bau_boden*.js` BAUBODEN | rein: Gelände, Wege, Wasser, Flächen, Beete, Uferpflanzen |
| `bau_bett.js` BAUBETT | rein: Betten von Bach und Teich in einem Gelände, das jemand anders zeichnet (`GELAENDEREIN.netz` → dasselbe Netz mit feinen Feldern am Wasser) |
| `bau_baum*.js` BAUBAUM | Bäume und Sträucher aus dem Baum-Baukasten des heutigen Planers |
| `bau_stoff.js`, `*_stoff.js` | Stoffname → Material (jeder Macher bringt seine Tafel `STOFFE` mit) |
| `bau_buehne.js` BUEHNE | Himmel, Sonne, Bildlicht, Kamera für die Probe-Seite |

## Was echt ist und was geschätzt

Echt: Umriss, Traufe, First, Dachform, Dachflächen, Innenhöfe, Zweck – aus den Daten (`docs/planer/daten.md`). Geschätzt, aber bei jedem Aufruf gleich: Fenster, Türen, Farben,
Dachüberstand, Schornstein, Rinne. Fehlt die Dachform, steht `geschaetzt` in den `userData`.

## Zahlen (Probe-Seite, 27.12.2026)

Alle drei Beispiele unter 150 Zeichenaufrufen und 400 000 Dreiecken; ein Haus des Grundstücks etwa 6 000 bis 20 000 Dreiecke, eins der Nachbarschaft unter 1 000.

## Fallen

- **Stoffnamen** gelten über alle Macher hinweg: Zwei Stoffe mit einem Namen, und der Sockel ist aus Holz. Neue Namen vorher suchen.
- **`envMapIntensity`** wirkt in three 0.169 nicht auf `scene.environment`. Blätter im Schatten hellt der Shader auf (`reflectedLight.indirectDiffuse`).
- **`S.beiZeit(f)`** lässt sich nicht abmelden: einmal je Material, nicht je Ding.
- **Pultdach:** Die hohe Seite liegt links von `az`. `traufe` ist die Höhe, in der die Dachhaut die Wand schneidet.
- **Echte Dachflächen**, die weniger als 55 % des Umrisses decken, zählen nicht; dann gilt die Dachform.
- **Innenhof** nur mit echten Dachflächen: Ein erfundenes Dach deckt ihn zu.
- **Flachdach mit Attika:** Fenster enden unter ihr, sonst schauen sie über das Dach.
- **Bilder mit Durchsicht** brauchen `premultiplyAlpha = true`, sonst haben Blätter helle Ränder.
- **`garden/trees.js`** lässt sich nicht einbinden (es pflanzt den anderen Garten); `eztree/textures.js` liest seinen Pfad nur einmal.
- **Bäume** sind `InstancedMesh`, auch ein einzelner; geteilte Formen tragen `userData.geteilt` und werden von `weg()` nicht gelöscht.
- **Trockenmauern** mit genau einer Öffnung bekommen sie vom Mauer-Macher selbst: Kurze Stücke haben feinere Steine und kosten mehr Dreiecke.
- **Nach einer Änderung** an Weg oder Wasser: `paket.bestand` ändern, `neu(id, d)`, dann das Gelände neu (die Öffnungen und das Bett hängen daran).

## Fehlt

Tore in den Öffnungen, Brücken über Flüsse, Gauben ohne echte Dachflächen, Wände aus echten Fassadendaten.

## Testen

```bash
node --no-warnings --test viz3/test/unit/planer_bau3d*.test.mjs
bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_bau3d
```
