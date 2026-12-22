# Werkplan – wie jeder geplante Bau wirklich gebaut wird, Teil für Teil und Handgriff für Handgriff (Branch `feat/eb-werkplan`)

Falko, 22.12.2026: Der Planer soll ihm als Laien helfen, „realistisch zu planen“, und zeigen, wie Figuren und Helfer samt Material und
Vorbereitung „das ganze Stück für Stück gut dokumentiert umsetzen“. „Aufbau zeigen“ (`garten-aufbau.md`) kennt acht Phasen; der Werkplan
macht daraus 4 bis 53 Schritte mit einzelnen Brettern, Löchern, Stützen, Griffen, Werkzeug, Material und Texten.
Auftrag und Vertrag `WERKPLAN`: `docs/plans/auftraege/echt-bauen.md`.

## Module (rein, ohne Browser)

| Datei | Inhalt |
|---|---|
| `gbau/gb_werk.js` (GBWERK) | die Rechnung: Bauteile zerlegen, Hilfsteile, Schritte, Griffe; Häuser, offene Bauten, Anbauten; die Prüfgesetze |
| `gbau/gb_werk_klein.js` (GBWKLEIN) | eigene Pläne der 15 kleinen Bauten (Hochbeet bis Holzterrasse) mit ihren Texten |
| `gbau/gb_werk_texte.js` (GBWTEXT) | die Texte je Schritt, mit den Zahlen dieses Baus |
| `gbau/gb_bau.js` | Marken `K.teil(name, gruppe)`: jedes Teil trägt `bt` (Bauteil) und `bg` (welches davon) |

`GBWERK.planVon(B)` nimmt zuerst `B.werk()`, sonst rechnet es; Flächen, Zäune, Tore und einzelne Dinge haben keinen Plan (`null`).
`GBWERK.plan(typ, o)` baut und plant in einem. `GBWERK.pruefe(B, W, { streng, wand })` nennt Verstöße als Sätze (`[]` = in Ordnung);
`streng: false` für Pläne anderer Module.

Bretter und Dielen werden aus den Flächen des Modells geschnitten (Fenster, Türen und Giebel ausgespart). Bis 350 gesetzte Teile liegt jedes
Brett einzeln, darüber werden die Pakete breiter; die größten Häuser kommen auf knapp 380. Löcher zählen nicht mit.

## Zusätze zum Vertrag (freiwillig: Wer sie nicht kennt, zeigt den Plan trotzdem richtig)

| Feld | Bedeutung |
|---|---|
| Teil `tief` | Tiefe eines Lochs in m (`loch-…`), für `gg/gg_loch.js`; das Betonfundament mit derselben Nummer heißt `fund-…` |
| Teil `tuer` | Schlüssel des Flügels in `B.doors`; die Geometrie ist der geschlossene Flügel |
| Stück `von_` | Nummer des Teils in `B.parts`, aus dem es geschnitten ist |
| Schritt `ph` | Nummer der Phase (0 Vorbereiten, 1–8 wie `gb_aufbau.js`, 9 Fertigstellen) |
| Schritt `liegt` | `{ teile, um: [x, y, z], achse, grad }`: Der Rahmen wird am Boden zusammengebaut, um diese Achse gekippt |
| Schritt `richtet` | dieselbe Lage im Schritt danach: Der Rahmen wird auf 0° aufgerichtet. `GBWERK.lage(s)` → `{ um, achse, winkel, teile }` |
| Griff `liegend` | `{ an, n, an2, n2 }` in der liegenden Lage; `an`, `n`, `an2`, `n2` gelten wie überall in der Endlage |
| Griff `an2`, `n2` | wo die zweite Person (`mit`) anfasst und steht |
| Griff `schnell` | Wiederholung, im Film kürzer |
| Griff `ort` | `'saege'` oder `'misch'`: findet am Bock oder am Mischkübel statt |
| Schritt `dinge` | lose Möbel, die einziehen (`B.innen.liste`) |
| Plan `platz` | `{ saege, misch, aushub }`: Vorschlag für Böcke, Mischplatz, Erdhaufen |

Bei `holen` und `tragen` ist `an` das Ziel, der Lagerplatz kommt aus `teil.lager`. `nimmt` nennt nur Hilfsteile, die vor dem Schritt schon
standen; Stützen halten, bis alles Neue sitzt.

## Die Gesetze

Jedes bleibende Teil genau einmal gesetzt; jedes Hilfsteil gesetzt und wieder genommen; jedes gesetzte Teil berührt den Boden, die Hauswand
oder etwas, das schon steht (genauer Abstand der Körper, höchstens 3,1 cm); nach jedem Schritt hängt alles Stehende bis zum Boden zusammen;
über 25 kg oder 3 m zu zweit; niemand macht zweierlei zugleich; jedes Teil hat jemanden, der es setzt; die Summe ist der fertige Bau
(Volumen und Umriss je Bauteil); kein Text doppelt, keine Rechenreste im Text. `viz3/test/unit/garten_werk.test.mjs` prüft das über alle Typen
in mehreren Formen und über die eigenen Pläne der Anbauten am Giebel.

Die Gesetze prüfen **Berührung und Reihenfolge, keine Statik**. Kein Text verspricht, dass etwas hält.

## Was dabei am Modell auffiel

Behoben in `gb_bau.js` (markiert `echt-bauen werkplan`): Gehwegplatten schwebten 7 cm (Kiesbett ergänzt); Regal und Garderobe der Laube
berührten keinen Pfosten; Fenstergriffe an Türen; auf der Holzterrasse lag nur jeder zweite Balken auf einem Fundament (Unterzüge, bei flachen
Decks ein Fundament unter jedem Balken; die Holzliste hat dafür eine Zeile mehr).

Offen, im Text gesagt, aber nicht gezeichnet: Zangen bei Satteldächern ohne Firstpfette, Windrispen, Hülsen unter Pfosten kleiner Bauten,
Frostschürze der Bodenplatte, Fundament des Grills, Dämmung und Folie der Sauna. Beim Blockbohlenhaus trägt im Modell ein Gerüst, die Bohlen
kommen nach dem Dach.
