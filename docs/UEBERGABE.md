# Übergabe – Stand und offene Punkte (23.12.2026, V26)

Für jede neue Sitzung. Erster Satz an sie: „Lies docs/UEBERGABE.md und mach mit den offenen Punkten weiter.“ Danach `docs/WORKFLOW.md` (bauen, testen, veröffentlichen),
`docs/PARALLEL.md` auf `src` (wer arbeitet gerade woran) und nur das, was dein Thema braucht: `docs/features/<thema>.md`, `docs/ARCHITECTURE.md` (Modulkarte).
Bis V21q stand hier ein langes Protokoll (97 kB); es liegt im Git-Verlauf dieser Datei (Stand b488fe4e). Was wann kam, steht in `docs/CHANGELOG.md`.

## Worum es geht

Browser-Modell in 3D (three.js r169, ES-Module) von Falkos echtem Garten bei Ratscher in Thüringen: Garten planen, anschauen, darin herumgehen, und ein Spiel in der Gegend drumherum. Oberfläche deutsch, Code-Kommentare englisch.
Website https://mynametouse.github.io/pavillon-ratscher/ (öffentlich), Stand der Arbeit `…/status/`. Repo `mynametouse/pavillon-ratscher` (öffentlich), Steuerung und Fahrplan im privaten Repo `mynametouse/pavillon-steuer`.

Der Garten: rund 1.350 m² am Hang, Bach und Weg an der Grenze, kein Strom- und kein Wasseranschluss. Holzhaus, Bungalow, Carport mit Wohnwagen, Waschhaus, Gewächshaus, offene Werkstatt mit Blockbandsäge, alte Garage auf einer Betonplatte.
Falko nutzt ein **Dell Latitude 7290 mit Onboard-Grafik, Fenster 1280 × 631 bei Faktor 1,5**.

## Stand

- **23.12.2026: V26 – aufgeräumt** (Straßen-Chat): eine Karte je Art in der Bibliothek, höchstens zehn Werkzeuge, fertige Gärten ohne Stehenbleiben. Was wohin gewandert ist: `docs/features/natur-v26.md`.
- **23.12.2026: V25a und V25b** (Straßen-Chat): der Garten pflegt sich selbst, Werkstatt frei einrichten, Fertigung mit der Fräse, eine Prüfrunde von neun Seiten (`docs/features/natur-v25.md`).
- **23.12.2026: V23a bis V24** (Straßen-Chat): runde Wege, Beete, Zäune, neue Häuser, Räume, Licht und Leben, Versorgung mit Strom, Wasser und Wärme (`docs/features/natur-zusammen.md`, `natur-versorgung.md`).
- **22.12.2026: V22a bis V22h** (Straßen-Chat und „Echt bauen“): Handgriff für Handgriff bauen, der Garten an seinem echten Platz, Luftbild und Grenze zum Richtigstellen.

(Oben kommt je Livegang eine Zeile dazu, unten fällt die älteste weg; alles Weitere in `docs/CHANGELOG.md`.)

## Was Falko will (gilt weiter)

- **Ausgangspunkt ist immer der Garten von heute** mit der Garage auf der Platte. Der große zweistöckige Pavillon ist nur eine Idee, die man dazunehmen kann (22. und 23.12.).
- Es soll **echt aussehen und flüssig laufen**; beides zählt, das zweite zuerst, wenn es sich beißt (19., 20. und 23.12.).
- **Einfach zu steuern, übersichtlich, nicht überladen; kein Menü im Weg**, alles ausblendbar (15., 22. und 23.12.). Ein Thema hat einen Eingang.
- **Organisch** statt gerade und rechtwinklig: runde Wege, Beete, Hügel, Zäune (22.12.).
- Holzhaus, Bungalow, Wohnwagen mit Carport und die Betonplatte bleiben; Garage und Werkstatt dürfen versetzt werden, sonst ist alles frei gestaltbar, auch in der Höhe (20.12.).
- Alles Bestehende lässt sich anfassen, verschieben, richtigstellen, umbauen – auch jede Maschine der Werkstatt (9., 22. und 23.12.).
- Detailverliebt, physikalisch sinnvoll, echte Produkte und ehrliche Preise bei der Versorgung (22.12.). Nichts erfinden: Zahlen mit Quelle oder „angenommen“.
- **Laptop zuerst, Handy gar nicht** (22.12., bis auf Weiteres).
- Geprüfte Stände gehen ohne Rückfrage live (23.10.). Er will Ergebnisse sehen, knapp berichtet, mit Bild. Fragen am liebsten zum Anklicken.
- Außerhalb des Gartens weiter gültig: im Dorf duzen alle, jede Person hat ihre Stimme, der Hund ist freiwillig, Autos ohne Marken.

## Wer arbeitet

