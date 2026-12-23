# Fertigung: Stirnholzbretter so weit automatisch wie möglich (`natur-fertigung`, V25)

Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden. Dafür gibt es ja diese eine Fräse, die ich mal rausgesucht habe, die bei Einlegen
von einem Stirnholzrohling die Saftrille, die Schweizer Kante und auch das Planfräsen übernimmt … oder noch weiter automatisiert … Das natürlich trennen von der Gartenpflege.“

Eingang: „Garten planen“ → Werkzeuge → **Fertigung**. Zu Fuß: vor der Fräse „Der Fräse zusehen“, vor der offenen Seite der Werkstatt „Fertigung planen“.

## Was neu ist

- **Ein Blatt, eine Zahl:** Minuten Arbeit je Brett, dazu Bretter am Tag und Tage bis zum Paket. Darunter ein Satz, wo es klemmt, und eine Balkenreihe: wie viele Bretter jeder Teil der Kette am
  Tag durchlässt. Der senkrechte Strich ist, was hinten herauskommt. Vier Stufen mit einem Klick: Wie heute, Halb automatisch, Zelle, Linie (Zukunft).
- **Die ehrliche Antwort** (Beispielrechnung, 8 Stunden am Tag, alle Handzeiten angenommen): heute 154 Minuten je Brett und 2 Bretter am Tag, mit der Fräse 62 Minuten und 7, mit Magazin und Greifarm
  52 Minuten und 9. Nicht die Fräse bremst (sie könnte 15 bis 26 am Tag), sondern Hände, Plätze unter Druck und Tage beim Trocknen. Die Fräse ist nach rund 150 bis 250 Brettern bezahlt, der Greifarm
  erst nach mehreren Tausend.
- **Jeder Schritt aufklappbar:** 16 Schritte vom Zuschnitt bis zum Karton, je 3 bis 4 Wege (von Hand, mit Vorrichtung, Maschine, von selbst) mit Minuten, Wartezeit, Plätzen, Preis und dem, was schiefgeht.
  Eigene Zahlen lassen sich eintragen und bleiben im Browser. „Am meisten bringt jetzt …“ nennt den nächsten sinnvollen Schritt und sagt auch, wenn sich nichts mehr lohnt.
- **Die Fräse bei der Arbeit:** Rohling einlegen, Backen zu, Haube zu, planen, Saftrille, Umriss, Kante, wenden, planen, Schweizer Kante, herausnehmen: 27 Schritte in 33 Minuten, in echter Zeit, zehnfach oder
  sechzigfach. Das Brett ist ein Höhenfeld, in das jedes Werkzeug wirklich schneidet. Fünf Werkzeuge wechseln am Magazin, Späne fliegen, werden abgesaugt oder bleiben liegen, der Ton folgt dem Eingriff.
  Am Ende hängt genau dieses Brett im Licht: erst die Rille, dann die Schweizer Kante, mit den Minuten daneben und den Tagen, die Leim und Öl brauchen.
- **Mit Magazin und Greifarm** (Stufe Zelle oder Linie eingerichtet) legt niemand mehr ein: Der Arm hebt den obersten Rohling vom Stapel, schwenkt, legt ein, wendet und stellt das fertige Brett ab.
- **Das Brett entwerfen:** Größe, Holz, Muster, Saftrille (Radius, Abstand), Kanten, Schweizer Kante (Winkel, Höhe), Ecken. Das Brett hängt dabei im Bild und dreht sich zu dem, was man gerade ändert.
  Was hier steht, fräst die Fräse. **Rüstblatt** zum Drucken: Rohling, Maßbild, Werkzeugplätze, Ablauf mit Zeiten, Punkte vor dem Start.
- **Einrichten:** stellt eine Stufe in einem Schritt in den Garten: eine Halle, die Schnee und Sturm am Ort trägt, die Maschinen in der Reihenfolge des Holzes, Pfeile am Boden für seinen Weg. Das Dach ist offen,
  solange das Blatt offen ist, und der Blick kommt von dort, wo keine Baumkrone davorsteht. Eine andere Stufe ersetzt die vorige, „Rückgängig“ nimmt alles zurück.
