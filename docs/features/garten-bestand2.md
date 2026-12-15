# Garten gestalten – den Bestand richtigstellen, Teil 2 (garten-bestand2)

Falko, 10.12.2026: Das Modell stimmt nicht überall mit dem echten Garten – er will es mit ein paar Klicks richtigstellen und speichern,
„überall als neues Heute“. Seit V20v lässt sich ein Baum von heute verschieben, seit V20w ein im Entwurf verschobenes Gebäude oder
kleines Ding „Als Heute übernehmen“. Offen war (`docs/features/garten-richtig.md`, „Offen“): was es in echt nicht (mehr) gibt, die Größe
eines Baums, ein Baum, der im Modell fehlt, und die Größe der alten Garage und der Hütte.

## Stand

Nacht 15./16.12.2026, Zweig `feat/garten-bestand2`. Erster Teil (Punkte 1–3 des Auftrags) ist gebaut und geprüft wie unter „Tests“
beschrieben; Punkt 4 (Größe von Gebäuden) ist untersucht, nicht gebaut – siehe „Noch offen“.

## Was neu ist

- **„Steht nicht (mehr)“** – ein Baum, ein kleines Ding oder ein Gebäude von heute, das es in echt nicht (mehr) gibt: gewählt (Bild,
  Plan, Regal „Bestand“) steht in den Eigenschaften die Frage „Gibt es … in echt gar nicht (mehr)?“ mit dem Knopf **Steht nicht
  (mehr)**. Ein Klick nimmt es aus dem Garten von heute – in jedem Entwurf, bei „Vorher“ und im Spiel: nichts wird gezeichnet, kein
  Stamm und keine Wand hält auf, kein Schatten für Berater, Sonnenkarte und Ideen, kein Hinsetzen. Das ist keine Änderung des Entwurfs
  (Fällen, Abreißen und Entfernen im Entwurf bleiben, was sie sind).
  Danach ist es als „steht nicht (mehr)“ gewählt: die Eigenschaften sagen, was das heißt, und **Steht doch** holt es zurück. Im Plan
  zeigt ein gelber gestrichelter Umriss, wo das Modell es hatte – nur solange es gewählt ist. **Rückgängig** (Strg+Z) nimmt jeden
  Schritt zurück. Die Werkstatt lässt sich nicht herausnehmen (ihre Maschinen gehören zum Spiel), ergänzte Bäume haben stattdessen
  „Wieder entfernen“.
- **Höhe und Krone eines Baums von heute** – in seinen Eigenschaften zwei Zeilen **Höhe − 19 m +** und **Krone − 13 m +** (unter 6 m
  in halben Metern, darüber in ganzen; die Krone in halben Metern Breite). Der Baum wird von seinem Fuß aus höher, niedriger, breiter
  oder schmaler gezeichnet, sein Schatten und was Berater, Sonnenkarte und Ideen von ihm wissen, gehen mit. Die Krone bleibt in der
  Gestalt des Baums: zwischen drei Vierteln und einem Drittel mehr, als zu seiner Höhe gehört – dort halten − und + an (ein
  gestauchter oder breitgezogener Baum sähe nicht mehr wie ein Baum aus). Klicks kurz hintereinander sind ein Schritt von
  „Rückgängig“. **Zurück zum Grundstand** stellt Platz und Größe wie im Luftbild.
- **„Hier steht ein Baum“** – neues Regal **Richtigstellen** in der Bibliothek (rechts neben „Bestand“): Apfelbaum, Kirschbaum, Erle,
  Weide, Birke, Fichte, Laubbaum. Art wählen, dann im Plan oder im Vogelblick dorthin klicken, wo der Baum in echt steht (die Zeile
  unter der Leiste sagt es; Esc bricht ab). Der Baum ist Bestand wie die anderen: er wirft Schatten, zählt für Berater, Sonnenkarte
  und Ideen, hält den Spaziergänger auf, trägt das Laub der Jahreszeit, lässt sich ziehen, mit den Pfeiltasten schieben, in Höhe und
  Krone einstellen und im Entwurf fällen. **Wieder entfernen** nimmt ihn heraus. Gesetzt wird im Garten und bis an seine Grenze,
  nicht auf ein Gebäude.
- **Die Liste** – dasselbe Regal zeigt unter „Richtiggestellt“ jede Korrektur als Karte: „Wassertank – steht nicht (mehr)“, „Erle –
  21 m hoch, Krone 13 m“, „Birke – ergänzt · 12 m hoch …“, „Weiße Bank – 1,6 m verschoben · 30° gedreht“. Ein Klick wählt, was die
  Karte nennt; von dort geht es zurück („Steht doch“, „Zurück zum Grundstand“, „Wieder entfernen“). „Zurück zum Grundstand“ gibt es
  jetzt auch für ein Gebäude, dessen Platz im Grundstücksplan verschoben wurde (`GGBEST.grundZurueck(key)`; noch ohne eigenen Knopf).
