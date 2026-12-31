# Stimmt das Dach? (F17, Paket 2, Zweig `planer/daecher`)

Falko: „Flache Dächer werden manchmal als Walmdach geraten. Es soll von selbst stimmen, die Frage danach bleibt für den Rest.“

## Woran es lag

Beim Öffnen kommt in Deutschland für fast jedes Haus das amtliche Dach (LoD2, `daten/frisch.js`). Vier Ursachen, jede nachgemessen:

**1. Das amtliche Dach selbst ist falsch.** Jedes 16. Flachdach steht dort mit einer Neigung. Die Dächer sind aus Höhen gerechnet, die ein Flugzeug von oben misst:

- Ein leicht welliges oder abgestuftes Flachdach bekommt einen niedrigen Walm oder Sattel (Haus am Horn in Weimar: amtlich 7° geneigt, in Wirklichkeit flach).
- Ein zurückgesetztes Obergeschoss oder eine Terrasse wird zur schrägen Fläche dazwischen (Haus Schminke in Löbau).
- Steht ein Baum darüber, wird die Baumkrone zum Dach: Garagen mit Spitzen von 60 bis 75°, Dächer, die am Knie beginnen, Schuppen von 15 m Höhe.

**2. Eine eigene Regel machte aus echten Flachdächern geratene Satteldächer.** Flache Häuser von etwa 9 m galten als „nie vermessen“, weil Baden-Württemberg solche Kästen hinstellt. Dreigeschossige Häuser sind aber genauso hoch.

**3. Neue Häuser fehlen im amtlichen Modell** oder stehen dort als Kasten von genau 3 m (Sachsen, Berlin, Thüringen). Sie bekamen immer ein Satteldach mit üblicher Höhe, auch zwischen lauter Flachdächern.

**4. Fast flache Dächer trugen Dachziegel** und sahen darum aus wie Walmdächer.

## Wie gemessen wird

Wahrheit ist, was Menschen gesehen haben: `roof:shape` in OpenStreetMap, dazu 245 Streitfälle, die auf Luftbildern angesehen wurden. 107 Viertel in 28 Städten aller 16 Länder, 22.900 amtliche Gebäude, 5.000 davon mit Wahrheit (von den kleinen unter 40 m² nur 121, dort zählt der Blick auf die Bilder). Gegenprobe: 36 Viertel in zwölf anderen Städten, 2.300 Häuser mit Wahrheit, aus denen nichts gelernt wurde.
Alles Material dazu (Umrisse, Bilder) liegt nicht im Repo; hier stehen nur Zahlen.

| | vorher | nachher |
|---|---|---|
| Kleine Gebäude unter 60 m² (11.617), denen ein Baum das Dach gab und die es zurückbekommen | 52 | 306 |
| … davon solche, bei denen Menschen ein geneigtes Dach gesehen hatten | 0 | 0 |
| **Gegenprobe:** Flachdächer (874), die geneigt gezeigt werden | 98 | 63, ohne Luftbild 65 |
| … geneigte Dächer (1.436), die flach gezeigt werden | 44 | 48 |
| Nie vermessene Häuser: flach oder geneigt richtig (4.368 vermessene, die so gefragt wurden, als wären sie es nicht) | 57 von 100 | 93 von 100 |
| … so weit liegt die Traufe daneben (Mitte aller Häuser) | 1,9 m | 0,24 m |
| Dächer unter 10° mit Ziegeln oder Schiefer (von 13.892 geneigten) | rund 560 | 0 |

Von den 63 fallen 35 um weniger als 15°, meist Pultdächer, die Menschen flach nennen und die man als Neigung kaum sieht. Die übrigen sind Reihen gestufter Häuser, deren Stufen das amtliche Modell als Schräge um 20° führt. Von den vier neuen Fehlern sind zwei leicht geneigt (6 und 10°), einer ist ein halb überdeckter Hof, einer unklar; ein steiles Giebeldach geht nicht verloren.

