# Der Produktfilm des Gartenplaners

Falko, 31.12.2026: „Wieso sollte da ein Maulwurf vorkommen und warum zeigst du nicht die Adresseingabe und Suche des Gartengrundstücks … und anschließende 3D-Generierung und dann automatische Gestaltung aus Vorlagen ganzer Gärten?“ und „es soll wirklich ein überzeugendes Produktvideo werden, das Lust macht, das Tool und seine Features zu benutzen, auch richtige Sounds“.

**Was es ist:** 1:51 Minuten, 1920 × 1080, 25 Bilder in der Sekunde, Frauenstimme, Musik, Geräusche, Untertitel als eigene Datei. Jedes Bild kommt aus dem Planer selbst. Ort ist ein öffentliches Museum in Murnau, dazu zwei erfundene Beispiele des Planers (Schrebergarten, ebenes Grundstück), nie ein Garten von jemandem.

**Zweite Fassung (2.1.2027).** Falko, 1:16: „Prüfe auch nochmal das längere Video selbst und ob es aus diversen Perspektiven nicht verbessert werden kann, um Lust und Interesse zu wecken und relevante Features zeigt … ohne nach reiner KI-Sprache zu klingen.“ Was sich geändert hat:

- **Er beginnt mit einem gewöhnlichen Garten,** der nach fünf Sekunden zu dem wird, was man dort planen kann, von Augenhöhe aus gesehen. Vorher stand man schon im fertigen und wusste nicht, worum es geht. Der Name steht nach elf Sekunden im Bild.
- **Die Stimme erzählt jetzt,** wie man es jemandem am Küchentisch erklärt, in ganzen Sätzen. Die erste Fassung sagte Werbezeilen auf („Ein Klick, und ein ganzer Garten ist angelegt“).
- **Neu darin:** Schrebergarten, die Sonne über einen ganzen Tag, das Abstecken auf dem Rasen, ein Abend mit Freunden. **Heraus:** Sauna, Baumhaus, Vogeltränke, die zweite Abendszene.
- **Kürzer:** 1:51 statt 2:14.

## So entsteht er

| Schritt | Womit | Ergebnis |
|---|---|---|
| 1. Drehplan | `tools/film/produkt/schnitt.py`, Liste `SCHNITT` | Szene und Länge in Sekunden, Bild und Ton lesen beide davon. Jeder Schnitt liegt auf einem Schlag der Musik (0,75 s). Gute Längen für den ganzen Film sind 111,5 und 123,5 s: So gehen die Phrasen der Musik auf |
| 2. Karte | `viz3/test/film_produkt.py karte` und `flug` | Startseite beim Tippen, Flug über die Karte, Grenze mit und ohne Linie; dazu alle Antworten der Ämter (`murnau.zip`) und das fertige Paket |
| 3. Szenen | `tools/film/szenen/produkt.js` (Werkzeug `PF`), `produkt_szenen.js` (die Szenen) | gezeichnet auf GitHub: Zweig `film/<name>`, Liste `tools/film/produkt/teile.txt`, ein Rechner je Zeile |
| 4. Schnitt | `python3 tools/film/produkt/film.py <Arbeitsordner> <Filmordner> [szene,szene \| alles \| fuegen]` | eine Datei je Szene, am Ende ohne zweites Kodieren zusammengefügt |
| 5. Ton | `python3 tools/film/produkt/tonplan.py <Arbeitsordner> <Filmordner>` | `ton.wav`, `untertitel.srt`, `untertitel.vtt` |
| 6. Fertige Dateien | `python3 tools/film/produkt/fertig.py <Arbeitsordner> <Filmordner> „Name“ 1920:20:medium 1280:24:medium` | mp4 zum Verschicken und Einbetten |

Der Arbeitsordner (`bilder/`, `karte/`, `ui/`, `ton/`, `musik/`, `murnau.json`) liegt nicht im Repo: Das Paket enthält eine Flurstücksgrenze, die Bilder sind zu groß.

