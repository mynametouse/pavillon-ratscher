# Brief: garten-bestand2 – setting the stock of today right, part 2

Read `garten-nacht.md` first, then `docs/features/garten-richtig.md` (V20v, V20w) and `garten-bestand.md` (V20t). Worktree
`/home/claude/wt-garten-bestand2`, branch `feat/garten-bestand2`, port 9083.

**Why.** Falko, 10.12.: the model's stock is not always the real garden; he wants to correct it with a few clicks and have it saved –
„überall als neues Heute“ (every draft, „Vorher“, the game; `GBBEST.grund…`, stored in the site plan). Since V20v he can move a
tree of today and take over a moved building or small thing as the new today. Open since then:

1. **„Steht nicht (mehr)“** – a tree, a small thing or a building of today that does not exist in reality: one click in its
   properties removes it from today, everywhere (not a felling in a draft, which stays what it is). With undo and „Zurück zum
   Grundstand“; shown in the list of corrections.
2. **„Hier steht ein Baum“** – add a tree of today that the model lacks: choose kind (the kinds the garden has: apple, cherry, alder,
   willow, birch, spruce … – look at what `RATSCHER`/the garden's trees offer) and height, set it in the plan or the Vogelblick; it
   is stock like the others (casts shadow, counts for adviser, sun map, ideas, leaf seasons; can be felled in a draft).
3. **Size of a tree of today** – height and crown width in its properties (two sliders or − / +), as the new today.
4. **Size of a building of today**, if it can be done honestly: Falko's photos and the aerial picture say the old sheet-metal garage
   is about 2.5 × 2.8 m (model 4 × 4 m) and the yellow hut about 2.8 × 2.3 m (model 3.0 × 3.6 m). These buildings are modelled by
   hand (`garden/*.js`, shared – not yours). Find out whether a building's group can be scaled in plan (with doors, collision,
   interior, the slab under it) without visible damage; if yes, offer length and width in „Im Entwurf verändern“ → „Als Heute
   übernehmen“; if not, do not fake it – describe what would be needed.

Order by value: 1, 3, 2, then 4. Everything must survive reload, „Teilen → Für alle veröffentlichen“ (the site plan's format –
keep old plans readable, check every value on reading) and work in the game outside the garden mode.

**Yours:** `gbau/gb_bestand.js`, `gg/gg_bestand.js`, `shell/css/gg_bestand.css`. The leaf seasons (`garden/laub_jahr.js`, agent
`jahr`) follow trees through `TREEG`/instance matrices – if an added or resized tree needs something there, write the diff for the
lead. The site plan (`world/siteplan.js`) and `garden/*.js` are shared: diffs for the lead.

**Tests.** Extend `viz3/test/garten_richtig.py` / `garten_bestand.py` or add `garten_bestand2.py` (real mouse for setting a tree;
reload; another draft; „Vorher“; the game), unit tests for the format.
