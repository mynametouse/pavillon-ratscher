# Garten gestalten: einrichten und benutzen (`feat/garten-innen`)

Falko, 3.12.2026: die Bauten und Objekte „müssen eben auch hochrealistisch sein, auch was den äußeren und inneren Aufbau angeht … auch
was die Benutzung der Gegenstände in den jeweiligen Bauten angeht. Und es sollte dann auch bis auf die Inneneinrichtung möglich sein,
den Garten zu gestalten.“ Auftrag: `docs/plans/auftraege/garten-innen.md`, gemeinsamer Teil `garten-gemeinsam.md`. Zielbild:
`docs/plans/garten_gestalten/3-innen.jpg`.

## Stand (9.12.2026 nachts)

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | `GBINNEN` (Sätze, Regeln, Nutzpunkte); die Dinge in 3D statt der eingebackenen Quader; sitzen, liegen, Licht | **fertig** – Lauf 48200406435: `garten_innen` 23/24; rot war nur die Dreiecksgrenze (29 076 statt ≤ 26 000), weil der Satz „Gemütlich“ seit dem WIP-Stand einen Weidenkorb aufs Brett stellte (≈ 4 200 Dreiecke) – der Korb ist aus dem Satz genommen (wieder 9 Dinge, im Lauf vorher 24 856 Dreiecke) |
| 2 | Einrichten im Modus: Abschnitt, Regal „Einrichtung“, ohne Dach von oben, Setzen und Wählen von oben und zu Fuß, Drehen, Schieben, An die Wand, Tauschen, Entfernen, Ziehen, Rückgängig, Entwürfe, Neuladen | **berichtigt, Lauf ausstehend** – seit V20m (Kameraflug) sagt `GG.ansichtNow()` nach dem Eröffnungsflug des Arbeitsplatzes „plan“, obwohl die Kamera im Vogelblick steht (`GBAU.ui.view` folgt nur einem Wechsel von `P.mode`): Klicks in den Raum wurden deshalb verworfen (`garten_innen_ein` 6/10). `gg_einrichten.js` fragt jetzt die Kamera selbst (`sicht()` aus `P.mode`), der Test wartet das Ende eines Flugs ab |
| 3 | Benutzen: Saunaofen und Aufguss, Feuerstelle, Zuber, Schaukel, Dusche, Beete, Frühbeet, Gewächshaus, Hahn, draußen auch; Schuppen, Gewächshaus, Orangerie einrichten; innerer Ausbau | **berichtigt, Lauf ausstehend** – Feuerstelle, Zuber, Schaukel (schwingt jetzt in Spielzeit), Dusche, Hochbeet, Hahn, Frühbeet grün; rot nur, weil der Test die Aktionen in Sauna und Gewächshaus von draußen suchte, wo sie seit der Wand-Regel nicht angeboten werden – er sucht sie jetzt von drinnen. Die Dinge draußen stehen im Test auf freiem Rasen nördlich der Werkstatt (der Berater prüft jeden Platz) |

**Zuletzt:** Lauf 48200406435 auf Actions (sha 460dbdb59): `smoke` grün, `garten_innen` 23/24, `garten_innen_nutzen` 8/12, `garten_innen_ein` 6/10
(Gründe oben). Danach berichtigt und als zweiter Lauf gepusht. Dazu: die Hängelampe hängt unter offenem Satteldach an den Sparren über
dem Tisch (`GBINNEN.hangZ`; in der Laube 3,0 × 2,4 m Unterkante 1,72 m, 0,98 m über der Tischplatte – vorher 1,10 m, in Kopfhöhe am Tisch);
E wählt zu Fuß ein Ding nur, wo kein Benutzen näher ist (die Aktion sitzt am getroffenen Punkt, `prio` −0,6).

**Nächster Schritt:** Telefon-Ansicht ansehen; der Rauch der Öfen liest sich aus der Nähe noch als blasse Kugeln (gleiches Material, kein
neues Programm – weicher ginge es mit einer Rauch-Textur, Sache für `modelle`/`bilder`); große Lauben (4 × 3 m) mit vollem Satz liegen
über 25 000 Dreiecken (Telefone bekommen den kleinen Satz).

