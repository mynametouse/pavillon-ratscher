# Garten gestalten – Greifen, Schieben und Abstecken ohne Haken (`feat/garten-griff3`)

Hilfs-Agent `griff3` des Straßen-Chats, Nacht 15./16.12.2026 (Auftrag `docs/plans/auftraege/garten-griff3.md`, gemeinsamer Teil
`garten-nacht.md`). Falko, 15.12.: **„Greifen und Abstecken hakt“**, „super einfach und effizient zu steuern“. Niemand hatte gesagt,
*was* hakt – also zuerst mit der echten Maus nachgesehen, dann die Liste von oben abgearbeitet.

## Stand

Stand 16.12.2026, 01:40 – Schluss der Nacht (Budget). Läufe auf Actions: Probe 49664302090 (grün, Stand V21f); Lieferung 1
49668803926 (rot: nur die Erwartungen des eigenen Tests – fester Platz, Kamera nach Rückgängig; behoben); Lieferung 2 49672684013
(`garten_griff3` 55/56: die Prüfung „Rückgängig-Stapel + 1“ stieß an seine Grenze von 40 – behoben; `garten_anbau` 18/19: liest den
Berater 6 Spielschritte nach `GBAU.add` ohne die halbe Sekunde Wartezeit, `rat: []` – Zeitfrage des Läufers, in den Läufen davor grün;
alle anderen Nachbarn grün). Letzter Lauf: siehe Bericht an den Lead.

| Lieferung | Inhalt | Stand |
|---|---|---|
| 0 | Blick mit der echten Maus (Probe, `viz3/test/garten_griff3_probe.py`), Liste der Haken | fertig – Lauf 49664302090 |
| 1 | Abstecken: fangen, genau treffen, Rücktaste / Eingabe / Doppelklick / Esc, auch im Plan; eben Gesetztes ziehen; kleine Dinge treffen; Einrasten nach Bildmaßstab; Mauszeiger | fertig |
| 2 | Ein Tor reiht sich in die Zaunlinie ein (setzen, ziehen, im Zaun verschieben, herausziehen) – Vogelblick, zu Fuß, Plan | fertig, live mit V21h |
| Block 1 (16.12. früh) | Größe ändern im Vogelblick mit den Griffen; eine abgesteckte Linie als Ganzes verschieben und löschen | fertig – `f58137bee`, Lauf 49713358855 grün (`garten_griff3` 68/68 und alle Nachbarn) |

## Die Liste der Haken (mit der echten Maus gefunden, nach Häufigkeit × Ärger)

Gefunden mit `pg.mouse` / `pg.keyboard` auf Stufe „mittel“ in Plan, Vogelblick und zu Fuß – Lauf **49664302090** (Stand von V21f,
nichts geändert), Protokoll `out/run/garten_griff3_probe.log` (jede Zeile `PROBE …`), Bilder `out/garten_griff3_probe/*.jpg`.

