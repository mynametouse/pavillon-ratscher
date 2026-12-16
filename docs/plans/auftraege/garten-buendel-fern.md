# Brief: garten-buendel-fern – small things far away cost no draw call

Read `garten-buendel.md` first (and through it „Tonight's rules“ of `garten-nacht.md`), then the comments of `CULL` in
`viz3/src/core/assets.js` (V17g) and the head of `render/zmerge.js`. Worktree `/home/claude/wt-garten-buendel-fern`, branch
`feat/garten-buendel-fern`, port 9082.

**Where the calls go.** `CULL` (V17g) moves meshes under 4 m across to a layer no camera draws when they are far – **but only while
walking**: „plan and model views draw everything“. The garden mode lives in exactly those views: the Vogelblick starts 68–74 m away,
the plan 90 m above. There a cup, a hinge, a saw blade, a chair inside a closed house are less than two pixels and still cost a call:
in the 74 m Vogelblick (tier „mittel“) **66 calls are door parts** (`Group{door}`: `zmerge` never merges a door), **36 the band saw**
of the workshop (1 672 triangles, `garden/workshop.js`, under a `mergeRoot`), **20+ the furniture styles inside closed buildings**
(`stil:atelier`, `stil:bungalow`, `kombi`), 70+ small things of today shown by the garden mode (`heute:*`, `garden/heute_reg.js`), and
many nameless small meshes with their own material (`viz3/test/aufrufe.py` lists them).

**Goal.** In the garden mode's Vogelblick over the whole garden (74 m, „mittel“) **at least 150 calls fewer** without anything
visible missing at that distance; in the plan view likewise; walking exactly as before except where you merge (doors).

**Ideas to weigh (your design – say why):**
- `CULL` in the orbit and plan views too, by the size a mesh has *on screen* (radius / distance × the view's pixel scale, or the
  plan's metres per pixel): what is under ~1.5 px is not drawn. Never for planned things (`userData.gbau`, groups `gbau:*`), the
  thing chosen or hovered in the garden mode, its handles, outlines and labels, nor for anything the garden mode highlights. Mind that
  a mesh on the cull layer is not hit by the garden mode's ray either – clicking a 3 px thing of today from 74 m may stop working;
  decide (e.g. cull only below what can be clicked, or let the picking ray see the cull layer) and test it;
- doors: merge the parts of each door leaf per material inside the leaf's own turning group (it turns as one), and the frame's parts
  into the building's buckets – check the door's hover highlight and opening (`game/input.js` `toggleDoor`, `DOORS`);
- the band saw: why 36 calls under one `mergeRoot` (36 materials? parts kept apart on purpose for its animation?) – merge what does
  not move, or hide the fine parts from far;
- furniture inside closed buildings: hidden while the camera is outside the building and farther than ~20 m – through an open door or
  a window from 20 m you can see in, from 70 m above the roof you cannot.

**Owns:** new `render/fern*.js` (one line each in `modules.txt` after `render/zmerge.js`, under `# feat/garten-buendel-fern`).
**Shares (marked):** `core/assets.js` – `CULL` only (`update`, `scan`; keep `?nocull` and the walking rules); `render/zmerge.js` – the
door branch only; `garden/workshop.js` – the band saw's build only; `garden/heute_reg.js`. Not `env.js`, not the shadow pass
(`buendel-schatten`); a mesh you move to the cull layer drops out of the shadow pass by itself – fine, measure it.

**Tests.** `viz3/test/garten_buendel_fern.py`: Vogelblick 74 m and 30 m, plan 92 m, and walking (`?gg` scenario, then on foot through
the garden and into the workshop) with and without `?nobuendelfern` – calls, the same picture (mean pixel difference small,
explained), programs; a door opened and closed by click; a thing of today chosen by click in the Vogelblick at the distances you
promise; the saw at work if it moves. Neighbours in `tests.txt`: `gartenbau`, `garten_flott`, `garten_tempo`, `garten_echt:mittel`,
`garten_bestand`, `garten_bestand2`, `garten_heute`, `werkstatt_heute`, `leistung`, `fotoref`, `garten_innen_ein`, `garten_stile`.
