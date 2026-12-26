# Ein Film vom eigenen Garten und von der eigenen Werkstatt (V48)

> Falko, 26.12.2026, 11:06: „Wie aufwendig ist es später, solche Vorstellungsvideos zu erstellen je fertigen Garten oder Werkstatt und so weiter, gibt es eine Möglichkeit, das direkt im Spiel ohne
> weitere Credits zu erstellen oder aus automatischem Rundgang mit Szenen?“ 11:10: „Und wir können die Filme optional mit Stimme danach auch speichern und z. B. per WhatsApp schicken oder bei
> YouTube hochladen?“ 11:01: „Bitte darauf achten, dass die Hintergrundgeräusche nicht lauter sind als die Stimme.“

Jeder Garten, der im Planer steht, wird auf Knopfdruck ein Film von einer Minute: Der „Rundgang“ ([natur-erleben.md](natur-erleben.md)) sucht die Plätze selbst, Hans sagt, was man sieht, dazu leise
Gitarre, Vögel, Bach, Grillen und Feuer. Er entsteht im Browser und kostet nichts.

## Wo man es findet
- „Was ist neu?“ → „Ein Film von eurem Garten“, oder der Knopf „Rundgang“ unter einem fertigen Garten und im Fenster „Werkzeuge“, Gruppe „Ansehen“.
- In der Leiste unten rechts: die Sprechblase schaltet die Stimme aus und an (der Planer merkt es sich), der Pfeil nach unten führt zum Sichern.
- Am Ende des Rundgangs und des Jahres: „Als Film sichern: mit Stimme · nur Musik · ohne Ton“. Das Schreiben dauert auf Falkos Laptop rund doppelt so lange wie der Film; das Fenster bleibt so lange vorn.

## Die Werkstatt
- Bereich „Werkstatt“ → „Als Film ansehen“, oder „Was ist neu?“ → „Ein Film von eurer Werkstatt“. Es geht mit jeder Halle, jeder Ausstattung und auch mit der eigenen, umgestellten.
- Zwölf Bilder in gut einer Minute: die Halle am Morgen, der Weg des Bretts mit den Leuten bei der Arbeit (Leimen, Pressen, den Block in die Säge heben, Sägen, Planschleifen, Saftrille, Feinschliff, Ölen,
  Verpacken), alles von oben ohne Dach, der Abend. Was in der gezeigten Ausstattung nicht vorkommt, fehlt: Mit der Fräse ersetzt ein eigenes Bild von ihr Trommel und Handfräse.
- `gg/gg_rundgang_werk.js` (GGRUNDWERK) stellt jedes Bild unter dem stehenden Vorgänger auf: „Vom Block zum Brett“ (GGFBLOCK) oder die Fräse (GGFRAESE) springt eine halbe Sekunde vor die Stelle, erst wenn beide
  Leute da sind und arbeiten, wird überblendet. Die Uhr des Rundgangs führt; die Leertaste hält auch die Säge an. Danach stehen Bereich, Dach, Wände, Uhrzeit und Blick wie zuvor.
  `gg/gg_rundgang_werk_rein.js` (ohne Browser geprüft): welche Sekunden welcher Stelle, die Kameras rund um die Halle.
- Wer arbeitet, behält seinen Kopf im Bild (`kopfHoch` in `gg/gg_fertigung_block.js`): Im Fenster „Vom Block zum Brett“ liegt unten die Leiste, dort sitzt die Arbeit höher; im Film ist da nichts, also
  schaut die Kamera ein wenig hinauf und öffnet sich, was dann noch fehlt. Nahaufnahmen der Hände bleiben welche.
- Test: `viz3/test/natur_film_werk.py` (ein echter Klick, jede Stelle, Ton, Pause, Ende, die Fräse), `viz3/test/unit/natur_film_werk.test.mjs`.

## Was gesagt wird
- `gg/gg_film_ton_rein.js` (GGFILMTONREIN, ohne Browser geprüft) wählt zu jedem Bild einen Satz aus 65 fertigen: den Namen des Gartens (elf fertige Gärten haben einen eigenen Satz, ein eigener Entwurf
  heißt „Herein in den Garten“), was dort steht (Hängematte, langer Tisch, Teich, Bach, Hochbeet, Rosenbogen, Sauna, Glashaus, Werkstatt …), das Licht, das Feuer, die Sterne. Kein Satz kommt zweimal,
  keiner läuft über sein Bild hinaus, zwischen zweien ist mindestens eine halbe Sekunde Luft. Passt keiner, sagt Hans nichts.
