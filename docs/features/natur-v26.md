# V26 – glätten, zusammenführen, Ordnung (`feat/natur-v26`)

Falko, 23.12.2026, 12:49: „mach alles fertig und bring V26 online. Schön glätten, zusammenführen, Ordnung reinbringen.“ Grundlage: V25b (live seit 23.12.2026, 11:01). V26 bringt nichts Neues, es macht aus dem
Entstandenen **ein** Programm. Hier steht, was zusammengelegt wurde, wo man es jetzt findet und was offen ist. Einzelheiten stehen bei den Themen.

## Alt → neu

### Werkzeuge: zehn statt zwanzig (`praxis`, [v26-praxis.md](v26-praxis.md))

| Bisher | Jetzt |
|---|---|
| Vorher \| Nachher · Luftbild | **Vergleichen:** Entwurf · Heute · Luftbild |
| Rundgang | **Rundgang** |
| Jahre · Jahr | **Jahre** |
| Verweilen · Musik · Gäste | **Genießen:** Hinsetzen · Musik · Gäste |
| Messen | **Messen** |
| Sonnenkarte · Platz-Finder · Laufwege | **Sonne und Platz:** Sonne · Platz · Laufwege |
| Blühkalender · Gartenkalender (in „Plan & Listen“) · Ernten | **Gartenjahr:** Blüte · Arbeiten · Ernte |
| Dieses Wochenende · Projekte · Tagebuch | **Bauen:** Wochenende · Projekte · Tagebuch |
| Pflege · Versorgung | **Pflege und Technik:** Pflege · Versorgung |
| Fertigung | **Fertigung** |

Alle alten Namen führen weiter hin: `GG.tue('bluete')`, die Verweise in Texten und die Suche.

### Bibliothek: 196 Karten statt 525 (`menue`, [natur-ordnung.md](natur-ordnung.md))

| Bisher | Jetzt |
|---|---|
| zwei Trockenmauern, drei Gartenbänke, fünf Lichterketten, dreizehn Zäune … jede mit eigener Karte | **eine Karte je Art**, darauf klein „13 Arten“. Zeigen oder Klicken öffnet die Bilder an Ort und Stelle |
| tauschen hieß: löschen, neu setzen, neu drehen | **„Ausführung“** in den Eigenschaften tauscht am selben Platz, ein Schritt „Rückgängig“ |
| 22 gerade Teile der ersten Zeit (Zaun in Stücken, eckiges Beet, runder Teich …) neben den gezeichneten Formen | nur noch die gezeichneten. Entwürfe mit alten Teilen laden und lassen sich ändern wie bisher |
| Gruppen je Regal ohne Grenze | höchstens acht. Alte Gruppennamen und alle alten Suchwörter führen an die neue Stelle |

### Licht am Abend: ein Schalter (`time/abend.js`, ABEND)

| Bisher, jeder mit eigener Dämmerung (Höhe der Sonne) | Jetzt |
|---|---|
| Holzhaus und Wohnwagen von heute ab +4° · eingerichtete Räume ab +2,5° · Fenster des Bungalows ab +1° · Laternen, Kerzen, Lichterketten ab −1,2° · Wegelampen, Abendmusik ab −2° · Schäferwagen, Jurte, Teehaus ab −3° · Bachlaternen in eigener Stufe · Stammlampe ab +4° | **Drinnen ab +2,5°, draußen ab −1,2°**, danach für alle dieselbe Kurve |
| „Alle Lichter an“ galt nur für Laternen, Kerzen, Ketten und Feuer; ausgeschaltet leuchteten Bach, Häuser und Wagen weiter | **gilt für alle Lichter**, auch am Bach, auf dem Weg und in den Häusern. Wer zuletzt schaltet, gilt: Eine einzeln geschaltete Lampe folgt danach wieder dem Schalter |

Der Schalter steht, wo er war: „Jahreszeit und Licht“. Die Wahl gilt bis zum Morgen oder Abend, danach geht das Licht wieder von selbst. Glühwürmchen hängen an keinem Schalter. Neu dabei sind die Lichterketten am
Vordach des Bungalows und im Gewächshaus und die Laternen an Vordach und Waschhaus; die konnte man bisher nur einzeln am Ort schalten.

**Für die Themen:** Wer etwas leuchten lässt, fragt `ABEND` und rechnet nicht selbst mit dem Sonnenstand. `ABEND.an` (draußen) und `ABEND.drin` (in Häusern) sagen, ob es brennt; `ABEND.glut` und `ABEND.haus` sagen, wie hell
(das eine für Flammen und Birnen, das andere für Licht, das als Faktor über dem Bild liegt). `GGABEND.alle()` und `GGABEND.an` gelten weiter. Der Test `v26_abend` hält zehn Dateien daran fest.

### Musik: eine statt vier (`gg/gg_musik.js`, GGMUSIK)

| Bisher | Jetzt |
|---|---|
| „Musik“ in der Leiste, Radio im Garten, Tischradio der Gäste mit eigenen Stücken, Plattenspieler mit eigenem Walzer | **eine Musik, ein Schalter.** Sie kommt vom nächsten Radio oder Plattenspieler, auch vom Tisch der Gäste |
| Kapelle, Lied am Feuer und Film spielten darüber oder schalteten sie aus | sie **wartet** so lange und geht danach weiter (`GGMUSIK.still`) |

### Tau: einer statt zwei

Die Wiese trug Tau nach dem Stand der Sonne, die Spinnweben nah am Auge nach der Uhr; im Oktober lag er auf dem Gras bis gegen Mittag, an den Fäden nur bis zehn. Im Gartenmodus gilt jetzt beides nach der Wiese
(`render/stimmung.js`).

### Dateien

- Vierzehn Testlisten alter Sammelstände (`viz3/extra/v23*`, `natur-v23b`, `natur-v24`, `natur-v25`, `natur-zusammen`) sind weg. Jeder Test darin steht auch bei seinem Thema.
- Geprüft und in Ordnung: Kein Modul in `viz3/src` ist ohne Nutzer, in 4.833 Stilregeln gab es sechs tote oder doppelte.

## Nahtstellen

- **Abend und Räume:** Drinnen gehen die Lampen früher an als draußen (+2,5° gegen −1,2°), weil es im Haus eher dunkel ist. Das eigene Licht der Räume (`drinnen/raumlicht.js`) nimmt seine Lampen jetzt auch von `ABEND`.
- **Musik und Fenster:** `praxis` hat den Schalter in „Genießen“ und den Plattenspieler, `zusammen` die Quelle. Ein weiterer Ort meldet sich mit `GGMUSIK.radio(name, () => ({ x, y, z }))` an.
- **Alte Gartentests** beginnen mit `lib.garten(…)`: dem Garten von heute mit der Garage (`haerte`). `natur_innen` prüfte noch die geliehene Lampe am Tag; seit V25 rechnet der Raum sein Tageslicht selbst.

## Läufe

(wird ergänzt)

## Offen

(wird ergänzt)
