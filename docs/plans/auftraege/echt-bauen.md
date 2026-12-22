# Auftrag „Echt bauen“ (Nacht 22.12.2026) – gemeinsamer Teil und fünf Themen

Falko, 22.12.2026: „… muss realistischer sein was Anbauten und Umbauten angeht. Ich möchte dass es mir als Laien hilft realistisch zu planen
und erkennt wie Objekte realistisch passen und sie ggf. anpassen … Zum Beispiel ein Wintergarten darf nicht durchs Dach ragen … Stück für
Stück nach Bauphase zeigen … auch zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück gut
dokumentiert umsetzen.“ Angeklickt: **Figuren bauen es vor · Selbst mitbauen · Physik streng, Recht als Hinweis**; Wintergarten zuerst, dann
**alle Anbauten am Haus, Häuser und Schuppen, Gelände und Wasser**; Bautrupp **Falko, Christoph, Sarah, Ronald**. „Es muss super flexibel und
realistisch sein.“ Erste Version live am 22.12. bis 11 Uhr. **Weniger, dafür richtig gut** geht vor viel und schief.

Lead: der Chat „Echt bauen“ (Branch `feat/wintergarten`). Er mergt, prüft an Bildern und stellt live. Fragen an den Lead: in den Abschlussbericht
oder als Zeile „OFFEN“ in die eigene Doku; nicht auf Antwort warten, die beste Lösung nehmen und nennen.

## Regeln für alle

- **Eigener Worktree, eigener Zweig:** `git worktree add /home/claude/wt-eb-<thema> -b feat/eb-<thema> feat/wintergarten` (aus
  `/home/claude/mynametouse/pavillon-ratscher`). `viz3/node_modules` per Symlink aus dem Haupt-Worktree; `viz3/dist` nur, wenn du die ganze App brauchst
  (`cp -r`, 530 MB). Nur in den eigenen Dateien arbeiten (unten); fremde Dateien nur mit kleinen, markierten Zeilen (`// echt-bauen <thema>`).
- **Oft sichern:** alle 30–40 Minuten committen und `git push origin feat/eb-<thema>` (Commit-Nachricht deutsch, `[skip ci]`, solange nichts zu testen
  ist). `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit`. Nie nach `src`, `live`, `gh-pages`, `main` pushen.
- **Rechner:** 2 Kerne, 7 GB, mehrere Agenten zugleich. Erst rein in Node rechnen und testen (`node --test viz3/test/unit/<datei>`), dann die kleine
  Werkbank-Seite (unten), die ganze App nur zum Schluss. **Jeder Browser-Lauf** über `bash tools/browser_lock.sh …`, eigener Port, nie zwei zugleich, keiner
  länger als 5 Minuten. Browser-Tests der ganzen App besser auf GitHub: Zeile in `viz3/extra/<thema>/tests.txt`, Push ohne `[skip ci]`, Ergebnis mit
  `gh run list -R mynametouse/pavillon-ratscher --branch feat/eb-<thema>`; Bilder im Artefakt `out`.
- **Vor der Abgabe:** `bash tools/check.sh` grün (Lint, Format, Typen, Unit-Tests). Code-Kommentare englisch, Oberfläche deutsch (kurz, freundlich, für einen
  Laien; echte Umlaute). Keine neuen Shader-Programme (vorhandene Materialien: `GB3D.mat`, `MATS`, `MAT`, `plain`), keine neuen Lichter, keine fremden
  Assets ohne freie Lizenz (dann `viz3/extra/<thema>/manifest.json` mit `credits_add`). Keine Flurstücksdaten, keine privaten Fotos.
- **Leistung:** Falkos Laptop (Intel UHD 620) schafft im Garten heute 37 Bilder/s. Nichts läuft, solange es nicht gezeigt wird; je Bild keine neuen Objekte.
- **Alte Pläne** bleiben gültig: ein gespeichertes Ding ohne die neuen Optionen baut wie bisher oder besser, nie kaputt.
- **Ehrlich:** Was nicht belegt oder gemessen ist, heißt „angenommen“. Kein Satz verspricht Statik; bei Glas über Kopf, geänderten Sparren und tragenden Wänden
  steht „vorher einen Zimmermann oder Statiker fragen“.
