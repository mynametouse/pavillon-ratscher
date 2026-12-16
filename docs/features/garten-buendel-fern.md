# Garten gestalten – kleine Dinge in der Ferne kosten keinen Zeichenaufruf (feat/garten-buendel-fern)

Block 3b „Zeichenaufrufe bündeln“ (16.12.2026 morgens), Auftrag `docs/plans/auftraege/garten-buendel-fern.md` (gemeinsamer Teil
`garten-buendel.md`). Falko, 15.12.: „Flüssiger und echter“ – auf seinem Laptop (Onboard-Grafik) kostet jeder Zeichenaufruf
Rechenzeit, bevor der Grafikchip etwas tut.

## Stand

- 16.12. 07:32 – erster Stand gepusht (Lauf 49735726373): Kleines nach Bildgröße, Türen und Säge zusammengefasst. Bei GitHub (mit den
  echten Modellen und Texturen der Vorschau) brachte das im Vogelblick 74 m nur rund 105 Aufrufe – lokal fehlten Bäume und Modelle, die
  kleinen Ersatzteile hatten den Gewinn aufgebläht. Seitdem lokal mit den Dateien der Vorschau gemessen (wie bei GitHub).
- 16.12. 08:10 – zweiter Stand: dazu das Innere geschlossener Häuser von heute aus der Ferne (unten 3). **Grün bei GitHub: Lauf
  49740935670** (acc2713ae, 08:26) – `garten_buendel_fern` 21/21 auf „mittel“ und „schnell“, alle Nachbarn grün (smoke, gartenbau,
  garten_flott, garten_tempo, garten_echt:mittel, garten_bestand, garten_bestand2, garten_heute, werkstatt_heute, leistung, fotoref,
  garten_innen_ein, garten_stile). Vogelblick 74 m: 927 → 747 Aufrufe (Gewinn 175), Plan 92 m: 1169 → 921 (Gewinn 244).
- 16.12. 09:10 – Lauf 49747188174 (6713bc054: FERN nimmt Radius und Mitte des Augenblicks) rot nur an zwei Programm-Prüfungen des
  eigenen Tests: die Zahl der Programme hängt davon ab, was eine Seite bis dahin geladen hat (Leute, Tiere, Wetter) – vorher 176,
  nachher 187 in diesem Lauf, in Lauf 49740935670 mit demselben FERN 176 = 176. Alle anderen Prüfungen (Gewinn 175/244, gleiches Bild,
  Klick, Tür, Säge, zu Fuß) und alle Nachbarn grün. Der Test vergleicht Programme jetzt im selben Start (FERN an, aus, wieder an).
- 16.12. 08:35 – Test robuster: beide Starts zeigen dieselbe Idee (der Ideengeber legt beim Laden manchmal anders); vorher/nachher über
  zwei Starts nur noch für den Garten von heute geprüft – in den Ansichten der Idee wachsen die Pflanzen des Planers je Start anders
  (Zufallsform), dort zählt FERN an/aus im selben Bild.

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

## Gemessen (bei GitHub, Lauf 49740935670, Stufe „mittel“, 1280 × 760, Testbrowser ohne Grafikkarte)

`viz3/test/garten_buendel_fern.py`: zwei Starts – `?nobuendelfern` (vorher) und ohne (nachher), Ansichten wie `viz3/test/aufrufe.py`,
beide um 13 Uhr Spielzeit. „Gewinn“ ohne die Leute, Tiere und Autos, die zwischen den beiden Starts weitergehen: FERN an/aus im selben
Bild + die Türen und die Säge vorher/nachher.

| Ansicht | Aufrufe Bild vorher → nachher | Gewinn (zusammengefasst + FERN) | Schattenpass | Programme | Geometrien |
|---|---|---|---|---|---|
| Garten von heute, Vogelblick 74 m | 927 → 747 | **175** (68 + 107) | 260 → 222 | 176 = 176 | 1061 → 968 |
| Garten von heute, Vogelblick 30 m | 778 → 666 | 106 (49 + 57) | 260 → 230 | 176 = 176 | 1064 → 987 |
| Idee (32 Dinge, 4 Pflanzen), Vogelblick 74 m | 1102 → 912 | **175** | 303 → 265 | 178 = 178 | 1234 → 1157 |
| Idee, Vogelblick 30 m | 944 → 833 | 106 | 303 → 273 | 178 = 178 | 1235 → 1159 |
| Idee im Plan (92 m) | 1169 → 921 | **244** (70 + 174) | 659 → 532 | 180 = 180 | 1308 → 1186 |
| zu Fuß im Garten | 857 → 805 (Türen 83 → 36, sonst gleich) | | | | |
| zu Fuß an der Werkstatt | 408 → 387 (Säge 38 → 22, sonst gleich) | | | | |

Auf „schnell“ (derselbe Lauf): Vogelblick 74 m 913 → 738 (Gewinn 173), Plan 92 m 1155 → 911 (244), zu Fuß im Garten 820 → 775.

