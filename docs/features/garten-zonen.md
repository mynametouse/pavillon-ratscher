# Platz-Finder: der Boden zeigt, wo ein Teil passt (Branch `feat/garten-zonen`)

> Seit V26 unter „Werkzeuge“: **Sonne und Platz: Platz** ([v26-praxis.md](v26-praxis.md)).

Falko, 3.12.2026 (Plan „Garten gestalten“, Vorschlag 6): „Platz-Finder: beim Setzen und Schieben färbt sich der Boden – grün passt, gelb
Hinweis, rot nicht erlaubt (3 m zur Grenze, Bach, Bestand, Wege), gerechnet aus den Regeln des Beraters.“ Auftrag:
`docs/plans/auftraege/garten-zonen.md`, gemeinsamer Teil `garten-gemeinsam.md`. Hilfs-Agent `zonen` des Straßen-Chats.

## Stand (9.12.2026, 01:50)

| Stufe | Inhalt | Stand |
|---|---|---|
| 1 | `GBZONEN.feld` mit Einheitentests, das Bild im Plan | **fertig**: Einheitentests grün (10, in `tools/check.sh`); Bild liegt auf 0,05 px unter den Umrissen des Plans (Actions) |
| 2 | das Netz auf dem Gelände (Vogelblick, zu Fuß) | **fertig**: auf Actions geprüft (Netz da, folgt dem Boden, weg nach Ausblenden, kein neuer Shader beim zweiten Mal) |
| 3 | folgt dem Modus, Schalter, Legende, Grund am Zeiger | **fertig gebaut**; im Rahmen `garten_zonen_gg` 10/10 grün (Lauf 47135755040); alte Bedienung `garten_zonen` 24/25 – die eine Prüfung (Grund am Zeiger) scheiterte am Test, nicht am Modul (siehe unten), behoben in 3915dcda9 |

**9.12., 01:40:** `origin/src` (V20m live) hineingeführt. Die wackelige Prüfung in `garten_zonen_gg` (Chip `aria-pressed` gleich nach
dem Klick gelesen, der Rahmen zeichnet die Werkzeugreihe aber erst im nächsten Animationsbild) wartet jetzt mit
`pg.wait_for_function(…, polling=200)` bis zu 20 s auf den neuen Zustand. Schlüssel `pav-gg-zonen-v1` in `core/save.js` eingetragen
(`// garten-zonen`). Der schnellere Abstand im Berater (`segDist`) bleibt draußen – der Maße-Test vergleicht bitgenau (siehe „Für den
Lead“). Vorher grün auf Actions: Lauf 47138961098 `garten_zonen` 25/25; `garten_zonen_gg` 10/10 in Lauf 47135755040, 9/10 in
47138961098 (eben diese Prüfung).

Bilder (Actions, alte Bedienung): Plan mit Sauna `a_plan_sauna.png`, nah an der Westgrenze `b_plan_nah.png`, Vogelblick
`c_vogel_sauna.jpg`, Laube `d_vogel_laube.jpg`, zu Fuß `e_fuss_sauna.jpg` und `e_fuss_sauna_boden.jpg`, gewähltes Teil
`f_plan_wahl.png` – im Artefakt `out` des Laufs, Ordner `garten_zonen/`. Mit Rahmen: `garten_zonen_gg/`.

**Mein Blick auf die Bilder** (gegen `docs/plans/garten_gestalten/1-plan.jpg`): im ganzen Garten liest sich das Feld gut – Grün hell,
Gelb deutlich, Rot an der Grenze zu Grün und Gelb kräftig. Nah herangeholt wirkte das Rot innen (Deckkraft 0,42) über hellem Gras
eher olivbraun als rot – jetzt 0,5. Im Vogelblick liegt das Feld sauber auf dem Gelände, Bäume und Bauten stehen darüber. Zu Fuß ist
es gut zu sehen, hohes Gras verdeckt es stellenweise.

## Bedienen

- Wer im Katalog (später: in der Bibliothek) ein Teil wählt, sieht sofort, wo es stehen darf: der Boden des Grundstücks ist **hellgrün,
  wo es passt**, **gelb, wo der Berater einen Hinweis hätte**, **rot, wo es nicht erlaubt ist**. Beim Ziehen eines Teils dasselbe für
  dieses Teil – es selbst steht sich dabei nicht im Weg. Die Farbe gilt für die **Mitte des Teils**: liegt sie auf Grün, passt es.
