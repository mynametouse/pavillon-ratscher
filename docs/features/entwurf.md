# Ganze Gärten für jedes Grundstück (`viz3/src/entwurf/`)

Gebaut am 28.12.2026 im Straßen-Chat für den allgemeinen Gartenplaner (Falko, 28.12.2026, 0:41 und 0:51 Uhr). Seit V56 läuft der Motor auch in Falkos eigenem Garten: Beide Seiten laden dieselben Module (`viz3/src/modules.txt`: `gg/gg_ort.js`, `grund/entwurf_ein.js`), es gibt keine Naht mehr dafür.

- **Wie man entwirft:** der Skill `.claude/skills/gartenentwurf/SKILL.md`. Claude Code lädt ihn in diesem Repo von selbst.
- **Aufruf, Optionen, Aufbau, was fehlt:** `.claude/skills/gartenentwurf/referenz/motor.md`.
- **Tests:** `node --test viz3/test/unit/entwurf.test.mjs` (rund 25 s), das große Zufallsfeld mit `ENTW_ZUFALL=300`; das Fenster im Browser `viz3/test/entwurf_fenster.py`.

- **Englisch:** jeder Satz geht ganz durch `ENTWORTE.T`, die Übersetzung aller gut 400 Texte liegt in `viz3/extra/entwurf/englisch.json` („Deutsch“: „English“, zum Einpflegen in die Tabellen des Planers). Der Test verlangt sie für jeden neuen Satz.

Warum neu und nicht am alten Generator (`gbau/gb_ideen.js`) weiter: Der setzt einzelne Dinge an gute Stellen und teilt das Grundstück nie auf. Gemessen am 28.12.2026 an sechs Beispiel-Grundstücken des Planers waren 38 bis 63 Prozent der freien Fläche gestaltet. Der neue teilt immer alles auf. Die Ecken (`gb_szenen*.js`), Beläge, Hecken, Beete und Hütten des Programms bleiben die alten.

## In Falkos eigenem Garten (V56)

Im Regal „Gärten“ steht zuerst die Gruppe „Für dein Grundstück gezeichnet“: sechs Gärten um das herum, was dort steht. Bungalow, Gewächshaus, Waschhaus, Holzhaus, Garage und Werkstatt bleiben, ebenso jeder Baum, die Hecke, der Bach und die Wege von heute. „Wünsche angeben“ öffnet das Fenster des Planers mit seinen Fragen, dem Plan zum Anklicken und den Ecken.

| Datei | Aufgabe |
|---|---|
| `gg/gg_ort.js` GGORT | rein: `GGIDEEN.site0()` (Falkos Zeichnung) → das Grundstück, wie der Motor es liest (Norden oben, Belag und Wege von heute, Höhen, Türen der Reihe nach), und eine Idee wieder zurück in die Zeichnung |
| `gg/gg_ideen.js` `ort()`, `heim()` | der Weg hin und her; auf der Seite des Planers ist beides nichts, dort ist das Grundstück schon so gebaut |
| `gg/gg_ideen.js` `site0()` | wird neu gelesen, sobald etwas von heute von Hand berichtigt wurde: Häuser, Grenze, Zäune, Bäume, Sträucher, kleine Dinge. Ein Baum, der „fehlt“, ist keiner mehr |
| `grund/entwurf_ein.js` ENTEIN | Regal und Fenster, für beide Seiten |
| `grund/klima/standort.js` `hier()` | Klima und Boden für eine Seite ohne Paket |

- **Zeit:** rund sieben Sekunden für alle sechs, neben der Seite gerechnet (`dist/lazy/entwurf.js`); Falko kann solange weitermachen.
- **Preise:** 31.400 bis 41.100 €, aus derselben Einkaufsliste wie alles andere (Stand 28.12.2026, Richtwerte).
- **Noch nicht:** Boden formen und Stufen. Kennt der Katalog der Seite `boden-eben` nicht, zeichnet der Motor keine ebenen Plätze und keine Treppen; sobald `grund/formen/` in der Basis hängt, kommt es von selbst.
- **Tests:** `viz3/test/unit/natur_entwurf.test.mjs` (Falkos Grundstück als Datei: `fixtures/garten_site0_echt.json`), `viz3/test/natur_entwurf.py` (`regal`, `richtig`, `fenster`).

## Geprüft am 28.12.2026

- 840 Entwürfe auf 120 zufälligen Grundstücken (200 bis 1.600 m², jede Himmelsrichtung, Hang bis 20 %, Breite −43 bis 60 Grad): keine Fläche ohne Aufgabe, nichts über der Grenze oder im Haus, jeder Raum zu erreichen; im Mittel 95 von 100 Punkten, der schwächste 74, bei nur einer Zeichnung je Idee.
- Vierzehn gezeichnete Grundstücke von 168 m² (Stadthof) bis 3.362 m² (Bauernhof), jede Idee auf jedem: der Test, der bei jeder Änderung läuft.
- 108 Entwürfe auf den 16 Beispiel-Grundstücken des Planers, beurteilt mit dessen eigenem Prüfer (`ENTWPRUEF`) und den Beratern des Programms: keine Warnung, rund hundert kleine Hinweise.
- Das Fenster im Browser: 20 von 20 Prüfungen, längste Pause beim Rechnen rund 0,2 s.
- In der 3D-Seite des Planers (Stand 33bc77460, nur auf dem Chat-Rechner zusammengebaut): Fenster öffnen, Ecke dazu, „In den Garten legen“, auf dem Hang und auf der L-Form. Die Dateien dafür liegen in `viz3/extra/entwurf/planer/`.
- Nicht geprüft: an einem echten Grundstück mit Menschen, die dort wohnen. Die Punkte messen Regeln aus der Fachliteratur, nicht Geschmack.
