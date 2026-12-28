# Gäste und Gartenfest auf jedem Grundstück (`planer/gaeste`)

Falko, 28.12.2026, 18:30: „integriere auch gäste szenarien wie in der ratscher version“. Dazu gelten zwei Sätze von ihm vom selben Nachmittag: Es muss auf allen kleineren bis größeren Grundstücken gehen, auch am Hang, und auf „höchste qualität und sinnhaftigkeit auf allen ebenen“.

**Wo man klickt:** im 3D-Garten oben „Werkzeuge“, „Gäste“. Anlass und Zahl wählen, „Einladen“. „Gleich auswerten“ springt ans Ende und sagt, was dem Garten fehlt; wo ein Klick hilft, steht der Knopf daneben, und „Noch einmal“ holt dieselben Leute.

Was ein Fest ist (neun Anlässe, Essen, Programm, Stimmung, Befunde), steht in [natur-gaeste.md](../features/natur-gaeste.md) und gilt hier genauso: **Es gibt nur ein Fest, für beide Planer.** Hier steht, wie es sich auf einem fremden Grundstück zurechtfindet.

## Woher das Fest den Ort kennt

| Schritt | Wo | Was |
|---|---|---|
| 1 | `grund/welt/gaeste_rein.js` `gaesteOrt(p, S, o)` (node) | liest das Paket: Grenze, Tor, Straßen und Wege ringsum, Haustür und Terrassentür, Terrasse, Hof, Teich, Bäume, Häuser der Nachbarn, Land (Linksverkehr, Südhalbkugel, Westwind) |
| 2 | `grund/welt/gaeste.js` `SITE.gaeste()` | dasselbe auf der Seite: was der Entwurf an den Häusern geändert hat, geplante Tore, geformter Boden |
| 3 | `gbau/gb_gaeste_ort.js` `GBGAORT` (node, Basis) | rechnet daraus: welche Straße, welche Fahrtrichtung, wo Autos und Räder stehen, wo jemand zu Fuß herkommt (`ankunft`), und öffnet Teile des Gartens, in die kein Weg führt (`verbinde`) |
| 4 | `gg/gg_gaeste_welt.js` | setzt es mit dem Entwurf zusammen (`W`), ab da ist alles wie in Ratscher |

Ohne `SITE.gaeste` nimmt `gg_gaeste_welt.js` die Brücke und die Straße von Ratscher, genau wie bisher.

**Schalter am `W`, Vorgabe ist immer „wie Ratscher“:** `verbinde` (Teile öffnen), `nurDrin` (gefeiert wird innerhalb der Grenze), `stuehle` (so viele Stapelstühle hat das Haus), `strasse.naechste` (wer zuerst kommt, fährt ganz durch), `hoehe` (es gibt einen Hang, im Netz `N.hoch`), `westwind`, `sued`, `links`, `land`. Knöpfe, die den Boden formen, gibt es nur mit `window.FORMENPLAN`.

**Autos:** Der allgemeine Planer hat keinen Verkehr. `verkehr/vk_werk.js` ist das Werk der Fahrzeuge ohne die Seite (three.js wird übergeben), `grund/lazy/autos.js` holt es beim ersten Fest mit Autos, `grund/welt/autos.js` meldet die Programme der Grafik an, bevor das erste Auto um die Ecke kommt. Klappt das nicht, läuft das Fest ohne sichtbare Autos.

## Regeln

