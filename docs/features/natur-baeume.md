# Natürlich gestalten – die Bäume und Sträucher des Gartens (Zweig `feat/natur-baeume`)

Falko, 22.12.2026: „die Bäume sollen auch schön aussehen. Jetzt sehen alle etwas trist und langweilig aus.“

**Warum sie trist waren** (gemessen und nachgesehen, nicht vermutet): Jede Blattkarte einer Krone trug dasselbe Grün, beleuchtet wie eine glatte Kugel –
und bei jeder Karte, die man von hinten sieht, stand das Licht auf dem Kopf (dunkle Blätter auf der Sonnenseite, helle im Schatten). Kein Licht kam
durch die Blätter. Aus der Ferne wurde das Laub halb so hell, weil der leere Hintergrund der Bilder als Schwarz einging. Die Rinde aller Bäume war fünf-
bis zehnfach in die Länge gezogen, weil sich alle Arten ein Bild mit einem gemeinsamen Maßstab teilten. Die alten Apfelbäume trugen große
Einzelblätter, die frei in der Luft hingen.

## Was neu ist

- **Kronen mit Licht und Tiefe.** Außen hell und gelbgrün, in den Höhlen tief und bläulich, Büschel für Büschel verschieden, junge helle Triebe an den
  Spitzen. Gegen die Sonne leuchtet das Laub durch.
- **Ganze Blattzweige statt Einzelblätter**, Blätter in echter Größe; aus der Ferne ein feines Korn statt glatter Klumpen.
- **Jede Art hat ihren eigenen Wuchs und ihr eigenes Laub:** Birke (schlanker weißer Stamm, Zweige wie ein Vorhang), Kirsche (kurzer Stamm, starke Äste,
  breite Krone, Ringborke), Weide (mehrere krumme Äste, hängende Ruten, schmale graugrüne Blätter), Fichte (Äste in Etagen, spitze Krone), Erle, Esche, Eichen.
- **Der alte Apfelbaum** behält seinen knorrigen Stamm und trägt seine Krone jetzt auf den eigenen Ästen; einzelne kahle Zweige ragen heraus. Stamm, Äste
  und Krone stehen endlich gleich gedreht: `instanceVariants` würfelte für jedes Teil des Modells eine eigene Drehung, die Äste saßen nie am Stamm.
- **Die Hecke** besteht aus Hasel, Holunder, Weißdorn und Hundsrose, in Gruppen von ein paar Metern, wie Vögel und Ausläufer sie pflanzen.
- **Das Jahr:** Kirschblüte Ende April, Apfelblüte Anfang Mai, Weißdorn im Mai, Holunder und Rosen im Juni, Kirschen im Juni und Juli, Äpfel von Mitte
  August bis Mitte Oktober, Beeren und Hagebutten im Herbst. Im Herbst hat jeder Baum seine eigenen Tage: der eine ist schon golden, sein Nachbar
  noch grün; jede Art hat ihre eigene Farbe.
- **Der Winter:** kahle Kronen haben jetzt feines Reisig mit Knospen (vorher ab 30 m nur dicke Äste), die Birke dunkelrot, die Weide gelb. Es wirft keinen
  Schatten: die Wintersonne erreicht den Boden.
- **Am Boden:** Laub ab Oktober, jeden Tag mehr, dicht am Stamm und dünn am Rand, im Winter braun und weniger; Blütenblätter im Mai, Fallobst ab Ende August.
- **Kein schwarzer Klumpen mehr** (die große Erle neben dem gelben Holzhaus): Im stehenden Bild dunkelt die Seite alles ab, was dicht beieinander steht
  (`n8ao`). In einer Krone steht alles dicht beieinander – das nahm der Erle gut ein Fünftel ihres Lichts, auch den Blättern in der Sonne, und in Bewegung
  war es jedes Mal weg. Blätter bekommen davon nur noch ein Viertel (`garden/baum_ao.js`). Dazu das Licht, das sonnige Blätter ins Innere weitergeben,
  weniger Plakatgrün und ein lockererer Wuchs. Ihr Schatten war ein Zehntel so hell wie der Rasen, jetzt ein Fünftel, wie auf einem Foto. Bild: `natur-baeume/erle_vorher_nachher.jpg` (links die veröffentlichte Seite der Nacht auf den 23.12., rechts 16d3dcd2). Die Krone hat ein Drittel weniger Blattkarten (7300 statt 11300 aus der Nähe).
