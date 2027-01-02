# Architektur der App (viz3)

Stand: Umbau Phase 1 (Oktober 2026). Kurz: **ein Bündel aus ES-Modulen in fester Reihenfolge – ein Modul importiert nur von Modulen
über ihm –, Kern-Dienste `SAVE` und `KERN`, `window.NAME` für Tests und Fehlersuche**. Kommentare im Code sind Englisch, Texte in der
Oberfläche Deutsch.

## 1 Grundprinzip

- `viz3/build.py` schreibt `src/_main.js` (nicht einchecken): je Zeile von `src/modules.txt` ein `import './…'`; esbuild bündelt zu
  `dist/app.js`. Die Module laufen genau in dieser Reihenfolge, weil jedes nur von Modulen **über** ihm importiert – ein Import von weiter
  unten würde jenes Modul zuerst laden und die Reihenfolge ändern.
- Jedes Modul ist ein echtes ES-Modul (seit Umbau Phase 1; bis dahin teilten alle einen Gültigkeitsbereich): was andere brauchen, ist
  `export`iert, Nutzer importieren es mit relativem Pfad. three.js, seine Addons, n8ao und ez-tree (`src/eztree/`) importiert jedes Modul selbst.
- **Gegen die Ladereihenfolge** – ein Modul braucht etwas von weiter unten, z. B. `render/render.js` die Kamerafunktion `applyCam` aus
  `game/game.js` – geht es über `LATE` (`core/late.js`): das spätere Modul übergibt beim Laden (`LATE.DN = DN`, Funktionen gleich am
  Anfang, `let`-Variablen als Getter), der Nutzer liest beim Laufen (`LATE.DN.update()`), nie schon beim Laden. Das sind 37 Namen
  (`node tools/check/deps.mjs --late`), jeder eine Stelle, an der die Schichten noch falsch herum zeigen; Phase 2 ersetzt sie durch
  Dienste. Bitte keine neuen.
- Variablen fremder Module lassen sich nicht zuweisen (Importe sind schreibgeschützt): dafür Setter (`setSunDir`, `setVariantId`,
  `setModeId`, `resetLastPlace`) oder Objekte (`DIRTY.frame`, `DIRTY.shadow` statt `_dirty`/`_shadowDirty`).
- **Kern-Dienste:** `SAVE` (`core/save.js`, alles im Browser Gespeicherte, Abschnitt 8) und `KERN` (`core/kern.js`): Boden, Gelände,
  Straßenbelag, Kollision, Ortsnamen, `KERN.free(x, y)` (dort darf man gehen, auch außerhalb des 2,4-km-Quadrats). Features fragen `KERN`;
  die Weltmodule melden sich beim Laden als Anbieter (`KERN.provide(name, fn, rang)`); liefert ein Anbieter `undefined`, fragt `KERN` den
  nächsten (eine Zone antwortet nur in sich) – so meldet sich die Kachelwelt (`WELT`, Schleusingen) seit V16i.
- **Dienste für Erweiterungen (Phase 2, Baustein 1, 23.10.2026)** – statt Haken in fremde Module (alle in `core/kern.js`, Unit-Tests
  `test/unit/kern.test.mjs`; das Bild ruft einmal je Frame `KERN.update(dt)` aus `game/game.js`):
  - **Orte:** `KERN.place(x, y, z)` fragt die Anbieter nach Rang – Pavillon (100, `game/player.js`), Hof und Wiese der Nachbarn (60,
    `npc/life.js`), Garten (50, `garden/places.js`, alles im Umkreis von 50 m), benannte Flächen (`KERN.area({ name, rect | circle | poly, z,
    prio, inside })`, Standard 30), Schleusingen (20), Dorf (10), Straßen und Flur (0). `KERN.inside(x, y, z)` (Innenraum: Hall, Lampen).
    Sprungziele des Menüs: `KERN.spot(name, def)` (Register `KERN.spots()`, dasselbe Objekt wie `SPOTS` in `game/player.js`).
  - **Aktionsknopf:** `KERN.act({ id, label, pos, r, run, prio, hold, gauge, … })`, `KERN.unact(id)` – `game/play.js` sucht daraus den
    nächsten Eintrag (dazu Türen und die Nachbarn); `PLAY.act/off` geben weiter.
  - **Ereignisse:** `KERN.on(name, fn)` → Abmelden, `KERN.emit(name, daten)`, `KERN.events()` (die letzten 60): `place`, `spot`, `talk`
    (Nachbarn, Dorfbewohner), `act`, `take`, `fell`, `zone` – für Aufgaben und Statistik (Baustein 2).
  - **Zonen:** `KERN.zone({ id, x, y, near, far, build, drop, tick, keep })` – gebaut, wenn der Beobachter (`KERN.where()`: die Spielfigur,
    sonst die Kamera) näher als `near` kommt (`build` darf ein Promise liefern), freigegeben jenseits von `far` (nach `keep` s); Zeit und
    Fehler im Ladeprotokoll, Stand in `KERN.zones()`. `KERN.until(bed, s)` wartet auf eine Bedingung. Beispiel: Schleusingen
    (`welt/schleusingen.js`: Daten, Kacheln, Stadt ab 950 m, frei ab 1350 m). Tests treiben `KERN.update` mit `GAME.step` mit.
  - **Ein Tagebuch (Baustein 2, Anfang):** `KERN.tasks.source({ id, order, list })` – jede Quelle nennt ihre Aufgaben als Einträge
    `{ id, title, who, status: 'offen' | 'läuft' | 'erledigt', text, target: () => [x, y] | null, z }`; das Tagebuch (J) und die
    Aufgabenkarte in `game/quests.js` zeigen alle (Nachbarn 10, Dorf 20, Ortsvorsteher 30), verfolgt wird ein Schlüssel `quelle:id`.
    Test `test/kern2.py` (Themen-Test `kern`, `extra/kern/tests.txt`).
  - **Aufgaben als Daten (Baustein 2):** `TASKS.define({ id, title, who, start: { on, when }, steps: [{ text, target, on, when, check }],
    done })` (`core/tasks.js`) – ein Schritt ist erledigt, wenn sein Ereignis kommt (`KERN.emit`, mit Bedingung auf die Daten) oder seine
    Prüfung (`check`, zweimal je Sekunde) wahr wird; Stand je Aufgabe in `pav-tasks-v1`; im Tagebuch als Quelle `aufgaben` (15); Hinweise
    über die Ereignisse `task:start`, `task:step`, `task:done` (`game/quests.js`). `TASKS.start/advance/reset/state`; Unit-Tests
    `test/unit/tasks.test.mjs`. Neue Aufgaben nur noch so; die alten (Nachbarn, Dorf, Ortsvorsteher) ziehen nach und nach um.
  - **`KERN.tick(fn, name)`:** ein Takt je Frame (aus `KERN.update`, auch in `GAME.step`), gibt eine Funktion zum Abschalten zurück – auch
    aus dem eigenen Takt heraus. Seit 23.10. mittags laufen darüber auch die Features; nur Module laufender Agenten (Fahrzeuge, Welt,
    Gartengebäude, Planer, Rendern, Aufgaben der Nachbarn) nutzen noch die alte Liste `window.TICKS` und ziehen abends um. `KERN.ticks()`
    nennt die Takte, `KERN.profile(true)` misst die Zeit je Takt (`test/prof.py`); `{ late: true }` läuft nach allen anderen (die Spielfigur:
    was sie hält oder schiebt – Mäher, Pflanze, Kanister – ist dann schon bewegt); ein Fehler in einem Takt landet einmal im Ladeprotokoll
    („Takt <name>: …“), der Rest läuft weiter.
  - **Startsituationen (Baustein 3):** `KERN.scenario(name, { label, run, order, ask, menu })` – `?szenario=name` startet nach dem Laden
    darin (`boot/boot.js`), Tests laden mit `lib.boot(pg, port, '?szenario=…')`; im **Menü unter Erleben → „Szenen“** (`game/hud.js`, seit V16o) alle,
    die nicht schon ein Ort unter „Hingehen“ sind (gleicher Name wie ein `data-spot`) und nicht `menu: false` haben; eine Szene, die den
    Spielstand oder die Uhr umstellt, sagt in `ask`, was (Ortsvorsteher, Skatabend, Feuer), und startet erst beim zweiten Tippen.
    Heute: `garten`, `werkstatt`, `dorf`, `freitag`, `feuer`, `schleusingen`, `vessra`, `baumschule`, `gartenplaner`, `atelier`, `brief`,
    `wahlkampf`, `wahltag`, `zaehlen`, `amt`, `stadtrat`; `KERN.scenarios()` listet sie nach `order`.
  - **Lampen leihen:** `KERN.lights.pool(liste, { home, restore })` (die Punktlichter L1, L4, L5, L3, L2 des Pavillons, solange man nicht
    näher als 60 m am Pavillon ist) und `KERN.lights.borrow({ id, n, prio, want, on, tick, off })` – keine neuen Lampen, also keine neu
    übersetzten Shader; Farbe, Ort, Reichweite und Stärke kommen von selbst zurück (Schulraum und Feuer im Dorf).
  - **Gespräche und Tisch (feat/ki, 25.10.2026):** `NPCUI.extend({ start, asked, end, free })` (`npc/npc.js`) hängt sich an das
    Gesprächsfenster der Nachbarn, `LIFE.talkSource(fn)` (`npc/life.js`) gibt den beiden am Tisch ein Thema (`{ lines, line, done }`),
    `QUESTS.befriend(fn)` zählt weitere Gründe für „befreundet“, `KERN.emit('reset')` kommt beim „Neu beginnen“ im Tagebuch.
  - **Stimmen (feat/ki, feat/piper, 26.10.2026):** `audio/stimme.js` (`STIMME`, Spielstand `pav-stimme-v1`) gibt jeder Person eine Stimme:
    Engines `browser` (Gerätestimmen), `eleven` (ElevenLabs), `piper` (`audio/piper.js`, `window.PIPER`, `pav-piper-v1`, Cache Storage
    `pav-piper-v1`: Piper-Modelle von Hugging Face im Worker `lazy/piper.js`, Laufzeit und Phonemizer in `dist/piper/`), `aus`. Feste Sätze
    über `STIMME.say` (Aufnahme mit denselben Worten aus `window.VOICEX` auf Abruf, sonst die Engine); Lautstärke-Kanäle in `audio/audio.js`
    (`pav-ton-v1`, `audio.voiceBuf`).
  - **Pakete bei Bedarf:** `src/lazy/*.js` baut `build.py` einzeln nach `dist/lazy/` (immer verkleinert); ein Modul lädt sie mit
    `import(new URL('lazy/….js', document.baseURI).href)` – heute das Claude-SDK für `npc/ki.js` (~350 KB, nicht in der Seite).
  - **Keine Zuweisung an fremde `window`-Namen:** `tools/check/deps.mjs` meldet einen zweiten Schreiber als Fehler.
- Was Tests oder die Fehlersuche brauchen, steht zusätzlich auf `window` (`window.WERK`, `window.DN` …); dazu die Manifeste aus dem
  Build (`window.TEXMAN` …). Querverbindungen zwischen Modulen laufen über Importe und Kern-Dienste, nicht über `window`.
- `bash tools/check.sh` prüft das ohne Browser: Lint je Modul (ein fehlender Import ist ein Fehler), Format, `tools/check/deps.mjs`
  (Importe nur nach oben, `LATE` vollständig und nur nach unten). Zweige mit dem alten gemeinsamen Gültigkeitsbereich wandelt
  `node tools/check/esm_convert.mjs` um. Code zwischen Modulen verschoben oder die Reihenfolge geändert: `node tools/check/fix_late.mjs`
  (macht `LATE`-Bezüge zu Importen und umgekehrt), dann `node tools/check/fix_imports.mjs` (Importe und Exporte neu), Prettier.
- Die Schleife (`game/game.js`) lädt als letztes Modul vor `boot/boot.js`: sie ruft alles auf und importiert es dadurch direkt.
- Viele Module sind IIFEs (`const X = (() => { … return api; })();`): innen privat, außen nur die Rückgabe.
- **Reihenfolge zählt**: Module laufen beim Laden von oben nach unten. Was `render/zmerge.js` vorfindet, wird zu wenigen Draw-Calls
  zusammengefasst; spätere Module (Spiel, Werkstatt, Tag/Nacht) bleiben einzelne Meshes. Punktlichter entstehen in
  `pavilion/interior.js` (7, `window.LIGHTS`), `garden/workshop_lamp.js` (1) und `garden/garten_in.js` (1, `garten-lamp`, von den Lampen der
  Gartengebäude geteilt). Jedes neue Licht übersetzt alle Shader neu – Themen leihen vorhandene (Dorf: `LIGHTS[0,1,3,4]` während eines Abends).
