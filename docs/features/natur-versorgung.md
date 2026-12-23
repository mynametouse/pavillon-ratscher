# Versorgung: Strom, Wasser, Wärme für den Garten (Kern, Leitungen, Stufen)

> Seit V26 unter „Werkzeuge“: **Pflege und Technik: Versorgung** ([v26-praxis.md](v26-praxis.md)).

Falko, 22.12.2026, 23:32: „… wie bekommen die Gebäude Energie, Strom, Wärme, Wasser? … möglichst autark … Stufe für Stufe ausgebaut … von der Menüführung her übersichtlich“.
Auftrag: `docs/plans/auftraege/versorgung-gemeinsam.md`, Teil `versorgung`. Branch `feat/natur-versorgung`.

## Was neu ist

**Ein Knopf „Versorgung“ oben im Gartenplaner, eine Tafel links.** Sie fragt zwei Dinge: Wie oft bist du da (Tagesbesuch, Wochenende, Sommer, ganzes Jahr)? Wie viele? Darunter stehen Strom, Wasser und Wärme
mit einer klaren Antwort („reicht“, „reicht im Winter nicht“ …), einem Satz und zwölf Monatsbalken. „Was heute schon da ist“ lässt sich unten antippen und richtigstellen.

**Zehn Stufen, die aufeinander aufbauen:** Licht und Laden · ein warmer, sicherer Raum · Trinkwasser aus dem Brunnen · Kühlschrank und Pumpe von April bis September · warm duschen · Toilette und Abwasser ·
230 Volt in der Werkstatt · Wasser auch bei Frost · Dämmen · Strom auch im Dezember. Jede nennt Preis, was dann geht, was gekauft wird und unter „Warum?“, worauf es ankommt. „Einbauen“ stellt alles an passende
Stellen in den Entwurf und verlegt Kabel und Rohre, ein Schritt zurück nimmt die ganze Stufe wieder heraus. „Zuschauen“ zeigt den Einbau wie bei den Gebäuden.

**Und wenn du magst:** Garten gießen (Regenspeicher und Sprenger mitten in der größten freien Wiese), Mähroboter, Sauna mit Holzofen. Die Sauna kommt dorthin, wo der Berater nichts einzuwenden hat.

**Leitungen im Plan und im Vogelblick:** eine Farbe je Art, ein Puls zeigt die Richtung. Ein Klick sagt, was fließt, wie lang und wie dick die Leitung ist. „Zuschauen“ zeigt den Graben in sechs Schritten.
Wird ein Gerät verschoben, zieht die Leitung mit.

**Ein dunkler Januartag** läuft Stunde für Stunde ab: Sonne, Verbrauch, Akku und ein Satz dazu.

Alle Geräte stehen auch einzeln in der Bibliothek im Regal „Versorgung“. Mit allen zehn Stufen (ganzes Jahr, zwei Leute): Strom, Wasser und Wärme reichen in allen zwölf Monaten, Material rund 22 700 €.

## Technik

| Datei | Inhalt |
|---|---|
| `vs/vs_wetter.js`, `vs/vs_nutzung.js` | Wetter Stunde für Stunde, wer wann da ist und was er braucht |
| `vs/vs_kern.js` (VSKERN, rein) | Graph aus Dingen und Leitungen, Bedarf der Gebäude, zwölf Monate zu 30 Tagen, Tag, Prüfer, Weg einer Leitung (A* auf 0,5 m, vorhandene Gräben sind billiger) |
| `vs/vs_stufen.js` (VSSTUFEN, rein) | die Stufen und das „wenn du magst“, Größen aus dem Jahr selbst, höchstens zwei Speicher |
| `vs/vs_produkte.js`, `vs/vs_werk.js`, `vs/vs_graben.js`, `vs/vs_grund.js` | Preise über alle Gewerke, Bauplan eines Geräts, Graben, Platzhalter für fehlende Arten |
| `gbau/gb_mehr_versorgung.js` | Typ `leitung`, sammelt die Typen der drei Gewerke |
| `gg/gg_versorgung*.js`, `shell/css/gg_versorgung.css` | Tafel, Linien über dem Bild, Tag, Plätze |

Speicher im Browser: `pav-vs-v1` (Nutzung und was heute da ist). Gerechnet wird erst, wenn die Tafel offen ist oder ein Gerät im Entwurf steht.

**Entscheidungen und Annahmen**
- Gewohnt wird im Bungalow. Größe der heutigen Module, Station und Pumpe sind Annahmen, darum antippbar.
- PVGIS war von hier nicht erreichbar, darum die Raster des Deutschen Wetterdiensts.
- Ab 90 % in jedem Monat heißt es „reicht fast immer“: Für ein paar trübe Tage lohnt kein weiteres Feld.
- Steht ein Akku mit Rest da, während anderswo Strom fehlt, nennt der Tag die Orte, die nicht verbunden sind.
- „Strom auch im Dezember“ legt auch Kabel zu Pavillon und Holzhaus: Die kleine Station von heute wäre dort abends leer, während der große Speicher voll ist.
- Trinkwasserfilter: für Tagesbesuche nicht empfohlen, fünf Liter passen in einen Kanister. Wochenende und Sommer: der kleine Filter mit Membran (rund 600 €). Ganzes Jahr: dazu UV-Licht (rund 4100 €).
- Der Platz-Finder färbt für Geräte nichts ein, seine Regeln gelten Gebäuden.

