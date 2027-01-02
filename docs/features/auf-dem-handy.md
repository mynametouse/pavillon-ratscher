# Falkos Garten auf dem Handy (V60)

> Falko, 30.12.2026, 0:54: „Arbeite parallel auch an ein vollständigen Version die fürs Handy geeignet ist z.b. für iPhone 12mini“

Dieselbe Adresse, derselbe Garten: planen, Plan, 3D, Werkstatt, Filme, hindurchgehen, selbst sägen – alles mit dem Finger. Gemessen wird am iPhone 12 mini (375 × 629 Punkte im Browser, 740 × 331 quer). Der Laptop behält seine Ansicht.
(Das Handy *im Spiel* ist etwas anderes: `docs/features/handy.md`.)

## Wer entscheidet, was ein Handy ist

`boot/geraet.js` (`GERAET.finger`, `GERAET.handy`) läuft vor allem anderen: kein Zeiger, nur Finger → `<html data-finger="an" data-look="ruhig">`, unter 600 Punkten Breite dazu `data-handy`. Ein Laptop mit Touchscreen bleibt ein Laptop. Der allgemeine Planer setzt dieselben Zeichen im Kopf seiner Seite.

## Was dann anders ist

| Thema | Auf dem Handy | Wo |
|---|---|---|
| Worte | tippen statt klicken, in jedem Satz, wie er kommt; was eine Taste tut, wird ein Knopf | `grund/sprache/finger.js` (`FINGERWORT`, vom allgemeinen Planer), `gg/gg_finger.js` (`GGFINGER`) |
| Leiste oben | wird in Stufen enger, bis alles hineinpasst | `gg_rahmen.js` `engen()`, `shell/css/ruhig.css`, `handy.css` (e15, e16) |
| Fenster | so breit wie das Bild, mit einem Tipp zu; **eines auf einmal**: Was aufgeht, schließt das vorige (`fest: true` bleibt) | `gg_fenster_rein.js` `weicht(…, schmal)` |
| Werkstatt | ein Blatt von unten, sein Kopf ist der Griff (halb, ganz, nur der Kopf), das Bild rückt darüber | `gg/gg_blatt.js` (`GGBLATT`) |
| Zu Fuß, Genießen | ein Kreis links zum Gehen, wischen schaut, tippen benutzt; „Aufstehen“, „Ablegen“, „Anderes Licht“ als Knöpfe | `gg_geniessen.js`, `handy.css` |
| Spiele (Boule, Schaukel, Seilbahn, Katapult) | die Tasten als Knöpfe rechts, gehalten so lange der Finger liegt | `gg_spass.js` `leiste()`, je Spiel `finger: () => [[Wort, Taste, halten?]]` |
| Selbst Hand anlegen | der Finger zeigt, solange er liegt, **loslassen ist der Klick**; Bohren, Schrauben, Nageln: halten; Sägen: vor und zurück. Das Werkzeug steht eine Daumenbreite über dem Finger | `gg_selbst.js` |
| Aufbau ansehen, zu Fuß mitbauen | Leiste in zwei Zeilen, Karte eingeklappt, „Drücken“ bei den Geschicklichkeiten | `handy.css`, `gg_schau_leben.js` |
| Speicher: Bilder | komprimiert auf die Grafik, die Kopien im Speicher der Seite gehen 6 s danach weg, geladene Dateien auch | `core/assets.js` (`TEX2.leicht`) |
| Speicher: Netze | Farben, Richtungen, Bildorte gehen 6 s nach dem Hochladen weg, die Ecken nur dort, wo kein Tipp sie sucht. Wer doch fragt, bekommt sie von der Grafikkarte zurück, auf die letzte Stelle | `core/netz_leicht.js` (`NETZLEICHT`) |
| Speicher: Gezeichnetes | Schilder, Maserungen, verkleinerte Fotos hängen nach dem Hochladen nur noch an einem Faden (`WeakRef`): Wer weiter daran malt, hält sie in der Hand, was niemand hält, räumt der Browser weg. Danach gefragt, kommt es Punkt für Punkt von der Grafikkarte zurück | `core/netz_leicht.js` (`S.bilder`) |
| Absturz der Grafik | die einfache Ansicht, nach zwei Abstürzen einfache Bilder, in Worten fürs Handy | `boot/ohne_3d.js` |
| Safari schließt die Seite, weil der Speicher nicht reicht | Die Seite notiert alle vier Sekunden, dass sie da ist, und nimmt die Notiz zurück, wenn man geht. Steht sie noch, frisch, dann kommt der Garten in der einfachen Ansicht mit Bildern in Viertelgröße wieder, sagt warum und bietet „Volle Ansicht versuchen“ an | `boot/ohne_3d.js` (`S.abbruch`) |
| Verlorenes Bild (Handy war lange weg) | die Seite lädt neu, denn die Kopien sind weg | `core/netz_leicht.js` |
| Home-Bildschirm | Zeichen und Name, startet wie eine App; ein Tipp sagt es, sobald etwas im Garten steht | `gg/gg_handylink.js`, `extra/handy/dist/`, `deploy_site.py` |