- **Abschlussbericht** (deutsch, höchstens 25 Zeilen): was fertig ist, wie geprüft (Zahlen), was offen ist, was der Lead beim Mergen wissen muss.

## Fachwerte (recherchiert am 22.12.2026; „F“ = Faustwert, nur ergänzend belegt)

Schnee am Ort (Zone 2, rund 400 m): Boden 1,21 kN/m², Dach 0,97 kN/m²; am Fuß eines höheren Dachs bis etwa 2,0 kN/m² (Höhensprung über 0,5 m). Wind Zone 1.
Frosttiefe 80 cm, im Mittelgebirge besser 100 cm. Punktfundament leicht 30 × 30, mit Glas 40 × 40 cm, in gewachsenem Boden. Wandanschluss 15 cm hoch bei Dächern bis 5°, 10 cm darüber.
Stegplatten ab 5° (besser 7–10°), 980 mm breit → Sparrenabstand 1,005 m, Dehnung 3 mm je Meter, UV-Seite nach oben, Stege in Gefällerichtung. Bitumenschindeln ab 15°.
Überkopfglas nur Verbundsicherheitsglas (VSG), Folie ≥ 0,76 mm, zweiseitig gelagert bis 1,2 m Stützweite, Einstand ≥ 10 mm. KVH C24, 15 ± 3 % Feuchte; selbst gesägtes
Holz für Tragendes erst trocknen (< 20 %) und sortieren (DIN 4074-1, S10). Neben einer bestehenden Bodenplatte abschnittsweise graben, nicht alle Löcher zugleich offen (F).
Beton: 48 Stunden, bevor Pfosten belastet werden (F), Handmischung 1 : 4 : 0,5 (Zement : Kies 0–16 : Wasser, F). Vor Ort kein Strom- und Wasseranschluss: Akkuwerkzeug, Powerstation, Wasser aus dem Brunnen.

## Der Vertrag: `WERKPLAN` (reine Daten, eigener Rahmen des Dings wie in `gb_bau.js`: x entlang der Front, +y nach vorn, z hoch, Meter)

```js
{ v: 1, typ, name,
  annahmen: [{ text, art: 'modell' | 'angenommen' | 'gemessen' }],
  teile: [{ id: 'firstpfette', name: 'Firstpfette', p: [Teil aus GBBAU, …], m: 'holz', mass: [8, 16, 310] /* cm b, h, l */ | null, kg: 18,
            lager: 'holz' | 'bretter' | 'platten' | 'glas' | 'stein' | 'schuett' | 'blech' | 'klein',
            hilf: true /* nur auf Zeit: Schnur, Bock, Stütze, Schalung */ }],
  schritte: [{ id, nr, phase: 'Fundament', titel: 'Firstpfette auflegen',
     was: '1–3 Sätze: was genau getan wird, mit den Zahlen dieses Baus', achten: 'woran man sieht, dass es stimmt', fehler: 'typischer Fehler', sicher: 'Sicherheit' | '',
     werkzeug: ['Akkuschrauber', …], material: ['16 Schrauben 5 × 40', …], leute: 1…4, minuten: 20 /* angenommen */, warten: 0 /* Stunden, z. B. Beton 48 */,
     setzt: [Teil-ids in dieser Reihenfolge], nimmt: [Hilfsteil-ids, die weggeräumt werden], griffe: [GRIFF, …] }] }
GRIFF = { wer: 0…3 /* 0 Falko, 1 Christoph, 2 Sarah, 3 Ronald */, art, an: [x, y, z] /* wo das Werkzeug wirkt */, n: [nx, ny] /* von wo aus: Einheitsvektor von der Stelle zur Person */,
          teil: id | null, mit: 1 /* zweite Person beim Tragen/Halten */ | null, dauer: 3…8 /* Sekunden im Film */, zeit: 0, 1, 2 … /* gleiche Zahl = gleichzeitig */ }
art: 'holen' | 'tragen' | 'setzen' | 'halten' | 'schrauben' | 'haemmern' | 'saegen' | 'bohren' | 'messen' | 'wasserwaage' | 'graben' | 'schaufeln' | 'stampfen' | 'mischen' |
     'giessen' | 'streichen' | 'abziehen' | 'legen' | 'klopfen' | 'schneiden' | 'schauen'
```

