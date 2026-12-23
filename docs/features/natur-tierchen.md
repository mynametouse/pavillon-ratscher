# Kleine Tiere überall: Igel, Rotkehlchen, Molch und Nachbars Katze (23.12.2026)

Falko, 22.12.2026, 22:54: „Vielleicht gibt es auch mal Bienen … auch mal irgendwie ein paar kleine Tiere“, 23:32: ein eigener Chat je Thema, höchste
Detailstufe. Auftrag: `docs/plans/auftraege/natur-tierchen.md`, Zweig `feat/natur-tierchen`.

## Was neu ist

**21 kleine Tiere wohnen im Garten und tun, was sie wirklich tun.** Wer kommt, entscheiden Stunde, Jahreszeit, Wetter und das, was im Garten steht.

| Tier | wann | was man sieht und hört |
|---|---|---|
| Amsel | ganzes Jahr, nach Regen besonders | läuft, hält inne, legt den Kopf schief, zieht einen Regenwurm; schimpft beim Abflug |
| Rotkehlchen | Oktober bis März, und **immer, wenn gegraben, gepflanzt oder gebaut wird** | kommt auf zwei, drei Meter heran, knickst, tickt |
| Kohl- und Blaumeise | ganzes Jahr, am meisten im Winter | turnen am Stamm, auch kopfüber; **hängen am Einflugloch des Nistkastens, schlüpfen hinein und kommen wieder heraus**, sitzen auf dem Rand des Futterhauses und picken |
| Spatzen | ab dem Vormittag | zu dritt, baden im Staub auf offener Erde; im Winter fallen sie ins Futterhaus ein |
| Bachstelze | März bis Oktober | trippelt am Bach und auf Wegen, wippt |
| Wasseramsel, Eisvogel | am Bach | knickst auf dem Stein, taucht und kommt woanders hoch; ein blauer Strich mit hohem Pfiff |
| Eichhörnchen | hell, Herbst am meisten | läuft am Stamm, sitzt und nagt, vergräbt Nüsse |
| Igel | Dämmerung, April bis Oktober | schnauft an der Hecke entlang; **rollt sich ein, wenn man zu nah kommt, und geht weiter, wenn man still steht** |
| Maus | Dämmerung, am Kompost | huscht, sitzt, putzt sich |
| Nachbars Katze | tags und abends | schleicht, springt auf Bank und Mauer, legt sich in die Sonne, wäscht sich, starrt Vögel an |
| Grasfrosch, Teichfrosch | am Teich | sitzen auf den Randsteinen, **springen mit einem Plumps hinein**, Ringe auf dem Wasser; im Mai quakt es abends |
| Erdkröte | feuchte Abende | geht zu Fuß über den Weg |
| Bergmolch | April bis Juli, im Teich | hängt im offenen Wasser, holt Luft |
| Zauneidechse, Blindschleiche | sonnig und warm | sonnt sich auf der Mauerkrone, ist weg, wenn ein Schatten fällt |
| Weinberg- und Bänderschnecke | nach Regen | kriechen über Weg und Platten und lassen eine **glänzende Spur** zurück |
| Fledermaus | Sommernächte | jagt in Kurven um die brennende Außenlampe, sonst über dem Teich; über Dächer, nie durchs Haus |

**Sie sitzen auf dem, was wirklich dasteht:** Das Rotkehlchen auf der Lehne der Bank, die Meise auf dem First, die Eidechse auf dem obersten Stein, das
Eichhörnchen an der Rinde. Kleine Tiere suchen sich kurzes Gras und feste Wege, damit man sie auch im Juni sieht.

**Der Entwurf zählt.** Hecke, Holzstapel, Trockenmauer, Teich, Kompost, hohe Wiese, Nistkasten, Futterhaus, Laubhaufen bringen mehr Arten und öfter. In den
Eigenschaften der gewählten Sache steht eine leise Zeile: „Hierher kommen: Igel, Amsel und Rotkehlchen. Igel noch lieber mit einem Igelhaus.“

**Fünf neue Dinge in der Bibliothek** (Garten und Ausstattung), damit man Tiere überhaupt einladen kann – alle mit Karte, Preis, Stunden, Rat, Bauablauf mit Figuren,
Selbst-bauen und Bauheft:

| Ding | was einstellbar ist | was der Berater weiß |
|---|---|---|
| **Nistkasten** auf Robinienpfahl | für Kohlmeise (Loch 32 mm), Blaumeise (27), Star (47) oder Halbhöhle für Rotkehlchen; Höhe 1,6–3 m | Loch nach Osten bis Südosten, nicht zur Wetterseite; im September ausräumen |
| **Vogelfutterhaus** auf Birkenstamm | Breite, Höhe | frei stehend neben einer Hecke, drei Meter weg von Fenstern, kein Brot |
| **Laubhaufen** | drei Größen, frei ziehbar | ruhige Ecke, von Oktober bis April nicht anrühren |
| **Lesesteinhaufen** mit Sandbett | drei Größen, frei ziehbar | Sand zur Sonne, unten 80 cm tief gegen Frost, Gras ringsum stehen lassen |
| **Igelhaus** | Maße | Eingang 13 × 13 cm und geschützt; der Zaun braucht eine Lücke |

Die Benjeshecke gibt es schon als freie Linie (`natur-linien`), sie zählt als Hecke und Holz.

**Entdeckerbuch:** jede Art mit einem Satz, Fundort, Zeit und Quelle; beim ersten Sehen trägt sie sich ein.

**Höchstens fünf auf einmal**, in der Nähe dessen, der durch den Garten geht. In der Draufsicht und außerhalb des Gartens schlafen sie. `?notierchen` lässt sie weg.

## Technik

| Datei (`viz3/src/tiere/`) | Aufgabe |
|---|---|
| `garten_tierchen_rein.js` (GTREIN) | die 21 Arten: wann aktiv, was sie im Garten brauchen (mit Gewicht), Texte fürs Buch, Quellen; aus dem Entwurf werden Merkmale (`merkmale`), daraus Lose (`wer`) und die Zeile im Plan (`zeile`) – rein |
| `garten_tierchen_koerper.js` (GTKOERPER) | die Körper nach Maß in Zentimetern: Vögel, Vierbeiner, Lurche, Echsen, Schnecken, Fledermaus; je ein Netz mit Skelett und Farben je Punkt |
| `garten_tierchen_ort.js` (GTORT) | wo ein Tier steht: Boden und niedrige Platten, Höhe des Grases (mit dem, was gemäht ist), die wahre Oberseite jeder Sache (Strahl von oben), offenes Wasser zwischen Seerosenblättern, Stämme in Scheiben |
| `garten_tierchen_ton.js` (GTTON) | 16 kurze Laute, im Rechner erzeugt, aus der Richtung des Tieres |
| `garten_tierchen.js` (GTIERCHEN) | wer kommt, geht, flieht; das Verhalten jeder Art als Ablauf (`tun`), der von der Flucht unterbrochen wird; Schatten, Ringe, Spur, Buch |

| `../gbau/gb_mehr_tierchen.js` (TIERE2) | die fünf Dinge: Netze mit Farben je Punkt (Maserung, Rinde, einzelne Blätter, Bruchsteine mit Moos), Preise, Stunden, Texte des Beraters, Sitzplätze für Vögel – rein |
| `../gbau/gb_werk_tierchen.js` (TIERWERK) | ihr Bauablauf Schritt für Schritt – rein |

- **Für andere Helfer:** Wer gräbt oder arbeitet, meldet es mit `KERN.emit('tierchen:graben', { x, y })` – dann kommt das Rotkehlchen dorthin. Pflanzen, Mulchen,
  Stellen und die Bauschau melden sich schon.
- **API zum Ausprobieren:** `GTIERCHEN.rufe('igel')`, `.list()`, `.state()`, `.leer()`, `.halt = true` (alles steht still), `.probe = { el, temp, regen, nass … }` (feste Bedingungen).
- **Klang:** Vogelgesang, Schritte und Regen gehören `natur-klang`; hier sind nur Laute, die zu einer Bewegung gehören. Singt dort ein Vogel vom Dach
  (`KLANG.S.voegel`), setzt sich das passende Tier sichtbar hin.
- **Kein neues Programm auf der Grafikkarte:** alle Körper nehmen das Material der großen Tiere (`TKOERPER.mat`).

**Änderungen in fremden Dateien** (alle mit `natur-tierchen` markiert):

