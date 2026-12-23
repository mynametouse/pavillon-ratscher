# V25: Der Garten pflegt sich selbst · Werkstatt · Prüfrunde (23.12.2026, ab 06:10)

Für alle Helfer dieser Runde (Lead: Straßen-Chat). Lies zuerst diese Datei bis „Wer macht was“, dann deinen Abschnitt. Danach nur, was du brauchst: `CLAUDE.md`,
`docs/WORKFLOW.md` (Abschnitte 2, 3, 5, 6), aus `docs/plans/auftraege/natur-gemeinsam.md` den Abschnitt **Rules (binding)** – er gilt auch hier – und die Beschreibungen
deines Bereichs in `docs/features/` (`natur-*.md`, `garten-*.md`, `werkstatt.md`). Code-Kommentare englisch, Oberfläche deutsch.

## Falkos Worte (23.12.2026, 05:44, diktiert, wörtlich)

- „… wenn du … alles zusammengeführt hast, dann lass mehrere Agenten Testläufe durchführen und Optimierungsverbesserungspotenzial für eine enorme Erhöhung der Qualität und
  aus allen möglichen Perspektiven, die bereits hier angesprochen wurden … voranzubringen. Und schöpfe wirklich das gesamte Potenzial aus … für ein absolut großartiges
  Erlebnis aus allen erdenklichen Perspektiven für diesen Gartenplaner, der aber insgesamt immer noch **stimmig, harmonisch und funktional** ist. Achte auch auf die
  Menüführung, dass **keine Menüs im Weg sind oder im Zweifel ausgeblendet werden können**. Aber ansonsten denke auch an Dinge, an die ich noch nicht gedacht habe, auch
  wirklich auf **Details und Realismus. Detailverliebtheit ist wirklich enorm wichtig. Natürlich muss es immer noch flüssig laufen.**“
- „… denke auch darüber nach, wie du den Garten möglichst auch so gestalten kannst, dass er **sich selbst pflegt**. Gegebenenfalls ist auch Technologie nötig dafür, die auch
  integrieren. Also wie kann das Ganze gepflegt werden, auch mit wenig menschlichem Aufwand. Also zum Beispiel Rasenmähen, aber auch bewässern, vielleicht sogar ernten. Und
  sagen wir mal, alles, was nötig ist, auch automatisieren. Wie kann das funktionieren? Hier wirklich kreativ werden, auch wirklich überlegen, was überhaupt möglich ist.“
- „Auch Richtung **Werkstatt** dann überlegen, wie können Stirnholzbretter möglichst automatisiert hergestellt werden können. Dafür gibt es ja diese eine Fräse, die ich mal
  rausgesucht habe, die bei Einlegen von einem Stirnholzrohling die Saftrille, die Schweizer Kante und auch das Planfräsen übernimmt, die Kantenfräsen übernimmt. Vielleicht
  kann es sogar noch weiter getrieben werden, dass wirklich sehr viel automatisiert werden kann, damit schneller produziert werden kann. Das natürlich **trennen von der
  Gartenpflege**, sondern eher auf die Werkstatt beziehen.“
- „Und auch die Werkstatt selbst soll bitte **weiter flexibel ausgebaut werden können, beziehungsweise auch umgestellt** werden können. Bisher ist sie sehr unflexibel, ich kann
  hier nichts weiter einstellen. Auch die **Blockbandsäge hat immer die gleiche Größe. Die brauchen wir eigentlich gar nicht so lange, die würde ich gern individuell
  einstellen können, so wie alle anderen Geräte. Und letztendlich die gesamte Werkstatt samt Umbau und Bau selbst.** … ich gehe jetzt schlafen, bitte übernimm das alles
  automatisch, so effizient und schnell wie möglich.“
- Weiter gültig: „versuche aber das Spiel nicht zu überladen“ (22.12.) · Ausgangspunkt ist immer der Garten von **heute** mit der Garage auf der Platte, der zweistöckige
  Pavillon ist nur eine Idee zum Dazunehmen (23.12., 01:27) · Laptop zuerst, Handy gar nicht (22.12., 22:47) · „prüfe auch, was physisch Sinn macht“ (22.12.) · „Vorschläge“
  und Entscheidungen dürft ihr selbst treffen, er schläft.

## Wer das benutzt

