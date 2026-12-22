# „Versorgung“ – power, water, heat for the garden, self-sufficient: shared part of the briefs (22.12.2026, 23:35)

For the chats `versorgung`, `strom`, `wasser`, `waerme`. Read `natur-gemeinsam.md` first (rules, where we stand, how to look and to push), then this, then your own part below.
What is said there about free forms and types in files of their own (`gb_mehr.js`) holds here, too.

## What Falko wants (verbatim, 22.12.2026, 23:32, dictated)

„… sowas wie Infrastruktur wäre eine super Sache zu planen. Zum Beispiel, wie bekommen die Gebäude Energie, Strom, Wärme, Wasser? Wir haben bisher eine Gartenpumpe, die aus dem
Grundwasser Wasser nach oben pumpen kann, und wir haben einen kleinen Tischwasserfilter … Es gibt ja keine Stromleitung oder Wasserleitung, aber wir haben Grundwasser und könnten
Solarmodule und so weiter, die wir mit einer Powerstation … anschließen für die Werkstatt und für die Gebäude, aber auch für Sauna … Wir haben auch Holz aus dem Wald, oben aus der
Klinge, also diese ganze Infrastruktur, um möglichst in eigentlich allen Jahreszeiten sich aufhalten zu können dort … das also gut planen zu können und hier auch Vorschläge zu
bekommen, die … nach realistischen Einschätzungen funktionieren und nach realen Produkten, die kaufbar sind … wo ich auch wie bei den anderen Gebäuden beobachten kann, wie sie
eingerichtet werden können … optimale Stellen für Solarmodule finden, die passen zu den jeweiligen Powerstations. Vielleicht haben wir auch nur eine, aber vielleicht auch mehrere, die
sollen verkabelt werden, und das ist natürlich alles elektrisch korrekt. Hier möchte ich verstehen, wie das funktioniert … und schauen, worauf es ankommt … Vielleicht auch
Rasensprenger, Rasenmäherroboter … wie können die Ressourcen vor Ort genutzt werden, um letztendlich dort auch leben zu können … Wärme, Strom, Wasser, sauberes Wasser, Trinkwasser,
Duschwasser, all das muss gut ineinander greifen und funktionieren und in den Gebäuden richtig installiert werden … Rohre müssen gegebenenfalls verlegt werden. Manche liegen auch schon …
Gerade wenn auch Trinkwasser aus dem Grundwasser gewonnen werden soll, dann wäre vielleicht so eine Filteranlage interessant. Wie kann die vielleicht auch im Winter funktionieren, wenn es
Frost wird … möglichst autark, ohne dass irgendwelche Stromkabel von außen verlegt werden müssen, sondern alles wirklich autark im Garten mit Solarstrom, vielleicht aber auch Windkraft,
vielleicht gibt es noch andere Möglichkeiten … Und dann frag dich, wie du das Ganze gut übersichtlich integrieren kannst in den Gartenplaner-Modus, so dass es wirklich Stufe für Stufe
ausgebaut werden kann und eingebaut werden kann in das Bestehende, aber auch von der Menüführung her übersichtlich ist.“

## The idea in one paragraph

One tool „Versorgung“ in the planner. It asks two things („Wie oft bist du da?“ Tagesbesuch · Wochenende · Sommer · ganzes Jahr; „Wie viele?“ 1–6) and shows three lines – Strom, Wasser, Wärme –
each with a plain answer: reicht / reicht im Winter nicht / fehlt. Below, a ladder of steps („Stufe 1: Licht und Laden, 780 € …“) that build on each other and on what stands today; a click
installs a step into the draft, „Zuschauen“ shows how it is installed, „Warum?“ explains in three sentences what matters. In the plan the cables and pipes run as thin coloured lines from
device to device; clicking one says what flows. Experts can place, wire and change everything by hand like any other thing of the library.

## The contract

