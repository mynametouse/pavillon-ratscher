# Garten gestalten: ein Bild für jeden Eintrag der Bibliothek (Branch `feat/garten-bilder`)

Auftrag: `docs/plans/auftraege/garten-bilder.md` (gemeinsamer Teil `garten-gemeinsam.md`). Die Bibliothek des neuen Garten-Arbeitsplatzes
zeigt jedes Ding mit einem Bild aus dem Modell (Zielbild `docs/plans/garten_gestalten/1-plan.jpg`, links). Dieses Thema liefert das
Werkzeug, das die Bilder rechnet, die Bilder selbst und das kleine Modul, das sie der Bibliothek gibt.

## Was es gibt

| Datei | Aufgabe |
|---|---|
| `tools/garten/bilder.py` | rechnet die Bilder: startet die gebaute Seite, setzt jeden Eintrag allein auf die Wiese, rahmt ihn, prüft und speichert |
| `tools/garten/obst_karten.mjs` | zeichnet ohne Browser die Karten der Obstbäume, Beerensträucher und Kletterpflanzen (Frucht und Wuchs je Sorte) und der jungen Bäume von heute; `bilder.py` lässt sie aus, außer mit `--nur` (`docs/features/natur-baeume.md`) |
| `tools/garten/baum_karten.py` | schneidet die Karten der Bäume und Sträucher, die schon da stehen (`heutebaum-…`), aus den Bildern des Tests `v27_arten:bogen` (`docs/features/v27-arten.md`) |
| `viz3/extra/garten-bilder/dist/gbau/bilder/<art>-<id>.jpg` | die Bilder, 400 × 300, je höchstens 30 kB; `index.json` (`{ "bau-sauna": 1, … }`) zählt auf, was da ist |
| `viz3/src/gbau/gb_bilder.js` (`GBBILD`) | lädt den Index beim Start des Gartenmodus und gibt die Adresse eines Bildes |
| `viz3/test/unit/garten_bilder.test.mjs` | ohne Browser: jeder Eintrag hat ein Bild in der richtigen Größe, der Index stimmt, `GBBILD` |
| `viz3/test/garten_bilder.py` | im Browser (CI): nichts vor dem Modus, Index einmal, Bilder laden in der Seite, Galerie als Bild |
| `viz3/test/garten_bilder_rechnen.py` | dünne Hülle: das Werkzeug als Job auf GitHub Actions (statt mit dem einen Browser des Chat-Rechners) |

`art` ist `bau` (ein Typ aus `GBKAT.TYPEN`, 40), `vorlage` (`GBKAT.VORLAGEN`, 6, id ohne `v:`), `pflanze` (Pflanzen-Datenbank des
Gartenplaners, 44), `gilde` (5) – zusammen 95 Bilder, wie im Auftrag – und seit der Absprache mit dem Lead (3.12., 13:30) `bestand`:
die Gebäude von heute nach ihrem Schlüssel in `GPLAN.site().buildings` (`pavillon`, `garage`, `werkstatt`, `holzhaus`, `bungalow`,
`greenhouse`, `washhouse`, `carport`). Der Typ `orangerie` und die Vorlage `orangerie` sind zwei Bilder (`bau-orangerie`,
`vorlage-orangerie`).
Seit 9.12. auch `moebel`: die 100 Dinge der Einrichtung (`GGDINGE`, `gg/gg_dinge.js` – Regal „Einrichtung“), id = die Ding-id
(`tagesbett`, `saunaofen`, `giesskanne` …).

## `GBBILD` (für die Bibliothek)

```js
GBBILD.url('bau', 'sauna')        // 'gbau/bilder/bau-sauna.jpg' – oder '' (Index noch nicht da, kein Bild)
GBBILD.lade()                     // Promise<Anzahl>; holt gbau/bilder/index.json einmal
GBBILD.alle()                     // [{ art, id, name }] – alles, was ein Bild haben soll (Pflanzen und Gilden, sobald der Planer seine Daten hat)
GBBILD.fehlt(liste?)              // Schlüssel ohne Bild, z. B. ['bau-neu'] (für Tests)
GBBILD.bereit, GBBILD.stand       // true, sobald der Index da ist; { st: 'none' | 'loading' | 'ok' | 'fail', n }
```

