# Garten gestalten – shared part of the briefs (3.12.2026, 12:30)

For the helper agents `bilder`, `zonen`, `masse`, `ideen`, `modelle`, `ansicht`, `griff`, `aufbau` of the Straßen-Chat (lead:
session_01WqScFDtq8GSy4n7wU7foJx). Code comments English, the UI German. Read this part first, then your own brief
`docs/plans/auftraege/garten-<thema>.md`, then `CLAUDE.md`, `docs/WORKFLOW.md` (sections 2, 3, 5, 6), `docs/features/gartenbau.md`,
`docs/features/gartenplaner.md`, `docs/features/modus.md` and the plan `docs/plans/plan_garten_gestalten.md` (German: findings, the seven
proposals, what shall be usable in which building, the order). Look at the pictures in `docs/plans/garten_gestalten/` (Read them):
`0-stand-heute.jpg` is today, `1-plan.jpg`, `2-zu-fuss.jpg`, `3-innen.jpg` are the target.

## What Falko wants (verbatim, 3.12.2026)

- 11:15: the garden mode „hat wesentlich mehr Potenzial, um ihn wirklich sinnvoll einzusetzen. Sowohl zur Inspiration, aber auch … zur
  detaillierten Planung. Und dafür … muss die Bedienung einfacher werden. Die Gestaltungsmöglichkeiten müssen einfacher werden, beziehungsweise
  nützlicher. Ja, es muss einfach enorm nützlich werden und praktisch. Und die eingesetzten 3D-Gebäude … und Objekte müssen eben auch
  hochrealistisch sein, auch was den äußeren und inneren Aufbau angeht … auch was die Benutzung der Gegenstände in den jeweiligen Bauten
  angeht. Und es sollte dann auch bis auf die Inneneinrichtung möglich sein, den Garten zu gestalten, aber natürlich auch Pflanzen … zu
  setzen, sowohl beim Begehen als auch bei der Draufsicht … diese ganze Menüführung zwischen Draufsicht und Begehen, das muss einfach
  praktisch und gut sein.“
- 11:55: „bitte die Vorschläge alle so umsetzen, in der richtigen Reihenfolge, sodass Stück für Stück getestet werden kann“; free 3D models
  (CC0) may be loaded; more inspirations with impressions of the whole garden and „eine Funktion …, die neue Inspirationen generiert, bis auf
  die Bauten, die bereits fest sind in der Ausgangslage“. Clicked: idea generator by rules plus a wish in words (AI); only today's buildings
  stay (not the pavilion); whole gardens early; „so viele Hilfs-Agenten wie möglich, um schneller voranzukommen“.
- 12:05: „effizient und schnell bei gleicher Qualität … Zwischenversionen live nehmen zum frühzeitigen Nutzen“ – **small, complete increments
  beat a big late one.** Push each increment; report as soon as a first useful part works.
- Standing: realism before schematic, with a real-world logic check („could it be like this in reality?“); useful for the real garden;
  laptop first (the phone later); smooth in the browser; plain, short German in the UI – no jargon, no English, no brands or logos.

## Where we stand

- Live is V20j. The mode „Garten & Pavillon planen“ is `GBAU` (`viz3/src/gbau/gb_modus.js`): bar `#gbbar` (Pavillon | Bauten | Pflanzen;
  Plan | 3D | Begehen), window `#gbau` (Katalog, Eigenschaften, Hinweise, Holz & Kosten), drafts A/B/C. Plants are `GPLAN` (`viz3/src/gplan/`)
  with their own window `#gplan`. Catalogue `GBKAT` (40 types, 6 templates), construction `GBBAU.build` (one description for model, collision,
  doors, outline and list), adviser `GBREGELN.check(items, site, { plants })`, list and cost `GBLISTE`, 3D `GB3D`.
- **Target: one workplace.** The lead builds the frame `GG` (`viz3/src/gg/gg_rahmen.js` and friends): a slim bar at the top, the library on
  the left (one catalogue for everything, with pictures and search), the properties on the right (only when something is chosen), the lever
  of the views at the bottom – **Plan · Vogelblick · Zu Fuß** (`GBAU.view('plan' | '3d' | 'walk')`, `P.mode` `'top' | 'orbit' | 'walk'`). In
  the mode nothing of the game stays on screen. The tabs of `#gbbar` disappear: plants and furniture are shelves of the library, the
  pavilion is a thing one clicks. The old UI stays reachable with `?gartenalt=1` until it is removed.
