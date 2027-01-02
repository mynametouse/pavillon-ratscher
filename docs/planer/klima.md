# Klima, Boden, passende Pflanzen, Grenzabstände (Paket D, `viz3/src/grund/klima/`)

```js
import { KLIMA } from '…/klima/klima.js';  import { BODEN } from '…/klima/boden.js';  import { PASST } from '…/klima/passt.js';  import { RECHT } from '…/klima/recht.js';
const klima = await KLIMA.hole(paket.ort);                       // { zone: '7b', tmin, frostfrei: ['04-22', '10-25'], regen, sonne, spaet, … }, auch ohne Netz
paket = KLIMA.trageEin(paket, klima);                            // Klima und Quellen ins Paket; KLIMA.saetze(klima) sagt es in Worten
const boden = await BODEN.vorschlag(paket.ort);                  // oder null; BODEN.FRAGEN stellen, BODEN.ausAntworten({ kneten, rollen, reiben }), BODEN.trageEin
const L = PASST.liste(arten, { klima, boden, licht: 'sonne' });  // [{ id, name, passt: 'ja' | 'knapp' | 'nein', warum, gruende, pflanze }], Passendes zuerst
RECHT.hinweise('HE', { ding: pflanze, abstand: 2.5 });           // [{ art, text, paragraf, link, von }], zuletzt immer „Hinweis, keine Zusage“
db = GPLANMODEL-Daten mit RECHT.regeln('HE') statt regeln.json   // dieselbe Form: der Berater rechnet mit dem Land des Grundstücks
```

Ansehen: `…/planer/probe/klima.html` (ein öffentlicher Garten je Land, `?ort=by`; `&netz=nein` nur mit der eingebauten Karte; `?lat=…&lon=…&hoehe=…&land=TH` überall).

| Modul | was es tut |
|---|---|
| `klima.js` `KLIMA` | Winterhärtezone, Frost, Regen, Sonne aus Open-Meteo (eine Anfrage) und der eingebauten Karte |
| `klima_karte.js` | die Karte (5 kB), geschrieben von `viz3/extra/planer-klima/karte.py` |
| `boden.js` `BODEN` | Vorschlag aus der Bodenkarte des Bundes (`karte/bodenkarte.js`, siehe [karte.md](karte.md)), sonst von SoilGrids; drei Fragen (Fingerprobe), was der Boden für den Garten heißt |
| `passt.js` `PASST` | Pflanze gegen Ort: Frost, Sommer, Blüte, Licht, Boden, pH, Wasser, Hitze, jeder Grund mit Satz |
| `arten_neu.js` `ARTENNEU` | 60 neue Arten in der ganzen Form von `pflanzen.json`; `mehr[id]`: giftig, heimisch, invasiv, trocken, hitze, `modell` |
| `arten_mehr.js` `ARTENMEHR` | nur Standortwerte für Arten, die der 3D-Garten zeichnen kann, `pflanzen.json` aber nicht kennt (17 von 58) |
| `recht.js` `RECHT` | Grenzabstände und Genehmigung je Land; Daten in `recht_pflanzen.js`, `recht_bauten.js`. Zahlen zum Rechnen: `hecke(land, h)`, `grenzbau(land)`, `nichtAnGrenze(…)`, `frei(land, ding, {…})` |
| `ortsrecht.js` `ORTSRECHT` | was der Berater im 3D-Garten sagt: liest `GRUNDSTUECK.ort.bundesland` bei jedem Aufruf (Hecke, Bau an der Grenze, Genehmigung, Pflanzdaten des Landes); im Ausland kein deutsches Recht |
| `standort.js` `STANDORT` | die Pflanzen des 3D-Gartens von seinem Platz aus: Urteil je Art, Reihenfolge, Hinweise des Beraters zu Frost und Boden, die 60 neuen Arten in den Daten, allgemeine Worte (`WORTE`) |
| `standort_regal.js` `STANDORTREGAL` | Kopf des Pflanzenregals (Klima, Boden, „Nur was passt“, die drei Fragen), das Zeichen auf jeder Karte, die Zeile bei der gewählten Pflanze |

`arten_neu.js` und `recht_*.js` sind groß (100, 70, 44 kB; gepackt 26, 13, 10). Der 3D-Garten braucht sie alle; eine andere Seite lädt sie erst, wenn jemand Pflanzen oder Hinweise sehen will (`await import(…)`).

