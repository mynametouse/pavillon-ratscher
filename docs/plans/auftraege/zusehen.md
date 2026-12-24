# Zusehen: Menschen an jeder Maschine (V39 ff.)

Falko, 24.12.2026, 21:36: „Die Werkstatt ist ja gerade extrem gut ausgestattet, optional, mit vielen Geräten. Leider kann ich nur wenigen Geräten bzw. Prozessschritten
realistisch zusehen. Alles wäre spannend, vom Greifarm, dem Gravierer, dem Tauchbad und so weiter, also ich will sehen, wie ein Mensch bzw. maximal zwei von Anfang bis Ende
Bretter bauen, jeweils mit den verschiedenen Optionen, hochrealistisch. Bitte setze das mit höchster Geschwindigkeit um! Das hat nun höchste Prio!“

Der Film „Vom Block zum Brett“ (`gg/gg_fertigung_block.js`) zeigt danach jeden Schritt aus `fert/fert_wege.js` auf jedem Weg, den man im Bogen wählen kann, mit einem oder zwei
sichtbaren Menschen. Was dort schon ein eigenes Bild hat, bleibt; alles andere bekommt eine **Szene** auf einer kleinen gemeinsamen Bühne.

## Die Bühne

| Datei | Zweck |
|---|---|
| `fert/fert_station.js` (FSTATION, rein) | Verzeichnis: welche Szene zeigt welchen Schritt auf welchem Weg, ihre Abschnitte mit Sekunden und Texten |
| `gg/gg_fertigung_station.js` (GGFSTAT) | Bild: Rahmen, Bretter, Hände, Menschen. **Im Kopf der Datei steht jeder Aufruf – zuerst lesen** |
| `fert/fert_st_<gruppe>.js` + `gg/gg_fs_<gruppe>.js` | je Gruppe zwei Dateien: was geschieht, und wie es aussieht. Vorbild: `packen` |
| `tools/werkbank/station.js` | Werkbank: Kontaktbogen einer Szene in 2–4 s ohne Browser, automatische Prüfung in 1 s |

Achsen einer Szene: x an der Vorderkante der Maschine entlang, **+y ist die Seite, an der man steht**, z hoch, Meter. Wer davor steht (`az: 180`), schaut nach −y und hat **+x
links**. Alles bleibt innerhalb x −2,7…2,7 und y −1,6…2,2 (Menschen auch). Die Maschine steht um die Null, ihre Vorderkante bei etwa y = Tiefe/2.

`bild(Z, teil, u, t)` stellt **alles allein aus u** (man springt im Film hin und her): nie etwas aufaddieren, nie `Math.random`, nie eine Uhr. Jeder Abschnitt beginnt genau so, wie der
vorige aufgehört hat – das gilt auch für das, was man nicht sieht. Der Film ruft es bei jedem Bild auf: nichts neu anlegen, keine Netze bauen in `bild`.

## Werkbank

```bash
cd /home/claude/natur/fraeskette && export WB_SEITE=/home/claude/natur/hand/viz3/dist
SZENEN=<gruppe> WB_GROSS=1800x1350 node --no-warnings tools/werkbank/skizze_bild.mjs station x="STAT.bogen('<szene>', { n: 12 })"   # Bild: /tmp/werkbank/station/x.png → mit Read ansehen
SZENEN=<gruppe> node --no-warnings tools/werkbank/skizze_bild.mjs station --js p="STAT.pruef('<szene>')"                            # Hände > 40 mm daneben, Mensch in der Maschine, Dreiecke
```

Weitere Aufrufe (ein Ausschnitt mit vielen Bildern, ein Augenblick von vier Seiten, andere Brettgröße, anderer Weg) stehen im Kopf von `station.js`. Mit `--nach /tmp/werkbank/<gruppe>`
liegen eure Bilder getrennt. `null` unter einem Bild heißt: Dieser Mensch ist nicht da.

## Was „hochrealistisch“ hier heißt

