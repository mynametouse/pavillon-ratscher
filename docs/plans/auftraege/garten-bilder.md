# Auftrag `bilder` – a picture for every entry of the library (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-bilder`, worktree `/home/claude/wt-garten-bilder`, port 9071.

## Goal

The library of the new garden workplace shows every thing with a picture from the model (target: `docs/plans/garten_gestalten/1-plan.jpg`,
left). Today the catalogue has small drawn icons. You build the tool that renders the pictures and the pictures themselves.

## What to build

1. **`tools/garten/bilder.py`** – boots the built page behind the browser lock (`?szenario=gartenbau`, tier `hoch`, the clock set to a June
   afternoon: see `viz3/test/gartenbau.py` for the snippet with `CLOCK.t`), and for every entry sets the thing alone at one clean place,
   frames it and saves a picture: all `GBKAT.TYPEN` (40), all `GBKAT.VORLAGEN` (6), every plant of `GPLAN.data.db.list` (44, at age 10 in
   leaf – `GPLAN.setAge(10)`; small herbs as a group of five), every guild (`GPLAN.data.db` – read `gplan/gplan.js`).
   - One place and one light for all: open grass, no clutter behind, far from trees and buildings (find it; the meadow outside the plot is
     fine – the adviser's warnings do not matter for a picture). Buildings from the front right, slightly above (azimuth front + 28°,
     elevation 16–22°, distance from the size so the thing fills about 70 % of the frame); flat things (areas, pond, paths) from 40° above;
     hedges and fences along their length at an angle.
   - Render 800 × 600, save 400 × 300 JPEG (quality ~82, ≤ 30 KB) as `viz3/extra/garten-bilder/dist/gbau/bilder/<art>-<id>.jpg` with
     `art` = `bau`, `vorlage`, `pflanze`, `gilde`, plus `index.json` (`{ "bau-sauna": 1, … }`). In all ≤ 3 MB.
   - **Nothing may hide the thing**: render with and without it and check that the middle of the frame changed (as
     `docs/plans/garten_gestalten/beispiel_probe.py` and its use of two pictures); else try another azimuth. Two of the lead's first tries
     ended behind a tree trunk.
   - Resumable (skips pictures that exist unless `--neu`), `--nur id,id`, a contact sheet `out/garten-bilder/sheet.jpg` – **look at it**.
     The tool is run again when the models get more real (stage D), so make it robust and document it.
2. **`viz3/src/gbau/gb_bilder.js`** (`GBBILD`): `lade()` (fetches `gbau/bilder/index.json` once – only when the mode starts, the frame calls
   it; never at page load), `url(art, id)` → the picture's URL or `''`, `fehlt(liste)` for tests.
3. Tests: `viz3/test/unit/garten_bilder.test.mjs` – every id of `gb_katalog.js` and of `viz3/extra/pflanzen/dist/gartenplaner/pflanzen.json`
   has a picture of 400 × 300 below 30 KB; `viz3/test/garten_bilder.py` (CI) – `GBBILD.lade()`, three pictures load in the page.

## Increments (push each)

1. The tool and the 13 buildings + 6 templates. 2. Everything else of the catalogue. 3. Plants and guilds. Report after 1.

Later, on request of the lead: pictures of whole gardens (ideas) and of style variants.
