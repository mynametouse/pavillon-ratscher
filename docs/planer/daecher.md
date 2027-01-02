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

Dabei gefunden und behoben (`daten/haeuser.js`):

- Ein Walmdach hieß Satteldach, wenn seine Flächen in viele Dreiecke zerlegt waren (270 von 11.624). Ein Giebel muss an seinen Enden bis oben reichen, sonst ist es ein Walm.
- Wohnhäuser unter 1,9 m Höhe waren beim Vermessen Baustellen (rund 20 von 18.015) und standen als Platte da, in Potsdam statt 16 m hoher Häuser. Sie gelten jetzt als nie vermessen.
- Der First nie vermessener Häuser lief immer nach Norden.

## Wie gemessen wird

Wahrheit ist, was Menschen gesehen haben: `roof:shape` in OpenStreetMap, dazu 245 Streitfälle, die auf Luftbildern angesehen wurden. 143 Viertel in 40 Städten aller 16 Länder, 29.000 amtliche Gebäude. Gezählt werden 29 Städte, in denen Menschen genug Dächer gesehen haben: 3.016 flache und 4.146 geneigte. Das Luftbild urteilt dabei immer mit einem Netz, das die Stadt nicht kannte.
Alles Material dazu (Umrisse, Bilder, Höhen) liegt nicht im Repo; hier stehen nur Zahlen.

| | vorher | nachher |
|---|---|---|
| Kleine Gebäude unter 60 m² (11.617), denen ein Baum das Dach gab und die es zurückbekommen | 52 | 306 |
| … davon solche, bei denen Menschen ein geneigtes Dach gesehen hatten | 0 | 0 |
| **Flachdächer, die geneigt gezeigt werden:** 29 Städte (3.016) | 228 | 93 |
| … in den neun davon, deren Land gemessene Höhen verschenkt (915) | 86 | 16 |
| **Geneigte Dächer, die flach gezeigt werden:** 29 Städte (4.146) | 48 | 67 |
| … in den neun mit Höhen (1.080) | 13 | 12 |
| Flachdächer in zwei Ebenen: so viel ihrer Fläche liegt in der falschen (1.184 Häuser in Brandenburg, Berlin und Mecklenburg-Vorpommern, nur nach den Höhen) | 8,1 % | 4,3 % |
| Nie vermessene Häuser: flach oder geneigt richtig (7.130 vermessene, die so gefragt wurden, als wären sie es nicht) | 58 von 100 | 96 von 100 |
| … so weit liegt die Traufe daneben (Mitte aller Häuser) | 2,0 m | 0,27 m |
| Dächer unter 10° mit Ziegeln oder Schiefer (von 13.892 geneigten) | rund 560 | 0 |

Von den 93 fallen 40 um weniger als 15°. Elf der 16 sind Reihenhäuser in Schwerin mit einem echten Giebel von 7 bis 12°, die Menschen flach nennen. Von den 23 Dächern, die neu zu Unrecht flach sind, fallen 20 um höchstens 13°.

## Kleine Gebäude: `PASSEND.huetten` (`daten/passend.js`)

- Ein Dach ab 57° (Pult ab 35°) oder eine Traufe unter 1,3 m gibt es auf weniger als 60 m² nicht. Das Gebäude wird flach: Garagen sind es zu 75 bis 88 von 100, Überdachungen zu 71 bis 94, Schuppen und Lauben zu 43 bis 77 (11.629 amtliche Gebäude unter 60 m², 31.12.2026).
- Die Höhe: seine Wände, wenn sie zwischen 1,9 und 3,7 m gemessen sind, sonst die seiner Reihe, sonst die übliche.
- Es bleiben: Türme und Kapellen, Ferienhäuser mit Dach bis zum Boden, Treppentürme und Aufzüge am größeren Haus, das über die Garage gezogene Hausdach, Wohnhäuser ab 40 m² (die prüft der nächste Abschnitt).
- Niedersachsen und Bayern kennen keine Garagen, nur „Gebäude für Wirtschaft oder Gewerbe“: unter 40 m² gelten sie als Nebengebäude.