**Warum der Home-Bildschirm wichtig ist:** Safari löscht, was eine Seite gespeichert hat, nach sieben Tagen Benutzung ohne einen Besuch dieser Seite. Eine Seite auf dem Home-Bildschirm zählt ihre eigenen Tage, dort bleiben die Entwürfe (webkit.org, „Full Third-Party Cookie Blocking and More“, 24.3.2020).

**Der Weg aufs Handy vom Laptop:** „Was ist neu?“ oder Suche „Handy“ → ein Code für die Kamera. Er ist einmal erzeugt und zurückgelesen, `test/unit/handylink.test.mjs` hält ihn fest.

## Ohne Netz (V62)

Wer mit dem Handy plant, steht im Garten, und dort ist das Netz dünn. Darum legt sich der Garten auf das Gerät und öffnet sich danach auch ohne Empfang, mit allem, was geplant ist.

| Teil | Aufgabe |
|---|---|
| `gg/gg_ohne_netz.js` (`GGOHNENETZ`) | nur auf Handy und Tablet, nie am Laptop, nie im allgemeinen Planer. Zwanzig Sekunden nach dem Start gibt es dem Helfer, was die Seite geladen hat, acht Dateien auf einmal, dazu Programmteile, Vorlagenfotos, Pflanzendaten und Wetter, auch wenn sie noch niemand gebraucht hat. Später kommt dazu, was man inzwischen geöffnet hat |
| `viz3/extra/ohne-netz/dist/sw.js` | der Helfer neben der Seite (Service Worker). Er bewahrt jede Datei unter ihrer Prüfsumme auf und gibt sie nur heraus, wenn die Prüfsumme noch gilt |
| `tools/site/dateien.py` → `dateien.txt` | die Liste aller Dateien mit ihren Prüfsummen (wie Git sie rechnet). `live.yml` schreibt sie bei jedem Veröffentlichen |

**So bleibt es ehrlich und aktuell:**

- Mit Netz kommt die Seite immer aus dem Netz. Eine neue Fassung ist also sofort da; nur Dateien, die sich nicht geändert haben, kommen vom Gerät, und das ist schneller als jede Leitung.
- Antwortet vier Sekunden lang nichts, öffnet sich die Fassung, die auf dem Gerät liegt. Ein Satz sagt es.
- Eine neue Fassung ersetzt die alte erst, wenn sie ganz da ist. Bis dahin öffnet sich ohne Netz die vorige, nie ein halber Garten.
- Nichts darf zwischen Seite und Netz stehen: Geht beim Helfer etwas schief, geht die Anfrage hinaus, als gäbe es ihn nicht. `…/planer/`, `…/status/`, Filme und alles mit Fragezeichen in der Adresse fasst er nicht an.
- Erstes Öffnen rund 85 MB, darum der Rat „im WLAN“. `?ohnenetz=0` wirft alles weg, `?ohnenetz=1` schaltet es auch am Laptop ein (zum Prüfen).

Ohne Netz fehlen die langen Filme, die Stimmen der Leute und was man noch nie geöffnet hat.

**Prüfen:** `node --test viz3/test/unit/ohne_netz.test.mjs` (der Helfer gegen ein nachgestelltes Netz: keins, ein langsames, eine neue Fassung, eine falsche Prüfsumme), `natur_handy:ohnenetz` (der Server wird abgeschaltet, der Garten öffnet sich mit dem Hochbeet von vorhin), und der iPhone-Simulator geht auf `handy/<n>` eine dritte Runde ohne Netz.

## Die leichte Fassung (V63)

> Falko, 30.12.2026, 10:30: „Läuft es am Handy gut? Bitte soweit es geht selbst prüfen! Ggf. eigene Handy Version bauen soweit wie nötig.“

Dieselbe Adresse, derselbe Garten, aber auf Handy und Tablet mit deutlich weniger Speicher (`GERAET.leicht`; `?leicht=0` schaltet es ab, `?leicht=1` am Laptop ein). Safari schließt eine Seite auf dem iPhone bei etwa 1,5 GB, und der Garten kam beim Laden in Apples Simulator auf 1,4.

| Was | Vorher | Auf dem Handy jetzt | Wo |
|---|---|---|---|
| **Töne** | mit dem ersten Tipp alle Aufnahmen und alle Sätze der Nachbarn ausgepackt: 149 MB | Schritte und Türen gleich, Vögel, Wind, Maschinen, Eule erst, wenn sie zu hören sind, ein Satz, wenn ihn jemand sagt, alles halb so fein: 19 MB | `audio/ton_lager.js` |
| **Zahlenreihen auf der Grafikkarte** | vier Byte je Zahl | Richtungen und Farben ein Byte, Bildorte zwei. three.js merkt nichts davon: `bufferData` wartet einen Moment, bis die Reihe sagt, wovon sie erzählt, `vertexAttribPointer` nennt die wahre Form | `core/netz_schmal.js`, `netz_leicht.js` |
| **Ecken großer Netze** | blieben in der Seite, damit ein Tipp sie findet | gehen auch, ein Strahl holt sie für zwanzig Sekunden zurück | `core/netz_leicht.js` |
| **Was noch niemand gesehen hat** (der große Pavillon, das Innere der Häuser) | vier Byte je Zahl | schläft auf der Hälfte, bis es jemand braucht. Wer die alte Reihe noch in der Hand hält, bekommt genau die zurück (`WeakRef`), nichts Geschriebenes geht verloren | `netz_leicht.js` `rundgang()` |
| **Bilder** | Blätter der Stauden, Bodenbild, Spiegelungen, Körnung des Bodens in voller Größe | halb so breit und hoch, die Maske des Bodens in 16 Bit | `gb_staude.js`, `garden/env.js`, `core/detail.js` |
| **Helfer neben der Seite** | Staudenmaler (40 MB), Autobauer, Entwurfszeichner blieben | gehen heim, wenn nichts bestellt ist | `gb_staude.js`, `vk_werk.js`, `gb_entwurf.js` |
| **Text der Shader** | lag je Programm in Seite und Grafik | geht, sobald das Programm verbunden ist; übrig bleiben die Namen seiner Bilder (`GLCHECK` zählt sie) | `netz_leicht.js` |
| **Dorfanger** 250 m entfernt | drei Linden mit 79.000 Ecken | fehlt auf dem Handy | `world/dorfkern.js`, `village_props.js` |

