# Garten gestalten – den Bestand richtigstellen, Teil 2 (garten-bestand2)

Falko, 10.12.2026: Das Modell stimmt nicht überall mit dem echten Garten – er will es mit ein paar Klicks richtigstellen und speichern,
„überall als neues Heute“. Seit V20v lässt sich ein Baum von heute verschieben, seit V20w ein im Entwurf verschobenes Gebäude oder
kleines Ding „Als Heute übernehmen“. Offen war (`docs/features/garten-richtig.md`, „Offen“): was es in echt nicht (mehr) gibt, die Größe
eines Baums, ein Baum, der im Modell fehlt, und die Größe der alten Garage und der Hütte.

## Stand

**Grün:** `eefd6cd81` (Actions 49693236616, 02:45: garten_bestand2, garten_richtig, garten_bestand, garten_heute, garten_laub,
smoke, savefuzz). **Zweites Inkrement grün:** `f94d4ed15` (Actions 49695987121, 03:05) – „Baum ergänzen …“ in den Eigenschaften
eines Baums von heute. Fertig für die Nacht.

Gebaut: „Steht nicht (mehr)“, Höhe und Krone eines Baums, das Ergänzen eines Baums (Technik und Setzen im Plan und im
Vogelblick). Nach dem Zusammenführen mit `kern/garten-b` (garten-klar) hat
„Richtigstellen“ **kein eigenes Regal** mehr: die Reihe der Regal-Knöpfe ist voll – ein elfter Knopf bräche eine vierte Reihe um und
schöbe die erste Karte unter klars Grenze (218 + 28 > 245 px). Die Arten zum Setzen und die Liste sind zwei Gruppen für das Regal
„Bestand“ (`GGBEST.regal()`), eingehängt vom Lead (Diff 1 unten). Gesetzt wird ein fehlender Baum außerdem aus den Eigenschaften
jedes Baums von heute („Baum ergänzen …“, zweites Inkrement).
Punkt 4 (Größe von Gebäuden) ist untersucht, nicht gebaut.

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
- **Höhe und Krone eines Baums von heute** – in seinen Eigenschaften gleich unter der Überschrift zwei Zeilen **Höhe − 19 m +** und **Krone − 13 m +** (unter 6 m
  in halben Metern, darüber in ganzen; die Krone in halben Metern Breite). Der Baum wird von seinem Fuß aus höher, niedriger, breiter
  oder schmaler gezeichnet, sein Schatten und was Berater, Sonnenkarte und Ideen von ihm wissen, gehen mit. Die Krone bleibt in der
  Gestalt des Baums: zwischen drei Vierteln und einem Drittel mehr, als zu seiner Höhe gehört – dort halten − und + an (ein
  gestauchter oder breitgezogener Baum sähe nicht mehr wie ein Baum aus). Klicks kurz hintereinander sind ein Schritt von
  „Rückgängig“. **Zurück zum Grundstand** stellt Platz und Größe wie im Luftbild.
- **„Hier steht ein Baum“** – in den Eigenschaften jedes Baums von heute: „Fehlt im Modell ein Baum? **Baum ergänzen …**“ zeigt die
  Arten Apfelbaum, Kirschbaum, Erle, Weide, Birke, Fichte, Laubbaum; Art anklicken, dann im Plan oder im Vogelblick dorthin klicken,
  wo der Baum in echt steht (die Zeile unter der Leiste sagt es; Esc bricht ab). Dieselben Arten als Gruppe **Hier steht ein Baum**
  im Regal „Bestand“, sobald der Lead Diff 1 eingehängt hat. Der Baum ist Bestand wie die anderen: er wirft Schatten, zählt für Berater, Sonnenkarte
  und Ideen, hält den Spaziergänger auf, trägt das Laub der Jahreszeit, lässt sich ziehen, mit den Pfeiltasten schieben, in Höhe und
  Krone einstellen und im Entwurf fällen. **Wieder entfernen** nimmt ihn heraus. Gesetzt wird im Garten und bis an seine Grenze,
  nicht auf ein Gebäude.
- **Die Liste** – dasselbe Regal zeigt in der Gruppe „Richtiggestellt“ jede Korrektur als Karte: „Wassertank – steht nicht (mehr)“, „Erle –
  21 m hoch, Krone 13 m“, „Birke – ergänzt · 12 m hoch …“, „Weiße Bank – 1,6 m verschoben · 30° gedreht“. Ein Klick wählt, was die
  Karte nennt; von dort geht es zurück („Steht doch“, „Zurück zum Grundstand“, „Wieder entfernen“).