- Die Seite liegt in Teilen unter `viz3/shell/` (Reihenfolge `parts.txt`): `head.html`, CSS je Bereich (`css/layout, stage3d, siteplan, variants, pano,
  gallery, phases, game, hud, werk_clock, vehicles`), `header.html`, `panel_3d.html` (Bühne, HUD, Overlays), `menu.html` (Menü in Seiten seit 26.10.2026:
  Start mit fünf Bereichen – Hingehen, Erleben, Gestalten, Einstellungen, Hilfe –, `HUD.setMenu(true, seite)`, `docs/features/tutorial.md`), `windows.html` (Inventar, Maschine, Uhr, PSA, Werkstattbuch), `panel_pano|film|gallery.html`, `notes.html`, `tail.html`.
  Der Build setzt Skript, Manifeste und die Quellenliste ein (`<!--SCRIPTS-->`, `<!--CREDITS-->`).

## 2 Koordinaten

- **Grundstück (site)**: x Ost, y Nord, z oben, Meter, Ursprung SW-Ecke der Bodenplatte (Garage). Helfer `V(x, y, z)` → three
  `Vector3(x, z, −y)`. Richtungen als Kompass-Azimut (0 = Nord, 90 = Ost); `dirFromAz(az, el)`.
- **Verschiebbare Gebäude** (`bldBegin(key, …) … bldEnd()`, `BUILD[key]`): gebaut in Original-Koordinaten unter einer Gruppe am Drehpunkt;
  `BUILD[key].tf(x, y)` rechnet Original- in aktuelle Koordinaten (nach Verschieben in der Draufsicht). Werkstatt-Spiel: `WERK.WT()`.
- **Echte Welt**: `GEOMAN.xf` (`a, b, ex, ey`) bildet Grundstück → UTM 32N ab (`world/ratscher.js`). Höhen: `RATSCHER.hAt` (bilinear, glatt),
  `RATSCHER.hMesh` (genau die gezeichneten Dreiecke des 10-m-Geländes), `ROADS.groundAt(x, y, z)` = befahrbarer/begehbarer Boden
  (modelliertes Grundstück mit Bach innerhalb ±120 m, sonst Gelände, Brückendecks). Befahrbar ist das Quadrat des 10-m-Geländes (`RATSCHER.box`, 2,4 km).

## 3 Laden

1. Module bauen die Szene (Bauphasen: `phase(n)` setzt die Phase neuer Teile, `tagPh(obj)`; Varianten: `varOn('A'|'B') … varOff()`;
   Kollision/Begehbarkeit: `B()`, `cyl()`, `beam()` tragen in `COL`/`WALK` ein).
2. Assets laden über `LM` (LoadingManager); `whenLoaded(fn)` läuft, wenn alles da ist.
3. `boot/boot.js`: Lichtmodus (`setMode`), Variante, erster Ort, dann `prepareGPU()` (alle Shader kompilieren, Texturen hochladen,
   Grafikstufe einmal messen – entfällt, wenn `localStorage['pav-tier']` gesetzt ist), Ladebildschirm weg, `window.GAME`.
4. Seit natur-laden (23.12.2026, `docs/features/natur-laden.md`): **Beim Laden steht die Welt still** – `KERN.tick` und Physik laufen erst ab der
   Grafikvorbereitung (höchstens ein Drittel der Zeit) und kurz vor dem Öffnen (`vorlauf` in `boot/boot.js`). Wer in Scheiben rechnet, was man sofort
   sieht, meldet dort, ob er fertig ist. `LADEZEIT` (`boot/laden_zeit.js`) hält die Summen je Abschnitt, Modul (`build.py` setzt hinter jedes Modul eine
   Marke) und `whenLoaded`-Schritt; sie stehen im Fehlerbericht und im Ladeprotokoll. Neue Schatten- und Bildprogramme übersetzt `LADESHADER` vorab.
5. Seit natur-start (V65): **Was bei jedem Start gleich herauskommt, wird nur einmal ausgerechnet.** `LADEVORRAT` (`boot/laden_vorrat.js`) legt es in die Cache Storage
   des Browsers (`ratscher-vorrat`: Blatt `dauer`, Blatt `fassung`), das erste Skript der Seite liest es (`shell/head.html`), das Programm beginnt, wenn es da ist
   (`await` in der ersten Zeile, `build.py`). Welche Quelldateien ein Ergebnis ausrechnen, steht in `boot/laden_vorrat.json`: Ändert sich eine, gilt es nicht mehr.

## 4 Frame-Schleife

`game/game.js` `frame()`: Physik (Gehen, Kollision, Türen – `game/walkable.js`), `cam3Update`, `adaptExposure`, dann alle `TICKS` (Liste von
Pro-Frame-Funktionen, `window.TICKS.push(dt => …)`). **Gezeichnet wird nur, wenn etwas `markDirty()` gerufen hat**: in Bewegung billige
Frames (geringere Auflösung, ohne AO; wie gering, entscheidet `render/feinheit_rein.js` danach, ob es hilft), im Stand ein volles Bild. `markDirty(true)` zeichnet zusätzlich die Schattenkarte der Sonne neu
(nur bei Änderungen an Statischem oder Sonnenstand). Tests setzen `window.FREEZE = true` und treiben die Welt mit `GAME.step(sek)`
(Physik + TICKS, ohne Zeichnen), Bilder mit `GAME.shot()`.

## 5 Licht und Material

- **Feste Stimmungen** `MODES.day | gold | dusk` (`render/modes.js`, `setMode`): Sonne, Himmel, HDRI-Umgebungslicht, gebackenes GI.
- **Tageslauf** `setMode('auto')` und **Nacht** `setMode('night')` übernimmt `DN` (`time/daynight.js`): Sonnen- und Mondstand aus Datum/Uhrzeit,
  Schlüsselbilder nach Sonnenhöhe (`DN.KF`), Mischen von zwei Himmelsfotos, zwei vorgefilterten HDRIs (`ENVB`, eigener Render-Target) und
  zwei GI-Volumen (`render/render.js`: `giMix`, 8 Schichten pro Frame). `MODES.auto` hält die Werte, die andere Module lesen.
- **`patchSV(material)`** (`core/assets.js`) erweitert Standard-Materialien: Himmelssichtbarkeit (Raum-Verschattung), gebackenes GI im
  Kasten um den Pavillon (weicher Rand 1,5 m, Tönung `GI.tint`), Figurenschatten (`FIGSH`), Maske gegen Lampenlicht durch Wände
  (`material.userData.leak`, Rasen/Kies). Programm-Cache-Schlüssel beachten (`customProgramCacheKey`), sonst teilen Varianten Shader.
- Lichter nie per `visible` an/aus (ändert die Shader-Varianten → alles neu kompilieren); stattdessen `intensity = 0`.
- **Sonnenschatten in drei Zonen** (`foto/schatten_glsl.js`, `foto/schatten.js`, `SCHATTEN`, seit 18.11.2026): die Schattenkarte der Sonne
  ist ein Atlas – links der Kasten um die Spielfigur (`garden/env.js` `sunFollow`), rechts zwei Kacheln halber Größe (fern ±96 m, weit
  ±640 m), gezeichnet von three's Schattenpass für je ein verstecktes Licht und in den Atlas kopiert. Der Shader (`sunShadow()` statt
  `getShadow()` in three's Bausteinen) rechnet die Kachel-Koordinaten aus der Schattenkoordinate des Kastens – **kein neues Licht, keine
  neue Textur, kein neues Programm**. Die Uniforms dafür (und für die Luft) stehen als typisierte Arrays in `THREE.ShaderLib`: so teilen
  sie sich alle Materialien (three klont nur seine eigenen Typen) – nach einem three-Update `viz3/test/fotorealismus.py` laufen lassen.
  Wer in der Welt Schatten wirft und empfängt, setzt `SCHATTEN` (Gelände, Gebäude, Bäume; `SCHATTEN.add` für eigene Dinge).
- **Luft** (`foto/luft.js`, `LUFT`): der Dunst (`scene.fog`, exponentiell, `world/ratscher.js`) nach Höhe (Skalenhöhe 450 m) und zur Sonne hin
  heller – in three's Nebel-Bausteinen; das Varying `vLuft` (Blick von der Kamera zum Punkt in Weltachsen) steht jedem Material mit Nebel
  zur Verfügung.
- **Höchstens 16 Texturen je Shader-Programm** (Fragment- und Vertex-Shader getrennt gezählt). Das ist die Untergrenze von WebGL 2 und
  auf vielen Laptops, Macs und Telefonen auch die Obergrenze; SwiftShader in den Tests erlaubt 32. Mehr Texturen → das Programm kompiliert
  nicht, das Mesh fehlt (V16b: Boden um den Garten mit 21 Texturen, der Himmel schien durch). Gleichartige Kacheltexturen deshalb als
  `sampler2DArray` bündeln (`DETAIL`, Abschnitt 11) oder in einen Atlas legen. `test/gpu.py` und `lib.check_gl(pg)` prüfen jedes Programm.

## 6 Spielschicht