**Für alle Geräte:** Das Programm ist auf der Website eine eigene Datei, `programm/<Prüfsumme>.js` (`viz3/deploy_site.py`). In die Seite geschrieben lagen seine 19 MB in Safari dreimal im Speicher: als Datei der Seite, als Text zwischen den Marken, als Programm. Als Datei aus lauter einfachen Buchstaben läuft es ohne Kopie, und Chrome hebt die übersetzte Fassung für den nächsten Besuch auf. Das Programm der vorigen Version bleibt bis zur nächsten liegen, weil ein Browser die alte Seite noch zehn Minuten kennen darf; fehlt es doch, lädt die Seite einmal neu. `tools/site/wie_live.sh <Ordner>` macht aus einem Build dieselbe Form (Simulator, `natur_handy:ohnenetz`).

**Dabei gefunden und behoben:**

- Bisher standen die Bäume auf dem Handy anders gedreht als am Laptop. Das Bodenbild ist dort kleiner, zog darum weniger Zufallszahlen, und alles danach Gebaute rückte in der Reihe vor. Jetzt zählt jedes Gerät gleich weit (`garden/env.js` `ZAEHL`, `rnd.vor`).
- Nach einem Absturz der Grafik mitten im Laden kam die Seite nicht wieder: Wer noch Dateien zählte, überschrieb die Meldung, und der zweite Satz fand seinen Platz nicht mehr (`boot/ohne_3d.js`).

**Prüfen:** `unit/netz_schmal`, `unit/ton_lager`, `unit/site_programm`, `natur_handy:speicher`. Messen: ein Push auf `handy/<n>`; im Chrome-Profil `NETZLEICHT.S` (`eng`, `schlaf`, `texte`, `bilder`), `GAME.audio.lager()`.

## Der Speicher, gemessen

Ein iPhone 12 mini hat 4 GB, Safari schließt eine Seite schon deutlich darunter. Gezählt im Handy-Profil, gleich nach dem Laden, ohne die Grafikkarte:

| | vorher | jetzt |
|---|---|---|
| Programmtext | 59 MB | 30 MB (fertig verkleinert 38 → 19): 48 Striche und Anführungszeichen in Mustern machten jeden Buchstaben zwei Byte breit, `build.py` `schmal` |
| Zahlenlisten, aus denen die Kleinigkeiten der Häuser gebaut wurden | 38 MB | 0, `details_haus2_netz.js` `netze(true)` |
| Bilder der Modelle, noch einmal als Text | 17 MB | 0, `core/assets.js` |
| Zahlenreihen der Netze und anderes | 356 MB | rund 250 MB |
| gezeichnete Bilder (in Safari liegen sie doppelt) | 124 MB | rund 35 MB |

Mit der leichten Fassung (V63), gleicher Aufbau, zwei Minuten nach dem Start:

| | V62 | V63 |
|---|---|---|
| Zahlenreihen in der Seite | 250 MB | 149 MB |
| Seite zusammen (lesbares Programm) | 395 MB | 300 MB |
| Grafikkarte, Bilder | 318 MB | 205 MB |
| Grafikkarte, Netze | 128 MB | 92 MB |
| Töne nach dem ersten Tipp | 149 MB | 19 MB |

Die ersten beiden der oberen Tabelle gelten auch am Laptop. Woraus Safaris Speicher besteht, schreibt der Simulator mit: `anteile.txt`, `leistung.log`, `haufen.txt` (siehe „Prüfen“).

## In Portionen (V64)

In Apples Simulator ging das 3D-Bild beim Laden und beim Losgehen immer wieder weg. Es war kein Absturz und kein Speichermangel. Safaris eigenes Protokoll nennt den Grund: `GPUProcess … became unresponsive, terminating it`. Antwortet der Prozess, der zeichnet, 15 Sekunden lang nicht, beendet Safari ihn (gemessen am 30.12.2026, Läufe handy/16 und handy/17: zwischen zwei Abbrüchen liegen genau 15,0 Sekunden). Der Garten hatte ihm alles auf einmal gegeben: 430 Netze, 260 Bilder, hundert Programme, die erst beim ersten Zeichnen fertig werden, die Schatten, und danach dasselbe Bild bis zu sechsmal, um zu messen, wie schnell das Gerät ist. Ein iPhone ist schneller als die Rechner von GitHub, aber ein warmes mit leerem Akku ist auch langsam, und die Grenze ist dieselbe.

