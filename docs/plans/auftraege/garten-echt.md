# Brief: garten-echt – real looks in the garden mode, on Falko's laptop

Read `garten-nacht.md` first, then `docs/features/garten-realismus.md`, `garten-pflanzen.md`, `garten-stile.md`. Worktree
`/home/claude/wt-garten-echt`, branch `feat/garten-echt`, port 9088.

**Why.** Falko, 15.12., after trying V20u–V21f on his laptop (Dell Latitude 7290, onboard graphics): **„Sieht nicht echt genug aus“.**
On 10.12. he named all four areas (plants and trees, buildings and material, ground and water, light and shadow). Since then: leaf
seasons, the pond, grain on gravel/mulch/soil, fences, water. The lead looked at pictures on tier „hoch“ – **Falko sees „mittel“ or
„schnell“.** Nobody has looked at the garden mode there.

**1. Look (40 min) – tiers „mittel“ and „schnell“ next to „hoch“.** Set up a garden as he would (a template „Saunaplatz“ or
„Feierabendplatz“, a garden house, a fence with a gate, a pond, a hedge, a few planned plants; things of today around). Pictures from
the three views (Plan, Vogelblick, Zu Fuß at eye height near a planned house), noon and evening, June. Per tier: what is lost
(shadows? their size and softness? textures at half size? anisotropy? the pixel ratio in a still picture? grass density and reach?
far shadows? tone mapping?) – read the tier table in the code. Then judge like a photographer: what says „model“ first? Typical
suspects – verify each on the pictures: planned things do not sit on the ground (no contact shadow, a hard line where wall meets
lawn, grass growing through floors); every board the same clean colour, no end grain, no joints; roofs without relief; glass
without reflection; the lawn seen from above a flat green; planned plants and trees against the stock; edges razor sharp; colours
too saturated or too even; the plan view's shadows.

**2. Fix the top three to five – by effect per cost on *his* tier.** Ideas to weigh, not a list to tick off:
- a still picture in the plan and the Vogelblick is rendered on demand (`markDirty`): when nothing moves, one frame at full pixel
  ratio and the best shadow the tier's shadow map allows costs nothing in fluency;
- a soft contact shadow / ground darkening under planned things where the tier's shadows are too coarse to seat them (one merged
  mesh per thing, an existing program);
- per-board variation of planned timber (colour jitter by vertex colours or UV offsets per board in `gb_3d` – no new texture), end
  grain darker, slight weathering as the default „Alter“ for things older than the plan's year;
- roof coverings and gravel that keep their relief at „mittel“ (texture size, anisotropy);
- the lawn under and around planned things (mown stripes, worn patches at doors and paths) if it can be done from the garden mode.
Everything must hold the rules: no new shader program, no new lights, nothing per frame, measured cost (draw calls, triangles,
texture memory) on „mittel“ before and after in your doc.

**3. Before/after pictures** of the same views in `docs/features/garten-echt.md` (as paths in `out/`; copy six small JPEGs, ≤ 150 kB
each, to `docs/features/garten-echt/` for Falko).

**Yours:** new `gbau/gb_echt*.js`, `gg/gg_echt.js`, `gbau/gb_stile.js`, `gb_karten.js`. Shared, marked `// garten-echt`: `gbau/gb_3d.js`
– the materials (`MATS`, `mat`, texture helpers) and the code that builds a thing's meshes; not `teichEbene`, not `drape` (agent
`wasser2` works in `teichEbene`). The game's renderer, lights, shadows, tiers (`core/`, `game/`, `time/`) are shared: use what they
offer from the garden mode, propose the rest as a diff for the lead. Seasons of village trees and lawn are agent `jahr`'s.

**Tests.** `viz3/test/garten_echt.py` (what you add is there on „mittel“ and „schnell“; programs counted; a still frame is sharper
than a moving one; cost bounds). Neighbours: `gartenbau`, `garten_korn`, `garten_teich`, `garten_stile`, `garten_flott`, `garten_tempo`,
`garten_bilder`.
