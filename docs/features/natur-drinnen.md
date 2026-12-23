# Räume von innen (natur-drinnen, V25)

Falko, 23.12.2026: „wesentlich detaillierter … realistisch … dass man sich einfach grundsätzlich wohlfühlen kann“.

## Was neu ist

- **Jeder Raum hat sein eigenes Licht.** Es kommt durch Fenster, Türen und Tore herein, wird von Boden, Wänden und Decke zurückgeworfen und nimmt zu den Ecken hin ab.
  Die Wand mit dem Fenster ist dunkler als die gegenüber, unter Tisch und Sofa liegt Schatten, ein Holzboden färbt die Wand darüber leicht. Gilt für Bungalow, Holzhaus,
  Waschhaus, Wohnwagen, Garage, Werkstatt, die sechs neuen Häuser und jeden geplanten Raum, den man einrichtet.
- **Es geht mit:** Tür auf, Vorhang zu, Tor auf, Lampe an, Dämmerung, Schnee auf der Wiese – alles ändert das Licht im Raum.
- **Abends nie dunkler als vorher.** Ohne Lampe bleiben die Dämmerung der Fenster und ein gleichmäßiges Grundlicht; Lampen kommen obendrauf.
- **Sonne im Raum:** Fensterrahmen und Sprossen werfen Schatten, das Fensterkreuz liegt auf dem Boden. Scheint die Sonne herein, sieht man ihren Strahl und Staub, der darin tanzt.
- **Dünner Stoff leuchtet,** wenn Licht dahinter steht (Vorhänge, Blätter).
- **Winter am Fenster:** Unter −1 °C wachsen Eisblumen vom Rand der Scheiben. Brennt Ofen oder Lampe, schmelzen sie, die Scheiben beschlagen, Tropfen laufen herunter – und auf
  einer hat jemand ein Herz gemalt.
- **Regen am Fenster:** Tropfen stehen auf den Scheiben, einzelne laufen, halten an und laufen weiter. Der Wohnwagen unter dem Carport bleibt trocken.
- **Die Katze im Bungalow liegt, wo die Sonne auf den Boden scheint,** sonst auf dem Bett. Man sieht sie nie laufen: Sie wechselt nur, wenn man nicht hinsieht.
- **Drinnen bleibt es trocken:** Im Baumhaus lag bei Schnee eine weiße Decke auf dem Bett, bei Regen glänzten Innenböden. Beides ist weg. Auch Blätter, Kiesel und Zweige vom Rasen liegen
  nicht mehr auf dem Zimmerboden.
- **Böden innen** sind honigfarben statt verwittert grau (Jurte, Schäferwagen, Rundhaus, Baumhaus, Sauna, „Rohe Dielen“): Grau wird Holz nur draußen.
- **Spuren vom Wohnen** im Bungalow: Stoßkante am Türblatt, Fingerspuren an Griff und Schalter, Ruß über dem Ofen; Wände mit Rollenanstrich. Wohnwagen: leinenartige
  Platten mit Stoßleisten. Sauna: dunkleres, honigfarbenes Holz.

## Technik

| Datei | Aufgabe |
|---|---|
| `drinnen/raum_rein.js` (`RAUMREIN`, rein) | Raum aus Körpern, Öffnungen und Möbeln → wie viel Licht an jedem Rasterpunkt ankommt und woher; mischt die Quellen zu zwei kleinen 3D-Bildern |
| `lazy/raumlicht.js` | rechnet das in einem Worker neben der Seite |
| `drinnen/raumlicht.js` (`RAUMLICHT`) | wählt den Raum, in dem man steht oder in den man hineinsieht (bis 16 m), fragt den Worker, gibt die Bilder an alle Stoffe |
| `drinnen/raeume_heute.js`, `raeume_neu.js` | die Räume von heute, die neuen Häuser, geplante Räume |
| `drinnen/sonnenstrahl.js` (`RAUMSTRAHL`) | Sonnenstrahl und Staub |
| `drinnen/scheiben.js` (`RAUMSCHEIBEN`) | Eisblumen, beschlagene Scheiben, Regentropfen; Temperatur und Regen aus dem Wetter, zum Prüfen `RAUMSCHEIBEN.grad = -6` |
| `drinnen/katze.js` (`RAUMKATZE`) | der Platz der Katze |
| `render/nah.js`, `nah_heute.js` | fragen `RAUMLICHT.boden`, was drinnen ist: kein Laub, kein Moos im Zimmer |
| `core/assets.js` (`RAUMU`, `RAUM_GLSL`) | liest die beiden Bilder in jedem Stoff der Seite |

- Die beiden Bilder liegen auf den Plätzen des gebackenen Lichts vom Pavillon (`uGIA`, `uGIB`), die im Garten von heute frei sind: **keine neue Textureinheit, keine Lampe, kein
  Zeichenaufruf, kein neues Shader-Programm** für das Licht.
