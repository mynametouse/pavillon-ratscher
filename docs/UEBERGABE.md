# Übergabe – Stand und offene Punkte (31.12.2026, 19:50, V67, Produkttest und Konten)

Für jede neue Sitzung. Erster Satz an sie: „Lies docs/UEBERGABE.md und mach mit den offenen Punkten weiter.“ Danach `docs/WORKFLOW.md` (bauen, testen, veröffentlichen),
`docs/PARALLEL.md` auf `src` (wer arbeitet gerade woran) und nur das, was dein Thema braucht: `docs/features/<thema>.md`, `docs/ARCHITECTURE.md` (Modulkarte).
Bis V21q stand hier ein langes Protokoll (97 kB); es liegt im Git-Verlauf dieser Datei (Stand b488fe4e). Was wann kam, steht in `docs/CHANGELOG.md`.

## Worum es geht

Browser-Modell in 3D (three.js r169, ES-Module) von Falkos echtem Garten bei Ratscher in Thüringen: Garten planen, anschauen, darin herumgehen, und ein Spiel in der Gegend drumherum. Oberfläche deutsch, Code-Kommentare englisch.
Website https://mynametouse.github.io/pavillon-ratscher/ (öffentlich), Stand der Arbeit `…/status/`. Repo `mynametouse/pavillon-ratscher` (öffentlich), Steuerung und Fahrplan im privaten Repo `mynametouse/pavillon-steuer`.

Der Garten: rund 1.350 m² am Hang, Bach und Weg an der Grenze, kein Strom- und kein Wasseranschluss. Holzhaus, Bungalow, Carport mit Wohnwagen, Waschhaus, Gewächshaus, offene Werkstatt mit Blockbandsäge, alte Garage auf einer Betonplatte.
Falko nutzt ein **Dell Latitude 7290 mit Onboard-Grafik, Fenster 1280 × 631 bei Faktor 1,5**.

## Stand