- The frame's first version comes to `src` this afternoon (the lead says so in `docs/PARALLEL.md`). **Until then build against the contract
  below with guards, and test through the existing mode** (`?szenario=gartenbau`; `GBAU.*`, `GPLAN.*`, `GB3D.*` – see
  `viz3/test/gartenbau.py` and the example `docs/plans/garten_gestalten/beispiel_probe.py`: boot, set things, views, pictures, camera
  matrices). Merge `origin/src` into your branch when the lead announces something you need.
- Order of the stages (each a version of its own): A handling (frame, touching in every view, the views) → B place finder, measures,
  snapping, before/after → ideas (whole gardens, generator) → C inside (furniture as parts, using) → D real looks, „Aufbau zeigen“ → E sun
  map, project list, year slider, PDF → F styles, variants.

## Ownership (edit only your files; read everything)

| Agent | Branch / worktree / port | Files |
|---|---|---|
| Lead | `src`, `kern/*` | `viz3/src/gbau/gb_modus.js`, `gb_katalog.js`, `gb_regeln.js`, `gb_liste.js`, `gb_pavillon.js`; `viz3/src/gplan/*`; `viz3/src/modus/*`; `viz3/src/gg/gg_rahmen.js`, `gg_bibliothek.js`, `gg_eigenschaften.js`, `gg_verlauf.js`; `viz3/shell/css/gestalten.css`, `gartenbau.css`; every shared file |
| `bilder` | `feat/garten-bilder`, `/home/claude/wt-garten-bilder`, 9071 | `tools/garten/bilder*.py`; `viz3/extra/garten-bilder/**`; `viz3/src/gbau/gb_bilder.js` |
| `zonen` | `feat/garten-zonen`, `/home/claude/wt-garten-zonen`, 9072 | `viz3/src/gbau/gb_zonen.js`; `viz3/src/gg/gg_zonen.js`; `viz3/shell/css/gg_zonen.css` |
| `masse` | `feat/garten-masse`, `/home/claude/wt-garten-masse`, 9073 | `viz3/src/gbau/gb_masse.js`; `viz3/src/gg/gg_masse.js`; `viz3/shell/css/gg_masse.css` |
| `ideen` | `feat/garten-ideen`, `/home/claude/wt-garten-ideen`, 9074 | `viz3/src/gbau/gb_ideen.js`, `gb_ideen_daten.js`; `viz3/src/gg/gg_ideen.js`; `viz3/shell/css/gg_ideen.css` |
| `modelle` | `feat/garten-modelle`, `/home/claude/wt-garten-modelle`, 9075 | `tools/garten/modelle*.py`; `viz3/extra/garten-modelle/**`; `viz3/src/gg/gg_dinge.js`, `gg_dinge_daten.js` |
| `ansicht` | `feat/garten-ansicht`, `/home/claude/wt-garten-ansicht`, 9076 | `viz3/src/gg/gg_ansicht.js`; `viz3/shell/css/gg_ansicht.css`; marked hooks (`// garten-ansicht`) in `viz3/src/game/camera.js` |
| `griff` | `feat/garten-griff`, `/home/claude/wt-garten-griff`, 9077 | `viz3/src/gg/gg_griff.js`, `gg_geist.js`, `gg_schnell.js`; `viz3/shell/css/gg_griff.css`; marked hooks (`// garten-griff`) in `viz3/src/game/hud.js` or `game/input.js` only where nothing else works |
| `aufbau` | `feat/garten-aufbau`, `/home/claude/wt-garten-aufbau`, 9078 | `viz3/src/gbau/gb_aufbau.js`; `viz3/src/gg/gg_aufbau.js`; marked changes (`// garten-aufbau`) in `viz3/src/gbau/gb_bau.js` (the phase of each part) |

Besides, each of you: one line per new module in `viz3/src/modules.txt` (a block `# feat/garten-<thema>` right after the `gbau/` modules; a
module goes below everything it imports), one line for your CSS file in `viz3/shell/parts.txt` (after `css/gartenbau.css`), your tests
(`viz3/test/garten_<thema>*.py`, `viz3/test/unit/garten_<thema>*.test.mjs`), your extra `viz3/extra/garten-<thema>/` with `tests.txt`, your
feature doc `docs/features/garten-<thema>.md` (German, with a section „Für den Lead“: hooks you need in the lead's files as a ready diff,
new `window` names, storage keys, credits lines). **`viz3/src/gbau/gb_3d.js` is shared by `ansicht`, `griff`, `aufbau` and `zonen`:** only
add – new functions next to the old ones, new names at the end of the returned object, each on its own line with your marker; do not
reformat, do not reorder. Nothing else outside your files.

