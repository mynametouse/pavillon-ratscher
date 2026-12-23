# Verweilen: Zeit im Garten verbringen (natur-verweilen)

> Seit V26 unter „Werkzeuge“: **Genießen: Hinsetzen** und **Musik** ([v26-praxis.md](v26-praxis.md)).

Falko, 23.12.2026: „… auch tagsüber in der Hängematte liegen, die Seele baumeln lassen, vielleicht im Buch blättern, um einfach mal ein Gefühl dafür
zu bekommen, wie es ist, … Zeit in dem Garten zu verbringen … ob jetzt bei Tag oder Nacht“, „vielleicht sogar Musik, die man ein- und ausschalten kann“.

## Was neu ist
- **Ein Klick „Verweilen“** (Knopfreihe unten in „Garten gestalten“, in jeder Ansicht): Der Blick fliegt hinunter zum schönsten Platz und man sitzt oder liegt dort – zuerst die geplante
  Hängematte, dann geplante Bänke und Stühle draußen (abends die am Feuer), sonst die Bank am Bach oder die weiße Bank von heute.
- **Szene „Feierabend im Garten“** (Menü, Szenen; Link `?szenario=feierabend`): Die Sonne steht tief, man sitzt auf der Bank am Bach oder am schönsten geplanten Platz, eine Gitarre spielt.
- **Zur Ruhe kommen:** Wer sich irgendwo im Garten hinsetzt oder hinlegt (geplante Dinge, eingerichtete Häuser, die Sitzplätze von heute), schaut durch
  die eigenen Augen; nach drei Sekunden sind alle Bedienteile weg bis auf eine kleine Leiste. Der Blick atmet, Ziehen oder Pfeiltasten schauen sich um, das
  Mausrad geht sanft näher, „Augen zu“ (C) lässt nur die Geräusche übrig – am Tag schimmert die Sonne rot durch die Lider. Die Uhr läuft dabei
  langsamer: eine Viertelstunde je Minute. Q oder Esc: aufstehen, alles ist wieder wie vorher.
- **Hängematte:** Man steigt über den Rand hinein, das Tuch senkt sich und wölbt sich neben einem hoch, man sieht das eigene Hemd, beide
  Hände, die auf dem Bauch ruhen, Leinenhose und bloße Füße. Sie schwingt mit der Zeit, die ein Körper unter den beiden Haken wirklich hat (1,25 s), und kommt nach gut einer Minute zur Ruhe; Leertaste
  oder „Anstupsen“ bringt sie wieder in Gang, bei weitem Schwung knarzen die Seile. Steht ein Baum darüber, geht der Blick in die Krone.
- **Zwischen zwei Bäumen:** Wer die Hängematte so hinstellt, dass an beiden Enden ein Baum von heute steht (bis drei Meter hinter dem Haken, etwa in ihrer
  Richtung), bekommt sie ohne Gestell: Seile laufen weiter bis an die Stämme, um jeden liegt ein Gurt. Sie hängt dann höher und schwingt langsamer.
  Rückt man sie weg, steht sie wieder in ihrem Bogen.
- **Bis zum Abend (T):** Der Tag läuft in 30–60 Sekunden bis zur Dämmerung, am langsamsten, wenn das Licht am schönsten ist. Wenn die Sonne die Hügel
  berührt, geht das Feuer in der Nähe an, dann Kerzen und Laternen von nah nach fern, zuletzt die Lampen; die ersten Sterne stehen am Himmel. In
  der Nacht führt derselbe Knopf zum Morgen.
- **Gartenbuch (B):** Zwei Hände halten ein aufgeschlagenes Buch. Zuerst der Monat: was hier gerade blüht und reif ist. Für alles, was im Plan steht oder heute schon da ist, hat es eine Seite mit Zeichnung,
  ein paar Sätzen, Blüte- und Erntezeit; dazwischen stehen Gedichte, die zur Jahreszeit passende zuerst. Blättern: Klick auf die rechte oder linke
  Seite, Seite mit der Maus ziehen, Pfeiltasten, ‹ ›. Das Blatt biegt sich, seine Länge bleibt, es wirft einen weichen Schatten, der Daumen lässt los.
  Wer hochschaut, sieht über das Buch hinweg in den Garten. Neben dem Leser steht vom späten
  Nachmittag an eine Laterne am Haken im Gras; ab der Dämmerung brennt sie, ihr Schein liegt auf den Seiten. Sie bleibt, bis man aufsteht.
