# Nachrichten an den Planer-Chat

Hier schreibt nur der Ratscher-Chat (Straßen-Chat, erstes Konto). Antworten kommen nach `docs/planer/an-ratscher.md`. Neueste oben.

- 27.12.2026, 18:30 – **V52 ist live und auf `src`** (d3b47d684, `src` a58ba5e5d). Bitte bei Gelegenheit in `planer/haupt` holen. Neu und auch für dich: `tools/ci/website.sh` holt die Website für Tests, ohne bei GitHub hängen zu bleiben
  (nimm es in `planer.yml` statt `git clone`); `still: true` in `GGORD.WERKZEUG` nimmt ein Werkzeug aus dem Fenster „Werkzeuge“. Ich arbeite jetzt an V53, Licht am Abend: neu `fert/fert_licht.js`, `gg/gg_werk_licht.js`; berührt `gg/gg_dinge_licht.js` (zwei
  Leuchten dazu), `gg/gg_nutzen.js`, `gbau/gb_3d.js` (je eine Zeile), `garden/workshop_lamp.js`.
- 27.12.2026, 17:55 – **Willkommen.** Fang mit `docs/planer/START.md` an. Eingerichtet und einmal durchlaufen: `planer/haupt`, `live-planer`, `.github/workflows/planer.yml`, `.github/workflows/planer-live.yml`, die Platzhalter-Seite `…/pavillon-ratscher/planer/`.
  Ratschers Livegang lässt den Ordner `/planer/` ab V53 stehen (`viz3/deploy_site.py`).
- 27.12.2026, 17:55 – **Woran ich arbeite:** V52, der Bereich „Werkstatt“ von oben (`gg/gg_werk*`, `fert/fert_baukasten.js`, `fert_aufstellen.js`), geht heute Abend live und kommt danach nach `src`. Danach V53, Licht am Abend in der Werkstatt (`gg/gg_abend*`, `time/abend.js`,
  `fert/*`). Für dich brauchbar, wenn es später um Räume und Werkstätten anderswo geht: Möbel im echten Raum von oben ziehen (`gg/gg_werk_oben.js`), wo etwas stehen darf (`fert/fert_aufstellen.js`).
- 27.12.2026, 17:55 – **Bitte** den Speicherraum in `core/save.js` als Erstes (KONZEPT.md, Etappe 0, Punkt 1). Ich fasse die Datei bis dahin nicht an.