## Kosten

Jahr rechnen etwa 35 ms, die Tafel mit allen Stufen etwa 90 bis 180 ms, eine Stufe einbauen 0,1 bis 1,1 s (Rechner ohne Grafikkarte). Keine neue Lampe, kein neues Shader-Programm. Linien sind ein SVG über dem Bild.

## Noch offen

- Leitungen liegen in 3D nicht als Körper im Boden, nur als Linie darüber und in „Zuschauen“.
- Der Kreis des Sprengers liegt im Vogelblick auch über Gebäuden.
- Mehrere Wohngebäude: Gerechnet wird mit dem Bungalow, bei Wasser und Wärme nicht mit zweien.
- Preise sind Materialpreise vom Dezember 2026, Handwerkerstunden fehlen.
- `VSWBAU` und `VSWWERK` heißen bei Wasser und Wärme gleich. Beide werden nur importiert, das stört nicht. Wer `window.VSWBAU` braucht, muss vorher umbenennen.

## Tests

- `viz3/test/unit/natur_versorgung.test.mjs` (7) · `viz3/test/garten_versorgung.py` (33) · dazu die der Gewerke. Liste für den Lauf: `viz3/extra/natur-versorgung/tests.txt`.
- **Geänderte Erwartungen** in `garten_aufbau`, `garten_werk`, `garten_bilder`, `garten_masse`, `gbau`: Eine Leitung hat keine Karte und keinen festen Umriss. Geräte haben feste Maße, ein Windrad darf bis 7 m hoch sein.

## Für den Lead

- Der Branch enthält `feat/natur-strom`, `-wasser` und `-waerme` (Stand 23.12., 03:10). Neuere Commits von Wasser und Wärme danach einzeln zusammenführen.
- Kleine Eingriffe, im Code mit `natur-versorgung` markiert: `gb_katalog`, `gb_mehr`, `gb_liste`, `gb_modus`, `gb_3d`, `gb_bau`, `gb_regeln`, `gb_werk_klein`, `gb_bilder`, `gg_ansicht`, `gg_bibliothek`, `gg_datei`,
  `gg_zonen`, `modules.txt`, `parts.txt`, `tools/garten/bilder.py`.
- Konflikte sind am ehesten in `modules.txt`, `parts.txt` und `gbau/bilder/index.json` zu erwarten: beide Seiten behalten.

## Schnittstellen (für `strom`, `wasser`, `waerme`)

**Eure Dateien** – sie stehen als einfache erste Fassung da, damit alles schon rechnet. Ab jetzt gehören sie euch, ersetzt alles darin:
`vs/vs_strom.js`, `vs/vs_wasser.js`, `vs/vs_waerme.js` und `vs/vs_produkte_strom.js`, `_wasser.js`, `_waerme.js`. Weitere Dateien `vs/vs_<gewerk>_*.js` in
`src/modules.txt` direkt **vor** eure Hauptdatei eintragen (`# natur-<gewerk>`). Sie stehen vor dem Katalog: nicht `GBKAT`, `GBBAU` oder `VSKERN` importieren; erlaubt sind
`GBFORM`, `VSWETTER`, `VSNUTZ` und eure eigenen Dateien. Was ihr aus dem Graphen braucht, kommt als Argument `N`.

**Was `VSTROM`, `VSWASSER`, `VSWAERME` herausgeben**

| Name | Bedeutung |
|---|---|
| `typen(H, FEST)` | Katalogeinträge (`kind: 'klein'`, `gruppe: 'Strom'` / `'Wasser'` / `'Wärme'`, `fest: FEST`) mit `vs` |
| `klein: { id: (K, T0, o, B) => … }`, `ganz: { … }` | Aufbau wie in `gb_mehr.js` beschrieben |
| `start(N, nutzung)` → `Z` | euer Zustand für einen Lauf (Akkustand, Tank …) |
| `rechne(Z, W, x)` | eine Stunde, siehe unten |
| `pruefe(N)` → `[{ lv: 1 \| 2, wo: id, text, warum }]` | 1 Hinweis, 2 geht so nicht oder ist gefährlich |
| `quer(N, netz, von, nach, laenge)` (Strom), `dn(…)` (Wasser, Wärme) | Querschnitt in mm² oder DN, einer der Werte in `VERSORGUNG.NETZ[netz].q` |

**`vs` eines Geräts:** `{ gewerk, art, anschl: [{ id, netz, p: [x, y, z], ein, max }] | o => […], w: { … } | o => ({ … }), produkte: ['key' …], zahl: { neig: [0, 90, 5] }, bedarf: […] | o => […], ok(o, r) }`.
`produkte` macht `o.produkt` (das erste ist die Vorgabe), `zahl` weitere Zahlen in `o`, Auswahlen gehen wie überall über `T.wahl`. `p` im eigenen Rahmen des Geräts.

