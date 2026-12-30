# Abgabe: was der Mensch in die Hand bekommt

## Der erste Vorschlag

Zwei bis vier Ideen nebeneinander, die passendste zuerst, und **eine Empfehlung mit Grund**. Je Idee:

1. **Name und Leitidee** in einem Satz. „Quer gegliedert: drei Räume hintereinander, von denen man nie alle auf einmal sieht.“
2. **Plan im Maßstab**, als Bild zu sehen, mit Nordpfeil und Maßstab
3. **Warum hier:** ein Satz, der nur auf dieses Grundstück passt
4. **Die Räume** mit Größe und Grund, höchstens eine Zeile je Raum
5. **Geld und Zeit** als Spanne, dazu die Pflege in Stunden je Woche

Danach eine Frage, die weiterführt: „Welcher kommt dem am nächsten, was du dir vorstellst, und was fehlt daran?“

`garten.mjs entwerfen` legt alles dafür ab. `vergleich.html` zeigt die Pläne nebeneinander, der Text dazu steht in `bericht.md`. Er ist Rohstoff: kürzen, auf den Menschen beziehen, Sätze streichen, die auf jeden Garten passen.

**Wie zeigen:** Pläne als Bild oder Seite in das Gespräch geben (Datei oder Artefakt), nicht als Beschreibung. Wer am Telefon liest, bekommt ein Bild je Idee statt der großen Seite.

## Wenn eine Idee gewählt ist

Ändern, neu prüfen, dann die **Mappe** (`…-mappe.html`, im Browser drucken oder als PDF sichern): Titel, Plan, Bauzeichnung mit Raster und Maßen, Zeitplan mit Monaten und Bestellungen, Bauten, Gehölze, Stauden je Beet, Einkauf nach Händlern, Arbeiten im Jahr. Dazu ein Satz, womit man anfängt.

## Beispiel für einen guten Text

> **1. Abendgarten** (meine Empfehlung)
> Laternen führen zum Feuer, und was blüht, blüht weiß.
>
> Passt zu euch, weil ihr erst abends draußen seid und die letzte Sonne hinten links liegt, 14 m vom Haus. Genau dort sitzt ihr, mit der Hecke im Rücken.
>
> Der Rasen wird kleiner (48 m² statt 190), dafür bleibt er eine einzige runde Fläche. Vor der Terrasse steht eine Felsenbirne: nachmittags Schatten, im Januar etwas zu sehen.
>
> Rund 8.500 bis 11.000 € Material, etwa 390 Stunden zu zweit über ein Jahr. Danach anderthalb Stunden in der Woche. Geschätzt.

Was daran gut ist: Zahlen von diesem Grundstück, ein Verlust wird genannt, ein Winterbild, eine klare Empfehlung.

## Von Hand zeichnen (wenn das Werkzeug nicht läuft)

SVG, eine Einheit ist ein Meter, y nach unten, also `y = Tiefe − y` rechnen. `viewBox` mit 3 m Rand. Reihenfolge der Ebenen: Straße und Nachbarn, Grundstück (Grün der Pflanzung), Wiese, Rasen, Beete, Wege, Terrasse und Plätze, Hecken, Bauten, Haus, Bäume zuletzt und durchscheinend, dann Schrift.
- Ruhige Farben: Pflanzung `#8fb06f`, Rasen `#a8cf7a`, Wiese `#c5d987`, Belag `#d9cfbe`, Kies `#e4d8c1`, Haus `#b9b3ad`, Hecke `#4f7a42`, Wasser `#7db7d8`
- Schrift 0,45 m hoch, höchstens zehn Wörter im Plan, weißer Rand um die Buchstaben
- Pflanzen als Punkte in den Farben ihrer Blüte, 20 bis 40 cm groß
- Vorher nachrechnen, dass nichts über die Grenze oder ins Haus ragt und die Flächen zusammen das Grundstück ergeben

## Ton

Du, kurze Sätze, deutsche Wörter. Keine Prospektsprache („Wohlfühloase“, „grünes Wohnzimmer“). Fachwörter nur, wenn sie jemand am Baumarkttresen braucht, dann mit Erklärung. Was geschätzt ist, heißt geschätzt.
