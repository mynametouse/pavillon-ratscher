# Garten gestalten – die Jahreszeiten über die Gartenbäume hinaus (`garten-jahr`)

Falko, 15.12.2026: „Sieht nicht echt genug aus“. Seit V21a tragen die Bäume und Heckensträucher des Gartens die Jahreszeit
(`garden/laub_jahr.js`). Rundherum brach das Bild: **die Bäume des Dorfs hatten keine Jahreszeit** – im Januar stand der kahle Garten
vor einer grünen Baumreihe, im Oktober färbte sich nichts –, und **Rasen und Wiese blieben im Winter sommergrün**. Auftrag:
`docs/plans/auftraege/garten-jahr.md`, Zweig `feat/garten-jahr`.

## Stand

- V21h (live): **die Bäume des Dorfs** folgen dem Datum des Spiels (`721f9954d`).
- 16.12., Block 2 („echter aussehen“): **Rasen und Wiese nach Jahreszeit** – die Zeilen von `boden.diff` mit Erlaubnis des Lead in
  `world/roads.js` und `garden/env.js` (markiert `garten-jahr`): grün in Lauf 49717269788 (`cd26ebb9d`) mit allen Nachbarn
  (`bewuchs`, `leistung`, `garten_flott`, `garten_tempo`, `gartenbau`, `softgl`, `memphone`, `fotorealismus`, `fotoref`, …).
- Danach: **Schilf und Kübelpflanzen** (`DINGEJAHR`), die Eichen des Gartens kupfern, die Erle im April dünner.

## Was neu ist

- **Die Bäume des Dorfs tragen die Jahreszeit** – nach dem Datum des Spiels, wie die Bäume des Gartens. Mit „Jahreszeit“ im
  Gartenmodus sieht man es mit einem Klick:
  - **Herbst (10. Oktober):** die Baumreihe ist nicht einer Meinung – Linde und Ahorn klar gelb, Birke und Espe beginnen, Eiche und
    Esche noch grün. Jeder Baum ist seiner Art ein paar Tage voraus oder hinterher (nach seinem Standort): keine zwei gleich.
  - **Winter (15. Januar):** die Laubbäume kahl – nah Stamm und Äste, fern Stamm und Äste unter einem dünnen grau-braunen Schleier
    aus Reisig, durch den man Wiese und Hang sieht. Die Kiefern bleiben.
  - **Frühling (15. April):** das erste lichte Grün an Birke, Espe, Linde und Ahorn; Eiche und Esche noch kahl.
  - **Sommer:** wie gebaut.
- **Rasen und Wiese verlassen im Winter ihr Sommergrün:** wo der Boden grün ist (Luftbild des Landes, gemalter Rasen des Gartens),
  geht er zum matten Oliv von Wintergras – von Dezember bis Anfang März ganz, im Herbst und im März/April in Flecken kommend und
  gehend; von Ende April bis Mitte September genau wie bisher. Wege, Erde, Dächer und das Dunkel der Nadelwälder bleiben.
- **Schilf und Rohrkolben** an geplanten Teichen und Bachläufen: grün von Ende Mai bis Mitte September, im Oktober gelb, im Winter
  und am 15. April blasses Stroh (die alten Halme stehen), die Kolben etwas heller.
- **Die Kübelpflanzen auf der Dachterrasse** sind empfindlich: draußen von den Eisheiligen bis zum ersten Frost (Anfang Oktober in
  der Spätfrostlage), sonst drinnen – ihre Blätter verschwinden von der Terrasse, die Tontöpfe bleiben. Drinnen bleiben sie grün.
- **Die Eichen des Gartens** färben sich kupfern (vorher wurde das grüne Eichenbild nur oliv), **die Erle** trägt am 15. April erst
  ein Fünftel ihrer Blätter (vorher sah sie fast voll aus).
- **Kahle Kronen werden gar nicht mehr gezeichnet** (auch die des Gartens, V21a): im Winter weniger Zeichenaufrufe und ein Fünftel
  weniger Dreiecke als im Sommer.

