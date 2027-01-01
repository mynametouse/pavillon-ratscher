# Paket C: Bäume und Hecken im Luftbild, Schritt 3 „Das habe ich gefunden“

Ordner `viz3/src/grund/baeume/`. Probe ohne Netz: `…/planer/probe/baeume.html?garten=1` (erfundene Gärten 1, 2, 3 …). Tests: `viz3/test/unit/planer_baeume_finde.test.mjs` (Finden), `planer_baeume_funde.test.mjs` (Liste dahinter),
`viz3/test/planer_baeume.py` (Bedienung mit Maus und Tasten).

## Aufruf

```js
WEITER.funde(el, karte, paket, { hinein(paket), fertig(paket), zeichnet() }); // der ganze Schritt 3 (viz3/planer/weiter.js) → { paket(), funde, weg() }
BAEUME.finde(bild, { infrarot, haeuser, grenze, monat }); // bild wie von karte.bild(); → [{ typ: 'baum' | 'strauch' | 'hecke', x, y, krone | linie, breite, hoehe, sicher, quelle: 'luftbild' }], mit kahl: true ohne Laub
BAEUME.krone(bild, x, y, { typ }); // → { x, y, krone, hoehe } | null: die Krone unter einem Klick
FUNDE.baue(el, karte, paket, { fertig(paket), foto, weiter, fuss, monat, finde }); // → { paket(), dazu(paket), notiz(satz, laeuft), suche(), waehle(id), zustand(), weg() }
FUNDE.foto(karte, paket); // → { bild, rot }: Luftbild und Infrarot schon holen, bevor es etwas zu zeigen gibt
MUSTER.garten(nr, { kahl, rauschen }); // → { bild, paket, wahrheit, sonne }: erfundenes Luftbild mit bekannter Wahrheit
```

`sicher` unter 0,5 heißt „nicht sicher“ und wird gestrichelt gezeichnet. `hoehe` ist nur aus der Krone geschätzt (`geschaetzt: true` im Paket).

## Aufbau

| Datei | Was |
|---|---|
| `baeume_finde.js` | `BAEUME`: Bild → Felder → „Laub“ je Pixel → Kronen → mit Hecken abgleichen |
| `baeume_hecken.js` | `HECKEN`: Bänder in 24 Richtungen, Enden anpassen, Stücke verbinden |
| `baeume_raster.js` | `RASTER`: glätten, mitteln, halbieren |
| `baeume_muster.js` | `MUSTER`: erfundene Gärten von oben, mit Sonne, Schlagschatten, Rauschen; auch als Infrarotbild und mit kahlen Bäumen |
| `funde.js`, `funde_stil.js` | `FUNDE`: Seitenleiste und Zeichnung auf der Karte |
| `funde_rein.js` | `FUNDEREIN`: die Liste ohne Seite, mit Rückgängig; Arten, Maße, Einrasten |
| `nachfrage.js`, `ringsum_rein.js` | `NACHFRAGE`, `RINGSUM`: „Was steht an deiner Grenze?“ und „Welches Dach hat das Haus?“ (31.12.2026) |
| `musterkarte.js` | Karte ohne Netz für Probe und Test, dieselbe Schnittstelle wie `KARTE` |

## Schritt 3 von vorn bis hinten

1. `WEITER.funde` holt mit `DATEN.hole` Häuser, Gelände, Wege und Flächen und zur selben Zeit das Luftbild. Ein Balken zeigt, wie weit es ist. „Abbrechen und selbst setzen“ und „Passt so, in 3D öffnen“ gehen sofort.
2. Nach 3 bis 7 Sekunden ist alles Amtliche da und wird auf dem Foto gezeigt (`zwischen`). Der Finder kennt dann die Dächer und braucht rund eine Sekunde.
3. OpenStreetMap kommt 10 bis 60 Sekunden später dazu (`dazu`). Übernommen werden nur neue Dinge daraus; was die Person schon entschieden hat, bleibt.
4. Was fehlt, steht in einem kurzen Satz unten (`notiz`), auch wenn mehrere Dienste ausfallen. Fällt alles aus, geht es von Hand weiter.
5. „Passt so, in 3D öffnen“ legt den Garten ins Regal und öffnet ihn. „Name ändern oder als Datei speichern“ führt zu Schritt 4 und von dort zurück.

Ein Paket, in dem schon Häuser oder Dinge stehen, wird nicht noch einmal abgefragt.