| # | Haken | Beleg aus der Probe | Stand |
|---|---|---|---|
| 1 | **Im Plan gibt es kein Abstecken.** Zaun, Hecke, Rasen, Bachlauf: ein Klick setzt *ein* Stück üblicher Größe (6 m Zaun, 6 × 4 m Rasen); danach ziehen, drehen, Griffe. Im Vogelblick und zu Fuß wird abgesteckt – zwei Gewohnheiten für dasselbe. | `plan: the first click with the fence` → 1 Stück `w: 6`, nichts mehr armiert; `p03_zaun.jpg` | **behoben** |
| 2 | **Abgesteckte Stücke treffen sich nicht.** Zaun über drei Ecken: 3,7 cm und 6,3 cm zwischen Ende und nächstem Anfang; Bachlauf 5,5 / 4,6 / 1,3 cm (Knick). Grund: `GBAU.add` rundet auf 10 cm. | `luecken_cm: [3.7, 6.3]`, `[5.5, 4.6, 1.3]`; `v07_zaun.jpg`, `v10_bach.jpg` | **behoben** (< 0,1 mm) |
| 3 | **Abstecken sagt nicht, wie es endet und wie man eine Ecke korrigiert.** Rücktaste: nichts. Eingabe: nichts. Doppelklick: setzt ein weiteres Stück und macht weiter (oder einen Stummel der Mindestlänge). Hinweis: nur „Q fertig“. | `Rücktaste while staking` n 3 → 3; `Enter` 3 → 3; `a double click` 3 → 4, Linie läuft weiter | **behoben** |
| 4 | **Das eben Gesetzte lässt sich nicht anfassen.** Vogelblick: das Teil bleibt armiert; am eben gesetzten Teil ziehen dreht die Kamera, ein Klick darauf setzt ein zweites hinein; die Vorschau des nächsten steht rot im eben gesetzten („überschneidet sich“). | `still armed, dragging the bench just set`: Bank bleibt, `kamera_gedreht: true` | **behoben** |
| 5 | **Einrasten gewinnt gegen die Hand.** Aus der Nähe (Kamera 14 m): das Teil steht bis **26 Pixel** neben dem Zeiger – die Reichweite war 30 cm, gleich wie nah die Kamera steht (zwei Führungen zusammen 66 cm). | `vogel nah (r 14 m)`: `max_px: 26`; `v05_rasten.jpg` | **behoben** (8 px; gemessen höchstens 11) |
| 6 | **Gerade, rechtwinklig, geschlossen ist beim Abstecken Glückssache.** Nichts fängt: Richtungen in ganzen Grad nach der Hand (92°, 2°, 274° statt 90°, 0°, 270°), eine Form schließt nicht an ihrem Anfang, ein neuer Zaun beginnt nicht am Ende des alten. | `a fence over three corners`: `az: 92, 2, 274` | **behoben** |
| 7 | **Der Mauszeiger sagt nicht, was passiert.** Armiert im Vogelblick: Pfeil statt Fadenkreuz; beim Ziehen bleibt die offene Hand; am Drehknopf nichts; im Plan über einem Teil nichts. | `cursor: ["", "auto"]` (armiert), `cursor_beim_ziehen: grab`, `cursor_am_knopf: ""`, Plan `default` | **behoben** |
| 8 | **Ein Tor auf dem Zaun steht quer** (Richtung 270° auf einem Zaun, der nach 92° läuft), rastet auf „4,0 m zur Garage“ statt auf den Zaun, und der Zaun läuft durch das Tor. | `a gate over a fence piece`; `v08_tor_vorschau.jpg`, `v09_tor.jpg` | **behoben** |
| 9 | **Kleine Dinge sind von oben schwer zu treffen.** Ein Klick 4, 8 oder 14 Pixel neben der Bank nimmt, was dahinter steht (in der Probe die Garage). | `a click 4 px beside the bench` → `bestand: garage` | **behoben** (bis 12 px, auf einer Fläche 6 px) |
| 10 | **Der Hinweis stimmt nicht**: Fläche im Vogelblick „Mausrad dreht sie“ – das Rad zoomt dort (R dreht). | `the lawn's first corner set` | **behoben** |
| 11 | **Lange Linien enden nicht am Zeiger**: gleich lange Stücke, jedes für sich auf 10 cm gerundet (9,5 m Bach → 3 × 3,2 m = 9,6 m). | aus dem Code (`RN.linie`) | **behoben** |
| 12 | **Alt lässt nur beim Ziehen frei**, nicht die Vorschau des Armierten (im Vogelblick). | aus dem Code (`zeige` → `ort` ohne `frei`) | **behoben** |
| 13 | Plan und Vogelblick halten es verschieden: im Plan ist nach dem Setzen nichts mehr armiert (das Teil ist gewählt), im Vogelblick und zu Fuß bleibt es armiert (nichts gewählt). | `plan: a second click beside it` → nichts gesetzt | **offen** – siehe „Entscheidungen“ |
| 14 | Größe ändern (Griffe) gibt es nur im Plan; im Vogelblick nur den Drehring. | – | **behoben** (Block 1) |
| 15 | Eine abgesteckte Linie ist danach lauter einzelne Stücke: verschieben, löschen, Farbe – Stück für Stück. | – | **behoben** für Verschieben und Löschen (Block 1); Farbe offen |
| 16 | Dinge von heute lassen sich erst ziehen, wenn „Verschieben“ für sie an ist. | – | bei `bestand2` |

