# Garten gestalten – Umbauen vervollständigt (feat/garten-umbau2, Nacht 15./16.12.2026)

Auftrag: `docs/plans/auftraege/garten-umbau2.md`. Baut auf V20z auf (`docs/features/garten-umbau.md`).

## Stand

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Das Dach des Bungalows sieht aus wie das der Holzhütte | live (V21g im Gartenmodus, V21i überall: der Diff ist in `garden/bungalow.js` – `GBUMBAU` erkennt das Dach jetzt am Material und lässt es in Ruhe); Tests `garten_umbau`, `garten_umbau_dach` |
| 2 | Material des Umbaus in „Plan & Listen“: Materialliste, Maßplan, Projektliste, Gartenplan zum Drucken | gebaut, Tests `garten_umbau`, `unit/garten_umbau2` |
| 3 | „Als Heute übernehmen“ für einen Umbau | gebaut, grün (in diesem Browser; für andere Geräte mit dem Diff für `world/siteplan.js` – `GBBEST` von `bestand2` trägt in `site.heute.ding['bau:…']` nur „steht nicht“, kein Aussehen: das passt nicht ohne Änderung an dessen Dateien) |
| 4 | Garage und Carport umbauen, das Gewächshaus sagt, warum nicht | gebaut, grün |

Runde 16.12. ab 04:45: mit `src` (V21g–V21j) zusammengeführt; der rote Lauf auf 54c1aaa55 war nur die Programmzählung
(179 → 180: der Carport wurde erst nach dem Zählen zum ersten Mal gezeichnet) – jetzt werden beide Ansichten vor dem Zählen
gezeigt (180 → 180). Hier im Browser `garten_umbau` 44/44 auf e23fe5b51; Actions-Lauf 49712992091.
| 5 | Fenster und Türen | nicht hier – Agent `oeffnung` (Platz im Abschnitt: Reihenfolge 11,5 bleibt, seine Teile hängen sich davor oder dahinter) |

## Was neu ist

- **Das Dach des Bungalows trägt die Schindeln der Holzhütte.** Falko, 15.12.2026, auf die Frage, wie das Dach im geplanten Zustand
  aussehen soll: „Dach sieht aus wie die Holzhütte“. Bisher zeigte der Bungalow im Gartenmodus (Pavillon fertig) eine glatte helle
  Platte. Jetzt trägt er dieselben grünen Bitumenschindeln (Biberschwanz) wie das Holzhaus – dasselbe Material, die Reihen liegen
  waagerecht, die runden Enden zeigen zur Traufe. Das ist kein Umbau des Entwurfs: es steht in keinem Entwurf, kostet nichts und
  bleibt bei „Vorher“. In „Umbauen“ heißt „wie heute“ beim Dach: diese Schindeln.
- **Die Schindelreihen der Holzhütte liegen jetzt auch waagerecht.** Im Modell liefen sie das Gefälle hinauf (um 90° verdreht – bei
  6° Neigung fiel es kaum auf). Sonst sähen die beiden Dächer nebeneinander verschieden aus.
- **Das Material des Umbaus steht in „Plan & Listen“.**
  - *Holz- und Materialliste*: ein Block „Umbau am Bestand“ je umgebautem Gebäude – Farbe **in Litern** für die gemessene Fläche
    mit zwei Anstrichen, Grundierung, Zubehör; die Deckung **in m²** mit dem, was gerade sie braucht (Schindeln: Vordeckbahn,
    Pappstifte, Trauf- und Ortgangblech, Firstabdeckung, Kaltkleber · Dachpappe: zwei Lagen, Stifte, Kleber, Bleche · Stehfalz:
    Trennlage, Hafte, First- und Randbleche · Wellblech: Latten, Spenglerschrauben, First, Ortgang · Ziegel: Unterspannbahn,
    Konter- und Dachlatten, First- und Ortgangziegel, Traufblech, Sturmklammern · Gründach: wurzelfeste Bahn, Vliese, Dränmatte,
    Substrat, Sedum-Sprossen, Kiesleiste, Kiesstreifen); dazu Hinweise: gemessene Flächen und Längen, ob die Deckung zum Dach
    passt, ob die Sparren angesehen werden sollten, und **die alte Deckung** (was heute drauf liegt, m², Gewicht, wohin damit).
  - *Maßplan*: das umgebaute Gebäude ist braun umrandet, mit „Umbau“ unter dem Namen und einer Zeile „U“ in der Tabelle (was sich
    ändert, Flächen, Kosten). *Entwürfe im Vergleich* zählen den Umbau mit.
  - *Projekte*: je Gebäude zwei Projekte – **„Bungalow neu streichen (Schwedenrot)“** und **„Bungalow neu decken (Dachziegel)“** –
    mit Stand (Idee · geplant · gebaut), Jahr − / +, Kosten und Arbeitsstunden; sie stehen in „Steht 2026 an“ und in den
    Jahressummen. Oben zählt das Fenster „2 Umbauten“ getrennt von den Bauten.
  - *Jahres-Regler*: ein Gebäude trägt Farbe und Deckung ab dem Jahr seines Projekts; eine Idee gar nicht.
  - *Gartenplan zum Drucken*: Umrandung und Zeile im Plan, die Projekte unter ihren Jahren, das Material in der Liste, oben
    „2 Umbauten am Bestand“.
  - In „Umbauen“ selbst steht kurz, was es braucht („Dafür etwa 11,5 l Farbe für zwei Anstriche · Dachziegel für 54 m² Dach;
    Arbeit etwa 99 Std.“) und ein Knopf „Projekte“.
