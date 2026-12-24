# Werkstatt einrichten und umbauen (V25, `feat/natur-werkstatt`)

Falko, 23.12.2026: „Bisher ist sie sehr unflexibel, ich kann hier nichts weiter einstellen. Auch die Blockbandsäge hat immer die gleiche Größe … die würde ich gern
individuell einstellen können, so wie alle anderen Geräte. Und letztendlich die gesamte Werkstatt samt Umbau und Bau selbst.“

## Was neu ist

- **Jedes Stück für sich.** Garten gestalten → Werkstatt anklicken: Die Dachbleche und Planen sind ab, rechts steht „Einrichten“ mit allen zwölf Stücken von heute
  (Blockbandsäge, Aggregat, Tischkreissäge, Trommelschleifer, vier Bänke, Schubladenschrank, Tisch, Holzlager, Schubkarre). Anklicken (Liste, Plan oder Vogelblick),
  ziehen, R dreht, Pfeiltasten 10 cm, „Wegstellen“ und zurückholen. Ein Griff auf eine Maschine wählt sie und zieht sie gleich mit.
- **Die Blockbandsäge ist die kleine** (V29, Falko, 24.12.2026: „… eben in der ganz kurzen Variante, also nicht ganz aufgebaut“): Im Gartenplaner steht am selben Platz die kleine elektrische Säge mit 1,5 m Schiene auf Betonsteinen, ohne Plane, das Kopfende, wo die Fotos es zeigen (`WPREIN.SAEGE.KLEIN`, `voll`, `vor`;
  Form `werk/mod_saege_klein.js`). Zu wählen: Bauart (klein für Blöcke, groß für Stämme), Schienen 1,5 / 3 / 4,5 m, 230 oder 400 V. Das Spiel sägt seine Stämme weiter auf der großen mit 7 m, auch die späteren Bauphasen zeigen sie in ihrer Halle: `WSTUECK` wechselt mit `gg:modus` und `phase`, das Kopfende bewegt sich dabei nicht. Alte Entwürfe: Wer nur die Schienen gekürzt hatte, sieht jetzt die
  kleine; wer Durchlass, Motor oder Füße gewählt hatte, behält die große.
- **Größen.** Große Blockbandsäge: Schienen 2,5 bis 8 m (größte Stammlänge steht dabei, „Kürzer: 4 m“ mit einem Klick, das Kopfende bleibt stehen), Stamm bis 50 bis 90 cm,
  Benzin oder Strom, auf Klötzen, Stahlfüßen oder Fahrgestell. Bänke: Länge, Tiefe, Höhe; der Rücken bleibt an der Wand. „Andere Ausführung …“ stellt eine Maschine der
  Bibliothek an die Stelle der heutigen (Formatkreissäge, Breitbandschleifer, Hobelbank …), mit deren Größen.
- **Mitdenken.** Beim gewählten Stück liegt am Boden, was frei bleiben muss: Platz zum Stehen (grün), Zuführung und Auslauf (gelb), der Weg des Holzes als Linie. Steht
  etwas darin oder ist eine geschlossene Wand im Weg, wird es rot, dazu ein Satz („davor bleiben nur 35 cm zum Stehen“). „Gute Aufstellung“ ordnet alles in einem Schritt:
  Bänke an geschlossene Wände, Maschinen in der Reihenfolge Lager, Zuschnitt, Leimen, Planen, Schleifen, Ölen; vor dem Tor bleibt der Weg frei. Eine Zeile sagt, was das
  Aggregat zugleich schafft, was Drehstrom braucht und ob die Absaugung reicht. Das Kabel folgt dem Aggregat.