## So wird gefunden

Kein gelerntes Modell und kein fremder Code, nur Rechnen. Drei Stufen, jede mit einer kurzen Liste von Gewichten (Zahlen im Quelltext):

Vor allem anderen gleicht `ausgleich` das Foto aus: Der Dunst liegt je nach Land zwischen 0 und 80 von 255 Stufen, die Belichtung richtet sich nach dem besonnten Grün des Fotos selbst.

1. **Laub je Pixel** (18 Merkmale): wie grün, wie körnig in alle Richtungen, wie dunkel, auf welcher Seite es dunkel ist. Körnigkeit ist der kleinere Eigenwert des Strukturtensors: Eine Dachkante oder ein Schattenrand ändert sich nur quer zu sich und zählt nicht, Blätter ändern sich überall.
2. **Kronen** (14 Merkmale, Radius 0,55 bis 8,2 m): innen Laub, außen keins, hell gewölbt, Schatten dahinter, ein Rand ringsum. Danach sucht `anpassen` den Rand in 24 Richtungen und legt den Kreis hinein.
3. **Hecken** (20 Merkmale): ein Band, das laubiger ist als beide Seiten, mindestens gut doppelt so lang wie breit, nicht aus Kronen zusammengesetzt, nicht am Dach entlang. An der Grenze zählt es etwas mehr.

**Infrarot** sagt nur, was keine Pflanze ist (Kupferdach, grüne Bänke, Wasser), und hilft bei rotlaubigen Bäumen. **Kahle Fotos** erkennt `kahl` am Foto oder am Monat; sicher ist dort nur Dunkelgrünes (Immergrüne).

Die **Richtung der Schatten** steht in keinem Bild dabei. `schatten` probiert sieben Richtungen: Wo sehen die Kronen am sichersten aus, auf welcher Seite von Laub und bekannten Dächern ist es dunkel? Angenommen wird nur, dass Schatten ungefähr nach Norden fallen (geflogen wird um Mittag).

## Wie gut

Stand 27.12.2026, so wie die Seite arbeitet: Schattenrichtung aus dem Bild, große Gebäude bekannt. „Blind“ heißt: gelernt ohne das Land, in dem gezählt wird. Gezählt gegen Marken von Hand, nach Augenmaß.

| Bilder | Bäume sicher gefunden | mit den unsicheren | sichere, die stimmen | falsche Hecken |
|---|---|---|---|---|
| öffentliche Parks, 21 Ausschnitte in neun Ländern, 178 Bäume | 65 % (blind 60) | 84 % (blind 82) | 85 % (blind 82) | 210 m |
| Parks in Meiningen, 81 Bäume | 57 % | 79 % | 88 % | 27 m |
| Wohngärten, 69 Bäume | 41 % | 61 % | 78 % | 44 m |
| acht erfundene Gärten | 77 % | 87 % | 100 % | 25 m |

- **Höfe, Einfahrten, Terrassen, Wege, Schuppen:** seit dem 1.1.2027 liest sie ein zweites Netz einen Augenblick nach den Bäumen aus dem Foto: [`auge.md`](auge.md).
- **Hecken:** seit dem 31.12.2026 sieht sie ein eigenes kleines Netz, nachgemessen an 866 Grundstücken in neun Ländern: [`hecken.md`](hecken.md). Ohne das Netz (Rückfall): im erfundenen Garten 91 % gefunden, in Wohngärten 25 % sicher und 45 % mit den unsicheren.
- **Größe und Ort:** Kronen auf echten Fotos im Mittel 21 % daneben (13 % zu groß), ihr Ort 1,5 m; erfunden 7 % und 0,3 m.
- **Infrarot** (zehn Ausschnitte): gefunden 84 → 89 %, sichere richtig 82 → 87 %, falsche Hecken halbiert.
- **Kahle Fotos:** 9 von 10 erkannt, kein belaubtes falsch.
- **Zeit:** 150 × 150 m bei 20 cm in 1,6 bis 1,9 s, eine Krone unter dem Klick wenige Millisekunden.

**Offen und ehrlich**
- Runde Schmuckbeete in Schlossgärten gelten oft als Baum. Große Kronen werden manchmal zwei. Im dichten Wald sind es nur einzelne Kronen.
- Die Schattenrichtung liegt im Mittel 9° daneben, auf einzelnen Fotos bis 45°.
- Die Höhe ist eine Faustregel aus der Kronenbreite.
- Nordrhein-Westfalen, Sachsen-Anhalt und Schleswig-Holstein ließen sich vom Chat-Rechner nicht abrufen, Hessen, Hamburg und Bremen sind nicht abgefragt.