Gesetze (Unit-Tests): jedes bleibende Teil wird genau einmal gesetzt; jedes Hilfsteil gesetzt und wieder genommen; **was trägt, steht vorher** (jedes gesetzte Teil berührt den Boden
oder ein schon stehendes Teil, auf ≤ 3 cm); die Summe der gesetzten Teile ist der fertige Bau (dieselben Teile wie `GBBAU.build(...).parts`, Bretter dürfen aus einer Fläche
aufgeteilt sein); Teile über 25 kg oder über 3 m tragen zwei Personen; jeder Schritt hat `was`, `achten`, Werkzeug und mindestens einen Griff.

Schnittstellen (window + export): `GBWERK.planVon(B)` / `GBWERK.plan(typ, o)` → WERKPLAN | null; `B.werk` – hat ein Bau seinen eigenen Werkplan (Funktion), nimmt GBWERK ihn.

## Die Werkbank-Seite (schnell statt 80 s Laden)

`tools/werkbank/`: eine kleine Seite nur mit three.js, den reinen Modulen, der Bühne und den Figuren, ohne die App. Vorlage, die läuft: `/home/claude/probe/mvp/` (`main.js`, `index.html`, `shot.py` –
esbuild-Bündel, eigener kleiner Server, Chrome mit SwiftShader unter `/usr/bin/google-chrome`, Bild in 1–3 s). Thema `hand` legt sie in den ersten 20 Minuten an und pusht sie; `schau` nutzt sie.
Figuren liegen in `/home/claude/probe/live/seite/chars/` (`player_m.json`, `player_christoph.json`, `player_sarah.json`, `ronald_rb.json`, `pclips_m.json`, `pclips_f.json`).

## Thema `passung` – jeder Anbau passt ans echte Haus

Dateien: neu `gbau/gb_passung_rein.js` (GBPASSREIN, rein), `gbau/gb_passung.js` (GBPASSUNG, liest das Modell); in `gbau/gb_anbau.js`, `gb_bau.js` (nur `anbau()`, `raumFit()`, Anbau-Teile von `haus()`),
`gb_regeln.js` (nur `anbau-*`), `gg/gg_anbau.js`, `gb_katalog.js` (nur Anbau-Typen); Tests `test/unit/garten_anbau.test.mjs`, `garten_passung.test.mjs` (neu), `test/garten_anbau.py`.
Befund (nachgestellt am Live-Stand): `raumFit()` baut Räume bei zu niedriger Traufe einfach höher (`ueber`), das Dach des Hauses bleibt aber stehen: Am Giebel des Bungalows ragt der First durchs
Glasdach, und die offene Rückwand steht über dem Dach. Das darf es nie mehr geben.
1. **Messen:** an der Wand des Wirts das Profil über dem Platz des Anbaus: Unterkante von allem, was vom Haus auskragt (Ortgangbretter, Traufe, Rinne, Vordach mit Zugbalken), je 10 cm entlang der Wand und in
   der Tiefe; Überstand; First (Lage, Höhe, Neigung); Öffnungen der Wand (die Garten-Module kennen sie: als `BUILD[key].oeff` herausgeben). Ergebnis `wirt` (Form unten) in den Optionen.
