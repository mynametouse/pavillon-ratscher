# Ideen und Stil-Gärten, die von selbst schwingen – und „Natürlicher machen“ (`feat/natur-ideen`)

Falko, 22.12.2026, 22:54: „… dass jetzt alles sehr … typisch planerisch aussieht. Kieswege zum Beispiel, aber auch sonstige Wege, Zäune, Häuser,
letztendlich alles ist sehr gerade, eckig, kantig, rechtwinklig. … oder sich eben so auch in den Vorschlägen ansonsten organisch vorbereitet sein. Das
ist eine wichtige Sache“. Auftrag: `docs/plans/auftraege/natur-gemeinsam.md`, Ablauf der Nacht vom 23.12.: V23a.

## Was neu ist

- **Alle acht Stil-Gärten sind in freien Formen angelegt** (vorher Quadratmeter-Raster). Ein Hauptweg schwingt vom Tor durch den ganzen Garten zur
  Werkstatt, am Hauptstück des Gartens vorbei und dort, wo Platz ist, einmal auf die andere Seite. Schmalere Wege zweigen wie Äste ab – zu jeder Tür von
  heute und zu jedem Platz –, an der Mündung wie ein Trichter geöffnet. In den Innenbögen liegen Beete (der Bogen hat so seinen Grund), Wiesen füllen die
  Räume zwischen den Wegen und lassen ringsum einen gemähten Streifen.
- Was die Stile trägt, in weichen Formen:

  | Stil | Hauptstück |
  |---|---|
  | Bauerngarten | rundes Rondell: Kräuterbeet in der Mitte, Ringweg, vier Beete, niedrige Hecke, zwei Ausgänge |
  | Naturgarten | Teich wie eine Niere, Bank in seiner Bucht, flacher Hügel aus dem Aushub (sobald es `huegel-frei` gibt), Rundweg durch die Wiese |
  | Englischer Landhausgarten | ein Rasen wie ein See, an beiden Ufern Staudenbeete bis zwei Meter tief, Rosenbögen über dem Weg |
  | Weich und modern (früher „Modern und klar“) | Rasen mit einer großen Bucht, ein Band aus Gräsern, dahinter eine Wolkenhecke, rundes Holzdeck |
  | Skandinavisch, Wald | Lichtung mit wandernder Kante, Bäume zu zweit und zu dritt, rundes Deck mit Bank |
  | Japanisch, Mediterran | Kiesflächen wie Nieren (je unter 20 m²), mit Steinen gefasst, Ufer bepflanzt; Trittsteine bzw. Splittwege |
  | Selbstversorger | Glashaus und Hochbeete wie bisher, Wege und Beete ringsum in Bögen |

- **„Natürlicher machen“** – im Regal „Ideen“ steht oben eine Zeile, solange der gezeigte Entwurf noch gerade Teile hat: ein Klick macht aus Wegstücken,
  Rechteckbeeten, Wiesen und Heckenzeilen sanfte Bögen am selben Platz, gleich groß, mit denselben Pflanzen. Regler „ruhig – verspielt“, danach
  verschiebbar; alles ist **ein** Schritt von „Rückgängig“. Dasselbe gibt es in den Eigenschaften eines einzelnen Wegs, Beets, einer Wiese oder Hecke.

## Technik

| Datei | Inhalt |
|---|---|
| `gbau/gb_natuerlich.js` (`GBNATUR`, rein) | Grund lesen (Raster 0,25 m), der Weg, den man gehen würde (Dijkstra über freien Grund, die Trampelpfade von heute billiger), Schwingen mit Abstand zu allem, Abzweige unter 30–50°, weiche Umrisse (weiche Minima von Abständen, Marching Squares), Nieren; der **Adapter** `ding(art, Punkte, Wahl)` → freie Form des Katalogs oder, solange es sie nicht gibt, die alte an ihrer Stelle; das Umwandeln eines Plans `entwurf()` |
| `gbau/gb_ideen_natur.js` (`GBIDNATUR`, rein) | Rezepte für Gärten mit `organ`: Hauptweg, Abzweige, Beete am Weg, Wiesen, Hecken an der Grenze, Teich, Sitzplatz mit Beet im Rücken, Rondell, Rosenbogen, Gehölzgruppen |
| `gbau/gb_ideen_natur2.js` (`GBIDNATUR2`, rein) | Hauptstücke der anderen sechs Stile (Rasen wie ein See, weich und modern, Lichtung, Kiesgarten) und `nachziehen()`: was ein Rezept noch gerade gelegt hat, bekommt zum Schluss seinen Umriss |
| `gg/gg_natuerlich.js` (`GGNATUR`) | Zeile im Regal, Abschnitt in den Eigenschaften, Regler |

- Ein Stil schwingt, wenn er in `gb_ideen_daten.js` ein Feld `organ` hat (Wegbelag und -breite, was in den Beeten wächst, wie weit ein Weg schwingt …).
  `erzeuge({ organ: false })` gibt weiter die alte gerade Fassung (für Tests von „Natürlicher machen“).
- Freie Formen werden beim Suchen nicht gebaut (tausende Steine und Halme), nur ihr Umriss, ihre Maße und ihre Kosten gerechnet (`bauFrei`, `probe`).
- **Fehlt eine freie Art im Katalog** (`rasen-frei`, `platz-frei`, `teich-frei`, `huegel-frei`, Hecke „wild“, Beet „schatten“ …), steht die nächste alte dafür da oder
  gar nichts (Rasen: der Grund des Gartens ist Rasen). Kommt die Art dazu, nehmen die Gärten sie ohne weitere Änderung.
- Der Berater prüft jeden Garten wie bisher; ein Baum, der seinen Befruchter verloren hat, geht mit ihm.
- Ausgesuchte Gärten je Stil: `beste` in `gb_ideen_daten.js`, als Pläne angesehen (23.12.).

## Kosten

- Rechnen: ein Garten 0,3–0,9 s Rechenzeit (node, Testrechner), im Browser in Scheiben; der Standort einmal rund 1 s.
- Kein neuer Shader, kein Licht, keine Textur: gezeichnet wird, was `gb_weg.js`, `gb_flaeche.js`, `gb_linie.js` für ihre Arten zeichnen.

## Tests

- `node --test viz3/test/unit/natur_ideen.test.mjs` – freie Formen auf dem Grundstück, nichts auf Haus, Stamm, Wasser oder aufeinander, ein Wegenetz vom Tor zur
  Werkstatt, keine Ecke im Weg, Berater zufrieden, derselbe Seed derselbe Garten; „Natürlicher machen“ an drei alten Entwürfen.
  (Der Rand des freigehaltenen Pavillon-Platzes ist für den Weg zur Garagentür keine Wand: die Garage steht heute darauf, ihre Tür 0,85 m innerhalb.)
- `garten_gestalt.test.mjs`, `garten_ideen.test.mjs`, `stil_umbau.test.mjs` – unverändert.
- Browser: `natur_ideen` (alle Stil-Gärten mit Bildern von oben und zu Fuß, der Knopf mit der Maus), dazu `garten_ideen_regal`, `garten_gestalt`, `stil_umbau`.

## Für den Lead

- `modules.txt`: `gbau/gb_ideen_natur2.js` vor `gbau/gb_ideen_natur.js` (steht drin, markiert `natur-ideen`).
- Der Stil „modern“ heißt jetzt „Weich und modern“ (gleiche `id`, gespeicherte Entwürfe bleiben gültig).