1. **Die Handgriffe stimmen.** Erst greifen, dann bewegen, dann loslassen. Beide Hände haben immer etwas zu tun: halten, führen, stützen, ein Hebel. Die Reihenfolge ist die eines Tischlers, auch das
   Kleine: Deckel zu, Startknopf, Schutzbrille ist eine Frage des Textes, aber der Deckel ist eine des Bildes.
2. **Nichts geht durch etwas hindurch**: Brett nicht durch den Tisch, Arm nicht durch den Deckel, Mensch nicht in der Maschine (`sperr` angeben). Was liegt, liegt auf; was hängt, hängt an etwas.
3. **Das Teil, das arbeitet, bewegt sich**: Walze dreht, Schlitten fährt, Kopf fährt die Linie ab, der Pegel steigt, das Band läuft, der Deckel hat ein Scharnier. Was entsteht, entsteht sichtbar Stück für
   Stück (die Gravur wächst mit dem Strahl, das Öl dunkelt hinter der Rolle, die Fase kommt hinter dem Hobel).
4. **Späne, Staub, Nebel, Tropfen** mit `Z.fahne`, sparsam und am richtigen Ort. Mit Absaugung fliegt fast nichts.
5. **Wege sind Wege**: Wer etwas holt, geht hin (`Z.weg`, az weglassen = er schaut, wohin er geht), 1,1–1,4 m/s, höchstens 3 m.
6. **Kamera**: ein, höchstens zwei Blicke je Abschnitt, Mensch und Arbeit im Bild, der Rücken verdeckt nie die Arbeit. Meist schräg von vorn über die Maschine auf Gesicht und Hände, 36–48°.
   Kein Pfosten, kein Regal im Vordergrund. Abstand 1,2–3,2 m. Kein Sprung von einem Blick zum gegenüberliegenden ohne neuen Namen des Blicks.
7. **Mensch**: `an` ist immer das, woran er arbeitet. Er steht 0,25–0,45 m vor der Tischkante. Zwei Menschen nur, wo der Weg wirklich zwei braucht (Text in `fert_wege.js`).
8. **Eine Szene dauert 20–45 s**, ein Abschnitt 4–9 s. Was lange dauert (Trocknen, Räuchern), wird mit `{ warten: true }` ein kurzer Abschnitt, in dem sich etwas verändert.

## Technik

- Vorhandene Modelle nehmen: `Z.masch(S => MODGROSS.format(S, …))` (Maschinen der Werkstatt, `werk/mod_*.js`), `FZELLE.*` (`fert/fert_mod_zelle.js`), `FMWERK`, `FMBLOCK`. Wo sie sich bewegen müssen: eine Option an der
  eigenen Funktion (`{ teile: true }` legt Deckel, Schlitten, Kopf als eigene Teile an), **das ruhende Bild bleibt Zeile für Zeile, wie es ist**. Bewegliches der `MOD…`-Maschinen kommt mit `S.los` schon als eigenes Netz.
- Zeichnen mit `Z.neu()` (Aufrufe im Kopf von `fert/fert_netz.js`). Eine Szene hat höchstens 40 000 Dreiecke und 40 Netze; Gleiches mehrfach mit `Z.bretter`/`GGFKIT.viele`.
- Keine neuen Bilder oder Dateien aus dem Netz, keine neuen Materialien außer `FSTOFF.mat`, nichts mit `document` (die Werkbank hat keines).
- Alles in Maßen des Brettes `Z.B` (l, b, h in mm): drei Größen, 348 × 200 × 30 bis 498 × 300 × 35.
- Kommentare im Code englisch und kurz (warum, nicht was). Texte für den Menschen deutsch: Überschrift 2–5 Wörter, ein bis zwei kurze Sätze, sachlich, Zahlen nur wie in `fert/fert_wege.js`
  und seinen Kommentaren. **Keine Marken, keine Typbezeichnungen**, nichts über Verkauf oder Kunden.