| Objekt | Modul | Aufgabe |
|---|---|---|
| `PLAY` | game/play.js | Aktionsknopf (`PLAY.act({id, r, label, pos, run, …})`), Dinge in der Hand und Inventar (`PLAY.thing`), Sitzen/Liegen (`PLAY.sit`), zeitliche Arbeit mit Balken und Zielfeld (`hold`, `gauge`), Gedanken (`PLAY.think`) |
| `HUD` | game/hud.js | Menü, HUD, Inventarfenster, Mausfang |
| `TUT` | game/tutorial.js | Einführung für Anfänger (26.10.2026): Karte oben im Bild, neun Schritte, die sich selbst erkennen, überspringbar; einmal von selbst für Neue, sonst Menü → Hilfe; `pav-tut-v1`; Ereignisse `tut:step`, `tut:done` (`docs/features/tutorial.md`) |
| `AVATAR` | game/avatar.js | Spielfiguren Falko, Sarah, Christoph (Wahl im Menü, `pav-fig`), Bewegungen, Schutzausrüstung, Christophs Mütze und Ohrhörer |
| `QUESTS` | game/quests.js | Aufgaben, Tagebuch (J), Zielanzeige |
| `NPC` | npc/npc.js, npc_real.js, hours.js | Hubert, Ronald (Rocketbox-Figuren mit den Bewegungen der Spielfigur, `rbPerson`; Arbeitshaltungen `fig.pose`, `fig.speak`, `fig.after`), Ziegen und ihre Weide (`NPC.PAD`), Huberts Traktor, Ronalds Mähtraktor (`NPC.MOWER`); Dialoge; nachts daheim; einen Nachbarn übernehmen: `NPCS.<name>.ctl` |
| `LIFE` | npc/life.js | Tagesablauf der Nachbarn nach der Spieluhr (hacken, sägen, stapeln, Auto, Mähen, Füttern, Fahrt zum Anger, Gespräch am Tisch/Auto), Schwaden, Ortsnamen ihrer Höfe; `LIFE.force(name, tätigkeit \| null \| 'off')` für Tests (`docs/features/nachbarn.md`) |
| `HOF`, `HOFCAR` | garden/hof_hubert.js, hof_auto.js | Huberts Hof wie heute (seit V17e, `docs/features/hubert-hof.md`): Lagen als Daten (`LAYOUT`), Hof am Feldweg über dem Rohr, langer offener Schuppen, schwarzes Tor (`HOF.gate`), Gasse mit Trockenhütchen (`fillHut`, `hut.front`), Werkhof mit Werkstatt; sein Kombi auf der Rampe (Haube) |
| `GARTEN` | garden/garten_in.js, garten_kit.js | Gartengebäude zum Benutzen: Lampen mit einem geteilten Licht, Sofa, Bett, Ofen, Wasserkessel, Ernte; Baukasten und Schlüsselbereich der Möbel (`keysBegin/keysEnd`, `docs/features/garten.md`) |
| `GARAGE`, `GPLAY`, `GRASS` | garden/garage.js, garage_play.js, grass.js | Die alte Blechgarage (V16q): in Bauphase 0 auf der Platte, ab Phase 1 am Südende – zwei Schiebetore nach Norden (`VEH.extra` hält auf), Regale mit Werkzeug, Werkbank, Leuchtstoffröhre (geliehenes Licht, `KERN.lights.borrow`); der Benzin-Rasenmäher zum Schieben, Starten und Mähen (Mäh-Schnittstelle `GRASS.cut/grow/cutSave/cutLoad/cutArea/bare` in `grass.js`, Streifen, wächst in 5 Spieltagen nach), Benzinkanister, Aggregat mit Benzin, Huberts Dieselkanister; `pav-garage-v1`, Ereignisse `garage:start`, `garage:gemaeht`, Aufgabe „Rasen mähen“ (`TASKS`, `garage-rasen`); `?szenario=garage` (`docs/features/garage.md`) |
| `STIL`, `ATELIER` | garden/stil.js, stil_bauten.js, atelier.js | Einrichtung der Gartengebäude (V16o): je Gebäude (Bungalow, Atelier, Wohnwagen) fünf Stile und acht Akzentfarben mit einem Klick – Stil-Schicht je Gebäude, Materialzwillinge (`garten_kit.js` `twin`, keine neuen Programme), Feld „Einrichtung“ (Menü → Gestalten → „Gartengebäude“); das Holzhaus als Atelier: Töpfern, Brennofen, Malen, Schaukelstuhl, Klappsofa als Gästebett; Ereignisse `einrichtung:*` (`docs/features/einrichtung.md`) |
| `DORF`, `DCAL`, `DTEXT`, `DPEOPLE`, `DSCHOOL`, `DFIRE`, `DLIFE`, `DCARS` | dorf/ | Dorfleben: Kalender (Freitag Skat, jeden zweiten Samstag Feuer), Texte, Dorfbewohner (Rocketbox, nur geladen, wenn sie draußen und nah sind), ihr Alltag (Häuser, Vorgärten, Besorgungen, Grüße – `DLIFE`) und Autos nach Fahrplan (`DCARS`), Raum der alten Schule, Feuer am Acker, Gesprächsfenster, Aufgabe (`pav-dorf-v1`); Start mit `?dorf=freitag \| feuer` (`docs/features/dorf.md`) |
| `WINDE`, `KRAN` | werk/winde.js, kran.js | Forstseilwinde am Traktorheck (Seil, Choker, Funk, Gefahrenbereich, Rücken) und Kran am Rungenwagen (Hubmoment, Reichweite); Hinweise der Gabel (`HOLZ.whyNot`) (`docs/features/winde.md`) |
| `TREEHIT` | world/treehit.js | kleine Bäume geben Fahrzeugen nach: biegen, kippen mit Wurzelteller, bleiben liegen (`pav-trees-v1`), dicke halten auf (`give`, `standUp`, `axisOf`); Jungbäume nur für Fahrzeuge in `WCOL` (`each(…, soft)`) (`docs/features/baeume.md`) |
| `WELT`, `SCHL` | welt/welt.js, schleusingen.js | Kachelwelt aus `tools/welt` (Gelände, Luftbilder) nach Bedarf um die Kamera gestreamt (Zonen fordern sie an); Schleusingen begehbar: Altstadt aus OSM mit den Dorf-Shadern, Markt, Rathaus mit Halle, Wahrzeichen |
| `GEB` (Kachelwelt `GEB.Z`) | gebaeude/gebaeude.js | Gebäude jenseits des Quadrats in 400-m-Zellen (`viz3/extra/welt-gebaeude/dist/gebaeude/z/`, ETHOS, OSM): seit V18y alle Kacheln, auf denen man fährt, ohne die Stadt Suhl; je Gebäude Feld `o` (Stufe `suhl`/`welt`/`osm` von `welt-orte`), `order` im Index (alte Zellen behalten Nummer und Aussehen); der Lader setzt eine Zelle neu, sobald `WELT.visible` eine feinere Kachel darunter zeigt (`GEB.Z.rs`: `due`, Zähler, `log`); `DINGE` liest dazu `dinge/orte.json` (`docs/features/welt-gebaeude.md`, `welt-orte.md`) |
| `SAMARKT` | schleusingen-ansicht/sa_markt.js | Der Markt von Schleusingen fertig (V18y): Pflaster als eigenes Bodenstück über dem Markt-Umriss, Bänke, Pflanzkübel, die sitzende Figur, Abfalleimer; Kollisionen über `KERN.pushOut` (Rang 11). Die Fassaden nach Ansicht sind Daten für `FASSADE` (`viz3/extra/schleusingen-ansicht/dist/fassade/ansicht.json`, über `gebaeude/ansicht.json` gelegt) (`docs/features/schleusingen-ansicht.md`) |
| `AMT`, `AMTDATA`, `AMTMODEL`, `AMTWORLD` | amt/ | Ortsvorsteher: Wahl und Amt nach Thüringer Recht – Daten (Menschen, Anliegen, Aufgaben, Texte), reine Logik (Meinungen, Versprechen, Unterschriften, Auszählung, Ortsteilrat, Stadtrat; Einheitentests), was im Dorf entsteht (Laterne, Mitfahrbank, Anzeige …), Brief, Mappe (O), Wahltag, Rathaus über `SCHL`; Start mit `?amt=brief\|wahlkampf\|wahltag\|zaehlen\|amt\|stadtrat` (`docs/features/ortsvorsteher.md`) |
| `GPLAN`, `GPMODEL`, `GPRULES`, `GPSUN`, `GP3D`, `GPSCHEMA` | gplan/ | Gartenplaner (V16n): Datenvertrag der Pflanzendaten (`gplan_schema.js`, Daten in `extra/pflanzen/dist/gartenplaner/`), reine Logik mit Einheitentests – Wachsen und Jahreszeiten, Plan, Gilden, Listen (`gplan_model.js`), Sonne und Schatten über Ratscher (`gplan_sun.js`), Berater mit Gründen (`gplan_rules.js`: Grenzabstand ThürNRG, Gebäude – immer der geplante Pavillon –, Bach, Spätfrost, Befruchter, Nachbarn, Licht) –, Pflanzen in 3D ohne neue Programme (`gplan_3d.js`), Fenster und Draufsicht über `SITEPLAN.hooks` (`gplan.js`); Menü → Gestalten → „Garten planen“, `?szenario=gartenplaner` (`docs/features/gartenplaner.md`) |
| `GG` | gg/gg_rahmen.js, gg_bibliothek.js, gg_eigenschaften.js | Garten gestalten (V20l): der Arbeitsplatz des Gartenmodus – Leiste, Bibliothek, Eigenschaften, Hebel Plan · Vogelblick · Zu Fuß über `GBAU` und `GPLAN` (eine Auswahl, ein Verlauf, Entwürfe A–H); andere Module melden sich über `window.GGQ` an, nie per Import (`docs/features/garten-gestalten.md`) |
| `GGANSICHT`, `GGCAM` | gg/gg_ansicht.js; Haken in game/camera.js | Garten gestalten (V20m): Kameraflug zwischen Plan · Vogelblick · Zu Fuß, „hier stehen“ (Doppelklick), kleiner Plan zu Fuß, freieste Seite im Vogelblick, Vorher | Nachher (V) über `GB3D.sichtbar` (`docs/features/garten-ansicht.md`) |
| `GBMASSE`, `GGMASSE` | gbau/gb_masse.js (rein), gg/gg_masse.js | Garten gestalten (V20m): Abstände des Gewählten in den Farben des Beraters, Griffe für die Größe, Einrasten (`raste`, `rasteWinkel`), Messen (M); Ereignisse `ggmasse:*` (`docs/features/garten-masse.md`) |
| `GBAUFBAU`, `GGAUFBAU` | gbau/gb_aufbau.js (rein), gg/gg_aufbau.js | Garten gestalten (V20m): „Aufbau zeigen“ – Bauphasen je Teil und Listenzeile (`ph`), 3D je Phase, Röntgen, Zuschnittliste zum Drucken; Teil der Eigenschaften (`docs/features/garten-aufbau.md`) |
| `GBBILD` | gbau/gb_bilder.js; Bilder in extra/garten-bilder | Garten gestalten (V20m): Bilder der Bibliothek (`url(art, id)`, `lade()`), Ereignis `gbbild:bereit`; gerechnet mit `tools/garten/bilder.py` (`docs/features/garten-bilder.md`) |
| `GGDINGE` | gg/gg_dinge.js, gg_dinge_daten.js; Modelle in extra/garten-modelle | Garten gestalten (V20m): 100 Möbel und Kleinteile (Poly Haven CC0 und gebaut) – `liste`, `nach`, `bau`, `platz`, `licht`, `weg` (`docs/features/garten-modelle.md`) |
| `STANDBILD` | render/standbild.js; Haken in game/game.js (Frame-Schleife), core/assets.js (`markDirty(shadow, anim)`, `DIRTY.echt`), foto/wasser.js | Standbild wie ein Foto (V21m): das stehende Bild als Mittel aus Proben, die Kamera je um einen Bruchteil eines Pixels verschoben – glatte Kanten, ruhiges Laub, AO ohne Rauschen; nur eine Animation (Wellen) zählt im Vogelblick weiter, jede Änderung und Bewegung fängt neu an; aus ohne Grafikkarte (`?standbild=an`), Notbremse `?nostandbild` (`docs/features/standbild.md`) |
| `GBBUENDEL` | gbau/gb_buendel.js; Haken in gbau/gb_3d.js (`pose`, `move`) und gg/gg_innen.js (`takt`) | Garten gestalten (V21l): die geplanten Dinge gebündelt gezeichnet – ein Netz je Material und Zeichenzustand in Grundstücks-Koordinaten (dasselbe Material-Objekt, kein neues Programm); die Netze der Dinge bleiben zum Picken und Umschalten und werden nur nicht gezeichnet; gezogene und geänderte Dinge einzeln, bis sie stehen; Einrichtung geschlossener geplanter Häuser aus der Ferne aus; Notbremse `?nobuendelplan` (`docs/features/garten-buendel-plan.md`) |
| `FERN`, `FERNBUENDEL` | render/fern.js, fern_rein.js (rein), fern_buendel.js; Haken in `CULL` (core/assets.js) | Garten gestalten (V21l): im Vogelblick und Plan zeichnet `CULL` Netze unter 1,5 px Radius im Bild nicht (das größte Teil eines Dings, das Gewählte, geplante Dinge und die Helfer des Modus immer); das Innere geschlossener Häuser von heute aus mehr als 40 m aus; beim Laden die Teile jeder Tür und den Kopf der Bandsäge je Material zusammengefasst (dasselbe Material-Objekt); Notbremse `?nobuendelfern` (`docs/features/garten-buendel-fern.md`) |
| `SCHATTENWAHL`, `SCHATTENNETZ` | render/schatten_wahl.js, schatten_wahl_netz.js (rein) | Garten gestalten (V21l): hüllt den Schattendurchgang der Sonne (`R.shadowMap.render`) – lässt leere Instanz-Netze und Schatten unter zwei Texeln aus und zeichnet die Teile eines Dings, das seine Form behält, als ein Netz (nur Lage; nie Teile von `GBBUENDEL`, nur gezeichnete Teile, zu Fuß keine Bündel); ändert kein Netz der Szene; Notbremse `?nobuendelschatten` (`docs/features/garten-buendel-schatten.md`) |
| `FARBBUENDEL`, `WERTE`, `MATRIZEN` | render/farb_buendel.js, render/werte.js, core/matrizen.js; Start in boot/boot.js vor `prepareGPU` | weniger Rechnen je Bild (V22d): viele kleine Netze als eines, Farbe und Rauheit in den Ecken; gemeinsame Shader-Werte je Bild nur einmal; Matrizen nur bei Bewegung – `docs/features/farb-buendel.md` |
| `FAHRT` | welt/fahrt.js | Fahrt über das 2,4-km-Quadrat hinaus (V16q): wacht erst am Rand auf, holt `fahrt/strassen.json` (OSM-Straßen um Schleusingen bis Kloster Veßra mit geglättetem Längsprofil) und die Kacheln vor dem Fahrzeug (`WELT.focus`, `WELT.keep`), schneidet die Straßen ins Kachelnetz (`WELT.setPads` mit `under: true`), Brücken, Ortstafeln, Wegweiser, Karte (`MMAP.more`, `MMAP.dest`), Rand und Tempo (`VEH.edge`: `null` \| `'wait'` \| `'end'`, `VEH.limit`, Wände draußen `VEH.hitsOut`); Ereignis `fahrt:ankunft`; `?szenario=fahrt`, `?szenario=fahrt-vessra` (`docs/features/fahrt.md`) |
| `VESSRA` | welt/vessra.js | Kloster Veßra (V16m): eine `KERN.zone` mit eigenem Kachelsatz (`welt-test/zonen/vessra/`, auch die Straße dorthin), Klosterruine, Torkirche, Mauer, Häuser aus OSM, die Baumschule Kammbach mit Beeten und benannten Stellen (`VESSRA.baumschule`); `?szenario=vessra`, `?szenario=baumschule` (`docs/features/vessra.md`) |
| `TASKS` | core/tasks.js | Aufgaben als Daten (Phase 2): Schritte auf Ereignisse oder Prüfungen, `pav-tasks-v1`, im Tagebuch (Abschnitt 3, „Dienste für Erweiterungen“) |
| `CLOCK` | time/clock.js | Spielzeit (Minuten seit Tag 1, 0:00), Tempo, Warten/Zeitraffer, `CLOCK.on(fn)`, `CLOCK.jobs(fn)` |
| `DN` | time/daynight.js | Kalender, Sonne/Mond/Sterne, Licht; `DN.sky(jd)`, `DN.jdOf(t)`, `DN.dateStr()` |
| `GEAR` | werk/gear.js | Schutzausrüstung, `GEAR.check(req)` |
| `WERK`, `WUI` | werk/ | Werkstatt-Spiel (Werkstücke, Stationen, Schritte), Maschinenfenster, Werkstattbuch |
| `WORKS`, `WLAMP` | garden/workshop*.js | Werkstattgebäude mit Maschinen und Ton; LED-Licht mit Bewegungsmelder |
| `RATSCHER` | world/ratscher.js | echte Umgebung: Gelände (`hAt`, `hMesh`, `box`), Luftbilder, Gebäude (`walls`: Wandfüße), Bäume (`treeXY`) |
| `ROADS` | world/roads.js | Straßen und Wege aus OSM: Straßenkarte für die Boden-Shader (`roadShade`, `landDetail`), Oberfläche unter einem Punkt (`at`), Boden (`groundAt`), Brücken (`decks`), Ortsnamen (`place`), Routen (`routes.klinge`) |
| `WCOL` | world/worldcol.js | Kollision mit der echten Umgebung: Wände aller Gebäude, Stämme, Brückengeländer (`each`, `pushCircle`); Jungbäume nur für Fahrzeuge (`each(…, soft)`), umgefahrene Stämme `dead`, `src/removeIdx/revive/treeAt/trunk` (V16i, `TREEHIT`); Bäume kippen auch im Wald (`FOREST.retilt`, `t.tilt`) und im Kronenmodell (`RATSCHER.treeRecs`) |
| `VILLAGE` | world/village.js | V16e Ratscher nach Fotos: Fassaden-Shader auf den Wänden von `RATSCHER`, neu gebaute Dächer mit Überstand, Schornsteine, Fensterlicht (`bld`, `byId`, `ST`, `night()`, `U`) |
| `VPROPS` | world/village_props.js | V16e Ortsmitte: alte Schule mit Dachreiter und Uhr, Dorflinde, Brunnen, Bushaltestelle, Laternen, Ortsnamen (`place`), Geometrie-Baukasten (`kit`) |
| `VNEAR` | world/village_near.js | V16e Nahdetails je 80-m-Zelle, nach Entfernung geladen und verworfen: Zäune, Hecken, Blumenkästen, Tonnen, Holzstapel, Türlampen (`state()`) |
| `VEH`, `VSND`, `MMAP` | vehicles/ | Fahrzeuge (`VEH.add(spec, model)`, `enter/exit/goTo/place/state/follow/reset`, Kameras, Licht, HUD); Fahrzeugtöne; Karte beim Fahren |
| `SITEPLAN`, `PLANNER` | world/siteplan.js, pavilion/plan.js | Draufsicht (Gebäude verschieben, Zäune), Möbel planen, Plan veröffentlichen |
| `GAME` | boot/boot.js | Test- und Steuer-API: `go(spot)`, `view(x,y,z,yaw,pitch)`, `step`, `shot`, `setMode`, `setPhase`, `setVariant` … |
| `HAEUSER`, `HHEUTE`, `HGAST` | haeuser/ | Häuser von Ratscher von innen im normalen Spiel (V18p): Tür über `KERN.act` („Hineingehen · E“), Einrichtung der Zombie-Nacht (`ZINNEN.mount(id, {look, still: true})`), Stil „heute“ (`HHEUTE`), Dorfbewohner zu Hause (`HGAST`, liest `DLIFE`), Fülllicht `haeuser:fill` (geliehen, Priorität 0); `pav-haeuser-v1`, `pav-haeuser-hinweis`; Ereignisse `haeuser:enter`, `haeuser:leave` (`docs/features/haeuser.md`) |
| `LINNEN`, `LIPLAN`, `LIMARKT`, `LIBAU`, `LIHAUS` | laeden/innen*.js | Läden von innen (V18p): Schiebetüren nach Öffnungszeiten, Räume beim Näherkommen gebaut (unbeleuchtet, Licht eingebacken; höchstens 2 Läden, Telefon 1 und ≤ 120 000 Dreiecke), Haken in `laeden/laeden.js` nur mit `LAEDEN.ownLeaves`; `?noinnen` (`docs/features/laeden-innen.md`) |
| `WWALD` | weltwald/weltwald.js | Wald und Bäume der Region (V19j): 400-m-Zellen wie `GEB.Z` (`viz3/extra/welt-wald/dist/weltwald/z/`, 8 Byte je Baum, aus `tools/weltwald/baeume.py`), um die Kamera neu gefüllte Instanz-Meshes in drei Bändern (nah 3D, Mitte gröber, Karten aus einem Atlas mit Ratschers Programm der fernen Bäume); Modelle, Materialien und Programme der Klinge über `FOREST.kit()` und die Laubbaum-Arten von `TREES` (Schatten über `TREES.oakA.depth`); Stämme als `pushOut`-Anbieter (Rang 14); `WWALD.status()`, `WWALD.settled()`, `WWALD.trunkList(n)`; `?nowald`. |
| `STADTGRUEN`, `SGREGELN` | stadtgruen/ | Straßenbäume und Grün (V18w): Gebiete `schleusingen` (solange `SCHL` bereit ist) und `ratscher` (nahe der L 1625); Daten `viz3/extra/stadtgruen/dist/stadtgruen/{baeume,ratscher}.json` aus `tools/stadtgruen/{fetch,build}.py`; Stämme als `pushOut`-Anbieter (Rang 14); Ereignis `stadtgruen:ready`; `?nostadtgruen`; `SGREGELN` rein (Jahreszeit, Tönung, Abstände) (`docs/features/stadtgruen.md`) |
| `SINNEN`, `SIPLAN`, `SILADEN` | schleusingen/ | Häuser von Schleusingen von innen (V18q): `SIPLAN` (rein) macht aus einem Gebäude von `welt/schleusingen.js` einen Datensatz wie `VILLAGE.bld` (Nummern ab 900000, Regeln, Art, Stil, Treppenhaus und Wohnungen, Verkaufsraum), `SILADEN` (rein) die Läden hinter den Schildern, `SINNEN` den Index in Scheiben, die Türen als Quelle von `HAEUSER` (`HAEUSER.addSource`) und des Baukastens (`ZIPLAN.source`, `room.own`), Läden über `LINNEN.drawPlan`; Ort-Anbieter Vorrang 96; Ereignis `schleusingen-innen:ready`; Aktionen `si:zu:<id>:<i>`, `si:personal:<id>`, `si:geschlossen`; Szene `schleusingen-innen` (`docs/features/schleusingen-innen.md`) |
| `OEFFNUNG`, `WAREN`, `GELD`, `INVENTAR`, `OEFFENTLICH` | einkauf/ | Einkaufen und Öffnungszeiten (V18v): Öffnungszeiten aller Läden und öffentlichen Gebäude, Waren mit Preis, die Geldbörse des freien Spiels (im Grenzland das Geld des Modus), das Inventar mit Fenster; öffentliche Gebäude mit Personal und Möglichkeiten (`docs/features/laeden-leben.md`) |
| `LLPLAN`, `LLEBEN`, `LKAUF`, `WBILD`, `MUSEUM`, `KIRCHE` | laeden/ | Läden belebt (V18v): Kassierer, Theken, Kunden nach Stunde und Wochentag, nur im Laden, den man betritt; Kassieren; Packungen als Atlas; das Museum in der Bertholdsburg, St. Johannis von innen |
| `FASSADE`, `FAUDIT` | fassade/ | Gebäude von außen plausibel (V18v): Prüfung `FASSADE.audit(ort)` (Türen, Fenster, Durchgänge, Höfe), Türen, Fenster an freien Brandwänden, Durchgänge in Höfe, Stufen; Aussehen je Gebäude über `fassade/ansicht.json` oder `FASSADE.ansicht(key, look)` (`docs/features/gebaeude.md`); `?nofassade` zeigt den alten Stand |
| `VOEGEL` | tiere/voegel.js | Vögel (V18v): Tauben am Markt, Spatzen, Krähen, Schwalben im Sommer, Starenschwärme im Herbst – überall, nah am Spieler |
| `NETZ`, `NETZLOGIK`, `NETZRAUM`, `NAVATAR`, `NVERSTECK`, `NETZUI` | netz/ | Zusammen spielen über das Internet (Stufe 1, Mehrspieler-Chat 17.11.2026): Raum mit Code und Link `?zusammen=CODE` (Trystero über Nostr wie die Zombie-Nacht, `?lokal=1` über einen BroadcastChannel für die Tests), die anderen als Avatar mit Namen in ihrer Farbe (`GLFIG`-Figuren unter Einträgen `netz_<pid>` in `GLDATA.CAST`/`KLEID`, jedes Bild gestellt), das Fahrzeug, das einer fährt, die Uhr des Gastgebers, Zeigen (G, mittlere Maustaste), Gesten, „Hin“ zum Mitspieler, Verstecken im Dorf; das eigene Avatar auf `AVATAR` (die Leute der Straßen als eigene Figur, Kleidung von `GLFIG.dress`). Reiner Teil `NETZLOGIK` (Unit-Test `test/unit/netz.test.mjs`), Browser-Test `test/mehrspieler.py`; `docs/features/mehrspieler.md` |
| `GLRUF`, `GLRUFDATA`, `GLJOBS`, `GLJOBSDATA`, `GLLINIEN`, `GLLDATA`, `GLRAST`, `GLALLTAG`, `GLALDATA`, `GLFESTE`, `GLFDATA` | grenzland/ | Grenzland, Kapitel 2 Etappe 1 (V18v): Ruf je Ort und Gerede, Nebenjobs und Nebenquests; Verkehr mit Ziel und Begegnungen; die Leute nach Uhrzeit und die Feste (`docs/features/grenzland-ruf.md`, `-strasse.md`, `-alltag.md`) |

