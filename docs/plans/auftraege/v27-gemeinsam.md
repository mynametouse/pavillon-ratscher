# V27: Der Bestand stimmt, und der Garten trägt sich selbst (23.12.2026, ab 17:45)

Für alle Helfer dieser Runde (Lead: Straßen-Chat). Lies bis „Wer macht was“, dann deinen Abschnitt und die Verträge. Die Regeln aus `natur-gemeinsam.md` (Rules, binding), `v25-gemeinsam.md` („Arbeitsweise“) und
`v26-gemeinsam.md` („Stand und Ablauf“) gelten weiter, Abweichungen stehen hier.

## Falkos Worte (23.12.2026, 17:33)

„Ach ja, noch eine kleine Ergänzung. Also ich möchte auch **bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken.** Und genau, auch die **Gebäude auf den Nachbargrundstücken möchte ich bewegen können.
Die müssen nicht so ausgefeilt sein, die Bewegungen, aber zumindest minimale Korrekturen.** Und **Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen.** Das hat jetzt weniger was mit Pflanzen zu tun,
sondern dem Bestand eben einfach mal zu setzen. Übrigens möchte ich auch, dass du nochmal **aus Waldgartenperspektive** drüber schaust und **aus Ökosystemperspektive, wie die Pflanzen untereinander interagieren, ein Ökosystem bilden können,
sich nicht gegenseitig irgendwie Nährstoffe wegnehmen, sondern im Gegenteil Nährstoffe zuführen, gegebenenfalls Schatten spenden, Sonne erreichen, beziehungsweise Sonne bekommen, sich gegenseitig fördern, auch was zum Beispiel Insekten angeht
und sonstige Tiere**, die halt in dem Gartenökosystem sich wohlfühlen sollen und letztendlich auch wie im Waldgartenprinzip als **essbar** häufig nutzbar sein sollen. Also ich möchte mich auch **von dem Garten ernähren können** und er soll sich
möglichst **mit wenig Aufwand aber selbst erhalten** können. Das sind jetzt mehrere verschiedene Ansprüche, die du bitte übernimmst. Danke. Und bitte beeil dich, **bring die nächste Version aber erstmal online**. Danke.“

Weiter gültig: Ausgangspunkt ist der Garten von **heute** mit der Garage · echt aussehen und flüssig laufen · einfach, übersichtlich, kein Menü im Weg, nicht überladen · organisch statt gerade · Laptop, kein Handy · höchstens zehn Werkzeuge,
eine Karte je Art (V26 nicht wieder auflösen).

## Zwei Schritte

- **V27a „Der Bestand stimmt“ – heute Abend.** `ferne`, `nachbarn`, `arten`, dazu `menue` (Regal) und `haerte` (prüft). **Erster fertiger Stand 18:40, Schluss 19:00.** `zusammen` mischt um 18:40 und 19:00, dann Prüfung und online.
- **V27b „Waldgarten“ – beginnt gleichzeitig.** `wissen`, `netz`, `insel`, `fenster`. Erster fertiger Stand 20:30, Schluss 21:15.

Fertig heißt wie in V26: committet, Einheitentests und Lint grün, im Browser auf GitHub gesehen, Zeile auf deiner Tafel (`/home/claude/natur/tafel/<name>.md`): **`FERTIG für V27a: <commit> (Lauf <nr>) – <ein Satz>`**. Lieber eines vollendet als drei halb.

- Grundlage: `feat/natur-v27` (= `src` a171436a0, Programm von V26). In deinem Ordner: `git checkout -B feat/natur-<name> feat/natur-v27` (alte eigene Commits, die nicht in V26 sind, bleiben auf dem Zweig von GitHub liegen).
- Läufe nur mit `bash /home/claude/natur/schub.sh`, höchstens fünf Themen. Vorher ohne Browser prüfen: `viz3/test/nachbau/lauf.mjs` startet das ganze Programm in 20 Sekunden in node (`python3 viz3/build.py --fast` davor).
  Muster für einen kleinen eigenen Test: `viz3/test/nachbau/tueren.mjs`.
