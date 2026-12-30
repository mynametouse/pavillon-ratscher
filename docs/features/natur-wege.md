# Wege mit der Hand zeichnen (`feat/natur-wege`)

Hilfs-Agent `wege` des Straßen-Chats, Nacht 22./23.12.2026 (gemeinsamer Auftrag `docs/plans/auftraege/natur-gemeinsam.md`). Falko, 22.12., 22:54: „die Kieswege
sollen rund sein können … Rundungen sollen integriert werden, beziehungsweise sich ergeben, auch beim Ziehen der Wege“.

## Was neu ist

- **Zeichnen statt abstecken.** Karte wählen, Maus gedrückt halten, ziehen: die Linie beruhigt sich beim Zeichnen von selbst, beim Loslassen steht der Weg da –
  ein Schritt „Rückgängig“. Es geht im Plan und im Vogelblick; zu Fuß Klick für Klick.
- **Oder Punkt für Punkt:** jeder Klick ein Punkt, Doppelklick oder Eingabe beendet, Rücktaste nimmt den letzten zurück, Esc verwirft. Beides lässt sich mischen.
- **Danach ändern:** Punkte ziehen; der kleine Punkt dazwischen (oder die Linie selbst) gibt einen neuen Punkt; `Entf` nimmt den gewählten weg; Alt + Klick macht eine
  Ecke spitz oder wieder rund; die zwei Quadrate am Rand ändern die Breite; Pfeiltasten schieben den gewählten Punkt um 10 cm. Neben der Linie gegriffen, wandert der ganze Weg.
- **Rechts** stehen Breite, „ruhiger“, „geschwungener“, Belag, Rand, Einmündung und „Noch einen zeichnen“.
- **Beim Ziehen** zeigt das Band schon Kies, Splitt oder Mulch in richtiger Größe und Lage, Bohlen Brett für Brett, Trittsteine Stein für Stein. Beim Loslassen blendet es über den
  fertigen Weg aus.
- **Gabelungen:** beginnt oder endet ein Weg auf einem anderen, fasst er dessen Mitte und weitet sich dort wie ein Trichter (Alt: frei). Wo Wege sich treffen, steht kein
  Randstein und kein Grashalm des einen auf dem anderen. Zwei verschiedene Beläge gehen ineinander über: Der Weg, der am anderen endet, läuft über dessen Kante aus.
- **An der Tür:** Endet ein Weg nahe einer Haustür (heute oder geplant), fasst er sie, kommt die letzten Schritte gerade darauf zu und bekommt eine breite Antrittsplatte
  („Vor der Tür“ in den Eigenschaften).
- **Durch Beet und Wiese:** Was dort wächst, wächst nicht auf dem Weg. So führt ein gemähter Pfad wirklich durch die hohe Wiese; an seinem Rand bleiben ungemähte
  Büschel stehen, und wo man geht, ist die Narbe stellenweise dünn getreten – einzelne helle Stellen, kein Strich.
- **Ausgangspunkt ist heute:** Ein Weg kennt die Garage, das Holzhaus und was geplant wurde. Der große Pavillon zählt nur, wenn er dazugenommen ist: ohne ihn keine Tür, an der
  ein Weg festhält, und kein Hinweis „läuft durch den Pavillon“ – in Bauphase 0 heißt es dort „läuft durch die Garage“.
- **Pflaster** (Betonstein, Klinker, Rasengitter) samt Einfahrt kam am 30.12.2026 dazu: `natur-pflaster.md`.
- **Sieben Beläge:** Kies, Splitt, Rindenmulch, Naturstein (unregelmäßige Platten, der Kurve angepasst), Trittsteine (62 cm Schritt, jeder anders), Holzbohlen (in der Kurve
  als Keile geschnitten), gemähter Pfad durch die hohe Wiese. **Fünf Ränder:** verläuft in den Rasen, Feldsteine, gebogene Robinie, Stahl, Klinker.
- **Wie gewachsen:** Kies und Mulch laufen über einen Saum aus Erde und Moos in den Rasen aus, einzelne Steine liegen im Gras. Die Mitte ist hell und fest getreten, an den Seiten
  liegt das Korn lose und dunkler. Am Rand stehen Grasbüschel, Wegerich, Klee, Gänseblümchen und Löwenzahn, jeder zu seiner Zeit im Jahr. Trittplatten sind gebrochene Platten mit
  geraden Kanten, ungleich groß und leicht gekippt. In den Fugen wächst Thymian (blüht im Juni und Juli), Moos und Gras. Feldsteine liegen mit Lücken, große neben kleinen.
  Von Oktober an liegt Laub darauf, erst golden, zum Jahreswechsel braun, meist an den Rand geweht; bis Ende April ist es verrottet.
