# „Natürlich gestalten“ – shared part of the briefs (22.12.2026, 23:00)

For the helper agents of the Straßen-Chat (lead: session_01WqScFDtq8GSy4n7wU7foJx). Read this first, then your own brief (your prompt). Then, only as
far as you need it: `CLAUDE.md`, `docs/WORKFLOW.md` (sections 2, 3, 5, 6), from `docs/plans/auftraege/garten-gemeinsam.md` the sections **Interfaces**,
**Looks**, **How to work**, from `docs/plans/auftraege/garten-nacht.md` „Lessons of the last days“, and the feature docs `docs/features/garten-*.md`,
`luftbild.md`, `lage.md` of your area. Code comments English, the UI German.

## What Falko wants (verbatim, 22.12.2026, 22:54, dictated)

- „… dass jetzt alles sehr … typisch planerisch aussieht. Kieswege zum Beispiel, aber auch sonstige Wege, Zäune, Häuser, letztendlich alles ist sehr
  gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch organische Strukturen integrieren können, vielleicht sogar kleine Erhöhungen, aber insbesondere
  auch die Kieswege sollen rund sein können … die Wege insgesamt, aber auch die Anlage sonstiger Veränderungen soll … schön organisch, natürlich gestaltet
  werden können. Also Rundungen … sollen integriert werden, beziehungsweise sich ergeben, auch beim Ziehen der Wege … auch die sonstigen Teile wie Beete,
  Blumenwiesen und so weiter … oder sich eben so auch in den Vorschlägen ansonsten organisch vorbereitet sein. Das ist eine wichtige Sache“
- „alle bestehenden Gebäude … verrückt werden können, aber auch Grenzen“
- „dass du dich bitte um Details kümmerst, ja, also wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude herum. Vielleicht gibt es
  auch mal Bienen, vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken“
- „wesentlich mehr Flexibilität insgesamt in der Gestaltung … mehr Gebäude, Optionen in der Bibliothek, mehr Interieur, Exterieur,
  Gartengestaltungsmöglichkeiten aller Couleur, die man sich nur vorstellen kann und möglichst sehr realistisch“
- „Es sollte möglichst alles sehr realistisch aussehen. Und wenn du Bestehendes realistischer darstellen kannst, dann tu das bitte. Und prüfe auch, was physisch
  Sinn macht, was nicht Sinn macht. Also zum Beispiel beim Bungalow vorne, beim Bestehenden, da gibt es irgendwie so einen Querbalken unter dem Giebel, der
  macht so keinen Sinn, der muss da weg … Dieser Querbalken von einem Giebelende zum anderen unterhalb, den gibt es nicht.“
- „am Bach entlang schön gestalten können, Steingarten, vielleicht und Dekomöglichkeiten, Kräutergarten, all das. Und die Bäume sollen auch schön aussehen. Jetzt
  sehen alle etwas trist und langweilig aus.“
- „Wir haben jetzt mit dem Laptop auch ordentlich Grafikleistung dahinter … Es muss wirklich besonders schnell und besonders effizient sein.“
- 22:47: „bitte die Handytauglichkeit ignorieren in Zukunft. Wir konzentrieren uns auf Laptop zunächst.“ → no work, no tests for phones.
- 23:04: „die Qualitätsstufe dieses Projekts, also des Gartenplaners mit allem und des Bauplaners, wirklich auf die nächste Detail- und Qualitätsstufe zu bringen …
  was Diversität angeht, Realismus angeht auch in den Bauprojekten … einstellen können, wie viele Personen mitbauen. 1 Person, 2, 3, 4 noch mehr Optionen haben beim
  Bauen … wie hoch das Budget dann eben ist … pro Gebäude … wenigstens 3 oder mehrere oder vielleicht auch eine freie Budgetangabe … Umso höher das Budget pro
  Gebäude, desto besser wird es. Bei weniger Budget geht es hauptsächlich um die Funktionen, bei mehr Budget bessere Funktionen, mehr Standhaftigkeit, aber ein
  besseres Aussehen, Langlebigkeit, höhere Qualität … vielleicht auch noch ein paar lustige Features, verrückte Sachen, die gebaut werden können … versetz dich wirklich
  mal in die Lage eines Spielers beziehungsweise Gartensimulator-Planers und versuche aber das Spiel nicht zu überladen, aber wirklich auf eine hohe Realismus- und
  Simulationsstufe zu bringen.“