- Gerechnet wird mit den Regeln des Beraters, nichts ist nachgebaut: 3 m zur Grenze und was dort trotzdem stehen darf (Schuppen ohne
  Aufenthaltsraum, zusammen höchstens 9 m), Gewässerrandstreifen, Gebäude von heute, Wege, Bäume von heute, andere geplante Teile
  (Überschneidung, unter 1 m, Funkenflug), geplante Pflanzen und ihre späteren Kronen, Platz vor der Tür. Was der Berater zum Teil
  selbst sagt, egal wo es steht (Dachneigung, Ofen, Baugenehmigung im Außenbereich), färbt nichts – ebenso Tipps und Lob.
- **Im Plan** liegt das Bild unter den Umrissen und ist auch durch Baumkronen zu sehen; über Gebäuden von heute ist nichts. Am Zeiger
  steht der Grund in den Worten des Beraters („unter 3 m zur Grenze“, „auf dem Weg“, „Baum im Grundriss“, „überschneidet sich mit
  Bungalow“ …) – beim Setzen und Ziehen auch „hier passt es“.
- **Im Vogelblick und zu Fuß** liegt dasselbe Bild auf dem Gelände.
- **Legende** (klein): „hier passt es“, „Hinweis“, „nicht erlaubt“ – gibt es nur einen Grund, steht er dort („unter 3 m zur Grenze“).
- **Schalter „Platz-Finder“** (an, gemerkt): an = der Boden zeigt es auch für das gerade gewählte Teil. Aus = nur beim Setzen und
  Ziehen. Mit dem Rahmen sitzt der Schalter in dessen Werkzeug-Reihe, ohne Rahmen (alte Bedienung) vorn in der Legende.
- Vorlagen (Saunaplatz, Gemüsegarten …) haben ein Feld für die ganze Gruppe: jedes Teil muss passen.

## Wie gerechnet wird (`gbau/gb_zonen.js`, rein)

Für jede Zelle (0,5 m) des Grundstücks wird das Teil dort hingestellt und der Berater gefragt (`GBREGELN.check`). Eine Antwort kostet auf
dem echten Grundstück 40–120 µs, das Grundstück hat rund 7 100 Zellen – einfach alle fragen dauerte 0,3–0,5 s. Deshalb:

- **Zwei Schichten.** Die Schicht des Grundstücks (Grenze, Bach, Gebäude und Bäume von heute, Wege) hängt nur vom Teil und seiner Drehung
  ab und bleibt für den ganzen Besuch des Modus gemerkt (je Typ, Optionen, Drehung in 15°-Schritten). Die Schicht des Plans (andere
  geplante Teile, geplante Pflanzen) wird ohne Grundstück gefragt – das ist billig – und nur dort, wo ein anderes Teil oder eine Pflanze
  in Reichweite ist. Das Feld ist das Schlechtere von beiden.
- **Bemerkungen zum ganzen Plan** (heute: mehr als 9 m Gebäude an der Grenze) werden je Art von Stelle einmal mit allem gefragt.
- **Grob zuerst.** Erst jede vierte Zelle (2 m), dann Zelle für Zelle entlang jeder Grenze zwischen Grün, Rot und jeder Art von Gelb, und
  rund um jeden Baum, Weg, jedes Gebäude und geplante Teil. Eine einmal gefundene Grenze wird bis zum Ende verfolgt – sie stimmt auf
  die Zelle genau. Für kleine Teile (unter 2,2 m) auch entlang des Grundstücksrands und dichter an Wegen und Bäumen.
- **Der Berater bekommt nur, was in Reichweite ist:** die Gebäude, Bäume und Wege in der Nähe der Zelle und die Grenze, auf ein Fenster
  um sie zugeschnitten. Seine Antwort ist dort dieselbe (per Test gegen das ganze Grundstück gesichert), er misst nur weniger.
- **In Scheiben.** `GBZONEN.auftrag(…).schritt(ms)` rechnet ein paar Millisekunden je Bild weiter: das grobe Bild steht sofort, die
  Ränder werden in einem Augenblick scharf. Nichts blockiert die Seite.