Falko besitzt den echten Garten: 1.350 m² am Hang mit Bach, kein Strom- und kein Wasseranschluss (Grundwasser mit Pumpe, zwei Solarmodule, eine Powerstation), er ist am
Wochenende und in den Ferien dort, baut mit Familie und eigenem Holz. Bretter fertigt er mit seinem Bruder in der offenen Werkstatt im Garten. Er sieht das Programm an einem
**Dell Latitude 7290 mit Onboard-Grafik, Fenster 1280 × 631 bei Faktor 1,5**. Was ihr baut, muss dort schön, ruhig und flüssig sein.

**Die Latte:** Ein Besucher hält euer Bild für das Foto eines geliebten Gartens bzw. einer Werkstatt, in der gearbeitet wird. Lieber eine Sache vollendet als drei halb.
**Nicht überladen** heißt: Jedes Thema hat genau **einen** Eingang (ein Werkzeug, eine Gruppe im Regal), zeigt zuerst das Wichtigste, den Rest erst auf Wunsch, schließt mit
Esc, und nichts steht über dem, was man gerade ansieht.

## Stand und Grundlage

- **Live ist V23b** (f5519238). Grundlage für alle: `feat/natur-v24` in `/home/claude/natur/v24` = V23b + zweite Welle (V23c: sechs Häuser, Bachufer, Stauden, Spaß, Klang,
  Nahdetail, Ernte, Hand anlegen, Bautagebuch, Härtetest, kleine Tiere, Stimmung) + Versorgung (V24: Strom, Wasser, Wärme). Neu dort: das achte Regal **„Technik“**
  (`gg/gg_ordnung.js`) mit den Gruppen Strom, Wasser, Wärme, **Pflege**, **Werkstatt**.
- Der Lead mischt Behebungen nach und meldet das in `/home/claude/natur/tafel/lead.md` (alle 30 Minuten hineinsehen; dann `git merge feat/natur-v24` in den eigenen Zweig).
- Veröffentlicht wird in dieser Reihenfolge: V23c → V24 → V25 (eure Zweige). Der Lead mischt und veröffentlicht, niemand sonst.

## Arbeitsweise (Änderungen gegenüber natur-gemeinsam)

- Ordner `/home/claude/natur/<name>`, Zweig `feat/natur-<name>`, Tafel `/home/claude/natur/tafel/<name>.md` (kurz: was fertig ist mit Commit und Lauf; Funde; was andere
  beheben müssen). **Zeit** mit `TZ=Europe/Berlin date +%H:%M`: erster sichtbarer Stand gepusht bis **07:20**, danach alle 45–60 Minuten einer, **Schluss mit Neuem um 09:45**,
  Abschlussbericht bis 10:15.
- **Kein Browser auf diesem Rechner** (2 Kerne, 8 GB für alle). Bilder und Browser-Tests laufen auf GitHub: `viz3/extra/natur-<name>/tests.txt` mit **höchstens drei Themen**
  (eigene Tests zuerst; Unterteile mit `thema:teil`). Pushen mit Tests nur über **`bash /home/claude/natur/schub.sh`** in deinem Ordner: Es prüft, ob die Rechner frei sind
  und keine Veröffentlichung läuft, sonst sagt es „warten“ – dann weiterarbeiten und später noch einmal. Alles andere mit `[skip ci]` in der ersten Zeile und normalem `git push`.
  Höchstens ein Lauf mit Tests je 40 Minuten. Ein Lauf holt sich so: `gh run download <run> -R mynametouse/pavillon-ratscher -n out -D /tmp/<name>/<run>`.
- Vorhandene Bilder zuerst ansehen, das kostet nichts: Lauf 51251147805 (zweite Welle, alle Themen) und 51239308933 (V23b); Pakete mit `gh run download <run> -p 'out-*'`.
- Lokal erlaubt: `node tools/check/lint.mjs`, `node tools/check/deps.mjs`, eigene und berührte Unit-Tests, `../tools/check/node_modules/.bin/prettier --check` (in `viz3`),
  `python3 viz3/build.py --fast`. Ein Befehl höchstens 120 s.
- **Fremde Dateien:** Kleine Behebungen (bis etwa 30 Zeilen, markiert `// v25-<name>`) darf jeder überall machen. Größeres in der Datei eines anderen: Eintrag auf dessen Tafel
  oder SendMessage an ihn. Neues in neue Dateien.