- **31.12.2026, 19:50: V67 in Falkos Garten** („Womit anfangen?“, Gartenjahr im eigenen Kalender, Blumenbilder als WebP; `docs/features/garten-kalender.md`). **Das zweite Konto arbeitet wieder**, auf Falkos Wunsch mit vielen Helfern: Sein Auftrag sind die acht Pakete in `docs/planer/von-falko.md`, F17. Im ersten Konto entsteht der Ladebildschirm des allgemeinen Planers (F16: `viz3/planer/schau*.js`) und die Bedienung für alle (Kontrast, Tastatur, Finger: `viz3/test/planer_zugang.py`).
- **31.12.2026, 15:45: Konten, Testseite und öffentliche Seite des allgemeinen Planers** (Falko, 13:04): Wer testet, behält seinen Garten und öffnet ihn auf jedem Gerät. Neues ist auf der Testseite an und auf der öffentlichen aus, bis Falko es in der Auswertung freigibt; einzelne Konten können Zusatzfunktionen bekommen. **Alles in `docs/planer/konten.md`.** Die öffentliche Seite https://mein-gartenplaner.pages.dev ist gebaut und zu, bis Falko sie öffnet. Kein Mailversand, kein Bezahlen; was dafür fehlt, steht dort. **Die Datenbank `gartenkonten` fragt keine Sitzung ab** (so steht es im Datenschutz).
- **31.12.2026, 12:05: Der Produkttest „Gartenprobe“** (Falko, 8:43 und 9:42): Der allgemeine Planer bekommt 50 Tester. Eigene Website mit Dienst und Datenbank (EU) bei Cloudflare: https://gartenprobe.pages.dev; Vorschau ohne Speichern unter `…/gartenprobe/`. Aufgaben, Rückmeldung, Auswertung mit „Verbessern“, beide Claude-Konten lesen mit eigener Unterschrift. **Alles in `docs/planer/erprobung.md`, für die Arbeit mit Rückmeldungen der Skill `rueckmeldungen`.** Termine: Probelauf 4. bis 10. Januar mit 5 Leuten, alle 11. bis 24. Januar. Der allgemeine Planer steht unter `…/planer/` auf seinem 21. Stand (a1078494f, 14:05), auf der Testseite auf dem 22. (2a0a11b4c); der 23. mit dem ersten Augenblick und den Fragen zur Grenze ist in Prüfung.
- **31.12.2026, 01:45: V66b – Beim Schreiben kommt nichts dazwischen** (Straßen-Chat): Wird ein Fenster neu gezeichnet, während man darin schreibt, bleibt das Feld stehen (`gg_rahmen.js` `fill`); Tab führt ins nächste Maß; Buchstaben in Zahlenfeldern sind Tasten des Gartens.
- **31.12.2026, 01:13: V66 – Umstellen, was heute schon dasteht, und „Nur der Garten“** (Straßen-Chat): Bank, Baum, Hütte und Garage von heute lassen sich zu Fuß umstellen, auch nebenan (`gg/gg_zufuss_heute.js`, `docs/features/zu-fuss-umstellen.md`). „Nur der Garten“ im Regal „Gärten“ lässt vor dem Haus alles, wie es ist (`docs/features/entwurf.md`, „V66“). Der allgemeine Planer hat das alles mit seinem zwanzigsten Stand (live 02:32; der neunzehnte seit 30.12., 23:58): einzelne Schrebergärten von der Karte (`docs/planer/schreber.md`) und die Grenze später ändern (`docs/planer/karte.md`). **Damit ist alles umgesetzt, was Falko am 30.12. geschrieben hat** (F7 bis F11 in `docs/planer/von-falko.md`).
- **30.12.2026, 23:23: V65 – Umstellen, wo du stehst** (Straßen-Chat): ein Klick nimmt, Hinschauen trägt, ein Klick stellt hin (`gg/gg_zufuss.js`); Vorschläge mit lesbarem Plan; „Bestand darf sich ändern“ zeichnet jetzt derselbe Motor, mit allen Vorlagen; Pflaster, Auto und neun Dinge; im Werkstattfilm kommen und gehen beide und tragen Brille und Gehörschutz; spätere Besuche laden rund ein Fünftel schneller (`boot/laden_vorrat.js`).
- **30.12.2026, 16:30: V64 – Mitten im Garten stehen** (Straßen-Chat): Die Verbesserungen des allgemeinen Planers gelten jetzt auch in Falkos Garten (echte Stauden aus der Nähe, ruhige Fenster, freier Platz beim Gehen), Preise rechnen Bäume und Sträucher mit, alle Fotos der Vorlagen sind neu, das Handy lädt in Portionen. **Ursache der Abstürze im iPhone-Simulator:** Safari beendet die Grafik, wenn sie 15 Sekunden am Stück beschäftigt ist. Falko hat am 30.12. (13:21) Helfer erlaubt, wo sie sinnvoll sind, und (14:28) gebeten, dem zweiten Konto zu helfen, solange es pausiert: `docs/planer/an-planer.md`, oberster Eintrag.
- **30.12.2026, 12:09: V62 und V63 – Der Garten ohne Netz, und die leichte Fassung fürs Handy** (Straßen-Chat): Auf Handy und Tablet liegt der Garten nach dem ersten Öffnen auf dem Gerät; dort braucht er viel weniger Speicher, die Bäume stehen wie am Laptop. Das Programm ist auf der Website eine eigene Datei (`programm/…js`). Alles in `docs/features/auf-dem-handy.md`. Offen: Rückmeldung von Falkos iPhone 12 mini.
- **30.12.2026, 10:05: V61 – Von Garten zu Garten, und schneller geladen** (Straßen-Chat): kurzer Kopf im Regal, „Rückgängig“ holt den vorigen Garten zurück, eigene Pflanzen in einer Vorlage bleiben (`docs/features/entwurf.md`); 3,7 GB weniger Wegwerfdinge beim Laden (`docs/features/natur-laden.md`). In Arbeit: V62, der Garten auf dem Handy ohne Netz (`viz3/extra/ohne-netz/`, `gg/gg_ohne_netz.js`).
- **30.12.2026, 08:12: V60 – Falkos Garten auf dem Handy** (Straßen-Chat): dieselbe Adresse, alles mit dem Finger, gemessen am iPhone 12 mini; Werkstatt als Blatt von unten, ein Fenster auf einmal, Knöpfe statt Tasten, selbst sägen, bohren und nageln, Home-Bildschirm mit Code für die Kamera (`docs/features/auf-dem-handy.md`). Dazu der Speicher (`core/netz_leicht.js`), der Weg zurück, wenn Safari die Seite schließt (`boot/ohne_3d.js`), und die zweite Fassung des Skills `gartenentwurf`.
- **30.12.2026, 04:42: V59 – der Garten auf Papier, beide Planer auf einer Basis** (Straßen-Chat): „Gartenplan drucken“ gibt eine Mappe wie vom Gartenbüro (Plan im Maßstab, Bauplan zum Ausmessen, die Idee, Bauzeitenplan mit Monaten, jede Pflanze je Beet, Einkauf nach Händlern, das Jahr im Garten), `docs/features/papier.md`. Dazu der vierzehnte Stand des allgemeinen Planers und ein Link, der den Brettfilm sofort startet (`?bretter`). `src` und `kern/planer` sind damit wieder eins.
- **29.12.2026, 22:23: V58 – Bretter aus ganzen Platten** (Straßen-Chat): Vor dem Leimen wird nichts gesägt, geteilt wird erst die Scheibe auf der Tischkreissäge, aus den Streifen werden weitere Bretter. Schalter „Der Block: Wie heute | Ganze Platten“ für jede Stufe der Fertigung, im Bereich „Werkstatt“ als Stufe und als Haken; gerechnet und im Film zu sehen für Groß (22 Bretter), Mittel (22) und Klein (50) (`docs/features/natur-fertigung.md`, V58). Niemand hat so einen Block bisher gebaut.
- **29.12.2026, 00:50: V57 – vier Vorlagen mehr in der einen Bibliothek** (Straßen-Chat): Kiesgarten, Regengarten, Gartenzimmer und Kleiner Hof, jede nur dort, wo das Grundstück dafür gemacht ist (`passt(L)`); bei Falko erscheint der Kiesgarten (`docs/features/entwurf.md`). **Danach Pause auf Falkos Wunsch** (28.12., 22:14: „Ok bringe die Version noch online und pausiere dann erstmal“).
- **28.12.2026, 21:29: V56 – eine Vorlagenbibliothek** (Straßen-Chat): fünfzehn ganze Gärten in `viz3/src/entwurf/entwurf_vorlagen.js`, jedes Thema einmal, für Falkos Garten und für jedes andere Grundstück; jede Karte mit Foto bei Tag und am Abend, der Plan klein in der Ecke (`docs/features/entwurf.md`). Enthält den elften Stand des Planers mit dem Notfallweg nach einem Absturz der Grafik (`boot/ohne_3d.js`, `boot/einfach.js`).
- **28.12.2026, 14:44: V55 – jeder geplante Baum und Strauch als seine Art** (`docs/features/natur-gehoelze.md`), **11:04: V54 – der allgemeine Planer im Hauptmenü, eine Bibliothek für beide** (`docs/BASIS.md`).
- **27.12.2026, 21:12: V53 – Licht** (Straßen-Chat): über jedem Platz einer Halle eine LED-Leiste, gerechnet nach ASR A3.4 (`fert/fert_licht.js`), an einem Schalter, der merkt, ob jemand da ist (`gg/gg_werk_licht.js`); zwei Baustrahler neben allem, was im Dunkeln gebaut wird, und der Knopf „Abend“ (`gg/gg_schau_licht.js`); der Berater vergleicht bei kleinen Dingen, was wirklich fest ist (`gb_regeln.js` `ineinander`), und meldet in keiner Halle mehr falschen Alarm. Doku: `docs/features/natur-werkbereich.md`, „Licht (V53)“.
- **27.12.2026, 18:27: V52 – die Werkstatt von oben** (Straßen-Chat): ein Bereich mit vier Seiten (Halle, Einrichten, Zusehen, Kaufen und bauen) statt drei Menüs; Haken für 36 Maschinen und Kniffe mit Minuten, Euro und Einkauf; Maschinen in der echten Halle ziehen; Dach im Hof, wenn der Platz nicht reicht; eine Seite je Maschine; Film von oben; neben der Fräse wird weitergeschliffen. Kein Wagen steht mehr in Regal, Ofen oder Maschine, die Regeln prüfen die Einheitentests (`docs/features/natur-werkbereich.md`).
- **27.12.2026, 14:46: V51 – die heutige Werkstatt am richtigen Platz** (Straßen-Chat): Sie steht am Südzaun, zwölf Meter weiter hinten als bisher, und ist samt ihren Maschinen in jeder Ansicht zu sehen (`BUILD.werkstatt`, `gbau/gb_rahmen.js` rechnet gespeicherte Entwürfe um). Hallen und Garage schließen dicht aneinander (`sr: 'durch'`, `best.garage.dock`). Fertige Gärten und Stile neu gewählt und fotografiert (`docs/features/natur-werkbereich.md`).
- **27.12.2026, 02:00: V50 – der Fräsplatz von Hand** (Straßen-Chat): ein Tisch, auf dem das Brett bleibt, bis alles gefräst ist, statt der großen Fräse. Stufe in der Fertigung, Ausstattung mit Wahl (Brücke, dritte Fräse), Platz in allen fünf Werkstätten, Film mit jedem Handgriff (`docs/features/natur-fertigung.md`, V50). Gezählt 41 statt 88 Minuten je mittlerem Brett, nicht probiert.
- **26.12.2026, 19:31: V49 – die Stufe „Ideen“ in jeder Werkstatt, genauer hingeschaut** (Straßen-Chat): Im Bereich „Werkstatt“ gibt es die Ausstattung „Ideen“ (40 statt 88 Minuten je Brett, gerechnet; `docs/features/natur-werkbereich.md`). Jede Werkstatt und jeder fertige Garten wurde einmal ganz angesehen; behoben ist der Leim auf dem falschen Tisch (`FPLATZ.suche`), die Garage vor dem Öltisch (`GARAGE.gestell`), Leute ohne Kopf, Zweige vor der Linse (`docs/features/natur-film.md`, „Nebenbei behoben (V49)“).
- **26.12.2026, 16:28: V48 – ein Film vom eigenen Garten und von der eigenen Werkstatt** (Straßen-Chat): Der Rundgang spricht (Hans, 65 fertige Sätze) und wird auf Knopfdruck eine MP4-Datei, mit Stimme, nur Musik oder ohne Ton; im Bereich „Werkstatt“ zeigt „Als Film ansehen“ jede Halle vom Leimen bis zum fertigen Brett (`docs/features/natur-film.md`). Der Berater sagt eine Sache nur einmal, Äste enden vor Häusern (`gg/gg_kronen.js`). Neue Sätze für Hans: `tools/film/rundgang_ton.py`, nur aus dem freien Monatskontingent von ElevenLabs.
- **26.12.2026, 11:49: V47 – drei Filme je Bereich und neue Ideen für schnellere Bretter** (Straßen-Chat): „Den Garten planen“, „Die Werkstatt“, „Genießen“, je rund vier Minuten mit Stimme, Kapiteln und Text (`?film=garten|werkstatt|geniessen`; `docs/features/natur-filme.md`). Die Filme liegen auf dem Zweig `filme`, der Livegang holt sie. In der Fertigung die Stufe „Ideen“: 40 statt 88 Minuten je Brett, gerechnet (`docs/features/natur-fertigung.md`, V47).
- **26.12.2026, 01:59: V46 – die Einführung** (Straßen-Chat): ein Film von 80 Sekunden, drei Übungen zum Selbermachen, „Zeig mir“, Tipps beim ersten Öffnen; `…/pavillon-ratscher/?film` zum Weitergeben (`docs/features/natur-einfuehrung.md`). Stimme, Quellen und Ablauf des Films: `pavillon-steuer/werkzeuge/strassen-chat/film/`.
- **25.12.2026, 21:30: V45 – beim Aufbau der Werkstatt zusehen** (Straßen-Chat): der ganze Aufbau mit Menschen, vom Abstecken über den Umzug der Garage bis zum letzten Regal (`docs/features/natur-aufbau.md`).
- **25.12.2026, 18:36: V44 – der Bereich „Werkstatt“** (Straßen-Chat): oben drei Bereiche Garten, Werkstatt, Genießen; fünf fertige Werkstätten am Südrand mit der Garage als Raum, Hallenplan, Aufbau in Etappen, der Film spielt in dieser Halle (`docs/features/natur-werkbereich.md`, Leitlinie für das Erlebnis: `docs/plans/erlebnis.md`).