## Entscheidungen

- **Eigene Tage für das Dorf.** `world/ratscher.js` zeichnet die aus der Luft gemessenen Kronen mit vier Laubbaum-Bildern des
  Bausatzes (oakA, ash, oakB, aspen) – was dort wirklich wächst, weiß das Modell nicht. Mit den Tagen der Garten-Arten (Eiche, Esche:
  spät) wäre am 10. Oktober („Herbst“) im Dorf noch alles grün gewesen und am 15. April alles kahl. Deshalb steht jedes der vier
  Bilder für eine Gruppe dessen, was in einem Thüringer Dorf und am Bach wächst (`LAUBREIN.DORF`): Linde/Ahorn/Kastanie (früh gelb,
  zuerst kahl), Esche/Erle/Weide (fällt fast grün), Eiche/Buche (zuletzt, kupfern), Birke/Espe/Obst (erstes Grün im April). Alle
  sind Ende Mai voll – der 1. Juni ist Sommer wie gebaut. Die Tage der Gartenbäume (V21a) sind unverändert.
- **Kräftigere Herbstfarben im Dorf als im Garten.** Ein gelbes Blatt wirft ein Mehrfaches an Rot zurück wie ein grünes; mit dem
  Faktor der Gartenbäume (V21a: 1,95 / 1,2 / 0,36) wurde das grüne Eichenbild nur oliv – im ersten Bild war der Herbst kaum zu
  sehen. Die Bilder des Dorfs haben eigene Faktoren (Linde 5,0 / 1,75 / 0,5; Eiche 3,6 / 1,3 / 0,4). Der Garten bleibt, wie V21a
  ihn gemacht hat (Vorschlag unten).
- **Ferne Karten: neu gezeichnete Bilder statt Tönung.** Eine Karte ist Rinde und Laub in einem Bild – eine Tönung färbt den Stamm
  mit, und kahl macht keine Farbe. Die Bilder werden für den Tag neu gezeichnet (wie `world/ratscher.js` sie beim Laden zeichnet,
  mit denselben beiden Materialien im selben Licht – **kein neues Shader-Programm**, im Test gezählt), in einen eigenen kleinen
  Atlas (960 × 192, mit Mip-Stufen unter 1 MB). Im Sommer zeigt das Material wieder seinen gebauten Atlas.
- **Kahl in der Ferne: Reisig-Schleier.** Nur Stamm und Äste verschwinden auf 300 m in den kleinen Mip-Stufen (die Karte testet
  Alpha gegen 0,32) – es blieben Pfähle. Ein Fünftel der Blattkarten in Grau-Braun hält die Krone als dünnen Schleier, durch den man
  den Hang sieht. Mit einem Drittel (erster Versuch) standen braune, dichte Kronen da – wie dürres Laub.
- **Das Material der fernen Karten gehört dem Dorf, andere zeichnen damit** (Suhl, Sperrzone, Zukunftswelt): sie folgen demselben
  Datum. Eine Welt, die es selbst einkleidet (Rückblende 1989: Farbe und Alpha-Test im November), behält den gebauten Atlas – ihr
  Bild bleibt, wie sie es gemacht hat (im Test nachgestellt).
- **Der Boden: kein Tönen des Materials, sondern eine Stelle im Shader.** Von außen gibt es nur `WXBODEN.setDry` (Zukunftswelt:
  Stroh) – es dunkelt alles ab, auch Wege und Dächer, und macht Grün nicht matt. Das Material von außen zu tönen stößt sich mit
  `WXBODEN`, das die Originalfarben hält. Richtig ist: nur wo der Boden grün ist, bei seiner eigenen Helligkeit – das kann nur der
  Shader. Die Farbe: die Halme von `bewuchs` sind im Winter kaum anders als das Sommergrün des Bodens (gemessen) – das Oliv-Braun
  ist deshalb hier festgelegt (`LAUBREIN.BODEN.ton`), die Tage auch (Sommer exakt wie bisher).