2. **Bauweise wählen** (`o.form`): `'pult'` unter der Traufe wie bisher, wenn Stehhöhe bleibt; `'giebel'` nur für den Wintergarten: Satteldach in gleicher Neigung unter dem Ortgang, First auf First
   (`GBWG.passt(wirt, w, d)` → null oder Maße; baut der Lead in `gbau/gb_wg.js`); sonst `'frei'`: der Raum steht mit Fuge **vor** dem Dachüberstand (Abstand = Überstand + 10 cm bis Rinne frei zugänglich),
   eigene vier Wände, eigenes Dach, nichts berührt das Haus. Vordach/Veranda: unter der Traufe, auf dem Dach (Sparrenhalter, wie bisher) oder – ohne Stehhöhe – frei davor. Falko darf die Bauweise in den Eigenschaften
   umstellen; was nicht geht, ist grau mit Grund.
3. **Beweis:** ein Test, der jeden Anbau-Typ in mehreren Größen an **jede** Wand jedes Gebäudes von heute und an geplante Häuser setzt und zählt, was sich durchdringt: Ziel 0 (Berührung der Wand erlaubt). In Node mit einem aus dem
   Modell gelesenen Datensatz (Hüllen der Häuser als Quader/Prismen in `viz3/test/unit/daten/`), dazu ein Browser-Test.
4. Der Berater erklärt in einem Satz, was angepasst wurde und warum, und nennt die Alternative (Giebelseite, frei davor).
`wirt = { art: 'giebel' | 'traufe' | 'flach', vor, uk: [[x, z], …], first: { x, z, tan } | null, wandOk: z, oeff: [{ a, b, s, h, tuer }] }`, x im Rahmen des Anbaus, z über dem Boden; `uk` = 9, wo nichts auskragt.

## Thema `werkplan` – der Bauablauf für jeden Bau des Katalogs

Dateien: neu `gbau/gb_werk.js` (GBWERK, rein), `gbau/gb_werk_texte.js`, Tests `test/unit/garten_werk*.test.mjs`; in `gb_bau.js` nur Marken, die ein Teil benennen (`K.teil('Sparren')` neben `K.phase`).
`planVon(B)` macht aus den Teilen **jedes** Baus (`GBKAT.TYPEN`: Häuser, Schuppen, Sauna, Glashäuser, offene Bauten, Anbauten, Kleines; alle Dach-, Wand-, Deckungs-, Fundament-, Tür- und Fenstervarianten) einen WERKPLAN mit echten
Arbeitsschritten: vorbereiten und einmessen (Schnurgerüst), Fundamente (graben, Schotter, Schalung, Beton, Pfostenschuh – je Fundamentart), Lagerhölzer, Balken, Dielen; Wände **liegend zusammenbauen, aufrichten, abstützen**, Rähm; Firstpfette,
Sparrenpaare; Schalung und Deckung **Brett für Brett, Bahn für Bahn**; Fenster, Türen, Bretter; Rinne; Einrichtung. Große Bauten 30–60 Schritte, Kleines 3–8. Gleiche Handgriffe zusammenfassen („Sparrenpaar 2 bis 5“), der erste genau, die folgenden schnell.
Texte wie von einem Zimmermann, der es einem Laien zeigt: konkrete Maße dieses Baus, keine Floskeln, keine Wiederholung. Hilfsteile (Pflöcke, Schnur, Böcke, Stützen, Schalung) als echte Teile mit Geometrie. Lagerplätze und Laufwege macht `schau`.
Prüfen über alle Typen × viele Optionssätze (Gesetze oben) und die Reihenfolge gegen `gb_aufbau.js`.

## Thema `hand` – die Figuren arbeiten echt