- Keine Marken, keine Namen von Herstellern oder Modellen im Repo; Preise und Leistungsdaten als Spanne mit Quelle (Seite, Tag) oder ausdrücklich „angenommen“. Zahlen, die ihr
  nicht belegen könnt, nicht erfinden. Was es noch nicht zu kaufen gibt, heißt im Programm „Versuch“ oder „Zukunft“.
- **Kein WebFetch** (fragt nach einer Erlaubnis, die nachts niemand gibt, und du bliebest stehen); WebSearch ist in Ordnung.
- Keine weiteren Agenten starten, Falko nicht fragen, `docs/CHANGELOG.md`, `docs/PARALLEL.md`, `src`, `live`, `kern/*`, `gh-pages` nicht anfassen.

## Wer macht was

| Name | Thema | Eigene Dateien |
|---|---|---|
| `pflege` | Wie viel Arbeit macht dieser Garten, und wie wird es weniger | `viz3/src/pflege/pf_*.js`, `gg/gg_pflege*.js`, `shell/css/gg_pflege.css` |
| `roboter` | Geräte, die mähen, gießen, jäten, ernten helfen – sichtbar bei der Arbeit | `viz3/src/pflege/rob_*.js`, `gbau/gb_mehr_pflege.js` |
| `werkstatt` | Werkstatt und Maschinen verschieben, drehen, Größe ändern, umbauen | `garden/workshop*.js`, `werk/*.js` (Bestand), `gg/gg_werkstatt*.js`, `werk/platz_*.js` |
| `maschinen` | Holzmaschinen in allen Größen als Modelle zum Aufstellen | `gbau/gb_mehr_werkstatt.js`, `werk/mod_*.js` |
| `fertigung` | Stirnholzbretter so weit automatisch wie möglich | `viz3/src/fert/*.js`, `gg/gg_fertigung*.js`, `shell/css/gg_fertigung.css` |
| `menue` | Menüführung, nichts im Weg, alles ausblendbar | `gg/gg_ordnung.js`, `gg_bibliothek.js`, `gg_leiste.js`, `gg_werkzeug*.js`, `shell/css/gg_*.css` (Rahmen) |
| `blick` | Realismus draußen, aus der Nähe und von fern | – (behebt überall klein) |
| `drinnen` | Realismus in allen Räumen | – |
| `stimmig` | Gestaltung: passt alles zusammen? | `gbau/gb_ideen_gaerten.js`, `gb_stile*.js`, `gb_szenen_daten.js` |
| `sinn` | Physik und Logik: kann das so stehen, laufen, wachsen? | `tools/pruef/*`, `viz3/test/unit/v25_sinn*.mjs` |
| `fluss` | Flüssig: Bild, Ruckler, Start | – (Messwerkzeug `tools/pruef/fluss_*`) |
| `haerte` | Alles einmal benutzen, speichern, laden, zurücknehmen | `viz3/test/v25_haerte*.py` |
| `praxis` | Nutzen für den echten Garten | – |
| `erleben` | Ein Tag im Garten: Ankommen, Licht, Klang, Leben | – |

---

## `pflege` – Wie viel Arbeit macht dieser Garten, und wie wird es weniger?

Eingang: Werkzeuge → **„Pflege“**. Zuerst eine große Zahl: „rund 4½ Stunden in der Woche (Mai bis September)“, darunter die Monate als Balken und die fünf größten Arbeiten.

1. **Aufwand rechnen** (`pf_aufwand.js`, rein): aus dem Entwurf und dem, was heute steht (Rasen, Wiese, Beete nach Pflanzdichte und Mulch, Hecken nach Schnittfläche, Obstbäume, Kies- und
   Plattenwege, Holz ölen, Rinnen, Teich, Kompost, Laub, Gießen nach Pflanzen, Boden und Wetter, Winterfest machen, Ernten) Stunden je Monat. Richtwerte aus Quellen (Gartenbau,
   Landschaftspflege), als Spanne, jede Annahme nachlesbar hinter „Woher?“. Auch für den Garten von heute ohne Entwurf.
2. **Weniger Arbeit:** zu jeder großen Arbeit zwei bis vier Wege, in dieser Reihenfolge: *Natur macht mit* (Wiese statt Rasen, Bodendecker, Mulch, frei wachsende Hecke, dichte Staudenmischung,
   Nützlinge, Hühner oder Laufenten, die Ziegen vom Nachbarn) – *kluge Kleinigkeit* (ebenerdige Mähkante, Tontöpfe zum Gießen, Tropfrohr mit Uhr, Fensteröffner ohne Strom, Laubschutz) –
   *Automatik* (Geräte von `strom`, `wasser`, `roboter`). Zu jedem: gesparte Stunden, Preis, Strom, Wasser, was es voraussetzt. Ein Klick baut es in den Entwurf, einer nimmt es zurück.