## Interfaces

### What exists (read the code before you use it)

- `GBAU` (`gbau/gb_modus.js`): `on`, `enter()`, `exit()`, `add(typ, x, y, { az, o })` → id, `addGroup(vorlage, x, y, az)` → ids, `remove(id)`,
  `setOpt(id, key, value)` (also `'x'`, `'y'`, `'az'`), `select(id)`, `duplicate(id)`, `undo()`, `arm(typ | null)`, `view('plan' | '3d' | 'walk')`,
  `placeHere()`, `built(item)` → `B` (`B.o` options, `B.foot` `{ hx, hy, ver, door, roof }`, `B.facts`), `state` (`items: [{ id, typ, x, y, az, o }]`,
  `entw`), `ui` (`sel`, `arm`, `view`, `kat`, `drag`, `hover`), `warnings`, `draft(k)`, `listText()`, `massplan()`, `recheck()`.
  Events `KERN.on('gbau:modus' | 'gbau:geaendert', f)`. The lead adds this afternoon: `gbau:auswahl { id }`, `gbau:arm { typ }`,
  `gbau:ansicht { v }`, `gbau:zieht { id, x, y, az, ende }` – until then read `GBAU.ui` in a `KERN.tick`.
- Site coordinates: metres, x east, y north, z up, origin near the pavilion; `az` = compass direction of a thing's local x axis, its front
  looks to `GBREGELN.frontDeg(item)` (= `az − 90`). `GB3D.toSite(GB3D.rotOf(item), lx, ly)` → site point; `GBREGELN.corners(item, [x0, x1, y0, y1])`,
  `GBREGELN.wallRect(B)`, `GBREGELN.polyDist(A, B)`, `GBREGELN.inP(p, poly)`. Three.js: `V(x, y, z)` = `new Vector3(x, z, −y)` (`core/head.js`).
- `GPLAN` (`gplan/gplan.js`): `site()` → `{ boundary, buildings: [{ key, name, h, foot }], paths, bridge, brook(x, y) → metres from the brook's
  axis, trees }`, `add(id, x, y)`, `remove(i)`, `select(i)`, `arm(id | null)`, `placeGuild(id, x, y)`, `setAge(0 | 5 | 10 | 20)`, `setShow(bool)`,
  `state.items`, `data.db` (`list`, `byId`; 44 plants), `RULES` (`inPoly`, `edgeDist`), `SUN` (`shadeShare`, `boxShadow`, `sun`), `warnings`.
- `GB3D` (`gbau/gb_3d.js`): one group per thing, parts merged per material; `sync(items)`, `move(id, x, y, az)`, `info(id)`, `mat`.
  `GBBAU.build(typ, o)` → parts (`box`, `prism`, `pipe`, `ball`, `plane` with a material key), collision, walk surfaces, doors, footprint, facts.
- The game: `P` (`game/walkable.js`: `mode`, `x`, `y`, `feet`, `yaw`, `pitch`; top view `tx`, `ty`, `th`; orbit `tgt`, `r`, `az`, `el`),
  `go(spot)` (`game/player.js`), `KERN` (`core/kern.js`: `on`, `emit`, `tick(fn, name)`, `act({ id, label, pos, r, run, prio })`, `ground(x, y)`,
  `scenario`), `PLAY` (`game/play.js`: action button, `sit`), `SITEPLAN` (`world/siteplan.js`: `hooks` with `draw(pr)`, `down`, `move`, `up`,
  `tap`; `ground(event)` → site point under the pointer; `drawOverlay()`), `markDirty()` (`core/assets.js` – the plan and the Vogelblick
  render on demand), `HUD` (`game/hud.js`), `toast` (`audio/audio.js`), `SAVE` (`core/save.js`), `whenLoaded`.
- Tests: `viz3/test/lib.py` (`boot(pg, port, query)` sets `window.FREEZE`; step with `GAME.step(0.05)`; `lib.shot` = the canvas;
  `GAME.shot()` then `pg.screenshot` = the page with its UI; `GAME.view(x, y, z, yaw, pitch, fov)`, `GAME.orbit(az, el, r, tgt)`, `GAME.cam`,
  `GAME.R`). Under a test (`navigator.webdriver`) the mode choice at start is off; start the mode with `?szenario=gartenbau`.