- Fremde Dateien: kleine Haken, markiert `// v27-<name>`. `docs/CHANGELOG.md`, `docs/PARALLEL.md`, `src`, `live`, `kern/*`, `.github/` nicht anfassen. Keine weiteren Agenten, kein WebFetch (WebSearch darf `wissen`), Falko nicht fragen.
- Keine Flurstücksnummern oder -grenzen in Code, Tests, Protokollen. Gebäude der Nachbarn heißen nach dem, was sie sind („Huberts Werkstatt“, „lange Scheune“), nie nach Kennungen.
- Alles, was gespeichert wird, liegt im Grundstücksplan (`site.heute`, `world/siteplan.js`, wird mit „Teilen“ veröffentlicht). Ein Stand ohne deine Einträge lädt wie bisher, einer mit ihnen lädt in V26 ohne Fehler (unbekannte Einträge werden dort übergangen).
- Nichts davon kostet vor der ersten Benutzung Zeit: kein längerer Start, kein Zeichenaufruf mehr im Garten von heute (`GAME.R.info.render.calls` vorher und nachher nennen).

## Wer macht was

| Name | Aufgabe | Eigene Dateien |
|---|---|---|
| `ferne` | Jeder Baum und Strauch von heute, den man sieht, lässt sich wählen, umsetzen, in der Größe anpassen, wegnehmen – in allen drei Ansichten | `gbau/gb_fernbaum.js` (neu), `gbau/gb_bestand.js`, `gg/gg_bestand.js` (Treffen, Ziehen) |
| `nachbarn` | Die Gebäude der Nachbarn und die Häuser ringsum lassen sich verschieben, drehen, wegnehmen | `garden/hof_hubert.js`, `garden/ronald.js`, `garden/heute_reg.js`, `gbau/gb_fernhaus.js` (neu) |
| `arten` | Bäume und Sträucher aller Art als „steht schon da“ setzen, überall, viele hintereinander | `gbau/gb_bestand_rein.js` (ARTEN), `gbau/gb_baumart*.js` (neu), `gg/gg_bestand.js` (setzeBaum, regal) |
| `menue` | Regal „Heute“: „Baum, der schon da steht“ als eine Karte mit Arten; „Nachbarn“; Suche; Luftbild-Leiste | `gg/gg_familie*.js`, `gg/gg_ordnung.js`, `gg_bibliothek.js`, `gg_luftbild.js` (Leiste) |
| `haerte` | Prüft V27a wie ein Fremder: alte Entwürfe, Rückgängig, Neuladen, Zufall, echte Bilder | `viz3/test/nachbau/*`, `viz3/test/v25_haerte.py` |
| `zusammen` | Mischen, gemeinsamer Lauf, `docs/features/natur-v27.md` | Ordner `/home/claude/natur/v27` |
| `wissen` | Was jede Pflanze gibt und braucht; Beziehungen; neue essbare Arten; Quellen | `viz3/extra/waldgarten/` (neu), `viz3/extra/pflanzen/dist/gartenplaner/pflanzen.json` |
| `netz` | Rechnet, wie die Pflanzen eines Gartens zusammenleben, was man davon isst, wer davon lebt | `gplan/gp_waldgarten*.js` (neu, rein) |
| `insel` | Pflanzinseln, ein fertiger Waldgarten auf diesem Grundstück, alle fertigen Gärten aus dieser Sicht durchgesehen | `gbau/gb_ideen_gaerten.js`, `gb_szenen_daten.js`, `gilden.json`, Stile |
| `fenster` | Das Fenster „Waldgarten“, Linien im Bild, Lücken füllen | `gg/gg_waldgarten*.js` (neu) |

---

# V27a – Verträge

**Der Grundsatz:** Was hier geändert wird, ist keine Änderung am Entwurf, sondern sagt, **wie es heute wirklich ist**. Es gilt in jedem Entwurf, bei „Heute“, im Spiel, für Berater und Sonnenkarte; ein Schritt „Rückgängig“; „Zurück zum Grundstand“;
„Steht nicht (mehr)“ / „Steht doch“. Dieselben Wörter und Knöpfe wie bei den Bäumen im eigenen Garten (`gg/gg_bestand.js` baumHtml, dingHtml), nichts Zweites daneben.