3. **„So viel Zeit haben wir“:** ein Regler (½ bis 8 Stunden in der Woche); das Programm schlägt das günstigste Bündel vor, das reicht, und sagt ehrlich, was trotzdem bleibt.
4. **„Urlaubsprobe“:** Ihr seid zwei bis sechs Wochen nicht da (Monat wählbar). Tag für Tag mit dem Wetter aus `vs/vs_wetter.js`: Wie hoch steht das Gras, welche Beete werden trocken, reicht
   Wasser und Strom, was tun die Geräte? Das Ergebnis als kurze Geschichte und **sichtbar im Garten** (Gras, Welken) – mit und ohne Automatik nebeneinander.
5. **„Automatik“:** alle Geräte des Entwurfs auf einen Blick: läuft es (Strom, Wasser, erreichbar)? Die Woche als Streifen: wer macht wann was; Konflikte (Mäher und Sprenger zugleich)
   gelöst; feste Regeln: nicht mähen in Dämmerung und Nacht (Igel), nicht bei Regen, morgens gießen, vor Frost entleeren. `roboter` liest hier den Plan (`PFPLAN.jetzt(datum, stunde)`).

Vertrag mit `roboter`: Datei `pflege/pf_geraete.js` (rein, legst du bis 07:00 an): `PFGERAET[id] = { typ, name, tut: ['rasen' | 'giessen' | 'jaeten' | 'ernten' | 'laub' | 'lueften' | 'tiere'], spart(ctx) → { arbeit: h/Jahr },
wh, liter, preis: [von, bis], braucht: ['strom' | 'wasser'], grenze, stand: 'kaufbar' | 'selbst bauen' | 'versuch', quelle }`. Du rechnest damit, `roboter` ergänzt seine Zeilen.
Vorhanden und zu benutzen: Mähroboter, Gießuhr mit Bodenfühler, Tropfrohr, Sprenger, Regenspeicher (`vs/vs_strom*.js`, `vs/vs_wasser*.js`), Gartenkalender, `natur-jahre`, Preise über `GBLISTE`.

## `roboter` – Geräte, die mähen, gießen, jäten und ernten helfen

Eingang: Regal „Technik“ → Gruppe **„Pflege“** (`gb_mehr_pflege.js`, `TYP`-Zeile gibt es schon). Jedes Gerät: glaubwürdiges Modell, das man aus einem Meter ansehen mag, Karte mit Bild, Preisliste,
„Zuschauen“/Bauheft wie bei der Versorgung (Vorbild `vs/vs_strom_bau.js`, `vs_strom_werk.js`, `vs_strom_leben.js`), und zu Fuß **sieht man es arbeiten**, leise, zur richtigen Zeit, nach dem Plan von `pflege`.

Reihenfolge: (1) **Mähroboter** aus der Versorgung aufwerten: gemähte Bahnen bleiben sichtbar (`garden/grass.js` kennt Mähstreifen), Grasspitzen am Gehäuse, Ladelicht, Station mit kleinem Dach (begrünt),
bei Regen und Dämmerung heim, hält vor Tieren und Füßen an. (2) **Beetroboter:** Portal auf Schienen über dem Hochbeet oder Gemüsebeet: sät, misst Bodenfeuchte, gießt jede Pflanze einzeln, hackt Unkraut klein.
Ernten kann er nicht – das steht dabei. (3) **Bewässerung bei der Arbeit:** Ventilkasten mit vier bis sechs Kreisen, Tropfrohr mit dunkel werdender Erde, Mikrosprüher, Fühlermast (Regen, Wind, Bodenfeuchte).
(4) **Gewächshaus:** Fensteröffner mit Wachszylinder (ohne Strom), Umluft, Tröpfchen, Schattentuch. (5) **Ernten mit wenig Mühe:** Auffangnetz unter dem Obstbaum mit Rinne in die Kiste, Rollsammler, Beerenkamm;
als „Versuch“ ein Erntearm auf der Schiene im Gewächshaus. (6) **Tiere helfen:** Hühnerstall mit Klappe, die mit der Sonne auf- und zugeht, Futter und Wasser für eine Woche; Laufenten gegen Schnecken
(erst nachsehen, was `natur-tierchen` und `tiere/` haben). (7) Elektrische Schubkarre, die hinterherfährt; Trommelkompost, der sich dreht. Nimm davon, was du vollendet bekommst, in dieser Reihenfolge.