- **Ein Abschnitt „Richtigstellen“** auch bei Gebäuden und Kleinem, als letzter Abschnitt (unter „Im Entwurf verändern“ und
  „Umbauen“, die ihren Platz behalten): dort stehen „Als Heute
  übernehmen“ (V20w), „Richtiggestellt: … Zurück zum Grundstand“ (jetzt auch für ein Gebäude, dessen Platz der Grundstücksplan
  verschoben hat) und „Steht nicht (mehr)“. So ist getrennt, was nur den Entwurf betrifft und was den Garten von heute. Solange der
  Entwurf das Ding entfernt hat, zeigt der Abschnitt nichts.
- **Behoben:** ein Baum, dessen Stamm unter dem 25 m langen Umriss des Zauns am Feldweg liegt, ließ sich im Plan nicht antippen (der
  Tipp wählte den Zaun) – der Tipp am Stamm wählt jetzt den Baum.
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

**Kosten** (gemessen im Test auf Actions, Stufe „mittel“, ein Bild des Vogelblicks mit allen drei ergänzten Bäumen, Run 49689364677):
mit den drei Bäumen 1114 Zeichenaufrufe und 1 667 467 Dreiecke, ohne sie 1108 und 1 646 911 – je Baum 2 Aufrufe (eine Stufe Rinde,
eine Stufe Laub) und rund 6 900 Dreiecke; kein neues Shader-Programm (vorher und nachher gezählt). Richtigstellen selbst kostet nichts
pro Bild (nur das halbsekündliche Nachsehen, das es für gefällte Bäume schon gab, dazu für ergänzte Bäume der Vergleich des Tages).

## Geänderte Tests

- `viz3/test/garten_richtig.py`, eine Erwartung: die Überschriften der Eigenschaften eines Baums sind jetzt `['Richtigstellen', 'In
  diesem Entwurf']` (vorher `'Standort richtigstellen'`) – der Abschnitt stellt jetzt Platz, Größe und „steht nicht“ richtig. Sonst
  unverändert.

## Noch offen

- **Größe der alten Garage und der Hütte** – untersucht, nicht gebaut; siehe nächster Abschnitt.
- Was um den Stamm gemalt und gestreut ist (abgetretene Scheibe, Laub am Boden, Grasbüschel), bleibt bei einem Baum, der nicht steht,
  liegen und fehlt bei einem ergänzten – auch nach dem Neuladen (`garden/heute_frueh.js` kennt nur Plätze; Diff 2 unten, ungetestet).
- Ein ergänzter Baum lässt sich nicht in eine andere Art umwandeln (entfernen und neu setzen).
- Im Regal „Bestand“ fehlt, was nicht steht (so gewollt); man findet es in der Gruppe „Richtiggestellt“ (Diff 1).
- Setzen eines Baums zu Fuß gibt es nicht (wer zu Fuß eine Art wählt, landet im Plan).
- Die alte Draufsicht (außerhalb des Gartenmodus) zeigt für ein Gebäude, das nicht steht, keinen Umriss und lässt es nicht greifen;
  ihre Meldung „n Bäume im Weg“ zählt Bäume, die nicht stehen, noch mit (Diff 3 unten).

## Größe von Garage und Hütte – was ich gefunden habe

Auftrag: prüfen, ob sich die Gruppe eines Gebäudes im Grundriss skalieren lässt (mit Türen, Kollision, Innenraum, Platte), ohne dass
man es sieht; wenn nicht, nichts vortäuschen. **Ergebnis: nein – nicht ohne sichtbaren Schaden. Ich habe nichts gebaut.**

1. **Die alte Blechgarage (laut Fotos etwa 2,5 × 2,8 m, im Modell 4 × 4 m)** ist kein Gebäude von heute im Sinn des Arbeitsplatzes:
   `garden/garage.js` baut sie für Bauphase 0 als festen, beim Laden zusammengefassten Block direkt in Grundstückskoordinaten auf der
   Platte (Zeilen 26–31: `OP` – Öffnung x 0,75…3,25 = 2,5 m, `LEAF` – zwei Schiebeflügel je 1,3 m, `RAIL` – Laufschiene −0,64…4,64;
   danach rund 600 Zeilen mit festen Zahlen 0…4 für Wände, Regale, Werkbank, Mäher, Schubkarre). Sie hat keine Gruppe (`BUILD`-Eintrag
   `garage` ist die Garage am Südende ab Phase 1), ist im fertigen Garten, in dem „Garten gestalten“ arbeitet, gar nicht zu sehen, und
   ihr Spielteil (`garden/garage_play.js`: Türen, Mäher, Kanister, `GARAGE.home`) rechnet mit denselben festen Maßen. In 2,5 × 2,8 m
   passt die 2,5 m breite Öffnung nicht mehr in die Wand, die Einrichtung nicht in den Raum – das ist ein Umbau des Modells (Maße als
   Parameter, Öffnung und Einrichtung neu verteilt), keine Skalierung.
   **Dazu eine Frage an Falko, die nur er beantworten kann:** der Pavillon steht „4 × 4 m auf der Garagenplatte“
   (`pavilion/house_base.js`, Zeile 2). Ist die echte Platte 4 × 4 m und die Garage darauf kleiner – oder ist auch die Platte nur etwa
   2,5 × 2,8 m? Im zweiten Fall betrifft das den Entwurf des Pavillons, nicht nur das Bild der Garage.
