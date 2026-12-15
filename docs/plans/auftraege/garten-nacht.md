# Garten gestalten – night of 15./16.12.2026: shared part of the briefs

For the helper agents `griff3`, `klar`, `bestand2`, `oeffnung`, `wasser2`, `jahr`, `umbau2`, `echt` of the Straßen-Chat (lead:
session_01WqScFDtq8GSy4n7wU7foJx). Code comments English, the UI German. Read this first, then your own brief
`docs/plans/auftraege/garten-<thema>.md`, then `CLAUDE.md`, `docs/WORKFLOW.md` (sections 2, 3, 5, 6) and from
`docs/plans/auftraege/garten-gemeinsam.md` the sections **Interfaces**, **Looks** and **How to work** – they still hold (the frame `GG`
exists since V20l: `viz3/src/gg/gg_rahmen.js`; register through `window.GGQ`). What is live: `docs/CHANGELOG.md` (top rows V20u–V21f) and
the feature docs `docs/features/garten-*.md` (read those of your area).

## What Falko wants (verbatim)

- 15.12. 23:10, clicked and typed: all four blocks – loose ends, the stock of today part 2, windows/doors/passage, smoother and more
  real – and: „Es soll super einfach und effizient zu steuern und übersichtlich sein auch in der Menüführung ohne überladen zu wirken“.
  His impression of V20u–V21f on the laptop: **„Greifen und Abstecken hakt“**, **„Sieht nicht echt genug aus“**. Helper agents:
  „Soviel wie möglich um schnell in top Qualität fertig zu werden“. He works until 4:55 – we deliver before.
- 10.12.: fun is „neue Objekte in den Garten stellen, ansehen, begehen, ausprobieren, aus verschiedenen Blickwinkeln betrachten,
  verschieben“. Missing: „bestehende Gebäude verändern zu können, verschieben … oder erweitern … Anbauten finde ich sogar wichtiger als
  verschieben“; the big trees „stehen ja teilweise nicht an der echten Position, aber könnte ich mit ein paar Klicks an die richtige
  schieben und dann eben muss ich auch speichern können“. Corrections of the stock count „überall als neues Heute“.
- Standing: realism before schematic, with a real-world logic check („could it be like this in reality?“); useful for the real garden;
  **laptop first: a Dell Latitude 7290 with onboard graphics** (graphics tier „mittel“ or „schnell“ – look at your pictures on those
  tiers, `lib.page(b, 1280, 760, errs, tier='mittel')`); smooth in the browser; plain, short German in the UI – no jargon, no
  English, no brands or logos; short versions piece by piece.

## Tonight's rules (on top of „How to work“ in garten-gemeinsam.md)

- **Time.** Read the clock: `TZ=Europe/Berlin date +%H:%M`. Push a **first complete increment by 01:15** (green on Actions) and report
  it in one message to the lead (your final message is your report; if you can, send an interim note by committing
  `docs/features/garten-<thema>.md` with a section „Stand“ – the lead reads the branch). **Stop building at 03:00, be done at 03:15**
  with everything pushed and green; what is not finished is switched off or left out, and listed as open. A small thing done well
  beats a big thing half done.
- **Machine: 2 cores, 7 GB, eight agents and the lead.** Browser tests run on **GitHub Actions**: a push to your branch without
  `[skip ci]` runs smoke and every line of `viz3/extra/garten-<thema>/tests.txt` (create this file in your first push – without it
  every topic's tests run). Keep the list short (your tests and the two to five neighbours you could break). At most one such push per
  20 minutes; everything else with `[skip ci]` in the first line. Pictures and logs: `gh run download <id> -n out-<test> -D <dir>`
  (repo `mynametouse/pavillon-ratscher`); a job's log: `gh api repos/mynametouse/pavillon-ratscher/actions/jobs/<job>/logs`.
  Locally a browser only behind the lock and only when you must look at something Actions cannot show:
  `bash tools/browser_lock.sh python3 viz3/test/run.py --port <yours> --serve <test>` – never rebuild `viz3/dist` while your run
  waits or runs. Do not start a workflow by hand, do not cancel runs, do not re-run failed jobs (push again).
- **Work only in your worktree** `/home/claude/wt-garten-<thema>` (every command: `cd /home/claude/wt-garten-<thema> && …`), on your
  branch `feat/garten-<thema>`. Build `(cd viz3 && python3 build.py --fast)`. Before every push `bash tools/check.sh` must pass.
  Commit identity and trailers as in garten-gemeinsam.md (`Claude-Session: https://claude.ai/code/session_01WqScFDtq8GSy4n7wU7foJx`).
  Push only `git push -u origin feat/garten-<thema>`; never `src`, `live`, `kern/*`, `gh-pages` or another agent's branch. No bare
  `git stash`. No `rm -rf` outside your worktree's `out/`. Do not delete branches, do not create releases.
- **Files:** edit only what your brief gives you. In a file you share (marked in your brief) only add or change inside the named
  functions, each change with your marker `// garten-<thema>`; do not reformat, do not reorder, do not rename what others use.
  Everything else you need from another file: write it as a ready diff into `docs/features/garten-<thema>.md`, section „Für den Lead“.
  The lead merges all branches tonight – small, separate hunks merge, rewrites collide.
- **Tests you change:** adapting an existing test is allowed when your change makes its expectation wrong – say which and why in your
  report (the lead tells Falko). Never weaken a check to get it green.
- **Lessons of the last days** (cost hours – use them):
  - The adviser checks 120 ms after the last change (`gb_modus.js` `changed` → `recheck`): wait (0.5 s and a frame) before a test reads
    `GBAU.warnings`.
  - On Actions a page screenshot is sometimes held back (`lib.page_shot` skips it); a pointer click right after can time out too –
    click with a fallback as `viz3/test/garten_umbau.py` `druck()` does.
  - **No new shader program**: reuse materials (`GB3D.mat(key, o)`; water uses the brook's program; wire meshes the fence's); tests count
    `GAME.R.info.programs.length` before and after. Every new program costs seconds on Falko's laptop.
  - The tree kit is shared (`TREES[kind]`: leaf material, pictures, leaf cards – used by the garden, the planner, the village, Suhl …):
    never change a shared material or geometry; act on your own meshes (instance colours, twin geometries – `garden/laub_jahr.js`).
  - The garden's ground is level in the model (`KERN.ground` = 0; only the brook's ditch cuts in). `GBAU.add` rounds places to 10 cm.
  - Catalogue pictures: `bash tools/browser_lock.sh python3 tools/garten/bilder.py --nur bau-<id>,…` (needs a fresh build); every
    catalogue entry must have one (unit test). Prices by name prefix in `gbau/gb_liste.js`.
  - Garden tests boot `lib.boot(pg, port, '?gg')` then `E("KERN.scenario('gartenbau').run()")`; the scenario is Monday 1 June 2026, the
    pavilion finished (phase 30). `GGSONNE.jahreszeit('winter')` changes the season. Two 404s (`img/b01.jpg`, `tour.mp4`) are old.
  - `viz3/src/verkehr/gl_karosse.js` is read-only; THREE layers 21 and 22 are taken; no new point or spot lights.
