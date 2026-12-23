# Arbeiten am Pavillon-Modell: einrichten, bauen, testen, veröffentlichen, parallel arbeiten

## 1 Neue Sitzung einrichten

```bash
# Repo in die Sitzung holen (Claude: add_repo mynametouse/pavillon-ratscher, Zugriff push), dann:
git clone https://github.com/mynametouse/pavillon-ratscher ~/pr-src && cd ~/pr-src && git checkout src
bash tools/bootstrap.sh
```

`tools/bootstrap.sh` klont die Website (Branch `gh-pages`, flach) nach `~/pavillon-ratscher` (Arbeitskopie für das Hochladen der Website),
kopiert deren Dateien als Asset-Basis nach `viz3/dist` und `viz3/dist_pub` (= was veröffentlicht ist), `npm ci`, installiert Playwright
falls nötig und baut einmal schnell. Die Original-Assets (2,4 GB Texturen, Modelle, Töne, Geodaten) braucht man dafür nicht.

Git-Identität für Commits: `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit …`; jede Commit-Nachricht endet
mit den Zuordnungszeilen der laufenden Sitzung (Systemhinweis), für die Website über `COMMIT_TRAILER`.

## 2 Bauen

```bash
cd viz3
python3 build.py --fast          # Code/Seite neu, Assets bleiben (Sekunden). Standard, wenn keine Originale da sind
python3 build.py --fast --min    # dasselbe minifiziert – so wird veröffentlicht
python3 build.py --min           # Voll-Build mit Originalen (<repo>/assets, <repo>/geo oder PAV_ASSETS): Assets → dist, manifests.json neu
```

Neue oder geänderte Assets (Texturen, Modelle, Töne …) gehen nur mit Voll-Build, also mit den Originalen. Ohne Originale: die
neue Datei direkt nach `viz3/dist/<ordner>/` legen und `manifests.json` von Hand ergänzen (z. B. Eintrag in `sm` für einen Ton) –
oder das Asset im Code laden (wie die Sterndaten in `time/skydata.js`).

## 3 Testen

```bash
bash tools/csp/start8951.sh &            # Testserver für viz3/dist (CSP wie beim Artefakt)
python3 viz3/test/smoke.py 8951          # Grundtest: lädt, keine Fehler, Spielschichten da
```

**Schnellprüfung und Testläufer (Umbau Phase 0, Plan im Projektdokument `claude/pavillon-umbau.md`):**

```bash
bash tools/check.sh                              # ohne Browser, 4–8 min (die Einheitentests; davor ~20 s): Build, Lint (Datei:Zeile), Testskripte, Format, Abhängigkeiten,
                                                 #   Unit-Tests (viz3/test/unit), Typen der Schnittstellen
node --test "viz3/test/unit/*.test.mjs"          # nur die Unit-Tests: einzelne ES-Module in node (SAVE, KERN …), Millisekunden
python3 viz3/test/run.py --serve smoke           # Browser-Tests nacheinander: je Test PASS/FAIL in einer Zeile, Exit-Code, Logs in out/run/
python3 viz3/test/run.py --serve gate            # Prüfpaket vor dem Veröffentlichen: smoke gpu softgl loadlog
# bei GitHub läuft bei jedem Stand auf src das ganze Prüfpaket gleichzeitig (.github/workflows/pruefpaket.yml):
#   smoke gpu softgl loadlog memphone savefuzz + Straßen (Wellen je km) + Safari-Engine (Versuch)
#   + Feature-Tests v16b–v16e in 8 Abschnitten + Themen-Tests: jede Zeile von viz3/extra/*/tests.txt als eigener Job (beide melden nur, nur auf src)
```

- Vor jedem Push `tools/check.sh`. Neue Tests melden über `ck = lib.Checks('name')`, `ck('was', bedingung, info)`, `ck.errors(errs)`, `ck.done()`
  (Ergebniszeile `RESULT`, Exit-Code 1 bei Fehlern); ältere Tests beurteilt `run.py` nach Exit-Code, Zeitlimit, `FAIL`-Zeilen, `PAGEERR` und Tracebacks.
- GitHub Actions (`.github/workflows/check.yml`) führt bei jedem Push auf `src`, `kern/*`, `feat/*`, `fix/*`, `perf/*` dieselbe Schnellprüfung und den
  Kurztest aus (reine Doku-Commits nicht); Ergebnis: `gh run list -R mynametouse/pavillon-ratscher --branch <zweig>`.

