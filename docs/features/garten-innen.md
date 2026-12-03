# Garten gestalten: einrichten und benutzen (`feat/garten-innen`)

Falko, 3.12.2026: die Bauten und Objekte „müssen eben auch hochrealistisch sein, auch was den äußeren und inneren Aufbau angeht … auch
was die Benutzung der Gegenstände in den jeweiligen Bauten angeht. Und es sollte dann auch bis auf die Inneneinrichtung möglich sein,
den Garten zu gestalten.“ Auftrag: `docs/plans/auftraege/garten-innen.md`, gemeinsamer Teil `garten-gemeinsam.md`. Zielbild:
`docs/plans/garten_gestalten/3-innen.jpg`.

## Stand

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | `GBINNEN` (Sätze, Regeln, Nutzpunkte) für Lauben und Saunen; die Dinge in 3D statt der eingebackenen Quader; sitzen, liegen, Licht | gebaut, Browser-Test auf Actions |
| 2 | Einrichten im Modus: Abschnitt der Eigenschaften, Regal „Einrichtung“, Setzen von oben, Wählen, Eigenschaften eines Dings | offen |
| 3 | übrige Bauten und Dinge draußen; Ofen, Aufguss, Feuer; zu Fuß; der innere Aufbau | offen |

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

In `GBINNEN.EIGEN`, im Format von `gg/gg_dinge_daten.js` (`bau: 'innen'`), gebaut aus Teilen wie ein Bau (`GBINNEN.teile(id)`) und
gezeichnet mit `GB3D.geoOf` und `GB3D.mat` – kein neues Shader-Programm: **Flickenteppich**, **Kopfstütze** (Espe, schräg), **Thermometer
und Hygrometer**, **Sanduhr**. Wenn `modelle` echte Modelle dafür bringt, fallen sie hier weg.

## Entscheidungen (3.12.2026)

- **Licht über das eine Gartenlicht statt `KERN.lights.borrow`.** Der Pool des Pavillons verleiht seine Lichter nur, solange der Pavillon
  sie nicht braucht – `home()` in `pavilion/interior.js` ist wahr, sobald man näher als 60 m am Pavillon ist (der ganze Garten), wenn er
  eingebaut ist. Eine geplante Laube bekäme so nie Licht. Die Gebäude von heute haben dafür schon ein gemeinsames Punktlicht
  (`garden/garten_in.js`, `GARTEN`, im Szenengraphen seit dem Start): die Lampen der geplanten Bauten melden sich in dessen Liste `GLAMPS`
  an wie die Lampen des Ateliers – kein neues Licht, kein neues Shader-Programm; das Licht geht zur brennenden Lampe des Raums, in dem man
  steht.
- **Wandregal und Garderobe bleiben eingebaut**, aber an einer Wandstelle ohne Fenster (die alte Einrichtung hängte beide quer über die
  Seitenfenster der Laube). Über einer Bank an der Rückwand sitzen die Bretter höher (1,45 und 1,80 m statt 1,25 und 1,60 m).
- **Der Saunakübel ist ein Ding** (Holzeimer aus `GGDINGE`), Bänke, Lehne, Ofen mit Steinen, Schutzplatten und Ofenrohr bleiben eingebaut.
- **Ein Takt, der sofort zurückkehrt:** damit Dinge auch in der offenen Welt stehen (der Gartenmodus lässt seine Bauten nach „Beenden“
  stehen), läuft der Takt `gg/gg_innen` immer, kehrt aber zurück, solange kein geplanter Bau steht, und schaut sonst viermal je Sekunde
  nach.
- **Telefone und Tablets** (grober Zeiger, `QUALITY` `low`) und die Stufe „schnell“ bekommen nur, was man benutzt (Sitze, Lampen) und das
  Große – kein Kleines, keine Dekoration. Was dort fehlt, hat auch keine Aktion.

## Was mir am Bau aufgefallen ist

1. **Saunabänke am Ofen:** die untere Bank läuft über die ganze Breite, der Ofen steht neben der Tür – in kleinen Saunen (unter etwa
   2,4 × 2,2 m) reicht die untere Bank bis an den Ofen (0–21 cm). `pruefe` meldet es (`ofenbank`); der Umbau (untere Bank vor dem Ofen
   kürzen, Schutzgitter) folgt mit Schritt 3.
2. **Bodenplatte vor dem Saunaofen:** 15 cm vor der Feuertür – FeuV § 4 Abs. 8 verlangt 50 cm nach vorn und 30 cm zur Seite (Schritt 3).
3. **Regal und Garderobe der alten Laube** hingen quer über den Seitenfenstern – mit `gb_innen` behoben (siehe oben).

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
  einer Wand ohne Fenster), `INNEN.laube`/`INNEN.sauna` bekommen `X` (dann nur Eingebautes; der Kübel fällt weg; die Sauna gibt ihre
  Bänke und die Deckenhöhe zurück), die Saunadecke trägt `decke: true`, `build()` ruft `X.bau` und gibt `innen` zurück. Ohne `gb_innen`
  baut alles wie vorher (die Unit-Tests `gbau` und `garten_aufbau` laufen unverändert).
- `viz3/src/modules.txt`: Block `# feat/garten-innen` nach `gg/gg_aufbau.js` (drei Zeilen).

### Neue Namen

- `window`: `GBINNEN`, `GGINNEN`, `GGNUTZEN`.
- Ereignisse: `gginnen:geladen { id }`, `gginnen:ding { id, i }`, `gginnen:weg { id }`, `gginnen:sitzt { id, art, d, i }`,
  `gginnen:steht { id }`, `gginnen:licht { id, i, an }`.
- Takte: `gg/gg_innen`, `gg/gg_nutzen`. Aktionen: `gginnen:<bau>:<n>`. Lampen in `GLAMPS`: `gginnen:<bau>:<i>:<k>`.
- Keine Speicher-Schlüssel (die Liste steht in `pav-gbau-v1`), keine Fremdquellen, keine Assets.

## Kosten

Werden nach dem Lauf auf Actions eingetragen.