- **Dächer werden gemessen, wie der Regen sie trifft.** Der Bungalow hat 54 m² Dach, nicht 82: unter seinen Dachplatten liegt im
  Modell ein Giebelkörper, dessen Flächen bisher mitzählten – die Kosten einer neuen Deckung waren um die Hälfte zu hoch. Gemessen
  werden jetzt auch Traufe, First, Ortgang und die oberen Ränder von Pultdächern (für Bleche, Firstziegel, Ortgangziegel).
- **Eine Deckung muss zu jeder Dachfläche passen.** Der Bungalow hat vier: das Hauptdach mit 23° nach beiden Seiten, das Vordach
  am Anbau mit 10°, das Anbaudach mit 2°. Bisher entschied die mittlere Neigung (22°, Ziegel ohne Warnung). Jetzt: „Achtung:
  Dachziegel brauchen mindestens 22° – 13 m² dieses Dachs sind flacher.“
- **„Als Heute übernehmen“** steht in „Umbauen“, sobald der Entwurf ein Gebäude gestrichen oder neu gedeckt hat: „Sieht das
  Gebäude in echt schon so aus?“ Dann werden Farbe und Deckung der Stand von heute – in jedem Entwurf, bei „Vorher“, im Spiel und
  nach dem Neuladen; der Entwurf lässt seine Änderung los, die Projekte verschwinden aus der Liste, es kostet nichts mehr. Ein
  Schritt von „Rückgängig“ nimmt beides zurück. Ein Gebäude mit übernommenem Aussehen sagt es („Als Heute übernommen: Fassade
  Schwedenrot, Dach Dachziegel“) und hat „Zurück zum Grundstand“. Ein Entwurf kann darüber wieder anders streichen und decken.
- **Garage, Carport, Gewächshaus.**
  - *Garage* (Blech): **streichen** – sieben Farben (keine Holzlasuren), die Wände und beide Schiebetore; das Blech behält seine
    Rippen. Kein neues Dach: das flache Blechdach trägt die Solarmodule (steht so im Abschnitt). In der Liste: Metallschutzlack,
    Haftgrund für verzinktes Blech, ein Fünftel mehr Fläche für die Rippen.
  - *Carport*: das weiße **Gebälk streichen** (Pfosten, Pfetten, Sparren, Kopfbänder) und das **Dach neu decken**. Das Blech liegt
    heute ohne Schalung auf den Sparren: Schindeln, Dachpappe, Stehfalz und Gründach bekommen in der Liste zuerst eine
    Dachschalung (und kosten entsprechend mehr); bei 4° Neigung warnen Schindeln, Ziegel, Wellblech und Stehfalz.
  - *Gewächshaus*: der Abschnitt „Umbauen“ sagt, warum es nichts gibt – Glas in einem Rahmen aus Aluminium.

## Entscheidungen

- **Heute und geplant dasselbe Bungalow-Dach.** Die Fotos vom 26.10.2026 zeigen auf dem Bungalow grüne Bitumenschindeln; das Modell
  malte sie für „heute“ als glatte grüne Fläche und für „geplant“ hell. Falkos Antwort gilt dem geplanten Zustand, passt aber
  genauso zu heute – der Diff für `garden/bungalow.js` legt die Schindeln deshalb in beiden Zuständen auf (kein Farbwechsel mehr).