- Chromium läuft hier mit SwiftShader (Software-GPU): ein Bild braucht Sekunden, das Laden **≈ 2 min** (mit `lib.preset`, sonst 5–6 min
  wegen des GPU-Tests), mit `?nogeo=1` (ohne echte Umgebung) ≈ 1 min. Die Tests stoppen die Schleife (`window.FREEZE = true`) und
  treiben die Welt mit `GAME.step(sek)`; Bilder mit `GAME.shot()` → `lib.shot()`. Ausgaben nach `out/<test>/` (nicht eingecheckt).
- `viz3/test/lib.py`: `browser()`, `page()`, `preset()`, `boot()`, `garten()` (für alles im Garten: der Garten von heute, `bauphase=0`; ohne Angabe zeigt der Testrechner
  den fertigen Pavillon), `shot()`, `out()`, `settle_light()` (nach Uhr-/Lichtwechsel warten,
  bis Himmel, Umgebungslicht und GI-Mischung fertig sind), `check_gl(pg, 16)` (Texturen je kompiliertem Programm, kaputte Programme).
- SwiftShader erlaubt 32 Texturen je Shader, echte GPUs oft nur 16 – deshalb prüft `check_gl` gegen 16, nicht gegen das, was der Test-Browser kann.
- Wichtige Tests:

| Skript | prüft | Dauer |
|---|---|---|
| smoke.py | Laden, keine Fehler | 3 min |
| report.py | Fehlerbericht (Menü → Fehlerbericht): Inhalt, GitHub-Link, keine gespeicherten Werte, Esc schließt nur den Bericht | 2 min |
| savefuzz.py | **Kaputte Spielstände** (Umbau Phase 0): jeder gespeicherte Schlüssel mit Unsinn belegt (kein JSON, falsche Typen, NaN, alte Namen) – die Seite startet trotzdem, `SAVE.problems` zählt, was ignoriert wurde | 6 min |
| webkit.py | **Safari-Engine** (WebKit, iPhone-13-Profil): lädt ohne Fehler, Renderer und Ladezeit; im Prüfpaket bei GitHub als Versuch | 5 min |
| memphone.py | **Speicher wie am iPhone** (V16b6): iPhone-13-Kontext ohne Stufen-Voreinstellung – Texturen halbiert, entpackte Bilder < 350 MB; nach einem abgebrochenen Versuch Viertel (gemerkt); Prozess-Speicher (ps). `texhalf.py`: dieselben Bilder mit `?tex=full` und `?tex=half` – halbierte Texturen sehen gleich aus (mittlere Abweichung < 8) | 4 + 5 min |
| fellcrash.py | **Absturz nach dem Fällen** (V16b5): Baum aus den Kollisionen genommen, Traktor fährt zum Stubben (von Hand gesteppt und mit echter Bildschleife), Zustand bleibt endlich; NaN im Ton verworfen, NaN im Fahrzeug zurückgesetzt, Fehler in einem Bild nach dem Laden: keine Lademeldung, Bilder laufen weiter, Hinweis und Protokoll | 4 min |
| loadlog.py | **Laden Schritt für Schritt** (V16b4): Aufbau gezählt, Sekunden unter der Ladeanzeige, Ladeprotokoll geschlossen, nach einem abgebrochenen Versuch Hinweis, wo er stand; `loadprof.py`: Zeitachse der Ladeanzeige, CPU-Profil je Funktion, Programme | 6 min |
| softgl.py | **Laden ohne Grafikkarte** (V16b2/V16b3): ohne Stufen-Voreinstellung, Software-Grafik erkannt, gleich „schnell“, Vorbereitung < 3 min, Ladeanzeige bleibt nicht bei „100 %“ stehen und zählt die Shader, Seite bleibt beim Vorbereiten ansprechbar (≤ 20 s am Stück: das erste Bild), Hinweis | 5 min |
| gpu.py | **GPU-Grenzen**: höchstens 16 Texturen je Shader-Programm (wie auf Laptops/Macs/Telefonen), kein Programm kaputt, Boden an 7 Orten tags und nachts sichtbar (kein Himmel im unteren Bilddrittel), dazu Innenraum, Werkstatt, Auto, Draufsicht. **Vor jeder Veröffentlichung**, bei neuen Texturen in Shadern immer | 6 min |
| v15b.py | Werkstatt-Spiel komplett vom Leimholz bis zum geölten Brett (Regression) | 20 min |
| v15b_reload.py | Spielstand speichern/laden, Handy-Ansicht | 15 min |
| v16a.py, v16a_b.py, v16a_c.py | Tag/Nacht: Stunden, Mondphasen, Draufsicht nachts, Nachbarn nachts, Oktober | je 10–20 min |
| v16b.py | Fahrzeuge: Einsteigen, Gas/Bremse/rückwärts, Hauswand, Route Garten → Klinge mit Ortsnamen, Aussteigen und Gehen im Gelände, Traktor mit Frontlader, Licht nachts, HUD mit Karte, Zurückstellen, Telefon (Antippen, Kreis, Platz der Anzeigen) (Abschnitte: `car,drive,crash,route,walk,tractor,night,ui,phone`) | 20–30 min |
| v16e.py | Dorf nach Fotos: Stile und Dächer aller Gebäude, Schule mit Uhr (folgt der Spielzeit), Dorflinde (Messbäume ausgeblendet), Laternen, Ortsnamen, Menüort „Dorf“, Nahdetails laden/verwerfen, Kollision Brunnen/Laternen/Linde, Nacht (Fenster, Laternen, Licht an Wänden), Bilder von den Fotostellen, Texturen je Shader (Abschnitte: `load,places,near,walk,night,shots,gl`) | 10–15 min |
| v16c.py | Wald an der Klinge: Bestand (Bäume, Arten, Kern), Ansichten (Waldrand, Familienwald, Bestand, Blick nach oben, Drohne, Felder), Gehen zwischen Stämmen (Ortsname, Waldton, Stamm hält auf), Traktor auf dem Waldweg und am Stamm, Lärche nach Jahreszeit, Nacht, Telefon; Abschnitte `stand,views,walk,tractor,season,night,phone` (+ `fell` ab V16c2) | 20–30 min |
| v16d.py | Holz (V16d): Anhänger (kuppeln, ziehen, Knickgrenze, abgestellt als Hindernis), mit Anhänger vom Feldweg über die Gartenbrücke bis ans Holzlager (kein Rad im Bach, nichts gerammt), Stamm auf den Anhänger und durch Öffnen der Rungen ins Holzlager, Gabel → Blockbandsäge, Einschnitt Brett für Brett, Trockenstapel, Feuchtemesser, Zeitraffer; Bilder in `out/v16d/`. Abschnitte einzeln: `python3 viz3/test/v16d.py 8954 bridge,load` (~5–8 min je Abschnitt) |
| prof.py, loadtime.py | Kosten pro Frame (TICKS), Draw-Calls/Speicher; Ladezeiten | 10 min |
| gi.py, bake.py | GI- und Himmelssichtbarkeits-Volumen backen | lang |

