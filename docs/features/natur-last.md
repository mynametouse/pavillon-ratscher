# Schnee und Sturm: der Härtetest für die geplanten Bauten (`natur-last`)

Falko, 22./23.12.2026, angekreuzt: „Schnee und Sturm – Deine Bauten im Härtetest: wo es sich biegt und was es verstärkt“. Er ist Laie und will mit
seiner Familie wirklich bauen. Zweig `feat/natur-last`, Basis `0a8e495`.

**Eine Vorbemessung, kein Standsicherheitsnachweis.** Das steht einmal am Ende des Tests, nicht auf jeder Karte.

## Was neu ist

- **Knopf „Härtetest“** in den Eigenschaften jedes geplanten Baus mit Dach (Häuser, Sauna, Glashäuser, Pavillon, Pergola, Anbauten, Wintergarten,
  Holzlager). Daneben steht, ob er hält oder wie viele schwache Stellen er hat. Ist etwas schwach, steht der Abschnitt weit oben, sonst unter „Echt bauen“.
- **Der Film (30 Sekunden):** Der Himmel zieht zu, der Garten wird weiß, Schnee wächst auf dem Dach bis zur gerechneten Höhe, an der Rinne hängen
  Eiszapfen. Dann schaut man ins Holz: Schalung, Deckung und Blenden durchscheinend, die Balken biegen sich (überhöht, der Faktor steht dabei) und
  wechseln von ruhigem Grün über Gelb bis Rot. Dann der Schneesturm: Der Schnee stiebt vom Dach, drei Böen, jede stärker, bis zur größten des Orts. Der
  Bau zittert, die Deckung flattert, der Windsack steht waagerecht, Laub fliegt, an offenen Bauten schlägt eine Plane. Was nicht hält, rutscht, kippt
  oder hebt sich in der Böe samt Möbeln und steht danach wieder. Nichts bleibt zerstört. Ist der Ton an, hört man die Böen anschwellen und schwaches Holz
  knarzen. Hält der Bau den Schnee, kommt am Ende die Sonne zurück, sonst steht er noch einmal im Schnee.
- **Das Urteil:** „Hält.“ mit der Reserve, oder die schwachen Stellen mit dem, was hilft. Zwei Balken zeigen, wie viel Schnee und Sturm der Bau trägt,
  der Strich in der Mitte ist, was der Ort verlangt.
- **„So ist gerechnet“** (zugeklappt): alle Lasten, Holz für Holz Querschnitt, Stützweite, Moment, Spannung, Durchbiegung. Für den Zimmermann, der
  darüberschaut.
- **Verstärken mit einem Klick,** einzeln oder alles zusammen, mit Preis und Aufwand. Es steht sofort im Plan (Modell, Holzliste, Kosten, Bauplan
  „Zuschauen“, Bauheft), der Test läuft gleich noch einmal: Was neu ist, leuchtet und trägt seinen Namen, am Ende steht vorher und jetzt in einer Zeile.
  Strg+Z nimmt es zurück.
- **Der Berater** sagt schon beim Planen in einem Satz, wenn etwas Schnee oder Sturm nicht schafft.
- **Eigene Bauten aus dem Baukasten** haben den Knopf auch. Dort rechnet der Baukasten selbst (Menschen, Schnee und Sturm zugleich, dieselben Lasten);
  der Film zeigt seine Antwort: Schnee auf allem, was frei liegt, jedes Holz in der Farbe seiner Auslastung, den Sturm und am Ende seine Worte.
  Verbiegen sieht man dort nicht, weil der Baukasten keine Biegelinien herausgibt; zum Ausbessern verweist das Urteil auf „Reparieren“.

## Angenommene Lasten