### The frame `GG` (lead) – the contract

Never import the frame; register through the queue, it is drained when the frame starts and whenever something is pushed later:

```js
(window.GGQ = window.GGQ || []).push(GG => {
  GG.werkzeug({ id: 'zonen', name: 'Platz-Finder', order: 30, an: () => on, schalte: v => set(v) });
});
```

- `GG.on` – the workplace is shown. `GG.sel` → `{ art, id } | null`, `art` = `'bau'` (id of a `GBAU` item), `'pflanze'` (index in
  `GPLAN.state.items`), `'bestand'` (key of a building of today), `'pavillon'`, `'moebel'`. `GG.waehle(art, id)`.
- `GG.arm(art, id)` / `GG.armiert` – what was chosen in the library to be set (`'bau'`: a `GBKAT` type or template id; `'pflanze'`: a plant
  id; `'gilde'`; `'moebel'`); `GG.arm(null)` ends it.
- `GG.ansicht('plan' | 'vogel' | 'fuss', { x, y, fokus })` – changes the view (through `GGANSICHT.geh` when it exists).
- `GG.bibliothek.regal({ id, name, order, eintraege: () => [{ id, name, bild, zeile, text, klick }], kopf: () => html, klick: target => {} })`
  – a shelf of the library; `bild` an URL, `zeile` the small second line (size · price); without `klick` the frame arms `{ art: regal.art, id }`.
- `GG.eigenschaften.teil({ id, order, fuer: sel => bool, html: sel => string, klick: (target, sel) => {}, eingabe: (target, sel) => {} })` –
  a section of the properties for a selection; the frame renders it, re-renders on `GG.neu()`, and hands clicks and inputs inside to you.
- `GG.leiste.knopf({ id, order, html: () => string, klick: () => {}, an: () => bool })` – a button on the right of the top bar.
- `GG.werkzeug({ id, name, order, an, schalte, ansichten })` – a switch in the row of tools over the view (Messen, Sonnenkarte, Platz-Finder).
- `GG.taste(key, fn, { ansicht, wenn })` – a key of the mode (`fn` returns true when handled); the frame keeps the game's keys away.
  Taken: Tab (views), B (library), 1–8, Q, mouse wheel on foot, Alt (`griff`), R (turn), V (before/after), M (measure), Entf, Strg+Z/Y/D, Esc.
- `GG.hinweis(text | null)` – the hint line at the bottom. `GG.neu()` – render again after your data changed.
- `GG.verlauf.schritt({ name, zurueck, vor })` – one undo step for state of your own (changes through `GBAU`/`GPLAN` are recorded by the frame).
- `GG.entwurf.neu(name, { items, pflanzen })` → key – a new draft with these things (`items: [{ typ, x, y, az, o }]`, `pflanzen: [{ id, x, y }]`),
  shown at once, undoable.
- Events: `gg:modus { on }`, `gg:auswahl { art, id }`, `gg:arm { art, id }`, `gg:ansicht { v }`.

Without the frame (old UI, tests) your part must still work through its own API – e.g. `GGZONEN.zeige('sauna')`.

### Between you (guard every call: `window.X && X.f ? X.f(…) : fallback`)

- `zonen`: `GGZONEN.stufe(typ, o, az, x, y)` → `{ lv: 0 | 1 | 2, text }` (fits, hint, not allowed) – `griff` colours the preview with it.
- `masse`: `GGMASSE.raste(item, x, y)` → `{ x, y, linien }` (snapping) – `griff` and the lead's plan drag call it; `GGMASSE.abstaende(item)`.
- `griff`: `GGGEIST.zeige(art, id, { x, y, az, lv })` / `GGGEIST.weg()` – a translucent preview of any catalogue thing or plant.
- `ansicht`: `GGANSICHT.geh(v, { x, y, fokus })`, `GGANSICHT.vorher(on)` (the garden without what is planned), `GGANSICHT.mini()`.
- `bilder`: `GBBILD.url(art, id)` → the picture of a catalogue entry or `''`.
- `modelle`: `GGDINGE.liste`, `GGDINGE.bau(id, cb)` → a `THREE.Group` of a prop, built or loaded on demand.
- `aufbau`: `GBAUFBAU.phasen(typ, o)`, `GBAUFBAU.zeige(id, n)` (a thing built up to phase n).
- `ideen`: `GBIDEEN.erzeuge({ thema, seed, dichte, wunsch })` → `{ name, text, items, pflanzen }`, `GBIDEEN.skizze(idee)` → SVG.

