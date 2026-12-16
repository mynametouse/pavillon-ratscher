# Garten gestalten – kleine Dinge in der Ferne kosten keinen Zeichenaufruf (feat/garten-buendel-fern)

Block 3b „Zeichenaufrufe bündeln“ (16.12.2026 morgens), Auftrag `docs/plans/auftraege/garten-buendel-fern.md` (gemeinsamer Teil
`garten-buendel.md`). Falko, 15.12.: „Flüssiger und echter“ – auf seinem Laptop (Onboard-Grafik) kostet jeder Zeichenaufruf
Rechenzeit, bevor der Grafikchip etwas tut.

## Stand

- 16.12. 07:32 – erster Stand gepusht (Lauf 49735726373): Kleines nach Bildgröße, Türen und Säge zusammengefasst. Bei GitHub (mit den
  echten Modellen und Texturen der Vorschau) brachte das im Vogelblick 74 m nur rund 105 Aufrufe – lokal fehlten Bäume und Modelle, die
  kleinen Ersatzteile hatten den Gewinn aufgebläht. Seitdem lokal mit den Dateien der Vorschau gemessen (wie bei GitHub).
- 16.12. 08:10 – zweiter Stand: dazu das Innere geschlossener Häuser von heute aus der Ferne (unten 3); im Vogelblick 74 m 173 Aufrufe
  weniger, im Plan 244.

## Was neu ist

1. **Vogelblick und Plan zeichnen nicht mehr, was auf dem Bild kleiner als 1,5 Pixel (Radius) ist** (`render/fern.js` FERN,
   `render/fern_rein.js`). Bisher galt das (V17g, `CULL`) nur zu Fuß; „Garten gestalten“ lebt aber im Vogelblick (68–74 m) und im Plan
   (90 m über dem Garten). Im Vogelblick über den ganzen Garten fällt weg, was einen Radius unter 12 cm hat (Tasse, Scharnier, Führung
   der Säge, Schraube), im Plan unter 18 cm. Was leuchten kann (Lampen, helle Fenster), bleibt bis zu einem Viertel davon.
   Nie weggelassen: geplante Dinge (`gbau`, ihre Türen), Pflanzen des Planers, Helfer des Modus (`gg-*`), Bodenschatten (`echt`), das
   gewählte Ding von heute oder Gebäude von heute (ganz) und **von jedem Ding von heute sein größtes Teil** – jedes Ding von heute bleibt
   so aus jeder Entfernung sichtbar und anklickbar (der Klick in `gg/gg_bestand.js` trifft nur Gezeichnetes).
2. **Türen und der Kopf der Blockbandsäge je Material zusammengefasst** (`render/fern_buendel.js` FERNBUENDEL, einmal beim Laden
   direkt nach `render/zmerge.js`): `zmerge` lässt jede Tür und den Sägekopf aus (sie bewegen sich). Jetzt werden die Teile, die direkt
   unter derselben Gruppe einer Tür (Blatt, Rahmen einer Scheibe …) bzw. unter Sägekopf und Sägeeinheit hängen, je Material, Schatten,
   Reihenfolge, Bauphase, Variante und Sichtbarkeit zu einem Netz in der Gruppe – es dreht, schiebt und fährt mit wie die Teile.
   Das Material bleibt dasselbe Objekt (Jahreszeiten, Umbau), die Naben der Bandräder drehen sich weiter einzeln. Ein so
   zusammengefasstes Netz zählt für `CULL` und FERN so klein wie sein größtes Teil (`userData.fernR`): Griffe und Bänder eines Blatts
   fallen aus derselben Entfernung weg wie vorher jedes einzeln.
3. **Das Innere geschlossener Häuser von heute aus der Ferne** (Idee des Auftrags): Bungalow, Holzhaus, Waschhaus (und die alte Garage)
   – was ganz in ihrem Grundriss liegt (Grundriss aus `GPLAN.site()`, also auch verschoben im Entwurf) und nicht höher als 2,4 m über
   dem Boden reicht (Möbel, Regale, Schränke, Geschirr), wird nicht gezeichnet, solange der Blick draußen und mehr als **40 m** vom Haus
   ist und keine seiner Türen offen steht. Werkstatt (offener Anbau), Carport (offen) und Gewächshaus (Glas) bleiben ausgenommen.
   40 m statt der 20 m des Auftrags: im Vogelblick aus 30 m sieht man durch Fenster und Tür noch hinein.
4. Schalter `?nobuendelfern` schaltet alles ab (Notbremse, Vergleich); `?nocull` schaltet wie bisher `CULL` und damit auch FERN ab.

## Gemessen (lokal mit den Dateien der Vorschau, Stufe „mittel“, 1280 × 760, Testbrowser ohne Grafikkarte)

`viz3/test/garten_buendel_fern.py`: zwei Starts – `?nobuendelfern` (vorher) und ohne (nachher), Ansichten wie `viz3/test/aufrufe.py`,
beide um 13 Uhr Spielzeit. „Gewinn“ ohne die Leute, Tiere und Autos, die zwischen den beiden Starts weitergehen: FERN an/aus im selben
Bild + die Türen und die Säge vorher/nachher.

