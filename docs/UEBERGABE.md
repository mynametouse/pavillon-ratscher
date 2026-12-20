# Übergabe – Stand und offene Punkte (25.10.2026, spät)

Für eine neue Claude-Code-Sitzung (lokal, Desktop oder Cloud), die den Kern-Chat übernimmt. Erster Satz an sie: „Lies docs/UEBERGABE.md und
mach mit den offenen Punkten weiter.“ Zuerst lesen: `CLAUDE.md`, dann `docs/WORKFLOW.md` (bauen, testen, veröffentlichen, Wiederanlauf),
`docs/ARCHITECTURE.md` (Modulkarte, Dienste), `docs/PARALLEL.md` (Belegung, Absprachen; `git fetch -q origin && git show
origin/src:docs/PARALLEL.md`) und `docs/plans/plan_phase2.md`. Der Stand für Menschen liegt zusätzlich im Claude-Projekt „Garten“
(`claude/pavillon-ratscher-stand.md`, `claude/pavillon-entwicklung.md`); Agenten und Cloud-Sitzungen können es nicht lesen – maßgeblich ist
dieses Repo. Diese Datei wird nach jedem größeren Schritt nachgetragen (Falko, 25.10.: „alles dokumentieren, damit du nicht den Kontext
verlierst“).

## Worum es geht

Browser-3D-Modell und Spiel „Pavillon Ratscher“ von Falko Carl (three.js r169, ES-Module, Oberfläche Deutsch, Code-Kommentare Englisch).
Repo `mynametouse/pavillon-ratscher`. Der Kern-Chat arbeitet mit Falko, führt grüne Zwischenstände der Hilfs-Agenten zusammen und
veröffentlicht.

## Stand

- **20.12.2026: V21o, V21p und V21q sind live** (`live` 35f250d5f; Falko stellte den Stand selbst live, Qwen-Steuerung): V21o „Gestaltungsvorschläge in acht Stilen“: Im Regal „Ideen“ zeichnet ein Klick den ganzen Garten neu – Bauerngarten, Naturgarten, japanisch, modern, Landhaus, Selbstversorger, mediterran oder skandinavisch, um die Gebäude von heute herum, Pflanzen nach 10 Jahren. V21p „Genauer planen am Haus“: Im Plan und auf dem gedruckten Maßplan sind alle Türen und Fenster eingezeichnet, nicht nur die Haustür. Der Berater warnt, wenn etwas auf Tisch, Bank oder Tank von heute geplant ist. V21q „Gartenkalender“: In „Plan & Listen“ steht für jeden Monat, was zu pflanzen, zu pflegen, zu ernten und vor Frost zu schützen ist.
- **19.12.2026: „Garten gestalten“ wird langfristig weiterentwickelt** (Falko: „lass langfristig das gartenprojekt weiterentwickeln“). Qwen baut nach
  einem Fahrplan in fünf Etappen, die geplante Claude-Aufgabe „Qwen-Steuerung Pavillon“ prüft, führt zusammen und stellt geprüfte Stände live (Versionsplan und Fahrplan: Projekt-Dokument
  `claude/pavillon-fahrplan.md`, Belegung in `docs/PARALLEL.md`). Was in den Einträgen darunter für den Gartenmodus „offen“ heißt, gehört damit
  dorthin. Außerdem laufen die 218 Themen-Tests des Prüfpakets wieder (`src` ba204d93b, seit dem 18.11. waren sie nicht gestartet).
- **18.12.2026: V21n – Gartenplaner mit 109 Pflanzen ist live** (`live` 3bea4abf0; Qwen-Steuerung): 65 neue Arten mit Bildern, Gemüse und Kräuter als Beet-Zeichnungen, Bildbudget 16 MB (`docs/features/pflanzen.md`, „Zweite Runde“). Offen daraus: eigene Zeichnungen für Grünkohl, Mangold und Liebstöckel; `docs/plans/realismus_kandidaten.md` wartet auf eine Auswahl.
- **17.12.2026, 00:49: V21m – Standbild wie ein Foto ist live** (`src`/`live` f1873e38a): steht die Kamera, mittelt `render/standbild.js` das Bild aus bis zu 16 Proben mit um Bruchteile eines Pixels verschobener Kamera – glatte Kanten, ruhiges Laub, AO ohne Rauschen (`docs/features/standbild.md`). Offen daraus: auf Falkos Laptop nicht gemessen; weiche Schatten im Standbild (Ableitungen des Schattenorts außerhalb von Verzweigungen wegen Direct3D) nicht gemacht; kein Schalter im Menü Grafik (nur `?nostandbild`). Falko wählte am 16.12. 23:18 außerdem „Häuser echt“ und „Bäume und Pflanzen echt“, dann „nur eine Sache schnell fertig“ – die beiden sind nicht begonnen.
- **16.12.2026, 11:31: V21l – Block 3b „Zeichenaufrufe bündeln“ ist live** (`src`/`live` 21811f925): die geplanten Dinge gebündelt gezeichnet (`GBBUENDEL`), Kleines in der Ferne im Vogelblick und Plan nicht gezeichnet, das Innere geschlossener Häuser aus der Ferne aus, Türen und Sägekopf zusammengefasst (`FERN`, `FERNBUENDEL`), ein billigerer Schattendurchgang (`SCHATTENWAHL`); auf „mittel“ 14–31 % weniger Aufrufe im Bild und 35–47 % weniger im Schatten, das Bild gleich (`docs/CHANGELOG.md`). Offen daraus: auf Falkos Laptop selbst nicht gemessen (hakt das Greifen noch?); Türen geplanter Dinge nicht gebündelt, ihre Einrichtung nur aus der Ferne ausgeblendet; das Auto „kombi“ nicht zusammengefasst; die Bilder der Stil-Varianten (`gg_stile`) nehmen die Ebenen der Hauptkamera – kleine ausgeblendete Dinge fehlen in ihrem Hintergrund; beim Zoomen im Vogelblick verfallen Schatten-Bündel, deren kleine Teile `FERN` umschaltet, und entstehen 1,5 s nach dem Stillstand neu – eine Schattenkarte dazwischen (der Kasten springt in 8-m-Schritten) kostet wieder Aufrufe je Teil (Abhilfe: das Umschalten durch `FERN` im Bündel nicht als Änderung zählen); beim Ziehen wird die ganze Schattenkarte neu gezeichnet (nur ein Ausschnitt: nicht gemacht); Block 3a (komprimierte Texturen) wartet auf Falkos Test von `?tex2=1`. Die Nacht 15./16.12. ist damit abgeschlossen.
- **16.12.2026, 07:18: V21k – Block 1 und 2 sind live** (`src`/`live` bb27f36f1): Rasen von oben mit Flecken, Trampelpfad und Dunkel unter den Kronen, Schatten über dem ganzen Garten im Vogelblick; Rasen und Wiese im Winter oliv, Schilf strohfarben, Kübel drinnen; Staustufe, Holzsteg, Trittsteine, Mündung in den Teich; Größengriffe im Vogelblick, „Ganze Linie“; Umbau „Als Heute übernehmen“, Garage und Carport; Gruppen im Regal „Bestand“, Boden unter Bäumen von heute (`docs/CHANGELOG.md`). Offen daraus: im Plan nach dem Setzen gewählt bleiben (Frage an Falko – ändert `garten_rahmen`/`gartenbau`); die Fließrichtung eines Bachlaufs folgt der Absteck-Reihenfolge; eine Staustufe steht auf einem kahlen Erddamm; Boden unter Bäumen erst nach dem Neuladen; Größe von Garage und Hütte; Birke und Fichte brauchen ein Bild fürs Regal (`tools/garten/bilder.py`); noch Juni im Januar: Geranien in den Blumenkästen des Bungalows, Grashalme von `bewuchs` nah an der Kamera, die Wiese am fernen Hang, Farne und Löwenzahn, die Dorflinde (`docs/features/garten-jahr.md`); die Trampelpfade hängen an den Türen von heute, nicht an verschobenen Gebäuden eines Entwurfs; nah ändert der Rasen seine Farbe nur schwach (`docs/features/garten-echt.md`); wasser2: ein Schattenprogramm der Pflanzen der Welt entsteht lokal beim ersten Blick auf eine Bachmündung (nicht auf Actions). Block 3b „Zeichenaufrufe bündeln“ läuft (drei Hilfs-Agenten bis 09:30, `docs/PARALLEL.md`).
- **16.12.2026, 05:03: V21j – „schnell“ schärfer** (`render/render.js`, `src`/`live` 2d85791cd; Fund von `garten-echt`).
- **16.12.2026, 04:25: V21i – das Dach des Bungalows wie die Holzhütte, auch im Spiel** (`garden/bungalow.js`, `src`/`live` f8ed3d450). Die Tests `walk`, `realviews`, `perfbase`, `menu` sind im Feature-Lauf rot, unabhängig davon (`docs/PARALLEL.md`, 16.12. 04:25).
- **16.12.2026, 03:40: V21h „Garten gestalten: Abstecken ohne Haken, Bestand richtigstellen Teil 2, Jahreszeiten im Dorf, Schatten unter Gebäuden und Bäumen“ ist live** (`src`/`live` 4c4ba4c6d; Straßen-Chat). Danach ist nichts mehr in Arbeit. **Offen, je Thema mit Stand in `docs/features/garten-<thema>.md` und ungetestetem Zwischenstand auf `wip/garten-<thema>`:** `wasser2` – Staustufe, Steg, Trittsteine, Bachlauf in den Teich (der große Zwischenstand liegt auf `wip/garten-wasser2`); `umbau2` – „Als Heute übernehmen“ für einen Umbau, Garage und Carport (Zwischenstand auf `wip/garten-umbau2`, der Lauf auf 54c1aaa55 war rot); `oeffnung` – Fenster und Türen an Gebäuden von heute (Zwischenstand `wip/garten-oeffnung`); `klar` – `GG.falt.alles` für Tests anderer, Feinschliff; `griff3` – Größengriffe im Vogelblick (geschrieben, ungetestet), eine abgesteckte Linie als Ganzes verschieben; `bestand2` – Größe von Garage und Hütte (Frage an Falko: ist die Platte selbst kleiner?), Regal-Gruppen „Hier steht ein Baum“/„Richtiggestellt“; `echt` – Rasen von oben, Schatten unter Pflanzen des Planers; `jahr` – Rasen nach Jahreszeit braucht den Diff für `world/roads.js`/`garden/env.js`. Diffs für gemeinsame Dateien: `docs/PARALLEL.md`, 16.12. 03:40. Die Agenten der Nacht sind fertig; wer weitermacht, startet neue mit den Aufträgen `docs/plans/auftraege/garten-nacht.md` + `garten-<thema>.md` und dem Zusatz „continue on the existing branch“.
- **16.12.2026, 02:51: V21g „Garten gestalten: klare Menüs, Fenster und Türen, Quellstein, Schatten am Boden, Umbauen in den Listen“ ist live** (`src`/`live` 6421fa9b1; Straßen-Chat). Nacht 15./16.12. mit acht Hilfs-Agenten; sie stoppten gegen 00:45 am Nutzungslimit, veröffentlicht ist, was grün war (`docs/CHANGELOG.md`, V21g). **Offen und gesichert, nichts verloren:** je Agent der Zweig `feat/garten-<thema>` und `wip/garten-<thema>` (dazu, was bei Stopp ungetestet im Arbeitsbaum lag); Aufträge `docs/plans/auftraege/garten-nacht.md` + `garten-<thema>.md`; Stand je Thema `docs/features/garten-<thema>.md` auf dem Zweig. Die Agenten lassen sich mit ihrem Verlauf fortsetzen. Weitere Stände dieser Nacht stehen darüber, sobald sie live sind.
- **11.12.2026, 11:08: V21f „Garten gestalten: Wasser“ ist live – danach Pause auf Falkos Wunsch** (`src`/`live` 42d9d37e7; Straßen-Chat).
  Falko, 10:44: „die nächste Version live nehmen, die möglich ist, und dann erstmal stoppen und pausieren“. **V21f:** Runder Teich,
  Langer Teich, Teich in freier Form und Bachlauf (`gbau/gb_bau.js` `gewaesser`/`kette`; `gb_3d.js` `w_bach`, `teichEbene`;
  `GBKAT.wasser(id)`; die beiden abgesteckten über `T.pflock === 'linie'` in `gg/gg_griff.js`); `docs/features/garten-wasser.md`,
  Tests `garten_wasser.test.mjs` (6), `garten_wasser.py` (15), Liste `viz3/extra/garten-wasser/tests.txt`. **Damit sind die fünf
  Schritte aus Falkos Reihenfolge vom 10.12. live** (1 Finden/Greifen/Flüssiger V20u · 2 Bestand richtigstellen V20v, V20w ·
  3 Anbauten und Umbauen V20x–V20z · 4 Realismus V21a–V21d · 5 Wasser und Zäune V21e, V21f). **Nichts in Arbeit, kein offener
  Kandidat.** **Wer weitermacht, fragt Falko zuerst nach seinem Eindruck und der Richtung.** Offen und nicht begonnen (angeboten,
  nicht bestellt): Fenster und Türen der Gebäude von heute versetzen, Durchgang vom angebauten Raum ins Haus; ein Tor, das in eine
  Zaunlinie einrastet; das Umbau-Material in „Plan & Listen“; „steht nicht (mehr)“, fehlender Baum, Baumgröße, Größen der Gebäude von
  heute; Dorfbäume mit Jahreszeit; Dach des Bungalows im geplanten Zustand (Frage an Falko gestellt); Quellstein, Stufe, Steg und
  Pumpe für den Bachlauf. **Merken:** (1) der Berater prüft 120 ms verzögert – Tests warten, bevor sie `GBAU.warnings` lesen;
  (2) das Gelände des Gartens ist im Modell eben; (3) `wetter` ist rot, unabhängig vom Gartenmodus (`docs/PARALLEL.md`, 11.12. 07:37);
  (4) der Zweig `feat/garten-vergleich` liegt noch auf GitHub (Löschen war dem Chat nicht erlaubt).
- **11.12.2026, 10:26: V21c + V21d + V21e „Garten gestalten: Körnung, Zäune und Tore“ sind live** (`src`/`live` 6cabe5acb; Straßen-Chat) –
  Schritt 4 zu Ende und Schritt 5, erster Teil. **V21c:** die Espen des Dorfs sind im Sommer grün (`garden/laub_jahr.js` `dorfEspen`:
  Instanzfarben der 3D-Espen in `RATSCHER.mid`, ferne Karten `RATSCHER.trees` mit dem Bild einer anderen Laubbaumart über `aKind`;
  `world/ratscher.js` unverändert). **V21d:** Kies, Mulch, Erde, Sand mit Körnung (`gbau/gb_3d.js` `korn`/`kornBild`, im Browser
  gezeichnete Bilder, kein neues Programm; `erde` ist jetzt ein eigenes Material des Gartenmodus). **V21e:** sechs Zäune und zwei Tore
  (`gb_bau.js` `zaunNeu`, `gb_3d.js` `draht`/`torLeaf`; Torflügel sind Türen; `docs/features/garten-zaeune.md`). Tests: `garten_laub`
  (17), `garten_korn` (6), `garten_zaeune` (12), Themenlisten `viz3/extra/garten-realismus/tests.txt` und `garten-zaeune/tests.txt`.
  **Für die nächste Sitzung:** (1) `garten_umbau.py` drückt seine Knöpfe über das DOM, wenn GitHubs Rechner den Seitenaufbau anhält
  (zwei rote Runden am selben Klick nach einem zurückgehaltenen Seitenbild; `docs/PARALLEL.md`, 11.12. 10:26). (2) Das Gelände des
  Gartens ist im Modell eben (`KERN.ground` = 0, nur der Graben des Bachs schneidet ein). (3) `GBAU.add` rundet Orte auf 10 cm –
  abgesteckte Stücke (Zäune, Wasser) können an den Enden bis 14 cm versetzt sein. **In Arbeit: V21f Wasser** – Runder Teich, Langer
  Teich, Teich in freier Form und Bachlauf (abgesteckt), lokal grün im Arbeitsbaum des Straßen-Chats (`docs/features/garten-wasser.md`).
  **Offen:** Dorfbäume ohne Jahreszeit; Dach des Bungalows im geplanten Zustand glatt (Frage an Falko); ein Tor rastet nicht in eine
  Zaunlinie ein; `wetter` rot.