**Annahmen** (heute wahr, per Einheitentest gegen den direkt gefragten Berater gesichert – ändert der Berater sich so, dass eine nicht
mehr stimmt, schlägt `viz3/test/unit/garten_zonen.test.mjs` fehl):

1. Keine Regel schaut zugleich auf das Grundstück und auf ein anderes geplantes Teil – außer den Bemerkungen zum ganzen Plan.
2. Keine Regel reicht weiter als 8 m (`REACH`) über den Umriss eines Teils hinaus (die weiteste heute: Funkenflug der Feuerstelle, 5 m;
   Grenzabstand hoher Hecken bis 5,5 m). Der Bach wird nicht beschnitten (er ist eine Funktion).
3. Bemerkungen zum ganzen Plan hängen vom Ort nur über das ab, was der Berater dort zum Teil selbst sagt.

**Lage im Plan:** das Bild liegt auf 0,05 Bildpunkte genau unter der Grenzlinie des Plans (`#topsvg`, dieselbe Neuzeichnung; per
Test). Farben im Bild nah herangeholt (Actions, `b_plan_nah.png`): Rot innen über Gras etwa RGB 186/115/59, im Entwurfsbild
`1-plan.jpg` 170/120/65 – so kräftig wie dort; Grün 141/183/87 gegen 130/174/84.

**Genauigkeit:** gemessen gegen den Berater, direkt und mit allem an jeder Zelle gefragt: gleich bis auf einzelne Zellen (unter 0,4 %,
im Test als Grenze). Was abweicht, sind ein Zelle breite Streifen zwischen zwei roten Flächen, die rot bleiben – nie Grün, wo der Berater
Rot sagt (höchstens zwei Zellen, im Test als Grenze). Innerhalb einer roten Fläche nennt das Feld den Grund der groben Zelle daneben; den
genauen Grund an einer Stelle gibt `GBZONEN.punkt` (so macht es der Zeiger im Plan und die Vorschau).

**Nicht im Feld:** das Gefälle unter einem Teich (das weiß nur das Gelände – `GBAU.recheck` hängt den Hinweis nach dem Setzen an);
Pflanzen als Teil, das gesetzt wird (ihr Berater ist `GPRULES`; offen).

## Aufbau

| Modul | Aufgabe |
|---|---|
| `gbau/gb_zonen.js` (GBZONEN, rein) | `feld(spec, items, site, x, { st = 0.5, ohne })` → `{ x0, y0, st, nx, ny, lv, grund, gruende, bau, innen, … }` (`lv[j * nx + i]`: 0 außerhalb, 1 passt, 2 Hinweis, 3 nicht erlaubt; j läuft nach Norden); `auftrag(…)` → `{ feld, fertig, schritt(ms) }`; `stufe(feld, x, y)` → `{ lv, text }`; `punkt(spec, items, site, x, px, py, { ohne })` → `{ lv, text, k, satz, alle, aussen }` (eine Stelle genau, mit der echten Drehung); `bild(feld, { f, weich })` → RGBA, Norden oben, weiche Ränder, nichts über Gebäuden von heute; `legende(feld)`; `vergiss()` |
| `gg/gg_zonen.js` (GGZONEN) | folgt dem Modus, Bild im Plan (ein Canvas unter `#topsvg`, über `SITEPLAN.hooks` auf den Boden gelegt), Netz auf dem Gelände, Legende mit Schalter, Grund am Zeiger; `zeige(spec \| id \| null)`, `stufe(typ, o, az, x, y, ohne?)` → `{ lv: 0 passt \| 1 Hinweis \| 2 nicht erlaubt, text, k, satz, aussen }`, `schalte(bool)`, `an`, `feld`, `zustand()` |
| `shell/css/gg_zonen.css` | Bild, Legende, Schalter, Zeiger-Schild (Klassen `gg-zonen-…`) |

`spec` = `{ typ, o, az }`, ein Katalog-Typ als Text oder `{ typ: 'v:<Vorlage>', az }`. `GGZONEN.stufe` zählt wie im gemeinsamen Auftrag
(0, 1, 2), das Feld wie im eigenen Auftrag (0 außerhalb, 1, 2, 3).

## Entscheidungen