## Was neu ist

**Abstecken** (Hecken, Zäune, Sichtschutz, Rindenmulchweg, Teich in freier Form, Bachlauf; Flächen und Beete) – in allen drei Ansichten gleich:

- **Der erste Klick setzt den Anfang, jeder weitere eine Ecke.** Am Anfang und an jeder gesetzten Ecke sitzt eine gelbe Marke.
- **Das Band** spannt von der letzten Ecke zum Zeiger; das Schild nennt **Länge, Stückzahl und Winkel**: beim ersten Stück die
  Himmelsrichtung („6,3 m lang · nach Osten“, frei: „· nach Osten, 78°“), danach den Winkel an der Ecke („rechter Winkel“,
  „geradeaus“, „Ecke 96°“ – der Winkel, den man zwischen den beiden Stücken messen würde).
- **Richtungen fangen** (innerhalb von 4°): geradeaus und rechtwinklig zum Stück davor, die vier Himmelsrichtungen, nahe der Grenze
  (bis 3 m) deren Richtung. Eine dünne hellblaue Linie zeigt, dass es gefangen ist. Die gefangene Richtung gilt genau (auf ein
  hundertstel Grad), ohne Fang bleibt es bei ganzen Grad.
- **Punkte fangen** (innerhalb von 10 Pixeln, höchstens 60 cm): die Enden stehender Linien (ein Zaun geht genau dort weiter, wo
  der andere endet), die Ecken der Grenze und der Gebäude von heute – und der **eigene Anfang**, sobald zwei Stücke stehen: ein Klick dort **schließt die Form**
  und beendet die Linie. Ein hellblauer Ring zeigt den gefangenen Punkt.
- **Alt gehalten: frei** – nichts fängt (Plan und Vogelblick; zu Fuß gibt Alt die Maus frei).
- **Rücktaste nimmt die letzte Ecke zurück** – Ecke um Ecke bis zum Anfang, dann den Anfang. Strg+Z beim Abstecken ebenso (die
  Linie geht von der Ecke davor weiter). **Eingabe oder Doppelklick beendet**
  die Linie (das Teil bleibt gewählt für die nächste). **Esc bricht ab**: das Stück in der Hand fällt weg, was gesetzt ist, bleibt;
  ein zweites Esc legt das Teil weg (zu Fuß: Q). Die Hinweiszeile sagt genau das.
- **Die Stücke treffen sich genau**: jedes beginnt, wo das davor endet, auf ein Zehntel Millimeter (vorher bis 14 cm Lücke oder
  Überlappung). Lange Spannen werden in Stücke geteilt, deren Längen zusammen die Spanne ergeben (auf 10 cm) – die Linie endet am Zeiger.
- **Im Plan wird jetzt abgesteckt** wie im Vogelblick und zu Fuß (vorher: ein Stück üblicher Länge je Klick). Einzelne Dinge setzt
  der Plan wie bisher.
- Flächen: der Hinweis nennt die Taste, die hier dreht (Vogelblick und Plan: R; zu Fuß: Mausrad); Rücktaste oder Esc nimmt die
  erste Ecke zurück.

**Greifen und Schieben im Vogelblick:**

- **Das eben Gesetzte lässt sich sofort ziehen**, auch wenn sein Teil noch gewählt ist: liegt der Zeiger darauf, zeigt es seinen
  gelben Umriss, der Zeiger wird zur Hand, die Vorschau des nächsten wartet (sie stand vorher rot im eben Gesetzten). Drücken und
  ziehen verschiebt es (die Kamera dreht nicht); **ein Klick darauf wählt es** und legt das Teil weg – es wird nichts hineingesetzt.
- **Kleine Dinge werden auch knapp daneben getroffen**: was steht und bis 12 Pixel neben dem Zeiger liegt (über einer Fläche 6),
  wird genommen, wenn der Zeiger sonst nichts Stehendes trifft.
