# Nahdetail: Schrauben, Fugen, Moos, Spinnweben, Morgentau (natur-nah)

Falko, 22./23.12.2026: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“; angekreuzt: Nahdetail. Wer nah
herangeht, soll sehen, was man in Wirklichkeit sieht. Zweig `feat/natur-nah`, Basis 0a8e495.

## Was neu ist

Eine Schicht, die nur um das Auge herum lebt (je nach Ding 2,5 bis 8 m, weich ein- und ausgeblendet) und auf geplante Bauten, die Gebäude von heute und
den Boden wirkt. Nichts davon ist hingewürfelt – jedes Ding sitzt da, wo es hingehört:

- **Schrauben und Nägel nur, wo Holz auf Holz liegt.** Zu jedem Brett wird gesucht, welches Holz dahinter liegt; darüber stehen die Köpfe in einer Reihe,
  je nach Brettbreite einer, zwei oder drei, nie unter einer Leiste oder Verkleidung, die den Kopf verdecken würde. Liegen zwei Hölzer dicht hintereinander,
  gibt es trotzdem nur eine Reihe. Ein Bau hat **eine** Art: außen Edelstahl mit Stern, im Raum gelb verzinkt mit Kreuz, ein alter Bau Nägel, von denen
  einige rosten.
- **Beschläge:** Pfostenschuh aus Stahl zwischen Fundament und Pfosten mit zwei Schraubbolzen, Winkel unter der Pfette (nur wo kein Kopfband sitzt, mit Test),
  Balkenschuhe, wo ein Balken seitlich an einen anderen stößt, Holznägel in den Zapfen der Kopfbänder, Gummidichtung um jede Scheibe. Türen geplanter Häuser:
  zwei lange Bänder mit Schrauben und Bolzen auf der Seite, zu der sie aufgehen, innen ein Schieberiegel, Halter unter dem Griff; Glastüren drei Rollenbänder.
- **Holz:** Hirnholz mit Jahrringen und Rissen an jedem sichtbaren Schnittende (jedes ein anderer Ausschnitt), Trockenrisse an dicken Hölzern, gebrochene
  Kanten (eine gemalte Fase: der Körper selbst bleibt kantig), Äste in der Innenschalung, ab und zu ein Harztropfen. Aus Armlänge hat das Holz eine feine Maserung mit Poren, Stein und Beton ein Korn (das Foto allein wird da weich).
- **Moos nach Himmelsrichtung:** einzelne Polster und Algenschleier am Fuß der Nordseite, ein Moosband an Fundamenten, auf der Nordhälfte des Dachs, in den
  Fugen der Trockenmauer. Auf einer Südwand wächst keins (Test). Flechten auf Stein und Dach, auch in der Sonne.
- **Wetter:** Wasserläufe unter den Enden der Fensterbänke, Erdspritzer am Wandfuß, Rostfahnen unter alten Nägeln, Staubrand und Tropfflecken auf Scheiben.
- **Spinnweben:** Radnetz im Winkel von Kopfband und Pfette, zwischen Zaunlatten, wirre Netze unter der Traufe und in den oberen Ecken eines Raums. Nie in
  einer Türöffnung oder ihrem Schwenk (Test). Die Fäden glänzen quer zum Licht wie echte Seide; morgens hängen Tautropfen daran.
- **Morgentau** (Frühling bis Herbst, klare stille Nächte, bis gegen neun Uhr): Tropfen auf Halmen, Klee, Netzen, Bank und Tisch. Nach einem Schauer
  Regentropfen, bis es abtrocknet. Eine Schneckenspur, die vormittags noch glänzt.
- **Boden, wo man steht:** kurze Grasbüschel, dicht um die Füße und nach außen dünner, Klee in Flecken, Gänseblümchen, Wegerich, Löwenzahn, Kiesel, Erdkrümel, dürre Halme, Zweige; Moos im Schatten der
  Kronen, darunter im Herbst Laub, unter Eichen Eicheln, selten eine Feder. In jedem zweiten Winkel des Gartens eine Ameisenstraße, die läuft.