**Im 3D-Garten** (`naht_klima.py`): Klima aus `paket.klima`, sonst aus der eingebauten Karte; im Ausland fragt das Regal Open-Meteo einmal und merkt sich die Antwort (`gp-<id>-klima-v1`). Boden aus `paket.boden` oder aus den drei Fragen (`gp-<id>-boden-v1`, bleibt beim Garten und in seiner Datei; in den Link kommt es erst, wenn `boden-v1` in `ABLAGE.WICHTIG` steht). Was niemand weiß, wird nicht beurteilt. Das Licht gehört zur Stelle, nicht zum Garten: darüber spricht nur der Berater, wenn die Pflanze steht.

## Wie genau ist das?

- **Karte:** Tageswerte von 385 Wetterstationen (Regen: 480), 1996–2025, auf Meereshöhe gerechnet, Raster 0,5° × 0,75°. Jede Station einmal weggelassen und aus den anderen vorhergesagt: kälteste Nacht ± 1,5 °C, letzter und erster Frost ± 9 und ± 8 Tage, Regen ± 12 %. In Senken und Talböden ist es kälter, das weiß die Karte nicht.
- **Open-Meteo** (ERA5) an 54 Stationen verglichen: Nächte 1,1 °C zu mild, Regen 6 % zu viel, Sonne 1,7-mal zu viel. `klima.js` rechnet das heraus. In Deutschland zählt die Mitte aus Dienst und Karte (kälteste Nacht ± 1,2 °C), die Sonne kommt aus den Mittelwerten des DWD.
- **Frost** heißt: unter 0 °C in 2 m Höhe. `spaet` ist der Tag, nach dem es nur noch in einem von zehn Jahren friert; `PASST` gibt für Tomate und Co. eine Woche dazu, weil es am Boden kälter wird (geschätzt).
- **Winterhart:** `ja` ab 3 °C Luft zwischen Frosthärte und kältester Nacht, `knapp` bis 3 °C darunter, sonst `nein`. Einjähriges wird nach frostfreien Tagen beurteilt (155).
- **Licht:** ab 6 Sonnenstunden im Sommer Sonne, 3 bis 6 Halbschatten, darunter Schatten; eine Stufe daneben `knapp`, zwei `nein`.
- **pH:** 0,5 daneben ist gut; zu sauer hilft Kalk (`knapp`), zu kalkhaltig ab 1 daneben `nein` (Moorbeet, Kübel). Bei SoilGrids strenger Abstand 0,6 mehr, weil geschätzt.
- `giftig: null` heißt „die Quelle sagt nichts“, nicht „harmlos“. Viele pH-Werte und einige Frosthärten der neuen Arten sind vorsichtig geschätzt (Feige, Fargesia, Glanzmispel, Zierkirsche, Zierapfel, Sommerflieder).

## Recht: was geprüft ist, was fehlt

