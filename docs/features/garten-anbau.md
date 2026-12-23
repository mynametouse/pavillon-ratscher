# Garten gestalten – Anbauten: Vordach, Veranda, Terrasse, Raum und Wintergarten am Haus (V20x, V20y)

Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können, verschieben zu können und so weiter oder erweitern zu
können, denn das passiert ja auch im echten Leben, dass man Bestehendes verändert, vielleicht Anbauten macht. Anbauten finde ich sogar
wichtiger als verschieben, ehrlich gesagt.“ – angeklickt: **Raum anbauen; Vordach, Veranda, Terrasse; Umbauen**. Dies ist Schritt 3 der
Reihenfolge im Projektdokument `claude/pavillon-gartenplaner.md`: V20x – was sich an eine Wand lehnt; V20y – die Terrasse am Haus
und geschlossene Räume am Haus.

## Passung: jeder Anbau passt ans echte Haus (echt-bauen, 22.12.2026)

Falko, 22.12.2026: „… erkennt, wie Objekte realistisch passen, und sie ggf. anpasst … ein Wintergarten darf nicht durchs Dach ragen,
sondern muss so angebaut werden, dass er auch real gebaut werden könnte.“ Seitdem reicht nie mehr ein Anbau in ein Haus. Der Abschnitt gilt
vor allem Älteren weiter unten (dort stand: „höher als die Traufe, Kehlrinne, Dachüberstand zurückgeschnitten“ – das gibt es nicht mehr).

- **Gemessen wird am Modell.** Die Wände sind die echten Wände der Gebäude (die Garten-Module geben sie mit ihren Fenstern und Türen heraus:
  `hauswaende()` in `garden/site_base.js`, auch als `BUILD[key].oeff`); der Umriss im Plan ist bis zu 30 cm größer. Vor jeder Wand liegt ein
  Raster von 5 cm: überall die tiefste Unterkante und die höchste Oberkante von allem, was höher als 1,5 m ist (Dachüberstand, Traufbrett,
  Rinne, Vordach, Schuppendach, Ofenrohr). Gemessen wird einmal je Wand, wenn zum ersten Mal etwas in ihre Nähe kommt (10 bis 30 ms).
- **Vier Bauweisen** (`o.form`), die beste, die geht, nimmt das Programm von selbst:
  - `giebel` „Unter dem First“: Satteldach in der Neigung des Hausdachs, First unter First, 8 cm unter dem Dachüberstand (`gbau/gb_wg.js`,
    alle vier Anbauten). Rastet auf den First, solange er höchstens 1,3 m daneben losgelassen wird.
  - `pult` „Unter der Traufe / dem Dachrand“: Pultdach an der Wand, unter allem, was auskragt; erst flacher (bis 5°), dann niedriger (Stehhöhe
    1,95 m bleibt), dann schmaler (bis zwei Drittel).
  - `auf` „Auf dem Dach“ (Vordach und Veranda an der Traufseite): Dachsparrenhalter über der Außenwand, die die Last trägt.
  - `frei` „Frei davor“: eigene Wände oder zweite Pfostenreihe vor dem Überstand; Abstand = Überstand + 10 cm + eigener Dachüberstand, vor einer
    Haustür mindestens 1 m, damit sie aufgeht. Nichts berührt das Haus.
- **Angepasst wird auch die Größe:** nie breiter als die Wand (Blockhaus: zwischen den Eckhölzern), nicht in den Nachbarn (heutige Gebäude, früher
  Geplantes), eine Seitenwand endet nicht vor einer Haustür. Der Wunsch bleibt gemerkt (`wn`, `dn`) und gilt wieder, wo er passt.
- **Der Wintergarten aus der Bibliothek** wählt am Giebel selbst: so breit wie Höhe und 1,2 m Weg zu den Nachbarn es zulassen, 3,1 m tief (drei
  Stegplatten). Am Südgiebel des Bungalows: 3,6 × 3,1 m (mit Treppenturm am Pavillon 2,6 m).
- **Umstellen:** In den Eigenschaften steht ein Satz, was angepasst wurde und warum; „Bauweise“ schaltet um, was nicht geht, ist grau mit Grund. Am
  Giebel hat der Wintergarten Dach, Wände, Brüstung und Boden zur Wahl (`GBKAT.WG`). Die Vorschau zeigt schon die passende Form und Größe.
