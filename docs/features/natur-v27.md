# V27 – der Bestand stimmt (`feat/natur-v27`)

Falko, 23.12.2026, 17:33: „ich möchte auch bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken. … auch die Gebäude auf den Nachbargrundstücken möchte ich bewegen können. Die müssen nicht so
ausgefeilt sein, die Bewegungen, aber zumindest minimale Korrekturen. Und Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen.“ Grundlage: V26 (live seit 23.12.2026, 17:10). V27 kommt in zwei
Schritten: **V27a „Der Bestand stimmt“** (hier) und **V27b „Waldgarten“** (unten).

## V27a: was jetzt geht

| Was | Wie | Wo es steht |
|---|---|---|
| **Jeder Baum, den man sieht** – auch bei Hubert, bei Ronald, am Weg (18.256 gemessene Bäume), jeder Strauch der Hecke und am Bach | anklicken, an seinen Platz ziehen, höher oder breiter machen, „Steht nicht (mehr)“ | Vogelblick, Plan, zu Fuß („Umsetzen“, E) · `ferne`, [v27-ferne.md](v27-ferne.md) |
| **Die Gebäude der Nachbarn** – 19 von Hubert und Ronald, dazu jedes Haus im Umkreis von 250 m | anklicken, ziehen, mit R drehen (1°, mit Umschalt 5°), Pfeiltasten 10 cm, „Steht nicht (mehr)“ | Vogelblick, Plan, Regal „Heute“, Gruppe „Nachbarn“ · `nachbarn`, [natur-fluss.md](natur-fluss.md) |
| **Bäume und Sträucher aller Art setzen**, die schon da stehen – 46 Arten von der Stieleiche bis zur Brombeere | Art wählen, klicken, der nächste Klick setzt den nächsten; Mausrad oder + / − wählt klein, mittel, groß, alt; Esc hört auf. „Noch einer wie dieser“, „Art wandeln“ | Regal „Heute“, Karte „Baum, der schon da steht“ · `arten` |
| **Alles am Luftbild entlang** | In der Leiste „Bäume“ wählen: Jede Krone liegt gepunktet auf dem Foto und lässt sich ziehen, links liegen die Arten offen | „Vergleichen“ → „Luftbild“, Karte „Bäume umsetzen“, „Im Luftbild ansehen“ an jedem Baum · `menue`, [luftbild.md](luftbild.md), [natur-ordnung.md](natur-ordnung.md) |

**Der Grundsatz:** Das ist nie eine Änderung am Entwurf. Es sagt, wie es heute wirklich ist, und gilt in jedem Entwurf, bei „Heute“, im Spiel, für die Berater und die Sonnenkarte. Jeder Zug ist ein Schritt „Rückgängig“, „Zurück zum Grundstand“
stellt den gemessenen Platz wieder her, „Teilen“ veröffentlicht es für alle Geräte. Fällen und Abreißen gibt es weiter nur im eigenen Garten.

## Nahtstellen

- **Nummern der Bäume** (`GBBEST.baum(idx)`, `GG.waehle('baum', idx)`, `'b:' + idx`): `0 …` die Liste des Grundstücks und ergänzte Bäume, `1000000 + i` ein gemessener Baum (`RATSCHER.treeRecs[i]`), `2000000 + i` ein Strauch von heute
  (`STRAUCHREG[i]`), `3000000 + n` ein vom Bewuchs gestreuter Strauch (nur „Steht nicht“). `GBBEST.baum` sagt dazu, `wo` er steht: `garten`, `nachbar`, `umgebung`.
- **Gespeichert** wird im Grundstücksplan: `site.heute.baum` mit `['fern' | 'strauch' | 'wild', x0, y0, dx, dy, h, r, weg]` und `['neu', id, x, y, art, h, r]`, `site.heute.ding` mit `nb-…` (nahe Gebäude) und `haus:<n>` (Häuser ringsum).
  V26 liest einen solchen Plan ohne Fehler und zeigt, was es kennt. **Wer ihn dort ändert und speichert, verliert die neuen Einträge in diesem Browser** (V26 und eine Vorschau von V27 teilen sich den Speicher).
