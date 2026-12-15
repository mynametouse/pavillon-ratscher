# Brief: garten-griff3 – grabbing, moving and staking without friction

Read `garten-nacht.md` first. Worktree `/home/claude/wt-garten-griff3`, branch `feat/garten-griff3`, port 9081.

**Why.** Falko, 15.12.: „Greifen und Abstecken hakt“ and „super einfach und effizient zu steuern“. On 10.12. already: „Greifen und
Schieben hakelig“; V20u made dragging smoother and let the stock be dragged at once – it was not enough. Nobody has told us *what*
exactly is rough. Find it like a user would, then fix it.

**1. Find it (30 min, with a real mouse – `pg.mouse.move/down/up/wheel`, `pg.keyboard`, not `GBAU.add`).** In all three views (Plan,
Vogelblick, Zu Fuß), on tier „mittel“: choose a card and set a thing; grab a thing and move it (small things, large buildings, things
next to or on top of each other, things of today); turn it (R, the handle); change its size with the handles; set a second one of
the same kind; stake out a hedge, a fence, a pond in any shape and a brook over three corners; stake out an area (lawn, gravel);
cancel halfway; undo. Note every place where the hand stumbles: a click that misses, a drag that starts late or jumps, a thing that
snaps away from where one wants it, a preview that lags or lies, staking that does not say how it ends, how to correct the last
corner, a mode one cannot leave, a cursor that does not say what will happen, steps that need the keyboard without saying so. Write
the list with pictures into `docs/features/garten-griff3.md` (ranked: how often it hits × how badly).

**2. Fix the top of the list.** Likely candidates (verify, do not assume): hit areas and the drag threshold; the jump at drag start
(keep the grab offset); snapping that wins against the hand (weaker, with Alt free – say so in the hint line); staking: a visible
rubber band with length and angle, corner marks, **Rücktaste takes back the last corner, Enter or double click ends, Esc cancels** –
and the hint line says exactly that; after setting, the thing stays chosen and movable at once; the cursor (`grab`, `grabbing`,
`crosshair`, `not-allowed`) tells the state. Keep what works. No new modes, no new buttons unless they replace two.

**3. Loose ends of V21e/V21f that are yours:**
- **A gate snaps into a fence line.** A `gartentor` or `einfahrtstor` (`GBKAT.typ(id).tor`) set or dragged onto a fence piece
  (group „Hecken und Zäune“, not a hedge) aligns with it and takes its place in the line: the fence piece is shortened or split so
  that fence, gate, fence run through (one undo step). Alt leaves it free.
- **Staked pieces meet exactly.** `GBAU.add` rounds to 10 cm, so the ends of two staked pieces can be 14 cm apart (fences show a
  gap or overlap, water a kink). Let staked pieces keep centimetres (a finer grid for what `pflockSetze` sets, or snap each piece's
  start to the end of the piece before) without breaking saved plans or the arrow keys' 10 cm steps.

**Tests.** `viz3/test/garten_griff3.py` with the real mouse for every fix (the old `garten_griff.py`, `garten_griff_gg.py`,
`garten_zaeune.py`, `garten_wasser.py`, `garten_masse.py` stay green – put them into your `tests.txt`); pure logic in
`viz3/test/unit/garten_griff3.test.mjs`.

**Not yours:** the frame's menus (agent `klar`), new catalogue things, the look of things.