- **11.12.2026, 08:19: V21a + V21b „Garten gestalten: Realismus“ sind live** (`src`/`live` 9b0707aa0; Straßen-Chat) – Schritt 4 von
  Falkos Reihenfolge, erster und zweiter Teil. **V21a (Pflanzen und Bäume):** die Bäume und Heckensträucher des Gartens
  (`garden/trees.js`) tragen die Jahreszeit des Spieldatums – `garden/laub_jahr_rein.js` (`LAUBREIN.zustand(doy, art)`: Phase, Anteil
  der Blätter, Farbfaktoren; Tage je Art) und `garden/laub_jahr.js` (`LAUBJAHR`). **Wichtig für alle, die mit `TREES[art]` zeichnen:**
  Blattmaterial, Bild und Blattkarten der Arten sind geteilt (Gartenplaner, Dorf, Städte, Grenzland, Zukunft) und bleiben
  unverändert; gesetzt werden nur die eigenen Laub-Netze des Gartens (in `TREEG`, in den Gruppen der Bauphasen, der Ring jenseits von
  55 m): Instanzfarbe mal Jahreszeit, und `mesh.geometry` ist dort ein Zwilling der Blattkarten (dieselben Attribute, eigener
  gemischter Index, eigener Zeichenbereich – kahl = 0). Espe und ein Heckenstrauch (gelber Herbstzweig `aspen_color.png`) sind im
  Sommer über die Instanzfarbe grün getönt. Die alten Apfelbäume (Modell `island_tree_02`) bekommen eine Laubkrone (ein
  Instanz-Netz `apple crowns` mit dem Blattmaterial von `TREES.apple`, in `BAUMREG` eingetragen – gefällt und richtiggestellt geht sie
  mit). Der Tag wird je Spieltag und bei Datumssprüngen gelesen (`DN.e0` + Uhr-Tag – die „Jahreszeit“ des Gartenmodus stellt
  `DN.e0`). `?nolaubjahr` schaltet ab. **V21b (Boden und Wasser):** der Gartenteich – `w_wasser` ist ein eigenes Material mit dem
  Shader-Programm des Bachs (`gbau/gb_3d.js` `stillesWasser`: sucht einmal das Material mit dem Schlüssel `brook` in der Szene, klont
  es, eigene Zeit-Uniform; kein neues Programm), drei flache randlose Scheiben auf einer Höhe (`scheibe`, Bild in Metern `uvm`),
  Kiesstreifen `w_ufer`, gerundete Feldsteine (`K.ball(…, { knorrig, s, rot })`), alles `w_…` (waagerecht, am Hang auf dem Damm);
  das Wasser des Badezubers ebenso. Doku `docs/features/garten-realismus.md`, Tests `garten_laub` (Unit 6, Browser 15),
  `garten_teich` (Unit 4, Browser 11), Themenliste `viz3/extra/garten-realismus/tests.txt`. **Gelernt:** (1) der erste Entwurf von
  V21a setzte Farbe, Sichtbarkeit und Zeichenbereich am geteilten Blattmaterial und an `K.lg` – das hätte die Pflanzen des
  Gartenplaners doppelt gefärbt und die Bäume anderer Module ausgedünnt; vor dem Ändern eines `TREES`-Teils immer `grep TREES` über
  `viz3/src`. (2) `viz3/test/wetter.py` ist rot, unabhängig von V21a/V21b (drei Prüfungen, auch mit `?nolaubjahr`; `docs/PARALLEL.md`,
  11.12. 07:37) – nicht in der Themenliste. **Offen:** die Bäume des Dorfs (`world/ratscher.js`) haben keine Jahreszeit; Rasen und
  Wiese bleiben im Winter grün; Teiche in freier Form und Wasserlauf (Schritt 5). **In Arbeit:** V21c (die Espen des Dorfs im Sommer
  grün – Instanzen von `RATSCHER.mid` getönt, ferne Karten `RATSCHER.trees` mit dem Bild einer anderen Laubbaumart) und V21d (Kies,
  Mulch, Erde, Sand mit Körnung: `gb_3d.js` `korn`), beide lokal grün im Arbeitsbaum des Straßen-Chats.
- **11.12.2026, 06:02: V20z „Garten gestalten: Umbauen“ ist live** (`src`/`live` 0d019d957; Straßen-Chat) – Schritt 3 von Falkos
  Reihenfolge, dritter Teil; damit ist Schritt 3 (Anbauten und Umbauen) veröffentlicht. Bungalow, Holzhaus, Waschhaus und Werkstatt
  haben in den Eigenschaften „Umbauen“: Fassade in einer Farbe des Katalogs, Dach mit einer Deckung des Katalogs. Im Entwurf als
  `best.umbau = { [key]: { farbe?, dach? } }` (`gbau/gb_umbau_rein.js`: Format, Kosten, `dachRat`); `gbau/gb_umbau.js` erkennt Fassade
  und Dachdeckung **am Modell** (Netze je Material, gemessen nach Blickrichtung der Flächen – keine Datei der Gebäude angefasst),
  tauscht Material und, für die Deckung, die Geometrie gegen eine Kopie mit Texturkoordinaten in Metern; `GBBEST.anwenden` ruft
  `GBUMBAU.setze` (Entwurfswechsel, Rückgängig, „Vorher“ folgen). Doku `docs/features/garten-umbau.md`, Tests `garten_umbau` (Unit 4,
  Browser 16 Prüfungen), Themenliste `viz3/extra/garten-umbau/tests.txt`. **Offen:** Fenster und Türen versetzen, Wände öffnen
  (Durchgang zum Anbau), Material in „Plan & Listen“, „Als Heute übernehmen“ für einen Umbau. **Als Nächstes: Schritt 4,
  Realismus-Durchgang.** Erster Befund (Bilder des Gartenmodus am 1. Juni): die Sträucher der Heckengürtel tragen das gelbe
  Espenlaub des Baumbaukastens (`aspen_color.png`) und die Apfelbäume (`island_tree_02`) fast kein Laub – Herbst im Juni; das Wasser
  des Gartenteichs ist eine flache blaue Scheibe mit kantigen Steinen.
- **11.12.2026, 05:35: V20x + V20y „Garten gestalten: Anbauten“ sind live** (`src`/`live` db37034c5; Straßen-Chat) – Schritt 3 von
  Falkos Reihenfolge, erster und zweiter Teil. **V20x:** Gruppe „Anbauten“ im Regal „Bauten“ – **Vordach am Haus** und **Veranda am
  Haus** (`kind: 'offen'`, `anbau`; `gbau/gb_bau.js` `anbau()`): in Reichweite einer Hauswand (Gebäude von heute oder geplantes
  geschlossenes Haus) rasten sie an (`gbau/gb_anbau_rein.js` `wand()`, `gbau/gb_anbau.js`: `an`, `traufe`, `aufz` werden bei jeder
  Änderung neu bestimmt – `gb_modus.js` `anbauten()`), das Dach endet unter der am Modell gemessenen Traufe oder sitzt, wo man darunter
  nicht stehen könnte, auf dem Dach (Bungalow). **V20y:** die Holzterrasse rastet ebenso an (`anWand`); **Raum am Haus** und
  **Wintergarten am Haus** (`kind: 'haus'`, `anbau: 'raum'`): `haus()` mit `rueck` (Pultdach hoch an der Rückwand, Tür vorn), `raumFit()`
  passt Höhe und Neigung unter die Traufe (bis 1,95 m vorn) oder baut höher als die Traufe (`ueber`, an der Traufseite mit Kehlrinne);
  `build()` gibt für diese Typen die gewünschten Optionen zurück und baut mit den angepassten. Doku `docs/features/garten-anbau.md`,
  Tests `garten_anbau` (Unit 14, Browser 19 Prüfungen), Themenliste `viz3/extra/garten-anbau/tests.txt`. **Gelernt:** der Themenlauf
  von V20x fiel an `garten_rahmen`, das fest 13 Karten im Regal „Bauten“ zählte – der Test zählt jetzt am Katalog. **Offen:** kein
  Durchgang vom Raum ins Haus und der zurückgeschnittene Dachüberstand bleibt sichtbar (Gebäude von heute lassen sich nicht schneiden);
  ein Giebelhaus in seiner Form verlängern; der Anbau wandert nicht mit seinem Haus. **In Arbeit: Schritt 3, dritter Teil „Umbauen“**
  (V20z im Arbeitsbaum des Straßen-Chats: `gbau/gb_umbau.js`, `gb_umbau_rein.js`, `gg/gg_umbau.js` – Fassade streichen, Dach neu
  decken; lokal grün, noch nicht veröffentlicht).
- **11.12.2026, 03:47: V20v + V20w „Garten gestalten: den Bestand richtigstellen“ sind live** (`src`/`live` 0db74df69; Straßen-Chat) –
  Schritt 2 von Falkos Reihenfolge. **V20v:** ein Baum von heute wird im Gartenmodus an seinen echten Platz gezogen; das ändert nicht den
  Entwurf, sondern den Grundstücksplan (`site.heute.baum = [[x0, y0, dx, dy] …]`, benannt nach dem Platz laut `site.js`): gilt in jedem
  Entwurf, bei „Vorher“ und im Spiel, liegt in `pav-site` dieses Browsers und geht mit `plan.json` („Teilen“ → „Für alle veröffentlichen“,
  `hv: 1`) auf andere Geräte. Die Bäume werden weiter am Platz laut `site.js` gebaut und danach verschoben (`GBBEST.grund`); was beim Start
  um den Stamm gemalt wird, fragt `HEUTEFIX.orte()` (`garden/heute_frueh.js`, früh geladen). Entwürfe als Datei (`gg/gg_datei.js`).
  **V20w:** „Als Heute übernehmen“ für Gebäude (Grundlage = `site.bld`) und kleine Dinge (`site.heute.ding`, Grundlage unter der Änderung
  des Entwurfs in `gbau/gb_bestand.js`). Doku `docs/features/garten-richtig.md`, Test `garten_richtig` (25 Prüfungen), Themenliste
  `viz3/extra/garten-richtig/tests.txt`. **Gelernt:** `garten_griff` fiel in zwei von vier Läufen an derselben Stelle aus (nach dem
  Loslassen von Alt fängt der Browser der Testrechner die Maus nicht immer von selbst) – der Test nimmt jetzt den nächsten Klick ins Bild
  und schreibt auf, was der Browser meldet. **Offen zu Schritt 2:** „steht nicht (mehr)“ für Bäume und Dinge als Heute, fehlende Bäume
  ergänzen, Größen der Gebäude von heute. **In Arbeit: Schritt 3, Anbauten** – erste Fassung im Arbeitsbaum des Straßen-Chats
  (`gbau/gb_anbau.js`, `gb_anbau_rein.js`, `gb_bau.js` anbau(), Typen `anbau-vordach`, `anbau-veranda`; noch nicht veröffentlicht).
- **11.12.2026, 02:20: V20u „Garten gestalten: flüssiger und griffiger“ ist live** (`src`/`live` 0145069da; Straßen-Chat). Falko hat am 10.12. per
  Fragen die Richtung festgelegt (wörtlich und vollständig im Projektdokument `claude/pavillon-gartenplaner.md`, Abschnitt „Richtung seit
  10.12.“): Schwerpunkt Garten gestalten; erst das Störende, dann Neues; Reihenfolge **1 Finden/Greifen/Flüssiger (V20u, fertig) → 2 Bestand
  richtigstellen und speichern (große Bäume verschieben, Korrektur als neues „heute“ für alle Geräte, Entwürfe als Datei) → 3 Anbauten und
  Umbauen (ihm wichtiger als Verschieben) → 4 Realismus-Durchgang → 5 Wasser und Zäune**; jede Version so schnell wie möglich live.
  V20u: `docs/features/garten-tempo.md` (Messung `viz3/test/garten_tempo.py`, Test `garten_flott`). Zwei markierte Haken in gemeinsamen
  Dateien (`core/assets.js` transmission = 0, `world/siteplan.js` gemerkte Bühnengröße und `onCam`). **Gelernt:** ein `feat/*`-Push ohne
  neue Commits (derselbe Stand wie `kern/garten`) startet keinen Feature-Lauf – ein eigener Commit muss dabei sein; Feature-Läufe von
  V20s/V20t hatten `gartenplaner` und `garten_griff` nicht in der Liste – beide schlugen seit V20s fehl (Programm der Pflanzenbilder,
  behoben in V20u); der Testrechner des Chats verliert bei `garten_griff` gelegentlich den Browser (Speicher) – dafür GitHub nehmen.
  Der Vergleichszweig `feat/garten-vergleich` (V20t plus zwei Tests) kann weg. **Offen:** Schritt 2; Start 65 MB (KTX2 live erst nach
  Falkos Prüfung mit `?tex2=1`); rund 1 100 Zeichenaufrufe je Bild im Plan.
- **9.12.2026, nachmittags: V20p–V20t „Garten gestalten“ (Falko 09:39: „bis 20R … in hoher Qualität …, ohne viele Hilfsagenten …
  Pflanzen und Darstellungen wirklich realistisch … alles Bestehende in einem bestimmten Modus verschiebbar … auch wenn man neue
  Gartenideen generiert“; Straßen-Chat session_01WqScFDtq8GSy4n7wU7foJx, ohne Hilfs-Agenten).** Nacheinander: **V20p** Varianten
  und Alter (`stile` 2/3) mit den Möbelbildern (`bilder`); **V20q** Einrichten und Benutzen (`innen`); **V20r** Projektliste,
  Jahres-Regler, Gartenplan zum Drucken (`listen`) und Sonnenkarte, Jahreszeit und Licht (`sonne`) – live bis 12:50; dann **V20s** und
  **V20t** zusammen (V20s ging nicht einzeln live, Abschnitt „Nachrichten“ in `docs/PARALLEL.md`): **V20s** Pflanzen echt
  (`feat/garten-pflanzen`: Beete, Hochbeet, Gewächshaus, Kübel und die Stauden des Planers mit den Bildern der Vegetationsvorlage –
  `gbau/gb_karten.js` GBKARTEN –, Schnitthecke aus gezeichneten Hainbuchenblättern, Wildobst-Hecke aus Sträuchern der Vorlage über
  `window.SITE_STRAEUCHER`, Rasen und Wiese der Vorlage über `window.SITE_KLASSE`, Rauch als Wolken) und den Bestand im Entwurf
  verändern (`gbau/gb_bestand.js` GBBEST, `gg/gg_bestand.js` GGBEST: Gebäude von heute verschieben, drehen, abreißen, ersetzen; Bäume von
  heute fällen – `garden/trees.js` BAUMREG; Ideen mit „Bestand darf weichen“); **V20t** das Kleine von heute (`feat/garten-heute`:
  `garden/heute_reg.js` HEUTE – jedes kleine Ding von Falkos Fotos eine eigene Gruppe mit Kollision und Sitzplätzen, im Entwurf als
  `best['h:' + key]`; Regal „Kleines von heute“ mit Bildern; Ideen räumen weg, was im Weg steht; dazu der Fehler aus V20q in
  `gg/gg_nutzen.js` beim Wechseln zwischen Entwürfen behoben). Feature-Beschreibung
  `docs/features/garten-bestand.md`, `docs/features/garten-pflanzen.md`.
  - **Achtung beim Pushen eines `feat/*`-Zweigs:** ohne eigene `viz3/extra/<thema>/tests.txt` prüft der Feature-Lauf alle Themen (gut
    200 Jobs, belegt die Test-Rechner); `feat/garten-pflanzen` und `feat/garten-heute` haben ihre.
  - **Offen:** Falkos Eindruck am Laptop (Arbeitsplatz, Bestand verändern, Pflanzenbilder); Ideen fällen keine Bäume; die Sträucher und
    Säume der Vegetationsvorlage im Garten sind keine einzelnen Dinge; Kleines von heute ist für den Berater kein Hindernis; Narzissenbild
    außerhalb der Saison; Telefon-Layout.