## `werkstatt` – Alles in der Werkstatt lässt sich stellen, ändern, umbauen

Heute ist die Werkstatt fest verdrahtet (`garden/workshop.js`: `SAW.OFF`, `GEN.OFF`, `WORKS.mpos`, `MPL`, `WORKS.layout`; Spiel in `werk/werk.js`, `werk/holz_saw.js`; Beschreibung `docs/features/werkstatt.md`).
Ziel: In „Garten planen“ klickt man die Werkstatt oder eine Maschine an und hat dieselben Möglichkeiten wie bei jedem anderen Bau.

1. **Jede Maschine und jedes Möbel von heute ist ein eigenes Stück:** anklicken, verschieben, drehen, wegstellen, zurückholen; Vorbild ist die Garage von heute, die in V23b beweglich wurde
   (`docs/features/garage.md`, `GARAGE.lage`, `GBBEST`). Kollision, Türen/Schalter, Ton, Licht, die Schritte des Werkstatt-Spiels, Stamm und Bretter kommen mit. Zuerst Blockbandsäge und Aggregat, dann
   Trommelschleifer, Tischkreissäge, Bänke, Regale, Holzlager.
2. **Größen:** Blockbandsäge: Länge der Schienen 2,5 bis 8 m in Stücken, wie es sie gibt (daraus folgt die größte Stammlänge, steht dabei), Durchlass 50 bis 90 cm, Benzin oder Strom, auf Klötzen, Stahlfüßen
   oder Fahrgestell. Voreinstellung für heute bleibt, was auf den Fotos ist; ein Knopf „Kürzer“ macht 4 m daraus. Tischkreissäge (Schiebeschlitten, Tischverbreiterung), Trommelschleifer (Breite), Bänke (Maße) entsprechend.
3. **Das Gebäude:** der offene Pultschuppen von heute in Länge, Tiefe, Höhe, Dach (Pult, Sattel, Lichtplatten), Wände je Seite offen/Bretter/Platten/Fenster/Schiebetor, Boden, Anbau; abreißen und neu bauen als
   Halle in freier Größe. Möglichst über die vorhandenen Wege (`gb_huelle`, `gb_haus`, Budget in vier Stufen, Zuschauen, Bauheft), kein zweites System.
4. **Einrichten mit Verstand:** Beim Verschieben sieht man am Boden die Bewegungsfläche (Platz für die Person, Einschub und Auslauf für das längste Werkstück, Tür frei) und den Weg des Holzes als feine Linie;
   zu eng wird rot mit einem Satz. „Gute Aufstellung“ ordnet alles in einem Klick nach dem Ablauf (Lager → Zuschnitt → Verleimen → Planen → Fräsen → Schleifen → Ölen → Regal).
5. Neue Maschinen kommen von `maschinen` (Typen der Gruppe „Werkstatt“) und `fertigung`; du sorgst dafür, dass sie sich in der Werkstatt aufstellen lassen, Strom und Absaugung geprüft werden (Aggregat 230 V reicht
   nicht für alles – sag, was gleichzeitig geht) und dass das Spiel sie benutzt, wo es sie kennt.

Vertrag: `WPLATZ` (`werk/platz.js`, bis 07:15): `WPLATZ.liste()` alle Maschinen mit `{ key, typ, x, y, az, o, frei: [Vieleck], op: [x, y], ein: [x, y], aus: [x, y], w }`, `WPLATZ.setze(key, { x, y, az, o })`,
`WPLATZ.an(fn)` bei Änderung, `WPLATZ.gebaeude()`. Alles gespeichert mit dem Entwurf, „Wie heute“ stellt alles zurück.

## `maschinen` – Holzmaschinen, die man gern ansieht

Eingang: Regal „Technik“ → Gruppe **„Werkstatt“** (`gb_mehr_werkstatt.js`). Typen des Katalogs wie die Geräte der Versorgung (so gibt es Verschieben, Drehen, Größe, Preis, Karte, Rückgängig geschenkt), Maße in den
Stufen, die es wirklich gibt. Neutral, ohne Marke, mit Gebrauchsspuren: Späne, blanke Tische, abgegriffene Hebel, Kabel, Not-Aus, Typenschild ohne Namen.