## 7 Assets

- Ordner in `dist/`: `tex/ hdri/ models/ grass/ chars/ snd/ sky/ gi/ pano/ geo/ tree/ img/` + `sv*.png`, `plan.json`, `tour.mp4`.
- Der Build schreibt die Manifeste inline in die Seite (`window.TEXMAN, HDRIMAN, MODELMAN, SNDMAN, SVMAN(_B), VOICEMAN, PANOMAN, SKYMAN,
  CHARMAN, PLAYERMAN, GIMAN_A/_B, MUSICMAN, GEOMAN`) und speichert sie in `viz3/manifests.json` (Schnell-Build ohne Originale).
- Bilder der glTF-Modelle stecken als Data-URI im JSON (ein Artefakt-Stand darf höchstens 511 Dateien haben).
- Erzeugt von Werkzeugen, nicht vom Build: `gi/` (test/gi.py), `sv*.png` (test/bake.py), `time/skydata.js` (tools/nightsky/mk_sky.py).
  Nur noch Bestand auf `gh-pages`, nicht mehr gepflegt (Falko, 22.10.2026; Skripte entfernt): Galeriebilder `img/*.jpg`, 360°-Bilder `pano/`, Raumführung `tour.mp4`.
- Neue Quelle mit Namensnennung: Zeile in `viz3/buildlib/credits.py` (Töne: `assets/snd/CREDITS.md`).
- **Kleine Dateien eines Themas** (seit 23.10.2026): `viz3/extra/<thema>/dist/**` kopiert der Build nach `dist/`,
  `viz3/extra/<thema>/manifest.json` wird in die Manifeste gemischt (`credits_add` kommt in die Quellenliste),
  `viz3/extra/<thema>/tests.txt` nennt die Browser-Tests des Themas (Branch-CI `feat.yml`, Themen-Tests im Prüfpaket) – `viz3/extra/README.md`.

## 8 Gespeichert im Browser (localStorage, nur über `SAVE`)