- **Zwei Lagen des Gartens:** Was zum Garten gehört, dreht sich mit ihm (`gbau/gb_rahmen.js`), auch ein Strauch der Hecke. Gemessene Bäume, Gebäude der Nachbarn und Häuser ringsum bleiben stehen.
- **Dinge der Nachbarn sind nicht Falkos Dinge:** `GBBEST.dinge()` nennt sie nicht, nur `dinge({ nachbar: true })`. Rund zwanzig Stellen (Berater, Pflege, Tiere, „Bestand darf weichen“) hätten sonst mit Huberts Werkstatt gerechnet.
- **Unter dem Zeiger** (`GGBEST.treffer(e)` → `{ art, id }`): Krone und Stamm als einfache Körper statt Blatt für Blatt.
- **Kein Netz mehr:** Ein versetzter Baum ist dieselbe Instanz mit einer anderen Matrix, ein versetztes Haus dieselben Ecken im gemeinsamen Netz. Gesetzte Bäume teilen sich je Art einen Satz Netze.

## Behoben, was schon in V26 falsch war

- **Ein ergänzter Baum meldete den falschen Platz:** Seit der Garten an seinem echten Platz liegt (V22g), stand der Baum richtig im Bild, aber Ring, Griff und Treffen suchten ihn bis zu zehn Meter daneben (in der alten Zeichnung).

- **Vier Einheitentests** hingen beim Mischen an der ganzen Welt, weil der Bestand sie importierte. `gbau/gb_fernbaum.js` und `gb_fernhaus.js` fragen RATSCHER, WCOL und TREEHIT über `window`, erst beim Aufruf.

## Zahlen

| | V26 | V27a |
|---|---|---|
| Aufrufe je Bild im Garten von heute (Garten · Hof · Wiese · Vogelblick · Vogelblick Hof; Lauf 51395078975, derselbe Rechner) | 545 · 326 · 531 · 564 · 598 | 543 · 327 · 530 · 553 · 593 |
| Netze, die man im Garten von heute sieht (node) | 1.491 bis 1.497 | 1.492 bis 1.497 |
| Was unter dem Zeiger liegt (node, 18.256 Bäume und alle Häuser, im Mittel) | – | 1 bis 2 ms |
| 200 Birken setzen | – | 21 ms je Klick, zusammen 32 Netze mehr |

## Läufe

„Gesehen“ heißt: Bilder angesehen, nicht nur grün.

| Lauf | Stand | Was |
|---|---|---|
| 51392607454 | 570880736 | Probelauf ohne `arten`: natur_bestand:vogel 33 von 34, gesehen (Baum bei Hubert, am Weg, Strauch, Huberts Werkstatt und Scheune, eine Halle 110 m weit; nach Strg+Z das alte Bild) |
| 51395078975 | 05820657a (`nachbarn`) | natur_nachbarn 23 von 24, Aufrufe gegen V26, garten_bestand 28 |
| 51395717688 | 7f2d54f4d | der gemeinsame, 15 Themen: natur_bestand:vogel 34 und :setzen,plan,fuss 35, natur_ordnung 43, garten_bestand 28, garten_grenze 19, garten_griff 75, garten_luftbild 18, garten_richtig 25, natur_fluss:oben 5, v25_haerte:nachbau=schutz 5 (alte Entwürfe Ding für Ding), nachbau=heil+gross+wechsel+speichern+fremd+zwei+tueren 10; v27_menue 26 von 28, garten_bestand2 20 von 22, lage_modi 46 von 48; gesehen |
| ohne Browser | 81b2b463a (**der Stand von V27a**) | bestand baeume+plan+fuss 125, setzen+arten 37, haeuser 263 von 264, je mit Neustart; tueren; V26 liest einen V27-Plan |

Was rot war, und warum:

- **Programm, behoben:** Esc legte mit der Art in der Hand auch das Luftbild weg; der nächste Zug an einer Krone ging deshalb ins Leere (`menue` 1985da46d: erst die Art, dann die Auswahl, dann das Luftbild).
- **Test, nachgezogen:** `garten_bestand2` kannte sieben Baumarten statt 46. Vier Modelle in Huberts Werkstatt (Werkzeugkisten, Regenfass, Kanister) haben nach dem ersten Verschieben einen genaueren, gedrehten Kollider statt des
  umschließenden; der Vergleich verlangte dieselben Zahlen.
- **Schon in V26 so, noch offen** (`lage_modi` lief zuletzt mit V22g): Der Traktor bleibt auf der geraden Spur durchs Tor am Pfosten des Carports hängen. Ein Weg des Bauerngartens endet auf einem langsamen Rechner im Unterstand der Werkstatt.

## Prüfen

- **Ohne Browser:** `viz3/test/nachbau/bestand.mjs` (Verträge mit echten Mausdrücken, danach die Seite neu gestartet mit dem Gespeicherten), `fernbaum.mjs`, `nachbarn.mjs`, `arten.mjs`. Auf einem Rechner ohne die Geodaten `PAV_MEHR=<Ordner mit geo/>` davor,
  sonst stehen dort weder Bäume noch Häuser.