**V20q (Lead, 9.12. vormittags):** zusammengeführt auf V20p. Zwei Funde am Rahmen behoben: die Ansicht folgt nach dem Eröffnungsflug
der Kamera (`gb_modus.js`), `GG.bibliothek.regalId` ist ein echter Getter (`gg_bibliothek.js`). Im Vogelblick nahm `gg/gg_griff.js`
(seit V20o) beim Klick auf ein Ding im Bau den Bau selbst – jetzt fragt griff vorher `GGEINR.faengt(e)`: solange ein Ding der
Einrichtung armiert ist oder ein Bau eingerichtet wird und der Zeiger auf einem seiner Dinge oder seinem Boden steht, gehört der Klick
dem Einrichten. Läufe: `garten_innen` 24/24, `garten_innen_nutzen` 12/12 (Actions), `garten_innen_ein` 20/20 (lokal).
Offen (Aussehen): die Hängelampe leuchtet angeschaltet nicht sichtbar (das Milchglas ist mit der Kappe ein Material des Modells – nur die
kleine Birne `globe` leuchtet); Rauch und Dampf sind noch blasse Kugeln.

## Wie es funktioniert

- **Die Einrichtung ist eine Liste in den Optionen eines Baus:** `o.moebel = [{ d, x, y, az, z }]` – `d` ein Ding aus `GGDINGE` (oder ein
  eigenes, siehe unten), Meter im Rahmen des Baus (x entlang der Front, y in die Tiefe, die Tür bei +y, Ursprung in der Mitte), `az`
  die Richtung der x-Achse des Dings in diesem Rahmen (90 = schaut wie der Bau nach vorn, 270 = zur Rückwand), `z` nur für Dinge auf
  Tisch, Brett oder Bank (Höhe über dem Boden) und bei Hängendem die Höhe der Aufhängung. So tragen Entwürfe, Speichern, Rückgängig,
  Kopien und Ideen die Einrichtung von selbst mit (`GBAU.setOpt(id, 'moebel', liste)`).
- **Ohne Liste gilt ein Satz:** `o.einr` = `schlicht` | `gemuetlich` | `leer` (fehlt er: `gemuetlich`). `GBINNEN.vorschlag(typ, o, satz)`
  legt den Satz **für diesen Bau in dieser Größe** aus: der Reihe nach (Bank an die Wand, Tisch davor, Stühle an den Tisch, Lampe über
  den Tisch, Teppich darunter, Tagesbett an eine Seitenwand, Pflanze in eine Ecke, Kleines aufs Wandregal, auf der Veranda Schaukelstuhl
  und Beistelltisch; in der Sauna der Kübel auf die untere Bank, Kopfstützen auf die obere, Thermometer und Sanduhr an die Wand) – jedes
  Ding an die erste Stelle, an der es nichts stört und jeder Sitz erreichbar bleibt, sonst ein anderes Ding (`alt`) oder gar keins.
  `o.innen` bleibt, was es war: das Eingebaute (Saunabänke, Ofen, Wandregal, Garderobe) oder `leer`.
- **Der Bau baut nur noch das Eingebaute.** `gbau/gb_innen.js` meldet sich bei `GBBAU` an (`GBBAU.EXT.innen`); `GBBAU.build` lässt dann
  die losen Stücke aus der Geometrie, legt die Kästen der Dinge, die am Boden stehen, in `B.cols` (der Läufer geht nicht durch den
  Tisch) und gibt `B.innen = { raum, liste, eigen, satz }` zurück. Ohne das Modul (allein, in den Unit-Tests des Leads) bleibt alles wie
  vorher.
- **In 3D** (`gg/gg_innen.js`): die Dinge als `GGDINGE`-Gruppen in der Gruppe des Baus – sie folgen beim Verschieben, Drehen, Neubauen
  (andere Optionen: die Gruppe des neuen Baus übernimmt sie, dasselbe Ding am selben Platz behält seine Kopie) und Löschen. Geladen erst,
  wenn ein eingerichteter Bau näher als 35 m ist oder gewählt wird.