- **Beim Laden der Seite passiert nichts** (keine Anfrage). Das Modul hört auf `gbau:modus { on: true }` und holt dann den Index – der
  Rahmen muss `lade()` nicht selbst rufen (darf es aber: derselbe Promise). Kommt nichts (offline), fragt der nächste Start des Modus neu.
- Ist der Index da: Ereignis `gbbild:bereit { n }` und `GG.neu()` über die Warteschlange des Rahmens (`window.GGQ`) – die Bibliothek
  zeichnet ihre Karten mit Bildern neu, gleich ob der Rahmen schon läuft oder erst später startet.
- Ein Eintrag ohne Bild gibt `''`: die Karte zeigt dann nur Namen und Zeile.
- Im Index gilt nur, was ein Bild sein kann (`bau|vorlage|pflanze|gilde|bestand` + schlichte id, Wert eine positive Zahl) – alles
  andere fällt weg.
- **Ausschnitt der Karte:** das Bild ist 4:3; das Ding sitzt mittig und füllt höchstens 72 % der Breite und 64 % der Höhe. Die
  Karte des Rahmens (300:180, `object-fit: cover`) schneidet oben und unten je 10 % ab – das Ding füllt dort bis 80 % der Höhe. Ein
  sehr breiter Kasten (290 × 100) würde Hohes anschneiden: dort `object-fit: contain` oder ein eigenes, breites Bild.
- Die Bilder selbst lädt der Browser erst, wenn eine Karte sie zeigt (`<img loading="lazy">` empfohlen).

## Das Werkzeug

```bash
bash tools/browser_lock.sh python3 tools/garten/bilder.py                  # was fehlt (macht nach einem Abbruch weiter)
bash tools/browser_lock.sh python3 tools/garten/bilder.py --neu            # alles neu
bash tools/browser_lock.sh python3 tools/garten/bilder.py --nur bau-sauna,pflanze-hasel   # nur diese (immer neu)
bash tools/browser_lock.sh python3 tools/garten/bilder.py --art bau,vorlage               # nur diese Arten
python3 tools/garten/bilder.py --index                                     # ohne Browser: index.json und Kontaktbogen aus den Dateien
```

Weitere Schalter: `--port` (Standard 9071), `--gruppe Häuser` (Katalog-Gruppe), `--ziel DIR` (wohin die Bilder), `--out DIR`
(Kontaktbogen, Protokoll `lauf.json`, große Bilder), `--gross` (die 800 × 600-Bilder jedes Eintrags behalten: mit, ohne, Kasten),
`--erkunden` (Sonnenstand je Stunde, der leere Platz in vier Richtungen, nichts wird in `--ziel` gespeichert), `--platz x,y`,
`--blick Grad`, `--zeit Stunde`, `--tag Jahrestag` zum Ausprobieren.

**Ablauf.** Seite `?szenario=gartenbau` auf Grafikstufe „hoch“, Bildfläche genau 800 × 600; Uhr auf den 1. Juni, 15:20; Bewuchs auf
Jahrestag 174. Je Eintrag: Platz leeren → Ding setzen (`GBAU.add`, `GBAU.addGroup`, `GPLAN.add`, `GPLAN.placeGuild`) → die Karte des
Bewuchses sofort fertig rechnen (kein Halm im Teich, keiner durch die Terrasse) → Kamera aus den Punkten des Dings rechnen → drei Bilder
aus derselben Kamera → prüfen → 800 × 600 auf 400 × 300 verkleinern und als JPEG speichern (Qualität 0,86, in Schritten herunter, bis es
unter 30 kB liegt). Am Ende `index.json`, der Kontaktbogen `out/garten-bilder/sheet.jpg` (alle) und `sheet-<art>.jpg` (größer) –
**ansehen**. Ende mit `RESULT garten-bilder: k/n ok`, Exit-Code 1, wenn ein Eintrag kein gutes Bild bekam.

**Ein Platz, ein Licht, eine Richtung** (Konstanten oben im Werkzeug):

- `PLATZ = (30, −19)`: die Wiese östlich des Gartens, zwischen Gartenzaun (15 m), Bach (11 m) und Ronalds Koppel (14 m). Im Garten selbst
  steht überall etwas dahinter oder davor (zwei Versuche des Leads endeten hinter einem Baumstamm); weiter draußen ist der Boden nur noch
  das unscharfe Luftbild. Diese Wiese ist die einzige freie Fläche mit dem Rasen des Nahbereichs.