- `boot/laden_portion.js` (PORTION), auf jedem Gerät ohne Maus: Das erste Bild entsteht mit je 24 Dingen, danach wartet die Seite, ohne stillzustehen, bis sie gezeichnet sind (`abwarten`, eine Marke in der Reihe der Grafik). Auch die Bilder gehen so hoch.
- Handy und Tablet beginnen mit der Stufe „schnell“ und werden nicht mehr gemessen. Wer im Menü eine andere wählt, behält sie.
- **Regel für neue Module:** Auf dem Handy nie viel auf einmal an die Grafik geben, und nie in einer Schleife auf sie warten (`readPixels`, `finish`). `await PORTION.abwarten(gl)` zwischen zwei großen Schritten.
- **Bilder zurücklesen, ohne zu warten:** `core/bild_lesen.js` `leseSpaeter(ziel, x, y, b, h, px)` und `kleinSpaeter(textur, n)` geben ein Versprechen zurück. Das gewöhnliche `readRenderTargetPixels` hält die Seite an, bis alles Bestellte gezeichnet ist: Im Simulator (handy/18) warteten so die Bilder der Werkzeugleiste beim ersten Losgehen 1,7 + 2,6 + 1,0 Sekunden, einmal 15, und das 3D-Bild war weg. Diese Bilder entstehen im Gartenmodus jetzt gar nicht mehr, dort sieht man die Leiste nicht. Ebenso die Laubfarbe der Sträucher (`bewuchs/bw_strauch.js`), deren Bild auf dem Handy nur noch auf der Grafikkarte liegt (`NETZLEICHT.fort(source)`).

## Regeln für neue Module

