# V25 – Zusammenführung (feat/natur-v25)

Grundlage: V24 (live seit 23.12.2026, 07:15). Hier steht nur, was beim Zusammenführen entschieden wurde; die Themen haben ihre eigenen Beschreibungen (`natur-<thema>.md`).

## Drin

| Thema | Stand | Worum es geht |
|---|---|---|
| haerte | 176f30b0 | alles einmal benutzt: Kopien mit Kabeln und Rohren, genaue Orte, Rückgängig ohne Leerschritte, Nachbau in node |
| menue | c1acf1e5 | eine Ordnung für alle Fenster, „Nur der Garten“ (G), Startseite, Knöpfe am gewählten Ding, leiser Platz-Finder |
| sinn | 10ab82e0 | was schwebte oder ineinander steckte; Sträucher von heute weichen; Leitungen im Boden |
| blick | cdbc40ba | Rasen, Wiesen, Erde, Felder, Kies, Abendton, Schnee auf allem, Eiche am Baumhaus, Nachbarhof |
| roboter | 54390a93 | Mähroboter mit Streifen und Station, Beetroboter, Ventilkasten, Fühlermast, Mikrosprüher, Erntenetz, Gewächshaus lüftet sich selbst |
| stimmig | f09c916e | ein Gedanke je Garten, Rücken für jeden Platz, eine Pflanzung, ein Ton für alle Häuser |
| maschinen | 4f720830 | zwanzig Holzmaschinen im Regal „Technik“ |
| werkstatt | 2cd13e35 | jede Maschine und Bank von heute lässt sich stellen, kürzen, wegstellen; Unterstand umbauen, neue Halle |
| fertigung | 54ff4894 | die Fräse bei der Arbeit, die ganze Kette gerechnet, Magazin, Greifarm, Tauchbad, Laser |
| pflege | 80c59011 | wie viel Arbeit der Garten macht, Wege zu weniger, Urlaubsprobe, Automatik |
| praxis | 97cfaf4b | ehrliche Preise und Stunden, Einkaufsliste, „Dieses Wochenende“ |
| erleben | 8e1bd97c | Rundgang, Hineingehen, Licht blendet über, der Planer öffnet im schönsten Licht |
| drinnen | 1871bafd | jeder Raum mit eigenem Licht, Sonnenstrahl mit Staub, Spuren vom Wohnen |
| innen | e322bb2b | Ofenrohr durchs Dach, Licht aus Fenstern und Türen, Einrichten von oben, Ausbau als Schritte |
| waerme, strom | 51b07331, 0980ef90 | Schornstein sitzt im Dach, Feuerlicht bleibt im Haus, Lampen beleuchten Gras und Wände, Perlen beim Messen |
| gaeste | 97bed5c9 | neun Feste, Anreise, Programm, Mitmachen |

## Nahtstellen

- **Pflanzung der Beete** (`gb_ideen_natur.js`, `pflanzungFuer`): die Regel von `stimmig` (eine Pflanzung je Garten, eine zweite am Hauptplatz, Farn im Schatten), gerechnet mit der Sonne von heute aus
  `sinn` (`s6h`, ohne den Pavillon, den es nicht gibt). Farn in voller Sonne nur unter einer geplanten Krone.
- **Gehölze der Stile:** die Auswahl von `stimmig` (Felsenbirne, Feldahorn, Hainbuche); sie enthält keine Eibe, damit ist auch der Fund von `sinn` erledigt.
- **Planer öffnen** (`gb_modus.js`): `menue` wählt die Ansicht beim Öffnen, `haerte` sagt danach einmal, wenn ein Entwurf Dinge aus einer neueren Fassung enthält.
- **Kopf eines fertigen Gartens** (`gg_fertig.js`): der Satz mit der Idee (`stimmig`), „Rundgang“ zuerst (`erleben`), dann „Hineingehen“, der zweite Platz mit seinem Namen, „Ans Feuer setzen“ und der gemeinsame Farbton. Nichts fällt weg.
- **Schornstein am Rundhaus:** 40 cm über dem höchsten Punkt der Kuppel (`waerme`, 1. BImSchV § 19); `sinn` hatte denselben Fehler gefunden und etwas niedriger gebaut.
- **Mähroboter:** fährt nach `pflege/rob_leben.js`; aus `vs/vs_strom_leben.js` und `vs_strom_leben_rein.js` ist er heraus. `natur_strom` prüft ihn dort, die Anlage steht in `natur_strom_anlage`.
- **Kleinteile in den Kosten** (`gb_liste.js`): je Bauart gezählt (`praxis`), auf fertig gekaufte Maschinen kommt nichts obendrauf (`maschinen`).
- **Aufbau von Geräten** (`vs_werk.js`): drei Themen bringen ihre Schritte in derselben Form mit, als `vs`, `werk` oder `auf`.
- **Licht in den Räumen:** Steht man in einem Raum, rechnet `drinnen/raumlicht.js` sein Licht; die gemalten Lichter von `gb_haus_schein.js` und die Tageslampe von `gg_innen_raum.js` treten so lange zurück. Außen bleiben die Laternen.
