# Verweilen: Zeit im Garten verbringen (natur-verweilen)

Falko, 23.12.2026: „… auch tagsüber in der Hängematte liegen, die Seele baumeln lassen, vielleicht im Buch blättern, um einfach mal ein Gefühl dafür
zu bekommen, wie es ist, … Zeit in dem Garten zu verbringen … ob jetzt bei Tag oder Nacht“, „vielleicht sogar Musik, die man ein- und ausschalten kann“.

## Was neu ist
- **Zur Ruhe kommen:** Wer sich irgendwo im Garten hinsetzt oder hinlegt (geplante Dinge, eingerichtete Häuser, die Sitzplätze von heute), schaut durch
  die eigenen Augen; nach drei Sekunden sind alle Bedienteile weg bis auf eine kleine Leiste. Der Blick atmet, Ziehen oder Pfeiltasten schauen sich um, das
  Mausrad geht sanft näher, „Augen zu“ (C) lässt nur die Geräusche übrig – am Tag schimmert die Sonne rot durch die Lider. Die Uhr läuft dabei
  langsamer: eine Viertelstunde je Minute. Q oder Esc: aufstehen, alles ist wieder wie vorher.
- **Hängematte:** Man steigt über den Rand hinein, das Tuch senkt sich und wölbt sich neben einem hoch, man sieht Hemd, Hände, Leinenhose und die eigenen
  Füße. Sie schwingt mit der Zeit, die ein Körper unter den beiden Haken wirklich hat (1,25 s), und kommt nach gut einer Minute zur Ruhe; Leertaste
  oder „Anstupsen“ bringt sie wieder in Gang, bei weitem Schwung knarzen die Seile. Steht ein Baum darüber, geht der Blick in die Krone.
- **Bis zum Abend (T):** Der Tag läuft in 30–60 Sekunden bis zur Dämmerung, am langsamsten, wenn das Licht am schönsten ist. Wenn die Sonne die Hügel
  berührt, geht das Feuer in der Nähe an, dann Kerzen und Laternen von nah nach fern, zuletzt die Lampen; die ersten Sterne stehen am Himmel. In
  der Nacht führt derselbe Knopf zum Morgen.

## Technik
- `gg/gg_verweilen.js` (GGVERWEILEN) schaut je Bild nach `PLAY.seat`; jeder Sitz (`kind` „sit“/„lie“) im Garten kommt zur Ruhe, außer Einsätze,
  Zombie-Nacht, Gespräche, Fahrten. Kamera über `CAMSET.fn`, Leiste über `HUD.fenster` (Maus frei, Esc schließt). Bedienteile weg: `body[data-ruhe]`,
  Regel in `gg_verweilen.css` für alles in `#p-3d` außer `.vw-bleibt`.
- Das Atmen verschiebt das fertige Bild (CSS am Canvas) statt der Kamera: das Standbild bleibt so scharf wie gerechnet und kostet kein neues Bild.
- `gg/gg_verweilen_matte.js` (GGMATTE): solange man liegt, sind Tuch, Stangen und Seile des Dings ausgeblendet und stehen als eine Gruppe, die um die Haken
  schwingt. Rechnung in `gg/gg_verweilen_rein.js` (Pendel, Tuch, Weg zum Abend), der Körper in `gg/gg_verweilen_koerper.js` (Netze aus gerundeten
  Knochen), Töne in `gg/gg_verweilen_ton.js` – alles ohne Aufnahmen und ohne Modelle.
- Weitere Teile hängen sich an: `GGVERWEILEN.teil({ id, order, knopf(k), klick(id), taste(k), takt(dt), ende(), esc(), offen(), rad(d) })`.
- Haken: eine Zeile in `gg/gg_nutzen.js` (`GGVERWEILEN.vor` vor `PLAY.sit`).

## Kosten
- Keine neuen Lichter, keine neuen Shader-Programme (Leinen der Seite getönt, einfache Materialien mit gemaltem Bild). In der Hängematte acht statt vier
  Zeichenaufrufe, rund 50 000 Dreiecke für den eigenen Körper; einmal gebaut (im Leerlauf, sobald man näher als 9 m kommt).

## Tests
- `viz3/test/unit/natur_verweilen.test.mjs`, `viz3/test/natur_verweilen.py` (Bilder in `out/natur_verweilen/`).
