# Der allgemeine Gartenplaner – hier anfangen

Für Claude im zweiten Konto von Falko („**Planer-Chat**“). Stand: 27.12.2026, angelegt vom Straßen-Chat im ersten Konto (hier „**Ratscher-Chat**“).

## Worum es geht

Es gibt schon einen Gartenplaner in 3D im Browser: https://mynametouse.github.io/pavillon-ratscher/. Er kennt genau ein Grundstück, Falkos Garten bei Ratscher in Thüringen. Du machst daraus einen Planer für **jedes Grundstück, zuerst in
Deutschland**: Ort suchen, Grenze anklicken oder zeichnen, der Garten von heute steht in 3D da, dann planen, herumgehen, Jahreszeiten und Abend erleben, wie im heutigen Planer. Falkos Freunde sollen damit ihre Gärten planen, später auch
Wohnungen, Häuser und Werkstätten. Falkos eigener Garten und seine Werkstatt gehen im ersten Konto weiter.

Falkos Wortlaut: `docs/plans/auftraege/planer-welt.md`. Weg, Datenquellen, Etappen: `docs/planer/KONZEPT.md`.

## Was du zuerst liest

1. diese Seite und `docs/planer/KONZEPT.md`
2. auf dem Zweig `src`: `docs/planer/an-planer.md` (was der Ratscher-Chat dir mitteilt) und `docs/planer/von-falko.md` (Anweisungen von Falko aus dem ersten Konto, mit Nummer).
   Beide auch vor jedem neuen Stück Arbeit: `git fetch -q origin && git show origin/src:docs/planer/von-falko.md`
   Dazu `docs/BASIS.md`: Was an keinem Ort hängt, wird für beide Planer gebaut
3. `docs/UEBERGABE.md`, Abschnitt „Was Falko will“ (gilt auch für dich), und `CLAUDE.md`
4. `docs/WORKFLOW.md`, Teile 1 bis 3 (einrichten, bauen, testen). `docs/ARCHITECTURE.md` (75 kB) nur zum Nachschlagen

Nicht nötig: das Dorf, die Straßen, Suhl, Zombies, die Zeitreise. Falkos Claude-Projekt „Garten“ und das private Repo `pavillon-steuer` siehst du nicht und brauchst sie auch nicht.

## Einrichten

```bash
# In der Sitzung das Repo mynametouse/pavillon-ratscher mit Schreibrecht hinzufügen, dann:
git clone https://github.com/mynametouse/pavillon-ratscher ~/pr-src && cd ~/pr-src
git checkout planer/haupt && bash tools/bootstrap.sh      # holt die Website als Vorrat an Bildern und Modellen, baut einmal
```