- Steht nur der Garten von heute da, verspricht er nichts („So ist es heute“).
- Die Sätze sind einmal aufgenommen (`tools/film/rundgang_ton.py`, Datei `viz3/extra/natur-film/dist/film/ton/stimme.mp3` mit den Zeiten in `stimme.json`): 28 neue und 37 aus den drei Filmen von V47.

## Ton
- `gg/gg_film_ton.js` (GGFILMTON): für den Film wird alles in einem Zug gemischt (`OfflineAudioContext`, 0,7 s für eine Minute) und mit dem AAC-Encoder des Browsers geschrieben; `gg/gg_film_rein.js` legt
  die Tonspur zwischen die Bilder. Ist der Encoder nicht da, wird der Film stumm, und die Seite sagt es.
- **Die Stimme steht mindestens 20 dB über allem anderen** (gemessen an elf Sätzen im Abendgarten: 20 bis 30 dB). Musik und Garten gehen vor jedem Satz herunter und kommen danach zurück. Während man selbst
  hindurchgeht, macht dasselbe `audio.platz` für Vögel, Wind, Schritte und Musik des Spiels.
- Nichts wird vorher geladen: 3 MB, wenn jemand den Rundgang mit Stimme beginnt oder einen Film sichert.

## Bild
- 1280 × 720 (16:9), die Mitte dessen, was das Fenster zeigt: so zeigen es YouTube, WhatsApp und jeder Fernseher ohne Balken.
- Was man in der Hand trägt, ist im Rundgang nicht im Bild (auf Falkos Laptop hing sein Brett in jedem Bild).

## Weitergeben
- WhatsApp: als „Dokument“ schicken, dann bleibt die Schärfe. YouTube: nur privat oder nicht gelistet und mit „elevenlabs.io“ im Titel (freies Kontingent der Stimme, nicht für Werbung). Mit „nur Musik“ gilt
  das nicht; die Musik „Fresh Air“ (Kevin MacLeod, CC BY 4.0) nennt der Film selbst in seinem letzten Bild.

## Quellen
- Stimme „Hans“, ElevenLabs, freies Monatskontingent. Musik: Kevin MacLeod, „Fresh Air“ (incompetech.com), CC BY 4.0. Vögel, Grillen, Feuer, Bach: aus dem Klang des Gartens (`docs/features/natur-klang.md`).

## Nebenbei behoben (V48)
Was beim genauen Hinschauen auf Falkos Laptop und in den Filmen auffiel (26.12.2026, 11:34: „… wenn du Fehler oder Unstimmigkeiten am Planer bemerkst, dann bitte ausbessern, gern auch genauer hinschauen“):
- Was man in der Hand trägt, hing in Vogelblick, Werkstatt und Rundgang im Bild (`game/play.js`: gezeichnet nur zu Fuß).
- Der Berater sagte dieselbe Sache bis zu zwölfmal. Jetzt steht sie einmal da, die Orte dahinter zum Anklicken (`gbau/gb_hinweis_rein.js`); die Zahl oben zählt Sachen. Bei Pflanzen fehlte das „Warum?“.
- „Vom Hof“ schaut an einem Baum des Entwurfs vorbei (`drehe` in `gg/gg_werkbereich.js`).
- „Vom Block zum Brett“ ließ Dach und Wände einer Halle zu, wenn der Film nicht aus dem Bereich „Werkstatt“ begann, und das Blatt der Werkstatt lag darüber.
- Die zwei Pflanzlöcher von heute ragten durch eine Boule-Bahn oder Terrasse (`GRABEN`, `GBSTRAUCH.erde`).
- Eine harte Linie auf dem Kies der Boule-Bahn wanderte mit dem Blick mit: der weiche Bodenschatten, einen Zentimeter unter dem Kies, wird mit einem Versatz zum Auge gezeichnet und kam ab dreieinhalb Metern
  davor zum Vorschein. Unter einem Boden des Dings selbst wird er jetzt nicht mehr gebaut (`flur` in `gbau/gb_echt_rein.js`; betrifft auch Sandkasten, Veranda, Hangterrasse, Frühbeet).
