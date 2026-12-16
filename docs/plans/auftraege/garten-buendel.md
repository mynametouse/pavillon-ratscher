# Garten gestalten – Block 3b „Zeichenaufrufe bündeln“ (16.12.2026 morning): shared part of the briefs

For the helper agents `buendel-plan`, `buendel-fern`, `buendel-schatten` of the Straßen-Chat (lead: session_01WqScFDtq8GSy4n7wU7foJx).
Code comments English, the UI German. Read this first, then your own brief `docs/plans/auftraege/garten-buendel-<thema>.md`, then
**`garten-nacht.md` – its section „Tonight's rules“ holds for you word for word, with the times below**, then `CLAUDE.md`,
`docs/WORKFLOW.md` (sections 2, 3, 5, 6). What is live: `docs/CHANGELOG.md` (top rows V21g–V21k).

## Why

- Falko, 15.12. 23:10, after trying „Garten gestalten“ on his laptop: **„Greifen und Abstecken hakt“**, **„Sieht nicht echt genug
  aus“**; one of his four blocks: **„Flüssiger und echter“**. 16.12. 04:40, after the lead's list of what comes next (block 3b:
  „Zeichenaufrufe bündeln“, 3–4 h, 3–4 agents): **„Ok dann los“**.
- His laptop: Dell Latitude 7290, onboard graphics, tier „mittel“ or „schnell“. In WebGL every draw call costs CPU time before the
  graphics chip does anything; on that laptop several hundred calls are a large part of a frame. Fewer calls = smoother turning,
  zooming and dragging. **Nothing he sees may get worse** at the distance he sees it from.

## What a frame costs now (lead, 16.12. 06:45, candidate V21k bb27f36f1, tier „mittel“, `viz3/test/aufrufe.py`)

| View | Picture: calls / triangles / materials | Shadow pass: calls / triangles |
|---|---|---|
| garden of today, Vogelblick over the whole garden (74 m) | 914 / 1.28 M / 404 | 287 / 0.32 M |
| the same with an idea of 32 planned things and 4 plants („wellness“) | 1087 / 1.43 M / 440 | 323 / 0.36 M |
| that idea in the plan (height 92 m) | 1166 / 1.38 M / 493 | **659** / 0.78 M |

The 74 m Vogelblick, picture, by owner (non-instanced, nameless owners within 35 m of the garden's middle): **505 calls with 241
materials (183 different settings)** – 168 calls are meshes of movable buildings (`userData.bldRoot`, merged by `render/zmerge.js`
per building and material), 136 the merged buckets of `zmerge` itself, **66 the parts of doors** (`Group{door}`, never merged), **36
the band saw** in the workshop (1 672 triangles: tiny parts), the furniture styles inside closed buildings (`stil:*`, `kombi`) 20+,
small things of today in the garden mode (`heute:*`, `garden/heute_reg.js`) 70+. Instanced: the vegetation's shrubs (`bwstrauch`) 49,
other instanced meshes 130. The planned things (`gbau:<id>` groups of `gbau/gb_3d.js`): **4–16 calls each, 173 for the 32 things**.

Measure yourself – before you change anything and after each step:
`bash tools/browser_lock.sh python3 viz3/test/aufrufe.py <your port> mittel` (also `schnell`; a third argument adds to the query,
e.g. `?nobuendelplan`). It prints the top owners per view and one line `AUFRUFE {json}`. Copy it into a helper of your own if you need
other views.

## Times today (instead of those in garten-nacht.md)

Read the clock: `TZ=Europe/Berlin date +%H:%M`. **First complete increment green on Actions by 08:30**, reported in your feature doc
(section „Stand“). **Stop building at 09:15, be done at 09:30** with everything pushed and green. What is not finished is switched
off or left out, and listed as open. A switch `?nobuendel<thema>` that turns your whole change off is required (the lead compares
with it and keeps it as an emergency brake).

## Rules for all three (on top of „Tonight's rules“)

- **Same picture.** For each of your views: a picture before (`?nobuendel<thema>`) and after, on „mittel“, compared by eye *and* by
  numbers (mean absolute pixel difference of the two JPGs; what differs must be explainable – say where). Look at them.
- **Nothing that works may break:** choosing a thing by clicking it, the hover highlight, handles and outlines of the garden mode,
  doors opening and closing, phases and variants (`VARIANT`, `userData.var`, `userData.ph`), interiors switching, the seasons
  (`garden/laub_jahr*.js`, `garden/*_jahr*.js`: they recolour shared materials and instance colours), the paint and roof of a rebuild
  (`gbau/gb_umbau.js`: it swaps materials of buildings of today), `GBECHT` shade meshes (`userData.echt`), the culling of small far
  things while walking (`CULL` in `core/assets.js`), walking through the garden at eye height.
- **No new shader program** (tests count `GAME.R.info.programs.length`); merged meshes keep the material object they had (never a
  clone: the seasons and the rebuild change the shared object). Measure memory too (`GAME.R.info.memory.geometries`) – merging must
  not double the geometry kept.
- **Cost of merging itself**: a merge runs once when something is built or changed, never per frame; say how many milliseconds it
  takes for the 32-thing idea (and on dragging: does a drag re-merge? it must not stutter).
- Your browser test `viz3/test/garten_buendel_<thema>.py` measures calls with and without your switch and asserts the gain, the
  same picture and the unchanged behaviour you touch. Neighbours in your `tests.txt`: at least `gartenbau`, `garten_flott`,
  `garten_tempo`, `garten_echt:mittel` and those named in your brief.

## Who has what

| Agent | Port | Worktree, branch | Owns (edit freely) | Shares (only marked `// garten-buendel-<thema>`, only as named) |
|---|---|---|---|---|
| `buendel-plan` planned things | 9081 | `/home/claude/wt-garten-buendel-plan`, `feat/garten-buendel-plan` | new `gbau/gb_buendel*.js` | `gbau/gb_3d.js`: where a thing's group is finished building and where it is taken down; `gg/gg_innen.js`/`gbau/gb_innen.js`: where furniture of a planned house is built |
| `buendel-fern` far small things | 9082 | `/home/claude/wt-garten-buendel-fern`, `feat/garten-buendel-fern` | new `render/fern*.js` | `core/assets.js`: `CULL` only; `render/zmerge.js`: the door branch only; `garden/workshop.js`: the band saw's build only; `garden/heute_reg.js` |
| `buendel-schatten` shadow pass | 9083 | `/home/claude/wt-garten-buendel-schatten`, `feat/garten-buendel-schatten` | new `render/schatten_wahl*.js` | `garden/env.js`: `sunFollow` only (where the box changes size); `core/assets.js`: the shadow-pass wrapper around `VEG.shadowLOD` only |
| Lead | – | `integ/garten` | everything else, `modules.txt`, docs | |

`CULL` belongs to `buendel-fern`; `buendel-schatten` never edits it (it may read `CULL.list`). Both may set `castShadow` on meshes:
`buendel-schatten` keeps the value a mesh had before it touched it and puts it back; `CULL` sets `castShadow = false` for pieces under
8 cm once – that stays.