Als Nächstes lohnt sich, in dieser Reihenfolge: Höhen aus der Schattenlänge (dafür fehlt das Flugdatum), ein Knopf „Noch einmal holen“, wenn ein Dienst ausfiel, Schmuckbeete von Bäumen trennen.

Die Gewichte sind mit logistischer Regression an 33 Ausschnitten und den erfundenen Gärten angepasst. Kein Foto liegt im Repo. Orte und Rechte (abgerufen am 27.12.2026 über die Dienste der Länder, je 100 × 100 m):

- **Thüringen** (© GDI-Th, CC BY 4.0): Schlosspark und Englischer Garten Meiningen, Park an der Ilm und Belvedere Weimar
- **Bayern** (Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, CC BY 4.0): Englischer Garten, Nymphenburg, Botanischer Garten München
- **Baden-Württemberg** (© LGL-BW, dl-de/by-2-0): Schwetzingen, Ludwigsburg, Killesberg Stuttgart, Schlossgarten und Hauptfriedhof Karlsruhe
- **Berlin** (Geoportal Berlin / DOP 2026, dl-de/zero-2-0): Schlossgarten Charlottenburg, Tiergarten, Treptower Park
- **Brandenburg** (GeoBasis-DE/LGB, dl-de/by-2-0): Babelsberg, Sanssouci
- **Mecklenburg-Vorpommern** (© GeoBasis-DE/M-V, CC BY 4.0): Schlossgarten Schwerin, Ludwigslust
- **Niedersachsen** (© GeoBasis-DE/LGLN, CC BY 4.0): Herrenhausen und Georgengarten Hannover, Schloss Osnabrück
- **Rheinland-Pfalz** (© GeoBasis-DE / LVermGeoRP, www.lvermgeo.rlp.de, dl-de/by-2-0): Volkspark Mainz, Domgarten Speyer
- **Saarland** (© LVGL Saarland, dl-de/by-2-0): am Deutsch-Französischen Garten Saarbrücken
- **Sachsen** (GeoSN, dl-de/by-2-0): Großer Garten Dresden, Pillnitz

## Bedienung

- Ein Klick wählt, ✓ und ✕ stehen am Ding. Rand ziehen ändert die Krone, Mitte ziehen versetzt, Pfeile schieben 10 cm (mit Umschalt 1 m). Noch ein Klick auf Gewähltes nimmt das nächste darunter.
- Enter: stimmt. Entf: weg. Beides geht weiter zum nächsten Unsicheren. Esc bricht ab, auch mitten im Ziehen. Strg+Z und Strg+Y.
- Ein Werkzeug bleibt in der Hand. Baum und Strauch: Klick (Größe aus `BAEUME.krone`) oder aufziehen; ein Klick auf einen vorhandenen bestätigt ihn.
- Hecke, Zaun, Weg: Klick für Klick, Doppelklick beendet. Bei Hecke und Zaun nimmt ein Doppelklick auf eine Grenzseite die ganze Seite. Punkte rasten an Ecken, Enden und Grenze ein.
- Schuppen: 3 × 2,5 m, parallel zur nächsten Wand oder Grenze, mit Ecken und Drehgriff.
- **Haus** (28.12.2026): für Neubauten und Geplantes, das in keiner Karte steht. Ein Klick setzt 11 × 9 m parallel zur nächsten Wand oder Grenze, Aufziehen die eigene Größe; danach ist das Werkzeug fertig. Steht auf dem Grundstück kein Haus ab 20 m², fragt das Fenster danach (nicht im Kleingarten, `hausfrage`).
- Von Hand gesetzte Bauten haben im Fenster: was es ist (Wohnhaus, Garage, Carport, Schuppen, Gewächshaus; bringt Dach und Höhen mit), Länge × Tiefe auf 10 cm, beim Wohnhaus die Etagen, dazu m² und Abstand zur Grenze. Der Abstand steht auch am Bild, solange man zieht.
- Bäume und Sträucher aus Luftbild und Karten, die unter einem gezeichneten Haus stehen (ab 20 m²), sind nicht da: nicht im Bild, nicht gezählt, nicht im Paket. Zieht das Haus weiter, sind sie es wieder. Von Hand Gesetztes bleibt.
- Amtliche Häuser lassen sich nur bestätigen, entfernen und in Dach und Höhe ändern.
- **„Was steht an deiner Grenze?“** (seit 31.12.2026): Zäune sieht man von oben nicht, und im Garten fehlen sie zuerst. Eine Hecke, die das Foto sicher zeigt, ist schon angekreuzt (`hecken.md`, „Bedienung“). Gefragt wird einmal, wenn an mindestens einem Viertel der Grenze nichts bekannt ist, und nur für diese Seiten (sie leuchten im Bild). Ein Klick auf Hecke, Zaun, Mauer oder Nichts genügt. Danach fragt ein Klick auf eine Grenzseite nach dieser einen. Eine Hecke steht auf eigenem Boden (halbe Breite innen), Zaun und Mauer auf der Linie; im Kleingarten ist sie 1,2 m hoch. Tor, Wege und die Ausfahrt vor einem Garagentor bleiben im 3D-Garten offen (`bau/bau_luecke.js`, `welt/durchgang.js` `tore`).
- **„Welches Dach hat das Haus?“** kommt nur, wo keine amtlichen Dächer nachgeladen werden (`FRISCH.offen`) und niemand eine Form kennt.
- Im Feld steht immer nur eine Frage, die nächste einen Klick weiter, und **höchstens drei insgesamt**, das Wichtigste zuerst (1.1.2027, `dreiFragen`; „Welches Dach hat der Schuppen?“: [`daecher.md`](daecher.md)). „Passt so“ bleibt am unteren Rand stehen, auch wenn darüber gescrollt wird.
- Eine Hecke, die ein Zaun ist: anklicken, unter „Was“ umstellen (`Z.wird`), die Linie bleibt.
- Ohne Luftbild geht alles von Hand. Gewartet wird höchstens 25 s, danach auf Infrarot höchstens 6 s.

