# Garten gestalten – die Jahreszeiten über die Gartenbäume hinaus (`garten-jahr`)

Falko, 15.12.2026: „Sieht nicht echt genug aus“. Seit V21a tragen die Bäume und Heckensträucher des Gartens die Jahreszeit
(`garden/laub_jahr.js`). Rundherum brach das Bild: **die Bäume des Dorfs hatten keine Jahreszeit** – im Januar stand der kahle Garten
vor einer grünen Baumreihe, im Oktober färbte sich nichts –, und **Rasen und Wiese blieben im Winter sommergrün**. Auftrag:
`docs/plans/auftraege/garten-jahr.md`, Zweig `feat/garten-jahr`.

## Stand

- 16.12. 02:19: **Teil 1 – die Bäume des Dorfs** (3D-Kronen nah, Karten fern) folgen dem Datum des Spiels: fertig und grün
  (Commit `bffd82f8d`, mit `origin/kern/garten-b` zusammengeführt; Lauf 49688928220: `garten_jahr` 16/16, `garten_laub`,
  `garten_sonne`, `garten_flott`, `bewuchs`, `leistung`, `smoke` grün).
- **Teil 2 – Rasen und Wiese:** das Modul `BODENJAHR` ist da und setzt den Wert des Tages; die Boden-Shader gehören dem Lead –
  **fünf kleine Stellen als fertiger Diff** unten („Für den Lead“). Ohne den Diff tut `BODENJAHR` nichts (der Boden bleibt, wie er
  ist). Der Test `garten_jahr_boden` setzt die Zeilen in der laufenden Testseite ein: übersetzen sie, bleibt der Sommer, wie er
  ist, verlässt der Rasen im Winter sein Grün? Grün in Lauf 49692175126 (`7599c9e89`, 8/8); Bilder vorher/nachher in
  `out/garten_jahr_boden/` (`b_winter_vorher_vogel`, `d_winter_nachher_vogel`). Danach den Winterton etwas olivgrüner gestellt
  (1,25 / 0,98 / 0,5 las sich aus dem Vogelblick wie Stroh oder Sand; jetzt 1,15 / 1,03 / 0,55) – grün in Lauf 49695239779
  (`3e3c2adf4`, alle neun Aufgaben).

## Was neu ist

- **Die Bäume des Dorfs tragen die Jahreszeit** – nach dem Datum des Spiels, wie die Bäume des Gartens. Mit „Jahreszeit“ im
  Gartenmodus sieht man es mit einem Klick:
  - **Herbst (10. Oktober):** die Baumreihe ist nicht einer Meinung – Linde und Ahorn klar gelb, Birke und Espe beginnen, Eiche und
    Esche noch grün. Jeder Baum ist seiner Art ein paar Tage voraus oder hinterher (nach seinem Standort): keine zwei gleich.
  - **Winter (15. Januar):** die Laubbäume kahl – nah Stamm und Äste, fern Stamm und Äste unter einem dünnen grau-braunen Schleier
    aus Reisig, durch den man Wiese und Hang sieht. Die Kiefern bleiben.
  - **Frühling (15. April):** das erste lichte Grün an Birke, Espe, Linde und Ahorn; Eiche und Esche noch kahl.
  - **Sommer:** wie gebaut.
- **Rasen und Wiese verlassen im Winter ihr Sommergrün** (sobald die Zeilen des Diffs in den Boden-Shadern sind): wo der Boden
  grün ist, geht er zum matten Oliv-Braun von Wintergras – von Dezember bis Anfang März ganz, im Herbst und im März/April in
  Flecken kommend und gehend; von Ende April bis Mitte September genau wie bisher. Wege, Erde, Dächer und das Dunkel der
  Nadelwälder bleiben.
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
| `modules.txt` | beide nach `garden/laub_jahr.js` |