- **Der Berater:** `anbau-giebel`, `anbau-passt`, `anbau-auf`, `anbau-davor` (mit dem Grund), `anbau-niedrig`, dazu `anbau-tuer` (Seite endet vor einer
  Tür), `anbau-durchgang` (die Haustür führt hinein), `anbau-fenster` (Fenster verdeckt). Ein Weg, der nur zur Hauswand führt, ist kein Hindernis.
- **Beweis:** `test/unit/garten_passung.test.mjs` setzt jede Art in mehreren Größen an jede Wand der sieben Gebäude von heute und an alle geplanten
  Haustypen und zählt, was sich durchdringt (trennende Achsen, 2 cm Toleranz): 0. `GB_VOLL=1` rechnet alle Kataloggrößen und mehr Stellen.
  Die Hüllen dafür (`test/unit/daten/haeuser_heute.json`, 24 KB) sind aus dem Modell gelesen; `test/garten_anbau.py` prüft, dass sie noch stimmen,
  und misst die Durchdringung am Modell selbst.

| Datei | Aufgabe |
|---|---|
| `gbau/gb_passung_rein.js` (GBPASSREIN, rein) | `raster`, `first`, `wirt`, `formen`, `ort`, `optionen`, `geplant` (Wände geplanter Häuser), `unterDach`, `aufDach` |
| `gbau/gb_passung.js` (GBPASSUNG) | liest Wände und Dreiecke der Gebäude von heute (fertiger Garten, einmal), Pavillon mit Auskragung; `haeuser`, `tabu` |
| `gbau/gb_anbau.js` | `ort`, `anlegen`, `formen` damit; Durchgang auch an Türen heutiger Häuser |
| `gbau/gb_katalog.js` | Optionen `form`, `formw` (von Hand gewählt), `fuge`, `warum`, `giebel`, `wirt`, `wn`/`wg`, `dn`/`dg`, `wa` |

Offen: Der Pavillon steht als feste Hülle aus Maßen in `gb_passung.js` (seine Teile liegen über die ganze Szene verschmolzen). Bewegliche Dinge (Bank, Tonne,
Blumenkästen) zählen nicht als Haus – dafür gibt es „Umräumen“. Ein Anbau wandert nicht mit, wenn sein Haus verschoben wird.

## Was neu ist (V20x)

- **Zwei Anbauten im Regal „Bauten“** (Gruppe „Anbauten“, gleich nach den Häusern): **Vordach am Haus** (Pultdach auf Pfosten) und
  **Veranda am Haus** (dasselbe mit Holzdeck und Geländer). Größe, Dachdeckung, Farbe, Neigung und Alter wie bei den anderen Bauten.
- **Sie lehnen sich an.** In Reichweite einer Hauswand abgesetzt oder hingezogen (bis 1,15 m davor, oder quer über die Wand), nimmt der
  Anbau die Wand: Rückseite bündig auf der Wandlinie, rechtwinklig dazu, entlang der Wand so geschoben, dass er innerhalb der Wand
  bleibt (breiter als die Wand: mittig). Das gilt im Plan (beim Setzen und beim Ziehen), im Vogelblick und zu Fuß (die Vorschau steht
  schon an der Wand). Wände sind die Gebäude von heute (Bungalow, Atelier, Waschhaus, Carport, Garage, Werkstatt, der Pavillon) und
  geplante geschlossene Häuser. **Alt** beim Ziehen lässt ihn frei stehen.
- **Gebaut wie vom Zimmermann.** An der Wand trägt ein **Streichbalken** (6 × 16 cm, mit Schwerlastankern alle 60 cm) die Sparrenköpfe,
  vorn eine Pfette auf Pfosten mit Kopfbändern; das Pultdach fällt von der Wand weg, ein **Wandanschlussblech** schließt die Fuge, die
  Rinne hängt vorn. Die Mitte der Front ist immer ein Feld, kein Pfosten. Frei stehend trägt eine zweite Pfostenreihe die hohe Seite.