- **In der Bibliothek** steht unter „Flächen & Wege“ zuerst eine Karte je Belag; die geraden Stücke von früher stehen darunter unter „In festen Maßen“ und bleiben in alten Plänen.
- **Liste:** Kubikmeter Kies und Schotter, Meter Rand, Vlies, Stückzahl der Platten; der Preis je Meter steht auf der Karte.

## Entscheidungen

- Nach dem Zeichnen ist der Weg gewählt und das Werkzeug weggelegt (wie im Plan bisher bei einzelnen Dingen); Umschalt beim Loslassen oder „Noch einen zeichnen“ macht weiter.
- Die Punkte liegen gleichmäßig auf der Linie und dichter in engen Kurven – so lassen sie sich greifen. Eine Linie von 14 m hat etwa neun.
- Einfassungen enden gerade, weiche Wege rund. Bohlen, Trittsteine und der gemähte Pfad haben keinen Rand.

## Technik

| Datei | Was |
|---|---|
| `gg/gg_zeichnen.js` (`GGZEICHNEN`) | Werkzeug, Griffe, Abschnitt „Form“, Karten der Bibliothek; Schnittstelle steht oben in der Datei |
| `gg/gg_zeichnen_rein.js` (`GGZREIN`, rein) | der Strich der Hand beruhigt, wenige Punkte, Mitten, ruhiger / geschwungener, Fangen |
| `gbau/gb_weg.js` (`GBWEG`, rein) | Beläge, Ränder, Platten, Trittsteine, Bohlen, Liste, Wort des Beraters; `belag` und `rand` für jeden Umriss |
| `gbau/gb_weg_gruen.js` (`GBWEGGRUEN`, rein) | was am Weg wächst: acht Arten für den Pflanzenbau von `gb_gruen.js`, wo sie stehen (Rand, Fugen); das Laub (zwei Arten, weil das Jahr einer Art im Januar beginnt) |
| `gbau/gb_weg3d.js` (`GBWEG3D`) | Körnung mit Höhe im Alphakanal, der Rand je Bildpunkt, Töne des Ortes, wo Wege, Beete und Wiesen sich treffen |
| `extra/natur-wege` | Körnung aus CC0-Scans (Poly Haven, `QUELLE.md`), gerechnet mit `tools/garten/weg_bilder.py` |

- **Der Rand:** Jeder Punkt der Fläche kennt seinen Abstand zum Rand (Alpha, `GBWEG.RAND`) und wie sehr er begangen wird (Blau ÷ Rot). Alles Feine rechnet der Shader (`wegflur`)
  je Bildpunkt mit einem kleinen nahtlosen Rauschbild (128 px, vier Kanäle, `GBWEG.rauschbild`): Ausfransen, Erde, Moos, getretene Mitte. Ausgeschnitten, nichts Durchsichtiges.
- **Keine Kacheln:** Dasselbe Foto liegt in zwei Größen, um 90° gedreht, in Flecken abwechselnd.
- Das Korn liegt in Metern des Gartens, nicht des Weges: zwei Kieswege laufen ohne Naht ineinander.
- **Pflanzen** sind Teile der Art `gruen` (natur-flaechen) und werden mit den Beeten in einem Aufruf gezeichnet.
- **Wer weicht wem** (`GBWEG3D.treffen`): der Weg, der auf dem anderen endet, sonst der weichere Belag, sonst der spätere. Pflanzen einer Fläche, durch die ein Weg führt, gehen
  unter den Boden. Die Reihenfolge der Ecken dafür wird nur gerechnet, wo sich etwas trifft.
- Während des Zeichnens wird die 3D-Szene nicht neu gerechnet; das Band ist eine Linie über dem Bild.

- **Ein Griff wird gehalten:** Der Weg wird dann ohne Pflanzen und lose Steine gebaut (`GBWEG.leicht`), beim Loslassen vollständig. Gilt für jede freie Form.
- **Türen:** `GGZEICHNEN.tueren` – die von heute aus `GBIDEEN.quelle()` (in Zeichnungsmaßen, über `LAGE.nach` an den echten Platz), die geplanten aus `B.foot.door`; der Punkt liegt auf
  der Wandfläche. `o.tuer`: `ohne`, `anfang`, `ende`, `beide`.

## Kosten

Ein Weg von 15 m, 1,2 m breit (Dreiecke):

