# V25 – Zusammenführung (feat/natur-v25)

Grundlage: V24 (live seit 23.12.2026, 07:15). Hier steht nur, was beim Zusammenführen entschieden wurde; die Themen haben ihre eigenen Beschreibungen (`natur-<thema>.md`).

## Drin

| Thema | Stand | Worum es geht |
|---|---|---|
| haerte | 533191dd, 5687fe08 | alles einmal benutzt: Kopien mit Kabeln und Rohren, genaue Orte, Rückgängig ohne Leerschritte, Nachbau in node; zwei offene Fenster überschreiben sich nicht mehr |
| menue | 62bcc173 | eine Ordnung für alle Fenster, „Nur der Garten“ (G) mit Bild sichern, Startseite, Knöpfe am gewählten Ding, leiser Platz-Finder |
| sinn | 88f5cc09 | was schwebte oder ineinander steckte; Sträucher von heute weichen; Leitungen im Boden |
| blick | fb83ca30 | Rasen, Wiesen, Erde, Felder, Kies, Abendton, Schnee auf allem, Eiche am Baumhaus, Nachbarhof |
| roboter | 7ed9ba50 | Mähroboter mit Streifen und Station, Beetroboter, Ventilkasten, Fühlermast, Mikrosprüher, Erntenetz, Gewächshaus lüftet sich selbst |
| stimmig | 958d0f27 | ein Gedanke je Garten, Rücken für jeden Platz, eine Pflanzung, ein Ton für alle Häuser |
| maschinen | ecb3a89a | zwanzig Holzmaschinen im Regal „Technik“ |
| werkstatt | befe54c6 | jede Maschine und Bank von heute lässt sich stellen, kürzen, wegstellen; Unterstand umbauen, neue Halle |
| fertigung | c47e7b56 | die Fräse bei der Arbeit, die ganze Kette gerechnet, Magazin, Greifarm, Tauchbad, Laser |
| pflege | 4dccdd30 | wie viel Arbeit der Garten macht, Wege zu weniger, Urlaubsprobe, Automatik |
| praxis | bb2f8c31 | ehrliche Preise und Stunden, Einkaufsliste, „Dieses Wochenende“ |
| erleben | a7ec80be | Rundgang, Hineingehen, Licht blendet über, der Planer öffnet im schönsten Licht |
| drinnen | 9e279c3e | jeder Raum mit eigenem Licht, Sonnenstrahl mit Staub, Spuren vom Wohnen |
| innen | e322bb2b | Ofenrohr durchs Dach, Licht aus Fenstern und Türen, Einrichten von oben, Ausbau als Schritte |
| fluss | 436ee3a3 | der Ladebildschirm wartet nur auf die Programme des ersten Bildes, spätere halten kein Bild mehr an, Kleinteile gebündelt |
| waerme, strom | 51b07331, 0980ef90 | Schornstein sitzt im Dach, Feuerlicht bleibt im Haus, Lampen beleuchten Gras und Wände, Perlen beim Messen |
| gaeste | 97bed5c9 | neun Feste, Anreise, Programm, Mitmachen |

## Nahtstellen

- **Pflanzung der Beete** (`gb_ideen_natur.js`, `pflanzungFuer`): die Regel von `stimmig` (eine Pflanzung je Garten, eine zweite am Hauptplatz, Farn im Schatten), gerechnet mit der Sonne von heute aus
  `sinn` (`s6h`, ohne den Pavillon, den es nicht gibt). Farn in voller Sonne nur unter einer geplanten Krone.