**Nummern der Bäume** (für `GBBEST.baum(idx)`, `GG.waehle('baum', idx)`, Schlüssel `'b:' + idx`):
`0 … n0−1` die Bäume der Grundstücksliste, `n0 …` ergänzte (wie bisher), **`1000000 + i`** ein gemessener Baum der Umgebung (`RATSCHER.treeRecs[i]`), **`2000000 + i`** ein Strauch von heute (`STRAUCHREG[i]`: Hecken am Rand, Ufergebüsch).
Alle Funktionen von `GBBEST` für Bäume (`baum`, `baumOrt`, `baumGroesse`, `baumFehlt`, `baumBand`, `baumProbe`, `korrekturen`, `grund`, `grundState`) nehmen jede dieser Nummern; die Oberfläche muss den Unterschied nicht kennen. `GBBEST.baum` gibt zusätzlich `wo: 'garten' | 'nachbar' | 'umgebung'`.

**Gespeichert** in derselben Liste `site.heute.baum`: `['fern', x0, y0, dx, dy, h, r, weg]` und `['strauch', x0, y0, dx, dy, h, r, weg]` (0: wie gemessen); benannt nach dem gemessenen Platz (x0, y0), nicht nach der Nummer.
Ergänzte Bäume wie bisher `['neu', id, x, y, art, h, r]`, `art` darf jetzt jede Art von `GBBESTREIN.ARTEN` sein, bis zu 400 Stück, überall innerhalb von 400 m. Dinge: `site.heute.ding['nb-…'] = { dx, dy, da, weg }` für die nahen Gebäude der Nachbarn,
`site.heute.ding['haus:' + n] = { dx, dy, da, weg }` für die Häuser ringsum.

**Treffen:** `GGBEST.treffer(e)` (bisher `getroffen`) gibt in Vogelblick **und zu Fuß** `{ art, id }` für das, was unter dem Zeiger liegt, das Nächste zuerst. `ferne` baut es um; `nachbarn` liefert `GBHAUS.treffer(raycaster) → { id, distance } | null` und die nahen Gebäude als
`HEUTE`-Einträge (`H.root`), dann findet es sie von selbst.

## `ferne` – jeder Baum, den man sieht

1. **Gemessene Bäume der Umgebung** (`world/ratscher.js` `S.treeRecs`: 21.000, jeder mit `inst: [[InstancedMesh, i] …]` und `col`; bis 100 m echte Kronen, dahinter Karten). Umsetzen heißt: Matrix der Instanz (alle Stufen teilen sie), Kollider, `it.x/y/h/r`, `S.treeXY`, Hüllkugeln
   (wie `kugeln()` in `gb_bestand.js`), auch für `world/treehit.js`. Nichts neu bauen. Erst wenn der Grundstücksplan solche Einträge hat oder jemand wählt, wird etwas nachgeschlagen.
2. **Sträucher von heute** (`STRAUCHREG`: Hecken am Rand, Büsche am Bach) genauso. Was der Bewuchs streut (`bewuchs/bw_strauch.js`), hat keine Nummer: „Hier steht kein Strauch“ mit einem Klick (ein kleiner Kreis, in dem keiner gestreut wird), wenn das einfach geht; sonst unter „Offen“.
3. **Treffen ohne Netzsuche:** Strahl gegen Krone (Ellipsoid) und Stamm, nur Bäume im Umkreis von 300 m, das Nächste vorn; Häuser verdecken (was der Strahl vorher trifft, gewinnt). Unter 5 ms.
4. **In allen drei Ansichten:** Vogelblick wie bisher (Klick wählt, Ziehen am Baum oder am Fuß). **Plan:** jeder Baum im Bild lässt sich am Stamm antippen, auch bei den Nachbarn; bei eingeschaltetem Luftbild stehen ihre Kronen gepunktet da wie die eigenen. **Zu Fuß:** ein Klick auf einen Baum wählt ihn
   (Türen, Sitze, Leute gehen vor), „Umsetzen“ bzw. E nimmt ihn mit: Er steht dort, wohin man auf den Boden schaut, Klick setzt ihn ab, Esc lässt ihn, wo er war – wie beim Setzen von Dingen zu Fuß. Auch die Bäume im eigenen Garten.
5. Pfeiltasten 10 cm / 1 m, Höhe und Krone, „Steht nicht (mehr)“. Der Satz dazu sagt, woher er kommt: „Gemessen 2024 aus der Luft, 14 m hoch“.
6. Höchster Weg 80 m reicht; ein Klick allein verschiebt nichts.
Test ohne Browser: ein Baum bei Hubert, einer am Weg, ein Strauch – wählen durch Klick, ziehen, Rückgängig, neu laden, noch da; Zahl der Zeichenaufrufe gleich.

