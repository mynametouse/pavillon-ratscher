# natur-stauden: Blumen, Stauden, Kräuter, Gräser aus der Nähe echt

Falko, 22.12.2026: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“. Auftrag: `docs/plans/auftraege/natur-gemeinsam.md`, Zweig `feat/natur-stauden`.

## Für andere Helfer: was man benutzen kann

**Geschnittene Stiele** (Vase, Strauß, Korb, Ernte) – `GBSTAUDE.stiel(art, k, { l })` → `{ geo, mat, l, blueten }`

- `art`: `lavendel katzenminze salbei sonnenhut_rot sonnenhut_gelb margerite aster rose fetthenne rittersporn frauenmantel storchschnabel chinaschilf reitgras lampenputzer federgras`
  (Liste zur Laufzeit: `GBSTAUDE.STIELE`; unbekannt → `null`). `k`: Zufallszahl, jeder Stiel ein wenig anders, bei Rosen, Astern, Rittersporn auch die Farbe. `l`: Länge in m (ohne Angabe die übliche).
- `geo` steht mit dem Schnitt bei 0, wächst nach oben (three: y), 10 bis 140 Dreiecke, `mat` ist das gemeinsame Material aller nahen Stauden (kein neues Programm, kein neues Bild). Mehrere Stiele
  mit `BufferGeometryUtils.mergeGeometries` zu einem Netz zusammenlegen: ein Zeichenaufruf je Strauß.
- `blueten`: offene Blüten `{ x, y, z, n, r, art }` im Rahmen der Geometrie (für Insekten), auch als `geo.userData.blueten`.
- Schatten: `mesh.castShadow = true; mesh.customDepthMaterial = GBSTAUDE.tiefe(false)`.
- Rechnen ohne Bild (Tests): `GBSTAUDEBAU.stiel(art, k, l)`.

**Ganze Pflanzen** irgendwo hinstellen: wie bisher `K.pflanze(art, c, h, k)` in `gb_bau.js` oder ein Teil `{ t: 'gruen', liste: [{ art, x, y, z, h, k }] }`. Ohne Bauplan:
`const g = GBSTAUDE.geo([{ art, c: [x, y, z], s: 1, k: 7 }], GBKARTEN.doy())`, `const m = GBSTAUDE.netz(new THREE.Mesh(g, GBSTAUDE.material()))`, in die Szene, `GBSTAUDE.dazu(m)` (beim Wegnehmen `GBSTAUDE.weg(m)`).

**Blüten für Insekten:** jedes Netz mit Stauden trägt `geometry.userData.blueten = [{ x, y, z, n: [nx, ny, nz], r, art }]` in seinem Rahmen (three-Achsen, Meter), nur offene Blüten, höchstens 24 je Pflanze. Die Liste
füllt sich, sobald die Modelle da sind (Bruchteil einer Sekunde nach dem Setzen), und folgt dem Boden.

**Früchte zum Pflücken:** Wer reifes Obst und Gemüse selbst an die Pflanzen hängt (`natur-ernte`), nimmt die gemalten Früchte mit `GBSTAUDE.fruechte(false)` ab (Tomate, Bohne, Kürbis, Erdbeere). Die Namen
`k_tomate`, `k_salat` … aus `gplan/gp_ernte_arten.js` sind bekannt und zeigen dieselben Modelle.

**V27, Pflanzen des Waldgartens:** 21 Arten standen als eine andere Pflanze da (Giersch, Kümmel, Süßdolde und Mädesüß als dieselbe Schafgarbe, Sauerampfer als Mangold, Knoblauchsrauke als Phlox). Sie haben jetzt je eine Zeile in `gb_gruen_arten.js`
(Block `v27-arten`) und nutzen den Bauplan von `gb_gruen.js`; die Feuerbohne ist die Stangenbohne mit roten Blüten. Karten: `python3 tools/garten/stauden_karten.py --kb 12 giersch …`.

**Neue Arten:** Eine Art gilt erst als bekannt, wenn sie in `gb_staude_rahmen.js` steht (Seite und Hintergrund-Rechner müssen dieselben kennen). Bausatz schreiben, Zeile in `gb_gruen_arten.js` (Größe, Jahr),
`node tools/garten/stauden_rahmen.mjs <art>`. Ansehen ohne Browser: `node tools/garten/stauden_bild.mjs bild.png <art>:bluete --nah 0.6`. Arten, die nicht darin stehen, zeichnet weiter `gb_gruen.js`.