## Technik

| Datei | Änderung |
|---|---|
| `garden/laub_jahr_rein.js` (rein) | `LAUBREIN.DORF` (Tage und Herbstfarben der vier Bilder des Dorfs), `eigen(doy, art, tage)` (ein Baum, Tage voraus/hinterher), `faktor(Z, komp)` (Farbfaktor, der gelbe Zweig als eigener Herbst – vorher in `laub_jahr.js`), `REISIG`, `schleier(mittel)`, `boden(doy)`, `BODEN`; `zustand` nimmt eigene Herbstfarben einer Art (`gold`, `braun`) |
| `garden/laub_jahr.js` | `LAUBJAHR.folge(fn)`: wer dem Tag folgt; `zwillingNeu(geo)`, `bildMittel`, `gelbesBild` nach außen; kahle Kronen auf die Ebene, die keine Kamera zeichnet; der Teil „Espen des Dorfs“ (V21c) ist nach `dorf_jahr.js` gezogen, `LAUBJAHR.dorf()` reicht durch |
| `garden/dorf_jahr.js` (neu) | `DORFJAHR`: die 3D-Kronen (`RATSCHER.mid`) – Instanzfarben mal Faktor je Baum, Zwilling der Blattkarten mit Anteil, kahl: nicht gezeichnet; die fernen Karten (`RATSCHER.trees`) – eigener Atlas, für den Tag gezeichnet; V21c (Espen) |
| `garden/boden_jahr.js` (neu) | `BODENJAHR`: setzt `ROADS.U.uJahr` für den Tag, wenn es das gibt (sonst nichts) |
| `garden/dinge_jahr.js` (neu) | `DINGEJAHR`: Farbe der Materialien `w_halm`, `w_kolben` des Gartenmodus (`GB3D.mat`, nur von ihm benutzt) nach `LAUBREIN.schilf`; die Blätter der Kübelpflanzen über 5 m (Dachterrasse) sichtbar nach `LAUBREIN.kuebel` |
| `world/roads.js`, `garden/env.js` | die fünf Stellen aus `boden.diff` (markiert `garten-jahr`): Uniform `uJahr`, `jahrGras` am Ende von `landDetail` und nach dem Rasen des Gartens, leere `jahrGras` in den Ersatztexten |
| `modules.txt` | drei Zeilen nach `garden/laub_jahr.js` |

**Nichts Geteiltes wird verändert:** Blattmaterial, Bilder und Blattkarten des Bausatzes bleiben, wie sie sind (im Test geprüft);
`world/ratscher.js` ist nicht verändert. Gesetzt werden nur die eigenen Netze des Dorfs: Instanzfarben, die Geometrie der Laub-Netze
(ein Zwilling derselben Eckpunkte), ihre Ebene, und am Material der fernen Karten das Bild (`map`).

**Kosten** (Blick vom Pavillondach nach Norden, Stufe „mittel“, 1280 × 760, Lauf 49672239565): Sommer 459 Zeichenaufrufe und
1,84 Mio. Dreiecke, Winter 444 und 1,45 Mio. Nichts je Bild außer zwei Vergleichen (hat das Dorf mehr gebaut? hat eine andere Welt
das Kartenmaterial eingekleidet?). Gearbeitet wird, wenn der Tag wechselt: 22 Instanzfarben-Sätze (ein paar Dutzend Bäume im
Umkreis von 100 m) und – außerhalb des Sommers, wenn sich der Zustand ändert – zehn kleine Zeichenaufrufe in den Atlas. Kein neues
Shader-Programm. `?nolaubjahr` schaltet alles ab, `?nodorfjahr` lässt nur V21c (zum Vergleichen).

## Geänderte Tests

Keine bestehenden. In meinem eigenen Unit-Test (`garten_jahr.test.mjs`) erwarten zwei Zeilen jetzt das Kupfer der Garten-Eichen statt
des alten Golds (meine Änderung). `garten_laub` (V21a, V21c) läuft unverändert grün.