- **Benutzen** (`gg/gg_nutzen.js`): jeder Nutzpunkt wird ein Eintrag der Aktionstaste (`KERN.act`) – im Modus zu Fuß und draußen in der
  offenen Welt. Sitzen und Liegen über die Sitze des Spiels (`PLAY.sit`, wie `garden/garten_in.js`); hinlegen bietet nachts „Schlafen bis
  7 Uhr“. Lampen: die Deckenlampe hat ihren Schalter an der Tür (Klinkenseite, 1,05 m) und geht in der Dämmerung von selbst an, wenn
  jemand näher als 40 m ist (wie die des Pavillons); Laterne und Petroleumlampe zündet man an. Von Hand Geschaltetes gilt, bis Tag und
  Nacht wechseln.

## Einrichten im Modus (`gg/gg_einrichten.js`, `GGEINR`)

- **Bau wählen → rechts „Einrichtung“:** die Sätze als Chips (Schlicht · Gemütlich · Leer, „Eigene“ sobald etwas von Hand geändert ist),
  „7 Dinge · rund 1 120 € (neben den Kosten des Baus)“, die Hinweise zum Raum, **„Einrichten“**. Ein Satz ist ein Klick und ein Schritt
  zurück (Strg+Z).
- **„Einrichten“:** der Bau nah im Vogelblick, **ohne Dach und Decke** (Stellvertreter aus seinen eigenen Teilen ohne Dachstuhl, Deckung,
  Giebel und Saunadecke – seine eigenen Netze ruhen solange), links öffnet das Regal **„Einrichtung“**: die Arten als Chips, die Dinge,
  die in diesen Bau passen (`GGDINGE` und die eigenen), jede Karte mit Name, Größe und Preis (Bilder bringt `bilder` über
  `GBBILD.url('moebel', id)`, bis dahin eine Zeichnung je Art). „Fertig eingerichtet“, ein anderer Bau oder keine Auswahl beendet es; in
  den anderen Ansichten hat der Bau sein Dach.
- **Setzen:** Karte anklicken (unten steht, was passiert) → **Klick in den Raum** setzt das Ding (`GBINNEN.stelle`: Wandsachen an die
  nächste Wand, Kleines auf Tisch, Brett oder Bank unter dem Zeiger, Hängendes an die Decke). Es bleibt gewählt; Esc beendet.
  **Zu Fuß** steht das Ding durchscheinend dort, wo das Fadenkreuz Boden, Tischplatte oder Wand trifft; das **Mausrad dreht** es um 15°,
  ein **Klick setzt** es.
- **Wählen:** Klick auf ein Ding (von oben, zu Fuß ins Fadenkreuz) → rechts sein Abschnitt: Name, „Gartenlaube · an der Rückwand“, Größe,
  Preis, ↺ ↻, „An die Wand“, „Entfernen“, **„Tauschen gegen“** ähnliche Dinge derselben Art; ein gelber Ring am Boden zeigt, welches.
  **Ziehen** verschiebt es (Wandsachen bleiben an der Wand), **Pfeiltasten** 10 cm in der Richtung des Bildschirms, **R** dreht 15°
  (Umschalt+R zurück), **Entf** entfernt. Jede Änderung ist ein Schritt des einen Rückgängig (`GBAU.setOpt(id, 'moebel', liste)`).
- **Zu Fuß mit E:** ein Ding ohne eigene Benutzung („Tisch versetzen · drehen · entfernen“) wählt E aus; bei Sitz, Bett und Lampe bleibt
  E das Benutzen, gewählt wird dort mit einem Klick (siehe Entscheidungen).

## Benutzen (`gg/gg_nutzen.js`, `gg/gg_feuer.js`)