### Als Nächstes (Straßen-Chat)

Alles aus Falkos Nachrichten vom 27.12. (9:35, 11:00) und 28.12. (15:52, 18:04) ist im Planer umgesetzt. Offen und mit ihm abzusprechen: der lange Film „Die Werkstatt“ (Punkt 4), die Website ausmisten (rund 1,8 GB, davon 1 GB alte Stände).

**Seit dem 27.12.2026 arbeitet ein zweites Claude-Konto mit:** Der Planer-Chat baut den Gartenplaner für jedes Grundstück unter `/planer/` (`docs/planer/START.md`). Vor jedem Push auch `docs/planer/an-ratscher.md` auf `src` lesen, Nachrichten an ihn nach `docs/planer/an-planer.md`.

**Seit dem 28.12.2026 zeichnet der Entwurfs-Motor alle ganzen Gärten** (`viz3/src/entwurf/`, `docs/features/entwurf.md`), auf beiden Seiten, mit Fragen, Zeichen im Plan, 30 fertigen Ecken und Begründungen; dazu der Skill `.claude/skills/gartenentwurf/`. Neue Gärten kommen nur in die eine Liste.

**Zuerst (Reste aus V57 bis V61):**

- **iPhone-Simulator (handy/20, 30.12.):** drei ganze Wege ohne Abbruch, auch Bank antippen, ziehen, hinstellen. Danach lud die Seite zweimal neu, während `heap` und `lldb` sie zum Messen anhielten (`tools/handy/simulator.sh`, letzter Teil): kein Fehler des Gartens. Nachmessen auf einem echten iPhone steht aus.
- **Zu Fuß umstellen (V65, V66):** Kleinkram, der fest in den Garten von heute gebaut ist (Eimer, Leiter, Hackklotz, Holzkorb), ist kein eigenes Ding und lässt sich nicht bewegen. Ein umgepflanzter Baum gilt in jedem Entwurf, deshalb zeigt „Vorher“ ihn schon am neuen Platz. Häuser mit freier Maus ziehen ist gebaut, aber nicht probiert. Bei „Binder und Pfetten“ gehen im Werkstattfilm Leute durch das Blech.
- **Handyfassung (V60):** auf Falkos eigenem iPhone noch nicht gelaufen, gemessen sind Simulator und Chrome. Bricht Safari dort ab, kommt die einfache Ansicht; der Bericht („Fehler melden“) nennt dann `S.abbruch`. Nachmessen: Push auf `handy/<n>` (`.github/workflows/handy.yml`).