## `nachbarn` – Gebäude der Nachbarn

1. **Die nahen** (`garden/hof_hubert.js`: Schuppen, Werkstatt, lange Gebäude, Trockenhütchen-Reihe als eins, Autowerkstatt; `garden/ronald.js`: lange Scheune, Ziegendach, grauer Schuppen, weißes Dach): jedes als `HEUTE`-Ding über `heuteAn('nb-…', 'Huberts Werkstatt', { nachbar: true, … })` … `heuteAus()`,
   samt dem, was fest daran hängt (Kollider, Türen, Regale). Dann gehen Wählen, Ziehen, R zum Drehen, Pfeiltasten, „Steht nicht (mehr)“, Speichern von selbst. **Ein Ding der Nachbarn ändert nie den Entwurf**, Ziehen heißt immer Richtigstellen (`richtigOrt`), auch ohne Luftbild; keine Kosten, kein Umbauen, kein Abreißen.
2. **Zeichenaufrufe:** Heute sind diese Gebäude mit allem anderen verschmolzen. Eigene Gruppen dürfen im Garten von heute zusammen höchstens zehn Aufrufe mehr kosten. Reicht das nicht: verschmolzen lassen und beim ersten Anfassen das Gebäude aus dem Netz nehmen (die Ecken seines Stücks) und als eigene Gruppe
   hinstellen; beim Laden mit Korrektur gleich an der richtigen Stelle bauen. Du entscheidest nach Messung.
3. **Die Häuser ringsum** (`world/ratscher.js` `buildBuildings`: ein Netz für alle Wände, eins für alle Dächer; `W[i*4+3] / 4` ist die Nummer des Hauses je Wandecke): `gbau/gb_fernhaus.js` (GBHAUS) verschiebt und dreht die Ecken eines Hauses im Netz (nur dieser Bereich wird neu hochgeladen), dazu `S.walls` und Kollider.
   Dachecken gehören zum Haus, dessen Umriss sie deckt. Bis 250 m um den Garten. „Steht nicht (mehr)“: Ecken auf einen Punkt.
4. Hubert, Ronald, Ziegen, Traktor bleiben, wo sie sind; bei Korrekturen bis drei Meter fällt es nicht auf. Wenn ein Platz (`HOF`) leicht mitgeht, geh mit.
5. Im Plan sind die Gebäude der Nachbarn heute graue Linien im Luftbild: Sie lassen sich dort greifen wie die eigenen.
Test ohne Browser: Huberts Werkstatt 2 m schieben und 5° drehen, Ronalds Scheune, ein Haus im Dorf; Rückgängig; neu laden; Kollider stehen mit. Bilder: vorher, nachher, von oben und vom Garten aus.

## `arten` – Bäume aller Art, die schon da stehen

1. **Rund vierzig Arten** in `GBBESTREIN.ARTEN` (die sieben alten Kennungen bleiben): Laubbäume (Stieleiche, Rotbuche, Winterlinde, Bergahorn, Spitzahorn, Feldahorn, Esche, Hainbuche, Birke, Schwarzerle, Silberweide, Kopfweide, Trauerweide, Salweide, Zitterpappel, Schwarzpappel, Rosskastanie, Robinie, Eberesche, Vogelkirsche,
   Walnuss), Nadelbäume (Fichte, Kiefer, Lärche, Tanne, Lebensbaum, Eibe), Obst (Apfel, Birne, Kirsche, Pflaume/Zwetsche – je als alter Hochstamm), Sträucher (Hasel, Holunder, Weißdorn, Schlehe, Flieder, Forsythie, Hundsrose, Hartriegel, Liguster, Brombeere), „Laubbaum“ und „Strauch“, wenn man es nicht weiß.
   Jede mit üblicher Größe, Band für Höhe und Krone, Zuordnung `pflanze: '<Kennung aus pflanzen.json>'`, wo es sie gibt (für Blüte, Ernte, Tiere und den Waldgarten).
2. **Aussehen:** Jede Art auf zehn Meter zu erkennen – Umriss, Laubfarbe, Rinde (Birke weiß), Blüte im richtigen Monat, Herbst, Winter kahl oder grün. Nimm, was da ist: Bausatz (`garden/trees.js` TREES), die Bäume des Planers (`gplan/gplan_3d.js` kind, buildTreeKind), Blüten aus `gp_bluete*.js`. Kein neues Programm (Shader),
   gleiche Arten in gemeinsamen Netzen. Eine Kopfweide und eine Trauerweide dürfen eigene Formen bekommen, der Rest entsteht aus Maß, Farbe und Bausatz.