| Was | Wert | Woher |
|---|---|---|
| Schneelastzone | **2** (Landkreis Hildburghausen, alle Gemeinden) | DIBt, „Schneelastzonen nach Verwaltungsgrenzen“, Stand 7.2.2023, Blatt TH (16) |
| Höhe über NN | 375 m (Höhenmodell des Gartens), gerechnet mit **400 m** (aufgerundet, ungünstiger; so rechnen auch Baukasten und Wintergarten) | `manifests.json` `geoman.H0` = 374,6 m |
| Schnee am Boden | sk = 0,25 + 1,91 · ((400 + 140) / 760)² = **1,21 kN/m²** | DIN EN 1991-1-3/NA |
| Schnee auf dem Dach | bis 30° mal 0,8 = **0,97 kN/m²** (99 kg je m²), darüber weniger, ab 60° keiner | DIN EN 1991-1-3, 5.3 |
| … unter einem höheren Haus | bis 2,4-fach (Verwehung, abrutschender Schnee) | DIN EN 1991-1-3, 5.3.6 mit NA |
| … auf offenen Balken (Pergola) | die Hälfte | angenommen |
| Schneehöhe im Bild | gesetzter Schnee 2 kN/m³: **49 cm** | DIN EN 1991-1-3, Anhang E |
| Windzone | **1** (Kreise Schmalkalden-Meiningen, Hildburghausen, Sonneberg, Stadt Suhl) | DIBt, „Windzonen nach Verwaltungsgrenzen“, Stand 2.6.2022, Blatt TH (16) |
| Böe | **0,50 kN/m²** bis 10 m Höhe, Binnenland = 102 km/h | DIN EN 1991-1-4/NA, Tabelle NA.B.3 |
| Wände | Druck 0,8 und Sog 0,5, zusammen mal 0,85 | DIN EN 1991-1-4, 7.2.2 |
| Dachsog | geschlossene Häuser 0,5 bis 0,9 im Mittel, offene Dächer 0,5 bis 1,8 nach Neigung, mit zugestellter Rückseite 1,3 bis 1,4 | DIN EN 1991-1-4, 7.2 und Tabellen 7.6, 7.7 |
| Menschen im Haus | 2,0 kN/m² | DIN EN 1991-1-1/NA |
| Sicherheiten | Gewicht 1,35, Schnee, Wind, Menschen 1,5; beim Kippen Gewicht nur 0,9 | DIN EN 1990 |

Nachgelesen am 23.12.2026:

- **Zonen** in den Originaltabellen des DIBt:
  [Schneelastzonen](https://www.dibt.de/fileadmin/dibt-website/Dokumente/Referat/P5/Technische_Bestimmungen/Schneelastzonen_nach_Verwaltungsgrenzen.xlsx),
  [Windzonen](https://www.dibt.de/fileadmin/dibt-website/Dokumente/Referat/P5/Technische_Bestimmungen/Windzonen_nach_Verwaltungsgrenzen.xlsx). Zweifel gab es
  nicht: Der ganze Landkreis liegt in einer Zone; Zone 3 beginnt am Rennsteig (Ilmenau, Zella-Mehlis, Schmalkalden).
- **Normtext** (DIN EN 1991-1-3 und 1991-1-4, beide mit NA, Ausgabe 2010-12, amtlich abgedruckt im
  [Nds. MBl. 37/2012, Anlagenband 37b](https://www.niedersachsen.de/download/80801/Nds._MBl._Nr._37_2012_vom_30.10.2012_Anlagenband_37b.pdf)): Formel für sk,
  Wichte des Schnees (Tabelle E.1), Böe 0,50 (Tabelle NA.B.3), Beiwerte freistehender Dächer (Tabellen 7.6, 7.7), Innendruck darf entfallen (NDP zu
  7.2.9(2)). Grenzen der Verwehung 0,8 bis 2,4 und erst ab 0,5 m Höhensprung bei
  [Dlubal](https://www.dlubal.com/de/support-und-schulungen/support/knowledge-base/001611).
- **Nicht nachgelesen, aus Kenntnis der Norm:** Druck und Sog der Wände, der Dachsog geschlossener Häuser (Mittel über das ganze Dach, von mir vereinfacht),
  die Holzwerte. **Angenommen:** Bodenreibung 0,6, Anker 2,5 kN, Pfostenschuhe 0,45 kNm, Schrauben der Latten, die Hälfte Schnee auf offenen Balken.

## Wie gerechnet wird (`gbau/gb_last.js`)

Alles kommt aus den gezeichneten Teilen selbst (`GBBAU.build(…).parts`): Querschnitt, Abstand, worauf ein Holz liegt. Was ein anderes Thema am Bau
ändert, ändert die Antwort mit. Holz C24 nach DIN EN 1995-1-1.

- **Sparren, Balken, Sturz, Auflagehölzer:** Träger auf beliebigen Stützen mit Überstand (Balkenelemente), Biegung, Schub, Auflagerpressung, Durchbiegung
  gegen L/300. Kopfbänder nehmen ihre Ausladung von der Stützweite.
- **Räume am Giebel** (`gb_wg.js`: Wintergarten, Anbau) bringen ihren eigenen Bauplan mit; ihre Teile bekommen daraus ihre Namen, dann rechnet dasselbe.
  Sie stehen auf gegossenen Fundamenten, die Hauswand nimmt die Hälfte des Windes.
- **Pfosten:** Knicken mit kc. **Dachschub:** Sparren, die sich nur aneinander lehnen, drücken die Wände auseinander.
- **Halt am Boden:** Kippen um jede Kante, Abheben, Wegrutschen; Gewicht mal 0,9, Fundamente und Anker mit ihrem Ort.
- **Aussteifung** offener Bauten längs und quer: Kopfbänder, Diagonalbretter, Latten oder nur Pfostenschuhe.
- **Boden:** Balken und Lagerhölzer bei vollem Haus; höchstens „knapp“, weil es mit Schnee und Sturm nichts zu tun hat.

### Handrechnungen (Unit-Tests `viz3/test/unit/natur_last.test.mjs`)

| Fall | Von Hand | Ergebnis |
|---|---|---|
| Balken 6 × 12, 2,60 m, 1,31 kN/m | M = q·l²/8 = 1,107 kNm; W = 144 cm³; 7,69 von 17,37 N/mm² | 44 % |
| … Durchbiegung | 5·q·l⁴ / 384·EI, EI = 95,04 kNm² | 8,2 mm |
| Überstand 0,50 m | q·a²/2 | 0,164 kNm |
| Drei Stützen, 2 × 2 m, 3 kN/m | q·l²/8 über der Mitte, 1,25·q·l als Auflager | 1,5 kNm, 7,5 kN |
| Pfosten 12 × 12, 2,06 m, 12 kN | λ = 59,5, kc = 0,683 | 8 % |
| Laube 3,0 × 2,4 m, 25°, Dachschub | H = q·(a² − ü²) / 2·f = 2,8 kN/m; M = H·l²/8 = 1,84 kNm auf 7 × 7 cm: 32 von 19 N/mm² | 166 % |
| Schuppen 2,4 × 1,5 m, Kippen | 1,5 · (Wand · h/2 + Dach + Sog · Hebel) gegen 0,9 · Gewicht · 0,75 m | über 190 % |
| … Wegrutschen | Reibung 0,6 auf dem, was der Sog vom Gewicht übrig lässt | 267 %, mit vier Ankern 83 % |

### Was dabei herauskam

Kein Haus des Katalogs steht mit seinen Fundamentsteinen allein sicher im stärksten Sturm (nur der Würfel mit Gründach, der ist schwer genug). Den
Satteldächern aus Holz fehlt ein Firstbalken, offenen Bauten jeder Halt von vorn nach hinten. Mit dem, was der Test vorschlägt, hält jeder: 39 bis 313 €.

## Technik

| Datei | Was |
|---|---|
| `gbau/gb_last.js` (GBLAST) | Lasten, Holz, Rechnung; `pruefe(B)`, `von(B)` (gemerkt) |
| `gbau/gb_last_bau.js` (GBLASTBAU) | die Option `stark` { s, f, p, m, q, a, b, j, z }: geprüft, in Teile und Holzliste eingearbeitet, Preis, Bauschritte |
| `gbau/gb_last_hilf.js` (GBLASTHILF) | je Schwachstelle die kleinste Verstärkung, die sie heilt (gebaut und nachgerechnet, nebenher ein paar Millisekunden je Bild), Preis, Aufwand, alle Worte |
| `gbau/gb_last_frei.js` (GBLASTFREI) | die Antwort des Baukastens (`gb_frei_statik.js`) in der Form, die der Film versteht; wo Schnee frei liegt |
| `gg/gg_last_rein.js` (GGLASTREIN) | wie weit sich jeder Punkt bewegt, Überhöhung, Schneedecke, Farben, Böen, Film |
| `gg/gg_last_3d.js` (GGLAST3D) | Stellvertreter des Baus, die sich biegen; Schnee, Windsack, Laub, Plane |
| `gg/gg_last.js` (GGLAST), `shell/css/gg_last.css` | Knopf, Karte, Marken, Kamera, Wetter, Ton, Übernehmen und neu testen |

Haken, alle mit `// natur-last`: `gb_katalog.js` (Option behalten), `gb_bau.js` (am Ende von `build`), `gb_liste.js` (Preis der Anker), `gb_regeln.js` und
`gb_modus.js` (ein Satz, nur wenn der Planer selbst fragt: `last: true`; Platz-Finder und Ideen wägen ihn nicht), `gb_werk.js` (Texte der neuen Schritte).

## Kosten

Vor dem Klick: nichts als die Rechnung des Beraters (1 bis 5 ms je Bau, einmal nach jeder Änderung). Die Suche nach Verstärkungen baut den Bau zehn- bis
dreißigmal, darum läuft sie nebenher, höchstens 5 ms je Bild. Während des Films (Laube 3,0 × 2,4 m, Lauf 51209934893): 22 Netze statt der 14 des Baus,
keine neuen Schattierungsprogramme (189 vorher und nachher), keine neuen Lichter. Alle Punkte rechnet der Prozessor: 72 000 kosteten 0,8 ms je Bild.
Seitdem sind es mit Eiszapfen und Schnee auf der Tonne 24 Netze, aber nur noch 35 000 Punkte. Der Aufbau beim Start dauert einmal 50 bis 200 ms Rechenzeit. Am
Ende ist alles freigegeben. Die Zeichenaufrufe des Films allein misst der Browser-Test jetzt (`LT.kosten`), die Zahl steht noch aus.

## Noch offen

- Wintergarten und Raum am Giebel werden gerechnet und gezeigt, verstärken lassen sie sich noch nicht (`gb_wg.js` wählt seine Hölzer selbst). Mit
  3,6 × 3,1 m halten sie, ab etwa 4 × 4 m wird der Firstbalken zu schwach.
- Die angenommenen Werte (Bodenreibung, Haltekraft eines Ankers, Pfostenschuhe, Schrauben der Latten) sind nirgends gemessen. Ein Ausziehversuch mit einem
  Anker im eigenen Boden wäre der beste nächste Schritt.

## Tests

- **Unit:** `viz3/test/unit/natur_last.test.mjs` (23), gegen die Handrechnungen oben; auch in einem Probe-Merge mit V23a (27aeaf7) grün.
- **Browser:** `viz3/test/natur_last.py`, Bilder in `out/natur_last/` (a bis k die Laube von den Eigenschaften bis „Rückgängig“, m bis p fünf andere Bauten,
  q bis s zwei aus dem Baukasten). Lauf 51209934893 auf `c98dc6f`: 27 von 28; rot war der Vergleich der Zeichenaufrufe, der zwei verschiedene Ansichten
  gegeneinander zählte, er zählt jetzt in derselben.
- **Seit diesem Lauf neu und im echten Browser noch nicht gesehen:** weißer Boden im Takt des Dachs, Schneesturm, Eiszapfen, Schnee auf Tonne und Stufe, die
  zwei Balken im Urteil, das Leuchten des Neuen, Baukasten-Bauten, Schnee am Giebelraum. Diese Stände sind mit den echten Modulen in Node durchgespielt
  (alle Haustypen, Anbauten, sechs Baukasten-Beispiele, ohne Fehler) und mit einem kleinen eigenen Zeichner angesehen.

## Für den Lead

- **Fund in `wetter/wetter.js` (nicht meine Datei, nicht geändert):** Über etwa 33 Bildern je Sekunde wird der Boden nach einem Wetterwechsel nie weiß
  oder nass. `S.snowC += … * (1 - exp(-dt / 6))` wächst dann je Bild um weniger als 0,005, und die nächste Zeile setzt alles unter 0,005 auf 0 (ebenso
  `S.wet`, `S.frostC`). Aus dem Code gelesen; es passt zu den Bildern von Lauf 51209934893, in denen der Boden bei Schritten von 0,025 s grün blieb. Abhilfe: nur beim Abnehmen auf 0 setzen, etwa `if (S.snowC < 0.005 && !S.snowWant) S.snowC = 0`. Der Härtetest umgeht das, indem
  er `WETTER.S.snowC` im Takt des Dachs mitführt.
- Der Schneesturm ist ein eigenes Wetter zum Ausprobieren (`WETTER.data.PRESETS.haertetest`), es steht nur während des Films dort.
- Der Film hängt an diesen Stellen anderer Module, alle abgesichert (fehlen sie, fehlt nur ihr Teil): `WETTER.preset`, `.snap`, `.S.snowC`, `.fall.S.gustK`,
  `.data.PRESETS` (Chat `stimmung`), `GGFREI.ergebnis`, `.schliesse`, `GGSONNE.zeige`, `GGANSICHT.geh`, `GGAUFBAU.ende`, `GGSCHAU.ende`.
- Der Wintergarten am Giebel hat eine feste Firstpfette 8 × 16 (`gb_wg.js`, `PFETTE`): ab etwa 4 × 4 m reicht sie für den Schnee nicht.
- **Vorschlag:** Firstbalken und Kopfbänder quer gleich in den Katalog (`gb_bau.js`), dann hält jeder neue Bau dem Schnee stand, bevor jemand testet.
