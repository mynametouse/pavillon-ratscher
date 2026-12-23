# Insekten im Garten: wer fliegt, summt, zirpt und leuchtet (23.12.2026)

Falko, 22.12.2026, 22:54: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken“.
23.12.2026, 00:06: „… alles was sozusagen gemütlich macht … ein Gefühl dafür zu bekommen, wie es ist … Zeit in dem Garten zu verbringen und die
Seele baumeln zu lassen, ob jetzt bei Tag oder Nacht“.

## Was neu ist

**Am Tag, wo etwas blüht:** Honigbienen, drei Arten Hummeln, Schwebfliegen, Zitronenfalter, Tagpfauenauge, Kleiner Fuchs, Kohlweißling,
Hauhechel-Bläuling, der Siebenpunkt; im Frühjahr Mauerbienen am Insektenhotel. Jede Art fliegt auf ihre Weise: die Biene pendelt vor der Blüte,
prüft, landet, krabbelt und trägt mit jeder Blüte mehr Pollen an den Hinterbeinen; die Schwebfliege steht in der Luft und schießt weg; der Falter
gaukelt, sitzt oben auf der Blüte, lässt den Rüssel hinunter und klappt in der Sonne die Flügel auf.

**Am Wasser:** Prachtlibellen auf den Halmen über dem Bach (sie fliegen eine Runde und kommen auf denselben Halm zurück), Azurjungfern am Teich,
die Mosaikjungfer auf Streife – sie kommt auch her, bleibt vor einem stehen und schaut.

**Kleine Funde:** Fliegen am Kompost, bei den Ziegen und am gedeckten Tisch; Heuhüpfer, die vor den Füßen aufspringen; eine Ameisenstraße am Fuß
der Hauswand.

**Am Abend und in der Nacht:** Zuckmücken tanzen als Säule über dem Bach, gegen die tiefe Sonne wie Goldstaub. Um jede Lampe, Kerze und jedes Feuer
kreisen Nachtfalter und ein paar Punkte; die Falter setzen sich daneben an die Wand oder auf den Boden, nie in die Luft; um ein Feuer machen sie
einen weiten Bogen. In warmen Nächten um Johanni ziehen Glühwürmchen über Bach und hohes Gras, die Weibchen leuchten unten im Gras. Wer eine Weile
draußen sitzt, hört ab und zu eine einzelne Stechmücke.

**Grillen:** Feldgrille (Mai bis Juli), Grünes Heupferd (ab Juli, die halbe Nacht), Strauchschrecke in der Hecke („zrit“, die Nachbarin antwortet) und
am Tag der Grashüpfer. Jede wohnt an einem festen Platz und kommt von dort – links, rechts, weiter weg. **Wer hingeht, bringt sie zum Schweigen, sofort
und die nächste zuerst; wer stehen bleibt, hört sie nach zehn bis zwanzig Sekunden wieder anfangen, erst leise.**

**Besuch:** Wer in der Hängematte eine halbe Minute still liegt, auf dessen Zeh setzt sich tagsüber ein Falter.

**Wann nichts fliegt:** im Winter, bei Regen, bei Kälte (jede Art hat ihre eigene Grenze: Hummeln ab 5 °C, Bienen ab 10 °C, Glühwürmchen ab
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
| `insekten_orte.js` (INSORTE) | Wasser, Halme, was riecht, brennende Lampen, hohes Gras, Hecken, Nisthilfen, Hauswand; Blütenköpfe in einem Pflanzenbild |
| `insekten_ton.js` (INSTON) | Flügelschlag als Ton: höchstens fünf Stimmen, Entfernung, Seite, Doppler; das Summen über einem Beet |
| `insekten_sang_rein.js` (INSSANGREIN) | Grillen: wann, wo, wie scheu, und ihre Wellen als Zahlen – rein |
| `insekten_sang.js` (INSSANG) | Grillen spielen: höchstens sieben zugleich, jede von ihrem Platz |
| `insekten.js` (INSEKTEN) | führt alles zusammen: was ringsum blüht, wie viele, zeichnen, hören, Buch, Schalter |

- **Auf der Blüte, nicht daneben.** Beete: die Pflanzenbilder werden nach der Blütenfarbe abgesucht, ein Insekt steht auf der Oberkante eines Kopfes oder
  hängt an der Seite einer Ähre. Rasen und Wiese: Deren Blumen setzt allein die Grafikkarte. Darum läuft ihr eigenes Vertex-Programm (aus dem Material
  der Blumen genommen) für die 15 × 15 m ringsum noch einmal und schreibt statt einer Pflanze Ort, Höhe, Richtung und Bild in ein Zahlenbild von
  225 × 28 Pixeln, das ohne Warten zurückgelesen wird – alle paar Meter, und nur, wenn jemand fliegt, der Blüten sucht.
- **Vertrag für echte Blüten** (`stauden` und andere): `geometry.userData.blueten = [{ x, y, z, n: [nx, ny, nz], r, art }]` im Rahmen des Netzes. Alle
  sichtbaren Netze in `GB3D.LIVE` und `GP3D.group` werden gelesen, auch InstancedMesh.
- **Weitere Orte:** `INSEKTEN.quelle(fn)`, `INSEKTEN.besuch(fn)` (wo sich ein Falter auf jemanden setzen darf, der ruht).
- **Lampen:** alles, was in `GLAMPS` steht und nach `GARTEN.isOn` brennt – also auch Laternen, Kerzen und Feuer aus der Bibliothek. Ihr Licht fällt auf
  die Insekten (eine Richtung je Insekt, keine neue Lampe im Bild).
- **Keine Aufnahmen:** alle Töne sind gerechnet. Die Wellen der Grillen entstehen beim ersten Mal in Stücken von gut einer Millisekunde je Bild.
- `audio/audio.js`: eine Zeile – solange im Garten die eigenen Grillen singen, schweigen die drei einfachen von V16a.

## Kosten

- Zwei Zeichenaufrufe (nahe Insekten, ferne Punkte), zwei Programme, dazu ein kleines für die Rücklese; keine Lampe, ein Bild 512².
- Ein nahes Insekt rund 1100 Dreiecke; Haare wachsen nur, wenn es groß im Bild ist.
- Rechenzeit je Bild siehe „Tests“. Nichts läuft, wenn niemand fliegt; steht die Kamera, bitten nahe Insekten um jedes Bild, ferne um fünfzehn je Sekunde.

## Tests

- `viz3/test/unit/natur_insekten.test.mjs`, `natur_insekten_abend.test.mjs` (24 Prüfungen, ohne Browser).
- `viz3/test/natur_insekten.py` (Tag, Beet, Rasen, Töne, Buch), `viz3/test/natur_insekten_abend.py` (Bach, Abend, Lampe, Glühwürmchen, Grillen, Schalter).
- Themenliste: `viz3/extra/natur-insekten/tests.txt`.

## Noch offen

siehe Abschlussbericht des Helfers.

## Für den Lead

- Neue Speicher-Kennung `pav-insekten-v1` (an | leise | aus).
- Neue `window`-Namen: INSEKTEN, INSREIN, INSBILD, INSTON, INSORTE, INSWIESE, INSSANG, INSSANGREIN.