- **Einrasten nach dem Bildmaßstab**: 8 Pixel (höchstens 30 cm, mindestens 10 cm) statt immer 30 cm – aus der Nähe klebt ein Teil
  nicht mehr an einer Führungslinie, die die Hand längst verlassen hat. **Alt** lässt jetzt auch die Vorschau frei.
- **Der Mauszeiger sagt, was ein Druck tut**: Fadenkreuz (ein Klick setzt), offene Hand (nimmt das Teil; auch am Drehknopf),
  geschlossene Hand (wird gezogen oder gedreht), Zeigefinger (wird nur gewählt: was heute steht ohne „Verschieben“, eine
  eingepflanzte Pflanze), Verbotsschild (es lässt sich hier nicht ziehen). Im Plan: Hand über einem geplanten Teil und über dem
  runden Drehgriff, geschlossene Hand beim Ziehen.

**Ein Tor reiht sich in die Zaunlinie ein** (Gartentor, Einfahrtstor; Zäune, keine Hecken):

- Hält man das Tor über ein Zaunstück (bis etwa 14 Pixel neben der Linie, 0,5–1 m), steht seine Vorschau **in der Linie**, längs
  gedreht; das Schild sagt „1,2 m · reiht sich ein: Staketenzaun“.
- Ein Klick (oder Loslassen beim Ziehen, Absetzen zu Fuß) setzt es hinein: **das Zaunstück wird gekürzt oder geteilt** – Zaun, Tor,
  Zaun laufen ohne Lücke vom alten Anfang zum alten Ende. Kein Rest wird kürzer, als ein Zaun sein darf: nahe am Ende rückt das
  Tor ans Ende (dort kein Rest) oder bleibt die Mindestlänge davon weg. Ein Stück, das kaum länger ist als das Tor, weicht dem Tor.
- **Ein Schritt „Rückgängig“** nimmt das Tor heraus und macht den Zaun wieder ganz.
- **Ein Tor im Zaun verschieben**: der Zaun schließt sich, wo es stand, und öffnet sich, wo es jetzt steht. **Herausziehen**: der
  Zaun ist wieder ein Stück.
- **Alt: frei** (das Tor steht, wo die Hand ist).
- Gilt im Vogelblick, zu Fuß und im Plan (dort: Karte + Klick auf den Zaun; Ziehen auf den Zaun; der Umriss unter dem Zeiger zeigt
  den Platz in der Linie).

## Block 1 (16.12.2026, ab 04:45)

- **Größe ändern im Vogelblick:** das Gewählte hat seine acht Griffe wie im Plan (weiße Quadrate auf dem Umriss; über einem leuchtet
  es auf, der Zeiger zeigt die Richtung). Ziehen ändert Breite bzw. Tiefe in 10-cm-Schritten nach dem Punkt am Boden unter dem
  Zeiger, die Gegenseite bleibt; der neue Umriss steht sofort da, das Ding folgt; ein Schritt „Rückgängig“. Ein Druck ins Ding
  abseits der Griffe verschiebt es wie bisher. Beim Ziehen eines Dings zeigen die Abstandsmaße jetzt, wo es gehalten wird (vorher
  den alten Platz).
- **Eine abgesteckte Linie als Ganzes:** ein Stück wählen, in den Eigenschaften **„Ganze Linie“** (mit Stückzahl und Länge) – dann
  sind alle Stücke gelb umrandet, **Ziehen verschiebt alle** (Vogelblick und Plan, in 10-cm-Schritten, ein Schritt „Rückgängig“),
  **Entf löscht alle** (ein Schritt). Zur Linie gehört, was dieselbe Art hat und sich an den Enden trifft (auf 2 mm), in einem Zaun
  auch die Tore darin. Ein anderes Ding wählen beendet es. Gedreht wird eine ganze Linie nicht (kein Ring).
- **Nicht gemacht: im Plan nach dem Setzen gewählt bleiben** (Punkt 4 des Leads): `garten_rahmen` („a click in the plan sets it,
  it is chosen, nothing armed“) und `gartenbau` prüfen das heutige Verhalten – das zu ändern hieße, deren Erwartung umzuschreiben;
  in der Zeit bis 06:30 nicht sauber. Vorschlag wie in „Noch offen“.

## Entscheidungen (ohne Rückfrage)

