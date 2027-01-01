# Den Boden formen (`viz3/src/grund/formen/`)

Ebene Fläche, Terrasse im Hang, Mulde, Hügel und die Stufen eines Weges sind Dinge eines Entwurfs wie ein Beet. Sie ändern den Boden selbst, alles darauf geht mit.

## Aufbau

- `formen_rein.js` (node): `FORMENREIN.aus(dinge, (x, y) => Höhe)` → `{ hoehe, werke, bilanz(i), mauern(i) }`; `flicken()` schneidet das gezeichnete Netz auf und legt ein feineres ein.
  `platz(ding, fuss, hoehe)` schlägt eine ebene Fläche unter ein Ding vor, `folge(dinge)` zieht sie mit, wenn das Ding verschoben wird (`o.fuer`).
- `formen_typen.js` (node): die Einträge im Katalog, `ERDE.miss()` schreibt m³, Tiefen und Mauern als `o.erd` in das Ding. Daraus folgen Liste, Kosten und Mauern.
- `formen_mauer.js` (node): Trockenmauer, Winkelsteine, Gabionen, Palisaden. `formen_linien.js` (node): Höhenlinien, Schnitt, Hinweise. `formen_bild.js` (node): Zeichnungen auf den Karten.
- `formen_boden.js` (`FORMEN`): ersetzt `GELAENDE.hoehe`, ist die oberste Quelle für `KERN.ground` und `KERN.terrain`, meldet `boden:geformt`.
- `formen_mit.js`: Bäume, Sträucher, Hecken, Zäune, Mauern, Pflanzen und Stöße gehen mit. `formen_plan.js` (`FORMENPLAN`): Plan und Eigenschaften.
- Stufen: `formen_weg.js` rechnet, wo ein Weg wie viele braucht, `formen_stufen.js` baut sie, `formen_gelaender.js` Geländer und Handlauf, `formen_belag.js` schneidet Kies, Platten und Holz an den Kanten auf (alle node, nur `lege` braucht die Seite).
  `../entwuerfe/entw_stufen.js` legt sie in die Wege eines Gartens; der Knopf „Stufen in den Weg“ (`FORMENPLAN.stufen`) nimmt dieselbe Rechnung für einen einzelnen Weg.
- Eingehängt nur über `viz3/planer/naht_formen.py`.

## Aufruf

```js
{ typ: 'boden-eben', x, y, az, o: { f, h: 0, stufe: 'aus' | 'oben' | 'unten', rand: 'boeschung' | 'mauer-unten' | 'mauer-oben' | 'mauer',
  mauer: 'trocken' | 'beton' | 'gabionen' | 'palisaden', belag: 'gras' | 'platten' | 'kies' | 'splitt' | 'holz', boesch: 'steil' | 'mittel' | 'flach' } }
{ typ: 'boden-mulde', x, y, az, o: { f, h: 0.3, sohle: 'eben' | 'weich' } }      // h ist die Tiefe
{ typ: 'boden-stufen', x, y, az, o: { f, art: 'stein' | 'beton' | 'holz', rand: 'boeschung' | 'mauer', mauer, gel: 'stahl' | 'holz' | 'aus',
  seite: 'links' | 'rechts' | 'beide', fuer: { id, typ, x, y, az, b, d } } }   // f ist die Linie des Weges, fuer der Weg: b seine Breite, d so dick liegt sein Belag
```

Bei `az: 0` zeigt die eigene x-Achse nach Norden, `az: 90` liegt wie gezeichnet.

## Stufen in einem Weg

- **Maß:** zweimal Steigung plus Auftritt ist 64 cm, die Schrittlänge. Lange Auftritte haben einen Schritt mehr (127 cm). Unter 12 % Gefälle braucht ein Weg keine Stufen. Zwei Kanten liegen nie näher als 25 cm.
- **Läufe:** In einem Lauf ist jede Stufe wie die andere. Ein neuer beginnt, wo das Gelände mehr als 8 cm von der Geraden abweicht. Ecken und Abzweige sind ebene Podeste.
- **Ebene Plätze:** Führt der Weg von einem hinunter, wird die Treppe in ihn eingeschnitten (`laeufe`) oder steht frei vor seiner Mauer (`frei`). Eingeschnitten hat sie Wangenmauern und senkrechte Seiten.
- **Art:** Stufen und Wangen nehmen den Stoff der Mauer, durch die der Weg geht (Beton zu Beton, Palisaden zu Holz, sonst Naturstein; zu Rindenmulch und Bohlen immer Holz). Ohne Mauer entscheidet der Belag.
- **Belag:** Der Weg liegt über dem Boden (Kies 3,6 cm, Bohlen 11,5 cm). Die Stufen schließen oben mit ihm ab (`fuer.d`), stehen aber im Boden.
- **Boden daneben:** `boden(s)` springt unter jedem Stein. Neben den Steinen gilt `hang(s)`, eine Schräge ohne Sprung, sonst ragen grüne Leisten heraus. Das Netz wird dafür auf ganzer Länge an beiden Seiten aufgeschnitten, diese Linie kommt zuerst.
- **Geländer** ab 1 m Absturz (Bayern 0,5 m), 95 cm hoch, höchstens 10,8 cm zwischen den Stäben. Keins steht, wo eine Hecke, ein Zaun oder eine Mauer die Kante sichert (`wehren`), und keins über einer Mauer, an deren Kante niemand geht, sitzt oder spielt (`gehbar`; § 38 meint nur „Flächen, die im Allgemeinen zum Begehen bestimmt sind“). Wo eins steht, läuft es an der Kante weiter, bis es keine 70 cm mehr hinuntergeht (`AUS`); unter 80 cm Länge wird keins gebaut (`KURZ`). Handlauf 88 cm über den Vorderkanten.