- **Im Browser:** `natur_bestand` (vogel, setzen, plan, fuss; Bilder vorher und nachher), dazu `natur_ferne`, `natur_nachbarn`, `v27_menue` der Themen.

## Offen

- **Traktor und Carport, Weg im Unterstand:** siehe Läufe, beides älter als V27.
- **Bäume, die andere Teile der Welt selbst zeichnen,** haben keine Nummer: der Wald an der Klinge, die Linden im Dorfkern, Stadtgrün. Ein Baum, der von weit draußen näher als 100 m rückt, bleibt eine gezeichnete Karte.

## Online

**Seit 23.12.2026, 19:41** (a95cc5d84): Prüfpaket 51401592713 und Prüfen 51401592802 grün. Im Feature-Lauf 51401600342 waren vier Themen in einzelnen Prüfungen rot; Falko hat um 19:33 trotzdem Ja gesagt („Ja dann bitte jetzt online nehmen“):

| Rot | Woran es lag |
|---|---|
| `v27_menue` „nachbarn“ | Test am alten Platz des Gartens; berichtigt, grün in 51405020189 |
| `v27_arten:setzen` „zweihundert Bäume“ | Test maß, während die 46 Netze noch entstanden (danach kostet ein Schritt dasselbe wie vorher); ein Shader-Programm kommt beim allerersten Baum dazu, das wird mit V27b beim Laden gewärmt |
| `natur_nachbarn` „Zurück zum Grundstand“ | Programm, klein: Der Rasen vor einer zurückgestellten Scheune sah abgetreten aus, weil ihr alter Platz als kahle Stelle gemerkt blieb; behoben in 37dd93d64, kommt mit V27b |
| `v25_haerte:nachbau=bestand` | Test: „Was ist neu?“ ging mitten im Test auf und nahm das erste Esc; Kollider von vier Modellen wurden als Kasten verglichen |

Nachprüfung mit berichtigten Tests: Prüfpaket 51407722654, Prüfen 51407722507, Feature 51407730053 (bfdb841c7) – rot blieb nur der Rasen.

# V27b: Waldgarten

Falko, im selben Atemzug: „… dass du nochmal aus Waldgartenperspektive drüber schaust und aus Ökosystemperspektive, wie die Pflanzen untereinander interagieren, ein Ökosystem bilden können, sich nicht gegenseitig irgendwie
Nährstoffe wegnehmen, sondern im Gegenteil Nährstoffe zuführen … auch was zum Beispiel Insekten angeht und sonstige Tiere … Also ich möchte mich auch von dem Garten ernähren können und er soll sich möglichst mit wenig Aufwand aber
selbst erhalten können.“

## Was neu ist

| Was | Wo | Wer |
|---|---|---|
| **Fenster „Waldgarten“** mit vier Seiten und einem Regler für 1 bis 20 Jahre: **Miteinander** (Linien von Pflanze zu Pflanze: grün gibt, orange nimmt), **Essen** (zwölf Teller, der Anteil am Bedarf von zwei Menschen ehrlich), **Tiere** (wer hier wohnt, wem was fehlt), **Aufbau** (ein gezeichneter Schnitt durch die Stockwerke). „Setzen“ sucht den Platz und ist ein Schritt „Rückgängig“ | „Werkzeuge“, Spalte „Prüfen“. Dafür sind „Rundgang“ und „Jahre“ jetzt zusammen **„Zeitraffer“**; es bleiben zehn Werkzeuge, alte Namen führen weiter hin | `fenster`, [v27-fenster.md](v27-fenster.md) |
| **Acht Pflanzinseln:** Apfel-, Nuss-, Hummel-Insel, Beeren- und Bach-Saum, Sonnenlichtung, Waldboden, Pilz-Ecke | Regal „Ecken“, Gruppe „Pflanzinseln“ (statt der fünf Karten „Gilden“) | `insel`, [v27-insel.md](v27-insel.md) |
| **Fertiger Garten „Waldgarten“** für dieses Grundstück: Lichtung in der Sonne, Inseln ringsum, Bachrand, Waldboden unter alten Bäumen, wilde Ecke, Wein an der wärmsten Wand | Regal „Gärten“, erste Karte | `insel` |
| **28 neue Pflanzen**, die satt machen oder anderen helfen (Ewiger Kohl, Topinambur, Guter Heinrich, Süßdolde …), zwei essbare Beetmischungen, Stämme mit Pilzen, Totholz | Regal „Pflanzen“, „Beet“, „Dinge“ | `wissen`, `insel`, `arten` (eigene Modelle) |
| **Bäume, die schon dastehen, blühen und tragen** zur rechten Zeit; Blütenkalender, Ernte, Pflege und Berater kennen sie | überall | `arten` |
| **Die Grenze ist zu finden:** eigene Gruppe „Grenze und Zäune“ mit zwei Karten, die Suche nach „Grenze“ führt hin (Falko: „Wie kann ich denn die Grenzen verschieben? Das habe ich noch nicht rausgefunden.“) | Regal „Heute“ | Lead |