1. Sätze so schreiben, dass sie für Hand und Maus passen: „Ziehen verschiebt, „Rückgängig“ nimmt es zurück“ statt „mit der Maus … Strg+Z“. „Klick“ und „anklicken“ werden von selbst zu „tippen“, Tasten nicht.
2. Braucht es zwei Fassungen, beide ausschreiben: `GGFINGER.an() ? 'a' : 'b'`. Keine Ersetzung zur Laufzeit, sonst fehlt der Satz im Englischen.
3. Nichts nur auf einer Taste: Wer zu Fuß eine Taste benutzt, gibt `finger` mit oder zeigt einen Knopf (`GGFINGER.druecke(k)`, `GGFINGER.halte(k, an)`).
4. Fenster über `GG.melde` anmelden, dann gilt „eines auf einmal“ und Schließen mit einem Tipp.
5. Eine Leinwand, die nur einmal bemalt wird, in keiner Variablen des Moduls behalten: Ihre Textur genügt, und nur dann kann sie gehen.
6. Zahlenreihen eines Netzes am Netz selbst holen (`geometry.attributes.x.array`), nicht nebenher aufheben: Eine zweite Stelle, die sie festhält, hält sie im Speicher. Listen, aus denen gebaut wurde, danach leeren.
7. Wer auf einem Gerät weniger baut, zieht trotzdem gleich viele Zufallszahlen (`rnd.vor(n)`), sonst steht dort ein anderer Garten.
8. Richtungen, Farben mit drei Werten und Bildorte kommen auf dem Handy gerundet an (ein Viertelgrad, ein 255stel, ein 65535stel). Wer in einer Farbe mehr versteckt als eine Farbe, nimmt vier Werte oder einen eigenen Namen.
9. Ein Helfer (Worker) mit eigenen Bildern oder Netzen geht auf dem Handy heim, wenn er nichts zu tun hat.
10. `:root[data-hand="finger"]` heißt: Hier hat jemand nur Finger. `:root[data-finger="an"]` heißt nur, dass die Seite Finger versteht; im allgemeinen Planer steht das auch am Laptop da.
11. Ein Hinweis (`toast`), der gelesen werden soll, steht mindestens sechs Sekunden. Kürzere fallen weg, wenn gerade ein wichtiger steht.
12. **Nichts, was von selbst kommt, liegt auf einem Knopf** (V66). Eine Meldung (`.toast`) steht unter der eingeklappten Bibliothek und, wenn sie offen ist, über deren unteren Karten; ein Tipp, der von keinem Fenster spricht, wartet, bis keines offen ist (`gg_einf.js` `voll()`). Ein Tippen auf eine Meldung schließt sie: Lag sie auf „Bibliothek“, brauchte es drei Tipper, bis das Regal aufging. Geprüft in `natur_handy:vorlage`.
13. **Nichts mit der Datenbank anfangen, während die Seite geht** (V69b). Beginnt ein Vorgang der IndexedDB in `pagehide` oder sofort bei `visibilitychange` → `hidden`, behält Safari die verlassene Seite mit dem offenen Vorgang, und jede nächste Seite wartet für immer auf ihn: „Meine Gärten“ blieb nach dem ersten Garten weiß. Gesichert wird laufend (`laden.js`, alle drei Sekunden), beim Wegsehen 250 ms später. Und wer auf eine Antwort der Datenbank wartet, wartet höchstens zehn Sekunden (`ablage.js` `GEDULD`), die Startseite zeigt sich nach vier auch ohne sie (`gaerten.js` `STUMM`).
14. **Eine Zeichnung aus vielen Teilen (SVG) steht am Handy als kleines Foto da** (V69b, `grund/entwurf_ein.js` `stempel`). Safari zeichnet jedes Blatt neu, sobald die Umgebung neu gezeichnet wird; sechzehn Pläne mit je 1.300 Teilen hielten den Prozess, der zeichnet, eine halbe Minute auf.
15. **WebAssembly am Handy ohne geteilten Speicher** (V70). Für einen Speicher, den sich mehrere Fäden teilen könnten, legt Safari alles, was er je werden darf, sofort und am Stück beiseite, bei der üblichen Laufzeit der Bilderkennung vier Gigabyte. Neben einem ganzen Garten gibt es die nicht mehr (gemessen: 512 MB gehen, 4 GB nicht), und das Fenster sagte „Ausschneiden geht in diesem Browser nicht“. Jetzt nimmt sie am Handy die letzte Laufzeit ohne Fäden (ONNX Runtime 1.18.0, `blick/ort-still-*`, `grund/lazy/ideen.js` `still`), deren Speicher mitwächst; sie sagt dasselbe und braucht gleich lang. Andere Browser nehmen sie, wenn die gewöhnliche nicht anläuft.
16. **Was Stück für Stück in ein größeres Bild auf der Grafikkarte geht, wird nachgesehen** (2.1.2027, `core/bild_da.js`). Der Boden hat sieben Schichten (Rasen, Kies, Straße …) in einem Bild, die Blätter der Stauden liegen auf einem gemeinsamen Blatt, und beides kommt in einzelnen Stücken. In Apples Simulator lagen danach die ersten Stücke oft leer auf der Karte, manche nur halb: Der eigene Rasen war in elf von siebzehn Gärten schwarz, in fünf von fünfzehn fehlten Blätter. Ein Bild, das als Ganzes hinaufgeht, kam immer an (über 2.000 gezählt). Das Bild vorher einmal ganz zu füllen oder zu warten (`gl.finish`) half nicht zuverlässig. Jetzt fragt `BILDDA.fehlt(textur, punkte)` die Karte, ohne die Seite anzuhalten, und was leer ist, geht noch einmal hinauf: In vierzehn von vierzehn Ladungen war danach alles da, in zwölf davon hatte zuerst etwas gefehlt. Wer Ähnliches baut, macht es genauso. Chrome und WebKit auf Linux zeigen den Fehler nie, deshalb hat ihn kein Test gefunden; jetzt wirft `planer_bild_da` die ersten Stücke mit Absicht weg, `planer_erprobung:handy` sieht nach, was auf der Karte liegt (`SCHICHTEN`), und `handy/probe-bild-<n>` fragt Safari selbst. Ob echte iPhones dasselbe tun, ist noch nicht gemessen.
17. **Was in einem eigenen Fenster aufgeht, ist am Handy eine Seite zum Lesen** (2.1.2027). Ein Fenster, das `window.open('')` öffnet, ist in Safari und Chrome 980 Punkte breit, solange seine Seite nichts anderes sagt. Listen und Blätter kommen darum aus `GBBLATT.seite` oder `GBBLATT.text` (`gbau/gb_blatt.js`): Breite des Geräts, 15 Punkte große Schrift, unten „Zurück“ und „Drucken“. Ganze Blätter A4 (Gartenplan, Bauheft, Bautagebuch) bekommen `zoom:var(--gp-z,1)` mit `GBBLATT.zoom` und `GBBLATT.passend`. Gemessen und gedruckt wird immer das Papier, nicht der Schirm: Wer eine Schriftgröße nach der Höhe eines Blattes sucht, schaltet die Regeln fürs Handy so lange ab (`GGWOBLATT.passe`, Klasse `mass`).
18. **Ob gepackte Bilder heil ankommen, wird beim Start einmal gefragt** (2.1.2027, `core/bild_da.js` `etc2()`). In Apples Simulator sahen Steine, Holz, Putz und Dächer aus der Nähe richtig aus und waren ab wenigen Metern schwarz, die Kleidung war buntes Rauschen. Gemessen mit `handy/probe-bild`, Frage 17, an Bildern, deren Stufen jede ein eigenes Grau haben: Im Format ETC2 ist dort die größte Stufe falsch und jede kleinere leer. Im Format ASTC ist alles heil, nur Farbbilder (sRGB) verlieren auch dort jede Stufe außer der größten. Ungepackt ist alles heil. Ob ein echtes iPhone das auch tut, hat niemand gesehen; darum schickt die Seite vor dem ersten echten Bild ein solches Probebild hinauf und sieht nach. Kommt es nicht heil an, gehen die Farben ungepackt hinauf (23 Bilder, am Handy 28 MB mehr). Zwei Umwege haben dahin geführt: Die Fragen vor 14 hatten das Format vorgegeben (`?tex2fmt=astc`) und konnten es nicht sehen, und ein weißes Probebild hielt „größte Stufe falsch“ für „lässt sich nicht sagen“.
19. **Wer einen zu alten Browser hat, liest das** (2.1.2027, `viz3/planer/zu_alt.js`). Ein iPhone oder iPad unter iOS 16.4, Safari unter 16.4 und Chrome von 2022 können das Programm des Planers nicht einmal lesen: Die Seite blieb leer, ohne ein Wort. Jetzt steht ganz vorn in jeder Seite des Planers und auf der ersten Seite des Tests ein kleines Skript in der Sprache von 2012. Es fragt nicht nach der Version, sondern nach dem, was fehlt, und sagt dann, was hilft: am iPhone das Softwareupdate oder ein anderes Gerät, am Mac Chrome oder Firefox, sonst ein neuerer Browser. Wer etwas benutzt, das noch jünger ist, trägt es dort ein oder baut einen Ausweg.
20. **Vollbild ist am iPhone ein Wisch** (2.1.2027, `grund/vollbild/`, `VOLLBILD`). Falko, 11:04: „… dann fehlt mir ein Vollbild-Button, denn dann ist fast der halbe Bildschirm voll mit meinen Browser-Tabs“. Quer mit mehreren Tabs nehmen die Leisten von Safari 110 von 375 Punkten. Apple gibt am iPhone keiner Seite das Vollbild, nur Filmen (WebKit 206854, offen bis iOS 27). Aber Safari räumt seine Leisten weg, sobald ein Finger eine Seite rollt. Darum macht `VOLLBILD.los()` die Seite für einen Wisch lang, der Garten steht darin still, und darüber liegt ein Blatt „Wisch einmal nach oben“. Auf Laptop, iPad und Android ist es das echte Vollbild, derselbe Knopf, dieselben Namen (`art`, `an`, `los`, `zurueck`, `schalte`, `hoer`; was sie tun, steht in `vollbild.js`).
    Gemessen mit einem echten Finger in Apples Simulator (iOS 26.5, iPhone 12 mini):
    - Vorher hat die Seite 812 × 265 Punkte, nach dem Wisch 812 × 375. Ziehen und Schleudern auf dem Garten, eine Liste über ihr Ende hinaus: die Leisten bleiben weg.
    - Sie bleiben weg, **solange die Seite länger ist als der Schirm**, auch wenn nichts mehr rollt (`overflow:hidden`). Wird sie kurz, sind sie nach einer Zehntelsekunde wieder da. Das ist der Weg zurück, ganz ohne Finger.
    - **Die obersten 20 Punkte gehören Safari:** Ein Tipp dort holt die Leisten zurück. Solange sie weg sind, steht an `<html>` `--voll-oben`. Nichts zum Tippen höher als `var(--voll-oben, 0px)`.
    - Aufrichten holt sie auch zurück, auf die andere Seite drehen nicht.
    - `html { height: 100% }` bleibt 265 Punkte hoch, was die Leisten auch tun, ebenso `100svh`. Was den Schirm füllen soll, hängt an allen vier Kanten (`position:fixed; inset:0`).

    Wer an `html` oder `body` etwas ändert (Höhe, `overflow`, `position`), lässt den Finger noch einmal wischen: ein Push auf `handy/vollbild-<n>`.