- **Dem Holz folgen:** Steht eine Stufe, geht man mit einem Klick auf Augenhöhe durch die Halle, von der Säge bis zum Packtisch. An jeder Maschine steht, was dort geschieht, wie viele Minuten Arbeit, wie viele die Maschine
  allein, wie lange das Brett wartet und worauf es ankommt; ein kleines Bild zeigt, wie das Stück jetzt aussieht (Leisten, verleimt, gefräst, geölt, mit Zeichen, im Karton). Kappsäge und
  Trockenkammer laufen, solange man davorsteht, an der Fräse geht es mit einem Klick zum Zusehen und danach hier weiter. Ziehen schaut sich um. Am Ende steht die Zahl des Blatts.
- **Acht neue Typen** in „Technik“ → Werkstatt: Tisch-CNC mit Werkzeugwechsler, Magazin, Greifarm auf Säule, Tauchbad, Trockenwagen, Laser (ein Brett oder vier), Leimstation (Zukunft), Prüfplatz mit
  Kamera (Zukunft). Jeder mit Kartenbild, Preis, Strom, freier Fläche und Aufbau in Schritten.

## Technik

| Datei | Was |
|---|---|
| `fert/fert_netz.js` (FNETZ) | Formen für Maschinen: Quader mit gebrochenen Kanten, Drehteile, Schläuche, Platten |
| `fert/fert_mod_fraese.js` (FFRAESE), `fert_mod_zelle.js` (FZELLE) | die Modelle; der Arm mit seiner Rechnung (Winkel aus dem Ort des Greifers) |
| `fert/fert_brett.js` (FBRETT), `fert_form.js` (FFORM) | das Brett: Leisten, Maserung, Umriss; seine fertige Form sofort, Schnittbild, Draufsicht |
| `fert/fert_feld.js` (FFELD), `fert_bahn.js` (FBAHN) | Höhenfeld aus zwei Blättern, in das die Werkzeuge schneiden; das Fräsprogramm mit Vorschüben und Zeiten |
| `fert/fert_ablauf.js` (FABLAUF) | die Kette: Schritte, Wege, Stufen, Engpass, Kosten, ab wie vielen Brettern sich etwas lohnt |
| `fert/fert_platz.js` (FPLATZ) | Aufstellungen der Stufen, Suche nach einem freien Platz (Grenze 3 m, Gebäude, Stämme, Geplantes) |
| `fert/fert_weg.js` (FWEG) | der Gang durch die Halle: welcher Schritt an welcher Maschine, wo man steht (freie Sicht), der Weg dazwischen |
| `fert/fert_typen.js` (FERTIGUNG), `fert_stoff.js`, `fert_ton.js` | Typen für den Katalog, Stoffe, Ton |
| `gg/gg_fertigung.js` | Werkzeug und Fenster `#ggfertigung` (Regel von `natur-menue`: `GG.melde`), Aktionen zu Fuß |
| `gg/gg_fertigung_kette.js`, `_platz.js`, `_weg.js`, `_brett.js`, `_fraese.js`, `_arm.js` | Blatt, Einrichten, Dem Holz folgen, Entwurf, Fräse bei der Arbeit, Greifarm |

- Gerechnet ist die Fräszeit: jede Bahn mit ihrem Vorschub, Eilgang höchstens 3 m/min. **Alle anderen Minuten, Wartezeiten und Preise sind angenommen** (23.12.2026) und heißen im Blatt auch so. Die Websuche gab in
  dieser Nacht nur Titel ohne Text, damit ließ sich nichts belegen. Die Daten der Fräse (Arbeitsraum, Spindel, Vorschub, etwa 3.700 €) stammen aus dem Auftrag, Stand September 2026; Schrank, Haube und Spannzeug sind dazu angenommen.