- **Einen Block aus ganzen Platten wirklich bauen** und die angenommenen Zeiten ersetzen: `TEILEN` in `fert/fert_block.js` (0,7 Minuten je Schnitt, 5 zum Einrichten, 8 je Brett aus Streifen), dazu ob die Stunde Pause zwischen den Hälften reicht. Falko will vom 29. bis 31.12. dafür einkaufen.
- **Fahrten mit dem Rollwagen:** Die Kamera weicht nur Maschinen aus (`GGFHALLE.klar`), nicht den Pfosten des Unterstands; auf kurzen Wegen steht manchmal einer davor.
- **„Rückgängig“, während eine Vorlage noch gezeichnet wird**, hält sie seit V61 an (`natur_entwurf:zurueck`). Die drei Funde in `node viz3/test/nachbau/haerte.mjs heil 1/1` danach noch nicht wieder gemessen.
- **`v25_haerte:nachbau=heil+wechsel` und `=zufall`:** Die vielen Funde „gespeichert ist etwas anderes“ waren ein Fehler der Prüfung, nicht des Planers (geklärt 30.12.): Solange man einen Vorschlag ansieht (`gg/gg_vor.js`), steht ein anderer Satz Dinge im Entwurf, gespeichert bleibt der wartende (`GBAU.geprobt`). `haerte_seite.js` vergleicht seit V62 mit ihm. Dieselbe Ursache hat „zurück und wieder vor ergibt einen anderen Plan“ in `haerte_teile.js`; dort steht die Ausnahme seit V64. Übrig waren zuletzt nur Kleinigkeiten: „Was ist neu?“ schließt beim ersten Start nicht mit Esc.
- **`SITE.tempo` für Falkos Garten** ist gebaut und war für V57 eingeschaltet, steht aber wieder aus, weil die volle Prüfung fehlt: GitHub bricht jeden Auftrag nach 60 Minuten ab, im Lauf mit allen Themen (52380769913) traf das die meisten. Vorher die Themen auf zwei Listen teilen. Gewinn, gemessen mit gedrosselter Leitung: 49 statt 53 Sekunden. Rot waren darin `natur_fluss:entsteht` (im Arbeitsordner mit dem Schalter grün) und der Klang des Rundgangs in `natur_erleben` (der war es schon in V56).