| Bau | was E tut |
|---|---|
| Laube (jeder Satz) | Hinsetzen auf Bank, Stuhl, Hocker, Sessel, Schaukelstuhl; Hinlegen aufs Tagesbett (nachts „Schlafen bis 7 Uhr“); Licht an/aus am Schalter neben der Tür, Laterne/Lampe anzünden; kleiner Holzofen (`holzofen`): Holz einlegen, anzünden, nachlegen |
| Sauna | Oben/unten hinsetzen, oben hinlegen; **Saunaofen:** Holz einlegen („aus der Holzkiste“, „vom Holzlager“ oder „aus dem Schuppen“), Feuer anzünden – die Glut im Ofenfenster leuchtet (kalt bleibt sie dunkel), sein Licht flackert, Rauch steigt aus dem Rohr, die Hitze steigt bis 85 °C; **Aufguss · 82 °C · 18 %**: Dampf über den Steinen, Zischen, die Feuchte springt und fällt wieder – nur mit Kübel und heißem Ofen („wenig Wasser, eine Kelle nach der anderen; nie Öl pur auf die Steine“); Saunalampe an der Wand mit Schalter |
| Sauna mit **Elektro-Ofen** (`o.ofen: 'strom'`, seit 1.1.2027) | „Ofen einschalten“ und „ausschalten“ statt Holz; kein Feuer, kein Rauch, kein Rohr, er bleibt an, bis man ihn ausschaltet. Aufguss wie sonst. In den Eigenschaften einer Sauna steht die Reihe „Ofen: Holzofen, Elektro-Ofen“, ohne Auswahl bleibt es Holz |
| Feuerstelle | Holz aufschichten, anzünden – Flammen, Funken, Rauch, Licht; „Ans Feuer setzen“ auf jeden Sitzklotz, der Blick ins Feuer |
| Badezuber | Zuberofen anheizen (Rauch aus dem Rohr), „Ins Fass steigen“ – die Augen knapp über dem Rand, „Aussteigen“ |
| Schaukel | „Schaukeln“ – der Blick schwingt wie ein Pendel vom Balken (Schwingdauer aus der Seillänge) |
| Außendusche | „Duschen“: Wasser läuft aus der Brause (rauscht), „Wasser aus“ |
| Hochbeet, Frühbeet, Gewächshaus | gießen (mit einem Satz Sinn), Frühbeet „Fenster öffnen“ (die Fenster sind dann ab), Gewächshaus „Lüften“ |
| Wassertank | „Gießkanne füllen“ am Hahn |
| Gartenbank, Sitzplatz, Pergola, Sitzpavillon | Hinsetzen |

Das gilt im Modus zu Fuß und draußen in der offenen Welt. Licht kommt vom einen Gartenlicht (siehe Entscheidungen), Flammen, Funken,
Rauch und Dampf sind Kugeln und Tropfen mit einem leuchtenden bzw. durchscheinenden Material der gewöhnlichen Art (kein neues
Shader-Programm), die Töne entstehen im Web-Audio-Graphen (Knistern, Zischen, Wasser – keine Aufnahmen, keine Lizenzen). Ein Feuer brennt
mit einer Ladung Holz zehn Minuten (schneller als echt), Nachlegen verlängert es.

## Regeln (`GBINNEN.pruefe` – in der Form des Beraters `{ lvl, k, text, grund }`)

| `k` | Stufe | wann |
|---|---|---|
| `wand`, `draussen` | warn | ein Ding steht halb in der Wand oder nicht im Bau |
| `ueber`, `fest` | warn | zwei Dinge am selben Platz; ein Ding steckt in Bank, Ofen, Regal, Garderobe |
| `tuer` | warn | gleich hinter der Tür (innen 70 cm) steht etwas; auf der Veranda im Aufschlag der Tür oder im Weg zur Stufe (die Tür schlägt nach außen) |
| `eingang`, `weg` | warn | der Eingang ist zugestellt; zu einem Sitz oder Bett führt kein Weg (Raster 8 cm, eine Person braucht rund 45 cm; ein Platz einer Bank genügt – man rutscht entlang) |
| `ofen` | warn | was brennen kann, näher als 40 cm am Ofen, oder vor der Ofentür (80 cm) |
| `fenster` | hint | etwas Höheres als die Brüstung steht vor einem Fenster |
| `luft` | hint | Kleines steht nicht auf Tisch, Brett oder Bank |
| `hoch` | warn | höher als der Raum |
| `voll` | hint | Möbel bedecken mehr als die Hälfte des Bodens, oder man erreicht weniger als ein Viertel davon |
| `ofenbank` | hint | die Saunabänke selbst sind näher als 40 cm am Ofen (Befund am Bau, siehe unten) |
| `passt` | gut | alles hat Platz, zu jedem Sitz führt ein Weg |