Geht `git push` nicht, sag es Falko sofort in einem Satz: Dann ist in deinem Konto GitHub nicht mit Schreibrecht verbunden (https://claude.ai/customize/connectors/integration-github).

## Wer macht was

| | Ratscher-Chat (erstes Konto) | Planer-Chat (du) |
|---|---|---|
| Auftrag | Falkos Garten, seine Werkstatt, Filme und Einführung | Planer für jedes Grundstück, später Räume, Häuser, andere Werkstätten |
| Zweige | `feat/natur-*`, `kern/stil-umbau`, `live` | `planer/haupt` (dein Stamm), `planer/<thema>`, `kern/planer`, `live-planer` |
| Adresse | `…/pavillon-ratscher/` | `…/pavillon-ratscher/planer/` |
| Ordner, die nur er ändert | `fert/`, `werk/`, `garden/`, `gg/gg_werk*`, `gg/gg_fertigung*`, `gg/gg_fs_*`, `gg/gg_einf*`, `gbau/gb_bestand.js`, `gbau/gb_lage.js`, `viz3/site.json`, `tools/film/`, `docs/UEBERGABE.md` | `viz3/src/grund/` (neu), `viz3/planer/`, `viz3/extra/planer*/`, `viz3/test/planer_*.py`, `viz3/test/unit/planer_*.test.mjs`, `tools/planer/`, `docs/planer/` (außer `an-planer.md`) |
| Gemeinsam | alles andere in `viz3/src` (`core/`, `gbau/`, `gplan/`, `gg/`, `render/`, `time/`, `wetter/`, `vs/`, `pflege/` …): kleine Schritte, vorher ankündigen, siehe unten | ebenso |

(Ordner ohne Pfad liegen in `viz3/src/`.)

## Nichts doppelt: So stimmen sich die beiden Konten ab

Die Chats können sich nicht direkt schreiben. **Alles läuft über den Zweig `src` in diesem Repo**; er ist der gemeinsame Stamm.

1. **Lesen**, am Anfang jeder Sitzung und vor jedem Push: `git fetch -q origin && git show origin/src:docs/planer/an-planer.md` und die Tabelle „Belegung“ in `git show origin/src:docs/PARALLEL.md`.
2. **Schreiben:** Du schreibst nur in `docs/planer/an-ratscher.md`, der Ratscher-Chat nur in `docs/planer/an-planer.md`. Neueste Nachricht oben: Datum, Uhrzeit, was, welcher Commit. Eine Bitte beginnt mit „Bitte“; wer sie erledigt, antwortet in
   seiner Datei. Solche Doku geht direkt auf `src`, der oberste Commit mit `[skip ci]`.
3. **Bevor du etwas baust, das beide brauchen könnten** (Pflanzen, Bauteile, Werkzeuge der Oberfläche): eine Zeile in „Belegung“ mit Dateien. Steht dort schon jemand, baust du darauf auf.
4. **Gemeinsamer Code:** `src` in deinen Zweig holen, klein ändern, für Ratscher darf sich nichts ändern (Vorgabewert = heutiges Verhalten). Stand nach `kern/planer` schieben: Dort laufen Prüfen und Prüfpaket. Sind beide grün, denselben Stand nach `src`
   schieben, oberster Commit mit `[skip ci]` (sonst starten rund 370 Tests für drei Stunden), und eine Nachricht schreiben. Der Ratscher-Chat nimmt ihn beim nächsten Livegang mit und prüft dann seinen Teil.
5. **Nach jedem Livegang von Ratscher** steht der neue Stand auf `src`; hol ihn zeitnah in `planer/haupt`. Lange auseinanderlaufende Zweige sind das größte Risiko dieses Vorhabens.
6. Immer `fetch` und `merge`, nie `--force`, nie fremde Zweige löschen. `live`, `kern/stil-umbau`, `gh-pages` und `main` fasst du nicht an.

## Prüfen und veröffentlichen

- Push auf `planer/**` startet `.github/workflows/planer.yml`: Schnellprüfung, deine Einheitentests, die Browser-Tests aus `viz3/planer/tests.txt`.
- **Andere Browser:** Eine Zeile `#browser chromium firefox webkit` in der Testliste eines Zweigs (`viz3/extra/planer-<thema>/tests.txt`) lässt dieselben Tests in jedem davon laufen, je ein Rechner. Hier am Rechner: `BROWSER=firefox python3 viz3/test/run.py …`. WebKit ist die Engine von Safari.
- Alles grün → denselben Commit nach `live-planer` schieben (`git push origin <sha>:refs/heads/live-planer`). `planer-live.yml` baut mit `viz3/planer/bauen.sh` und schreibt nur den Ordner `/planer/` der Website. Geprüfte Stände gehen ohne Rückfrage live.
- **Nie nach `feat/…` schieben:** Dort laufen ohne eigene Testliste sämtliche Themen-Tests. Beide Konten teilen sich 20 gleichzeitige GitHub-Rechner; halte deine Läufe klein.
- Workflows nicht von Hand starten, abbrechen oder wiederholen.

## Regeln, die nicht verhandelbar sind

- **Falkos gespeicherter Garten ist heilig.** `/` und `/planer/` liegen auf derselben Adresse und teilen sich den Browserspeicher. Alles, was unter `pav-…` steht (auch IndexedDB), gehört Ratscher: nie lesen, ändern oder löschen, vor allem nicht
  `pav-gh-token`. Dein erster gemeinsamer Schritt ist deshalb ein eigener Speicherraum (KONZEPT.md, „Der Speicher“). Vorher darf unter `/planer/` nichts laufen, was `SAVE` benutzt.
- **Keine fremden Grundstücke ins Repo.** Es ist öffentlich: keine Adressen von Freunden, keine Flurstücke, keine privaten Fotos, auch nicht in Tests, Protokollen oder Beschreibungen. Getestet wird mit erfundenen Grundstücken und öffentlichen Orten (Parks,
  Plätze, Schlossgärten). Was jemand eingibt, bleibt in seinem Browser oder in seiner Datei.
- Keine Schlüssel, keine kostenpflichtigen Dienste, nichts von Google Maps. Jede Quelle mit Lizenz und Namen in der App. Geladenen fremden Code nicht ausführen.
- Nichts Unechtes: Zahlen mit Quelle oder „geschätzt“; Baurecht nur als Hinweis mit Link, nie als Zusage.
- Commits als `Claude <noreply@anthropic.com>` mit den Zuordnungszeilen deiner Sitzung. Code-Kommentare englisch, Oberfläche deutsch.
- Im Chat-Rechner nur ein Browser gleichzeitig: `bash tools/browser_lock.sh …`.

## Mit Falko

Deutsch, kurz, Ergebnis zuerst, am liebsten mit Bild. Fragen zum Anklicken, höchstens vier auf einmal, und mit einer Empfehlung weiterarbeiten, wenn er nicht antwortet. Sparsam mit Credits: keine Helfer-Agenten, außer er bittet darum. Sein Gerät: Laptop mit
Onboard-Grafik (Dell Latitude 7290), Fenster 1280 × 631; Handys sind vorerst egal. Es soll echt aussehen, flüssig laufen und nicht überladen sein.

## Deine erste Aufgabe

Etappe 0 aus `docs/planer/KONZEPT.md`. Sie braucht keine Entscheidung von Falko. Stell ihm die vier Fragen vom Ende des Konzepts gleich in deiner ersten Antwort zum Anklicken und fang an.
