# Auftrag `stile` – styles instead of nine rows of switches, variants as pictures (9.12.2026, stage F)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`; the frame as built and its contract: `docs/features/garten-gestalten.md`.
Branch `feat/garten-stile`, worktree `/home/claude/wt-garten-stile`, port 9082. Your files: `viz3/src/gbau/gb_stile.js` (pure),
`viz3/src/gg/gg_stile.js`, `viz3/shell/css/gg_stile.css`, tests `viz3/test/garten_stile*.py`, `viz3/test/unit/garten_stile*.test.mjs`,
`viz3/extra/garten-stile/tests.txt`, doc `docs/features/garten-stile.md`. Shared files only with small marked changes (`// garten-stile`).

## Goal

From the concept (Falko chose „alle Vorschläge“, 3.12.2026): „**Stile** statt neun Reihen Schalter (Lärche natur, Schwedenrot, Schwarz
geflämmt …; ‚Mehr einstellen‘ öffnet den Rest). **Varianten:** sechs Fassungen des gewählten Baus als Bilder.“ Also from proposal 5:
„**Alter** einstellbar (neu – vergraut – bemoost)“. Inspiration with one click, real combinations a carpenter would build.

## What to build

1. **Styles as data – `GBSTILE`** (pure, unit-tested): 8–10 named styles, each a set of the existing options of `GBKAT` (wall/cladding,
   colour, roof covering, roof form only where it fits, door, windows) that is real and fits Thuringia: e.g. **Lärche natur** (larch
   boards, untreated, green roof or larch shingles), **Schwedenrot** (Falun red, white trim, black roofing felt), **Schwarz geflämmt**
   (shou sugi ban look, black, metal roof), **Weiß skandinavisch**, **Grau modern** (flat/mono-pitch, grey cladding, glass), **Schiefer und
   Holz** (regional: slate grey roof, dark wood), **Bauerngarten** (green or blue, wooden shutters), **Waldhütte** (log/plank, bark-coloured)
   … Only values `GBKAT` really has for that type (check per type with `GBKAT.opts`; a style that does not fit a type is not offered for it).
   `GBSTILE.fuer(typ)` → list; `GBSTILE.anwenden(it, stil)` → the options; `GBSTILE.erkenne(it)` → the style it matches or null.
2. **In the properties** (`GG.eigenschaften.teil`, order 12 – right under the frame's header section; read `gg_eigenschaften.js`: the
   frame's own `bau` section has order 10): a row of style chips with small swatches; a click applies the style as **one** undo step
   (`GBAU.setze(id, vals)`); the chip of the matching style is on; if the user changed something by hand, no chip is on („eigener Stil“).
   The frame shows the single switches under „Mehr einstellen“ – tell the lead in your doc if the frame's top rows (roof, wall, colour)
   should move under „Mehr einstellen“ once styles exist (the lead changes his file).
3. **Variants as pictures** (`gg_stile.js`): a button „Varianten“ in that section opens six pictures of the chosen building in other styles
   and sizes (S/M/L where the type allows) – rendered **in the page** offscreen: build the variant with `GBBAU.build`/`GB3D` into a small
   scene (or reuse the main renderer with a render target), 300 × 180, same light, same camera angle from the free side; reuse geometry and
   materials, dispose afterwards; ≤ 1 s for six on a laptop (show them one by one). A click applies the variant (one undo step).
4. **Age: neu – vergraut – bemoost** – only if it works without a new shader program: tint of the wood materials of planned things (colour
   multiplier per item on the existing materials, or a second set of shared materials per age created once), moss as a darker green tint on
   the roof covering; a chip row in the same section. If it would need a new shader or per-item materials that cost frame time, build the
   data and the chips, show the tint only in the variant pictures, and write why in the doc.
5. Tests: unit (every style valid for every type it is offered for; anwenden/erkenne round-trip; one undo step), browser with real mouse
   (chips apply and undo, „eigener Stil“, variants appear and apply, age if built; no new shader program after the first variant set;
   memory freed), pictures via `lib.page_shot` only (optional by design).

## Increments

1. Styles with chips in the properties. Report.
2. Variants as pictures. Report.
3. Age. Final report.

## Notes

- Start from `src` (V20m live; the lead merges `griff`, `zonen`, `ideen`, `innen` tonight – merge `origin/src` when told).
- No brands, no logos; colour names as a carpenter says them.
- Deadline tonight: first increment green on Actions and reported by 03:50 Berlin; no CI pushes after 03:55 Berlin.