## Was neu ist

- **92 Pflanzen mit eigenem Bausatz** (mit den sieben weißen Sorten des Weißen Gartens), jede nach ihrem echten Aufbau und aus eigenen gemalten Blättern und Blüten mit Adern, Rand, Verlauf und Relief:
  - Beet: Lavendel, Katzenminze, Steppen-Salbei, roter und gelber Sonnenhut, Fetthenne, Aster, Frauenmantel, Rose, Storchschnabel, Rittersporn, Margerite, Pfingstrose, Taglilie, Phlox, Schafgarbe,
    Türkenmohn, Zierlauch, Purpurglöckchen, Eisenkraut, Wolfsmilch, Steinkraut, Thymian, Dahlie, Sonnenblume, Stockrose, Tagetes, Geranie, Ringelblume
  - Gräser: Chinaschilf, Reitgras, Lampenputzergras, Federgras, Blauschwingel
  - Frühling, Wiese, Schatten: Tulpe, Narzisse, Klatschmohn, Kornblume, Rotklee, Farn, Funkie, Elfenblume, Astilbe, Salomonssiegel
  - Teich: Iris, Sumpfdotterblume, Segge, Rohrkolben, Schilf, Blutweiderich, Vergissmeinnicht, Wasserminze, Hechtkraut, Tannenwedel, Pfennigkraut
  - Küchengarten: Salat, Kohl, Grünkohl, Mangold, Möhre, Zwiebel, Lauch, Kartoffel, Bohne, Tomate, Kürbis, Rhabarber, Erdbeere
  - Aus dem Gartenplaner, vorher von einer anderen Pflanze geliehen: Beinwell, Bärlauch, Kapuzinerkresse, Weißklee, Waldmeister, Zucchini, Buschbohne, Erbse
  - Kräuter: Schnittlauch, Rosmarin, Küchen-Salbei, Minze, Petersilie, Dill, Liebstöckel, Oregano, Kamille
- **Vor dem Beet knien:** Bis etwa 8 m steht jede Pflanze als kleines Modell da, Blatt für Blatt. Gegen die Sonne leuchten die Blätter, Halme und Ähren wiegen sich im Wind des Gartens, im Inneren ist es dunkler.
  Keine zwei Pflanzen sind gleich: drei Varianten je Art, Farbe und Größe je Pflanze, Knospen neben offenen und verblühten Blüten, einzelne gelbe Blätter.
- **Von weitem dasselbe Bild:** Die Karten der Ferne sind Bilder genau dieser Modelle, von der Seite und von oben. Der Wechsel geht Pflanze für Pflanze durch ein Rauschmuster, im Stehen ist er zu.
- **Das Jahr:** Austrieb, Wuchs, Knospe, Blüte, Samenstand, Winter nach den Tagen in `gb_gruen_arten.js` und `BWARTEN.beet`. Tomaten reifen von unten nach oben, Erdbeeren im Juni, Zwiebellaub knickt im Juli um.
- **Zierlauch** ist aus der Nähe eine Kugel aus 84 kleinen Sternen, trocken eine Kugel aus Strahlen mit Kapseln, durch die man hindurchsieht (vorher gekreuzte Scheiben).
- **Gemüse steht nicht in Reih und Glied:** Köpfe von Salat, Kohl, Grünkohl und Mangold unterscheiden sich um etwa ein Viertel, jeder zehnte fehlt, einzelne sind frisch gesetzt.
- **Überall dieselben Pflanzen:** freie Beete, alte Beet-Sorten, Hochbeet, Kübel, Rosenbogen, Trockenmauer, Naturteich, Gartenplaner, Zeitreise „Jahre“.

## Die wilde Wiese (zweite Runde, 23.12.2026)

Anlass: „auge“ fand in fast jedem Bild graue, flache Geisterpflanzen, dazu Halme und Brennnesseln in Wegen, unter Tischen, durch Platten und noch 10 bis 25 Sekunden lang in frisch gesetzten Dingen.

- **Woher die Geister kamen:** Die Grasköpfe waren hellgrau gezeichnet und mit graustichigen Farben getönt, 128 Bildpunkte für eine Pflanze von einem Meter, von Fuß bis Kopf gleich hell. Jetzt 256 Bildpunkte, Blätter am Fuß,
  ein Verlauf vom dunklen Fuß zum Kopf im Licht, warme Farben je Art, Blütenweiß ohne Überstrahlen. Im Rasen stehen nur noch ein Drittel der Köpfe und nur handhoch, Brennnesseln seltener und niedriger, nichts näher als 70 cm vor dem Auge.