## Das Dach vom Schuppen: fragen und sehen (1.1.2027, `daten/kleindach.js`, `daten/kleinblick.js`)

Falko in seinem eigenen Test: Das Dach vom Schuppen wurde gar nicht erkannt.

**Woran es lag.** Unter 40 m² hat niemand hingesehen: `DACHPROBE` und `NACHBARDACH` beginnen bei 40 m². Was nur die Karte oder das Foto kennt, bekam ein Pultdach ohne Richtung oder ein flaches. Was amtlich steht, ist ein Kasten (Berlin und Mecklenburg-Vorpommern: jeder fünfte freistehende, unter 15 m² fast jeder zweite) oder ein Dach aus wenigen Messpunkten. Und gefragt wurde nur nach dem Dach des Hauses.

**Die Frage in Schritt 3** (`baeume/nachfrage.js`): „Welches Dach hat der Schuppen?“ mit Flachdach, Pultdach, Satteldach, „Weiß nicht“; danach „Wohin fällt das Dach ab?“ mit vier Bildern genau dieses Schuppens, so gedreht wie auf dem Foto, oder „Wie liegt der First?“ mit zwei.

- Gefragt wird einmal, nach dem größten kleinen Gebäude auf dem Grundstück, dessen Dach niemand genannt hat (Garage und Carport zählen halb, sie sind meist flach). Die anderen: anklicken, im Feld steht „Dach“ und daneben ein Knopf, der es dreht.
- Jeder Klick gilt sofort und steht so in 3D; der Pfeil auf dem Foto zeigt die tiefe Seite. Bis jemand die Richtung nennt, fällt das Dach über die kurze Seite und weg vom Haus, an dem es lehnt (so sind 105 von 126 und 159 von 185 amtliche).
- „Weiß nicht“ erfindet nichts: Das amtliche Dach darf noch kommen, und niemand fragt wieder (`dachGefragt`). Eine Antwort trägt `geaendert`, `frisch.js` lässt sie stehen.
- **Höchstens drei Fragen insgesamt,** beantwortete zählen mit (`dreiFragen` in `baeume/funde.js`). Reihenfolge: steht hier ein Haus, Grenze, Dach des Hauses, Dach des Schuppens, was auf dem Foto unsicher ist, Terrassentür. Was wegfällt, bleibt auf dem Foto zu sehen; für das Unsichere steht unten „Ansehen“.

**Was die Daten von selbst hergeben,** beim Öffnen des 3D-Gartens (`FRISCH`, die 14 nächsten, die für sich stehen; 20 bis 30 ms je Gebäude):

| Zeuge | Was er sagt | Nachgezählt |
|---|---|---|
| Luftbild: dem Netz `DACHLICHT` so groß gezeigt wie ein Haus (110 m²), nur wenn ein First klar ist und kein Laub darüber liegt | Giebel längs oder quer, Walm, Zelt. Ein Pultdach sieht von oben aus wie ein flaches | 248 Gebäude an 36 öffentlichen Orten in zehn Ländern, mit dem Auge gelesen. 147 sind zu sehen: 124 mit einer Fläche, 19 Giebel, 4 Walme. Erkannt: 11 Giebel samt First und 2 Walme, falsch 1 von 124. Das amtliche Modell kennt 15 der 19 Giebel; vier stehen dort flach, zwei davon verbessert das Foto |
| Höhen in Zellen bis 50 cm (Sachsen) | flach, Pult mit der tiefen Seite, Giebel, dazu Traufe und First | 177 vermessene kleine Gebäude: bei 61 ist er sicher, 58 davon stimmen mit dem amtlichen Dach überein, die tiefe Seite immer |
| Höhen in Zellen von 1 m (BB, BE, MV; NW ließ sich von hier nicht prüfen) | nur ein Hinweis, wird nicht gezeigt | flach oder geneigt stimmt zu 71 von 100, so oft wie „immer flach“ |

