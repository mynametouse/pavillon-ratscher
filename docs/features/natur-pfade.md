# Pfade entstehen beim Gehen (`natur-pfade`)

> Seit V26 unter „Werkzeuge“: **Sonne und Platz: Laufwege** ([v26-praxis.md](v26-praxis.md)).

Straßen-Chat, Extra-Chat `pfade`, 23.12.2026, Branch `feat/natur-pfade`. Falko, 22.12.2026: „Pfade entstehen beim Gehen – wo du oft läufst, wird das Gras dünner.
Der Planer schlägt genau dort einen Weg vor.“

## Was neu ist

- **Die Wiese merkt sich, wo gegangen wird.** Gezählt werden deine Figur, Hubert, Ronald, die Ziegen und die Bauhelfer, solange sie im Garten auf Gras gehen – nicht der Mäher,
  nicht Fahrzeuge, nicht Fliegen, nicht Sprünge der Ansicht. Nasser Boden leidet mehr, Schnee schützt.
- **Man sieht es:** Das Gras liegt hinter dir um und steht nach etwa einer Minute wieder. Nach rund 5 Gängen ist die Spur zu ahnen, nach 20 eine blasse, dünnere Linie, nach 60
  schaut die Erde durch, nach 150 ist es ein Pfad aus getretener Erde mit kleinen Steinen und Breitwegerich am Rand. Der Rand franst aus, die Ecken runden sich. Nach Regen ist er dunkel und glänzt,
  im trockenen Sommer hell. Fußabdrücke bleiben im Schnee und in nasser Erde; früh am Morgen (April bis Oktober) bleibt eine dunkle Spur im Tau.
- **Es wächst zu:** Wer drei Wochen nicht geht, findet halb so viel; im Mai geht es doppelt so schnell, im Winter fast gar nicht. Nackte Erde braucht doppelt so lange.
- **Der Planer hört zu:** Liegt irgendwo ein deutlicher Pfad, steht im Plan ein kleines Zeichen „Hier läufst du oft: Weg anlegen?“. Ein Klick öffnet „Laufwege“
  (auch als Schalter unten neben der Sonnenkarte): Belag wählen, „Weg anlegen“ – der Weg liegt genau auf der Spur. „Lieber woanders“ setzt einen Apfelbeerstrauch und
  Lavendel mitten hinein; man geht dann außen herum.
- **„So würde man laufen“** zeigt die bequemsten Wege zwischen Tor, Türen, Plätzen, Beeten, Bach und Holz für den Entwurf, wie er gerade ist – auch bevor etwas gebaut ist.
  „Einen Sommer laufen“ zeigt im Garten, wie die Wiese danach aussähe.
- „Wiese neu beginnen“ lässt alles zuwachsen, „Pfade zurückholen“ nimmt das zurück.

Bilder: `natur-pfade/gaenge_020.jpg`, `gaenge_150.jpg`, `sommer_fuss.jpg`, `sommer_vogel.jpg`, `im_schnee.jpg`.

## Technik

| Datei | Inhalt |
|---|---|
| `gg/gg_pfade_rein.js` (`GGPFREIN`, rein) | Raster 0,2 m über dem Garten in der Zeichnung (gilt für beide Lagen), Tritt, Vergessen, Sichern, Linien im Getretenen, Wege |
| `gg/gg_pfade.js` (`GGPFADE`) | wer geht, Textur für Halme, Tönung, Erde, Steine, Spuren, Wetter, Tau, Speicher |
| `gg/gg_pfade_plan.js` (`GGPFADEPLAN`) | Zeichen im Plan, Werkzeug „Laufwege“, `GGPFADE.wege` |
| `shell/css/gg_pfade.css` | Aussehen |

- Ein Gang zählt in der Mitte der Spur 1, unabhängig von der Bildrate. Wie zertreten: `1 − e^(−Gänge/38)`.
- Haken in `bewuchs/bw_halm.js` (`bwTritt`, Textur `tBwT`) und eine Zeile in `bw_blume.js`: kleiner, blasser, dünner, umgelegt, Tau. Ohne Pfade liest der Shader nichts.
- `garden/grass.js` fragt `GRASS.zertreten`: Löwenzahn, Farn und Büschel verschwinden, wo es kahl ist.
- Die Erde hat ein kleines eigenes Grafikprogramm (`pfaderde`) mit den Bildern `natur/erde_*.webp` aus `extra/natur-wege` (CC0): der Rand löst sich Krümel für Krümel auf. Unter Bauten, Wegen und Beeten wird nichts gezählt
  und nichts gezeigt (`GRASS.footRects`).
