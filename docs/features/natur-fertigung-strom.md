# Strom der Werkstatt (natur-werkstrom, V34)

Falko, 24.12.2026, 16:29: Die Maschinen laufen am Benzingenerator, „nicht gleichzeitig, aber einzeln“. „… wäre nochmal interessant, mit welcher Powerstation die Maschinen jeweils einzeln laufen könnten. Also wie groß muss so eine Powerstation sein und wie viel Solarkraft brauchen wir dafür, um ohne Benzin … zumindest einige sinnvolle Zeit diese Maschinen bedienen zu können und auch die Fräse zukünftig.“

## Wo

„Werkzeuge“ → „Fertigung“ → Falte „Strom“. Fünf Quellen zum Umschalten: Generator (heute), Powerstation 1, 2 oder 4 kWh, feste Anlage mit 10 kWh. Dazu die Zahl der Module. „In den Garten stellen“ setzt Station oder Schrank in die Werkstatt und die Module in ihre Nähe, in einem Schritt von „Rückgängig“; danach rechnet das Blatt mit dem echten Platz und dem Schatten der Bäume.

## Dateien

- `viz3/src/fert/fert_strom.js` (`FSTROM`, pur): Benzin, Leistung je Maschine, Anlaufen, Laufzeit, Sonne, Geld, Vorschlag. Test: `viz3/test/unit/fert_strom.test.mjs`.
- `viz3/src/gg/gg_fertigung_strom.js` (`GGFSTROM`): die Falte, ein Haken in `gg_fertigung_kette.js`; Gewähltes liegt unter `pav-werkstrom-v1`. Browser-Teil: `natur_fertigung:strom`.
- `viz3/src/vs/vs_produkte_strom.js`: Wechselrichter 48/5000 dazu, Preise der 2- und 4-kWh-Station vom 23./24.12.2026. `vs_strom.js`: Größe `48x2g` der Stromzentrale (9,6 kWh, 4 kW).
- `viz3/src/gg/gg_versorgung_ort.js`: `F.reihe({ …, bei })` sucht den Platz der Module nahe einem Punkt statt nahe dem Haus. Ohne das lagen sie auf dem Carport, 43 m von der Werkstatt.

## Was gerechnet wird

- **Benzin je Brett** = Laufzeit × 1,2 l/h + Energie × 0,5 l/kWh. Beides ist eine Gerade durch zwei Angaben im Datenblatt eines ähnlichen Generators (390 cm³, 25 l: 10 h bei halber, 6,5 h bei voller Last von 5 kW, <https://media.contorion.de/content/pdf/kaercher/de/1.042-208.0_PI_de_DE.pdf>). Laufzeit: die Maschinenminuten aus `FABLAUF.rechne`, ein Drittel mehr für die Pausen (Annahme). Der Liter E10 kostet 1,82 € (ADAC, 23.12.2026, <https://www.adac.de/news/aktueller-spritpreis/>). Wer nachgetankt und mitgeschrieben hat, trägt die Liter je Block unter „Eure Zeiten, euer Verbrauch“ ein (V38, `durst`).
- **Leistung.** Blockbandsäge 2.200 W (S1, 230 V, CEE 16 A), Trommelschleifer 1.500 W (S1) und 2.100 W (S6), Kantenfräse 550 W, Exzenterschleifer 350 W: Typenschild oder Händlerseite. Tischkreissäge 1.800 W, Werkstattsauger 1.200 W, Absaugung 550 W, Laser 150 W und die mittlere Last (50 bis 90 %) sind angenommen. Die Portalfräse zählt mit Sauger, Kompressor und Steuerung: 3.400 W, im Mittel 1.900 W.
- **Anlaufen.** Motor mit Kondensator: das Fünffache, mit Sanftanlauf 45 % davon; Sauger das Zweieinhalbfache (<https://generatorchecker.com/guides/power-station-for-power-tools/>). Der Sauger läuft mit. Ein Sanftanlauf bis 3.500 W, auch für Kondensatormotoren, kostet 243 € (<https://www.shop-traub.de/gefistart-einschaltstrombegrenzer.html>); einer reicht, weil nie zwei Maschinen zugleich laufen. Alles gelesen am 24.12.2026.
- **Akku.** Aus einer Powerstation kommen 95 % heraus, aus der Steckdose hinein und wieder heraus bleiben 83 % (gemessen an der 4-kWh-Station, <https://www.computerbase.de/artikel/smart-home/ecoflow-delta-pro-3-test.89661/>). Die feste Anlage gibt dauernd 4.000 W, kurz 9.000 W (<https://www.victronenergy.com/media/pg/MultiPlus-II_230V/en/technical-specifications-230v.html>). Mit dem kleineren Wechselrichter (2.400 W) liefen weder Säge unter voller Last noch Fräse.
- **Sonne.** `VSWETTER.ertrag`, 35 Grad nach Süden, ein Zehntel Schatten; nach dem Stellen `VSORTE.ertrag` am echten Platz. „Bretter an einem Wochenende“: fünf Tage laden, Samstag und Sonntag arbeiten.
- **Vorschlag.** Die kleinste Quelle, die alles antreibt und von April bis September an jedem Wochenende (fast) einen ganzen Block schafft.

## Ergebnis (mittleres Brett, 40 × 25 × 3 cm, mit Saftrille und Schweizer Kante, Stand V37)

| | Heute | Stufe „Schneller“ | Mit Portalfräse |
|---|---|---|---|
| Strom je Brett | 0,89 kWh | 0,29 kWh | 0,91 kWh |
| Benzin je Brett | 1,5 l, 2,80 € | 0,6 l, 1,07 € | 1,3 l, 2,36 € |
| Ohne Benzin genügt | feste Anlage 10 kWh, 4 Module, rund 3.800 € | Powerstation 2 kWh, 2 Module, rund 1.650 € | feste Anlage 10 kWh, 6 Module, rund 4.250 € |

| Maschine | kleinste Quelle | läuft mit 2 kWh | mit 4 kWh |
|---|---|---|---|
| Kantenfräse | 1 kWh | 4,9 h | 9,6 h |
| Exzenterschleifer mit Sauger | 1 kWh, wenn der Sauger sanft anläuft | 1,7 h | 3,4 h |
| Trommelschleifer | 2 kWh mit Sanftanlauf | 1,1 h | 2,3 h |
| Blockbandsäge | 2 kWh mit Sanftanlauf | 1,3 h | 2,5 h |
| Tischkreissäge | 2 kWh mit Sanftanlauf | 1,4 h | 2,7 h |
| Portalfräse | 4 kWh | zu schwach | 2,0 h |

- Am meisten Benzin kostet, dass der Generator läuft, auch wenn gerade nichts schneidet. Darum spart schon die 1-kWh-Station für die Handgeräte knapp die Hälfte (763 €, bezahlt nach rund 570 Brettern).
- Füllt der Generator im Winter nur den Akku und geht wieder aus, braucht das 1,3 (2 kWh) oder 1,0 Liter (4 kWh) je Brett statt 1,5.
- Bezahlt machen sich die großen Lösungen spät (rund 600 bis 1.600 Bretter). Sie sind leise und ohne Abgase, und der Strom ist auch für den Garten da.

## Offen

- Ob Säge und Trommelschleifer an einer Powerstation mit Sanftanlauf wirklich anlaufen, zeigt nur ein Versuch: schwere Laufräder brauchen länger als die 0,4 Sekunden, für die sie ihre Spitze gibt.
- Leistung der Tischkreissäge und des Saugers sind angenommen.
