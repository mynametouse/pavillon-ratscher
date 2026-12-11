# Garten gestalten – Zäune und Tore: sechs weitere Zäune, Gartentor, Einfahrtstor (V21e)

Falko, 10.12.2026: „Teiche und Gewässer anlegen …, verschiedene Zäune“. Dies ist Schritt 5 der Reihenfolge im Projektdokument
`claude/pavillon-gartenplaner.md`, erster Teil. Bisher gab es an Zäunen den Staketenzaun und die Sichtschutzwand.

## Was neu ist

Im Regal **„Hecken & Zäune“** stehen acht weitere Karten, jede mit Bild aus dem Modell:

| Zaun | gebaut als | Größen |
|---|---|---|
| **Maschendrahtzaun** | Stahlrohrpfosten alle 2,50 m, an den Enden eine Strebe, drei Spanndrähte, grünes Geflecht | 2–40 m lang, 0,8–2 m hoch |
| **Stabmattenzaun** | Doppelstabmatten in Feldern von 2,50 m zwischen Kastenpfosten, anthrazit | 2,5–40 m, 0,8–2 m |
| **Jägerzaun** | Scherengitter aus gekreuzten Latten an zwei Riegeln, Holzpfosten alle 2 m | 1,5–24 m, 0,6–1,2 m |
| **Lattenzaun** | senkrechte Bretter mit schmaler Fuge an zwei Riegeln, oben schräg geschnitten (Farbe wie die Fassaden) | 1,5–24 m, 0,8–1,8 m |
| **Koppelzaun** | runde Pfosten alle 2,50 m, drei Riegel aus Rundholz | 2,5–40 m, 0,9–1,4 m |
| **Flechtzaun aus Weide** | Weidenruten um Haselpfähle (alle 40 cm) geflochten – vor dem einen, hinter dem nächsten | 1–16 m, 0,3–1,8 m (Beetkante bis Sichtschutz) |
| **Gartentor** | ein Flügel aus Latten zwischen zwei Pfosten, lichte Weite 0,9 / 1,0 / 1,2 m | 1,0–1,6 m breit |
| **Einfahrtstor** | zwei Flügel an starken Pfosten, lichte Weite 3,0 / 3,5 / 4,0 m | 2,8–4,8 m breit |

- **Wie die anderen Zäune:** sie liegen Stück für Stück auf dem Gelände, halten die Figur auf, lassen den Rasen darunter stehen, werden
  wie Hecken **abgesteckt** (Punkt für Punkt, an jedem Klick eine Ecke) und stehen mit Stückliste und Preis im Plan; der Berater
  gibt zu jedem einen Tipp (Pfostenabstand, Fundament, was der Zaun hält und was nicht).
- **Tore gehen auf.** Die Flügel sind Türen wie die der geplanten Häuser: hingehen, „Tor öffnen“. Latten auf der Schauseite beider
  Flügel, Riegel, Strebe (vom unteren Band hinauf zur Riegelseite) und Ladenbänder dahinter. Ein Tor wird nicht abgesteckt, sondern
  mit einem Klick gesetzt; im Durchgang steht nichts im Weg außer den beiden Pfosten. Der Berater nennt die lichte Weite und was
  hindurch muss (Schubkarre 0,80 m, Aufsitzmäher 1,10 m, Auto 2,50 m, Traktor mit Anhänger 3,50 m).

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_katalog.js` | acht Typen in der Gruppe „Hecken und Zäune“; `tor: true` für die beiden Tore |
| `gbau/gb_bau.js` | `zaunNeu(K, id, o, B)`: Aufbau je Zaun aus Kästen, Rohren und Prismen (`clipX` schneidet die Latten des Jägerzauns an den Enden); Tore: Pfosten, Anschlag, `B.doors` mit `tor: true` |
| `gbau/gb_3d.js` | `maschen`, `stabmatte` (`draht()`): dünne Tafel mit dem Bild der Drähte als Alpha – Einstellungen wie der Maschendrahtzaun von heute (`garden/fences.js`), also **dessen Shader-Programm**; kein Schatten, Zeichenfolge 1. `torLeaf(w, h, o, dir)`: Torflügel für `hingeDoor` (zwei Netze: Holz, Eisen). `zaunpf`, `anthrazit`, `weide1`, `weide2` |
| `gbau/gb_regeln.js` | `ZAUN_TIPP`: ein Tipp je Typ, bei den Toren mit der lichten Weite |
| `gbau/gb_liste.js` | Preise: Maschendrahtgeflecht, Stahlrohrpfosten, Streben, Spanndraht, Doppelstabmatten, Pfosten, Jägerzaun je Meter, Weidenruten je Bund, Haselpfähle, Torbeschlag |
| `gbau/gb_modus.js`, `gb_projekte.js`, `gb_masse.js` | Farbe im Plan, Arbeitsstunden je Meter, Geschlecht für „zum Tor“, „zur Stabmatte“ |
| `gg/gg_griff.js` | `pflockArt`: ein Tor wird sofort gesetzt |
| `extra/garten-bilder` | acht Bilder `bau-…jpg` |

**Kein neues Shader-Programm:** im Browser-Test gezählt (Programme vor und nach dem Setzen aller acht).

## Geänderte Tests (bestehende)

`viz3/test/unit/gbau.test.mjs` nannte die Zäune beim Namen (`zaun`, `sichtschutz`) und verlangte, dass kleine Dinge keine Türen
haben. Jetzt: die Zäune sind die Typen der Gruppe „Hecken und Zäune“, die keine Hecke sind; ein Tor darf Türen haben und hat zwei
Kollisionskörper (die Pfosten).

## Noch offen

- Ein Tor rastet nicht in eine Zaunlinie ein und unterbricht sie nicht – man setzt Zaun, Tor, Zaun.
- Maschendraht und Stabmatte folgen dem Gelände stufenlos (echte Stabmatten werden abgetreppt).
- Zäune von heute (`garden/fences.js`, in der alten Draufsicht gezogen) und die geplanten sind zwei Arten von Dingen.
- Schritt 5 weiter: Teiche in freier Form, Bachlauf – V21f, `garten-wasser.md`.

## Tests

- `viz3/test/unit/garten_zaeune.test.mjs` (5): Katalog, Aufbau und Liste je Zaun, Längen und Höhen, Gitter und Geflecht, Tore.
- `viz3/test/garten_zaeune.py` (12, im Browser): Regal mit zwölf Karten und Bildern, alle acht im Garten, Drahttafeln ohne neues
  Programm, Aufbau, Tipp und Preis, Tore öffnen und schließen, Latten auf einer Seite, mit dem Tor entfernt, Abstecken.
- Themenliste `viz3/extra/garten-zaeune/tests.txt` (22 Tests).
