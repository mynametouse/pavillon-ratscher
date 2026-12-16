# Garten gestalten – echtes Aussehen am Laptop (feat/garten-echt)

Falko, 15.12.2026, nach dem Ausprobieren von V20u–V21f am Laptop (Dell Latitude 7290, Onboard-Grafik – Grafikstufe „mittel“ oder
„schnell“): **„Sieht nicht echt genug aus“.** Bisher hatte niemand den Gartenmodus auf diesen Stufen angesehen; die Bilder der letzten
Tage sind auf „hoch“ entstanden. Auftrag: `docs/plans/auftraege/garten-echt.md`.

## Stand

- 16.12. 00:10 – Befund mit Bildern (unten), erste Verbesserung gepusht: Geplantes sitzt auf dem Boden.

## Wie hingeschaut wurde

`viz3/test/garten_echt_blick.py` richtet einen Garten ein, wie Falko es tut – die fertige Ecke „Feierabendplatz“ (Laube mit Veranda,
Feuerstelle, Staudenbeet, Holzlager), ein rotes Gartenhaus, ein Pultdachhaus, Staketenzaun mit Gartentor, Schnitthecke, Gartenteich
mit Bank, Hochbeet, Gemüsebeet, Sitzplatz, acht geplante Pflanzen; ringsum der Bestand – und macht je Stufe 22 Bilder: Plan (ganzer
Garten, nah), Vogelblick (ganzer Garten, Feierabendplatz, Teich), zu Fuß in Augenhöhe (Laube, Feuerstelle, Teich, Zaun, Wand aus der
Nähe, rotes Haus), 13:00 und 19:30 Uhr am 1. Juni, bei Sonne („klar“) und unter grauem Himmel („bedeckt“).

**Wichtig für jeden, der Bilder beurteilt:** der Testbrowser hat keine Grafikkarte. Ohne Grafikkarte nimmt die Seite auf *jeder* Stufe
eine Schattenkarte von 1024² mit hartem Filter und lässt die Schatten in der Ferne weg (`render/render.js` `GLINFO.soft`,
`foto/schatten_glsl.js`). Das Skript ersetzt deshalb vor dem Laden den Namen des Renderers (wie „Intel UHD Graphics 620“); die Stufe hat
dann ihre eigene Schattenkarte, den weichen Filter und die fernen Schatten – so, wie der Laptop sie zeichnet. Ohne das zeigen
Testbilder von „hoch“ und „mittel“ dasselbe wie „schnell“.

## Was die Stufen verlieren (aus dem Code, im Test nachgemessen)

| | hoch | mittel | schnell |
|---|---|---|---|
| Bild in Ruhe (Pixel je CSS-Pixel) | bis 1,5 (auf dem Laptop bei 100 % Skalierung: 1) | 1 | **0,8** – gerechnet wird aber mit 1 (siehe „Für den Lead“ 2) |
| Schattenkarte der Sonne (±16 m um den Blickpunkt) | 4096² (0,8 cm je Texel) | 2048² (1,6 cm) | 1024² (3,1 cm) |
| Schatten in der Ferne (±96 m, ±640 m) | an | an (halbe Größe) | **aus** |
| Umgebungsverdeckung (N8AO) | „Medium“ | „Performance“ | **aus** |
| Bewuchs: Detailstufen, kleine Dinge | voll | näher gröber (0,8 / 0,75) | 0,6 / 0,55 |
| Texturen, anisotrope Filterung (8×), Tonwert (AgX), Kantenglättung (SMAA) | gleich auf allen Stufen | | |
| in Bewegung | eigene, kleinere Auflösung ohne Verdeckung und Kantenglättung – auf allen Stufen | | |

## Befund: was zuerst „Modell“ sagt (nach Wirkung, Stufen „mittel“ und „schnell“)

