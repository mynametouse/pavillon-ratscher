# Aufträge für parallele Helfer am allgemeinen Gartenplaner

Stand 27.12.2026. Jeder Helfer nimmt **ein** Paket (A bis M), arbeitet in eigenen Ordnern auf einem eigenen Zweig und liefert an den **Haupt-Thread** („Allgemeinen 3D-Gartenplaner entwickeln“). Nur der führt nach `planer/haupt` zusammen und stellt live.
Zuerst lesen: diese Seite bis „Pakete“, dein Paket, dann `docs/planer/KONZEPT.md` (Datenquellen, Ziel). `START.md` und `CLAUDE.md` gelten auch; was hier steht, geht für Helfer vor.

## In fünf Minuten startklar

```bash
cd /home/user/pavillon-ratscher && git fetch -q origin planer/haupt && git checkout -b planer/<thema> origin/planer/haupt
npm ci --prefix viz3 --no-audit --no-fund && npm ci --prefix tools/check --no-audit --no-fund
pip install --break-system-packages playwright==1.63.0        # passt zum vorinstallierten Browser; nie „playwright install“
mkdir -p viz3/dist && bash viz3/planer/bauen.sh viz3/dist/planer      # 2 Sekunden: die kleine Seite und alle Proben
bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_paket
```

Bilder, Modelle und Texturen der Website (nur Paket E braucht sie): `PAV_SITE=/home/user/site/gh-pages bash tools/bootstrap.sh` (einige Minuten, danach liegen sie in `viz3/dist`).

- **Deine Probe-Seite:** `viz3/planer/probe/<thema>.js` wird zu `…/planer/probe/<thema>.html`. Dort läuft dein Teil allein, zum Ansehen und Testen, später auch live. Vorbild: `probe/paket.js`.
- **Tests:** zuerst schreiben. Rechnen in `viz3/test/unit/planer_<thema>*.test.mjs` (node, ohne Browser, unter einer Sekunde), Bedienung in `viz3/test/planer_<thema>.py` (Vorbild `planer_paket.py`), dessen Name in `viz3/extra/planer-<thema>/tests.txt`.
  Der Testserver verbietet fremde Adressen: `b.new_context(bypass_csp=True)` und die Antworten der Dienste mit `ctx.route(…)` aus Dateien geben. Solche Musterantworten klein halten und nur von öffentlichen Orten.
- **Vor jedem Push:** `UNIT=0 bash tools/check.sh` (90 s), deine Tests, `git fetch && git merge origin/planer/haupt`. Dann `git push -u origin planer/<thema>`: Auf GitHub laufen Schnellprüfung und deine Tests in zwei Minuten
  (`gh api "repos/mynametouse/pavillon-ratscher/actions/runs?branch=planer/<thema>&per_page=3"`). Selten schieben, höchstens alle 20 Minuten.
- **Netz:** Die Dienste (Karten, Häuser, Gelände) sind im Chat-Rechner vielleicht noch gesperrt. Die Freigabe beantragt der Haupt-Thread **einmal für alle**; stell keine eigene Karte dafür. Bis dahin: Fachlogik gegen Musterantworten bauen. Auf GitHub ist das Netz offen:
  Ein Testskript kann dort echte Dienste fragen und das Ergebnis als `print('::notice title=…::…')` ausgeben, lesbar über `gh api repos/mynametouse/pavillon-ratscher/check-runs/<job-id>/annotations` (Protokolle und Artefakte sind von hier nicht lesbar).
- **Abgeben:** früh und in Stücken. Sobald etwas für sich nützt: schieben und dem Haupt-Thread schreiben (Commit, Aufruf in drei Zeilen, was geht, was fehlt, ein Bild unter `/mnt/project-files/planer/<thema>/`). Dann weiter mit dem nächsten Stück.

## Regeln