- **Devices and lines are ordinary things of the planner** (`GBAU` items): placing, moving, undo, drafts, list, cost, plan, 3D come for free. Types are registered through `gb_mehr.js` in
  `viz3/src/gbau/gb_mehr_versorgung.js` (chat `versorgung` creates it at once; it only gathers `VSTROM.typen`, `VSWASSER.typen`, `VSWAERME.typen` from the files of the three trades). Shelf „Versorgung“ with the
  groups Strom, Wasser, Wärme.
- A device type carries `vs: { gewerk: 'strom'|'wasser'|'waerme', art, anschl: [{ id, netz, p: [x, y, z], ein: bool, max }], w: { … technical values … }, produkt: 'key' }`. `netz` is one of
  `pv` (module string), `dc12`, `dc48`, `ac230`, `kalt`, `trink`, `warm`, `heiz`, `ab` (waste water), `regen`, `rauch`, `daten`.
- A line is the type `leitung` (free form, `frei: 'linie'`) with `o.netz`, `o.von = [itemId, connection]`, `o.nach = [itemId, connection]`, `o.q` (mm² or DN), `o.weg`: `erde` (in the ground, `o.tief` metres) | `wand` | `luft`.
  A line follows its ends when a device is moved. Automatic laying: `VSKERN.lege(netz, von, nach)` finds a sensible way (along walls and paths, through the trench others already use, not through beds or trunks).
- Consumers: every building and thing can have needs: `VSKERN.bedarf(item)` (sauna, workshop machines, light, fridge, pump, mower …), today's buildings, too (`bungalow`, `holzhaus`, `werkstatt`, `garage`).
- `viz3/src/vs/vs_kern.js` (`VSKERN`, pure, chat `versorgung`): `netz(items, site)` → graph per `netz`; `pruefe(N)` → `[{ lv: 1|2, wo, text, warum }]`; `jahr(N, nutzung)` → twelve months in typical days (sunny, mixed,
  dark; hour by hour) `{ monat: [{ strom: { ernte, bedarf, deckung, akkuMin }, wasser: {…}, waerme: { kWh, holzRm } }], engpass: [...] }`; each trade hands in its part: `VSTROM.rechne(teil, stunde, wetter)`,
  `VSTROM.pruefe(N)`, same for `VSWASSER`, `VSWAERME`. Weather: `vs/vs_wetter.js` (typical months at Schleusingen/Hildburghausen: sun hours, global radiation, temperature, wind, rain – with source, DWD climate means).
- Watching how it is installed: each type gives a work plan in the format of `gbau/gb_werk_klein.js` (`G.werk`), so „Zuschauen“ and „Mitbauen“ (`gg/gg_schau*.js`) work as for buildings: trench 80 cm deep with sand bed and
  warning tape, module on hooks, plug before switch, filter housings, chimney.
- **Real products**: `viz3/src/vs/vs_produkte_<gewerk>.js`: name as sold, maker, values from the data sheet, price with date, source URL (WebSearch/WebFetch, Germany, December 2026). Two or three choices per kind (günstig, solide,
  sehr gut). Names only as plain text in the list; the 3D models stay neutral: no logos, no brand look.
- Files: everything new under `viz3/src/vs/` with the prefix of your trade (`vs_strom*.js`, `vs_wasser*.js`, `vs_waerme*.js`), UI in `viz3/src/gg/gg_versorgung*.js` (chat `versorgung`). Nothing is loaded or computed before the tool is opened or a
  device stands in the draft.

## True and safe

Physically and electrically right, or it is worth nothing: units, orders of magnitude, losses. Say what a layman may do and what not: 230 V fixed wiring belongs to an electrician (NAV § 13, DIN VDE 0100); a well has to be reported to
the lower water authority (WHG § 49), drinking water from one's own well to the health authority with a laboratory test (TrinkwV) – look the current rules up and cite them, invent nothing; a stove needs the district chimney
sweep; living permanently in a garden outside the village is a question of building law. Short, friendly hints, never a wall of text. Mark assumptions as „Annahme“.

## Who does what

