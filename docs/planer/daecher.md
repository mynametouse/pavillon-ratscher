# Stimmt das Dach? (F17, Paket 2, Zweig `planer/daecher`)

Falko: „Flache Dächer werden manchmal als Walmdach geraten. Es soll von selbst stimmen, die Frage danach bleibt für den Rest.“

## Woran es lag

Geraten wird in Deutschland selten: Beim Öffnen kommt für fast jedes Haus das amtliche Dach (LoD2, `daten/frisch.js`). **Falsch ist oft das amtliche Dach selbst.** Es wird aus Höhen gerechnet, die ein Flugzeug von oben misst:

- Ein leicht welliges oder abgestuftes Flachdach bekommt einen niedrigen Walm oder Sattel (Haus am Horn in Weimar: amtlich 7° geneigt, in Wirklichkeit flach).
- Ein zurückgesetztes Obergeschoss oder eine Terrasse wird zur schrägen Fläche dazwischen (Haus Schminke in Löbau).
- Steht ein Baum darüber, wird die Baumkrone zum Dach: Garagen mit Spitzen von 60 bis 75°, Dächer, die am Knie beginnen, Schuppen von 15 m Höhe.

## Wie gemessen wird

Wahrheit ist, was Menschen gesehen haben: `roof:shape` in OpenStreetMap, dazu 245 Streitfälle, die auf Luftbildern angesehen wurden. 107 Viertel in 28 Städten aller 16 Länder, 23.400 amtliche Gebäude, 5.000 davon mit Wahrheit.
Alles Material dazu (Umrisse, Bilder) liegt nicht im Repo; hier stehen nur Zahlen.

| | vorher | nachher |
|---|---|---|
| Kleine Gebäude unter 60 m² (11.617), denen ein Baum das Dach gab und die es zurückbekommen | 52 | 306 |
| … davon solche, bei denen Menschen ein geneigtes Dach gesehen hatten | 0 | 0 |

## Kleine Gebäude: `PASSEND.huetten` (`daten/passend.js`)

- Ein Dach ab 57° (Pult ab 35°) oder eine Traufe unter 1,3 m gibt es auf weniger als 60 m² nicht. Das Gebäude wird flach: Garagen sind es zu 75 bis 88 von 100, Überdachungen zu 71 bis 94, Schuppen und Lauben zu 43 bis 77 (11.629 amtliche Gebäude unter 60 m², 31.12.2026).
- Die Höhe: seine Wände, wenn sie zwischen 1,9 und 3,7 m gemessen sind, sonst die seiner Reihe, sonst die übliche.
- Es bleiben: Türme und Kapellen, Ferienhäuser mit Dach bis zum Boden, Treppentürme und Aufzüge am größeren Haus, das über die Garage gezogene Hausdach, Wohnhäuser ab 40 m² (die prüft der nächste Abschnitt).
- Niedersachsen und Bayern kennen keine Garagen, nur „Gebäude für Wirtschaft oder Gewerbe“: unter 40 m² gelten sie als Nebengebäude.
