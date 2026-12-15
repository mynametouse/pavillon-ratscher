# Brief: garten-umbau2 – rebuilding completed

Read `garten-nacht.md` first, then `docs/features/garten-umbau.md` (V20z). Worktree `/home/claude/wt-garten-umbau2`, branch
`feat/garten-umbau2`, port 9087.

**Why.** V20z lets a draft repaint and re-roof a building of today (bungalow, wooden house, wash house, workshop). Open in its doc,
and from Falko tonight:

1. **The bungalow's roof in the planned state.** In the garden mode the pavilion is finished (phase 30) and the bungalow shows its
   „planned“ look: its roof is a plain light slab (`garden/bungalow.js`: `ROOF = todayLook(plain({ color: 0xd4d3cd … }), 0x4e6a4a, 0xd4d3cd)` –
   today green bitumen shingles, planned a light plain colour). Falko, 15.12., asked how it should look: **„Dach sieht aus wie die
   Holzhütte“** – the bungalow's roof shall look like the wooden hut's roof (`garden/holzhaus.js`; look at what its roof is today and
   planned, at pictures of both, and at `GBUMBAU`'s coverings). `garden/*.js` is shared: deliver the change as a ready diff for the
   lead **and**, if it can be done from your files, apply it there (e.g. as the default covering through `GBUMBAU`) so that it is
   live tonight either way. Pictures before/after on tier „mittel“, noon.
2. **The rebuild's material in „Plan & Listen“** – today it is only in the plan's sum: rows in the material list (paint by litres
   for the measured façade area with two coats; covering by m² with battens, underlay, ridge, verge, screws as that covering needs;
   disposal of the old covering as a note), in the project list (a project „Bungalow neu decken“ with year and state) and in the
   printed garden plan.
3. **„Als Heute übernehmen“ for a rebuild** – when the building already looks like this in reality (as V20w does for moved things):
   paint and covering become the new today everywhere.
4. **More buildings:** garage, carport, greenhouse have no „Umbauen“ – offer what is honest for each (the sheet-metal garage: paint;
   the carport: covering and paint of the timber; the greenhouse: nothing, say why).
5. **Windows and doors are agent `oeffnung`'s** – leave room for its section, do not build it.

**Yours:** `gbau/gb_umbau.js`, `gb_umbau_rein.js`, `gg/gg_umbau.js`, `gg/gg_gartenplan.js`, `gg/gg_projekte.js`, `gbau/gb_projekte.js`.
Shared, marked `// garten-umbau2`: `gbau/gb_modus.js` only inside `listText`, `massplan` and where the cost sum is formed;
`gbau/gb_bestand.js` belongs to agent `bestand2` – for „Als Heute übernehmen“ write the few lines you need there as a diff for the
lead and guard your call (`GBBEST.x ? … : …`).

**Tests.** Extend `viz3/test/garten_umbau.py` (keep `druck()`), unit `garten_umbau*.test.mjs`. Neighbours: `garten_listen`,
`garten_listen_plan`, `garten_listen_jahr`, `garten_bestand`, `garten_richtig`.
