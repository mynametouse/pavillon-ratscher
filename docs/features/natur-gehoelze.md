# Jeder geplante Baum und Strauch als er selbst (V55)

Falko, 28.12.2026, 9:18 Uhr: „… neue Baumsorten … vielleicht höherwertige Grafiken … neue ästhetische Verbesserungen und so weiter. Die sollen auch im Privatgartenprojekt zur Verfügung stehen. Letztendlich sollen beide auf die gleiche Basis zugreifen“.

Bis V54 standen sieben Formen für alle 106 Bäume, Sträucher und Kletterpflanzen der Bibliothek: Eine Johannisbeere sah aus wie eine Hasel, ein Flieder wie ein Holunder, und jeder Baum war aus jeder Entfernung gleich fein gerechnet. Die 46 Arten des Bestands (`gbau/gb_baumart.js`) sahen längst echter aus. Jetzt kommen beide aus derselben Quelle.

## Was man sieht

- **Jede Art hat ihre Gestalt**: Trichter der Zierkirsche, Kugel des Kugelahorns, Fächer des Fächerahorns, Ruten der Himbeere, überhängende Zweige von Weigelie und Schmetterlingsflieder, geschlossener Kirschlorbeer, Legföhre, Kletterrose flach an der Wand. Rinde und Blatt passen dazu.
- **Junge Bäume sind Ruten** aus der Baumschule: unter 2,35 m Höhe steht ein schlanker Stamm mit wenigen Zweigen. Mit den Jahren („Alter der Pflanzen“) wächst die Krone der Art.
- **Das Jahr**: Austrieb, Vollblüte (Apfel, Birne, Kirsche, Zwetsche als weiße Wolke), Herbstfarbe, im Winter ein Busch aus kahlen Zweigen mit Knospen statt nur dicker Äste. Immergrüne bleiben grün.
- **Blüten hängen, wo man sie sieht**: nur an freien Spitzen, keine am Boden, keine in der Luft. Die Rispen von Flieder, Blauregen, Rispenhortensie und Schmetterlingsflieder sind auch aus der Ferne länger als breit, wachsen aus der Krone heraus und haben innen einen Körper; aus der Nähe trägt er einzelne Blüten.
- **Obst**: hängt an den freien Spitzen und ein Stück vor dem Laub. Ein großer Baum trägt mehr als ein Strauch (ein sechs Meter breiter Apfelbaum bis zu 119 Äpfel, vorher 46). Was höher hängt als 2,60 m, ist einfacher gerechnet und hat jetzt die Farben seiner Schale, vorher die des Stiels.
- **Die Hand hält beim Setzen dieselbe Gestalt**, die danach dort steht. Bienen finden jetzt auch die Blüten geplanter Bäume.

## Wo es steht

| Datei | Aufgabe |
|---|---|
| `viz3/src/gplan/gp_gehoelz_rein.js` | Tabelle `WIE`: Art (oder erstes Wort ihres Namens) → Form, Blattbild, Rinde. Ohne Eintrag entscheidet der Wuchs aus der Datenbank; `gehoelz: '<Name>'` in den Daten einer Pflanze nennt eine Form von Hand. Ohne Browser prüfbar |
| `viz3/src/gbau/gb_baumart_rein.js` | die Formen (`BAU`), neu: jung, kugel, trichter, faecher, dicht, beere, stangen, polster, ballen, feige, latsche, gerte, schwung, kletter |
| `viz3/src/gbau/gb_baumform.js` | lässt eine Form einmal wachsen, für Bestand und Plan, und gibt ihr Kleid (Blattstoff, Rinde, Schatten) |
| `viz3/src/gplan/gp_gehoelz.js` | alle Pflanzen einer Gestalt in einem Satz Netze: nah, ab 30 m, ab 110 m; dazu die Bilder für kahl und Vollblüte. Neue Formen wachsen eine je Schritt, damit nichts stockt |
| `viz3/src/gplan/gplan_3d.js` | Größe, Farbe, Jahreszeit, wo Blüten und Obst sitzen (`spitzen`) |
| `viz3/src/gplan/gp_bluete_form.js`, `gp_bluete_nah.js` | Blütenstände fern und nah |
| `viz3/src/gplan/gp_ernte.js`, `gg/gg_ernte.js`, `gg/gg_ernte_bild.js` | Obst am Baum |
| `tools/garten/gehoelz_karten.py` | Bogen aller Gehölze zum Ansehen (`--monat 4,6,10,1`), mit `--karten` die 33 Karten der Ziergehölze |

**Neue Pflanze in der Bibliothek:** nichts zu tun, wenn sie eine Sorte ist (`apfel-…`) oder ihr Wuchs in der Datenbank steht. Soll sie eine eigene Gestalt haben: eine Zeile in `WIE`.

## Was es kostet

Sechzig verschiedene Gehölze, laut Bibliothek ausgewachsen, gegen V53 gemessen (Rechner ohne Grafikkarte, gezählt wird, was gezeichnet wird): von oben 22 statt 3 Zeichenaufrufe mehr als der leere Garten, dafür 252.000 statt 579.000 Dreiecke; zu Fuß 30 statt 12 Aufrufe und 740.000 statt 615.000 Dreiecke. Kein Schattenprogramm mehr. Einmal neu zeichnen dauert 5,5 statt 5,0 ms. Danach kam noch der Körper der Rispen dazu; die Obergrenze je blühendem Strauch bleibt bei 24.000 Dreiecken.

## Geprüft

`viz3/test/unit/natur_gehoelz.test.mjs` (jede Pflanze der Bibliothek hat eine Gestalt, jung und alt; Ruten; Unbekanntes nach Wuchs), `viz3/test/natur_v55.py` (Gestalt, Jahr, Setzen und Neuladen).

## Offen

- Die Rosen der Sträucher haben einfache Blüten; gefüllte Beetrosen sind Stauden und eine andere Baustelle.
- Spalierobst: Ein Apfel an der Wand wächst noch rund.
