# Garten gestalten: echte Möbel und Kleinteile (`feat/garten-modelle`)

Falko, 3.12.2026: die Gebäude und Objekte „müssen eben auch hochrealistisch sein, auch was den äußeren und inneren Aufbau angeht … auch was
die Benutzung der Gegenstände in den jeweiligen Bauten angeht“; freie 3D-Modelle (CC0) dürfen geladen werden (11:55). Auftrag:
`docs/plans/auftraege/garten-modelle.md`. Die geplanten Bauten sind heute mit Quadern und Zylindern eingerichtet – hier entsteht die
**Bibliothek der Dinge**, mit der Stufe C (Möbel als Teile, Benutzen) und Stufe D (echt aussehen) arbeiten.

## Stand

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Was erreichbar ist, das Datenformat, `GGDINGE`, die ersten Dinge (Laube und Sauna zuerst) | **fertig 3.12.** – 33 Dinge: 12 neue Modelle, 21 aus dem Bestand der Seite |
| 2 | die übrigen Modelle der Wunschliste | offen |
| 3 | gebaute Dinge (Saunabänke, Saunaofen mit Steinen, Kübel mit Kelle, Sanduhr, Thermometer, Regale mit Dingen, Kübelpflanzen …) | offen |

## Was erreichbar ist (3.12.2026, über den Proxy der Sitzung)

- `https://api.polyhaven.com/assets?t=models` – **erreichbar** (HTTP 200, 522 Modelle), ebenso `api.polyhaven.com/files/<id>` und
  `/info/<id>`.
- `https://dl.polyhaven.org/file/ph-assets/Models/…` (die Dateien selbst: glTF, Puffer, Bilder) – **erreichbar**; Größe und MD5 jeder
  Datei stimmen mit den Angaben der API überein (das Werkzeug prüft es).
- `registry.npmjs.org` (für die festgeschriebenen Pakete von `tools/gltf`: glTF-Transform, meshoptimizer, sharp) – erreichbar.
- Nichts wurde verweigert. Andere Quellen als Poly Haven wurden nicht angefragt (nicht nötig: was dort fehlt, wird gebaut – Schritt 3).
- Geladen werden nur Modell- und Bilddateien (keine Vorschaubilder, kein Code); jedes Modell in einen eigenen Ordner außerhalb des Repos.

## Benutzen (für Stufe C)

```js
GGDINGE.liste                          // alle Dinge (Daten, siehe unten)
GGDINGE.kat                            // [['sitzen', 'Sitzen'], ['tisch', 'Tische'], …] – die Regale
GGDINGE.nach('sitzen', 'sauna')        // was in einen Bau passt: Katalog-Typ, Bau von heute oder Gruppe (laube|sauna|schuppen|glas|draussen)
GGDINGE.finde('tagesbett')             // ein Ding
GGDINGE.zeile(d)                       // „1,97 × 0,86 m · 380 €“ – die zweite Zeile in der Bibliothek
GGDINGE.bau('tagesbett', g => { … }, { schatten: false })   // THREE.Group oder null; schatten: false = steht unter Dach
GGDINGE.licht(g, true)                 // eine Lampe an oder aus (der leuchtende Teil, die Flamme)
GGDINGE.platz('holzstuhl', 0, { x, y, z, az })   // wo man sitzt: { art, x, y, z, eye, yaw } in Gartenkoordinaten – für PLAY.sit
GGDINGE.weg(g)                         // eine Kopie wieder entfernen
GGDINGE.info('tagesbett')              // { tris, tex, meshes, mass } nach dem ersten Bauen
```

- **Die Gruppe** ist in Metern, der Ursprung in der Mitte der Standfläche, die Vorderseite nach **+y** – derselbe Rahmen wie ein Bau in
  `gbau/gb_bau.js`. Hinstellen wie einen Bau: `g.position.copy(V(x, y, z)); g.rotation.y = (-(az - 90) * Math.PI) / 180`.
  Hängendes (`decke`) hat den Ursprung **oben** (an die Decke setzen), Wandsachen (`wand`) kommen mit dem Rücken (−y) an die Wand,
  `hoch` nennt die übliche Höhe über dem Boden, `klein` steht auf Tisch, Bank oder Regal.
- **Geladen wird erst beim ersten `bau()`** – vorher kein Abruf, keine Geometrie, kein Takt. Ein Ding wird einmal gemacht (Vorlage), jede
  weitere Kopie teilt Geometrie und Materialien: nichts freizugeben außer dem eigenen Leuchtmaterial einer Lampe (`weg()` macht das).