- **Auf dem Tisch** und der Bank: einzelne Blätter (im Oktober mehr), selten eine Feder.

Nebenbei berichtigt: „Stülpschalung (waagerecht)“, Blockbohlen und die Latten von Holzlager, Sichtschutz und Dusche zeigten **senkrechte** Bretter – das
Brettbild stand quer. Sie liegen jetzt waagerecht. Derselbe Fehler auf den Leisten der Sauna (`liner`): Bank und Rückenlehne sahen gemauert aus, die Fugen laufen
jetzt längs (vorher auf 0 von 156 Leistenseiten, jetzt auf 134; bei den Pfosten der Bank stimmt je die Hälfte). Die gestrichene Schalung geplanter Häuser verwittert am Fuß wie die Lärche des Gartens.

## Technik

| Datei | Inhalt |
|---|---|
| `gbau/gb_nah.js` (neu, rein) | `GBNAH.erzeuge(B, { az, alter, monat, key })`: aus den Teilen eines Baus (Kasten, Stab, Prisma, Stein) Schrauben (`halt`: was trägt dahinter?), Beschläge, Hirnholz, Risse, Moos (`feucht`: Nordanteil, Neigung, Höhe), Wasserläufe, Netze (`rad`, `winkelnetz`); ein Generator in kleinen Schritten |
| `render/nah_boden.js` (neu, rein) | `NAHBODEN.zelle(ix, iy, o)`: was auf 1,25 m Boden liegt und wächst, nach der Bodenkarte des Bewuchses und den Bäumen; `strasse`: Ameisen |
| `render/nah_rein.js` (neu, rein) | `NAHREIN.wetter`: wie viel Tau, Tropfen, Schneckenspur zu Uhrzeit, Monat, Wolken, Wind, Regen |
| `render/nah_heute.js` (neu) | liest die Kästen der Gebäude von heute aus ihren zusammengefassten Netzen zurück (36 Ecken, sechs Normalen, Name des Materials) |
| `render/nah_tuer.js` (neu) | `NAHTUER.beschlag(D)`: Bänder, Riegel und Griffhalter einer Tür als ein kleines Netz in `MAT.blacksteel`, Kind des Türblatts (schwenkt mit); was wohin gehört, rechnet `GBNAH.tuer` |
| `render/nah.js` (neu) | die Schicht: zwei Instanz-Netze mit **einem** Material und **einem** Shader-Programm (`nah`), beim Laden vorgewärmt; was flach liegt, Fäden und Tropfen in einem Aufruf, Pflanzen (schreiben Tiefe) im zweiten; dazu je nahem Bau ein kleines Netz Beschläge in `MAT.galv` |
| `render/nah_zellen.js`, `viz3/extra/natur-nah/dist/nah/*.webp` | die Bildtafel (1024², Farbe + Neigung/Rauheit, zusammen 0,57 MB), selbst gerechnet mit `tools/garten/nah_bilder.py`; die Tabelle ihrer Felder |
| `core/assets.js` (Haken `natur-nah`) | feine Maserung in den Materialien mit `grime`, nur näher als 2,4 m; jede Korngröße blendet aus, bevor sie feiner als ein Bildpunkt wird (sonst Strickmuster am Zaun); kein neues Programm, keine Textur |
| `gbau/gb_3d.js` (Haken `natur-nah`) | waagerechte Bretter; geplante Schalung mit der Verwitterung von `MAT.larch` (gleiche Zahlen, gleiches Programm) |

- **Je Bild:** ein Budget von 1,6 ms, nur wenn ein neues Ding in die Nähe kommt. Es wird nach jedem Schritt geprüft, ein einzelner Schritt kann es also
  überziehen (Zahlen unter Kosten). Der Puffer wird neu gefüllt, wenn man 60 cm gegangen ist. Im Stand nichts (die Ameisen bitten um zehn Bilder je Sekunde,
  wenn man vor ihnen hockt).
