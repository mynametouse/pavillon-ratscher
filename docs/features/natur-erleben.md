# Erleben: ein Tag im Garten (natur-erleben)

> „Rundgang“ steht seit V27 unter „Werkzeuge“ als **Zeitraffer: Ein Tag** ([v26-praxis.md](v26-praxis.md)).

Falko, 23.12.2026: „… für ein absolut großartiges Erlebnis aus allen erdenklichen Perspektiven … der aber insgesamt immer noch stimmig, harmonisch und funktional ist.“
Auftrag des Leads (V25, Abschnitt `erleben`): vom Tor bis in die Nacht durchgehen, was herausreißt beheben; der Wechsel zwischen Planen und Gehen soll sich anfühlen wie Hineingehen; der
fertige Garten verdient einen Moment, in dem er sich zeigt.

## Was neu ist
- **„Rundgang“:** der fertige Garten zeigt sich. Ein Klick unter dem gewählten Garten (Regal „Gärten“) oder im Fenster „Werkzeuge“, Gruppe „Ansehen“: Das Bild geht über in einen klaren Morgen am
  Tor, man geht hinein, bückt sich zu dem, was blüht, sieht das Stück, das den Garten trägt, das Ganze von oben – erst wie es heute ist, dann
  kommt im selben Bild das Geplante dazu –, die tiefe Sonne, die Lichter, die angehen, und die Nacht darüber – ein Tag in
  rund einer Minute, mit den Geräuschen der Stunde und der leisen Gitarre. Er geht für jeden Entwurf und ohne Entwurf für den Garten von heute. Alle Bedienteile sind weg; eine kleine Leiste kommt mit
  der Maus. Leertaste hält an, Pfeile gehen vor und zurück, Esc beendet ihn: Ansicht, Uhr, Wetter und Musik sind wieder wie vorher.
- **Auch die acht Stile und eigene Ideen** kommen jetzt weich ins Bild wie die zehn fertigen Gärten (vorher stand die Seite kurz still, dann sprang der Garten hinein), und auch unter ihnen steht
  „Rundgang“. Wer schnell zwei Karten antippt, bekommt die zuletzt gewählte.
- Am Ende steht das letzte Bild und fragt: **Hier bleiben** (man sitzt abends am schönsten Platz, die Bedienteile bleiben weg) · **Ein Jahr ansehen** · **Noch einmal** · **Zurück**.
- **„Ein Jahr ansehen“:** derselbe Platz an acht Tagen von der Kirschblüte bis in den Januarschnee, die Kamera steht fast, nur das Jahr geht weiter; am letzten Abend gehen Feuer und Laternen im
  Schnee an – eine halbe Minute.
- **„Als Film sichern“** (**seit V25b abgeschaltet**, `kann` in `gg/gg_film.js`; mit `?filmprobe=1` in der Adresse zum Ausprobieren an, V47; leiser Knopf am Ende des Rundgangs und des Jahres): Der Rundgang läuft noch einmal, so fein wie der Rechner zeichnen kann, und wird Bild für Bild in eine MP4-Datei geschrieben
  (1280 Punkte breit, 30 Bilder je Sekunde, rund 30 MB), mit dem Namen des Gartens am Anfang und den Orten und Uhrzeiten. Zum Verschicken an alle, die keinen Rechner haben, um selbst hindurchzugehen.
  Alles entsteht im eigenen Browser, nichts wird irgendwohin geschickt. Ohne Ton. Kann ein Browser das nicht, fehlt der Knopf.
- **Hineingehen:** Der Weg hinunter in den Garten dauert 1,65 s statt 0,6 s (gleich danach noch einmal: 0,95 s), führt über die Kronen statt hindurch, die Figur geht die letzten Schritte zu ihrem
  Platz, man hört sie auf dem Belag, der dort liegt, und der Klang des Gartens öffnet sich. Ein Klick oder eine Taste beendet es sofort.
- **Gehen statt joggen:** Im Garten, den man plant, geht man die ersten drei Sekunden mit 1,65 m je Sekunde los und kommt erst auf längeren Wegen in den gewohnten Schritt (2,5 m je Sekunde, das sind
  neun Kilometer in der Stunde). Umschalt läuft wie bisher, außerhalb des Planers bleibt alles gleich.
