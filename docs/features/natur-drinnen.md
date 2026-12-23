# Drinnen: jeder Raum hat sein eigenes Licht (`feat/natur-drinnen`, 23.12.2026)

Falko, 23.12.2026, 05:44: „auch wirklich auf Details und Realismus. Detailverliebtheit ist wirklich enorm wichtig. Natürlich muss es immer noch flüssig laufen.“ – 00:06: „dass man sich
einfach grundsätzlich wohlfühlen kann“.

## Was neu ist

- **Tageslicht kommt durch die Fenster.** Bisher beleuchtete der ganze Himmel jedes Ding im Zimmer gleich, nur abgedunkelt. Jetzt ist es vor dem Fenster hell und wird zur Ecke hin dunkler,
  unter Tisch und Bett ist Schatten, die Fensterwand ist dunkler als die gegenüber, der Rasen draußen hellt die Decke auf, der Holzboden wirft warmes Licht zurück.
- **Türen und Vorhänge zählen:** Geht eine Tür auf, wird es im Raum heller; zugezogene Vorhänge machen ihn dunkler.
- **Abends** erhellt jede Lampe den ganzen Raum, nicht nur ihren Lichtkreis: Wände und Decke geben ihr Licht zurück, auch die kleinen Lampen und Kerzen tragen bei.
- Gilt für Bungalow, Holzhaus, Waschhaus, Wohnwagen, die sechs neuen Häuser und **jeden Raum, den jemand plant und einrichtet** (mit seinen Fenstern, Möbeln, Wand- und Bodenfarben).

## Technik

(erste Fassung, wird ergänzt)

| Datei | Inhalt |
|---|---|
| `drinnen/raum_rein.js` `RAUMREIN` | rechnet, wie sich Licht in einem Raum verteilt (rein, getestet) |
| `drinnen/raumlicht.js` `RAUMLICHT` | wählt den Raum, in dem man steht oder in den man sieht, rechnet ihn in Portionen von 4,5 ms je Bild, mischt Himmel, Sonne, Türen, Vorhänge und Lampen |
| `drinnen/raeume_heute.js`, `raeume_neu.js` | die Räume: Form, Fenster, Möbel, Farben, Lampen |
| `core/assets.js` `RAUMU` | alle Materialien lesen das Ergebnis; es benutzt die zwei Texturplätze des gebackenen Pavillonlichts, solange man in einem Raum des Gartens ist |

Keine neue Lampe, kein neues Programm, kein Zeichenaufruf. `?noraumlicht` schaltet es zum Vergleich ab.
