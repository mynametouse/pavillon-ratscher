# Garten gestalten – kleine Dinge in der Ferne kosten keinen Zeichenaufruf (feat/garten-buendel-fern)

Block 3b „Zeichenaufrufe bündeln“ (16.12.2026 morgens), Auftrag `docs/plans/auftraege/garten-buendel-fern.md` (gemeinsamer Teil
`garten-buendel.md`). Falko, 15.12.: „Flüssiger und echter“ – auf seinem Laptop (Onboard-Grafik) kostet jeder Zeichenaufruf
Rechenzeit, bevor der Grafikchip etwas tut.

## Stand

- 16.12. 07:30 – erster vollständiger Stand gepusht (Lauf bei GitHub: siehe unten „Tests“): Kleines nach Bildgröße in Vogelblick und
  Plan, Türen und Blockbandsäge je Material zusammengefasst; lokal auf „mittel“ gemessen (Tabelle unten).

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
   Das Material bleibt dasselbe Objekt (Jahreszeiten, Umbau), die Naben der Bandräder drehen sich weiter einzeln.
3. Schalter `?nobuendelfern` schaltet beides ab (Notbremse, Vergleich); `?nocull` schaltet wie bisher `CULL` und damit auch FERN ab.

## Gemessen (lokal, Stufe „mittel“, 1280 × 760, Testbrowser ohne Grafikkarte)

`viz3/test/garten_buendel_fern.py`: zwei Starts – `?nobuendelfern` (vorher) und ohne (nachher), Ansichten wie `viz3/test/aufrufe.py`.

| Ansicht | Aufrufe Bild vorher → nachher | Schattenpass | Programme | Geometrien |
|---|---|---|---|---|
| Garten von heute, Vogelblick 74 m | 922 → 770 (−152) | 237 → 206 | 141 = 141 | 1072 → 933 |
| Garten von heute, Vogelblick 30 m | 693 → 632 | 237 → 212 | 141 = 141 | 1072 → 950 |
| Idee (32 Dinge, 4 Pflanzen), Vogelblick 74 m | 1094 → 945 (−149) | 273 → 242 | 144 = 144 | 1243 → 1120 |
| Idee, Vogelblick 30 m | 859 → 797 | 273 → 248 | 144 = 144 | 1243 → 1120 |
| Idee im Plan (92 m) | 1171 → 940 (−231) | 547 → 435 | 146 = 146 | 1311 → 1144 |
| zu Fuß im Garten | 750 → 706 (Türen 81 → 36) | 232 → 225 | | |
| zu Fuß an der Werkstatt | 349 → 330 (Säge 38 → 22) | 220 → 203 | | |

- Zusammengefasst beim Laden: 116 Netze → 31 (19 Türen, Säge −12), 6,7 ms. Ein Ziehen fasst nichts neu zusammen (nur beim Laden).
- Eine Entscheidung von FERN (alle ~1 300 Einträge der Liste): 0,1–1,3 ms im Testbrowser; sie läuft nur, wenn sich der Blick bewegt
  hat, die Auswahl wechselt oder alle 0,4 s.
- Gleiches Bild: mittlere Abweichung der JPGs 0,09–0,18 (von 255). Wo sie sich unterscheiden: Ziegen und Leute auf Ronalds Weide und
  am Hof laufen zwischen den beiden Starts weiter; sonst einzelne Pixel an Zaunpfosten und kleinen Teilen (Bilder `*_diff.jpg`).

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

- Möbel in geschlossenen Häusern aus der Ferne (Idee des Auftrags) nicht umgesetzt: im Vogelblick sind es nur ~9 Aufrufe
  (`stil:bungalow`, `stil:atelier`; „kombi“ ist das Auto).

## Tests

- `viz3/test/garten_buendel_fern.py` (`:mittel`, `:schnell`), Nachbarn in `viz3/extra/garten-buendel-fern/tests.txt`.

## Für den Lead

- `modules.txt`: drei Zeilen unter `# feat/garten-buendel-fern` direkt nach `render/zmerge.js` (im Zweig enthalten).