- `BLICK = 50°`: die Kamera schaut immer nach Nordosten – hinter dem Ding liegen Wiese, Bachböschung, Feldweg und Acker, kein Baum, kein
  Gebäude. **Die Kamera bleibt, das Ding wird gedreht** (Bauten: Front 28° links der Kamera, also „von vorn rechts“).
- `ZEIT = 15:20` am 1. Juni: die Sonne (Azimut 232°, 53° hoch) steht hinter der Kamera – die Front ist hell, die Seite etwas dunkler,
  der Schatten fällt nach hinten.
- `WIESE_TAG = 174` (nur der Bewuchs, `BEWUCHS.set({ doy })`): am 1. Juni steht die Mähwiese 0,7 m hoch in Blüte und verdeckt eine Bank
  bis zur Lehne; zwischen Tag 166 und 172 wird dieses Stück gemäht, danach ist es kurz und ruhig.
- Ronalds Mähtraktor parkt auf dieser Wiese (`NPC.MOWER.home`); für die Bilder ist er ausgeblendet.

**Wie gerahmt wird** (`rezept()` im Werkzeug): die Kamera wird so gestellt, dass die Hülle des Dings 72 % der Bildbreite oder 64 % der
Bildhöhe füllt (was zuerst erreicht ist) und mittig sitzt – eine Karte, die das 4:3-Bild auf 2:1 beschneidet, schneidet nichts ab.

| Was | von wo | Höhe über dem Horizont | Bildwinkel |
|---|---|---|---|
| Bauten (13) | vorn rechts (Front + 28°) | 20° | 30° |
| Kleines: ab 1,6 m / ab 0,8 m / flacher | vorn rechts | 20° / 24° / 30° | 30° |
| Flächen, Teich, Wege | schräg (35°) | 40° | 30° |
| Hecken, Zäune | der Länge nach, schräg (60°) | 18° | 30° |
| Vorlagen | vorn rechts | 34° | 40° |
| Bäume, Kleinbäume (10 Jahre, im Laub) | – | 20° | 30° |
| Sträucher, Kletterpflanzen | – | 18° | 30° |
| Kräuter, Bodendecker, Zwiebeln: fünf in lockerer Gruppe, Gras ringsum weggenommen | – | 30° | 30° |
| Gilden (10 Jahre) | – | 30° | 40° |
| Gebäude von heute (Bestand) | dort, wo sie stehen: rundum in 30°-Schritten von der Sonnenseite her, die freieste Richtung | 20° | 30° |
| Möbel (100 Dinge) | vorn rechts auf einem Dielenboden; Wandsachen vor einer hellen Wand | 26° / Kleines und auf dem Tisch 34° / Flaches 45° | 30° |

Pflanzen und Gilden werden nach dem gerahmt, was der Planer zeichnet (Hülle jeder Instanz seiner Bäume, Büsche, Blüten), nicht nach
der Krone in den Daten – ein Kräuterhorst ist gezeichnet viel kleiner. Die **Gebäude von heute** lassen sich nicht wegnehmen: geprüft
wird nur der Kasten (≥ 80 % frei); das Bild zeigt sie mit ihrer Umgebung.

**Möbel** stehen drinnen: für ihr Bild auf einem **Dielenboden** (das Material der Böden der geplanten Bauten, `GB3D.mat('boden')`,
60 × 60 m) **1 m über der Wiese** – gemähte Wiese, Blumen und die flache Böschung zum Bach liegen darunter; ab 26° Höhe sieht die
Kamera hinter dem Ding nur Boden. **Wandsachen** (`wand`: Bank, Tagesbett, Regale, Ofen, Saunabänke, Bild, Werkzeug zum Anlehnen …)
stehen vor einer hellen Wand (14 m breit, mindestens 4 m hoch) dicht hinter ihrem Rücken; was in einer Höhe hängt (`hoch`: Sanduhr,
Thermometer, Handtuch, Saunalampe, Bild, Schlauch, Vorhang), hängt dort an ihr. **Hängendes** (`decke`, Ursprung oben) schwebt mit der
Unterkante 0,9 m über dem Boden. **Lampen, Öfen, Feuerschale, Grill** leuchten (`GGDINGE.licht(g, true)`). Modelle werden vor ihrem
Bild geladen (`BT.hole`, bis 45 s); der Kasten der Prüfung beginnt an der Bodenoberkante und ist mindestens 15 cm hoch.