- **Eigene Ordner:** `viz3/src/grund/<ordner>/`, `viz3/planer/probe/<thema>*.js`, `viz3/test/planer_<thema>*.py`, `viz3/test/unit/planer_<thema>*.test.mjs`, `viz3/extra/planer-<thema>/`, `docs/planer/<thema>.md` (kurz: Aufbau, Quellen, Fallen). Alles andere fasst du nicht an.
  Brauchst du dort eine Änderung, schreib sie dem Haupt-Thread. `modules.txt`, `grund_*.js`, `bauen.sh`, `docs/PARALLEL.md`, `docs/planer/an-ratscher.md` ändert nur er.
- **Nur nach `planer/<thema>` schieben.** Nie nach `src`, `live`, `live-planer`, `kern/*`, `feat/*`, `main`, `gh-pages`. Nie `--force`. Keine Workflows von Hand.
- **Das Repo ist öffentlich.** Keine Adressen, Flurstücke oder Fotos von Privatleuten, auch nicht in Tests, Bildern, Protokollen. Getestet wird mit erfundenen Grundstücken (`viz3/planer/beispiele/`) und öffentlichen Orten (Parks, Plätze, Schlossgärten).
- **Falkos eigener Garten ist heilig:** nie `localStorage`/IndexedDB mit `pav-…` lesen oder schreiben. Speichern nur über `SAVE` oder Namen, die mit `gp-` anfangen. `window.GP_WACHE.verstoesse` muss leer bleiben (Test).
- Keine Schlüssel, keine kostenpflichtigen Dienste, nichts von Google Maps, kein geladener fremder Code. Jede Quelle mit Namen, Lizenz, Stand und Link in `quellen`. Nichts Unechtes: Zahlen mit Quelle oder „geschätzt“, Baurecht nur als Hinweis mit Link.
- Code-Kommentare englisch und knapp, Oberfläche deutsch über `T('Ort suchen')` (`grund_text.js`), der deutsche Satz ist der Schlüssel. Kurze, freundliche Sätze, „du“. Gestaltet für einen Laptop, Fenster 1280 × 631, Maus; nichts seitlich zu rollen. Handys später.
- Reine Rechnung getrennt von der Oberfläche: Module ohne `window`, `document`, `three`, die in node laufen; `fetch` als Parameter (`holen = fetch`), damit Tests Muster geben können.
- Baue auf dem auf, was da ist (`git grep`, `docs/ARCHITECTURE.md` nur zum Nachschlagen): Umrisse `gbau/gb_form.js` (`GBFORM`: Inhalt, Abstand, drin, Kasten, schneiden …), Farben und Knöpfe des heutigen Planers (`viz3/src/gg/`, `viz3/shell/`).
- Commits als `Claude <noreply@anthropic.com>` mit den Zuordnungszeilen deiner Sitzung, englisch.

## Der Vertrag: ein Grundstück ist ein Paket

`viz3/src/grund/grund_schema.js` beschreibt das Paket im Kopf und prüft es: `GRUND.lies(objekt | text) → { paket | null, fehler, hinweise }`, `GRUND.hoehe(paket) → (x, y) → m`, `GRUND.inhalt`, `.umfang`, `.ARTEN` (welche Dinge es gibt und was sie haben müssen). Beispiele: `viz3/planer/beispiele/*.json`.

- Koordinaten: Meter, x Ost, y Nord, Ursprung `ort`. Umrechnen nur mit `GRUNDGEO` (`grund_geo.js`): `meter/grad` (Grad ↔ Meter um den Ort), `utm/utmGrad` (EPSG:25832/25833), `merc/mercGrad`, `kachel/kachelGrad`, `streckung(lat)` (Web-Mercator streckt x und y, nicht die Höhe).
- Jedes Ding hat `typ`, `quelle` (kurz, etwa `'lod2'`, `'osm'`, `'luftbild'`, `'hand'`) und `sicher` 0 … 1. Von Hand Bestätigtes hat `sicher: 1` und `quelle: 'hand'` oder die alte Quelle.
- `krone` ist ein Durchmesser. Höhen zählen ab dem Boden dort, wo das Ding steht. Der Boden selbst steht in `gelaende` in cm über `ort.hoehe`.
- Unbekannte Felder bleiben erhalten. Neue Felder, die andere lesen sollen, sagst du dem Haupt-Thread.