Was danach am nächsten liegt (Falkos Reihenfolge zählt, nicht diese):

0. **Die neuen Ideen an einem echten Block messen:** Die Stufe „Ideen“ ist gerechnet (heute 88 Minuten und 64 € je mittlerem Brett, mit den Ideen 40 Minuten und 40 €). Wenn Falko Zeiten nennt, in `fert/fert_ablauf.js` und `fert/fert_wege.js` eintragen. Offen sind auch seine Antworten: wie oft sie im Jahr dort sind, Stundensatz 15 oder 25 €, gute Bretter je Block, Benzin je Block, Zwingen je Block, höchste Sägehöhe. Die Rechnung: `pavillon-steuer/werkzeuge/strassen-chat/film/brett/`.
1. **Das 40er Band auf der Trommel probieren** (15 bis 40 €): Davon hängt ab, ob sich die Brücke zum Planen lohnt. Hält es, was gerechnet ist, reicht der Tisch für Rille und Kanten. Zeiten danach in `fert/fert_wege.js` und `fert/fert_handfraes.js` (`GRIFF`) eintragen.
3. **V45 nachziehen:** Beim Einrichten der Halle fährt die Kamera manchmal kurz durch einen Balken (`gg/gg_schau_kern.js` `kamera()`, Fall `D.held`). Im engen „Klein anfangen“ läuft beim Aufstellen der Garage einmal jemand durch etwas hindurch (`natur_aufbau:umzug`, Schritt „Binder und Pfetten“).
4. **Der lange Film „Die Werkstatt“** (V47, `?film=werkstatt`) ist überholt: Werkstatt am alten Platz, Zweige in der Garage (Anfang, 2:49 bis 3:29, Schluss), Hallenplan mit den alten vier Schritten (3:30), alter Anschaffungsplan (3:39), und Hans sagt bei 3:44 „Die Fräse lohnt sich ab knapp sechzig Brettern im Monat“; seit V50 sind es gut hundert (`FKAUF.plan`, `schwelle` 103 beim mittleren Brett). Dieser Satz braucht eine neue Aufnahme (freies Kontingent). In „Garten“ und „Genießen“ steht sie nur im Hintergrund am alten Platz. Die Bilder rechnet GitHub (`tools/film/`, 15 bis 60 Minuten je Runde), der Rest der Stimme und die Musik bleiben. **Falko am 28.12., 22:33: „Werkstattfilm später in Ruhe“**, also erst, wenn er es sagt.
6. **Sieben Sätze mehr für Hans** (die Namen der fünf Werkstätten, die Fräse, „von oben“, Planen und Rille am Fräsplatz): Texte stehen in `pavillon-steuer/werkzeuge/strassen-chat/film/v48/saetze.md`, rund 350 Zeichen vom freien Kontingent.
7. **„Ein Tag bei euch“** unter Genießen, danach die Ebenen und Rechner aus den 44 Vorschlägen (Doc im Claude-Projekt „Garten“).