**Quellen der Ofenabstände:** Feuerungsverordnung der Länder (Muster-FeuVO, z. B. BayFeuV § 4): Abs. 7 – Abstand zu brennbaren Bauteilen
und Einbaumöbeln nach Herstellerangabe, ohne Angabe 40 cm; Abs. 8 – vor der Feuerungsöffnung ein nichtbrennbarer Bodenbelag 50 cm nach
vorn und 30 cm zur Seite. Vor der Feuertür verlangen die Hersteller den Strahlungsbereich frei, meist 80 cm (§ 4 Abs. 9 nennt 80 cm für
offene Kamine).

## Eigene Dinge (bis `GGDINGE` sie hat)

Seit `modelle` fertig ist (100 Dinge, in diesen Zweig gemergt), kommen Flickenteppich, Sanduhr, Thermometer (`klimamesser`), Kübel mit
Kelle (`saunakuebel`), Saunalampe und Handtuchleiste von dort. Übrig ist in `GBINNEN.EIGEN` nur die **Kopfstütze** (Espe, schräg) – im
Format von `gg/gg_dinge_daten.js` (`bau: 'innen'`), aus Teilen gebaut (`GBINNEN.teile`) und mit `GB3D.geoOf`/`GB3D.mat` gezeichnet.
Werkstattlampe und Kerzenleuchter (je ein eigenes Shader-Programm) stehen in keinem Satz.

## Entscheidungen (3.12.2026)

- **Licht über das eine Gartenlicht statt `KERN.lights.borrow`.** Der Pool des Pavillons verleiht seine Lichter nur, solange der Pavillon
  sie nicht braucht – `home()` in `pavilion/interior.js` ist wahr, sobald man näher als 60 m am Pavillon ist (der ganze Garten), wenn er
  eingebaut ist. Eine geplante Laube bekäme so nie Licht. Die Gebäude von heute haben dafür schon ein gemeinsames Punktlicht
  (`garden/garten_in.js`, `GARTEN`, im Szenengraphen seit dem Start): die Lampen der geplanten Bauten melden sich in dessen Liste `GLAMPS`
  an wie die Lampen des Ateliers – kein neues Licht, kein neues Shader-Programm; das Licht geht zur brennenden Lampe des Raums, in dem man
  steht.
- **Wandregal und Garderobe bleiben eingebaut**, aber an einer Wandstelle ohne Fenster (die alte Einrichtung hängte beide quer über die
  Seitenfenster der Laube). Über einer Bank an der Rückwand sitzen die Bretter höher (1,45 und 1,80 m statt 1,25 und 1,60 m).
- **Elektro-Ofen** (`gbau/gb_sauna.js`): Ofen mit Steinen, Steuerung außen neben der Tür, Stärke nach den Datenblättern der Hersteller (bis 9 m³ ein Kilowatt
  je Kubikmeter, 9 kW bis 14 m³, 15 kW bis 25 m³). Liste, Preis, Bauschritte, Pflege, Berater (`gb_regeln.js` `ofen`: Elektrofachkraft, Drehstrom ab 3,6 kW, über
  12 kW stimmt der Netzbetreiber zu) und Verbrauch (`vs/`) richten sich danach. Der Planer wählt ihn in seinen Vorschlägen, wo bis zum nächsten Haus keine fünf
  Meter sind (`entwurf/entwurf_dinge.js` `elektrisch`). Prüfung: `planer_sauna_strom.test.mjs`.