3. **Setzen:** überall innerhalb von 400 m, auch bei den Nachbarn und am Weg (bisher nur im eigenen Garten). Nicht in Gebäude, nicht in den Bach. Nach dem Klick bleibt die Art in der Hand, der nächste Klick setzt den nächsten; Mausrad oder + / − ändert vorher die Größe (klein – mittel – groß – alt), Esc hört auf. Jeder Baum ein Schritt
   „Rückgängig“. Im Plan, im Vogelblick und zu Fuß.
4. „Noch einer wie dieser“ an jedem gewählten Baum (nimmt Art, Höhe, Krone in die Hand). „Art wandeln“ geht auch bei gemessenen Bäumen der Liste (die wissen nicht, was sie sind): gespeichert als „steht nicht“ plus neuer Baum am selben Platz, für den Menschen ein Schritt.
5. Kein Preis, kein Pflanzplan, kein Grenzabstand: Bestand. Aber Schatten, Beute für Bienen, Ernte (ein alter Apfel trägt) und der Berater („unter der Walnuss wächst wenig“) kennen ihn.
Test: jede Art einmal gesetzt, Bild aller Arten nebeneinander im Juni, Oktober, Januar (Kontaktbogen), Rückgängig, neu laden, 200 Bäume ohne Ruckeln.

## `menue` – Regal „Heute“

- Eine Karte **„Baum, der schon da steht“** mit allen Arten von `arten` als Ausführungen (gegliedert: Laub, Nadel, Obst, Strauch), eine Gruppe **„Nachbarn“** (Karte je nahem Gebäude, führt hin und wählt), „Richtiggestellt“ wie bisher mit der Zahl der Korrekturen. Suche: „Birke“, „Baum setzen“, „Bestand“, „Nachbar“, „Hubert“, „Ronald“ führen hin. Wer in der Bibliothek
  „Birke“ sucht, sieht zuerst die Pflanze zum Planen und gleich daneben „steht schon da“, klar unterschieden.
- **Luftbild-Leiste:** „Häuser und Dinge“, **„Bäume“**, „Zäune“, „Grenze“. Bei „Bäume“ sind alle Kronen angreifbar und die Karte der Arten liegt offen; ein Satz führt: „Stimmt ein Baum nicht, zieh ihn. Fehlt einer, wähl links die Art und klick.“
- „Was ist neu?“ bekommt eine Karte für V27a (`gg/gg_neu.js`).

---

# V27b – Waldgarten

**Das Ziel in einem Satz:** Falko sieht an seinem Garten, wer wem hilft und wer wen stört, was fehlt, was er davon isst und wer sonst davon lebt, und kann mit einem Klick eine Pflanzinsel oder einen ganzen Waldgarten auf sein Grundstück setzen, der sich nach ein paar Jahren fast von allein trägt.

**Wie es klingt:** in Sätzen, die man versteht. „Der Erbsenstrauch gibt dem Apfel Stickstoff.“ „Unter der alten Weide ist es zu dunkel für Johannisbeeren, Bärlauch fühlt sich dort wohl.“ „Im März blüht nur die Hasel – für Hummeln fehlt etwas.“ Keine Punktzahl ohne Bedeutung, keine Behauptung ohne Grund. Was in der Literatur umstritten ist (viele
„gute Nachbarn“ der Mischkultur), wird als solches gesagt.

**Ehrlich beim Essen:** Von 1.700 m² mit Häusern, Bäumen und Bach ernährt sich niemand ganz. Das Fenster sagt, was wirklich zusammenkommt: Kilo und Mahlzeiten je Monat, welcher Anteil dessen, was zwei Menschen im Jahr brauchen (Energie, Eiweiß, Vitamine getrennt), nach 1, 3, 5, 10, 20 Jahren, was lagert, was frisch ist, und was am meisten bringt
(Nüsse und Kartoffeln für Energie, Bohnen für Eiweiß, Beeren und Kräuter für alles andere).

## Datenvertrag `waldgarten.json` (`wissen` liefert, `netz`, `insel`, `fenster` lesen; Schema und Prüfer bei `netz`)