- **9.12.2026, 09:10: Pause auf Falkos Wunsch nach V20o („Bitte bringe noch Version 20 live und stoppe dann zunächst“; Straßen-Chat
  session_01WqScFDtq8GSy4n7wU7foJx).** Live: **V20n** (9.12. 02:25: Platz-Finder `zonen`; Ideen `ideen` mit sechs Themen, zehn ganzen
  Gärten und Wunsch in Worten über `KI.frage`; Maßstab und Quellenzeile unter der Bibliothek) und **V20o** (src fd4b02654, 09:05,
  Pflicht-Teil grün: Anfassen im Vogelblick und zu Fuß mit Vorschau, Schnellleiste 1–8, Hecken abstecken `griff`; neun Stile `stile`
  Stufe 1; Eigenschaften eines Baus geteilt in `bau` und `bau-rest`). Die Nacht (Falko 01:34: „intensiv weiter … bis 4:50“) endete schon
  gegen 02:30: die Wochengrenze der Nutzung hielt alle Agenten und den Lead an, deshalb ging V20o erst um 09:05 live. Der Stand jedes
  Agenten ist gesichert (WIP-Commit mit `[skip ci]`, ungetestet); die Agenten der Nacht sind beendet – neu starten mit Verweis auf den
  Auftrag und `docs/features/garten-<thema>.md` („Stand“).
  - **Offen, nach Reife** (Zweig `feat/garten-<thema>`): (1) `stile` bbb94db9d: Stufe 2 (Varianten als Bilder, sechs Fassungen des
    gewählten Baus) und 3 (Alter: neu – vergraut – bemoost) gebaut; Lauf 48205949957 29/30 – der Test bricht am Ende mit `TypeError` ab
    (JSON aus `None`), vermutlich nur der Test. (2) `bilder` 6d9816efb: die 100 Möbelbilder gerechnet (Lauf 48202582302: 99/100, der
    Klimamesser fiel nur durch die Prüfung) und eingecheckt (88a3315de); alle Bilder zusammen 4,7 MB von 5 MB. (3) `innen` eb25df48b:
    Einrichten von oben und zu Fuß, Benutzen; Lauf 48200406435: `garten_innen` 23/24 (Dreiecksgrenze), `garten_innen_nutzen` 8/12,
    `garten_innen_ein` 6/10; die Berichtigungen 905b002aa und das WIP sind ungetestet. (4) `listen` a5a786ba1: Projektliste (Lauf
    48201476200: 17/18 – „nichts gebaut vor dem ersten Gebrauch“), Jahres-Regler und Gartenplan zum Drucken (28b1e7100) gebaut,
    ungetestet. (5) `sonne` f27d59c11: Sonnenstunden je Stelle in Plan und Vogelblick, Jahreszeit und Licht mit einem Klick; Lauf
    48202886354 22/23 („Beenden“ mit gesetzter Jahreszeit kehrt nicht zu heute zurück), die Berichtigungen danach ungetestet.
    Vorschlag: nächster Kandidat `stile` 2/3 + `bilder` + `innen`, danach `listen` + `sonne` – je ein Lauf auf dem eigenen Zweig, dann
    `kern/garten`, Pflicht-Teil, live.
  - **Tests anpassen:** `garten_zonen_gg` 6/10 seit `griff` – Bewaffnen im Vogelblick schaltet nicht mehr in den Plan, der Test muss
    ausdrücklich in den Plan wechseln; `garten_bilder` (Bilder im Rahmen, zeitabhängig) war im gemeinsamen Lauf einmal rot, einzeln grün.

- **3.12.2026, 17:15: Pause auf Falkos Wunsch nach V20m („stelle die nächste Version noch live und stoppe dann“; Straßen-Chat
  session_01WqScFDtq8GSy4n7wU7foJx).** Live: **V20k** (12:52, aufgeräumt), **V20l** (15:40, der Arbeitsplatz `GG`), **V20m** (src 0bb3f59f6:
  Maße/Griffe/Einrasten/Messen `masse`, Kameraflug/hier stehen/kleiner Plan/Vorher|Nachher `ansicht`, „Aufbau zeigen“ mit Zuschnittliste und
  fünf Konstruktions-Korrekturen `aufbau`, Bilder der Bibliothek `bilder`, 100 Möbel/Kleinteile `modelle`, Berater nach Bauphase). Alle
  Agenten gestoppt, ihr Stand ist gepusht. Das Fable-Kontingent ist bis 9.12. aufgebraucht – die Agenten liefen danach mit Opus 5.5 weiter
  (fortsetzen mit SendMessage an die Agenten-ID geht; sonst neu starten mit Verweis auf Auftrag und `docs/features/garten-<thema>.md` „Stand“).
  - **Offen, in dieser Reihenfolge:** (1) `griff` (`feat/garten-griff` c9d1eff38, WIP): Anfassen im Vogelblick und zu Fuß, Vorschau,
    Schnellleiste, Abstecken – 17/17 im Rahmen und 74/75 grün vor V20m; danach angepasst, ein Lauf fehlt. Beim Übernehmen: `garten_rahmen.py`
    nach dem Diff in `docs/features/garten-griff.md` anpassen (sonst rot), `hierSetzen()` → `GGGRIFF.setze()`, Speicher-Schlüssel
    `pav-gg-schnell-v1` in `core/save.js`, `gb_3d.js` exportiert `geos`, `release`, `keyOf`. (2) `zonen` (`feat/garten-zonen` e26f7ff36):
    Platz-Finder fertig, 25/25 und 9/10 (Test liest vor dem Neuzeichnen); Schlüssel `pav-gg-zonen-v1` in `core/save.js`. (3) `ideen`
    (`feat/garten-ideen` e23442a1d, WIP): Generator mit sechs Themen, zehn ausgesuchten Gärten, Regal „Ideen“ – ein Lauf fehlt; `KI.frage` in
    `npc/ki.js` nach dem Diff in `docs/features/garten-ideen.md`. (4) `innen` (`feat/garten-innen` ce0116beb, WIP): Möbel als Teile,
    Einrichten von oben und zu Fuß, Benutzen (Sitzen, Liegen, Licht, Saunaofen, Aufguss, Feuer, Zuber, Dusche, Schaukel …), Innenausbau in
    `gb_bau.js` – Läufe 23/24, 17/20, 10/12, Korrekturen ungetestet; Änderungen an `gb_katalog.js`/`gb_bau.js` sind im Branch (markiert).
    (5) `bilder`: Bilder der 100 Möbel (`GBBILD.url('moebel', id)`), Plan in `docs/features/garten-bilder.md`. (6) danach Stufe E
    (Sonnenkarte, Projektliste, Jahres-Regler, Gartenplan als PDF) und F (Stile, Varianten) – Aufträge noch zu schreiben.
  - **Bekannte Testschwächen:** `garten_masse:gg` (Messen-Klick während des Kameraflugs) und `garten_bilder` (Bilder im Rahmen, zeitabhängig)
    waren im gemeinsamen Lauf je einmal rot, einzeln grün; im Browser geprüft: die Karten zeigen ihre Bilder. Seitenbilder (`pg.screenshot`)
    laufen auf Actions oft in die Zeitgrenze – nur über `lib.page_shot`.
  - **Zusammenführen:** `viz3/src/modules.txt` und `viz3/shell/parts.txt` mit `merge=union` (in `.git/info/attributes` des Haupt-Repos);
    danach doppelte Blöcke prüfen (`innen` fand welche).

- **3.12.2026, 12:40: „Garten gestalten“ wird gebaut – alle sieben Vorschläge, mit acht Hilfs-Agenten (Straßen-Chat
  session_01WqScFDtq8GSy4n7wU7foJx).** Falko 11:55: „bitte die Vorschläge alle so umsetzen, in der richtigen Reihenfolge, sodass Stück für
  Stück getestet werden kann“; freie 3D-Modelle (CC0) dürfen geladen werden; mehr ganze Gärten als Inspiration und „eine Funktion …, die neue
  Inspirationen generiert, bis auf die Bauten, die bereits fest sind in der Ausgangslage“. Angeklickt: Ideen-Geber nach Regeln **plus Wunsch in
  Worten (KI)**; stehen bleibt **nur der Bestand von heute** (nicht der Pavillon); die ganzen Gärten **früh, nach dem Platz-Finder**; **so viele
  Hilfs-Agenten wie möglich**. 12:05: „effizient und schnell bei gleicher Qualität … Zwischenversionen live nehmen zum frühzeitigen Nutzen“.
  **Plan** `docs/plans/plan_garten_gestalten.md` (mit Bildern in `docs/plans/garten_gestalten/`), **Aufträge**
  `docs/plans/auftraege/garten-gemeinsam.md` (Vertrag des Rahmens `GG`, Besitz der Dateien, Regeln) und `garten-bilder`, `-zonen`, `-masse`,
  `-ideen`, `-modelle`, `-ansicht`, `-griff`, `-aufbau`; Zweige `feat/garten-<thema>`, Stand mit `bash tools/agents.sh`. Der Lead baut den
  Rahmen (`viz3/src/gg/gg_rahmen.js` …: Leiste, Bibliothek, Eigenschaften, eine Rückgängig-Liste, Entwürfe mit Pflanzen) und führt zusammen.
  Reihenfolge der Versionen: aufräumen → Rahmen → Anfassen und Ansichten → Platz-Finder und Maße → Ideen → Innen → Aussehen und Aufbau →
  Sonnenkarte, Listen → Stile. Zweite Welle der Agenten, sobald Rahmen und Modelle da sind: `innen`, `sonne`, `listen`. Zeitplan, den Falko
  bekommen hat: Rahmen heute ~17 Uhr, Anfassen und Ansichten abends, Platz-Finder nachts, Ideen 4.12. vormittags, Innen 4.12., Aussehen
  4.–5.12., Rest 5.12.
- **3.12.2026, 13 Uhr: neuer Wunsch – der Gartenmodus soll einfacher, nützlicher und echter werden; Konzept liegt vor, noch nichts gebaut
  (Straßen-Chat session_01WqScFDtq8GSy4n7wU7foJx).** Falko 11:15: der Gartenmodus „hat wesentlich mehr Potenzial … zur Inspiration, aber auch
  zur detaillierten Planung“, „die Bedienung muss einfacher werden“, „enorm nützlich … und praktisch“, Gebäude und Objekte „hochrealistisch …,
  auch was den äußeren und inneren Aufbau angeht“, Benutzung der Gegenstände in den Bauten nachprüfen, gestalten „bis auf die
  Inneneinrichtung“, Pflanzen „sowohl beim Begehen als auch bei der Draufsicht“, die „Menüführung zwischen Draufsicht und Begehen“ praktisch
  und gut – „schlag mir relevante Vorschläge vor“. **Geprüft am laufenden V20j** (Grafikstufe „hoch“, rund 70 Bilder): im Modus bleibt die
  Oberfläche des Spiels stehen (Aufgabe, Entdeckerbuch, Jetpack, alte Draufsicht-Leiste, Daten-Ansichten, alte Kopfzeile); fünf Werkzeuge
  nebeneinander (`GBAU`, `GPLAN`, Reiter Pavillon mit `#facade`/`#interior`/Stil, `SITEPLAN`, `PLAN`); anfassen nur im Plan, „Pflanzen“ wirft
  in den Plan zurück; in den geplanten Bauten ist nur die Tür benutzbar, die Einrichtung fest eingebaut, Möbel aus Quadern, Pflanzen als Kugeln;
  „Von außen ansehen“ landet oft in einer Baumkrone. **Konzept „Garten gestalten“** (ein Arbeitsplatz mit Bibliothek links und Eigenschaften
  rechts, anfassen in jeder Ansicht, Vorschau zu Fuß mit Schnellleiste, Hebel Plan · Vogelblick · Zu Fuß mit Kameraflug, innen einrichten und
  benutzen, echter aussehen und „Aufbau zeigen“, Platz-Finder und Sonnenkarte, Ideen und Stile; Reihenfolge A–F) steht im Projekt-Dokument
  `claude/pavillon-gartenplaner.md`, oberster Abschnitt; vier Bilder (Stand heute, Plan, Zu Fuß, Innen) gingen im Chat an Falko. **Wartet auf
  Falkos Auswahl** (Empfehlung: A Bedienung, dann B Platz-Finder); offen auch, ob für das Aussehen freie CC0-Modelle geladen werden dürfen.
  Die Werkzeuge der Bilder liegen nur im Arbeitsordner der Sitzung. Zu berichtigen beim nächsten Schreiben von
  `claude/pavillon-ratscher-stand.md`: bei V20j steht dort „Gebaut vom Kern-Chat“ – es war der Straßen-Chat.
- **3.12.2026: Startbildschirm mit Modus-Wahl, V20j (Straßen-Chat session_01WqScFDtq8GSy4n7wU7foJx; Falko 2.12. 19:25: „beim Start der App
  ein Menü, bei dem man auswählt, in welchen Modus man wechseln möchte“; angeklickt: jedes Mal mit „Weiter“, eigenes Menü je Modus,
  Gartenmodus mit Reitern, alle vier weiteren Modi).** `viz3/src/modus/modus.js` (MODUS) und `docs/features/modus.md`: sieben Modi als
  Kacheln (Bilder `extra/modus/dist/modus/`), „Weiter“, „Modus wechseln“ im Menü, Tabelle `SHOW` für die schlanken Menüs, `?modus=<id>`;
  der Gartenmodus heißt jetzt „Garten & Pavillon planen“ und beginnt im Reiter **Pavillon** (`gbau/gb_pavillon.js`). **Für neue
  Features:** ein Modus = ein `KERN.scenario` + eine Zeile in `MODES` (Start, `on()`, `stop()`); neue Menüeinträge in `SHOW` eintragen.
  Test `viz3/test/modus.py` (13 Prüfungen, echte Maus; braucht ~1,6 GB Browser-Speicher – lokal einmal vom Speicherlimit beendet).