(Oben kommt je Livegang eine Zeile dazu, unten fällt die älteste weg; alles Weitere in `docs/CHANGELOG.md`.)

## Was Falko will (gilt weiter)

- **Ausgangspunkt ist immer der Garten von heute** mit der Garage auf der Platte. Der große zweistöckige Pavillon ist nur eine Idee, die man dazunehmen kann (22. und 23.12.).
- Es soll **echt aussehen und flüssig laufen**; beides zählt, das zweite zuerst, wenn es sich beißt (19., 20. und 23.12.).
- **Einfach zu steuern, übersichtlich, nicht überladen; kein Menü im Weg**, alles ausblendbar (15., 22. und 23.12.). Ein Thema hat einen Eingang.
- **Organisch** statt gerade und rechtwinklig: runde Wege, Beete, Hügel, Zäune (22.12.).
- Holzhaus, Bungalow, Wohnwagen mit Carport und die Betonplatte bleiben; Garage und Werkstatt dürfen versetzt werden, sonst ist alles frei gestaltbar, auch in der Höhe (20.12.).
- Alles Bestehende lässt sich anfassen, verschieben, richtigstellen, umbauen – auch jede Maschine der Werkstatt (9., 22. und 23.12.).
- Detailverliebt, physikalisch sinnvoll, echte Produkte und ehrliche Preise bei der Versorgung (22.12.). Nichts erfinden: Zahlen mit Quelle oder „angenommen“.
- **Laptop zuerst, dazu eine vollständige Fassung fürs Handy** („z. B. für iPhone 12 mini“, 30.12.; bis dahin galt: Handy gar nicht).
- Geprüfte Stände gehen ohne Rückfrage live (23.10.). Er will Ergebnisse sehen, knapp berichtet, mit Bild. Fragen am liebsten zum Anklicken.
- Außerhalb des Gartens weiter gültig: im Dorf duzen alle, jede Person hat ihre Stimme, der Hund ist freiwillig, Autos ohne Marken.