- **Der Saunakübel ist ein Ding** (Holzeimer aus `GGDINGE`), Bänke, Lehne, Ofen mit Steinen, Schutzplatten und Ofenrohr bleiben eingebaut.
- **Ein Takt, der sofort zurückkehrt:** damit Dinge auch in der offenen Welt stehen (der Gartenmodus lässt seine Bauten nach „Beenden“
  stehen), läuft der Takt `gg/gg_innen` immer, kehrt aber zurück, solange kein geplanter Bau steht, und schaut sonst viermal je Sekunde
  nach.
- **E zu Fuß: benutzen vor wählen.** Der Auftrag nennt E auf einem Ding zum Wählen („Stuhl versetzen · drehen · entfernen“) und E zum
  Benutzen (Sitzen) – beides auf demselben Stuhl geht nicht. E wählt Dinge ohne eigene Benutzung (Tisch, Regal, Pflanze, Teppich); auf
  Sitz, Bett und Lampe bleibt E das Benutzen, gewählt wird dort mit einem Klick ins Fadenkreuz (im Modus zu Fuß, ohne gewähltes Ding).
- **Eingebautes Benutzbares der kleinen Dinge** (Feuerstelle, Zuber, Schaukel, Dusche, Tank, Beete, Bank, Sitzplatz, Gewächshaus): die
  Stellen rechnet `gb_innen.js` aus denselben Formeln wie `gb_bau.js` (statt weiterer Haken dort); der Unit-Test hält sie gegen die Teile
  (Sitzbrett unter jedem Schaukelplatz, Klotz unter jedem Sitz am Feuer, Brause über dem Duschplatz, Wasser im Zuber).
- **Die Glut** in Saunaofen, Zuberofen und Feuerstelle leuchtete bisher immer (gemeinsames Material `glut`). Sie ist nun nur zu sehen,
  solange es brennt – das Netz ist je Bau eigen, sein Material bleibt geteilt.
- **Telefone und Tablets** (grober Zeiger, `QUALITY` `low`) und die Stufe „schnell“ bekommen nur, was man benutzt (Sitze, Lampen) und das
  Große – kein Kleines, keine Dekoration. Was dort fehlt, hat auch keine Aktion.

## Was mir am Bau aufgefallen ist – und was jetzt stimmt (markiert `// garten-innen`, je mit Unit-Test)

1. **Saunabänke am Ofen:** in kleinen Saunen reichte die untere Bank bis an den Ofen (0–21 cm). Jetzt endet sie 8 cm vor dem
   **Ofenschutzgitter** (Espe, 31 cm neben und 35 cm vor dem Ofen, vor der Feuertür offen); ihre Stützen fallen dort weg.
2. **Bodenplatte vor dem Saunaofen:** reichte 15 cm vor die Feuertür – jetzt 50 cm nach vorn und 30 cm zur Seite (FeuV § 4 Abs. 8).
3. **Zu- und Abluft der Sauna** fehlten: Zuluft unten in der Vorderwand neben dem Ofen, Abluft unter der oberen Bank auf der anderen Seite.
4. **Dielen liefen längs der Bodenbalken** (beide entlang y) – Dielen gehören quer über die Balken: jetzt entlang x.
5. **Regal und Garderobe der alten Laube** hingen quer über den Seitenfenstern – jetzt an einer Wandstelle ohne Fenster; über einer Bank
   an der Rückwand höher (1,45 / 1,80 m).
6. **Schließblech** an der Zarge auf der Klinkenseite (die Türblätter haben ihre Griffe schon, `core/geo.js`), **Fensterbänke innen**
   (gestrichen wie die Fenster) und **Fenstergriffe** an jedem Fenster, das aufgeht.
7. **Keine Sockelleisten:** eine Laube in Ständerbauweise mit Schalung nur außen hat innen keine Wandfläche – man sieht Schwelle,
   Ständer und die Rückseite der Bretter; eine Sockelleiste gäbe es dort nicht.