- Zusammengefasst beim Laden: 116 Netze → 31 (19 Türen, Säge −12), 7–13 ms im Testbrowser. Ein Ziehen fasst nichts neu zusammen
  (nur beim Laden); FERN entscheidet beim Ziehen höchstens alle 0,4 s neu (die Kamera steht).
- Eine Entscheidung von FERN (alle ~1 250 Einträge der Liste): 0,1–1 ms im Testbrowser; sie läuft nur, wenn sich der Blick bewegt
  hat, die Auswahl wechselt oder alle 0,4 s.
- Im Vogelblick 74 m liegen rund 500 Einträge auf der Ebene von `CULL` (viele davon sind ohnehin unsichtbar: andere Bauphasen,
  Innenräume), 63 davon wegen Regel 3.
- Gleiches Bild: mittlere Abweichung der JPGs vorher/nachher (zwei Starts) 0,08–0,14 (von 255). Wo sie sich unterscheiden: Leute und
  Ziegen auf Ronalds Weide und am Hof, die Spuren der Tiere auf dem Rasen (je Start anders verstreut), leicht bewegte Schatten der
  Baumkronen. FERN allein (an/aus im selben Bild): 0,007–0,045, höchstens 8 Pixel mit mehr als 40 Stufen Abweichung – einzelne Pixel am
  Feldzaun an der Straße und an kleinen Teilen beim Bungalow (`*_diff_fern.jpg`; angesehen: `heute_vogel_74_*`, `heute_vogel_30_*`,
  `idee_plan_92_*`, Ausschnitt Feldzaun/Bungalow 3-fach vergrößert).

## Technik

- `CULL.update` (core/assets.js, markiert `// garten-buendel-fern`): in den Ansichten `orbit` und `top` ruft es `FERN.update(p)`;
  die Liste (`CULL.scan`: Netze unter 4 m, nicht instanziert) und die Ebene (Bit 29) bleiben die von `CULL`, der Eintrag hat jetzt
  `g` (leuchtet). Zu Fuß entscheidet `CULL` wie bisher (FERN setzt `CULL.last` zurück, damit es sofort neu entscheidet).
- Was auf der Ebene 29 liegt, fällt auch aus dem Schattenpass der Sonne (sein Schatten ist ebenso klein). Kommen Schattenwerfer
  zurück (näher heran, zu Fuß), fordert FERN eine neue Schattenkarte an (höchstens alle 0,7 s).
- Bildgröße: Radius ÷ Abstand × (halbe Höhe des Zeichenpuffers ÷ tan(halber Blickwinkel)) – Vogelblick 45°, Plan 30°. Radius und
  Mitte nimmt FERN bei jeder Entscheidung aus der Geometrie und Weltmatrix des Augenblicks (ein seit dem Scan skaliertes oder
  getauschtes Netz zählt so groß, wie es jetzt ist).
- Inneres (Regel 3): Grundrisse aus `GPLAN.site().buildings` (Schlüssel `bungalow`, `holzhaus`, `washhouse`, `garage`), je Eintrag
  einmal geprüft, solange sich die Gebäude nicht bewegen; ohne `GPLAN` gilt die Regel nicht (nichts wird ausgelassen).
- Zu Fuß ändert FERN nichts; zusammengefasst sind dort nur Türen und Säge (gemessen: alles andere gleich).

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
- Neue `window`-Namen für `docs/ARCHITECTURE.md`: `FERN` (render/fern.js), `FERNBUENDEL` (render/fern_buendel.js).
- `core/assets.js` (`CULL`, markiert `// garten-buendel-fern`): ein Kommentar über `CULL`, in `scan` das Feld `g` und der Radius nach
  `userData.fernR`, in `update` die Weiche für Vogelblick/Plan (`FERN.update`) und `FERN.aus()`. `buendel-schatten` liest `CULL.list`:
  Einträge haben jetzt zusätzlich `g`, `fx`, `top`, `heute`, `big`, `inS`, `inK` (von FERN gesetzt).
- Notbremse `?nobuendelfern`: FERN aus und nichts zusammengefasst (Türen, Säge wie vorher).
- Mit `buendel-plan` verträglich (Hinweis des Leads 08:50): FERN handelt nur an Einträgen von `CULL.list` (Ebenenmaske genau 1) – die
  Bündel der geplanten Dinge (GBBUENDEL, Ebenen 0+30) kommen dort nie hinein; Gruppen `gbau:*`, `userData.gbau` und Türen `gbau:…`
  sind zudem ausdrücklich ausgenommen; FERNBUENDEL fasst nur Türen von heute und die Säge zusammen. Die Regel „Inneres aus der Ferne“
  gilt nur für Gebäude von heute (`bldRoot` bungalow, holzhaus, washhouse, garage). Nicht geändert: `gg/gg_innen.js`,
  `gbau/gb_innen.js`, `gbau/gb_3d.js`, `garden/heute_reg.js`, `render/zmerge.js`, `garden/workshop.js` (die Türen und die Säge werden in
  `render/fern_buendel.js` direkt nach `zmerge` zusammengefasst – keine Hunks in diesen gemeinsamen Dateien).
