# Alltägliches rund ums Haus: Trampolin, Wäschespinne, Mülltonnen …

Wer den Garten einer Familie plant, sucht zuerst nach dem Trampolin, dem Planschbecken, dem Platz für die Mülltonnen. Bis zum 28.12.2026 gab es das Regal voller Laternen und Kräuterspiralen, aber von 250 Alltagswörtern brachten fast 100 nichts oder das Falsche.
Seitdem stehen 31 Dinge und ein Carport im Regal **beider** Gärten (F3), seit dem 30.12.2026 zwölf weitere: `viz3/src/gg/gg_alltag_dinge.js` (Daten), `gg_alltag_spiel.js`, `gg_alltag_haus.js`, `gg_alltag_mehr.js` und `gg_alltag_auto.js` (Modelle), der Carport als fertige Ecke in `gbau/gb_katalog.js` (`VORLAGEN`).

| Wo | Was |
|---|---|
| Dinge, „Spiel und Spaß“ | Trampolin mit Netz, Rutsche, Spielturm, Kletterkuppel, Wippe, Spielhaus, Planschbecken, Aufstellpool, Fußballtor, Tischtennisplatte, Basketballkorb, Matschküche, Slackline, Gartenschach, Reck |
| Dinge, „Sitzen und Tische“ | Strandkorb, Hollywoodschaukel, Loungeecke, Sonnensegel, Markise (hängt an der Hauswand), Ampelschirm |
| Dinge, „Haus und Werkzeug“ | Wäschespinne, Mülltonnen (vier Arten, Box für zwei oder drei), Fahrradständer, Briefkasten |
| Technik, „Wärme“ | Wärmepumpe (Außengerät) |
| Dinge, andere Gruppen | Gasgrill, Kaninchenstall, Hundehütte, Rankgitter mit Clematis, Pflanzkübel mit Gräsern, Sonnenuhr, Vogelscheuche, Fahnenmast, Kreidetafel |
| Wege | Auto in drei Farben, neben den Einfahrten (`docs/features/natur-pflaster.md`) |
| Ecken | Carport: Gründach auf vier Pfosten über Kies, 3,20 × 5 m |