Galeriebilder, 360°-Rundblicke, Raumführung und Zeitraffer-Video werden nicht mehr gepflegt (Falko, 22.10.2026): die Skripte dafür sind entfernt,
die vorhandenen Bilder bleiben auf der Website (`img/`, `pano/`, `tour.mp4` liegen nur auf `gh-pages`).

- Zwei CPU-Kerne: nicht mehrere Browser-Tests gleichzeitig laufen lassen (SwiftShader verliert sonst den WebGL-Kontext).
- **Nie ein Objekt der Szene aus `evaluate` zurückgeben** (30.10.2026): `E("VEH.cur")` liefert das Fahrzeug – Playwright serialisiert dann
  über `parent` den ganzen Szenengraphen samt Geometriepuffern (Hunderte MB durch den Treiber nach Python, minutenlang). Seit den Leuten und
  Autos von V16w lief dabei hier der Renderer in die Speichergrenze (Absturz, der Test hängt) und bei GitHub v16b/v16d in die 60-min-Grenze.
  Immer Wahrheitswerte, Zahlen oder `JSON.stringify(...)` zurückgeben: `E("!!VEH.cur")`. Der Speicher des Chat-Rechners (alle Sitzungen
  zusammen) ist auf ~5,8 GB begrenzt; eine Seite in SwiftShader braucht 3–4 GB.
- **`evaluate` mit `KERN.on(…)` am Ende** (Hilfs-Agent `tiere`, 6.11.2026): `KERN.on` gibt die Abmeldefunktion zurück – Playwright ruft eine
  zurückgegebene Funktion auf, der Hörer ist sofort wieder weg. Solche Ausdrücke mit `; 0` beenden.
