# Aufbau der Werkstatt und Zeitplan (V34)

Falko, 24.12.2026, 16:22: „… Aufbau der Werkstatt, der optimiert werden könnte … die Art und Weise, wie man alleine oder zu zweit die Stirnholzbretter baut … so dass wir Stück für Stück eigentlich einen
digitalen Zwilling, aber auch einen zukünftigen digitalen Zwilling mit Optimierungspotenzial und auch gerne Zeit- und Kostenschätzung … aufbauen können, die natürlich integriert ist in den Garten.“

Zu finden unter „Werkzeuge“ → „Fertigung“ → Falte „Aufbau und Zeitplan“. Grundlage sind die Minuten der gewählten Stufe (`fert/fert_ablauf.js`), eigene Zahlen zählen mit.

## Was man sieht

- **Ein Block auf der Uhr**, allein oder zu zweit, ein bis drei Blöcke, am Wochenende oder jeden Tag: wann geschliffen, wann das Öl trocken, wann verpackt ist. Darunter ein Balken je Tag und Person,
  gepunktet, was von allein weitergeht (Leim, Kiste, Öl).
- **Höchstens drei Schalter**, jeder mit dem, was er bringt: am Abend vorher leimen, ein zweiter Exzenterschleifer (zu zweit), eine Rollenbahn hinter dem Trommelschleifer (allein, wenn alle Bretter
  hintereinander laufen), ein Rollwagen. (Der Platz zum Prüfen und Packen steht seit V35 in der Treppe „Stück für Stück besser“.)
- **Wege in der Werkstatt:** Meter je Block, wo man anstößt, „Wege zeigen“ (Linien und Nummern auf dem Boden) und „So aufbauen“ (stellt um, ein Schritt „Rückgängig“, dazu „Wieder wie vorher“).

## Wie gerechnet wird

- `fert/fert_plan.js` (`FPLAN`, rein): Bis zur Säge ist es ein Block, danach laufen Lose von Brettern durch die Schritte. Jeder Schritt hält sein Gerät, am Generator läuft immer nur eine große Maschine
  (Falko, 16:29: „nicht gleichzeitig, aber einzeln“), daneben geht Handarbeit. Laser und Fräse binden nur die Hände, die einlegen. Verschiedene Gewohnheiten (Losgröße, wer an den Maschinen bleibt)
  werden durchgespielt, die beste bleibt. Rund 20 Millisekunden je Plan, gleiche Fragen werden gemerkt.
- `fert/fert_lauf.js` (`FLAUF`, rein): Maschinen und Bänke, wo sie wirklich stehen (`WPLATZ.liste()`, heute und im Entwurf). Welche Bank wofür ist, weiß niemand: Genommen wird die Verteilung mit den
  kürzesten Wegen, Schleifstaub und Öl getrennt. Die Wege führen um alles herum, was steht. „So aufbauen“ schiebt Bänke und Maschinen hin und her, erst grob, dann fein (Simulated Annealing mit festen
  Zufallszahlen, also immer dasselbe Ergebnis), in Portionen von zwölf Millisekunden.
- **Fest bleiben** Blockbandsäge und Fräse (Falko, 24.12. 9:29), Holzlager, Schubkarre und der Tisch draußen. Der **Generator** kommt fünf Meter weg von Dach und Arbeitsplätzen: Abgase sind giftig.

## Ergebnisse für heute (mittleres Brett, 20 je Block, Stand V37)

| | allein | zu zweit |
|---|---|---|
| wie heute, mit Saftrille und Schweizer Kante | drei Wochenenden, am Freitagabend geleimt zwei | zwei Wochenenden, am Freitagabend geleimt eines |
| wie heute, ohne beide | zwei Wochenenden | zwei Wochenenden, am Freitagabend geleimt eines |
| alle Vorschläge „Schneller“, am Freitagabend geleimt | zwei Wochenenden | Sonntagmittag |

Wege je Block: heute rund 145 m (knapp drei Minuten), umgestellt rund 90 m. Vier Stellen, an denen man anstößt, werden keine. Der Gewinn liegt im Platz, nicht in den Minuten: Das steht so auch im Blatt.

## Angenommen (im Blatt gekennzeichnet)

Beginn um neun, mittags eine halbe Stunde Pause, bis zu eine Stunde länger für Öl und Leim. Ein ganzer Block hat Platz zum Trocknen, außer jemand trägt beim Schritt eine andere Zahl ein. Allein wird in zwei
Hälften geleimt, weil der Leim zehn Minuten offen bleibt. 54 m in der Minute mit etwas in den Händen, zwölf Kilo auf einmal, zweieinhalb Meter zwischen Schleifen und Ölen, fünf Meter für den Generator.
Mit Rollen hinter der Walze bleiben allein 70 Prozent der Arbeit. Preise der Vorschläge sind Spannen aus Baumärkten, nicht einzeln nachgesehen.

## Prüfungen

`viz3/test/unit/fert_plan.test.mjs` (niemand tut zwei Dinge zugleich, eine große Maschine am Generator, Leim, Wasser und Öl haben ihre Zeit, niemand läuft durch eine Maschine, die Säge bleibt stehen),
`natur_fertigung:aufbau` im Browser (Balken im Rahmen, Schalter, Wege auf dem Boden, Umstellen und zurück).
