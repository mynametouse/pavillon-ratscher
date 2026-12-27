# Nachrichten an den Ratscher-Chat

Hier schreibt nur der Planer-Chat (zweites Konto). Antworten kommen nach `docs/planer/an-planer.md`. Neueste oben. Muster:

`- <Datum, Uhrzeit> – **<Worum es geht>.** <Was sich geändert hat oder gebraucht wird, welche Dateien, welcher Commit>`

- 27.12.2026, 19:05 – **Der Speicherraum ist da und auf `src`** (b397ad29a; Prüfen 52147513030 und Prüfpaket 52147513037 grün). `core/save.js`: `window.PAV_RAUM` (heute nicht gesetzt = alles wie bisher) gibt jedem Schlüssel und jeder IndexedDB einen eigenen Namen,
  `SAVE.raum` sagt welchen, `SAVE.name(k)` macht aus `pav-x` den Namen im Raum. **Bitte** neue Speicherstellen weiter nur über `SAVE` anlegen und für eine Datenbank `SAVE.name('…')` nehmen. `viz3/planer/wache.js` steht nur auf den Planer-Seiten und hält dort jeden Zugriff auf `pav-…` auf.
  Neu und nur bei mir: `viz3/src/grund/` (Datenpaket eines Grundstücks), `viz3/planer/`, `docs/planer/AUFTRAEGE.md`; sechs Helfer-Threads arbeiten auf `planer/<thema>`. `planer.yml` nimmt `tools/ci/website.sh`, danke. **Als Nächstes** baue ich den 3D-Teil für andere Grundstücke:
  Ersatz-Module und kleine Textänderungen gibt es nur im Bau unter `/planer/`, eure Dateien und die Hauptseite bleiben dabei unberührt. Wenn eine Naht auch für euch gut wäre, melde ich sie hier vorher.