Nichts davon wird gespeichert, es gilt wie jedes amtliche Dach nur für die Anzeige. Die Richter wiegen 30 kB und kommen erst mit dem 3D-Garten; Schritt 3 lädt nur `kleindach.js` (Form, Höhen, Richtungen, Zeichnungen). Tests: `planer_daten_kleindach`, `planer_daten_frisch`, im Browser `planer_baeume`.

## Häuser ab 40 m²: `DACHPROBE` (`daten/dachprobe.js`)

Kein einzelnes Merkmal trennt gut: 7° können ein flacher Walm sein oder ein welliges Flachdach. Darum wiegen mehrere Zeugen zusammen, wie sicher eine Neigung ist:

- wie steil sie ist, wie viel des Daches waagerecht liegt und wie viel steiler als 52° ist, ob die Form keinen Namen hat;
- was die Häuser ähnlicher Größe ringsum und die in derselben Reihe haben, wie weit das Haus über sie hinausragt;
- das Luftbild (nächster Abschnitt), nur bei den zwei von zehn, bei denen die anderen einen Zweifel lassen;
- die gemessenen Höhen, wo es sie gibt (übernächster Abschnitt).

Zweimal hintereinander: Ein Haus, das sich als flach herausstellt, spricht danach auch für seine Nachbarn (Reihen gestufter Häuser).

| Ergebnis | Was geschieht |
|---|---|
| Neigung sehr unwahrscheinlich | Das Dach wird flach. Lagen schon Teile waagerecht, bleibt es gestuft (zurückgesetztes Obergeschoss, Terrasse), sonst so hoch, wie es im Mittel gemessen ist; steht ein Baum darüber, so hoch wie seine Reihe (`hoeheGeschaetzt`). `dachGeschaetzt` |
| Zweifel (5 von 100 geneigten Häusern) | Es bleibt, wie es kam, und trägt `dachGeschaetzt`: Da lohnt die Frage |
| sonst | unverändert |

- Unter 14° reicht ein leichter Verdacht, darüber muss er stark sein, und nie gegen das Luftbild, wenn nicht die Höhen ihm widersprechen: Ein echtes Giebeldach darf nicht verloren gehen.
- Gelernt an 4.326 geneigten amtlichen Dächern in 29 Städten (228 davon in Wirklichkeit flach), geprüft in Städten, die beim Lernen fehlten: 98 von 228 erkannt, 33 von 4.098 zu Unrecht flach, davon zwei über 14°. Den Rest erledigt die nächste Regel.
- **Weniger als 8,5° nach mehr als einer Seite ist flach,** was auch ringsum steht: 39 von 50 solchen Dächern sind es nach dem Augenschein, und bei den übrigen fällt es kaum auf. Nur das Luftbild kann widersprechen. So wird das Haus am Horn flach. Ein Pultdach darf so wenig fallen (nur 27 von 100 heißen flach).
- Es kostet 1 bis 5 ms. Das Luftbild wird in der Mitte der Viertel nach 7 Häusern gefragt (0,1 s), höchstens nach 39 (0,5 s).
- Haus Schminke bleibt ohne die Höhen geneigt, aber mit Zweifel; mit ihnen steht es richtig da („Zwei Ebenen“).

## Das Luftbild als Zeuge: `DACHLICHT` (`daten/dachlicht.js`, Zahlen in `dachlicht_netz.js`)

Die zwei Seiten eines Giebels liegen verschieden im Licht und treffen sich in einer Linie, ein Walm hat vier, ein Flachdach ist überall gleich hell und hat einen Rand, ein Baum hat Blätter. Ein sehr kleines Netz (14.501 Zahlen, 20 kB) vergleicht: Es bekommt 48 × 48 Punkte von 40 cm um das Haus, je Punkt die Farbe, ob dort Haus ist und welche Neigung ein bestimmtes Dach dort hätte, und sagt, wie gut beides zusammenpasst.

