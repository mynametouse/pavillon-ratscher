# Flüssig (natur-fluss, 23.12.2026)

Falko, 23.12.2026, 05:44: „Natürlich muss es immer noch flüssig laufen.“ Hier steht, was ein Bild kostet, wie man es misst und was dagegen getan wurde.

## Am Laptop messen

`tools/pruef/fluss_laptop.js`: die Seite öffnen, warten, bis der Garten da ist, die ganze Datei in die Konsole einfügen (F12) und 90 Sekunden nichts anfassen. Danach
`copy(JSON.stringify(FLUSS.ergebnis))`. Sechs Stellen: vom Tor zu Fuß, zwischen den Häusern, im Bungalow, über die Wiese, abends, im Planer. Zu jeder: Bildabstand (Mittel, 95 %,
längstes), Rechenzeit der Seite je Bild, davon Zeichnen, Zeit der Grafikkarte (wo der Browser sie nennt), Zeichenaufrufe, Dreiecke, Rechenstücke über 50 ms, die teuersten Takte
der Welt, neue Programme, Speicher. Dazu die Startzeiten aus dem Ladeprotokoll und was der Übersetzer der Grafikkarte an den Shadern bemängelt. Es geht ab V22h und stellt alles
zurück; der Entwurf wird nicht angefasst.

## Auf GitHub zählen

`viz3/test/natur_fluss.py` benutzt dieselbe Datei. Dort zeichnet der Prozessor, darum sind die Zeichenbefehle leer: Es bleiben Aufrufe, Dreiecke, Rechenzeit der Seite und lange
Stücke. `natur_fluss:vergleich` stellt die Stände aus `viz3/extra/natur-fluss/basis.txt` neben diesen, `natur_fluss:profil` nennt die teuersten Funktionen, `natur_fluss:wer` sagt, wer
die Aufrufe macht, `natur_fluss:laptop` prüft die Messdatei selbst.