- **Gebäude.** „Unterstand umbauen“ macht aus dem Unterstand ein Bauwerk des Entwurfs in den Maßen von heute, „Neue Halle“ setzt eine geschlossene Werkstatt 8 × 5 m an
  seine Stelle; die Maschinen bleiben stehen. Der neue Typ „Werkstatt“ (auch in der Bibliothek unter Bauten) hat Länge 2,5 bis 12 m, Tiefe 2 bis 5,5 m, Pult- oder
  Satteldach, Lichtplatten, vier Seiten (offen, Bretter, Platten, Fensterband, Schiebetor) und Boden aus Kies, Platten oder Beton. Schnee und Sturm, vier Budgetstufen,
  „Zuschauen“ und Bauheft gelten wie bei jedem anderen Bau. Beim Einrichten ist auch hier das Dach ab. Wird die Halle verschoben oder gedreht, gehen die Maschinen darin mit (ein Schritt Rückgängig). Zwei Werkstätten Wand an Wand gelten als ein Raum (Halle mit Anbau).
- **Wege dorthin.** Garten gestalten → Werkstatt anklicken; im Werkstattbuch (B) „Werkstatt umstellen und einrichten …“; im Fenster der Blockbandsäge, der Tischkreissäge und des
  Trommelschleifers „Maschine umstellen oder andere Größe …“.
- **„Alles wie heute“** stellt Unterstand, Maschinen und Bänke zurück. Alles ist mit dem Entwurf gespeichert.
- **„Als Heute übernehmen“** gilt auch für die Größe: Ist die Blockbandsäge in echt 4 m lang, steht sie danach in jedem Entwurf und im Spiel mit 4 m da. Ein Entwurf kann davon wieder abweichen.
- **In der neuen Halle** hängt abends die Lampe des Unterstands, die fertigen Bretter stehen auf der Werkbank, die Schutzausrüstung liegt im Schubladenschrank.
- **Das Werkstattspiel geht mit:** Stationen, Schalter, Töne, Vorrat, Werkzeug, trocknende Bretter und der Stamm auf der Säge folgen den Stücken. Steht statt der Tischkreissäge
  eine Formatkreissäge da oder statt des Trommelschleifers ein Breitbandschleifer, arbeitet das Spiel an ihnen.

## Technik

| Datei | Aufgabe |
| --- | --- |
| `werk/platz_rein.js` (WPREIN, rein) | Rahmen, Umrisse, Schienen der Säge, Maße und freie Flächen der Stücke von heute, `eng`, `suche`, `ordne`, `strom` |
| `werk/platz_loesen.js` (WLOESEN) | nimmt die Dreiecke eines Stücks aus den Sammelnetzen, erst wenn es bewegt wird (gemeinsame Ecken, geteilte Dreieckslisten) |
| `werk/platz_stueck.js` (WSTUECK) | die Stücke als Dinge von heute (`HEUTE`, Schlüssel `h:ws-…`), Dachbleche, nur der Unterstand abgebaut (`BUILD.werkstatt.nurHaus`) |
| `werk/platz_saege.js` (WSAEGE) | die Säge in anderen Größen aus dem Modell von `werk/mod_saege.js` |
| `werk/platz.js` (WPLATZ) | Vertrag für andere: `liste, eintrag, setze, setzeAlle, platz, pruefe, gebaeude, gute, tausche, strom, an` |
| `gbau/gb_mehr_werkbau.js`, `gbau/gb_werk_werkbau.js` | der Typ `werkschuppen` und sein Aufbauplan |
| `gg/gg_werkstatt.js` (GGWERK) | Abschnitte rechts, Flächen am Boden, Umbauen |
| `garden/workshop.js` | `WORKS.stk` (Stücke), `WORKS.ort/mit/legen/umgestellt/fehlt/loese`, `SAW.baue`, `SAW.stamm` |

Ein Stück speichert `{ dx, dy, da, weg, o }` in `GBAU.state.best`, gemessen in der Richtung des Gebäudes; wird das Gebäude im Entwurf gedreht, gehen die Stücke mit.
`GBBEST.dinge()` nennt die Werkstattstücke nur mit `{ werk: true }`, damit eine Gartenidee sie nicht wegräumt.

## Kosten

Unverändert, solange nichts bewegt ist (gleiche Netze). Ein bewegtes Stück bringt 4 bis 12 Zeichenaufrufe; alle zwölf herausgelöst rund 70. Herauslösen dauert einmal je
Stück wenige Millisekunden, „Gute Aufstellung“ rechnet in Häppchen von 12 ms.

