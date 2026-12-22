# Luftbild im Plan, Bestand danach richtigstellen (V22f)

Falko, 22.12.2026, 20:39: „Bzgl. Karten und Gebäudeanordnung Vergleich mit Karten und Satelliten Daten bzw. ermögliche leichtes korrigieren später im Planer.“
Und um 18:54: der Pavillon „ist nur eine Zukunftsvision und soll in der Standardvariante bei Start nicht stehen, sondern die Garage, wie sie bisher steht“.

## Was es kann

- **Luftbild** ist ein Werkzeug in der Reihe unter dem Plan („Messen · Luftbild · Sonnenkarte …“). Das amtliche Luftbild vom 7. April 2024 liegt maßstäblich
  auf dem Boden, ein Regler führt vom Modell zum Foto.
- **Darüber in Linien, was das Modell heute hat:** Häuser weiß, Kleines dünn, Kronen gepunktet, die Gebäude der Nachbarn grau, Bachufer blau, Weg sandfarben.
  So sieht man sofort, was passt und was nicht.
- **Richtigstellen ohne Umweg:** Solange das Luftbild an ist, sagt Ziehen, wo ein Haus, eine Bank oder ein Baum wirklich steht. Es gilt überall, nicht nur im
  Entwurf. Pfeiltasten schieben 10 cm, `R` dreht um 1°, Umschalt+`R` um 5°. „Rückgängig“ nimmt es zurück, mehrere Tastendrücke hintereinander sind ein Schritt,
  „Zurück zum Grundstand“ steht in den Eigenschaften. Ohne Luftbild ist Ziehen wie bisher eine Änderung des Entwurfs.
- **Alte Lage / Am echten Platz zeigen:** wechselt zwischen dem echten Platz (Normalzustand) und dem Garten, wie er gezeichnet war (`?lage=alt`, [lage.md](lage.md)).
- **Direkt dorthin:** `?modus=garten&luftbild` (mit `&lage=alt` wie gezeichnet; auf dem Testserver mit `&lage=echt` am echten Platz).
- **„Garten planen“ beginnt mit dem Garten von heute:** die alte Garage auf der Platte, kein Pavillon. Er wächst weiter in der Bibliothek unter „Bestand“.
  Im Plan heißt der Platz jetzt „Garage“ (bzw. „Platte“, wenn der Entwurf sie versetzt), erst mit dem Bau „Pavillon“.

## Wie es gebaut ist

- `gg/gg_luftbild.js` (`GGLUFT`): das Foto ist ein Bildelement unter den Linien des Plans, gelegt mit der Projektion, die `SITEPLAN.hooks` bekommt – keine Textur,
  kein Shader. Es erscheint erst, wenn die Kamera senkrecht schaut. `GGLUFT.richtig` ist wahr, solange es im Plan liegt.
- `gg/gg_bestand.js`: `ort()` schickt Ziehen, Schieben und Drehen in den Grundstücksplan (`richtigOrt`) statt in den Entwurf, wenn `GGLUFT.richtig`.
- Bild und Quelle: `viz3/extra/luftbild/` (145 KB, geladen beim ersten Einschalten).

## Prüfen

`garten_luftbild` (13 Prüfungen, echte Maus und Tasten): Ecken des Fotos auf 4 cm am Platz, auch nach Verschieben und Zoomen; Regler; Ziehen, Drehen, Schieben,
Rückgängig; ohne Foto wieder der Entwurf; Garage statt Pavillon.

## Offen

- Bach, Weg und die Gebäude der Nachbarn lassen sich nicht ziehen (sie kommen aus amtlichen Daten).
- Was erst nach April 2024 gebaut wurde (Carport, Holzhaus), ist auf dem Foto nicht zu sehen.
- Die alte Garage auf der Platte ist der Bezugspunkt des Gartens und bleibt beim Richtigstellen stehen; im Entwurf lässt sie sich versetzen.
