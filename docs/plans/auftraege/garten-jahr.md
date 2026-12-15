# Brief: garten-jahr – the seasons beyond the garden's trees

Read `garten-nacht.md` first, then `docs/features/garten-realismus.md` (V21a, V21c). Worktree `/home/claude/wt-garten-jahr`, branch
`feat/garten-jahr`, port 9086.

**Why.** Falko, 15.12.: „Sieht nicht echt genug aus“. Since V21a the garden's trees and hedge shrubs follow the season
(`garden/laub_jahr.js`: bare from mid November, leafing in April/May, green in summer, yellow in October). Around them the picture
breaks: **the village's trees have no season** (in winter the garden is bare and the row of trees behind it green; in October nothing
turns), and **lawn and meadow stay summer green in winter**. In the garden mode „Jahreszeit“ (`GGSONNE.jahreszeit`) shows it with
one click – and so does the game's calendar.

1. **Village trees (`RATSCHER.mid` 3D trees, `RATSCHER.trees` far cards, the tree billboards further out).** The kit is shared: act
   from outside on the village's own meshes, as `dorfEspen()` does (instance colours for the near leaf meshes; the far cards have one
   picture per kind – `aKind` – with trunk and crown in one picture, so a tint also tints the trunk). Find the honest way per season:
   autumn (a warm tint is close to right), winter (broadleaf trees bare: thin, grey-brown crowns – e.g. bare pictures for the far
   cards drawn once from the kit's own bare trees into the cards' atlas or a second small atlas *if that needs no new program*,
   else the best that instance colour and alpha can do), spring (light green). Conifers stay. Larches as the forest does it.
2. **Lawn and meadow by season** (the garden's lawn and the meadows around: `garden/grass.js`, the vegetation rings and the ground
   colour belong to other owners): from outside if they offer a colour or season value (look for what the snow/frost and mowing
   code already uses), else a ready diff for the lead. Winter: dull olive-brown, short; early spring: patchy; summer as now.
3. **Check the whole picture** per season from three garden views on tier „mittel“ (pictures in your doc): does anything else still
   say „June“ in January (flowers in beds, the reeds at the pond, hedge, planted trees of the planner)? Fix what is in your files,
   list the rest.

**Cost:** nothing per frame (work only when the day changes), no new program, no new texture above 1 MB; `?nolaubjahr` still switches
everything off.

**Yours:** `garden/laub_jahr.js`, `laub_jahr_rein.js`, new `garden/*_jahr*.js`. Everything in `world/`, `veg/`, `garden/grass.js`: from
outside or as a diff for the lead (say exactly which lines).

**Tests.** Extend `viz3/test/garten_laub.py` / unit `garten_laub.test.mjs`, or add `garten_jahr.py` (colours of village trees and lawn
measured per season from pictures; shared kit state unchanged; programs counted). Neighbours: `garten_laub`, `garten_sonne`,
`garten_flott`, `bewuchs` (if it exists under that name – look in `viz3/test/`), `leistung`.