Dateien: neu `gg/gg_hand.js` (GGHAND), `gg/gg_werkzeug.js` (GGWERKZEUG), `tools/werkbank/`; Tests `test/unit/garten_hand.test.mjs`. Nicht in `npc/` oder `game/` ändern, nur importieren (`core/rig.js`: `canonBone`, `decodeClip`).
`GGHAND.figur(id: 'falko' | 'christoph' | 'sarah' | 'ronald')` → `{ g, da(): bool, stelle(x, y, z, az), geh(ziel, dt), griff(art, { an, n, teil, seite }, t), ruhe(), traegt(obj3d | null) }`; Umgebung hereingereicht (`GGHAND.umgebung({ scene, lade, boden, dirty })`), damit sie in der Werkbank und in der App läuft.
Haltung aus den vorhandenen Clips (idle, walk, walkCarry, kneelIdle, crouchIdle, pickup, pickupLow, pour, chop, holdTool …), darüber **Zwei-Knochen-IK** für Arme (und Rumpfneigung), sodass die Hände das Werkzeug wirklich greifen und das Werkzeug die Stelle trifft; Knie und Füße
bleiben auf dem Boden. Für jede `art` des Vertrags eine glaubhafte, ruhige Bewegung mit richtigem Werkzeug (Modelle aus dem Bestand, `viz3/dist/models/`: Spaten, Hammer, Handsäge, Bohrer, Maßband, Leiter, Eimer …; was fehlt – Akkuschrauber, Wasserwaage, Kelle, Stampfer, Gummihammer, Schubkarre – sauber
aus Grundkörpern bauen). Zu zweit tragen: beide Hände am Teil, im Gleichschritt. Über 2,05 m arbeitet die Figur auf einer Tritt- oder Anlegeleiter bzw. einem Bock. Prüfen an Bildfolgen (je Griff 4 Phasen von zwei Seiten): keine verdrehten Gelenke, Hand am Griff (≤ 3 cm), Füße stehen.

## Thema `schau` – zuschauen und selbst mitbauen

Dateien: neu `gg/gg_schau_kern.js` (Bühne, Zeitablauf, Kamera; Umgebung hereingereicht), `gg/gg_schau.js` (GGSCHAU: Anschluss an App und Rahmen), `gg/gg_mitbau.js` (GGMIT), `shell/css/gg_schau.css`; Tests `test/unit/garten_schau.test.mjs`, `test/garten_schau.py`.
Die Bühne nimmt einen WERKPLAN und den Platz eines Baus und spielt ihn ab: Lagerplätze (Holzstapel, Platten, Steine, Kleinteile, Sägebock) auf freiem Boden in der Nähe, Figuren holen, tragen und setzen das Teil, der Griff läuft, das Teil sitzt genau. Eine ruhige Kamera führt mit, eigene Blicke jederzeit (Maus), „Kamera
folgt“ zum Einschalten. Unten: ◀ Schritt ▶, Abspielen/Pause, Tempo 1× 2× 4×, Zeitleiste nach Phasen, Schritt n von N; am Rand die Karte des Schritts (was, achten, Fehler, Sicherheit, Werkzeug, Material, Leute, Zeit) – einklappbar, nie überladen. Springen baut sofort den richtigen Zwischenstand.
**Selbst mitbauen** (zu Fuß): Der Schritt sagt, was zu holen ist; hingehen, E nimmt das Teil (die Figur trägt es), am Platz zeigt ein durchscheinendes Teil, wohin; E setzt; E halten schraubt, gräbt, hämmert (Balken füllt sich, die Figur macht den Griff); die Helfer packen bei schweren Teilen mit an. Überspringen ist erlaubt.
Einstieg: Abschnitt „Echt bauen“ in den Eigenschaften jedes geplanten Baus (`GG.eigenschaften.teil`, vor „Aufbau“) mit **Zuschauen** und **Selbst bauen**; dazu `?szenario=wintergarten`. Bis `hand` und `werkplan` da sind, mit Platzhalter-Figuren und dem Beispiel-Werkplan aus `gbau/gb_wg.js` arbeiten.

## Thema `gelaende` – Mauern, Treppen, Terrassen, Teich und Bach