## Looks

Use the page's own variables (`viz3/shell/css/layout.css`: `--paper`, `--ink`, `--muted`, `--line`, `--larch`, `--plate`, `--f-display`,
`--f-body`, `--f-mono`; they flip in the dark theme) and the recipes of the pictures (`docs/plans/garten_gestalten/entwurfsbilder_seiten.py`,
string `CSS`): panels paper at 96 % with a 14 px radius and a soft shadow; chips 30 px high, fully rounded; small labels mono, upper case,
10.5 px; chosen things `#f4c542`; fits green `#2f7a45` on `#dcebd9`, hint `#a8591b` on `#f4e3c8`, not allowed `#b3261e`. Prefix your classes
`gg-<thema>-`. The lead's `gestalten.css` will bring `.gg-pan`, `.gg-chip` (`.on`, `.ok`, `.warn`), `.gg-btn` (`.pri`), `.gg-mono`, `.gg-row`,
`.gg-note`, `.gg-card`, `.gg-key` – use them in fragments you hand to the frame. German in the UI: short and plain („Vogelblick“, „Zu Fuß“,
„Bibliothek“, „Eigenschaften“, „Platz-Finder“, „Vorschau“; numbers with a comma, `m`, `€`).

## How to work

- Worktree and branch are ready (`bash tools/agents.sh worktree garten-<thema>`: from `src`, a copy of `viz3/dist`, linked `node_modules`).
  Build `python3 viz3/build.py --fast`; check `bash tools/check.sh` (must pass before every push); unit tests without a browser wherever
  logic can be pure (`viz3/test/unit/*.test.mjs`, `node --test`) – keep logic pure and separate from drawing.
- **Browser:** one at a time on this machine (2 cores), always through
  `bash tools/browser_lock.sh python3 viz3/test/run.py --port <yours> --serve <test>` (or your own script behind the same lock, with
  `python3 tools/csp/cspserve.py <port> viz3/dist`); eight agents and the lead share the lock, so keep local runs short and rare, never
  rebuild `viz3/dist` while your run is queued or running, and no heavy work during it. Prefer **GitHub Actions**: a push to your branch
  without `[skip ci]` runs smoke and every line of `viz3/extra/garten-<thema>/tests.txt`; pictures and logs are in the artifact `out`
  (`gh run download -n out`). At most one such push per ~30 min; all others with `[skip ci]` in the first line of the message.
- Commit identity `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit …`; every message ends with
  `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01WqScFDtq8GSy4n7wU7foJx`.
  Push `git -c push.negotiate=true push -u origin feat/garten-<thema>`; never to `src`, `live`, `gh-pages` or another agent's branch.
  Never a bare `git stash` (the stash is shared by all worktrees). Read `git show origin/src:docs/PARALLEL.md` before you start and before
  every push.
- Outbound HTTPS goes through the agent proxy (CA `/root/.ccr/ca-bundle.crt`, help in `/root/.ccr/README.md`): never switch TLS checks off,
  never unset `HTTPS_PROXY`, and do not retry a request the proxy refused (403/407) another way – say so in your report.
- **Hard rules learned:** nothing runs before the mode starts (no fetch, no geometry, no work per frame – only registering), and everything
  is gone after „Beenden“ · a module's tick must never throw (guard what you call) · no code after `//` on the same line ·
  ≤ 16 textures per shader · **no new point or spot lights** (borrow: `KERN.lights.borrow`) · reuse materials – every new shader program
  costs seconds on weak machines; build what you need lazily at first use · saved state only through `SAVE` with a key the lead enters in
  `core/save.js` (give the line) and checked on reading · no secrets, no parcel data, no private photos in the repo · no brands or logos ·
  `viz3/src/verkehr/gl_karosse.js` is read-only, THREE layers 21 and 22 are taken · measure your cost (draw calls, triangles, ms) and
  write it into your feature doc · the plan and the Vogelblick render on demand: call `markDirty()` after you changed something.
- Look at your own pictures (Read them) – how it looks and feels is the point. Compare with the target pictures.
- Falko is around but busy: do not ask him; decide, and write your decisions into `docs/features/garten-<thema>.md`. Do not spawn agents.
- **Report** when a first useful part is done and again at the end: branch and last commit, what works and how it was tested (picture
  paths), what is open, what the lead must do (hooks as a diff). The lead merges what is pushed, passes `tools/check.sh` and has its
  test green (here or on Actions).
