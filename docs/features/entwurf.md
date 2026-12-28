# Ganze Gärten für jedes Grundstück (`viz3/src/entwurf/`)

Gebaut am 28.12.2026 im Straßen-Chat für den allgemeinen Gartenplaner (Falko, 28.12.2026, 0:41 und 0:51 Uhr). Die Module liegen auf `src`, stehen aber **nicht** in `viz3/src/modules.txt`: Falkos eigene Seite kennt sie nicht. Der Planer nimmt sie über `viz3/planer/naht.py` (`DAZU`) in seinen Bau.

- **Wie man entwirft:** der Skill `.claude/skills/gartenentwurf/SKILL.md`. Claude Code lädt ihn in diesem Repo von selbst.
- **Aufruf, Optionen, Aufbau, was fehlt:** `.claude/skills/gartenentwurf/referenz/motor.md`.
- **Tests:** `node --test viz3/test/unit/entwurf.test.mjs` (rund 25 s), das große Zufallsfeld mit `ENTW_ZUFALL=300`; das Fenster im Browser `viz3/test/entwurf_fenster.py`.

Warum neu und nicht am alten Generator (`gbau/gb_ideen.js`) weiter: Der setzt einzelne Dinge an gute Stellen und teilt das Grundstück nie auf. Gemessen am 28.12.2026 an sechs Beispiel-Grundstücken des Planers waren 38 bis 63 Prozent der freien Fläche gestaltet. Der neue teilt immer alles auf. Die Ecken (`gb_szenen*.js`), Beläge, Hecken, Beete und Hütten des Programms bleiben die alten.
