# Auftrag `innen` – furnishing the planned buildings and using what stands in them (3.12.2026, second wave)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`; the frame as built: `docs/features/garten-gestalten.md`; the things:
`docs/features/garten-modelle.md` (`GGDINGE`). Branch `feat/garten-innen`, worktree `/home/claude/wt-garten-innen`, port 9079.

## Goal

Falko, 3.12.2026: the buildings and objects „müssen eben auch hochrealistisch sein, auch was den äußeren und inneren Aufbau angeht. Da
bitte ich dich nochmal nachzuprüfen, auch was die Benutzung der Gegenstände in den jeweiligen Bauten angeht. Und es sollte dann auch bis
auf die Inneneinrichtung möglich sein, den Garten zu gestalten.“ Target picture: `docs/plans/garten_gestalten/3-innen.jpg`.

Today (`gbau/gb_bau.js`, `INNEN`): a planned building's furnishing is baked into its geometry as boxes and cylinders (a table, stools,
a shelf, sauna benches and stove), it cannot be changed, and nothing in it can be used but the door. Bungalow and Atelier show what is
wanted (`garden/garten_kit.js`: `GSEATS`, `GLAMPS`, things to do with short tips).

Wanted: every planned building is furnished with real things (`GGDINGE`), piece by piece changeable in the garden mode, and what stands
there can be used – in the garden mode on foot and in the open world alike.

## What to build