2. **Die gelbe Hütte (`holzhaus`, laut Fotos etwa 2,8 × 2,3 m, im Modell 3,0 × 3,6 m)** ist ein Gebäude mit Gruppe. Im Grundriss
   skaliert (× 0,93 und × 0,64) würde: das Fensterband West (3 m, drei Felder) auf 1,9 m gestaucht samt Rahmen und Sprossen, das
   Schindeldach und die Bretter in einer Richtung zusammengedrückt, die Dachluke oval; die Möbel des Ateliers (eigene Modelle, nicht
   in der Gruppe) blieben groß und stünden durch die Wand; Türflügel (eigene Gruppe, Scharnier und Breite getrennt gerechnet),
   Kollisionskästen und Böden müssten einzeln nachgezogen werden. Das sieht man.
   Der ehrliche Weg ist kurz, liegt aber nicht in meinen Dateien: die Hülle wird in `garden/holzhaus.js` schon aus `BLD.holzhaus.L`
   und `.W` gebaut (Pfosten, Boden, Wände, Sparren, Dach folgen `hx`, `hy`). Fest sind: Fensterband West (y −1,5…1,5), Tür Nord
   (x −1,3…−0,45), Fenster Süd, Dachluke – und die Einrichtung in `garden/atelier.js` („the shell keeps its size, the atelier inside
   is laid out for it“, Kommentar in `holzhaus.js`). Nötig wäre:
   - Maße im Grundstücksplan, z. B. `site.heute.ding['bau:holzhaus'] = { L: 2.8, W: 2.3 }` (der Behälter ist da; `GBBESTREIN.dingLies`
     prüft und begrenzt sie),
   - früh gelesen, bevor die Gartengebäude gebaut werden (wie `garden/heute_frueh.js` für die Bäume): `S0.bld.holzhaus.L/W` setzen,
   - in `holzhaus.js` die Öffnungen als Anteil der Wand statt als feste Meter, in `atelier.js` eine Einrichtung für 6,4 m² (nicht
     alles passt: Töpferscheibe, Staffelei, Schaukelstuhl, Klappsofa),
   - gilt nach dem Neuladen (die Hülle ist beim Laden zusammengefasst) – die Eigenschaften müssten das sagen („gilt nach dem
     Neuladen“, Knopf „Jetzt neu laden“), „Als Heute übernehmen“ passt dafür nicht.
   Für Bungalow, Waschhaus, Gewächshaus und Carport gilt dasselbe Muster (`BLD.<key>.L/W` aus `site.json`), jeweils mit eigenen festen
   Öffnungen.

## Tests

- `viz3/test/unit/garten_bestand2.test.mjs` (8 Tests): das Format hin und zurück, alte Pläne, kaputte Werte, Nummern, Höhen, Kronen.
- `viz3/test/garten_bestand2.py` (echte Maus und Tasten, Stufe „mittel“): siehe Kopf der Datei.
- Themenliste `viz3/extra/garten-bestand2/tests.txt`: `garten_bestand2 garten_richtig garten_bestand garten_heute garten_laub garten_klar
  savefuzz`.

## Für den Lead

1. **„Hier steht ein Baum“ und die Liste ins Regal „Bestand“** (ohne das gibt es für das Setzen eines Baums keinen Knopf):
   - `viz3/src/gg/gg_bibliothek.js`, Regal `bestand`, `eintraege`, vor `return out;`:

   ```diff
          klick: () => GG.waehle('baum', b.idx),
        });
   +      // garten-bestand2: „Hier steht ein Baum“ (the kinds to set) and what was put right (gg/gg_bestand.js)
   +      if (window.GGBEST && GGBEST.regal) out.push(...GGBEST.regal());
        return out;
   ```

   - `viz3/test/garten_klar.py` (Prüfung „Bestand: the buildings stand open …“): die Gruppen sind dann
     `['Kleines von heute', 'Bäume von heute', 'Hier steht ein Baum']` (und `'Richtiggestellt'`, sobald etwas richtiggestellt ist):

   ```diff
   -               [g[0] for g in gb] == ['Kleines von heute', 'Bäume von heute'] and all(g[2] and int(g[1]) >= 3 for g in gb)
   +               [g[0] for g in gb][:2] == ['Kleines von heute', 'Bäume von heute'] and all(g[2] and int(g[1]) >= 3 for g in gb)
   ```

   - der Satz im Kopf des Regals „Bestand“ (klar hat ihn auf zwei Zeilen gekürzt) kann bleiben; die Gruppe hat ihre Überschrift.
   - die Zeile `gbau/gb_bestand_rein.js` in `modules.txt` steht direkt über `gbau/gb_bestand.js` (ist im Zweig).