- **Die jungen Bäume von heute** (rotes Laub, gelbes Laub, Apfel, Strauch mit Beeren – Pflanzungen von diesem Herbst): ein dünner, nicht ganz gerader Stamm mit feinen Zweigen
  und 570 bis 960 kleinen Blättern statt vier Speichen mit handgroßen Einzelblättern; ihre Farben wie auf den Fotos, im Winter kahl. Am Fuß krümelige Erde mit Gießrand, die ins Gras
  ausläuft und in der kein Gras steht (`GRASS.bare`); die zwei Pflanzlöcher sind innen dunkel, der Aushub liegt als Haufen dazwischen
  (`garden/baum_jung.js`).
- **Die Karten der Obstbäume im Regal** zeigen, was man pflanzt: vorn ein Zweig mit den reifen Früchten der Sorte, dahinter der Baum in seinem Wuchs (rund, breit, oval, überhängend)
  mit Früchten in der Krone. 26 Sorten, jede für sich: Rebella leuchtend rot auf Gelb, Rewena rundum dunkelrot, Remo weinrot auf Grün, Topaz geflammt; Wangenheims Frühzwetsche klein und
  violett, Stanley lang, Jojo groß und hellblau bereift; Conférence schlank mit Rost, Clapps gelb mit roter Backe … Vorher stand auf allen derselbe dunkle Junibaum ohne eine Frucht. Bild in Regalgröße: `natur-baeume/obst_karten_vorher_nachher.jpg`.
  Auch die jungen Bäume von heute und die Pflanzlöcher haben neue Karten (`tools/garten/obst_karten.mjs`).
- **Am Stamm:** weicher Wurzelanlauf mit Moos, Flechten auf den Ästen, Astlöcher, abgestorbene Zweige; die Rinde hat ihren richtigen Maßstab.
- **Kein Baum gleicht dem nächsten:** jeder steht ein wenig schief, hat sein eigenes Grün und schwankt im Wind in seinem eigenen Takt (`wetter/wx_wind.js`).
- **Nichts springt mehr in die Ferne:** Blattkarten wachsen oder verschwinden auf dem Weg zur nächsten Stufe, Baum für Baum.

## Technik

| Datei | Was |
|---|---|
| `garden/baum_arten.js` (neu, rein) | `BAUMARTEN.LISTE`: die Arten – Voreinstellung des Baukastens, Wuchs, Laub, Rinde, Höhe |
| `garden/baum_krone.js` (neu, rein) | `BAUMKRONE`: Licht einer Krone (einmal beim Bauen: Strahlen in 26 Richtungen durch ein Gitter), Normalen und Grüntöne der Blätter, Rinde mit Moos und Flechten, Wurzelanlauf, Astlöcher |
| `garden/baum_licht.js` (neu) | `BAUMLICHT.blatt`: wie Blätter Licht nehmen – ein paar Zeilen im vorhandenen Blattstoff (Durchlicht, Korn, Übergang der Stufen) |
| `garden/baum_ao.js` (neu) | `BAUMAO`: Blätter bekommen nur ein Viertel der Bild-Verdeckung – der Blattstoff schreibt eine Marke in den Alphakanal, die Mischung von `n8ao` liest sie; ohne neuen Durchgang, `?baumao=aus` schaltet es ab |
| `garden/baum_apfel.js` (neu, rein) | `BAUMAPFEL`: wo auf den Ästen des Apfelbaum-Modells ein Blattzweig sitzt (467 Stellen, aus dem Modell abgeleitet) |
| `garden/baum_jung.js` (neu, rein) | `BAUMJUNG`: die jungen Bäume von heute und die Erde um ihren Fuß – ein Netz Holz, ein Netz Laub; `garden/garten_heute.js` stellt sie hin |
| `garden/baum_boden.js` (neu) | `BAUMBODEN`: Laub, Blütenblätter, Fallobst – erst gebaut, wenn die Jahreszeit danach fragt |
| `garden/trees.js` | nutzt die vier; `treeLeafLevels` gibt jeder Karte mit, was aus ihr wird; `blattStoff`, `BAUMLISTE` |
| `garden/laub_jahr.js`, `laub_jahr_rein.js` | Apfelkronen, Bilder für Blüte und Frucht (`LAUBREIN.BILDER`), eigene Tage je Baum, Laubfall |
| `eztree/tree.js`, `textures.js` | Astquirle (`branch.quirl`), kahle Zweige (`leaves.kahl`), Kraft am Stamm (`force.stamm`), Rindenmaßstab je Art, spätere Bilder |
| `tools/garten/baum_blatt.mjs`, `baum_bilder.py` | malen die Blattbilder (`viz3/extra/natur-baeume/dist/tree/laub_*.webp`, 512 px) |

