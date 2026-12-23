# V26: Glätten, zusammenführen, Ordnung (23.12.2026, ab 13:05)

Für alle Helfer dieser Runde (Lead: Straßen-Chat). Lies diese Datei bis „Wer macht was“, dann deinen Abschnitt. Deine Arbeit aus V25 kennst du; die Regeln aus `natur-gemeinsam.md`
(Rules, binding) und `v25-gemeinsam.md` („Arbeitsweise“) gelten weiter, Abweichungen stehen hier.

## Falkos Worte (23.12.2026, 12:49)

„Okay, mach alles fertig und bring V26 online. **Schön glätten, zusammenführen, Ordnung reinbringen.**“

Weiter gültig: „stimmig, harmonisch und funktional“, „keine Menüs im Weg“, „Detailverliebtheit ist wirklich enorm wichtig. Natürlich muss es immer noch flüssig laufen“ (05:44) · „versuche aber das Spiel
nicht zu überladen“ (22.12.) · „super einfach und effizient zu steuern und übersichtlich“ (15.12.) · organische, runde Wege, Beete, Zäune statt gerader Kästen (22.12.) · Ausgangspunkt ist der Garten von **heute** mit der
Garage, der zweistöckige Pavillon ist nur eine Idee zum Dazunehmen · Laptop, kein Handy.

## Was V26 ist – und was nicht

- **Nichts Neues.** Kein neues Gerät, kein neues Fenster, keine neue Karte. V26 macht aus dem, was in zwei Nächten entstanden ist, **ein** Programm: gleiche Dinge einmal, gleiche Namen, gleiche Bedienung, keine Stolperstellen.
- Woran wir es messen:
  1. **Bibliothek:** Heute 518 Karten, viele doppelt (zwei Trockenmauern, zwei Staketenzäune, drei Gartenbänke, fünf Lichterketten …). Ziel: **eine Karte je Art, höchstens rund 300 auf den ersten Blick, kein Name zweimal.**
  2. **Werkzeuge:** Heute 20 Einträge. Ziel: **höchstens zehn**, jedes Thema an genau einer Stelle.
  3. **Erster Klick auf einen fertigen Garten:** heute steht das Bild zweimal gut anderthalb Sekunden. Ziel: Es bewegt sich weiter, kein Stück über 100 ms auf dem GitHub-Rechner.
  4. **Garten von heute und jeder fertige Garten:** höchstens 450 Zeichenaufrufe im üblichen Blick, Start nicht langsamer als V25b.
  5. **Alles Alte geht weiter:** gespeicherte Entwürfe (`viz3/test/unit/fixtures/entwuerfe_alt.json`), Verweise, Suchwörter, `GG.tue('…')`-Namen. Was aus dem Regal verschwindet, bleibt ladbar und änderbar.
- Weglassen ist erlaubt und erwünscht: Was doppelt ist, verschwindet aus dem Regal; was niemand braucht, fliegt heraus (Code auch, wenn kein alter Entwurf es nutzt).

## Stand und Ablauf

- **Live ist V25b** (038b0b80). Grundlage: `feat/natur-v26` in `/home/claude/natur/v26` = `src` b488fe4e (V25b + sechs kleine Verbesserungen der Qwen-Steuerung). Du arbeitest in deinem Ordner weiter:
  **zuerst `git merge feat/natur-v26`** (bei Streit gewinnt v26, was nicht deins ist), dann los.
- Zeit (`TZ=Europe/Berlin date +%H:%M`): **erster fertiger Stand 13:50, Schluss 14:25.** Fertig heißt: committet, Einheitentests und Lint grün, im Browser auf GitHub gesehen, Zeile auf deiner Tafel
  **`FERTIG für V26: <commit> (Lauf <nr>) – <ein Satz>`**. `zusammen` sammelt um 13:50, 14:10 und 14:30. Lieber drei Dinge vollendet als sechs halb; was nicht fertig wird, kommt als eine Zeile unter „Offen“ auf die Tafel.
- Kein Browser auf diesem Rechner. Läufe nur über `bash /home/claude/natur/schub.sh` (höchstens fünf Themen, alle 25 Minuten einer), eigene Tests zuerst. Alles andere mit `[skip ci]` in der ersten Zeile.
- Vor der ersten Änderung zwei Minuten hinsehen: Bilder von V25b liegen in Lauf 51299038482 (`gh run download 51299038482 -R mynametouse/pavillon-ratscher -n out -D /tmp/<name>/v25b`).
- Fremde Dateien: kleine Behebungen markiert (`// v26-<name>`), Größeres dem Besitzer schicken. `docs/CHANGELOG.md`, `docs/PARALLEL.md`, `src`, `live`, `kern/*`, `gh-pages`, `.github/` nicht anfassen. Keine weiteren Agenten, kein WebFetch,
  Falko nicht fragen.

