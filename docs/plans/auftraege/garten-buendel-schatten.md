# Brief: garten-buendel-schatten – a cheaper sun shadow map in the garden mode

Read `garten-buendel.md` first (and through it „Tonight's rules“ of `garten-nacht.md`), then `docs/features/garten-echt.md` (the box
that grows with the distance, V21k), `garden/env.js` `sunFollow` and the shadow-pass wrapper in `core/assets.js` (`VEG.shadowLOD`).
Worktree `/home/claude/wt-garten-buendel-schatten`, branch `feat/garten-buendel-schatten`, port 9083.

**Where the calls go.** The sun's shadow map is drawn again when the sun moves on, when something new stands, when its box changes
size (V21k: ±16 to ±64 m with the Vogelblick's distance; the plan ±16 to ±90 m) – and **while a thing is dragged, a few times a
second** (`viz3/test/garten_flott.py`): then its cost lands right in the frames Falko feels („Greifen und Abstecken hakt“). On
„mittel“ the shadow pass costs **287 calls in the 74 m Vogelblick, 323 with the 32-thing idea, 659 in the plan** (0.78 M triangles).
Inside: every small caster in the box, however few texels its shadow covers (`bwstrauch`: 24 instanced calls with **0 instances**
in the shadow pass – drawn anyway), the vegetation's instanced meshes, small things of today, every planned thing's parts.

**Goal.** Shadow pass in the plan view **659 → at most 400 calls**, in the 74 m Vogelblick **≤ 200**, the shadows on the picture the
same (what casts a shadow of less than about two texels of the current map may drop out – say how big that is in cm per box size);
a drag in the Vogelblick and in the plan measurably cheaper per shadow redraw (calls and ms in the browser).

**Ideas to weigh (your design – say why):**
- casters chosen by size against the map's texel (box width / map size, per tier): too small → no `castShadow` while the box is that
  large, back when it shrinks; evaluated when the box size changes, never per frame (`sunFollow` knows when);
- instanced meshes with nothing to draw (count 0) or whose shadow level of detail is empty skip the shadow pass instead of issuing a
  call (`VEG.shadowLOD`, `bewuchs/*` – from outside, as a filter in the wrapper, not inside the vegetation's modules);
- what the tier's far shadows already cover need not be in the sun's map twice (check how „mittel“ draws far shadows);
- during a drag: does every redraw need the whole map? weigh fewer redraws (with the dragged thing's shade from `GBECHT` meanwhile)
  against a stale shadow – Falko must still see where the shadow falls when he lets go.

**Owns:** new `render/schatten_wahl*.js` (one line each in `modules.txt` after `garden/env.js`'s block, under
`# feat/garten-buendel-schatten`). **Shares (marked):** `garden/env.js` – `sunFollow` only (where the box changes size; `jahr` and
`echt` have marked lines in the same file: leave them); `core/assets.js` – the shadow-pass wrapper around `VEG.shadowLOD` only. Not
`CULL` (`buendel-fern` owns it – you may read `CULL.list`). `castShadow` you switch off you put back exactly as it was.

**Tests.** `viz3/test/garten_buendel_schatten.py`: plan 92 m, Vogelblick 74 m and 30 m, walking in the garden – shadow calls and
triangles with and without `?nobuendelschatten`, the same picture (mean pixel difference small, explained: a few tiny shadows), noon
and evening (long shadows); a thing dragged with the mouse in the Vogelblick: shadow redraws counted and their calls; programs
unchanged. Neighbours in `tests.txt`: `gartenbau`, `garten_flott`, `garten_tempo`, `garten_echt:mittel`, `garten_echt:schnell`,
`garten_echt_blick:mittel`, `garten_sonne`, `leistung`, `fotoref`, `fotorealismus`, `bewuchs`.