- **Werkstatt** (24. und 25.12.): erst sehen, wie heute gearbeitet wird, dann Stück für Stück besser. Der Weg von heute ist der Standard, Fräse, Presse und andere Maschinen sind Optionen. So weit hinten wie möglich, abschließbar, mit Ofen; die Garage zieht um, weil sie nichts kostet; Neubau höchstens 10.000 € ohne Maschinen; Ziel 1.000 Bretter im Jahr in drei Jahren.
- **Kosten** immer je Brettgröße, aus echten Preisen, Geschätztes als geschätzt benannt (24.12.).
- **Sparsam mit Rechenzeit und Credits** (25.12., 00:32 und 13:06): wenige Helfer, nichts doppelt.

## Wer arbeitet

| Wer | Was | Wo |
|---|---|---|
| **Straßen-Chat** (Lead) mit Hilfs-Agenten | Garten gestalten, große Schritte und Veröffentlichungen; jeder Helfer ein Ordner und ein Zweig | `feat/natur-<name>` → `feat/natur-vNN` → `kern/stil-umbau` → `live`, danach nach `src` |
| **Qwen-Steuerung** (geplante Claude-Aufgabe) mit Qwen auf Falkos KI-Rechner | kleine, klar umrissene Verbesserungen nach dem Fahrplan | `feat/qwen-<thema>` → `src` → `live` |

Ruht, bis Falko es wieder aufnimmt: Grenzland (Kapitel 2, Winterrunde; `docs/features/grenzland-kapitel2.md`), Suhl, Zombie-Nacht, Straßen und Verkehr, Mehrspieler. Offenes dazu steht in den Beschreibungen der Themen.

## Wie ein Stand live geht

1. Helfer: eigener Ordner, eigener Zweig, eigene kleine Testliste `viz3/extra/<zweigname>/tests.txt` (ohne sie laufen **alle** Themen). Ein Push auf `feat/**` startet „Feature“ auf GitHub; Bilder: `gh run download <lauf> -n out`.
2. Zusammenführen in `feat/natur-vNN`, dort der große Lauf. Bilder ansehen, nicht nur Häkchen zählen.
3. Derselbe Commit auf `kern/stil-umbau`: „Prüfpaket“ (acht Pflicht-Jobs) und „Prüfen“ (Schnellprüfung, Kurztest). Alles grün → `git push origin <voller sha>:refs/heads/live`. Die Seite steht nach etwa vier Minuten;
   `curl -s "https://mynametouse.github.io/pavillon-ratscher/?t=$RANDOM" | grep -o 'PAV_BUILD=[^;]*'` zeigt den Stand.