Datei `viz3/extra/waldgarten/dist/gartenplaner/waldgarten.json` = `{ version: 1, stand, quellen: { kennung: { titel, url, herausgeber, abgerufen } }, arten: { '<Kennung>': W }, beziehungen: [B], tiere: { '<tier>': T }, boden: { … } }`. Eine Angabe, die man nicht kennt, fehlt – sie wird nicht geraten.

```
W = {
  stockwerk: 'krone' | 'unterkrone' | 'strauch' | 'staude' | 'boden' | 'wurzel' | 'kletter' | 'pilz',
  wurzel: { tiefe_m, form: 'flach' | 'herz' | 'pfahl' | 'auslaeufer' },
  zehrt: 0..3,                    // Nährstoffbedarf: 0 keiner … 3 stark
  gibt: { stickstoff_g_m2?, mulch_kg?, tiefwurzler?: true, laub?: 'mild' | 'sauer' | 'hemmend', humus?: 1 },
  licht: { braucht_h: [mind, gut], vertraegt_schatten: 0..3, wirft: 0..1 },   // Sonnenstunden im Juni; wieviel Licht unter ihr fehlt
  wasser: 1..5, wind?: 'schuetzt' | 'empfindlich', frost_bluete?: true,
  hemmt?: [Kennungen oder Gruppen], grund?: '…',
  bienen: { pollen: 0..4, nektar: 0..4, wild?: ['Mauerbiene', …] }, falter?: ['Zitronenfalter (Raupe)', …], voegel?: { futter: [Monate], nest?: true },
  isst: [{ teil, kg_reif: [von, bis], ab_jahr, monate: [..], kcal_100g, eiweiss_100g, vitc_mg?, lagert_monate, wie: 'frisch | gekocht | getrocknet | eingemacht' }],
  arbeit_min_jahr: [jung, reif], bleibt_jahre, sät_sich_selbst?: true, quellen: [..]
}
B = { a, b, wirkung: 'hilft' | 'stoert' | 'neutral', wodurch: 'stickstoff' | 'mulch' | 'schatten' | 'wind' | 'bestaeubung' | 'abwehr' | 'wurzelraum' | 'licht' | 'hemmstoff' | 'krankheit' | 'befruchter' | 'boden', radius_m, satz, beleg: 'gut' | 'erfahrung' | 'umstritten', quellen }
T = { name, braucht: { nahrung: [...], wohnung: [...], wasser?: true }, nuetzt: '…', monate }
```

Neue Arten kommen als vollständige Einträge nach `viz3/extra/pflanzen/dist/gartenplaner/pflanzen.json` (Vertrag `gplan/gplan_schema.js`, Einheitentests grün), damit man sie setzen, sehen, ernten kann.

## `wissen`

1. `waldgarten.json` für alle 109 Arten und die vierzig Bestandsarten. Belegt mit den Quellen, die schon in `pflanzen.json` stehen (LWG, JKI, PFAF …), und was WebSearch sicher hergibt. Nährwerte nach dem Bundeslebensmittelschlüssel bzw. USDA, Erträge aus Landesanstalten.
2. **Etwa dreißig neue Arten**, die einen Waldgarten auf frischem Lehm im kühlen Tal essbar und dicht machen: Ewiger Kohl, Guter Heinrich, Winterheckenzwiebel, Etagenzwiebel, Sauerampfer, Topinambur, Spargel, Meerrettich, Süßdolde, Knoblauchsrauke, Brennnessel, Giersch (Warnung!), Taglilie, Funkie, Große Fetthenne, Pimpinelle, Lupine und Klee als Gründüngung,
   Wicke, Hopfen, Esskastanie, Mandel nicht, Schwarze Maulbeere vorhanden, Ölweide, Gagel nicht, Heckenrose vorhanden, Mahonie, Zierquitte, Blaue Heckenkirsche vorhanden, Lungenkraut, Schlüsselblume, Krokus (Frühblüher für Hummeln), Farn als Schattenstaude, **Pilze an eigenen Stämmen** (Austernseitling, Stockschwämmchen, Shiitake: das Holz hat Falko). Prüfe selbst, was
   hierher passt; lass weg, was nicht zuverlässig wächst.
3. Beziehungen: die gut belegten zuerst (Stickstoffsammler, Walnuss, Befruchter, Umfallkrankheiten, Kirschessigfliege, Rost Birne–Wacholder, Obstbaum–Gras, Kaninchen …), Mischkultur ehrlich.
Erster Teilstand (Schema gefüllt für vierzig wichtige Arten) schon um **18:45**, damit die anderen rechnen können.

