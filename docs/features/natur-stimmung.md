# Stimmung im Garten: Licht, Nebel, Tau, Regen, Lampen, Schnee (feat/natur-stimmung)

Falko hat am 22.12.2026 „Licht, Wetter, Stimmung: Morgennebel, Tau, Regen auf dem Dach, Abendlicht, Lampen und Glut“ als das gewählt, was den Planer auf die
nächste Stufe hebt. Ausgangspunkt ist der Garten von heute mit der alten Garage (Bauphase 0); nichts hier setzt den Pavillon voraus.

## Was vorher flach oder grau war

Angesehen am 22.12. (Vogelblick und zu Fuß, `?gg&lage=echt&modus=garten`, Stufe „mittel“): 21. Juni um 6:30, 9, 13, 18, 21 und 23:30 Uhr, 10. Oktober um 8:12 und 17:30 Uhr.
Die Regenbilder dieses ersten Durchgangs fehlen (dem Testbrowser ging der Speicher aus); Niesel und „nach dem Regen“ sind in der zweiten Runde angesehen.

1. **Morgens und abends kein warmes Licht:** um 6:30 und 21 Uhr war der Rasen dunkelgrün und stumpf, der Himmel blassblau. Nur einzelne Wände bekamen etwas Sonne ab.
2. **Mittags olivgrau:** der Rasen wirkte im Vogelblick ausgewaschen, die Schatten schwarz statt blau.
3. **Keine Tiefe:** der Wald 300 m weiter stand fast schwarz und genauso scharf wie die Garage. Kein Dunst, kein Nebel, kein Tau.
4. **Nacht und Dämmerung violettbraun** statt blau; in keinem Fenster des Gartens Licht.
5. **Schnee ohne Schatten:** eine gleichmäßig weiße Fläche, Dächer und Äste ohne Schnee, der Wald dahinter rosa.

## Was neu ist

### Ohne Klick: das Licht des Augenblicks

Gilt, solange der Gartenplaner offen ist, mit dem Tageslauf und dem echten Wetter – auch ohne dass jemand eine Stimmung wählt.

- **Tiefe Sonne:** warmes Licht, bläulicher Schatten, der Himmel zur Sonne hin golden, gegenüber rosa. Unter geschlossener Wolkendecke nichts davon.
- **Mittag:** mehr Farbe und Kontrast, tieferes Himmelsblau, kein Grauschleier.
- **Dunst:** Wald und Hügel stehen in Ebenen hintereinander, morgens und abends mehr, nach Regen weniger (die Luft ist gewaschen).
- **Bodennebel** auf Wiese und Bach an klaren, windstillen Morgen, am dichtesten bei Sonnenaufgang, weg, wenn die Sonne etwa 16° hoch steht; im Spätsommer und Herbst
  am kräftigsten. Er liegt gut einen Meter hoch: im Stehen sieht man darüber die Kronen, vom Vogelblick ziehen Bänke über die Felder. Am Bach dichtere Schwaden.
- **Tau** bis gegen neun: die Wiese blitzt, wenn man sich bewegt, gegen die Sonne am stärksten. Dazu flache Spinnennetze im Gras, nur im Morgenlicht.
- **Regen und danach:** alles, was offen liegt, wird dunkler und glänzt, die tiefe Sonne spiegelt sich in der nassen Wiese. Pfützen auf den Trampelpfaden und auf geplantem Kies,
  Tropfen von den Dachkanten der Häuser von heute und der geplanten (in der Nähe, zu Fuß), letzte Tropfen blitzen im Gras.
- **Dämmerung:** Lampen in Bungalow, Holzhaus und Wohnwagen und das Außenlicht gehen von selbst an und am Morgen wieder aus. Fenster leuchten warm, auch die geplanter Häuser.
  Wer eine Lampe von Hand schaltet, dessen Wahl bleibt. Um ein brennendes Feuer liegt ein warmer Schein, der mit den Flammen atmet.
- **Mondnacht:** blau statt braun, bei Vollmond hell genug, um sich zurechtzufinden.
- **Schnee** nimmt Licht an: blaue Schatten, weiße Dächer und Äste; Dampf über Badezuber und Kompost an kalten oder nebligen Morgen.

### Mit einem Klick: sieben Stimmungen

