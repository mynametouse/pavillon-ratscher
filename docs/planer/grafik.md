# Zeichenprogramme und Grafikkarten

Was ein Stoff im 3D-Garten zeigt, rechnet ein kleines Programm auf der Grafikkarte. Der Browser übersetzt es beim Laden, der Treiber der Karte noch einmal. Dabei kann ein Treiber abstürzen, und dann ist nicht ein Stoff weg, sondern das ganze 3D.

## 28.12.2026: kein 3D mehr auf einem neuen Laptop

- **Gesehen:** In Chrome und Edge brach der Grafikprozess mit `STATUS_STACK_OVERFLOW` ab (Windows 11, Intel-Grafik 0x7D41, Treiber 32.0.101.9028). Danach sperrt der Browser 3D für die ganze Adresse, deshalb blieb auch Falkos Garten unter der Hauptadresse leer, obwohl alle seine Programme dort laufen.
- **Gefunden** mit einer Testseite, die alle 189 Programme beider Seiten einzeln übersetzen ließ: Genau eines stürzte ab, der Boden des Planers. Größere liefen durch. Es kommt also nicht nur auf die Länge an.
- **Geändert:** Kein Stoff im Planer trägt mehr Zeilen, die hier nichts tun können (gebackenes Licht, Licht der Zimmer, die Dämpfung der Lampen am Pavillon: `SITE.lichtraum`, `SITE.pavillon`, Vorgabe wie bisher), und das Korn der Landschaft wird je Stelle einmal gerechnet statt dreimal.

## Regeln

1. Wer etwas in den Boden einbaut (`garden/env.js`, `naht_karte.py`, `naht_ferne.py`, `grund/welt/nahfoto_glsl.js`), lässt `planer_grafik` laufen. Der Test misst, wie groß ein Programm wirklich ist (`tools/planer/glsl.py`: `main()` und alles, was es aufruft, nach den `#if`), so wie es ein Computer mit Grafikkarte bekommt.
2. Was ein Garten nie braucht, kommt mit einem Wert aus dem Garten gar nicht erst ins Programm. Eine Abfrage (`if ( uGIOn > 0.5 )`) spart nur Rechenzeit, übersetzt wird trotzdem alles.
3. Ableitungen (`fwidth`, `dFdx`, `texture2D`) stehen außerhalb von Verzweigungen, in ihnen nur `textureLod`.

## Wenn wieder eine Karte abstürzt

`chrome://gpu` zeigt Karte, Treiber und unten, womit der Grafikprozess endete. Welches Programm es war, sagt nur der Computer selbst: alle Programme der Seite sammeln (`glsl.LAUSCHER`), auf einer Testseite einzeln übersetzen und je einmal zeichnen lassen, vom kleinsten zum größten, und nach dem ersten Absturz aufhören. Nach dreien schaltet Chrome 3D ganz ab, bis es neu startet (`chrome://restart`, vorher alle 3D-Tabs schließen).