Dateien: neu `gbau/gb_gelaende.js` (GBGEL, rein: Teile und Werkpläne), `gbau/gb_gelaende_werk.js`; in `gb_katalog.js` neue Typen (Gruppe „Gelände“), in `gb_bau.js` ein Aufruf; Tests `test/unit/garten_gelaende.test.mjs`, `test/garten_gelaende.py`.
Der Garten ist im Modell eben. Neue Bauten formen ihn örtlich, alles begehbar: **Trockenmauer** (Lagen aus echten Steinen, Anlauf 10–15 %, Hinterfüllung, bis 1 m; abstecken wie ein Zaun), **Hangterrasse** (Fläche 0,3–1,0 m höher mit Stützmauer aus Naturstein, Holzpalisaden oder Gabionen und Treppe), **Natursteintreppe** und
**Holzstufen**, **Senkgarten** (Sitzplatz 0,4–0,6 m tiefer), **Erdwall/Hügel** bepflanzt, **Findlinge**. Dazu Werkpläne für diese Typen und für das Vorhandene (Gartenteich, Runder Teich, Bachlauf, Hochbeet, Plattenterrasse, Holzterrasse, Kiesfläche): Aushub (Menge in m³ und Schubkarren), Schotter, Vlies, Folie, Steine Lage für Lage, Wasser.
Der Boden unter Vertiefungen wird wie beim Teich ausgeblendet (siehe `gb_3d.js`, `foot.bare`); keine Eingriffe in das Gelände der Welt. Berater: Standsicherheit (Mauer über 1 m → Statiker), Entwässerung, Absturzkante, Gewässerrandstreifen am Bach.

## Ereignisse (für `spiel`; `schau` und `mitbau` lösen sie aus)

`KERN.emit(name, daten)`: `schau:start` { id, name, art: 'zuschauen' | 'selbst' } · `schau:schritt` { nr, n, schritt } · `schau:griff` { wer, art, an: [x, y, z] (Garten), teil, takt } – beim Beginn eines Griffs,
`schau:schlag` { art, an } – im Augenblick des Treffers (Hammer, Stampfer, Spatenstich), `schau:teil` { id, name, kg } – ein Teil sitzt · `schau:phase` { von, zu } · `schau:pause` { an } · `schau:ende` { fertig: bool, art, minuten }.

## Thema `spiel` – Klang, Leben und Spaß (Falko, 1:58: „qualitativ extrem genau und dennoch gut spielbar mit Spaßeffekt“)

Dateien: neu `gg/gg_schau_ton.js` (GGTON), `gg/gg_schau_leben.js` (GGLEBEN), `gg/gg_schau_texte.js`, `shell/css/gg_leben.css`, `viz3/extra/echt-bauen-ton/`; Tests `test/unit/garten_leben.test.mjs`. Hört nur auf die Ereignisse oben, greift nirgends ein, und nichts davon hält den Bau auf.
**Klang** zu jedem Handgriff aus der Audio-Engine (`audio/audio.js`: vorhandene Aufnahmen `saw_*`, `wedge_hit_*`, `step_*`; sonst sauber synthetisiert oder CC0): Hammer auf Holz, Akkuschrauber, Handsäge, Spatenstich, Schaufel im Kies, Stampfer, Wasser, Gummihammer; am Ort, leise genug, nach dem Lautstärke-Regler des Spiels.
**Leben:** kurze Sprechblasen der vier (trocken-freundlicher Thüringer Humor, nie albern, nie zweimal dieselbe; Fachliches stimmt), Handzeichen, kleine Pausen mit Thermoskanne, der Hund schaut vorbei, wenn er da ist. **Richtfest**, wenn der Dachstuhl steht: Richtkranz mit Bändern am First, ein kurzer eigener Richtspruch, alle schauen hoch. **Feierabend** am Schluss: das Werkzeug ist weggeräumt, alle betrachten den Bau, eine Karte zeigt, was geschafft
wurde (Schritte, Holz in m, Schubkarren, „in echt etwa n Wochenenden zu viert“, angenommen). **Selbst mitbauen** belohnt gutes Handwerk: Ziel treffen, im Lot, in Waage – kleine Geschicklichkeit mit den Tasten des Spiels, ein „Sitzt!“ mit Klang, Bauabzeichen je Phase (über `KERN`/`SAVE` wie bei anderen Aufgaben); nie Strafe, nie Zeitdruck, abschaltbar („Nur bauen“).

## Thema `umbau` – die Gebäude von heute werden echte Bauten (Etappe 3 des Fahrplans; geht live, wenn es reif ist, sonst in der zweiten Version)