Liste nach Nutzen: Blockbandsäge (als neues Gerät, 2,5–8 m; stimm Maße und Aussehen mit `werkstatt` ab, eine Quelle: `werk/mod_saege.js`), Kappsäge mit Rollentisch und Längenanschlag, Formatkreissäge,
Tischkreissäge, Bandsäge, Abricht-Dickenhobel, Trommelschleifer, Breitbandschleifer, Kantenschleifer, Ständerbohrmaschine, Absaugung mit Rohren zu den Maschinen, Kompressor, Hobelbank, Leimtisch mit Zwingen,
Verleimpresse, Kragarmregal für Bretter, Plattenwagen, Trockenregal für Bretter, Packtisch, Trockenkammer. Je Maschine rein: `masse(o)`, `frei(o)` (Bewegungsfläche, Einschub, Auslauf), `technik(o)` (kW, Volt, Anlauf,
Luftmenge, Lautstärke, Gewicht, Preisspanne, Quelle), bewegte Teile benannt, höchstens 12.000 Dreiecke und vier Zeichenaufrufe. Bis 07:00 die Datei mit allen Kennungen und `masse`/`frei`/`technik`, damit die
anderen rechnen können; dann die Modelle, die wichtigsten zuerst.

## `fertigung` – Stirnholzbretter so weit automatisch wie möglich

Eingang: Werkzeuge → **„Fertigung“** (und ein Schild an der Werkstatt, wenn man davorsteht). Getrennt von der Gartenpflege.

Fakten: Bretter bis 50 × 30 × 3,5 cm (auch kleiner) aus Eiche; Leisten 30 cm lang, 2,5 cm breit, 3,5 cm hoch, etwa 20 Stück ergeben 50 cm; verleimt mit D3-Leim und drei Zwingen; heute plan auf dem Trommelschleifer,
Saftrille mit der Oberfräse und Schablone (Hohlkehlfräser Radius 6 oder 8), Kanten rund (Radius 6) oder **Schweizer Kante** (Unterseite schräg angefräst, damit man das Brett greift), schleifen, wässern, ölen, lasern.
Die Fräse, die er meint: **Tisch-CNC mit Werkzeugwechsler**, Arbeitsraum 800 × 800 × 118 mm, Spindel 2,2 kW bis 18.000/min, fünf Plätze im Wechsler, 230 V, knapp 70 kg, 3.000 mm/min Vorschub,
rund 3.700 € (Stand September 2026, keine Marke nennen). Engpass ist nicht das Fräsen, sondern Verleimen, Trocknen und Ölen – das soll die Rechnung zeigen.

1. **Der Ablauf als Kette** (`fert_ablauf.js`, rein): Zuschnitt → Leisten hobeln → Leim und Pressen → Trocknen → Planen oben → Saftrille → Kante → **wenden** → Planen unten → Schweizer Kante → Schleifen → Wässern → Ölen →
   Gravur → Kontrolle → Verpacken. Je Schritt drei bis vier Arten (von Hand, mit Vorrichtung, Maschine, automatisch): Minuten Mensch, Minuten Maschine, Wartezeit, Strom, Platz, Preis, Fehlerquellen. Ergebnis:
   Bretter am Tag, **Minuten Arbeit je Brett**, wo es klemmt, ab wie vielen Brettern sich etwas lohnt. Eigene Zahlen eintragbar, bleiben im Browser.
2. **Vier fertige Stufen mit einem Klick:** „Wie heute“, „Halb automatisch“ (Tisch-CNC, Anschläge, Zwei-Platz-Betrieb, gute Zwingen), „Zelle“ (Magazin mit Rohlingen, Greifarm belädt die Fräse, Tauchbad zum Ölen,
   Trockenwagen, läuft auch nachts durch), „Linie“ (Zukunft: Leimstation mit Presse, Kamera prüft, Laser graviert). „Einrichten“ stellt die Maschinen über `WPLATZ`/Typen der Gruppe „Werkstatt“ in die Werkstatt, mit
   Weg des Holzes und Rückgängig.