- Keine Umbauten an gemeinsamen Dateien. Was dort fehlt, in der eigenen Datei lösen und im Bericht nennen.

## Arbeitsweise

- Alle arbeiten **im selben Ordner** `/home/claude/natur/fraeskette`, jede Gruppe nur in ihren zwei Dateien (und ihrer Funktion in `fert_mod_zelle.js`). **Kein git** (kein add, commit, checkout,
  stash), kein `viz3/build.py`, kein Browser, keine Änderung an `dist/`. Das macht der Straßen-Chat beim Zusammenführen.
- Erst eine Szene ganz fertig, dann die nächste. Sofort nach der ersten fertigen Szene kurz melden, dann weiter; sie geht vielleicht schon in die nächste Fassung.
- Fertig heißt: Kontaktbogen angesehen (mindestens zwei Runden verbessert, auch mit den kritischen Augenblicken dicht: `ab`/`bis`), `STAT.pruef` ohne Eintrag bei `haende` (kurze unter 80 mm sind in Ordnung) und
  `boden`, `prettier --write` und `node tools/check/lint.mjs` auf die eigenen Dateien ohne Fehler.
- Am Ende: Bericht in höchstens 15 Zeilen – Szenen, was gut ist, was noch nicht stimmt.

## Gruppen und Drehbücher

Kapitel (`kap`): `leimen` · `saegen` · `hand` (alles zwischen Säge und Räuchern) · `rauch` · `oel` · `gravur` · `packen`. In der Klammer der Schritt und die Wege aus `fert/fert_wege.js`.

### oel – `gg_fs_oel.js` (Zustände: vor dem Räuchern `fein`, vor dem Öl `fein`, danach `oel`; beim Wässern `fein` → `nass`)
- **tauchbad** (oelen: tauch): Tauchwanne `FZELLE.tauchbad` und Trockenwagen `FZELLE.wagen`. Zwei Bretter hochkant in den Drahtkorb, am Griff hineinsenken (Pegel steigt, Öl kommt über das Holz), 10 s warten,
  herausheben, schräg abtropfen lassen (Tropfen, das Öl läuft zurück), Brett für Brett mit dem Tuch abwischen, hochkant in den Wagen stellen. Danach steht der Wagen etwas voller da.
- **leisten** (oelen: spitzen): auf dem Tisch zwei Leisten mit Spitzen. Oberseite mit der kleinen Rolle aus der Ölwanne, Kanten mit dem Pinsel, das Brett an den Kanten fassen und auf die Spitzen wenden, zweite Seite rollen,
  nach zwanzig Minuten (`warten`) mit dem Tuch abnehmen, zum nächsten Brett.
- **oelregal** (oelen: regal): Rolle am Tisch, dann ins Trockenregal (`ws-trockenregal`, `MODMOEBEL.trockenregal`) einschieben, Fach für Fach.
- **spruehen** (waessern: spruehen, nebel): die Bretter stehen im Regal, einer geht mit der Sprühflasche daran entlang, feiner Nebel, das Holz wird dunkler; bei `nebel` steht der Trockenwagen unter einer Haube, er dreht
  nur ein Ventil auf, Nebel innen.
- **grossekiste** (raeuchern: gross): die große Kiste (`fert-raeucherkiste` gross, `FMBLOCK.kiste`), Einschub mit allen Brettern auf Rollen hinein, Schale mit Salmiakgeist (Handschuhe, Brille im Text), Klappe zu, Klammern, über
  Nacht (`warten`, das Holz dunkelt hinter der Scheibe), lüften, herausziehen.
- **schrank** (raeuchern: schrank): dichter Schrank mit kleinem Lüfter, Tür mit Dichtung und zwei Hebeln, sonst wie oben.

