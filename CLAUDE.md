# Hinweise für Claude-Sitzungen in diesem Repo

- **Zweites Konto, allgemeiner Gartenplaner** (jedes Grundstück, Adresse `…/planer/`, seit 27.12.2026)? Dann ist `docs/planer/START.md` deine erste Seite. Alles Weitere hier gilt für Falkos eigenen Garten.
- **Zuerst `docs/UEBERGABE.md`** (Stand, was Falko will, wer arbeitet, wie ein Stand live geht, offene Punkte). Danach nur, was dein Thema braucht:
  `docs/WORKFLOW.md` (bauen, testen, veröffentlichen, Rezepte), `docs/ARCHITECTURE.md` (Aufbau, Modulkarte), `docs/features/<thema>.md`.
- **Vor jedem Push auf `src`, `kern/*`, `live`:** `git fetch -q origin && git show origin/src:docs/PARALLEL.md` – wer woran arbeitet, Absprachen, Nachrichten.
  Hilfs-Agenten arbeiten nur in ihren Ordnern und auf eigenen Branches; `src`, `kern/*`, `live` bewegt nur der Lead.
- **Veröffentlichen** über GitHub Actions: Prüfpaket, Prüfen und Feature grün, dann `git push origin <sha>:refs/heads/live` ohne Rückfrage (Falko, 23.10.2026).
- **Browser** im Chat-Rechner nie zwei gleichzeitig (`bash tools/browser_lock.sh …`, eigener Port); mehrere Helfer testen nur auf GitHub.
- Stand für Menschen: Claude-Projekt „Garten“, Dokumente `claude/pavillon-versionen.md` und `claude/pavillon-ratscher-stand.md` (vor dem Schreiben neu lesen –
  `project_write` ersetzt das ganze Dokument).
- Code-Kommentare Englisch, Oberfläche Deutsch; keine Schlüssel, keine Flurstücks- oder privaten Rohdaten ins Repo.