| Chat | Branch | Job |
|---|---|---|
| `versorgung` | `feat/natur-versorgung` | the core (`vs_kern.js`, `vs_wetter.js`, `vs_nutzung.js`, `gb_mehr_versorgung.js`, type `leitung`), the tool and its ladder of steps, the plan view of the lines, the proposals. **First push after 30 minutes: the core with the interfaces above and one dummy device per trade**, so that the others can plug in; tell nobody, they fetch your branch. |
| `strom` | `feat/natur-strom` | sun, wind, storage, wiring, sockets, light, tools, pump and mower as consumers |
| `wasser` | `feat/natur-wasser` | well and pump, filters and drinking water, tank, pipes, shower, kitchen, toilet, waste water, watering, frost |
| `waerme` | `feat/natur-waerme` | wood from the forest, stoves, chimney, heat loss and insulation of each building, hot water, cooking, sauna, living in winter |

### `versorgung`
Falko shall understand his garden's supply at one glance and extend it step by step. Order: core → tool with three lines and monthly bars (twelve small bars per line: covered, short) → ladder of steps that starts from what is there (garden
pump, table water filter, stoves that stand in the buildings – look in the model) and ends with „ganzes Jahr autark“, each step with price, what becomes possible, what it needs before → „einbauen“ and „Zuschauen“ → automatic laying of lines, coloured
lines in plan and Vogelblick, a click explains the flow (a slow pulse shows the direction) → „Was passiert an einem dunklen Januartag?“ as a 24-hour play. Menu: one entry, one panel, no nested windows.

### `strom`
Modules (roof, façade, ground stand, on the carport, balcony kind, foldable), best places found from the real sun and shade (`gplan/gplan_sun.js` GPSUN, `gg/gg_sonne.js`, the trees' crowns, by month; show the yield of a place in kWh a year and in December), tilt and
direction, strings that fit the MPPT window (Voc at −15 °C, Isc, plug), power stations (one or several, expandable), 12/24/48 V systems with charge controller, LiFePO4 battery, inverter, fuses, earthing; cable cross-section from length, current and
allowed drop (3 %), what happens when it is too thin; sockets and light in the buildings, workshop machines with starting current (table saw, planer), a sauna heater honestly calculated (why wood wins); a small wind turbine
honestly calculated for this valley; a water wheel at the brook honestly calculated; robot mower with wire or without, its station and its paths; outdoor light. Explain by seeing: colours of plus and minus, a meter one can hold to a point.

### `wasser`
What is there: the garden pump on the well (find it in the model) and a table filter. Then: a better well pump (submersible 12 V/24 V solar pump, pressure tank), sand and iron filter, activated carbon, ultrafiltration, UV, reverse osmosis – what each removes and what not, in which order;
laboratory test first; storage tank in the ground against frost, frost-proof laying (80–100 cm, drain cock, heating cable with its honest consumption, emptying in winter), pressure and flow along the pipe (DN, metres, height), hot water (solar shower, wood boiler, heat exchanger at the stove, small
electric boiler), shower, kitchen sink, dry toilet with composting, grey water into a reed bed, rainwater from the roofs, drip hoses and sprinklers with real circles on the plan, soil moisture and a timer. Pipes one sees being laid.

### `waerme`
Firewood from the forest „Klinge“: how many cubic metres a year, how long to dry, hours of work (the game's wood economy knows the logs – `strategie/st_holz.js`, `werk/holz*.js`); each building's heat loss from its real size and build-up (U-values from `gb_bau.js` options and today's
buildings), what insulation changes (wood fibre, hemp, cellulose – thickness, dew point in plain words), stoves with real power classes that fit the room, distance to wood, hearth plate, chimney height over the roof, supply air, CO alarm; stove with water jacket, bench stove, rocket stove, mini wood boiler; cooking on it; sauna;
sun through glass (orangery, winter garden) as heat; keeping pipes and batteries frost-free; „Morgens im Januar: 40 Minuten bis 18 Grad“ as a small curve per building. Smoke and warm light in the model.
