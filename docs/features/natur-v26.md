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

Auf GitHub, im Browser, jeweils auf dem gemeinsamen Stand aller sieben. „Gesehen“ heißt: Bilder angesehen, nicht nur grün.

| Lauf | Stand | Was |
|---|---|---|
| 51331370458 | 3e1b3771 | Abendlicht und Musik: natur_stimmung 23, natur_strom_anlage 27, natur_bach:abend 10, natur_gaeste 32, natur_verweilen:musik 14, natur_haeuser 17, natur_haus1 10 – alle grün, gesehen |
| 51337233934 | d76a5cbd | der erste gemeinsame: garten_klar 48, garten_wasser 16, garten_wasser2 36, garten_zaeune 12, garten_kalender 7, natur_menue:nur,weg,ding 25, natur_jahre 14, natur_aussen:abend 12, natur_gaeste 32, natur_hirnholz 37, natur_innen:kurz 39, natur_ernte:ernte 17 |
| 51346087395 | 38363562 | der große, 60 Themen auf 17 Rechnern: 45 ganz grün, darunter alle zehn fertigen Gärten und acht Stile (140 Punkte), natur_ordnung 43, natur_wege 51, garten_griff 75, garten_griff3 68, garten_frei 55, garten_ansicht 50, gartenplaner 50, v25_haerte:speichern+wechsel 41 (alte Entwürfe im Browser), v25_haerte:nachbau=zufall 6 und karten:um 6 (jede Karte, jeder Knopf) |
| 51356620703 | 7dc04cd1 (das Programm von V26) | Folgelauf mit allem, was rot war, und dem, was die letzten Änderungen berühren: 18 von 23 Themen ganz grün, darunter natur_fluss:oben 5 (Wände, gesehen), v25_blick:bluete 3 (Oktober ocker und rot, gesehen), garten_rahmen 64, garten_oeffnung 27, v25_haerte:nachbau=schutz 5 |
| 51363120864, 51367011401, 51367981229 | dasselbe Programm | die fünf übrigen, nachdem die Tests berichtigt waren: garten_ideen_regal, natur_fluss:stehen, natur_tagebuch, natur_fluss:entsteht, garten_buendel_fern |
| Prüfpaket 51355043605, Prüfen 51355043936 | 3cfe7642 | alles grün; danach kam nur noch der Klick auf Türen dazu |
| Prüfpaket 51372871236, Prüfen 51372871274, Feature 51372892160 | a344d3c2 | **der Stand, der online ist**: alles grün |

Was im großen Lauf rot war, und warum:

- **Fehler im Programm, behoben:** Zwei Häusern fehlten von oben die Wände (`fluss`, gefunden im Bildvergleich, neuer Test `natur_fluss:oben`). Der große „Regenplatz“ bekam am Bungalow einen Platz, an den er nicht passt: Die Platzsuche kannte
  das Vordach nicht, das dort vor der niedrigen Traufe frei steht; jetzt wägt sie die Ecke da ab, wo sie stehen wird. Beim ersten Öffnen eines langen Regals stand die Seite bis zu einer Sekunde, weil für den Preis auf jeder Karte
  das Ding gebaut wird; das rechnet jetzt der Rechenfaden im Voraus (`GBENTWURF.preise`, 277 Preise, alle gleich).
- **Im letzten Test gefunden, behoben:** Ein Klick auf die Tür des Wohnwagens, des Gewächshauses oder den offenen Kleiderschrank tat nichts oder etwas anderes: Ein Ding dahinter oder daneben nahm ihn weg (seit die Räume eingerichtet
  sind, V23). Jetzt meint der Klick die Tür, die unter dem Zeiger ist (`game/input.js`, `game/play.js` tap). Neuer Test ohne Browser: neun Türen, von beiden Seiten, auf und zu (`v25_haerte:nachbau=tueren`).
- **Test, nachgezogen:** `farb_buendel` schaltete die zusammengelegten Bäume nicht mit ab und verglich ein doppelt gezeichnetes Bild. Acht alte Gartentests prüften die Werkstatt, die Garage oder die Säcke eines anderen Bauzustands (`haerte`).
- **Test, im Folgelauf nachgezogen:** drei Zeitgrenzen für den geteilten Rechner auf GitHub (ein Schritt 103 statt 90 ms, erster Klick 279 statt 250 ms, erstes Regal 345 ms); `natur_tagebuch` tastete das Foto zu grob nach Ecken ab;
  `garten_buendel_fern` war seit V22e nicht mehr gelaufen und kannte weder die Säge als Ding von heute (V25) noch die neue Schwelle von 1,9 Bildpunkten.

## Offen

- **Erster Klick auf einen fertigen Garten:** Ein Stück von etwa 0,15 bis 0,3 s bleibt (GitHub-Rechner): der neue Entwurf und das Wegräumen der kleinen Dinge von heute (`werk/platz_loesen.js` heraus). Vorher waren es zweimal 1,75 s.
- **Erstes Öffnen von „Bauten“** kostet auf GitHub noch 0,34 s (vorher 0,98 s), alle anderen Regale unter 0,1 s; an den Karten selbst liegt es nicht.
- **Regale in den ersten Sekunden:** Der Rechenfaden beginnt mit den Preisen, wenn der Start durch ist, und braucht einige Sekunden. Wer vorher ein langes Regal öffnet (oder am Telefon, dort läuft er nicht), wartet wie bisher.
- **Kartenbilder der Gehölze** zeigen noch das alte Blaugrün (`garten_bilder_rechnen:--art+pflanze`).
- **Pflanztisch und Terrasse** am Bach bestehen aus bis zu neun Netzen mit wenigen Materialien; zusammengelegt wären es etwa elf Aufrufe weniger.
- **Weniger Aufrufe unter dem Werkstattdach** (`fluss` 158c19e7) liegt fertig, im Browser noch nicht gesehen.
- „Als Film sichern“ bleibt abgeschaltet. 200 unbenutzte Namen, die der Lint nennt, sind noch da.
