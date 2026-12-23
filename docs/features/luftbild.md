# Luftbild im Plan: Häuser, Zäune und Grenze danach richtigstellen (V22f, V22g)

> Seit V26 unter „Werkzeuge“: **Vergleichen: Luftbild** ([v26-praxis.md](v26-praxis.md)).

Falko, 22.12.2026, 20:39: „Bzgl. Karten und Gebäudeanordnung Vergleich mit Karten und Satelliten Daten bzw. ermögliche leichtes korrigieren später im Planer.“
21:24: „Ich brauche eine Möglichkeit Gebäude zu verschieben und auch Zäune. Die Grundstückgrenze selbst allerdings auch um sie genau zu korrigieren.“
Und um 18:54: der Pavillon „ist nur eine Zukunftsvision und soll in der Standardvariante bei Start nicht stehen, sondern die Garage, wie sie bisher steht“.

## Was es kann

- **Luftbild** ist ein Werkzeug in der Reihe unter dem Plan („Messen · Luftbild · Sonnenkarte …“). Das amtliche Luftbild vom 7. April 2024 liegt maßstäblich
  auf dem Boden, ein Regler führt vom Modell zum Foto.
- **Darüber in Linien, was das Modell heute hat:** Häuser weiß, Kleines dünn, Kronen gepunktet, die Gebäude der Nachbarn grau, Bachufer blau, Weg sandfarben.
  So sieht man sofort, was passt und was nicht.
- **Richtigstellen ohne Umweg:** Solange das Luftbild an ist, sagt Ziehen, wo ein Haus, eine Bank oder ein Baum wirklich steht. Es gilt überall, nicht nur im
  Entwurf. Pfeiltasten schieben 10 cm, `R` dreht um 1°, Umschalt+`R` um 5°. „Rückgängig“ nimmt es zurück, mehrere Tastendrücke hintereinander sind ein Schritt,
  „Zurück zum Grundstand“ steht in den Eigenschaften. Ohne Luftbild ist Ziehen wie bisher eine Änderung des Entwurfs.
- **Vier Dinge zum Umschalten in der Leiste (V22g, V27a):** „Häuser und Dinge“, „Bäume“, „Zäune“, „Grenze“.
  - **Bäume (V27a):** Jede Krone im Bild liegt gepunktet über dem Foto, mit ihrem Stamm, auch die der Nachbarn und des Waldrands; Häuser treten zurück und lassen sich hier nicht greifen. Eine Krone ziehen versetzt den Baum, ohne ihn
    vorher zu wählen; ein Klick wählt ihn (rechts Höhe, Krone, Art, `Entf`: steht nicht mehr). Links liegen die Arten offen: eine wählen, der Zeiger trägt ihre Krone in echter Größe mit, ein Klick setzt den Baum.
    Auch mit einer Art in der Hand lässt sich eine Krone ziehen. `Esc` legt erst die Art weg, dann die Auswahl, dann erst geht das Luftbild aus. Hin führen das Bild im Regal „Heute“, die Karte „Bäume umsetzen“, „Was ist neu?“ und „Im Luftbild ansehen“ an jedem Baum von heute (`GGLUFT.oeffne('baum', { x, y })`).
  - **Grenze:** jede Ecke ist ein Griff, an jeder Seite steht ihre Länge, in der Leiste Fläche und Umfang. Ecke ziehen; an einer Linie ziehen setzt eine neue
    Ecke; Pfeiltasten schieben die gewählte 10 cm (Umschalt: 1 m); `Entf` nimmt sie weg. „Zur Vorlage“ holt die vorgegebene Grenze zurück. Der Planer rechnet
    sofort mit der neuen (Grenzabstände, Warnungen, Maße); Rasen und Hecken folgen nach „Rasen anpassen“ (lädt den Garten neu, nichts geht verloren).
  - **Zäune:** Punkte und Linien genauso; „Neuer Zaun“, Holz oder Maschendraht, „Tür hier“ / „Tür weg“, „Zaun weg“. Eine Tür bleibt an ihrem Fleck,
    wenn der Zaun länger wird.
  - Jeder Zug ist ein Schritt von „Rückgängig“ und bleibt in diesem Browser gespeichert.