Die Kamera ist die Sicht „Zu Fuß“ ohne Figur, von Hand gesetzt (`P.x/y/feet/yaw/pitch`, `window.FOVX`) – die Modellansicht hält die
Kamera mindestens 3 m über dem Boden und hat einen festen Bildwinkel von 45°. Zwischen Setzen und Bild läuft kein Schritt der Physik.

**Nichts darf das Ding verdecken – drei Bilder je Eintrag:**

1. *mit* dem Ding, 2. *ohne* (gleiche Kamera), 3. mit einem **einfarbigen Kasten** an seiner Stelle (seine Hülle, ab 0,4 m über dem
   Boden – Gras zählt nicht).
- mit ↔ ohne: in der Bildmitte (mittlere 20 % × 20 %) hat sich mindestens 30 % geändert, oder – bei Dingen, durch die man hindurchsieht
  oder die flach liegen – mindestens 7 % der Fläche ihres Rahmens.
- ohne ↔ Kasten: mindestens 96,5 % des Kasten-Umrisses sind zu sehen. Steht ein Stamm, ein Busch oder eine Figur davor, fällt der Wert.
- Der Ausschnitt stimmt (Füllung wie verlangt), das Bild ist nicht schwarz (verlorener Grafik-Kontext: die Seite wird bis zu dreimal neu
  geladen und es geht beim selben Eintrag weiter).
- Fällt eine Prüfung durch: dasselbe mit gedrehtem Aufbau (Ding und Kamera um ±24°, ±48°, ±90°, 180°). Erst wenn alle acht Richtungen
  scheitern, fehlt das Bild; die großen Bilder des Versuchs liegen dann in `out/garten-bilder/gross/`.

Verglichen wird auf 200 × 150 verkleinert (Summe der Farbabstände > 30 bzw. > 60 beim Kasten) – einzelne Halme im Wind zählen nicht.

**Auf GitHub Actions rechnen** (der Browser des Chat-Rechners ist mit neun Nutzern eng, und unter Last geht dort der Grafik-Kontext
verloren): für einen Push Zeilen in `viz3/extra/garten-bilder/tests.txt` – jede ein eigener Job, sie laufen nebeneinander:

```
garten_bilder_rechnen:--art+bau
garten_bilder_rechnen:--art+vorlage,gilde
garten_bilder_rechnen:--art+pflanze
```

Danach `gh run download <Lauf> -n out -D /tmp/gb && cp /tmp/gb/garten-bilder/*/bilder/*.jpg viz3/extra/garten-bilder/dist/gbau/bilder/`,
`python3 tools/garten/bilder.py --index`, Kontaktbogen ansehen, Zeilen wieder herausnehmen.

**Worauf das Werkzeug in der Seite baut** (ändert sich davon etwas, meldet es das je Eintrag als Fehler): `GBAU.add/addGroup/remove/
state/view`, `GB3D.LIVE` (Gruppen der Bauten), `GBKAT`, `GPLAN.add/placeGuild/setAge/setShow/changed/entries/state/data/M`, `GAME.orbit/
shot/step/P/cam/R/scene/setView3`, `window.FOVX`, `KERN.ground`, `CLOCK.t`, `DN.update/state`, `BEWUCHS.set({ doy })`,
`BWKARTE.tick/site.job`, `GRASS.bare`, `NPC.MOWER.g`, `window.THREE`.

## Entscheidungen

- **Wiese statt Garten, gemäht statt blühend** – siehe oben. Geprüft mit Bildern von zehn Stellen rund um den Garten (3.12.).
- **Kamera fest, Ding gedreht**: so ist der Hintergrund auf allen Bildern derselbe, und das Licht steht für alle gleich zur Kamera.
- **Bildwinkel 30° statt 45°** (Vorlagen und Gilden 40°): die Kamera steht weiter weg, die Oberkante des Bildes bleibt unter dem Horizont
  – hinter dem Ding liegt Wiese statt Himmel, Straße und Hügel.
- **Füllung 72 % der Breite, 64 % der Höhe** statt „etwa 70 %“: das Zielbild zeigt Karten im Format 2:1; hohe Dinge (Bäume, Dusche)
  wären sonst oben und unten angeschnitten.
- **Kräuter als Fünfergruppe, das Gras ringsum weg** (`GRASS.bare`): Weißklee ist 5–15 cm hoch – im Gras wäre nichts zu erkennen.
- **JPEG im Browser** (`canvas.toDataURL`), Verkleinern 2:1 im Browser: das Werkzeug braucht nur Playwright; Pillow nur für den
  Kontaktbogen.