1. **The furnishing as data – `viz3/src/gbau/gb_innen.js`** (`GBINNEN`, pure, unit-tested):
   - A building's loose furniture is a list in its options: `o.moebel = [{ d, x, y, az, z }]` (`d` an id of `GGDINGE`, metres in the
     building's own frame like `GBBAU`'s parts, `z` only for things on a table, shelf or wall). Without `o.moebel` the type's own set
     applies: `GBINNEN.vorschlag(typ, o)` → the list for this type **at this size** (it fits the inner footprint, keeps the door's
     swing, the way in and the windows free, respects the stove). At least three sets per furnished kind: „schlicht“, „gemütlich“,
     „leer“ (`o.innen` stays what it is for the built-ins; propose how the set is stored – e.g. `o.einr`).
   - `GBINNEN.pruefe(typ, o, liste)` → notes with reasons in the adviser's form (`{ lvl, k, text, grund }`): the door cannot open, no way
     to the bench, wood closer to the stove than its distance (give the source), a thing stands half in the wall, too much for the room.
   - `GBINNEN.nutzen(typ, o, liste)` → what can be done there: `[{ art, x, y, z, yaw, label, d, i }]` with `art` =
     `sitzen | liegen | licht | ofen | aufguss | feuer | wasser | schaukeln | baden | giessen | oeffnen …` – from the things' own
     `nutzen` (`GGDINGE`) **and** from what is built in (sauna benches, the swing's seats, the fire place's stones, the tub).
   - Because the list lives in `o`, drafts, saving, undo and redo, copies and the ideas work by themselves:
     `GBAU.setOpt(id, 'moebel', liste)`. For that `GBKAT.opts` must keep a valid list (lead's file – send me the diff, a few lines)
     and `GBBAU.build` must (a) leave the loose pieces of `INNEN` out of the geometry – they come from `GGDINGE` now, the built-ins
     stay (lining, benches, stove with guard, fixed shelves) – and (b) put the loose things' boxes into `B.cols`, so the walker does
     not walk through a table (`GB3D` then needs nothing new for collisions). `gb_bau.js` is also touched by `aufbau` (its phases:
     marked `// garten-aufbau`); you mark yours `// garten-innen`, change as little as possible and keep its tests green.
2. **In the garden – `viz3/src/gg/gg_innen.js`** (`GGINNEN`): the things of a building as `GGDINGE.bau` groups in the building's group
   (`GB3D.LIVE.get(id)`; they follow when it is moved, turned, rebuilt or removed – say which small hook you need in `gb_3d.js`, marked,
   only added), loaded when the building is near or chosen, nothing before (no fetch at the page's start).
3. **Furnishing in the mode „Garten gestalten“:**
   - A section of the properties for a chosen building (`GG.eigenschaften.teil`, order 20): the set (chips), how many things and what
     they cost roughly (`GGDINGE` prices – beside the building's own cost, not in it), the notes of `pruefe`, and **„Einrichten“**.
   - „Einrichten“ shows the building from above without its roof and ceiling (ask `aufbau`: `GBAUFBAU.zeige(id, n)` shows a thing up to
     a phase – if it is not there yet, hide the roof groups yourself the same way) in the Vogelblick close by, and opens your shelf
     **„Einrichtung“** in the library (`GG.bibliothek.regal`, order 35; `kopf`: the kinds of `GGDINGE.kat` as chips and which building
     is being furnished; entries from `GGDINGE.nach(kat, typ)` with `GGDINGE.zeile(d)`; they arm `('moebel', d)`).
   - Setting: with `'moebel'` armed a click on the floor of a building sets the thing there (wall things snap to the nearest wall, small
     things onto the table, shelf or bench under the pointer, hanging things to the ceiling); on foot inside, the thing stands as a
     preview where the crosshair meets floor or wall, the wheel turns it, a click sets it (see `griff`'s `GGGEIST`/`GGGRIFF` and use
     them when they take `'moebel'`; else the same handling in small). It stays armed to set several; Esc ends.
   - Choosing: a click on a thing (from above) or E on it (on foot: „Stuhl versetzen · drehen · entfernen“) → `GG.waehle('moebel',
     '<itemId>:<index>')`; a section of the properties for `art === 'moebel'`: name, size, price, turn ↺ ↻, move (drag; arrow keys
     10 cm), to the wall, similar things to swap for, remove. Every change is one undo step (through `GBAU.setOpt`).
4. **Using** – in the mode on foot and in the open world (the planned things stand there too): `KERN.act` for every point of `nutzen`
   near the walker. Sitting and lying through the game's own seats (`game/play.js`, as `GSEATS` do it; `GGDINGE.platz`); a lamp with its
   switch by the door (`GGDINGE.licht`, real light through `KERN.lights.borrow`, on by itself at dusk like the pavilion's); the small
   stove and the sauna stove: lay wood (from the hand or the wood store), light it, glow, crackle, smoke from the flue, warmth as a
   short text; **Aufguss** in the sauna (ladle from the bucket: steam, hiss, „80 °C · 25 %“ on the thermometer rising and falling);
   the fire place (light, flames, sparks, sit round it – look at the Saturday fire, `dorf/`); the tub (get in, look out); the swing
   (swing – the view sways); the outdoor shower (water runs); raised bed, cold frame, greenhouse (water, open the vent); the tank's
   tap (fill the can). Reuse what the page has (fire, smoke, water, sounds of `audio/`); a new sound only CC0 with source and licence
   in your doc, or synthesised. Each use with one line of real-world sense where it helps („Aufguss: wenig Wasser, nie Öl pur auf die
   Steine“).
5. **The inner construction looks real** (marked changes in `gb_bau.js`, each with a unit test): door handle and lock plate, window
   handles and sills, skirting, a ceiling lamp with its cable and switch, the floor's boards and their direction, in the sauna the
   stove's guard rail, stones, the vent, the bucket's hook – check every furnished type against how such a building is really built
   and write what you found and changed in your doc (as `aufbau` does for the frame).
6. Tests: `viz3/test/unit/garten_innen.test.mjs` (every type × three sizes: the proposed set fits, door and windows free, the stove's
   distances, `pruefe` finds what is wrong, `nutzen` names the right points; the list survives `GBKAT.opts`; `GBBAU.build` with a list
   has its colliders and no baked loose pieces) and `viz3/test/garten_innen.py` with a real mouse and keys (furnish a Laube and a sauna
   from above and on foot; swap, move, remove, undo; a draft keeps it; reload keeps it; **the use matrix: every type → every use works**
   – sit, lie, light, stove, Aufguss, fire, tub, swing, shower; outside the mode too; no new shader program after the first building;
   the pictures against the target). Pictures only through `lib.page_shot` (optional by design).

## Increments

1. `GBINNEN` with sets, rules and use points for Laube and sauna; the things in 3D instead of the baked ones; sitting, lying, light.
   Report.
2. Furnishing in the mode (section, shelf, setting from above, choosing, properties). Report.
3. All other types and things outside (fire place, tub, swing, shower, beds, greenhouse); stove, Aufguss, fire; on foot; the inner
   construction. Final report.

## Notes

- Start from `src` once it has the frame (V20l), `GGDINGE` and `aufbau`'s phases – the lead says when. Until `GGDINGE` has a thing you
  need (sauna stove, benches' head rests, bucket and ladle …), ask `modelle` through the lead or build it small in your own module.
- Performance: a furnished Laube at most ~25 000 triangles more, no new shader program, no new lights (borrowed ones only), nothing
  loaded before a building is near; phones: half the things or none (say how you decide).
- No brands, no logos; prices are rough values of 2026 and say so.