## Zeichnen auf GitHub

- Erste Zeile von `teile.txt`: `@<Artefakt>` mit den Antworten der Ämter (gilt 3 Tage, sonst `film_produkt:karte` neu laufen lassen). Zweite Zeile, wenn gewünscht: `# BREIT=1920 MAL=1.5` (Größe, Bilder der Linse mal so viele).
- Eine Zeile ist `<szene>[/<von>-<bis>]`. Rund 40 Bilder je Rechner sind ein gutes Maß. Jede Aufgabe endet nach 50 Minuten und legt ab, was fertig ist.
- **Mesas lavapipe statt SwiftShader** (`tools/ci/lavapipe.sh`, `PAV_LAVAPIPE=1` in `viz3/test/lib.py`): 3 bis 15 Sekunden je Bild statt einer bis fünf Minuten. Ohne das geht kein Film an einem Abend.
- **Probebilder auf dem eigenen Rechner:** `apt-get install mesa-vulkan-drivers`, dann `source tools/ci/lavapipe.sh`. Ein Garten öffnet sich so in 11 statt 240 Sekunden, ein Bild der Größe 1600 braucht 6 bis 8.
- **Alte und neue Bilder in einem Film:** Der Planer entwirft mit jeder Fassung ein wenig anders. Was neben Bildern der ersten Fassung steht (`e0`, `e1`, `s1`: derselbe Naturgarten wie in `a1`, `a2`, `w0`, `ja`), ist darum mit dem Stand von damals gezeichnet (Zweig `film/h`, aef883322), nur die Szenen sind neu. Der Weg im Luftbild wird weggelassen („Weglassen“ unter den Funden), der Rasen des Films war immer leer.
- **Leute auf mehreren Rechnern** (`m1`, der Abend mit Freunden): Sie sitzen überall gleich, aber das Feuer flackert anders. Die Teile überlappen sich um acht Bilder und gehen dort ineinander über (`freunde` in `film.py`).
- Die Rechner teilen sich beide Konten, höchstens 20. `max-parallel` in `film.yml` so setzen, dass Prüfungen daneben Platz haben, und vorher `an-ratscher.md` lesen.

## Was ein Bild wie Film aussehen lässt

- **Eine echte Linse** (`PF.linse`): mehrere Bilder über die Öffnung verteilt, im Licht addiert. Nahes und Fernes schmilzt, Bewegung verwischt. 6 bis 15 Bilder.
- **Ein Garten läuft über den anderen** (`ueber`, `welle`): zwei Szenen auf demselben Weg der Kamera (`w1a` vorher, `w1b` nachher) und zu jedem Bild, wie weit jeder Punkt vom Haus liegt (`…_m`). Der Rand ist mit Absicht ungleichmäßig.
- **Vom Luftbild zu 3D** (`verwandlung`): Die Kamera beginnt senkrecht über dem Haus in genau dem Maßstab des Luftbilds; das Foto liegt über eine Homographie auf dem Boden.
- **Licht** (`bild.py`, `LOOK`): Tag, Gold, Regen, Winter, Dämmerung, Nacht, Papier.
- **Ort und Drehung:** Ein Ding mit `az: 90` liegt so, wie seine Punkte geschrieben sind (`f.p` eines Wegs); mit `az: 0` liegt es um 90° gedreht.
- **Zeiger**: eigener Pfeil, weich und auf leichtem Bogen, kurz still vor dem Klick, Ring beim Drücken.

## Ton

