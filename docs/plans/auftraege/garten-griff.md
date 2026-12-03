# Auftrag `griff` – touching things in the Vogelblick and on foot, the preview, the quick bar (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-griff`, worktree `/home/claude/wt-garten-griff`, port 9077.

## Goal

Today one can only set and move things in the plan; in „3D“ nothing can be touched, on foot there is only „Hier setzen“ without a preview
(`GBAU.placeHere`). Wanted: the same handling everywhere – click chooses, drag moves, a handle turns – and on foot a building game's
handling: the chosen thing stands as a translucent preview where one looks, the wheel turns it, a click sets it. Target:
`docs/plans/garten_gestalten/2-zu-fuss.jpg`. Falko: setting things and plants „sowohl beim Begehen als auch bei der Draufsicht“.

## What to build

1. **`viz3/src/gg/gg_geist.js`** (`GGGEIST`) – `zeige(art, id, { x, y, az, lv, o })`, `weg()`: a translucent copy of any catalogue thing
   (the geometry `GB3D`/`GBBAU` build, one shared transparent material per state: fits, hint, not allowed), of a template (all its
   parts), of a plant (its tree at age 10 – `gplan/gplan_3d.js` – and the ring of the grown crown on the ground). No shadow, no collision,
   cheap to move. The state from `GGZONEN.stufe` when it is there, else from the adviser for this candidate at most ten times a second.
2. **`viz3/src/gg/gg_griff.js`** (`GGGRIFF`) – Vogelblick (`P.mode === 'orbit'` in the mode): a click on a thing chooses it (ray against
   the things' groups; plants by trunk and crown), dragging moves it over the ground (ray onto the terrain; live through `GB3D.move`,
   one undo step at the end – say what you need from `GBAU`/`GPLAN`), a ring on the ground turns it (15° steps, free with Shift), hover
   shows what would be taken (no new shader). A drag that starts on free ground still turns the camera. Something armed in the library
   follows the pointer as the preview; a click sets it (`GBAU.add`, `GBAU.addGroup`, `GPLAN.add`), R or the wheel turns it before.
3. **On foot**: with something armed the preview stands where the crosshair meets the ground (2–14 m), its front to the walker; the
   wheel turns it (15°, with Shift 5°), a click sets it, Q or the right button ends; it stays armed to set several. A label over it:
   name · size · price and the state („passt hier · 9,1 m zur Grenze“ – distances from `GGMASSE.abstaende` when there). **E on a thing
   that stands** takes it up as the preview (E or click sets it down, Q puts it back). **Alt** held frees the mouse for the library and
   the properties, released it turns the view again.
   The game locks the pointer when walking and a click acts (`game/hud.js`, `game/input.js`): your click must set the thing and nothing
   else – see how the pavilion's planner (`PLAN.on`) is spared there and do the same with the smallest marked hook.
   Areas, hedges, fences and paths are **staked out**: a click for the start, a click for the end, the thing spans between; hedges and
   fences piece after piece with a corner at every click.
4. **`viz3/src/gg/gg_schnell.js`** – the quick bar: eight places at the bottom on foot and in the Vogelblick, last used first, pictures
   from `GBBILD.url`, keys 1–8 arm (before the game's own hotbar, which the lead hides in the mode), remembered (propose the `SAVE` key).
5. Tests with the real mouse (`viz3/test/garten_griff.py`): Vogelblick – click chooses, drag moves by the right metres, the ring turns;
   on foot – arm, the preview is in the picture (difference to the picture without), the wheel turns, a click sets it at the crosshair's
   ground point, Q ends, E takes up and sets down, Alt frees; no new shader after the first preview; pictures against the target.

## Increments

1. The preview and setting on foot. 2. Choosing and moving in the Vogelblick. 3. Quick bar, taking up, staking out. Report after 1.