| Belag | Fläche | Steine, Kanten, Loses | Pflanzen | Zeichenaufrufe |
|---|---|---|---|---|
| Kies, verläuft | 870 | 3 500 | 10 600 | 2 + Pflanzen der Beete |
| Kies mit Feldsteinen | 940 | 8 700 | 10 600 | 3 + |
| Naturstein | 720 | 3 500 | 14 400 | 5 + |
| Trittsteine | 780 | 1 900 | 11 800 | 4 + |
| Holzbohlen | – | 1 800 | – | 1 |

Gleiche Materialien aller Wege und Beete fasst `gb_buendel.js` zusammen; die Pflanzen aller Beete, Wiesen und Wege sind ein Aufruf. Ein eigenes Programm (`wegflur`, sieben Texturzugriffe),
dazu das Holz (Foto mit Ton je Brett). Keine Lichter, nichts läuft je Bild. Ladung: je Belag zwei Bilder von 512 px, geholt, wenn er zum ersten Mal gebraucht wird (alle vier zusammen
1,3 MB). Die Millisekunden zum Bauen stehen im Protokoll von `natur_wege` („built in ms“).

## Noch offen

- Stufen, wo ein Weg steil wird (der Garten ist fast eben, nur am Bach nicht).
- Plätze (`platz-frei`, natur-flaechen) können `belag(…, { tritt: 1 })` nehmen, dann sind auch sie in der Mitte hell getreten.

## Gemeinsame Teile für alle freien Formen (mit `// natur-wege` markiert)

`gb_mehr_formen.js` in drei Blöcken · `gb_bau.js` `K.netz`, `foot.form`, `foot.bareForm`, `foot.rang` · `gb_3d.js`, `grass.js`, `bw_karte.js`: kein Rasen im Umriss statt im Kasten ·
`gb_modus.js`, `gg_griff.js`, `gg_masse.js`, `gb_masse.js`, `gb_regeln.js`, `gb_liste.js`: Plan, Treffer, Maße, Berater, Liste nach dem Umriss · `gb_form.js` `band({ weite })` ·
`gb_bilder.js`, `tools/garten/bilder.py`: ein Bild je Karte (`karten`).

## Geänderte Tests

- `gbau.test.mjs`: zählte einzelne Bauteile und suchte eine Fläche `plane`. Eine freie Form steckt in zwei, drei Teilen mit vielen Dreiecken. Für Sorten mit `frei` werden
  jetzt die Dreiecke gezählt (über 300), jeder Punkt muss im Umkreis und unter der Höhe bleiben, und keine Kante der Fläche darf länger als 0,9 m sein (sie muss dem Boden folgen).
- `garten_bilder.test.mjs`: kennt zusätzlich die Bilder der Karten.
- `gbau.test.mjs` (23.12.): kennt die Teilarten `gruen` und `linie` der Nachbarn, freie Linien folgen dem Boden wie Flächen, eine freie Wiese hat Rasen unter sich wie die feste.
- `natur_wege.py`: „no box measures“ verglich „Breite“ mit einer Überschrift, die das Stylesheet groß schreibt.
- `natur_wege.py` (Lauf 51207461156): „no slab lies on it“ verlangte, dass keine Platte den anderen Weg berührt. Die letzte Platte liegt aber mit Absicht halb auf der Kante. Geprüft
  wird jetzt die Mitte jeder Platte (höchstens 8 cm innerhalb) und dass der weichende Belag 45 cm weiter innen verschwunden ist.

- `natur_wege.test.mjs`: „nichts wächst, wo man geht“ und „keine Büschel auf dem gemähten Pfad“ zählen das Laub nicht mit – es wächst nicht, es liegt dort. Für alle Pflanzen gelten sie wie vorher.

## Tests

`test/unit/natur_wege.test.mjs`, `natur_form.test.mjs` (rein) · `test/natur_wege.py` (echte Maus, echter Platz: ziehen, punkte, klicks, vogel, gabel, tuer, wiese, form, bilder) ·
`test/natur_wege_bilder.py` rechnet die Kartenbilder auf GitHub (`natur_wege_bilder:bau-hecke-frei+…` für andere).

## Für den Lead

- `gb_weg_gruen.js` muss in `modules.txt` vor `gb_weg.js` stehen, `gb_linie_bild.js` und `gb_karten.js` vor `gb_weg3d.js`.
- `K.netz`-Teile mit `weg_feld1 … 3` (Steine der Beete) gehen weiter; neue Randsteine sind `weg_feld` mit Farbe je Stein, Holzkanten und Bohlen `weg_holz`.
- Das Wort vom Abstand: `f` einer Fläche trägt im Alpha nicht mehr die Deckung, sondern den Abstand zum Rand. Wer `belag` ruft, merkt davon nichts.