## Wer macht was

| Name | Aufgabe | Eigene Dateien |
|---|---|---|
| `menue` | Bibliothek: eine Karte je Art, darin die Ausführungen | `gg/gg_familie*.js` (neu), `gg/gg_ordnung.js` (Regale), `gg_bibliothek.js`, `gg_suche*.js` |
| `praxis` | Werkzeuge: höchstens zehn, zusammengelegte Fenster | `gg/gg_ordnung.js` (nur `WERKZEUG`), `gg_leiste.js`, `gg_werkzeug*.js`, die Fenster von Jahr, Blüte, Ernte, Projekte, Wochenende, Tagebuch |
| `fluss` | Kein Stehenbleiben, Zeichenaufrufe, Start | `gbau/gb_ideen*.js` (Rechnen), Netze zusammenfassen |
| `stimmig` | Fertige Gärten, Stile, Ecken: Licht am Weg, Störendes weg, Fotos | `gbau/gb_ideen_gaerten.js`, `gb_stile*.js`, `gb_szenen_daten.js`, Kartenbilder |
| `blick` | Was aus der Nähe nach Computer aussieht | `gplan/gp_bluete_form.js`, sonst überall klein |
| `haerte` | Rückgängig, alte Entwürfe, Tests im Garten von heute, Zufallslauf über V26 | `viz3/test/v25_haerte*.py`, alte Gartentests |
| `zusammen` | Mischen, großer Lauf, Beschreibung `docs/features/natur-v26.md` | Ordner `/home/claude/natur/v26` |

Der Lead macht: Themen-Tests auf GitHub bündeln, Einheitentests kürzer, „Was ist neu?“, Veröffentlichen.

---

## `menue` – Eine Karte je Art

Regel: **Was ein Mensch mit demselben Wort bezeichnet, ist eine Karte.** „Gartenbank“, „Lichterkette“, „Hecke“, „Trockenmauer“, „Kiesweg“, „Regal“. Die Unterschiede sind **Ausführungen**.

1. **Familien als Daten** (`gg/gg_familie.js`, rein): `{ id, name, satz, karten: [Kennungen in guter Reihenfolge], haupt }`. Jede Karte gehört zu höchstens einer Familie; Karten ohne Familie bleiben, wie sie sind.
   Vorschlag zum Anfangen (die ganze Liste mit `node /tmp/karten.mjs`): Zäune, Hecken, Mauern, Hügel, Beete, Wege, Plätze, Wiesen, Teiche; Bank (Gartenbank, Alte Gartenbank, Steinbank, Stammbank …), Stuhl und Sessel, Hocker, Hängematte und Hängesitz,
   Liege; Tisch je Verwendung; Lichterkette (dazu die Ketten von Punkt zu Punkt), Laterne, Wegeleuchte, Lampe innen, Kerzen; Teppich und Fell, Kissen und Decken, Bett, Bild an der Wand, Vorhang, Strauß, Bücher; Regal; Topfpflanze innen, Kübelbaum,
   Blumenkasten und Ampel, Kräuter; Insektenhotel, Bienenstock, Vogeltränke; Außenküche (drei Formen und Modul); Bachübergang (Trittsteine, Bohlenbrücke, Holzsteg); Wassertank; Dusche; Ofen; Kompost; Hobel- und Werkbank; Hackklotz.
2. **Alt gegen neu:** Von den geraden Kästen aus der ersten Zeit (`trockenmauer`, `trittsteine`, `mulchweg`, `kies`, `holzdeck`, `platten`, `wiese`, `rasen`, `stauden`, `gemuese`, `hecke`, `zaun`, `lattenzaun`, `jaegerzaun`, `koppelzaun`, `weidenzaun`,
   `maschendraht`, `sichtschutz`, `teich-rund`, `teich-lang` …) und den freien Formen bleibt **eine** Karte: die freie Form. Braucht jemand etwas Gerades, zieht er es gerade. Der alte Typ bleibt ladbar und änderbar, steht aber in keinem Regal und in
   keiner Suche. Was der alte kann und der neue nicht (Tür im Sichtschutz? feste Höhe?), vorher nachsehen und im neuen ergänzen.
3. **So sieht es aus:** Karte wie bisher mit Bild und Name, dazu klein „6 Arten“. Ein Klick nimmt sie wie bisher (die zuletzt gewählte Art, sonst `haupt`). Zeigen oder ein Klick auf „6 Arten“ öffnet **an Ort und Stelle** einen Streifen mit den Arten als kleine
   Bilder; Pfeiltasten und Esc gehen. Keine zweite Ebene, kein neues Fenster.
4. **Nachher tauschen:** In den Eigenschaften eines gesetzten Dings steht „Ausführung“ mit denselben Bildern; ein Klick tauscht am selben Platz, gleiche Richtung, ein Schritt „Rückgängig“. Wo es bei Zäunen und Beeten schon eine solche Wahl gibt, ist es
   **dieselbe** Zeile, nicht eine zweite.
