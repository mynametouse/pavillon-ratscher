# natur-pflaster: Pflaster für Einfahrt, Weg und Hof, dazu Auto, Sonnenuhr und acht weitere Dinge

30.12.2026, `feat/natur-v65-dinge`. Wer eine Einfahrt planen wollte, fand Kies und Platten. Jetzt gibt es Betonpflaster, Klinker und Rasengittersteine, in jeder Form, eben und am Hang, in beiden Gärten.

## Was neu ist

| | Weg (`weg-frei`) | Platz (`platz-frei`) |
|---|---|---|
| Betonpflaster 20 × 10 × 8 cm: grau, anthrazit, sandstein gemischt | „Pflasterweg“, „Einfahrt aus Betonpflaster“ | „Gepflasterter Platz“ |
| Pflasterklinker 20 × 10 × 5,2 cm: rot, braun | „Klinkerweg“, „Einfahrt aus Klinker“ | „Klinkerplatz“ |
| Rasengittersteine 60 × 40 × 8 cm, Gras in den Öffnungen | „Einfahrt aus Rasengittersteinen“ | „Stellplatz aus Rasengittersteinen“ |

- **Muster:** in Reihen (halber Stein Versatz), Fischgrät, Klinker auch hochkant. Die Reihen liegen quer zur längsten geraden Strecke, an den Enden also gerade vor Tor und Garage.
- **Rand:** Randsteine in Beton, eine Reihe Steine ebenerdig in Beton („eben“) oder Stahlband. Was im Rasen ausläuft, gibt es bei Pflaster nicht: Es hielte nicht.
- **„Trägt“:** Menschen (20 cm Schotter) oder ein Auto (35 cm). Mehr muss niemand über den Unterbau wissen, der Rest steht in der Liste.
- **Liste:** Aushub, Abfuhr, Vlies, Schotter, Splitt, Steine, Fugensand oder Erde und Saat, Randsteine, Beton. Gewicht, Preis, Stunden und Einkauf zählen es mit, dazu Pflege, Klang der Schritte, Nässe und Maßblatt.
- **Berater:** was darunter gehört, wie schwer es ist, wie viel Regen abläuft.
- **Steile Einfahrt** (allgemeiner Planer): Statt Stufen steht dort, wie viele Zentimeter sie je Meter steigt, sobald es mehr als 15 sind. So viel erlaubt die [bayerische Garagenverordnung, § 3](https://www.gesetze-bayern.de/Content/Document/BayGaV-3) Rampen von Mittel- und Großgaragen höchstens.

## Wie es gebaut ist

`gbau/gb_pflaster.js` (rechnet, ohne three.js, im Test) → `gbau/gb_pflaster3d.js` (das Zeichenprogramm).

- **Ein Netz für die Fläche, kein Netz je Stein.** Der Bildpunkt trägt Meter im Muster (`uv`). Das Programm `wegflur-pflaster` rechnet daraus für jeden Punkt seinen Stein: Fuge, Fase, Farbton, Körnung, Moos, Reifenspur. Weil jeder Stein seinen Ton aus seiner Nummer bekommt, wiederholt sich nichts. Fugen mitteln sich über die Größe des Bildpunkts, darum flimmert auch aus 90 m nichts.
- Alle drei Beläge teilen sich **ein** Programm (5 Bilder, kein vorzeitiges `return`). Muster, Farben und Öffnungen sind Werte.
- Randsteine sind eigene Körper mit Fugen und Fase, die Halme in den Gittern stehen einzeln (höchstens 420, weiter weg reicht das Bild).
- **Kosten:** 15 m Einfahrt, 3 m breit: rund 6.500 Dreiecke in 3 Netzen, aus Rasengitter mit Halmen 10.500 in 4. Ein Kiesweg dieser Länge hat etwa 15.000.
- **Anschlüsse in `gb_weg.js`:** `MEHR[belag]` baut, `MEHR_WAHL` bringt Fragen, `MEHR_REIN` räumt auf, `MEHR_RAT` berät. Einzelne Antworten einer Frage können `wenn(o)` haben: Beim Klinker stehen nur Rot und Braun da.

## Woher die Zahlen kommen

- **Tragschicht:** Für die Garageneinfahrt 25 cm nach dem Verdichten, darunter Frostschutz ([toom](https://toom.de/selbermachen/garten-freizeit/gartenbau/einfahrt-pflastern/)); mindestens 25 cm, Bett 3 bis 5 cm, Fugen 3 bis 5 mm ([Wienerberger/Penter](https://www.wienerberger.de/content/dam/wienerberger/germany/marketing/documents-magazines/brochures/paver/Penter_Broschuere_Vielfalt-pur_2026-08.pdf)). Wir rechnen mit 35 cm unter dem Auto, 20 cm unter Füßen, 4 cm Splitt.
- **Rasengitter:** 60 × 40 × 8 cm, 27,35 kg, 4,17 Stück je m² ([Hornbach](https://media.hornbach.de/hb/datasheet/as.145520016.pdf)), trägt Autos bis 2 t ([Bachl](https://www.bachl.de/wMedia/docs/downloads/betonwerk/GaLa/DB_Rasengittersteine.pdf)).
- **Klinker:** etwa 48 Stück je m² ([Baustoffshop](https://www.baustoffshop.de/penter-pflasterklinker-wismar-200x100x52-mm-mit-fase.html)).
- **Regen:** Abflussbeiwerte nach DIN 1986-100: Betonstein in Sand 0,7, Rasengitter 0,2 ([Frankenthal](https://www.frankenthal.de/ewf/de/abwasser/grundstuecksentwaesserung/informationen-fuer-den-bauherrn/abflussbeiwerte-nach-din1986-100-2016-12.pdf?cid=3n5)).
- **Preise und Stunden sind geschätzt** (Ende 2026).

## Die Dinge dazu

Auto in drei Farben, Matschküche, Sonnenuhr, Vogelscheuche, Slackline, Gartenschach, Reck, Ampelschirm, Fahnenmast, Kreidetafel. Wie man eins baut, steht in `docs/planer/alltag.md`. Besonders sind drei:

- **Auto** (`gg_alltag_auto.js`): Kompaktwagen ohne Marke, 4,40 m, 3.284 Dreiecke. Die Karosserie entsteht aus zwei Zeichnungen, der Linie von der Seite und der Breite an jeder Stelle. Es kostet nichts, denn niemand kauft es für den Garten. Es stellt sich von selbst längs zum Weg, zum Platz oder unter das Dach (`laengs`), und es neigt sich mit dem Hang (`hang`, `gg_dinge_tun.js`). Mit dem Hang gehen auch Slackline, Reck und Schachfeld.
- **Sonnenuhr:** Die Stundenlinien gelten für die Breite des Grundstücks. Das Zifferblatt dreht sich nach Norden, wie auch immer der Sockel steht. Der Schatten ist gerechnet, nicht geworfen: Ein Blech von 5 mm ist feiner als die Schatten im Bild. Steht sie hinter dem Haus oder unter einem Baum, zeigt sie nichts.
- **Reck, Slackline:** 2 m Platz ringsum, der Berater sagt es.

## Suche

Ein Wort aus zweien, das auf keiner Karte steht, wird zerlegt: „Hühnerhaus“, „Laubsauger“, „Bodenleuchte“. Die Regeln stehen über `beide()` in `gg_ordnung.js`. Es zählt nur, was selbst so heißt; was beide Hälften trifft, kommt zuerst; ist die zweite Hälfte nichtssagend (Haus, Station), gilt die erste. „Federball“ findet darum den Rasen und nicht den Schneeball.

## Prüfen

`natur_pflaster.test.mjs` (Muster, Lagen, Mengen, Rand, Wahl), `alltag_dinge.test.mjs` (Maße, Dreiecke, Auto von allen Seiten), `natur_ordnung.test.mjs` (Suche), im Browser `natur_pflaster` (auch `:planer`).

**Offen:** `wegflur-pflaster` vor dem Livegang einmal unter Windows übersetzen lassen (`docs/planer/grafik.md`).