2. **Scheibe und Laub am Boden nach dem Neuladen** (wünschenswert, **ungetestet**): die gemalte Scheibe und das Laub unter einem Baum,
   der nicht steht, weglassen, unter einem ergänzten malen, die Größe mitnehmen. Die Grasbüschel (`garden/grass.js`) bleiben bei
   `orte()` – dort zieht jeder Baum sechs Zahlen aus der gemeinsamen Zufallsfolge der Szene; eine andere Zahl von Bäumen würde alles
   verschieben, was danach gebaut wird.
   - `viz3/src/modules.txt`: die Zeile `gbau/gb_bestand_rein.js` über `garden/heute_frueh.js` schieben (das Modul importiert nichts).
   - `viz3/src/garden/heute_frueh.js`:

   ```diff
    import { SAVE } from '../core/save.js';
    import { STREAM } from './stream_geo.js';
   +import { GBBESTREIN } from '../gbau/gb_bestand_rein.js';
    …
   -  const START = lese(st && st.v === 1 && st.heute && typeof st.heute === 'object' ? st.heute.baum : null);
   +  const ROH = st && st.v === 1 && st.heute && typeof st.heute === 'object' ? st.heute.baum : null,
   +    START = lese(ROH),
   +    // garten-bestand2: sizes, trees that do not stand, trees added (gbau/gb_bestand_rein.js: the format)
   +    Z = GBBESTREIN.baumLies(ROH, ORIG);
    …
   +  // garten-bestand2: what is painted under the trees (garden/env.js: the worn disc, the litter) – without the trees that do not
   +  // stand, with those added, each as large as it was put right. The tufts (garden/grass.js) stay with orte(): every tree draws
   +  // random numbers there, and another number of trees would move everything built after them.
   +  const gemalt = () =>
   +    orte()
   +      .map((t, i) => {
   +        const g = Z.G.get(i);
   +        if (Z.F.has(i)) return null;
   +        if (!g) return t;
   +        const q = t.slice();
   +        if (g[1]) q[2] = g[1];
   +        if (g[0]) q[3] = g[0];
   +        return q;
   +      })
   +      .filter(Boolean)
   +      .concat([...Z.N.values()].map(t => [t.x, t.y, t.r, t.h, t.art]));
   -  return { ORIG, START, lese, liste, orte };
   +  return { ORIG, START, lese, liste, orte, gemalt };
   ```

   - `viz3/src/garden/env.js`, zweimal (die Scheibe bei „a tree put right has its worn disc“, das Laub bei „under a tree put right“):

   ```diff
   -  for (const q of HEUTEFIX.orte()) {
   +  for (const q of HEUTEFIX.gemalt()) {
   …
   -  for (const t of HEUTEFIX.orte()) {
   +  for (const t of HEUTEFIX.gemalt()) {
   ```

3. `viz3/src/world/siteplan.js` (alte Draufsicht, Meldung „n Bäume im Weg“): Bäume, die nicht stehen oder im Entwurf gefällt sind,
   nicht mitzählen:

   ```diff
   -    const trees = S0.trees.filter(t => R.some(r => inRect(r, t[0], t[1], 0.3))).length;
   +    // garten-bestand2: not the trees that do not stand (gbau/gb_bestand.js)
   +    const trees = S0.trees.filter(
   +      (t, i) => !(window.GBBEST && GBBEST.baumWeg(i)) && R.some(r => inRect(r, t[0], t[1], 0.3))
   +    ).length;
   ```


4. `docs/CHANGELOG.md`, Zeile für die Version (Vorschlag): „Garten gestalten – Bestand richtigstellen, Teil 2: „Steht nicht (mehr)“
   für Bäume, Kleines und Gebäude von heute; Höhe und Krone eines Baums; „Hier steht ein Baum“ (im Regal „Bestand“, mit der Liste
   aller Korrekturen); gilt überall, gespeichert im Grundstücksplan.“
