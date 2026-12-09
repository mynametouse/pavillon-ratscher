# Auftrag `listen` – project list, year slider, garden plan as a document (9.12.2026, stage E)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`; the frame as built and its contract: `docs/features/garten-gestalten.md`.
Branch `feat/garten-listen`, worktree `/home/claude/wt-garten-listen`, port 9081. Your files: `viz3/src/gbau/gb_projekte.js` (pure),
`viz3/src/gg/gg_projekte.js`, `viz3/src/gg/gg_gartenplan.js`, `viz3/shell/css/gg_projekte.css`, tests `viz3/test/garten_listen*.py`,
`viz3/test/unit/garten_listen*.test.mjs`, `viz3/extra/garten-listen/tests.txt`, doc `docs/features/garten-listen.md`. Shared files only
with small marked changes (`// garten-listen`); `gb_katalog.js` is the lead's – send the diff for `opts()` or make it a marked change of a
few lines.

## Goal

From the concept (Falko chose „alle Vorschläge“, 3.12.2026): „**Projektliste** mit Jahr und Stand (Idee – geplant – gebaut) und ein
**Jahres-Regler** 2026 → 2040: Bauten erscheinen in ihrem Jahr, Bäume wachsen, Holz vergraut. Ein **Gartenplan als PDF** (Plan, Bilder,
Listen, Kosten, Hinweise) und Bilder der Ansichten zum Zeigen.“ The garden is built over years, with own wood and own hands – the plan must
say what comes when and what it costs per year.

## What to build

1. **Year and state per planned thing** (`GBPROJ`, pure, unit-tested): every planned thing gets `o.jahr` (default: the current year) and
   `o.stand` (`idee | geplant | gebaut`, default `geplant`); `GBKAT.opts` must keep both (diff to the lead, or a marked change). Plants have
   `jahr` already (`GPLAN`, planting year). `GBPROJ.jahre(items, plants)` → per year: things, cost (bought / own wood from `GBLISTE.summe`),
   wood in m³ and the rough work (propose a simple rule of thumb per type, say where it comes from, mark it as an estimate).
2. **Project list in the frame** – `GG.leiste` already has „Plan & Listen“ (`#ggpop`, the frame's small window): add a section through a
   button of yours (`GG.leiste.knopf({ id: 'projekte', html: () => 'Projekte', … })`) or a part of the properties – your choice, keep it
   simple: a table by year (2026 … 2040), each row a thing with its state chip (click cycles Idee → geplant → gebaut), year − / +, cost; sums
   per year; „was dieses Jahr ansteht“ on top. A section in the properties of a chosen thing (`GG.eigenschaften.teil`, order 25): year − / +
   and the state chips.
3. **The year slider** – a tool `GG.werkzeug({ id: 'jahr', name: 'Jahr', … })` or a slider in the bar (your choice; it must not crowd the
   bar): 2026 … 2040. Moving it shows the garden of that year: planned things whose `jahr` is later are hidden (use `GB3D.sichtbar` /
   `GB3D.LIVE` per item – look at `gg_ansicht.js` „Vorher | Nachher“ for how hiding is done without rebuilding; add what you need to
   `gb_3d.js` as a marked, added function), things with `stand: 'idee'` show as ghosts or not at all (say what reads better), the plants show
   at their age in that year (`GPLAN` can show the plan at an age – find how its „Kronen heute/5/10/20“ works and drive it from the year).
   Wood greys with the years: if the frame's materials allow a tint without a new shader program, grey the façades of things older than ~3
   years a little; else leave it and say so. Back to „heute“ restores everything exactly.
4. **Gartenplan as a document** (`gg_gartenplan.js`): one button „Gartenplan drucken“ in „Plan & Listen“ opens a print page in a new window
   (as `GBAU.massplan()` does – build on it, do not duplicate): title, date, draft name; the plan with measures (reuse the Maßplan's SVG); 3–4
   pictures of the views (render them from the page: the Vogelblick of the whole garden, the chosen things from their free side – `GGANSICHT`
   has the freest side; `GAME.shot()`/`toDataURL` of the canvas), the project list by year with costs, the wood and material list
   (`GBAU.listText` data), the plant and shopping list (`GPLAN.listText`), the adviser's warnings and hints with their reasons, and the note
   „unverbindlich, keine Rechtsberatung – Bauamt Landkreis Hildburghausen“. A4 layout with print CSS, so „Drucken → Als PDF speichern“ gives
   a clean PDF. No external libraries.
5. Tests: unit (years, sums equal `GBLISTE`, opts keep the fields), browser with real mouse (state cycle, years, the slider hides and shows
   exactly, plants older, back to today; the print page has all parts and its pictures are not empty), pictures via `lib.page_shot` only.

## Increments

1. Year and state, the project list, the properties section. Report.
2. Year slider. Report.
3. The garden plan document. Final report.

## Notes

- Start from `src` (V20m live; the lead merges `griff`, `zonen`, `ideen`, `innen` tonight – merge `origin/src` when told).
- Deadline tonight: first increment green on Actions and reported by 03:50 Berlin; no CI pushes after 03:55 Berlin.
