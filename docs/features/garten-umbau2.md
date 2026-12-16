# Garten gestalten – Umbauen vervollständigt (feat/garten-umbau2, Nacht 15./16.12.2026)

Auftrag: `docs/plans/auftraege/garten-umbau2.md`. Baut auf V20z auf (`docs/features/garten-umbau.md`).

## Stand

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Das Dach des Bungalows sieht aus wie das der Holzhütte | gebaut (im Gartenmodus aus den eigenen Dateien; überall mit dem Diff unten), Tests `garten_umbau`, `garten_umbau_dach` |
| 2 | Material des Umbaus in „Plan & Listen“: Materialliste, Projektliste, Gartenplan | in Arbeit |
| 3 | „Als Heute übernehmen“ für einen Umbau | offen |
| 4 | Garage und Carport umbauen, Gewächshaus sagt warum nicht | offen |

## Was neu ist

- **Das Dach des Bungalows trägt die Schindeln der Holzhütte.** Falko, 15.12.2026, auf die Frage, wie das Dach im geplanten Zustand
  aussehen soll: „Dach sieht aus wie die Holzhütte“. Bisher zeigte der Bungalow im Gartenmodus (Pavillon fertig) eine glatte helle
  Platte. Jetzt trägt er dieselben grünen Bitumenschindeln (Biberschwanz) wie das Holzhaus – dasselbe Material, die Reihen liegen
  waagerecht, die runden Enden zeigen zur Traufe. Das ist kein Umbau des Entwurfs: es steht in keinem Entwurf, kostet nichts und
  bleibt bei „Vorher“. In „Umbauen“ heißt „wie heute“ beim Dach: diese Schindeln.

## Entscheidungen

- **Heute und geplant dasselbe Dach.** Die Fotos vom 26.10.2026 zeigen auf dem Bungalow grüne Bitumenschindeln; das Modell malte
  sie für „heute“ als glatte grüne Fläche und für „geplant“ hell. Falkos Antwort gilt dem geplanten Zustand, passt aber genauso zu
  heute – der Diff für `garden/bungalow.js` legt die Schindeln deshalb in beiden Zuständen auf (kein Farbwechsel mehr).
- **Aus den eigenen Dateien erst mit dem Gartenmodus.** `GBUMBAU` legt die Schindeln beim ersten Start des Gartenmodus auf (Regel:
  vor dem Modus läuft nichts) und lässt sie danach liegen, wie die Änderungen eines Entwurfs. Vor dem ersten Start – im Spiel nach
  einem Neuladen – zeigt der Bungalow ohne den Diff noch die helle Platte. Mit dem Diff ist das Modell überall so gebaut, und
  `GBUMBAU` tut nichts mehr (es erkennt das Material der Hütte am Dach).

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_umbau.js` | Unter der Änderung des Entwurfs liegt der **Grundstand** eines Gebäudes (`STD`: Bungalow → Dach wie die Hütte, `MATS.shingle` aus `garden/site_base.js`); `ziel(k)` = Entwurf über Grundstand; `GBUMBAU.standard(an?)` (Tests, Bilder vorher/nachher); `fakten(k).grund`; nach einem Phasenwechsel trägt das neu gelesene Modell sofort wieder, was aufgelegt war |

Kosten: kein neues Shader-Programm (das Material der Hütte), kein Zeichenaufruf mehr (dasselbe Netz, anderes Material, eine Kopie
der Geometrie mit neuen Texturkoordinaten – einmalig beim Start des Modus, mit dem Lesen des Modells wenige Millisekunden).

## Geänderte Tests

- `viz3/test/garten_umbau.py`: eine Prüfung dazu (das Dach des Bungalows trägt das Material der Hütte, Reihen quer zum Gefälle, in
  keinem Entwurf, kostenlos); die Prüfung „Vorher“ verlangt zusätzlich, dass der Bungalow bei „Vorher“ die Schindeln behält. Keine
  Erwartung gelockert.

## Tests

- `viz3/test/garten_umbau.py` (17 Prüfungen).
- `viz3/test/garten_umbau_dach.py` (neu, Stufe „mittel“, Mittag): Bilder vorher | nachher in `out/garten_umbau_dach/` – Bungalow von
  zwei Seiten und von oben, Bungalow und Hütte zusammen, die Hütte allein, zu Fuß; Farbe des Dachs von oben, Programme, Zeichenaufrufe.
- Themenliste `viz3/extra/garten-umbau2/tests.txt`.

## Noch offen

- Schritte 2 bis 4 (siehe Stand).

## Für den Lead

### 1. `viz3/src/garden/bungalow.js` – das Dach des Bungalows wie die Holzhütte (überall, auch im Spiel)

Fertiger Diff: **`docs/features/garten-umbau2-bungalow.diff`** (`git apply docs/features/garten-umbau2-bungalow.diff`; besteht Lint
und Format). Inhalt:

- `ROOF = MATS.shingle` statt der glatten Platte mit `todayLook` (Import `todayLook` entfällt): das Material der Holzhütte, heute
  und geplant; kein neues Programm, dieselbe Zahl Netze (die Dachflächen bleiben ein Netz je Gebäude).
- `roofSlab(...)` um `slopeSlab(...)` für die fünf Dachplatten: Texturkoordinaten in Metern, u entlang der Traufe, v das Gefälle
  hinauf vom oberen Rand der Platte – so liegen die Schindelreihen waagerecht und treffen sich zwischen Platten nebeneinander
  (`slopeSlab` legt v quer: gut für Bretter, für Schindeln um 90° verdreht).
- Die schrägen Seiten des Giebelprismas (liegen unter den Platten, selbes Netz) bekommen v in Metern das Gefälle hinauf; die
  Giebeldreiecke bleiben, wie sie sind.

`GBUMBAU` erkennt das fertig gebaute Dach am Material und legt dann nichts mehr auf; die Tests `garten_umbau` und
`garten_umbau_dach` gelten für beide Fälle.

### 2. Zur Kenntnis: das Dach der Holzhütte selbst

`garden/holzhaus.js` legt seine Schindeln mit `slopeSlabX(…, MATS.shingle)` – dessen Texturkoordinaten haben v entlang der Traufe.
Nach dem Code laufen die Schindelreihen der Hütte deshalb das Gefälle hinauf statt quer dazu (bei 6° Neigung fällt es kaum auf).
Wenn gewünscht, derselbe Griff wie oben: nach dem `slopeSlabX` die Texturkoordinaten des Netzes mit u = y, v = x (das Dach steigt
nach +x) setzen. Nicht Teil dieses Auftrags, nicht getestet.
