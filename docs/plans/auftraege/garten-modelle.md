# Auftrag `modelle` – real furniture and small things, free models (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-modelle`, worktree `/home/claude/wt-garten-modelle`, port 9075.

## Goal

The planned buildings are furnished with boxes and cylinders, plants are balls (see `docs/plans/plan_garten_gestalten.md`, „Befund“; today's
bungalow and atelier show the level wanted – `garden/garten_kit.js`, `garden/atelier.js`). You bring the things that make them real: a
library of props, each a free model or a carefully built one, with what one can do with it. Stage C (furniture as parts, using) and stage D
(looks) build on it. Falko allowed loading free 3D models (3.12. 11:55).

## What to build

1. **Find and fetch** – CC0 only. First Poly Haven with the tools that brought the 30 models of `viz3/dist/models/*.glb.json`
   (`tools/assets/phmodel.py`, `fetch.py`; `core/assets.js` `MODELS`, `loadModel`; `pavilion/plan.js` `GLB_ITEMS`). Try the list once
   (`https://api.polyhaven.com/assets?t=models`); **if the proxy refuses, do not work around it – report at once what is blocked** and go on
   with part 3. Other sources only when clearly CC0 and photoreal (stylised sets do not fit).
2. **Wanted** (take what exists, build the rest): sitting – wooden garden chair, armchair, bench, stool, deck chair; tables – garden table,
   side table, potting table; light – lantern, oil lamp, hanging lamp, string of lights; stove and kitchen – small wood stove, kettle,
   enamel pot, mugs, crockery; sauna – wooden bucket with ladle, sand timer, thermometer, towel; shed – spade, rake, hoe, watering can,
   wheelbarrow, bucket, tool box, ladder, shelf; plants – tub plants (citrus, olive, fig, laurel), tomato plant, herb pots, geraniums;
   decoration – rug, cushions, picture frames, books, basket, vase, curtain; outside – parasol, hammock, fire bowl, grill, rain barrel.
   Budget: at most 45 new models, each ≤ 700 KB as delivered (textures ≤ 1024, mostly 512), ≤ 8 000 triangles, ≤ 20 MB in all, loaded
   only when used.
3. **Built props** where no model exists – at the level of `garten_kit.js`, not boxes: slatted sauna benches with head rest, a sauna stove
   with real stones (low-poly rocks, not white blobs) and guard rail, bucket and ladle, sand timer, thermometer, shelves with things.
4. **Into the build:** find out how `MODELMAN` is made (`viz3/build.py`, `buildlib/`, `manifests.json` are the lead's) and whether an extra
   (`viz3/extra/garten-modelle/dist/models/…` with a manifest of its own) can add models without touching shared files; else give the
   lead the diff. Credits: `viz3/extra/garten-modelle/QUELLEN.md` (name, author, URL, licence, date) and the lines for
   `buildlib/credits.py` under „Für den Lead“.
5. **`viz3/src/gg/gg_dinge_daten.js`** (pure data) and **`gg_dinge.js`** (`GGDINGE`): per prop `{ id, name, kat: 'sitzen' | 'tisch' |
   'schlafen' | 'licht' | 'ofen' | 'regal' | 'pflanze' | 'deko' | 'geraet' | 'draussen', modell | bau, mass: [w, h, d], wand, passt:
   ['laube', 'sauna', 'schuppen', 'glas', 'draussen' …], nutzen: [{ art: 'sitzen' | 'liegen' | 'licht' | 'feuer' | 'wasser' | 'nehmen',
   at, eye, yaw }], preis }`; `GGDINGE.liste`, `nach(kat, bautyp)`, `bau(id, cb)` → a `THREE.Group` in metres, origin at the base centre,
   front to +y (as `PROC` in `pavilion/plan.js`), materials reused.
6. Tests and pictures: unit – the data is complete and every model has its file; `viz3/test/garten_modelle.py` – `GGDINGE.bau` for every
   id without an error, triangles and textures printed; a contact sheet with the 1.75 m figure for scale – **look at it**: right size,
   right way up, fits the model's look.

## Increments

1. What is reachable, the data format, ten props (sauna and arbour first). 2. The rest. 3. Built props. Report after 1 – above all whether
   Poly Haven is reachable.