- Gelesen wird 7 cm **vor** der Fläche. So gehören Raumecken, Fußleisten, Türblätter und Bilderrahmen zum Raum und die Außenhaut einer dünnen Wand zum Garten.
- Alles ist linear in den Quellen: Eine Tür, ein Vorhang oder die Dämmerung ändern nur die Mischung, nicht die Lösung.
- Strahl und Staub sind Flächen, die das echte Sonnenlicht mit seinem Schatten empfangen. Fensterkreuz, Baum und Vorhang formen den Strahl von selbst.
- Fällt der Worker aus, rechnet die Seite selbst in Scheiben von 4,5 ms. Vergleichen: `?noraumlicht`, `?nostrahl`, `?raumlichthier`.

## Kosten

Gemessen in den Prüfläufen (Rechner ohne Grafikkarte):

- Lösen eines Raums im Worker: 7 bis 276 ms je nach Größe (Lauf 51266336781), der Bungalow mit allen Möbeln 0,5 bis 1,3 s (Läufe 51280072938 und 51284577346); die Seite wartet
  nicht darauf, so lange bleibt das alte Licht.
- Auf der Seite: mischen entfällt, übertragen werden zweimal 5 bis 25 KB, nur wenn sich am Licht etwas ändert (höchstens fünfmal je Sekunde).
- Zeichenaufrufe für das Licht: 0. Strahl und Staub: 2, nur solange man im Raum ist und die Sonne hereinscheint. Scheiben im Winter: 1, bei Regen 2. Katze: 2 bis 3, sie ist nicht mehr mit dem
  Haus verschmolzen.
- Programme im Garten von heute: 180 → 181 (Lauf 51284577346). Jedes Programm der Seite hat rund 1.600 Zeichen mehr Text; wie viel das am Start auf Falkos Laptop kostet, ist **nicht gemessen**.

## Noch offen

- Garage und Halle ab Phase 1 (nicht der Garten von heute) haben kein eigenes Raumlicht.
- Gewächshäuser und Glasanbauten bewusst ohne: Dort ist der Himmel selbst das Licht.
- Sonnenflecken im Raum haben am Rand Stufen von einigen Zentimetern, so grob ist die Schattenkarte der Sonne.
- Steht man bei Regen in einem Haus, zeichnet das Wetter draußen keinen Regen; man sieht ihn nur an den Scheiben.
- Fass-Sauna: Zwischen den Dauben fallen schmale Sonnenstreifen herein (Schatten der dünnen Hölzer).

## Tests

Letzter ganzer Lauf: 51284577346 (3dcf59e3) – Kurztest grün, `:heute` 18/18, `:neu` 25/25, `:geplant` 16/16, `:winter` 11/11. Danach Zimmerboden und Regentropfen:
Lauf 51291894829 (46389886) – `:winter` 12/12, auf dem Boden des Bungalows liegt im Oktober bei Regen nichts mehr; im Kurztest nur das Format einer Datei rot (cf749958 behebt es).

- `test/unit/natur_drinnen.test.mjs`: Rechenteil, alle Räume von heute, die neuen Häuser, Worker gleich Seite, Sonnenstrahl, Grundlicht am Abend an jeder Wand jedes Raums.
- `natur_drinnen:heute`, `:neu`, `:geplant`: Bilder mit und ohne (`_ohne`), dazu mittlere Helligkeit und Anteil fast schwarzer Bildpunkte.
- Geändert in fremden Tests: `test/natur_haeuser.py` – zwei Erwartungen nehmen statt der Lichtauflage auch das Raumlicht an, weil es sie im Raum ersetzt.
- `natur_drinnen:winter`: Regen, Eis, Dunst, zwei fertige Gärten und ein Stilgarten, kein Schnee auf dem Bett im Baumhaus.
- Abends gilt: nicht dunkler als 0,92 mal ohne Raumlicht, oder so hell wie der Bungalow am Tag (110 von 255). Die zweite Hälfte ist für die neuen Häuser: Ihre gemalte
  Lichtauflage war gleichmäßig und überstrahlt (bis 159), ihr eigenes Licht ist wärmer und dunkler.
- `fixtures/garten_bauten.json` neu: Fensterrahmen werfen Schatten (Bungalow, Holzhaus, Waschhaus), zwei Spuren im Bungalow, Spuren auf den Türblättern, Fußleisten mit schräger Oberkante, Katze als eigenes Ding.

## Für den Lead

- `core/assets.js` und `render/stimmung.js` sind geteilt: Die Stellen sind mit `v25-drinnen` markiert.
- Beim Mischen mit anderen Zweigen, die Gebäude ändern: `garten_bauten.json` neu schreiben.