## Kleine Gebäude: `PASSEND.huetten` (`daten/passend.js`)

- Ein Dach ab 57° (Pult ab 35°) oder eine Traufe unter 1,3 m gibt es auf weniger als 60 m² nicht. Das Gebäude wird flach: Garagen sind es zu 75 bis 88 von 100, Überdachungen zu 71 bis 94, Schuppen und Lauben zu 43 bis 77 (11.629 amtliche Gebäude unter 60 m², 31.12.2026).
- Die Höhe: seine Wände, wenn sie zwischen 1,9 und 3,7 m gemessen sind, sonst die seiner Reihe, sonst die übliche.
- Es bleiben: Türme und Kapellen, Ferienhäuser mit Dach bis zum Boden, Treppentürme und Aufzüge am größeren Haus, das über die Garage gezogene Hausdach, Wohnhäuser ab 40 m² (die prüft der nächste Abschnitt).
- Niedersachsen und Bayern kennen keine Garagen, nur „Gebäude für Wirtschaft oder Gewerbe“: unter 40 m² gelten sie als Nebengebäude.

## Häuser ab 40 m²: `DACHPROBE` (`daten/dachprobe.js`)

Kein einzelnes Merkmal trennt gut: 7° können ein flacher Walm sein oder ein welliges Flachdach. Darum wiegen mehrere Zeugen zusammen, wie sicher eine Neigung ist:

- wie steil sie ist, wie viel des Daches waagerecht liegt und wie viel steiler als 52° ist, ob die Form keinen Namen hat;
- was die Häuser ähnlicher Größe ringsum und die in derselben Reihe haben, wie weit das Haus über sie hinausragt;
- das Luftbild (nächster Abschnitt), nur bei dem Viertel der Häuser, bei dem die anderen einen Zweifel lassen.

Zweimal hintereinander: Ein Haus, das sich als flach herausstellt, spricht danach auch für seine Nachbarn (Reihen gestufter Häuser).

| Ergebnis | Was geschieht |
|---|---|
| Neigung sehr unwahrscheinlich | Das Dach wird flach. Lagen schon Teile waagerecht, bleibt es gestuft (zurückgesetztes Obergeschoss, Terrasse), sonst so hoch, wie es im Mittel gemessen ist; steht ein Baum darüber, so hoch wie seine Reihe (`hoeheGeschaetzt`). `dachGeschaetzt` |
| Zweifel (5 von 100 geneigten Häusern) | Es bleibt, wie es kam, und trägt `dachGeschaetzt`: Da lohnt die Frage |
| sonst | unverändert |

- Unter 14° reicht ein leichter Verdacht, darüber muss er stark sein, und nie gegen das Luftbild: Ein echtes Giebeldach darf nicht verloren gehen.
- Gelernt an 2.822 geneigten amtlichen Dächern in 17 Städten (129 davon in Wirklichkeit flach), geprüft in Städten, die beim Lernen fehlten: 77 von 129 erkannt, 15 von 2.693 zu Unrecht flach, davon eines über 14°. Ohne Luftbild 50 und 24.
- **Weniger als 8,5° nach mehr als einer Seite ist flach,** was auch ringsum steht: 39 von 50 solchen Dächern sind es nach dem Augenschein, und bei den übrigen fällt es kaum auf. Nur das Luftbild kann widersprechen. So wird das Haus am Horn flach. Ein Pultdach darf so wenig fallen (nur 27 von 100 heißen flach).
- Es kostet 7 ms, mit Luftbild 0,3 s in einem großen Viertel (höchstens 0,6 s).
- Haus Schminke bleibt geneigt, aber mit Zweifel.

## Das Luftbild als Zeuge: `DACHLICHT` (`daten/dachlicht.js`, Zahlen in `dachlicht_netz.js`)