## Pakete

### A · `planer/karte` – Ort suchen, Luftbild, Grenze (Ordner `karte/`) · **zuerst gebraucht, heute noch live**

Schritt 1 und 2 der App: Ort eintippen, Enter, das Luftbild erscheint; Grundstück anklicken oder zeichnen; Fläche und Umfang stehen daneben. Dir gehören auch `viz3/planer/index.html`, `start.js` und `stil.css` (Rahmen der kleinen Seite mit den Schritten
Wo? · Welches Grundstück? · Das habe ich gefunden · Hineingehen), damit die ersten zwei Schritte sofort live gehen können.

1. `KARTE.baue(el, { ort, zoom }) → karte`: eigene kleine Karte ohne Bibliothek (Canvas oder Kacheln als Bilder), Web-Mercator, ziehen, Mausrad zum Zeiger, sanft. `karte.aufBild([lon, lat])`, `.vomBild([px, py])`, `.zeige(lon, lat, zoom)`, `.schicht({ male(ctx, karte), maus(ereignis, karte) → verbraucht })`
   (C und die Grenze hängen sich so ein), `.hoer('bewegt' | 'klick', fn)`, `.bild({ kasten: [w, s, o, n], mProPx }) → { data: ImageData, x0, y0, mProPx }` (das Luftbild als Pixel für die Baumsuche; lokale Meter, erste Zeile Nord).
2. Luftbild: DOP20 der Länder über WMS (`EPSG:3857`), je Land ein Eintrag `{ url, ebene, infrarot?, lizenz, von, stand }`, Umschalten an der Landesgrenze; Rückfall Esri World Imagery (Nutzungsbedingungen lesen, Vermerk zeigen), darüber abschaltbar Straßennamen/Hausnummern (basemap.de). Quellenvermerk immer
   sichtbar. Fällt ein Dienst aus: Meldung und Rückfall, nie eine leere Seite.
3. Suche: Nominatim, erst bei Enter, höchstens eine Anfrage je Sekunde, Treffer als kurze Liste, Quellenvermerk OpenStreetMap. Koordinaten einfügen geht auch.
4. Grenze zeichnen: Punkt für Punkt, letzter Klick auf den ersten schließt, Punkte und Kanten ziehen, Punkt einfügen und löschen, Rückgängig, Einrasten auf amtliche Punkte. Fläche, Umfang und Kantenlängen live. Kreuzungen rot.
5. Grenze per Klick: Flurstücke über WFS/OGC API je Land (BW, BE, BB, HE, MV, NI, NW, RP, SL, SN, TH sind frei lesbar), mehrere zusammenklicken und vereinigen. Bayern und Ausfälle: freundlicher Hinweis, zeichnen.
6. Ergebnis: `{ ort (mit bundesland, hoehe falls bekannt), grenze, quellen }` als gültiges Paket (`GRUND.leer`), Ursprung = Mitte der Grenze.

Fertig für die erste Abgabe (so schnell es geht): 1, 2 mit fünf Ländern und Rückfall, 3, 4. Dann 5.

### B · `planer/daten` – Häuser, Gelände, Umgebung holen (Ordner `daten/`)

`DATEN.hole({ ort, grenze }, { radius = 120, meldung(text, anteil), abbruch, holen = fetch }) → { gelaende, bestand, umgebung, quellen, hinweise }`; jede Quelle auch einzeln und jede darf ausfallen, ohne die anderen aufzuhalten (Hinweis in einem Satz).

