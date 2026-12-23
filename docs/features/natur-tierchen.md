# Kleine Tiere überall: Igel, Rotkehlchen, Molch und Nachbars Katze (23.12.2026)

Falko, 22.12.2026, 22:54: „Vielleicht gibt es auch mal Bienen … auch mal irgendwie ein paar kleine Tiere“, 23:32: ein eigener Chat je Thema, höchste
Detailstufe. Auftrag: `docs/plans/auftraege/natur-tierchen.md`, Zweig `feat/natur-tierchen`.

## Was neu ist

**21 kleine Tiere wohnen im Garten und tun, was sie wirklich tun.** Wer kommt, entscheiden Stunde, Jahreszeit, Wetter und das, was im Garten steht.

| Tier | wann | was man sieht und hört |
|---|---|---|
| Amsel | ganzes Jahr, nach Regen besonders | läuft, hält inne, legt den Kopf schief, zieht einen Regenwurm; schimpft beim Abflug |
| Rotkehlchen | Oktober bis März, und **immer, wenn gegraben, gepflanzt oder gebaut wird** | kommt auf zwei, drei Meter heran, knickst, tickt |
| Kohl- und Blaumeise | ganzes Jahr, am meisten im Winter | turnen am Stamm, auch kopfüber, fliegen zwischen Kasten, Futterhaus und Baum |
| Spatzen | ab dem Vormittag | zu dritt, baden im Staub auf offener Erde |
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
| Fledermaus | Sommernächte | jagt in Kurven um die Lampe |

**Sie sitzen auf dem, was wirklich dasteht:** Das Rotkehlchen auf der Lehne der Bank, die Meise auf dem First, die Eidechse auf dem obersten Stein, das
Eichhörnchen an der Rinde. Kleine Tiere suchen sich kurzes Gras und feste Wege, damit man sie auch im Juni sieht.

**Der Entwurf zählt.** Hecke, Holzstapel, Trockenmauer, Teich, Kompost, hohe Wiese, Nistkasten, Futterhaus, Laubhaufen bringen mehr Arten und öfter. Im Plan
steht bei der gewählten Sache eine leise Zeile, zum Beispiel „Mit Hecke und Laubhaufen: Igel“.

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

- **Für andere Helfer:** Wer gräbt oder arbeitet, meldet es mit `KERN.emit('tierchen:graben', { x, y })` – dann kommt das Rotkehlchen dorthin. Pflanzen, Mulchen,
  Stellen und die Bauschau melden sich schon.
- **API zum Ausprobieren:** `GTIERCHEN.rufe('igel')`, `.list()`, `.state()`, `.leer()`, `.halt = true` (alles steht still), `.probe = { el, temp, regen, nass … }` (feste Bedingungen).
- **Klang:** Vogelgesang, Schritte und Regen gehören `natur-klang`; hier sind nur Laute, die zu einer Bewegung gehören. Singt dort ein Vogel vom Dach
  (`KLANG.S.voegel`), setzt sich das passende Tier sichtbar hin.
- **Kein neues Programm auf der Grafikkarte:** alle Körper nehmen das Material der großen Tiere (`TKOERPER.mat`).

**Änderungen in fremden Dateien** (alle mit `natur-tierchen` markiert): `tiere/tiere_koerper.js` (zwei Stellen: Enden von Hohlkörpern nach außen, Werkzeug als `S.kit`),
`modules.txt` (fünf Zeilen vor dem Block der Insekten).

## Kosten (Chat-Rechner, 1000 × 620, Stufe „hoch“)

| | |
|---|---|
| Zeichenaufrufe | einer je Tier, das im Bild ist, dazu einer für alle Schatten (gemessen: 5 bei fünf Tieren) |
| Rechenzeit | 0,06 ms je Bild für fünf Tiere |
| Dreiecke | 3 000 bis 7 500 je Tier, rund 29 000 für fünf |
| neue Programme | keine |
| in Draufsicht und fern vom Garten | nichts |

## Entscheidungen

- Der Garten von heute ist der Maßstab, der zweigeschossige Pavillon kommt nirgends vor (Falko, 23.12., 1:27). Alle Tests laufen mit `?bauphase=0`.
- Die Tiere kommen ruhig: alle paar Sekunden höchstens eines, jedes bleibt ein bis drei Minuten. Mehr wäre ein Zoo.
- Die Katze jagt nicht erfolgreich, sie starrt und schleicht.

## Noch offen

- Die singenden Vögel auf dem First sind erst zu sehen, wenn `natur-klang` zusammengeführt ist (Haken steht).
- Die Fledermaus ist so schnell, dass sie auf keinem Prüfbild scharf ist; angesehen wurde sie nur einzeln.

## Tests

- `node --test viz3/test/unit/natur_tierchen.test.mjs` – Arten, Zeiten, Merkmale des Entwurfs, Körper (Maße, geschlossene Netze), Zeile im Plan.
- `bash tools/browser_lock.sh python3 viz3/test/natur_tierchen.py <port> garten,nah` – wer zu welcher Stunde kommt, Igel, Frosch, Rotkehlchen, Kosten, Draufsicht; Bilder von
  jeder Art aus der Nähe in `out/natur_tierchen/`.
- Actions: Extra `viz3/extra/natur-tierchen/tests.txt`.