Grenzabstände für Pflanzen: alle 16 Länder aus Gesetz oder Broschüre des Ministeriums (Saarland: Merkblätter zweier Gemeinden). Bremen, Hamburg und Mecklenburg-Vorpommern haben kein Nachbarrechtsgesetz (`kein: true`, `m: 0`); in Schleswig-Holstein zählt ein Drittel der Höhe (`anteil`).
Bauten: Gartenhaus, Garage und Abstandsflächen für alle 16 Länder. Offen sind in Hamburg Terrassendach, Zaun, Mauer, Pool, Aufschüttung und Pergola, im Saarland das Terrassendach; dort steht „noch nicht geprüft, bitte beim Bauamt fragen“. Nie eine Zahl raten.
Italien (`ort.land: 'IT'`): Kein deutsches Gesetz, gefragt wird bei der Gemeinde („Ufficio Tecnico“). Genannt werden nur die 3 m zwischen zwei Gebäuden aus Art. 873 Codice civile; für Bäume gilt Art. 892 (hohe 3 m, andere 1,5 m, Hecken, Sträucher und kleine Obstbäume 0,5 m), solange die Gemeinde nichts anderes vorschreibt, das rechnet der Berater noch nicht ([Text](https://www.studiotecnicopagliai.it/codice-civile-della-proprieta/), Abschrift).
Wo die amtliche Seite vom Programm nicht lesbar war, stammt die Zahl aus einer Abschrift (gesetze.co, haufe.de); die Quelle sagt es dann: „Abschrift (nicht amtlich)“. `unsicher` im Datensatz heißt: nicht am ganzen Gesetzestext geprüft, der Satz sagt es dazu.

## Quellen

| Quelle | Adresse | Lizenz |
|---|---|---|
| Open-Meteo, historisches Archiv (ERA5, Copernicus/ECMWF) | `archive-api.open-meteo.com/v1/archive` | CC BY 4.0, frei für nicht kommerzielle Nutzung; 107 kB je Ort |
| Tageswerte der Wetterstationen, NOAA GHCN-Daily (deutsche Werte vom DWD) | [registry.opendata.aws/noaa-ghcn](https://registry.opendata.aws/noaa-ghcn/) | CC0 1.0 |
| Sonnenscheindauer 1991–2020, 32 Stationen | [opendata.dwd.de](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/multi_annual/mean_91-20/) | CC BY 4.0 |
| Bodenübersichtskarte 1 : 200 000 (BGR), wie sie gelesen wird: [karte.md](karte.md#boden-die-bodenkarte-des-bundes) | `services.bgr.de/arcgis/rest/services/boden/buek200/MapServer/identify` | GeoNutzV |
| SoilGrids 2.0 (ISRIC), 250 m | `rest.isric.org/soilgrids/v2.0/properties/query` | CC BY 4.0, 5 Anfragen je Minute |
| Fingerprobe | [LfL Bayern](https://www.lfl.bayern.de/mam/cms07/zentrale_analytik/dateien/fingerprobe.pdf) | eigene Worte |
| Pflanzen | je Art in `quellen` (NC State Extension, RHS, BfN, Beratungsstellen) | eigene Worte |
| Gesetze | je Land in `quellen` | amtliche Werke (§ 5 UrhG) |

## Fallen

- Der Ort geht nur auf zwei Nachkommastellen (etwa 1 km) an die Dienste, an die Bodenkarte auf drei (100 m). `hoehe: 0` heißt „unbekannt“: Dann nimmt der Dienst seine eigene Höhe.
- **SoilGrids macht Pause:** Laut [ISRIC](https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_02.html) ist die REST-Schnittstelle abgeschaltet, ohne Termin. `BODEN.vorschlag` fragt ihn deshalb erst, wenn die Bodenkarte nichts weiß (Ausland, Stadtkern), und gibt sonst `null`; die drei Fragen gehen immer. Städte sind dort weiße Flecken, deshalb fragt es bis zu zweimal daneben.
- **Südlich des Äquators** rechnet `klima.js` mit einem um ein halbes Jahr gedrehten Kalender. Heraus kommen echte Daten: `frostfrei` geht dann über Neujahr (`['10-05', '04-28']`). Die Monate der Pflanzendaten meinen den Norden, darum vergleicht man sie mit `KLIMA.nord(klima)`; Tage ohne Frost gibt `KLIMA.frei(klima)`. Die Pflanzzeiten in den Texten der Arten sind noch die von hier.
- `WORTE` in `standort.js` ersetzt Sätze aus `pflanzen.json` und `gilden.json` wortgenau. Ändert der andere Garten einen davon, wird `planer_klima_standort.test.mjs` rot.
- Open-Meteo antwortet bei zu vielen Anfragen je Minute mit 429; `NETZ` wartet und versucht es einmal neu, danach kommt die Karte (`geschaetzt: true`, `hinweis`).
- **Im 3D-Garten** hängt das Recht an der Naht `viz3/planer/naht_klima.py`: Sie ersetzt die Thüringer Sätze in `gbau/gb_regeln.js`, `gb_linie.js`, `gb_masse.js`, `gb_zonen.js`, `gb_assistent.js`, `gb_ideen*.js`, `gplan/gplan.js`, `gplan_rules.js` und gibt dem Helfer der Ideen (`grund/grund_ideen.js`) das Bundesland mit.
- Wo ein Land den Abstand nach der Höhe staffelt, bekommt die Pflanze in den Daten eine eigene Kategorie wie `baum-stark-cm833` (nur Kleinbuchstaben, Ziffern, Striche: sonst lehnt `gplan_schema.js` die Daten ab).

## Testen

```bash
node --no-warnings --test viz3/test/unit/planer_klima*.test.mjs
bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_klima planer_klima_3d  # die Probeseite; der Berater im 3D-Garten in Bayern
bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_klima_pflanzen  # Regal, Bodenfragen, die 60 neuen Arten in 3D
```