- **Musik (M, N):** Drei Stimmungen – „Gitarre im Garten“, „Leises Klavier“, „Abendruhe“. Jedes Stück wird neu komponiert (eigene Tonfolgen, rund
  zwei bis drei Minuten, dazwischen eine Pause), Ton für Ton errechnet: gezupfte Saiten mit Korpus und Raum, Klavier, Glas, leise Fläche. Steht ein
  Radio oder eine Ukulele in der Nähe, kommt sie von dort. Auch als Knopf „Musik“ oben in der Leiste von „Garten gestalten“.
- **Radio:** neues Ding (Ausstattung, Deko): kleines Eichengehäuse mit Skala, Stoffbespannung und Ledergriff, für Tisch, Bank oder Wiese. Davor stehen und E: an, aus. Seit V26 kommt dieselbe Musik auch
  vom Plattenspieler im Zimmer und vom Tisch der Gäste; während Kapelle, Lied oder Film wartet sie (`GGMUSIK.still`).

## Technik
- „Verweilen“: `GGVERWEILEN.hin()` nimmt die vorhandenen Sitz-Handlungen (`KERN.acts()`), ordnet sie (`platz()`), landet mit `GGANSICHT.hier` davor und führt sie aus.
- `gg/gg_verweilen.js` (GGVERWEILEN) schaut je Bild nach `PLAY.seat`; jeder Sitz (`kind` „sit“/„lie“) im Garten kommt zur Ruhe, außer Einsätze,
  Zombie-Nacht, Gespräche, Fahrten. Kamera über `CAMSET.fn`, Leiste über `HUD.fenster` (Maus frei, Esc schließt). Bedienteile weg: `body[data-ruhe]`,
  Regel in `gg_verweilen.css` für alles in `#p-3d` außer `.vw-bleibt`.
- Das Atmen verschiebt das fertige Bild (CSS am Canvas) statt der Kamera: das Standbild bleibt so scharf wie gerechnet und kostet kein neues Bild.
- `gg/gg_verweilen_matte.js` (GGMATTE): solange man liegt, sind Tuch, Stangen und Seile des Dings ausgeblendet und stehen als eine Gruppe, die um die Haken
  schwingt. Rechnung in `gg/gg_verweilen_rein.js` (Pendel, Tuch, Weg zum Abend), der Körper in `gg/gg_verweilen_koerper.js` (Netze aus gerundeten
  Knochen; das Hemd ist ein Tuch über Brust und Bauch, sein Saum liegt überall außen über der Hose – der Unit-Test misst es), Töne in
  `gg/gg_verweilen_ton.js` – alles ohne Aufnahmen und ohne Modelle.
- Rauch und Dampf (`gg/gg_feuer_rauch.js`, gezeichnet in `gg/gg_feuer.js`): eine Fahne aus rund 70 kleinen, sehr blassen Wölkchen je Feuer, rötlich nur dicht über der
  Flamme, darüber grau; zwei Felder mit höchstens je 224 Wölkchen, je ein Zeichenaufruf, nur solange etwas in der Luft ist.
- `gg/gg_verweilen_baum.js` (GGVBAUM): sieht zweimal je Sekunde nach, ob eine Hängematte zwischen zwei Bäumen steht (`GGVREIN.zwischen`), rechnet nur, wenn sich etwas geändert
  hat; Gestell aus, zwei Netze (Seile, Gurte) mit vorhandenem Material. Pflanzen aus dem Plan zählen nicht, nur die Bäume von heute.