- **Der Unit-Test ist streng** (wie im Auftrag): ein neuer Katalog-Eintrag ohne Bild lässt `tools/check.sh` scheitern, mit dem Befehl in
  der Meldung.
- Keine Versionsnummern an den Adressen: GitHub Pages lässt Bilder nach zehn Minuten neu prüfen.
- **Budget aller Bilder 20 MB** (Falko, 18.12.2026: „auf 8 mb oder Zukunftfähiger anheben“, damals 16 MB; `MAX_ALLE` in `bilder.py` und der Unit-Test). Platz für rund 900 Bilder,
  am 18.12. waren es 305 mit 7,5 MB, mit V50 746 mit 16,0 MB. Die Summe ist keine Ladezeit: die Bibliothek lädt nur die Bilder der sichtbaren Karten. Davor 5, dann 6 MB statt 3 MB: der Auftrag nannte 3 MB für die 95 Einträge von Katalog und Planer; die 8 Gebäude von heute
  und die 100 Möbel kamen auf Wunsch des Leads dazu. Jedes Bild bleibt unter 30 kB, die Bibliothek lädt nur die Bilder der sichtbaren
  Karten.
- **Möbel auf Dielen, nicht auf der Wiese** (Lead, 9.12.): Boden 1 m über dem Gelände statt eines eigenen Studio-Bildes – derselbe
  Renderer, dasselbe Licht, dieselben Prüfungen wie alle anderen Bilder.
- **Läufe auf Actions:** der Name eines Jobs ist die Zeile aus `tests.txt`, nach 40 Zeichen abgeschnitten – was zwei Zeilen
  unterscheidet, muss vorn stehen (`--gruppe+…` vor `--art+moebel`), sonst stoßen ihre Artefakte zusammen.

## Kosten

Kein Bild, keine Geometrie, kein Shader, keine Arbeit je Bild: `GBBILD` meldet sich nur bei `gbau:modus` an. Beim Start des Modus
eine Anfrage (`index.json`, 2,5 kB); jedes Bild 15–29 kB, geladen erst, wenn seine Karte zu sehen ist (`loading="lazy"` im Rahmen).
Die 103 Bilder von Katalog, Planer und Bestand zusammen 2,37 MB; mit den Möbeln Grenze 5 MB (Entscheidungen). Rechnen: 3,5–11 s je Bild auf Actions, ein Lauf je Art 5–18 min.

## Testen

- `node --test viz3/test/unit/garten_bilder.test.mjs` (in `tools/check.sh`): jeder Eintrag aus `gb_katalog.js`, `pflanzen.json`,
  `gilden.json`, jedes Gebäude von heute und jedes Ding aus `gg_dinge_daten.js` hat ein Bild, 400 × 300, 3–30 kB, zusammen unter 20 MB; kein Bild ohne Eintrag; `index.json` = die Dateien; `GBBILD` mit
  nachgestelltem `fetch` (nichts beim Laden, Index einmal, Adressen, `fehlt`, kaputter Index, offline).
- `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9071 --serve garten_bilder` (CI: `viz3/extra/garten-bilder/tests.txt`).

## Stand (Lieferungen)