- **Maße** (`mass`: Breite, Höhe, Tiefe in Metern) sind die üblicher Stücke aus dem Handel. Der Test vergleicht sie mit dem Modell.
- **Preise** (`preis`) sind geschätzt: ein mittleres Stück aus dem Laden, Ende 2026. Das Auto kostet 0 € (`umsonst`), niemand kauft es für den Garten.
- **Am Hang:** Was `hang: [halbe Breite, halbe Tiefe]` hat, neigt sich mit dem Boden: Auto, Slackline, Reck, Schachfeld. Was `laengs: true` hat, stellt sich längs zum Weg, auf dem es steht.
- **Freier Platz ringsum** (`platz: 2`, Meter): Trampolin, Rutsche, Turm, Kuppel, Wippe. Es steht auf der Karte, und der Berater sagt es, sobald Grenze, Haus, Baum oder ein anderes Ding näher steht (`gbau/gb_regeln.js`, Hinweis `freiraum`). Flaches und Hängendes zählt nicht.
  Die 2 m nennen die Anleitungen von Spielgeräten für private Gärten, zum Beispiel [KRAXXL „The Frame“](https://cdn.simba-dickie-group.de/downloads/800055702/800055702_manual.pdf) und [Lifetime 91147](https://assets.dehner.de/docs/2048510_Aufbauanleitung.pdf), dazu der [Ratgeber von OTTO](https://d.otto.de/files/001_2019_bmd_ratgeber_spielgeraete.pdf) und für Trampoline [Öko-Test](https://www.oekotest.de/kinder-familie/Trampolin-im-Garten-Die-wichtigsten-Sicherheits-Tipps_12822_1.html).
- **Wärmepumpe:** steht bei fast jedem neuen Haus im Garten und bestimmt, was daneben noch geht. `haus: true` heißt: Sie gehört zum Haus, kostet auf der Karte nichts und kommt nicht in die Einkaufsliste. `vorn: 1` (Meter) lässt den Berater sagen, wenn davor ein Haus oder ein Ding steht oder wenn sie über die Grenze bläst (Hinweis `luft`). Der Tipp `waermepumpe` nennt den Schutzbereich bei Propan und die Nachtwerte der TA Lärm (Nr. 6.1: 40 dB(A) im allgemeinen, 35 im reinen Wohngebiet).
  Quellen: 30 cm zur Wand und bei R290 1 m zu Fenstern, Türen und Lichtschächten nennt [Bosch Home Comfort](https://www.bosch-homecomfort.com/de/de/wohngebaeude/wissen/heizungsratgeber/waermepumpe/waermepumpe-aufstellort/), 1 m vor dem Ausblas und die Maße (1,10 × 0,97 × 0,45 m) die [Übersicht der Vaillant aroTHERM plus](https://reduco.ai/blog/heizung/waermepumpe-aussengeraet). Den Schall rechnet der Schallrechner des Bundesverbands Wärmepumpe, der Planer rechnet ihn nicht.
- **Kaninchen:** 6 m² für zwei, der Stall allein ist zu klein ([Tierärztliche Vereinigung für Tierschutz, Merkblatt 157, September 2019](https://www.landkreis-passau.de/media/10279/tvt-mb_157_heimtiere-kaninchen_092019.pdf)).

## Ein neues Ding

1. **Modell** in `gg_alltag_spiel.js`, `gg_alltag_haus.js` oder `gg_alltag_mehr.js`: `alname: K => { … }`, x quer, y in die Tiefe mit der Vorderseite bei +y, z nach oben, in Metern, unten auf 0. Höchstens rund 3.000 Dreiecke. Teile mit eigenem Namen (`K.teil('wiegt', [x, y, z])`) bewegt `gg_dinge_tun.js`.
2. **Eintrag** in `DINGE` (`gg_alltag_dinge.js`): `id` beginnt mit `al-`, `text` bis 112 Zeichen, `such` mit den Wörtern, die jemand tippt. Dazu, wo nötig: `platz` (siehe oben), `haft` (was die Wand berührt, `gg_dinge_wand.js`), `nutzen` (sitzen, liegen). Netze und Draht sind Stoffe mit `hauch: true`: ein durchsichtiges Bild ohne Schatten.
3. **Gruppe** in `gg_ordnung.js` (`'al-…': 'dinge/…'`), gleichartige Dinge zu einer Karte in `gg_familie.js`.
4. **Suche:** das Wort in die Liste `WORT` in `viz3/test/unit/natur_ordnung.test.mjs` eintragen. Findet die Suche es nicht, gehört es in `such` oder in `WORTE` (`gg_ordnung.js`), auf Englisch in `ENGLISCH`.
5. **Bild:** `python3 viz3/build.py --fast`, dann `bash tools/browser_lock.sh python3 tools/garten/bilder.py --nur moebel-al-…`. Der Planer holt die Bilder von der Hauptseite. Bis sie dort liegen, steht das Ding in `NEU` (`viz3/planer/naht_bilder.py`), und `bauen.sh` legt sein Bild zum Planer.
6. **Englisch:** `englisch.md`, „Neue Sätze nachziehen“.
7. **Prüfen:** `node --no-warnings --test viz3/test/unit/alltag_dinge.test.mjs viz3/test/unit/natur_ordnung.test.mjs viz3/test/unit/v26_familie.test.mjs viz3/test/unit/garten_bilder.test.mjs`.
   Eine fertige Ecke (`VORLAGEN` in `gbau/gb_katalog.js`) muss ohne einen einzigen Hinweis des Beraters stehen, das prüft `gbau.test.mjs`: Der Carport brachte erst 21,6 m² Kies mit, ab 20 m² rät der Berater ab.

**Ein eigenes Zeichenprogramm** kommt mit den Netzen dazu (Bild und durchsichtig ohne `alphaTest`): vor dem Livegang einmal unter Windows bauen lassen (`grafik.md`).

**Fehlt noch:** Regenschirm, Motorrad, Laufrad und Roller, Teppichstange, Schranke. Beim Auto fehlen andere Größen (Kleinwagen, Transporter, Wohnmobil).