Seit dem Umbau (Phase 0) geht jeder gespeicherte Wert über **`SAVE`** (`core/save.js`, erstes Modul): Verzeichnis aller Schlüssel mit
Besitzer, Art und Standardwert, Lesen ohne Ausnahme (kaputte Werte → Standard, vermerkt in `SAVE.problems`), Schreiben ohne Ausnahme
(volle oder gesperrte Ablage → Wert nur für diesen Besuch), kleine Umzüge beim Lesen (`migrate`), Testhaken `SAVE.keys/dump/load`.
Neue Werte: in `core/save.js` eintragen und mit `SAVE.get/set` (typisiert) bzw. `SAVE.raw/setRaw` (eigenes Textformat) benutzen;
„Neu“-Hinweise mit `SAVE.once('pav-…')`. Test `test/savefuzz.py`: alle Schlüssel mit Unsinn belegt – die Seite muss trotzdem starten.

| Schlüssel | Inhalt |
|---|---|
| `pav-tier` | Grafikstufe (hoch/mittel/schnell) |
| `pav-bewuchs-v1` | Gras und Blumen in 3D (voll/einfach/aus; Menü → Einstellungen → Grafik) |
| `pav-schatten-v1` | Schatten in der Ferne (auto/an/aus; Menü → Einstellungen → Grafik; `foto/schatten.js`) |
| `pav-light2` | Lichtmodus (auto/day/gold/dusk/night) |
| `pav-variant`, `pav-facade`, `pav-style`, `pav-layout`, `pav-site`, `pav-plan-ts` | Entwurf: Variante, Fassade, Innenstil, Möbel, Gebäude/Zäune, Stand des veröffentlichten Plans |
| `pav-gh-token` | GitHub-Schlüssel des Eigentümers zum Veröffentlichen des Plans (nur in seinem Browser, nie im Repo) |
| `pav-view`, `pav-fig`, `pav-lock`, `pav-sound`, `pav-wpcard`, `pav-clean` | Kamera (Figur/Augen), Spielfigur, Mausfang, Ton, Werkstück-Karte, freie Sicht (Anzeigen aus) |
| `pav-clock-v1`, `pav-dn-v1` | Spielzeit und Tempo; Kalender (Tag 1 = Datum) |
| `pav-quests-v1`, `pav-werk-v1`, `pav-gear-v1` | Aufgaben, Werkstatt-Spiel, Schutzausrüstung |
| `pav-veh-v1` | Fahrzeuge: Standort und Richtung je Fahrzeug, Frontlader, Lichtmodus (auto/an/aus) |
| `pav-fell-v1` | Fällen (V16c2): Forstkiste genommen, Bäume in Arbeit/gefällt mit Schnittmaßen und Lage, Holzliste |
| `pav-trailer-v1`, `pav-holz-v1` | Holz (V16d): Anhänger (Lage, angekuppelt); Stämme (wo, Lage), Säge, Bretter mit Feuchte, Stapel, Trockenschrank |
| `pav-dorf-v1` | Dorfleben (V16h): Stand der Aufgabe „Freitagabend in der alten Schule“, Besuche, Kartenspiel |
| `pav-trees-v1` | umgefahrene Bäume (V16i): Lage, Richtung, Winkel |
| `pav-amt-v1` | Ortsvorsteher (V16i): Abschnitt der Wahl, Meinungen je Person, Versprechen, Unterschriften, Aufgaben, Anliegen, Beschlüsse |
| `pav-gplan-v1` | Gartenplaner (V16n): `{ v, items: [{ id, x, y, jahr }], show, age, month, hour }` – geplante Pflanzen, Anzeige im Garten, Alter, Schatten-Monat/-Stunde |
| `pav-stil-v1` | Einrichtung der Gartengebäude (V16o): `{ v: 1, h: { bungalow|atelier|wohnwagen: { s: Stil, a: Akzent } }, x: { atelier: { sofa, bowls, fired, pic, motif }, wohnwagen: { bed } } }` |
| `pav-garage-v1` | Alte Garage (V16q): Tore, Rasenmäher (Ort, Richtung, Tank), Kanister (Ort, Inhalt), Aggregat-Tank, Licht, gemähter Rasen (Raster 0,25 m, Stunden seit dem Mähen, Streifenrichtung, lauflängenkodiert) |
| `pav-tasks-v1` | Aufgaben als Daten (`core/tasks.js`): `{ v: 1, t: { id: { st: 'läuft' \| 'erledigt', i } } }` |
| `pav-v14`, `pav-v15`, `pav-v15b`, `pav-v16a`, `pav-v16b`, `pav-v16c`, `pav-v16c2`, `pav-v16d`, `pav-v16e` | „Neu in …“-Hinweise schon gezeigt (`SAVE.once`) |
| `pav-loadlog`, `pav-texlevel` | Ladeprotokoll des letzten Versuchs; halbe Texturen nach abgebrochenem Laden am Telefon |
| `pav-stufe-v1` | Gemessene Grafikstufe dieses Rechners (`boot/laden_stufe.js`): `{ tier, ms, at, gl, dpr, px }`, gilt 14 Tage (hoch) bzw. 3 Tage; `?stufe=neu` misst neu |
| `pav-haeuser-v1`, `pav-haeuser-hinweis` | Häuser von innen (V18p): das Haus, in dem gespeichert wurde, und der Platz vor seiner Tür (nach dem Laden steht man dort); Hinweis „Ausgedacht“ schon gezeigt; seit V18q auch die Häuser von Schleusingen (Nummern ab 900000) |
| `pav-schl-innen-hinweis` | Häuser von Schleusingen von innen (V18q): Hinweis „Ausgedacht“ schon gezeigt |
| `pav-geld-v1`, `pav-inventar-v1` | Geldbörse und Inventar des Einkaufs (V18v, `einkauf/`) |
| `pav-gl-ruf-v1`, `pav-gl-jobs-v1` | Grenzland: der Ruf je Ort und die erledigten Nebenjobs und -quests (V18v) |
| `pav-netz-v1`, `pav-netz-raum` | Zusammen spielen (netz/): `{ v: 1, pid, name, av }` – die Kennung dieses Browsers, der Name für die anderen und der Plan des Avatars (`NETZLOGIK.avClean`); `{ v: 1, code, role, t, uhr }` – der offene Raum, solange man drin ist (Neu laden innerhalb von 15 Minuten geht zurück hinein; `uhr` die eigene Uhr eines Gastes für danach) |

Neue Schlüssel: Präfix `pav-`, Versionssuffix bei Spielständen (`-v1`), in `core/save.js` und hier eintragen.

## 9 Modulkarte

Reihenfolge und Kurzbeschreibung: `viz3/src/modules.txt`. Ordner:

- `core/` – three.js, Renderer, Szene, Kamera, Lader, Material-Erweiterung, Geometrie-Helfer mit Kollision, Materialien
- `pavilion/` – der geplante Pavillon: `house_base` (Maße, Wand-/Fenster-Helfer), `house_common`, `house_tower` (Variante A),
  `house_ladder` (B), Innenausbau, Bauphasen/Kosten, Möbelplanung, Fassade, Stil, Variantenwechsel
- `garden/` – Grundstück: Bach, Himmel/Sonne/Boden (`env`), je Bestandsgebäude eine Datei (carport, holzhaus, greenhouse, bungalow,
  washhouse) mit Einrichtung (`garten_kit`, `garten_in`), Huberts Hof (`hof_hubert`, `hof_auto`), Werkstattgebäude, Zäune, Bäume, Gras, Werkstattlicht
- `render/` – Pipeline, Stimmungen, Zusammenfassen statischer Meshes, Leistungstest, Panoramen
- `game/` – begehbares Modell (`walkable`: Spielerzustand `P`, Bauphasen, Laufflächen und Kollision im Raster, Boden, Türen), Spieler
  (`player`: Blickpunkte, Ortsname, `go`, Springen, Haltungen), Kamera (`camera`: alle Ansichten, Schulterkamera ohne Wanddurchblick,
  `resize`), Eingabe (`input`), Schleife (`game`: `frame`, Physik des Gehens) – bis Phase 1 eine Datei `game.js` –; Aktionen/Inventar,
  Haus (Schalter, Ofen, Sitzen), Aufgaben, HUD, Spielfigur
- `jetpack/` – der Jetpack (`JET`, V18s, `docs/features/jetpack.md`): anlegen, fliegen über Haken J1 in `game/game.js` `physics()`, Überblick mit Ortsnamen, Zielflug zu den Orten
- `navi/` – der Autopilot im Auto (`NAVI`, V18t, `docs/features/navi.md`): Ziel im Fahrzeugfeld, Graph über `ROADS.ways` und `FAHRT.data.ways`, fährt über `VEH.auto`
- `karte/` – Karte, Ortsanzeige und Ziel (`KARTE`, `docs/features/karte.md`): kleine Karte (K), große Karte mit Suche (Shift+K), Straße · Ort · Kreis oben links, Ziel als `KERN.spot('kartenziel')` für `JET.flyTo` und `NAVI.go`; Ortsverzeichnis `karte/orte.json` (Wikidata, `tools/karte/`), Luftbild aus den Kachelsätzen; gespeichert `pav-karte-v1`
- `audio/` – Ton-Engine (Aufnahmen, Synthese, Atmosphäre, Stimmen), Musik (Klavier, Platten, Ukulele)
- `npc/` – Nachbarn und Ziegen, echte Figuren, Tagesrhythmus, Tagesablauf (`life`)
- `dorf/` – Dorfleben (Kalender, Texte, Dorfbewohner, Schule, Feuer)
- `welt/` – Kachelwelt um die Kamera, Schleusingen
- `strassen/` – Straßen (feat/strassen): Stile und Raster der Straßenkarte (`strassen_stil`, rein), Daten (`strassen_daten`), Karte
  des Fensters jenseits des Quadrats (`strassen_karte`), Modelle (`strassen_modelle`, rein) und Ausstattung je Zelle (`strassen`)
- `amt/` – Ortsvorsteher: Daten, Logik, Dinge im Dorf, Spiel und Oberfläche
- `world/` – Draufsicht/Planen, Umgebung Ratscher, Straßen und Wege (`roads`), Wald an der Klinge (`forest`), Fällen (`fell`, V16c2), das Dorf nach Fotos (`village`, `village_props`, `village_near`),
  Kollision mit der Umgebung (`worldcol`), Bäume, die Fahrzeugen nachgeben (`treehit`)
- `entwurf/` – ganze Gärten für jedes Grundstück (`ENTWURF`, 28.12.2026, `docs/features/entwurf.md`): reine Rechnung für den allgemeinen Planer, **nicht** in `modules.txt`, diese Seite lädt sie nicht
- `time/` – Uhr, Sterndaten, Tag und Nacht
- `bewuchs/` – Bewuchs in 3D (feat/bewuchs, `docs/features/bewuchs.md`): Halme in drei Ringen um die Kamera (`bw_halm`, `BWHALM`), Wildblumen auf
  denselben Kacheln (`bw_blume`, `BWBLUME`), das Jahr je Flächenart (`bw_phaeno`, `BWPHAENO`, rein), was wo wächst (`bw_karte`, `BWKARTE`),
  die Arten des Hilfs-Agenten `bewuchs-pflanzen` (`bw_arten`, `BWARTEN`, rein), blühende Wiesen in der Ferne im Bodenshader (`bw_ferne`,
  `BWFERNE`, Haken `bwFar` in `world/roads.js`), Stufe, Tag und Mähen (`bewuchs`, `BEWUCHS`)
- `foto/` – Bildqualität (feat/fotorealismus, `docs/features/fotorealismus.md`): die Shader-Seite der Schattenzonen (`schatten_glsl`, lädt gleich nach
  `core/head.js`, vor `core/assets.js`), die Kacheln und wer Schatten wirft (`schatten`, `SCHATTEN`), die Luft (`luft`, `LUFT`)
- `werk/` – Schutzausrüstung, Werkstatt-Spiel, Werkstatt-Fenster; Holz vom Stamm zum Brett (`holz`, `holz_saw`, `holz_dry`, V16d);
  Rückewinde und Kran (`winde`, `kran`)
- `boot/` – Start; `laden_*.js` (natur-laden): wo die Startzeit bleibt (`LADEZEIT`), gemerkte Grafikstufe (`LADESTUFE`), Bilder neben der Seite entpacken
  (`LADEBILDER`), Schatten- und Bildprogramme vorab (`LADESHADER`), Netze in einem Zug (`LADENETZE`), runde Kästen (`laden_rundbox`, Alias in `build.py`),
  Ergebnisse früherer Besuche (`LADEVORRAT`)
