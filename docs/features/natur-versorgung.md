# Versorgung: Strom, Wasser, Wärme für den Garten (Kern, Leitungen, Stufen)

Falko, 22.12.2026, 23:32: „… wie bekommen die Gebäude Energie, Strom, Wärme, Wasser? … möglichst autark … Stufe für Stufe ausgebaut … von der Menüführung her übersichtlich“.
Auftrag: `docs/plans/auftraege/versorgung-gemeinsam.md`, Teil `versorgung`. Branch `feat/natur-versorgung`.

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