- Gefragt wird es nach fünf: flach, Giebel längs, Giebel quer, Walm, und dass dort kein Haus steht (Bäume verdecken es, oder das Bild ist älter). `DACHLICHT.mach(foto, häuser)(haus)` → `{ flach, laengs, quer, walm, leer }`, zusammen 1; `null`, wenn das Bild nicht das ganze Haus zeigt.
- Gelernt an 12.425 Häusern in 29 Städten, deren Dach Menschen gesehen haben oder das amtlich steil genug ist, dazu an 2.904 leeren Stellen und Baumkronen in der Größe von Häusern. Kein fremdes Modell, kein Dienst: Es rechnet im Browser.
- Geprüft in vier Teilen, jede Stadt mit einem Netz, das sie nicht kannte (6.624 Häuser, deren Dach Menschen gesehen haben): flach oder geneigt stimmt bei 91 von 100, der First läuft bei 95 richtig herum, 64 von 100 Walmdächern erkennt es. Mit der Straße zusammen sind es 97, 97 und 71.
- Es braucht das Bild, das für die Dachfarben ohnehin geladen wird; kommt es nicht, urteilen die übrigen Zeugen.
- Je Haus 13 ms, in Stücken von 24 ms, damit die Seite sich weiter bewegt (`STUECK.weise`, `daten/stueck.js`). Darum wird es nur gefragt, wo es zählt: bei zweifelhaften amtlichen Dächern und bei den 40 nächsten Häusern, die niemand vermessen hat.

## Gemessene Höhen: `DACHHOCH` (`daten/dachhoch.js`)

Brandenburg, Berlin, Mecklenburg-Vorpommern, Nordrhein-Westfalen und Sachsen verschenken, wie hoch alles über dem Boden steht (`karte/oberflaeche.js`). Das ist oft jünger als das amtliche Modell.

- Für jede Dachform wird gesucht, welche Traufe und welche Neigung den Messpunkten im Umriss am nächsten kommen: flach, Giebel längs und quer, Walm, Pult. Was herausragt (Schornstein, Baum über einer Ecke), zählt kaum. Wie nah die Form liegt und wie hoch sie steigt, sagt, wie wahrscheinlich sie ist.
- `DACHHOCH.mach(R, boden)(haus)` → Anteile wie beim Luftbild, dazu `mass` (Traufe und First je Form), `neben` (so weit liegen die Punkte neben der besten Form: ab einem halben Meter ist es ein Dach aus mehreren Teilen, oder es sind Blätter), `mittel` und `hang`.
- Geprüft in neun Städten (39 Viertel, 4.269 Häuser): Flachdächer liegen 0,17 m, Traufen 0,34 m, Firste 0,28 m neben dem amtlichen Modell (Mitte). Flach oder geneigt stimmt allein nach den Höhen bei 95 von 100.
- **Steht dort ein anderes Haus,** als das amtliche Modell sagt, gilt es als nie vermessen: wenn die Höhen mehr als 2,5 m abweichen, im Mittel und an der Oberkante (höher nur, wenn die Punkte weniger als 0,35 m neben einem Dach liegen, sonst sind es Kronen), oder wenn auf einem Flachdach klar eine Neigung gemessen ist. 38 von 3.850 Häusern; bei den 20, die Menschen gesehen haben, stimmte die Form vorher zehnmal, jetzt immer.
- Ein Pultdach erkennen nur die Höhen: 22 von 42, die tiefe Seite stimmt immer. Mehr als 35° steil gibt es keines, das wären ein halbes Haus und ein Baum.
- 1 ms je Haus. Geholt werden sie neben dem amtlichen Modell her, so weit Häuser gezeigt werden (0,2 bis 0,5 MB, eine Sekunde); in Sachsen, wo sie viermal so fein sind, nur bis 45 m um die Grenze. Sind die amtlichen Dächer da, warten diese noch höchstens 1,5 s auf sie; kommen sie nicht, urteilen die übrigen Zeugen.

## Zwei Ebenen: `ANBAU` (`daten/anbau.js`)