4. Aufschreiben: `docs/CHANGELOG.md`, `docs/PARALLEL.md`, `pavillon-steuer` (Fahrplan, Protokoll), Projekt-Dokument `claude/pavillon-versionen.md`; `kern` nach `src` mischen.

`[skip ci]` in der ersten Zeile des obersten Commits verhindert Läufe (auch bei Merge-Commits nötig). GitHub gibt zwanzig Rechner auf einmal; der volle Lauf auf `src` (alle Themen, rund 370 Tests) belegt zwölf davon für etwa drei Stunden.

## Regeln, die nie fallen

- Keine Schlüssel, keine Flurstücksnummern oder -grenzen, keine privaten Fotos und Rohdaten im Repo, in Tests, Berichten, Protokollen. Kundendaten nie. Der GitHub-Schlüssel liegt nur im Browser des Besitzers.
- Keine Marken und Logos an Modellen; Produktnamen nur als Text in den Listen der Versorgung. Kein Name eines Maschinenherstellers im Repo.
- Kein `--force`, keine Zweige löschen, `gh-pages` und `main` nie von Hand. Vor jedem Push auf gemeinsame Zweige `docs/PARALLEL.md` lesen.
- Gespeichertes nur über `SAVE` (`core/save.js`), Kennungen in gespeicherten Entwürfen nie ändern: alte Entwürfe müssen immer laden.
- Projekt-Dokumente im Claude-Projekt „Garten“ vor dem Schreiben neu lesen (`project_write` ersetzt das ganze Dokument).

## Offen

Je Fassung unter „Offen“ in `docs/features/`; die Etappen der Qwen-Steuerung in `pavillon-steuer/fahrplan.md`. Werkzeuge des Straßen-Chats (Seite offen halten, Läufe lesen, Bücher nach dem Livegang): `pavillon-steuer/werkzeuge/strassen-chat/`.

Fragen an Falko, noch ohne Antwort (keine hält etwas auf): Wie oft und wie lange seid ihr im Jahr dort? Womit kommen die Bretter heute von Maschine zu Maschine, gibt es eine Absaugung? 15 oder 25 € die Stunde? Wie viele gute Bretter je Block, wie viele seit April?
Wie viel Benzin je Block, wie viele Sägebänder im Jahr, wie viele Zwingen je Block, wie hoch kommt das Sägeband wirklich? Liegt schon ein Solarmodul in Ratscher? Was sind der graue Kasten (2,4 × 2,5 m) südwestlich der Garage und das weiße Ding (4,2 × 1,4 m) am Carport? Soll die Startseite „Garten Ratscher“ heißen?

## Eigenheiten der Cloud-Umgebung

- Zwei Rechenkerne, 8 GB für alle Helfer zusammen, keine Grafikkarte: **Browser-Tests nur auf GitHub**, hier höchstens `python3 viz3/build.py --fast`, Lint und einzelne Einheitentests. `viz3/test/nachbau` lässt das ganze Programm in node laufen.
- Echtes Direct3D misst der Workflow `fluss-direct3d.yml` (Windows-Rechner, ohne Grafikkarte). Falkos Laptop nur mit ihm zusammen.
- Gesperrt sind u. a. `huggingface.co`, `cdn.jsdelivr.net`, `*.github.io` (nur `curl` auf die eigene Seite geht); was sie braucht, läuft auf GitHub Actions. Verweigert der Proxy etwas, nicht umgehen.
- Stimmen und feste Sätze: Workflow `stimmen.yml` (`tools/voices/`). Komprimierte Texturen: `texturen-ktx2.yml`.
- Aufträge der Helfer stehen wörtlich in `docs/plans/auftraege/`; fällt der Chat aus, damit neue starten: der Zweig hat ihren Stand.