- **`ROADS.edge` endet bei −4 m** (ebenda): der Abstand zum Straßenrand ist nach außen auf −4 m begrenzt – eine Prüfung „mehr als 5 m von der
  Straße“ wird nie wahr; dafür den Abstand zur Mittellinie selbst rechnen.
- **Keine `compileAsync` für Dinge, die wieder verschwinden können** (6.11.2026): three prüft danach alle 10 ms in einem eigenen `setTimeout`, ob die
  Programme fertig sind, und wirft dort („reading 'isReady'“, ein Seitenfehler, den niemand fangen kann), wenn ein Material inzwischen entsorgt
  wurde. Vorab übersetzen mit `warmUp(obj)` aus `render/render.js` (synchron, in der Variante des Composers).
- **Windows misst anders** (V16b3): Chrome übersetzt dort jeden Shader über Direct3D (0,3–1,4 s je Programm ohne Grafikkarte), SwiftShader hier nicht. Wer viele neue Materialien/Shader bringt, prüft das Laden vor dem Veröffentlichen zusätzlich im Chrome des Owners (Claude in Chrome, Testseite mit `window.ASSET_BASE` auf die Website, siehe Branch `test/softgl`): Zeitstrahl der Ladeanzeige und Lücken > 1,5 s mitschreiben.

## 4 Veröffentlichen

Der Weg in vier Schritten steht in `docs/UEBERGABE.md` („Wie ein Stand live geht“). Einzelheiten:

- **Was läuft wo** (`.github/workflows/`): `feat.yml` „Feature“ bei jedem Push auf `feat/**` (Schnellprüfung mit smoke, dazu die Themen aus `viz3/extra/<zweigname>/tests.txt`, zwei oder drei je Rechner);
  `check.yml` „Prüfen“ auf `src`, `kern/*`, `feat/*`, `fix/*`, `perf/*` (Schnellprüfung, Kurztest); `pruefpaket.yml` „Prüfpaket“ auf `kern/**` und `src`: Pflicht sind smoke, gpu, softgl, loadlog, memphone, savefuzz und „Straßen glatt“.
  Nur auf `src` folgen die Feature- und Themen-Tests (jede Zeile von `viz3/extra/*/tests.txt` einmal, in zwei Hälften mit zusammen zwölf Rechnern, rund drei Stunden; sie melden nur) und danach die Vorschau unter `/vorschau/`.
- Reine Doku (`docs/**`, `**.md`) startet nichts. `[skip ci]` in der ersten Zeile des obersten Commits auch nicht; ein leerer Commit hinterher holt den Lauf **nicht** nach, wenn die Dateien schon mit `[skip ci]` da sind.
- Ein neuer Push auf denselben Zweig bricht dessen laufenden Lauf ab. Zwei Kandidaten zugleich: der zweite nach `kern/<name>`.
- **Live** geht immer ein bestimmter, grün geprüfter Stand: `git push origin <voller sha>:refs/heads/live` → `live.yml` baut die Website neu; `plan.json`, `vorschau/`, `status/` und `welt-test/` bleiben. Chat-Sitzungen starten, wiederholen und
  beenden keine Workflows von Hand.
- „Feature“ darf auf einem fast gleichen Stand grün gewesen sein: Danach geändert sein dürfen Texte, Tests und Doku, nicht das Programm.
- Was die Tests nicht sehen (echte Grafikkarte, Falkos Laptop), steht im Bericht dazu.
- **Notweg aus dem Chat**, wenn neue Asset-Dateien nur hier liegen (die Asset-Basis der Läufe ist die Website; kleine Dateien gehören nach `viz3/extra/<thema>/dist/` und brauchen das nicht):
  `cd viz3 && python3 build.py --fast --min && rm -rf dist_pub && cp -a dist dist_pub`, dann `VORSCHAU=1 COMMIT_TRAILER="<Zuordnungszeilen>" bash deploy_push.sh "V…: …"` (Vorschau) und ohne `VORSCHAU` (live).

## 5 Parallel arbeiten

- **Ein Lead, viele Helfer.** Der Lead spricht mit Falko, schreibt den Auftrag (`docs/plans/auftraege/<runde>.md`: Falkos Worte, Ziel, Maß, wer macht was, Zeiten), mischt und veröffentlicht. Jeder Helfer hat einen eigenen Ordner (Worktree), einen eigenen
  Zweig, eigene Dateien und eine Tafel für kurze Meldungen. Muster: `v25-gemeinsam.md`, `v26-gemeinsam.md`.