## Tests

- `viz3/test/unit/natur_werkstatt.test.mjs` (rein und mit der gebauten Werkstatt in Node)
- `natur_werkstatt` im Browser: Einrichten, Säge kürzen, ziehen im Plan, Bank größer, andere Ausführung, umbauen, Halle, Gute Aufstellung, alles wie heute
- Netz für das Spiel: `werkstatt_heute`, `v16d:fork,saw`

## Noch offen

- Die Tischkreissäge und der Trommelschleifer von heute haben selbst keine Größen, nur über „Andere Ausführung …“ (dann mit den Größen der Bibliothek).
- Eine Powerstation oder Steckdose aus der Versorgung zählt in der Zeile zum Aggregat noch nicht mit.
- Die Preise der neuen Teile folgen den Richtpreisen, die die Liste schon hatte (Betonboden wie die Betonplatte unter einem Haus, Schiebetor wie eine Doppeltür,
  Lichtplatten wie eine einfache Deckung). Sie sind angenommen, nicht belegt.

## Für den Lead

Geänderte Dateien anderer Themen, jede Stelle mit `v25-werkstatt` markiert:

| Datei | Was |
| --- | --- |
| `garden/workshop.js`, `werk/werk.js`, `werk/holz_saw.js`, `werk/holz_dry.js`, `werk/holz.js`, `werk/werkui.js`, `garden/garage_play.js`, `garden/details_haus2.js` | Stationen, Vorrat, Werkzeug, Nistkasten und Aggregat fragen, wo ein Stück steht; Weg ins Einrichten |
| `gbau/gb_bestand.js`, `gbau/gb_bestand_rein.js`, `gg/gg_bestand.js`, `gg/gg_rahmen.js`, `gg/gg_ansicht.js` | Stücke mit eigenen Größen (`o`), auch als Stand von heute (`site.heute.ding[…].o`); nur auf Nachfrage in `dinge()`; Druck auf eine Maschine wählt und zieht sie |
| `garden/workshop_lamp.js`, `render/nah_heute.js`, `gg/gg_fertigung_platz.js` | Lampe zieht mit; Nägel und Fugen der Nahansicht folgen verschobenen Stücken; das Hallendach öffnet ein gemeinsamer Weg (`GGWERK.oeffneDach`) |
| `gg/gg_zonen.js`, `gbau/gb_regeln.js` | Maschinen (Typen mit `masch`) stehen in einem Gebäude, ohne dass zwei Bauten sich „überschneiden“; Halle und Anbau dürfen Wand an Wand stehen |
| `gbau/gb_budget.js`, `gbau/gb_last.js`, `gbau/gb_last_bau.js` | Schneelast rechnet mit den gewählten Sparren (`stark.s`) statt immer mit 8 × 16 cm; Werkstattpfosten stehen auf Betonfundamenten; Lichtplatten heben sich mit |
| `gbau/gb_modus.js` | `GBAU.dazu(fn)`: eine Folge der letzten Änderung (Maschinen einer verschobenen Halle) gehört zu deren Schritt |
| `gbau/gb_bau.js`, `gb_katalog.js`, `gb_mehr.js`, `gb_werk.js`, `gb_3d.js`, `gb_bilder.js`, `gb_liste.js`, `gb_budget_solide.js` | Haken, Anmeldung und Preise für den Typ `werkschuppen` |

- Wer Netze kopiert (`render/farb_buendel.js`, `render/schatten_wahl.js`), merkt Änderungen an der Version des Index. `werk/platz_loesen.js` zählt sie hoch; ohne das stand eine verschobene Maschine doppelt da.
- Neue Shader-Programme: keine (Platten, Estrich und Lichtplatten nutzen vorhandene Stoffe).
- Auf dem Typenschild des Trommelschleifers von heute (`garden/workshop.js`), in einem Text in `werk/werk.js` und in `strategie/st_data.js` steht seit Längerem ein Herstellername. Nicht von diesem
  Thema angelegt und nicht geändert.