- **Unter der Traufe.** Das Dach des Anbaus endet unter dem Dach des Hauses: gemessen wird am Modell (ein Strahl von oben knapp hinter
  der Wandlinie, an der tiefsten Stelle entlang der Breite des Anbaus); bei geplanten Häusern gilt die Oberkante der Wand. Reicht die
  Höhe nicht, wird das Dach flacher (mindestens 5°), dann die vordere Pfette tiefer.
- **Auf dem Dach, wo man sonst nicht stehen könnte.** Die Traufe des Bungalows liegt bei 2,1 m – darunter bliebe 1,5 m Durchgangshöhe.
  Steigt das Dach des Hauses hinter der Wand an (Traufseite), sitzt der Anbau deshalb **auf dem Dach**, wie Terrassendächer an Bungalows
  gebaut werden: verzinkte **Dachsparrenhalter** tragen eine Pfette bis 35 cm über der Dachhaut, 30 cm hinter der Wandlinie; das Dach
  des Anbaus beginnt dort, über der Traufe. An Giebelseiten (das Dach steigt nicht an) bleibt es beim Streichbalken.
- **Der Berater** nennt das Haus nicht mehr „zu nah“ und den Weg zur Tür nicht mehr „verstellt“; er sagt, wenn der Anbau frei steht
  (Tipp), wenn er an die Traufe angepasst wurde (Tipp), wenn er auf dem Dach sitzt (mit dem Hinweis auf Abdichtung und Statik) und wenn
  unter ihm weniger als 1,95 m bleiben (Warnung, mit dem Rat zur Giebelseite). Die Mindestneigung der Deckung wird an der gebauten
  Neigung geprüft.
- **Die Veranda** hat ein Deck (Lagerhölzer 6 × 12 auf Betonplatten, Lärchendielen 27 mm, begehbar 16 cm über dem Boden) und Geländer
  zwischen den Pfosten und an beiden Seiten bis zur Wand; der Zugang in der Mitte der Front bleibt offen. In den Eigenschaften steht,
  wo der Anbau lehnt, wie hoch das Dach an der Wand ist und wie viel Durchgangshöhe bleibt; „Geländer“ schaltet sie ab.
- Holzliste, Kosten, „Aufbau zeigen“, Stile und Alter kommen aus derselben Konstruktion wie bei allen Bauten.

## Was mit V20y dazukommt

- **Terrasse am Haus.** Die **Holzterrasse** (`holzdeck`) und die **Plattenterrasse** (`platten`) rasten wie die Anbauten an die
  nächste Hauswand: bündig, rechtwinklig, innerhalb der Wand; Alt lässt sie frei liegen. Das Haus gilt dann nicht als
  Überschneidung. Gebaut sind sie wie bisher. Eine schmale Plattenfläche (Tiefe unter 1,5 m) ist ein Weg und rastet nicht an;
  eine ältere Fläche, die frei neben einer Wand steht, springt beim Öffnen oder bei einer anderen Änderung nicht an die Wand an.
- **Raum am Haus** (Gruppe „Anbauten“): geschlossener Anbau im Holzrahmen – Abstellraum, Werkstatt, Gästezimmer – mit Pultdach, das
  **vom Haus weg fällt** (hoch an der Hauswand, die Tür in der niedrigen Vorderwand, Rinne und Regentonne vorn). Vier eigene Wände:
  die Rückwand steht an der Hauswand (liegend verschalt und aufgerichtet, mit Schwerlastankern befestigt, Fugendichtband und
  Deckleiste zur Hauswand); ohne Deckleisten und Eckbretter hinter der Wandlinie. Wand (Boden-Deckel, Stülp, Blockbohlen), Fenster,
  Tür, Deckung, Farbe, Fundament wie bei den Häusern; ein Fensterband sitzt in der Seitenwand statt in der Rückwand.
- **Wintergarten am Haus**: derselbe Anbau mit Glaswänden auf Brüstung und Glasdach (15°), Doppeltür mit Glas. An einer Hauswand
  bleibt die Rückwand ohne Scheiben – der Rahmen steht an der Wand, die Hauswand ist die Rückseite.