- **Der Schalter schaltet nur das Feld für das gewählte Teil.** Beim Setzen und Ziehen färbt sich der Boden immer – so steht es im
  Auftrag, und das ist der Kern von Falkos Wunsch („beim Setzen und Schieben“). Wer es ganz aus haben will, bekäme das mit einer Zeile
  (`wunsch()` in `gg_zonen.js`: `if (!U.an) return null` an den Anfang).
- **Die Farbe gilt für die Mitte des Teils**, nicht für seinen Umriss – so steht es im Auftrag („what the adviser would say about this
  thing standing there“). Der rote Streifen an der Grenze ist deshalb breiter als 3 m: 3 m plus die halbe Tiefe des Teils.
- **Nach „Beenden“ ist alles weg**, auch die gemerkten Felder (`GBZONEN.vergiss()`); beim nächsten Mal wird neu gerechnet (in Scheiben).
- **Drehung in 15°-Schritten** für das Feld (wie im Auftrag); die Antwort an einer Stelle (`punkt`, `GGZONEN.stufe`) nimmt die echte Drehung.
- **Zu Fuß dreht sich das Feld mit der Vorschau:** die Drehung, nach der `griff` zuletzt mit `GGZONEN.stufe` gefragt hat (bis 0,4 s her),
  gilt für das Feld des gewählten Teils – ohne neue Schnittstelle.
- **Kurze Gründe** stehen in einer Tabelle je Schlüssel des Beraters (`KURZ` in `gb_zonen.js`); ein unbekannter Schlüssel bekommt den
  Satz des Beraters ohne den Namen davor und ohne das, was nach dem Gedankenstrich folgt. Trägt eine Bemerkung des Beraters künftig
  ein Feld `kurz`, gilt dieses.
- **Unbeleuchtetes Material** (`MeshBasicMaterial` mit dem Bild als Textur): ein kleines Shader-Programm beim ersten Zeigen, danach
  keines mehr; das Material bleibt bis „Beenden“, Netz und Textur gehen mit jedem Ausblenden.

## Kosten (gemessen)

Feld für das ganze Grundstück in node (Prozessorzeit, beste von sechs; nachgebautes Grundstück aus `viz3/site.json`: 48 Ecken, acht
Gebäude, 29 Bäume, Wege, Bach – 7 130 Zellen):

| Teil | Fragen an den Berater | Zeit |
|---|---|---|
| Gartenlaube | 2 050 | 44 ms |
| Saunahaus | 2 610 | 44 ms |
| Geräteschuppen (klein: Rand und Wege dichter) | 3 930 | 65 ms |
| Hochbeet | 3 430 | 42 ms |
| Feuerstelle | 3 050 | 74 ms |
| Vorlage Saunaplatz (vier Teile) | 2 960 | 239 ms |
| alle 7 130 Zellen einzeln (zum Vergleich, Laube) | 7 130 | 270–500 ms |

Nach einer Änderung am Plan (ein anderes Teil verschoben, die Schicht des Grundstücks bleibt): 9–30 ms bei 7 Teilen und 3 Pflanzen,
27–72 ms bei 20 Teilen und 12 Pflanzen (Vorlage: bis 170 ms) – im Modus in Scheiben von 5 ms je Bild. Dasselbe Feld ein zweites Mal:
unter 1 ms. Auf dem Testgrundstück von `gbau.test.mjs` (40 × 40 m): Sauna 15–25 ms.

Im Bild (gemessen auf Actions, Lauf 47127973228, Stufe „mittel“): das Netz hat 3 938 Dreiecke (ein Punkt je Meter, nur über dem
Grundstück) und kostet **zwei Zeichenaufrufe je Bild** – das Bild selbst und der Tiefen-Durchgang der Umgebungsverdeckung (N8AO, ab
Stufe „mittel“; bei „schnell“ einer); Gesamtbild im Test 1 966 → 1 968 Aufrufe. Eine Textur von 244 × 668 Bildpunkten (2 je Zelle).
**Zwei Shader-Programme beim ersten Zeigen** (190 → 192: das unbeleuchtete Material im Bild und seine Fassung im Durchgang der
Umgebungsverdeckung), danach keines mehr (zweites Teil: 192 → 192). Netz bauen 8 ms, Bild malen 6–34 ms. Das Bild neu malen: wenige Millisekunden, während
des Rechnens höchstens sechsmal je Sekunde. Ohne Feld kostet der Takt nichts als ein paar Vergleiche; vor dem Modus kehrt er sofort um.