- `vehicles/` – Fahrzeug-Kern (`vehicle`: Physik, Ein-/Aussteigen, Kameras, Licht, HUD), Töne (`vsound`), Auto (`car`), Traktor mit Frontlader (`tractor`), Rungenanhänger (`trailer`, V16d), Karte beim Fahren (`minimap`)

## 10 Leistung (gemessen, SwiftShader-Test, test/prof.py, test/leistung.py)

- Spiel-Logik pro Frame (alle TICKS zusammen) < 0,5 ms; teuerster Posten die GI-Mischung während eines Übergangs (≈ 0,2 ms) und die Spielfigur.
- Szene (V17f) ≈ 2050 Meshes, ≈ 156 Shader-Programme, ≈ 410 Texturen, JS-Heap ≈ 150 MB. Kosten liegen auf der GPU (Draw-Calls, Dreiecke,
  Schattenkarte, AO).
- Regeln: in TICKS nichts pro Frame allozieren, Arbeit drosseln (Zeitakkumulator), nur bei echter Änderung `markDirty()` – und nur
  `markDirty(true)` (neue Sonnen-Schattenkarte, so teuer wie ein Bild der ganzen Szene), wenn sich ein Schattenwerfer bewegt hat; Figuren
  werfen in ihre eigene kleine Karte (`FIGSHADOW`, `npc/npc_real.js`); große Rechnungen in Teilen über mehrere Frames (Beispiel `giMix`);
  neue statische Geometrie vor `render/zmerge.js` einhängen oder selbst zusammenfassen (InstancedMesh, `BufferGeometryUtils.mergeGeometries`,
  Beispiel `mergeParts` in `vehicles/car.js`).
- **V17g (Falko 3.11.2026: „ruckelt auch am Rechner“)** – gefunden mit `window.DIRTY` (Getter/Setter mit Aufrufstapel: wer fordert Bild und
  Schatten an) und einer Zählung je Draw-Call (`renderBufferDirect`):
  - **Schattenkarte**: der Tag-Nacht-Lauf (`time/daynight.js`) verlangte eine neue bei jedem 0,12° der Sonne – bei der Spieluhr ~1,5-mal je
    Sekunde, auch im Stehen; jetzt erst nach 0,5° (Sonne über 25°), 0,3° (10–25°), 0,15° (tiefer); das Licht dreht sofort, die Karte behält
    ihre Matrix. Der Schattenkasten (`garden/env.js` `sunFollow`) folgt nicht mehr im 4-m-Raster, sondern einem Punkt 6 m voraus (Fahrzeuge:
    ihrem Vorauspunkt) erst, wenn der eine halbe Kastenhälfte (8 m) von der Mitte weg ist; beim Fahren ab 65 km/h ein größerer Kasten (±32 m).
    Ausrüstung der Spielfigur wirft nicht in die Sonnenkarte, das Ein-/Ausblenden der Figur verlangt keine. Gemessen (Probe, 218 m Weg):
    185 → 60 neue Karten, im Stehen 15 → 4 je 10 s.
  - **Schattenpass grob**: `VEG.shadowLOD` (um `R.shadowMap.render`, `core/assets.js`) zeigt beim Zeichnen der Karte die mittlere Stufe jeder
    Baumzelle; Farne werfen keinen Schatten; Teile unter 8 cm auch nicht. Gartentor: 880 k → 350 k Dreiecke je Karte.
  - **Detailstufen** (`VEG.add({ ms: [nah, …, fern], d: [m, …], sh })`, eine Stufe sichtbar; Plan- und Modellansicht höchstens die zweite):
    EZ-Tree-Rinde in drei Stufen aus den Ringen des vollen Modells (`barkLOD`, `garden/trees.js`; dafür merkt `eztree/tree.js` je Ast
    `branchMeta`): voll bis 30 m, ohne Zweige mit halben Ringen/Seiten bis 110 m (Welt-Bäume 90 m), nur Stamm und Hauptäste dahinter; Kronen
    voll / ein Drittel / ein Sechstel der Karten (`treeLeafLevels`). Die Welt-Bäume um den Garten (`world/ratscher.js`) in 32-m-Zellen statt
    einem Mesh je Art (das wurde vom Anger aus ganz gezeichnet), die Kartenansicht blendet ihre Gruppe `S.midG` aus. glTF-Tanne und
    -Apfelbäume: `instanceVariants(…, { lod: { match, keep, grow, d }, partD: [match, d] })`. Rasen: `userData.thin [22, 40]` – halb so viele
    Büschel einer Zelle ab 22 m, ein Viertel ab 40 m (`im.count`; Mähen und Fußabdrücke zählen alle Instanzen über `e.pos`).
  - **Sichtweite kleiner Dinge** (`CULL`, `core/assets.js`): jedes Mesh unter 4 m Durchmesser bekommt 240 × Radius (Telefon 170, mindestens
    20 m, Leuchtendes ×4, mit dem Sichtfeld skaliert); dahinter wechselt es auf Layer 29, den keine Kamera zeichnet – `visible` bleibt
    unberührt (Phasen, Varianten, Türen, Innenräume schalten weiter). Nur im Gehen; neue Meshes, wenn sich die Zahl der Geometrien ändert.
    Vom Anger: 1090 → 511 Draw-Calls. `GAME.shot()` ruft jetzt `VEG.update` (wie `GAME.film` und die Bildschleife).
  - Falkos Auto (`vehicles/car.js`): feste Teile je Material zusammengefasst (141 → ~30 Draw-Calls).
  - Ruhebilder (Kamera steht, Figuren gehen): so oft wie die Karte bewegte Bilder schafft (Stufe 0: alle 33 ms, 1: 45, 2: 60, sonst 90 ms –
    vorher höchstens alle 90 ms, Hubert ging ruckend); Autos und Fußgänger des Verkehrs fordern nur Bilder an, wenn sie nah oder voraus
    sind. Die Bewegungsstufe (`MOTION.level`) verdoppelt die Wartezeit vor dem nächsten Hochschalten (bis 60 s), wenn es binnen 4 s
    zurückging (sie pendelte, jeder Wechsel ein neues Render-Target).
  - Nach Grafikstufe (`applyTier`, `render/render.js`): „mittel“ Sonnenkarte 2048², Stufen- und Rasenabstände ×0,8, Sichtweite kleiner
    Dinge ×0,75; „schnell“ 1024², ×0,6, ×0,55 (Falkos Laptop mit Intel UHD 620 landet auf „mittel“ oder „schnell“). Die Einträge von
    `CULL` stehen in einer WeakMap, nicht in `userData` (three kopiert `userData` beim Klonen über JSON – ein Verweis aufs Mesh dort
    warf „Converting circular structure to JSON“); ein Klon, der den Layer 29 mitbringt, bekommt beim nächsten Blick (alle 6 s) Layer 0.
  - Zum Vergleichen: `?nolod` (feinste Stufe überall, Rasen voll), `?nocull` (alles in jeder Entfernung). Test: `viz3/test/leistung.py`
    (Draw-Calls, Dreiecke, Schattenkarte an Gartentor, Huberts Hof, Anger; neue Schattenkarten im Stehen und auf ~140 m Weg; Thema
    `viz3/extra/leistung/tests.txt`).

## 11 Boden, Straßen, Fahrzeuge (V16b, V16b1)

- **Straßen**: `tools/geo/build_roads.py` liest die OSM-Wege (`<repo>/geo`, Originale), klassifiziert sie (Art: motorway, main, county, street,
  lane, service, track, path, foot; Belag: asphalt, concrete, paving, gravel, ground, grass; Breite; Brücke), vereinfacht sie und schreibt
  `geo/out/pub/roads.b64.json` + den Eintrag `roads` in `geo.json` (→ `dist/geo/`, `manifests.json` `geoman.roads`). Im modellierten Grundstück
  (Zone x −50…42, y −52…48) gelten statt OSM der modellierte Feldweg und ein Verbindungsweg mit Brücke über den Bach (dort im Skript erklärt).
  Route `routes.klinge`: Garten → Anger → Geisenhöhner Weg → Feldweg über die L 1625 → Waldrand → Untere Klinge.
- **Straßenkarte** (`world/roads.js`, beim Laden gerastert, 1,25 m/px bzw. 2 m auf Telefonen): R Abstand zum Straßenrand, G Art×8+Belag,
  B seitlicher Versatz zur Mittellinie, A Phase der Leitlinie (18 m). Die Boden-Shader holen sich `ROADS.shader(sh)` (Uniforms + GLSL) und rufen
  `landDetail(p, farbe, abstand)` (Luftbild entdunstet, helle kalte Flächen wie Acker/Schotter gedämpft und wärmer – `landHi`, auch für
  die modellierten Felder in garden/env.js –, Gras-/Erdkorn aus Detailtexturen in der Nähe) und `roadShade(p, farbe, abstand)` auf
  (Asphalt, Beton, Pflaster, Schotter, Fahrspuren, Bankett, Markierungen). Kein Straßen-Mesh: keine Z-Kämpfe, Kreuzungen fügen sich von selbst.
- **Straßen seit feat/strassen (13.11.2026, `docs/features/strassen.md`)**: die Karte kodiert G = Stil × 60 + Art × 6 + Belag und A = Meter
  längs modulo 36 (`strassen/strassen_stil.js`: Kodierung, Raster, vier Stile – freie Strecke, Überholverbot, Stadt, Dorf); `roadShade`
  zeichnet danach Markierung, Bankett, Bordstein, Rinne, Gehweg, Flickstellen, Risse und Nässe. Jenseits des Quadrats lesen die Kacheln
  dieselbe Art Karte für ein Fenster um den Beobachter (`strassen/strassen_karte.js` → `ROADS.W`). Was an den Straßen steht
  (Leitpfosten, Schutzplanken, Schilder, Laternen, Strommasten): `strassen/strassen.js`, je Zelle nahe dem Beobachter, Daten
  `dist/strassen/ausstattung.json` aus `viz3/extra/strassen/daten.py`.
  Runde 2 (13.11.2026): Straßendaten und Ausstattung kommen und gehen zur Laufzeit – `FAHRT.add(name, json, opts)` / `FAHRT.drop(name)`
  (`welt/fahrt.js`: das Raster hält (Weg, Teilstück)-Paare, Flächen `areas` mit eigenem Raster, `KERN.surface` auch auf Plätzen und
  Parkplätzen) und `STRDAT.add` / `STRDAT.drop`; in der Karte ist Art 9 eine niveaugleiche Fläche (Fußgängerzone, Platz, Parkplatz).
- **Fahrzeuge** (`vehicles/vehicle.js`): ein Fahrzeug = `VEH.add(spec, model)`. `model`: `g` (Gruppe, Ursprung am Boden unter dem Schwerpunkt,
  x rechts, y vorn), `body` (federnder Teil), `wheels` (`{x, y, r, steer, drive, piv, node}`), `lamps` (`head/tail/brake/rev`: Materialien mit
  Emission), optional `update(v, dt)` (Spielzeit), `key(k, down)`, `save()/load(a)`, `beam` (Lichtquelle lokal). `spec`: Masse, Trägheit, Achsabstände `a/b`,
  Spur, Schwerpunkthöhe, Radradius, Reifensteifigkeit `Cf/Cr`, Haftung, Lenkung (`steerMax`, `steerV`), Motor (`eng.curve` Nm über U/min),
  Gänge, Bremsen, Luftwiderstand, Kasten für Kollisionen (`box`), Augenpunkt (`eye`), Tür (`door`), Kamera, Ton (`petrol`/`diesel`), `home()`.
  Physik 120 Hz (Einspurmodell, Reibkreis je Achse, Automatik ohne Pendeln: hoch nur in einen Gang über der Rückschaltdrehzahl und solange er zieht, zurück erst nach 1,2 s im Gang), Boden aus `ROADS.groundAt`/`ROADS.at`, Kollision mit `WCOL`, `COL`, Fahrzeugen,
  Nachbarn und Huberts Traktor. Kamera: `VEH.applyCam` (aus `applyCam`, `game/camera.js`), Nachführen in Spielzeit (`camTick`). Licht: ein SpotLight für das
  nächste Fahrzeug mit Licht an. Haken in `game/walkable.js` (`groundZ`, Gehgrenzen `walkBounds`, Kollision des Gehenden), `game/camera.js` (Kamera) und `game/game.js`
  (Schattenkasten, Ortsnamen); in `game/play.js`: Sitzart `drive`; in `npc/npc.js`: Huberts Traktor wartet, wenn ein Fahrzeug im Weg steht.
  Karte beim Fahren (`vehicles/minimap.js`): 2D-Canvas `#vmap`, Fahrtrichtung oben, Wege nach Art, Route zur Klinge, 10 Hz nur beim Fahren.