8. Offen: die Hängelampe hängt am Rähm (2,05 m) – unter einem offenen Satteldach könnte sie am Firstbalken höher hängen.

## Testen

- `node --test viz3/test/unit/garten_innen.test.mjs` (in `tools/check.sh`): jeder Typ × drei Größen × drei Sätze – der Vorschlag passt
  (im Bau, Tür und Fenster frei, Ofenabstand, Weg zu jedem Sitz, immer derselbe); was die Regeln finden; Nutzpunkte; die Liste in
  `GBKAT.opts`; `GBBAU.build` mit Liste (Kollision, keine eingebackenen Stücke, Eingebautes bleibt); Setzen nahe einem Punkt; Kosten.
- `viz3/test/garten_innen.py` (`viz3/extra/garten-innen/tests.txt`, auf Actions): nichts am Start; Laube und Sauna eingerichtet, jedes
  Ding an seinem Platz; der Läufer hält am Tisch; mit E auf den Stuhl, aufstehen; nachts die Deckenlampe von selbst, das Gartenlicht bei
  ihr, Schalter an der Tür mit E; Sauna: sitzen unten, liegen oben; zweite Laube ohne neues Shader-Programm; Größe, Verschieben, Löschen,
  Rückgängig; eigene Liste in den Optionen; nach „Beenden“ sitzt man auch draußen. Bilder `out/garten_innen/`.

## Für den Lead

### Markierte Änderungen in gemeinsamen Dateien (`// garten-innen`)

- `viz3/src/gbau/gb_katalog.js`, `opts()`: hält eine wohlgeformte Liste `moebel` (höchstens 80 Dinge, auf cm gerundet, `az` 0…359) und
  `einr` (Kleinbuchstaben) – 22 Zeilen, nur hinzugefügt.
- `viz3/src/gbau/gb_bau.js`: `EXT` (Anmeldung von `gb_innen`), `laubeFest` mit `wandRect`/`wandBox`/`wandFrei` (Regal und Garderobe an
  einer Wand ohne Fenster), `schuppenFest` (nur das Regal), `INNEN.laube`/`schuppen`/`sauna`/`gewaechshaus`/`orangerie` bekommen `X`
  (dann nur Eingebautes; Kübel und Gießkanne fallen weg; die Sauna gibt Bänke, Kopfstütze und Deckenhöhe zurück), die Saunadecke trägt
  `decke: true`, die untere Saunabank endet vor dem Ofen (`lx0`, `lx1`), die Bodenplatte vor der Feuertür ist größer, die Dielen laufen
  entlang x, `ausbau()` (Schließblech, Fensterbänke und -griffe in Phase 6; Ofenschutzgitter und Lüftung in Phase 8), `build()` ruft
  `ausbau` und `X.bau` und gibt `innen` zurück. Die Unit-Tests `gbau`, `garten_aufbau` und `garten_aufbau_konstruktion` bleiben grün.
- `viz3/src/modules.txt`: Block `# feat/garten-innen` nach `gg/gg_aufbau.js` (fünf Zeilen: `gb_innen`, `gg_innen`, `gg_feuer`,
  `gg_nutzen`, `gg_einrichten`).

### Gefunden am Rahmen (9.12.2026)

- Nach dem Eröffnungsflug von „Garten gestalten“ (Szenario `gartenbau`) steht die Kamera im Vogelblick (`P.mode === 'orbit'`), aber
  `GBAU.ui.view` und damit `GG.ansichtNow()` bleiben `plan`, und die Leiste zeigt „Plan“ an (lokal nachgestellt, Bild
  `out/garten_innen_ein/a1_einrichten_seite.png` von Lauf 48200406435). `gb_modus.js` gleicht die Ansicht nur bei einem Wechsel von
  `P.mode` ab, `gg_ansicht.js` setzt im Flug `P.mode` über `go()` nur, wenn sich der Modus ändert. `gg_einrichten.js` fragt deshalb die
  Kamera selbst; der Rahmen sollte den Abgleich nach einem Flug einmal erzwingen.