- **Esc bricht das Stück in der Hand ab, nicht die ganze Linie.** Was gesetzt ist, bleibt (jede Ecke war ein Klick); zum Zurücknehmen
  ist die Rücktaste da. Esc ist die Taste, die man zum „Rauskommen“ drückt – sie darf keinen Zaun löschen.
- **Rücktaste über „Rückgängig“**, solange die Ecke noch die letzte Änderung ist (der Verlauf bleibt sauber: kein „gesetzt, dann
  gelöscht“); sonst werden die Stücke in einem Schritt entfernt. Wurde dabei doch ein fremder Schritt erwischt, kommt er sofort zurück.
- **Nach Eingabe / Doppelklick bleibt das Teil gewählt** – die nächste Linie kann beginnen; Esc legt es weg.
- **Ganze Grad ohne Fang, hundertstel Grad mit Fang.** Frei abgesteckt bleibt eine Richtung „37°“ lesbar; gefangen (rechter Winkel,
  Ende eines Zauns, eigener Anfang) muss die Linie genau durch den Punkt.
- **Die Grenze fängt als Richtung nur nahe der Grenze (3 m).** Sie hat 48 kurze Seiten mit vielen Richtungen; mitten im Garten
  zöge sie nur an der Hand.
- **Plätze auf ein Zehntel Millimeter nur für Abgestecktes und für Tor und Zaunteile** (`GBAU.add(…, { genau: true })`, wie
  `GBAU.setze` es schon hält). Alles andere bleibt im 10-cm-Raster; gespeicherte Pläne ändern sich nicht. Die Pfeiltasten schieben
  weiter um 10 cm (sie runden wie bisher auf den Zentimeter).
- **Ein Klick auf das eben Gesetzte wählt es** (und legt das Teil weg) statt ein zweites hineinzusetzen – ein Duplikat genau im
  ersten wollte nie jemand. Daneben klicken setzt wie bisher das nächste.
- **Plan: einzelne Dinge bleiben, wie sie waren** (ein Klick setzt, das Teil ist gewählt, nichts mehr armiert). Vogelblick und zu
  Fuß bleiben beim „bleibt armiert“. Angleichen hieße, eine der beiden Gewohnheiten zu brechen – das soll Falko entscheiden
  (siehe „Noch offen“); mit dem Ziehen des eben Gesetzten ist der Unterschied im Vogelblick kleiner geworden.
- **Hecken werden für ein Tor nicht aufgeschnitten** (der Auftrag: „not a hedge“).
- **Ein Tor herauslöschen (Entf) lässt die Lücke offen** – ein offener Durchgang kann gewollt sein; Herausziehen schließt sie.
- **Kleine Dinge daneben treffen nur, wenn der Zeiger nichts Stehendes trifft** – wer auf die Wand der Laube klickt, meint die Laube.

## Technik

| Datei | Was |
|---|---|
| `viz3/src/gg/gg_griff_rein.js` (rein) | `linie` (Stücke summieren sich zur Spanne; `opt.az`), `pflockPunkt` (Punkte, dann Richtungen fangen), `richtung`, `dreh`, `enden`, `winkelText`, `torInZaun` (Platz des Tors, Teile davor und danach), `torLuecke` (der Zaun schließt sich) |
| `viz3/src/gg/gg_griff.js` | Abstecken mit Ecken (`S.pflock.teile`), `fange`, `eckeZurueck`, `pflockFertig`, Doppelklick; `planKlick` (der Plan reicht den Tipp weiter); das eben Gesetzte (`S.neu`, Ziehen aus dem armierten Zustand); `nahe` (Treffer neben dem Zeiger); Tor (`torOrt`, `zaunTeile`, `torSetze`, `torZiehe`); Eckmarken und Führung (`malePflock`); Mauszeiger (`zeigerArt`); Hinweise |
| `viz3/src/gg/gg_masse.js` | `reichweite()` im Vogelblick nach Bildmaßstab; Mauszeiger im Plan (Hand über Teil und Drehgriff, geschlossene Hand beim Ziehen) |
| `viz3/shell/css/gg_griff.css` | Eckmarken, Führungslinie, Fangring |
| `viz3/src/gbau/gb_modus.js` (geteilt, alle Stellen mit `garten-griff3` markiert) | `add`: `o.genau`; `HOOK.tap`: Abstecken und Tor an `GGGRIFF`; `HOOK.down/move/up`: Tor beim Ziehen im Plan; `draw`: kein eigener Umriss für Abzusteckendes, Tor-Umriss in der Linie |