- **Detailtexturen der Böden** (`core/detail.js`, V16b1): `DETAIL.tex` ist *ein* `DataArrayTexture` mit allen Kachel-Detailtexturen
  (Ebenen `lawn`, `lawn2`, `gravel`, `forestfloor`, `asphalt`, `needles`, `mossfloor`; 1024 px auf „hoch“, sonst 512, mit Mipmaps), Index über
  `DETAIL.L[name]`. Bis die Bilder geladen sind, liegt ein graues Platzhalter-Array darin. Im Shader: `uniform highp sampler2DArray tDet;`
  und `texture(tDet, vec3(uv, Ebene))` (Straßen-GLSL: `rdTex(ebene, p, kachel, dx, dy)` mit `textureGrad`). Neue Bodentextur: Namen in
  `DETAIL.NAMES` ergänzen, kein neuer Sampler.
- **LOADLOG** (`core/assets.js`, V16b4): Ladeprotokoll – `note(text)` (Schritt mit Zeit; gleiche Art höchstens einmal je Sekunde), `err(e)`, `end()`; steht während des Ladens in `localStorage` (`pav-loadlog`, `open: true`). Brach ein Versuch ab (Absturz, Hänger), kennt der nächste ihn als `LOADLOG.prev`; `boot.js` zeigt unter der Ladeanzeige (`#loadinfo`) die Sekunden, den abgebrochenen Schritt und nach 25 s bzw. mit `?diag=1` die letzten Schritte. Die `whenLoaded`-Rückrufe laufen seit V16b4 einzeln mit Atempause (`flushLoaded`, Zähler „Modell wird aufgebaut … k von n“); was während des Aufbaus registriert wird, läuft wie bisher sofort. `compileShown` übersetzt je Material ein Objekt, in Portionen von 3 neuen Programmen (ohne `KHR_parallel_shader_compile`: eines), und wartet dazwischen per Abfrage, Anzeige „Shader k von n“ (gezählt nach Materialien) – vorher blockierte `compile()` der ganzen Szene die Seite, bis der GPU-Prozess alles übernommen hatte. `prepareGPU` nimmt auf allen Geräten den sparsamen Weg (`RENDER.lite`; `?prep=full` zum Vergleich).
- **Texturen auf Mobilgeräten** (`core/assets.js`, V16b6): `TEXHALF.level` – 0 Rechner, 1 Telefon/Tablet (jedes Bild ab 512 px halb so groß), 2 nach einem abgebrochenen Ladeversuch auf Stufe 1 (ab 512 px ein Viertel, ab 256 px halb; gemerkt in `pav-texlevel`, das Ladeprotokoll speichert `tex`). Verkleinert wird beim Laden: `THREE.ImageLoader.load` (alle `TextureLoader`-Bilder außer `gi/`, `pano/`, `img/`, `sv*.png`) und die glTF-Bilder in `gltfDataURIs` – das Bild wird in eine Canvas gezeichnet, das Original freigegeben. Pixeldaten-Leser (`svLoad`, `giImg`) laden mit `new Image()` und bleiben unberührt. `?tex=full|half|quarter` erzwingt eine Stufe.
- **Fehlerbericht** (Umbau, Plan Phase 2): Menü → Hilfe → „Fehlerbericht“ und auf dem Ladebildschirm „Bericht“ neben „Protokoll“ (`boot/report.js`, `REPORT`): Stand (`window.PAV_BUILD` aus `build.py`: Commit, Bauzeit), Gerät, Bildschirm, Grafik (`GLINFO`), Stufe, halbe Texturen, Ort, Fehler, Ladeprotokoll dieses und eines abgebrochenen letzten Versuchs, Namen der gespeicherten Schlüssel (keine Inhalte). Kopieren (für den Chat) oder als vorausgefüllte GitHub-Meldung. Test: `test/report.py`.
- **Fehler zur Laufzeit** (V16b5): Ein Fehler in einem Bild beendet die Schleife nicht mehr (`game/game.js` `frame` → `frame0` in `try`, dasselbe höchstens alle 5 s gemeldet über `reportError`). Der erste Fehlerhandler aus `build.py` zeigt „Das 3D-Modell konnte nicht geladen werden“ nur noch während des Ladens (`window.PAV_LOADED` setzt `hideLoading`); danach nennt `boot.js` den Fehler höchstens alle 30 s als kurzen Hinweis, `LOADLOG.err` schreibt ihn nach `pav-loadlog` (`errs`). `core/assets.js` verwirft nicht endliche Werte an `AudioParam` (`setTargetAtTime`, `setValueAtTime`, Rampen, `value`) statt zu werfen. `vehicles/vehicle.js` setzt ein Fahrzeug mit NaN/unendlichem Zustand auf den letzten guten zurück (`sane`), `circBox`/`sat` werten NaN als „kein Treffer“. `WCOL.removeTree` nimmt einen gefällten Stamm aus seiner Zelle (bis V16b5 NaN – der Absturz nach dem Fällen). Test: `test/fellcrash.py`.
- **GLINFO** (`render/render.js`, V16b2): Name des Renderers (`WEBGL_debug_renderer_info`), `soft` bei Software-Grafik (SwiftShader, „Basic Render Driver“, llvmpipe). `prepareGPU` nimmt dann sofort die Stufe „schnell“ und misst nicht (die Messung kostete dort Minuten); sonst entscheidet zuerst ein einzelnes Probebild (> 250 ms → „schnell“). Die Ladeanzeige nennt die drei Schritte (Shader, Texturen, Grafikkarte); `LM.onProgress` überschreibt sie nach dem Laden nicht mehr. Test: `test/softgl.py` (ohne Stufen-Voreinstellung).
- **Laden ohne Einfrieren** (V16b3): Während der Ladeanzeige zeichnet die Schleife (`game/game.js` `frame`) nichts. `prepareGPU`: `compileShown` (alle Programme über `compileAsync`, Fortschritt per `KHR_parallel_shader_compile`/`COMPLETION_STATUS_KHR` ohne Warten, „Shader k von n“; weiter erst, wenn 60 s nichts fertig wird), `uploadTextures` (einzeln mit `R.initTexture`, Pause alle 40 ms; Software-Grafik nur, was im ersten Bild liegt), dann das erste Bild (mit Grafikkarte wie bisher einmal ohne Culling). `LOAD.alive` = letzter Fortschritt (Dateien, Schritte); die Notbremse in `boot/boot.js` öffnet erst nach 2 min ohne Fortschritt. `LM.onLoad` zeigt „Modell wird aufgebaut …“ und ruft die `whenLoaded`-Rückrufe 40 ms später (`LOAD.finished` erst dann). Software-Grafik: Sonnenschatten 1024² mit PCF statt PCF-Soft.
- **GLCHECK** (`core/detail.js`): `GLCHECK.run(limit)` zählt nach dem Kompilieren die aktiven Sampler-Uniforms jedes Programms und meldet
  Programme, die nicht linken. `GLCHECK.guard()` läuft am Ende von `prepareGPU`: Erlaubt die GPU weniger Texturen, als ein Programm braucht,
  schaltet er auf `lite` (Bodenshader ohne Straßen- und Kornteil, `ROADS.shader` liefert `S.STUB`) und lässt die Materialien neu bauen –
  der Boden wird einfacher, verschwindet aber nicht.
- **Auto** (`vehicles/car.js`, V16b1): generischer Kombi in Logan-MCV-Proportionen (4473 × 1740 × 1640 mm, Radstand 2905), Karosserie als
  Profil-Extrusion (Unterteil, Fensterband, Dach), Teile vorn auf der gemessenen Frontfläche (`frontAt`), geteilte Hecktüren, Dachreling,
  Ladefläche `model.load` (`y0…y1`, `z`, halbe Breite, Höhe) für spätere Ladung (V16d).

## 11b Wald an der Klinge (V16c)

- **Bestand** (`world/forest.js`, `FOREST`): der Nordwest-Lappen des großen Walds südlich der L 1625 (`LOBE`, 16,8 ha, ALKIS „Nadelholz“),
  darin der vermutete Familienwald `CORE` (2,3 ha an der Wegekreuzung J). `world/ratscher.js` gibt die Bäume des Kronenhöhenmodells in diesem
  Lappen ab (`RATSCHER.forestCHM`, ~2300 herrschende Bäume) statt sie als Baumbilder zu zeichnen; dazwischen pflanzt das Modul den Rest
  (Raster 3,6 m mit Zufall, Höhen nach den gemessenen Nachbarn, Unterstand, Jungwuchs in Lücken) – deterministisch, ~9300 Bäume.
  Arten: Fichte (Kammfichte mit hängenden Zweigen), Lärche (licht, schlank), Kiefer (Spiegelrinde oben); je Art „Bestand/Rand/Jung“.
- **Modelle**: prozedural (Stamm mit Rinde, Quirle aus Nadelzweig-Karten aus `public/tree/fir_twig_color.png`, Totäste unten) in drei
  Stufen: nah (bis 34–44 m, Schatten), mittel (bis 140–175 m), fern (Kreuzkarten aus einem beim Laden gerenderten Atlas, Seiten- und
  Draufsicht). Übergänge mit Bildschirm-Dither über einige Meter; außerhalb ihres Bandes klappt eine Stufe ihre Ecken zusammen (kein Overdraw).
  Der Atlas wird erst gezeichnet, wenn Zweig- und Rindenbilder geladen sind (sonst schwarze Stämme ohne Nadeln). Radien: `LODS` je Grafikstufe.
- **Licht und Boden**: Kronenraster 2 m (`tCan`, Rohsummen in `S.cov`): unter den Kronen Nadelstreu mit Moosflecken (Ebenen `needles`,
  `mossfloor` im `DETAIL`-Array – kein eigener Sampler), außerhalb des Sonnenschatten-Kastens gedämpfte Sonne, Himmelslicht grün-braun
  getönt statt blau (`FOREST.LIGHT` im Geländeshader, `vShade` in den Baum-Shadern). In der Ferne übernimmt das Luftbild.
- **Jahreszeit**: Lärchen nach dem Spieldatum (`seasonOf`): frisches Grün ab Mitte April, gelb-golden ab Mitte Oktober, Nadelfall im
  November, kahl im Winter (`uSeas`; auch der Fernatlas wird neu gezeichnet).
- **Bodendeckung** nah an der Kamera: Farne, Stubben, liegendes Totholz (glTF, instanziert). Stämme sind Hindernisse (`WCOL`, `FOREST.trunks`).
  Ortsnamen „Die Klinge – Familienwald“ / „Wald an der Klinge“ (`FOREST.place` → `ROADS.place`), Wind und Vögel (`FOREST.amb` → `audio`).
- **Schnittstellen für das Fällen** (V16c2): `FOREST.model(m)` (Geometrie und Stammprofil `rAt`), `trunkR(t, z)` (Radius in Weltmetern),
  `soloMats(sp, U)` (Materialien für einen einzelnen Baum: Rinde unter `uCut` verborgen, Karten unter `uDelimb` weg), `patchSolo`, `hide(t)`
  (aus Instanzen, Fernkarte, Kollision und Kronenraster nehmen).
- **Fällen** (`world/fell.js`, `FELL`, V16c2): Forstkiste am Traktor (`fell:kit`: Forst-PSA in `GEAR` mit Feldern head/body/legs/feet/hands,
  Motorsäge in `PLAY.things.motorsaege`, Keile, Maßband, Kluppe), vom Förster markierte Bäume (`S.marked`, orange Striche), Ablauf je Baum
  `S.trees[id].st`: plan → Fallkerb (Sohle, Dach) → Splintschnitte → Warnruf → Fällschnitt als Stechschnitt (Bruchleiste ~1/10 Ø) → Keil →
  Warnruf → Halteband → fallen (`outcome`, `landing`: Richtung, Abweichung, Reißen, Sterne) → entasten → Stammfuß, Zopf → ablängen (Druckseite
  zuerst) → vermessen (`S.logs`: Länge, Mittendurchmesser, Festmeter, Güte). Der Stammfuß des Baums in Arbeit wird hier gebaut (Rinde,
  Schnittflächen mit Jahrringen, Fallkerbstück, Keil), der Rest ist das Waldmodell (`FOREST.soloMats`). Waldbuch mit Taste B, Maschinenfenster
  mit Zeichnung (`WUI.machine({ fig })`). Kleidung: Warnjacke, Schnittschutzhose, Stiefel und Handschuhe färben die eigene Kleidung der Figur
  nach Körperzonen um (`game/avatar.js` `wearZones`, Hautgewichte), der Helm ist ein eigenes Modell; von hinten (3. Person) zeigt die Säge am
  Schnitt (`cutSaw`). Speicher `pav-fell-v1`.