- **Aus den eigenen Dateien erst mit dem Gartenmodus.** `GBUMBAU` legt die Schindeln beim ersten Start des Gartenmodus auf (Regel:
  vor dem Modus läuft nichts) und lässt sie danach liegen, wie die Änderungen eines Entwurfs. Vor dem ersten Start – im Spiel nach
  einem Neuladen – zeigt der Bungalow ohne den Diff noch die helle Platte. Mit dem Diff ist das Modell überall so gebaut, und
  `GBUMBAU` tut nichts mehr (es erkennt am Dach das Material der Hütte in waagerechten Reihen).
- **Das Material der Hütte, nicht „Bitumenschindeln“ des Katalogs.** Heute sind beide dasselbe Material (`MATS.shingle`); ändert
  jemand das Katalog-Material, sähe der Bungalow sonst nicht mehr aus wie die Hütte.
- **Zwei Projekte je Gebäude** (Streichen, Decken) statt einem: es sind zwei Arbeiten, oft in verschiedenen Jahren. Jahr und Stand
  liegen neben der Änderung im Entwurf (`best.umbau[key]`: `fj`, `fs` für die Farbe, `dj`, `ds` für das Dach; fehlt: laufendes
  Jahr, geplant) – so gelten Rückgängig, Entwürfe, Kopie, Datei und Speichern ohne neuen Schlüssel.
- **Kosten bleiben die der V20z** (Farbe 6 € je m², Deckung zum Katalogpreis mit 8 % Verschnitt – der Katalogpreis meint die
  Deckung mit Unterlage oder Lattung); die Liste schlüsselt auf, was dafür zu kaufen ist. Neu nur: 15 € je m² für die Schalung am
  Carport. Der Umbau zählt als gekauft, auch „mit eigenem Holz“ – so bleibt die Summe der Projekte gleich der Summe oben in der
  Leiste (die Latten könnten aus eigenem Holz sein; das wäre eine Änderung in `gg_rahmen.js`).
- **Mengen – Faustwerte** (eigene Schätzung nach Herstellerangaben und Dachdecker-Regeln, keine Messung): Farbe 8 m² je Liter und
  Anstrich (Blech 10 m²), Grundierung 10 m²; Ziegel 10 je m² mit 5 % Bruch, Latten alle 34 cm (3 m je m²), Konterlatten 1,45 m je
  m², First- und Ortgangziegel 3 je m; Vordeck- und Unterspannbahn mit 10 % Überdeckung; Hafte 5 je m²; Spenglerschrauben 8 je m²;
  Substrat 8 cm; Sedum 80 g je m². Arbeit: Streichen 0,4 Std. je m², Decken mit Abnehmen der alten Deckung 0,5 (Pappe) bis 1,5
  (Ziegel) Std. je m². Steht so am Code (`gbau/gb_umbau_rein.js`).
- **Traufe, First, Ortgang** kommen aus den Dachflächen selbst: je Fläche ihre waagerechte Länge (Traufe) und zweimal ihre Länge
  im Gefälle (Ortgang); ein First, wo zwei Flächen auseinanderfallen und oben zusammentreffen; sonst ein oberer Rand
  (Wandanschluss, Pultfirst). Am Bungalow wird die Traufe damit etwas zu lang (22 statt rund 17 m: die Ostseite zählt ganz, obwohl
  ein Teil am Anbaudach endet) – für eine grobe Liste auf der sicheren Seite.
- **Die alte Deckung** je Gebäude nach den Fotos und Modellen: Bungalow, Holzhaus, Werkstatt Bitumenschindeln; Waschhaus
  Dachpappe; Garage und Carport Blech. Hinweis auf teerhaltige alte Pappe (gefährlicher Abfall) und den Abfallbetrieb des
  Landkreises; Blech zum Schrott.
- **„Als Heute übernehmen“ gehört dem Umbau-Modul, nicht `gb_bestand.js`.** `GBUMBAU` hält den übernommenen Stand selbst
  (`grund`, `grundState`) und speichert ihn in diesem Browser unter einem eigenen Schlüssel; `gb_bestand.js` blieb unberührt. Damit
  er wie die richtiggestellten Bäume mit dem veröffentlichten Grundstücksplan auf andere Geräte kommt, braucht
  `world/siteplan.js` drei Zeilen (Diff unten). Ein Plan ohne solche Angaben löscht nichts.
- **Garage: Zwilling des Blechmaterials statt Brettern.** Die Katalog-Fassaden sind Bretter; auf Wellblech wären sie gelogen. Der
  Zwilling hat dieselben Einstellungen und denselben Programmschlüssel wie `MAT.metal`, nur Farbe und Glanz anders (wie die
  grauen Holz-Zwillinge des Jahres-Reglers). Die Farbe multipliziert das Bild des Blechs, wie `garden/garage.js` die Garage von
  heute anmalt.