- **Weich:** jede Instanz hat ihre Reichweite, der Shader blendet nach Abstand aus; der Puffer hält 75 cm mehr, als man sieht.
- **Stufen:** „hoch“ volle Reichweite, „mittel“ 92 %, „schnell“ 55 %, kein Boden, keine Ameisen und keine feine Maserung. `?nonah` lässt alles weg, auch
  die Maserung (`NAHAN` in `core/assets.js`).
- **Puffer:** 8.600 Pflanzen und 12.000 flache Teile, Fäden und Tropfen. Wird es zu viel, fallen zuerst die Tautropfen weg, nie die Netze (Test).
- **Andere Module** können eigene Dinge melden: `NAH.quelle(id, { x, y, r, sig, baue })`.

## Kosten

Gemessen im Testlauf 51210061212 (Stand 8cc894a, Stufe „mittel“, 28 Ansichten, jede ohne und mit der Schicht, 1280 × 760, Software-Grafik):

| | ohne | mit | Unterschied |
|---|---|---|---|
| Zeichenaufrufe je Bild | 266 bis 571 | gleich viele | −2 bis +3, Mitte 0 (Schwankung des übrigen Gartens) |
| Dreiecke je Bild | rund 1,2 bis 2,0 Mio. | | +3.858 bis +26.779, Mitte +12.367, höchstens 2,0 % |
| Shader-Programme | 189 | 189 | **ein** neues insgesamt (Basis 188), beim Laden vorgewärmt |
| Texturen je Programm | | höchstens 16 | unverändert |

- Von der Bauart her sind es ein bis zwei Aufrufe für die Schicht, dazu je einer für die Beschläge eines nahen Baus und je naher Tür.
- **Rechnen:** Ein Haus auszurechnen dauert 11 bis 13 ms, verteilt auf 150 bis 200 Schritte; der längste Schritt 0,73 ms, eine Bodenzelle 0,2 ms (Minimum aus neun
  Läufen in Node, also warm und ohne Störung). Im Browser des Testlaufs, kalt und auf einem langsamen Rechner, war der längste Schritt 11,5 ms; damals waren die
  Schritte noch gröber.
- **Nicht gemessen:** Zeit je Bild auf echter Grafik. Der Test misst sie seit 1849bcc an fünf Ansichten ohne und mit Schicht, ein Lauf damit steht noch aus. Der
  Testlauf mit dem dichten Boden dauerte 1.556 statt 629 s, aber auch das Laden 54 statt 29 s: Der Rechner war langsamer, was die Schicht kostet, sagt das nicht.
- Weil die Halme viel Fläche überdecken, reichen sie auf „mittel“ nur 74 % so weit wie auf „hoch“.

## Noch offen

- **Im Bild noch nicht bestätigt** (gebaut, mit Unit-Tests oder Vorschau geprüft, aber in keinem Browserbild gesehen): die Ameisenstraße (im Lauf 51210061212 waren die 27 Ameisen kaum
  zu erkennen, jetzt sind es drei- bis fünfmal so viele; ihre Bewegung hat noch niemand angesehen), Regentropfen auf großen Flächen, das neue Gras, die neue Maserung, Äste in der
  Innenschalung, Saunabänke, Federn, Eicheln und Herbstlaub (der Test läuft im Juni), Rollenbänder der Glastür im Ganzen.
- Der **Boden aus Kopfhöhe** hatte in den Bildern von 8cc894a kaum einen sichtbaren Unterschied. Ob das neue Gras das ändert, zeigt erst der nächste Lauf (`boden_steh`, `boden_hock`).

- **Fasen** sind gemalt, die Körper bleiben kantig: Im Gegenlicht ist der Umriss eines Balkens eine scharfe Linie.
- **Tau** liegt auf den kurzen Büscheln, dem Klee, Netzen und waagerechten Flächen, nicht auf den hohen Halmen der Wiese und nicht auf Sträuchern (`bewuchs/`).
- **Zapfen** sieht man nur an ihrem Holznagel; Zapfen und Zapfenloch selbst sind nicht gebaut.
- **Türen von heute** haben noch keine Bänder und Riegel, nur die geplanter Häuser.
- **`natur-boden`** (kommt mit 29b7aa9) kennt Trampelpfade, trockene und feuchte Stellen. Die Büschel dieser Schicht wissen davon noch nichts und wachsen auch auf einem Trampelpfad
  gleich dicht: `NAHBODEN.zelle` könnte `BODENECHT` fragen.
