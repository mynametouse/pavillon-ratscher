# Auftrag `ansicht` – Plan · Vogelblick · Zu Fuß as one picture at three heights (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-ansicht`, worktree `/home/claude/wt-garten-ansicht`, port 9076.

## Goal

Falko: „diese ganze Menüführung zwischen Draufsicht und Begehen, das muss einfach praktisch und gut sein.“ Today the three views are hard
cuts without relation (`GBAU.view` in `gbau/gb_modus.js`; `go()` in `game/player.js` sets `P.mode`). Wanted: a short flight instead of a
cut, the point one looked at stays, „hier stehen“, a small plan on foot, and a Vogelblick that shows the thing instead of a tree crown.

## What to build – `viz3/src/gg/gg_ansicht.js` (`GGANSICHT`)

1. **`geh(v, { x, y, fokus, sofort })`**, `v` = `'plan' | 'vogel' | 'fuss'` – from the camera of now to the camera of the target view in
   about 0.6 s, eased: position, direction and field of view interpolated (top view: straight down, `game/camera.js`; orbit; on foot with
   the third-person camera). A temporary override at the top of `applyCam` (marked `// garten-ansicht`), then `P.mode` is set and the
   normal camera takes over; input waits during the flight; `sofort` or „reduce motion“ → a cut. Tab goes plan → Vogelblick → on foot,
   Shift+Tab back.
   - What stays in view: plan → Vogelblick: around the plan's centre or the chosen thing; → on foot: six to nine metres before the focus,
     looking at it (a chosen building: before its door, as `GBAU.view('walk')` does); on foot → plan or Vogelblick: over the walker.
   - **„Hier stehen“**: a double click on the ground in the plan (`SITEPLAN.ground(e)`) or in the Vogelblick (ray to the terrain) puts
     the walker there, looking the way the camera looked; never inside a building or the water (nearest free spot – `COL`, `WALK` in
     `core/geo.js`).
   - The lead routes `GBAU.view` through you: give him the lines under „Für den Lead“; until then test through your API.
2. **The small plan on foot** (`mini()`): upright SVG, about 150 × 260 px, top left, as in `docs/plans/garten_gestalten/2-zu-fuss.jpg` –
   boundary, buildings of today, planned things, the walker with the cone of view; a click goes there; drawn at most four times a second
   and only when something moved.
3. **Vogelblick**: at first the whole garden; for a chosen thing the direction with the freest view – candidates (front ± 28°, ± 70°,
   back; up to 35° high) against the trees of today (`GPLAN.site().trees`) and the buildings as simple shapes; a pure function with unit
   tests. Controls: left drag on free ground turns, the wheel zooms towards the pointer, right drag moves the target; never under the
   ground. A double click on a thing goes close to it.
4. **Vorher | Nachher** (`vorher(on)`, key V): everything planned disappears and comes back exactly (`GB3D` groups – one marked export
   `sichtbar(v)` in `gbau/gb_3d.js`; planned plants through `GPLAN.setShow`); the construction phase stays as it is.
5. Tests: unit – the choice of direction, the flight (monotone, ends exactly at the target), the standing spot; `viz3/test/garten_ansicht.py`
   – plan → Vogelblick → on foot → plan with pictures in mid-flight (`GAME.step`), end states as after the direct jump, „hier stehen“,
   the small plan and its click, Vorher | Nachher (count of visible groups before and after), reduce motion cuts. Look at the pictures.

## Increments

1. `geh` with the flight and Tab. 2. „Hier stehen“ and the small plan. 3. Vogelblick and Vorher | Nachher. Report after 1.