- **Parken:** Neben einem geparkten Auto bleiben 3,05 m frei ([ADAC](https://www.adac.de/verkehr/recht/verkehrsvorschriften-deutschland/parken/)), 5 m vor und hinter Kreuzungen und vor Einfahrten steht niemand, auf schmalen Straßen auch nicht gegenüber ([§ 12 StVO](https://www.gesetze-im-internet.de/stvo_2013/__12.html)). Hängt der Straßenrand zu schräg, parkt dort auch keiner. Der Befund sagt den Grund.
- **Linksverkehr** nach Land ([Liste](https://www.worldstandards.eu/cars/list-of-left-driving-countries/)): Autos kommen dann auf der anderen Seite, Kinder steigen immer zum Gehweg hin aus.
- **Lautstärke:** Richtwerte der [TA Lärm, 6.1](https://www.berlin.de/umwelt/themen/laerm/artikel.256029.php) nach Wohngebiet, Dorf oder Einzellage. Außerhalb Deutschlands steht dabei, dass der Wert in Deutschland gilt.
- **Hinein:** Führt kein Weg in einen Teil des Gartens, wird er dort geöffnet, wo es am wenigsten kostet: durch den Flur eines Reihenhauses, sonst durch Zaun, Hecke, Beet, Böschung. Die Auswertung sagt, was dort fehlt (Tor, Durchgang, Stufen, Steg).
- **Sitzen:** Zuerst zählt, was im Garten steht. Reicht es nicht, kommen bis zu sechs Stapelstühle aus dem Haus, und die Auswertung sagt, dass ein fester Platz fehlt.

## Am Hang

Wie weit der Boden unter etwas fallen darf (`EBEN` in `gb_gaeste_platz.js`, die erste Zahl heißt „eben genug“, die letzte „geht gerade noch“):

| Was | steht einfach da | mit Klötzen, Platten oder Erde darunter, der Befund sagt es | darüber |
|---|---|---|---|
| Tisch | bis 5 % | bis 30 % | bleibt weg, „Nirgends eben genug“ |
| Grill | bis 6 % | bis 30 % | ebenso |
| Kessel | bis 6 % | bis 18 % | ebenso |
| Feuer | bis 8 % | bis 30 % | ebenso |
| Stühle | bis 7 %, schief bis 13 % | | Decken im Gras nebeneinander, Blick ins Tal. Wer über 60 ist, setzt sich nicht darauf, und im Schnee liegen keine |

Für eine ebenere Stelle trägt man die Sachen höchstens 16 m weiter (`UMWEG` in `gb_gaeste_netz.js`), sonst zerfällt das Fest.

„Ebene Fläche anlegen“ legt eine Terrasse in den Hang (`boden-eben`, siehe [formen.md](formen.md)): 5 × 4 m bis vier Gäste, 7 × 4,6 m bis acht, 8,5 × 5 m darüber, längs zum Hang, auf freiem Boden, höchstens 26 m vom Festplatz. „Stufen anlegen“ legt Stufen in die Böschung, über die alle gelaufen sind.

## Sehr große Grundstücke

7.900 m² sind 200.000 Zellen im Wegenetz. Ein Weg quer hindurch fragte mehr als die Hälfte davon ab (35 ms), und wenn eine Gruppe gemeinsam aufbrach, stand das Bild bis zu 0,2 s. Ab 60.000 Zellen rechnet `GBGANETZ.marken` deshalb nach dem Aufbau aus, wie weit alles von den Orten entfernt ist, an die man geht. Die Suche geht dann fast nur noch dort entlang, wo der Weg liegt: längster Schritt 20 ms mit fünfzehn Wegen auf einmal, neun von zehn Wegen kosten höchstens 3 % mehr als der beste. Ohne `verbinde` (Falkos Garten) bleibt alles, wie es war.

## Der Blick aufs Fest

- **Von der freien Seite.** Beim Einladen fliegt die Kamera zum Tisch. Steht ein Haus, eine Garage oder eine Krone davor, nimmt sie eine andere Seite oder geht höher, unter einem Baum tiefer. Gezählt wird, was man sehen will: Tisch, Grill, Feuer und die Plätze ringsum (`blickFest` in `gg_gaeste.js`, `GGAR.freieSeite` mit `punkte`). Vier von fünf müssen frei sein, sonst wird gesucht.
- **Neben dem Fenster.** Liegt das Fenster über der Bildmitte, rückt der Ort in die Mitte des größten freien Teils (`GG.ansicht(v, { x, y, neben: fenster, frei })`, `daneben` in `gg_ansicht.js`). Auf dem Laptop bleibt alles, wie es war, auf dem Handy ist das Fest damit immer zu sehen.
- **Auf dem Handy** ist das Fenster ein Blatt am unteren Rand, solange gefeiert oder ein Befund gezeigt wird (`data-lage="blatt"`), und beim Dazugehen ein Streifen oben (`data-lage="fuss"`). Von Tasten ist dort nicht die Rede.

## Was sich auch in Falkos Garten geändert hat

Verglichen sind 45 Feste, alle Anlässe mit 2, 4, 8 und 12 Gästen: 44 laufen dort Schritt für Schritt wie vorher. Gewollte Änderungen:

- Das 45., das Sommerfest über Nacht mit zwölf Gästen: Wer um 23:15 gerade im Bad oder in der Küche war, blieb die ganze Nacht wach. Jetzt geht jeder schlafen, sobald er zurück ist.
- Texte für kleine Zahlen („Einer von vier Sitzplätzen“, „Beide holten sich“), beim Offenen Garten wird Kuchen nicht mehr wie ein Abendessen bewertet, im Winter fällt der Rat zum Sonnenschirm weg.
- Der Schnee eines Winterfests kommt und geht sofort, statt zwanzig Sekunden zu tauen.
- Der Blick aufs Fest und das Fenster auf dem Handy, wie oben beschrieben.

## Prüfen

- `node --no-warnings --test viz3/test/unit/planer_gaeste*.test.mjs`: Anreise, Wege hinein, Hang, Befunde, auf den Beispielen, den Mustern aus `entw_muster.js` und auf ausgewürfelten Grundstücken. `planer_gaeste_hilfe.mjs` baut die Welt aus dem Paket: `welt(name)`, `lade(W, fest, n)`, `schau(L)` geht das Fest durch und sagt, wenn jemand in einer Wand steht, stecken bleibt oder nicht heimkommt.
- `python3 viz3/test/run.py --serve planer_gaeste` (Teile `hang`, `stufen`, `reihe`, `englisch`, `handy`): mit den Klicks eines Besuchers bis zum Hilfe-Knopf und zum zweiten Fest. Jedes Einladen ist sonst ein anderer Nachmittag, die Prüfung setzt `GGGAESTE.S.immer`, dann ist es immer derselbe.
- `planer_gaeste_gross.test.mjs` zählt auf dem erfundenen 7.900-m²-Grundstück, wie viele Zellen eine Suche ansieht, und vergleicht ihre Wege mit den besten.
- `natur_gaeste.py` prüft Falkos Garten, `planer_tempo` die Grafikprogramme. `planer_programme` lädt auch Feste (Autos, Zelte, Feuer, Kino, Schnee), damit der Windows-Job ihre Programme übersetzt, bevor ein Stand live geht.

## Fallen

- **Eine Zufallsfolge für das ganze Fest.** Wer in `gbau/gb_gaeste_*.js` eine Zahl mehr zieht, ändert jedes Fest danach, auch in Ratscher. Neues zieht nur hinter einem Schalter.
- `W.zu` ist, was im Weg steht. `W.teuer` ist, was man ungern betritt (Fahrbahn, Wiese mit Blumen): Dort geht man außen herum, wenn es geht.
- Zeit im Fest: 0,75 Minuten je Sekunde (`TAKT`). Ein Weg von zehn Metern dauert so sechs Festminuten.
- Sätze mit Zahlen schreibt `gb_gaeste_regeln.js` für eins und zwei aus, sonst steht irgendwann „Ein von vier“ da. Nach jeder Änderung an Texten die englische Liste ergänzen ([englisch.md](englisch.md)).

## Noch offen

- **Feste in den Gartenvorlagen (28.12.2026, 24:00, noch nicht untersucht):** In sechs Vorlagen auf dem Beispiel „L-Form“ kommen alle acht Gäste an und wieder heim, niemand steckt fest. In fünf davon (Familien-, Abend-, Rosen-, Tafelgarten, Landhaus) meldet die Auswertung aber „Hier fehlt ein Durchgang“, weil eine Hecke zwischen Tor und Sitzplatz liegt, und in allen sechs „Weg zu schmal für zwei“. Zu klären: Legt die Vorlage die Hecke wirklich ohne Lücke, oder liest das Fest sie falsch (`hecke-frei`, `wildhecke` in `gg_gaeste_welt.js`)? Danach die übrigen neun Vorlagen und das Beispiel am Hang.
- Gäste parken nur an der Straße, nicht in der eigenen Einfahrt oder auf dem eigenen Hof.
- Im allgemeinen Planer kommen keine bestimmten Nachbarn dazu; in Falkos Garten sind es Hubert und Ronald.
- Zwölf Gäste sind die größte Runde. Für sehr große Gärten wäre eine Hochzeit oder ein Hoffest mit 30 bis 60 Leuten der nächste Schritt; dafür müssten ferne Gäste einfacher gezeichnet werden.