- **Kein neues Shader-Programm** (Test: 191 → 191 über das ganze Abstecken). Marken, Führung und Ring sind SVG-Pfade in der Schicht
  `#gggriff`; nichts Neues in der Szene.
- **Je Bild beim Abstecken einer Linie:** die Fangpunkte (Enden aller Linienstücke + 48 Grenzecken) werden durchgegangen – ein
  paar Dutzend Abstände; die Grenze wird höchstens einmal je Sekunde vom Planer geholt.
- **Treffer neben dem Zeiger:** nur wenn der Strahl nichts Stehendes trifft – zwölf Kanten je stehendem Ding, höchstens alle 70 ms
  (Schweben) bzw. beim Druck.
- **Tor:** je Bild mit Tor in der Hand ein Durchgang über die Zaunstücke (reine Rechnung).
- Nichts läuft vor dem Modus; nach „Beenden“ ist alles weg (Test).

## Geänderte Tests

Keiner der vorhandenen Tests wurde geändert. `garten_griff`, `garten_griff_gg`, `garten_zaeune`, `garten_wasser`, `garten_masse`
(drei Teile), `garten_rahmen`, `garten_tempo`, `garten_anbau` laufen unverändert grün (siehe „Tests“).

## Noch offen

- **Plan gegen Vogelblick: „bleibt armiert“ oder nicht** (Haken 13). Vorschlag für Falko: überall gleich – nach dem Setzen bleibt
  das Teil gewählt *und* das eben Gesetzte ist anfassbar (wie jetzt im Vogelblick); im Plan wäre das eine Zeile in `HOOK.tap`
  (`arm(null)` weglassen) plus das Ziehen des eben Gesetzten dort. Nicht gemacht, weil es eine Gewohnheit bricht und mehrere Tests
  anderer Themen davon ausgehen.
- **Eine ganze Linie umfärben** oder drehen (Haken 15, Rest).
- **Tor herauslöschen** schließt den Zaun nicht (Absicht, siehe oben); „Zaun schließen“ als Knopf wäre denkbar.
- **Tor im Plan unter dem Zeiger**: der Umriss zeigt den Platz in der Linie, das Schild („reiht sich ein“) gibt es dort nicht
  (der Plan zeichnet seine Umrisse selbst, `gbau/gb_modus.js` `draw`); der Text steht jetzt in `GGGRIFF.schildTor`, der Plan
  müsste in `draw` danach `GGGEIST.zeige(…, { schild: true, mass: schildTor(…) })` rufen – außerhalb der erlaubten Dateien.
- **Zu Fuß mit gefangener Maus** ist der Doppelklick über Zeit und Blickrichtung erkannt – am echten Rechner nicht geprüft
  (die Tests laufen mit freier Maus).
- **Pflanzen**: nichts geändert (Greifen und Setzen wie bisher).
- Am echten Rechner (Dell Latitude 7290) hat das niemand in der Hand gehabt – die Maße (10 Pixel Fang, 8 Pixel Einrasten, 4°)
  sind nach dem Testbild 1280 × 760 gewählt.

## Tests

- `viz3/test/unit/garten_griff3.test.mjs` – 5 Tests der reinen Logik (Stücke, Fangen, Winkel in Worten, Tor im Zaun, Zaun schließt sich).
- `viz3/test/garten_griff3.py` – mit echter Maus und Tasten, Stufe „mittel“, mit dem Arbeitsplatz (`?gg`); Teile `zaun`, `neu`,
  `tor`, `plan`, `fuss`. Bilder `out/garten_griff3/*.jpg` (das Bild mit allem, was darüber gezeichnet ist).
