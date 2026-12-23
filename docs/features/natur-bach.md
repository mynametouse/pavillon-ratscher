# Am Bach: Steingarten, Kräuterufer, Stege, Sitzplätze, Lichter (feat/natur-bach, 22./23.12.2026)

**Auftrag (Falko, 22.12.2026):** „… am Bach entlang schön gestalten können, Steingarten, vielleicht und Dekomöglichkeiten, Kräutergarten, all das.“ Dazu
23.12., 00:06: „schöne Dekorationen in der Nacht, also auch Beleuchtung … stimmungsvolle Kerzen, stimmungsvolle Lichter … umso detaillierter und liebevoller
das Ganze gestaltet ist“, „noch mehr vorgefertigte Designs“.

## Was neu ist

Eigenes Regal **„Am Bach“** in der Bibliothek. Alles daraus rückt beim Setzen, Ziehen und Laden von selbst an das echte Ufer: längs zum Bach gedreht, im richtigen
Abstand zum Wasser, frei von den Überfahrten und den Stufen von heute.

**Fertige Ecken (ein Klick, danach ist jedes Teil einzeln):** Abend am Bach · Spielbach · Blühendes Ufer · Über den Bach.

| Ding | Was man sieht |
|---|---|
| Steingarten am Bach | Gruppen verschieden großer Steine, ein Drittel im Hang, Moos und Flechten, unten nass; Polster lehnen an den Steinen: Thymian, Nelke, Glockenblume, Blaukissen, Mauerpfeffer, Hauswurz, Fetthenne, Zwerg-Iris; sonnig oder schattig, drei Gesteine |
| Kräuterufer in Stufen | kleine Trockenmauern, dahinter Rosmarin, Salbei, Lavendel, Schnittlauch, Minze im Topf, Schiefertafeln mit Namen |
| Wildes Kräuterufer | Bachbunge, Wasserminze, Sumpfdotterblume, Schwertlilie im Wasser, darüber Vergissmeinnicht, Blutweiderich, Mädesüß, Lichtnelke, Segge |
| Trittsteine durchs Wasser | acht flache Steine im Schrittmaß, zwei im Bach, Schaum dahinter; begehbar |
| Kleine Bohlenbrücke | zwei Rundhölzer auf Steinen, graue Bohlen, keine wie die andere, leicht gewölbt, Handlauf aus Ästen; begehbar |
| Bank am Wasser | Bohle mit Baumkante auf zwei Steinen, Lehne aus Schwarten, Sitzstein, Weidenkorb mit Decke, Kissen, Laterne; drei Sitzplätze („Hinsetzen“) |
| Lichter am Wasser | Laternen, Windlichter im flachen Wasser und am anderen Ufer, eine Laterne am Schäferhaken über dem Bach |
| Kleine Plätscherstufe | ein Bogen loser Steine, das Wasser steht darüber höher und fällt in der Mitte über einen flachen Stein; Schaum, Plätschern |
| Wasserrad für Kinder | zehn Schaufeln, die Achse in zwei Astgabeln, es dreht sich |
| Wurzelstock und Schwemmholz | bemooste Wurzeln bis ans Wasser, silbergrauer Stamm, Farn, Funkie |
| Vogeltränke und Kräuterkorb | ausgehöhlter Stein mit Wasser, Landestein, bepflanzter Weidenkorb |

**Am Abend** gehen alle Kerzen in der Dämmerung von selbst an: Flamme, weicher Schein, Lichthof auf dem Boden und ihre zitternde Spur auf dem Wasser. Tagsüber
wird davon nichts gezeichnet. Das eine gemeinsame Licht des Gartens geht zur nächsten Gruppe – Steine und Blätter daneben sind wirklich beleuchtet. In den
warmen Nächten von Mitte Juni bis Ende Juli leuchten sechzehn Glühwürmchen: einige sitzen im Gras, andere treiben langsam über die Böschung.

**Der Bach selbst** lief zwischen zwei schnurgeraden Linien durch kurzen Rasen. Am echten Platz schwingt sein Rand jetzt um bis zu 16 cm (Buchten, kleine Kiesbänke), der Boden
der Böschung ist dunkler und fleckig, und solange der Garten geplant wird, ist die Böschung eine ungemähte Wiese: Grasbüschel in dichten und dünnen Schwüngen, jeder mit
eigenem Grün, überhängende Halme, Steine, Moos, Segge, Farn, Lichtnelken, Mädesüß und Blutweiderich, dazu die Wurzeln der Bäume, die nah am Wasser stehen. Was geplant ist, sitzt
mitten darin: Das Gras reicht bis an seinen Umriss und lässt Steine, Bohlen und Lichter frei.

**Der Berater** sagt zu jedem Ding, wie man es baut, und in einem Satz, was am Gewässer gilt: nichts fest im Bachbett, der Randstreifen bleibt frei von Bauten; Steg, Mauer und
Stufe vorher mit der unteren Wasserbehörde klären.

## Technik