- **Gehölze der Stile:** die Auswahl von `stimmig` (Felsenbirne, Feldahorn, Hainbuche); sie enthält keine Eibe, damit ist auch der Fund von `sinn` erledigt.
- **Planer öffnen** (`gb_modus.js`): `menue` wählt die Ansicht beim Öffnen, `haerte` sagt danach einmal, wenn ein Entwurf Dinge aus einer neueren Fassung enthält.
- **Kopf eines fertigen Gartens** (`gg_fertig.js`): der Satz mit der Idee (`stimmig`), „Rundgang“ zuerst (`erleben`), dann „Hineingehen“, der zweite Platz mit seinem Namen, „Ans Feuer setzen“ und der gemeinsame Farbton. Nichts fällt weg.
- **Schornstein am Rundhaus:** 40 cm über dem höchsten Punkt der Kuppel (`waerme`, 1. BImSchV § 19); `sinn` hatte denselben Fehler gefunden und etwas niedriger gebaut.
- **Mähroboter:** fährt nach `pflege/rob_leben.js`; aus `vs/vs_strom_leben.js` und `vs_strom_leben_rein.js` ist er heraus. `natur_strom` prüft ihn dort, die Anlage steht in `natur_strom_anlage`.
- **Kleinteile in den Kosten** (`gb_liste.js`): je Bauart gezählt (`praxis`), auf fertig gekaufte Maschinen kommt nichts obendrauf (`maschinen`).
- **Aufbau von Geräten** (`vs_werk.js`): drei Themen bringen ihre Schritte in derselben Form mit, als `vs`, `werk` oder `auf`.
- **Licht in den Räumen:** Steht man in einem Raum, rechnet `drinnen/raumlicht.js` sein Licht; die gemalten Lichter von `gb_haus_schein.js` und die Tageslampe von `gg_innen_raum.js` treten so lange zurück. Außen bleiben die Laternen.
- **Gewächshaus:** Die Lüftung von selbst (`roboter`) ist eine Wahl; ohne sie bleibt ein Plan von vorher in Bild und Preis, wie er war (die Prüfung „a plan from before is untouched“ hatte recht).
- **Dach der Werkstatt** (`blick`): Schnee, Regen und Schatten fragen `WORKS.daecher()`; ist der Unterstand abgebaut (`werkstatt`), gibt es dort keins.
- **Datenzeile der Maschinen** (`gb_modus.js`): Die Eigenschaften fragen jedes Ding mit `masch` nach `zeile(o)`. Die Stücke der Fertigung hatten sie nicht, ihr Fenster brach ab; jetzt antworten alle (`fert_typen.js`, Test in
  `v25_sinn.test.mjs`).
- **Vier Knöpfe am gewählten Ding** (`gg_amding.js`): nie über einem offenen Fenster; liegt das Ding dahinter, bleiben sie weg.
- **Feuchtes Beet:** im September blühen dort Astern (`gb_pflanzung.js`), damit von Mitte Mai bis Ende September überall etwas blüht.

## Läufe

- 51270167373 (e6cb9f0c): der erste Prüfstand. 51274110663 (b1122d6c): 43 Themen, 32 ganz grün, elf mit zusammen 15 roten Punkten, davon acht nur im Test. Was im Programm lag: „Andere Ausführung“ einer Maschine, Esc in
  „Pflege“ öffnete das Spielmenü, Knöpfe hinter Fenstern, abends zu dunkle Räume. Alles im Folgelauf (Liste in `viz3/extra/natur-v25/tests.txt`).
- 51280323948 (bd44c42a): der Folgelauf, 13 von 15 Themen ganz grün. 51284968533 (6b1bca0a, **V25a**): alles grün.

## V25b – die zweite Fuhre

Auf V25a (6b1bca0a) liegen die neueren Stände aller Themen; dazu `gaeste` ec337b38 (Gesichter) und `fluss` (Start unter Windows halb so lang).

- **Ein Garten entsteht** (`gg_ideen.js` `zeigeLangsam`): `fluss` baut die Dinge vorab in Häppchen und setzt sie vom Haus nach außen; `erleben` hält dabei das Bild von vorher und blendet über, sobald alles steht. Beides zusammen:
  kein Stillstand und kein halbfertiges Bild. Der Satz unter dem Bild zählt mit und sagt am Ende, wo der Garten liegt (`stimmig`).
- **Raumlicht und gemeinsame Programme** (`core/assets.js` `patchSV`): Die Zahlen eines Materials (Innenlicht, Verwitterung) sind Uniforms (`fluss`), das Raumlicht (`drinnen`) rechnet mit ihnen weiter. Ein Programm gilt jetzt für ein- und
  zweiseitige Flächen, `DOUBLE_SIDED` sagt also nichts mehr über das Material: Was dünn ist und Licht durchlässt (Vorhang, Blatt, Schirm), steht in `uSvDim.z`.
