# Insekten im Garten: wer fliegt, summt, zirpt und leuchtet (23.12.2026)

Falko, 22.12.2026, 22:54: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken“.
23.12.2026, 00:06: „… alles was sozusagen gemütlich macht … ein Gefühl dafür zu bekommen, wie es ist … Zeit in dem Garten zu verbringen und die
Seele baumeln zu lassen, ob jetzt bei Tag oder Nacht“.

## Was neu ist

**Am Tag, wo etwas blüht:** Honigbienen, drei Arten Hummeln, Schwebfliegen, Zitronenfalter, Tagpfauenauge, Kleiner Fuchs, Kohlweißling,
Hauhechel-Bläuling, der Siebenpunkt; im Frühjahr Mauerbienen am Insektenhotel, und in blühenden Obstbäumen summt es. Jede Art fliegt auf ihre Weise: die Biene pendelt vor der Blüte,
prüft, landet, krabbelt und trägt mit jeder Blüte mehr Pollen an den Hinterbeinen; die Schwebfliege steht in der Luft und schießt weg; der Falter
gaukelt, sitzt oben auf der Blüte, lässt den Rüssel hinunter und klappt in der Sonne die Flügel auf. Treffen sich zwei derselben Art, wirbeln sie
umeinander in die Höhe und trennen sich wieder. An Insektenhotel und Bienenstock landen sie an den gezeichneten Löchern, an der Vogeltränke trinken Bienen.

**Am Wasser:** Prachtlibellen auf den Halmen über dem Bach (sie fliegen eine Runde und kommen auf denselben Halm zurück), Azurjungfern am Teich,
die Mosaikjungfer auf Streife – sie kommt auch her, bleibt vor einem stehen und schaut.

**Kleine Funde:** Fliegen am Kompost, bei den Ziegen und am gedeckten Tisch, im Spätsommer dort auch einmal eine Wespe; Heuhüpfer, die vor den Füßen aufspringen; eine Ameisenstraße am Fuß
der Hauswand.

**Am Abend und in der Nacht:** Zuckmücken tanzen als Säule über dem Bach, gegen die tiefe Sonne wie Goldstaub. Um jede Lampe, Kerze und jedes Feuer
kreisen Nachtfalter und ein paar Punkte, ebenso vor einem erleuchteten Fenster; die Falter setzen sich daneben an die Wand oder auf den Boden, nie in die
Luft; um ein Feuer machen sie einen weiten Bogen. In warmen Nächten um Johanni ziehen Glühwürmchen über Bach und hohes Gras, die Weibchen leuchten unten im Gras. Wer eine Weile
draußen sitzt, hört ab und zu eine einzelne Stechmücke.

**Grillen:** Feldgrille (Mai bis Juli), Grünes Heupferd (ab Juli, die halbe Nacht), Strauchschrecke in der Hecke („zrit“, die Nachbarin antwortet) und
am Tag der Grashüpfer. Jede wohnt an einem festen Platz und kommt von dort – links, rechts, weiter weg. **Wer hingeht, bringt sie zum Schweigen, sofort
und die nächste zuerst; wer stehen bleibt, hört sie nach zehn bis zwanzig Sekunden wieder anfangen, erst leise.**

**Besuch:** Wer eine halbe Minute still sitzt oder liegt, bekommt tagsüber Besuch: Ein Falter setzt sich in der Hängematte auf den Zeh, sonst auf den Tisch,
die Lehne oder das Geländer, auf das man gerade schaut.

**Im Winter:** Nur an milden, stillen, sonnigen Tagen (ab etwa 4 °C) tanzt eine kleine Säule Wintermücken in der tiefen Sonne, am liebsten vor einer Hecke.

**Wann nichts fliegt:** sonst im Winter, bei Regen, bei Kälte (jede Art hat ihre eigene Grenze: Hummeln ab 5 °C, Bienen ab 10 °C, Glühwürmchen ab
10–14 °C), bei Wind, in der Draufsicht und außerhalb des Gartens.

**Schalter:** Menü → Einstellungen → Ton → **„Insekten“: an – leise – aus**. „Leise“ heißt: kein Summen, keine Mücke am Ohr, Grillen gedämpft.
Außerdem gilt für alles der Regler „Umgebung“.

**Entdeckerbuch:** Jede Art trägt sich beim ersten Mal ein (Grillen: beim ersten Hören), mit einem Satz, Fundort, Jahreszeit und Quelle.

## Technik