- **Carport: alles Weiße ist Gebälk.** Gestrichen wird jedes Netz im Carport, das das Weiß des Gebälks trägt und Schatten wirft –
  dazu gehört auch die kleine weiße Dachhaube des Wohnwagens darunter (0,4 m², man sieht sie unter dem Dach kaum).

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_umbau_rein.js` (rein) | `dachMasse(tris)` – ein Dach aus seinen Dreiecken: sichtbare Fläche, mittlere Neigung, Traufe, First, Ortgang, oberer Rand, Flächen mit eigener Neigung; `dachRat(id, neig, flaechen)` und `achtung(id, M)`; `material(M, c, key)` – Zeilen und Hinweise; `arbeit`; `jobs`, `mitJob` (Jahr, Stand); `text(L)`; `art(key)`, `farben(key)`, `HAUT`, `OHNE`, `was(key, c)`; `norm` lässt `fj`, `fs`, `dj`, `ds` durch und kennt Garage und Carport |
| `gbau/gb_umbau.js` | Grundstand unter dem Entwurf (`STD` eingebaut: Bungalow und Holzhaus; `HEUTE` übernommen, gespeichert `pav-gbumbau-heute-v1`); `ziel(k)` = Entwurf über Grundstand; `standard(an?)`, `grund(u)`, `grundState()`; `fakten(k)` mit `grund`, `heute`, `traufe`, `first`, `ortgang`, `pult`, `rand`, `flaechen`, `haut`, `ohneSchalung`; `liste(u)`, `listeText(u)`, `jobs(u, heute)`; Fassade je Art (Bretter, Blech, Gebälk), `lack()`; nach einem Phasenwechsel trägt das neu gelesene Modell sofort wieder, was aufgelegt war; `S` (gelesene Modelle, ms) |
| `gg/gg_umbau.js` | Abschnitt: Name der Haut („Fassade“, „Wände“, „Gebälk“), Farben je Gebäude, kurze Materialzeile, Knopf „Projekte“, „Als Heute übernehmen“, „Zurück zum Grundstand“, Gewächshaus-Hinweis; `GGUMBAU.uebernehme(key)`, `grundZurueck(key)` |
| `gbau/gb_projekte.js` | `jahre(…, { umbau })`: Zeilen `art: 'umbau'` unter den Dingen ihres Jahres, in den Summen, `umbauN`; Text |
| `gg/gg_projekte.js` | Zeilen der Umbau-Projekte (Stand-Chip, Jahr − / +, Zeigen wählt das Gebäude), Zählung „Umbauten“, Jahres-Regler legt den Umbau nach Jahr auf |
| `gg/gg_gartenplan.js` | Liste auch ohne geplante Dinge, wenn umgebaut wird; „n Umbauten am Bestand“ |
| `gbau/gb_modus.js` (markiert `// garten-umbau2`) | `listText`: Block „Umbau am Bestand“ vor dem Schlusshinweis, „Geplantes und Umbau zusammen“; `massplan`: Umrandung, „Umbau“, Zeile U, Legende, zwei CSS-Regeln; `draftSum`: Kosten und ein Teil je umgebautem Gebäude |

**Wie ein Dach gemessen wird** (`dachMasse`): Dreiecke, deren Normale um mehr als 0,3 steigt, schauen nach oben. Eine Fläche ist
verdeckt, wenn mindestens drei von vier Punkten auf ihr unter einer anderen liegen (bis 0,6 m darüber). Flächen in einer Ebene
sind eine Dachfläche; unter 0,6 m² oder schmaler als 0,5 m sind es Kanten oder Firstkappen und zählen nicht. Ergebnis am Modell
(Actions-Lauf 49669766238): Bungalow 53,9 m² (21,6 + 19,3 m² mit 23°, 6,0 m² mit 10°, 7,1 m² mit 2°; First 6,8 m), Holzhaus
15,4 m² (6°, kein First, oberer Rand 3,9 m), Waschhaus 6,6 m² (6°), Werkstatt 54,7 m² (zweimal 27,4 m² mit 25°, First 10,9 m).

