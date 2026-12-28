# Den Boden formen (`viz3/src/grund/formen/`)

Ebene Fläche, Terrasse im Hang, Mulde und Hügel sind Dinge eines Entwurfs wie ein Beet. Sie ändern den Boden selbst, alles darauf geht mit.

## Aufbau

- `formen_rein.js` (node): `FORMENREIN.aus(dinge, (x, y) => Höhe)` → `{ hoehe, werke, bilanz(i), mauern(i) }`; `flicken()` schneidet das gezeichnete Netz auf und legt ein feineres ein.
  `platz(ding, fuss, hoehe)` schlägt eine ebene Fläche unter ein Ding vor, `folge(dinge)` zieht sie mit, wenn das Ding verschoben wird (`o.fuer`).
- `formen_typen.js` (node): die Einträge im Katalog, `ERDE.miss()` schreibt m³, Tiefen und Mauern als `o.erd` in das Ding. Daraus folgen Liste, Kosten und Mauern.
- `formen_mauer.js` (node): Trockenmauer, Winkelsteine, Gabionen, Palisaden. `formen_linien.js` (node): Höhenlinien, Schnitt, Hinweise. `formen_bild.js` (node): Zeichnungen auf den Karten.
- `formen_boden.js` (`FORMEN`): ersetzt `GELAENDE.hoehe`, ist die oberste Quelle für `KERN.ground` und `KERN.terrain`, meldet `boden:geformt`.
- `formen_mit.js`: Bäume, Sträucher, Hecken, Zäune, Mauern, Pflanzen und Stöße gehen mit. `formen_plan.js` (`FORMENPLAN`): Plan und Eigenschaften.
- Eingehängt nur über `viz3/planer/naht_formen.py`.

## Aufruf

```js
{ typ: 'boden-eben', x, y, az, o: { f, h: 0, stufe: 'aus' | 'oben' | 'unten', rand: 'boeschung' | 'mauer-unten' | 'mauer-oben' | 'mauer',
  mauer: 'trocken' | 'beton' | 'gabionen' | 'palisaden', belag: 'gras' | 'platten' | 'kies' | 'splitt' | 'holz', boesch: 'steil' | 'mittel' | 'flach' } }
{ typ: 'boden-mulde', x, y, az, o: { f, h: 0.3, sohle: 'eben' | 'weich' } }      // h ist die Tiefe
```

Bei `az: 0` zeigt die eigene x-Achse nach Norden, `az: 90` liegt wie gezeichnet.

## Quellen

- Wurzelbereich (Krone plus 1,5 m, nichts abgraben, nichts aufschütten): [Merkblatt Baumschutz auf Baustellen, Bremen 2025](https://umwelt.bremen.de/sixcms/media.php/13/SUKW_Merkblatt%2BBaumschutz%2Bauf%2BBaustellen_16-12-2025.pdf)
- Graben neben Gebäuden: [BG BAU, Baustein C 467 (DIN 4123)](https://www.bgbau.de/fileadmin/Medien-Objekte/Medien/Bausteine/c_467/c_467.pdf). Der Hinweis kommt ab 30 cm Tiefe näher als 2 m, das ist vorsichtig gewählt.
- Geländer über 1 m: [Musterbauordnung § 38](https://bauministerkonferenz.de/Dokumente/42323530.pdf). Genehmigung für Mauer und Aufschüttung: `grund/klima/recht.js`, je Bundesland.
- Starkregen: [Deutscher Wetterdienst](https://www.dwd.de/DE/service/lexikon/begriffe/S/Starkregen.html), Unwetterwarnung über 25 l/m² in einer Stunde. Gerechnet wird mit 30 l/m², alles vom Dach in die Mulde.
- Preise geschätzt: Füllboden 18 €/m³ geliefert ([Meister-Job](https://meister-job.de/was-kosten-mutterboden-liefern/): ab 6 € plus 80 bis 116 € Anfahrt), Abfuhr 40 €/m³
  ([Hausjournal](https://www.hausjournal.net/erdaushub-entsorgen-kosten): 15 bis 50 € mit dem Lkw, kleine Mengen im Container ab 58 €). Boden wird beim Lösen ein Viertel mehr (`LOCKER`). Beide Preise stehen seit 28.12.2026 im Programm selbst (`gb_liste.js`), nicht mehr in der Naht.

## Fallen

- Unter Häusern bleibt der Boden, wie er ist: `FORMEN.haeuser()` gibt ihre Umrisse, wo sie gerade stehen.
- Die Mauer steht 3 cm außerhalb der Stufe (`SAUM`). Unter 6 cm (`SPUR`) steht keine, dort schließt der Boden die Stufe selbst (`LEISTE`).
- Wer eine Bodenhöhe einmal ausrechnet und behält, liegt nach dem Formen daneben. Neues hört auf `boden:geformt` (`formen_mit.js`) oder fragt `FORMEN.nr`. Die Prüfung `regal` findet es: Sie setzt jedes Ding einmal vor und einmal nach dem Formen und vergleicht.
- Gepflasterte Flächen liegen genau waagerecht, das nötige Gefälle von rund 2 % ist nicht gezeichnet.
- Die alte `hangterrasse` und die gerade `trockenmauer` rechnen mit einem gedachten Hang und zeigen am echten Gelände ihr Fundament. Im Regal stehen sie nicht mehr, alte Pläne behalten sie.
- Der Schnitt läuft durch die Mitte bergab. Die höchste Stelle einer Mauer liegt oft an einer Ecke, darum ist die Zahl in der Liste größer als die im Schnitt.

## Prüfen

`node --test viz3/test/unit/planer_formen*.test.mjs` und `planer_formen.py` (`hang` 2 Minuten, `plan` 1 Minute, `l-form` und `regal` je 45 Sekunden).

Auf GitHub läuft ein neuerer Chrome (161) ohne Grafikkarte. Die Vögel lassen jedes Einzelbild neu zeichnen, dort staut sich das: Seitenbild, Neuladen und jede Abfrage warten bis zu einer Minute. Darum hier: Adresse mit `&novoegel`, Bilder nur über `lib.page_shot` (bricht nie ab; `viz3/test/planer_bild.py` wählt für alle Tests des Planers das Richtige), warten auf das, was erscheinen soll (`da`), und Zeiten in der Seite selbst messen (`performance.now()`).
Nachstellen: `https://storage.googleapis.com/chrome-for-testing-public/161.0.8219.4/linux64/chrome-headless-shell-linux64.zip` in einen eigenen Ordner laden und `BrowserType.launch` für den einen Lauf `executable_path` mitgeben. Der eingebaute Chrome zeigt den Stau nicht.