- **Nur der Garten von heute (V22h):** Solange das Luftbild an ist, ist der Entwurf ausgeblendet („Vorher“, `GGANSICHT.vorher(true, true)`). Ein Haus, das der
  Entwurf versetzt hat, steht dann an seinem heutigen Platz und wird genau um das richtiggestellt, was man zieht. Die Eigenschaften zeigen nur, was heute
  betrifft, `Entf` heißt „steht nicht (mehr)“. Etwas aus der Bibliothek zu wählen, schaltet das Luftbild aus und den Entwurf wieder ein.
- Der ganze Garten liegt zwischen Leiste und Ansichten (`GGLUFT.hoehe`), solange man ihn nicht selbst verschoben hat.
- **Jede der beiden Lagen behält ihre eigenen Korrekturen:** Was in der alten Zeichnung verschoben wurde, zieht am echten Platz kein Haus mehr weg.
- **Alte Lage / Am echten Platz zeigen:** wechselt zwischen dem echten Platz (Normalzustand) und dem Garten, wie er gezeichnet war (`?lage=alt`, [lage.md](lage.md)).
- **Direkt dorthin:** `?modus=garten&luftbild` (mit `&lage=alt` wie gezeichnet; auf dem Testserver mit `&lage=echt` am echten Platz).
- **„Garten planen“ beginnt mit dem Garten von heute:** die alte Garage auf der Platte, kein Pavillon. Er wächst weiter in der Bibliothek unter „Bestand“.
  Im Plan heißt der Platz jetzt „Garage“ (bzw. „Platte“, wenn der Entwurf sie versetzt), erst mit dem Bau „Pavillon“.

## Wie es gebaut ist

- `gg/gg_luftbild.js` (`GGLUFT`): das Foto ist ein Bildelement unter den Linien des Plans, gelegt mit der Projektion, die `SITEPLAN.hooks` bekommt – keine Textur,
  kein Shader. Es erscheint erst, wenn die Kamera senkrecht schaut. `GGLUFT.richtig` ist wahr, solange es im Plan liegt.
- Bäume: `GGLUFT.nurBaeume`; der Haken `KRONEN` liegt im Plan vor allen anderen und nimmt den Baum, in dessen Krone der Zeiger am tiefsten steckt (`GGBEST.baeume({ kasten })`), dann zieht `GGBEST.hand` ihn wie sonst auch.
- `gg/gg_bestand.js`: `ort()` schickt Ziehen, Schieben und Drehen in den Grundstücksplan (`richtigOrt`) statt in den Entwurf, wenn `GGLUFT.richtig`.
- Bild und Quelle: `viz3/extra/luftbild/` (145 KB, geladen beim ersten Einschalten).

- `gg/gg_ecken.js` (`GGECKEN`): die Geometrie der Griffe, rein und mit Einheitentests. Der Haken `ECKEN` steht vorn in `SITEPLAN.hooks`, solange Zäune oder
  Grenze gewählt sind.
- Die Grenze: `heute.grenze = { echt, alt }` im Grundstücksplan (`pav-site`), in den Koordinaten der Zeichnung. `garden/site_lage.js` liest sie, bevor Rasen und
  Hecken entstehen; `GBLAGE.grenze(P)` setzt sie im laufenden Garten.
- Häuser: `bld` gehört zur Lage, in der gespeichert wurde, `bldAnders` zur anderen (`gbau/gb_rahmen.js`).

## Prüfen

`garten_grenze` (19 Prüfungen, echte Maus und Tasten): Ecke, neue Ecke, Pfeiltasten, Entf, Rückgängig; Zaunpunkt, Tür, neuer Zaun, Holz, weg; nach dem Neuladen
alles noch da und der Rasen an der neuen Grenze; zurück zur Vorlage. Dazu `gg_ecken.test.mjs`, `gb_rahmen.test.mjs`.

`garten_luftbild` (18 Prüfungen, echte Maus und Tasten): Ecken des Fotos auf 4 cm am Platz, auch nach Verschieben und Zoomen; Regler; Ziehen, Drehen, Schieben,
Rückgängig; ohne Foto wieder der Entwurf; Garage statt Pavillon.

## Offen

- Bach, Weg und die Gebäude der Nachbarn lassen sich nicht ziehen (sie kommen aus amtlichen Daten).
- Was erst nach April 2024 gebaut wurde (Carport, Holzhaus), ist auf dem Foto nicht zu sehen.
- Die alte Garage auf der Platte ist der Bezugspunkt des Gartens und bleibt beim Richtigstellen stehen (ein Hinweis sagt es); im Entwurf lässt sie sich versetzen.
- Rasen und Hecken folgen der Grenze erst nach dem Neuladen.