- **Unter der Traufe – oder höher als sie.** Passt der Raum unter die Traufe, endet sein Dach dort mit Wandanschlussblech; reicht die
  Höhe nicht, wird es flacher (mindestens 5°), dann der Raum niedriger – bis 1,95 m Wandhöhe vorn. Darunter (Bungalow: Traufe
  2,1 m) wird er **wie eingestellt und höher als die Traufe** gebaut: der Dachüberstand des Hauses wird dort zurückgeschnitten. An
  der Traufseite (das Dach steigt hinter der Wand an) liegt eine **Kehlrinne aus Zink** auf dem Dach des Hauses entlang der Rückwand
  und führt dessen Wasser zu beiden Seiten ab; am Giebel schließt das Anschlussblech des eigenen Dachs die Fuge.
- **Der Berater**: das Haus ist kein Nachbar; `anbau-ueber` erklärt das Zurückschneiden und die Kehlrinne (mit dem Rat zum Dachdecker),
  `anbau-passt` nennt Neigung und Wandhöhe vorn. Ein Raum darf – anders als Vordach und Veranda – nicht auf dem Weg stehen. Als
  geschlossenes Gebäude zählt er bei Grenzabstand und Baugenehmigung mit.
- Der Raum hat keinen Durchgang ins Haus: die Wand eines Gebäudes von heute lässt sich im Modell nicht öffnen. Er hat eine eigene Tür.

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_katalog.js` | Typen `anbau-vordach`, `anbau-veranda` (`kind: 'offen'`, `anbau`); Optionen `an` (Wand: Schlüssel des Gebäudes von heute oder `p:<id>`), `traufe`, `aufz`, `gelaender`, `frei` |
| `gbau/gb_bau.js` | `anbau(K, T0, o)`; `roof()`: ein Pultdach darf in die andere Richtung steigen (`dir: -1`) und an einer Wand enden (`wand`: Blech statt Traufbrett, Deckung endet auf der Wandlinie); `facts.anbau = { art, an, wand, licht, neig, auf, flacher, tiefer }` |
| `gbau/gb_anbau_rein.js` (neu, rein) | `GBANBAUREIN.wand(w, d, x, y, hosts, reich)` – die Wand, an die sich ein Anbau legt |
| `gbau/gb_anbau.js` (neu) | `GBANBAU.hosts`, `ort`, `anlegen`, `traufe` (Strahlen auf das Modell eines Gebäudes von heute; `aufz`: Dachhaut 36 cm hinter der Wandlinie, wenn das Dach dort ansteigt) |
| `gbau/gb_modus.js` | `changed()` legt jeden Anbau an (Lage, Drehung, `an`, `traufe`, `aufz`), beim Ziehen im Plan schon unterwegs; `GBAU.anbauOrt` |
| `gg/gg_griff.js` | `ort()` gibt für Anbauten auch die Drehung zurück (Vorschau zu Fuß, Ziehen im Vogelblick) |
| `gbau/gb_regeln.js` | das eigene Haus ist kein Nachbar; kein „steht auf dem Weg“; `anbau-frei`, `anbau-passt`, `anbau-auf`, `anbau-niedrig`; Neigung wie gebaut |
| `gg/gg_anbau.js` (neu) | Abschnitt „Anbau“ der Eigenschaften, Schalter „Geländer“ |
| `gg/gg_bibliothek.js` | Gruppe „Anbauten“ im Regal „Bauten“ |
| `extra/garten-bilder` | Bilder `bau-anbau-vordach.jpg`, `bau-anbau-veranda.jpg` (frei stehend gerechnet) |

V20y:

| Datei | Änderung |
|---|---|
| `gbau/gb_katalog.js` | `holzdeck` mit `anWand` (Optionen `an`, `frei`); Typen `anbau-raum`, `anbau-wintergarten` (`kind: 'haus'`, `anbau: 'raum'`) |
| `gbau/gb_bau.js` | `haus()`: `rueck` – Pultdach hoch an der Rückwand (Wandhöhen, Keile der Seitenwände, Eckbretter, Dach mit `dir: -1`); an einer Wand nichts hinter der Wandlinie, Anker und Fugenband in der Liste, Glas-Rückwand ohne Scheiben; Kehlrinne; `raumFit(o)` – Höhe und Neigung, die an der Wand passen, sonst `ueber`; `build()` baut mit den angepassten Maßen, gibt die gewünschten Optionen zurück; `facts.anbau` mit `ueber`, `kehle` |
| `gbau/gb_anbau.js` | `istAnbau` auch für `anWand`; für die Terrasse nur Lage und Drehung |
| `gbau/gb_modus.js`, `gg/gg_griff.js` | Anlegen und Ziehen auch für `anWand` |
| `gbau/gb_regeln.js` | `anbau-ueber`; Weg-Regel gilt für Räume; Texte für Räume |
| `gg/gg_anbau.js` | Abschnitt „Anbau“ für Räume |
| `gg/gg_dinge_daten.js` | Einrichtungsgruppen der beiden Räume |
| `extra/garten-bilder` | Bilder `bau-anbau-raum.jpg`, `bau-anbau-wintergarten.jpg` |
| `viz3/test/garten_rahmen.py` | zählt die Karten des Regals „Bauten“ am Katalog statt fest 13 (der Themenlauf von V20x fiel daran) |

Ein Anbau ist ein geplantes Ding wie jedes andere (Lage, Drehung, Optionen); an welcher Wand er lehnt, wird bei jeder Änderung neu
bestimmt. Rückt das Haus weg (ein geplantes Haus verschoben oder gelöscht, ein Gebäude von heute im Entwurf versetzt), bleibt der Anbau
stehen und steht dann frei – er wandert nicht mit.

## Tests

- `viz3/test/unit/garten_anbau.test.mjs` (15 Tests; die ersten 8 von V20x): Katalog und Optionen; an der Wand (Streichbalken, Sparren, nichts hinter der
  Wandlinie, Blech, Fakten); niedrige Traufe (erst flacher, dann tiefer, nie über der Grenze); frei stehend; Veranda (Deck, Geländer,
  Zugang); die Wandsuche (bündig, rechtwinklig, an der Ecke, breiter als die Wand, im Haus abgesetzt, gedrehtes Haus, kein Kriechen,
  L-Form); der Berater; auf dem Dach (Pfette, Halter, Durchgangshöhe). V20y: die Holz- und Plattenterrasse an der Wand; Katalog der Räume; frei
  stehend (vier Wände, hoch hinten, Tür vorn); an der Wand (nichts hinter der Wandlinie, Blech, Anker, keine Scheibe zur Hauswand);
  unter der Traufe oder höher (Kehlrinne nur an der Traufseite); der Berater.
- `viz3/test/garten_anbau.py` (23 Prüfungen, echte Maus; 13 von V20x): Regal und Bilder; im Plan am Atelier abgesetzt; Dach unter dem Dach des
  Hauses; ins Freie gezogen, zurück, Rückgängig, mit Alt; Veranda am Bungalow auf dem Dach; Eigenschaften und Geländer; Deck; im
  Vogelblick an der Wand entlang; an einem geplanten Haus; Haus gelöscht. V20y: Holzterrasse am Carport, Plattenterrasse am Bungalow; Raum an der Traufseite
  des Bungalows (höher als die Traufe, Kehlrinne, Tür vorn, Eigenschaften); schmaler Raum am Giebel (flacher, Blech); Wintergarten
  am Atelier.
- Themenliste `viz3/extra/garten-anbau/tests.txt`.

## Offen

- **Umbauen** (Fassade, Dach, Fenster und Türen eines Gebäudes von heute) – die nächste Version.
- Der Raum am Haus hat **keinen Durchgang** ins Haus, und der zurückgeschnittene Dachüberstand des Hauses bleibt im Modell sichtbar
  (er ragt in den Raum): Gebäude von heute lassen sich noch nicht öffnen oder beschneiden.
- Ein Giebelhaus **in seiner Form verlängern** (Satteldach weiterführen) gibt es noch nicht.
- Rasen, Kies, Beete und Teich rasten nicht an die Wand (nur die Holz- und Plattenterrasse).
- Der Anbau wandert nicht mit, wenn sein Haus verschoben wird.
- Am Pavillon und an Gebäuden, die in der gezeigten Bauphase nicht stehen, wird die Traufe nicht gemessen, sondern geschätzt.
- Dachsparrenhalter sitzen im Modell im festen Raster, nicht auf den Sparren des Hauses.