- **2.12.2026: „Garten & Bau planen“, V20c–V20i (Straßen-Chat session_01WqScFDtq8GSy4n7wU7foJx; Falko 2.12. 1:36–1:46: Gartenlauben,
  Saunen, Orangerien, Beete, Rasen, Blumen „und alles, was dazugehört“ realistisch planen – „als separater Modus …, um zu inspirieren und
  auszuprobieren“, „bis 5 Uhr durchziehen“; angeklickt: Bauten zuerst, begehbar und eingerichtet, Baurecht + Praxis, Holzliste, Kosten,
  Maßplan, Entwürfe).** Alles in `viz3/src/gbau/` (sechs Module nach dem Gartenplaner in `src/modules.txt`), `shell/css/gartenbau.css`,
  `viz3/test/gartenbau.py`, `viz3/test/unit/gbau.test.mjs`, `viz3/extra/gartenbau/tests.txt`; beschrieben in
  **`docs/features/gartenbau.md`** (Bedienung, Aufbau, Berater mit Quellen, Tests, Versionen der Nacht, offene Pakete). Kurz: ein Katalog
  mit 40 Dingen (13 Bauten, 15 Dinge zur Ausstattung, 8 Flächen und Beete, 4 Hecken und Zäune) und sechs Vorlagen; **eine**
  Konstruktionsbeschreibung je Ding (`GBBAU.build(typ, opts)` → Teile, Kollision, Laufflächen, Türen, Umriss, Kennwerte, Stückliste) für
  3D (`GB3D`), Berater (`GBREGELN`, vier Stufen warn/hint/tipp/gut), Liste und Kosten (`GBLISTE`) und den Modus (`GBAU`: Leiste `#gbbar`,
  Fenster `#gbau`, Haken der Draufsicht `SITEPLAN.hooks`, Entwürfe A/B/C, Maßplan, Vorlagen, Speicher `pav-gbau-v1`). Flächen, Hecken
  und Zäune (`T.fl`, `foot.drape`) haben eigene Geometrie, die `GB3D` Punkt für Punkt aufs Gelände legt; Materialien mit `w_` (Teich)
  liegen waagerecht. **Gemeinsame Dateien:** nur `world/siteplan.js` (Export `ground`), je eine Zeile `shell/menu.html`,
  `shell/parts.txt`, `src/modules.txt`; der Gartenplaner `gplan/` wird nur benutzt. **Lehren:** (1) die Seite versteckt in der Draufsicht
  alles mit der Klasse `.hint` und positioniert sie in `stage3d.css` – eigene Elemente nie `hint` nennen (kostete V20c/V20d die gelben
  Hinweise; jetzt `lv-…` und ein Test auf Sichtbarkeit); (2) Bedienung mit **echter Maus** prüfen (`pg.mouse`), nicht nur über die API –
  der Umriss am Zeiger fehlte im leeren Plan; (3) ein Kandidat auf `kern/gartenbau` = der künftige `src`-Commit, nach grünem Pflicht-Teil
  unverändert auf `src` und `live` – sieben Runden in gut zwei Stunden, je ~16 Minuten (`savefuzz` ist der längste Lauf). **Offen:**
  Falkos Eindruck am Laptop; Linien mit Knicken und freie Formen, Pflanzen in den Entwürfen, mehr Bauten, feineres Laub, Telefon-Layout
  (Liste in `docs/features/gartenbau.md` und im Projektdokument `claude/pavillon-gartenplaner.md`). Weiter pausiert: „Cockpit im fremden
  Auto“ (`wip/strassen-2` a98f12f7).
- **18.11.2026: Fotorealismus Schritt 3, V19m (Fotorealismus-Chat session_01L6Yrpe4euXqyTbnuvdamYz; Falko 18:50: mehr als Licht und
  Schatten – „Gebäude, die gesamte Atmosphäre, auch im Wald“; 19:22: „Parallel und so schnell wie möglich.“; 21:21: online bringen, was
  fertig ist, „und stoppe dann erstmal“).** **Wasser:** `foto/wasser.js` (`WASSER`) ersetzt nach dem Laden die Platten aus
  `world/ratscher.js` (die Liste `RATSCHER.water` hält dann acht Rechtecke mit eigenem Material): Wellen nach dem Wind des Wetters
  (`WETTER.S.cur`), Rauheit aus nicht aufgelösten Neigungen, Uferkarte je Fläche, 12 cm über der Höhe der Daten; `?nowasser`,
  `docs/features/fotorealismus.md` Abschnitt 7. **Waldboden:** Schritte 1 und 2 des Hilfs-Agenten `foto-wald`
  (`docs/features/foto-wald.md`: Licht des Bestands für die Krautschicht, Flecken je Art, Ähren in ihrer Länge). **Vier Hilfs-Agenten**
  des Fotorealismus-Chats seit 19:35, am 18.11. 21:25 auf Falkos Wunsch angehalten – Aufträge `docs/plans/auftraege/foto-*.md`
  (gemeinsame Regeln `foto-gemeinsam.md`), Stände: `feat/foto-wald` `724db5bf` (in `src`), `feat/foto-gebaeude`, `feat/foto-boeden`,
  `feat/foto-baeume` und die Zwischenstände `wip/foto-*`; Worktrees `/home/claude/wt-foto-*`, Bilder `/home/claude/scratch/foto/<name>/`
  (nur im Chat-Rechner). Nächste Schritte je Agent: Wald – Lichtflecken unter den Kronen, Moos/Zapfen/Reisig, weiche Ränder; Gebäude –
  Sockel, Laibungen mit Schatten, Putzkorn als Normale, Dächer (liest später die Felder aus „Schleusingen Runde 3“ des Chats
  session_01Mmpsvp…); Böden – Pflaster am Markt Schleusingen, Flicken und Fahrspuren natürlicher; Bäume – Laub natürlicher grün,
  kein Baum wie der andere, „Ratschers Laubbäume mit Jahreszeit“ mit dem Kalender von `WWALD`/`SGREGELN`. **Lehre des Abends:** der eine
  Browser des Chat-Rechners ist mit vier Agenten der Engpass (bis 50 Minuten Schlange) – Tests gehören auf GitHub (Feature-Lauf des
  Zweigs, Bilder aus dem Artefakt `out`), der lokale Browser nur für Bilder, je Agent ein Auftrag in der Schlange. **Offen von mir:**
  Projekt-Dokument `claude/pavillon-ratscher-stand.md` steht noch auf V19c (V19e und V19m nachtragen).
- **18.11.2026: Fotorealismus Schritt 2, V19e (Fotorealismus-Chat session_01L6Yrpe4euXqyTbnuvdamYz, `docs/features/fotorealismus.md`
  Abschnitte 5 und 6; Falko 18.11. 15:39: „Stück für Stück die nächsten Versionen.“).** **Hügel werfen Schatten:**
  `foto/schatten_land.js` (`SCHLAND`) hält ein Raster der Geländehöhen um die Spielfigur (±7,7 km, `KERN.terrain`, in jedem Bild ein
  paar Dutzend Zellen aufgefrischt) und rechnet daraus je Sonnenschritt ein Feld der „Schattenhöhe“ (256² Zellen von 24 m, zwei Höhen
  für die weiche Kante, ~2 ms auf drei, vier Bilder verteilt); `foto/schatten.js` kopiert es in einen 256 Texel breiten Streifen des
  Schatten-Atlas (Breite jetzt 1,5 Karten + 256), `sunLand()` in `foto/schatten_glsl.js` liest es für **jedes** beleuchtete Material
  (außerhalb von `receiveShadow`; Uniforms `csmL`, `csmH`). Nur unter 19° Sonnenhöhe, Teil von „Schatten in der Ferne“, `?nohuegel`.
  Am 1.6. liegt der Garten bis 6:00 und ab 20:55 im Hügelschatten. **Land spiegelt die tiefe Sonne nicht mehr:** markierte Zeilen in
  `world/ratscher.js`, `garden/env.js`, `welt/welt.js` (`reflectedLight.directSpecular` × 0,3 außerhalb von Straßen und Pfützen) und
  `bewuchs/bw_halm.js` (× 0,6). Test `fotorealismus.py` Abschnitt `land`, Blickpunkte r9/r10 (Morgen). **Wichtig für Nachfolger:** wer
  die Kacheln oder den Atlas anfasst – die Kachelbreite ist `csmP.y * 0.5`, das Feld beginnt bei x = 1,5 Kartenhöhen; die Höhen des
  Rasters sind punktweise abgetastet (24 m), Wald innerhalb des Quadrats von Ratscher steht nicht darin. **Offen:** Laub der 3D-Bäume
  in der Abendsonne cremefarben (Sonnenstärke bei 8° in `time/daynight.js` höher als mittags – mit dem Kern-Chat abstimmen), Kronenhöhen
  ins Raster (Waldschatten jenseits von 640 m), dann Wasser des Stausees, Stufe „Ultra“, Rasen von oben.
- **18.11.2026: Fotorealismus Schritt 1 (Fotorealismus-Chat session_01L6Yrpe4euXqyTbnuvdamYz, `docs/features/fotorealismus.md`; Falkos
  Auftrag „Fotorealismus-Upgrade“ vom 18.11. – zuerst analysieren, zehn Schwächen, dann die wirkungsvollsten direkt bauen; dazu seit 11:13
  der Bewuchs).** Neu: `viz3/src/foto/` – **Sonnenschatten in drei Zonen** (`SCHATTEN`: die Schattenkarte der Sonne als Atlas, eine ferne
  Kachel ±96 m und eine weite ±640 m, `sunShadow()` in three's Bausteinen; Gelände, Gebäude und Bäume der Welt werfen und empfangen;
  Schalter Menü → Grafik → „Schatten in der Ferne“, `pav-schatten-v1`, „auto“ = aus auf „schnell“ und am Telefon), **Luft** (`LUFT`: Dunst
  nach Höhe und zur Sonne hin, three's Nebel-Bausteine); im Bewuchs `bw_ferne.js` neu geschrieben (**Blüte als Tönung**, **Äcker als
  Bestand im Boden**, eine Textur 512 × 1024), Halme der Feldfrüchte angepasst; `world/ratscher.js`: Kronenlicht der fernen Baumkarten.
  Tests `viz3/test/fotorealismus.py`, feste Blickpunkte `viz3/test/fotoref.py` (`viz3/extra/fotorealismus/views.json`; der Vergleich mit
  V19b: `python3 viz3/test/fotoref.py PORT name=…,wetter=klar,map=4096`). **Wichtig für Nachfolger:** die gemeinsamen Uniforms (Schatten,
  Luft) sind typisierte Arrays in `THREE.ShaderLib` – nach einem three-Update prüft `fotorealismus.py`, ob sie noch ankommen; echte
  Bildzeiten (Grafikkarte, Falkos Laptop mit Intel UHD 620, iPhone) sind **nicht gemessen** (hier nur Software-Grafik). **Offen:** Stufe
  „Ultra“ (Plan im Feature-Dokument), Gelände als Schattenwerfer bei tiefer Sonne, Wasser des Stausees, Rasen von oben, Feldfrüchte weiter
  als 340 m, Schatten der Detailzonen (`SCHATTEN.add` durch ihre Module), die offenen Punkte des Bewuchses (Eintrag darunter).
- **18.11.2026: der Bewuchs in 3D, alle Stufen (V18z 06:31, V19 07:56, V19a 09:50, V19b 11:47; Straßen-Chat session_01WqScFDtq8GSy4n7wU7foJx, Hilfs-Agenten `bewuchs-daten` und `bewuchs-pflanzen`, `docs/features/bewuchs.md`, Plan
  `docs/plans/plan_bewuchs.md`). Übergeben an den Fotorealismus-Chat (Falko 18.11. 11:13: „… stopp erstmal hier die Arbeit … und lass den
  Fotorealismus-Chat den Rest übernehmen“).** Module `viz3/src/bewuchs/` (`BEWUCHS`, `BWHALM` Halme in drei Ringen und die Frucht je Feld
  (`cropGlsl`), `BWBLUME` Wildblumen/Grasähren/Beete/Feldfrüchte aus einem Atlas 8 × 24 (`blumen.png`, `beete.png`, `acker.png`; am
  Telefon in der Stufe von `TEXHALF`), `BWSTRAUCH` Sträucher (EZ-Tree, zwei Bänder, höchstens acht Formen, ab 1 m fest über einen
  `KERN.pushOut`-Anbieter für Körper zu Fuß, das nahe Band mit Schatten), `BWFERNE` Blüte in der Ferne (Haken `bwFar` in `world/roads.js`),
  `BWKARTE` Karten, `BWPHAENO` das Jahr (rein, Unit-Tests; Zeilen 23–30 die Feldfrüchte, `cropNow`), `BWARTEN` Artentabelle); Haken in
  `garden/grass.js` (die alten Büschel aus, `GRASS.*` bleibt). Karten: 895 Zellen unter `viz3/extra/bewuchs-daten/dist/bewuchs/z/`
  (Klassen 0–22: 13–16 Beete, 19–22 Fruchtarten je Feld), Werkzeuge `tools/bewuchs/daten/`; Artentabelle und Atlanten von
  `tools/bewuchs/pflanzen/`. Test `viz3/test/bewuchs.py` (Abschnitte rasen, maehen, wiese, ferne, jahr, strauch, beet, acker, leistung;
  vor jeder Version dazu garage, smoke, leistung, memphone). **Offen für den Fotorealismus-Chat:** Hüllen für Buchs, Thuja und
  geschnittene Hecken (`BWARTEN.straeucher[id].form`: kugel, saeule, hecke – heute EZ-Tree-Formen); die Beete der Dorfleute
  (`dorf/dorf_life.js` `beds()`, noch Erde mit Klötzchen) aus den Beetvorlagen; Fahrzeuge in Sträuchern (fahren hindurch); Furchen und
  Bodenfarbe der Äcker nach Phase (`BWARTEN.ackerboden`, heute das Luftbild); Rüben und Sonnenblumen (im Atlas, nicht unter den acht
  Fruchtzeilen); die Suhl-Korridore (Karten); der Waldboden außerhalb der Klinge (mit `welt-wald`); ein Höhenmodell jenseits des
  Quadrats für Gehölze; Falkos Eindruck am Laptop und iPhone. Die Hilfs-Agenten sind pausiert (`wip/bewuchs-daten` `7ad5ef58`,
  `wip/bewuchs-pflanzen` `ff89622b`; Aufträge `docs/plans/auftraege/bewuchs-*.md`).