**Nichts Geteiltes wird verändert:** Blattmaterial, Bilder und Blattkarten des Bausatzes bleiben, wie sie sind (im Test geprüft);
`world/ratscher.js` ist nicht verändert. Gesetzt werden nur die eigenen Netze des Dorfs: Instanzfarben, die Geometrie der Laub-Netze
(ein Zwilling derselben Eckpunkte), ihre Ebene, und am Material der fernen Karten das Bild (`map`).

**Kosten** (Blick vom Pavillondach nach Norden, Stufe „mittel“, 1280 × 760, Lauf 49672239565): Sommer 459 Zeichenaufrufe und
1,84 Mio. Dreiecke, Winter 444 und 1,45 Mio. Nichts je Bild außer zwei Vergleichen (hat das Dorf mehr gebaut? hat eine andere Welt
das Kartenmaterial eingekleidet?). Gearbeitet wird, wenn der Tag wechselt: 22 Instanzfarben-Sätze (ein paar Dutzend Bäume im
Umkreis von 100 m) und – außerhalb des Sommers, wenn sich der Zustand ändert – zehn kleine Zeichenaufrufe in den Atlas. Kein neues
Shader-Programm. `?nolaubjahr` schaltet alles ab, `?nodorfjahr` lässt nur V21c (zum Vergleichen).

## Geänderte Tests

Keine bestehenden. (`garten_laub` – V21a, V21c – läuft unverändert grün; seine Prüfung der Dorf-Espen liest jetzt über
`LAUBJAHR.dorf()` aus `DORFJAHR`.)

## Noch offen

- **Rasen und Wiese: der Diff unten muss in die Dateien des Lead.** Bis dahin bleibt der Boden sommergrün.
- Was im Januar sonst noch „Juni“ sagt (aus den Bildern, nicht meine Dateien):
  - Blumenkästen am Bungalow mit roten Blüten, die Kübelpflanzen auf der Dachterrasse (`potted_plant_02`) – im Winter gehören sie
    ins Haus oder sind leer;
  - die aufgemalten Schattenkreise unter den Kronen im Rasen (Bodenbild des Gartens) bleiben, auch wenn der Baum kahl ist;
  - Farne und Löwenzahn von `garden/grass.js` (`buildDetailPlants`);
  - Schilf und Rohrkolben am Teich (`gb_3d.js` `w_halm`, `w_kolben`: grün – im Winter strohgelb);
  - die Dorflinde am Anger (`world/village_props.js`, eigenes Blattmaterial): das ganze Jahr grün – nur die Rückblende 1989 macht
    sie kahl;
  - die Bäume von Suhl und der Zukunftswelt in der Nähe (eigene Netze): ihre fernen Karten folgen jetzt dem Datum, die nahen nicht.
- Die Erle des Gartens (V21a) sieht am 15. April fast voll aus: 37 % ihrer 5364 Blattkarten decken die Krone schon. Ein steilerer
  Anfang des Austriebs (weniger Karten in den ersten Tagen) läse sich mehr wie Austrieb – nicht geändert (V21a, geprüft).
- Die Herbstfarbe der Gartenbäume (V21a) ist auf dem grünen Eichenbild oliv statt golden; die kräftigeren Faktoren des Dorfs
  (`LAUBREIN.DORF.*.gold`) wären auch dort richtig – nicht geändert.
- Jeder Baum der fernen Karten ist so weit wie sein Bild (drei Bilder: drei Zustände); nah hat jeder Baum seine eigenen Tage.

## Tests

- `viz3/test/unit/garten_jahr.test.mjs` (7): Tage des Dorfs je Jahreszeit-Knopf, kahl/voll, ein Baum voraus und hinterher, Farbfaktor
  (grünes Bild, gelber Zweig, Lindengelb), Reisig-Schleier, der Boden übers Jahr.