Fast jedes vierte Wohnhaus mit Flachdach (139 von 594) hat eine Dachterrasse, ein zurückgesetztes Geschoss oder einen niedrigen Anbau. Das amtliche Modell kennt das meist, in Sachsen selten: Dort ist es eine glatte Platte.

- `ANBAU.teile` sucht in den gemessenen Punkten eine höhere und eine tiefere Ebene, mindestens 2,1 m auseinander, und schneidet den Umriss entlang seiner Wände in ein `haupt` und ein oder mehrere `neben`. Jeder Teil ist mindestens 1,2 m breit und 8 von 100 des Hauses groß; was weniger als 1 m vor einer Wand endet, geht bis zu ihr.
- `DACHHOCH` glaubt an zwei Teile, wenn sie viel näher an den Punkten liegen als ein Dach über allem. Die Dachform, Traufe und First sind dann die des höheren Teils, auch bei Sattel, Walm und Pult. Bäume, Nachbarhäuser im Bild und die Streifen eines steilen Dachs trennen nichts.
- `ANBAU.dach` macht daraus Flächen: die Form über dem höheren Teil, an seinen Wänden abgeschnitten, und ebene über den anderen. Die Wand dazwischen mit ihren Fenstern baut `bau_dach.js`. Die Geschosse zählen nach dem höheren Teil.
- **Amtliche Flachdächer** aus einem Stück bekommen ihre zwei Ebenen (73 von 440 in drei Städten in Sachsen, 22 von 1.119 in den anderen sechs). Hat das Modell eigene Stufen, bleiben sie. Von je 32 angesehenen Häusern, flachen in Sachsen und geneigten mit Anbau, stimmten alle.
- **Haus Schminke in Löbau,** amtlich ein Giebel von 9 m, steht jetzt flach da, 7 m hoch, mit seinem zurückgesetzten Obergeschoss.
- Grenzen: Steht die Terrasse voll oder ist sie überdacht, bleibt es bei einer Ebene. Ein amtliches Dach, das geneigt bleibt, wird nie geteilt.

## Häuser, die niemand vermessen hat: `NACHBARDACH` (`daten/nachbardach.js`)

- **Welche:** Umrisse der offenen Karte, die kein amtliches Haus deckt, und amtliche Kästen, deren Höhe niemand gemessen hat. In zehn echten Gärten waren es 45 von 890 Häusern.
- **Was ein Kasten ist** (`HAEUSER.ehrlich`): flach und auf den Zentimeter 3,00 m hoch, ab 25 m² auch 9,00 m. Stehen mehr als zwei Flachdächer fast gleicher Höhe ringsum, ist es ein echtes.
- **Die Form** sagen das Luftbild, die gemessenen Höhen und die Straße zusammen, gewogen nach dem, was gerade da ist (`WIEGT`, gelernt in 29 Städten). Verdecken Bäume das Haus oder ist das Bild älter, spricht die Straße allein; steht ringsum nichts Vermessenes, das Bild allein.
- **Die Straße:** die vermessenen Häuser im Umkreis von 70 m. Nahe und ähnlich große zählen mehr, ohne Bild müssen es mindestens drei sein. Andere nie Vermessene zählen mit dem, was die Höhen oder (halb so viel) das Bild von ihnen zeigen, sonst als „üblich“, damit ein Neubauviertel nicht einfach die alte Straße wiederholt.
- **Die Reihe entscheidet gemeinsam:** Häuser Wand an Wand und ähnlicher Größe sind beide flach oder beide geneigt (6.466 von 6.548 solchen Paaren). Jedes hört darum auf bis zu vier Häuser nach jeder Seite. Vermessene zählen dabei weniger als neue, denn ein Neubau kann in einer alten Reihe stehen. In Reihen fällt damit jeder fünfte Fehler weg, und sie sehen aus wie eine.
- **Die Höhe** ist gemessen, wo es Höhen gibt. Sonst haben sie sie von den Nachbarn mit derselben Dachart; ein Giebel zwischen lauter Flachdächern ähnlicher Größe beginnt, wo diese aufhören; ein Flachdach ohne flache Nachbarn ist 6,2 m hoch (zwei Geschosse).
- Nebengebäude und alles unter 40 m² bleiben, wie sie sind; was jemand selbst eingestellt hat, auch. Große Nebengebäude (ein Heizwerk, eine Garagenzeile) bekommen ihre gemessene Höhe.
- `dachGeschaetzt` fällt weg, wenn die Form zu mehr als 95 von 100 sicher ist (das sind sieben von zehn Häusern, und 99 von 100 davon stimmen), `hoeheGeschaetzt`, wenn die Höhe gemessen ist. Sonst bleiben beide, und mit ihnen die Frage. Haben amtliche Nachbarn mitgesprochen, tragen sie `quelle: 'lod2'`: Was die verraten, wird gezeigt und nie gespeichert.