- **Ankommen:** Wer auf der Startseite „Garten planen“ wählt, geht beim ersten Mal vier Sekunden vom Weg durchs offene Tor und über die Brücke herein, man hört die eigenen Schritte, dann erscheint
  der ganze Garten von oben und die Werkzeuge kommen dazu. Ein Klick, eine Taste oder das Mausrad überspringt es. Die Figur wartet dort, wo man
  hereinkam: „Zu Fuß“ geht von da aus weiter.
- **Das Licht, in dem man plant:** Der Planer öffnet im schönsten Licht des Tages statt um 07:30 (flache Sonne, der Rasen ganz im Schatten): Sonne halb hoch und seitlich, am 1. Juni 16:10. Die Uhr des
  Spiels wartet so lange und ist beim Verlassen wie vorher, gespeichert wird sie nicht. Dazu ist das Wetter klar, von oben windstill (das stehende Bild wird dann immer schärfer), zu Fuß mit leichter
  Brise: Mit Internet zeigt das Spiel sonst das echte Wetter jenes Tages, oft ein graues, und kein Test sieht das. Zu Fuß läuft die Zeit im Planer so langsam wie draußen, damit das gewählte Licht bleibt (vorher war es nach
  wenigen Minuten Nacht). Eine selbst gewählte Zeit oder Stimmung gilt, bis man geht; „Zurück zu heute“ führt in dieses Licht zurück.
- **Weiche Übergänge:** Plan und Garten (der Plan hat immer Mittagslicht), Stimmung, Jahres- und Tageszeit, „Bei Tag“ und „Am Abend“ und ein neu gewählter fertiger Garten blenden ineinander. Vorher
  sprang das Bild und zeigte halbfertigen Himmel.
- **Ton von oben:** Im Vogelblick und im Plan war es so laut wie auf der Wiese, und das Ohr saß fest neben dem Pavillon. Jetzt geht es mit der Kamera mit: von oben leiser und dumpfer.
- **Lichter am Abend** gehen nacheinander an, von nah nach fern, das letzte nach rund vier Sekunden (von Hand geschaltet schneller).
- Beim Planen hängt das gelbe Zielzeichen der Aufgaben nicht mehr über dem Nachbarn (`game/quests.js`), und die Zeile „Gerade zu hören“ vergisst nach einem Zeitsprung, wer vorher sang.

## Technik
- `gg/gg_rundgang_rein.js` (GGRUNDREIN, rein, ohne Seite prüfbar): was für den Film was wert ist (`WERT`, `art`), was zusammensteht (`gruppen`), von wo man es am besten sieht (`stand`: Ringe um den
  Platz, freie Sicht, nichts vor der Linse, Gesicht des Hauses, Sonnenstand; `voll`: welcher Teil der Bildbreite von etwas viel Näherem gefüllt ist – Stamm, Busch, Wand neben der Blicklinie), wie die Kamera geht (`bogen`, `ankommen`, `oben`), welche Stunde (`stunden`, `schoenste`), der ganze Tag (`film`),
  das Jahr (`jahr`).
- `gg/gg_rundgang.js` (GGRUNDGANG) liest Häuser, Bäume, kleine Dinge, Entwurf und Pflanzen, fährt die Kamera über `CAMSET.fn`, leiht sich Uhr, Tag, Wetter, Musik und Ansicht und gibt sie zurück.
  Die Figur geht unsichtbar mit, damit Gras, Tiere, Tropfen und Töne dort entstehen, wo man ist. `body[data-rundgang="1"]` blendet alles außer dem Garten aus. Während des Gangs passt die
  Seite die Feinheit des Bildes nur unter dem Übergang an und zielt auf 30 statt 50 Bilder je Sekunde: das Bild ist feiner, die Bewegung langsam.
- `gg/gg_film.js` (GGFILM) und `gg/gg_film_rein.js` (GGFILMREIN): der Film. Die Schleife der Seite (`game/game.js`) zählt solange 1/30 s je gezeichnetem Bild und ruft danach `GGFILM.bild()`; WebCodecs
  (`VideoEncoder`, H.264, sonst VP9) verschlüsselt, der eigene MP4-Behälter schreibt den Index nach vorn. Fremder Code: keiner.