21. **Das Menü am Handy ist ein eigenes, kein zusammengeschobenes** (2.1.2027, `gg/gg_daumen.js`, `shell/css/daumen.css`). Falko, 11:04: „Die Buttons am Handy sind nämlich sehr klein … Vielleicht muss man das nochmal komplett am Handy überlegen, wie dort das Menüdesign aussehen würde.“ Vorher standen sieben Zeichen ohne Wort, 32 Punkte hoch, in der Leiste des Laptops. Jetzt gilt:
    - **Unten, wo die Daumen sind,** steht, was man ständig braucht: Plan, Vogelblick, Zu Fuß, Bibliothek und „Mehr“, jedes Zeichen mit seinem Wort. Oben stehen nur der Name des Entwurfs mit dem, was er kostet, Rückgängig und Vollbild, frei in den Ecken. Quer geht keine Leiste mehr über die ganze Breite.
    - **Alles andere steht unter „Mehr“:** große Kacheln für das Häufige, darunter die Werkzeuge mit einem Satz, was sie tun. Wer einen neuen Knopf für die Leiste des Laptops baut, bekommt ihn dort nicht von selbst: Er gehört in `GGDAUMEN.mehr`. Wo man als Nächstes hintippt, um zu einem Knopf zu kommen, sagt `GGDAUMEN.knopf('[data-…]')`; Lektionen und Clips fragen das.
    - **Jedes Fenster ist ein Blatt:** hochkant von unten, quer von der Seite (die Bibliothek von links, alles andere von rechts), oben rechts ein Kreuz von 48 Punkten. So lange warten die Leisten, und der Garten rückt in die Mitte dessen, was frei bleibt (`GGBLATT`). Ein neues Fenster bekommt das, wenn es `.gg-fenster` heißt oder in den Listen von `daumen.css` und `gg_blatt.js` (`FENSTER`) steht.
    - **Was man antippt, ist mindestens 44 Punkte hoch und breit,** die Leiste unten 56. Hinweise, die von selbst kommen, stehen über einem Blatt oder quer daneben, nie auf seinem Kreuz (`--gd-hinweis`, `--gd-hl`, `--gd-hr`).
    - Geprüft in `planer_daumen` (375 × 664, 320 × 548, 812 × 265, 667 × 331): Der Test misst jeden Knopf, tippt jede Kachel an, schließt jedes Fenster mit seinem Kreuz und macht von jedem ein Bild. Wer an einem Fenster baut, sieht es sich dort an (`planer/<thema>` mit dieser Liste, Artefakt `out-1`).

