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
- **Am Stamm:** weicher Wurzelanlauf mit Moos, Flechten auf den Ästen, Astlöcher, abgestorbene Zweige; die Rinde hat ihren richtigen Maßstab.
- **Kein Baum gleicht dem nächsten:** jeder steht ein wenig schief, hat sein eigenes Grün und schwankt im Wind in seinem eigenen Takt (`wetter/wx_wind.js`).
- **Nichts springt mehr in die Ferne:** Blattkarten wachsen oder verschwinden auf dem Weg zur nächsten Stufe, Baum für Baum.

## Technik

| Datei | Was |
|---|---|
| `garden/baum_arten.js` (neu, rein) | `BAUMARTEN.LISTE`: die Arten – Voreinstellung des Baukastens, Wuchs, Laub, Rinde, Höhe |
| `garden/baum_krone.js` (neu, rein) | `BAUMKRONE`: Licht einer Krone (einmal beim Bauen: Strahlen in 26 Richtungen durch ein Gitter), Normalen und Grüntöne der Blätter, Rinde mit Moos und Flechten, Wurzelanlauf, Astlöcher |
| `garden/baum_licht.js` (neu) | `BAUMLICHT.blatt`: wie Blätter Licht nehmen – ein paar Zeilen im vorhandenen Blattstoff (Durchlicht, Korn, Übergang der Stufen) |
| `garden/baum_apfel.js` (neu, rein) | `BAUMAPFEL`: wo auf den Ästen des Apfelbaum-Modells ein Blattzweig sitzt (467 Stellen, aus dem Modell abgeleitet) |
| `garden/baum_boden.js` (neu) | `BAUMBODEN`: Laub, Blütenblätter, Fallobst – erst gebaut, wenn die Jahreszeit danach fragt |
| `garden/trees.js` | nutzt die vier; `treeLeafLevels` gibt jeder Karte mit, was aus ihr wird; `blattStoff`, `BAUMLISTE` |
| `garden/laub_jahr.js`, `laub_jahr_rein.js` | Apfelkronen, Bilder für Blüte und Frucht (`LAUBREIN.BILDER`), eigene Tage je Baum, Laubfall |
| `eztree/tree.js`, `textures.js` | Astquirle (`branch.quirl`), kahle Zweige (`leaves.kahl`), Kraft am Stamm (`force.stamm`), Rindenmaßstab je Art, spätere Bilder |
| `tools/garten/baum_blatt.mjs`, `baum_bilder.py` | malen die Blattbilder (`viz3/extra/natur-baeume/dist/tree/laub_*.webp`, 512 px) |

- **Geteilt bleibt geteilt:** `oakA`, `oakB`, `ash`, `aspen` und `pine` stehen auch im Dorf, in den Städten und im Wald – sie werden dort mit schöner.
  Blüten, Früchte und Herbsttage ändern nur Arten, die es allein im Garten gibt.
- Im Garten tragen die Arten, die auch das Dorf zeichnet, einen eigenen Blattstoff mit demselben Programm (`laub_jahr.js`, `GETEILT`) – nur so können sie im
  Winter Reisig zeigen, ohne dass sich im Dorf etwas ändert.
- **Sträucher sind ein Netz:** die dünnen Stämme liegen im Netz des Laubs (`einNetz`), ein Zeichenaufruf statt zwei.
- **Keine neuen Lichter, keine Nachbearbeitung.** Alles, was eine Krone plastisch macht, wird einmal beim Laden gerechnet und steht in den Eckpunkten.
- Jeder Baum wird beim Laden nur noch einmal erzeugt (vorher zweimal: erst die Voreinstellung, dann die Art).

## Kosten

<!-- KOSTEN -->

## Noch offen

<!-- OFFEN -->

## Tests

- `viz3/test/unit/natur_baeume.test.mjs` (ohne Browser): Licht einer Krone, Normalen, Rinde, Wurzeln, Astlöcher, Blattbilder, Apfelkrone, Arten, Blüte und Frucht, Laubfall.
- `viz3/test/natur_baeume.py`: im Browser – Arten, Stufen ohne Sprung, Apfelkrone, Licht- und Schattenseite, Jahreslauf, Kosten im Vogelblick.
- `viz3/test/natur_baeume_blick.py`: Bilder von festen Plätzen, mit Kosten je Bild; `seite=live` misst dieselben Blicke auf der veröffentlichten Seite.
- Geändert, weil die Erwartung nicht mehr stimmte: `garten_laub.py` (die Hecke hat eigene grüne Bilder statt des gelben Espenzweigs; die Apfelkrone
  ist so groß wie das Modell, nicht ein verkleinerter Bausatzbaum), `garten_jahr.test.mjs` (die Hasel hat ein eigenes Herbstgelb, das gemeinsame Gold wird an der Espe geprüft).

## Für den Lead

- `core/assets.js` `instanceVariants`: ohne `rot` bekommt jedes Teil eines Modells seine eigene Zufallsdrehung. Für Tanne und Apfelbaum gebe ich jetzt `rot` mit. Andere
  mehrteilige Modelle ohne `rot` haben denselben Fehler; sauber wäre, die Drehung einmal je Eintrag statt je Teil zu würfeln.

- `gbau/gb_bestand_rein.js` (nicht meine Datei) baut ergänzte Bäume noch mit den alten Ersatzarten. Drei Wörter genügen: Kirschbaum `kit: 'kirsche'`, Weide
  `kit: 'weide'`, Birke `kit: 'birke'`; dazu in `test/unit/garten_bestand2.test.mjs` die drei Namen in die Liste der erlaubten Arten.