- **Quality.** Look at your own pictures (Read them) on tier „mittel“ – how it looks and feels is the point. Check every representation
  against reality. Unit tests for pure logic (`viz3/test/unit/garten_<thema>*.test.mjs`), a browser test with a real mouse where the
  hand matters (`viz3/test/garten_<thema>.py`), cost measured (draw calls, triangles, programs) and written into your feature doc.
- Do not ask Falko; decide, and write decisions into `docs/features/garten-<thema>.md` (German, sections: Was neu ist · Technik ·
  Geänderte Tests · Noch offen · Tests · Für den Lead). Do not spawn agents. Do not touch `docs/CHANGELOG.md`, `docs/PARALLEL.md`,
  `docs/UEBERGABE.md` (the lead writes them).
- **Final report** (your last message): branch and last commit; what works, with the Actions run id and picture paths you looked at;
  what is open; changed existing tests; what the lead must do (diffs). Honest: say what you did not test.

## Who has what tonight

| Agent | Port | Owns (edit freely) | Shares (only marked, only as named) |
|---|---|---|---|
| `griff3` grabbing and staking | 9081 | `gg/gg_griff.js`, `gg_griff_rein.js`, `gg_geist.js`, `gg_schnell.js`, `gg/gg_masse.js`, `shell/css/gg_griff.css` | `gbau/gb_modus.js`: the pointer code of the plan (`HOOK` down/move/up/tap, drag, `arm`, `add`) |
| `klar` clear menus | 9082 | `gg/gg_rahmen.js`, `gg_bibliothek.js`, `gg_eigenschaften.js`, `gg_stile.js`, `gg_aufbau.js`, `gg_sonne.js`, `gg_datei.js`, `gg_innen.js`, `gg_einrichten.js`, `gg_nutzen.js`, `shell/css/gestalten.css` and those modules' CSS | – (texts of other sections: as a diff for the lead) |
| `bestand2` the stock of today, part 2 | 9083 | `gbau/gb_bestand.js`, `gg/gg_bestand.js`, `shell/css/gg_bestand.css` | – |
| `oeffnung` windows, doors, passage | 9084 | new `gbau/gb_oeffnung*.js`, `gg/gg_oeffnung.js`; `gbau/gb_anbau.js`, `gb_anbau_rein.js`, `gg/gg_anbau.js` | `gbau/gb_bau.js`: the house builders (walls, doors, windows); `gbau/gb_katalog.js`: options of houses and lean-tos |
| `wasser2` brook and pond fittings | 9085 | – | `gbau/gb_bau.js`: new functions and one new branch for its types; `gb_katalog.js`: new entries; `gb_regeln.js`, `gb_liste.js`, `gb_projekte.js`, `gb_masse.js`: its rows; `gb_3d.js`: `teichEbene` and materials of its things |
| `jahr` seasons beyond the garden | 9086 | `garden/laub_jahr.js`, `laub_jahr_rein.js`, new `garden/*_jahr*.js` | – (world, vegetation and grass modules: from outside, as `dorfEspen` does, or a diff for the lead) |
| `umbau2` rebuilding completed | 9087 | `gbau/gb_umbau.js`, `gb_umbau_rein.js`, `gg/gg_umbau.js`, `gg/gg_gartenplan.js`, `gg/gg_projekte.js`, `gbau/gb_projekte.js` (except one-line rows of others) | `gbau/gb_modus.js`: only `listText`, `massplan` and the cost sum |
| `echt` real looks on the laptop | 9088 | new `gbau/gb_echt*.js`, `gg/gg_echt.js`; `gbau/gb_stile.js`, `gb_karten.js` | `gbau/gb_3d.js`: the materials (`MATS`, `mat`) and what draws a thing's parts – not `teichEbene`, not `drape` |
| Lead | – | everything else, every shared file, `modules.txt`, `parts.txt`, docs | |

Besides, each of you: one line per new module in `viz3/src/modules.txt` (a block `# feat/garten-<thema>` after the block of the module
you extend; a module goes below everything it imports), one line per new CSS file in `viz3/shell/parts.txt`, your tests, your extra
`viz3/extra/garten-<thema>/tests.txt`, your feature doc.