3. **Die Fräse bei der Arbeit – das Herzstück:** Rohling einlegen (E), Klemmen schließen, Haube zu, Programm läuft: Planfräser zieht Bahnen und das Brett wird sichtbar glatt, Werkzeugwechsel aus dem Magazin, Saftrille,
   Kante, wenden, Unterseite, Schweizer Kante. Das Werkstück ändert sich wirklich (Höhenfeld), Späne fliegen und liegen, die Absaugung läuft, das Geräusch hängt am Eingriff. Danach liegt genau dieses Brett auf dem Tisch. Bahnen und Zeiten aus
   echten Vorschüben (Eiche Stirnholz; Austritt an der Kante reißt aus → Opferleiste). Zeitraffer 1×, 10×, 60×.
4. **Das Brett entwerfen:** Größe, Holz, Muster der Leisten, Saftrille (ja/nein, Radius, Abstand), Kante, Schweizer Kante (Winkel, Tiefe), Ecken – sofort im Bild, mit Fräszeit, Werkzeugliste und einem Rüstblatt zum
   Drucken. (Ein Maschinenprogramm zum Mitnehmen nur, wenn alles andere fertig ist, und dann als „Entwurf, erst in der Luft fahren“.)

Die Zelle (Fräse, Magazin, Greifarm, Tauchbad, Trockenwagen, Laser) modellierst du selbst (`fert/fert_mod_*.js`), die übrigen Maschinen kommen von `maschinen`.

---

# Prüfrunde

Alle Prüfer arbeiten gleich: **(1) Testlauf** aus eurer Sicht, erst an vorhandenen Bildern, dann mit eigenen Ansichten. **(2) Funde** auf eure Tafel: Ort, was stört, wie schlimm (1 stört sofort, 2 fällt auf, 3 Kleinigkeit), Bild,
wer es behebt. **(3) Beheben**, das Schlimmste zuerst, was in eurer Reichweite liegt selbst, sonst an den Besitzer. **(4) Nachsehen** im neuen Bild, vorher/nachher nebeneinander ablegen (`/home/claude/natur/tafel/bilder/<name>_*.jpg`,
höchstens acht, die besten). **(5)** Nennt am Ende drei Dinge, an die Falko noch nicht gedacht hat; das beste davon baut ihr, wenn es ins Vorhandene passt und nichts überlädt. Prüft immer den Garten von heute, zwei der zehn fertigen
Gärten und einen Stil-Garten – bei Tag, am Abend, im Winter.

## `menue` – Nichts steht im Weg
Falko: „keine Menüs im Weg … oder im Zweifel ausgeblendet werden können“. Jedes Fenster des Gartenplaners, der Versorgung, von Pflege, Werkstatt, Fertigung, Bautagebuch, Ernte, Verweilen, Musik öffnen und bei 1280 × 631,
1536 × 730 und 1920 × 950 prüfen: Was verdeckt den Garten, was überlappt, was lässt sich nicht schließen? **Eine Taste und ein kleiner Knopf „Nur der Garten“** blenden alles aus und wieder ein (Zustand gemerkt, auch zu Fuß dieselbe
Taste). Beim Ziehen, Setzen und Drehen treten Bibliothek und Fenster von selbst zurück. Das Fenster weicht dem Ding aus, das man bearbeitet. Esc schließt immer das Oberste, nie zwei. Gleiche Dinge heißen und sitzen überall gleich.
Dazu ein Browser-Test, der alle Fenster öffnet, Überdeckung misst und Esc prüft. Einstieg: Findet jemand, der das Programm zum ersten Mal sieht, in zwei Minuten einen fertigen Garten, ein Haus, eine Bank, den Rundgang?

## `blick` – Realismus draußen
Wie gestern: hinsehen wie ein Fotograf. Übergänge am Boden, Kontaktschatten, gleichförmige Flächen, zu saubere Kanten, falsche Maßstäbe, wiederholte Pflanzen, harte Schnitte in der Ferne, Himmel und Belichtung; neue Häuser, Bachufer,
Versorgungsgeräte, die Sachen aus V23c. Findet die zehn Stellen, an denen man sofort „Computer“ denkt, und behebt sie.

## `drinnen` – Realismus in allen Räumen
Bungalow, Holzhaus, Wohnwagen, Waschhaus, Gewächshaus, Garage, Werkstatt und die neuen Häuser (Rundhaus, Teehaus, Baumhaus, Fass-Sauna, Jurte, Schäferwagen), dazu geplante Räume mit Einrichtung. Tageslicht durchs Fenster, Schatten in Ecken,
Fußleisten, Schalter, Türen und Beschläge, Staub, Falten, Lichtstimmung am Abend, Übergang beim Eintreten, Geräusche. Was fehlt, damit man bleiben will?