## Testen

- `node --test viz3/test/unit/garten_zonen.test.mjs` (in `tools/check.sh`, zehn Tests): Sauna auf dem Testgrundstück (rot an der Grenze,
  grün in der Mitte, gelb im Gewässerrandstreifen, Schuppen darf an die Grenze, Tür zur Grenze nicht); schneller als 150 ms
  (Prozessorzeit, auch auf dem nachgebauten echten Grundstück) mit weit weniger Fragen als Zellen; **das Feld gegen den direkt gefragten
  Berater** (mit allem, an jeder bzw. jeder n-ten Zelle; leerer Plan und Plan mit sechs Teilen und drei Pflanzen); zugeschnittenes
  Grundstück = ganzes Grundstück; andere Teile und Pflanzen; die 9 m an der Grenze; eine Stelle genau; Vorlagen; Schritt für Schritt;
  das Bild (Farben, Norden oben, weiche Ränder, nichts über dem Bungalow) und die Legende.
- `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9072 --serve garten_zonen` (`viz3/extra/garten-zonen/tests.txt`, bei
  GitHub mit jedem Push ohne `[skip ci]`): nichts vor dem Modus; Sauna gewählt – Feld sofort grob, nach wenigen Bildern fertig; Bild
  rot 1 m innerhalb der Westgrenze, hellgrün, wo sie passt; das Bild liegt, wo die Kamera diese Punkte sieht (unter `#topsvg`); Legende
  und Schalter; Grund am Zeiger (echte Maus); `GGZONEN.stufe`; Vogelblick: Netz mit dem Bild als Textur, folgt dem Boden; ausblenden →
  weg; anderes Teil → kein neuer Shader; zu Fuß; gewähltes Teil (ohne sich selbst), anderes Teil im Weg; Schalter aus/an (gemerkt);
  gezogen; von Hand; Texturen je Shader; „Beenden“ → alles weg. Bilder in `out/garten_zonen/` (`a_plan_sauna.png`, `b_plan_nah.png`,
  `c_vogel_sauna.jpg`, `d_vogel_laube.jpg`, `e_fuss_sauna.jpg`, `f_plan_wahl.png`).

## Für den Lead

**Zusammenführen:** `feat/garten-zonen` enthält `origin/src` bis V20l (ac3439a8, mit dem Rahmen). Außerhalb meiner Dateien nur –
beides reine Anfügungen gegen `src`: ein Block in `viz3/src/modules.txt` (drei Zeilen nach `gbau/gb_modus.js`), eine Zeile in
`viz3/shell/parts.txt` (`css/gg_zonen.css` nach `css/gestalten.css`). `gbau/gb_3d.js` ist nicht angefasst.

**Neue `window`-Namen:** `GBZONEN` (rein, `gbau/gb_zonen.js`), `GGZONEN` (`gg/gg_zonen.js`). Takt: `KERN.tick(…, 'gg/gg_zonen')`.
DOM: `#ggzonen` (Legende), Klassen `gg-zonen-…`; ein `<canvas class="gg-zonen-bild">` vor `#topsvg`; Netz `name = 'gg-zonen'`.

**Seit V25a leise (23.12.2026, `natur-menue`):** Der Boden färbt sich beim Setzen und solange man zieht oder dreht und verblasst danach innerhalb von etwa einer
Sekunde, die Legende geht mit. Für das nur Gewählte zeigt er sich erst, wenn „Platz-Finder“ unter „Werkzeuge“ an ist (am Anfang aus). Im Vogelblick ist er
durchscheinender (`DECK` 0,66). `GGZONEN.ohne(fn)` macht ein Bild ohne die Farben.

**Gespeichert:** `pav-gg-zonen-v2` (vorher `-v1`, dort hieß „an“ etwas anderes) `{ v: 1, an: true | false }` – der Schalter. Das Modul meldet den Schlüssel selbst an
(`SAVE.key`, geprüft beim Lesen; `savefuzz` sieht ihn über `SAVE.keys()`). **Seit 9.12. auch in der Liste in `core/save.js`**
(markiert `// garten-zonen`, nach `pav-cockpit-v1`):

