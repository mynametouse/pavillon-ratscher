# Ganze Gärten für jedes Grundstück (`viz3/src/entwurf/`)

Gebaut am 28.12.2026 im Straßen-Chat für den allgemeinen Gartenplaner (Falko, 28.12.2026, 0:41 und 0:51 Uhr). Die Module liegen auf `src`, stehen aber **nicht** in `viz3/src/modules.txt`: Falkos eigene Seite kennt sie nicht. Der Planer nimmt sie über `viz3/planer/naht.py` (`DAZU`) in seinen Bau.

- **Wie man entwirft:** der Skill `.claude/skills/gartenentwurf/SKILL.md`. Claude Code lädt ihn in diesem Repo von selbst.
- **Aufruf, Optionen, Aufbau, was fehlt:** `.claude/skills/gartenentwurf/referenz/motor.md`.
- **Tests:** `node --test viz3/test/unit/entwurf.test.mjs` (rund 25 s), das große Zufallsfeld mit `ENTW_ZUFALL=300`; das Fenster im Browser `viz3/test/entwurf_fenster.py`.

- **Englisch:** jeder Satz geht ganz durch `ENTWORTE.T`, die Übersetzung aller gut 400 Texte liegt in `viz3/extra/entwurf/englisch.json` („Deutsch“: „English“, zum Einpflegen in die Tabellen des Planers). Der Test verlangt sie für jeden neuen Satz.

Warum neu und nicht am alten Generator (`gbau/gb_ideen.js`) weiter: Der setzt einzelne Dinge an gute Stellen und teilt das Grundstück nie auf. Gemessen am 28.12.2026 an sechs Beispiel-Grundstücken des Planers waren 38 bis 63 Prozent der freien Fläche gestaltet. Der neue teilt immer alles auf. Die Ecken (`gb_szenen*.js`), Beläge, Hecken, Beete und Hütten des Programms bleiben die alten.

## Geprüft am 28.12.2026

- 840 Entwürfe auf 120 zufälligen Grundstücken (200 bis 1.600 m², jede Himmelsrichtung, Hang bis 20 %, Breite −43 bis 60 Grad): keine Fläche ohne Aufgabe, nichts über der Grenze oder im Haus, jeder Raum zu erreichen; im Mittel 95 von 100 Punkten, der schwächste 74, bei nur einer Zeichnung je Idee.
- Vierzehn gezeichnete Grundstücke von 168 m² (Stadthof) bis 3.362 m² (Bauernhof), jede Idee auf jedem: der Test, der bei jeder Änderung läuft.
- 108 Entwürfe auf den 16 Beispiel-Grundstücken des Planers, beurteilt mit dessen eigenem Prüfer (`ENTWPRUEF`) und den Beratern des Programms: keine Warnung, rund hundert kleine Hinweise.
- Das Fenster im Browser: 20 von 20 Prüfungen, längste Pause beim Rechnen rund 0,2 s.
- In der 3D-Seite des Planers (Stand 33bc77460, nur auf dem Chat-Rechner zusammengebaut): Fenster öffnen, Ecke dazu, „In den Garten legen“, auf dem Hang und auf der L-Form. Die Dateien dafür liegen in `viz3/extra/entwurf/planer/`.
- Nicht geprüft: an einem echten Grundstück mit Menschen, die dort wohnen. Die Punkte messen Regeln aus der Fachliteratur, nicht Geschmack.