5. **Suche:** findet jede Art unter ihrem Namen und zeigt die Familienkarte mit genau dieser Art. „Was ist neu?“, Verweise, „Zuletzt benutzt“ und Lieblinge zeigen weiter auf einzelne Arten.
6. **Regale durchzählen:** höchstens acht Regale, je Regal höchstens acht Gruppen, je Gruppe selten mehr als zwölf Karten. Leere oder winzige Gruppen auflösen. Namen kurz, einheitlich (Einzahl, ohne „mit …“, wenn es keinen Unterschied macht).
7. Test (rein): kein Name zweimal, Zahl der Karten, jede alte Kennung hat ein Ziel, jede Familie hat Bild und `haupt`. Browser: eine Familie öffnen, Art wählen, setzen, tauschen, zurück.

Umbenennen erlaubt. Kennungen in gespeicherten Entwürfen nie ändern. Die Bilder der Karten, die verschwinden, meldest du `stimmig` (macht Platz im Bilderbudget).

## `praxis` – Zehn Werkzeuge statt zwanzig

Heute: Rundgang, Vorher | Nachher, Jahre, Blühkalender, Verweilen, Musik, Gäste, Messen, Platz-Finder, Sonnenkarte, Laufwege, Luftbild, Jahr, Projekte, Dieses Wochenende, Versorgung, Pflege, Ernten, Fertigung, Tagebuch.

1. **Zusammenlegen**, Vorschlag (besser geht immer, aber höchstens zehn und jedes Wort ohne Erklärung verständlich):
   *Ansehen:* „Vergleichen“ (heute, Entwurf, Luftbild in einem Umschalter) · „Rundgang“ · „Jahre“ · „Genießen“ (Hinsetzen, Musik, Gäste) – *Prüfen:* „Messen“ · „Sonne und Platz“ (Sonnenkarte, Platz-Finder, Laufwege) –
   *Machen:* „Gartenjahr“ (Reiter Blüte, Arbeiten, Ernte) · „Bauen“ (Reiter Dieses Wochenende, Projekte, Tagebuch) · „Pflege und Technik“ (Pflege, Versorgung) · „Fertigung“.
   Dinge, die man oft an- und ausschaltet, bleiben ein Klick (kein Fenster davor).
2. **„Was blüht“ gibt es heute an drei Stellen** – danach einmal, in „Gartenjahr“. Musikbox, Radio und „Musik“ sind ein und dieselbe Musik mit einem Schalter; wer das Radio im Garten anklickt, bedient dieselbe.
3. **Ein Fenster, eine Bauart:** gleiche Kopfzeile, Reiter gleich, Schließen gleich, Größe gleich, merkt sich den letzten Reiter; Esc schließt; nie zwei übereinander; bei 1280 × 631 ohne Scrollen das Wichtigste.
4. **Alles Alte zeigt weiter hin:** `GG.tue('bluete')`, `GG.tue('wochenende')` … öffnen das neue Fenster beim richtigen Reiter. Suche kennt alle alten Namen. Verweise in Texten („Werkzeuge → Blühkalender“) nachziehen (`grep` über `viz3/src` und `docs/features`).
5. **Ein Name:** „Garten planen“ und „Garten gestalten“ heißen überall gleich, ebenso „Entwurf/Plan“, „Rückgängig/Zurück“, „Nur der Garten“. Einmal durch alle sichtbaren Texte gehen: eine Stimme, kurze Sätze, keine Fachwörter ohne Not.
6. Test: höchstens zehn, jeder alte Name führt irgendwohin, jedes Fenster öffnet und schließt (dein und `menue`s vorhandener Fenster-Test).

## `fluss` – Es bleibt nie stehen

1. **Erster Klick auf einen fertigen Garten** (gemessen, node, Hängemattengarten 3,3 s in zehn Stücken): `rueckzug` 0,65 s baut für die Platzsuche ein ganzes eingerichtetes Haus (`gbau/gb_ideen_natur3.js` um 988, `gb_ideen.js` `bau`, `wohnlich` allein 0,49 s) → zur Suche ohne
   Einrichtung bauen; Grundstück lesen 0,62 s → einmal lesen, behalten, bis sich etwas ändert, am besten schon in Ruhe nach dem Start; Pflanzen füllen 0,61 s und letzte Prüfung 0,59 s → in Stücke, dazwischen das Bild. Messen mit
   `node /home/claude/work/prof/scheiben.mjs <ordner> <garten>`. Das Ergebnis muss Stück für Stück dasselbe sein (gleicher Entwurf vorher und nachher, Test).
   Und: Was sieht man in der Zeit? Ein ruhiges, schönes Entstehen (Boden, Wege, Bauten, Pflanzen) statt eines stehenden Bildes.