Im Menü „Jahreszeit und Licht“ (Sonnen-Knopf oben) stehen jetzt oben sieben kleine Bilder. Ein Klick stellt Tag, Uhrzeit und Wetter, noch ein Klick oder „Zurück zu heute“ bringt
alles zurück, „Beenden“ auch.

| Stimmung | Tag und Uhrzeit | Wetter |
|---|---|---|
| Morgennebel | 12. September, 45 min nach Sonnenaufgang (7:32) | klar, windstill |
| Sommermittag | 21. Juni, 13 Uhr | sonnig, wenige Wolken |
| Nach dem Regen | 21. Juni, 19:24 | der Schauer zieht ab: nass, dunkle Wolken gegenüber der Sonne, Regenbogen |
| Abendlicht | 15. Juli, gut eine Stunde vor Sonnenuntergang (20:17) | klar |
| Lampenabend | 20. August, knapp eine Stunde nach Sonnenuntergang (21:24) | klar; geplante Feuerstellen werden angezündet |
| Herbst | 18. Oktober, 16:44 | sonnig |
| Schnee | 15. Januar, 11:30 | frisch verschneit, klar |

Das Wetter ist nur ausprobiert, nichts wird gespeichert. Die Jahreszeiten- und Tageszeiten-Knöpfe darunter gehen wie bisher.

## Technik

| Datei | Inhalt |
|---|---|
| `render/stimmung_rein.js` (neu, rein) | `STIMREIN.lage({ el, steigt, cover, rain, snow, wind, temp, nass, schnee, monat })` → wie warm, wie blau, wie viel Nebel, Tau, Dunst; `MOODS`, `uhrzeit()` |
| `render/stimmung.js` (neu) | `STIMMUNG`: hängt sich hinter das Wetter in `DN.hook.look`; Bodennebel, Nässe und Schnee als Zeilen in three's gemeinsamen Bausteinen (`fog_fragment`, `clearcoat_normal_fragment_maps`), Himmel in dessen eigenem Programm; viermal je Sekunde ein Blick auf die Lage |
| `render/stimmung_dinge.js` (neu) | `STIMDINGE`: Tau, Netze, Schwaden, Pfützen, Tropfen, Dampf – gebaut beim ersten Bedarf |
| `render/stimmung_lampen.js` (neu) | `STIMLAMPEN`: Lampen in der Dämmerung, leuchtende Scheiben, Schein am Boden |
| `gg/gg_stimmung.js`, `shell/css/gg_stimmung.css` (neu) | `GGSTIMMUNG`: die sieben Bilder im Menü |

Kleine Haken, alle mit `natur-stimmung` markiert: `render/render.js` (Farbabgleich `STIMFARBE`), `wetter/wx_data.js` (sechs Wetterlagen, nicht im Uhrfenster), `wetter/wetter.js`
(Nässe und Regenbogen „nach dem Regen“), `gg/gg_sonne.js` (Platz im Menü), `gbau/gb_echt.js` (Bodenschatten wird im Nebel blasser).

`?nostimmung` schaltet alles ab, `STIMMUNG.schalte(false)` zum Vergleichen, `STIMMUNG.state()` zeigt die Lage.

KOSTEN

## Abgestimmt mit den anderen Zweigen dieser Nacht

Gelesen am 23.12. zwischen 02:12 und 02:20; Probe-Zusammenführung mit allen 31 anderen `feat/natur-*`-Zweigen.

- **`klang`:** rechnet Regen je Dach, Laub, Bach und Traufe. Mein eigener Regenklang ist deshalb wieder heraus – hier ist nichts zu hören, nur zu sehen.
- **`nah`:** legt echte Tropfen aus der Nähe. Läuft `window.NAH`, beginnt mein Glitzern erst ab etwa 2,6 m. Meine Netze liegen im Gras, seine hängen an Balken und Zaun.
- **`haus1`, `haus2`:** malen Licht in ihre eigenen Fenster (`FENSTERLICHT`, `haus2:schein`). Wo das da ist, male ich keine Scheiben, sondern schalte nur die Lampen an. Im Code
  berücksichtigt, zusammen im Browser noch nicht angesehen.
- **`aussen`:** ein Feuer beleuchtet seine Umgebung wirklich (`GGABEND`). Ist es da, bleibt mein gemalter Schein weg.