## Der Weg eines Testers am Handy (2.1.2027)

> Falko, 2.1.2027, 1:35: „Berücksichtige auch die User Journey, auch insbesondere am Handy. Optimiere auch insgesamt den Planer weiter am Handy aus allen relevanten Perspektiven.“

Einmal vom Link bis in den umgeplanten Garten gegangen, auf 375 × 629 Punkten, mit einer echten öffentlichen Adresse. Was dabei im Weg stand und wie es jetzt ist:

| Schritt | Vorher | Jetzt | Wo |
|---|---|---|---|
| Begrüßung des Tests | „Los geht’s“ erst nach vier Bildschirmen | Frage und Haken gleich oben, der Ablauf klein darunter; der Knopf bei 779 statt 2.579 Punkten | `planer/erprobung/seiten/index.html`, `seite.css` |
| Erste Seite des Planers | Überschrift, Bild, dann erst das Feld | das Feld für die Adresse steht auf dem ersten Bildschirm | `grund/ablage/gaerten_stil.js` |
| Karte | das Grundstück klein in der Mitte | es füllt die Karte, soweit neben den Schaltern Platz ist | `karte.js` `passe(…, {l,r,t,b})`, `planer/start.js` `RAND()` |
| „Welches Grundstück ist es?“ | erst die Erklärung, dann das Ergebnis | zuerst Größe und „Amtliche Grenze“, darunter, wie man sie ändert | `planer/stil.css` |
| Ankunft | die Karte mit dem Gruß verdeckte den Garten | der Garten steht darüber, nach dem Schließen wieder in der Mitte | `grund/pruefer/ankunft.js` `rahme()`, `gg_ansicht.js` `blatt()` |
| Unten die Leiste | nur Zeichen | „Plan“, „Vogelblick“, „Zu Fuß“ stehen unter den Zeichen | `shell/css/gg_menue.css` |
| Vogelblick nach dem Gehen | so nah, dass nur eine Ecke zu sehen war | wer ein Stück gegangen ist, sieht wieder den ganzen Garten | `gg_ansicht_rein.js` |
| Eine Bank in den Garten setzen | sie stand da, war aber sieben Punkte groß, oft unter einem Baum: Man tippt, und nichts scheint zu geschehen | der Blick geht zu dem, was eben gekommen ist, es ist dann so groß wie zwei Fingerspitzen; der nächste Tipp setzt das nächste daneben | `gg_ansicht.js` `gesetzt()`, `GGAR.nahGenug` |
| Etwas antippen, um es zu verschieben | aus der Ferne so groß wie ein Reiskorn, mit dem Finger nicht zu greifen | der Blick geht hin, dann lässt es sich ziehen und drehen | `gg_ansicht.js` `naeher()` |
| Eine Pflanze setzen | „Pflanzjahr 2026“, im Januar 2027 | der Kalender des Planers steht in der Saison, in der man noch pflanzen kann: dieses Jahr, ab Oktober das nächste | `planer/naht.py`, `time/daynight.js` |
| Plan & Listen | der Knopf des Tests lag auf den Preisen | er wartet, bis die Liste zu ist | `planer/erprobung/mitmachen.js` `frei()` |
| Gartenplan, Maßplan, Listen, „Aufbau und Zuschnitt“, Bauheft, Bautagebuch, das Blatt fürs Wochenende, der Messzettel | gingen als Seiten auf, die 980 Punkte breit sind: Buchstaben ein Drittel so groß wie nötig, der Knopf zum Drucken 13 Punkte hoch | so breit wie das Bild, 15 Punkte große Schrift, die Einkaufsliste in zwei Zeilen je Ding, unten „Zurück“ und „Drucken“; auf Papier bleibt alles A4 | `gbau/gb_blatt.js` `SCHMAL`, `zoom()`, `passend()`; `gg/gg_papier_blatt.js`, `gbau/gb_aufbau.js`, `gbau/gb_heft_seiten.js`, `gg/gg_tagebuch_heft.js`, `gg/gg_wochenende_blatt.js`, `gbau/gb_assistent_mass.js` |
| „Was wächst hier?“ über den Pflanzen | der Kasten war so hoch wie vier Karten, darunter sah man die ersten zwei Sorten | dort steht, was man ändern kann: der Boden; das Klima steht auf der Karte jeder Pflanze | `grund/klima/standort_regal.js` |
| Der Rasen in Safari | in Apples Simulator war der eigene Rasen in elf von siebzehn Gärten schwarz, Kies und Straße oft auch | grün; siehe Regel 16 | `core/bild_da.js` |
| Mauern, Holz und Dächer in Safari | in Apples Simulator aus der Nähe richtig, ab wenigen Metern schwarz | wie am Laptop; siehe Regel 18 | `core/bild_da.js` `etc2()`, `core/assets.js` |

**Regeln daraus:**

1. Auf dem ersten Bildschirm steht das, womit es weitergeht. Was man nur nachlesen will, steht darunter.
2. Erst das Ergebnis, dann die Bedienung.
3. Ein Zeichen ohne Wort ist am Handy ein Rätsel: Was die Ansicht wechselt, trägt seinen Namen.
4. Eine Karte, die von unten kommt, schiebt das Bild nach oben. Sie legt sich nicht darüber.
5. Was jemand gerade getan hat, muss er sehen. Ist es auf seinem Bildschirm zu klein dafür, geht der Blick hin.