- `viz3/test/garten_griff3_probe.py` – der Blick vom Anfang (nur Notizen, kein Urteil); nicht in `tests.txt`.
- `viz3/extra/garten-griff3/tests.txt`: `garten_griff3` und die Nachbarn `garten_griff`, `garten_griff_gg`, `garten_zaeune`,
  `garten_wasser`, `garten_masse` (drei Teile), `garten_rahmen`, `garten_tempo`, `garten_anbau`.

Läufe auf GitHub Actions: siehe „Stand der Läufe“ unten.

## Für den Lead

Alles, was dieser Zweig außerhalb seiner eigenen Dateien ändert, steht in `viz3/src/gbau/gb_modus.js` (geteilt laut Auftrag: der
Zeiger-Code des Plans), jede Stelle mit `garten-griff3` markiert, nur in `add`, `draw` (der Umriss unter dem Zeiger), `HOOK.down`,
`HOOK.move`, `HOOK.up`, `HOOK.tap`. Der vollständige Diff: `git diff origin/src...origin/feat/garten-griff3 -- viz3/src/gbau/gb_modus.js`.

- **Keine neue Zeile in `modules.txt` / `parts.txt`** (keine neuen Module, keine neue CSS-Datei).
- **Block 1 in `gb_modus.js`** (markiert `garten-griff3`): `draw` zeichnet die anderen Stücke einer ganzen Linie als gewählt;
  `HOOK.down` nimmt `U.drag.mit = GGGRIFF.linieMit(id)`; `HOOK.move` schiebt sie um denselben Weg mit (ohne Einrasten, kein Tor-Platz).
  Neu an `GGGRIFF`: `linieVon(id)`, `linie(id, an)`, `linieMit(id)`, `inLinie(id)`; an `GGMASSE`: `nimmt(e)`, `amGriff`.
- **Kein neuer Speicher-Schlüssel, kein neuer `window`-Name.** Neu an `GGGRIFF`: `planKlick(e)`, `steckbar(typ)`, `torOrt(it, x, y, von)`,
  `torSetzen(typ, x, y, frei)`, `eckeZurueck()`, `pflockFertig()`; an `GGGRIFFREIN`: `richtung`, `dreh`, `pflockPunkt`, `enden`,
  `winkelText`, `torInZaun`, `torLuecke`. `GBAU.add(typ, x, y, { az, o, genau })`: `genau: true` hält den Platz auf 0,1 mm.
- **Hilfe (`klar`):** zwei Zeilen über `GG.hilfe.zeile` (geschützt), mit den Ids des Rahmens: `abstecken` (Plan, Vogelblick; ersetzt
  die Zeile des Rahmens) und `abstecken-fuss` (Zu Fuß) – keine eigene Zeile für das Tor (höchstens elf Zeilen je Ansicht).
- **Tasten über `GG.taste`** (nur während abgesteckt wird, `S.pflock`): `backspace`, `enter` – sie kommen vor dem Löschen der
  Auswahl durch den Rahmen. `r` dreht jetzt auch im Plan, solange eine Fläche abgesteckt wird.
- **An `klar`** (Hinweiszeile des Rahmens): im Plan steht für Abzusteckendes jetzt die Zeile dieses Moduls („Klick setzt den Anfang,
  jeder weitere eine Ecke · Esc legt weg“) statt „in den Plan klicken setzt es“ – sie kommt über `GG.hinweis(text)`. Die längste
  Zeile hat 97 Zeichen („Staketenzaun · Klick: Ecke · Doppelklick oder Eingabe: fertig · Rücktaste: Ecke zurück · Alt frei“).
- **An `bestand2`**: der Mauszeiger über dem, was heute steht, ist ein Zeigefinger (`pointer`), solange `GGBEST.S.an` nicht dessen
  Schlüssel ist, sonst die Hand – gelesen wird nur `window.GGBEST.S.an`. Treffer „knapp daneben“ gelten nur für geplante Dinge;
  steht ein kleines geplantes Ding vor einem Gebäude von heute, gewinnt jetzt das kleine Ding (vorher das Gebäude).
- **An `wasser2` / `oeffnung`**: neue Linientypen (`T.pflock === 'linie'`) fangen und treffen sich von selbst; ein neues Tor braucht
  nur `tor: true` am Typ.
