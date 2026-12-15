# Brief: garten-klar – clear, light menus in the garden workplace

Read `garten-nacht.md` first. Worktree `/home/claude/wt-garten-klar`, branch `feat/garten-klar`, port 9082.

**Why.** Falko, 15.12.: „Es soll super einfach und effizient zu steuern und übersichtlich sein auch in der Menüführung ohne überladen zu
wirken.“ On 10.12.: he does not find functions. Since V20l the workplace got a new feature with nearly every version: the top bar,
the library (seven shelves, the building shelf with dozens of cards and groups), the properties (size, turn, styles, variants, age,
furnishing, „Aufbau zeigen“, „Umbauen“, „Im Entwurf verändern“, share …), the row of tools, hints. Nobody has looked at the whole
since.

**1. Look at the whole (30 min).** Tier „mittel“, 1280 × 760 and 1536 × 864 (his laptop is 12.5″, 1366 × 768 or 1920 × 1080 scaled):
pictures of the empty workplace, each shelf, the properties of a house, a lean-to, a fence piece, a pond, a plant, a building of
today, a tree of today, the pavilion; each view. Count what is on screen at once (buttons, labels, lines of text). Write down, with
pictures, in `docs/features/garten-klar.md`: what is double, what is rarely needed but always shown, what has an unclear name, what
covers the garden, what a first-time user would not find (set a thing; move; undo; change the view; see the cost; save).

**2. Make it light – without removing a function.**
- **Show less at once:** the properties show the few things one changes most; the rest behind clear, remembered fold-outs (one open
  at a time is fine). Sections other modules register (`GG.eigenschaften.teil`) are ordered and folded by the frame – you do not need
  to edit those modules. Long shelves: groups that fold, the search on top, the last used things first.
- **One place per thing:** no function twice on screen; the top bar holds only what concerns the whole plan.
- **Plain names** (short German; the same word for the same thing everywhere), numbers with units, no jargon.
- **Find it:** a small „?“ that shows the handful of gestures and keys of the current view (set, move, turn, stake, undo, views) –
  on demand, not as permanent text; hints of one line, only when they help.
- **The garden stays visible:** panels as narrow as their content, foldable; nothing jumps when the selection changes.
- Keep the page's look (variables and recipes in garten-gemeinsam.md, „Looks“).

**Hard limits.** Every function stays reachable in at most one more click than today. **Keep ids, classes and `data-` attributes that
tests use** (`#ggbib [data-regal=…]`, `.gg-card`, `#ggeig section[data-teil=…]`, `[data-umbau=…]`, `#ggbar …` – grep `viz3/test/garten_*.py`
before you rename anything); a fold-out a test needs open must open by itself when its content is targeted, or adapt the test and
say so. No new shader programs, nothing per frame. All garden browser tests must stay green: put `garten_rahmen`, `gartenbau`,
`garten_griff_gg`, `garten_stile`, `garten_aufbau`, `garten_umbau`, `garten_anbau`, `garten_bestand`, `garten_richtig`, `garten_innen_ein`,
`garten_listen`, `garten_sonne`, `garten_ideen_regal`, `garten_zaeune`, `garten_wasser` into your `tests.txt` (one push per 20 min).

**Tests.** `viz3/test/garten_klar.py`: what is visible at start (an upper bound of controls), every function still reachable (walk
through the list from step 1), fold-outs remember, the „?“ per view, nothing covers more of the canvas than before (measure the
panels' area).

**Not yours:** how grabbing and staking feel (agent `griff3`), contents of lists (agent `umbau2`), new things.