Gemessen am 2.1.2027 auf der Testseite: Bis der erste Garten steht, laden am Handy 25 MB, am Laptop 19 MB, davon 4,6 MB der Film beim Laden.

## Prüfen

- `natur_handy` (neun Teile: garten, fenster, werkstatt, geniessen, spiele, hand, lernen, speicher, ohnenetz) spielt ein iPhone 12 mini in Chrome, mit echten Berührungen.
- `tools/handy/` und `.github/workflows/handy.yml`: ein Push auf `handy/<n>` geht im **iPhone-Simulator mit Safari** (macOS) und in **WebKit auf Linux** durch alle Bereiche und meldet Bilder, Fehler, Speicher: `speicher.txt` (alle sechs Sekunden), `anteile.txt` (woraus er besteht), `leistung.log` (was Safari selbst aufschreibt), `haufen.txt` (jedes Ding des Programms nach seiner Art). Dauert bis zu einer Stunde, gehört nicht zur Freigabe.
- **Der allgemeine Planer im Simulator** (seit dem 1.1.2027): ein Push auf `handy/planer-<n>` lässt einen Besucher durch ihn gehen (`tools/handy/weg_planer.js`), auf dem 12 mini und dem SE vom Beispiel aus (fünf Gärten nacheinander, hineingehen, genießen, Plan, ein Bild verstehen lassen, zurück zu „Meine Gärten“) und auf dem 12 mini vom eigenen Grundstück aus. `ergebnis.txt` sagt für jeden Schritt Sekunden, Speicher und Bilder in der Sekunde, und ob Safari die Seite weggeworfen hat. Steht das Bild still, schreibt der Simulator auf, was der Prozess, der zeichnet, gerade tut (`steht-….txt`). Etwa 13 Minuten.
- **Ein Tester auf der Testseite im Simulator**: ein Push auf `handy/tester-<n>` baut die Testseite, startet sie mit ihren Diensten und einer eigenen Datenbank (`tools/handy/testseite.sh`) und schickt einen Tester von der Einladung bis zu den Antworten und zurück in seinen Garten, auf zwei Telefonen. `angekommen.txt` sagt, was in der Datenbank steht. Derselbe Weg geht hier am Rechner: `bash tools/handy/testseite.sh <Projekt von erprobung/bauen.py> 9391 <Ordner>`, dann `http://localhost:9391/freunde` öffnen, der Tester läuft von selbst los.
- **Ein echter Finger** (2.1.2027, `tools/handy/finger/`): ein Push auf `handy/vollbild-<n>` lässt Apples eigenes Prüfwerkzeug im Simulator tippen, wischen und drehen. Was eine Seite sich selbst an Berührungen vorspielt, bewegt die Leisten von Safari nämlich nicht. Die Schritte stehen zeilenweise in `vollbild.txt`, eine neue Frage braucht kein Swift. `seite.jsonl` sagt, was die Seite gemessen hat, `finger.txt`, was getan wurde. Etwa neun Minuten, ein Mac. Endet der Name auf `-garten`, liegt der ganze 3D-Garten unter dem Finger (`garten.txt`).
- **Eine einzelne Frage an Safari**: `handy/probe-<n>` (Datenbank, `probe_idb.py`) und `handy/probe-netz-<n>` (Bilderkennung, `probe_netz.py`), etwa fünf Minuten. `handy/probe-bild-<n>` (`probe_bild.py`) lädt denselben Garten wieder und wieder, sagt, welche Bilder auf der Grafikkarte leer sind, und macht von jedem Mal ein Foto: etwa eine Viertelstunde, GitHub gibt zwei Macs auf einmal.
- Der Simulator hat eine eigene Grenze: Safari liest dort beim Hochladen komprimierter Bilder über das Ende der Daten hinaus und stürzt ab, `tools/handy/server.py` umgeht das nur für ihn. Nach dem Absturzbericht (Zwischenspeicher von ANGLE) betrifft das nur den Simulator.

## Offen

- Auf Falkos eigenem iPhone ist es noch nicht gelaufen, gemessen sind Simulator und Chrome.
- (behoben mit V64: Huberts Traktor ist auch auf dem Handy grün, sein Kanister oliv, `core/bild_lesen.js`)
- „Selbst Hand anlegen“: durchgespielt sind Anzeichnen, Sägen, Bohren, Schrauben und Nageln. Die Wasserwaage und das Ansetzen sind gebaut, aber nur in Teilen geprüft.

**V60 online seit 30.12.2026, 08:12** (8f56d22ad): Prüfpaket 52698792478, Prüfen 52698792485, Feature 52692640176, 52696923033, 52698756625.

**V62 online seit 30.12.2026, 12:09** (94998a584): Prüfpaket 52734876126, Prüfen 52734876195, Feature 52719000620, 52722298656.

**V63 online seit 30.12.2026, 12:09** (94998a584): Prüfpaket 52734876126, Prüfen 52734876195, Feature 52731643537, 52734836433.

**V70 online seit 01.01.2027, 09:44** (1a985edcf): Prüfpaket 53113086181, Prüfen 53113086258, Feature 53109543726 auf abc2f62e7 (dasselbe Programm, 12 von 13; eine Grenze war zu knapp) und 53113058973.