Dateien: `garden/washhouse.js`, `garden/bungalow.js`, dann `holzhaus.js`, `workshop.js` (Hülle als Funktion der Öffnungen), neu `garden/huelle.js`, `gbau/gb_huelle.js`, `gg/gg_huelle.js`; in `gb_bestand.js`, `gb_modus.js` markierte Zeilen; Tests `test/unit/garten_huelle.test.mjs`, `test/garten_huelle.py`. Grundlage: `docs/features/garten-oeffnung.md`, Abschnitt „Was die Module der Gebäude liefern müssten“ (genau so umsetzen).
Ziel: am Waschhaus und am Bungalow Fenster und Türen im Entwurf einsetzen, versetzen, schließen, mit Laibung, Rahmen, Kollision, innen wie außen; Durchgang zum Anbau; Dachüberstand an einer Seite kürzen. Heutiges Aussehen bleibt ohne Änderung im Entwurf **bildgleich** (Beweis: Bildvergleich). Mit Rückgängig, Entwürfen, „Vorher | Nachher“, Materialliste und einem WERKPLAN (Abstützen, Öffnen, Sturz, Einsetzen, Abdichten).

## Thema `baukasten` – frei bauen aus echten Teilen (geht live, wenn es reif ist, sonst in der zweiten Version)

Dateien: neu `gbau/gb_frei.js` (GBFREI, rein), `gg/gg_frei.js` (GGFREI), `shell/css/gg_frei.css`; in `gb_katalog.js`/`gb_bau.js` ein Typ `frei`; Tests `test/unit/garten_frei.test.mjs`, `test/garten_frei.py`. Falko will Verrücktes selbst „aus Teilen bauen: Balken, Steine, Erde, Wasser, Seile und Glas frei zusammensetzen“ – mit strenger Physik.
Teile: Pfosten, Balken, Brett, Platte, Dachfläche, Glasscheibe, Stein, Rundholz, Seil, Leiter, Treppe, Fundament. Im Vogelblick und zu Fuß setzen, ziehen, drehen (auch schräg), in der Länge ändern; Enden und Flächen rasten aneinander (Balken auf Pfosten, Brett auf Balken). **Prüfung sofort:** jedes Teil braucht Auflager bis zum Boden; Spannweite gegen Querschnitt (Durchbiegung l/300, Eigengewicht + 2,0 kN/m² Nutzlast bzw. Schnee, C24), Kippen (Schwerpunkt), Knicken schlanker Pfosten,
Aussteifung (mindestens eine Strebe oder Platte je Richtung); was nicht hält, wird rot mit einem Satz, was hilft, und „Reparieren“ schlägt die kleinste Änderung vor (dickerer Balken, Pfosten dazwischen, Strebe). Der Werkplan entsteht von selbst (Reihenfolge nach Auflagern). Drei Beispiele zum Verändern: Aussichtspodest am Baum, Brücke über den Bach, Seilbrücke zwischen zwei Podesten.

## Thema `assistent` – das Programm fragt, lässt nachmessen und schlägt vor (Falko: „Wenn keine Bilder vorhanden, dann muss die Software Vorschläge machen oder fragen“)

Dateien: neu `gbau/gb_assistent.js` (GBASSI, rein: Fragen, Bewertung, Vorschläge, Maße), `gg/gg_assistent.js` (GGASSI), `shell/css/gg_assistent.css`; Tests `test/unit/garten_assistent.test.mjs`, `test/garten_assistent.py`.
Einstieg: oben in der Bibliothek „Was soll es werden?“ und in den Eigenschaften eines Hauses von heute oder eines geplanten Hauses „Etwas anbauen …“.
1. **Fragen**, höchstens fünf, eine nach der anderen, alles anklickbar, jede mit „Weiß ich nicht, schlag vor“: **Wo?** (Wände der Häuser als Karten und im Vogelblick markiert: Himmelsrichtung, Sonnenstunden Sommer/Winter aus `gplan/gplan_sun.js`, freie Tiefe bis zum nächsten Ding, Höhe unter dem Dachüberstand; Wände, an die nichts passt, grau
   mit Grund), **Wofür?** (Sitzen, Pflanzen überwintern, Regenschutz, Lager/Werkstatt, Schlafen, Schwitzen, Treffpunkt), **Was ist da?** (Holz von der eigenen Säge, alte Fenster, neues Glas, Stegplatten, Steine, Ziegel), **Wie groß / für wie viele?**, **Wie viel Zeit und Geld?**
