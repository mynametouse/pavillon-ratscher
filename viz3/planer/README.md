# Der allgemeine Gartenplaner: der zweite Eingang

Adresse: https://mynametouse.github.io/pavillon-ratscher/planer/ · Einstieg für Sitzungen: `docs/planer/START.md`

- `bauen.sh <zielordner>` schreibt die fertige Seite in den Zielordner. `.github/workflows/planer-live.yml` ruft es für den Ordner `/planer/` der Website auf, `planer.yml` für die Tests nach `viz3/dist/planer/`.
- Bilder, Texturen, Modelle und Töne liegen eine Ebene höher (`window.ASSET_BASE = '../'`) und werden nicht kopiert.
- `wache.js` gehört als Erstes in die Seite, direkt im HTML und vor jedem anderen Skript: setzt `window.PAV_RAUM = 'gp'` (alles Gespeicherte heißt hier `gp-…`, `viz3/src/core/save.js`) und hält Ratschers `pav-…` außer Reichweite. Was dagegen
  verstößt, steht in `window.GP_WACHE.verstoesse`; die Liste muss leer bleiben.
- `tests.txt`: die Browser-Tests, die bei jedem Push auf `planer/**` laufen, einer je Zeile (`viz3/test/<name>.py`).
- `index.html` ist nur ein Platzhalter, bis Etappe 0 die erste Seite liefert.