- Stimme: „Joana“ von ElevenLabs, ein Satz je Atemzug (`ton.SAGT`), jeder Satz auf gleiche Lautheit gebracht. **Kostenloser Plan: nur ohne kommerziellen Zweck und mit „elevenlabs.io“ im Titel und im Abspann, also gut für den Test. Für öffentliche Werbung müssen die Sätze in einem bezahlten Monat neu gesprochen werden; ein später bezahlter Monat gilt nicht für alte Aufnahmen** ([ElevenLabs](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform), gelesen am 1.1.2027).
- **Die Aufnahme der zweiten Fassung** ist `ton/stimme2_roh.mp3` im Arbeitsordner (66 s, 1.240 Zeichen, in einem Zug, 2.1.2027). Der freie Monat war damit aufgebraucht: Ein anderer Schnitt verschiebt die Teile (`ton.SAGT`, `tonplan.STIMME`), neue Sätze gibt es erst wieder im nächsten Monat.
- Musik: „Felicity“ von Scott Buckley, CC BY 4.0, Nennung im Abspann. Genau 80 Schläge, ein Takt sind 3,0 s. Geschnitten wird nur zwischen Phrasen mit demselben Bass (Liste im Kopf von `tonplan.py`).
- Musik und Garten treten zurück, solange jemand spricht (14 und 18 dB leiser, `ton.mische`), gesamt −15 LUFS.
- Geräusche: die des Planers (`viz3/dist/snd`), Klicks, Glocken und Rauschen aus `ton.py`.

## Der kurze Film „Wozu Pflöcke?“ (28,5 Sekunden)

1. **Szenen:** `tools/film/szenen/pflock.js` (`p1` bis `p8b`) spielt im Beispiel `eben`. Haus, Rasen, Leute, Hammergriff, Beete, Weg und Platz sind der Planer; nur Blatt, Maßbänder, Pflöcke, Schnur und der helle Hammer entstehen in der Szene. Jede Szene zeigt mit `zeige(t)` ihre Sekunde t als Ganzes, so darf jeder Rechner ein Stück davon zeichnen.
2. **Neu zeichnen:** in `tools/film/produkt/teile.txt` oben `@-` (keine Antworten der Ämter nötig), zweite Zeile `# BREIT=1600 MAL=1`, dann je Rechner eine Zeile wie `p3/4-99` oder zum Probieren jedes zehnte Bild `p3/4-99-10`; pushen auf `film/pflock`, nach etwa einer Viertelstunde die Bilder aller Läufe nach `<Arbeitsordner>/bilder/` legen.
3. **Schneiden:** `python3 tools/film/produkt/pflock.py <Arbeitsordner> [bild <szene> … | ton | fertig]`. Schnittliste `SCHNITT`, Sätze `STIMME` und die Zahlen auf dem Rasen stehen dort; heraus kommen `film/pflock.mp4`, `pflock-klein.mp4`, `pflock.webp` und zwei `.vtt`, sie liegen in `viz3/planer/schau/pflock/`.
4. **Stimme:** dieselbe wie im Produktfilm, zehn Sätze, 289 Zeichen, einmal aufgenommen (1.1.2027). Die Aufnahme liegt in `tools/film/produkt/pflock_stimme.mp3`, damit sie niemand noch einmal bestellt; im Arbeitsordner heißt sie `ton/stimme_roh.mp3`. Andere Zahlen oder ein anderer Schnitt brauchen keine neue.

## Auf die Startseite

„Film ansehen“ steht auf der ersten Seite des Planers (Falko, 31.12.2026, 20:45: „Startseite des Planers“). Die Dateien sind für das Programm zu groß, sie liegen auf einem eigenen Zweig **`filme-planer`**, Ordner `film/`, und kommen beim Livestellen neben die Seiten (`planer-live.yml`, `erprobung.yml`):

| Datei | Was | Wie gemacht |
|---|---|---|
| `planer.mp4` | 1280 × 720, 50 MB | `fertig.py … 1280:27:slow` |
| `planer-klein.mp4` | 960 × 540, unter 25 MB | zwei Durchgänge, 1.250 kbit/s Bild, 112 kbit/s Ton. Für Handys und Datensparer; auf Cloudflare die einzige, dort darf eine Datei höchstens 25 MB haben |
| `planer.webp` | das Bild vor dem Start | Sekunde 1,6 |
| `planer.de.vtt`, `planer.en.vtt` | Untertitel | `tonplan.py`. Wer die Seite auf Englisch liest, sieht die englischen von selbst |