| Schritt | Stand | geprüft |
|---|---|---|
| 1 Werkzeug, 13 Bauten, 6 Vorlagen | fertig | Lauf 47126647655 (Actions, `garten_bilder_rechnen:--art+bau`, `--art+vorlage,gilde`): 40/40 und 11/11 ok, nichts verdeckt (Kasten überall zu 100 % frei); Kontaktbögen angesehen |
| 2 alles andere des Katalogs (27 kleine Dinge, Flächen, Hecken, Zäune) | fertig, im selben Lauf | dto. – die Blumenwiese erst um 24° gedreht (die Blumen sind von vorn kaum zu sehen) |
| 3 Pflanzen (44) und Gilden (5) | fertig (in V20m) | Lauf 47132018914: 44/44 und 5/5, Kasten überall frei. Pflanzen jetzt nach dem Gezeichneten gerahmt (Weißklee, Kräuter füllen das Bild), alle 44 aus diesem Lauf; Gilden mit 10 Jahren, das Gras ringsum weggenommen. Die Blumenwiese neu von 24° (die Blumen lesbar statt Punkte). |
| Pflanzen, zweite Runde (65 neue Arten, 18.12.2026) | fertig | Im Chat gerechnet: 65/65 ok, Kontaktbogen angesehen. Gemüse und Kräuter kommen aus dem Beet-Atlas (`KARTE` in `gplan_3d.js`); was im Juni nicht typisch aussieht, wird in seinem Monat gerechnet (`MONAT` im Werkzeug, z. B. Kürbis im September) – damit stimmt auch die Narzisse wieder. |
| Bestand (8 Gebäude von heute, Absprache mit dem Lead) | fertig | Lauf 47126647655: 8/8, dort fotografiert, wo sie stehen, in der Bauphase, mit der der Gartenmodus beginnt (30 von 30, „fertig“): die Karte Pavillon zeigt den fertigen Pavillon, die Garage steht als Blechschuppen am Südende des Gartens (so, wie `GPLAN.site()` sie ab Phase 1 führt; in Phase 0 stünde sie auf der Platte, wo der Pavillon hinkommt). Freieste Richtung von der Sonnenseite her, Kasten zu 84–100 % frei |
| Möbel (`moebel`, die 100 Dinge von `GGDINGE`, Auftrag des Leads 3.12./9.12.) | fertig (9.12.) | Lauf 48202582302 (Actions, vier Läufe nach Art): 99/100 ok, Kasten frei; der Klimamesser (2 cm tief, an der Wand) fiel nur durch die Prüfung – ihr Kasten war mindestens 30 cm tief und reichte in die Wand; sein Bild ist das geprüfte 800 × 600-Bild desselben Laufs, mit Pillow auf 400 × 300 gebracht (das Werkzeug ist berichtigt: Kasten mit eigener Tiefe). Erster Lauf 48200499292 verworfen (Boden lag am Ursprung) |

Je Bild 7–30 kB, alle 203 Bilder zusammen 4,7 MB (Stand 9.12., Grenze damals 5 MB). Rechenzeit auf Actions: 3,5–5,5 s je Bild (Vorlagen und Gilden 8–10 s).

**Möbel gesehen (9.12., Kontaktbögen):** jedes Ding auf Dielen, vorn rechts, Kleines nah und lesbar (Becher, Teller, Kerze mit Flamme);
Wandsachen vor der hellen Wand, Werkzeug lehnt an ihr, Bild, Handtuch, Sanduhr, Thermometer und Saunalampe hängen in ihrer Höhe;
Öfen glühen, die Feuerschale brennt. Schwächer: die Lichterkette (4 m, dünn – klein im Bild), Lampen leuchten bei Tag kaum sichtbar.
Aufgefallen an den Modellen (nicht hier zu ändern, `modelle`): die Erdsäcke tragen aufgedruckte Schrift („COMPOST“, ein
Markenname-artiger Schriftzug), das Bild im Rahmen ist schwarz.

**Gesehen und für gut befunden (3.12., Kontaktbögen):** jeder Bau steht frei auf kurzer Wiese, von vorn rechts, die Front im Licht,
der Schatten nach hinten; oben im Bild ein Streifen Bachböschung und Feldweg (die Karte 300:180 schneidet ihn größtenteils ab).
Schwächer: die Blumenwiese (Blumen auf Wiese – das Ding ist ja die Wiese), die Rasenfläche (hellgrüne Bahnen), Gilden (die Kräuter
unter dem Baum sind klein).

## Für den Lead

- **`viz3/src/modules.txt`** – im Zweig schon eingetragen, direkt nach den `gbau/`-Modulen:
  ```
  # feat/garten-bilder
  gbau/gb_bilder.js           # feat/garten-bilder a picture for every entry of the library: the index on demand, GBBILD.url(art, id) (GBBILD)
  ```
- **Neuer `window`-Name:** `GBBILD`. **Neues Ereignis:** `gbbild:bereit { n }`. Kein Speicher-Schlüssel, kein CSS, keine neue Zeile in
  `parts.txt`, keine Credits-Zeile (eigene Bilder aus dem Modell).
- **Im Rahmen:** `bild: GBBILD.url(art, id)` in den Einträgen der Regale; `GBBILD` holt den Index beim Start des Modus selbst und ruft
  danach `GG.neu()`. Startet der Rahmen einmal ohne `gbau:modus`, genügt `GBBILD.lade()`.
- **`docs/ARCHITECTURE.md`:** `GBBILD` (gbau/gb_bilder.js) und das Ereignis nachtragen.