- **18.11.2026: Wald und Bäume der Region in 3D, erster Abschnitt (V19j; Hilfs-Agent `welt-wald`, `docs/features/welt-wald.md`).** Die Straße nach Suhl über St. Kilian und Hirschbach (86 Zellen, 310 726 Bäume). Offen: die Korridore nach Schleusingen (`markt`) und Kloster Veßra (`baumschule`) sind erzeugt, aber noch nicht dabei, danach die übrigen Kacheln der Welt; die Laubbäume in der Ferne sind Karten einer Art (wirken als gleichförmige Wand – mit `foto-baeume` abstimmen); Ratschers Laubbäume noch ohne Jahreszeit. Beim Prüfen gefunden (nicht im Wald): von oben zeigt die Böschungsregel steile Hänge an der Straße als olive Flächen mit Zickzack-Rändern je Geländedreieck (an `foto-boeden` und den Suhl-Chat gemeldet).
- **17.11.2026 spät: die flachen Orte in 3D und Schleusingen nach Ansicht (V18y; Hilfs-Agenten `welt-orte`, `schleusingen-ansicht`).** 18 779 Gebäude in 324 Zellen (`GEB.Z`, neu: Neusetzen auf feinere Kacheln `GEB.Z.rs`), 157 Fassaden und 117 Geschosszahlen über die `FASSADE`-Datei, der Markt (`SAMARKT`). **Offen:** Runde 3 nach Ansicht (Gauben, Fenster, Türen, Ladenfronten – `tools/schleusingen-ansicht/abgleich.py` vergleicht alle Blickpunkte; die Ansichten liegen nur auf dem Chat-Rechner); geparkte Autos für weitere Orte; der Wald der Region (`welt-wald`, Branch `feat/welt-wald`, Straße nach Suhl fertig bis auf einen Test); drei Haustüren in Schleusingen zu Fuß nicht erreichbar (#623, #240, #644 – beim Grenzland-Chat gemeldet).
- **17.11.2026 abends: Schleusingen grün (V18w; Hilfs-Agent `stadtgruen`, `docs/features/stadtgruen.md`).** Straßenbäume und Gehölze aus dem Luftbild (Farbe, Infrarot) und OSM für die Stadtzone, Gehölzstreifen an der L 1625 südlich von Ratscher; die Jahreszeit über `SGREGELN` – in Ratscher noch aus (`AREAS.ratscher.seasons = false`), bis Ratschers Laubbäume Jahreszeiten haben (macht `welt-wald` nach seiner ersten Lieferung). **Läuft noch** (Chat session_01Mmpsvp11QsXpPSQRRbZ4Jv): `schleusingen-ansicht` (Fassaden über die `FASSADE`-Datei, der Markt `SAMARKT`), `welt-orte` (die flachen Orte, zuerst die Straße nach Suhl), `welt-wald` (Wald und Bäume der Region); die privaten Ansichten von der Straße liegen nur auf dem Chat-Rechner und nie im Repo.
- **14.11.2026 morgens: Schleusingen von innen (V18q; Hilfs-Agent `schleusingen-innen`, `docs/features/schleusingen-innen.md`).** `SINNEN` gibt `HAEUSER` die Türen der Stadt als zweite Quelle (`HAEUSER.addSource`, Nummern ab 900000); die Räume baut der Baukasten der Zombie-Nacht über `ZIPLAN.source` (Datensätze aus `SIPLAN.record`, Treppenhaus und Wohnungen über `post`, Räume mit `room.own`), die Läden zeichnet `LINNEN.drawPlan`. 500 der 787 Gebäude (338 ganze Häuser, 158 mit Treppenhaus, 4 Läden). **Offen:** die Wohnungen über den Läden, nur 4 der 14 Schilder mit passender Ladenart, 11 schmale hohe Häuser und 28 ohne Grundriss bleiben zu (der Baukasten braucht 1,45 m Flur für seine Treppe), Öffnungszeiten angenommen. **Als Nächstes:** Suhl mit dem Suhl-Chat.
- **14.11.2026 früh: alle Häuser in Ratscher und die Läden in Schleusingen von innen (V18p; Hilfs-Agenten `haeuser` und `laeden-innen`, `docs/features/haeuser.md`, `docs/features/laeden-innen.md`).** Häuser: `HAEUSER` nutzt die Einrichtung der Zombie-Nacht (`ZINNEN.mount(id, {look, still: true})`), Stil je Hausnummer, Stil „heute“ in `HHEUTE`, Dorfbewohner zu Hause in `HGAST` (liest `DLIFE`), Fülllicht über `KERN.lights.borrow` (`haeuser:fill`). Läden: `LINNEN` baut die Räume beim Näherkommen (höchstens 2, Telefon 1), Haken in `laeden/laeden.js` nur mit `LAEDEN.ownLeaves`. **Offen:** Raumhöhe 2,53 m (die Fassade gibt 2,75 m Geschoss vor); in der Zombie-Nacht flimmert über Innentüren noch der Putzstreifen (Haken in `z_innen.js` ohne `o.still`) und die DDR-Schrankwand verdeckt ihre Fernsehnische; mit Dorfbewohnern nur ein Gruß; keine Leute in den Läden; Läden der Ladenstraße nur hinter Glas; OBI-Kalthaus ohne eigene Tür; Öffnungszeiten ohne OSM-Angabe angenommen. **Danach:** Schleusingen von innen (V18q).
- **14.11.2026 nachts: Läden in Schleusingen (V18o; Hilfs-Agent `laeden` des Chats session_01Mmpsvp11QsXpPSQRRbZ4Jv,
  `docs/features/laeden.md`, Auftrag `docs/plans/auftraege/laeden.md`).** OBI, Mega Center, EDEKA, Getränkequelle mit Ladenzeile, Shell,
  McDonald’s mit Drive-in, Lidl, REWE, Gaststätte „Am Waldrand“: Modul `laeden/laeden.js` (`LAEDEN`), Daten aus `tools/laeden/laeden.py`
  (`viz3/extra/laeden/`), echte Namen nur als schlichte Schrift. Zwei markierte Haken: `gebaeude/gebaeude.js` (`GEB.skip`) und
  `welt/schleusingen.js` `build()` (`LAEDEN.skipStadt`); ein Boden-Anbieter (Priorität 9) für die Abdeckungen hinter den Stützmauern;
  `?nolaeden` = alter Stand. Offen: die Stützmauern sind ein Notbehelf für das 30-m-Oberflächenmodell (mit DGM1 fielen die meisten weg);
  an der zackigen Südostkante des OBI wirken die Mauerenden von oben wie Finnen; Dächer vereinfacht, Buchten nur rechtwinklig. **Innen**
  macht als Nächstes der Hilfs-Agent `laeden-innen` (Auftrag `docs/plans/auftraege/laeden-innen.md`).
- **13.11.2026 nachts: Kombi neu, innen und außen (V18i; Hilfs-Agent `cockpit` des Chats session_01Mmpsvp11QsXpPSQRRbZ4Jv,
  `docs/features/cockpit.md`, Auftrag `docs/plans/auftraege/cockpit.md` mit der Erweiterung von 18:05).** Karosserie `vehicles/kombi.js`
  (gebaut mit `grenzland/gl_karosse.js`, nur lesend), Cockpit `vehicles/cockpit*.js`, Grafik beim Bewegen `cockpit_set.js` mit dem Haken
  `MOTION.user` in `render/render.js`; markierte Haken in `car.js`, `vehicle.js` (Blickwinkel), `minimap.js`, `core/save.js`
  (`pav-cockpit-v1`), `zombie/z_fp.js` (`makeBody`). Tests `viz3/extra/cockpit/tests.txt`. Offen: die Beine der Figur auf den Pedalen; eine
  Taste für den Warnblinker; die fahrbaren Verkehrsautos bekommen das Cockpit wieder, sobald der Straßen-Chat ihr eingeschweißtes Innenleben
  nach `model.inside` legt (dann eine Zeile `KIND` in `vehicles/cockpit.js`).
- **13.11.2026 abends: Zeitreise durch vier Welten, Stufe 1, und der Workshop-Modus (V18d; Chat session_01Mmpsvp11QsXpPSQRRbZ4Jv, Plan
  `docs/plans/plan_zeitreise.md`, `docs/features/zeitreise-chronik|regie|welt|medien.md`, `workshop.md`).** Falko 12:15–13:30: ein
  immersives Zeitsprung-Gefühl statt leicht verfärbter Bäume, ein klar umschaltbarer Workshop-Modus für den großen Bildschirm (Ebenen mit
  Schrift), Handy-Übergänge, Radio, echte Videos. Fünf Hilfs-Agenten (`zeitreise-chronik`, `-regie`, `-welt`, `-medien`, `workshop`) auf
  eigenen Zweigen, zusammengeführt auf `feat/zeitreise`; Tests `viz3/extra/zeitreise/tests.txt` (smoke, zukunft, zukunft_welt, strategie,
  zeitreise, zeitreise_welt, workshop, zeitreise_medien). Offen: Stufe 2 Politik (Entscheidungswege, Planspiel im Workshop, Kampagne „Dorf im
  Wandel“, „Post aus 2045“); das gemeinsame Handy `HANDY` des Grenzland-Chats statt des eigenen Overlays (`docs/features/handy.md`);
  Brombeeren der Kahlfläche als Karten statt Körper; der Ort `windrad` vor dem Bau zeigt nur Himmel; Leistung am Laptop und iPhone prüfen
  (geteiltes Bild ~640 Draw Calls); die Welten „Rückenwind“ und „Glück gehabt“ sind Platzhalter. Daten-Katalog und Region-Dossier:
  `docs/plans/daten_*.md`, `region_dossier.md` (Projektdokumente `pavillon-daten`, `pavillon-region`); Mapillary wartet auf Falkos Secret
  `MAPILLARY_TOKEN`. Cockpit und Karosserie des Kombis: Hilfs-Agent `cockpit` auf `feat/cockpit` (Falko 17:59: „Sofort selbst bauen“).
  Das Prüfpaket prüft Kandidaten auf `kern/*` nur im Pflicht-Teil, meldende Tests nur auf `src` nach grünem Pflicht-Teil (Falko 18:12).
- **13.11.2026 nachts/morgens: Grenzland – der GTA-Modus, Kapitel 1 (V17x; Grenzland-Chat session_01L6Yrpf75YEUJPnMQdXevjQ,
  `docs/features/grenzland.md` und `grenzland-auto|radio|1989|neben|polizei|mission.md`, Plan `docs/plans/plan_grenzland.md`).**
  Falko 13.11. 0:21–1:25 (wörtlich im Plan): GTA-6-Vibes passend zur Region; Geschichte „Grenzland“, Duo Falko und Sarah, Ton wie GTA,
  Rückblende 1989 mit Kleidung und Stil der Zeit, „Sushi in Suhl“ einbauen, Fahrzeuge realistisch mit Cockpit, mehrere Radiosender,
  bis zu sechs Hilfs-Agenten, live stellen; 8:57 „Du hast alle Freigaben“. Alles in `viz3/src/grenzland/` (33 Module), gemeinsame
  Dateien nur ein Block in `modules.txt` und `pav-grenzland-v1` in `core/save.js`. **Die Hilfs-Agenten sind gegen 4 Uhr am
  Fable-Nutzungslimit stehen geblieben** (Reset 18.11.); ihre Zweige `feat/grenzland-<thema>` sind gesichert und zusammengeführt, ihre
  Feature-Dokumente nennen, was offen ist. Tests: 14 Browser-Tests in `viz3/extra/grenzland/tests.txt` (Kern, Fahrzeuge, Radio, 1989,
  Nebenbei, Polizei in drei Teilen, Missionen in sechs), Unit-Tests `viz3/test/unit/grenzland*.test.mjs`, Bilder-Rundgang
  `viz3/test/grenzland_blick.py`, Speicher im Handy-Profil `viz3/test/grenzland_speicher.py` (läuft nur in Actions – der Chat-Rechner
  beendet Chrome bei ~3,7 GB; die Probe auf dem Zweig `feat/grenzland-speicher`). Fehlermeldungen der Browser-Tests stehen als
  öffentliche Anmerkungen am Job (`viz3/test/grenzland_ci.py`). Sarah ist einverstanden (Falko 13.11. 10:44). Offen: Speicher auf älteren iPhones; Kapitel 2
  (Detailzone an der alten Grenze); zu zweit über das Internet; Coups von oben planen.
- **13.11.2026 nachmittags/abends: Grenzland Runde 2 und das gemeinsame Handy (V18a, auf `live` 13.11. 18:29; Grenzland-Chat).**
  Falko 10:59/11:25 angeklickt: Pakete A (Immersions-Bremsen raus), B (Kino-Gefühl), C (lebendige Welt); 13:09 ein realistisches Handy, das
  man vors Gesicht hebt, mit Apps zum Starten und Schließen, Chats von oben nach unten, Anrufen und später freischaltbaren Funktionen –
  gemeinsam mit dem Zukunfts-Chat. Gebaut mit sechs Hilfs-Agenten (`kino`, `stimmen`, `licht`, `figuren`, `welt`, `handy`; Aufträge
  `docs/plans/auftraege/grenzland2-*.md`), Einzelheiten in `docs/features/grenzland.md` (Runde 2). Neu: `viz3/src/handy/` (`HANDY`,
  `HANDYPOSE`, Adapter `GLHANDY`), Aufnahmen in `viz3/extra/grenzland-stimmen` (Workflow `stimmen_grenzland.yml`, Liste
  `tools/voices/grenzland_linien.json`, sammeln mit `node tools/voices/grenzland_linien.mjs`), 29 Testzeilen in
  `viz3/extra/grenzland/tests.txt`. **Nachtrag V18e (online 13.11. 20:00, vor V18d):** 21 Anrufsätze aufgenommen, Schloss-Symbol
  freigeschalteter Apps, „Staudamm“ statt „Staumauer“ (Region-Dossier K2; der Workflow nahm drei Sätze beim Push neu auf). Seit 20:00
  belegen die nur meldenden Jobs des Prüfpakets höchstens 12 + 4 Runner (`max-parallel`), damit Live und Pages nicht warten.
  **Runde 3 = V18j (online 13.11. 22:35):** mit dem Partner reden (`gl_partner.js`, KI über `KI.person` mit Haken in `npc/ki*.js`),
  Jethelme (`gl_helm.js`), Anrufe mit Ortssinn (`GLHANDY.rufZeilen`). **Kapitel 2:** Plan in `claude/pavillon-gta-kapitel2.md` (Falko
  ~22:20: Kiste = Beweise und Westgeld, Härte wie die Zombie-Nacht, Krähwinkel wird gefasst; „Erst ändern“ – seine Änderungen stehen aus). Offen: K4
  (keine A 73 in der Rückblende 1989 – prüfen, ob sie zu sehen ist; K5 passt: keine Grenzposten im Dorf, „Grenzgebiet“ steht nur auf der
  alten Karte), Paket D (Autos knacken, Nahkampf, Coup), Kapitel 2.
  **Ton = V18n (online 14.11. 1:30):** Falko 13.11. 23:02 „Das Radio klingt wirklich wie ein Kinderradio. Das müssen echte coole Songs sein.“
  Konzept im Projekt `claude/pavillon-sound.md`; Falko 23:54 keine ElevenLabs-Credits, 23:57 nur Schnelles. Gebaut: acht echte Songs freier
  Lizenz (`GLRDATA.LIEDER`, `viz3/extra/grenzland-radio/`), Funkloch FM, Grillen und Stundenschlag (`gl_nacht.js`, `viz3/extra/grenzland-nacht/`).
  Fünf Hilfs-Agenten `ton-*` angehalten (WIP unbesehen auf `feat/ton-*`). Für mehr Songs braucht es eine Ablage (`pavillon-ton` mit Pages –
  die Seite hat gut 860 von 1.000 MB); Stimmen ohne Kosten mit freien Modellen (Chatterbox Multilingual, MIT) auf Actions.
  **Ton = V18r (online 17.11. 15:36):** Filmmusik bei Missionen aus echten Stücken (Kevin MacLeod, `gl_score.js`), der Klang der Orte
  (`gl_umgebung.js`, radio aporee), 24 Songs mehr im Radio – alle Dateien im **Klang-Archiv `mynametouse/pavillon-ton`** (eigene Pages-Seite,
  gleicher Host, `GLRDATA.ton()`; auf fremden Hosts mit strenger Inhaltsregel leer, der Test-Server reicht `/pavillon-ton/` durch).
- **17.11.2026: Kapitel 2 angereichert und Realismus Stufe 1 (Grenzland-Chat).** Falko 12:26 alle 16 Vorschläge für Kapitel 2
  (`docs/plans/plan_kapitel2.md`), 13:27 „2 Nächte … zu lange“, Realismus vor Menge, Ort für Ort – zuerst **Ratscher und Schleusingen**:
  sechs Hilfs-Agenten (`alltag`, `ruf`, `strasse` im Modus; `gebaeude`, `laeden-leben`, `innen-real` im Grundspiel), Aufträge
  `docs/plans/auftraege/grenzland4-*.md` und `realismus1-*.md`; alle sechs fertig und als **V18v** zusammengeführt (17.11. 20:30; was
  offen ist, steht je Thema in `docs/features/{gebaeude,laeden-leben,innen-real,grenzland-ruf,grenzland-strasse,grenzland-alltag}.md`).
  Nächster Ort: Suhls Aue (Suhl-Chat, mit `FASSADE.audit` und den Laden-Bausätzen).
  **Wartet:** `kern/grenzland-weihnacht` (`4c54c938`, Musik für den Weihnachtsmarkt: fünf Weihnachtslieder von Kevin MacLeod aus dem
  Klang-Archiv, Test `grenzland_alltag:fest` 13/13 lokal) – nach V18w der anderen Chats auf `src` vorspulen und als V18x live stellen
  (CHANGELOG-Zeile dazu); der Weihnachtsmarkt beginnt am 1. Advent (29.11.).
- **13.11.2026 nachts: Zukünfte erproben (V17w, live seit 13.11. 8:45 nach Falkos OK; Chat session_01Mmpsvp11QsXpPSQRRbZ4Jv, `docs/features/zukunft.md`, `zukunft-welt.md`).** Falko 12.11.: Geschäftsmodell 1 „virtuelles Reallabor / Szenario-Werkstatt“ – erste Fassung für Kommune/Dorf, halber Tag vor Ort, Themen Mobilität, Energie, Klimaanpassung, Wald nach dem Käfer, „möglichst realistisch“. Daten und Rechnung rein in `zukunft/zk_data.js` (Unit-Test `viz3/test/unit/zukunft.test.mjs`), Oberfläche `zk_modus.js`, Welt `zk_welt.js` (Haken `WXBODEN.setDry`, `FOREST.canopy`); Tests `zukunft.py`, `zukunft_welt.py` (Programme: Start +4, Umschalten 0). Entscheidungen: Stimmen als Rollen („Sicht …“, erfundene Stimme), Ereignisse ohne Votum, Regler ab 2030, HQ100 = amtliches Gebiet (37 Gebäude, Schaden als Spanne), Solarpark-Platz ist Annahme. **Offen:** Mitmach-Schicht (Stimmen der Teilnehmenden am Telefon), Ablaufplan für den halben Tag, Gespräch mit Ratscher/Schleusingen über einen Piloten; zu Fuß spiegelt ein schmaler Streifen fernes Hochwasser noch den Himmel; blau-graue Bodenflecken im heutigen Wald, wo die Kronenkarte dünn ist (Abhilfe in `world/forest.js` wie im Modus).
- **13.11.2026 nachts: Straßen realistischer (Straßen-Chat session_01WqScFDtq8GSy4n7wU7foJx, Zweig `feat/strassen`,
  `docs/features/strassen.md`).** Falko 12.11. 23:10/23:13: die Region „noch realistischer“, „starte mit Paket 1“ (die Straßen).
  **Paket 1:** Markierung nach Klasse, Breite und Ortslage, Bankett, Bordstein, Rinne, Gehweg, Flickstellen, nasser Asphalt; dieselbe
  Straßenkarte jenseits des Quadrats (Fenster um den Beobachter); Leitpfosten, Schutzplanken, Verkehrszeichen, Laternen, Strommasten
  je Zelle nahe dem Beobachter (Daten `viz3/extra/strassen/daten.py`). **Runde 2** (Falko 13.11. 1:54: „erfüllt bitte gegenseitig eure
  Wünsche. Ihr habt die Freigabe.“ – die Wünsche des Suhl-Chats): `FAHRT.add`/`FAHRT.drop` und `STRDAT.add`/`STRDAT.drop` (Straßen,
  Flächen, Orte und Ausstattung kommen und gehen zur Laufzeit), Fußgängerzonen und Plätze ohne Bord (Art 9 in der Karte), Gehweg je
  Seite, keine Mittellinie im Kreisverkehr. Die weiteren Pakete (Gebäude, Landschaft, Verkehr, Himmel) und Vorschläge stehen im
  Projekt-Dokument `claude/pavillon-realismus.md`. Wichtig für Prüfläufe: ein Push auf `kern/<name>` startet das Prüfpaket nur, wenn er
  **neue** Commits bringt (liegen sie schon auf einem anderen Zweig, ist der Diff leer und der Lauf entfällt) – zuerst nach `kern/…`
  pushen, dann auf den Feature-Zweig.
- **7.11.2026 Runde D (V17v, Falko: wenig Credits – Nachzügler, Kacheln, Doku, Bilder):** welt-gebaeude b7ededcd (Kacheln v2 als Standard) mit Rückfall auf die alte Kachel in `welt/welt.js`, wissen d5ab3565, strategie-dorf abb912c2, tiere 7f72ad36; geht automatisch live, wenn im Prüfpaket nur `ktx2` rot ist.
- **Stand 6.11.2026 ~5:25 (Falko: „keine weiteren Credits … Arbeit stoppen, wir arbeiten später weiter“):** live **V17t** (24be07de,
  Prüfpaket 42152070883: 77 grün, 6 bekannte Themen rot – alle in Runde C behoben). `src` = **Runde C / V17u-Kandidat** (wip/runde-c,
  ungetestet beim Push; Prüfpaket läuft danach auf GitHub – grün → Vorschau, dann `git push origin <sha>:refs/heads/live` nach Falkos OK;
  das Liveschalten verlangt seit ~4:35 eine Freigabe). In Runde C: welt-dinge 6c8241ef (Schluss), bus 26977265 (Schluss), wetter 3e03541a
  (Schluss, klarer Himmel aus, `?klar`), strategie 22b1bdca (Schluss), strategie-bau 487f083d (Schluss), tiere 37d91cd6, wissen 3533bb21,
  strategie-dorf 5ab9c3b9, welt-gebaeude e7427e26. **Nicht in Runde C, auf ihren Zweigen:** welt-gebaeude b7ededcd (die retuschierten
  Kacheln als Standard, `S.TILES2 = true`, Bilder geprüft: besser – CI lief noch), strategie-dorf 648fe6fc ff. (CI lief), tiere/wissen
  lokale Arbeit (ungepusht: tiere junge Bäume, wissen `WISSEN.addWhy` – Bauregeln nach dem Neuladen wieder „verstanden“). Alle Agenten um
  ~5:25 gestoppt (Schlussberichte von bus, welt-dinge, strategie-bau liegen vor; die übrigen ohne). Offen: klarer Himmel physikalisch,
  Umgebungslicht passend zum Wetter, Dachformen LoD2, Was-wäre-wenn-Zukünfte, Zeitreise, Sims-Linse.
- **Nacht 5./6.11.2026: Spiegelwelt realer und „Ratscher von oben“** (Falko 5.11. 22:52–23:30, schlief ab ~23:30: „die Nacht durcharbeiten
  bis zur Integration“; alle Entscheidungen zum Anklicken in `docs/plans/plan_strategie.md`, Abschnitte 1–13). Neun Hilfs-Agenten, Aufträge
  wörtlich in `docs/plans/auftraege/` (gemeinsam: `nacht-6-11-gemeinsam.md`), Belegung in `docs/PARALLEL.md`: erste Welle `welt-gebaeude`,
  `welt-dinge`, `bus`, `wetter`, `strategie`, `tiere`; zweite Welle (ab ~1:25, auf dem Kern `feat/strategie`) `strategie-dorf`,
  `strategie-bau`, `wissen`. Integration auf `wip/nacht-6-11` bzw. `wip/runde-a` (wip/** startet keine Prüfung). **V17r** (5d1bd5ae: Gebäude,
  Autos, Wetter, Busse) lief durchs Prüfpaket 42135983055 (63/68), blieb aber offline: ein geparktes Auto in der Fahrspur stoppte die Fahrt zum
  Markt, ein anderes stand vor der Rathaustür. **Runde A** (~2:45, V17s): die Korrekturen, Tiere, neuere Wetter-, Bus- und Gebäudestände,
  `warmUp` synchron (`render/render.js`), `zombie_innen` misst den Speicher robust. **Runde B** (~4:00): der Strategie-Kern; die zweite Welle
  danach. Zweimal startete der Container neu (~1:05, ~1:54): die Agenten mit `SendMessage` an ihre IDs fortgesetzt (welt-gebaeude
  a0c3cd77d9fed8857, welt-dinge a1673762df5280ac7, bus a48d9d8a1d0e75cdb, wetter a0e018f08fa486f25, strategie a97d8b4471be7ebb9, tiere
  a7eb59a054df2db36, strategie-dorf ac373c6c4904726eb, strategie-bau aa1de241016f82abb, wissen ac9f96081b467a85a – nur im selben Chat),
  Worktrees `/home/claude/wt-<thema>` blieben. Nach dem Bodenbild-Merge immer
  `python3 tools/welt-gebaeude/retusche.py` (liest alle `viz3/extra/*/maske*.json`). Offen nach der Nacht: Was-wäre-wenn-Zukünfte und
  Zeitreise, Sims-Linse, `S.TILES2 = true` in `gebaeude/gebaeude.js` nach Prüfung von `?welt2`, LoD2-Dächer, wenn der Landesdienst wieder
  läuft (`tools/welt-gebaeude/lod2.py`), `kern/nacht-test` löschen.
- **Zombie-Nacht (4./5.11.2026, Chat session_01Mmpsvp11QsXpPSQRRbZ4Jv, Falko 4.11. 22:59):** eigener Modus (Menü → Erleben → Szenen →
  „Zombie-Nacht“, `?szenario=zombie`), alles in `viz3/src/zombie/` (Wunsch und Plan `docs/plans/plan_zombie.md`, Stand
  `docs/features/zombie.md`); Häuser von innen vom Hilfs-Agenten `zombie-innen` (`feat/zombie-innen`, `docs/features/zombie-innen.md`);
  zu zweit über Trystero/Nostr (`src/lazy/raum.js`, kein eigener Server). In `src` seit 5.11. ~1:30 (Vorschau b4df6f6), zweite Vorschau 3b6ea14 ~2:40
  (Häuser ohne Shader-Ruckler, Wege im Haus, Waffe und Säge des Mitspielers, Panel am Handy gefaltet); **live seit 05.11. ~8:35 als V17h** (Falko 8:26 „Live stellen“; 8ab2bb08). Für Menschen: Projekt-Dokument
  `claude/pavillon-zombie.md`; das Stand-Dokument `claude/pavillon-ratscher-stand.md` beim nächsten Umschreiben um V17h ergänzen (Verweis). Tests: `zombie`, `zombie_haus`, `zombie_netz`, `zombie_look`, `zombie_innen`; Unit-Test `zombie.test.mjs` gegen die
  `Object.assign(S, { fn })`-Falle. Zu zweit über das echte Internet am 5.11. mit zwei Tabs in Falkos Chrome
  geprüft (verbunden). Offen: ohne TURN klappt es in manchen Mobilfunknetzen nicht; Falkos Entscheidung zur Vermittlung; Einrichtung
  dichter und wohnlicher (Agent `zombie-innen` arbeitet daran, Rückmeldung zu seinen Epochen-Bildern gegeben).
  **Runde 5 (5.11. vormittags, V17i):** Ich-Sicht mit den Armen der eigenen Figur (`zombie/z_fp.js`; Haken `H.fp`, `H.post`, `H.fov`,
  `H.lamp` in `game/play.js`), Waffenmodelle neu (`zombie/z_waffe_mod.js`), Doppelflinte auf Huberts Tisch, echte Kampfgeräusche
  (Hilfs-Agent `zombie-ton`, fertig: 41 Aufnahmen in `viz3/extra/zombie/dist/zombie/kampf/`; Rohmaterial auf dem Kratz-Branch
  `ref/zombie-ton` ~150 MB – nie mergen, nach Falkos Hörprobe löschen), Gespräch mit Verbündeten. Falkos Rückmeldungen wörtlich in
  `docs/plans/plan_zombie.md` (Runde 5). Nachmittags V17j (Motorsäge angehoben), V17k (Axt, Beil, Brechstange
  schlagen schräg durchs Bild) und V17l (die Waffe bleibt auch in Ruhe im Bild). Abends Runde 6 (`docs/plans/plan_zombie.md`): V17m (kein Schlag
  durch Wände, Zombie-Arten, Schwierigkeit, Schleichen), V17n (Verstecke), V17o (Basteln an der Werkbank, Molotow mit `F` – Hilfs-Agent
  `zombie-werk`, `docs/features/zombie-werk.md`; Ziele mit Wegweiser, Radio, Bus um 4 Uhr der dritten Nacht, Abschluss – Hilfs-Agent `zombie-ziele`,
  `docs/features/zombie-ziele.md`; beide fertig und gemergt), V17p (Neu laden macht weiter: `?szenario=zombie` verschwindet nach dem Start aus der
  Adresse, man steht wieder, wo man draußen zuletzt war – `Z.pos`; der Bus ist fest), V17q (Falko 21:48: das Zombie-Panel lag links über den
  Gesprächsoptionen und dem Mikrofon – jetzt rechts, die Aufgabenkarte oben links, während Gesprächen keine Kampfknöpfe; Zombies laufen nicht durch
  den Bus). Offen aus den Agenten: Stachelbrett fürs Fenster, ab Tag 4 nur Nacht-Aufgaben, Horn/Diesel/Feile synthetisch, zu zweit nie mit zwei echten Rechnern geprüft. Offen: Spaten, Mistgabel, Sense am Bild prüfen, Holz- und Metalltexturen der Waffen, Falkos Hörprobe der Aufnahmen (keiner hat sie gehört: nach Paket,
  Dateiname, Pegel und Spektrogramm gewählt). Werkzeug zum Feinstellen: ein Bild-Studio im Browser (`ZFP.POSE`, `ZFP.FIST`, `ZFP.HPOSE`,
  `ZFP.BRE`, `ZFP.KICK` zur Laufzeit ändern, `ZFP.reset()`, `GAME.shot()`).
- **Garten wie heute, Runde 2 (30.10.2026, Falko 0:12/0:19/0:31):** Feldweg ohne die falsche OSM-Brücke (der Bach folgt dem Weg); Bäume wie
  auf den Fotos (die Erle hinter dem Waschhaus, hinten großer Kirschbaum, zweiter Kirschbaum am Westrand – beide nur Bauphase 0 –, Apfelbaum;
  `site.js` Bäume tragen jetzt die Art [4] und die letzte Bauphase [5], `garden/trees.js`); Waschhaus mit bemalter Front (2,4 m breit);
  Stämme und Bretterstapel parallel neben dem Feldweg; Überdach am Bungalow-Rückgiebel; Carport vorne zwei Pfosten; Huberts Hof: zwei
  kleinere Schuppen statt vier, sein Traktor grün mit roten Felgen (`npc/npc_real.js` färbt das Modell beim Laden um). Quellen, Vorgehen und
  offene Fragen (Bungalow-Lage, gelbe Hütte, Weg 5, Huberts Hof genauer): `docs/plans/garten_dorf_abgleich.md`. Hilfs-Agenten seit ~0:30:
  `werkstatt-heute` (Werkstatt Bauphase 0 nutzbar: Blockbandsäge zwischen den Pfosten, Trommelschleifer, Tischkreissäge – fertig und auf
  `src` zusammengeführt ~3:35, `docs/features/werkstatt.md`; offen: auf dem Typenschild in IMG_7285 steht „ZS 640P“, Falko schrieb „ZS 560“ –
  im Modell ZS 640P, Falko fragen) und `dorfkern`
  (Dorfkern nach Falkos Rundum-Video vom Anger, Ostern 2023; das Innenraum-Video von Anger 15 nicht verwenden – fertig und auf `src`
  zusammengeführt ~3:55, `docs/features/dorfkern.md`: 16 Häuser am Anger mit Farben und Höhen aus dem Video, Brunnen, Platz, Linden,
  Hecken, Bänke, Karussell, Leitung; offen: Rückseiten und Scheunen geraten, Bäume ganzjährig belaubt). Seit ~3:55 baut `hubert-hof` Huberts
  Hof nach den Fotos 7186–7196 und dem Luftbild (`docs/plans/auftraege/hubert-hof.md`). Seite für Falko:
  Artefakt „Garten zurechtrücken“ (Bäume und Häuser auf der Draufsicht verschieben, Speicher `garten`) – seine Angaben ins Modell übernehmen.
- **Garten nach Fotos (29.10.2026, V16x):** Falkos 125 Fotos vom 26.10. liegen privat in seinem Drive (Ordner „Garten“) – nie ins Repo. Verortet hat er sie auf einer privaten Seite (Artifact „Gartenfotos verorten“, Speicher `lage`: x, y, yaw je Foto). Ergebnis: das iPhone-GPS liegt unter Bäumen 10–20 m daneben, auf freier Wiese stimmt das Modell auf ~2 m. Falkos Entscheidung: **Bauphase 0 zeigt alles wie heute**, Geplantes ab Bauphase 1 (`planned()` / `todayLook()` in `garden/site_base.js`). Erledigt: Werkstatt in Phase 0 als Pultschuppen, die Halle mit Sägewerk ab Phase 1 (`SAW_PH` in `garden/workshop.js`, Falko 29.10.: „Ja los“; Test v16d schaltet für Gabel/Säge auf Phase 1; Aufgaben am Sägewerk zeigen in Phase 0 noch hin – prüfen); Huberts Traktor (V16y). Offen: der Bach ist schmaler und zugewachsen; die Schuppenreihe bei Hubert ist unregelmäßiger; Rasenfarbe kräftiger; Video „Anger“ im Drive noch nicht angesehen.
- **Live: V17g** (`75f670f`, 03.11.2026 ~23:32 UTC, Falko 22:38: „Es hat zuletzt ziemlich geruckelt auch am Rechner, bitte optimieren wo möglich“): weniger Ruckeln. Hauptursache die Sonnen-Schattenkarte – `time/daynight.js` verlangte bei jedem 0,12°-Schritt der Sonne eine neue (bei der Spieluhr ~1,5 je Sekunde, auch im Stehen), `garden/env.js` `sunFollow` alle 4 m, beim Fahren mehrmals je Sekunde; jede so teuer wie ein Bild der ganzen Szene (Gartentor: 275 Draw-Calls, 880 k Dreiecke). Gefunden mit Getter/Setter auf `window.DIRTY` (Aufrufstapel: wer fordert Bild und Schatten an) und einer Zählung je Draw-Call (`renderBufferDirect`); Proben im Scratchpad (`perf/census2.py`, `perf/views.py`, Vergleichsbilder V17f/V17g). Maßnahmen und Zahlen: `docs/ARCHITECTURE.md` §10, Test `viz3/test/leistung.py` (Thema `viz3/extra/leistung`). Prüfpaket 41736682336: 51 von 52 grün, rot nur `ktx2` (bekannt); davor fiel `garage` mit „Converting circular structure to JSON“ – die Einträge von `CULL` standen in `userData`, three kopiert `userData` beim Klonen über JSON (behoben, WeakMap). Dazu für Onboard-Grafik (Falkos Latitude, Intel UHD 620): unter „hoch“ kleinere Sonnenkarte (2048²/1024²), Stufen und Sichtweiten näher. Aus der Nähe gleich wie V17f (Bilder verglichen). Beobachtet, nicht geändert: die glTF-Varianten (Apfelbäume, Tanne, Gras, Farne) ziehen ihre Zufallszahlen in der Reihenfolge, in der die Dateien ankommen – Drehung und Variante wechseln von Lauf zu Lauf (Testbilder unterscheiden sich darum an Apfelbäumen). Weiter möglich, falls es noch ruckelt: Gebäude-Buckets aus `zmerge` (Bungalow 53, Werkstatt 55 Draw-Calls je Material), Gelände (114 k + 80 k Dreiecke), glTF-Apfelbäume (~30 k Dreiecke je Baum nah), größerer Schattenkasten beim Gehen.
- **Live: V17f** (`da3459a`, 30.10.2026 ~7:45 UTC): der Garten Foto für Foto (Agent `garten-fotos`, `docs/plans/garten_fotos_abgleich.md`): gelbe Hütte (6,8 / −8,2) und Gewächshaus (8,2 / −4,0) nach Fotos und Luftbild, Zaun und rostiges Doppeltor am Feldweg, Durchlass statt Asphaltbrücke (Bauphase 0), keine Kieswege in Bauphase 0 (`uNoPath`), Kleinigkeiten, Bäume 0–5 und Kirschbaum. Prüfpaket 41018209191: 50 von 51 grün, rot nur `ktx2` (bekannt). Seite „Garten zurechtrücken“ neu erzeugt (Version 3, mit dem DOP 2024 als Luftbild; Generator `scratchpad/gartenlage/gen_data2.py`). Fragen an Falko (30.10. 8:30 gestellt): Größe/Lage der alten Blechgarage (Fotos ~2,5 × 2,8 m, ~2 m südlicher – Ursprung des Modells, nicht geändert), Maße der Hütte, Apfelbaum oder junges Bäumchen bei (0,5 / −22,5), Tor am Feldweg sonst zu?, Huberts Traktorplatz, Rohr unter Huberts Hof, ZS 640P/560, blaues Auto, Bachtiefe, Treppen an der Brücke.
- **Live: V17e** (`d29876c`, 30.10.2026 ~5:20 UTC): Huberts Hof wie heute (Agent `hubert-hof`, `docs/features/hubert-hof.md`), die Anhänger-Route des Tests westlich der alten Garage, Text von Bauphase 0. Prüfpaket 41002130976: 49 von 50 grün, rot nur `ktx2` (bekannt). Offen aus dem Hof (Agent-Bericht): der Feldweg westlich vom Garten liegt im Modell 4–5 m neben dem echten (DOP 2024); Huberts Traktor fährt beim Losfahren durch die Gartenbäume 2 und 3 im Hof (alt; an `garten-fotos` gegeben); 10 Uferbüsche über dem Rohr werden zur Laufzeit ausgeblendet (`garden/hof_hubert.js`) – sauberer wäre `bankBushes` ohne den Hof, verschiebt aber die Zufallsfolge.
- **Live: V17d** (`6c7fdca`, 30.10.2026 ~4:35 UTC): Bungalow nach DOP 2024 und Fotos, Häuser der Dorfbewohner fest. Prüfpaket 40999466261: alle Tore und Themen grün (dorf, verkehr, garten, einrichtung, nachbarn, dorfkern …); rot nur `ktx2` (bekannt) und Feature `v16d-1` – die Anhänger-Route des Tests lief in die Ecke zwischen Pavillon und Bungalow; seit `d91f189` fährt sie in Bauphase 0 westlich an der alten Garage vorbei (vorab mit einer Probe ohne Anstoßen gefahren).
- **V17c** (`a25f0a2`, 30.10.2026 ~3:10 UTC): Dorfkern nach Falkos Video (Agent `dorfkern`), Terrasse am Bach, Garagenfarben – **nur Vorschau**: Prüfpaket rot in `dorf` und `verkehr`, weil der neue Dorfkern die Auswahl der Häuser der Dorfbewohner verschob (Katrins Arbeitsweg 60 m, ein geparktes Auto versperrte die Durchfahrt); seitdem sind die Häuser fest (`PIN` in `dorf/dorf_life.js`, IDs aus dem Log des grünen `dorf`-Laufs von V17b). **V17d** (Bungalow nach dem DOP 2024 und den Fotos – gut 6 m weiter südlich, Vordach, Klappläden, Schleppdach im Osten; Tisch und Wäschestange versetzt; Häuser fest; v16b-Handy-Test und v16d-Route angepasst) – danach live. **Neue Quelle:** das Thüringer DOP über WMS (`tools/geo/dop_th.py`, Garten-Kachel beflogen 07.04.2024), Overlay-Skripte im Arbeitsordner des Chats.
- **Live: V17b** (`4fd44df`, 30.10.2026 ~2:55 UTC): die Werkstatt von heute (Agent `werkstatt-heute`). Prüfpaket: alle Tore grün, werkstatt_heute, v15b, winde, garten, schleusingen, verkehr grün; rot nur `ktx2` (bekannt) und `v16b`/`v16d` – **Ursache gefunden**: die Tests gaben mit `E("VEH.cur")` das Fahrzeug-Objekt zurück, Playwright serialisierte darüber den ganzen Szenengraphen (Hunderte MB); seit V16w zu groß → Renderer aus Speicher (hier) bzw. 60-min-Grenze (CI). Behoben in `viz3/test/v16b.py`, `v16d.py` (`!!VEH.cur`), Regel in `docs/WORKFLOW.md`.
- **Live: V17a** (`bc75933`, 30.10.2026 ~2:40 UTC): Garten wie heute, zweite Runde (Bäume, Waschhaus-Front, Stämme/Stapel am Weg, Bungalow-Überdach, Carport, Huberts Hof, grüner Traktor). Davor **V17** (`8930ac3`, ~1:30 UTC): Feldweg ohne Brücke. Prüfpaket: alle Tore grün; rot nur `winde` (Testzeit: die Gabel-Hinweise kommen höchstens alle 6 s Echtzeit – Test wartet jetzt), `schleusingen` (einmalig: „Auto anhalten“ eines vorbeifahrenden Autos statt Stuhl im Rathaussaal – `verkehr` bietet das auch drinnen an), `ktx2` (bekannt), `v16b`/`v16d` (hängen seit V16w beim Fahren mit Verfolgerkamera – lokal nachgestellt, Ursache wird gesucht).
- **Live: V16z** (`e94022e`, 29.10.2026 ~22:55 UTC): Garten nach Fotos, Werkstatt in Phase 0 als Pultschuppen, Huberts Traktor, Kleinigkeiten (`garden/garten_heute.js`). Prüfpaket: alle Themen grün außer `ktx2` (bekannt); v16b/v16d liefen beim Live-Stellen noch – Ergebnis von v16d (Gabel/Säge in Phase 1) nachsehen.
- **Live: V16w** (`4ff9f90`, 28.10.2026 ~23:55 UTC, Kern-Chat session_01GdUYaP2XXAAEDXZpGWVkBm, Falko: „erstmal alles was weniger aufwendig ist fertig machen und live nehmen“): `feat/verkehr` gemergt (Leute und Autos, Auto anhalten, mitfahren, selbst fahren) und die Stimmenwahl „Wie die Aufnahmen“. Prüfpaket: Tor grün (browser, Straßen); rot nur Meldungs-Jobs: `ktx2` (bekannt), `menu` (erstes Seitenfoto 20–35 s in Software-Grafik, über der 30-s-Grenze – Test danach mit 120 s, lokal 49/49), `v16b-2` (wie schon bei `8d0bdcc`), `v16b-1`/`v16d-1` liefen in die 60-min-Grenze. Die Feature-Jobs dauerten etwa doppelt so lange wie bei `8d0bdcc`; lokal kostet der Verkehr mit vier Spaziergängern und zwei Autos nichts Messbares (gleiche Programme 145, gleiche Schritt- und Bildzeit) – beim nächsten Lauf die Dauern vergleichen. Hinweis: lokale Vergleiche nur mit frisch gebautem `viz3/dist` (alte Figuren dort verfälschen Programme und Startzeit).
- **Live: V16v** (`PAV_BUILD` src `e95de05`, 26.10.2026 2:47 UTC, Falko: „nimm automatisch live, was nach Tests grün ist, in den nächsten
  6 Stunden (ich bin schlafen)“ – gilt bis ~08:45 UTC): Menü in Seiten, Einführung, Mikrofon im Dorf. Davor V16u (`ec01bde`): KI-Gespräch gleich
  nach dem Schlüssel, Piper „Natürlich“; V16t (`687a8e3`), V16s (`09201b1`). KTX2 weiter nur in der Vorschau.
- **Stimmen wie die Aufnahmen (26.10., auf `wip/kern` `4a5019e`):** Falko: „Die KI-Stimmen klingen ganz anders …“ – `audio/stimme.js` `REC`
  (Stimme, Tempo, Tonhöhe je Person wie `record_lines.py`); in Edge nimmt „Gerät“ genau diese Stimmen; neue Wahl „Wie die Aufnahmen“
  (Azure AI Speech REST, eigener Schlüssel, Tarif F0 kostenlos: 500 000 Zeichen/Monat, 20 Anfragen/min; Azure-Konto braucht Telefon und
  Kreditkarte). CORS geprüft (26.10. ~3:00 UTC, Einmal-Probe auf GitHub; Zweig `feat/msprobe` steht noch – Löschen über git ist aus dem Container gesperrt (403), später von Hand): Vorabfrage 204 mit
  `Access-Control-Allow-Origin: *` und dem Schlüssel-Header, ein Abruf aus einer Seite bekommt die Antwort (401 bei falschem Schlüssel)
  lesbar – die REST-Adresse geht direkt aus dem Browser, auch am iPhone; kein SDK nötig. Mit echtem Schlüssel noch nicht probiert.
- **Suhl (Falko 26.10. ~2:40 UTC):** Zentrum, Suhler Aue mit Sportplatz und Wohngebiet, Suhl-Nord, möglichst alle Gebäude aus Daten, einzelne
  begehbar, typische Suhler Leute, Anfahrt über Landstraße und A73/A71, flüssig auf dem iPhone. Vier Hilfs-Agenten seit ~2:55 UTC: `suhl`,
  `suhl-innen`, `suhl-leute`, `suhl-fahrt` (Aufträge `docs/plans/auftraege/suhl*.md`, Verträge `SUHL.*` darin, Marker `# feat/suhl` in
  modules.txt). Daten und Fotos nur über eigene Actions-Workflows (der Container erreicht OSM, Commons, Panoramax, GDI-Th nicht); Fotos zum
  Ansehen als Kontaktabzüge auf `ref/suhl*`-Zweigen (nie gemergt, am Ende löschen).
- **Konzept (Falko 26.10.):** umfassendes Konzept des Simulators (Welt aus Geodaten und Fotos, Lernen und Karriere in Themenbereichen,
  Spielspaß, Rätsel, Quests) – entsteht im Workflow, Ziel `docs/plans/konzept_simulator.md`.
- **Menü und Einführung (26.10., Falko: „Das Menü ist total überladen … Konzept für ein Tutorial“):** Menü in Seiten (Start: Weiter,
  Neu hier?, Aufgaben, Inventar, fünf Bereiche; Seiten Hingehen, Erleben, Gestalten, Einstellungen, Hilfe mit Zurück), Einführung
  `game/tutorial.js` (TUT, neun Schritte, erkennt selbst, was getan ist). Konzept und Umsetzung: `docs/features/tutorial.md`. Test `menu`
  49/49, `smoke` und `ki` grün; `figuren.py`/`v15a.py` öffnen jetzt die Seite. Auf `src`, live nach Falkos Freigabe.
- **Piper zusammengeführt (26.10. früh, `a049b00`):** Stimmenwahl „Natürlich“ (kostenlose Piper-Stimmen im Browser, einmal ~140 MB von
  Hugging Face, ~13 MB Laufzeit selbst gehostet, nur bei Wahl geladen); Standard bleibt „Gerät“. eSpeak NG (GPL) liegt als eigenes Programm mit
  Lizenz daneben (`viz3/extra/piper/dist/piper/`). Noch niemand hat zugehört (Artefakte aus dem Container nicht ladbar) – Falko fragen;
  iPhone-Speicher (~200 MB je Modell) erst am Gerät beurteilen. Empfehlung des Agenten: „Natürlich“ später Standard auf Rechnern.
- **Falko am iPhone (26.10. vormittags):** Schlüssel eingetragen, aber kein KI-Gespräch (Ingrid zeigte die Themen-Knöpfe). Ursache: der
  Schlüssel kam über den Hinweis im offenen Gespräch, das Panel schaltete danach nicht um (Hinweis weg, Themen blieben). Behoben in `npc/ki.js`
  (`rewire()` beim Schließen der Einstellungen, Schlüssel bei jedem Buchstaben gespeichert, Test `ki` 64/64); `audio/stimme.js` öffnet die
  Sprachausgabe beim ersten Tipp. Hubert und Ronald „nicht gefunden“: Freitagabend nach dem Skatabend ist es nach 22 Uhr – dann sind sie zu
  Hause (`npc/hours.js`, 22–6 Uhr); Falko auf Menü → Orte bzw. die Uhr hingewiesen. Kein Fehler gefunden; falls sie auch tagsüber fehlen,
  `NPC.real` (echte Figuren laden auf dem iPhone?) prüfen.
- **Seit 26.10. früh auf `src`/`wip/kern`:** `feat/texturen` zusammengeführt (`5f06afb`, KTX2 in der Vorschau, live aus); feste Sätze werden
  gesprochen (`78ba6d1`): `STIMME.say` spielt eine Aufnahme mit genau diesen Worten (`window.VOICEX`, auf Abruf) oder liest in der Stimme der
  Person vor („Feste Sätze vorlesen“) – Dorfbewohner, Tischgespräche, Murmeln, Aufgabensätze; 284 Sätze (`tools/voices/linien.mjs` →
  `linien.json`) sind aufgenommen (Zweig `stimmen/saetze`, `record_lines.py`, Extra `viz3/extra/saetze/`, 8,6 MB, gemergt `7ec4809`).
  edge-tts hat nur drei deutsche Männer (Conrad = Hubert, Florian = Ronald, Killian): Gerhard spricht mit Andrew, Wolfgang mit Brian
  (beide „Multilingual“, evtl. leichter Akzent), Uwe mit Jonas (de-AT), Manfred und Jens mit Killian; Frauen Katja, Amala, Seraphina.
  Hörproben an Falko geschickt – seine Rückmeldung abwarten, ggf. `WHO` in `record_lines.py` ändern und neu aufnehmen lassen.
- **Offen aus dem Prüfpaket `5f06afb`:** Thema-Test `ktx2` (nur Meldung) 14/15 – mit KTX2 ein Shader-Programm weniger als mit Bildern
  (144/154 gegen 145/155, Schlüssel `physical,STANDARD,…`): vielleicht fehlt einer Oberfläche die Textur. Nur Vorschau betroffen (TEX2 live aus).
  Artefakt „thema-ktx2“ ließ sich aus dem Container nicht laden (Blob-Speicher gesperrt) – lokal mit `?tex2=1` und `tex2/` nachstellen.
- Arbeitszweig des Kern-Chats: `wip/kern`; `src` bekommt `git push origin wip/kern:src` (vorher `git merge-base --is-ancestor origin/src HEAD`).
  In der Cloud-Sitzung liegt der Worktree unter `/home/user/src-wt` (Branch `wip/kern`), das Session-Repo `/home/user/pavillon-ratscher`
  (Branch `claude/fervent-wright-c0adaf`, nur die gebaute Seite – nicht zum Arbeiten).
- **Veröffentlichen:** Push auf `src` → Prüfpaket → bei Grün Vorschau `/vorschau/`. Live: `git push origin <sha>:refs/heads/live` (Workflow
  „Live stellen“). In der Cloud-Sitzung blockiert die Sicherheitsprüfung den Live-Push, bis Falko ihn im Chat ausdrücklich freigibt („Stelle live
  wenn geht“ hat gereicht). Danach prüfen: `git fetch origin gh-pages && git show origin/gh-pages:index.html | grep -o 'PAV_BUILD=[^;]*'`
  (github.io ist aus dem Container nicht erreichbar). CHANGELOG-Eintrag mit der nächsten Nummer.
- Tests: `bash tools/check.sh` vor jedem Push; Browser nie zweimal gleichzeitig (`tools/browser_lock.sh`, eigener Port); lange Läufe auf GitHub
  (`feat.yml` auf `feat/**`, `pruefpaket.yml` auf `src` und `kern/**`). Auslösen per `workflow_dispatch` aus dem Chat geht nicht (403).
  CI-Stand ohne `gh`: `curl -s "https://api.github.com/repos/mynametouse/pavillon-ratscher/actions/runs?branch=src&per_page=6"` oder die
  GitHub-MCP-Werkzeuge.
- Commit-Nachrichten enden mit den Zeilen `Co-Authored-By: …` und `Claude-Session: …` (siehe Hinweis der Sitzung).

## Eigenheiten der Cloud-Umgebung (gelernt am 25.10.)

- **Python-Playwright** fehlt anfangs: `pip install -q playwright==1.63.0` (passend zum vorinstallierten Chromium) und jeden Browsertest mit
  `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` starten; nie `playwright install`.
- **Gesperrte Hosts:** `speech.platform.bing.com` (edge-tts), `huggingface.co`, `cdn.jsdelivr.net`, `*.github.io`. Erreichbar: GitHub,
  npm-Registry, PyPI, `api.anthropic.com`. Was gesperrte Dienste braucht, läuft auf GitHub Actions – z. B. Sprachaufnahmen mit den
  Edge-Stimmen: Workflow `.github/workflows/stimmen.yml` (Push auf `stimmen/**` → `tools/voices/du_lines.py` → Commit des Extras
  `viz3/extra/stimmen/` in denselben Zweig; `build.py` setzt die Zeilen über `vm_replace` ein). Ein **neuer** Zweig löst den Lauf beim ersten
  Push nicht aus (der Pfadfilter vergleicht dann mit `main`, über 300 Dateien) – einen zweiten kleinen Commit hinterherschieben.
- Feste Sätze neu aufnehmen: Texte ändern → `node tools/voices/linien.mjs` → Commit → auf einen `stimmen/…`-Zweig pushen; es wird nur
  Neues aufgenommen. Stimmen je Person: `WHO` in `tools/voices/record_lines.py`.
- Die Bilder der Tests sehen schlicht aus (keine echten Texturen/Figuren im Container-Build, Stufe „schnell“, `nogeo`, Software-Grafik) –
  Falko hat danach gefragt; echte Optik nur in der Vorschau/CI.
- Ein Claude-API-Schlüssel ist im Container nicht vorhanden; die KI-Tests laufen gegen einen nachgebauten Dienst auf demselben Server
  (`viz3/test/ki.py`).

## Hilfs-Agenten

Aufträge wörtlich in `docs/plans/auftraege/`, Stand mit `bash tools/agents.sh` (alte Sitzung) bzw. `git log origin/feat/<thema>`.

- **Laufen seit 25.10. spät (diese Sitzung):** `verkehr` (Branch `feat/verkehr`, Worktree `/home/user/wt-verkehr`, Port 8986: Spaziergänger
  und Autos in Ratscher und Schleusingen, Autos anhalten, mitfahren, selbst fahren; Gespräche mit Fremden über `KI.person`) und `piper`
  (Branch `feat/piper`, Worktree `/home/user/wt-piper`, Port 8987: natürliche kostenlose Stimmen im Browser über `STIMME.engine('piper', …)`,
  testbar nur auf CI). Ihre Berichte lesen, grüne Stände in `wip/kern` mergen, testen, auf `src`.
- Fertig (alte Sitzung): `vessra`, `garage`, `pflanzen`. Angehalten durch das Wochenlimit bis 28.10.2026 5:00 (Berlin): `gartenplaner`, `fahrt`,
  `einrichtung`, `texturen` – sie gehörten zur alten Sitzung und sind von hier nicht erreichbar; bei Bedarf neu starten mit dem Auftrag aus
  `docs/plans/auftraege/` und `docs/features/<thema>.md`.
- Geht diese Sitzung verloren: `verkehr` und `piper` mit ihren Aufträgen neu starten (Worktree aus `origin/feat/<thema>`, nicht aus `src`, damit
  ihr Stand bleibt).

## Offen, in dieser Reihenfolge sinnvoll

- **Grenzland, Kapitel 2 – Winter-Runde (Falko, 18.11.2026 22:39, angeklickt: „Nach der Pause“, als Erstes):** im Schnee brauchen alle warme Kleidung, die Mützen sind unrealistisch. Umfang (alles angeklickt): **Winterkleidung für Clique und Gerhard** (dicke Jacken, Schals, Handschuhe, Stiefel statt Hemd und Turnschuhen); **echte Strickmützen** (weich am Kopf, Rippstrick, Umschlag, Bommel nur bei manchen – heute wirken sie wie harte Helmschalen, `GLFIG` `hatOn`/`hut`); **alle Leute im Winter** (Straße, Weihnachtsmarkt, Polizei, Krähwinkels Leute); **Schnee bleibt sichtbar am Boden** (heute grün, die Grashalme liegen über dem Schnee) **und Atemwolken** in der Kälte. Dazu prüfen: in Testbildern der Feldscheune standen zwei Figuren in T-Haltung (`out/grenzland_kapitel2/01_dezember_scheune`) – im Spiel nachsehen. Stand Kapitel 2: `docs/features/grenzland-kapitel2.md`, Projekt-Dokument `claude/pavillon-gta-kapitel2.md` (online bis V19p).

1. **Rückmeldung von Falko zu V16u:** KI-Gespräch am iPhone (Schlüssel, Mikrofon, Sprachausgabe), Stimmen der Dorfbewohner (Edge-Aufnahmen)
   und „Natürlich“ (Piper), Hubert und Ronald tagsüber sichtbar? KTX2 in der Vorschau auf iPhone und Laptop.
2. **Agent `verkehr`:** gemergt und live (V16w). Falko fragen, wie es sich anfühlt.
   Danach: Spaziergänger und Fahrer mit `KI.person` anmelden (falls der Agent es nicht schon tut), Piper als Standard-Stimme, wenn schnell genug.
3. **KI-Gespräche, nächste Schritte** (`docs/features/ki.md`, „Offen“): echte Probe mit Schlüssel auf iPhone und Laptop (ElevenLabs aus dem
   Browser ungetestet); ein kleiner Server für den Schlüssel, damit Sarah und Christoph ohne eigenen reden können; das Weitererzählte am
   Skattisch und am Feuer vorlesen.
4. **Texturen (KTX2/Basis):** `feat/texturen` am 26.10. früh in `wip/kern` zusammengeführt (Konflikte `deploy_site.py`: neue Regel des Agenten
   – `tex2/` nie aus einem Build kopieren, die Vorschau lädt `../tex2/`; `build.py`: `vm_replace` und TEX2 beide behalten). In der Vorschau an,
   live aus (`TEX2_LIVE = false` in `core/assets.js`) – bis Falko die Vorschau auf iPhone **und** Laptop angesehen hat (`docs/features/texturen.md`,
   „Was Falko ansehen sollte“). `extra/texturen/tests.txt`: nur noch `ktx2` (memphone/softgl/gpu laufen im Prüfpaket ohnehin, `ktx2prof` von Hand).
5. **Letzte `window.TICKS`-Nutzer auf `KERN.tick` umstellen:** `boot.js`, `game.js`, `home.js`, `quests.js`, `garten_in.js`,
   `workshop_lamp.js`, `garage_play.js`, `render.js`, `minimap.js`, `vehicle.js`, `fahrt.js`, `welt.js` (Stand 25.10.: 18 Stellen).
   Werkzeug: `node tools/check/ticks_to_kern.mjs <Dateien>`; Figur/Avatar mit `{ late: true }`. Danach `window.TICKS` entfernen.
6. **Speicher nach einem Zonenbesuch:** nach Fahrt zum Markt und zurück 371 → 410 Texturen, 770 → 1266 Geometrien – `drop` der Zonen und die
   Felder des Dorfs prüfen (Testentwurf `zonemem.py` lag nur im Scratchpad der alten Sitzung; braucht `viz3/test/*_tiles.py`).
7. **`world/roads.js`:** `endZ` der Brückenenden = Höhe der Straßenmitte + 0,02; dann die Rampen in `welt/fahrt.js` (`rampAt`) entfernen.
8. **Aufgaben als Daten:** alte Aufgaben aus `game/quests.js` auf `TASKS.define` umziehen; Schulraum auf `KERN.zone`.
9. **Hubert:** zwei Antworten neu einsprechen – geht jetzt über `stimmen.yml`/`du_lines.py` (Texte dort ergänzen).
10. **Aufräumen:** fertige Worktrees der alten Sitzung; die hiesigen (`/home/user/stimmen-wt`, später `wt-verkehr`, `wt-piper`) nach dem Merge.
11. **Phase 2, Rest:** Szenarien mit Zonen/Paketen, Pakete nachladen (Muster jetzt: `viz3/src/lazy/*.js` → `dist/lazy/`) – `plan_phase2.md`.

## Verlauf dieser Sitzung (25.10.2026, session_01C3rwfQiBXst7Xxmc9qjjx7)

- ~22:00 Übernahme nach dieser Datei; `tools/check.sh` auf `e81eb79` grün; Weg „wip/kern → src → live“ mit Falko vereinbart.
- Falko: mit Hubert und Ronald reden wie mit einer KI (Stimme, Haiku, Sprachausgabe, Aufgaben, Meinungen, Weitererzählen) → V16s.
  Entscheidungen: eigener Schlüssel im Browser (öffentliche Seite, kein Server), `thinking: disabled` + `effort: low` für schnelle erste
  Worte, Gespräch nur anhängen (Prompt-Cache), SDK nachgeladen statt im Bündel (+347 KB nur bei Nutzung), Aufgaben nur aus prüfbaren Orten
  und Ereignissen.
- Falko: im Dorf duzen alle → Texte umgestellt, Huberts Aufnahmen über GitHub Actions neu (Edge-Stimme im Container gesperrt). Beim „Sie“
  bleiben Bürgerbüro und Bürgermeister in Schleusingen und der Kassenzettel der Baumschule (Falko gefragt, keine Antwort bisher).
- Falko: Lautstärke, alle Dorfbewohner per Stimme, realistischere kostenlose Stimmen, Leute und Autos auf den Straßen, Autos anhalten
  (GTA-ähnlich, aber freundlich) → Kern-Chat: Lautstärke, `audio/stimme.js`, Dorfbewohner (`44d6fb5d`); Agenten `verkehr`, `piper`.
- Falko: alles dokumentieren → diese Datei, PARALLEL, Aufträge, `docs/features/ki.md` werden nach jedem Schritt nachgetragen.
- Falko: „Arbeite und veröffentliche weiter“ (26.10. ~0:30) → der Live-Push wurde trotzdem von der Sicherheitsprüfung blockiert (jede
  Veröffentlichung braucht seine ausdrückliche Freigabe im Chat). V16t (`44d6fb5`, Vorschau) wartet darauf. Weiter: Texturen zusammengeführt,
  feste Sätze sprechen lassen, Aufnahmen auf GitHub.

- 26.10. vormittags: Falkos iPhone-Fall (Schlüssel im offenen Gespräch) behoben, V16u live (`ec01bde`, „stell alles live. Wenn grün“).
  Dann: Menü vereinfachen und eine Einführung – Konzept in `docs/features/tutorial.md`, Menü in Seiten, `game/tutorial.js`, Test `menu`.

## Wünsche von Falko (23.–25.10.2026), die weiter gelten

Mit allen Leuten im Dorf frei reden (KI, Stimme, Sprachausgabe, Meinungen, Aufgaben, Weitererzählen), jede Person mit passender, möglichst
natürlicher Stimme ohne laufende Kosten; Lautstärke je Kanal einstellbar; im Dorf duzen alle den Spieler (und er sie); Leute schlendern durch
Ratscher und Schleusingen, Autos fahren, man kann sie anhalten; Gartenplaner mit Baumschule Kammbach; Fahren von Ratscher nach Schleusingen und
Kloster Veßra; Startszene = Bauphase 0 (alte Blechgarage mit zwei Schiebetoren nach Norden, Rasenmäher mit Benzin, Werkzeug, Stromerzeuger mit
Benzin); umschaltbare Innenräume der Gartengebäude (Holzhaus als Atelier mit Schaukelstuhl und ausklappbarem Gästesofa, Wohnwagen gespiegelt
mit Bett rechts); Zwischenstände früh in die Vorschau und ihm Bescheid sagen; alles dokumentieren, damit ein Chat-Absturz nichts kostet;
sauberer Code.

Spielstand auf Anfang: Browser-Konsole `localStorage.clear()`; auf dem iPhone Websitedaten löschen; im Tagebuch „Neu beginnen“ (setzt jetzt
auch das Gedächtnis der Leute zurück – Ereignis `reset`).

## Regeln

Keine Schlüssel, Flurstücks- oder privaten Rohdaten und keine Rohfotos ins öffentliche Repo (der Claude- und der ElevenLabs-Schlüssel des
Spielers bleiben in seinem Browser, `SAVE` mit `secret`). Vor `project_write` das Projektdokument neu lesen (es ersetzt das ganze Dokument).
Texturen-KTX2 bleibt auf live aus (siehe oben). Falko nie bitten, einen Schlüssel in den Chat zu schreiben.