- `render/blende.js` (BLENDE): hält das jetzige Bild auf einer Zeichenfläche über der Ansicht, darunter ändert sich Licht oder Ort, dann blendet es aus, sobald Himmel und Licht fertig sind
  (`DN.ready`) und dem Bild nichts mehr fehlt, dessen Shader-Programm noch entsteht (`PROGRAMME.S.offen`, natur-fluss). `BLENDE.ueber(fn, { ms, min, max, fertig })` für alle, die etwas auf einmal
  ändern. Der Film wartet aus demselben Grund, bevor er ein Bild aufnimmt.
- `gg/gg_hinein.js` (GGHINEIN): Landung (hört auf `gg:flug`, verlängert den Flug, `flug(…, steil)` sucht den Weg ohne Kronen und Häuser), Übergang beim Plan (`vor`), Ankommen am Tor, `senken()` (der
  Vogelblick setzt sich).
- `gg/gg_tageslicht.js` (GGTAGLICHT): das geliehene Licht des Planers; `CLOCK.leihe(true)` in `time/clock.js` hält das Speichern an und lässt die Uhr in Echtzeit gehen; Wetter `planer` in
  `wetter/wx_data.js`. Die Stunde rechnet `GGRUNDREIN.schoenste`: Sonne um 42° hoch und um 38° neben dem Betrachter. Verglichen mit 07:30, 10:15, 17:15, 18:15 (Lauf 51264942852).
- Geänderte gemeinsame Dateien, je wenige Zeilen, markiert `v25-erleben`: `audio/audio.js` und `audio/klang.js` (Ohr mit der Kamera, `audio.ohr()`), `game/camera.js` (`CAMSET.schatten`), `game/game.js`
  (Sonnenschatten folgt der Filmkamera), `time/clock.js` (`leihe`), `wetter/wx_data.js` (`planer`), `gg/gg_ansicht.js` (`vor`, `steht()`, `eigeneKamera`, `steil`), `gg/gg_ansicht_rein.js` (`flug`: fünfter Wert), `gg/gg_rahmen.js`
  (eine Zeile im Start), `gg/gg_sonne.js`, `gg/gg_fertig.js`, `gg/gg_ordnung.js` (Zeile „Rundgang“), `gg/gg_dinge_abend.js` (`dran`), `gg/gg_nutzen.js`, `gg/gg_dinge_kette.js`,
  `gg/gg_ideen.js` (`karteKommt`, Knopf „Rundgang“), `gbau/gb_3d.js` (`steige`: hinter einem gehaltenen Bild in größeren Schritten).
- Auf einer angehaltenen Seite (`window.FREEZE`, alle Browser-Tests) sind Übergänge, Landung und Ankommen aus, damit andere Tests messen wie bisher; der eigene Test schaltet sie ein
  (`BLENDE.S.immer`, `GGHINEIN.S.immer`).

## Kosten
- **Im Stillstand fast nichts:** Vier Takte sehen je Bild nur nach, ob sie dran sind; gezeichnet wird ihretwegen nichts. Keine neue Lampe, kein eigenes Shader-Programm, keine Datei zum Laden.
- **Rundgang:** Der ganze Tag ist nach 91 ms Rechnen fertig, verteilt auf viele Bilder, das längste Stück 24 ms (Prüfrechner, Lauf 51271606919). Unterwegs 412 bis 756 Zeichenaufrufe und 2,3 bis
  3,15 Mio. Dreiecke, vier bis fünf Programme mehr als vorher, weil man nah an Dinge herankommt, die man sonst erst später sieht. Das liegt über dem Ziel für den üblichen Blick (450 Aufrufe,
  2,2 Mio.); der Gang zielt dafür auf 30 statt 50 Bilder je Sekunde und senkt die Feinheit nur unter einem Übergang.
- **Übergänge:** ein Abbild der Ansicht auf einer Zeichenfläche, solange es blendet, danach ist es weg.
- **Film:** kostet nur, wenn man ihn sichert; die Seite zeichnet dann jedes Bild einzeln und so langsam wie nötig.