- **Gilt überall, bleibt gespeichert** – alles steht im Grundstücksplan (dieser Browser: `pav-site`, sofort; andere Geräte: „Teilen …“
  → „Für alle veröffentlichen“ bzw. der Plan-Code). Nach dem Neuladen ist es von Anfang an so, auch außerhalb des Gartenmodus.

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_bestand_rein.js` (neu, rein) | `GBBESTREIN`: das Format (`baumLies`, `baumListe`, `dingLies`, `dingListe`), die Arten (`ARTEN`), Höhe und Krone in ihren Grenzen (`hoehe`, `hoeheSchritt`, `kroneBand`, `krone`, `kroneSchritt`) |
| `gbau/gb_bestand.js` | Bäume: `GROSS`, `GFEHLT`, `NEUB` neben `GRUND`; `baumZeigen` skaliert vom Fuß aus (Welt-Skalierung der Instanzmatrix: alle Meshes des Baums, auch Modellbäume und die Apfelkronen), versteckt, was nicht steht; `grund(L)` liest die ganze Liste (eine Map: wie bisher nur die Plätze); `baumOrt`, `baumGroesse`, `baumFehlt`, `baumNeu`, `baumEntf`, `baumProbe`, `baumBand`. Ergänzte Bäume: je sechs InstancedMeshes (Rinde und Laub in drei Stufen, eine Instanz) mit den Materialien des Baukastens in `TREEG`, zwei Einträge in `VEG.lod`, ein Kollisionskasten, Eintrag in `BAUMREG` und `SITE.trees`; eigenes Laub-Zwillingsgitter (dieselben Punkte, eigener gemischter Index) und Farbe nach `LAUBJAHR.jetzt()`/`blatt()`. Kleines: `HFEHLT`; Gebäude: `BFEHLT`, `EFFB` (was angewandt ist: Änderung des Entwurfs, weg wenn es nicht steht); `fehlt`, `fehltOk`, `korrekturen` |
| `gg/gg_bestand.js` | Knopf „Steht nicht (mehr)“ in den drei Abschnitten, Abschnitt für Art `fehlt`, Zeilen Höhe/Krone, Regal „Richtigstellen“ (`GG.bibliothek.regal`), Setzen eines Baums (Art `heutebaum`: Haken der Draufsicht, eigene Zeiger im Vogelblick), `baumSchritt` (ein Schritt von „Rückgängig“ aus der Liste vorher/nachher), `wahlPruefen` (die Auswahl folgt dem, was richtiggestellt wurde) |
| `shell/css/gg_bestand.css` | Zeilen Höhe/Krone, gelber Umriss im Plan |
| `modules.txt` | eine Zeile `gbau/gb_bestand_rein.js` direkt über `gbau/gb_bestand.js` (es wird von dort importiert) |

**Format** im Grundstücksplan – beide Behälter gab es schon, `world/siteplan.js` ist unverändert (es speichert, was `GBBEST.grundState()`
und `GBBEST.grundDingState()` liefern, und reicht `site.heute.baum` / `.ding` an `GBBEST.grund` / `grundDing`):

```
site.heute.baum = [
  [x0, y0, dx, dy],               der Baum, den das Grundstück bei (x0, y0) hat, steht dx m östlich, dy m nördlich (V20v, unverändert)
  [x0, y0, dx, dy, h, r],         … ist h m hoch, Krone r m Radius (0: wie im Grundstück)
  [x0, y0, dx, dy, h, r, 1],      … steht in echt nicht
  ['neu', nr, x, y, art, h, r],   ein Baum, der im Modell fehlt: er ist Baum Nr. (Zahl der Bäume des Grundstücks + nr)
  ['nr', n],                      nächste freie Nummer (nur wenn eine aufgegeben wurde – keine wird zweimal vergeben)
]
site.heute.ding = { tisch: { dx, dy, da }, bank: { dx, dy, da, weg: true }, 'bau:garage': { weg: true } }
```

Ein älterer Stand der Seite liest von einem Baum die ersten vier Zahlen und von einem Ding `dx, dy, da` und lässt den Rest: er zeigt
einen neuen Plan ohne das, was er nicht kennt, und stürzt nicht. Beim Lesen wird jeder Wert geprüft (Einheitentest): unbekannte Arten,
kaputte Zahlen, Plätze weit draußen, eine Nummer doppelt, die Werkstatt – alles ausgelassen; Höhen werden auf 1,5–35 m begrenzt.

**Entscheidungen**

- Ein Ding, das nicht steht, ist nicht mehr als es selbst wählbar (es fehlt im Regal „Bestand“, im Plan, im Vogelblick), sondern als
  eigene Art `fehlt` – so stimmt jede Überschrift, ohne dass fremde Abschnitte (Kopf des Gebäudes, „Umbauen“) angefasst werden.
- Ergänzte Bäume kommen aus dem Baum-Baukasten (`TREES`), nicht aus den Modellen (alter Apfelbaum, Tanne): dieselben Materialien wie
  die Bäume des Gartens, kein neues Shader-Programm (im Test gezählt), und das Laub der Jahreszeit ohne Eingriff in
  `garden/laub_jahr.js` – Bäume, die beim Laden schon da sind, nimmt `LAUBJAHR` selbst auf (sie stehen in `TREEG`), später gesetzte
  folgen über dessen öffentliche Abfragen.
- „Fichte“ ist die Kiefer des Baukastens (`pine`), „Birke“ die Espe (`aspen`, heller Stamm), „Weide“ der Strauch `bushB` wie die
  Weide des Grundstücks, „Kirschbaum“ `oakA` wie die Kirschen des Grundstücks.
- Die Krone eines Baums des Grundstücks ändert sich im Verhältnis zu dem, wie er gebaut wurde (Faktor neuer Radius / Radius im
  Grundstück); die Grenzen ¾ … 1⅓ sind dieselben, mit denen `garden/trees.js` einen Baukastenbaum in Form hält.
- Die Nummer eines wieder entfernten Baums wird nicht neu vergeben (`['nr', n]`), damit ein Entwurf, der ihn gefällt hatte, nicht den
  nächsten fällt; in `SITE.trees` steht an seiner Stelle ein Platzhalter weit draußen (die Liste hat keine Lücken).

**Kosten** (gemessen im Test, Stufe „mittel“): je ergänztem Baum 2 Zeichenaufrufe im Bild (eine Stufe Rinde, eine Stufe Laub) und 2
im Schatten, kein neues Programm; Dreiecke wie ein Baum derselben Art im Garten. Richtigstellen selbst kostet nichts pro Bild (nur
das halbsekündliche Nachsehen, das es für gefällte Bäume schon gab, dazu für ergänzte Bäume der Vergleich des Tages).

## Geänderte Tests

- `viz3/test/garten_richtig.py`, eine Erwartung: die Überschriften der Eigenschaften eines Baums sind jetzt `['Richtigstellen', 'In
  diesem Entwurf']` (vorher `'Standort richtigstellen'`) – der Abschnitt stellt jetzt Platz, Größe und „steht nicht“ richtig. Sonst
  unverändert.

## Noch offen

- **Größe der alten Garage und der Hütte** – siehe Abschnitt unten („Was ich gefunden habe“).
- Was um den Stamm gemalt und gestreut ist (abgetretene Scheibe, Laub am Boden, Grasbüschel), bleibt bei einem Baum, der nicht steht,
  liegen und fehlt bei einem ergänzten – auch nach dem Neuladen (`garden/heute_frueh.js` kennt nur Plätze; Diff unten, ungetestet).
- Ein ergänzter Baum lässt sich nicht in eine andere Art umwandeln (entfernen und neu setzen).
- Im Regal „Bestand“ fehlt, was nicht steht (so gewollt); ein Hinweis dort auf „Richtigstellen“ wäre ein Satz im Kopf des Regals
  (`gg/gg_bibliothek.js`, nicht meine Datei).

## Tests

- `viz3/test/unit/garten_bestand2.test.mjs` (8 Tests): das Format hin und zurück, alte Pläne, kaputte Werte, Nummern, Höhen, Kronen.
- `viz3/test/garten_bestand2.py` (echte Maus und Tasten, Stufe „mittel“): siehe Kopf der Datei.
- Themenliste `viz3/extra/garten-bestand2/tests.txt`: `garten_bestand2 garten_richtig garten_bestand garten_heute garten_laub savefuzz`.

## Für den Lead

Nichts muss angewandt werden, damit es läuft. Wünschenswert (klein, getrennt):

1. `viz3/src/modules.txt`: die Zeile `gbau/gb_bestand_rein.js` steht direkt über `gbau/gb_bestand.js` (nicht in einem eigenen Block
   dahinter), weil `gb_bestand.js` sie importiert.