**Kosten im Browser:** kein neues Shader-Programm (Bildtest: 177 vorher, 177 nachher; Garage und Carport gestrichen: gleich),
kein Netz mehr (124 vor und nach dem Auflegen bei Bungalow und Holzhaus). Das Lesen eines Gebäudes (Netze messen, Dach
vermessen) geschieht einmal je Bauphase – Zeiten siehe „Tests“. Vor dem Gartenmodus läuft nichts, außer wenn in diesem Browser
ein Aussehen als Heute übernommen ist (dann wird beim Laden dieses eine Gebäude gelesen).

## Geänderte Tests

- Nach dem Zusammenführen mit `src` (V21g–V21j): „noch nichts geplant“ heißt seit `klar` „0 €“ – die Prüfungen der Kosten-Leiste
  nehmen beides (`leer()`); nach dem Start des Szenarios öffnet der Test die Klapp-Abschnitte von `klar` (`GG.falt.setze`, geschützt).

- `viz3/test/garten_umbau.py`
  - **Erwartung angepasst – Dachfläche des Bungalows:** 48–60 m² statt 55–100 m². Grund: die neue Messung zählt das Giebelprisma
    unter den Dachplatten nicht mehr (53,9 statt 81,8 m²).
  - **Erwartung angepasst – Ziegel auf dem Bungalow:** der Text enthält jetzt „Achtung: Dachziegel brauchen mindestens 22° –
    13 m² dieses Dachs sind flacher“; vorher verlangte der Test, dass *kein* „Achtung“ erscheint. Grund: bisher entschied die
    mittlere Neigung; Anbau- und Vordach sind für Ziegel aber zu flach.
  - „Vorher“ verlangt zusätzlich, dass der Bungalow dabei die Schindeln behält. Sonst nur neue Prüfungen (29 → siehe „Tests“).
- `viz3/test/unit/garten_umbau.test.mjs`
  - **Erwartung angepasst:** `KEYS` sind sechs Gebäude (mit Garage und Carport) statt vier; `norm` lässt die Garage durch – die
    Prüfung „unbekanntes Gebäude fällt weg“ nimmt jetzt das Gewächshaus.
- Keine Erwartung wurde gelockert, um einen Test grün zu bekommen.

## Tests

- `viz3/test/unit/garten_umbau2.test.mjs` (neu, 8 Tests): Dach aus Dreiecken (Satteldach mit Körper darunter, Pultdach, zwei
  Platten in einer Ebene, Flachdach, Firstkappe); Jahr und Stand; Deckung je Dachfläche; Material je Deckung und Farbe; Projekte;
  Text der Liste; Garage, Carport, Gewächshaus.
- `viz3/test/garten_umbau.py` (44 Prüfungen, echte Maus): zu den 16 der V20z – Dach wie die Hütte, Reihen der Hütte, Dachkanten, Material kurz,
  Liste, Maßplan, Entwurfsvergleich, Projekte (Daten, Fenster, Stand- und Jahr-Klick), Jahres-Regler, Gartenplan, Rückgängig;
  Garage, Carport, Gewächshaus, Programme; „Als Heute übernehmen“ (Klick, Rückgängig/Wiederholen, Entwurf B und „Vorher“,
  Entwurf darüber, „Zurück zum Grundstand“, Neuladen außerhalb des Modus).
- `viz3/test/garten_umbau_dach.py` (neu, Stufe „mittel“, Mittag): Bilder vorher | nachher in `out/garten_umbau_dach/`.
- Themenliste `viz3/extra/garten-umbau2/tests.txt` (mit den Nachbarn `garten_listen`, `garten_listen_plan`, `garten_listen_jahr`,
  `garten_bestand`, `garten_richtig`, und `savefuzz` wegen des neuen Schlüssels).

## Noch offen

- **Fenster, Türen, Wände öffnen**: Agent `oeffnung`.
- Der übernommene Stand kommt erst mit dem Diff für `world/siteplan.js` auf andere Geräte; ohne ihn bleibt er in diesem Browser.
- Türblätter, weiße Leisten und Ecken behalten ihre Farbe (wie in V20z); die Unterseite einer Deckung zeigt dieselbe Textur.
- Die Garage von heute (Bauphase 0, im Spiel vor Phase 1) ist ein eigenes Modell ohne „Umbauen“; im Gartenmodus steht die
  Garage am Südende.
- Latten für Ziegel und Wellblech könnten aus eigenem Holz sein – die Summe „mit eigenem Holz“ rechnet sie als gekauft.
- Die Traufe mehrteiliger Dächer wird etwas zu lang geschätzt (siehe Entscheidungen).
- Im Jahres-Regler vergraut gestrichenes Holz der Gebäude von heute nicht (nur geplante Bauten tun das).