```js
  K('pav-gg-zonen-v1', 'Platz-Finder: Schalter', 'json', null, v => v === null || (obj(v) && v.v === 1 && typeof v.an === 'boolean')); // feat/garten-zonen (gg/gg_zonen.js)
```

**Rahmen `GG`** (Vertrag `docs/features/garten-gestalten.md` auf `feat/garten-rahmen`, V20l): angemeldet über `window.GGQ`:
`GG.werkzeug({ id: 'zonen', name: 'Platz-Finder', order: 30, an, schalte })` – der Schalter steht dann in `#ggwerk`, in allen drei
Ansichten. Gelesen werden `GG.on`, `GG.armiert` (`art: 'bau'`), `GG.sel` (`art: 'bau'`), gerufen `GG.neu()` nach dem Schalten. Mit
Rahmen zeigt die Legende keinen eigenen Schalter und steht als kleine Spalte **unten rechts im Bild** (`right:12px`, neben den
Eigenschaften `right:336px`, höchstens 150 bzw. 130 px breit) – oben unter der Leiste stand sie zuerst wie im Entwurfsbild, deckte
dort aber die Meldungen (`.toast`, Actions-Bild `b_gg_plan_gewaehlt.png`). Ohne Rahmen (`?gartenalt=1`, alte Tests): oben links, mit
Schalter. Im Rahmen geprüft: `garten_zonen_gg` 10/10 auf Actions (Lauf 47135755040, noch mit der Legende oben).
**Beobachtet im Rahmen (deine Dateien):** der Chip „Platz-Finder“ in `#ggwerk` überdeckt den rechten Rand der Quellenzeile `#geoattr`
(beide unten links/mittig über dem Hebel, Bild `b_gg_plan_gewaehlt.png`, Actions).

**Ereignisse:** gehört werden `gbau:geaendert` (der Plan hat sich geändert) und `gbau:zieht { id, x, y, az, ende }` (auch für Ziehen, das
nicht über `GBAU.ui.drag` läuft – Vogelblick); `GBAU.ui.arm`, `.drag`, `.sel` und `P.mode` liest der Takt je Bild.

**Für `griff`:** `GGZONEN.stufe(typ, o, az, x, y, ohne?)` → `{ lv: 0 | 1 | 2, text, k, satz, aussen }`; `ohne` = id des Teils, das
gerade bewegt wird. Fragt `griff` so mit der Drehung seiner Vorschau, dreht sich das Feld des gewählten Teils mit (15°-Schritte).

**`gbau/gb_regeln.js` – nicht übernommen (9.12.):** `segDist` mit `Math.sqrt` statt `Math.hypot` machte den Berater 10–25 % schneller
(Feld der Laube 44 → 35 ms, Vorlage Saunaplatz 239 → 126 ms), aber `viz3/test/unit/garten_masse.test.mjs` vergleicht seine Abstände
bitgenau mit denen des Beraters (`strictEqual`, Unterschied in der letzten Stelle: 1,3217184713348389 gegen …387) – deshalb gelassen.
Wer es will, ändert beide zusammen (oder der Test vergleicht auf 1e-9):

```diff
@@ function segDist(p, a, b) {
       l2 = ux * ux + uy * uy,
       t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / l2)) : 0;
-    return Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1]);
+    const dx = a[0] + ux * t - p[0],
+      dy = a[1] + uy * t - p[1];
+    return Math.sqrt(dx * dx + dy * dy);
   }
```

Und wer mag: ein Feld `kurz` an den Bemerkungen des Beraters (zwei, drei Worte) – dann entfällt meine Tabelle `KURZ`.

**ARCHITECTURE.md:** Abschnitt Module: `GBZONEN`, `GGZONEN`; gespeicherte Schlüssel: `pav-gg-zonen-v1`.

## Offen

- Pflanzen setzen (Berater `GPRULES`) hat noch kein Feld; das Gefälle für den Teich fehlt im Feld.
- Zu Fuß verdeckt hohes Gras das Bild auf dem Boden teilweise (siehe Bilder) – ob das so reicht, entscheidet der Blick darauf.
- Telefon: Legende und Zeiger-Schild sind für den Laptop gebaut.