### leim – `gg_fs_leim.js` (Platten 18 mm dick, 40 × 80 cm; 14 Stück je Block; `Z.S.B` und `FBLOCK.plan(B)` sagen die Zahlen)
- **plattenwagen** (platten: einzeln, wagen): einzeln: zu zweit trägt jeder eine Platte vom Stapel auf der Palette an den Leimtisch; wagen: einer schiebt den Plattenwagen (`MODMOEBEL.plattenwagen`) an den Tisch, zieht Platte für
  Platte heraus, stellt sie auf den Tisch.
- **leimgeraet** (leimen: geraet): Platte liegt, das Handgerät mit Walze und Leimtank wird in einem Zug darübergezogen, der Leim kommt als gleichmäßiger Film dahinter, die nächste Platte drauf; dann Pressrahmen mit zehn Stangen
  (Maße und Netze: `fert/fert_presse.js`, `gg/gg_fertigung_presse.js` nur lesen), zu zweit anziehen, Leim tritt aus, abwischen.
- **rahmenpresse** (leimen: presse): Rahmenpresse (`MODMOEBEL.presse`): Platten mit dem Leimgerät bestreichen, einlegen, ausrichten, Pumpenhebel, Balken fährt zu, Druck, vier Stunden (`warten`).
- **leimstation** (leimen: warm): `FZELLE.leimstation`: Platte über die Walze, auf den Tisch, warme Platten fahren zu, halbe Stunde (`warten`), auf, Block heraus.

### saege – `gg_fs_saege.js` (Zustand `roh`, nach dem Schleifer `fein`)
- **formatsaege** (format: format): `MODGROSS.format`: Brett an den Anschlag des Schlittens, Druckschuh, Säge an, Schlitten vor, Abschnitt fällt, zurück, drehen, vierte Seite; Hände nie in der Linie des Blattes, Absaugung.
- **schiene** (format: schiene): Brett auf zwei Leisten mit Zwingen, Führungsschiene anlegen, Akku- oder Kabel-Handkreissäge ansetzen, durchziehen, Kabel und Saugschlauch hängen mit; Reststreifen fällt; drehen.
- **breitband** (planen-o, planen-u, schleifen, fein: breitband): `MODSCHLEIF.breitband`: vorn auflegen, Band zieht ein, das Brett verschwindet und kommt hinten heraus, der Zweite nimmt es dort ab oder der eine geht herum; wenden,
  zweite Seite; Zustand davor `roh` mit Sägerillen, dahinter `fein`. Bei schleifen/fein danach die Kanten kurz von Hand.
- **lohn** (planen-o, planen-u: lohn): zwei stapeln die Rohlinge auf einen Rollwagen, dann „beim Tischler“: derselbe Breitbandschleifer, ein Zweiter legt auf, die Bretter kommen fertig zurück.

### tisch – `gg_fs_tisch.js` (Zustand `roh`/`fein`)
- **fraestisch** (rille, kante: tisch): Frästisch: Platte mit Anschlag und herausstehendem Fräser, Druckkamm, Absaugung hinten. rille: Brett mit der Oberseite nach unten auf den Fräser zwischen vier Stopps absenken, im Kreis
  schieben, abheben, umdrehen: die Rille ist drin. kante: am Anlaufring rundum, vier Seiten, wenden, noch einmal.
- **feile** (kante: hand): Brett in der Hobelbank (`MODMOEBEL.hobelbank`) oder mit zwei Zwingen am Tisch, Feile im flachen Winkel in langen Zügen, dann Schleifklotz; die Fase wächst.
- **hobel** (schweizer: hobel): Brett hochkant in der Hobelbank, Kante unten nach oben gedreht, Handhobel in langen Zügen, Späne rollen sich, die schräge Kante wird mit jedem Zug breiter; vier Seiten.
- **nachschleifen** (schleifen: zwei; fein: eins): nach der Portalfräse nur ein Gang: Brett auf der Matte, Exzenterschleifer mit Saugschlauch in Bahnen über Fläche und Kanten, wenden, abblasen oder abwischen.