- **Geteilt bleibt geteilt:** `oakA`, `oakB`, `ash`, `aspen` und `pine` stehen auch im Dorf, in den Städten und im Wald – sie werden dort mit schöner.
  Blüten, Früchte und Herbsttage ändern nur Arten, die es allein im Garten gibt.
- Im Garten tragen die Arten, die auch das Dorf zeichnet, einen eigenen Blattstoff mit demselben Programm (`K.eigen()` in `trees.js`) – nur so können sie im
  Winter Reisig zeigen, ohne dass sich im Dorf etwas ändert.
- **Sträucher sind ein Netz:** die dünnen Stämme liegen im Netz des Laubs (`einNetz`), ein Zeichenaufruf statt zwei.
- **Ein Blatt ist matt:** der Blattstoff rechnet jede Lampe einmal und liest die Himmelskarte einmal statt dreimal. Den Glanz einer lackierten Fläche, den
  three sonst für jeden Bildpunkt ausrechnet, sah man auf dem Laub nur als grauen Schleier.
- **Keine neuen Lichter, keine Nachbearbeitung.** Alles, was eine Krone plastisch macht, wird einmal beim Laden gerechnet und steht in den Eckpunkten.
- Jeder Baum wird beim Laden nur noch einmal erzeugt (vorher zweimal: erst die Voreinstellung, dann die Art).

### Karten ohne Browser

`node tools/garten/obst_karten.mjs` zeichnet die 26 Karten der Obstbäume und die fünf der jungen Bäume und Pflanzlöcher (400 × 300, unter 30 kB, je etwa fünf Sekunden). Alles ist Geometrie
mit einer Farbregel, nichts wird geladen: der Zweig in Zentimetern, der Garten in Metern, jede Ebene mit der Sonne und zwei Dutzend Himmelsrichtungen beleuchtet, jede mit ihrer eigenen
Schattenkarte. Höhe, Breite, Wuchs und Laubfarbe kommen aus der Pflanzendatenbank, Frucht und Haut aus der Tabelle `SORTEN` (eine Zeile je Sorte; ohne Zeile nimmt eine neue Sorte die Frucht
ihrer Art, und die Einzelprüfung meldet sie). Die jungen Bäume zeichnet es aus derselben Geometrie, die im Garten steht. `tools/garten/bilder.py` lässt die Obstbäume seitdem aus, außer
man nennt sie mit `--nur`. Ansehen beim Ändern: `--grob --nach ORDNER`.