- **Nur im eigenen Bereich ändern.** Kleine Behebungen in fremden Dateien markieren (`// v26-<name>`), Größeres dem Besitzer schicken. Gemeinsames (`modules.txt`, `shell/*`, `build.py`, `manifests.json`, `boot/*`, `core/*`, `.github/*`, `docs/CHANGELOG.md`,
  `docs/PARALLEL.md`) ändert der Lead. Neue Module unter der eigenen Marke in `modules.txt`; neue `window`-Namen und Speicher-Schlüssel in ARCHITECTURE.md bzw. `core/save.js`.
- **Eigene Dateien je Thema:** `viz3/extra/<thema>/` (Bilder, Daten, `tests.txt`; siehe `viz3/extra/README.md`), Beschreibung `docs/features/<thema>.md`.
- **Browser** im Chat-Rechner nie zwei gleichzeitig (zwei Kerne); mehrere Helfer testen auf GitHub, je Lauf wenige Themen, damit für alle Platz bleibt.
- **Hilfs-Agenten können das Claude-Projekt nicht lesen:** Was sie brauchen, gehört in den Auftrag.
- Versionsnummern vergibt der Lead beim Live-Stellen (nächste freie aus `docs/CHANGELOG.md`).

### Wiederanlauf nach einem Absturz des Chats

Der Chat und seine Helfer laufen in einem Container, der verloren gehen kann. Alles, was zählt, liegt auf GitHub und im Claude-Projekt „Garten“:

1. `docs/UEBERGABE.md`, dann `docs/PARALLEL.md` auf `src`.
2. Der Auftrag der laufenden Runde in `docs/plans/auftraege/` und je Helfer `git log origin/src..origin/feat/natur-<name>`; fehlt etwas, einen neuen Helfer mit demselben Auftrag auf dem vorhandenen Zweig weitermachen lassen.
3. Was grün ist, zusammenführen und veröffentlichen (Abschnitt 4).

## 6 Regeln

- Keine Schlüssel/Passwörter ins Repo (der GitHub-Schlüssel für „Plan veröffentlichen“ liegt nur im Browser des Eigentümers).
- Keine Recherche-Rohdaten mit Flurstücken oder privaten Fotos ins Repo; Geodaten nur aufbereitet (wie in `dist/geo`).
- Lizenzen: jede Fremdquelle mit Namensnennung in `buildlib/credits.py`; Lizenztexte, die mitgeliefert werden müssen, stehen dort (MIT Rocketbox, BSD d3-celestial).
- Code-Kommentare Englisch, Oberfläche Deutsch. Einheiten: Meter, Grad, Minuten Spielzeit.
- Gespeichertes nur über `SAVE` (`core/save.js`), nie direkt `localStorage`: Schlüssel dort eintragen, beim Lesen jeden Wert prüfen
  (Lehre V16b4); `test/savefuzz.py` belegt alle Schlüssel mit Unsinn – die Seite muss trotzdem starten.
- Code formatiert Prettier (`viz3/.prettierrc.json`, 120 Zeichen); `bash tools/check.sh` prüft das vor jedem Push.
- Vor dem Teilen großer Dateien: Bündel-Gleichheit ist ein gutes Werkzeug – nach reinem Umordnen muss `dist/app.js` (min) byte-gleich bleiben.

## 7 Rezepte

- **Gebäude im Garten ändern**: `viz3/src/garden/<gebäude>.js` (eine Datei je Gebäude, `bldBegin … bldEnd`). Neues Gebäude: neue Datei nach dem Muster, Zeile in `modules.txt` vor `garden/places.js`, Eintrag in `site.js` (`SITE.bld`).
- **Pavillon**: Maße/Helfer `pavilion/house_base.js`; Teile beider Varianten `house_common.js`; Turm `house_tower.js`; Leiter-Variante `house_ladder.js`; Bauphasen/Kosten `pavilion/phases.js`.
- **Ton**: Engine `audio/audio.js` (`tone()`, `burst()`, `playBuf()`, Atmosphäre in `scheduleOneShots`); neue Aufnahmen nach `dist/snd` + Manifest `sm`.
- **Figuren**: Spielfigur `game/avatar.js` (Werkzeug `tools/player`), Nachbarn `npc/`. Hubert und Ronald sind seit 22.10.2026 Rocketbox-Figuren
  wie die Spielfigur (`npc/npc_real.js` `rbPerson`, Knochennamen und Bewegungsformat `core/rig.js`), gebaut mit
  `PAV_WORK=<Arbeitsordner> bash tools/player/build_npc.sh` → `dist/chars/hubert_rb.json`, `ronald_rb.json`; die alten Figuren mit `?oldfig`.