## `stimmig` – Passt alles zusammen?
Mit dem Blick einer Landschaftsarchitektin: Achsen und Blickbeziehungen, Räume, Höhenstaffelung, ein roter Faden bei Material und Farbe, Ruheflächen, Wege, die irgendwo hinführen, Blüte über das Jahr, Winterbild. Alle zehn Gärten, acht Stile und
die fertigen Ecken. Was beliebig wirkt, bekommt eine Idee; was zu voll ist, wird leerer. Auch Schrift, Farben und Ton der Texte im Programm: ein Haus, eine Stimme.

## `sinn` – Kann das so sein?
Baue ein Prüfwerkzeug, das ohne Browser **jedes Stück des Katalogs, alle fertigen Gärten, Stile und Ecken** durchgeht: Teile, die schweben (nichts darunter, nichts daneben), Teile, die ineinanderstecken, Türen, die nicht aufgehen, Lampen
ohne Strom, Rinnen ohne Ablauf, Wege in Wände, Feuer unter Bäumen, Pflanzen im falschen Licht, Wasser bergauf, Möbel im Durchgang, unmögliche Maße (Sitzhöhe, Stufen, Geländer). Ausgabe als Liste nach Schwere, daraus feste Unit-Tests. Dann
beheben. Dazu mit dem Kopf: Was würde ein Zimmermann, eine Gärtnerin, ein Elektriker bemängeln?

## `fluss` – Es muss flüssig laufen
Bildzeit, Ruckler (lange Rechenstücke), Zeichenaufrufe, Dreiecke, Speicher, Start: heute gegen V23b und V22h, Garten von heute, fertiger Garten, Stil-Garten, Abend mit vielen Lichtern, Regen, Winter, zu Fuß und im Planer. Der Lead misst bei
Gelegenheit am echten Laptop; ihr liefert dafür eine Seite Messcode (`tools/pruef/fluss_laptop.js`, in die Konsole einzufügen, gibt ein JSON). Budget: höchstens 450 Zeichenaufrufe und 2,2 Mio. Dreiecke im üblichen Blick, kein Rechenstück
über 50 ms nach dem Start. Findet die drei teuersten Dinge und macht sie billiger, ohne dass man es sieht. Start: `natur-laden` hat vier Stunden gemessen (`docs/features/natur-laden.md`); Falkos Laptop brauchte mit V23a 100 Sekunden, davon
Aufbau 30, Grafikprobe 18.

## `haerte` – Alles einmal benutzen
Ein Browser-Test, der wie ein ungeduldiger Mensch alles anklickt: jede Karte jedes Regals setzen, ziehen, drehen, Größe, Farbe, löschen, zurück, wieder vor; speichern, neu laden, altes Format laden (Entwürfe aus V21–V23), Vorher/Nachher, Jahre, Jahreszeiten,
Wetter, Nacht, zu Fuß, zurück; 20 Minuten Zufall mit festem Startwert. Jede Meldung in der Konsole ist ein Fund, jedes Fenster, das hängen bleibt, jede Zahl, die nicht zurückkommt. Beheben, bis es still ist. Auch: das Einkaufsfenster im Markt schließt
(Falko, 22.12.).

## `praxis` – Hilft es im echten Garten?
Spielt Falkos Weg durch: messen, planen, prüfen (Recht, Statik, Strom, Wasser), einkaufen, bauen, pflegen. Wo bricht der Faden? Stimmen Mengen, Preise, Pläne im Druck, Pflanzzeiten? Was fehlt, damit er am nächsten Wochenende etwas Echtes tut – etwa ein Blatt „Dieses
Wochenende“ (Wetter, Leute, zwei Tage, Einkauf, Reihenfolge)? Baut höchstens **eine** neue Sache, die vorhandene Teile zusammenführt, und bringt sonst Vorhandenes in Ordnung.

## `erleben` – Ein Tag im Garten
Ankommen am Tor, morgens, mittags, abends, nachts; allein, mit Gästen, im Regen, im Schnee. Stimmen Licht, Klang, Tiere, Bewegung, Tempo, Kamera? Wo reißt etwas heraus (Schnitt, Sprung, Stille, zu laut, Figur steckt)? Der Wechsel zwischen Planen und Gehen soll sich
anfühlen wie Hineingehen. Der fertige Garten verdient einen Moment, in dem er sich zeigt.