| Ansicht | Aufrufe Bild vorher → nachher | Gewinn (zusammengefasst + FERN) | Schattenpass | Programme | Geometrien |
|---|---|---|---|---|---|
| Garten von heute, Vogelblick 74 m | 921 → 754 | **173** (68 + 105) | 258 → 224 | 177 = 177 | 1063 → 974 |
| Garten von heute, Vogelblick 30 m | 771 → 672 | 106 (49 + 57) | 258 → 232 | 177 = 177 | 1064 → 992 |
| Idee (32 Dinge, 4 Pflanzen), Vogelblick 74 m | 1095 → 927 | **173** | 301 → 267 | 179 = 179 | 1234 → 1162 |
| Idee, Vogelblick 30 m | 936 → 838 | 106 | 301 → 275 | 179 = 179 | 1234 → 1163 |
| Idee im Plan (92 m) | 1166 → 925 | **244** (70 + 174) | 658 → 534 | 181 = 181 | 1307 → 1190 |
| zu Fuß im Garten | 851 → 811 (Türen 83 → 36) | | | | |
| zu Fuß an der Werkstatt | 401 → 393 (Säge 38 → 22) | | | | |

- Zusammengefasst beim Laden: 116 Netze → 31 (19 Türen, Säge −12), 7–13 ms im Testbrowser. Ein Ziehen fasst nichts neu zusammen
  (nur beim Laden); FERN entscheidet beim Ziehen höchstens alle 0,4 s neu (die Kamera steht).
- Eine Entscheidung von FERN (alle ~1 250 Einträge der Liste): 0,1–1 ms im Testbrowser; sie läuft nur, wenn sich der Blick bewegt
  hat, die Auswahl wechselt oder alle 0,4 s.
- Im Vogelblick 74 m liegen rund 500 Einträge auf der Ebene von `CULL` (viele davon sind ohnehin unsichtbar: andere Bauphasen,
  Innenräume), 63 davon wegen Regel 3.
- Gleiches Bild: mittlere Abweichung der JPGs vorher/nachher 0,07–0,17 (von 255). Wo sie sich unterscheiden: Leute und Ziegen auf
  Ronalds Weide und am Hof, die Spuren der Tiere auf dem Rasen (je Start anders verstreut), leicht bewegte Schatten der Baumkronen;
  sonst einzelne Pixel an Zaunpfosten und kleinen Teilen (Bilder `*_diff.jpg`; FERN allein im selben Bild: `*_diff_fern.jpg`).

## Technik

- `CULL.update` (core/assets.js, markiert `// garten-buendel-fern`): in den Ansichten `orbit` und `top` ruft es `FERN.update(p)`;
  die Liste (`CULL.scan`: Netze unter 4 m, nicht instanziert) und die Ebene (Bit 29) bleiben die von `CULL`, der Eintrag hat jetzt
  `g` (leuchtet). Zu Fuß entscheidet `CULL` wie bisher (FERN setzt `CULL.last` zurück, damit es sofort neu entscheidet).
- Was auf der Ebene 29 liegt, fällt auch aus dem Schattenpass der Sonne (sein Schatten ist ebenso klein). Kommen Schattenwerfer
  zurück (näher heran, zu Fuß), fordert FERN eine neue Schattenkarte an (höchstens alle 0,7 s).
- Bildgröße: Radius ÷ Abstand × (halbe Höhe des Zeichenpuffers ÷ tan(halber Blickwinkel)) – Vogelblick 45°, Plan 30°.

## Geänderte Tests

- keine (neu: `viz3/test/garten_buendel_fern.py`, `viz3/test/unit/garten_buendel_fern.test.mjs`).

## Noch offen

- Programme: mit FERN werden im Vogelblick einige Programme erst gebraucht, wenn man näher kommt (wie zu Fuß seit V17g) – die
  Vorbereitung beim Laden (`render/render.js` `compileShown`) übersetzt je Material eine Variante; eine weitere Variante (z. B. ein Teil
  ohne Schattenempfang) kann beim Heranzoomen einmal übersetzt werden. Lokal gleich viele Programme vorher und nachher.
- Die Bilder der Stil-Varianten (`gg/gg_stile.js`) übernehmen die Ebenen der Hauptkamera: Kleines, das FERN gerade auslässt, fehlt
  dort im Hintergrund (das geplante Ding selbst nie).
- „kombi“ (das Auto, 13 Aufrufe im Vogelblick) ist ein Fahrzeug – nicht zusammengefasst.

## Tests

- `viz3/test/garten_buendel_fern.py` (`:mittel`, `:schnell`), Nachbarn in `viz3/extra/garten-buendel-fern/tests.txt`.

## Für den Lead

- `modules.txt`: drei Zeilen unter `# feat/garten-buendel-fern` direkt nach `render/zmerge.js` (im Zweig enthalten).