- „Was ist neu?“ passt in ein 548 Punkte niedriges Fenster; Meldungen liegen über der Schnellleiste.
- **Kein Ast mehr im Haus:** Die Garage neben der neuen Halle steht unter dem Kirschbaum; seine untersten Zweige kamen durch das Blech und hingen vor dem Öltisch. Laub, Äste und ihr Schatten bleiben jetzt aus
  jedem Haus heraus, eine Handbreit vor der Wand und über dem Dach, so wie man sie wegsägen würde (`gg/gg_kronen.js` sagt welche Häuser, `garden/baum_raum_rein.js` rechnet, `garden/baum_licht.js` RAUM zeichnet;
  gerechnet nur, wenn sich etwas ändert). Ein Baum, der im Haus steht, der Zitronenbaum in der Orangerie, behält alles, ebenso Kletterpflanzen und Sträucher.
- In der geöffneten Garage hingen Rost, Laufspuren und Spinnweben ihrer Wände in der Luft (`GARAGE.offen` nimmt sie mit).
- Ein Rechteck Licht vom Unterstand lag auf dem Rasen vor jeder neuen Halle, obwohl der Unterstand weg war (`drinnen/raeume_heute.js`).
- Holzfasern an den Kanten ausgeblendeter Pfosten standen als dünne Linien vor dem Trommelschleifer (`render/nah.js`).
- Die alten Apfelbäume standen auf einem grauen Teller; er liegt jetzt unter dem Rasen (`garden/trees.js`).
- Ein Klick auf den Film, während die Halle noch aufgestellt wird, tat nichts; jetzt wartet er, bis sie steht.

## Nebenbei behoben (V49)
Danach jede Werkstatt und jeden fertigen Garten einmal von Anfang bis Ende angesehen:
- **Halle mit Giebeldach: geleimt wurde auf dem falschen Tisch.** Der Film suchte den Leimplatz beim nächsten Tisch an der Säge und nahm den, auf dem die Platten liegen; darin stand dann der Leimtisch, Platte, Leim und Rolle
  steckten unsichtbar in der Tischplatte (seit V44). `FPLATZ.suche` nimmt jetzt das richtige Ding, wo immer es steht; der Ersatz (Tisch, Trockenregal) gilt nur, wo es nichts Besseres gibt. Dasselbe beim Ölplatz mit Fräse.
  Gemessen wird ein Platz nach dem Schritt, für den er aufgestellt ist. Test: `fert_werkstatt.test.mjs`, „der Film findet jeden Platz an dem Ding …“, 19 Aufstellungen.
- **Klein anfangen:** Der Film vom Ölen zeigte die Blechwand der Garage. Sie öffnet sich jetzt immer, wenn ein Platz der Geschichte in ihr liegt, auch ohne Halle; von oben ist auch das Dach des Unterstands ab (`'alt'` in `GGWERK.oeffneDach`).
- **L-Form, Offene Scheune:** Türrahmen und Torblatt der Garage standen vor dem Auge. Ihr Gerüst tritt jetzt zurück wie das der Hallen (`GARAGE.gestell`, `pfostenDavor` in `gg/gg_fertigung_halle.js`), ebenso ein Regal direkt neben dem Auge. Nach dem
  Film steht alles wieder da, auch wenn man ihn mitten in so einem Bild schließt.
- Wer schnell vorspringt, bekam die Wände zurück: Die Blende, die den vorigen Schritt schließt, kam erst danach. Der Film sagt es jetzt in jedem Bild (`dach` in `gg/gg_rundgang_werk.js`); von oben begonnen, hat die Halle in seinem ersten Bild ihr Dach.
- Niemand ohne Kopf, zweiter Teil: Bei Leimen, V-Nut, Block, Sägen und Saftrille hält das Auge im Film einen Abstand ein (`fern`, Meter; `S.fern` in `gg/gg_fertigung_block.js`).
- Rundgang im Garten: Kein Zweig mehr direkt vor der Linse, wenn man zu Fuß unterwegs ist (`BAUMLICHT.BLICK`); um Hohes wie das Baumhaus geht der Weg weiter herum und schaut höher (stand unter seiner Treppe).
- Die Karte in „Was ist neu?“ zeigt die Leute mit Kopf, auch in einem niedrigen Fenster.
- Hallenplan in einem schmalen Fenster (Falkos Laptop mit Zoom, 1036 × 548): Die Leiste der Ansichten lag unter dem Plan, die Halle rutschte unten aus dem Bild. Beide stehen jetzt daneben (`gg/gg_fenster.js`, `hin` in `gg/gg_werkbereich.js`).

## Offen
- Hans kennt nur, was er einmal gesagt hat: neue Dinge im Katalog brauchen einen neuen Satz (oder er schweigt dort).
