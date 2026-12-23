# V24: Versorgung auf dem Stand der zweiten Welle (`natur-v24`)

Zweig `feat/natur-v24`: Strom, Wasser und Wärme (`docs/features/natur-versorgung.md`, `natur-strom.md`, `natur-wasser.md`, `natur-waerme.md`) auf V23c (`docs/features/natur-zusammen.md`, 418e489), dazu
`natur-hand` 6c73072. Hier steht nur, was an den Nahtstellen entschieden wurde.

- **Regal „Technik“** mit Strom, Wasser und Wärme ist das achte. Damit die acht Wörter Luft haben, nutzt die Reihe die ganze Breite der Bibliothek, die Schrift ist einen halben Punkt kleiner.
- **Eigenschaften eines Hauses ohne Scrollen:** „Wärme“ ist eine Zeile mehr. Dafür steht das Bautagebuch eines geplanten Dings jetzt in „Wann · Tagebuch“ (`gg/gg_projekte.js` holt sich die Zeile aus
  `GGTAGEBUCH.teil`); Gebäude von heute behalten ihre eigene Zeile „Bautagebuch“.
- **Der Garten von heute:** `garten_versorgung` und `natur_wasser` starten wie alle anderen Tests mit `bauphase=0`. Vorher standen sie im fertigen Zukunftsbild mit dem großen Pavillon.
- **„Was ist neu?“** hat eine dritte Liste mit sechs Karten zur Versorgung (`gg/gg_neu.js`). „Ein dunkler Januartag“ öffnet das Werkzeug gleich mit dem Tagesverlauf (`GGVS.auf('tag')`).
