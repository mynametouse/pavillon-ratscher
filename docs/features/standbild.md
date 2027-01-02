# Standbild wie ein Foto (V21m, 16.12.2026)

Falko, 16.12.2026 23:18–23:22: „ich brauche etwas mit Effekt“ – angeklickt „Standbild wie ein Foto“ (dazu Häuser und Pflanzen echt),
dann „nur eine Sache schnell fertig“.

## Was man sieht
Steht die Kamera, wird das Bild in gut einer Sekunde glatter: Kanten von Dächern, Wänden, Zäunen und Drähten ohne Treppen, Blätter
der Hecken und Kronen ruhig statt flimmernd, das Gras in der Ferne ohne dunkle Körner, die Kontaktschatten (AO) ohne Rauschen. Beim
Bewegen bleibt alles wie bisher – die erste Bewegung bricht ab.

## Wie
`render/standbild.js` (`STANDBILD`): der Composer zeichnet das stehende Bild noch einmal und noch einmal, die Kamera jedes Mal um einen
Bruchteil eines Pixels verschoben (Halton 2, 3, `cam.setViewOffset`, danach zurück), in seine eigenen Puffer; die Bilder werden in zwei
Half-Float-Zielen gemittelt und aufs Bild kopiert. Probe 0 ist das stehende Bild wie bisher (ohne Verschiebung). Je Stufe höchstens
16 / 12 / 8 Proben (hoch / mittel / schnell) und höchstens etwa 1,2 s der Zeit, die die Karte für ein stehendes Bild braucht; die
erste Probe nach 300 ms Stillstand (eine Pause zwischen zwei Zügen zeichnet nichts mehr).

- **Frame-Schleife** (`game/game.js`, markiert): das erste stehende Bild ist Probe 0 (`STANDBILD.still(now, false)`), solange nichts ein
  Bild verlangt, je Frame eine Probe mehr (`STANDBILD.weiter`), ein bewegtes Bild bricht ab (`STANDBILD.halt`).
- **Nur eine Animation** (`core/assets.js`: `markDirty(shadow, anim)` und `DIRTY.echt`): die Wellen des Wassers (`foto/wasser.js`,
  bis 15 Bilder je Sekunde, solange Wasser im Bild ist) rufen `markDirty(false, true)`. Im Vogelblick und Plan wird ein solches Bild
  eine Probe mehr im laufenden Mittel (eine neue Probe zählt mindestens 1/8 – die Wellen wirken wie mit einer Sekunde Belichtung),
  zu Fuß fängt es neu an (eine Figur daneben zöge sonst eine Spur). Jede andere Änderung fängt neu an.
- **Aus:** ohne Grafikkarte (Software-Grafik – auch der Testbrowser; `?standbild=an` schaltet es dort ein), `?nostandbild`, die geteilte
  Ansicht der Zeitreise (`RENDER.draw`), eine Kamera, deren Bild jemand anderes verschiebt.
- **Am Handy** (2.1.2027) ist das Bild viermal so fein. Dort liegt das Mittel in einem Ziel statt in zweien (die Karte legt jede Probe selbst darüber), und die nächste Probe wartet, bis die Karte mit der vorigen
  fertig ist: eine Marke in ihrer Reihe, nach der gefragt und auf die nie gewartet wird (`STANDBILD.S.karte`). Braucht sie lange, gibt es weniger Proben, und auch bewegte Leute im stehenden Bild kommen seltener.
- **Kosten:** keine im bewegten Bild; im Stand die Proben (je ein stehendes Bild) bis zur Anzahl, danach nichts. Zwei kleine
  Programme, beim Laden übersetzt – im Stand kommt kein Shader-Programm dazu. Zwei Ziele in Bildgröße (Half-Float).

## Test
`viz3/test/standbild.py` (Thema `viz3/extra/standbild/tests.txt`): Probe 0 gleich dem bisherigen Bild, die Proben eine nach der anderen
bis zur Anzahl, die Verschiebung nach jeder zurück, kein neues Programm, das Mittel dasselbe Bild (mittlere Abweichung unter 3/255)
mit ruhigeren Kanten (Energie zwischen Nachbarpixeln 3,6 → 2,3), Bewegung und Änderung fangen neu an, eine Animation zählt im
Vogelblick weiter und fängt zu Fuß neu an, abgeschaltet zeichnet die Schleife wie bisher. Bilder: `out/standbild/`.

## Offen
- Weiche Schatten im Standbild (die Kante nach der Entfernung zum Werfer): braucht die Ableitungen des Schattenorts außerhalb von
  Verzweigungen (Direct3D) – nicht gemacht.
- Ein Schalter im Menü Grafik (bisher nur `?nostandbild`); auf Falkos Laptop nicht gemessen.