| Wer | Was | Wo |
|---|---|---|
| **Straßen-Chat** (Lead) mit Hilfs-Agenten | Garten gestalten, große Schritte und Veröffentlichungen; jeder Helfer ein Ordner und ein Zweig | `feat/natur-<name>` → `feat/natur-vNN` → `kern/stil-umbau` → `live`, danach nach `src` |
| **Qwen-Steuerung** (geplante Claude-Aufgabe) mit Qwen auf Falkos KI-Rechner | kleine, klar umrissene Verbesserungen nach dem Fahrplan | `feat/qwen-<thema>` → `src` → `live` |

Ruht, bis Falko es wieder aufnimmt: Grenzland (Kapitel 2, Winterrunde; `docs/features/grenzland-kapitel2.md`), Suhl, Zombie-Nacht, Straßen und Verkehr, Mehrspieler. Offenes dazu steht in den Beschreibungen der Themen.

## Wie ein Stand live geht

1. Helfer: eigener Ordner, eigener Zweig, eigene kleine Testliste `viz3/extra/<zweigname>/tests.txt` (ohne sie laufen **alle** Themen). Ein Push auf `feat/**` startet „Feature“ auf GitHub; Bilder: `gh run download <lauf> -n out`.
2. Zusammenführen in `feat/natur-vNN`, dort der große Lauf. Bilder ansehen, nicht nur Häkchen zählen.
3. Derselbe Commit auf `kern/stil-umbau`: „Prüfpaket“ (acht Pflicht-Jobs) und „Prüfen“ (Schnellprüfung, Kurztest). Alles grün → `git push origin <voller sha>:refs/heads/live`. Die Seite steht nach etwa vier Minuten;
   `curl -s "https://mynametouse.github.io/pavillon-ratscher/?t=$RANDOM" | grep -o 'PAV_BUILD=[^;]*'` zeigt den Stand.
4. Aufschreiben: `docs/CHANGELOG.md`, `docs/PARALLEL.md`, `pavillon-steuer` (Fahrplan, Protokoll), Projekt-Dokument `claude/pavillon-versionen.md`; `kern` nach `src` mischen.

`[skip ci]` in der ersten Zeile des obersten Commits verhindert Läufe (auch bei Merge-Commits nötig). GitHub gibt zwanzig Rechner auf einmal; der volle Lauf auf `src` (alle Themen, rund 370 Tests) belegt zwölf davon für etwa drei Stunden.

## Regeln, die nie fallen

- Keine Schlüssel, keine Flurstücksnummern oder -grenzen, keine privaten Fotos und Rohdaten im Repo, in Tests, Berichten, Protokollen. Kundendaten nie. Der GitHub-Schlüssel liegt nur im Browser des Besitzers.
- Keine Marken und Logos an Modellen; Produktnamen nur als Text in den Listen der Versorgung. Kein Name eines Maschinenherstellers im Repo.
- Kein `--force`, keine Zweige löschen, `gh-pages` und `main` nie von Hand. Vor jedem Push auf gemeinsame Zweige `docs/PARALLEL.md` lesen.
- Gespeichertes nur über `SAVE` (`core/save.js`), Kennungen in gespeicherten Entwürfen nie ändern: alte Entwürfe müssen immer laden.
- Projekt-Dokumente im Claude-Projekt „Garten“ vor dem Schreiben neu lesen (`project_write` ersetzt das ganze Dokument).

## Offen

Steht je Fassung unter „Offen“ in `docs/features/natur-v26.md`; die Etappen der Qwen-Steuerung in `pavillon-steuer/fahrplan.md`.
Fragen an Falko, noch ohne Antwort: Leisten einzeln verleimen oder aus einer vorher verleimten Platte schneiden? Wie viele helfen meistens (gerechnet wird mit vier)? Passen die Preise? Was sind der graue Kasten (2,4 × 2,5 m) südwestlich der Garage
und das weiße Ding (4,2 × 1,4 m) am Carport? Soll die Startseite „Garten Ratscher“ heißen statt „Pavillon Ratscher“?

## Eigenheiten der Cloud-Umgebung

- Zwei Rechenkerne, 8 GB für alle Helfer zusammen, keine Grafikkarte: **Browser-Tests nur auf GitHub**, hier höchstens `python3 viz3/build.py --fast`, Lint und einzelne Einheitentests. `viz3/test/nachbau` lässt das ganze Programm in node laufen.
- Echtes Direct3D misst der Workflow `fluss-direct3d.yml` (Windows-Rechner, ohne Grafikkarte). Falkos Laptop nur mit ihm zusammen.
- Gesperrt sind u. a. `huggingface.co`, `cdn.jsdelivr.net`, `*.github.io` (nur `curl` auf die eigene Seite geht); was sie braucht, läuft auf GitHub Actions. Verweigert der Proxy etwas, nicht umgehen.
- Stimmen und feste Sätze: Workflow `stimmen.yml` (`tools/voices/`). Komprimierte Texturen: `texturen-ktx2.yml`.
- Aufträge der Helfer stehen wörtlich in `docs/plans/auftraege/`; fällt der Chat aus, damit neue starten: der Zweig hat ihren Stand.