- **Neuer Film:** Dateien auf dem Zweig ersetzen, Länge in `viz3/planer/film.js` anpassen, Planer neu livestellen. **Kein Film:** dort `da: false`.
- **Safari spielt einen Film nur von einem Server, der Dateien in Teilen herausgibt.** Cloudflare Pages tut das nicht (Antwort 200 statt 206). Dort holt das Fenster den Film erst im Ganzen und zeigt, wie weit es ist (`film_fenster.js`, Test `planer_schau:film`).

## Prüfen, bevor jemand ihn sieht

1. Drei Bilder je Szene in voller Größe: Rand, Beschriftung, Zahlen (stimmt „6 Bäume, 1 Strauch“ mit den Kreisen?).
2. Bögen über den ganzen Film, **alle 0,3 Sekunden ein Bild**: Steht noch ein Ersatzbild darin (`still standing in`)? Haben alle Leute ihre Kleider an und die Füße am Boden? Liegt, was der Zeiger zieht, wirklich unter ihm? Mit einem Bild alle zwei Sekunden war in der ersten Fassung eine fehlende Hose und ein gespiegelter Weg durchgerutscht.
3. **Alle Schnitte als Paare:** letztes Bild der einen und erstes der nächsten Szene nebeneinander. Steht die Kamera gleich, darf nichts verschwinden. (Der umgesetzte Baum fehlte in der nächsten Szene, weil jede Szene auf einem anderen Rechner entsteht: Was bleiben soll, baut jede Szene selbst auf.)
4. Pegel (`ebur128`): −15 ± 1 LUFS, Spitze unter −1 dBFS; jeder Satz mindestens 8 dB über dem Rest.
5. Nur öffentliche Orte, Nennungen im Abspann lesbar, Untertitel passen zur Stimme.

## Fehler, die der Film am Planer gefunden hat

Repariert am 31.12. und 1.1.:
- Eine Tomatenrispe war von oben eine einzige handgroße Frucht (`gg_ernte.js`, `gg_ernte_bild.js`).
- Ab 26 m Abstand fehlte Helfern und Nachbarn Kleidung, „Karl“ die Hose: Jedes Teil mit weniger als 400 Ecken galt als Zähne. Jetzt zählt die Größe (`npc/npc_real.js`).
- Der Richtkranz hing in der Luft, weil „ausrichten“ und „aufrichten“ als Richten galten (`gg/gg_leben_rein.js`).
- Ein Baum wechselte beim Umsetzen alle halbe Meter die Gestalt, denn sie hing am Ort. Jetzt gehört sie ihm (`GPMODEL.seedOf`, Feld `ges`).
- Erdhaufen waren plattgedrückte Kugeln, die am Hang schwebten (`gb_3d.js`, `schuett`).

Offen: Eine Feuerstelle auf einem Foto wird als „Freiluftkino“ erkannt; die Suche nach einer neuen Adresse behält eine alte, von Hand gezeichnete Grenze (beides nimmt der Planer-Chat). Einmal schien beim Umsetzen eines Baums ein Trampelpfad durch die Krone, seitdem nicht wieder gesehen.

Offen seit dem Film „Wozu Pflöcke?“ (1.1.2027): Im allgemeinen Planer werfen Helfer und Gäste keinen Sonnenschatten. `naht.py` nimmt `loadReal` aus `npc/npc_real.js`, und mit ihm verschwinden `window.FIGSHADOW` und `REAL.ready`. Im Film stehen sie dafür selbst in der Schattenkarte der Sonne (`castShadow`, in jedem Bild neu).
