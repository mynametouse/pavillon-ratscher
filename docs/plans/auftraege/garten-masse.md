# Auftrag `masse` – measures, snapping, handles, the measuring tape (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-masse`, worktree `/home/claude/wt-garten-masse`, port 9073.

## Goal

Planning to the decimetre without typing: a chosen thing shows its distances, it snaps where one wants it, handles change its size, and a
tape measures anything. Target: `docs/plans/garten_gestalten/1-plan.jpg` (the white labels „9,1 m zur Grenze“, „2,0 m zur Garage“, the
handles on the yellow outline).

## What to build

1. **`viz3/src/gbau/gb_masse.js`** (`GBMASSE`, pure, unit tests):
   - `abstaende(item, items, site)` → `{ grenze: { d, a, b }, bau: { d, a, b, name }, teil: { d, a, b, name } }` – the nearest distances
     of the thing's footprint (with its veranda) to the boundary, to the nearest building of today and to the nearest other planned thing,
     with both end points (`GBREGELN.polyDist` only gives the number).
   - `raste(item, x, y, items, site, { tol = 0.3 })` → `{ x, y, linien: [{ a, b, art }] }` – snapping while moving: the 3-m line (the nearest
     wall exactly 3.00 m from the boundary), edges and centres in line with buildings of today and other things, a round distance (1 m,
     2 m …) to a neighbour; `rasteWinkel(item, az, …)` – parallel to the nearest boundary side or building (within 5°), else 15° steps.
2. **`viz3/src/gg/gg_masse.js`** (`GGMASSE`), a `SITEPLAN.hooks` entry of its own (put it before `GBAU`'s; take the pointer only on a handle):
   - For the chosen thing in the plan: dashed lines with labels to the boundary and to the nearest building (the size labels along two sides
     exist in `gb_modus.js` – leave them). While snapped: the guide lines.
   - **Handles**: eight (corners, edge centres). Dragging an edge changes `w` or `d` in 10-cm steps within the type's limits
     (`GBKAT.opts`), the opposite edge stays where it is; a corner changes both. Rebuilding costs (every `GBAU.setOpt` builds anew): show
     the new outline at once, rebuild at most every 120 ms and once at the end; one undo step per drag (say what you need from `GBAU`).
   - **Messen** (key M, switch through `GG.werkzeug`): plan and Vogelblick – click point after point, each leg with its length, the sum
     at the end, Esc ends; on foot – like a tape: E or click fixes the start at the crosshair's ground point, the tape follows the
     crosshair, metres stand at its end, a second click keeps it until the next. For the Vogelblick and on foot cast a ray onto the
     terrain (`KERN.ground` along the ray). Lines on the ground as thin draped strips or screen labels – no new shader.
   - `raste(item, x, y)` and `abstaende(item)` with the mode's own state filled in – for the lead's plan drag, for `griff` and for the
     properties („9,1 m zur Grenze · 2,0 m zur Garage“).
3. Tests: unit for the pure part (known rectangles, the 3-m line, alignment, angles); `viz3/test/garten_masse.py` with the real mouse –
   labels of a chosen thing equal `GBREGELN.polyDist`, an edge handle dragged 1 m makes `w` 1 m more and leaves the other edge, measuring
   two points gives their distance; pictures – look at them against the target.

## Increments

1. `GBMASSE` with tests, distance labels in the plan. 2. Handles. 3. Snapping (with the lead's hook) and Messen. Report after 1.