### laser – `gg_fs_laser.js` (Zustand `oel`; das Zeichen: ein schlichtes Blatt mit Schriftzug „Ratscher“, eigene Linien, keine Schrift aus dem Netz)
- **brennstempel** (gravur: stempel): elektrischer Brennstempel am Griff, aufheizen, Schablone als Winkel an die Ecke, aufsetzen, drei Sekunden Druck mit beiden Händen, ein Rauchfaden, abheben, das Zeichen ist da.
- **laser** (gravur: laser): `FZELLE.laser`: Deckel auf (Gasfedern), Brett an die Ecke, Deckel zu, Taste, Kopf fährt Zeile für Zeile, das Zeichen wächst unter dem Strahl, dünner Rauch zur Absaugung, Deckel auf, Brett heraus, ansehen.
- **laser4** (gravur: vier): dasselbe mit `{ breit: true }`: vier Bretter an die Anschläge, ein Gang, alle vier heraus.
- **kamera** (kontrolle: kamera): `FZELLE.kamera`: Bretter laufen auf dem Band unter Lampe und Kamera durch, Messlinie wandert über das Brett, eines wird ausgeschleust, der Mensch nimmt nur dieses, sieht es an, Schleifklotz, zurück.
- **pruefen**, **packen** (`fert_st_packen.js`, `gg_fs_packen.js`, erste Fassung steht): verbessern, bis beide wirklich gut sind: Hände an den Papierkanten, Blick ohne Regal davor bei `platz`, Klebeband ruhig, beim Prüfen der
  Messschieber richtig herum (Backen über die Brettdicke), bei `lehre` das Brett durch die Lehre.

### arm – `gg_fs_arm.js` (`FZELLE.arm`, `.magazin`; Gelenke und Wege: `fert/fert_arm.js`, `gg/gg_fertigung_arm.js` als Vorbild, nur lesen)
Immer: Ein Mensch richtet ein (legt die Bretter ins Magazin, drückt den Knopf, tritt hinter die gelbe Linie, schaut zu oder geht), dann arbeitet der Arm mit ruhigen, runden Bewegungen: Greifer auf, anfahren, zu, heben, schwenken,
absetzen, Greifer auf. Der Greifer fasst immer die langen Kanten.
- **arm_laser** (gravur: arm): Magazin, Arm, Laser: Deckel hebt sich selbst, einlegen, gravieren, heraus auf den Stapel.
- **arm_tauch** (oelen: arm): aus dem Magazin ins Tauchbad, warten, abtropfen, in den Trockenwagen, Fach für Fach.
- **arm_schleif** (schleifen, fein: arm): der Arm führt einen Schleifteller mit Absaugung in Bahnen über das festgeklemmte Brett, dann die Kanten; der Mensch wendet.
- **arm_packen** (verpacken: arm): der Arm legt das Brett in den Karton in Passform, der Mensch legt das Pflegeset dazu und klebt zu.

### fraese – ein Mensch an der Portalfräse
Die Fräse hat ihre eigene, sehr genaue Szene (`gg/gg_fertigung_fraese.js`, GGFRAESE; Schritte in `fert/fert_blatt.js`/`fert_wort.js`; Hände in `gg/gg_fertigung_haende.js`), aber keinen Menschen darin. Er soll da sein: Rohling einlegen, in die Ecke schieben,
Spannbacken mit dem Schlüssel, Maße am Schirm eintippen, Start, einen Schritt zurück hinter die Haube, zuschauen, absaugen, lösen, wenden, zweite Seite, herausnehmen, ansehen; beim Weg `arm` legt er nur den Stapel ins Magazin und geht.
Neue Datei `gg/gg_fs_fraese.js`: aus dem Augenblick der Fräse (Abschnitt, Fortschritt, Orte der Teile) → `leute`, geprüft auf der Werkbank mit der stehenden Fräse (`FFRAESE` ist rein); dann wenige Zeilen in `gg_fertigung_fraese.js`.
