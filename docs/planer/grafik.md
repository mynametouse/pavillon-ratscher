# Zeichenprogramme und Windows

Was ein Stoff im 3D-Garten zeigt, rechnet ein kleines Programm auf der Grafikkarte. Der Browser übersetzt es beim Laden, unter Windows mit dem Übersetzer von Microsoft (`d3dcompiler_47.dll`). Stürzt der dabei ab, ist nicht ein Stoff weg, sondern alles 3D: Der Browser startet seinen Grafikteil neu und sperrt 3D danach für die ganze Adresse, erst für etwa zwei Minuten, nach drei Abstürzen ganz, bis er neu gestartet wird (`chrome://restart`).
Unsere Prüfungen laufen auf Linux. Dort gibt es diesen Übersetzer nicht, dort fällt es also niemandem auf.

## 28.12.2026: kein 3D mehr unter Windows

- **Gesehen:** In Chrome und Edge brach der Grafikteil mit `STATUS_STACK_OVERFLOW` ab, seit morgens das Luftbild vor den Füßen dazugekommen war. Danach blieb auch Falkos Garten unter der Hauptadresse leer, obwohl alle seine Programme laufen.
- **Gefunden** mit einer Testseite, die alle 189 Programme beider Seiten einzeln übersetzen ließ (Falko hat sie zweimal laufen lassen): Genau eines stürzte ab, der Boden des Planers. Dann nachgestellt auf einem Windows-Rechner von GitHub, ohne Grafikkarte: dieselben Fassungen stürzen dort ab. Es lag also weder an seinem Laptop noch am Treiber von Intel.
- **Ursache:** `geoAlbN` (die Farben des Luftbilds) stieg vorzeitig aus (`if ( … ) return …;`). Der Übersetzer setzt jede Funktion an jeder Stelle ein, an der sie gerufen wird. Zwei Aufrufe hielt das Programm aus, beim dritten, der in einer Verzweigung steht, lief ihm der Stapel über. Ohne das vorzeitige `return` hält derselbe Boden noch, wenn man zehn Bildabfragen und hundert Rechenschritte dazugibt. Größe war nicht der Grund: Ein größeres Programm lief, ein kleineres stürzte ab.

## Regeln

1. **Eine Funktion in einem Zeichenprogramm hat ein `return`, am Ende.** Statt `if ( aus ) return c;` mit `mix( …, c, step( … ) )` rechnen oder den Aufruf in das `if` stellen. `planer_grafik` meldet große Programme, die eine Funktion mit vorzeitigem Ausstieg öfter als zweimal rufen.
2. Was ein Garten nie braucht, kommt mit einem Wert aus dem Garten gar nicht erst ins Programm (`SITE.lichtraum`, `SITE.pavillon`, Vorgabe wie bisher). Eine Abfrage spart nur Rechenzeit, übersetzt wird trotzdem alles.
3. Ableitungen (`fwidth`, `dFdx`, `texture2D`) stehen außerhalb von Verzweigungen, in ihnen nur `textureLod`.
4. Wer am Boden arbeitet (`garden/env.js`, `naht_karte.py`, `naht_ferne.py`, `grund/welt/nahfoto_glsl.js`), lässt ihn unter Windows übersetzen, bevor er live geht.

## Unter Windows prüfen

Der Zweig `planer/grafik` hat dafür `tools/planer/grafikpruefung/` und einen Ablauf (`planer-grafik.yml`), der auf einem Windows-Rechner mit echtem Chrome läuft, etwa eine Minute:

- `windows.py <liste.json.gz>` übersetzt jedes Programm einer Liste (`[[Name, Vertex, Fragment], …]`), zeichnet einmal damit und sagt, welches abstürzt. Die Liste sammelt `glsl.LAUSCHER` aus einer Seite.
- `live.py <Adresse>` öffnet einen veröffentlichten Garten wie ein Mensch und sagt, ob er steht.

Um eine Ursache zu finden: das Programm zeilenweise wachsen lassen, viele Fassungen auf einmal prüfen, und für jede Reparatur auch ihre Reserve (dieselbe Fassung mit immer mehr zusätzlichen Schritten).