**Seit V27 auch Beerensträucher, Kletterpflanzen und Wildobst** (35 Karten: Johannisbeeren, Stachelbeere, Himbeeren, Brombeere, Aronia, Heidelbeere, Maibeere, Sanddorn, Goumi, Kornelkirsche, Felsenbirne, Hasel, Walnuss, Holunder,
Hagebutte, Wein, Kiwibeere …): vorn, was man erntet, dahinter der Strauch in seiner Höhe und Breite, Wein und Kiwi am Spalier. Früchte hängen als Rispe, Traube, Dolde, Sammelfrucht oder am alten Holz (`BUENDEL`), Blätter sind gelappt
(`lappen`) oder gefiedert (`fieder`). Vorher zeigten sie alle denselben dunklen Busch. `--kb 21` hält sie klein. Elf Waldbäume (Linde, Eiche, Erle …) bekommen das Foto derselben Art aus dem Regal „Heute“: `WIE_HEUTE` in
`tools/garten/bilder.py`, kopiert von `--index`.

## Kosten

Gemessen auf GitHub mit demselben Dorf, Wald und Licht: **vorher** die veröffentlichte Seite (V22h), **nachher** dieser Zweig (Lauf 51207853295, Stand ecf915a).

| Blick (1. Juni, 13 Uhr) | Aufrufe Bild | Dreiecke Bild | Aufrufe Gartenbäume | Dreiecke Gartenbäume | Dreiecke Schatten |
|---|---|---|---|---|---|
| Bäume am Bach, vom Rasen | 434 → 409 | 1780k → 1571k | 46 → 38 | 615k → 364k | 475k → 392k |
| alter Apfelbaum, 9 m | 372 → 355 | 1497k → 1213k | 36 → 32 | 612k → 314k | 467k → 332k |
| große Kirsche, 14 m | 368 → 361 | 1402k → 1154k | 23 → 21 | 445k → 223k | 409k → 320k |
| Südende mit Hecken | 387 → 373 | 1642k → 1371k | 40 → 37 | 621k → 324k | 463k → 378k |
| Hecke, 6 m | 301 → 283 | 1161k → 1040k | 17 → 14 | 250k → 136k | 395k → 322k |
| unter den Bäumen am Bach | 338 → 324 | 1615k → 1444k | 36 → 33 | 603k → 364k | 560k → 466k |
| Vogelblick | 552 → 521 | 1428k → 1270k | 79 → 67 | 405k → 233k | 750k → 572k |
| Vogelblick, flach | 541 → 512 | 1624k → 1393k | 84 → 73 | 629k → 360k | 761k → 583k |
| Vogelblick von Norden | 608 → 578 | 1824k → 1612k | 84 → 72 | 572k → 351k | 774k → 595k |

Zusammen: 5 % weniger Aufrufe im ganzen Bild, Gartenbäume 13 % weniger Aufrufe und **44 % weniger Dreiecke**, Schattenkarte 22 % weniger Dreiecke – in keinem Blick mehr als vorher.

- **Zeit für ein Bild**, veröffentlichte Seite und dieser Zweig nacheinander auf demselben Rechner ohne Grafikkarte (`natur_baeume_zeit.py`, sechs Blicke zusammen): Stand d1805aa
  23,1 → 24,6 s, das ganze Bild also 7 % langsamer (Bäume allein 9,7 → 11,2 s; Lauf 51214225096). Danach wurde der Blattstoff sparsamer (matt, siehe oben) und die Kronen mit den meisten
  Lagen dünner (Erle −36 %, Birke −25 %, Weide −17 % Karten). Neue Messung mit V23a als „vorher“ (Lauf 51229005892, wieder beide Seiten auf
  einem Rechner): 31,7 → 29,8 s, das ganze Bild **6 % schneller als die veröffentlichte Seite**, die Bäume allein 14 % (13,7 → 11,8 s).
- Beim Laden: 14 Arten statt 9, dafür jede nur einmal erzeugt (vorher zweimal) – zusammen 675 ms auf dem langsamen Testrechner von GitHub.
- Bilder: 14 WebP mit 512 px, zusammen etwa 1,2 MB; Blüte, Frucht, Reisig und Bodenlaub werden erst geladen, wenn ihre Jahreszeit kommt.
- Shader: dieselben Programme wie vorher (der Blattstoff tritt an die Stelle des alten), dazu eines für den Schatten der Heckenstämme.

