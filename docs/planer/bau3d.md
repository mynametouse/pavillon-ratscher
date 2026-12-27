# Bestand und Nachbarschaft in 3D (`viz3/src/grund/bau/`)

Aus dem Paket eines Grundstücks (`grund_schema.js`) werden Häuser, Pflanzen, Hecken, Zäune, Mauern, Wege, Bach und Flächen in 3D – mit den Modellen, Bildern und
Jahreszeiten des heutigen Planers. Ansehen: `…/planer/probe/bau3d.html?b=eben|hang|l-form` (`&licht=tag|abendsonne|daemmerung|nacht&tag=290&az=200&el=20&weit=40`).

## Aufruf

```js
const S = BAU.stoffe({ THREE, basis: '../' });            // Bilder der Website; S.zeit({ tag: 290, nacht: 1 }) – Jahreszeit und Abend
const B = BAU.baue(paket, { THREE, S, hoehe, fein: true }); // → { gruppe, dinge: Map(id → Object3D), neu(id, ding | null), weg() }
scene.add(B.gruppe);
```

`basis` ist der Weg zu den Ordnern `tex/`, `tree/`, `gbau/` der Website (von `/planer/` aus `../`). Statt `S` geht auch `stoff: name → Material`.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `bau_netz.js` BAUNETZ | rein: Sack voller Dreiecke, sortiert nach Stoffnamen; Koordinaten des Pakets (x Ost, y Nord, z hoch), uv in Metern |
| `bau_dach.js` BAUDACH | rein: Dachflächen aus `flaechen` oder aus Umriss + Dachform, Kanten, Überstand, Haut, Rinne, Schornstein |
| `bau_look.js` BAULOOK | rein: wie ein Haus aussieht, von dem nur Umriss, Höhen und Funktion bekannt sind (erfunden, aber immer gleich) |
| `bau_wand.js` BAUWAND | rein: Wände mit Sockel, Fenstern, Türen |
| `bau_haus.js` BAUHAUS | rein: ein Haus aus Dach, Wand und Look |
| `bau_linie.js` BAULINIE | rein: Hecken, Zäune, Mauern (aus `gbau/gb_linie*.js`) |
| `bau_boden.js` BAUBODEN | rein: Gelände, Wege, Wasser, Flächen |
| `bau_baum.js` BAUBAUM | Bäume und Sträucher aus dem Baum-Baukasten des heutigen Planers |
| `bau_stoff.js` BAUSTOFF | Stoffname → Material (jeder Macher bringt seine Tafel `STOFFE` mit) |
| `bau.js` BAU | die dünne Schicht: aus Säcken werden Meshes |
| `bau_buehne.js` BUEHNE | Himmel, Sonne, Bildlicht, Kamera für die Probe-Seite |

Ein Macher ist eine reine Funktion `netz(ding, H) → Sack | null`; `H = { hoehe(x, y), land: 'TH', paket, fein, fern }`. Höhen im Sack sind absolut (Gelände schon darin).
`fein: false` heißt: so wenig Dreiecke und Stoffe wie möglich, alles Nachbarliche wird je Stoff zu einem Mesh.