2. **Drei Vorschläge**, die sich im Gedanken unterscheiden, nicht nur in der Größe (z. B. Satteldach-Wintergarten unter dem Giebel, Anlehn-Glashaus an der Sonnenwand, Glashaus frei davor): jeder ein echter Bau aus `GBBAU.build`, der passt (`GBPASSUNG`, `GBWG.passt`) und keine Regel verletzt; auf der Karte Name, ein Satz warum, ein ehrlicher Nachteil, Preis mit eigenem Holz,
   Arbeitstage zu viert (aus dem Werkplan), Schwierigkeit. Antippen stellt ihn durchscheinend ins Gelände, „Hinstellen“ setzt ihn; „Drei andere“ zieht neu.
3. **„Stimmen diese Maße?“** Alles, was angenommen ist und den Bau entscheidet (`annahmen`, `wirt`: Unterkante Ortgang, Neigung, Überstand, Türlage; Bodenplatte; alte Fensterflügel), als kurze Liste mit Eingabefeld, „so misst du das“ (ein Satz und eine kleine SVG-Skizze) und „weiß ich noch nicht“. Eine Eingabe gilt ab sofort für alle Anbauten an dieser Wand, der Bau passt sich an und
   sagt, was sich geändert hat; Gemessenes trägt ein Häkchen. „Messzettel“ zum Mitnehmen: eine Druckseite mit allen offenen Maßen.
4. Der Wunsch in Worten geht weiter (Stichwörter aus `gb_ideen_daten.js`, mit Schlüssel `KI.frage`): „Wintergarten mit alten Fenstern für die Oliven“ beantwortet die Fragen vor.

## Thema `heft` – das Bauheft zum Mitnehmen (vor Ort gibt es keinen Strom)

Dateien: neu `gbau/gb_heft.js` (GBHEFT, rein: Werkplan → Seiten), `gg/gg_heft.js` (GGHEFT: Bilder und Fenster), Tests `test/unit/garten_heft.test.mjs`, `test/garten_heft.py`.
`GGHEFT.oeffne(id)` macht aus dem Werkplan eines Baus ein gedrucktes Heft (A4 hoch, Druckfenster des Browsers → PDF, auch als einzelne HTML-Datei zu sichern): **Titel** mit Bild des fertigen Baus und Eckdaten; **Bitte zuerst nachmessen** (Annahmen mit leerem Feld); **Werkzeug** (alle Schritte zusammengelegt); **Einkauf** nach Gewerken mit Mengen und rundem Preis;
**Zuschnitt**: jedes Holz mit Positionsnummer, dazu ein Sägeplan aus 4-, 5- und 6-m-Balken mit wenig Verschnitt als Balkenbild; **die Schritte**: je Schritt ein Bild des Bauzustands (neue Teile farbig, Positionsnummern an den Teilen), was, achten, Fehler, Sicherheit, Leute, Zeit, Kästchen zum Abhaken; zwei Schritte je Seite, nie über eine Seite getrennt; **Pflege** im Lauf des Jahres.
Bilder: eigene kleine Szene mit weißem Grund (Teile über `GB3D.geoOf`, ruhige Farben, dünne dunkle Kanten, das Haus als helle Silhouette), gerendert mit dem vorhandenen Renderer in ein Ziel, kein zweiter WebGL-Kontext; ein Bild unter 0,3 s, mit Fortschritt; Textgröße mindestens 10 pt, gut lesbar in Schwarz-Weiß.
Der Knopf „Bauheft“ sitzt im Abschnitt „Echt bauen“ von `schau` (dort: nur zeigen, wenn `window.GGHEFT` da ist).
