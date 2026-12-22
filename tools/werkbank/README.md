# Werkbank „Echt bauen“ – ein Bild in Sekunden statt 80 s App-Laden

Eine kleine Seite nur mit three.js, den reinen Modulen und den Figuren. Für Module, die ihre Umgebung hereingereicht bekommen
(`gg/gg_hand.js`, `gg/gg_schau_kern.js`, `gbau/*` rein).

| Datei | Zweck |
|---|---|
| `buehne.js` | die gemeinsame Bühne `WB`: Renderer, Sonne mit Schatten, Boden mit 1-m-Raster, Lader, `kasten`, `blick`, `tafel` |
| `hand.js` | Seite des Themas „hand“: Haltungen und Griffe als Kontaktbogen (`window.HAND`) |
| `<deins>.js` | eigene Seite: `import { WB } from './buehne.js'`, am Ende `window.FERTIG = true` |
| `bild.py` | bündelt `<seite>.js` (esbuild), startet Server und Chrome (SwiftShader), macht Bilder |

## Bilder machen

```bash
bash tools/browser_lock.sh python3 tools/werkbank/bild.py hand alle="HAND.alle()" --port 8961
# <name>=<JavaScript> beliebig oft → /tmp/werkbank/hand/<name>.png; der Rückgabewert (auch ein Promise) steht als JSON in der Ausgabe
# --js  nur ausführen, kein Bild      --gross 1600x1000      --nach DIR      --port  je Agent ein eigener
```

**Ohne Browser, ohne Schloss** (2–4 s, für Haltungen, Teile, Bauzustände völlig ausreichend – Texturen, Sonne, Schatten, keine Spiegelungen):

```bash
node tools/werkbank/skizze_bild.mjs hand schrauben="HAND.griff('schrauben')"      # dieselbe Seite, dieselben Aufrufe, Bild in /tmp/werkbank/hand/
WB_GROSS=1800x1200 node tools/werkbank/skizze_bild.mjs <seite> name="…" [--nach DIR] [--js]
```

`skizze.mjs` ist dieselbe `WB` wie `buehne.js`, nur mit einem kleinen Zeichner in Node. Voraussetzung: Die Seite nutzt `WB.tafel`/`WB.bild` statt
eigener WebGL-Aufrufe und greift nicht auf `document` zu (`WB.node` ist hier `true`). Zum Schluss einmal mit Chrome gegenprüfen.

Figuren, Clips und Modelle kommen aus einer fertigen Seite: `$WB_SEITE`, sonst `/home/claude/probe/live/seite`, sonst `viz3/dist`.
`viz3/node_modules` muss da sein (Symlink aus dem Haupt-Worktree genügt).

## Die Bühne `WB`

Überall Standort-Koordinaten wie in der App: x Ost, y Nord, z hoch, Meter (three.js: `WB.V(x, y, z)` = `(x, z, -y)`).

```js
WB.lade('figur', 'player_m')          // → { scene }     WB.lade('clips', 'pclips_m') → JSON     WB.lade('modell', 'rusted_spade_01') → Object3D
WB.mat({ color: 0xc9a46c })           // geteiltes Material (App: core/assets.js plain)
WB.kasten([x0, x1, y0, y1, z0, z1])   // ein Balken/Brett zum Prüfen (Quader wie in gb_bau.js)
WB.blick([vx, vy, vz], [zx, zy, zz], fov); WB.bild();
WB.tafel([{ vor: () => …, von: […], nach: […], fov: 30, text: 't 0,4 s' }, …], 4)   // Kontaktbogen: viele Blicke in einem Bild
WB.sonne(x, y, r)                     // Licht und Schattenfeld dorthin, halbe Kante r
```

## Figuren in der eigenen Seite

```js
import { GGHAND } from '../../viz3/src/gg/gg_hand.js';
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, schatten: true });
const F = GGHAND.figur('falko');      // lädt; F.da() → true, wenn sie steht
F.stelle(0, 0, 0, 180); F.griff('schrauben', { an: [0, -0.65, 1.1], n: [0, 1] }, t); F.takt(dt);
```

Alle Aufrufe stehen im Kopf von `viz3/src/gg/gg_hand.js`.
