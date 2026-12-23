# natur-fluss: Direct3D messen

Eine Änderung an dieser Datei lässt `.github/workflows/fluss-direct3d.yml` auf dem Zweig `feat/natur-fluss` allein laufen (ein Windows-Rechner, etwa 5 bis 10 Minuten): echtes Chrome,
Direct3D 11 mit der Software-Grafik von Windows, die Seite, wie sie live ist, und die dieses Zweigs. Was gemessen wird, steht in `viz3/test/natur_direct3d.py`; die Ergebnisse in `natur-fluss.md`.

```
lauf=3
nur=live,jetzt
teile=5
speicher=
```

- Lauf 1 (51263324512): live gegen diesen Zweig, jedes Programm einzeln gestoppt.
- Lauf 2 (51267303308): ein Programm mit je einem abgeschalteten Teil; ist der Text der Programme bei jedem Start derselbe (165 von 169 ja, die übrigen vier unterscheiden sich im Namen des Materials); ein Bild.
  **Die Zeiten je Programm aus Lauf 1 und 2 gelten nicht:** Die Seite zeichnete währenddessen weiter, jede Messung wartete auf ein Software-Bild (etwa 250 ms).
- Lauf 3: dasselbe mit stillstehender Seite; dazu alle Programme zu viert nebeneinander.