## `netz`

Rein, ohne Browser, mit Einheitentests: `GPWALD.rechne({ pflanzen, bestand, bauten, site, jahr }) → { paare, je, schichten, luecken, essen, tiere, boden, arbeit, saetze }`.
- **Paare:** nur wer sich erreicht (Wurzel, Schatten, Flug der Bestäuber bis 60 m). Richtung und Stärke, ein Satz, der Grund.
- **Licht:** aus der Sonnenkarte (`gp_sonnenkarte.js`), auch unter den Kronen von heute und denen in zehn Jahren.
- **Nährstoffe:** eine einfache Bilanz je Pflanze (zehrt, bekommt von Sammlern, Laub, Mulch, Kompost, Hühnern), sichtbar als „satt“, „knapp“, „hungert“.
- **Lücken** nach Wichtigkeit, je mit zwei, drei Pflanzen, die sie füllen, und dem besten Platz (`GPLAN`-Berater hat nichts dagegen): Stockwerk fehlt, Blüte fehlt, Sammler fehlt, Boden offen, Winterfutter fehlt, Totholz, Wasser, Laub, offene Erde.
- **Essen, Tiere, Arbeit** wie oben, je Jahr nach dem Setzen. Beete, Küchengarten und Hühner zählen mit (`gp_ernte*.js`, `pflege/*`).
- Ein Garten mit 80 Pflanzen in unter 50 ms, im Rechenfaden (`gbau/gb_entwurf.js`) erlaubt.

## `insel`

1. **Pflanzinseln** (Regal „Ecken“ oder „Beete“, höchstens acht Karten): Apfel-Insel, Nuss-Insel, Beeren-Saum, Bach-Saum (nass), Sonnenlichtung (Dauergemüse), Schattenboden unter alten Bäumen, Hummel-Insel (März bis Oktober), Pilz-Ecke. Organisch, von Hand komponiert: Mitte, Saum, Boden, ein schmaler Pfad oder ein Trittstein, an den man zum Ernten kommt. Kein Kreis aus gleichen Abständen.
2. **Ein fertiger Garten „Waldgarten“** (Regal „Gärten“): das ganze Grundstück von heute, Holzhaus, Bungalow, Carport, Garage bleiben; Lichtung in der Sonne, nach Norden und zum Bach hin höher, schattige Kühle, Sitzplätze, ein Rundweg, Wasser, Totholz, Nistplätze; nach 1, 5, 10 Jahren zu sehen („Jahre“). Er soll **schön** sein, nicht nur richtig.
3. **Alle zehn fertigen Gärten und acht Stile aus dieser Sicht durchsehen** (mit `netz`): keine Pflanze, die an ihrem Platz hungert oder im Dunkeln steht; Obst mit Befruchter; von März bis Oktober blüht etwas; Boden bedeckt; der Stil bleibt erhalten. Kleine Eingriffe, keine Einheitsgärten.

## `fenster`

Ein Eingang, kein elftes Werkzeug: **„Gartenjahr“ wird „Garten und Natur“?** oder „Pflege und Technik“ nimmt es auf – entscheide mit `v26-praxis.md`, zehn bleiben zehn. Das Fenster hat höchstens vier Seiten:
1. **Miteinander:** Der Garten im Bild; wer gewählt ist, hat Linien zu seinen Nachbarn (grün: hilft, orange: nimmt weg; dick: stark), Zeigen auf eine Linie sagt den Satz. Ohne Wahl: die drei wichtigsten Dinge, die gut laufen, und die drei, die fehlen.
2. **Essen:** zwölf Monate als Teller, der Anteil am Bedarf ehrlich, Regler Jahr 1 bis 20, was am meisten brächte.
3. **Tiere:** wer hier wohnt, wem was fehlt, mit Bild; „Totholz hinlegen“, „Pfütze anlegen“ als Klick.
4. **Aufbau:** die Stockwerke als Schnitt durch den Garten (gezeichnet), Lücken mit „Setzen“.
Alles, was etwas hinstellt, ist ein Schritt „Rückgängig“ und geht über den Berater. Wo „Gartenjahr“, „Pflege“ oder der Berater dasselbe schon sagen, verweisen, nicht verdoppeln.