- **Echte Maße:** Margerite, Pippau, Storchschnabel, Flockenblume und die Dolden waren zwei- bis dreimal zu groß gezeichnet (Margerite bis 15 cm, Stängel 1 cm). Jetzt kleiner, dafür mehr Blüten je Pflanze.
- **Nichts Wildes, wo etwas steht oder liegt** (`bewuchs/bw_frei.js`, rein): Aus den Grundrissen, Hindernissen, Laufflächen und Türen wird eine eigene Lage über dem Boden. Vier Stufen: 0 alles, 1 keine Blumen (eine Handbreit um ein Ding),
  2 kurzer Rasen (ein halber Meter vor Türen, um Platten und Stufen, unter Tischen), 3 nichts. Bäume, Zäune, Dünnes unter 18 cm und Hängendes zählen nicht.
- **Sofort:** Die Dinge werden in einem Zug gerechnet (gemessen in Node: 3,1 ms bei 601 Formen, eine Form nur beim ersten Mal), im selben Bild, in dem sie erscheinen. Der Boden darunter (Karte, Bach, Bauphase) rechnet weiter in Häppchen,
  aber nur noch, wenn er sich wirklich ändert. Vorher begann bei jeder Änderung die ganze Karte von vorn.
- **Kosten:** kein Zeichenaufruf mehr. Das Blumenblatt ist 2048 × 3072 statt 1024 × 3072 Bildpunkte, unkomprimiert rund 34 statt 17 MB mit Verkleinerungen; auf Handy und Tablet wie bisher halb oder viertel so groß.
- **Ansehen ohne Browser:** `python3 tools/bewuchs/ansicht.py out/wiese` zeichnet Rasen und Wiese mit den Shadern, Tabellen und Bildern der Seite (Mesa, etwa 20 Sekunden), `--pruefen` übersetzt nur die Shader und meldet Fehler.
  Neue Blumen zeichnen: `ZELLE=256 python3 tools/bewuchs/pflanzen/atlas.py viz3/extra/natur-stauden/dist/bewuchs`.

## Technik

| Datei in `viz3/src/gbau/` | |
|---|---|
| `gb_staude_kit.js` (rein) | Maler für Blätter und Blüten, ein gemeinsames Blattbild 2048 × 3072 (Farbe, Deckung) und halb so groß Relief, Durchlicht, Glanz; Baukasten für Blatt, Band, Teller, Kuppel |
| `gb_staude_a.js` … `gb_staude_f.js` (rein) | die Bausätze der Arten |
| `gb_staude_stiel.js` (rein) | geschnittene Stiele für Vase, Strauß, Ernte |
| `gb_staude_rahmen.js` | Größe der Karten je Art (erzeugt: `tools/garten/stauden_rahmen.mjs`) |
| `gb_staude_bau.js` (rein) | eine Pflanze an einem Tag des Jahres als Dreiecke |
| `gb_staude_karte.js` (rein) | ihr Bild für die Ferne, aus denselben Dreiecken gerechnet |
| `gb_staude_werk.js`, `lazy/stauden.js` | der Auftrag je Art, im Hintergrund-Rechner (ohne ihn: auf der Seite, Art für Art) |
| `gb_staude.js` | im Garten: ein Netz für alle nahen Pflanzen, Karten für die Ferne, ein Shader für beides, ein Tiefen-Shader für den Schatten |
| `gb_karten.js` | bleibt die Tür für alle (`K.pflanze`, `GBKARTEN.karte`); alte Zeichnungen aus `beete.png` nur noch für Arten ohne Modell, einzeln bei Bedarf |

- Nah ist **ein** Netz: Beim Gehen wird alle paar Dezimeter gewählt, wer nah ist; nur was kommt oder geht, wird geschrieben. Grenze 60 000 Dreiecke, dann rückt der Rand näher heran.
- Ähren, Stiele und Halme sind Bänder, die ihre Breite im Shader zum Auge drehen: rund aus jeder Richtung für zwei Dreiecke je Stück.
- Stufen: `hoch` fein bis 2,5 m, Modell bis 8 m; `mittel` 2,1 und 7 m; `schnell` nur Karten (die neuen, schärfer).
- Kein Licht dazu, keine fremden Modelle oder Bilder: alles in diesem Zweig gezeichnet.