## Quellen

- Stufen: [Godelmann](https://www.godelmann.de/en/content/download/7360/file/Technische-Informationen-Stufen.pdf) (Schrittmaß 63 bis 65 cm), [Treppenbau, grüne Berufe Hessen](https://djaco.bildung.hessen.de/materialien/beruf/grune-berufe/fachstufe/treppenbau/treppenbau-losungen.pdf), [sanier.de](https://www.sanier.de/garten/gartenwege/treppen-und-stufen-am-gartenweg).
  Geländer: Musterbauordnung § 38 (unten), [Berlin § 38](https://gesetze.co/BE/BauO_Bln/38), [Bayern Art. 36](https://gesetze.legal/bayern/baybo/36) (0,5 m), Handlauf [Baunetz Wissen](https://www.baunetzwissen.de/treppen/fachwissen/treppenelemente/handlauf-167534) (DIN 18040).
  Preise geschätzt nach [Hausjournal](https://www.hausjournal.net/natursteintreppen-preise), [Hornbach](https://www.hornbach.at/p/flairstone-blockstufe-aus-deutschem-jura-kalkstein-beige-100-cm-x-37-cm-x-15-cm/10684496/), [Bauhaus](https://www.bauhaus.info/blockstufen/ehl-blockstufe/p/33227072), [Hornbach, Eichenbalken](https://www.hornbach.ch/de/p/eichenbalken-130x220x2500-mm/10593884/), Geländer [Wohnglück](https://wohnglueck.de/artikel/treppengelaender-alles-ueber-vorschriften-arten-und-kosten-61300).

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
- **Trittflächen:** `gbau/gb_weg3d.js` hebt die Trittflächen jedes gezeichneten Dings auf den Boden an ihrer Stelle. Wer sie schon in der richtigen Höhe baut (Stufen, Mauerkronen), sagt `B.info.eigenhoch: true`. Sonst liegen sie doppelt so hoch und man bleibt auf halber Treppe hängen.
- **Mauern haben eine Rückseite,** sobald man danebensteht: Neben Stufen sieht man Köpfe, Enden und Rücken. `baue(…, steg)` schließt sie, `planer_formen_stufen.test.mjs` prüft es mit Strahlen von innen.
- `FORMENREIN.folge` zieht Stufen mit ihrem Weg mit und schreibt `fuer.d` neu, wenn er einen anderen Belag bekommt. Wer einen Weg ohne `folge` ändert, lässt seine Stufen am alten Platz.
- Gepflasterte Flächen liegen genau waagerecht, das nötige Gefälle von rund 2 % ist nicht gezeichnet.
- Die alte `hangterrasse` und die gerade `trockenmauer` rechnen mit einem gedachten Hang und zeigen am echten Gelände ihr Fundament. Im Regal stehen sie nicht mehr, alte Pläne behalten sie.
- Der Schnitt läuft durch die Mitte bergab. Die höchste Stelle einer Mauer liegt oft an einer Ecke, darum ist die Zahl in der Liste größer als die im Schnitt.

## Prüfen

`node --test viz3/test/unit/planer_formen*.test.mjs` und `planer_formen.py` (`hang` 2 Minuten, `plan` und `stufen` 1 Minute, `l-form` und `regal` je 45 Sekunden; `stufen` geht eine Treppe hinauf und misst Geländer und Mauerkrone).

Auf GitHub läuft ein neuerer Chrome (161) ohne Grafikkarte. Die Vögel lassen jedes Einzelbild neu zeichnen, dort staut sich das: Seitenbild, Neuladen und jede Abfrage warten bis zu einer Minute. Darum hier: Adresse mit `&novoegel`, Bilder nur über `lib.page_shot` (bricht nie ab; `viz3/test/planer_bild.py` wählt für alle Tests des Planers das Richtige), warten auf das, was erscheinen soll (`da`), und Zeiten in der Seite selbst messen (`performance.now()`).
Nachstellen: `https://storage.googleapis.com/chrome-for-testing-public/161.0.8219.4/linux64/chrome-headless-shell-linux64.zip` in einen eigenen Ordner laden und `BrowserType.launch` für den einen Lauf `executable_path` mitgeben. Der eingebaute Chrome zeigt den Stau nicht.