- **Benutzen** (`nutzen`): `sitzen`/`liegen` mit Sitzpunkt `at: [x, y]`, Augenhöhe `eye` über der Standfläche und Blick `yaw` (Grad im
  Uhrzeigersinn von der Vorderseite); `licht` mit Ort der Flamme oder Birne, `farbe`, `weite`, `staerke` (für ein geliehenes Licht,
  `KERN.lights.borrow`); `feuer`, `wasser` (mit `liter`), `nehmen`. `platz()` rechnet in Gartenkoordinaten um.

## Daten (`viz3/src/gg/gg_dinge_daten.js`, rein)

`{ id, name, text, kat, modell | bau, mass: [b, h, t], dreh, skal, lehnt, wand, hoch, decke, klein, leucht, flamme, passt, nutzen, preis }`
– Felder im Kopf der Datei beschrieben. `kat`: sitzen, tisch, schlafen, licht, ofen, regal, pflanze, deko, geraet, draussen. `passt`:
laube, sauna, schuppen, glas, draussen; `GGDATEN.GRUPPE` ordnet jeden Katalog-Typ und die Bauten von heute einer Gruppe zu. Preise sind
grobe Richtwerte 2026. `GGDATEN.pruefe()` nennt jeden Fehler der Daten (der Unit-Test verlangt eine leere Liste).

## Modelle

- **Neu, von Poly Haven (CC0):** 12 Modelle, zusammen 2,8 MB – Holzeimer, Holzbottich, runder Tisch, Holztisch, Tagesbett, Kissen,
  Petroleumlampe, Hängelampe, Emailletopf, Schaukelstuhl, Gartenstuhl aus Kunststoff, Klapphocker. Jede Datei mit Name, Autor, Adresse,
  Lizenz, Datum und Größe in `viz3/extra/garten-modelle/QUELLEN.md`.
- **Aus dem Bestand der Seite** (schon in `MODELMAN`, ebenfalls Poly Haven CC0): Holzstuhl, Sessel, Bank, Hocker, Fußbank, Beistelltisch,
  Gartengarnitur, Laterne, Schale, Korb, Bücher, Klappkiste, Werkzeugkiste, Topfpflanze, Sukkulente, Vase, Spaten, Leiter,
  Gummistiefel, Gartenschlauch, Regentonne – nichts doppelt geladen.
- **Werkzeug:** `python3 -I tools/garten/modelle_holen.py <Arbeitsordner> [id …]` – holt das 1k-glTF, prüft Größe und MD5, vereinfacht auf
  höchstens 8 000 Dreiecke, Bilder als WebP (512 px, Farbbild großer Möbel 1024 px), Geometrie mit meshopt gepackt, nur einfache
  Materialien (Brechungsindex, Glanz-Erweiterungen entfernt – sonst entstünden neue Shader-Programme); schreibt
  `dist/models/<id>.glb.json`, `manifest.json` (`mm`, `credits_add`), `QUELLEN.md`, `modelle.json`.
  `python3 -I tools/garten/modelle_vorschau.py <Arbeitsordner> bild.jpg` zeichnet die geholten Modelle ohne Browser (kleiner
  Software-Renderer: von vorn und schräg, Bodenraster 10 cm, Achsen, 1-m-Stab) – zum Aussuchen und Ausrichten.
- **Budget:** je Modell ≤ 700 KB (bisher 132–382 KB), ≤ 8 000 Dreiecke, zusammen ≤ 20 MB, höchstens 45 neue Modelle – der Unit-Test hält
  es fest.

## In den Build

`viz3/extra/garten-modelle/manifest.json` trägt `mm` (Einträge für `window.MODELMAN`) und `credits_add` – `build.py` mischt beides von
selbst ein und kopiert `dist/models/*.glb.json` nach `viz3/dist/models/`. **Keine gemeinsame Datei muss dafür geändert werden**
(geprüft: der Build meldet 59 statt 47 Modelle).

## Kosten (gemessen, SwiftShader, Stufe „mittel“)

- 33 Dinge: 162 133 Dreiecke zusammen (Mittel 4 913), 42 Meshes (1–3 je Ding = Zeichenaufrufe), 3–7 Bilder je Modell.
- **Kein neues Shader-Programm:** 186 Programme vor, 188 nach allen 33 Dingen – die zwei sind Podest und Figur des Tests. Die Modelle
  benutzen die Programme der vorhandenen Modelle (Farbe + Normale + Rauheit/Metall; durchscheinend; ausgeschnitten).
- Höchstens 16 Texturen je Programm (geprüft). Laden eines Modells: eine Datei, 130–380 KB.
- Drei Modelle des Bestands liegen über 8 000 Dreiecken (Gartengarnitur 9 200, Topfpflanze 9 136, Leiter 10 193) – sie gehören zur Seite.

## Testen

- `node --test viz3/test/unit/garten_modelle.test.mjs` (in `tools/check.sh`): Daten vollständig; jedes Modell hat seine Datei; Größe,
  Dreiecke, Bilder, Format und Lizenz-Nachweis jedes gelieferten Modells; die Maße der Daten stimmen mit dem Modell; Gruppen, Filter.