## Noch offen

- **Geranien in den Blumenkästen** des Bungalows (geplant, ab Bauphase 1): sie sind mit den anderen Dingen gleichen Materials des
  Bungalows zusammengelegt (`render/zmerge.js`, `KM.red`/`KM.herb` geteilt) – von außen nicht einzeln zu fassen. Braucht eigene
  Materialien oder `noMerge` in `garden/bungalow.js` (dann wie die Kübel: drinnen von Oktober bis Mitte Mai).
- Die Scheiben unter den Obstbäumen sind **Laubstreu** (`garden/env.js` `litTex`), kein Schatten: im Winter werden sie mit dem Rasen
  oliv-braun – passt zu liegendem Laub; nicht geändert.
- Farne und Löwenzahn am Pavillon (`garden/grass.js` `buildDetailPlants`), die Dorflinde am Anger (`world/village_props.js`), die
  nahen Bäume von Suhl und der Zukunftswelt: weiter grün. Die Halme von `bewuchs` um die Kamera haben ihre eigene Winterfarbe
  (etwas grüner als der Boden).
- Jeder Baum der fernen Karten ist so weit wie sein Bild (drei Bilder: drei Zustände); nah hat jeder Baum seine eigenen Tage.

## Tests

- `viz3/test/unit/garten_jahr.test.mjs` (7): Tage des Dorfs je Jahreszeit-Knopf, kahl/voll, ein Baum voraus und hinterher, Farbfaktor
  (grünes Bild, gelber Zweig, Lindengelb), Reisig-Schleier, der Boden übers Jahr.
- `viz3/test/garten_jahr.py` (im Browser, Stufe „mittel“): kein neues Programm beim ersten Anwenden von Herbst, Laubfall, Winter,
  Frühling; 1. Juni wie gebaut; Herbst, Winter, Frühling, Sommer – 3D-Kronen (Phase, Anteil, Farben, gezeichnete Netze) und ferne
  Karten (welcher Atlas, wie oft gezeichnet, Farbe und Deckung je Bild); eine andere Welt kleidet das Material ein; Geteiltes wie
  gebaut; Dreiecke Sommer/Winter. Bilder je Jahreszeit in `out/garten_jahr/` (`<zeit>_garten`, `_dach_n/o/s/w`, `_vogel`).
- `viz3/test/garten_jahr_boden.py` (im Browser): der Boden der Jahreszeit – Wert und Farbe je Knopf, der Rasen im Winter aus dem
  Vogelblick gemessen (Farbton gegen denselben Blick im Juni), kein neues Programm beim Wechsel, alle Programme in 16 Texturen; Bilder
  je Jahreszeit (`<zeit>_vogel`, `_dach_n`, `_garten`) in `out/garten_jahr_boden/`. `garten_jahr` prüft dazu Schilf und Kübel je
  Jahreszeit.
- Themenliste `viz3/extra/garten-jahr/tests.txt`: `garten_jahr`, `garten_jahr_boden`, `garten_laub`, `garten_sonne`, `garten_flott`,
  `garten_tempo`, `gartenbau`, `bewuchs`, `leistung`, `softgl`, `memphone`, `fotorealismus`, `fotoref`.

Zur Programm-Zählung: über das ganze Jahr im Test kommt ein Programm dazu, das nicht von hier ist – ein Tiefen-Programm für eine
Figur mit Knochen (Schatten einer Figur, erstmals im Herbst des Tests). Gezählt wird deshalb genau um das Anwenden eines Tages.

## Für den Lead

- `boden.diff` ist angewandt (mit Erlaubnis, 16.12.); nichts mehr offen in fremden Dateien.
- Neue `window`-Namen: `DORFJAHR`, `BODENJAHR`, `DINGEJAHR`. Keine Speicher-Schlüssel, keine Quellen.
- `modules.txt`: drei Zeilen nach `garden/laub_jahr.js` (Block `# feat/garten-jahr`).