- Standing: realism before schematic, always with „could it be like this in reality?“; useful for the real garden; plain, short German in the UI, no jargon, no
  English, no brands or logos; fun is placing things, walking around them, trying them.

**The bar:** a visitor must take a picture of your part for a photo of a loved garden, not for a plan. Not one straight, evenly spaced, uniformly coloured thing where
nature or a hand would make it uneven – and everything standing, resting, hanging on something that carries it.

## Where we stand

- Your branch starts from V22h (`kern/stil-umbau`), live is V22g. On the website the garden stands at its real place (turned by −23.457°, `core/gartenrahmen.js`
  `LAGE`); on localhost and in tests it stands as drawn unless the address says `?lage=echt`. **Your part must work in both**: directions along the garden come
  from `GBLAGE.achse` (0 as drawn), a point of the drawing goes through `LAGE.nach(x, y)`. Look at your pictures with `?gg&lage=echt&modus=garten` – that is what
  Falko sees. The mode starts with the garden of today: the old garage on the slab, no pavilion (`bauphase=0`).
- The garden mode („Garten planen“): frame `GG` (`viz3/src/gg/`), planner `GBAU` (`viz3/src/gbau/gb_modus.js`), catalogue `GBKAT` (`gb_katalog.js`, 62 types: houses 6,
  sauna 2, glass houses 2, open buildings 3, extensions 4, equipment 15, areas and beds 16, hedges and fences 12, terrain 2), construction `GBBAU.build(typ, o)`
  (`gb_bau.js`: parts `box prism stab pipe plane stein huelle pflanze`), 3D `GB3D` (`gb_3d.js`), adviser `GBREGELN`, list and cost `GBLISTE`, plants `GPLAN`
  (109 kinds), ideas `GBIDEEN`, style gardens `GBSTILE`/`gg_ideen.js`, loose things `GGDINGE` (`gg_dinge_daten.js`), furniture inside `GBINNEN`/`gg_einrichten.js`.

## Free forms: the contract (`viz3/src/gbau/gb_form.js`, `GBFORM`, pure – the lead writes it, it is in your base)

