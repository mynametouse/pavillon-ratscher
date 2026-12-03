# Auftrag `zonen` – the place finder: the ground shows where a thing fits (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-zonen`, worktree `/home/claude/wt-garten-zonen`, port 9072.

## Goal

While one sets or moves a thing, the ground is tinted: **green = fits here, yellow = hint, red = not allowed** – from the adviser's own rules
(3 m to the boundary and its exceptions, the brook's strip, buildings of today, paths, trees, other planned things). Target:
`docs/plans/garten_gestalten/1-plan.jpg` (the red band along the boundary). It works in the plan, in the Vogelblick and on foot.

## What to build

1. **`viz3/src/gbau/gb_zonen.js`** (`GBZONEN`, pure, with unit tests): `feld({ typ, o, az }, items, site, x, { st = 0.5 })` →
   `{ x0, y0, st, nx, ny, lv: Uint8Array, grund: Uint8Array, gruende: [text] }` – for every cell of the plot what the adviser would say
   about this thing standing there (`lv`: 0 outside, 1 fits, 2 hint, 3 not allowed; tips and praise do not count). Ask the real adviser
   (`GBREGELN.check` in `gbau/gb_regeln.js` – read it; a thing is `{ id, typ, x, y, az, B }` with `B = GBBAU.build(typ, GBKAT.opts(typ, o))`),
   do not copy its rules. It must be fast: under 150 ms for a hut over the whole plot in node (build `B` once, check only the candidate,
   coarse grid first and refine the borders, cache per type, options, 15° of turn and state). If `check` cannot be asked for one candidate
   cheaply, write down the small export you need under „Für den Lead“ and work with what is there meanwhile.
   `stufe(feld, x, y)` → `{ lv, text }` (the reason in the adviser's words, short: „unter 3 m zur Grenze“, „im Gewässerrandstreifen“, „auf
   dem Weg“, „Baum im Grundriss“ …).
2. **`viz3/src/gg/gg_zonen.js`** (`GGZONEN`): `zeige(spec | id | null)` (`spec` = `{ typ, o, az }`; an item id = where could *this* thing
   go, it is left out of the others), `stufe(typ, o, az, x, y)` for the preview of `griff`.
   - Plan: the field as one picture (canvas) under the outlines through a `SITEPLAN.hooks` entry (`draw(pr)` returns SVG; the top view
     looks straight down, so three projected corner points give the transform); soft edges; colours as in the target (green very light,
     red clearly visible, nothing over buildings of today).
   - Vogelblick and on foot: the same picture as a texture on one mesh draped over the terrain (heights from `KERN.ground`, as the areas
     in `gbau/gb_3d.js`), `polygonOffset`, transparent, no shadows, one material, built at first use, gone on hide and on „Beenden“.
   - It follows the mode by itself: something armed (`gbau:arm`, until that event exists read `GBAU.ui.arm`) → its field; a thing dragged
     (`gbau:zieht` / `GBAU.ui.drag`) → the field for it; nothing → hidden, unless the switch is on (then for the selected thing).
   - The switch „Platz-Finder“ through `GG.werkzeug` (default on; remember it – propose the `SAVE` key), a small legend („hier passt es“,
     „Hinweis“, „nicht erlaubt“), the reason at the pointer in the plan.
3. Tests: unit – a sauna on the fixture site of `viz3/test/unit/gbau.test.mjs`: nearer than 3 m to the boundary is 3, the middle is 1, the
   brook strip 2 or 3, a tool shed may stand where the adviser allows it, time below 150 ms; `viz3/test/garten_zonen.py` – arm a sauna in
   the plan: the picture shows red 1 m inside the west boundary and green in the middle (pixels), the mesh exists in the Vogelblick, hide →
   gone, „Beenden“ → gone, no new shader after the first use; pictures of plan, Vogelblick, on foot – look at them.

## Increments

1. `GBZONEN.feld` with tests and the plan picture. 2. The draped mesh. 3. Following the mode, switch, legend, reasons. Report after 1.
