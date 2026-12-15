# Brief: garten-wasser2 – what a brook and a pond still need

Read `garten-nacht.md` first, then `docs/features/garten-wasser.md` (V21f) and `garten-realismus.md` (the pond, V21b). Worktree
`/home/claude/wt-garten-wasser2`, branch `feat/garten-wasser2`, port 9085.

**Why.** V21f brought the round pond, the long pond, the pond in any shape and the brook (staked). Open in its doc: the brook's pump
is not in the list; a brook that runs into a pond does not know the pond's level; no spring, no step, no bridge.

1. **Quellstein** (a spring stone: a drilled boulder on a gravel-covered basin, water welling over it) – the beginning of a brook or
   alone. Its list carries **pump, hose and basin** (one per brook – so the brook's tip no longer has to say „nicht in der Liste“;
   change that tip: when no spring stone lies at a brook's end, say that one is needed).
2. **Staustufe** – a flat stone weir across the brook with a little fall (5–15 cm): set onto a brook's joint or anywhere across it;
   reads as a step even on the garden's level ground (the upper piece's water a hand higher – see how `teichEbene`/`drape` set levels).
3. **A brook that meets a pond** lies at the pond's level or above it, never below (its last piece ends in the pond's water).
4. **Holzsteg** (a small timber footbridge over a brook or a pond's narrow place: two beams, planks, optional handrail; walkable,
   with collision; timber list) and **Trittsteine** (stepping stones through shallow water or lawn, staked as a line).
5. If time is left: the pond's and brook's banks at a bend above 50° (single bank stones lie in the neighbour's water – doc of V21f).

Each thing: catalogue entry with sizes and limits, construction in `gb_bau.js` (reuse `gewaesser`, `kette`, the stone and pebble
materials – no new program), adviser tips with real numbers (pump: about 1000–1500 l/h per 10 cm of brook width; hose diameter; the
basin holds the brook's water when the pump stops), list rows and prices, a catalogue picture, colour in the plan.

**Shared, marked `// garten-wasser2`:** `gbau/gb_bau.js` (new functions next to `gewaesser`; one new branch for your types),
`gbau/gb_katalog.js` (new entries after the waters; `WASSER`), `gb_regeln.js`, `gb_liste.js`, `gb_projekte.js`, `gb_masse.js`,
`gb_modus.js` (only the colour table `FLC` and `picFl`), `gb_3d.js` (only `teichEbene` and materials of your things). Agent `oeffnung`
changes the house builders in `gb_bau.js`/`gb_katalog.js`, agent `echt` the materials in `gb_3d.js` – stay out of those parts.

**Tests.** `viz3/test/unit/garten_wasser2.test.mjs`, `viz3/test/garten_wasser2.py` (spring at a brook's start, list with one pump,
step, brook into pond, walk over the bridge, programs counted). Neighbours: `garten_wasser`, `garten_teich`, `garten_korn`,
`gartenbau`, `garten_bilder`, `garten_rahmen`.
