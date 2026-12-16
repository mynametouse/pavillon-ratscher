# Brief: garten-buendel-plan – the planned things in few draw calls

Read `garten-buendel.md` first (and through it „Tonight's rules“ of `garten-nacht.md`), then `docs/features/garten-echt.md`,
`garten-umbau.md`, `garten-oeffnung.md`. Worktree `/home/claude/wt-garten-buendel-plan`, branch `feat/garten-buendel-plan`, port 9081.

**Where the calls go.** `gbau/gb_3d.js` `add(it)` builds one group `gbau:<id>` per planned thing with **one mesh per material key**
(`geos(B, key)` – geometry shared by all things with the same `keyOf(it)`, counted with `release`), plus doors (`makeDoors`, hinged,
they move), plus `GBECHT.sitz` shade meshes (`userData.echt`). So a thing already costs only its number of materials – but that is
4–16, and every thing pays them again: the idea „wellness“ (32 things) costs **173 calls**, in the plan view more. A real plan of
Falko's has 30–80 things. Furniture inside a planned house (`gginnen:<id>`, `gg/gg_innen.js`) costs another 14 calls for one house,
drawn even from 74 m above its roof.

**Goal.** The planned things together cost about as many calls as they have *different* materials, not things × materials: for the
idea „wellness“ in the 74 m Vogelblick **173 → at most 60**, in the plan view likewise; the shadow pass of the planned things roughly
halved. The picture stays the same.

**Ideas to weigh (your design – say why):**
- batches across things: per material object, one merged mesh in site space (or one `InstancedMesh` per geometry key for identical
  things – the idea has several twins); the per-thing groups stay for everything that needs them (picking with the ray, handles,
  outlines, `GB3D.LIVE` users, tests that look into `L.group`) but are not drawn (visible off or a layer no camera draws – check that
  the garden mode's picking still hits them: `gbau/gb_modus.js`, `gg/gg_griff.js`, `viz3/test/garten_echt.py` `treffer`);
- what is being dragged, resized, chosen or hovered is drawn on its own (its own group visible, taken out of the batch) so a drag
  never re-merges per frame; the batch is rebuilt once when the drag ends or after a change (debounced, measured in ms);
- glass and wire keep their render order and no-shadow; `drape` things (`own`, terrain-following) and water (`teichEbene`) may stay
  as they are if batching them is not worth it – say so;
- the seasons change materials in place (reeds `w_halm`/`w_kolben` via `garden/dinge_jahr.js`, plants' cards via `GBKARTEN.woche`):
  batches must keep the material *object* (never clone), and a thing's key change (week of the year) must rebuild its batch entry;
- furniture inside a planned house: hidden when the camera is outside that house and farther than ~20 m (the same picture: you cannot
  see it through the roof; through a window at 20 m you can – check), or batched with the rest.

**Owns:** new `gbau/gb_buendel*.js` (one line each in `modules.txt` after `gbau/gb_3d.js`'s block, under `# feat/garten-buendel-plan`).
**Shares (marked):** `gbau/gb_3d.js` – only `add` (after the group is built), `drop`, `pose`/move of a thing, and a hook when a thing's
key changes; `gg/gg_innen.js`/`gbau/gb_innen.js` – only where a planned house's furniture is shown or hidden.

**Tests.** `viz3/test/garten_buendel_plan.py`: the idea „wellness“ (as `viz3/test/aufrufe.py` makes it) with and without
`?nobuendelplan` – calls, triangles, programs, geometries in memory, the same picture (mean pixel difference small, explained);
choose a thing by clicking it, drag it with the mouse (no re-merge per frame: count), resize it with a handle, change its paint,
delete it (its share of the batch gone), undo; a door of a planned shed opens; winter (`GGSONNE.jahreszeit('winter')`) recolours the
reeds of a planned pond. Neighbours in `tests.txt`: `gartenbau`, `garten_flott`, `garten_tempo`, `garten_echt:mittel`,
`garten_griff3`, `garten_griff`, `garten_umbau`, `garten_oeffnung`, `garten_wasser2`, `garten_innen_ein`, `garten_ideen_regal`.
