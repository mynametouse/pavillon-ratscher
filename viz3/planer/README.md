# Der allgemeine Gartenplaner: der zweite Eingang

Adresse: https://mynametouse.github.io/pavillon-ratscher/planer/ · Einstieg für Sitzungen: `docs/planer/START.md`

- `bauen.sh <zielordner>` schreibt die fertige Seite in den Zielordner. `.github/workflows/planer-live.yml` ruft es für den Ordner `/planer/` der Website auf, `planer.yml` für die Tests nach `viz3/dist/planer/`.
- Bilder, Texturen, Modelle und Töne liegen eine Ebene höher (`window.ASSET_BASE = '../'`) und werden nicht kopiert.
- `wache.js` gehört als Erstes in die Seite, direkt im HTML und vor jedem anderen Skript: setzt `window.PAV_RAUM = 'gp'` (alles Gespeicherte heißt hier `gp-…`, `viz3/src/core/save.js`) und hält Ratschers `pav-…` außer Reichweite. Was dagegen
  verstößt, steht in `window.GP_WACHE.verstoesse`; die Liste muss leer bleiben.
- `tests.txt`: die Browser-Tests, die bei jedem Push auf `planer/**` laufen, einer je Zeile (`viz3/test/<name>.py`).
- Seiten: `index.html` (Regal, `gaerten.js`), `neu.html` (Grundstück in vier Schritten, `start.js`, ab Schritt 3 `weiter.js`), `garten.html` (3D, `laden.js` liest das Datenpaket und startet dann das Programm). Probeseiten je Paket: `probe/<paket>.html`.

## Die Naht: Ratschers Programm, für jedes Grundstück

`bauen3d.py` kopiert `viz3/src`, wendet die Listen aus `naht.py` auf die Kopie an und bündelt sie. **An `viz3/src` selbst ändert sich dabei nichts**, die Hauptseite bleibt also gleich, was auch immer hier steht.

| Liste | Was sie tut |
|---|---|
| `RAUS`, `BLEIBT` | Module weglassen (Dorf, Werkstatt, Pavillon …), Ausnahmen davon |
| `src/grund/ersatz/<name>.js` | steht für `src/<name>.js` ein, mit denselben Exporten |
| `DAZU` | eigene Module, je mit dem Modul, hinter dem sie kommen (es darf kein weggelassenes sein) |
| `TEXT`, `SEITE` | Stellen ersetzen; jede muss **genau einmal** passen, sonst hält der Bau an und nennt sie |
| `WORTE` | Wörter in Sätzen, nach Mustern |

- Jedes Paket hat seine eigene Liste `naht_<paket>.py` mit denselben Namen, sie kommt von selbst dazu. `naht.py` ändert nur der Haupt-Thread.
- Ändert Ratscher eine Stelle, an der eine Naht hängt, hält der Bau beim nächsten Einmischen von `src` an. Dann die Stelle hier nachziehen, nie dort.
- Auf dem Bau aus Tests: `garten.html?beispiel=hang&gg`. Ohne `&gg` zeigt ein automatischer Browser die alte Oberfläche.