**Wer rechnet:** `gplan/gp_waldgarten*.js` (GPWALD, `netz`), rein und ohne Browser prüfbar: Paare, Licht heute und in zehn Jahren, Nährstoffe, acht Stockwerke, Lücken mit Vorschlag und Platz, Essen, Tiere, Arbeit. **Woher die Angaben kommen:**
`viz3/extra/waldgarten/dist/gartenplaner/waldgarten.json` (`wissen`): 168 Arten, 170 Beziehungen, 35 Tiere, je mit Quelle oder dem Vermerk, dass es Gartenpraxis ist. Umstrittenes steht als umstritten da.

## Nahtstellen von V27b

- **Beide Hälften von V27 hängen zusammen:** Ein alter Apfel, den man als „steht schon da“ setzt, zählt sofort beim Essen, bei den Bestäubern und im Schatten. Ein Baum weit außerhalb zählt nicht. Der fertige Waldgarten geht durch den Generator:
  Wird der Bestand berichtigt, weicht er aus; Gebäude und Bäume der Nachbarn rührt er nie an (Test `nachbau/waldgarten.mjs`).
- **Sicherheit beim Essen:** Keine Narzissen, wo daneben geerntet wird; kein Maiglöckchen und kein Salomonssiegel neben Bärlauch; kein Stockschwämmchen (der tödliche Gift-Häubling sieht ihm gleich). Acht Warnungen stehen im Fenster, sobald ihre
  Pflanzen im Garten sind (Bärlauch, Farne, Doldenblütler, Bohnen, Pilze …).
- **Nichts kostet vor dem ersten Öffnen Zeit:** Daten und Rechnung kommen erst mit dem Fenster.

## Behoben auf dem Weg

- **Der Rasen vor einer zurückgestellten Scheune blieb trocken.** `garden/boden_echt.js` zeichnet um jede Stelle, die `GRASS.bare` meldet, einen abgetretenen Ring; Ronalds Scheune blieb dort auch nach „Zurück zum Grundstand“ gemeldet. Jetzt ist der Eintrag
  weg, sobald sie wieder steht, und solange sie versetzt ist, bleibt der Boden ringsum, wie er war (`gbau/gb_fernhaus.js`). Nachgemessen in node: vorher 665 von 2.912 Feldern der Bodenkarte anders, jetzt keines.
- **Beim ersten gesetzten Baum kam ein Shader-Programm dazu** (einmal ein kurzer Ruck): Blüten und Früchte laufen jetzt im Programm der Blätter (`arten`).
- **Der Faulbaum im Bach-Saum** stand 47 cm vor der Grenze, einer braucht nach Thüringer Nachbarrecht mindestens einen Meter.
- **Ein Zeittest von `netz`** (80 Pflanzen in höchstens 90 ms) hing vom Rechner ab: Auf GitHub waren es 129 ms. Er misst jetzt eine feste Rechnung auf demselben Rechner mit und vergleicht damit; hier 53 ms bei erlaubten 107.

## Prüfen von V27b

- `node viz3/test/nachbau/waldgarten.mjs klick` (rund zweieinhalb Minuten, ohne Browser): Fenster auf, vier Seiten, eine Lücke füllen und zurück, alle acht Inseln setzen und zurück, den fertigen Waldgarten laden, dazu ein gesetzter alter Apfel; danach die Seite neu, alles noch da.
- `node tools/pruef/wald.mjs` rechnet alle Gärten und Stile durch, eine Zeile je Garten; `node viz3/test/unit/fixtures/waldgarten_beispiel.mjs` rechnet das Beispiel der Einheitentests neu (nötig, wenn sich `waldgarten.json` ändert).
- Auf GitHub: `v27_waldgarten`, `v27_insel:garten`, `v27_insel:inseln`, `v25_haerte:nachbau=waldgarten+bestand`.

**V27b online seit 23.12.2026, 21:12** (e3a3175a4): Prüfpaket 51423871771, Prüfen 51423871608, Feature 51423874754 (dazu 51411710739, 51420481076).