- Der Platz unter der Fräse, das Dach und die Maschinen kommen über `WPLATZ.setzeAlle` in einem Schritt. Hat der Katalog den Typ `werkschuppen` (natur-werkstatt), steht alles darunter, sonst auf einem gepflasterten Platz.
- Der Platz: gleichlaufend mit den Gebäuden des Gartens, 7 m Hof vor der offenen Seite, 3 m zur Grenze, 1,5 m zu Gebäuden, nicht auf Stämmen, nicht in der Hecke, nicht über jungen Bäumen, Pflanzlöchern oder Bänken von heute. Die Sparren und Kopfbänder jeder Halle sind mit `GBLASTHILF` gerechnet und stehen
  in `FPLATZ.AUF` (`stark`), ein Einheitentest hält sie fest. Das Dach öffnet `GGWERK.oeffneDach` (natur-werkstatt).
- Solange das Blatt offen ist, baut es in den Pausen vor, was die gewählte Stufe braucht (eine Maschine alle halbe Sekunde). Das erste „Einrichten“ und das erste Zusehen gehen dann ohne Warten.
- Der Arm arbeitet nur, wenn Arm und Magazin so zur Fräse stehen, wie „Einrichten“ sie setzt (30 cm Spiel). Sonst legen die eigenen Hände ein.

## Kosten

- Vor dem Öffnen läuft nichts. `KERN.tick` nur für Kamerafahrt und Entwurf, beides kehrt sofort um, wenn nichts offen ist.
- Fräse bei der Arbeit: 35.600 Dreiecke für das Brett, rund 23.000 für die Maschine, ein Netz für alle Späne; 0,2 ms je Bild im Mittel. Sechs neue Shader-Programme beim ersten Zusehen (Lack, Metall, matt, Glas, Licht, Holz mit Maserung).
- Licht: zwei Lampen aus dem Vorrat (`KERN.lights.borrow`), keine neuen. Solange die Fräse läuft oder man durch die Halle geht, liegt der Schattenkasten der Sonne nur um die Halle (`CAMSET.schatten`, 16 × 16 m): feinere
  Schatten, weniger zu zeichnen.
- Einrichten: 0,5 s auf der langsamen Testmaschine (vorher 4,5 s beim ersten Mal). Halle mit Linie: rund 310 Zeichenaufrufe im ganzen Bild. Der Gang braucht keine neuen Programme, je Halt einmal 5 bis 10 ms.

## Noch offen

- Eigene Zahlen von Falko: eine Woche mitmessen, dann stimmt die Rechnung für ihn.
- Frage an Falko: Werden die Leisten aus einer vorher verleimten Platte gesägt? Dann kommt eine zweite Leimzeit dazu, sie ist nicht eingerechnet.
- Ein Maschinenprogramm (Datei für die Fräse) gibt es bewusst noch nicht.
- Gravur und Tauchen sind Schritte der Rechnung, zu sehen sind Laser und Tauchbad nur als Maschinen. In Bewegung sind bisher Fräse und Greifarm, im Gang auch
  Kappsäge und Trockenkammer.
- Der Ton der Fräse ist gerechnet und noch von niemandem gehört (im Prüfstand gibt es keinen).

## Tests

`viz3/test/natur_fertigung.py` mit den Teilen `fraese`, `kette`, `brett`, `einrichten` (mit Greifarm und dem Gang durch die Halle); Einheitentests `viz3/test/unit/natur_fertigung.test.mjs` (Maße des fertigen Bretts, Zeiten, Kette, Zelle, Aufstellungen, Platzsuche und
freie Sicht auf dem echten Grundstück, Tragfähigkeit der Hallen, Halte und Wege des Gangs).

## Für den Lead

- `vs/vs_werk.js` liest neben `T.vs` auch `T.auf` (Aufbau einer Maschine in Schritten); `gb_3d.js` kennt die Stoffe `fert_*`.
- In `gg/gg_ordnung.js` steht der Eintrag `fertigung` (Gruppe „planen“).
- `werk/mod_lauf.js` lässt eine Maschine auch laufen, wenn „Dem Holz folgen“ davorsteht (vorher nur zu Fuß). `gg/gg_fertigung_weg.js` setzt wie die Fräse `CAMSET.fn` und `CAMSET.schatten` und stellt beide zurück.