## Noch offen

- **Im Garten ergänzte Bäume** (Bestand → Baum dazu) folgen dem Jahr weiter in `gbau/gb_bestand.js`: Farbe und Laubmenge stimmen, sie blühen aber nicht und haben
  im Winter kein Reisig. Wenn `laub()` dort Stoff, Anteil und Farbe von `LAUBJAHR.stoff(art)` und `LAUBJAHR.blatt(art)` (`karten`, `zeigt`) nimmt, tragen sie dasselbe wie ihre Nachbarn.
- **Geplante Obstbäume** blühen mit den eigenen Punkten des Planers, nicht mit `laub_bluete`.
- **Geplante Obstbäume** haben im Garten alle dieselbe Krone (`gp-obst`), nur Höhe und Breite je Sorte; den Wuchs der Karte (breit, oval, überhängend) und Früchte tragen sie dort noch nicht.
- **Ferne Bäume** jenseits von 100 m bleiben Karten (`world/ratscher.js`) und wirken flacher als die Kronen davor.
- Feine Zweige der Rinde enden bei 30 m; dahinter tragen nur noch die Blattkarten die Krone.

## Tests

- `viz3/test/unit/natur_baeume.test.mjs` (ohne Browser): Licht einer Krone, Normalen, Rinde, Wurzeln, Astlöcher, Blattbilder, Apfelkrone, Arten, Blüte und Frucht, Laubfall,
  Blattstoff (jede Zeile findet ihren Platz im Shader von three und in der Mischung von `n8ao`), junge Bäume, Karten der Obstbäume (jede Sorte mit eigener Zeile und eigenem Bild).
- `viz3/test/natur_baeume.py`: im Browser – Arten, Stufen ohne Sprung, Apfelkrone, Licht- und Schattenseite, Jahreslauf, Kosten im Vogelblick.
- `viz3/test/natur_baeume_blick.py`: Bilder von festen Plätzen, mit Kosten je Bild; `seite=live` misst dieselben Blicke auf der veröffentlichten Seite.
- Geändert, weil die Erwartung nicht mehr stimmte: `garten_laub.py` (die Hecke hat eigene grüne Bilder statt des gelben Espenzweigs; die Apfelkrone
  ist so groß wie das Modell, nicht ein verkleinerter Bausatzbaum; im Winter zeigen die Karten Reisig statt nichts), `garten_bestand2.py` (die Bäume stehen
  ein wenig schief: „so hoch wie vorher“ gilt auf 2 mm statt auf ein Millionstel), `garten_jahr.test.mjs` (die Hasel hat ein eigenes Herbstgelb, das gemeinsame Gold wird an der Espe geprüft),
  `garten_laub.py` und `garten_jahr.py` (die gelben Espen des Dorfs: geprüft wird das Grün, das man sieht – Bild mal Faktor –, nicht mehr der Faktor allein; der Blattstoff nimmt dem Bild selbst schon Gelb).

## Für den Lead

- `core/assets.js` `instanceVariants`: ohne `rot` bekommt jedes Teil eines Modells seine eigene Zufallsdrehung. Für Tanne und Apfelbaum gebe ich jetzt `rot` mit. Andere
  mehrteilige Modelle ohne `rot` haben denselben Fehler; sauber wäre, die Drehung einmal je Eintrag statt je Teil zu würfeln.

- `gbau/gb_bestand_rein.js` (nicht meine Datei) baut ergänzte Bäume noch mit den alten Ersatzarten. Drei Wörter genügen: Kirschbaum `kit: 'kirsche'`, Weide
  `kit: 'weide'`, Birke `kit: 'birke'`; dazu in `test/unit/garten_bestand2.test.mjs` die drei Namen in die Liste der erlaubten Arten.