## 11c Holz: vom Stamm zum Brett (V16d)

- **Anhänger** (`vehicles/trailer.js`, `TRAILER`): Rungenanhänger mit Tandemachse (Ladefläche 4,4 × 2,0 m, vier Rungen je Seite, Stirngitter,
  Zugdeichsel mit Öse 4,1 m vor der Achsmitte, Stützfuß). Kein eigenes VEH-Fahrzeug: angekuppelt läuft die Achse auf einer Schleppkurve hinter
  dem Zugpendel des Traktors her (Deichsellänge bleibt, kein Querschlupf), Knickwinkel höchstens 75°; die Ladefläche stößt über
  `VEH.boxHits` an Wände, Stämme, Gartenobjekte und hält den Traktor zurück. Abgestellt ist sie ein Hindernis (`VEH.extra`), auch für Fußgänger.
  Masse und Ladung zieht der Traktor mit (`spec.tow` in `VEH.step`: Trägheit, Rollwiderstand, Hang, Auflaufbremse). Kuppeln mit K (Knopf am
  Tacho) oder zu Fuß an der Deichsel. `TRAILER.local(p)`, `TRAILER.slot(x, r)` (Querschnitt: ein Stamm rollt in die tiefste Lücke zwischen den
  Rungen), `TRAILER.cargo`/`cargoH` (von HOLZ gesetzt).
- **Stämme** (`werk/holz.js`, `HOLZ`): übernimmt die vermessenen Abschnitte aus `FELL.logs` (FELL blendet seine eigenen Stammstücke dann aus,
  `FELL.hideLogs`). Gezeichnet instanziert je Holzart (Rinde + Hirnholz, zwei Draw-Calls für alle Stämme; Form aus `iLog`: Radius unten/oben,
  Länge). Zustände: `ground` (Boden, auf anderen Stämmen, auf den Unterlegern im Holzlager nördlich der Säge), `fork`, `trailer`, `saw`,
  `sawn`. Gabel (`TRACTOR2.model.fork`, Zinken bis zum Boden `LD.min`): beim Heben mit den Zinken unter einem quer liegenden Stamm liegt er auf
  der Gabel; beim Senken bleibt er dort liegen, wo er aufsetzt (Boden, Stamm, Anhänger zwischen den Rungen, Blockbandsäge). Ungekippte Gabel
  und hartes Bremsen: er rollt herunter. Auf der Gabel stößt er an wie ein Fahrzeug. Beim Senken kommt er bis 30 cm über seiner Ablage von
  den (zurückgekippten) Zinken (`HOLZ.SETTLE`); liegend ruht er auf dem Höchsten darunter (`restOn`: entlang des Stamms abgetastet).
  Die Gartenbrücke trägt Fahrzeuge (`ROADS.groundAt`); unsichtbare Führungen (`VEH.extra`, `guide`) an ihren Kanten halten **nur die Räder**
  (`VEH.guideHits` mit `VEH.wheelBox`: Spur, Reifenbreite, Radius aus dem Modell) und nur so weit, wie der Graben darunter liegt (±2,1 m der
  6,2 m langen Platte, an den Enden aufgeweitet) – Frontlader, Ladung und Ladefläche dürfen über den Rand ragen. Damit kommen Traktor und
  Anhänger von der Brücke zwischen den zwei Gartenbäumen dahinter auf den Weg (Test `v16d.py bridge`: Pure Pursuit `VEH.follow(pts, v, { look })`
  vom Feldweg bis ans Holzlager).
- **Kollision Traktor** (`model.colParts` → `VEH.collide`): Rumpf bis zu den Frontgewichten in voller Höhe, davor der Frontlader nur so hoch,
  wie Geräteträger und Zinken gerade stehen – gehoben greift die Gabel über das Bett der Säge oder die Ladefläche (deren Box reicht nur bis
  knapp unter den Boden). Ohne `colParts` (Auto) bleibt es die eine Box aus `spec.box`.
- **Abladen** (`HOLZ.unload`, zu Fuß an der Rückseite oder vorn am Anhänger): wie beim echten Rungenwagen werden die Rungen der anderen Seite
  geöffnet, die Stämme rollen nebeneinander ab – steht der Anhänger längs neben dem Holzlager, direkt auf dessen Kanthölzer. Seite: weg von dem,
  der öffnet; aus der Mitte zum Holzlager hin, sonst rechts.
- **Blockbandsäge** (`werk/holz_saw.js`, `HOLZSAW`): das Modell aus V15b (`garden/workshop.js`, Sägeaggregat jetzt als Gruppe `SAW.unit`
  höhenverstellbar). Festklemmen, Einschnitt planen (24/30 mm Bretter, 40/52 mm Bohlen; Zeichnung des Zopfendes mit den Schnitten), Schwarte,
  dann Schnitt für Schnitt (Schnittfuge 2 mm) bis 3 cm über die Bänke. Bretter mit Baumkante (`boardGeos`: gesägte Flächen, Rinde, Hirnholz;
  `mergeSet` fasst sie je Stapel zu drei Meshes zusammen), Blockware je Stamm neben der Säge. Jedes Brett: Stärke, Breiten an beiden Enden,
  Herzbrett, Frischfeuchte nach seiner Lage im Stamm (Fichte Splint ~140 %, Kern ~50 %; Lärche schmaler Splint).
- **Trocknen** (`werk/holz_dry.js`, `HOLZDRY`): Stapel nördlich der Werkstatt (Unterbau 15/45 cm, Leisten alle 50/100 cm, Fuge, Hirnholzschutz,
  Dach mit Gewicht). Klima Meiningen (DWD 1991–2020): Monatsmittel Temperatur und Gleichgewichtsfeuchte (13 % Sommer, 21 % Winter); je Brett
  täglich `u ← E + (u − E)·exp(−k)` mit k aus Dicke^1,5, Temperatur, Holzart (Lärche ×0,6), Lage im Stapel, unter Fasersättigung halb so
  schnell. Fehler: Bläue (nasser warmer Splint, wenig Luft), Endrisse (ohne Hirnholzschutz), Verzug (Leisten zu weit, kein Gewicht), Herzriss.
  Feuchtemesser (Werkzeug von der Hobelbank: Holzartengruppe, Temperaturkorrektur, genau 6–30 %), Zeitraffer über `CLOCK.wait`, Kurve im
  Fenster. Trockenschrank an der Westwand der Werkstatt (Entfeuchter, 8 %): ab ≤ 20 % lufttrocken auf 9 %, dann Bohlen ab 35 mm als
  Leimholzplatten ins Werkstattregal (`WERK.addOwn`, Lärche/Fichte statt Eiche: `softCol`, Räuchern wirkt kaum).
- Kollisionen der Holzplätze (Blöcke, Stapel, Schrank) als `COL`-Einträge mit Tag (`HOLZ.setCol`, Gitter neu). Speicher: `pav-trailer-v1`,
  `pav-holz-v1`. Test `test/v16d.py`.

## 12 Erweitern – Beispiel neues Fahrzeug

1. Datei `src/vehicles/<name>.js` nach dem Muster von `car.js` (Modell bauen, `spec` mit Physikwerten, `return VEH.add(spec, model)`,
   `VEH` aus `./vehicle.js` importieren), Zeile in `src/modules.txt` nach `vehicles/vehicle.js`.
2. Eigene Tasten über `model.key(k, down)` (belegt: E, Q, V, L, H, Leertaste, R/G/T beim Traktor, F Vollbild, M, I, J, B, C, X, Z, Ziffern);
   Knöpfe im HUD (`shell/panel_3d.html` `#vhud`, `data-vb`).
3. Test in `viz3/test/v16b.py` ergänzen (Abschnitte wählbar), Eintrag in docs/CHANGELOG.md.
4. Allgemein für neue Module: ES-Modul, das importiert, was es braucht, und seine API exportiert (Zeile in `modules.txt` unter allem,
   was es importiert); Boden, Kollision, Ortsnamen über `KERN`; Pro-Frame-Arbeit über `window.TICKS`, Aktionen über `PLAY.act`;
   Spielstand nur über `SAVE` (Abschnitt 8); für Tests die API zusätzlich auf `window`; Texte deutsch, Quellen in `buildlib/credits.py`.

## 13 Das Dorf nach Fotos (V16e)

- **Grundlage**: die 337 Gebäude aus `world/ratscher.js` (OSM-Grundrisse, Höhe und Dachform aus dem Oberflächenmodell). Die Wände bleiben dessen
  Geometrie (Quads `[A Fuß, A oben, B Fuß, B oben]`, `aW` = u um den Grundriss, v über dem Fuß, Oberkante, 4·id+Typ); `ratscher.js` bleibt
  unverändert. `VILLAGE` liest die Meshes nach dem Aufbau (`whenLoaded`, Modul-Reihenfolge vor `worldcol.js`), fasst kollineare Quads zu
  Fassaden zusammen (Traufe, Giebel mit First, Pultseite), gibt jedem Gebäude einen Stil (`styleOf`: Typ, Größe, Nähe zum Anger, Zufall aus
  der Nummer; die alte Schule = Gebäude 215) und setzt neue Attribute: `aV` (u auf der Fassade, Länge, Traufhöhe, Stil), `aG` (Oberkante:
  Anfang, First und seine Lage, Ende), `aD` (Tür/Tor, Achsabstand, Bits: Giebel, Läden, Ornament, Hochparterre), `aC` (Farbe, Indizes für
  Holz, Rahmen, Tür, Läden), `aTan` (Wandrichtung). **Ganzzahlige Codes im Shader runden** (`floor(x + 0.5)`) – interpoliert kommen sie
  einen Hauch daneben heraus, sonst flackern Bits pixelweise.
- **Fassaden-Shader** (`wallMat`): Fensterachsen gleichmäßig über die Fassade, ein Fenster nur, wo es unter Traufe/Giebellinie passt (so
  entstehen Dachfenster im Giebel von selbst); Schiefer mit Schuppen und Rauten, Fachwerk (Schwelle, Rähm, Riegel, Pfosten an den
  Fenstern, Streben in den Endfeldern), Bretter, Ziegel, Blech, Putz mit Sockel. **Fenster mit Tiefe ohne Geometrie**: Der Sehstrahl wird in
  das Wandsystem (u, v, Normale) umgerechnet; trifft er die Laibung, bekommt das Pixel deren Normale (die Sonne beleuchtet sie richtig),
  sonst Glas, Rahmen, Sprossen, Gardinen in der Glasebene. Fern: Mittelwerte statt feiner Linien (`fwidth`). Nachts: Fensterlicht nach
  Uhrzeit (`uWinP`), die acht nächsten Laternen beleuchten die Wände (`uLampV`, Sichtraum).
- **Dächer**: die angepassten Dreiecke je Grundriss neu gebaut. Ecken auf dem Umriss rücken nach außen (Traufe 0,45 m, Ortgang 0,3 m) und
  in ihrer Dachebene nach unten; dazu Untersicht, Stirnbrett, Rinne mit Fallrohr, Firstziegel, Schornstein. Dachfarbe aus dem Luftbild
  (Median im Grundriss, Schatten und Glanz weggelassen) → Tonziegel, Faserzement, Blech, Schiefer oder Flachdach mit Attika.
- **Ortsmitte** (`VPROPS`): Geometrie aus dem Baukasten `kit()` (Lage in Grundstücks-Koordinaten, uv in Metern, Vertexfarben); Dorflinde aus
  `buildTreeKind` (Transform in die Geometrie gebacken: `VEG.lod` und Frustum lesen die Kugel als Weltraum), die gemessenen Kronen dort werden
  ausgeblendet. Laternen als `InstancedMesh` entlang der OSM-Straßen nahe Häusern; Lichtflecken additiv. Kollision: Segmente und Pfosten
  werden vor `WCOL.build` an `RATSCHER.walls`/`treeXY` gehängt.
- **Nahdetails** (`VNEAR`): je 80-m-Zelle ein Mesh, gebaut wenn die Kamera auf 95 m herankommt (eine Zelle pro Takt), verworfen ab 170 m und in der
  Draufsicht. Fensterlage für Blumenkästen wie im Shader (gleiche Achsen-Regel). Neues Detail: in `house()` ergänzen, Material-Arten über `aK`.
- Texturen je Programm (`GLCHECK`): Fassaden 5, Dächer 7, Requisiten 3, Nahdetails 2.