Die zwei Seiten eines Giebels liegen verschieden im Licht, ein Flachdach ist überall gleich hell und hat einen Rand, ein Baum hat Blätter. Ein sehr kleines Netz (14.501 Zahlen, 20 kB) vergleicht: Es bekommt 48 × 48 Punkte von 40 cm um das Haus, je Punkt die Farbe, ob dort Haus ist und welche Neigung das amtliche Modell dort behauptet, und sagt, ob beides zusammenpasst.

- Gelernt an 9.500 Häusern in 17 Städten: Richtig sind die amtlichen Neigungen, die Menschen bestätigt haben oder die steil genug sind; falsch die auf wirklich flachen Dächern und geliehene Neigungen anderer Häuser, die gedreht und gestreckt auf flache Dächer gelegt wurden. Kein fremdes Modell, kein Dienst: Es rechnet im Browser.
- In Städten, die es nicht kannte: Sein Wort gegen die Neigung stimmt bei 81 von 100 falschen; bei 11 von 100 richtigen zweifelt es zu Unrecht. Allein reicht das nicht, zusammen mit den anderen Zeugen schon.
- Es braucht das Bild, das für die Dachfarben ohnehin geladen wird; kommt es nicht, urteilen die übrigen Zeugen.
- Es wird nie nach der Dachform gefragt, nur, ob die behauptete Neigung zu sehen ist.

## Häuser, die niemand vermessen hat: `NACHBARDACH` (`daten/nachbardach.js`)

- **Welche:** Umrisse der offenen Karte, die kein amtliches Haus deckt, und amtliche Kästen, deren Höhe niemand gemessen hat. In zehn echten Gärten waren es 45 von 890 Häusern.
- **Was ein Kasten ist** (`HAEUSER.ehrlich`): flach und auf den Zentimeter 3,00 m hoch, ab 25 m² auch 9,00 m. Stehen mehr als zwei Flachdächer fast gleicher Höhe ringsum, ist es ein echtes. Von 58 so gefundenen Häusern mit Wahrheit ist das Dach jetzt bei 51 richtig.
- **Was sie bekommen:** Form, Traufe, First und Firstrichtung der vermessenen Häuser im Umkreis von 70 m. Nahe und ähnlich große zählen mehr, mindestens drei müssen es sein. Andere nie Vermessene zählen als „üblich“, damit ein Neubauviertel nicht einfach die alte Straße wiederholt. Der First läuft in 88 von 100 Fällen richtig herum.
- Nebengebäude und alles unter 40 m² bleiben, wie sie sind; was jemand selbst eingestellt hat, auch.
- Sie tragen weiter `dachGeschaetzt` und `hoeheGeschaetzt`, die Frage bleibt also. Und sie tragen `quelle: 'lod2'`: Was die amtlichen Nachbarn verraten, wird gezeigt und nie gespeichert.

## Dächer unter 10°: `BAUHAUT.male` (`bau/bau_dach_haut.js`)

Ziegel und Schiefer brauchen mindestens zehn Grad. Was flacher ist, bekommt eine Bahn in der Farbe des Luftbilds, und Blech, wo das Bild Rot zeigt; ohne Bild graues Bitumen. Ist das ganze Dach so flach, fehlen auch die Firstziegel. Hat jemand sein Dach selbst gewählt (`aussehen.dach.stoff`), bleibt es dabei.

## Was andere Stellen davon wissen müssen

- `FRISCH.hole(paket, { foto })`: `foto` ist das Bild der Umgebung oder ein Versprechen darauf. Ohne `foto` geht alles wie sonst, nur mit einem Zeugen weniger.
- `dachGeschaetzt` steht jetzt auch an Häusern mit `quelle: 'lod2'`: „aus gutem Grund geändert oder im Zweifel“; `hoeheGeschaetzt` dort heißt „von den Nachbarn“. Wie alles Amtliche bleibt es im Speicher und kommt nie ins gespeicherte Paket.