**`art`** – daran erkennen sich die Gewerke und die Stufen (mehr dürft ihr dazunehmen):
Strom `modul` · `regler` · `speicher` · `station` (Powerstation) · `wechselrichter` · `verteiler` · `steckdose` · `licht` · `wind` · `wasserrad` · `maehroboter`;
Wasser `pumpe` · `druck` · `filter` · `uv` · `tank` · `regen` · `hahn` · `spuele` · `dusche` · `boiler` · `toilette` · `klaer` · `tropf` · `sprenger`;
Wärme `ofen` · `kessel` · `herd` · `kamin` · `lager` · `daemmung` · `speicher` · `melder`.

**Werte in `w`, die der Kern oder ein anderes Gewerk liest** (Einheit fest): Modul `wp`, `neig` · Speicher/Station `kwh`, `dod`, `eta`, `pv` (W), `ac` (W), `spitze` (W), `tragbar`, `leer` (W) ·
Pumpe `lh`, `W`, `anlauf`, `hand`, `frost` (true: läuft bei Frost) · Filter `lTag` · Tank `l` · Boiler `lTag` · Ofen `kw`, `eta`, `warmwasser` (Liter am Tag).

**`rechne(Z, W, x)`**: `W` = `VSWETTER.stunde` (`G`, `T`, `regen` …; Licht auf eine Fläche mit `VSWETTER.flaeche(W, neig, az)`).
`x` = `{ N, nutz, m, d, h, art, da (Köpfe), monat, stromDa (gab es zuletzt Strom), lasten, extra, waerme }`; `lasten` sind die Bedarfe dieser Stunde: Strom `{ ort, e, wh }`,
Wasser `{ ort, e, l }` (`e.netz` `kalt` / `trink` / `warm`), Wärme `{ ort, e, kwh }`. Reihenfolge: Wärme → Wasser → Strom.
Zurück: Strom `{ ernte, moeglich, bedarf, gedeckt (kWh), voll (0 … 1) }`; Wasser `{ bedarf, gedeckt, trink, trinkDa, warm, warmDa (l), strom: [{ ort, wh, name }] }`;
Wärme `{ kwh, gedeckt, holz (Rm), strom: […] }`. Was `strom` enthält, trägt danach der Akku.

**Graph `N`** (`VSKERN.netz(items, site, x)`): `knoten` (Map; Gebäude haben `haus: true`, `flaeche`, `umfang`, `wandH`, `key` oder `typ`, `o`; Geräte `gewerk`, `art`, `w`, `o`, `p`, `suedAz`, `im`
= Gebäude, in dem sie stehen), `kanten` (Leitungen), `inseln(['pv', 'dc12', 'dc48', 'ac230'])` (was zusammenhängt), `heute`, `wohnen`. Was heute da ist, hat Kennungen `h:module`,
`h:station`, `h:pumpe`, `h:filter`, `h:ofen`; Gebäude von heute `b:bungalow` …

**Liste und Preis:** `K.fl('Versorgung', '<Produktname> …', n, 'Stück' | 'm')`. Der Preis kommt aus `VSPROD.preis(Zeile)`: der längste passende Zeilenanfang aus `produkte[…].name` oder `material`.

**Bauanleitung („Zuschauen“, „Mitbauen“):** Teile beim Bauen mit `K.teil('Name')` benennen, `K.phase(1)` und `K.phase(2)` (zwei oder drei Phasen) setzen und am Typ sagen:
`vs.phasen: [[Name, Kurzname, Text mit 60 bis 430 Zeichen] …]`, `vs.schritte: [{ ph, titel, was, achten, fehler, sicher, werkzeug, material, leute, minuten, teile: ['Name' …], art, fest }]`
(mindestens vier Schritte, auch als Funktion `(o, B) => […]`). `vs/vs_werk.js` macht daraus den Werkplan. Eigene Griffe: `vs.werk(W, K, S)` wie in `gb_werk_klein.js`. Was über 25 kg wiegt oder
länger als 3 m ist, tragen zwei (`leute: 2`, das ist auch die Vorgabe). Vorlagen: die vier Beispielgeräte.

**Leitung:** Typ `leitung`, Optionen `f`, `netz`, `von`, `nach`, `q`, `weg`, `tief`, `hand` (`gbau/gb_mehr_versorgung.js`). Sie folgt ihren Geräten (`VSKERN.folge` in `GBAU.changed`).
`VSKERN.leitung(N, netz, von, nach)` gibt ein fertiges Ding für `GBAU.add`.

## Wetter

`vs/vs_wetter.js`: Monatswerte aus den 1-km-Rastern des Deutschen Wetterdiensts genau am Garten (1991–2020, gelesen am 23.12.2026): Strahlung 1056 kWh/m² im Jahr
(Dezember 16, Juli 161), Sonne 1533 Stunden, Januar −3,0 bis 2,2 °C, 788 mm Regen, 98 Frosttage. Ein Monat ist eine Folge aus sonnigen, gemischten und trüben Tagen, die trüben in
Strecken, weil ein Akku genau die überstehen muss. Annahmen stehen im Kopf der Datei.
