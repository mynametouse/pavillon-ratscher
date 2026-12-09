# Auftrag `sonne` – sun map, season and evening at one click (9.12.2026, stage E)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`; the frame as built and its contract: `docs/features/garten-gestalten.md`.
Branch `feat/garten-sonne`, worktree `/home/claude/wt-garten-sonne`, port 9080. Your files: `viz3/src/gplan/gp_sonnenkarte.js` (pure),
`viz3/src/gg/gg_sonne.js`, `viz3/shell/css/gg_sonne.css`, tests `viz3/test/garten_sonne*.py`, `viz3/test/unit/garten_sonne*.test.mjs`,
`viz3/extra/garten-sonne/tests.txt`, doc `docs/features/garten-sonne.md`. Shared files only with small marked changes (`// garten-sonne`).

## Goal

From the concept (Falko chose „alle Vorschläge“, 3.12.2026): „**Sonnenkarte:** Sonnenstunden je Stelle für Juni, März, Dezember, mit den
geplanten Bauten und den Bäumen in 10 und 20 Jahren“ and „Jahreszeit und Abendlicht mit einem Klick“. Useful for the real garden: where does
the vegetable bed get 6 h of sun in June, where is the terrace still sunny in the evening, what does the planned sauna shade?

## What to build

1. **Pure computation – `GPSONNE`** (`gp_sonnenkarte.js`, unit-tested in node): sun hours per cell (default 1 m, the plot plus 5 m) for a
   day of the year at Ratscher (50.47° N, 10.78° E – use the page's own sun position: `gplan/` has `GPSUN`, the game has the NOAA formulas;
   reuse, do not copy), from sunrise to sunset in steps of 10–15 min, as the share of steps a cell is in the sun. Shade from: the buildings
   of today (`GPLAN.site()` – it follows the construction phase), the pavilion when the phase shows it, the **planned things** (`GBAU`
   items → `GBBAU.build(...).foot` / heights; a hedge or fence by its height), today's trees (`site().trees` with height and crown) and the
   **planned plants at an age** (now, +10, +20 years – `GPLAN` has the growth: `M.sizeAt`). The terrain is almost flat – ignore it. Budget:
   the whole plot for one day in ≤ 300 ms on a laptop (use a coarse shadow test: each obstacle as a prism/cylinder, ray to the sun per
   cell; precompute per step). Also `GPSONNE.punkt(x, y, tag)` → hours and the times in the sun („10:20–17:40“), for a click.
2. **In the frame – `GGSONNE`** (`gg_sonne.js`): a tool `GG.werkzeug({ id: 'sonne', name: 'Sonnenkarte', … })`. On: the plan shows the
   map as a soft colour field (from grey-blue „< 2 h“ over yellow to warm orange „> 8 h“, with a legend „Sonnenstunden“), drawn under the
   plan's lines like `zonen`'s field (look at `gg_zonen.js`: a canvas under `#topsvg` via a `SITEPLAN.hooks` draw entry – reuse the way,
   not the file); in the Vogelblick as a draped mesh (again like `zonen`; at most 2 draw calls, no new shader program after the first use).
   A small panel at the tool (or in the hint line): month chips **März · Juni · September · Dezember** (default: the game's current
   month), years **heute · in 10 J. · in 20 J.**, „mit Geplantem / ohne“. A click in the plan with the map on: „Hier 6,5 h Sonne am 21.
   Juni (9:10–15:40)“. Recompute after a change of the plan (debounced, `gbau:geaendert`, `gplan:geaendert`, `phase`).
3. **Season and evening at one click** – a button in the bar (`GG.leiste.knopf`, order before the clock): a small menu **Frühling · Sommer
   · Herbst · Winter** (15 April, 21 June, 10 October, 15 January – the game's clock and calendar: look at how the clock window sets date and
   time, `#clockbtn` and its panel, and use the same functions) and **Morgen · Mittag · Abend** (8:00, 13:00, 19:30 – in winter the evening
   is dark: say so in the hint). Plants, leaves, light and shadows follow by themselves (they read the game's date). „Zurück zu heute“.
4. Tests: unit (a wall's shadow length at noon on 21 June and 21 December against the formula; a cell north of a 3 m wall in December has
   ~0 h; east of a tree loses the morning; budget), browser with real mouse (tool on/off, months, years, click → hours, recompute after
   moving a planned building, the season menu changes date and time and the plan's trees in 20 years shade more), pictures via
   `lib.page_shot` only (optional by design).

## Increments

1. `GPSONNE` with unit tests + the map in the plan with month chips + click. Report.
2. Years and planned plants, Vogelblick mesh, season/evening button. Final report.

## Notes

- Start from `src` (V20m live; the lead merges `griff`, `zonen`, `ideen`, `innen` tonight – merge `origin/src` when told).
- Performance: nothing runs while the tool is off; no new lights, no new shader program after the first use; phones: plan only.
- Deadline tonight: first increment green on Actions and reported by 03:50 Berlin; no CI pushes after 03:55 Berlin.