2. **Zeichenaufrufe:** fertiger Garten 617 → höchstens 450. Der Tisch der CNC-Fräse hat 32.572 Dreiecke, erlaubt sind 12.000.
3. **Start:** V26 gegen V25b auf demselben Rechner; nichts darf dazukommen. Den ruhigen Ladebildschirm (`laden` 33d861ae) nur, wenn er nachweislich nicht langsamer ist und schöner aussieht – sonst weglassen.
4. Karten und Fenster aus `menue`/`praxis`: Öffnen der Bibliothek unter 100 ms.

## `stimmig` – Die fertigen Gärten vollenden

1. **Licht am Weg am Abend** in allen acht Stilen (sieben haben keins; deine Anleitung in `v25-stimmig.md`): warm, wenig, dort, wo man geht und sitzt; Grundlage `vs-licht` bzw. die vorhandenen Wegeleuchten, eine Art je Stil.
2. **„Selbstversorger“:** Der Baum hängt so tief über dem Weg, dass er zu Fuß die Sicht nimmt.
3. **Blaue Planen, Kanister, Baustellenkram von heute** haben in einem fertigen Garten nichts verloren; „Wie heute“ bringt sie zurück.
4. **Kartenbilder:** 16.297 von 16.384 kB belegt. Bilder von Karten, die `menue` aus dem Regal nimmt, können weg; dafür echte Fotos für „Kinoabend“ und „Spielplatz am Bach“. Familienkarten bekommen das schönste ihrer Bilder.
5. Danach einmal durch alle zehn Gärten und acht Stile bei Tag und am Abend: Was ist doppelt, zu viel, im Weg? Weniger ist mehr.

## `blick` – Aus der Nähe

1. **Blüten geplanter Sträucher und Rosen** wirken aus 1 m wie Papiersterne (`gplan/gp_bluete_form.js`): gewölbte Blätter, Mitte, Verlauf, drei bis vier Formen je Art, nicht alle gleich gerichtet; Dreiecke im Rahmen.
2. Dunkle Linie an den Bachstufen. Große Wiesen im Schnee grau statt weiß mit Halmen.
3. **Kein Herstellername** auf dem Typenschild des Trommelschleifers (`garden/workshop.js`), in `werk/werk.js`, `strategie/st_data.js`; einmal über alle 3D-Beschriftungen gehen (`grep` nach Marken).
4. Dann der Blick des Fotografen über die Bilder von V25b (Lauf 51299038482 und deine eigenen): die fünf Stellen, an denen man noch „Computer“ denkt, vom Gartentor bis zum Bach – beheben, was in Reichweite ist.

## `haerte` – Alles bleibt heil

1. **„Gute Aufstellung“ und sofort „Rückgängig“** → derselbe Plan wie vorher. „Gruppe fehlt: Kissen und Betten“. Das Kräuterbeet lässt sich ernten. Große Wiesen wachsen in „Jahre“ mit.
2. 28fd0529 (Aufbau am Baumhaus zeigt die Pflanzen) wieder hinein, diesmal mit dem Fehler behoben, wegen dessen 2162c9d7 es herausnahm.
3. **Über sechzig ältere Gartentests** starten ohne `bauphase=0`, also nicht im Garten von heute: umstellen, an einer Stelle (gemeinsamer Start in `viz3/test/lib*.py`), Erwartungen nachziehen. Tests, die dasselbe prüfen, zusammenlegen; veraltete löschen.
4. **Schutz für die Aufräumer:** ein Test, der alte Entwürfe (V21–V25, `entwuerfe_alt.json`) lädt, jedes Ding einmal anfasst, „Ausführung“ tauscht, zurücknimmt, speichert, neu lädt – vor und nach `menue`s Umbau gleich.
5. Sobald `zusammen` den Sammelstand hat (14:10): der Zufallslauf über V26, jede Meldung in der Konsole ist ein Fund.

## `zusammen` – Mischen und prüfen

Ordner `/home/claude/natur/v26`. Zeilen „FERTIG für V26“ sammeln (13:50, 14:10, 14:30), in der Reihenfolge `menue` → `praxis` → `stimmig` → `fluss` → `blick` → `haerte` mischen, Nahtstellen selbst lösen. Nach dem ersten Mischen gleich ein Lauf mit wenigen Themen, nach dem
letzten der große (alle Themen der Beteiligten, dazu `natur_*`, `v25_*`, `vs_*`, `garten_*`, die Fenster-, Start- und Bildmessung; `schub.sh` lässt `feat/natur-v26` bis 60 Themen). Bilder ansehen, bevor du „grün“ sagst. `docs/features/natur-v26.md`: was zusammengelegt wurde
(alt → neu), wo man es jetzt findet, was offen bleibt.