1. **Nichts sitzt auf dem Boden, sobald die Sonne nicht scheint.** Steht eine Wolke vor der Sonne oder ist der Himmel grau (im
   Dezember meist; das Wetter kommt „live“), wirft nichts einen Schatten, und der Rasen läuft gleich hell bis an jede Wand: Häuser,
   Hochbeete, Bänke, Hecken, Bäume stehen wie aufgeklebt. Auf „mittel“ zeichnet die Umgebungsverdeckung nur eine feine Linie, auf
   „schnell“ gar nichts. In der Wirklichkeit ist der Boden unter und dicht an allem dunkler – er sieht weniger Himmel.
   Bilder: `out/garten_echt_blick/mittel-bedeckt/vogel_teich_13.jpg`, `fuss_haus_13.jpg`, `vogel_ganz_13.jpg`.
2. **Im Vogelblick über den ganzen Garten (so beginnt der Modus) enden die Schatten 16 m um den Pavillon.** Die Schattenkarte der Sonne
   deckt im Vogelblick immer nur ±16 m; auf „schnell“ steht dahinter alles ohne Schatten (die halbe Ansicht), auf „mittel“ und „hoch“
   kommen dort die groben fernen Kacheln. Im Plan wächst der Kasten mit dem Ausschnitt – im Vogelblick nicht.
   Bild: `out/garten_echt_blick/schnell/vogel_ganz_13.jpg` neben `mittel/vogel_ganz_13.jpg`.
3. **Auf „schnell“ ist das stehende Bild unscharf, ohne dass es etwas spart.** Das Bild wird in voller Größe gerechnet und dann auf
   80 % verkleinert angezeigt (der Composer behält seine Größe, nur die Leinwand schrumpft).
4. **Der Rasen ist von oben eine gleichmäßig helle, gelbgrüne Fläche** – ohne Flecken, Mähspuren, Trittstellen; im Vogelblick das
   halbe Bild. (Gehört nicht zu diesem Auftrag: Rasen und Jahreszeiten hat der Agent `jahr`, den Boden der Lead.)
5. **Kleinigkeiten an Geplantem:** der Rand runder Kiesflächen (Feuerstelle) ist eine senkrechte Kante mit verschmiertem Bild; weiße
   Leisten und Fensterrahmen sind glatte Farbflächen; Geplantes ist fabrikneu (dafür gibt es „Alter“). Bretter, Schindeln, Kies,
   Wasser, Hecke halten auf „mittel“ und „schnell“, was sie auf „hoch“ zeigen (gleiche Texturen, gleiche Filterung) – da geht nichts
   verloren.

## Was neu ist

### 1 Geplantes sitzt auf dem Boden (`gbau/gb_echt_rein.js`, `gbau/gb_echt.js`)

Unter und um jedes geplante Ding, das steht, liegt ein **weicher Schatten auf dem Boden**:

- unter einem Haus dunkel (man sieht es im Spalt über den Fundamenten), an der Wandlinie etwa zwei Drittel davon, nach gut einem
  Meter ausgelaufen; unter einem Dach auf Pfosten heller, unter den offenen Latten einer Pergola nur ein Hauch;
- eng am Fuß von allem, was auf dem Boden steht: Pfosten, Hochbeet, Badezuber, Regentonne, Stufe, Sitzklötze und Steine der
  Feuerstelle, Heckenkörper; flacher unter dem, was dicht über dem Boden hängt (Holzdeck, Sitzfläche einer Bank);
- **nichts** unter dem, was selbst der Boden ist: Kies- und Plattenflächen, Beete, Rasen, Wiese, Mulchweg, Teich, Bachlauf;
- **tiefer unter grauem Himmel als in der Sonne** (dort tun die Schlagschatten die Arbeit, der Himmel liefert nur einen Teil des Lichts).

Er bewegt sich mit dem Ding (Ziehen, Drehen), verschwindet mit ihm („Vorher | Nachher“, Jahresregler, „Aufbau zeigen“) und wird nie
gegriffen: ein Klick auf den Rasen neben dem Haus bleibt ein Klick auf den Rasen.