- Linien: teuerster Weg läuft im Dünnen, billigster auf dem Kamm der Spur; der längste ist die Hauptlinie, der Rest Äste.
- Wege: Dijkstra auf 0,4 m, drei Runden – wo schon viele gehen, geht es sich leichter; so laufen Wege zusammen, statt nebeneinander.
- `GGPFADE.wege(site?, items?)` → `[{ von, nach, P, mal, lang, umweg, komfort }]` (für Stilgärten: `site.ziele` mitgeben). `GGPFADE.tritt(x0, y0, x1, y1)` für Helfer, Gäste, Tiere.

## Kosten

Höchstens einmal je Sekunde, nur wenn jemand gegangen ist: 3–7 ms auf dem Testrechner ohne Grafikkarte; ein neues Grafikprogramm im Test. Gemessen auf der Wiese mit einem Pfad von 20 m: 335 → 338 Zeichenaufrufe, 1,747 → 1,777 Mio. Dreiecke je Bild; auf dem Laptop nicht gemessen. Bis zu vier Zeichenaufrufe; ein Pfad von
20 m etwa 5 000 Dreiecke, der ganze Garten „einen Sommer lang“ etwa 40 000. Die Wege des Entwurfs: 0,3–0,45 s einmal je Änderung, nur bei offenem Werkzeug. Speicher im Browser: rund 1 KB
je Pfad, nie über 40 KB.

## Entscheidungen

- `?bauphase=0` (der Garten von heute): gezählt wird bis an die Platte der alten Garage.
- 60 Gänge bis zur Erde (in Wirklichkeit eher 100–200), damit man es im Spiel erlebt.
- „Lieber woanders“ setzt Pflanzen statt Steine: Im Katalog gibt es keinen einzelnen Findling.
- Das alte Gras (`?nobewuchs`) wird nicht dünner; Tönung und Erde gelten auch dort.

## Noch offen

- Gäste (Chat `gaeste`) rufen `GGPFADE.tritt` noch nicht auf. Die Bauhelfer tun es (eine Zeile in `gg/gg_hand.js`).

## Tests

`viz3/test/natur_pfade.py` (Gehen, Sehen, Merken, Plan, Wege; Bilder in `out/natur_pfade`), `viz3/test/unit/natur_pfade.test.mjs` (10 Fälle).

## Für den Lead

- Enthält `feat/natur-wege` bis 5bdafe2 (Wege, Flächen, Linien, Ideen) und `feat/natur-boden` bis 17016a8 – zuerst jene Zweige, dann diesen. Die Überschneidungen
  mit `boden` in `bw_halm.js`, `bw_blume.js`, `bw_karte.js`, `grass.js` sind hier gelöst (`imFleck` und `pad` gelten beide). **Ohne `boden`: Stand bc36979.**
- `boden` malt die Pfade von heute (geschätzt, fest); diese hier entstehen durch Gehen und liegen darüber. „So würde man laufen“ geht lieber auf den Pfaden von heute.
- Rot im Prüfpaket (13 Unit-Tests in `garten_bilder`, `garten_gestalt`, `garten_heft`, `garten_listen`, `garten_masse`, `garten_werk`, `garten_zaeune`, `natur_ideen` …) sind auch auf
  `feat/natur-wege` 6827ece allein rot: dieselbe Liste, nicht von diesem Zweig. In `natur_wege` ist eine Prüfung rot (Platten,
  die auf einem Kiesweg enden) – ebenso auf `feat/natur-wege` 5bdafe2 allein (Lauf 51207461156). Lauf dieses Zweigs: 51212032556. In `modules.txt` stehen `gb_weg_gruen.js` und `gb_weg.js` jetzt vor `gb_linie.js`.
- Schlüssel `pav-pfade-v1` meldet das Modul selbst an; Zeile für `core/save.js`, wenn gewünscht:
  `K('pav-pfade-v1', 'Pfade im Garten: wo oft gegangen wird', 'json', null, v => v === null || (obj(v) && v.v === 1 && typeof v.d === 'string'));`
- Neue Namen: `GGPFREIN`, `GGPFADE`, `GGPFADEPLAN`. Aus: `?nopfade`.