- Auf dem Laptop selbst ist nichts gemessen, nur im Testlauf mit Software-Grafik (Zahlen unter Kosten).

## Tests

- `viz3/test/unit/natur_nah.test.mjs` (18): Schrauben nur, wo Holz auf Holz liegt, und offen an der Luft; eine gerade Reihe über dem Ständer; keine zwei Reihen
  dicht untereinander, eine Art je Bau; Moos nach der Himmelsrichtung; kein Netz in der Tür; Hirnholz nur, wo man es sieht; gleiche Dinge, gleiche Details; Tau;
  Bretter der Bilder; Beschläge; Türbänder auf der richtigen Seite; Äste nur in der Innenschalung; Boden nah dicht, fern dünn, nichts auf Kies; Puffer groß genug bei Tau;
  keine Schrauben auf der Tischplatte; Spritzer laufen oben weich aus; kein Winkel neben einem Kopfband; Brettenden zeigen die äußeren Ringe,
  nicht den gerissenen Kern.
- `viz3/test/natur_nah.py` (`?bauphase=0`): dieselben Ansichten aus 30 cm bis 1 m ohne und mit der Schicht (`viz3/extra/natur-nah/views.json`), Kosten, Zeit je Bild, Texturen
  je Programm; nichts hängt an der Garage späterer Phasen.

## Für den Lead

- **Vor dem Veröffentlichen im Browser ansehen:** Im Browser geprüft ist der Stand 8cc894a (Lauf 51210061212). Alles danach ist nur mit Unit-Tests, Lint und Vorschau
  geprüft. Das wichtigste davon ist der Shader-Text in `core/assets.js` (`NAH_GLSL`): Er gilt für alle Holz- und Steinflächen mit `grime`.

- Neuer Name auf `window`: `NAH`. Block `# natur-nah` in `modules.txt` nach `bewuchs/bewuchs.js` (7 Dateien). Neuer Ordner `nah/` in `dist` (zwei Bilder).
- Haken in fremden Dateien, alle mit `natur-nah` markiert: `core/assets.js` (feine Maserung, Schalter `NAHAN`), `gbau/gb_3d.js` (waagerechte Bretter, Verwitterung).
- Die Bretter-Berichtigung ändert das Aussehen von Stülpschalung, Blockbohlen, Holzlager, Sichtschutz, Dusche und der Bänke in der Sauna: Katalogbilder davon sind veraltet.
- Gebäude von heute: Diese Schicht setzt auch an sie Nägel, Moos und Netze. In den Dokumenten von `haus1`, `haus2`, `aussen` und `haeuser` kommt davon nichts vor (nachgelesen
  23.12., 02:06; ihren Code habe ich nicht geprüft). Bringt ein Zweig doch Eigenes mit: den Schlüssel des Gebäudes in `NAHHEUTE.AUS` eintragen
  (`render/nah_heute.js`, z. B. `'bungalow'`). `hirnholz` baut Körper der Art `netz`, die diese Schicht nicht anfasst: keine doppelten Jahrringe.
- **Bauphase 0:** Nichts hier setzt den Pavillon voraus. Die alte Garage auf der Platte (Phase 0) gehört `haus2` und bekommt von dieser Schicht nichts.
- `smoke` ist auf der Basis 0a8e495 rot (deps `gbau/gb_linie.js:13`, Unit 141, 203, 205), im Lauf 51210061212 mit genau diesen vier Punkten, keiner kam dazu. In 29b7aa9
  sind sie laut Lead behoben.
- **Merge mit 29b7aa9** (probeweise mit `git merge-tree`, 02:44): ein einziger Konflikt, in `viz3/src/modules.txt`. Beide Blöcke behalten, `# natur-nah` und die zwei Zeilen
  `natur-boden`; sie hängen nicht voneinander ab. `gb_3d.js` geht von selbst zusammen. Der Merge selbst steht noch aus (nach „V23a ist live“).