- `GG.bibliothek.regalId` ist ein Getter, den `Object.assign` beim Anmelden einmal ausliest – er bleibt auf dem ersten Regal stehen.

### Bitte an `modelle` (über den Lead)

- Die Hängelampe (`haengelampe`) leuchtet angeschaltet kaum sichtbar – der Raum wird hell, die Kugel bleibt grau (Bild
  `out/garten_innen/a5_nacht_tisch.jpg` des ersten Laufs). Ein kräftigeres Leuchten des Glases (`glow`) wäre schön.
- Sie ist mit Kabel 95 cm hoch. Unter offenem Satteldach hängt sie jetzt an den Sparren über dem Tisch (Unterkante rund 1,7 m); unter
  einer Decke von 2,05 m (Sauna) hinge die Kugel auf 1,10 m – dort nehmen die Sätze die Saunaleuchte an der Wand.

### Neue Namen

- `window`: `GBINNEN`, `GGINNEN`, `GGNUTZEN`.
- Ereignisse: `gginnen:geladen { id }`, `gginnen:ding { id, i }`, `gginnen:weg { id }`, `gginnen:sitzt { id, art, d, i }`,
  `gginnen:steht { id }`, `gginnen:licht { id, i, an }`.
- `window` dazu: `GGEINR` (Einrichten), `GGFEUER` (Feuer, Aufguss, Dusche).
- Ereignisse dazu: `gginnen:einrichten { id, an }`, `gginnen:gesetzt { id, d, i }`, `gginnen:feuer { key, was }`, `gginnen:offen { id, an }`.
- Am Rahmen angemeldet (über `GGQ`): Abschnitt `innen` (Bau, order 20), Abschnitt `moebel` (gewähltes Ding, order 10), Regal
  `einrichtung` (order 35, `art: 'moebel'`), Tasten Entf/Rücktaste/R/Pfeile nur solange ein Ding gewählt ist (`wenn`).
- Takte: `gg/gg_innen`, `gg/gg_nutzen`, `gg/gg_einrichten`, `gg/gg_feuer`. Aktionen: `gginnen:<bau>:<n>`, `gginnen:waehle`. Lampen in
  `GLAMPS`: `gginnen:<bau>:<i>:<k>`, Feuer `gginnen-feuer:<bau>:<n>`.
- Keine Speicher-Schlüssel (die Liste steht in `pav-gbau-v1`), keine Fremdquellen, keine Assets.

## Kosten

Gemessen auf Actions (`garten_innen`, Laube 3,0 × 2,4 m „Gemütlich“, Sauna 2,4 × 2,2 m):

| | Lauf 47137798712 | Lauf 48200406435 |
|---|---|---|
| Laube eingerichtet | 9 Dinge, 24 856 Dreiecke, 12 Meshes | 10 Dinge (mit Weidenkorb), 29 076 Dreiecke, 13 Meshes – Korb jetzt raus |
| Sauna eingerichtet | 6 Dinge, 3 236 Dreiecke, 14 Meshes | 5 Dinge, 3 200 Dreiecke, 13 Meshes |
| Shader-Programme | 185 → 185 → 192 → 192 | 175 → 175 → 180 → 180 |

Die Programme: vor der Laube → nach dem Laden der Laube → vor der zweiten Laube → nach der zweiten Laube. Die zweite eingerichtete Laube
bringt kein neues Programm. Der Sprung dazwischen (+5 bzw. +7) umfasst das erste Zeichnen der Laube, die Sauna mit Ofen und das Nachtlicht
und ist nicht einzeln zugeordnet. Keine neuen Lichter (die Lampen und Feuer nehmen das eine Gartenlicht `GARTEN`), höchstens 40 Rauch- und
Dampfwölkchen aus einem Vorrat, nichts wird vor dem Modus oder aus der Ferne geladen (bis 35 m oder gewählt).