## Was im Paket landet

- Die ganze Liste in `bestand`, auch das Unsichere (28.12.2026): Es behält sein `sicher` und ist beim nächsten Mal in Schritt 3 wieder offen. Vorher blieb es still weg, nach Augenmaß stimmen aber zwei von drei. Wer es nicht will: „Alle weg“. Ältere Pakete haben es noch in `offen`.
- Entferntes in `entfernt: [{ typ, x, y }]`, Bäume der Nachbarn ab `sicher` 0,25 in `umgebung.baeume` (sie kann niemand bestätigen).
- Ein Stamm bis 1 m außerhalb der Grenze zählt als eigener.
- `ringsum: true`: Nach der Grenze wurde gefragt, die Antwort kann auch „Nichts“ gewesen sein. Was gesetzt wurde, sind gewöhnliche Hecken, Zäune und Mauern in `bestand`, je Seite eine.
- Von den unsicheren Funden bleiben die wahrscheinlichsten und größten: 8 bis 20, einer je 100 m².
- Beim zweiten Durchgang wird Unbestätigtes aus dem Luftbild ersetzt; Bestätigtes und Entferntes bleibt. Ein Baum aus Karte und Foto wird einer, mit der Krone des Fotos.
- Arten heißen deutsch (`apfel`, `birke`, `laubbaum` …). `FUNDEREIN.baumart(art)` nennt die Art des heutigen Planers.

## Fallen

- Die Karte muss auch nicht verbrauchte `pointerup` an die Schicht geben, daran erkennt sie den Klick.
- `BAEUME.krone` läuft auch beim Schweben. Nach `finde` auf demselben Bild nutzt sie dessen Felder; vorher rechnet sie 40 m um den Klick.
- Die Streuung der Helligkeit taugt nicht als Maß für Laub: Sie leuchtet an jeder Kante.
- `dazu` nimmt nur Dinge mit `quelle: 'osm'` auf, auch in jeden Schritt von Rückgängig. Alles andere aus dem zweiten Ergebnis (Umgebung, Quellen, Gelände) ersetzt das erste.
- `GBFORM.band` ist für weiche Wege. Hecken mit Ecken zeichnet `FUNDEREIN.streifen`.
- Der Browser-Test nimmt mit `?finder=wahrheit` die Wahrheit als Vorschlag, damit er die Seite prüft und nicht den Finder. Er erwartet in Garten 1, dass von den Dingen Nummer 1, 5, 9 und 13 der `wahrheit` mindestens drei im Grundstück stehen.