## Für den Lead

### 1. `viz3/src/garden/bungalow.js` – das Dach des Bungalows wie die Holzhütte – **erledigt (V21i)**

Der Diff ist angewandt (Datei `garten-umbau2-bungalow.diff` deshalb entfernt). Zur Erinnerung, was er tat:

- `ROOF = MATS.shingle` statt der glatten Platte mit `todayLook` (Import `todayLook` entfällt): das Material der Holzhütte, heute
  und geplant; kein neues Programm, dieselbe Zahl Netze (die Dachflächen bleiben ein Netz je Gebäude).
- `roofSlab(...)` um `slopeSlab(...)` für die fünf Dachplatten: Texturkoordinaten in Metern, u entlang der Traufe, v das Gefälle
  hinauf vom oberen Rand der Platte – so liegen die Schindelreihen waagerecht und treffen sich zwischen Platten nebeneinander
  (`slopeSlab` legt v quer: gut für Bretter, für Schindeln um 90° verdreht).
- Die schrägen Seiten des Giebelprismas (liegen unter den Platten, selbes Netz) bekommen v in Metern das Gefälle hinauf; die
  Giebeldreiecke bleiben, wie sie sind.

`GBUMBAU` erkennt das fertig gebaute Dach (Material der Hütte, Reihen waagerecht) und legt dann nichts mehr auf; die Tests
`garten_umbau` und `garten_umbau_dach` gelten für beide Fälle (der Bildtest meldet dann „built with shingles True“, vorher und
nachher sind dasselbe Bild).

### 2. `viz3/src/garden/holzhaus.js` – die Schindelreihen der Hütte waagerecht (überall)

Fertiger Diff: **`docs/features/garten-umbau2-holzhaus.diff`** (acht Zeilen um den einen `slopeSlabX(…, MATS.shingle)`; besteht
Lint und Format). Im Gartenmodus legt `GBUMBAU` die Reihen schon jetzt richtig; mit dem Diff auch im Spiel, und `GBUMBAU` lässt
die Hütte dann in Ruhe.

### 3. `viz3/src/world/siteplan.js` – das übernommene Aussehen im Grundstücksplan (für „Teilen“, andere Geräte)

Fertiger Diff: **`docs/features/garten-umbau2-siteplan.diff`** – `siteState()` nimmt `heute.umbau = GBUMBAU.grundState()` auf,
`applySite()` ruft `GBUMBAU.grund(h.umbau)`, wenn der Plan solche Angaben hat (ein Plan ohne löscht nichts). Ohne den Diff
funktioniert „Als Heute übernehmen“ in diesem Browser vollständig; `gg_umbau.js` ruft nach jeder Änderung `SITEPLAN.sichere()`
und nennt im Hinweis „Für andere Geräte: Menü → Teilen“ nur, wenn der Grundstücksplan das Aussehen wirklich trägt. Der Text in
„Teilen“ („… was im Garten von heute richtiggestellt ist (Bäume, Gebäude, Kleines)“) könnte dann „… und übernommene Umbauten“
ergänzen.

### 4. `viz3/src/core/save.js` – der neue Schlüssel (das Modul meldet ihn selbst an; die Zeile für die Liste dort)

```js
  K('pav-gbumbau-heute-v1', 'Garten gestalten: Umbau als Heute übernommen', 'json', null, obj); // gbau/gb_umbau.js
```

Inhalt: `{ v: 1, um: { bungalow: { farbe: 'rot', dach: 'ziegel' } } }`, beim Lesen durch `GBUMBAUREIN.norm` geprüft; `savefuzz`
steht in der Themenliste.

### 5. Sonst

- Keine neuen Module, keine neue CSS-Datei, kein neuer `window`-Name (neu an `GBUMBAU`: `standard`, `grund`, `grundState`,
  `liste`, `listeText`, `jobs`, `S`; an `GGUMBAU`: `uebernehme`, `grundZurueck`).
- `gbau/gb_modus.js`: drei markierte Stellen (`listText`, `draftSum`, `massplan`), alle über `window.GBUMBAU` mit Schutz – kein
  neuer Import.
- `gg/gg_rahmen.js` (nicht angefasst): `summe()` zählt den Umbau wie bisher über `GBUMBAUREIN.kosten(GBUMBAU.fakten(k), U[k])` –
  das stimmt weiter, auch für den Carport (die Schalung steckt über `fakten(k).ohneSchalung` in `kosten`).
- `gbau/gb_katalog.js`: nichts.