| Datei (`viz3/src/tiere/`) | Aufgabe |
|---|---|
| `insekten_rein.js` (INSREIN) | wer wann fliegt (Tag im Jahr, Sonnenhöhe, Temperatur, Regen, Wind, Wolken), was wen anzieht, der Flug jeder Art – rein |
| `insekten_bild.js` (INSBILD) | ein Körper für alle Arten (Maße, Farben, Flügel aus einer Tabelle im Vertex-Programm), ein gemaltes Bild 512² – nur three.js |
| `insekten_wiese.js` (INSWIESE) | wo die Blumen von Rasen und Wiese wirklich stehen: die Grafikkarte wird gefragt (siehe unten) |
| `insekten_orte.js` (INSORTE) | Wasser, Halme (am Bach die sichtbaren Spitzen der Grashorste und Farne, nicht die Ecken ihrer Bildflächen), was riecht, brennende Lampen, hohes Gras, Hecken, Nisthilfen, Hauswand; Blütenköpfe in einem Pflanzenbild |
| `insekten_ton.js` (INSTON) | Flügelschlag als Ton: höchstens fünf Stimmen, Entfernung, Seite, Doppler; das Summen über einem Beet |
| `insekten_sang_rein.js` (INSSANGREIN) | Grillen: wann, wo, wie scheu, und ihre Wellen als Zahlen – rein |
| `insekten_sang.js` (INSSANG) | Grillen spielen: höchstens sieben zugleich, jede von ihrem Platz |
| `insekten.js` (INSEKTEN) | führt alles zusammen: was ringsum blüht, wie viele, zeichnen, hören, Buch, Schalter |

- **Auf der Blüte, nicht daneben.** Beete: die Pflanzenbilder werden nach der Blütenfarbe abgesucht, ein Insekt steht auf der Oberkante eines Kopfes oder
  hängt an der Seite einer Ähre. Rasen und Wiese: Deren Blumen setzt allein die Grafikkarte. Darum läuft ihr eigenes Vertex-Programm (aus dem Material
  der Blumen genommen) für die 15 × 15 m ringsum noch einmal und schreibt statt einer Pflanze Ort, Höhe, Richtung und Bild in ein Zahlenbild von
  225 × 28 Pixeln, das ohne Warten zurückgelesen wird – alle paar Meter, und nur, wenn jemand fliegt, der Blüten sucht.
  Hohe Pflanzen zeichnet `bw_blume.js` direkt vor der Kamera nicht: Der Abstand wächst mit der Höhe, von 0 bei 20 cm bis 0,7 m ab 60 cm. Gänseblümchen
  und Klee bleiben also beim Hinknien zu sehen. Wo eine Pflanze fehlt, wird kein Platz vergeben, und wer dort sitzt, fliegt weiter (`INSREIN.linse`,
  `vorLinse`, 5 cm früher, im Gehen noch etwas eher). Eine Prüfung ohne Browser liest diese Zeile des Blumen-Programms mit.
- **Vertrag für echte Blüten** (`stauden` und andere): `geometry.userData.blueten = [{ x, y, z, n: [nx, ny, nz], r, art }]` im Rahmen des Netzes. Alle
  sichtbaren Netze in `GB3D.LIVE` und `GP3D.group` werden gelesen, auch InstancedMesh.
  Die Stauden der Beete (`gbau/gb_staude.js`) nennen ihre offenen Blüten so, sobald ihre Modelle da sind. Die Insekten merken das beim nächsten Takt
  (0,6 s) und lesen neu. Eine Prüfung ohne Browser geht alle Arten durch: Blüten auf der Pflanze, Name in `LOCKT`. Noch ohne Blütenangabe sind die Arten,
  die weiter ihr altes Bild tragen: Stiefmütterchen, Begonie, Heide, Chrysantheme, Fingerstrauch, Immergrün.
- **Dinge im Garten:** Nisthilfen, Bienenstock, Vogeltränke und Tische werden am Namen erkannt – als Bautyp oder als frei aufgestelltes Ding der
  Einrichtung (`typ: 'ding'`, Name in `o.moebel[0].d`): `insektenh…`, `nisthilf…`, `bienen…`, `beute`, `vogelbad`, `vogeltraenke`, `tisch…`, `picknick…`.
- **Heutige Obstbäume:** `garden/trees.js` zeigt seine Liste (`window.BAUMLISTE`), `LAUBJAHR.jetzt().traegt` sagt, was heute blüht (Kirsche ab etwa 20.4.,
  Apfel ab etwa 30.4.); die Bienen fliegen außen an der Krone.