## Noch offen
- **Der Film ist im Browser noch nie bis zur fertigen Datei gelaufen** (Stand 23.12., 09:50). Im Lauf 51281405407 begann er zu schreiben und meldete keinen Fehler, dann war die Zeit des Tests um. Der Test lässt
  ihn jetzt von der Schleife der Seite selbst schreiben. Ohne Browser ist der ganze Weg einmal durchgespielt: der echte Code von Rundgang und Film mit Ersatz für Seite und Encoder und echten H.264-Bildern. Es kamen
  1849 Bilder in 61,6 s heraus (das Jahr: 989 in 32,9 s), ffprobe liest beide Dateien ohne Fehler, Abbrechen und Verlassen mittendrin räumen auf. Offen bleibt, was nur ein Browser zeigt: sein Encoder und der
  Bildinhalt. Soll der Knopf vorerst weg: in `gg/gg_film.js` `const kann = () => false;`.
- Auf Falkos Laptop ist nichts davon gemessen: Bildrate im Rundgang, Dauer der Landung, der Film mit H.264 (der Browser der Tests schreibt nur VP9), das Warten auf Shader-Programme (im Test-Browser abgeschaltet).
- Der Film hat keinen Ton. Die Geräusche entstehen beim Abspielen der Seite in Echtzeit, der Film aber nicht in Echtzeit – das ginge nur in einem zweiten Durchgang.
- Hohes Gras und Schilf bleiben im Januarschnee grün, das sieht man im Jahr (steht bei `blick`).
- Hat ein Entwurf abends weder Feuer noch Licht, führt der Abend zum Wohnwagen von heute. Schöner wäre dort ein Vorschlag, eine Laterne hinzustellen.

## Für den Lead
- **Neue Namen am Fenster:** BLENDE, GGRUNDREIN, GGRUNDGANG, GGHINEIN, GGTAGLICHT, GGFILM, GGFILMREIN. Alle neuen Zeilen in `viz3/src/modules.txt` und `viz3/shell/parts.txt` stehen beieinander.
- **Wer etwas auf einmal ändert** (Licht, Ort, viele Dinge), nimmt `BLENDE.ueber(fn)` statt eines eigenen Übergangs. Wer im Planer Uhr oder Wetter liest, liest die geliehenen; die des Spiels stehen in
  `GGTAGLICHT.S.vor`.
- **Unter einem fertigen Garten** stehen jetzt vier Knöpfe und ein kleiner („Zum zweiten Platz“ kam aus V25 dazu). Mehr sollte dort nicht hin.
- **Am echten Rechner ansehen:** Startseite, „Garten planen“ (Ankommen am Tor) · ein fertiger Garten, „Rundgang“ bis zum Ende · „Als Film sichern“, die Datei öffnen · „Zu Fuß“ aus dem Vogelblick.

## Tests
- `viz3/test/unit/natur_erleben.test.mjs`: der Tag und das Jahr für alle zehn fertigen Gärten und den Garten von heute – keine Kamera in Haus oder Krone, nie über den Zaun, höchstens 1,7 m je Sekunde
  zu Fuß, die Stunden in ihrer Reihenfolge; der steilere Weg hinunter; das Licht, in dem man plant.
- `viz3/test/unit/natur_erleben_film.test.mjs`: die MP4-Datei wird Kasten für Kasten zurückgelesen (einmal auch mit echtem H.264 gegen ffprobe und ffmpeg geprüft).
- `viz3/test/natur_erleben.py`: `rundgang` (echte Klicks, Bild von jedem Platz, Ende, Zurück, Hierbleiben, Jahr), `mehr` (ein zweiter fertiger Garten, ein Stil-Garten, aus dem Plan heraus gewählt), `film` (die Schleife der Seite schreibt
  die Datei, dann wird sie abgespielt; der Browser der Tests kann nur VP9, H.264 ist erst auf einem echten Rechner zu sehen), `tempo` (erst schlendern, dann gehen), `heute`, `wechsel`, `licht`, `ton` (Pegel an Plan, Vogelblick, Wiese, auf dem Weg
  hinunter), `tag` (Tor am Morgen, Mittag, Abend, Nacht, Regen, Schnee, acht Gäste – Bild und Pegel), `weg` (vom Tor über jeden Weg, bleibt jemand hängen?).
- Geänderte Erwartungen, weil der Planer jetzt eigenes Licht und Wetter hat: `viz3/test/garten_sonne.py` und `viz3/test/natur_stimmung.py`, jeweils nach „Beenden“ – zurück kommen Stunde und Wetter des
  Spiels, nicht die des Planers.