1. Häuser LoD2 (BKG, b3dm; Format und Fallen in KONZEPT.md): lesen ohne three, je Gebäude Grundriss (geschlossen, ohne doppelte Punkte), Dachflächen (`flaechen`), Traufe, First, Dachform, Richtung des Firsts, Funktion in Worten. In der Grenze → `bestand`, außerhalb bis `radius` → `umgebung.haeuser` (ohne `flaechen`, wenn einfach).
2. Gelände Mapterhorn (Terrarium, WebP) → `gelaende` 1 m fein über Grenze + 20 m, `fern` 10 … 20 m grob bis 400 m; Treppen aus der Ganzzahl-Kodierung glätten; `ort.hoehe`. Bilder entschlüsseln im Browser über Canvas (`colorSpaceConversion: 'none'`), in node über Musterdaten.
3. basemap.de-Vektorkacheln (kleiner eigener Leser für pbf/MVT oder die schon vorhandene Lösung im Repo suchen) und Overpass: Wege mit Breite und Belag, Gewässer mit Breite, Hecken, Zäune, Mauern, einzelne Bäume, Flächen (Wald, Wiese, Acker). Doppeltes aus beiden Quellen einmal.
4. Zusammenführen und prüfen: `GRUND.lies` ohne Fehler und Hinweise, Paket unter 400 kB. Probe-Seite: Knopf je öffentlichem Ort (ein Park oder Schlossgarten je Bundesland), Zeichnung von oben, Dauer und Datenmenge.

### C · `planer/baeume` – Bäume und Hecken im Luftbild finden, „Das habe ich gefunden“ (Ordner `baeume/`)

1. `BAEUME.finde({ data, x0, y0, mProPx }, { infrarot, monat, grenze, haeuser }) → [{ typ: 'baum' | 'strauch' | 'hecke', x, y, krone | linie, breite, hoehe (geschätzt), sicher, quelle: 'luftbild' }]`: rein, ohne KI-Modell, unter zwei Sekunden für 150 × 150 m bei 20 cm. Grün und Textur, Schatten, Kronen trennen
   (Abstand, Helligkeitskuppen), Wiese von Laub unterscheiden, Hausflächen ausnehmen. Prüfung: künstliche Luftbilder mit bekannter Wahrheit plus öffentliche Parks; Trefferquote und Fehlalarme als Zahl in `docs/planer/baeume.md`. Ehrlich bleiben: lieber wenige sichere und „unsicher“ gekennzeichnete.
2. Schritt 3 der App, `FUNDE.baue(el, karte, paket, { fertig(paket) })`: alles Gefundene auf dem Luftbild, antippen → behalten, weg, Art, Höhe, Krone ziehen; neuer Baum/Strauch, Hecke, Zaun, Weg, Schuppen mit je einem Klick; Unsicheres gestrichelt; Rückgängig. In zwei Minuten für einen Garten mit 20 Bäumen zu schaffen.
   Die Karte kommt von A (`karte.schicht`, `karte.bild`); bis sie da ist, mit einem Bild als Unterlage arbeiten.

### D · `planer/klima` – Klima, Boden, was hier wächst (Ordner `klima/`)

1. `KLIMA.hole({ lat, lon, hoehe }, { holen }) → { zone, tmin, frostfrei, regen, sonne, quelle }` (Open-Meteo-Archiv, 30 Jahre, sparsam: ein Aufruf); ohne Netz eine eingebaute grobe Karte für Deutschland (Winterhärtezonen, wenige kB, Quelle nennen). `BODEN.vorschlag` (SoilGrids nur als Vorbelegung) und die drei Fragen, mit denen man den eigenen
   Boden erkennt (Fingerprobe).
2. `PASST.pflanze(art, { klima, boden, licht }) → { passt: 'ja' | 'knapp' | 'nein', warum }` und `PASST.liste(…)` für alle Pflanzen des Planers (`git grep` nach dem Pflanzenverzeichnis in `gplan/`, `gg/`, `pflege/`): fehlende Angaben (Frosthärte, Licht, Boden, pH) als eigene Tabelle in `klima/` ergänzen, mit Quelle. Dazu eine Liste von 30 … 60 Arten,
   die in deutschen Gärten üblich sind und fehlen (mit allem, was der Planer später für sie braucht).