| Datei | Inhalt |
|---|---|
| `gbau/gb_bachufer.js` (`GBUFER`, rein) | wo ein Ding am Bach steht (`ort`), Höhe der Böschung, Dreiecke von Stein, Pflanze, Rohr, Brett, Korb, Kissen, Wasserband; 26 Pflanzenarten mit Jahreslauf; Preise, Stunden |
| `gbau/gb_bachufer_bild.js` (`GBUFERBILD`, rein) | ein Bild 512 × 512 für alle Pflanzen, im Browser gemalt (0,2 s, in Scheiben) |
| `gbau/gb_bachufer_mat.js` (`GBUFERMAT`) | zwei Materialien: Stein (Flechte, Moos, nass bis eine Handbreit über dem Wasser) und Grün; Füße auf der Böschung; die Vorschau am Zeiger |
| `gbau/gb_mehr_bach.js`, `gb_bachdinge.js`, `gb_bachspiel.js` (rein) | die elf Sorten, die fertigen Ecken, Worte des Beraters |
| `gbau/gb_bachrand.js` (`GBBACHRAND`, rein), `gg/gg_bachrand.js` | der Rand des Bachs, Stück für Stück gebaut (`?nobachrand`, `GGBACHRAND.schalte(false)`: wie vorher) |
| `gg/gg_bachlicht.js` (`GGBACHLICHT`) | Schein, Lichthof, Spur auf dem Wasser, Glühwürmchen: ein Netz, ein Zeichenaufruf für alles Licht am Bach |
| `gg/gg_bachleben.js` (`GGBACHLEBEN`) | Sitzplätze, Wasserrad, Plätschern |
| `gg/gg_bachufer.js` (`GGBACH`) | das Regal |
| `garden/stream_geo.js`, `garden/stream.js` | `bucht`, `ufer`: der schwingende Rand, nur mit `LAGE.an` (sonst ist jede Zahl wie vorher); Steine im Bach rund und grau |

Ein Ding sagt mit `T.ufer`, wo es hingehört: `vorn` (Abstand seiner Vorderkante von der Bachmitte) oder `quer: true` (es liegt über dem Bach, `versatz` neben der Mitte), `rand`
(welcher Teil des natürlichen Ufers ihm weicht), `karte` (Blick des Kartenbilds). `B.info.ufer` trägt `lampen`, `sitze`, `rad`, `klang`, `umriss` (bis dahin reicht das lange
Gras, sonst `bareForm`) und `frei` (Kreise, in denen keines wächst).

## Kosten

Je Ding 3 000 bis 22 000 Dreiecke in 2 bis 7 Netzen, vom Plan-Bündel zusammengelegt. Der natürliche Rand: je 12 m Bach rund 22 000 Dreiecke in zwei Netzen, höchstens drei Stück,
nur bis 70 m von der Kamera und nur beim Planen; auf schwachen Geräten halb so viele Büschel. Beim Ziehen eines Dings wartet er, bis es liegt. Zwei neue Programme (Stein, Grün)
und ein kleines für die Lichter, alle vorher übersetzt. Kein neues Licht. Gemessen (Lauf 51213965339, Rand noch dünner): 184 → 186 Programme, mit Steingarten und Kräuterufer 187;
nachts 505 Aufrufe, 1,9 Mio. Dreiecke im ganzen Bild.

## Noch offen

- Geschätzt: Breite und Tiefe des Bachs (0,5 m Wasser je Seite, 0,8 m tief), ob am Gartenufer Wurzeln stehen – mit Falkos Fotos vergleichen.
- Der natürliche Rand ist an, solange „Garten planen“ offen ist; beim freien Gehen in der Welt steht der Bach wie vorher.
- Kein Bauheft für die Dinge am Bach (Flächen haben keine Bauphasen).
- Die Kartenbilder stammen aus dem Lauf 51213965339; mit dem dichteren Gras neu aufnehmen (`:bilder`), Lichter und Abendplatz dort bei Nacht, das Wasserrad aus der Hocke.

## Tests

`python3 viz3/test/run.py natur_bach` (Platz, Stand auf der Böschung, Kosten, Bilder am Tag), `:abend` (Lichter, Sitzen, Gehen über Brücke und Steine, fertige Ecken, Bilder nachts),
`:zeichnung` (alte Lage), `:bilder` (Kartenbilder 400 × 300 nach `out/natur_bach/bau-….jpg`, `vorlage-….jpg`; einspielen in `viz3/extra/garten-bilder/dist/gbau/bilder`, dann
`python3 tools/garten/bilder.py --index`). Einheitentests: `viz3/test/unit/natur_bach.test.mjs`.

Stand 23.12., 03:10: letzter Lauf auf GitHub 51213965339 (Commit 96fbdc9): Abend 9/9, Karten und `garten_wasser2` grün; am Tag und in der alten Lage je 55/56 – die Wurzeln des
Stumpfs hingen am Ansatz in der Luft, behoben. Alles danach (dichte Wiese an der Böschung, Schaum, Glühwürmchen, Lichthof, frischeres Grün, Schatten der Büschel) ist mit lint und
Einheitentests geprüft und in einem kleinen Software-Bild angesehen, aber noch nicht im Browser gelaufen.

## Für den Lead

- Kleine Haken in geteilten Dateien, alle mit `// natur-bach`: `gb_3d.js`, `gb_modus.js`, `gb_katalog.js` (`vorlage`), `gb_mehr.js` (`gruppen`), `gb_regeln.js`, `gb_liste.js`,
  `gb_projekte.js`, `gg_griff.js`, `gg_geist.js`, `modules.txt`.
- Geänderte Prüfungen: `gbau.test.mjs` (Dinge mit `T.ufer` bauen sich selbst), `garten_bilder.test.mjs` (auch die fertigen Ecken am Bach brauchen ein Bild).
