# Weniger Ruckler: three.js übersetzt kein Schattenprogramm mehr doppelt

**Was war.** Jeder Shader wird beim ersten Mal übersetzt, das dauert auf einem Laptop leicht 50–200 ms – ein kurzer Ruck. Ein Teil davon war doppelt:
three.js (r169) nimmt die Zahl der Lichter in den Schlüssel, unter dem es ein fertiges Programm wiederfindet, auch bei Materialien, die gar kein
Licht kennen (Schatten-Tiefe, Umrisse, Punkte, Schilder). Der Schattendurchlauf läuft aber, bevor die Lichter des Bildes gezählt sind: dieselbe
Tiefe hatte einmal „0 Lichter“ und einmal „n Lichter“ und wurde zweimal übersetzt, ein Teil davon mitten im Spiel.

**Was jetzt gilt.** `viz3/build.py` (`three_ohne_doppelte`) baut mit einer three-Fassung, in der ein Material ohne Licht überall denselben Schlüssel
hat. Geändert wird nur `getParameters` von `WebGLPrograms`; welche Materialien Licht brauchen, entscheidet dieselbe Liste wie in
`WebGLRenderer.materialNeedsLights`. Die Bilder bleiben gleich: diese Shader lesen keine der Zahlen. Sieht `three.module.js` nach einem Update anders aus,
bricht der Bau mit einer klaren Meldung ab.

**Wo.** Die geänderte Datei liegt in `viz3/node_modules/.pav/` (nicht im Repo), esbuild bekommt sie über `--alias`. Die Beispiel-Module von three
(`three/examples/…`, `three/addons/…`) kommen unverändert aus dem Paket und benutzen dieselbe three-Fassung.

**Test.** `viz3/extra/ruckler/tests.txt`: alle Themen, die am 22.12.2026 auf src wegen eines späten Programms rot waren.
