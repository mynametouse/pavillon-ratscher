# Garten gestalten – Anbauten: Vordach und Veranda am Haus (V20x)

Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können, verschieben zu können und so weiter oder erweitern zu
können, denn das passiert ja auch im echten Leben, dass man Bestehendes verändert, vielleicht Anbauten macht. Anbauten finde ich sogar
wichtiger als verschieben, ehrlich gesagt.“ – angeklickt: **Raum anbauen; Vordach, Veranda, Terrasse; Umbauen**. Dies ist Schritt 3 der
Reihenfolge im Projektdokument `claude/pavillon-gartenplaner.md`, erster Teil: was sich an eine Wand lehnt.

## Was neu ist

- **Zwei Anbauten im Regal „Bauten“** (Gruppe „Anbauten“, gleich nach den Häusern): **Vordach am Haus** (Pultdach auf Pfosten) und
  **Veranda am Haus** (dasselbe mit Holzdeck und Geländer). Größe, Dachdeckung, Farbe, Neigung und Alter wie bei den anderen Bauten.
- **Sie lehnen sich an.** In Reichweite einer Hauswand abgesetzt oder hingezogen (bis 90 cm davor, oder quer über die Wand), nimmt der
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

Ein Anbau ist ein geplantes Ding wie jedes andere (Lage, Drehung, Optionen); an welcher Wand er lehnt, wird bei jeder Änderung neu
bestimmt. Rückt das Haus weg (ein geplantes Haus verschoben oder gelöscht, ein Gebäude von heute im Entwurf versetzt), bleibt der Anbau
stehen und steht dann frei – er wandert nicht mit.

## Tests

- `viz3/test/unit/garten_anbau.test.mjs` (8 Tests): Katalog und Optionen; an der Wand (Streichbalken, Sparren, nichts hinter der
  Wandlinie, Blech, Fakten); niedrige Traufe (erst flacher, dann tiefer, nie über der Grenze); frei stehend; Veranda (Deck, Geländer,
  Zugang); die Wandsuche (bündig, rechtwinklig, an der Ecke, breiter als die Wand, im Haus abgesetzt, gedrehtes Haus, kein Kriechen,
  L-Form); der Berater; auf dem Dach (Pfette, Halter, Durchgangshöhe).
- `viz3/test/garten_anbau.py` (13 Prüfungen, echte Maus): Regal und Bilder; im Plan am Atelier abgesetzt; Dach unter dem Dach des
  Hauses; ins Freie gezogen, zurück, Rückgängig, mit Alt; Veranda am Bungalow auf dem Dach; Eigenschaften und Geländer; Deck; im
  Vogelblick an der Wand entlang; an einem geplanten Haus; Haus gelöscht.
- Themenliste `viz3/extra/garten-anbau/tests.txt`.

## Offen

- **Raum anbauen** (geschlossener Anbau mit drei Wänden, Tür, Fenstern, Durchgang) und **Umbauen** (Fassade, Dach, Fenster und Türen
  eines Gebäudes von heute) – die nächsten Versionen.
- Eine **Terrasse am Haus**: Holzdeck und Plattenterrasse des Katalogs rasten noch nicht an die Wand.
- Der Anbau wandert nicht mit, wenn sein Haus verschoben wird.
- Am Pavillon und an Gebäuden, die in der gezeigten Bauphase nicht stehen, wird die Traufe nicht gemessen, sondern geschätzt.
- Dachsparrenhalter sitzen im Modell im festen Raster, nicht auf den Sparren des Hauses.