## Kosten

Gemessen im Feature-Lauf 51212946082 auf GitHub, Stufe `mittel`, ein freies Beet, Auge auf 1,55 m davor. GitHub rechnet die Grafik auf dem Prozessor: Die Zeit je Bild sagt nichts über den Laptop, Aufrufe und Dreiecke schon.

| | mit nahen Modellen | nur Karten |
|---|---|---|
| Zeichenaufrufe Bild / Sonnenschatten | 453 / 163 | 454 / 163 |
| Dreiecke im Bild | 1 559 501 | 1 565 193 |
| Shader-Programme | 189 | 189 |
| nahe Pflanzen, ihre Dreiecke | 75, 41 560 (Grenze 60 000) | – |

- Wählen, wer nah ist: 53 ms beim ersten Mal, danach um 3 ms, und nur wenn das Auge sich bewegt hat. Modelle und Bilder für 16 Arten: 2,6 s im Hintergrund-Rechner, die Seite läuft weiter.
- **Auf dem Laptop (Latitude 7290) ist nichts davon gemessen.** Das geht nur dort.

## Entscheidungen

- **Auf `flaechen` gebaut, nicht daneben:** Namen, Jahr und Pflanzabstände der Arten stehen weiter in `gb_gruen_arten.js`, die Anordnung in `gb_pflanzung.js`. Die Breite `b` dort ist der Platz im Beet, nicht die Breite des Modells.
- **Wiesen bleiben bei `flaechen`:** Tausend Halme sind kein Fall für einzelne Modelle.
- **Schärfe der Fernkarten nach Platz:** Je voller das gemeinsame Bilderblatt, desto kleiner beginnt eine neue Art. So haben alle 92 Arten zugleich Platz, in jeder Reihenfolge, und keine fehlt still im Beet.
- **Arten ohne eigenes Modell im Gartenplaner** leihen sich die ähnlichste: Akelei den Storchschnabel, Knoblauch den Lauch.
- **Ausgangspunkt der Bilder** ist der Garten von heute (`?bauphase=0`).

- **Kartenbilder im Regal** (37 Stauden, Kräuter, Gemüse) kommen aus denselben Modellen, ohne Browser: `python3 tools/garten/stauden_karten.py [<id> …]`. Vorher zeigten Grünkohl und Pflücksalat einen weißen Kohlkopf.

## Tests

- Unit `viz3/test/unit/natur_stauden.test.mjs` (17): Größe, Dreiecke, Blüten, keine Ecke unter dem Boden, Laub steht, das Jahr, Bilder und Karten, Platzvergabe (92 Arten zugleich; 1500 Wechsel), Pflanzen ohne Früchte, die weißen Sorten.
- Unit `viz3/test/unit/natur_frei.test.mjs` (6): was ein Ding freihält, Türen, Stufen, Tische, Rechenzeit.
- Browser `viz3/test/natur_wild.py`, Teile `heute` (Platten, Türen, vier Orte aus den Befunden), `sofort` (setzen, schieben, wegnehmen, eine ganze Ecke im ersten Bild), `wiese`. **Noch nicht gelaufen** (im Chat-Rechner beendete
  Speichermangel den Browser beim Laden).
- Browser `viz3/test/natur_stauden.py`, Teile `beet`, `arten`, `alt`, `jahr`. Bilder aus 40 cm, 1,5 m, 5 m, 15 m, Gegenlicht, von oben, jede Art an ihrem besten Tag.
- Lauf 51212946082 (Stand 31d1dfe): `beet`, `alt`, `jahr`, `gartenbau`, `smoke` grün. Rot waren zwei Punkte, beide von diesem Zweig verursacht:
  - `arten`: Für 7 von 74 nacheinander gezeigten Arten war kein Platz mehr auf dem Bilderblatt. Neue Platzvergabe (`gb_staude_platz.js`), im Unit-Test und ohne Browser mit allen 77 Arten nacheinander geprüft.
  - `natur_jahre`: Das Programm des Heckenlaubs wurde erst beim Öffnen von „Jahre“ übersetzt; vorher hielten die Pflanzenkarten es mit warm. Es entsteht jetzt mit der ersten Hecke.
  - **Beide Behebungen hat noch kein Browser-Lauf gesehen.**

