# Pavillon Ratscher – Quellcode

Ein echter Garten bei Ratscher (Thüringen) als begehbares 3D-Modell im Browser (three.js): von heute aus planen – Häuser, Wege, Beete, Möbel, Strom und Wasser, Pflege –,
zu Fuß darin herumgehen und wohnen, in der Werkstatt Stirnholzbretter fertigen; dazu ein Spiel in der Gegend drumherum (Umgebung aus offenen Geodaten).

| Was | Wo |
|---|---|
| Website (für alle, ohne Anmeldung) | https://mynametouse.github.io/pavillon-ratscher/ – Branch `gh-pages` (gebaut) |
| Quellcode, Werkzeuge, Doku | dieser Branch `src` |
| Neu in dieser Sitzung? | `docs/UEBERGABE.md` – Stand, Regeln, offene Punkte auf zwei Seiten |
| Was wann kam | `docs/CHANGELOG.md`; für Menschen im Claude-Projekt „Garten“: `claude/pavillon-versionen.md` |

## Schnellstart in einer neuen Sitzung

```bash
git clone https://github.com/mynametouse/pavillon-ratscher pr-src && cd pr-src && git checkout src
bash tools/bootstrap.sh                 # Website als Asset-Basis holen, npm ci, Schnell-Build
bash tools/csp/start8951.sh &           # Testserver (Port 8951)
python3 viz3/test/smoke.py 8951         # lädt die Seite (≈ 2 min in SwiftShader), prüft die Spielschichten
```

## Aufbau

```
viz3/              die App
  src/             Module in Fachordnern; src/modules.txt = Reihenfolge im Bündel
  shell/           Seite in Teilen (parts.txt): css/<bereich>.css, header, panel_3d, menu, windows, panel_pano/film/gallery, notes, tail
  build.py         Bündeln (esbuild) + Seite zusammensetzen; buildlib/ = Assets/Manifeste, Quellen-Liste
  manifests.json   Asset-Manifeste des letzten Voll-Builds (macht den Schnell-Build ohne Original-Assets möglich)
  test/            Browser-Tests (Playwright) + lib.py
tools/             bootstrap, Testserver, Veröffentlichung, Werkzeuge der Asset-Pipelines (Texturen, Himmel, Figuren, Geodaten, Ton, Sterne …)
docs/              UEBERGABE.md · WORKFLOW.md · ARCHITECTURE.md · PARALLEL.md · CHANGELOG.md · features/ (je Thema) · plans/
```

Weiterlesen: **docs/WORKFLOW.md** (bauen, testen, veröffentlichen, parallel arbeiten) und **docs/ARCHITECTURE.md** (wie die App aufgebaut ist, Modulkarte).
