# natur-maschinen: Holzmaschinen für die Werkstatt (V25)

Falko, 23.12.2026: „die Werkstatt selbst soll bitte weiter flexibel ausgebaut werden können … die Blockbandsäge … würde ich gern individuell einstellen können, so wie alle anderen Geräte“ und
„Detailverliebtheit ist wirklich enorm wichtig. Natürlich muss es immer noch flüssig laufen“.

## Was neu ist

Im Regal **Technik → Werkstatt** stehen zwanzig Maschinen und Möbel zum Aufstellen, dazu das Absaugrohr zum Zeichnen:

| Ding | einstellbar |
|---|---|
| Blockbandsäge | Schienen in Stücken von 2,5 bis 8 m, Durchlass 50 bis 90 cm, Benzin oder Strom, auf Klötzen, Füßen oder Fahrgestell |
| Kappsäge mit Rollentisch | Rollen links 1 bis 3 m, rechts 0 bis 3 m |
| Formatsäge | Schiebetisch 1,6 / 2,6 / 3,2 m |
| Tischkreissäge | Gusstisch oder Klappgestell, Verbreiterung, Schiebeschlitten |
| Bandsäge · Hobel · Trommelschleifer · Breitbandschleifer · Kantenschleifer · Bohrmaschine | je zwei bis vier Größen |
| Absaugung · Kompressor | ein bis drei Säcke oder Zyklon · Kessel 24 / 50 / 100 l |
| Hobelbank · Leimtisch · Presse · Kragarmregal · Plattenwagen · Trockenregal · Packtisch · Trockenkammer | Länge, Zahl der Zwingen und Böden, Spindel oder Hydraulik, eine oder zwei Seiten, 1 bis 4 m³ |
| Absaugrohr | Punkt für Punkt gezeichnet, 100 / 125 / 160 mm, mit Schiebern an den Abgängen, auf eigenen Ständern |

- Fast jede Maschine gibt es in vier Lacken: Blaugrau, Resedagrün, Lichtgrau, Anthrazit.
- Gebrauchsspuren: durchgescheuerte Kanten, blanke Tische, Staub auf allem, was nach oben zeigt, Zwingen mit Leimspuren, Kabel mit Stecker, Not-Aus. Keine Marken, das Typenschild ist ohne Namen.
- Unter einem Dach liegen Späne am Boden, auf dem Rasen nicht. Ein Haufen läuft in jeder Entfernung Korn für Korn aus.
- Im Fenster steht eine Zeile mit Leistung, Anschluss, Luftbedarf, Lautstärke, Gewicht und Preisspanne. Woher die Zahlen sind und was angenommen ist, steht im Hinweis dazu.
- Zu Fuß lassen sich dreizehn Maschinen **einschalten** (Taste E davor): Blatt, Trommel, Welle oder Band laufen an und nach dem Ausschalten aus, man hört sie. Eine Absaugung im Umkreis von neun Metern geht mit an.
- „Zuschauen“ und Bauheft gibt es für jede Maschine: ablegen, ausrichten, anschließen, einstellen, Probelauf, mit dem, worauf es ankommt, und dem häufigsten Fehler.

## Technik

- `gbau/gb_mehr_werkstatt.js` (WSMASCH, rein): die Kennungen `ws-…`, je Maschine `masse(o)`, `frei(o)`, `technik(o)`, `zeile(o)` unter `GBKAT.typ(id).masch`.
  Rahmen: Mitte 0/0, vorn +y, wo die Person steht, −x zu ihrer Rechten. `werk/platz.js` und `fert/*` rechnen damit.
- `werk/mod_form.js` (MODFORM, rein): der Formenbaukasten. Ein Sammler nimmt Kästen, Profile, Drehteile, Rohre, Motoren, Schalter, Kabel, Späne auf und gibt je benanntem Teil ein Netz zurück.
  Die vierte Zahl der Eckfarbe sagt, wie die Fläche sich verhält und wie viel Staub dort liegt.