- `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9075 --serve garten_modelle` (80 s; `viz3/extra/garten-modelle/tests.txt`):
  nichts vor dem ersten `bau()`; jedes Ding lädt ohne Fehler, steht auf der Mitte seiner Standfläche in der Größe der Daten; Dreiecke,
  Bilder, Meshes je Ding; Kopien teilen Geometrie; Lampen an und aus; Sitzplatz in Gartenkoordinaten; danach nichts mehr in der Szene;
  Texturen je Shader. Bilder: `out/garten_modelle/kontaktbogen_<n>.jpg` (je 24 Dinge auf einem Podest mit 10-cm-Raster neben einer
  1,75-m-Figur, von vorn rechts) und `d_<id>.jpg` einzeln. `…garten_modelle:holzstuhl,bank` rechnet nur diese.

## Entscheidungen

- **Slot = Poly-Haven-Name** (`wooden_bucket_01`), Datei `<id>.glb.json` – eindeutig, zur Quelle zurückzuverfolgen, stößt mit keinem
  Slot des Bestands zusammen (Test).
- **Vorderseite:** Poly Havens Modelle schauen nach +Z; `dreh` (Standard 180°) dreht sie nach +y. Am Bild geprüft.
- **Größen:** die Modelle sind in echten Metern; wo eines zu groß war, steht `skal` in den Daten (Petroleumlampe 0,72 → 58 cm,
  Holzeimer 0,72 → Saunakübel, Holztisch 0,93 → 74 cm hoch).
- **Lehnendes** (Spaten, Leiter) lehnt fertig an der Wand (`lehnt` Grad), der Fuß vorn.
- **Lampen:** der leuchtende Teil bekommt ein eigenes Material, dunkel bis `licht(g, true)`; die Flamme der Petroleumlampe ist nur an
  sichtbar. Licht in den Raum bringt, wer das Ding setzt (geliehenes Licht – keine neuen Punktlichter von hier).
- **Kein Ofen von Poly Haven:** `barrel_stove` ist eine verrostete Feuertonne, kein Laubenofen – der kleine Holzofen wird gebaut (Schritt 3).
- Marken und Logos: Modelle mit Aufdruck (Zementsack, Gasflasche, Ölfass) wurden nicht genommen.

## Offen

- Schritt 2 und 3 (oben). Vorschaubilder je Ding für die Bibliothek (aus dem Kontaktbogen-Test) – folgt.
- KTX2: die Bilder der neuen Modelle kommen als WebP; sobald der Workflow `texturen-ktx2.yml` läuft, bekommen sie wie die anderen
  GPU-komprimierte Fassungen (nichts zu ändern).

## Für den Lead

- **Gemeinsame Dateien:** nur zwei Zeilen in `viz3/src/modules.txt` (Block `# feat/garten-modelle` gleich nach `gbau/gb_modus.js`,
  im Zweig enthalten). Kein CSS, kein Haken in fremden Dateien, kein Speicher-Schlüssel.
- **Neue `window`-Namen:** `GGDINGE`. (`GGDATEN` ist nur ein Export von `gg/gg_dinge_daten.js`.)
- **Quellen und Lizenzen:** die Zeile kommt über `credits_add` von selbst in die Seite. Wer sie lieber in `buildlib/credits.py` hat:
  `'Garten gestalten – Möbel und Kleinteile der Bibliothek: Poly Haven, CC0 (Liste: viz3/extra/garten-modelle/QUELLEN.md)'`
  (dann `credits_add` aus `viz3/extra/garten-modelle/manifest.json` nehmen – das Werkzeug schreibt es neu, siehe `listen()`).
- **Regale der Bibliothek** (Vorschlag für `gg_bibliothek.js` oder als Block in einem Modul des Rahmens; `raum` = Typ des Baus, in dem
  man steht, sonst `null`):

  ```js
  (window.GGQ = window.GGQ || []).push(GG => {
    GGDINGE.kat.forEach(([kat, name], i) =>
      GG.bibliothek.regal({
        id: 'ding-' + kat,
        name,
        order: 200 + i,
        art: 'moebel',
        eintraege: () => GGDINGE.nach(kat, raum()).map(d => ({ id: d.id, name: d.name, zeile: GGDINGE.zeile(d), text: d.text })),
      })
    );
  });
  ```
- **Setzen** (Stufe C): `GGDINGE.bau(id, g => { g.position.copy(V(x, y, z)); g.rotation.y = (-(az - 90) * Math.PI) / 180; scene.add(g); })`,
  entfernen mit `GGDINGE.weg(g)`; Kollision und Sitzplätze aus `d.mass` und `GGDINGE.platz(…)`.