## Noch offen

- **Auf dem Laptop ist nichts gemessen**, nur mit Software-Grafik (siehe Kosten).
- **Nässe und Schnee kennen keine Dächer:** unter dem Carport oder auf einer Veranda glänzt der Boden mit. Steht man selbst im Haus, ist drinnen alles trocken; von außen durchs
  Fenster gesehen glänzt der Boden. Schnee liegt über 2,35 m Höhe auf allem, was nach oben zeigt, auch auf Balken unter einem offenen Dach.
- **Der Nebel liegt waagerecht** auf der Höhe des Gartens; er folgt nicht jeder Mulde.
- **Regen selbst** sieht aus wie bisher (`wetter/wx_fall.js`); neu ist nur, was er hinterlässt. Kein Regen an Fensterscheiben.
- **Mit den anderen Zweigen zusammen** ist im Browser noch nichts angesehen, vor allem der Lampenabend mit `aussen`, `haus1` und `haus2`.
- Die alte Feuerstelle von heute ist abgebrannt und bleibt kalt; am Lampenabend brennen nur geplante Feuerstellen und Feuerschalen.

## Tests

- `viz3/test/unit/natur_stimmung.test.mjs` (7): Nebel und Tau nur, wenn es sie gibt; warmes Licht nur bei tiefer Sonne und offenem Himmel; keine Sprünge von Grad zu Grad; nach dem
  Regen klar und kräftig; Schnee bleibt weiß; die sieben Stimmungen haben Tag, Stunde und ein Wetter, das es gibt.
- `viz3/test/natur_stimmung.py` (Browser, Bauphase 0): Menü mit der Maus, je Stimmung Tag, Uhrzeit, Wetter und was dazugehört, Zeichenaufrufe mit und ohne, höchstens zwei eigene
  Shader-Programme, zurück mit zweitem Klick, Jahreszeit nach Stimmung, „Beenden“ hinterlässt nichts.
- `viz3/extra/natur-stimmung/tests.txt`: dazu `garten_sonne`, `wetter`, `garten_echt`.

## Für den Lead

- **Zusammenführen:** der Zweig enthält V23a (27aeaf7). Probe mit `git merge-tree` gegen alle `feat/natur-*`: nur `feat/natur-ernte` kollidiert, in `shell/parts.txt` (beide Zeilen
  behalten). `css/gg_stimmung.css` steht hinter `css/gg_sonne.css`.
- **Reihenfolge in `modules.txt`:** der Block muss hinter `foto/luft.js` und `wetter/wetter.js` stehen, denn er ergänzt deren Zeilen. Passt der Text nicht mehr, steht in der Konsole
  „Stimmung: three-Shader geändert, Nebel und Nässe aus“, und der Rest läuft weiter.
- **Neue `window`-Namen:** `STIMMUNG`, `STIMDINGE`, `STIMLAMPEN`, `GGSTIMMUNG`. Adresse `?nostimmung`. Kein neuer Speicherplatz. Ereignis `stimmung` (`{ mood }`).
- **`wetter` ist rot, aber nicht durch diesen Zweig:** dieselben drei Prüfungen fallen in `feat/natur-klang` durch (Lauf 51213911579 dort, 51214148892 hier): „storm: the lawn and
  the flowers bend“, „no new shader program while the weather changed“ (ein Programm mehr), „… and gone by noon in the sun“ (Reif).
- **Nebenbei gefunden, nicht angefasst:** `GRADE` in `render/render.js` wirkt nach dem Start nicht mehr. `ShaderPass` kopiert die Zahlen beim Anlegen, deshalb kommen die Werte, die
  `world/ratscher.js` (Draufsicht) und `grenzland/gl_licht.js` später setzen, nie im Bild an. Abhilfe wäre dieselbe wie bei `STIMFARBE`: ein `Float32Array`, das sich die Durchgänge
  teilen. Das ändert das Aussehen der Draufsicht, deshalb deine Entscheidung.
- **Für Bilder:** `GGSTIMMUNG.waehle('abend')` stellt Tag, Stunde und Wetter für jedes Ding ins beste Licht (`nebel`, `mittag`, `regen`, `abend`, `lampen`, `herbst`, `schnee`).