- **Licht/Tageszeit**: Schlüsselbilder `DN.KF` in `time/daynight.js`; feste Stimmungen `render/modes.js`.
- **Aufgaben/Dialoge**: `game/quests.js`, Stimmen `tools/voices/lines3.py` (edge-tts).
- **Werkstatt-Spiel**: `werk/werk.js` (Stationen und Schritte), Fenster `werk/werkui.js`, Gebäude/Maschinen `garden/workshop.js`.
- **Fahrzeuge**: Modell und Fahrwerte je Fahrzeug in `vehicles/<name>.js` (`car.js`, `tractor.js`), Kern `vehicles/vehicle.js` (Physik, Kollision,
  Kameras, Licht, HUD), Töne `vehicles/vsound.js`; Anleitung ARCHITECTURE.md Abschnitt 11/12. Test `v16b.py`.
- **Straßen und Wege**: `python3 tools/geo/build_roads.py` (braucht die Geo-Originale unter `<repo>/geo` bzw. `PAV_GEO`), dann
  `geo/out/pub/roads.b64.json` nach `viz3/dist/geo/` kopieren und in `viz3/manifests.json` `geoman.roads` aus `geo/out/pub/geo.json` übernehmen
  (oder Voll-Build). Aussehen der Straßen: GLSL in `world/roads.js` (`roadShade`, `landDetail`).
- **Dorf** (V16e): Stil eines Hauses in `world/village.js` `styleOf` (nach Gebäudenummer festlegbar, z. B. die Schule 215); Fassadenbild im GLSL von
  `wallMat`, Dächer in `roofOf`; Wahrzeichen und Laternen in `world/village_props.js` (Lage in Grundstücks-Koordinaten, Fotostandorte im Kopf
  von `test/v16e.py`); Zäune, Tonnen usw. in `world/village_near.js` `house()`. Gebäudenummer an einer Stelle: im Testserver
  `VILLAGE.bld.filter(b => Math.hypot(b.cx - x, b.cy - y) < 20)`. Test `v16e.py`.
- **Garten mit Fotos oder Luftbild abgleichen** (seit 30.10.2026): Modellbilder von Standpunkten (x, y, Blickrichtung, Bildwinkel) rechnet
  `viz3/test/blickpunkte.py` – auf einem `feat/**`-Branch über `viz3/extra/<thema>/tests.txt` (`blickpunkte:viz3/extra/<thema>/views.json`)
  auf GitHub Actions, die Bilder kommen mit `gh run download <run> -n out` zurück; private Fotos legt man nur im Arbeitsordner des Chats
  daneben. Das aktuelle Luftbild (DOP 20 cm, Garten beflogen 07.04.2024) auf Modellachsen: `python3 tools/geo/dop_th.py OUT.jpg x0 x1 y0 y1
  0.05` (nicht ins Repo). Quellen und offene Fragen: `docs/plans/garten_dorf_abgleich.md`.
- **Ruckeln untersuchen** (seit V17g, 3.11.2026): wer ein neues Bild oder eine neue Schattenkarte anfordert, zeigt ein Getter/Setter auf
  `window.DIRTY` (`Object.defineProperty(DIRTY, 'shadow', { set: v => … new Error().stack … })`, im Testserver ohne `--min` mit lesbaren
  Namen); was ein Bild kostet, eine Hülle um `GAME.R.renderBufferDirect` (Draw-Calls und Dreiecke je Mesh, `scene == null` = Schattenpass) –
  immer mit `GAME.film(0, true)` oder `GAME.shot()` (beide setzen Detailstufen und Sichtweiten für die Kamera). Vergleich mit `?nolod` /
  `?nocull`; Messung und Grenzen: `viz3/test/leistung.py`; Regeln und gemessene Zahlen: ARCHITECTURE.md §10. In SwiftShader sagen
  Bildzeiten nichts – Draw-Calls, Dreiecke und Anforderungen zählen. Nie Szenenobjekte aus `evaluate` zurückgeben.
- **Oberfläche**: Menü-Einträge `shell/menu.html`, HUD-Knöpfe `shell/panel_3d.html`, Fenster-Container `shell/windows.html`, Stil im passenden `shell/css/*.css`, Hinweise „Was das Modell zeigt“ `shell/notes.html`.