- **Fenster:** die leuchtenden Scheiben von `garden/details_haus1_licht.js` (`fensterlicht`) und `garden/details_haus2.js` (`haus2:schein`) sind der Ort,
  an dem Falter flattern; Häuser ohne solche Scheiben werden mit Strahlen gefragt.
- **Insektenhotel:** Im Regal steht das feine Haus auf Pfosten (`insektenhaus`); das zum Selberbauen (`insektenhotel`, mit Holzliste und Anleitung) ist ein
  kleiner Knopf auf dessen Karte und hat jetzt Halme und Bohrlöcher statt vier glatter Felder.
- **Weitere Orte:** `INSEKTEN.quelle(fn)`, `INSEKTEN.besuch(fn)` (wo sich ein Falter auf jemanden setzen darf, der ruht).
- **Wo ein Falter ruht, wie hoch die Ameisen laufen:** Um eine Lampe wird einmal ausgeschnitten, was dort wirklich gezeichnet ist (in Stücken von einer
  Millisekunde je Bild), dann fragen Strahlen nur noch diese paar hundert Dreiecke. So sitzt der Falter auf der Wand, dem Türblatt oder dem Tisch und
  nicht dahinter, und die Straße liegt auf dem Holzdeck und nicht darunter. Genauso: Tischplatte, Löcher einer Nisthilfe, Rand der Vogeltränke, und was
  neben jemandem steht, der sitzt. Eine Lampe im Zimmer zählt dort, wo ein Strahl von ihr durch Glas oder die offene Tür nach draußen kommt.
- **Lampen:** alles, was in `GLAMPS` steht und nach `GARTEN.isOn` brennt – also auch Laternen, Kerzen und Feuer aus der Bibliothek. Ihr Licht fällt auf
  die Insekten (eine Richtung je Insekt, keine neue Lampe im Bild).
- **Keine Aufnahmen:** alle Töne sind gerechnet. Die Wellen der Grillen entstehen beim ersten Mal in Stücken von gut einer Millisekunde je Bild.
- `audio/audio.js`: eine Zeile – solange im Garten die eigenen Grillen singen, schweigen die drei einfachen von V16a.

## Kosten

- Zwei Zeichenaufrufe (nahe Insekten, ferne Punkte), zwei Programme, dazu ein kleines für die Rücklese; keine Lampe, ein Bild 512².
- Ein nahes Insekt rund 1100 Dreiecke; Haare wachsen nur, wenn es groß im Bild ist.
- Rechenzeit gemessen im Feature-Lauf 51210240850 (Rechner ohne Grafikkarte): 0,1–0,3 ms je Bild; die Rücklese der Blumen 1 bis 3 ms, alle paar Meter
  einmal; höchstens 16 Bilder je Programm.
- Aufgebaut wird in Schritten, sobald zum ersten Mal jemand fliegt; das Laden wird nicht länger. Im Feature-Lauf zusammen 94 ms, das längste Stück 26 ms.
- Das Ertasten (Ruheplätze, Fenster, Tische, Nisthilfen) bekommt höchstens eine Millisekunde je Bild und nur, wenn etwas Neues in der Nähe ist. Nichts läuft, wenn niemand fliegt; steht die Kamera, bitten nahe Insekten um jedes Bild, ferne um fünfzehn je Sekunde.

## Tests

- `viz3/test/unit/natur_insekten.test.mjs`, `natur_insekten_abend.test.mjs` (37 Prüfungen, ohne Browser).
- `viz3/test/natur_insekten.py` (Tag, Beet, Rasen, Töne, Buch), `viz3/test/natur_insekten_abend.py` (Bach, Abend, Lampe, Glühwürmchen, Grillen, Schalter).
- Themenliste: `viz3/extra/natur-insekten/tests.txt`.

## Noch offen

- Falter auf dem Zeh: greift, sobald `verweilen` (Hängematte) im selben Stand ist; andere Liegeplätze melden sich mit `INSEKTEN.besuch(fn)`.
- Spinnennetze mit Tau macht `nah`, Vögel, Schritte, Regen und Wind macht `klang`.

## Für den Lead

- Neue Speicher-Kennung `pav-insekten-v1` (an | leise | aus).
- Neue `window`-Namen: INSEKTEN, INSREIN, INSBILD, INSTON, INSORTE, INSWIESE, INSSANG, INSSANGREIN.