- `werk/mod_stoff.js` (MODSTOFF): **ein** Stoff für alle Maschinen (`mw`) und einer für Scheiben (`mw_klar`), zwei kleine Bilder. Erst wenn eine Maschine steht, wird das Programm übersetzt.
- Formen: `mod_saege.js` (Blockbandsäge, `bett`/`kopf`/`einheit` einzeln für die bewegte Säge), `mod_saege_klein.js` (V29: die kleine elektrische mit L-Schienen auf Steinen, dieselben drei Teile, gewählt mit `bau: 'klein'`), `mod_zuschnitt.js`, `mod_schleif.js`, `mod_neben.js`, `mod_moebel.js`, `mod_gross.js`, `mod_rohr.js`.
- `werk/mod_schritte.js`: die Worte für Aufbau und Bauheft, gelesen von `vs/vs_werk.js` (`T.auf`).
- Bewegliches ist ein eigenes Netz mit Namen (`los`): band, blatt, trommel, vorschub, spindel, welle, schlitten, luefter. `werk/mod_lauf.js` (MODLAUF) treibt es an: Drehen um die eigene Mitte, Bänder über ihr
  Muster, Geräusche aus den Schleifen der Werkstatt von heute (`audio.loopAt`). Höchstens drei zugleich, nichts wird gespeichert.
- Kleine Eingriffe in fremden Dateien, alle mit `v25-maschinen`: gb_3d.js (Stoff, Boden eines Gebäudes), gb_modus.js (Späne unter Dach, Datenzeile, keine Maßfelder), gb_liste.js (Preis der Maschine,
  kein Zuschlag für Kleinteile), gb_werk.js (Gewicht je Teil), gb_heft.js und gb_heft_bild.js (zeichnen die Formen), gg_bibliothek.js (Regal), gg_zeichnen.js (`eckig`: ein Rohr hat keine Knöpfe zum Runden),
  gg_schau_leben.js und gg_schau_spiel.js (kein Richtfest bei Maschinen und Geräten), gb_trupp.js (wo kein Holz verbaut wird, sägt niemand das Nächste zu), gb_platz.js („Umräumen“ hält die offene Seite einer neuen Werkstatt frei).

## Kosten

- 1.000 bis 6.700 Dreiecke je Ding, Absaugung mit drei Säcken 9.300, Kappsäge mit langem Rollentisch 10.700, Blockbandsäge 9.000 bis 12.000 (jede der 240 Ausführungen gezählt).
- Eine ganze Werkstatt mit dreizehn Dingen kostet 18 Zeichenaufrufe und 200.000 Dreiecke, alle Durchgänge und der Schatten mitgezählt (Lauf 51268985905).
- Höchstens drei neue Shader-Programme, und nur, wenn eine Maschine steht. Je Bild wird nur gerechnet, solange eine Maschine läuft.

## Noch offen

- Preise ohne Händlerseite und alle Zahlen der Möbel sind angenommen und so gekennzeichnet.
- Der Schiebetisch der Formatsäge bewegt sich nicht, der Kopf der Kappsäge bleibt oben (ihr Blatt dreht sich).
- Holz wird an den Maschinen der Bibliothek nicht bearbeitet, das können die Maschinen von heute (`werk/werk.js`) und die Fräse (`fert/*`).

## Tests

- `viz3/test/unit/v25_maschinen.test.mjs`: Maße, freier Platz, technische Daten, Preise, Dreiecke, Lacke, Späne, Aufbauplan, Rohr – jede Stufe.
- `viz3/test/v25_maschinen.py` (Browser): jede Maschine nah und fern (`t_`, `n_`), `:werkstatt` dreizehn zusammen mit Zahl der Zeichenaufrufe (`w_`), `:halle` in der umgebauten Werkstatt (`h_`),
  `:fenster` Regal, Eigenschaften, Lack, Rohr zeichnen, zu Fuß einschalten, Zuschauen (`u_`), `:saege` die Blockbandsäge in fünf Formen (`t_saege_…`, `n_saege_…`).
- `viz3/test/v25_maschinen_bilder.py` rendert fehlende Kartenbilder.
- Geänderte Erwartungen anderer Tests: `gbau.test` (eine Maschine ist eine Zeile der Liste und wenige Netze mit vielen Flächen, beim Rohr zählen seine Flächen mit), `garten_masse.test` (eine Maschine hat keine Griffe, ihre Größe folgt der Wahl),
  `garten_werk.test` (sie bringt ihren Plan selbst mit). Neu in `garten_leben.test`: beim Aufstellen einer Maschine kommt kein Richtkranz.

## Beim Mischen

- `vs/vs_werk.js` und `garten_werk.test.mjs` sind wortgleich mit `fertigung`; in `gb_3d.js` treffen sich beide Zweige in der Zeile `const glass = …` (beide Bedingungen behalten).
- `werk/mod_moebel.js`, `mod_neben.js`, `mod_schleif.js`: `sinn` und `maschinen` haben dieselben losen Teile behoben, es gilt die Fassung von `maschinen`.
- Die Karte „Zwanzig Holzmaschinen“ in „Was ist neu?“ steht schon in V25a (`gg/gg_neu.js`).