- **`GG.kommt`** hatten `menue` und `fluss` zugleich gebaut; es gibt die Frage nur noch einmal.
- **Pflegerechnung:** `beet` im Vertrag eines Geräts heißt in der Rechnung `stauden` (`pf_aufwand.js` übersetzt), damit zählt, was Hühner und Schubkarre in den Beeten abnehmen.
- **„Was ist neu?“** hat eine eigene Liste „V25b“ mit sechs Karten; wer V25a schon gesehen hat, bekommt nur diese.
- **Kartenbilder:** alle zusammen 16.265 kB von erlaubten 16.384 kB. Wer noch ein Bild bringt, muss eines verkleinern.
- **Lauf 51288703097** (b9771116): 54 Themen, 49 ganz grün. Am Programm lagen zwei: Die Schubkarre, die mitkommt, fiel zurück (`roboter` 7d1c65e9), das Teehaus war abends zu dunkel (`drinnen` 5593350e).
- **Lauf 51295249905** (ea11d095): Beides ist dort im Browser grün, smoke auch. Rot blieb der Film.
- **„Als Film sichern“ ist abgeschaltet** (`gg/gg_film.js`, `kann`): Zweimal war nach sieben Minuten keine Datei da, bis zum Ende gelaufen ist er in keinem Browser. Der Knopf am Ende des Rundgangs ist damit weg, der Test prüft genau
  das und nimmt den ganzen Weg wieder auf, sobald `kann` es wieder erlaubt.
- **Geänderte Grenzen in `natur_fluss:entsteht`:** Hinter dem gehaltenen Bild sind die Häppchen 36 statt 8 ms groß (`erleben`). Der Test verlangt jetzt mindestens vier Schritte und keinen über 90 ms.
- **Für V26:** `haerte` 28fd0529 („Aufbau zeigen“ zeigt auch die Pflanzen am Baumhaus), zurückgenommen mit 2162c9d7, weil er in keinem Lauf war; wer ihn will, nimmt diesen Commit zurück. „Gute Aufstellung“ in der Werkstatt rechnet
  nebenher: Wer sofort danach „Rückgängig“ drückt, bekommt einen anderen Plan (`werkstatt`).

## Offen für V26 (Schlussbericht der Zusammenführung, 23.12.2026)

1. **Werkstatt:** „Gute Aufstellung“ rechnet nebenher. Wer sofort danach „Rückgängig“ drückt, bekommt einen anderen Plan.
2. **Fertiger Garten, erster Klick:** Die Seite steht zweimal rund 1,75 s. In node gemessen (Hängemattengarten, 3,3 s in zehn Stücken): `rueckzug` 0,65 s (baut für die Platzsuche ein ganzes eingerichtetes Haus), Grundstück
   lesen 0,62 s, Pflanzen füllen 0,61 s, letzte Prüfung 0,59 s. Hebel: Haus zur Platzsuche ohne Einrichtung bauen, das gelesene Grundstück behalten, zwischen den Teilen ein `yield`.
3. **Aus der Nähe:** Blüten geplanter Sträucher wirken wie Papiersterne (`gplan/gp_bluete_form.js`). Im Stil „Selbstversorger“ hängt ein Baum so tief über den Weg, dass er zu Fuß die Sicht verdeckt. Sieben der acht Stile haben
   abends kein Licht am Weg (Anleitung in `v25-stimmig.md`).
4. **Kartenbilder:** 16.297 von 16.384 kB sind belegt. Ein neues Bild geht nur, wenn ein altes kleiner wird. „Kinoabend“ und „Spielplatz am Bach“ haben noch Zeichnungen statt Fotos.
5. **Doppelt vorhanden,** Kandidaten zum Zusammenlegen: Abendlicht aus sechs Quellen, fünf Arten Lichterketten, Musikbox und Radio, „Was blüht“ an drei Stellen, mehrere Hängesitze und Bachübergänge, zwei Außenküchen (Liste in
   `natur-zusammen.md`).
6. **Tests:** Über sechzig ältere Gartentests starten ohne `bauphase=0`, also nicht im Garten von heute. Die 2.000 Einheitentests brauchen auf GitHub gut sechs Minuten; `tools/check.sh` nennt die langsamsten.
7. **Kleineres:** Große Wiesen wachsen in „Jahre“ nicht mit, das Kräuterbeet ist nicht erntbar, Gäste treten keine Pfade aus, für runde Dächer fehlt die Rechnung zu Schnee und Sturm.
8. **Abgeschaltet oder draußen:** „Als Film sichern“ (`kann` in `gg/gg_film.js`), `haerte` 28fd0529 (2162c9d7 zurücknehmen), der ruhige Ladebildschirm `laden` 33d861ae (startet nicht nachweislich schneller, Entscheidung bei Falko).
9. **Ein Herstellername** steht seit Längerem auf dem Typenschild des Trommelschleifers (`garden/workshop.js`), in `werk/werk.js` und `strategie/st_data.js`; 3D-Modelle sollen keine Namen tragen.