| Vermessene Häuser, die so gefragt wurden, als wären sie es nicht | flach oder geneigt richtig | First richtig herum | Walm erkannt | Traufe daneben, Mitte |
|---|---|---|---|---|
| wie vorher, immer das Übliche (7.130 Häuser, 29 Städte) | 58 von 100 | – | 0 von 100 | 2,0 m |
| nach der Straße | 93 | 85 | 20 | 0,27 m |
| nach dem Luftbild | 89 | 95 | 38 | 1,8 m |
| **nach beiden** | **96** | **96** | **52** | **0,27 m** |
| nach beiden, wo es Höhen gibt (1.982 Häuser, neun Städte) | 96 | 93 | 63 | 0,34 m |
| **… und den Höhen** | **98** | **97** | **69** | **0,28 m** |
| ein ganzes Viertel, das niemand vermessen hat (2.867 Häuser) | 92 | 95 | 55 | 1,7 m |
| **… mit Höhen** (873 Häuser) | **97** | **96** | **75** | **0,28 m** |

325 solche Häuser auf einmal (das amtliche Modell kam gar nicht) kosten 18 ms.

Zu Unrecht ein Walm werden 1 bis 2 von 100.

## Dächer unter 10°: `BAUHAUT.male` (`bau/bau_dach_haut.js`)

Ziegel und Schiefer brauchen mindestens zehn Grad. Was flacher ist, bekommt eine Bahn in der Farbe des Luftbilds, und Blech, wo das Bild Rot zeigt; ohne Bild graues Bitumen. Ist das ganze Dach so flach, fehlen auch die Firstziegel. Hat jemand sein Dach selbst gewählt (`aussehen.dach.stoff`), bleibt es dabei.

## Was andere Stellen davon wissen müssen

- `FRISCH.hole(paket, { foto })`: `foto` ist das Bild der Umgebung oder ein Versprechen darauf. Ohne `foto` geht alles wie sonst, nur mit einem Zeugen weniger. Die Höhen holt es selbst.
- Wer nur wissen will, ob ein Haus noch sein wahres Dach bekommt, oder die Dateien im Voraus holt, nimmt `VORAB` (`daten/frisch_vorab.js`) statt `FRISCH`. So laden die Seiten vor dem Garten das Netz und die übrigen Zeugen nicht mit (29 kB).
- Kommt das amtliche Modell nicht, sagen Bild und Höhen allein, was sie können; kommt gar nichts, ist es dasselbe Paket wie vorher.
- `dachGeschaetzt` steht jetzt auch an Häusern mit `quelle: 'lod2'`: „aus gutem Grund geändert oder im Zweifel“; `hoeheGeschaetzt` dort heißt „von den Nachbarn“. Wie alles Amtliche bleibt es im Speicher und kommt nie ins gespeicherte Paket.
- Wo Höhen mitsprechen, steht eine Quelle mehr im Paket („Häuser und Dächer“, mit dem Amt, das sie misst).
- `HAEUSER.unvermessen(haus)` macht aus einem Haus eines, das niemand vermessen hat: ohne Höhen, ohne Dach, mit beiden Marken.
