# Auftrag `ideen` – whole gardens as ideas, and a generator of new ones (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-ideen`, worktree `/home/claude/wt-garten-ideen`, port 9074.

## Goal

Falko: „gerne auch weitere Inspirationen mit Gesamtgarten-Eindrücken, bitte auch eine Funktion einbauen, die neue Inspirationen generiert,
bis auf die Bauten, die bereits fest sind in der Ausgangslage, die erstmal so bleiben.“ Clicked: **by rules plus a wish in words (AI)**;
**only today's buildings stay** (not the pavilion: the ideas show the garden with the old tin garage on the slab).

One click builds a whole garden around the buildings of today – huts, sauna, beds, pond, paths, hedges, trees – to look at from above and
to walk through; every click another one; a wish in words steers it. A generated garden must be one a good garden planner could have
drawn: **never** something the adviser warns about, and with the logic of a real garden.

## What to build

1. **The site of today** (phase 0): `GPLAN.site()` knows the pavilion; for ideas the slab carries the old garage, the workshop is today's
   open shed, and the trees of today stand (also those that go with phase 1). Find out how the model tells this (`game/walkable.js`
   `PHASE`, `garden/garage.js`, `garden/site_base.js`, `gplan/gplan.js` `site()`), build `site0`, and export it once as
   `viz3/test/unit/fixtures/garten_site0.json` for the node tests (boundary, buildings, paths, trees, the brook as a line with its width).
2. **`viz3/src/gbau/gb_ideen.js`** (`GBIDEEN`, pure, seeded, deterministic) – `erzeuge({ site, thema, dichte, seed, muss, ohne, zeit })` →
   `{ name, text, thema, seed, phase: 0, items: [{ typ, x, y, az, o }], pflanzen: [{ id, x, y }], kosten, hinweise }`.
   - Read the plot first: a grid with what is free, the 3-m band, the brook's strips, buildings of today, paths, crowns; coarse sun hours
     in June and March (`gplan/gplan_sun.js`). The plot is long and narrow (about 25 × 80 m, the brook and the gate in the north, the
     workshop in the south) – divide it into three to six garden rooms along its length.
   - Garden logic, not dice: kitchen garden in the sun near water and the house; greenhouse with the long side to the south, not under
     crowns; quiet places away from the lane and the neighbour's yard, the veranda to the west for the evening sun; fire at least 5 m from
     buildings and crowns; compost in half shade, reachable with the barrow, away from seats; pond in the open, not under trees, not at
     the brook; fruit trees with their legal distances and their pollinators (`gplan/gplan_rules.js`); hedges on the boundary with the
     distances of § 45 ThürNRG; **paths that connect** gate, doors and places (mulch paths, stepping stones) – a garden without paths is
     not real. Things face each other sensibly (bench to the pond, sauna door to the tub).
   - Themes with their pieces (use the six templates of `GBKAT.VORLAGEN` as building blocks and add your own): Wellness, Selbstversorger,
     Natur- und Waldgarten, Werkhof Klingenholz (timber store, drying place, gravel yard), Feste und Gäste, Familie – and mixtures.
   - Place by scoring candidates within a time budget (default 1.2 s on a laptop, in slices so the page stays alive): rules (no warning of
     `GBREGELN.check` and of the plant rules), sun, privacy, distances, short ways, and difference from the last ideas. `dichte` 0…1 = few
     things with much lawn … every room has a purpose.
   - `name` from what is in it („Feierabend am Teich“), `text` two or three plain sentences why it lies like this (sun, distances, ways).
   - `GBIDEEN.kuratiert` – eight to ten fixed gardens (theme, seed, parameters) that you have looked at and found good, each with name and
     text. `GBIDEEN.skizze(idee, site)` → a small upright SVG plan for the cards (boundary, today's buildings grey, things by kind).
3. **`viz3/src/gg/gg_ideen.js`** (`GGIDEEN`) – the shelf „Ideen“ of the library (`GG.bibliothek.regal`; head: a field „Was wünschst du
   dir? – z. B. Platz für Feste mit Sauna, wenig Arbeit“, theme chips, a slider „wenig ↔ viel“, the button „Neue Idee“; cards with sketch,
   name, cost). A click lays the idea into a new draft (`GG.entwurf.neu`; without the frame: describe and test through `GBAU`), shows
   phase 0 and the Vogelblick; „Noch eine“ takes the next seed. Ideas never overwrite a draft.
   - **The wish in words:** without a key, key words steer the themes (a table of German words) – always works. With the key the user
     stored for the talks with the villagers (`npc/ki.js`, `npc/ki_core.js` – read how the key is kept and how Claude Haiku is called from
     the browser; reuse that, do not copy the key handling; if it lacks a general call, give the lead the small export you need) send the
     wish and the list of types and themes, ask for strict JSON `{ name, themen: { … 0…1 }, muss: [ids], ohne: [ids], dichte, satz }`,
     check it hard (unknown ids dropped, numbers clamped), and on any failure fall back to the key words with one plain line. Only the wish
     and catalogue names leave the browser; say so under the field in one short sentence.
4. Tests: unit – every theme with 30 seeds on `garten_site0.json`: nothing the adviser warns about, everything inside the plot, no
   overlaps, paths connect, the same seed gives the same garden, another seed another one, the time budget holds; key words; AI answers
   (good and broken fixtures). `viz3/test/garten_ideen.py` – generate, apply, pictures from above and on foot for three themes.
   **Look at the pictures and ask: would a garden planner draw this?** Improve until yes.

## Increments

1. `site0` and the generator for two themes with tests. 2. All themes, curated gardens, sketches. 3. The shelf and the wish. Report after 1.
