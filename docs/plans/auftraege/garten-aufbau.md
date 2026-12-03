# Auftrag `aufbau` – „Aufbau zeigen“: every building phase by phase, with a cutting list (3.12.2026)

Shared part first: `docs/plans/auftraege/garten-gemeinsam.md`. Branch `feat/garten-aufbau`, worktree `/home/claude/wt-garten-aufbau`, port 9078.

## Goal

Falko wants the buildings real „auch was den äußeren und inneren Aufbau angeht“, and useful for building them – he saws his own timber.
The construction is already described part by part (`gbau/gb_bau.js`: one description for model, collision and list; `gbau/gb_liste.js`).
You make it visible and usable: a slider that builds the thing up from the foundation to the furniture, like the pavilion's construction
phases (`pavilion/phases.js`, `phaseui.js`), with the parts, the cost and a cutting list for each phase.

## What to build

1. **Phases** – Fundament · Boden (Lagerhölzer, Bodenbalken, Dielen) · Wandgerüst (Schwelle, Pfosten, Riegel, Rähm) · Dachstuhl (Sparren,
   Pfetten) · Dachschalung und Deckung · Fassade, Fenster, Türen · Veranda und Anbauten · Einrichtung. A type skips what it has not; small
   things (raised bed, bench) have two or three; areas none. The order as a carpenter builds.
   In `gbau/gb_bau.js` every part gets its phase with the smallest marked change (for instance `K.phase(n)` before a group of parts,
   written into each part as `ph`) – do not restructure the file; `GBBAU.build` stays as it is otherwise and the lead's unit tests
   (`viz3/test/unit/gbau.test.mjs`) stay green.
2. **`viz3/src/gbau/gb_aufbau.js`** (`GBAUFBAU`, pure, unit tests): `phasen(typ, o)` → `[{ n, name, text, teile, liste, kosten }]` – `text`
   says in one or two plain sentences what is done and what to watch („Schwellen auf eine Sperrbahn legen, über Kreuz messen“ – only what
   is true; check it), `liste` the rows of this phase (see how `GBLISTE.rows` derives rows; map them to phases or count from the parts),
   `kosten` bought and with own timber. `zuschnitt(typ, o)` → per cross-section the lengths and counts, and a simple plan from stock
   lengths (3, 4, 5 m, first fit decreasing) with the waste; a text for printing.
3. **In 3D**: `GBAUFBAU.zeige(id, n | null)` – the thing only up to phase n (`null` = whole). In `gbau/gb_3d.js` only add (marked): the
   geometry per options and phase, cached. Besides „Röntgen“: everything there, but cladding and roof covering translucent so the frame
   shows (one shared transparent material, made at first use).
4. **In the properties** (`GG.eigenschaften.teil`): „Aufbau zeigen“ → a slider with the phases' names, the text, the parts, the cost so
   far, the button „Zuschnittliste“ (a print window as `massplan` in `gb_modus.js` makes one). Leaving the selection or the mode shows
   the thing whole again.
5. Tests: unit – for every type each part is in exactly one phase, the phases' costs sum to `GBLISTE.summe`, the cutting list's lengths
   sum to the list's running metres, no stock piece is overfilled; `viz3/test/garten_aufbau.py` – an arbour in phases 1 to 8 with a
   picture each (**look at them**: only foundation, then floor, then frame …), „Röntgen“, whole again, time per phase change.

## Increments

1. Phases in `gb_bau.js` and `phasen` with tests. 2. `zeige` in 3D with pictures. 3. Cutting list and the properties. Report after 1.