3. `RECHT.hinweise(bundesland, { ding, abstand }) → [{ text, link }]`: Grenzabstände für Bäume, Hecken, kleine Bauten je Bundesland, nur mit amtlicher Quelle, immer „Hinweis, keine Zusage“. Thüringen liegt schon vor (`regeln.json` suchen), dieselbe Form benutzen.

### E · `planer/bau3d` – Bestand und Nachbarschaft in 3D (Ordner `bau/`)

`BAU.baue(paket, { THREE, stoff(name), hoehe(x, y), fein: true | false }) → { gruppe, dinge: Map(id → Object3D), weg() }`. Geometrie rein und in node prüfbar (Punkte, Normalen, UV in Metern, Stoffname), three nur in der dünnen Schicht darüber.

1. Häuser: aus `flaechen` (echte LoD2-Dächer) oder aus Grundriss + Dachform (Sattel, Walm, Krüppelwalm, Pult, Zelt, Mansard, flach; auch L-förmig über den Umriss), Dachüberstand, Wand auf dem Gelände mit Sockel, Fenster und Türen plausibel aus Funktion und Größe (fester Zufall aus der Kennung, gekennzeichnet als erfunden), Schornstein, Rinne.
   `fein: false` für die Nachbarschaft (wenige Zeichenaufrufe, zusammengefasst). Zuerst ansehen, was es gibt: `viz3/src/gebaeude/gebaeude.js`, `world/village.js`, `fassade/`, `docs/features/welt-gebaeude.md`.
2. Bäume, Sträucher, Hecken, Zäune, Mauern, Wege, Bach, Flächen aus dem Paket, mit den Baum- und Heckenmodellen, Texturen und Jahreszeiten des heutigen Planers, nicht mit neuen. Schätze je Baumart das passende vorhandene Modell.
3. Probe-Seite mit den drei Beispielen: um das Grundstück drehen, Tag und Abend, Zahl der Zeichenaufrufe und Dreiecke. Ziel: drei Beispiele mit Nachbarschaft unter 150 Zeichenaufrufen und 400 000 Dreiecken, auf Bürografik flüssig. Es soll so gut aussehen wie der heutige Planer (Bilder daneben legen).

### F · `planer/teilen` – „Meine Gärten“, Datei, Link (Ordner `ablage/`)

1. `ABLAGE.liste() / .lies(id) / .schreib(paket) / .weg(id)` in IndexedDB (`gp-gaerten`), kleines Vorschaubild (Grundriss) je Garten, Speicher voll und Privatmodus mit klarer Meldung, letzte fünf Stände je Garten zum Zurückholen.
2. `TEILEN.alsDatei(paket)` (`name.garten.json`), `.ausDatei(file)`, `.alsLink(paket)` und `.ausLink(hash)`: verdichtet (`CompressionStream`, vorher runden, Umgebung vereinfachen, Gelände in Differenzen), alles im `#`-Teil, damit nichts an einen Server geht. Ziel: ein Garten unter 8 000 Zeichen; was nicht passt, sagt es und bietet die Datei an.
   Fremde Links und Dateien nur durch `GRUND.lies`, Texte nie als HTML.
3. Startseite „Meine Gärten“ als Baustein `GAERTEN.baue(el, { oeffne, neu })`: Karten mit Vorschaubild, Name, Fläche, zuletzt geändert; umbenennen, kopieren, teilen, löschen mit Rückgängig; die drei Beispiele zum Ausprobieren.

## Zweite Runde (27.12.2026, 20:40 Uhr): Pakete G bis M

Seit heute Abend läuft der ganze Weg: Ort suchen, Grenze, 3D-Garten mit Häusern, Hecken, Gelände, fertigen Gärten, Teilen. Live: https://mynametouse.github.io/pavillon-ratscher/planer/ . Alles aus „In fünf Minuten startklar“ und „Regeln“ gilt, dazu:

- **Der 3D-Garten ist das große Programm von Falkos Garten, durch eine Naht gesehen:** `viz3/planer/bauen3d.py` kopiert `viz3/src`, lässt weg, ersetzt und ändert Stellen nach `viz3/planer/naht.py` (oben steht, wie). In `viz3/src` außerhalb von `src/grund/` ändert niemand etwas.
  Jedes Paket hat seine eigene Liste `viz3/planer/naht_<thema>.py` mit denselben Namen (`RAUS`, `DAZU`, `TEXT`, `SEITE`, `WORTE` …); sie kommt von selbst dazu. `naht.py` ändert nur der Haupt-Thread.
- Einmal Bilder und Modelle holen: `PAV_SITE=/home/user/site/gh-pages bash tools/bootstrap.sh`. Dann `bash viz3/planer/bauen.sh viz3/dist/planer` (10 s) und `bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_3d:hang`.
  In der 3D-Seite braucht ein Test `?gg` in der Adresse; Knöpfe mit `dispatch_event('click')`. Nützlich: `GAME.go('garten')`, `GBAU.view('plan' | '3d' | 'walk')`, `GBAU.add(typ, x, y, o)`, `GBAU.state.items`, `GGFERTIG.zeige(id)`, `GGFERTIG.hin(0)`, `perfTest()`, `window.SITE`, `window.GRUNDSTUECK`.
- Die Welt des Pakets: `GELAENDE` (`welt/gelaende.js`: Höhe an jeder Stelle), `BODENBILD` (Wege, Plätze, Wasser im Bodenbild), `WUCHS` (wo Gras, Wiese, Acker wächst), `HAEUSER`, `LINIEN` (Zäune, Hecken), `BILDER` (Fotos der Stoffe kommen erst, wenn man sie sieht), `SITE` (`grund_ort.js`).
- Eigene Tests laufen auf GitHub mit der Website, wenn `viz3/extra/planer-<thema>/tests.txt` eine Zeile `#website` hat. Mehr als zwei 3D-Tests hintereinander in einem Aufruf brechen im Chat-Rechner ab.
- Abgeben: `git merge origin/planer/haupt`, grün, dann dem Haupt-Thread Commit, was man jetzt sieht, ein Bild. Er mischt etwa alle 20 Minuten ein und stellt live.

### G · `planer/ferne` – Landschaft bis zum Horizont (Ordner `ferne/`)

Heute hört die echte Welt 120 m um das Grundstück auf; dahinter ein Ring mit Stufen am Hang. Ziel: Man steht im eigenen Garten und erkennt die Hügel der Gegend. Echtes Gelände bis 10 … 15 km (Mapterhorn, grobe Stufen, ein paar hundert kB), gefärbt nach Wald, Feld, Ort, Wasser (Vektorkacheln von basemap.de oder OSM), Wald und Dorf bis 600 m als Masse mit wenigen
Dreiecken, Dunst, Jahreszeiten, ohne Stufen und ohne Naht zum nahen Gelände. Höchstens 30 Zeichenaufrufe mehr. Das Paket bleibt unter 400 kB: Ferne getrennt laden und unter `gp-` aufheben; die drei Beispiele bekommen eine erfundene. Erst ansehen, was es gibt: `welt/gelaende.js` (`ring`), `viz3/src/ferne/`, `weltwald/`.

### H · `planer/tempo` – flüssig auf einem Büro-Laptop (Ordner `tempo/`)

Ziel (KONZEPT.md): in 15 s im Garten, höchstens 25 MB, 40 Bilder je Sekunde bei 1280 × 631 auf einem Laptop von 2018 mit Grafik im Prozessor. Zuerst ein Messwerk `tools/planer/tempo.py`, das je Beispiel und je echtem Ort zählt, was auch ohne Grafikkarte stimmt: Shader-Programme, Zeichenaufrufe, Dreiecke, Texturen in MB, Rechenzeit je Modul und Bild, Dateien und MB bis zum
ersten Bild. Dann das Größte zuerst: Programme zusammenlegen, Nachbarbäume und Häuser gröber mit der Entfernung, was man nicht sieht später laden (Spielfigur, Abendhimmel, Ackerpflanzen), große Programmteile erst bei Bedarf. Die Grenzen werden Tests. Aussehen darf dabei nicht leiden (Bilder daneben legen).

