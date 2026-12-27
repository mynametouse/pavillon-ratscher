# Eigene Fotos neben dem Plan (Paket J, `src/grund/fotos/`)

Foto auf den Garten ziehen oder unter „Werkzeuge › Vergleichen › Foto“ wählen. Weiß das Foto, wo es gemacht wurde, steht die 3D-Kamera schon dort; drei Ringe (Dachspitze, Dachecke, Fuß des Baums …) ins Foto ziehen, dann liegen Foto und Garten aufeinander. Danach Schieber, Überblenden, Zeitraffer und „Als Bild speichern“.

**Nichts doppelt:** Speicher, Bühne, Kamera-Rechnung, Schieber, Zeitraffer und Licht sind die des Tagebuchs (`gg/gg_tagebuch*.js`). Hier steht nur, was dazukommt:

| Datei | was sie tut |
|---|---|
| `foto_exif.js` | Ort, Genauigkeit, Kompass aus JPEG, HEIC, PNG, WebP (rein) |
| `foto_lage.js` | daraus die Kamera im Garten; löst die Ringe auch am Hang (rein) |
| `foto_griffe.js` | welche Stellen man gut wiederfindet, was Haus, Mauer oder Baum verdeckt (rein) |
| `foto_buehne.js` | legt die Ringe auf die Bühne; ein gezogener Ring ist ein Punktpaar des Tagebuchs |
| `fotos.js` | Hineinziehen, Ablauf, Fenster „Vergleichen: Foto“ |
| `foto_blatt.js`, `foto_bild.js` | „vorher und nachher“: Aufteilung (rein) und Zeichnen, das Modell in Fotogröße |
| `planer/naht_fotos.py` | Naht: zwei Module dazu, ein Satz im Tagebuch |

**Entscheidungen**
- Fotos liegen im Tagebuch des Gartens (`gp-<id>-tagebuch`), nicht in einer eigenen Datenbank `gp-fotos`: Das Tagebuch hebt sie schon verkleinert und ohne Notizen auf. Wer einen Garten löscht oder kopiert, muss an diese Datenbank denken.
- Die Koordinaten des Handys werden einmal gelesen und nicht gespeichert; gespeichert wird die Kamera im Garten. Exportierte Bilder tragen keinen Ort, aber die Namen der Datenquellen.
- Die Bühne wird zur Laufzeit ergänzt (`GGTBBLICK.finden`, `vergleich`, `GGTBKAM.loese`), nicht im Text geändert. Ändert sich dort etwas, merkt es `test/planer_fotos.py`.
- Fotos, die mehr als 150 m entfernt gemacht wurden, werden nicht vorbelegt.

**Noch offen:** Fotos in der `.garten.json` (nur auf Wunsch, klein); das Teilen-Fenster gehört Paket teilen.

**Tests:** `node --test test/unit/planer_fotos*.test.mjs`; im Browser `planer_fotos` (`extra/planer-fotos/tests.txt`). Alle Bilder darin zeichnet das Programm selbst, die Handy-Notizen schreibt `planer/probe/fotos_notizen.js`.