| Datei | was |
|---|---|
| `tiere/tiere_koerper.js` | Enden von Hohlkörpern nach außen, Werkzeug als `S.kit` |
| `modules.txt` | fünf Zeilen vor dem Block der Insekten |
| `gbau/gb_mehr.js`, `gb_liste.js`, `gb_projekte.js`, `gb_regeln.js`, `gb_aufbau.js`, `gb_werk_klein.js` | je eine Zeile: Sorten, Preise, Stunden, Rat, Bauabschnitte, Bauablauf anmelden (dazu der Import) |
| `gbau/gb_masse.js` | „zum Nistkasten“, „zum Igelhaus“: Geschlecht der Namen |
| `gbau/gb_werk.js`, `gb_heft.js`, `gb_heft_bild.js`, `gg/gg_schau_kern.js` | **Zeile für Zeile dasselbe wie `natur-hirnholz`** (ein Netz mit eigener Hülle `a` darf Bauteil sein, das Bauheft zeichnet es, die Bauschau behält seine Farben) – beide Zweige lassen sich so ohne Konflikt zusammenführen. Dazu nur in `gb_heft_bild.js`: `p.blatt` (lose Blätter ohne Linien) und `p.hm` (Farbton im Heft) |
| `tools/garten/bilder.py` | Dinge auf einem Pfahl: Bild nur vom oberen Teil; dazu dieselbe Zeile wie `natur-innen` (`delete cam._ort`), sonst stimmt bei kleinen niedrigen Dingen die Prüfung nicht |

## Kosten (Chat-Rechner, 1000 × 620, Stufe „hoch“)

| | |
|---|---|
| Zeichenaufrufe | einer je Tier, das im Bild ist, dazu einer für alle Schatten (gemessen: 5 bei fünf Tieren) |
| Rechenzeit | 0,06 ms je Bild für fünf Tiere |
| Dreiecke | 3 000 bis 7 500 je Tier, rund 29 000 für fünf |
| neue Programme | keine |
| in Draufsicht und fern vom Garten | nichts |

Die Dinge der Bibliothek: Nistkasten 1 200 Dreiecke, Futterhaus 4 100, Igelhaus 6 400, Steinhaufen 7 000–14 000, Laubhaufen 9 000–16 000; je ein Zeichenaufruf mit dem
vorhandenen Material der Wege, kein Bild, kein neues Programm. Gebaut in 2 bis 50 ms.

## Entscheidungen

- Der Garten von heute ist der Maßstab, der zweigeschossige Pavillon kommt nirgends vor (Falko, 23.12., 1:27). Alle Tests laufen mit `?bauphase=0`.
- Die Tiere kommen ruhig: alle paar Sekunden höchstens eines, jedes bleibt ein bis drei Minuten. Mehr wäre ein Zoo.
- Die Katze jagt nicht erfolgreich, sie starrt und schleicht.

## Noch offen

- Die singenden Vögel auf dem First sind erst zu sehen, wenn `natur-klang` zusammengeführt ist (Haken steht).
- Die Fledermaus ist so schnell, dass sie auf keinem Prüfbild scharf ist; angesehen wurde sie nur einzeln.

## Tests

- `node --test viz3/test/unit/natur_tierchen.test.mjs` – Arten, Zeiten, Merkmale des Entwurfs, Körper (Maße, geschlossene Netze), Zeile im Plan.
- `node --test viz3/test/unit/natur_tierchen_dinge.test.mjs` – die fünf Dinge in jeder Größe und Wahl: Netze, Bauablauf (alle Gesetze), Preise, Rat, Sitzplätze.
- `bash tools/browser_lock.sh python3 viz3/test/natur_tierchen.py <port> garten,nah,dinge` – wer zu welcher Stunde kommt, Igel, Frosch, Rotkehlchen, Kosten, Draufsicht; Bilder von
  jeder Art aus der Nähe in `out/natur_tierchen/`; Meise am Einflugloch und am Futterhaus, Spatzen, Zeile im Plan.
- Actions: Extra `viz3/extra/natur-tierchen/tests.txt`.

## Für den Lead

- Neue Namen am Fenster: `GTKOERPER`, `GTTON`, `GTORT`, `GTIERCHEN`. Neue Datei-Paare in `gbau/`: `gb_mehr_tierchen.js`, `gb_werk_tierchen.js` (nur Importe, keine Zeile in `modules.txt`).
- Zusammenführen (geprüft am 23.12., 04:00, gegen alle `feat/natur-*`): Konflikte durch diesen Zweig nur noch bei Importzeilen in `gb_liste.js` und `gb_projekte.js` (`natur-budget`: beide
  Zeilen behalten), in `index.json` der Kartenbilder und dort, wo `natur-hirnholz` ohnehin mit `natur-haeuser` und `natur-versorgung` zusammentrifft.
- `tiere:bau` meldet lokal ein Programm mehr als erlaubt (181 → 182). Das steht auch mit `?notierchen` da, kommt also nicht von den kleinen Tieren.
- Karten: fünf neue Bilder und je eine Zeile in `viz3/extra/garten-bilder/dist/gbau/bilder/index.json`; bei Konflikten danach `python3 tools/garten/bilder.py --index`.
- `natur-klang` und dieser Zweig zusammen: ein singender Vogel vom Dach wird sichtbar, ohne weitere Zeile.