### I · `planer/entwuerfe` – fertige Gärten, die auf jedes Grundstück passen (Ordner `entwuerfe/`, dazu `grund_ideen.js` und seine Tests)

Das Regal „Gärten“ setzt fertige Gärten auf die Grenze des Pakets (`grund_ideen.js` füttert den Generator `gbau/gb_ideen*.js`). Ziel: Fünf sehr verschiedene erfundene Grundstücke (Reihenhausgarten 6 × 28 m, steiler Hang, großer Hof, L-Form mit Teich, Kleingarten 300 m²) bekommen je alle Vorschläge, ohne Fehler des Beraters, nichts schwebt oder steckt im Haus, Terrasse an der Tür,
Sitzplatz in der Abendsonne, Wege vom Tor zu den Türen, Rücksicht auf vorhandene Bäume. Rechentest über 30 zufällige Grundstücke, Bilder von jedem Vorschlag. Bekannt: Der Berater meldet an einspringenden Ecken Falsches.

### J · `planer/fotos` – eigene Fotos als Vergleich (Ordner `fotos/`)

Foto hineinziehen, im Plan antippen, wo es aufgenommen ist und wohin es schaut (wenn das Foto es weiß: vorbelegt), die 3D-Kamera steht dann genauso; Schieber zwischen Foto und Plan, „vorher und nachher“ als Bild speichern. Feinabgleich mit drei gezogenen Punkten. Fotos bleiben im Browser (IndexedDB `gp-fotos`), in die Datei nur auf Wunsch und klein. Nie Fotos ins Repo: Tests nehmen
Bilder, die das Programm selbst gezeichnet hat.

### K · `planer/formen` – den Boden formen (Ordner `formen/`)

Terrasse in den Hang, Böschung, Hügel, Mulde, ebene Fläche, Stützmauer mit Höhe, Aushub in m³. Es gibt schon `gbau/gb_gelaende*.js`; prüfen, was davon auf dem echten Gelände des Pakets (`GELAENDE`) stimmt, und den Rest richten: Alles, was auf dem Boden steht, geht mit, im Plan sieht man Höhenlinien und Schnitt, Rückgängig, je Entwurf eigene Erdarbeiten.

### L · `planer/englisch` – zweite Sprache (Ordner `sprache/`)

Deutsch bleibt die Grundsprache, der deutsche Satz ist der Schlüssel. Für das große Programm ein Schritt im Bauen, der alle sichtbaren Sätze der Kopie sammelt und durch eine Tabelle schickt (nichts in `viz3/src` ändern), Umschalter, englische Tabelle: zuerst die kleine Seite, Kopfzeile, Regale, Werkzeuge, Pflanzen (botanisch richtig), dann der Rest. Test: auf dem Hauptweg steht
kein deutsches Wort. Maße und Währung nach Land.

### M · `planer/pruefer` – als neuer Mensch durch alles gehen (nur Tests, eigene Nahtliste, `docs/planer/pruefer.md`)

Geht den ganzen Weg wie jemand, der die App zum ersten Mal sieht, an zehn öffentlichen Orten in zehn Ländern und mit den drei Beispielen: jedes Regal, jedes Werkzeug, bauen, verschieben, Rückgängig, schließen und wieder öffnen, teilen, Abend, Winter, „Genießen“. Sammelt Fehler mit Bild und Weg dorthin, behebt kleine selbst, gibt große an das passende Paket. Schreibt danach die
Kurzhilfe in der App.

## Was der Haupt-Thread selbst macht

Etappe 0: Speicherraum, zweiter Eingang, die Naht im großen Programm (Gelände, Grenze, Sonne, Bestand aus dem Paket statt aus Ratscher), der 3D-Planer mit den drei Beispielen, Messung, Entscheidung A oder B; dazu Zusammenführen, Prüfen, Live-Stellen und die Abstimmung mit dem Ratscher-Chat.