A thing with a free form has `o.f = { p: [[x, y, s?], …], b?, zu? }` in its own frame (metres): `p` the points the smooth line runs through, `s = 1` a sharp
corner; `zu: true` a closed outline (bed, meadow, pond, terrace), otherwise a centre line of width `b` (path, hedge, fence, wall, brook). The item's `x, y` is
the middle of the form's box, `o.w`/`o.d` the size of the box (rounded to 0.1 m – what only knows boxes keeps working). `GBKAT.opts` keeps `o.f` for types with `frei: 'linie' |
'flaeche'` (cleaned by `GBFORM.ok`). In its own frame x runs along `az` and y to its left: site point = `[it.x + x·sin(az) − y·cos(az), it.y + x·cos(az) + y·sin(az)]`
(`GBFORM.welt`, `.eigen`).

- `kurve(p, zu, q = 0.25)` the smooth line as points no further apart than q · `band(L, b, { natur, k })` a path's both edges and outline, its width swinging a
  little when `natur` · `umriss(f)` the outline of either kind · `strich(roh, tol)` a stroke drawn by hand → few points `p` · `rund(w, d, k, { wellig })` a natural
  outline in the place of a rectangle · `schwung(P, { frei, k })` a way in straight pieces → a gently swinging one that keeps clear of `frei(x, y)` · `laenge`,
  `inhalt`, `drin`, `abstand` (metres inside the outline, negative outside), `kasten`, `dreiecke(P)`, `netz(P, q)` (triangles with inner points and each point's
  distance from the edge – for soft edges and for lying on uneven ground), `streu(P, abstand, k)` scattered points inside, `gruppen(P, n, k)` drifts for planting.
- Types that use it (ids fixed now, so that everyone can use them; until they are there guard with `GBKAT.typ(id)`):
  `weg-frei` (`o.belag`: `kies`, `mulch`, `platten`, `tritt`, `gras`, `bohlen`, `splitt`; `o.rand`: `weich`, `stein`, `holz`, `stahl`, `klinker`),
  `beet-frei` (`o.pflanzung`: `stauden`, `praerie`, `schatten`, `kraeuter`, `gemuese`, `steingarten`, `leer`; `o.rand` as above),
  `wiese-frei` (`o.wiese`: `bunt`, `margerite`, `mohn`, `hoch`), `rasen-frei`, `platz-frei` (`o.belag`: `kies`, `platten`, `holz`, `splitt`),
  `teich-frei`, `huegel-frei` (`o.hoch` 0.2–1.2 m, `o.decke`: `rasen`, `wiese`, `beet`, `stein`), `hecke-frei`, `zaun-frei` (`o.zaun`: id of a fence type), `mauer-frei`.

## Who does what tonight

| Agent | Port | Owns | Shares (small marked hunks) |
|---|---|---|---|
| `wege` paths drawn by hand, the drawing tool for every free form | 9201 | `gbau/gb_mehr_formen.js` (section paths), `gbau/gb_weg.js`, `gg/gg_zeichnen.js`, `gg_zeichnen.css` | `gg_griff.js`, `gb_modus.js`, `gb_3d.js` |
| `flaechen` beds, meadows, places, ponds, gentle mounds in free forms, planting in drifts | 9202 | `gbau/gb_flaeche.js`, `gb_huegel.js`, `gb_pflanzung.js` | `gb_mehr_formen.js` (section areas), `gb_3d.js`, `garden/grass.js` |
| `linien` hedges, fences, dry-stone walls along curves | 9203 | `gbau/gb_linie.js` | `gb_mehr_formen.js` (section lines), `gb_3d.js` |
| `ideen` ideas and style gardens that swing by themselves, „Natürlicher machen“ for a draft | 9204 | `gbau/gb_ideen.js`, `gb_ideen_daten.js`, `gb_stile.js`, `gbau/gb_natuerlich.js`, `gg/gg_ideen.js`, `gg_natuerlich.js` | – |
| `haus1` the real bungalow, greenhouse, washhouse and round them | 9205 | `garden/bungalow.js`, `greenhouse.js`, `washhouse.js`, `garden/details_haus1.js` | – |
| `haus2` the real wooden house, carport, old garage, workshop and round them | 9206 | `garden/holzhaus.js`, `carport.js`, `garage.js`, `workshop*.js`, `garden/details_haus2.js` | – |
| `baeume` the trees and shrubs | 9207 | `garden/trees.js`, `laub_jahr*.js`, `src/eztree/**` | – |
| `insekten` bees, flies, midges, butterflies, dragonflies, their sounds | 9208 | `tiere/insekten*.js` | – |
| `bach` the banks of the brook: rock garden, herbs, stones, seats, light | 9209 | `gbau/gb_mehr_bach.js`, `gbau/gb_bachufer.js` | `gb_3d.js` |
| `haeuser` more buildings, also round and organic ones | 9210 | `gbau/gb_mehr_haeuser.js`, `gbau/gb_haus_*.js` | – |
| `spass` funny and crazy things to build and to use | 9211 | `gbau/gb_mehr_aussen.js` (section fun), `gbau/gb_spass*.js`, `gg/gg_spass*.js` | – |
| `aussen` things for outside and furniture for inside | 9212 | `gg/gg_dinge*.js`, `gbau/gb_mehr_aussen.js` (section outside) | – |
| `budget` what a building may cost and what it gets for it | 9213 | `gbau/gb_budget*.js`, `gg/gg_budget.js` | `gb_liste.js`, `gg_eigenschaften.js` |
| `trupp` how many build along | 9214 | `gg/gg_schau*.js`, `gg_hand*.js`, `gg_mitbau.js`, `gbau/gb_trupp.js` | `gb_heft*.js` |

A type is registered in one of the `gb_mehr_*.js` files (`gb_mehr.js` says how: `typen`, `klein`, `ganz`); it needs a price rule (`gb_liste.js`), a card picture
(`python3 tools/garten/bilder.py --nur bau-<id>` behind the browser lock, needs a fresh build; until the picture exists the unit test on pictures is red – finish it before
your last push), a sensible word from the adviser, a footprint for the plan.

## Rules (binding)

- **Time:** read the clock (`TZ=Europe/Berlin date +%H:%M`). A first complete, visible increment pushed **within 60 minutes** of your start, then one every 45–60
  minutes. Stop building after about 3 hours. A small thing done beautifully beats a big thing half done; what is not finished is left out or switched off.
- **Your worktree, your branch only:** `/home/claude/natur/<name>`, branch `feat/natur-<name>`. Never `src`, `live`, `kern/*`, `gh-pages`, `main` or another agent's branch;
  no force push, no branch deletion, no releases, never a bare `git stash`. Commit `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit …`, every
  message ends with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01WqScFDtq8GSy4n7wU7foJx`.
- **Files:** only those your brief gives you. New code in new files. In a shared file (`gb_katalog.js`, `gb_bau.js`, `gb_3d.js`, `gb_modus.js`, `gg_griff.js`, `gb_liste.js`,
  `gb_regeln.js`, `modules.txt`, `parts.txt`) only small hunks marked `// natur-<name>`: a hook that calls your own module; no reformatting, no reordering. Fifteen branches are merged
  tonight: small separate hunks merge, rewrites collide.
- **Build and check:** `python3 viz3/build.py --fast` (10 s), `node tools/check/lint.mjs`, `node --test viz3/test/unit/*.test.mjs` (pipe the output to a file, read only pass/fail), `npx
  prettier --write` on the files you touched. Pure logic with unit tests (`viz3/test/unit/natur_<name>*.test.mjs`).
- **Looking at it:** this machine has 2 cores and 7 GB for everybody. The browser runs **on GitHub Actions**: a push to your branch runs smoke and every line of
  `viz3/extra/natur-<name>/tests.txt` (create it in your first push, 2–5 topics: your own test plus the neighbours you could break; without it every topic runs). The first push of
  a new branch often starts nothing – push an older commit first, then yours. Pictures and logs: `gh run download <run> -n out -D <dir>` (repo `mynametouse/pavillon-ratscher`), a job's
  log `gh api repos/mynametouse/pavillon-ratscher/actions/jobs/<id>/logs`. At most one such push per 20 minutes, the others with `[skip ci]` in the first line. Never start, cancel
  or re-run a workflow by hand. Locally one browser at a time and only behind the lock, for a quick look at one thing: `bash tools/browser_lock.sh python3 <your script> <port>` with
  `python3 tools/csp/cspserve.py <port> viz3/dist` (start the server on your own port, end it by its process id). **Look at your own pictures (Read them), several times, from
  near and from far, and make them better** – that is the job.
- **Cost:** the laptop is a Dell Latitude 7290 with onboard graphics. Merge per material (few draw calls), instances for many equal things, textures ≤ 512 px and few, painted in the
  browser or from a CC0 source. New shader programs only when the look really needs one (at most one or two per topic, warmed up with `warmUp`); no new point or spot
  lights (borrow: `KERN.lights.borrow`). Nothing runs before it is needed, nothing per frame that stands still. Measure draw calls, triangles, milliseconds before and after,
  write them into your doc.
- **Security and rights:** no secrets, no parcel data, no private photos or their descriptions beyond what the repo already says, never read `/home/claude/work/bach/privat/`. Free
  models and textures only CC0 with source and licence in `QUELLE.md`; never run downloaded code; outbound HTTPS goes through the proxy – never switch TLS checks off, a refused
  host (403/407) stays refused, say so. No brands, no logos, no likeness of real people. `viz3/src/verkehr/gl_karosse.js` is read-only, THREE layers 21 and 22 are taken.
- **Tests you change:** only when your change makes the expectation wrong; say which and why. Never weaken a check to get it green.
- Do not ask Falko, do not spawn agents, do not touch `docs/CHANGELOG.md`, `docs/PARALLEL.md`. Write your decisions into `docs/features/natur-<name>.md` (German: Was neu ist · Technik ·
  Kosten · Noch offen · Tests · Für den Lead). Stop only processes you started, by their id – never `pkill` by a pattern.
- **Final report** (your last message, short): branch and last commit, what works and which pictures you looked at (paths), run id and what was red, what is open, what the lead must do.
