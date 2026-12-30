# Lesen: aus Fotos, Lageplan und drei Sätzen ein Grundstück machen

Vier Dinge braucht jeder Entwurf: den Umriss in Metern, das Haus mit seiner Gartentür, Norden, das Tor zur Straße. Alles andere macht ihn besser, aber nichts davon muss man abwarten.

Danach **zeichnen, was du verstanden hast** (`garten.mjs zeichnen grundstueck.json`) und fragen: „Stimmt das so?“ Ein falsches Maß sieht der Mensch in Sekunden, im fertigen Entwurf kostet es alles.

## Lageplan und Luftbild

- Den aufgedruckten Maßstab nur benutzen, wenn eine Kante mit Maß dabei steht. Kopien und Fotos sind fast immer verkleinert. Eine bekannte Länge (Hausbreite, eine Grenze) eicht den Rest.
- Gegenprobe: Fläche aus deinen Ecken gegen die Quadratmeter aus Grundbuch oder Exposé. Mehr als drei Prozent Unterschied heißt: eine Ecke stimmt nicht.
- Im Luftbild ist die Dachkante zu sehen, nicht die Wand. Je Seite 30 bis 60 cm Dachüberstand abziehen (E). Hohe Dinge kippen zum Bildrand.
- Schräg fotografierter Plan: erst die vier Ecken einer Fläche suchen, die rechtwinklig ist, dann daran messen.

## Maßstab in Fotos

| Im Bild | ist ungefähr |
|---|---|
| Haustür | 2,0 bis 2,1 m hoch, rund 1 m breit |
| Garagentor | 2,4 bis 2,5 m breit, gut 2 m hoch |
| Pkw | 4,5 × 1,8 m |
| Mauerziegel im Normalformat | 24 cm lang, zwölf Schichten sind ein Meter |
| Pflasterstein, Gehwegplatte | 10 × 20 cm, 30 × 30 oder 50 × 50 cm |
| Stufe | 15 bis 18 cm hoch |
| Mülltonne 120 l | 48 × 55 cm, 93 cm hoch |
| Gittermattenzaun, ein Feld | 2,5 m |

Zwei solche Dinge in verschiedener Entfernung reichen, um eine Gartentiefe auf einen Meter genau zu schätzen. Die Schätzung wird genannt.

## Norden

- Nordpfeil im Plan. Lagepläne vom Amt haben Norden fast immer oben.
- Satellitenschüsseln zeigen in Deutschland fast genau nach Süden, ein wenig nach Osten.
- Der Schatten auf dem Foto zeigt mittags nach Norden, vormittags nach Westen, nachmittags nach Osten. Uhrzeit der Aufnahme erfragen, Sommerzeit abziehen.
- Wer es nicht weiß, sagt, wo morgens und wo abends die Sonne steht. Das genügt.

## Sonne ohne Rechner (Mitte Deutschlands, 51 Grad)

| | 21. Dezember | 21. März und 23. September | 21. Juni |
|---|---|---|---|
| Schatten am Mittag, je Meter Höhe | 3,6 m | 1,2 m | 0,5 m |
| Aufgang | Südost | Ost | Nordost |
| Untergang | Südwest | West | Nordwest |
| Tag | 7,7 Stunden | 12 Stunden | 16,3 Stunden |

Eine Hecke von 2 m wirft im März also 2,5 m Schatten, ein Haus von 8 m rund 10 m. An der Küste ist der Schatten gut ein Zehntel länger, in den Alpen ein Zehntel kürzer, im Winter jeweils mehr.
Eine Nordwand hat im Juni früh und spät Sonne, mittags nie. Von Ende September bis Ende März hat sie gar keine.

Gezählt wird ein Tag im Mai: ab sechs Stunden sonnig, drei bis sechs halbschattig, darunter schattig. Unter Laubbäumen gilt das Licht im Sommer, nicht das im März.
Das Werkzeug rechnet es für jeden Punkt (`sonne grundstueck.json --punkt x,y`), auch mit den Nachbarhäusern.

## Höhen

Eine gerade Latte von 2 m, eine Wasserwaage, ein Zollstock: Latte waagerecht halten, unten messen, weiterrücken. Oder Stufen zählen, jede rund 16 cm. Oder ein Foto von der Seite, auf dem eine Mauerfuge oder ein Fenster die Waagerechte zeigt.
Ab 6 cm je Meter merkt man das Gefälle, ab 12 braucht es Stufen und Mauern (E).

## Boden

- **Rollen:** Feuchte Erde zwischen den Händen. Wird sie bleistiftdünn und glänzt, ist sie tonig. Wird sie dick und bricht, lehmig. Rieselt sie, sandig.
- **Wasserprobe:** Ein Loch, 30 cm tief und breit, zweimal füllen. Steht vom zweiten Mal am nächsten Tag noch Wasser darin, staut der Boden: Beete anheben oder nur Pflanzen, die das mögen.
- **Was von selbst wächst:** Brennnesseln zeigen viel Stickstoff, Ackerschachtelhalm und Hahnenfuß Nässe oder Verdichtung, Thymian und Mauerpfeffer mageren, trockenen Boden.
- Ein Neubaugrundstück hat verdichteten Boden, bis das Gegenteil bewiesen ist.

## Was man auf Fotos noch sucht

Wo ein Trampelpfad ist, gehört ein Weg hin. Wo Möbel stehen, sitzt man wirklich gern. Wo Tonnen, Räder und Holz liegen, fehlt ein Platz dafür. Fenster der Nachbarn, Leitungen, Schachtdeckel, Lichtschächte, Fallrohre und Außenwasserhähne eintragen: Sie entscheiden mehr als der Geschmack.