- `viz3/test/garten_jahr.py` (im Browser, Stufe „mittel“): kein neues Programm beim ersten Anwenden von Herbst, Laubfall, Winter,
  Frühling; 1. Juni wie gebaut; Herbst, Winter, Frühling, Sommer – 3D-Kronen (Phase, Anteil, Farben, gezeichnete Netze) und ferne
  Karten (welcher Atlas, wie oft gezeichnet, Farbe und Deckung je Bild); eine andere Welt kleidet das Material ein; Geteiltes wie
  gebaut; Dreiecke Sommer/Winter. Bilder je Jahreszeit in `out/garten_jahr/` (`<zeit>_garten`, `_dach_n/o/s/w`, `_vogel`).
- `viz3/test/garten_jahr_boden.py` (im Browser): die Zeilen des Diffs in der laufenden Testseite – übersetzen innerhalb von
  16 Texturen, Sommer unverändert, Winter: der Rasen verlässt sein Grün. Bilder vorher/nachher in `out/garten_jahr_boden/`.
- Themenliste `viz3/extra/garten-jahr/tests.txt`: `garten_jahr`, `garten_jahr_boden`, `garten_laub`, `garten_sonne`, `garten_flott`,
  `bewuchs`, `leistung`.

Zur Programm-Zählung: über das ganze Jahr im Test kommt ein Programm dazu, das nicht von hier ist – ein Tiefen-Programm für eine
Figur mit Knochen (Schatten einer Figur, erstmals im Herbst des Tests). Gezählt wird deshalb genau um das Anwenden eines Tages.

## Für den Lead

**1. Rasen und Wiese nach Jahreszeit – fünf Stellen in `world/roads.js` und `garden/env.js`** (fertig als
`docs/features/garten-jahr/boden.diff`, `git apply --check` gegen `0dc153af3` läuft durch):

```
git apply docs/features/garten-jahr/boden.diff
```

- `world/roads.js`: ein Uniform `uJahr` in `U` (Zeile 38), in der Deklaration von `S.GLSL` (Zeile 63), die Funktion `jahrGras`
  vor `bwFar` (Zeile 97), ihr Aufruf am Ende von `landDetail` (Zeile 109: `return bwFar( p, jahrGras( p, c * ( 1.0 + n ) ), dist );`),
  ein leeres `jahrGras` in `S.STUB` (Zeile 218).
- `garden/env.js`: ein leeres `jahrGras` im Ersatztext ohne `ROADS` (Zeile 535) und eine Zeile nach `gCol *= mix( … gTint … )`
  (Zeile 563): `gCol = jahrGras( gW, gCol );`.

```glsl
vec3 jahrGras( vec2 p, vec3 c ) { if ( uJahr.a < 0.003 ) return c;
  float g = clamp( ( c.g - max( c.r, c.b ) ) * 14.0, 0.0, 1.0 ), w = uJahr.a > 0.99 ? 1.0 : smoothstep( 0.0, 0.5, uJahr.a * 1.5 - rdN( p * 0.21 ) );
  return mix( c, dot( c, vec3( 0.3, 0.59, 0.11 ) ) * uJahr.rgb, 0.8 * w * g ); }
```

Mit `uJahr = (1, 1, 1, 0)` (Vorgabe, und von Ende April bis Mitte September) ändert sich nichts. Die Kacheln der Welt
(`welt/welt.js`) und das Gelände (`world/ratscher.js`) bekommen das Uniform über `ROADS.shader(sh)` von selbst. Keine neue Textur,
kein neues Programm (dieselben Programme mit ein paar Zeilen mehr). `garden/boden_jahr.js` ist schon da und setzt den Wert, sobald
`ROADS.U.uJahr` existiert. Stärke (0,8) und Farbe (`LAUBREIN.BODEN.ton`) sind erste Werte – nach dem Zusammenführen an den Bildern
von `garten_jahr_boden` ansehen.

**2. Neue `window`-Namen:** `DORFJAHR`, `BODENJAHR`. Keine Speicher-Schlüssel, keine Quellen.

**3. `modules.txt`:** zwei Zeilen nach `garden/laub_jahr.js` (Block `# feat/garten-jahr`).