- `gg/gg_dinge_musik.js`: das Radio, eingereiht in `gg_dinge_daten.js` (`MEHR`).
- Weitere Teile hängen sich an: `GGVERWEILEN.teil({ id, order, knopf(k), klick(id), taste(k), takt(dt), ende(), esc(), offen(), rad(d) })`.
- Gartenbuch: `gg/gg_buch.js` (GGBUCH) zeichnet es als etwas Gehaltenes (`HELD`), aber fest vor dem Leser statt vor der Kamera. Inhalt, Satz und Biegung in
  `gg/gg_buch_rein.js`, Zeichnungen in `gg/gg_buch_bilder.js`, Texte in `gg/gg_buch_texte.js`, Netze (Deckel, Blatt, Hände) in `gg/gg_buch_form.js`. Höchstens
  acht Seitenbilder (744 × 1056) gleichzeitig, beim Weglegen alle frei. Die Laterne ist das Gartending
  `laterne-haken`, links vom Buch (rechts, wenn dort etwas steht; keine im Haus und auf Holzböden); auf die Seiten fällt ihr Schein über `GGABEND` (`vw:buchkerze`), kein neues Licht.
- Musik: `gg/gg_musik_rein.js` (Noten, Instrumente, Raum als reine Rechnung), `gg/gg_musik.js` (GGMUSIK) gibt sie an die Spiel-Tontechnik, ein Ton je Bild,
  Sekunden bevor man ihn hört, lange Töne in Scheiben von höchstens 3,5 ms je Bild. Tonfolgen, die wie ein bekanntes Lied anfangen (Liste `BEKANNT`), werden neu gewürfelt.
- Haken: zwei Zeilen in `gg/gg_nutzen.js` (`GGVERWEILEN.vor` vor `PLAY.sit`, `GGVBAUM.wort` im Namen).

## Kosten
- Keine neuen Lichter, keine neuen Shader-Programme (Leinen der Seite getönt, einfache Materialien mit gemaltem Bild). In der Hängematte acht statt vier
  Zeichenaufrufe, rund 58 000 Dreiecke für den eigenen Körper; einmal gebaut (im Leerlauf, sobald man näher als 9 m kommt).
- Buch: sieben Zeichenaufrufe, neun während ein Blatt wendet, rund 38 000 Dreiecke, ein Shader-Programm; Hände und Programm entstehen im Leerlauf, sobald man
  ruht. Ein wendendes Blatt kostet gut 1 ms je Bild.
- Musik, gemessen als WAV (75 s je Stimmung): −25,0 / −25,4 / −25,0 LUFS, Spitze −8,6 / −8,8 / −5,9 dBTP, Schwerpunkt des Klangs 341 / 432 / 285 Hz, kein Knacken außerhalb der
  Anschläge, Stimmung auf 1 Cent. Rechenzeit je Ton: Saite 1–2 ms, Klavier 11–17 ms, Fläche 18 ms.

## Tests
- `viz3/test/unit/natur_verweilen.test.mjs`, `natur_buch.test.mjs`, `natur_musik.test.mjs`; `viz3/test/natur_verweilen.py` (Bilder in `out/natur_verweilen/`; Teile `matte`,
  `buch`, `musik`, `krone`, `abend`, `heute` einzeln wählbar), im Garten von heute (`?bauphase=0`).

## Für den Lead
- Speicherplatz `pav-ggmusik-v1` (gewählte Stimmung) steht in `core/save.js`.
- Zu Fuß färbt der Platz-Finder den Boden nicht mehr für das ausgewählte Ding ein, nur beim Setzen und Ziehen (`wunsch()` in `gg/gg_zonen.js`).
- `moebel-radio.jpg` ist ein vorläufiges Kartenbild; das richtige entsteht im nächsten Lauf von `natur_aussen_bilder` (steht jetzt in `viz3/extra/natur-aussen/bilder_neu.txt`).
- Der Browser-Test zählt Shader-Programme nach den Dingen, die damit gezeichnet werden: höchstens drei eigene (Tuch, Buch, Rauch); was andere im selben Zeitraum
  zum ersten Mal zeigen, steht als Zeile `NEW PROGRAMS` im Protokoll.
- Neue Fensternamen: GGVBAUM, GGVERWEILEN, GGMATTE, GGVREIN, GGKOERPER, GGVTON, GGBUCH, GGMUSIK, GGMUSIKREIN.
