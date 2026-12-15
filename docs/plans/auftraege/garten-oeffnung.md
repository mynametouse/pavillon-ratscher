# Brief: garten-oeffnung – windows, doors and a passage

Read `garten-nacht.md` first, then `docs/features/garten-anbau.md` (V20x, V20y) and `garten-umbau.md` (V20z). Worktree
`/home/claude/wt-garten-oeffnung`, branch `feat/garten-oeffnung`, port 9084.

**Why.** Falko, 10.12.: „bestehende Gebäude verändern … oder erweitern … Anbauten finde ich sogar wichtiger als verschieben“; clicked:
„Raum anbauen“, „Umbauen“ (windows, doors, roof, façade). Roof and façade came with V20z, lean-tos with V20x/V20y. Open: **windows and
doors**, and the **passage from an attached room into its house** („kein Durchgang vom Raum ins Haus“ stands as a flaw in the docs).

**Steps, each complete before the next:**

1. **Planned houses (catalogue): doors and windows where one wants them.** Today a house has `tuer`, `tuerlage`, `fenster` options
   (`gbau/gb_katalog.js`, `gb_bau.js`). Make it direct: in the properties a small plan of the four walls; add, move along the wall,
   remove a window or door (sizes from a short list: window 0.6/0.9/1.2 m, floor-to-ceiling 0.9/1.8 m, door 0.9 m, double door
   1.6 m); the framing follows as built in reality (studs beside the opening, header and sill, no opening through a corner post or
   closer than 20 cm to a corner; the list of timber and the cost follow). Old plans keep their look (the old options map to the
   new openings).
2. **The passage.** A lean-to („Raum am Haus“, „Wintergarten am Haus“, `gbau/gb_anbau*.js`) on a *planned* house: a door or an open
   passage between them – one opening through both walls at the same place (the room's back wall and the house wall), walkable, with
   its header; offered in the properties of the lean-to („Durchgang zum Haus“).
3. **Buildings of today** (bungalow, wooden house, wash house, workshop; modelled by hand in `garden/*.js`, shared – not yours, their
   walls are merged meshes without openings as data). Find out what can be done honestly: e.g. a new door or window *set onto* a
   wall of today as a planned part (frame, leaf or glass, dark reveal behind it) with a door that really opens into the attached
   room when the wall mesh allows a cut (clip planes on that building's wall material would need a new program – not allowed;
   geometry cut of the merged wall mesh may be possible: look). If it cannot be done without faking, stop after 1 and 2 and
   describe exactly what the owners of `garden/*.js` would have to provide.

**Yours:** new `gbau/gb_oeffnung.js`, `gb_oeffnung_rein.js` (pure: the openings of a wall, framing rules), `gg/gg_oeffnung.js` (the
properties section, registered through `GGQ`), `gbau/gb_anbau.js`, `gb_anbau_rein.js`, `gg/gg_anbau.js`. Shared, marked
`// garten-oeffnung`, only inside the house builders: `gbau/gb_bau.js` (walls, doors, windows of houses and lean-tos),
`gbau/gb_katalog.js` (options of houses and lean-tos). Agent `wasser2` adds its own functions and entries in these two files –
keep your hunks small and inside the functions you change.

**Tests.** `viz3/test/unit/garten_oeffnung.test.mjs` (rules, mapping of old options, timber list), `viz3/test/garten_oeffnung.py`
(set a window with the mouse in the properties, walk through a door and through the passage – collision really open –, old plan
unchanged, no new program). Neighbours for `tests.txt`: `gartenbau`, `garten_anbau`, `garten_aufbau`, `garten_stile`, `garten_innen_ein`.