## Acht neue Arten und die Pflanzen des allgemeinen Planers (V54, 28.12.2026)

- `gplan_3d.js`: Stauden, Gräser, Zwiebeln und Gemüse aus `grund/klima/arten_neu.js` nehmen das Modell, das dort in `mehr[id].modell` steht. Wer eine Pflanze ergänzt, trägt es dort ein, dann steht sie auf beiden Seiten richtig.
- `gbau/gb_staude_g.js` (STAUDEN_G): Krokus, Christrose, Bergenie, Radieschen, Kohlrabi, Rote Bete, Spinat, Paprika. Aus vorhandenen Blattbildern gebaut, neu ist nur `rad_blatt`. Rote Bete ist der Mangold mit roten Stielen und einer Knolle; ihre Blattrippen sind noch hell statt rot.
- Blüten der Ziergehölze: `gp_bluete_form.js`, Absatz „V54“. `dicht` so viele Büschel mehr als üblich, `fern` ihr Radius von weitem, `decke` die Krone nimmt zur Blüte die Farbe der Blüten an (Zierkirsche, Blutpflaume, Forsythie), `kahl` große Blüten am nackten Holz (Magnolie).
- Ansehen ohne Browser: `node tools/garten/stauden_bild.mjs out.png krokus:80 krokus:80 krokus:80 --beet --passend 0.84 --el 27`. Karten: `python3 tools/garten/stauden_karten.py <id> --kb 24`.

## Echte Pflanzen vor den Füßen, auf jedem Rechner (V64, 30.12.2026)

Falko, 30.12., 12:41: „Arbeite weiter zur allgemeinen Verbesserung des Tools.“ Ein Gang durch einen fertigen Garten in seinem Fenster (1280 × 631, Stufe „schnell“) zeigte, was dort bisher zu sehen war: Halme in Stücken am Himmel, Blüten ohne Stiel, braune Pfosten quer durchs Bild (ein Grashalm sechs Zentimeter vor der Kamera), und in jeder Wiese beige Flecken wie trockenes Eichenlaub.

- **Nahe Pflanzen gelten jetzt überall** (`gb_staude.js` `NAHAUF`), nicht mehr nur im allgemeinen Planer: auf „schnell“ bis 3,2 m das grobe Modell, höchstens 30.000 Dreiecke, ein Zeichenaufruf, dazu Halme auf den Karten mindestens einen Bildpunkt breit. `?nurkarten` zeigt den Stand davor.
- **Vor dem Auge ist Platz** (`uFrei`): Näher als 20 cm wird keine Staude gezeichnet, bis 50 cm löst sie sich auf; hinter der Figur, wo die Kamera durch Beete fährt, sind es 70 cm und 1,7 m.
- **Rispen bleiben luftig** (`gb_deckung.js`, GBDECKUNG): Der Bogen der Wiesenblumen bringt seine kleineren Bilder selbst mit. In jedem davon besteht je Blume derselbe Anteil der Punkte die Probe wie im großen, und zwar die dichtesten. Vorher hob der Shader die Deckung an, bis aus Rispe und Luft eine Fläche wurde. Prüfung: `unit/gb_deckung.test.mjs`.

## Noch offen

- Bilder vom Naturteich mit diesen Pflanzen gibt es noch nicht (`natur_flaechen:teich` steht dafür in der Testliste).
- Auf dem Laptop messen: Bilder je Sekunde vor einem vollen Beet, Stufe `mittel` und (seit V64 mit nahen Pflanzen) `schnell`.
- Wildblumen und Gräser der Wiese ringsum sind weiter Karten, jetzt in echter Größe und warmen Farben. Wer davor kniet, sieht, dass sie flach sind.
- Eigene Bausätze für Akelei und Knoblauch.

## Für den Lead

- Enthalten sind `luft` b1345be und `flaechen` 67937f2. Ein Probelauf mit 27aeaf7 ging ohne Konflikt durch.
- `natur-ernte` hängt eigene Früchte an die Pflanzen: beim Zusammenführen einmal `GBSTAUDE.fruechte(false)` rufen, sonst hängen Tomaten doppelt.
- Haken in fremden Dateien, alle mit `natur-stauden` markiert: `gb_3d.js`, `gplan_3d.js`, `gg_jahre.js`, `modules.txt`.
