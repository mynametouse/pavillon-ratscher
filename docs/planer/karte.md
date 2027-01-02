# Paket A: Ort suchen, Luftbild, Grenze, Luftbild im 3D-Garten

Ordner `viz3/src/grund/karte/`, Seite `…/planer/neu.html` (`viz3/planer/start.js`, `stil.css`); im 3D-Garten `viz3/src/grund/welt/luft*.js` und die Nahtliste `viz3/planer/naht_karte.py`. Tests: `viz3/test/unit/planer_karte*.test.mjs` (Rechnen), `viz3/test/planer_karte.py` (Bedienung) und
`planer_karte_3d.py` (Teile `foto`, `ohne`, `anders`, `haus`, `gross`, `nah`, `regen`, `regen-ohne`, `schutz`, `boden`), beide mit den erfundenen Antworten aus `planer_karte_muster.py`; `planer_karte_hoehen.py` (gemessene Bäume), `planer_karte_bplan.py` (Bebauungspläne), `planer_karte_tueren.py` (Türen), `planer_karte_umgebung.py` (die Probeseite `probe/karte_umgebung.html`); `planer_karte_dienste.py` (echte Dienste, nur auf GitHub und nur auf `planer/karte`). Probe-Seite: `…/planer/probe/karte.html` fragt jedes Land einmal nach einem öffentlichen Park (`?nur=TH,BY`, `?ohne=HE`).

## Aufruf

```js
const karte = KARTE.baue(el, { ort: [11.03, 50.98], zoom: 18 }); // el braucht position und Größe
karte.schicht({ male(ctx, karte, t) {}, maus({ typ, px, e }, karte) { return verbraucht; } }); // → { neu(), weg() }; die letzte Schicht bekommt die Maus zuerst
await karte.zeige(lon, lat, 19, { reise: true }); // true: angekommen. Mit reise (zu einer gesuchten Adresse) führt jeder Griff an die Karte sofort ans Ziel, statt die Fahrt abzubrechen; ohne reise hält er sie an (false)
await karte.bild({ ort, kasten: [w, s, o, n], mProPx: 0.2, infrarot: false }); // Luftbild als Pixel, Meter um ort, erste Zeile Nord; null: kein Infrarot dort
const sammler = FLUR.sammler(), grenze = GRENZE.baue(karte, { sammler });
const amt = await ADRESSE.finde({ lon, lat, strasse, nr }); // der amtliche Punkt dieser Hausnummer | null
grenze.nimmAdresse({ ...(amt || { lon, lat }), strasse, nr, amtlich: !!amt }); // alle Flurstücke der Adresse in einem Schritt; danach grenze.stand().adresse
GRENZE.worte(grenze.stand()); // { art, titel, saetze, achtung }: was die Seitentafel über die Grenze sagt
grenze.paket({ id, name, bundesland, quellen }); // → { paket, fehler, hinweise }, Ursprung in der Mitte der Grenze
await LUFTBILD.bild({ ort, kasten, mProPx }); // dasselbe ohne Karte, auch im 3D-Garten; LUFTBILD.quelle(land, ort) → Eintrag für paket.quellen, LUFTBILD.name(q) → „Luftbild Mai 2024 © …“
await LUFTBODEN.hole(); LUFTBODEN.farbe(x, y); // Foto als Boden rund ums Grundstück: [r, g, b, 0 … 255 wie stark es dort zählt]
```

`…/planer/neu.html#ort=52.4036,13.0386,18` öffnet dort. Was nach der Grenze kommt, hängt in `viz3/planer/weiter.js`. In Tests: `window.PLANER`, `karte.fertig()` (nichts mehr unterwegs).

## Aufbau

| Datei | Was |
|---|---|
| `karte.js` | `KARTE`: Kacheln auf einer Leinwand, ziehen, zoomen, fliegen, Maßstab, Quellen, Ausfallhinweis |
| `luftbild.js` | `LUFTBILD.LAND`: ein Eintrag je Land (WMS, Ebene, Infrarot, Vermerk, Lizenz); Grundkarte; `bild()`, `reihum()` (an der Landesgrenze ein Land nach dem anderen) |
| `kachelfoto.js` | `KACHELFOTO`: Ausschnitte aus einem Foto, das es nur in Kacheln gibt (Sizilien) |
| `auskunft.js` | Ein Dienst antwortet ohne Bild: Er wird einmal gefragt, was er hat (GetCapabilities), danach so, wie er will (Ebene, Koordinatensystem, Format) |
| `aufnahme.js` | Tag der Aufnahme, eine Frage je 500 m (GetFeatureInfo). BY, BB, MV, RP, SN, TH nennen ihn, jedes in eigenen Worten |
| `laender.js`, `laender_form.js` | `LAND.bei(lon, lat, km)`: welches Land, an der Grenze beide. `LAND.rund(lon, lat, km)`: wessen Boden so nah liegt (die Umrisse haben keine Löcher, für `bei` liegt ganz Berlin auch in Brandenburg). Umrisse auf etwa 150 m vereinfacht (VG250, © BKG, dl-de/by-2-0; der Vermerk steht am Kartenrand, solange kein Foto zu sehen ist), geschrieben von `viz3/extra/planer-karte/laender.mjs`; `… lan.json pruefe` fragt im ganzen Land nach und nennt jede Stelle mit falscher Antwort |
| `suche.js`, `namen.js` | `SUCHE`: Koordinaten in vielen Schreibweisen, sonst Nominatim (`SUCHE.dienst = ''` schaltet ihn ab). `NAMEN`: Straßennamen und Hausnummern über dem Foto, aus den Vektorkacheln von basemap.de |
| `flurstuecke.js` | `FLUR.LAND`: ein Eintrag je Land (WFS); liest GML und GeoJSON; `sammler` fragt Kästen von 240 m, jeden einmal |
| `adresse.js`, `vorwahl.js` | Vorauswahl nach einer Adresse, siehe unten. `ADRESSE`: amtliche Hauspunkte (Schicht `Adresse` der Vektorkacheln von basemap.de) und Adresstexte des Katasters. `VORWAHL`: rein; welche Flurstücke gehören dazu, und ein Satz, woher das kommt |
| `tueren.js`, `tueren_rein.js` | Türen des eigenen Hauses in Schritt 3, siehe unten |
| `steckbrief.js` | `STECKBRIEF`: rein; alles Bekannte über das Grundstück als Zeilen für den gedruckten Plan, siehe unten |
| `herkunft.js` | `HERKUNFT`: worauf die Grenze beruht (amtlich, abgelesen, von Hand geändert, gezeichnet). Steht in `paket.quellen` und im 3D-Garten in der Zeile am unteren Rand. `liste(quellen)`: alle Quellen eines Gartens, je Geber eine Zeile |
| `ablesen.js`, `abtasten.js` | Bayern: Es gibt nur ein Bild der Flurstücke. Ein Klick holt ein scharfes Bild, der Rand wird abgetastet und begradigt (auf 10 bis 20 cm genau, ohne Nummer und amtliche Fläche) Ist eine Seite so kurz, dass sie beim Ausgleichen rückwärts läge, gibt es sie nicht: Ihre zwei Ecken werden eine (vorher kreuzte sich die Grenze an 56 von 1.303 erfundenen Grundstücken, jetzt an keinem) |
| `umriss.js`, `grenze.js` | `UMRISS`: rein; einrasten, vereinigen, Kreuzungen, Verlauf. `GRENZE`: anklicken und zeichnen. Der Ursprung der Meter gehört zu jedem Schritt im Verlauf |
| `welt/luftbild.js` | `LUFTWELT`: das Foto unter dem Plan („Vergleichen: Luftbild“, `gg/gg_luftbild.js`), erst auf Verlangen, 10 bis 20 cm je Bildpunkt; Häuser des Pakets als Dinge von heute (`welt/haeuser.js`) |
| `welt/luftboden.js` | `LUFTBODEN`: das Foto als Boden rund ums Grundstück, 240 m und mehr, von selbst, sobald der Garten steht. Schalter und Quelle in der Zeile am unteren Rand (`#geoattr`), gemerkt unter `gp-umland` |
| `welt/dachfarbe.js` | `DACHFARBE`: die Dächer ringsum in den Farben des Fotos, siehe unten |
| `welt/quellen.js` | `QUELLENTAFEL`: der Knopf „Quellen“ in dieser Zeile und die Tafel dahinter. Sie nennt jeden, dessen Daten im Garten stecken (Paket, Foto der Umgebung, weite Landschaft), mit Lizenz, Stand und Link. Das verlangen CC BY, dl-de/by und ODbL. Wer eine neue Quelle nutzt, trägt sie mit `{ was, von, lizenz, stand, link }` in `paket.quellen` ein, dann steht sie dort von selbst |
| `welt/nahfoto_glsl.js` | `NAHFOTO`: dasselbe Foto dicht vor den Füßen (ein Stück im Shader des Bodens, eingehängt in `naht_karte.py`). Ein Bildpunkt ist 15 cm breit, auf Augenhöhe war das ein verwaschener Fleck. Bis 22 m (weich aus bis 85 m) sagt das Foto nur noch, **was** dort liegt und in welcher Farbe: Grün bekommt Halme, Grau Splitt oder Asphalt, die Ränder laufen an Büscheln entlang, die Schatten vom Tag der Aufnahme verblassen, rote Schlieren gekippter Dächer werden Boden. Aus mehr als 30 m Höhe bleibt das Foto, wie es ist. Echte Halme (`bewuchs/bw_halm.js`) stehen nur, wo es grün ist. Keine Textur mehr, im eigenen Garten keine Rechenzeit; draußen 5 bis 8 % je Bild (ohne Grafikkarte gemessen). Test: `planer_karte_3d:nah` |
| `welt/luftbild_rein.js` | `LUFTREIN`: Dunst heraus (`dunst`), **Winterfotos werden Sommer** (`winter`, `sommer`): Berlin, Niedersachsen und andere fliegen im März, der Rasen ist dann Stroh, der Waldboden braun. Was wächst, wirft wenig Blau zurück, Stein so viel wie vom Rest (gemessen an neun Ländern): das eine wird grün, das andere bleibt. Eine trockene Wiese im Juni bleibt Stroh, nur eben grün genug, um als Wiese zu gelten. `stein` sagt `welt/wuchs.js`, wo keine Blumen stehen. Der Quellenvermerk nennt „Farben angepasst“ (verlangen CC BY und dl-de/by). „Vergleichen: Luftbild“ zeigt das Foto unverändert |
| `welt/luftbild_rein.js` | `LUFTREIN`: rein; welches Stück, was darüber gezeichnet wird, wie hell das Foto sein soll, wo es zählt |

## Vorauswahl: welche Flurstücke gehören zu einer Adresse?

Der Reihe nach, das Sicherste zuerst (`VORWAHL.waehle`):

1. **Kataster:** Das Flurstück nennt die Adresse selbst (`lagebeztxt`, höchstens 80 m vom Punkt). Nennen mehrere sie und hängen sie zusammen, werden alle gewählt.
2. **Amtlicher Hauspunkt**, wo das Kataster keine Adressen nennt. In BW und HB kommen Flurstücke derselben Buchung dazu (höchstens sechs, sonst ist es eine Stadt mit ihren Plätzen).
3. **Punkt aus OpenStreetMap:** nur eine Vermutung, und so steht es auch da (gelb).

Straßen, Wege und Gewässer (`tntxt`) werden nie vorgewählt, auch nichts, was so lang und schmal ist wie eine Straße (4πA/P² unter 0,12; Fund des Nutzertests an der „Ackerwand“ in Weimar). Kennt OpenStreetMap nur die Straße, führt der amtliche Punkt zum Haus.

**Gemessen** am 28.12.2026 in 27 Wohnvierteln (je 460 × 460 m, nur gezählt, nichts aufgehoben):

- Bis dahin lag die Vorauswahl bei 1.600 von 1.722 Adressen richtig (93 %, sechs Länder); 59 trafen ein anderes Flurstück, 63 Hausnummern fehlten in OpenStreetMap (in SH und HB jede achte bis neunte).
- Das Kataster nennt die Adresse in BB, MV, NI, RP, SL, SN, TH, nach dem Schema auch in HE, HH, NW, ST. Der amtliche Punkt liegt (gezählt ohne RP) bei 1.756 von 1.757 Adressen auf einem der genannten Flurstücke. BW, HB, BE, SH nennen keine Adressen, BY hat nur das Kartenbild.
- Jede 15. Adresse hat mehrere Flurstücke (174 von 2.611), in MV jede fünfte; 160 davon hängen zusammen.
- **Nachbarn ohne Hausnummer gehören fast nie dazu** (9 von 452, die beste Regel aus Form und Nutzung kommt auf 3 %). Darum wird nichts dazugeraten und nichts vorgeschlagen.

**Stimmt die amtliche Karte?** Eingetragene Fläche gegen Fläche der Karte (5.600 Flurstücke): in der Mitte 0,1 % auseinander. Mehr als 2 % und 10 m² sind es bei 10 bis 12 % in TH, SL und SN, sonst bei 1 bis 3 %. Dort ist die Karte alt oder ungenau, und die Tafel sagt es (`GRENZE.abweichung`).

**Fallen bei Adressen:** „79/81“ sind zwei Häuser, „12/1“ ist eines (BW). „Marktplatz (Stgt)“: Städte mit zwei gleichen Straßen schreiben den Bezirk dahinter. MV und NW kürzen „str.“. OpenStreetMap schreibt „79-81“, das Amt zwei Punkte. Umbenannte Plätze findet die Suche unter dem alten Namen und nennt den neuen.

### Was zwischen zwei Besuchen bleibt, und wie ein Garten heißt

Ein angefangener Garten wartet im Browser (`pav-karte-v1`: Grenze, Name, Ort, Kartenausschnitt). Liegt er im Regal, bleibt davon nur sein Name dort (`fertig`): Der nächste neue Garten beginnt leer, und „Zurück“ im Browser führt aus dem 3D-Garten zu „Grundstück ändern“ desselben Gartens.

- **Der Name gehört zur Grenze** (`S.bei`, ihre Mitte), nicht zum Browser. Liegt die neue Grenze weder darin noch daneben, gibt es einen neuen Vorschlag.
- **Der Ort im Namen** kommt aus der Suche, solange die Grenze keine 400 m vom gefundenen Haus liegt (`S.ortBei`). Sonst, auch wenn nur ein Dorf gesucht oder die Karte von Hand verschoben wurde, wird Nominatim nach dem Ort gefragt, auf 100 m gerundet und höchstens 1,5 s lang. Ohne Antwort heißt er „Mein Garten“.
- **Eine alte Grenze liegt nicht im Weg:** Führt die Suche mehr als 300 m weit weg (bei einem Dorf oder einer Stadt mehr als 5 km), beginnt eine neue, ebenso beim Klick auf ein fernes Flurstück und beim Zeichnen woanders. Die Tafel sagt es, „Rückgängig“ holt die alte zurück und zeigt sie.

### Was nicht gespeichert wird

Adresstext, Nutzung und Buchungskennzeichen der Flurstücke werden nur im Speicher der Seite verglichen. Sie kommen nicht in die gemerkte Grenze, nicht ins Paket, in keinen Link und kein Protokoll; gemerkt werden Nummer, Gemarkung und Fläche. Das Buchungskennzeichen nennt niemanden, es sagt nur „gleicher Eintrag“. Dienste mit Eigentümerdaten werden nie gefragt (SH und ST bieten welche an).

## Starkregen: wo bei viel Regen Wasser steht

Werkzeuge → Prüfen → Starkregen. Kein eigenes Rechnen des Regens: Die Karte ist die [Hinweiskarte Starkregengefahren](https://sgx.geodatenzentrum.de/web_public/gdz/dokumentation/deu/hwk_srg_faq.pdf) des BKG und der Länder (dl-de/by-2-0, [Datenquellen](https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_hwk_srg.pdf)), 1 m genau, 14 Länder. Bayern und Baden-Württemberg folgen laut BKG bis Ende 2027; gefragt wird dort schon nach dem Namen, den ihre Ebene haben wird, dann ist sie ohne Zutun da.

| Datei | Was |
|---|---|
| `karte/starkregen.js` `STARKREGEN` | holt das Bild, macht aus sieben Farben Tiefen, daraus Sätze und das Bild für den Plan |
| `karte/nass.js` `NASS` | die nassen Stellen als Umrisse fürs Paket (unten), und zurück |
| `welt/regen_rein.js` `REGENREIN` | Wasserspiegel über dem Gelände (rein), Hinweise des Beraters |
| `welt/regen.js` `REGENWELT` | das Werkzeug: Plan, Vogelblick, zu Fuß, Fenster, Klick in den Plan |

- **Zwei Regen:** `tiefe_agw` (einmal in 100 Jahren) und `tiefe_extrem` (100 l/m² in einer Stunde, in NW 90; im Saarland gibt es ihn nicht).
- **Grenzen der Karte:** gerechnet ohne Kanal, ohne Versickern, mit dem Boden von heute; Häuser sind Hindernisse. Bäche und Teiche zählen als Land in Höhe ihres Wassers. Das Fenster sagt das dazu.
- **Der Spiegel:** Nur auf der Linie zwischen zwei Klassen ist die Tiefe genau bekannt (zwischen „10 bis 30“ und „30 bis 50“ sind es 30 cm). Diese Linien halten die Fläche, dazwischen ist sie so glatt wie Wasser; an steilen Ufern zählen sie wenig, und kein Punkt verlässt seine Klasse. Gegen das echte Gelände von vier Parks (Weimar, Potsdam, Dresden, Schwerin): 0 bis 5 % der Fläche lagen unter dem Boden, bei 0 bis 6 % passte die Tiefe nicht zur Klasse. Dauer 0,1 bis 0,2 s, 13.000 bis 38.000 Dreiecke, kein neues Schattierer-Programm (Wasser des Teichs).
- **Berater:** geschlossene Bauten, Strom des Gartens und Kompost ab 10 cm, Terrassen ab 30 cm; Teich, Mulde, Bachlauf und Sumpfbeet stehen dort gut. Kein Hinweis, wo der Boden aufgeschüttet wurde, und nie ein Grund, etwas aus einem fertigen Garten zu nehmen. Im Platz-Finder heißt es „bei Starkregen unter Wasser“ (gelb).
- **Wann gefragt wird:** einmal in Schritt 3 neben Häusern und Klima (nur das Grundstück und 8 m darum, 5 bis 20 kB), und im 3D-Garten erst, wenn jemand das Werkzeug öffnet. Der Berater liest das Paket. Ein Garten von früher ohne das Feld bekommt die Hinweise, sobald das Werkzeug einmal offen war.

### Im Paket: `nass`

```js
paket.nass = { jahre: 100, stand: '2026-12-28', flaechen: [{ ab: 0.1, umriss: [[x, y], …], loecher: [[[x, y], …], …] }, { ab: 0.3, umriss: … }] };
```

- `ab`: dort steht das Wasser mindestens so hoch, in Metern: 0,1 · 0,3 · 0,5 · 1 · 2 · 4. Das Tiefere liegt im Flacheren; **alles Nasse** sind also die Einträge mit `ab === 0.1`.
- `umriss`: Meter wie die Grenze, gegen den Uhrzeigersinn, nicht geschlossen, bis 5 m jenseits der Grenze. `loecher` nur, wo mindestens 4 m² darin trocken bleiben.
- Leere Liste: gefragt, nirgends mehr als 10 cm. Kein Feld: nicht bekannt (Bayern, Baden-Württemberg, Ausland, Dienst aus, älterer Garten). Beides ist nicht dasselbe.
- Der Entwurfs-Motor liest das Feld seit dem 28.12. selbst (`grund/grund_ideen.js` gibt `nass` und `schutz` weiter, `entwurf/entwurf_lage.js` macht `L.nass`, `L.steht` und die Befunde daraus).
- Für Entwürfe: Teich, Mulde, Sumpfbeet gern in `ab: 0.1` und tiefer; Terrasse nicht in `ab: 0.3`, Hütte, Strom und Kompost nicht in `ab: 0.1`. So denkt auch der Berater. Wer viele Orte prüft, nimmt `NASS.raster(paket.nass.flaechen)` und `STARKREGEN.tiefe(K, x, y)` → 0 … 6.
- An vier Parks gemessen: 98,6 bis 99,9 % der Stellen behalten ihre Tiefe, 0,1 bis 0,9 kB gepackt im Link, 10 bis 40 ms.

## Schutzgebiete: wo man vor dem Bauen fragen muss

Schritt 3 sagt unter „Das habe ich gefunden“ in einer Zeile, ob das Grundstück in einem Schutzgebiet liegt, ein Klick sagt, was das heißt. Im 3D-Garten meldet sich der Berater, sobald etwas geplant wird, wofür man dort fragen muss. Die Gebiete der Natur stehen in der [Vektorkarte des Bundes](https://basemap.de), die der Planer ohnehin lädt (Ebene `Grenze_Flaeche`, CC BY 4.0), die des Wassers in der [Karte der Bundesanstalt für Gewässerkunde](https://geoportal.bafg.de) (BfG, CC BY 4.0, „WasserBLIcK/BfG und zuständige Behörden der Länder“). Was dort fehlt, kommt aus drei weiteren Diensten, siehe [Fünf Karten](#fünf-karten-und-wer-was-kennt).

| Datei | Was |
|---|---|
| `karte/bundkachel.js` `BUNDKACHEL` | eine Ebene einer Kachel dieser Karte, auch für die amtlichen Hauspunkte |
| `karte/bundwasser.js` `BUNDWASSER` | Überschwemmungs-, Wasserschutz- und Heilquellenschutzgebiete von der BfG, in BW von der LUBW, in BY zum Teil vom LfU, als Raster über dem Grundstück |
| `karte/bundnatur.js` `BUNDNATUR` | Landschaftsschutzgebiete vom Bundesamt für Naturschutz (BfN), für die elf Länder, die sie nicht in die Vektorkarte geben |
| `karte/schutz.js` `SCHUTZ` | holt die Gebiete aus allen Karten, misst, wie viel des Grundstücks dazugehört, Feld fürs Paket, Sätze für Schritt 3 |
| `karte/anteil.js` `ANTEIL` | welcher Teil des Grundstücks in einer Fläche liegt: Raster und Anteil; `stueck` schneidet einen genau bekannten Umriss zu, `wo` macht aus dem Raster Flächen mit geraden Kanten |
| `karte/schutz_bild.js` `SCHUTZBILD` | Schicht auf der Karte in Schritt 3: die Linie, und schraffiert, was dazugehört, solange der Text dazu offen ist |
| `welt/schutz_rein.js` `SCHUTZREIN` | Hinweise des Beraters, Linie im Plan (rein) |
| `welt/schutz.js` `SCHUTZWELT` | hängt beides in den 3D-Garten |

- **Welche:** Naturschutzgebiet, Nationalpark, Kern- und Pflegezone eines Biosphärenreservats, Naturdenkmal, geschützter Landschaftsbestandteil (`warn`: dort ist verboten, was das Gebiet verändert), Landschaftsschutz-, FFH- und Vogelschutzgebiet (`hint`: fragen), Wasserschutzgebiet (Zone I und II `warn`, III und unbekannt `hint`), Heilquellenschutzgebiet (`hint`), Überschwemmungsgebiet (`warn`, eigener Hinweis `hochwasser`). Naturparks und die Entwicklungszone verlangen von einem Garten nichts und bleiben weg.
- **Wofür:** im Landschaftsschutzgebiet Bauten, Zäune, Teiche und Erdarbeiten, nicht Beet, Bank oder Hecke. Im Wasserschutzgebiet Bauten, Brunnen, Toiletten; so steht es im [Merkblatt für Kleingärten in Berlin](https://www.berlin.de/sen/uvk/_assets/umwelt/wasser-und-geologie/publikationen-und-merkblaetter/merkblatt-kga-in-wsg.pdf) (Zone III: Gartenbrunnen beantragen, keine Chemietoilette; Zone II: neue Brunnen und Lauben verboten). Im Überschwemmungsgebiet Bauten, Mauern, Zäune, Hecken, Teiche und Erdarbeiten: verboten, die Wasserbehörde kann es erlauben (§ 78 Abs. 4 und 5, [§ 78a](https://www.gesetze-im-internet.de/whg_2009/__78a.html) Abs. 1 und 2 WHG). Vorläufig gesicherte Gebiete gelten wie festgesetzte (§ 78 Abs. 8, § 78a Abs. 6).
- **Nur ein Rahmen:** Die Gesetze (§§ 23 bis 33 BNatSchG, § 52 WHG) überlassen das Genaue der Verordnung jedes Gebiets. Darum heißt es „oft eine Erlaubnis“ und „frag“, nie „erlaubt“.
- **Nur ein Teil des Grundstücks:** Dann zeigen das Luftbild in Schritt 3 und der Plan die Linie, der Hinweis gilt nur für das, was dort steht, und der Platz-Finder färbt diesen Teil gelb. Bis 3 m entlang der Grenze gilt als Ungenauigkeit.
- **Genau:** 3.000 Stellen 2 bis 60 m neben den Rändern der Berliner Gebiete, verglichen mit dem Dienst des Landes (28.12.2026): innerhalb Berlins 6 anders, schon 2 m neben der Linie so gut wie 60 m daneben.

### Fünf Karten, und wer was kennt

| Karte | Kennt | Fragen |
|---|---|---|
| Vektorkarte des BKG | Naturschutzgebiete, Nationalparks, FFH und Vogelschutz überall; Landschaftsschutzgebiete nur in BB, BE, HH, SN, ST; Wasserschutzgebiete mit Zone nur in BE und HH (nachgesehen in allen Ländern, 28.12.2026) | eine Kachel |
| BfN | Landschaftsschutzgebiete aller Länder; gefragt nur in den elf anderen | `BUNDNATUR` |
| BfG | Überschwemmungsgebiete außer BW und BY, Wasserschutz- und Heilquellenschutzgebiete außer BW | `BUNDWASSER` |
| LUBW (nur BW) | Überschwemmungsgebiete, auch was ein Hochwasser alle hundert Jahre erreicht: Das gilt dort ohne eigene Verordnung als festgesetzt ([§ 65 Wassergesetz](https://www.hochwasser.baden-wuerttemberg.de/documents/20122/39136/Bauen-in-Ueberschwemmungs-und-Risikogebieten.pdf)). Wasserschutzgebiete mit Zone, nur festgesetzte und vorläufig angeordnete | wie BfG, zwei Karten |
| LfU (nur BY) | festgesetzte und vorläufig gesicherte Überschwemmungsgebiete, nur als Bild | ein Bild |

`paket.schutz.fehlt` sagt, was für dieses Grundstück niemand wusste, weil es keine Karte hat (Heilquellen in BW) oder ein Dienst gerade nicht geantwortet hat. Fehlen die Landschaftsschutzgebiete, steht im Hinweis zur Baugenehmigung, dass man auch danach fragen soll. BfN, LUBW und LfU antworten nur einem Browser zu Hause, nicht dem Container und nicht GitHub ([Was nur von zu Hause antwortet](#was-nur-von-zu-hause-antwortet)): Die Tests bauen ihre Antworten nach, in der Form, die die Probeseite am 28.12.2026 mitgebracht hat (`planer_karte_bfn.mjs`, `planer_karte_bfg.mjs`).

**Landschaftsschutzgebiete vom BfN:** Zwei Fragen zugleich. Der WFS gibt die Umrisse, die das Grundstück berühren (GeoJSON in EPSG:25832, meist einige Dutzend kB, die größten ein bis zwei MB), der WMS sagt in 0,2 s, was in der Mitte des Grundstücks liegt. Kommen die Umrisse nicht rechtzeitig, gilt das für das ganze Grundstück. Laut Dienst „nicht für Planungszwecke geeignet“: Liegt nur ein Teil darin, sagt Schritt 3, dass die Grenze einige Meter anders liegen kann.

**Überschwemmungsgebiete vom LfU:** Der Dienst schraffiert sie (`festsetzung` gekreuzt, `sicherung` einfach, [eine Farbe](https://umweltatlas.bayern.de/arcgis/rest/services/wasser/naturgefahren_ftz/MapServer/layers)), nur jedes fünfte Pixel ist bemalt. `BUNDWASSER` holt das Bild doppelt so fein wie das Raster und schließt Lücken bis 16 Pixel, das sind 4 m.

**Die Karte des Wassers** (28.12.2026 nachgemessen):

- **Fragen:** erst `identify` (Ebenen 1 Wasserschutz, 2 Heilquellen, 15 Überschwemmung; Namen und Nummern, unter 1 kB), dann nur für gefundene Gebiete je ein kleines Bild in der Größe des Rasters (`export` mit `dynamicLayers`). `query` ist abgeschaltet, die Umrisse selbst wären bis zu 8 MB groß (Elbe).
- **Dauer:** meist 0,3 bis 1,6 s, einmal 34 s. Darum zeigt Schritt 3 die Gebiete der Natur sofort und wartet auf das Wasser höchstens 12 s.
- **Genau:** Die Linien folgen der Höhenlinie des Geländes in der Hälfte der Fälle auf 1 bis 2 m. 80 % liegen innerhalb von 1,0 m (Köln), 1,4 (Dessau), 2,2 (Kassel), 3,0 (Jena), 5,0 (Weimar), 6,4 (Dresden), 13,4 m (Dömitz, hinter Deichen).
- **Zonen:** Die Karte der BfG nennt keine. In SN und MV stehen sie in der Nummer des Gebiets (`…_II-01`, `…_3b`), sonst sagt Schritt 3, dass die Karte die Zone nicht weiß. In BE und HH gelten die Gebiete der Vektorkarte, die ihre Zone kennen, in BW nennt die LUBW sie („Zone I und II bzw. IIA“ → II, „Zone IIIB“ → III b).
- **Namen** kommen, wie die Länder sie liefern: doppelt kodierte Umlaute, nur Großbuchstaben, „WSG“ davor, Abkürzungen. `BUNDWASSER` macht sie lesbar. Aufgehobene, abgelaufene und erst geplante Gebiete (steht im Namen) bleiben weg.
- Starkregen und Überschwemmungsgebiet sind zweierlei: Das eine ist Regen, der nicht abfließt (`nass`), das andere der Fluss.

### Im Paket: `schutz`

```js
paket.schutz = { stand: '2026-12-28', gebiete: [{ art: 'lsg', name: 'Ilmaue', anteil: 0.38, flaechen: [{ umriss: [[x, y], …], loecher: […] }] }, { art: 'wsg', name: 'Kladow', zone: 'III a', anteil: 1 }], fehlt: ['lsg'] };
```

`art`: `nsg np br nd glb lsg ffh spa usg wsg hqs`, das Strengste zuerst; `SCHUTZ.WASSER` sind die drei letzten, die gehören der Wasserbehörde. `fehlt`: Arten, von denen hier niemand etwas wusste (fehlt das Feld selbst, gilt `SCHUTZ.fehlt(land)`). `flaechen` nur, wenn `anteil` unter 1 liegt, in Metern wie bei `nass`. Leere Liste: gefragt, keins bekannt. Kein Feld: nicht gefragt (Ausland, Dienst aus, älterer Garten). Lesen immer über `SCHUTZ.lies(paket.schutz)`: Eine Datei kann alles enthalten.

## Bebauungsplan: gilt einer, und wo steht er?

Hat die Gemeinde einen Bebauungsplan gemacht, entscheidet er, wo Haus und Hütte stehen dürfen und was gepflanzt werden muss. Schritt 3 nennt ihn unter den Schutzgebieten, mit Jahr und Link zum Plan. Im 3D-Garten zeigt der Plan seine Linie, und der Berater erinnert einmal daran, sobald etwas gebaut wird, mit Link zum Plan (`link` am Hinweis, `GBREGELN.mehr`). In Berlin, Brandenburg, Hamburg, Mecklenburg-Vorpommern und Nordrhein-Westfalen.

| Datei | Was |
|---|---|
| `karte/bplan.js` `BPLAN` | fragt den Dienst des Landes (`DIENST`: ein Eintrag je Land), Feld fürs Paket, Worte und Links |
| `karte/gml.js` `GML` | liest Flächen und Felder aus GML (Hamburgs Pläne, Flurstücke vieler Länder) |
| `welt/schutz_rein.js` `SCHUTZREIN.plan` | der eine Hinweis des Beraters |
| `welt/schutz.js`, `karte/schutz_bild.js` | Linie im Plan, Linie und Schraffur auf dem Foto, zusammen mit den Schutzgebieten |

| Land | Dienst | Lizenz | Link führt zu |
|---|---|---|---|
| BE | `gdi.berlin.de/services/wfs/bplan`, `b_bp_fs` (2.852 geltende), `a_bp_iv` (1.198 in Arbeit) | dl-de/zero-2-0 | Plan und Begründung als PDF |
| MV | `www.geodaten-mv.de/dienste/bauleitplan_wfs`, `sm:B_Plan_wfs` | dl-de/by-2-0, „Land Mecklenburg-Vorpommern“ | Seite des Plans im Bauportal |
| NW | `ogc-api.nrw.de/inspire-lu-bplan/v1`, `spatialplan` (JSON-Seiten in Grad); [freiwillig gemeldet, darum lückenhaft](https://ckan-open-nrw.nrw.de/id/dataset/ccd26dd4-239b-4ac5-be56-dccb5babd24f) | dl-de/by-2-0, [„Land NRW, Abrufdatum“](https://inspire-geoportal.ec.europa.eu/srv/api/records/b9e45388-b761-497f-9fa6-a02a76bc9376/formatters/xml) | Plan (und Text) bei der Stadt |
| BB | `plis-bb.de/…/bebauungsplaene_rechtswirksam_wfs/wfs`, `bp_rechtswirksam_flaechen` | [dl-de/by-2-0, „GL Berlin-Brandenburg“](https://gdk.gdi-de.org/geonetwork/srv/api/records/00e2a688-dadc-4043-acc9-502be162170f) | – |
| HH | `geodienste.hamburg.de/HH_WFS_Bebauungsplaene`, `hh_hh_festgestellt` (nur GML) | dl-de/by-2-0, „Freie und Hansestadt Hamburg, Behörde für Stadtentwicklung und Wohnen“ | Plan und Begründung als PDF |

- **Nur der Umriss ist bekannt.** Was der Plan festlegt, steht in keinem Dienst. Darum heißt es überall „kann festlegen“ und „steht im Plan“, nie, was gebaut werden darf. Der Platz-Finder färbt deshalb auch nichts (der Hinweis kommt ohne Ort genauso).
- **Welche:** höchstens vier. Erst die, die gelten, der mit dem größten Teil des Grundstücks zuerst, dann die in Arbeit (solange einer entsteht, kann das Bauamt Vorhaben zurückstellen, § 15 BauGB). In Arbeit zählt nur, was in den letzten 15 Jahren begonnen wurde: In Berlin sind 697 von 1.198 älter, die ältesten von 1965. Aufgehobene (MV: `rechtsstand` ab 5000) bleiben weg. Auch Satzungen nach §§ 34 und 35 BauGB stehen in der Liste von MV, sie haben eigene Sätze.
- **Mehrere Pläne:** Die Liste nennt jeden. Zeigt die Maus auf einen, ist auf dem Foto schraffiert, wo er gilt.
- **Genau:** Der Umriss kommt als Linie, nicht als Raster. Am Mauerpark in Berlin liegt sie auf dem Foto genau am Rand des Wegs.
- **Dauer:** 0,7 bis 1,2 s je Grundstück (28.12.2026).
- **Namen in MV** sind zusammengesetzt aus Gemeinde, Nummer und Name, manches doppelt; `lies` räumt auf. In BB stehen Nummer und Name in einem Feld (`Nr. 1 "Neuer Markt/Plantage"`), in NW wiederholt der Titel oft die Nummer.
- **NW, BB und HH antworten nur zu Hause.** Gebaut sind sie nach den Antworten der Probeseite vom 28.12.2026, geprüft mit erfundenen Plänen in genau dieser Form. Was dort nicht zu sehen war: die Nummern der Planarten in NW stammen aus dem Standard XPlanung (`BP_PlanArt`, `BP_Rechtsstand`), Hamburgs Pläne in Arbeit (`prosin_imverfahren`) fehlen, weil ihre Felder unbekannt sind.
- **Alte Pläne in Hamburg** gelten weiter: Baustufen-, Teilbebauungs- und Fluchtlinienpläne als einfache Bebauungspläne, Durchführungspläne als qualifizierte ([Bauprüfdienst „Altes Planrecht“](https://epub.sub.uni-hamburg.de/epub/volltexte/2016/61151/pdf/bpd_altes_planrecht.pdf)). Sie behalten ihren eigenen Namen.
- **Wohin ein Link führt:** Die Rechner der Ämter stehen in `AMT`. In NW liegt jeder Plan bei seiner Stadt, also irgendwo; dann steht der Name des Rechners neben dem Link („Plan ansehen (stadt-muster.de)“). Das gilt auch für Pakete aus fremden Dateien. Alles außer `http(s)` mit einem richtigen Rechnernamen wirft `lies` weg.
- **Die anderen Länder** stehen unter [Was nur von zu Hause antwortet](#was-nur-von-zu-hause-antwortet). Kommt eines dazu: Eintrag in `DIENST`, die Rechner der Links in `AMT`. BW und SH liefern den Standard XPlanung, HB nur Text zu einem Punkt.

### Im Paket: `bplan`

```js
paket.bplan = { stand: '2026-12-28', plaene: [{ art: 'voll', nr: '3-64', jahr: 2023, anteil: 0.34, flaechen: [{ umriss: [[x, y], …] }], plan: 'https://…pdf', text: 'https://…pdf', gruende: 'https://…pdf' }, { art: '', nr: '4-61', jahr: 2024, neu: true, anteil: 1 }] };
```

`art`: `voll`, `einfach` (regelt nur einen Teil), `vorhaben`, `innen`, `aussen`, `vorschrift`, leer: nicht genannt. `neu`: in Arbeit, `jahr` ist dann das Jahr des Beginns. `flaechen` nur, wenn `anteil` unter 1 liegt. Leere Liste: gefragt, keiner bekannt. Kein Feld: Das Land hat keinen solchen Dienst, oder er hat nicht geantwortet. Lesen immer über `BPLAN.lies`.

## Bäume, Hecken und Schuppen: amtliche Höhen

Fünf Länder verschenken, wie hoch alles über dem Boden steht. Schritt 3 liest daraus Bäume (auch kahle), Hecken und Schuppen, mit gemessener Höhe. Ohne KI-Modell: Eine Krone ist ein Hügel, durch dessen kahle Zweige ein Teil der Laserpunkte fällt; ein Dach ist glatt und hat Wände; eine Hecke ist ein Band.

| Datei | Was |
|---|---|
| `karte/oberflaeche.js` `OBERFLAECHE` | ein Eintrag je Land; holt ein Stück als Raster `R`, dazu wahre Höhen einzelner Punkte und den Tag des Fluges |
| `karte/wipfel.js` `WIPFEL` | Bäume und Schuppen darin (rein) |
| `karte/streifen.js` `STREIFEN` | Hecken als Linien (rein) |
| `karte/hochfund.js` `HOCHFUND` | legt diese Funde mit denen des Fotos zusammen; hängt über `planer/weiter.js` in `baeume/funde.js` |

| Land | Woher | Zelle | Lizenz |
|---|---|---|---|
| SN | Laser, `wms_geosn_hoehe`, nur als Farbbild von −1,5 bis 15 m; was höher ist, wird an einzelnen Punkten gefragt | 25 cm | dl-de/by-2-0 |
| BB, BE | aus Luftbildern berechnet, `bdom_wcs` minus `dgm_wcs` | 1 m | dl-de/by-2-0 |
| MV | aus Luftbildern berechnet, `ndom_wcs` | 1 m | CC BY 4.0 |
| NW | Laser, `wcs_nw_dom` minus `wcs_nw_dgm` (32-Bit-Zahlen, das Gelände LZW-gepackt); nur Bäume | 1 m | dl-de/zero-2-0 |

Andere Länder (28.12.2026): ST hat einen Laser-Dienst (WCS, 1 m), er antwortet fremden Seiten aber nicht (403). HE schließt Maschinen aus. BW gibt nur 5 m heraus. BY, HB, HH, NI, RP, SH, SL, TH bieten nur große Dateien zum Herunterladen. Das bundesweite Modell (DigiZ-DE) ist Bundesbehörden vorbehalten.

- **Was zählt mehr?** Laser: Sein Baum ersetzt den des Fotos, und wo er nichts über 30 cm sieht, fällt der Fund des Fotos weg (es war ein Schatten oder dunkler Rasen). Aus Luftbildern berechnet: Kahle Bäume fehlen dort meist, darum macht ein Hügel einen Fund nur sicherer, und von gemessener und geschätzter Höhe gilt die größere.
- **Im Paket:** `quelle: 'hoehen'`, `gemessen: 2024` (Laser, Jahr), `true` (Laser, Jahr unbekannt) oder `'bild'` (berechnet); `geschaetzt: true` heißt nicht gemessen. Auch ein Fund des Fotos kann eine gemessene Höhe tragen. Der Dienst steht mit Lizenz und Flugtag in `quellen`.
- **Alles bleibt ein Vorschlag:** Unter `sicher` 0,5 steht ein Fragezeichen daran, ein Klick bestätigt oder entfernt.
- **Laser in Metern (NW):** Kleine Kronen fehlen, darum bleibt hier auch ein unsicherer Fund des Fotos stehen, wenn dort etwas über 1,5 m hoch ist. Zeigen mehr als 6 % der Zellen in Kronen den Boden, schließt `wipfel.js` diese Lücken zuerst.

**Wie gut** (17 öffentliche Parks, Gärten und Friedhöfe in Sachsen):

- Die Suche im Foto allein kannte 9 von 270 Bäumen, die der Laser zeigt.
- Erfundene Bäume: Kronen von 2,4 bis 16 m auf 10 cm genau, Höhe auf 10 cm; Nadelbäume 40 cm zu schmal, 50 cm zu niedrig.
- Bäume über 15 m enden im Farbbild alle auf derselben Ebene. Das amtliche Schattenbild (`relief_dom`) sagt, wo eine Krone aufhört. Geprüft mit künstlich auf 7 und 10 m gekappten Höhen: 88 % der Bäume gefunden (ohne 78 %), 89 % der Funde richtig (ohne 86 %).
- Höhe über 15 m: fünf Fragen je Baum, nahe am Gipfel und nur, wo auch die Nachbarzellen hoch sind. Im Schnitt 1 m zu niedrig, schlimmstens 5 m (der höchste Zweig wird verfehlt). Beim Nachbarn zwei Fragen, bei mehr als sechs hohen Bäumen drei oder vier.
- Laser in Metern (Sachsens Daten vergröbert, 178 Bäume): 65 % gefunden, 72 % der Funde richtig, Kronen im Schnitt 70 bis 80 cm zu breit; Hecken und Schuppen gar nicht. Zeigt eine Zelle nicht den höchsten, sondern irgendeinen Treffer: 60 und 56 %. Die Seite kann NW nur zu Hause fragen; hier beantworten erfundene Dateien in genau der Form des Dienstes die Prüfung.
- Aus Luftbildern berechnet, gegen das Baumkataster von Berlin: 6 bis 37 % der Bäume, Höhe im Mittel 3,5 m daneben.

**Dauer:** Schritt 3 braucht damit 2,3 bis 4,2 s (ohne 2,2 s), 60 bis 150 kB und 0,1 bis 0,6 s Rechnen, einmal je Garten. Antwortet der Dienst nicht, geht es nach 8 s ohne ihn weiter.

**Was fehlt oder täuscht:** Kronen unter etwa 1,6 m; Zäune, Mauern und niedrige Hecken unter 60 cm (ein halber Meter breit sehen sie gleich aus, darum absichtlich weggelassen); Autos, Holzstapel und Gartenmöbel können wie eine kurze Hecke oder ein Schuppen aussehen; was seit dem Flug gepflanzt oder gefällt wurde.

**Fallen**

- **Sachsen nur in EPSG:25833 fragen.** In Web-Mercator verschiebt der Dienst sein Bild um bis zu drei Zellen, dazu bleiben Randzellen schwarz. Bild und Punktantwort passten dann nicht zusammen, und Höhen fielen in kahlen Kronen im Schnitt 6 m zu niedrig aus.
- Eine Punktfrage gehört in die **Mitte der Zelle** des Dienstes. Einen Zentimeter neben der Kante antwortet die Nachbarzelle, und in einer kahlen Krone liegt dort oft eine Lücke.
- BB, BE und MV haben diesen Versatz nicht (nachgemessen: 0,00 m Unterschied).
- Die Pixel am Ende einer Rasterzeile sind keine Nachbarn der nächsten.
- Die Probeseite `probe/baeume.html` hat eine einfachere Karte als die echte Seite. Dass sich in Schritt 3 nichts anklicken ließ, fiel dort nicht auf; `planer_karte` prüft es jetzt auf der echten Karte.

Prüfungen: `planer_karte_oberflaeche`, `planer_karte_wipfel`, `planer_karte_hochfund` (Einheiten; `planer_karte_boden.mjs` baut erfundenes Gelände, wie der Laser es sieht) und `planer_karte_hoehen` im Browser.

## Türen: wo es ins Haus und in den Garten geht

Von oben sieht niemand, wo die Terrassentür ist, und mit ihr beginnt jeder Garten. Das 3D-Haus schätzt sie (`bau/bau_wand_plan.js`). In Schritt 3 stehen die Türen des eigenen Hauses als Zeichen auf dem Foto: weiß gestrichelt mit „?“ ist geschätzt, gelb hat jemand gesetzt.

- **Ziehen** geht an den Wänden entlang, auch um die Ecke. Eine Wand, an der ein Nachbarhaus steht, nimmt keine Tür. **Ein Klick auf eine Wand** fragt, welche Tür dort ist, **ein Klick auf ein Zeichen** bietet „Stimmt“, eine andere Art und „Entfernen“. Enter, Entf und Esc gelten für die offene Auswahl. Rückgängig nimmt jede dieser Änderungen zurück.
- **Das 3D-Haus hat das letzte Wort.** Jede Stelle wird dort erst probiert (`TUERENREIN.versuch`, das grobe Haus, etwa 1 ms). Ist unter der Traufe kein Platz oder ginge dabei eine andere Tür verloren, bleibt das Zeichen am letzten guten Ort. Es steht also immer genau da, wo der Garten die Tür hat.
- **Im Paket** steht, was jemand gesagt hat: `bestand[haus].tueren = [{ x, y, art }]`, x, y an der Wand. Eine Art, die dort steht, schätzt 3D nicht mehr, jede andere schon. `{ …, weg: true }`: Diese Tür gibt es nicht. „Stimmt“ ändert am Haus nichts (Einheitentest an 120 erfundenen Häusern jeder Art, eben und am Hang).
- **Geschätzte Türen gehen mit in den Garten**, als `{ …, geschaetzt: true }` (`TUEREN.gemerkt`, nur bei Häusern der offenen Karte). Dort bekommt das Haus sein amtliches Dach (`daten/frisch.js`), und nach dem würde neu geschätzt: Bei 52 von 191 echten Häusern stand die Terrassentür dann an einer anderen Stelle als auf der Karte, so noch bei 4. Wer in Schritt 3 zurückkommt, findet sie wieder geschätzt. Kommt ein Haus amtlich in mehreren Teilen, gehört jede Tür zum nächsten davon, und die anderen schätzen keine dieser Art.
- Ein Wohnhaus hat eine Haustür, eine neue ersetzt die alte. Garagen und Scheunen haben Tore. Die Tür eines Schuppens zeigt sich, wenn er ausgewählt ist, und wandert mit ihm.
- „Wo gehst du in den Garten?“ steht in der Tafel, bis jemand geantwortet hat. Wer nichts sagt, bekommt wie bisher die geschätzte Tür.

| Datei | Was |
|---|---|
| `karte/tueren_rein.js` `TUERENREIN` | rein: Wände, Platz an der Wand, Zeichen aus den Türen des 3D-Hauses, Liste nach Ziehen, Setzen, Entfernen |
| `karte/tueren.js` `TUEREN` | Zeichen, Ziehen, die kleine Auswahl, die Frage in der Tafel |
| `baeume/funde.js`, `funde_rein.js` | geben Maus, Finger und Tasten weiter; `Z.tueren` schreibt ins Paket, Türen wandern mit ihrem Haus |

**Fallen:** Führt am Hang eine Treppe an der Wand entlang, nennt `daten.tueren` in x, y ihren Fuß, bis zu 4 m neben der Tür. Die Tür selbst steht in `an`. Eine Nebentür am Haus wird gebaut wie die Haustür (`tuer`): Welche es ist, weiß nur das Paket.

Prüfungen: `planer_karte_tueren` (Teile `hand`, `finger`, `garten`; Probe `probe/karte_tueren.html`), `planer_karte_tueren.test.mjs`.

## Tor: wo man hereinkommt

Am Tor beginnt der Rundgang, dort bleiben Hecke und Zaun offen (in der Lücke steht ein offenes Tor, `bau3d.md`), und von dort führen Vorlagen ihre Wege. Bestimmt wird es in dieser Reihenfolge (`grund_ort.js` `torVon`):

1. das Tor eines Zauns (`zaun.tor`, Meter entlang der Linie),
2. `tor` im Paket,
3. wo ein Weg des Gartens an die Grenze stößt,
4. die Stelle der Grenze, die dem nächsten Weg oder der Straße am nächsten liegt.

### Im Paket: `tor`

`tor: [x, y]`, freiwillig, in Metern wie die Grenze. Gemeint ist die nächste Stelle der Grenze. Liegt der Punkt mehr als 2 m neben ihr, lässt `GRUND.lies` ihn weg. Er übersteht Speichern, Teilen und „Grenze ändern“; verläuft die neue Grenze dort nicht mehr, fällt er weg und Regel 3 oder 4 gilt. Ohne das Feld ist jeder Garten Zahl für Zahl derselbe (Prüfsumme über die vier Beispiele im Test).

Gesetzt wird es bisher nur in einer Anlage von Schrebergärten (`karte/schreber_tor.js`, siehe `schreber.md`, „Das Tor“). Prüfung: `viz3/test/unit/schreber_tor.test.mjs`.

## Boden: die Bodenkarte des Bundes

Welcher Boden es ist, sagt die [Bodenübersichtskarte 1 : 200 000](https://services.bgr.de/arcgis/rest/services/boden/buek200/MapServer) der BGR (GeoNutzV, „BÜK200, © BGR, Hannover, 2018“). Sie ersetzt den Vorschlag von SoilGrids, dessen Dienst Pause macht; `BODEN.vorschlag` (`klima/boden.js`) fragt der Reihe nach: Bodenkarte, dann SoilGrids. Schritt 3 legt die Antwort ins Paket. Ein Garten von früher ohne Boden fragt, sobald sein Pflanzenregal aufgeht; das bleibt nur im Speicher. Die drei Fragen (Fingerprobe) gehen immer vor.

- **`karte/bodenkarte.js` `BODENKARTE`** liest den Code der Legende, das Häufigste steht vorn: `05A ABn, GG-AB: fo-eu,et//ff-eks` heißt Vega, darin kalkhaltiger Schluff oder Ton (`fo-` vom Fluss abgelagert), tief darunter Kies. Buchstaben: `s` Sand, `l` Lehm, `u` Schluff, `t` Ton, `ö` Löss, `H` Torf, `e` kalkhaltig, `n z k w v x` Steine; in Klammern nur ein wenig davon. Bei zwei Buchstaben steht das Hauptwort hinten (`sl` sandiger Lehm).
- **Paket:** `boden: { art: 'sand' | 'lehm' | 'schluff' | 'ton' | 'moor', ph: null, quelle: 'Bodenkarte', kalk?, stein?, nass?: 'grund' | 'stau' }`. `grund`: Gley, Marsch, Moor (Grundwasser hoch), `stau`: Pseudogley. Eine Spur davon („Gley-Braunerde“) zählt nicht. Die Karte nennt keinen pH-Wert, also steht dort keiner.
- **Pflanzen** (`klima/passt.js`): Auf nassem Boden warnt das Urteil nur bei denen, die es trocken wollen (Lavendel, Thymian, 28 von 197), Sumpfpflanzen passen dort ohne Weiteres, alle übrigen bekommen den Satz mit der Senke. Kalk zählt bei Arten, die höchstens pH 6,5 vertragen (Heidelbeere, Himbeere).
- **Genau:** Sie gilt für die Gegend. An 24 Parks nannte sie bei 21 einen Boden, nur mitten in Kiel, Trier und Würzburg nicht (aufgefüllt). An 77 zufälligen Stellen im Land verglichen mit der Karte der gemessenen Oberböden (1 : 1 000 000, dieselbe Behörde): Sand gegen Lehm oder Schluff gegen Ton stimmt in 4 von 5 Fällen überein; Lehm und Schluff verwechseln sie öfter, für die Pflanzen ist das fast dasselbe.
- Gefragt wird mit drei Nachkommastellen (etwa 100 m), 1 kB, 0,5 bis 1,2 s.

## Dachfarben: rot, wo es rot ist

Wie ein Haus aussieht, wird ausgelost, so wie es im Land üblich ist (`bau/bau_look.js`). Für die Dächer war das kaum besser als eine Münze: Von 1.242 schrägen Dächern in elf Städten, deren Farbe in OpenStreetMap steht, traf das Los bei 57 von 100 die richtige (rot oder grau). Das Luftbild trifft 88; der Rest ist meist braun, oder die Notiz stimmt nicht (in Heidelberg waren es so viele, dass die Stadt nicht mitzählt).

| Datei | Was |
|---|---|
| `welt/dachfarbe.js` `DACHFARBE` | `hole` holt das Foto, `lege` liest daraus die Farbe jedes schrägen Dachs (rein) |
| `planer/laden.js` | fragt nach dem Foto, sobald das Paket da ist, und wartet höchstens 5 s darauf (die echten Dachformen dürfen 6 s brauchen) |
| `welt/luftboden.js` | nimmt dasselbe Foto als Boden (`window.GP_UMLAND`): eine Anfrage für beides |
| `bau/bau_look.js` | `haus.dachfarbe` geht vor dem Los, bei Ziegel und Schiefer. Pappe, Blech, Glas und Flachdächer bleiben |
| `bau/bau_dach_haut.js` `ziegelgrau` | graue Ziegel: das Foto der roten ohne dessen Rosa und Blau. Im Mittel ist der Ton derselbe, an der Grenze springt also nichts um |

- **Ein Dach** ist der Mittelwert (Median) der helleren Hälfte seiner sonnigsten Seite, 60 cm vom Rand weg, ohne Laub. Eine Seite, die zu mehr als der Hälfte unter einem Baum liegt, zählt nicht. Bläuliches Dunkel sind Solarplatten: Dann sagt die andere Seite, welche Ziegel es sind.
- **Gemessen am Grau des Ortes:** den Straßen in der Sonne, ohne Ränder und Laub. So zählen weder Kamera noch Licht. Ohne Straße nimmt es, was sonst grau ist.
- **Immer eine Farbe, die es als Dach gibt:** Das Ergebnis liegt in einem Fächer von Anthrazit über Braun bis Ziegelrot (`FAECHER`), Rosa oder Blau kann nicht herauskommen.
- **Im Schatten oder unter Bäumen** bekommt es die Farbe des nächsten Dachs, das man gut sieht, höchstens 60 m weit (`dachfarbeGeschaetzt: true`). Gibt es keins, entscheidet wie bisher das Los.
- **Nichts davon wird gespeichert.** Die Farben entstehen bei jedem Öffnen neu, im Speicher der Seite. Alte Gärten und Links haben sie also auch; Regal, Datei und Link kennen sie nicht. In „Quellen“ steht „Dachfarben“ mit dem Land.
- Dauer: 60 bis 240 ms Rechnen, das Foto wiegt etwa 0,4 MB und braucht 1 bis 2 s, neben den Dachformen (3,8 MB). In erfundenen Gärten und im Ausland wird nicht gefragt.

Prüfungen: `planer_karte_dachfarbe` (Einheiten, gemalte Fotos), `planer_karte_3d:dach` im Browser.

### Die Dachformen sind schon da, wenn der Garten aufgeht

Die echten Dächer (LoD2, 2 bis 5 MB) dürfen nicht gespeichert werden und kommen bei jedem Öffnen neu (`daten/frisch.js`). Der Dienst erlaubt dem Browser aber, die Dateien einen Tag zu behalten. Darum holt Schritt 3 sie schon vorab, genau dieselben Adressen (`FRISCH.voraus`, gerufen aus `planer/weiter.js`): erst wenn Karte und Luftbild stehen, mit niedrigem Vorrang, einmal je Ort, und nicht mehr, sobald jemand den Schritt verlässt oder Daten sparen will. Gelesen und behalten wird davon nichts.

Nachgemessen mit dem echten Dienst (Weimar, 28.12.2026, 3,8 MB in fünf Dateien): Schritt 3 stand nach 2,3 s, die Dateien waren 8,2 s nach dem Klick da. Im Garten kamen alle fünf aus dem Browser, in 0,00 bis 0,02 s statt 2,9 bis 3,6 s. Prüfung: `planer_karte_dachform`.

Seit 1.1.2027 kommen mit ihnen das Luftbild des Umlands und die gemessenen Höhen, 1 MB. Deren Dienste lassen den Browser nichts behalten, darum liegen sie in einem eigenen Lager (`daten/dienstlager.js`), auch für das nächste Öffnen: `docs/planer/tempo.md`, „Vom Klick bis zum ersten Bild“.

## Steckbrief: alles Bekannte auf einem Blatt

Was Ämter, Karten und Gesetze über das Grundstück sagen, steht im Planer an vielen Stellen. `karte/steckbrief.js` `STECKBRIEF` sammelt es zu Zeilen, ohne Seite und ohne eigene Anfragen; der gedruckte Gartenplan setzt sie (`welt/papier_ort.js`, Blatt „Das Grundstück“).

```js
STECKBRIEF.blatt(paket, { klima: STANDORT.klima(), boden: STANDORT.boden() })
// → [{ id, titel, zeilen: [{ was, text, art, quelle?, links?: [{ wort, link, wo }] }] }]
STECKBRIEF.ART[art]   // „amtlich“, „gemessen“, „berechnet“, „geschätzt“, „Gesetz“, „nachfragen“
```

| Teil (`STECKBRIEF.TEILE`) | Woraus |
|---|---|
| `grund` Lage und Größe | Grenze, Herkunft der Grenze, Gelände (Ebene, die am besten passt), Häuser, Terrassentür |
| `bestand` Was heute da ist | Bäume, Sträucher, Hecken, Zäune; „gemessen“ nur, wenn alle aus den Höhen der Länder sind |
| `wetter` Klima | `KLIMA.saetze`; Sonnenstand am Mittag aus der Breite |
| `boden` Boden und Wasser | Bodenart, Nässe, Starkregen, Überschwemmungsgebiet, Gewässer bis 50 m |
| `gilt` Was hier gilt | Bebauungspläne, Schutzgebiete, was ohne Genehmigung geht (`RECHT.frei`), Hecken schneiden, Gewässerrand |
| `abstand` Abstand zur Grenze | `RECHT`: Pflanzen, Garage und Gartenhaus, andere Gebäude |
| `offen` Was keine Karte weiß | alles ohne Antwort, mit dem Amt, bei dem man fragt |

- **Eine Zeile:** `was` höchstens 24 Zeichen, ohne Doppelpunkt. `text` in ganzen Sätzen, das Ergebnis zuerst. Fehlt etwas im Paket, fehlt die Zeile; ohne Antwort steht sie nur unter `offen`. Im Ausland fällt weg, was nur für Deutschland gilt.
- **Grenzabstände** kommen aus den Stufen der Gesetzestabelle (`klima/recht_pflanzen.js`), nicht aus deren Sätzen: „Bis 2 m Höhe: 0,5 m. Darüber: 2 m.“ Sagt ein Land für mehrere Pflanzen dasselbe, steht es einmal da. In Brandenburg zählt die übliche Wuchshöhe, nicht die heutige. Der Test nennt die Sätze aller 13 Länder mit einem solchen Gesetz im Wortlaut.
- **Neue Karte oder neues Gesetz?** Dann hier eine Zeile dazu und den Fall ohne Antwort unter `offen`.
- **Englisch** entsteht beim Anzeigen, Satz für Satz. Darum hat jede Zahl ihren eigenen kurzen Satz, und nach einem Namen in Anführungszeichen oder einer Zahl am Ende steht ein Doppelpunkt: Hinter „Ilmaue“. und pH 7. erkennt die Übersetzung das Ende des Satzes nicht.

Woher die festen Sätze kommen (gelesen am 28.12.2026): Hecken schneiden [§ 39 BNatSchG](https://www.gesetze-im-internet.de/bnatschg_2009/__39.html) (Bäume in Hausgärten sind ausgenommen), Gewässerrand [§ 38 WHG](https://www.gesetze-im-internet.de/whg_2009/__38.html) (außerorts 5 m, die Länder dürfen abweichen), Baumschutz [§ 29 BNatSchG](https://www.gesetze-im-internet.de/bnatschg_2009/__29.html) und die Gemeinden ([Beispiel Bayern](https://www.bayernportal.de/dokumente/leistung/18108301606)), Denkmäler [auch in der Umgebung](https://service.berlin.de/dienstleistung/329247/), Altlasten [Bodenschutzbehörde](https://www.umweltbundesamt.de/service/uba-fragen/wo-finde-ich-informationen-ob-ein-grundstueck), Baulasten [überall außer in Bayern](https://www.haufe.de/id/beitrag/baulast-21-landesbauordnungen-HI15741949.html), Leitungen [Merkblatt der Telekom](https://trassenauskunftkabel.telekom.de/tak/downloads/cable_protection), alte Vermessungen [Hinweise des bayerischen Amts](https://www.nabburg.bayernlab.bayern.de/mam/ldbv/dateien/eigentumsgrenzen_im_liegenschaftskataster_hinweise_f%C3%BCr_grundst%C3%BCckseigent%C3%BCmer.pdf).

Prüfung: `planer_karte_steckbrief` (Einheiten: jede Zeile in allen 16 Ländern, die Beispielgärten, Ausland, leere Pakete).

## Sizilien (2.1.2027)

Der Planer geht auch auf Sizilien: suchen, Foto, Flurstück anklicken, Häuser, Gelände, 3D-Garten. Im übrigen Italien findet die Suche den Ort, die Karte wird selbst gezeichnet (`weltkarte.js`, Vektorkacheln von OpenFreeMap), und die
Grenze zeichnet man von Hand. Deutsche Dienste, Gesetze und Ämter werden dort nicht gefragt und nicht genannt.

`LAND.dienste(lon, lat, km)` und `LAND.dienstRund(…)` sagen, **wessen Dienste** gefragt werden: in Deutschland dasselbe wie `bei` und `rund`, auf Sizilien `['SIZ']`. `SIZ` ist kein Bundesland: `bei`, `RECHT`, `SCHUTZ`, `BPLAN` kennen es
nicht, und im Paket steht `land: 'IT'`, `zeitzone: 'Europe/Rome'` und kein `bundesland`.

| Was | Woher | Lizenz |
|---|---|---|
| **Luftbild 2022**, 47 cm je Bildpunkt | AGEA, `https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2022/ImageServer/tile/{z}/{y}/{x}`, bis Stufe 18 | CC BY 4.0, [Note legali](https://geoportale.agea.gov.it/legal-notes) |
| Luftbild 2012/2013, 25 cm | Region, `…/ortofoto/ortofoto_2013_25cm_sicilia/MapServer/export` | CC BY 4.0, [Bedingungen des Portals](https://www.sitr.regione.sicilia.it/geoportale/it/Home/Terms) |
| Flurstücke (Catasto), laufend erneuert | `…/catasto/cartografia_catastale/MapServer/4/query`, Gebäude in Ebene 7 | CC BY 4.0, Agenzia delle Entrate |
| Höhe der Traufen, Mauern, Zäune, einzelne Bäume, Becken | Carta Tecnica Regionale 1 : 10.000, `…/ctr_10000/ctr_2013_dbtrs/MapServer/identify` | CC BY 4.0 |
| Gelände, 2 m, vom Flugzeug aus gemessen | `…/modelli_digitali/mdt_2013/ImageServer/exportImage` (GeoTIFF, Zahlen) | CC BY 4.0 |

Alles außer dem neuen Foto liegt auf `https://map.sitr.regione.sicilia.it/gis/rest/services/`, dem Server der Region. Er antwortet jeder Webseite (`Access-Control-Allow-Origin: *`), AGEA ebenso (geprüft am 2.1.2027 für github.io und plotanica.de). Ein eigener
Durchgang ist nicht nötig.

- **Zwei Fotos:** Zu sehen ist zuerst das von 2022. Der Schalter „2022 | 2013, schärfer“ auf der Karte zeigt das ältere, auf dem man mehr erkennt. Alles andere, die Suche nach Bäumen, die Farben der Dächer, der Boden im 3D-Garten, geht nach dem neuen. Antwortet
  AGEA nicht, springt das ältere von selbst ein. **Die Jahre stehen nur in `LUFTBILD.LAND.SIZ.stand` und `LUFTBILD.FRUEHER.SIZ13.stand`,** Schalter, Sätze, Quellenzeile und Paket folgen daraus. Kommt ein neuer Jahrgang: Adresse, `stand` und `von` ändern, fertig.
- **AGEA gibt nur Kacheln** (256 Bildpunkte, `exportImage` liefert ein Schachbrett). `kachelfoto.js` macht daraus Ausschnitte mit einer Adresse wie bei jedem anderen Dienst; wer sie über `KACHELFOTO.holen` holt, bekommt ein fertiges Bild. Ab Stufe 19 kommt 404, die
  Karte vergrößert dann. Auf dem Meer sind die Kacheln durchsichtig.
- **Was die Lizenz sagt** (gelesen am 2.1.2027, der Text steckt in `assets/i18n/it.json` der Seite): Die RGB-Orthofotos im Format GeoTIFF, die man im Geoportal herunterladen kann, stehen zur Weiternutzung unter CC BY 4.0. Die Kacheln zeigen dieselben Fotos,
  der Kacheldienst selbst wird in dem Satz nicht genannt. Verboten ist er nirgends, eine kurze Nachfrage bei AGEA schafft Klarheit.
- **Das übrige Italien hätte AGEA auch:** Jede Region hat genau einen der Jahrgänge 2022, 2023 und 2024 (an zwölf Städten geprüft). Gebaut ist es nur für Sizilien.

- **Die Agenzia delle Entrate selbst** (`wfs.cartografia.agenziaentrate.gov.it`) hat ganz Italien und CC BY 4.0, erlaubt aber keiner anderen Webseite, ihre Antwort zu lesen. Für Italien jenseits von Sizilien fehlen deshalb die Flurstücke.
- **Die amtliche Karte kann ein paar Meter danebenliegen,** das sagt die Tafel beim Anklicken. Nach Art. 950 Codice civile gilt sie nur, wo nichts Besseres bekannt ist. Das Haus hat im Ort oft ein eigenes Flurstück, auch das steht dort.
- **Gras und Horizont:** Im Sommer ist die Wiese Stroh, im Winter grün (`klima/sueden.js`), und bis zum Horizont liegt das Land aus OpenStreetMap, mit dem Meer (`ferne.md`). Bäume, deren Art keiner kennt, sind dort Eiche, Kiefer oder Zypresse statt Birke und Fichte (`bau_baum_rein.js`).
- **Dächer:** Ob ein Dach Ziegel hat oder eine Terrasse ist, steht in keiner der Karten. Es wird gelost, am Meer öfter flach, in den Bergen öfter mit Ziegeln, 18° geneigt.
- **Vor einer Werbung für Sizilien:** Das Portal stellt alles unter CC BY 4.0, ältere Einträge nennen für das Zuschicken ganzer Dateien (Foto, Gelände) noch Gebühren. Die Dienste selbst sind ohne Bedingungen eingetragen. Eine kurze Mail an
  area2.sitr@regione.sicilia.it klärt das verbindlich.
- Nicht benutzt: Fotos der Region von 2019 und 2022 (kein Eintrag mit Bedingungen, das von 2019 gehört der AGEA), Google, Esri.

## Was die Dienste antworten

Gefragt am 27.12.2026, je ein öffentlicher Park: mit Chromium auf GitHub und von einem Anschluss zu Hause (alle 16 Länder, je 0,4 bis 2,2 s).

| Land | Luftbild | Infrarot | Tag der Aufnahme | Flurstücke | von GitHub aus |
|---|---|---|---|---|---|
| BB, RP | ja | – | ja | ja | ja |
| BW, BE, NI | ja | – | – | ja | ja |
| BY | ja | ja | ja | abgelesen | ja |
| MV, SN, TH | ja | ja (MV 40 cm) | ja | ja | ja |
| SL | ja | ja | – | ja | ja |
| HB | ja | – | – | ja | Foto oft nicht |
| HH, NW, SH | ja | – | – | ja | keine Antwort |
| HE | ja | ja | – | ja | nicht gefragt |
| ST | ja (seit 28.12.) | – | – | ja | keine Antwort |

- „Keine Antwort“: 25 s ohne Reaktion. Diese Dienste sperren offenbar Rechenzentren; zu Hause antworten sie.
- Sachsen-Anhalt antwortete am 27.12.2026 auch zu Hause ohne Bild und ohne lesbaren Text. Seit der Planer weitere Wege probiert, kommt es (von zu Hause bestätigt am 28.12.2026, Wörlitz). Von GitHub und vom Chat-Rechner trennt der Dienst die Verbindung, prüfen lässt er sich also nur beim Menschen.
- `LUFTBILD.finde` probiert bei jedem Dienst, der kein Bild schickt, der Reihe nach: wie bisher, als PNG (so fragt die Luftbildliste der OSM-Editoren diesen Dienst), so wie seine Beschreibung sagt (`auskunft.js`), dann dasselbe an der zweiten Adresse (`auch:`, hier der INSPIRE-Dienst des Landes, dl-de/by-2-0, Vermerk „LVermGeo LSA“). Ein einfarbiges Bild zählt nicht. Hilft nichts, bleibt die Karte mit dem Satz „antwortet gerade nicht“. Was geholfen hat, gilt für den ganzen Besuch (`sessionStorage`, `gp-luftwege`): Der 3D-Garten fragt dann gleich richtig. `…/planer/probe/karte.html?nur=ST` druckt unter `wege`, was jeder Versuch gebracht hat.
- Hessen: `robots.txt` schließt automatische Abrufe aus, deshalb fragt kein Test dort. Im Browser des Nutzers wird der Dienst ganz normal benutzt.
- Flächen aus den Diensten weichen im Mittel 0,1 bis 0,3 % von der amtlichen ab (einzelne Orte bis 3 %).
- Grundkarte: basemap.de (BKG, CC BY 4.0), bis Zoom 19, erst y, dann x. Sie liegt unter jedem Luftbild und bleibt, wenn eines ausfällt.
- **Esri World Imagery ist absichtlich nicht dabei:** Die [Kurzfassung der Bedingungen](https://www.esri.com/content/dam/arcgisonline/docs/tou_summary.pdf) verlangt Esri-Software oder ein Abo; eine Erlaubnis zum Abzeichnen eigener Grenzen fand sich nicht. Den vollen Vertrag hat niemand gelesen.
- Lizenznamen in MV und TH (CC BY 4.0 oder dl-de/by-2-0) und HE nennen verschiedene Quellen verschieden. Vor einer Werbung für den Planer noch einmal bei den Ländern nachlesen.
- Nominatim: [Regeln](https://operations.osmfoundation.org/policies/nominatim/) – nur bei Enter, höchstens eine Anfrage je Sekunde (kommt nichts an, ein zweiter Versuch), Antworten merken, Quelle zeigen, abschaltbar. `SUCHE.wo` schickt nur drei Nachkommastellen (rund 100 m).

## Was nur von zu Hause antwortet

Diese amtlichen Dienste lehnen Rechner in Rechenzentren ab oder wollen keine Maschinen. In welcher Form sie dem Browser des Nutzers antworten, zeigt `…/planer/probe/karte_umgebung.html`: Die Seite fragt jeden ein paar Mal nach öffentlichen Parks, „Ergebnis kopieren“ gibt den Text für den Chat. `?nur=bfn,nw,st,bw,by` fragt nur diese, `?nur=plan` nur die Bebauungspläne. **Das Ergebnis ist da (28.12.2026, 17:45 Uhr):**

- **Geht, eingebaut:** Landschaftsschutzgebiete (BfN), Überschwemmungs- und Wasserschutzgebiete BW (LUBW), Überschwemmungsgebiete BY (LfU), Höhen NW, Bebauungspläne NW, BB (beide JSON) und HH (nur GML).
- **Geht:** Bebauungspläne SH (nur GML, Typ `xplan:BP_Plan`), BW (GML; JSON braucht 3 s), HB (nur Auskunft als Text).
- **Geht nicht:** Höhen ST (keine Antwort, 403), Bebauungspläne RP und ST (antworten nicht für fremde Seiten).

| Was | Dienst | Lizenz |
|---|---|---|
| Landschaftsschutzgebiete aller Länder (Stand 2024) | BfN: `geodienste.bfn.de/ogc/wms/schutzgebiet` (Ebene `Landschaftsschutzgebiete`), `…/ogc/wfs/schutzgebiet` (`bfn_sch_Schutzgebiet:Landschaftsschutzgebiete`, GML) | GeoNutzV, „Quelle: Bundesamt für Naturschutz (BfN) 2024“ |
| Höhen NW, Laser, 1 m | `www.wcs.nrw.de/geobasis/wcs_nw_dom`, `…/wcs_nw_dgm` | dl-de/zero-2-0 |
| Höhen ST, 1 m | `www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_DOM1_WCS_OpenData/guest`, `…_DGM1_…` | dl-de/by-2-0 |
| Überschwemmungs- und Wasserschutzgebiete BW | LUBW: `rips-gdi.lubw.baden-wuerttemberg.de/arcgis/…/wms/UIS_0100000003900001`, `…/UIS_0100007500200036_AGGR` | [Nutzungsvereinbarung](https://www.lubw.baden-wuerttemberg.de/umweltinformationssystem/nutzungsvereinbarung): frei mit „Grundlage: Daten aus dem Umweltinformationssystem (UIS) der LUBW Landesanstalt für Umwelt Baden-Württemberg“ |
| Überschwemmungsgebiete BY | LfU: `www.lfu.bayern.de/gdi/wms/wasser/ueberschwemmungsgebiete` | CC BY-SA 4.0 |
| Bebauungspläne BW | `www.geoportal-raumordnung-bw.de/ows/services/org.1.e1abbdc5-f886-406b-b3f7-64fe9152d024_wfs` (XPlanung), `…org.1.89ce64b3-5e63-440c-ae65-cbbe2f7a08c0_wfs` (AROK) | dl-de/by-2-0, „© Daten aus dem Geoportal Raumordnung Baden-Württemberg, Stand …“ |
| Bebauungspläne RP | `www.geoportal.rlp.de/spatial-objects/557/collections/gdi-rp:bplan_polygon` (JSON-Seiten); lückenhaft | dl-de/by-2-0 |
| Bebauungspläne NW | `ogc-api.nrw.de/inspire-lu-bplan/v1` (JSON-Seiten); freiwillig, lückenhaft | steht in der Antwort |
| Bebauungspläne BB | `plis-bb.de/plisproject/inspire/index.php/geoserver/bebauungsplaene_rechtswirksam_wfs/wfs` | dl-de/by-2-0, „GL Berlin-Brandenburg“ |
| Bebauungspläne SH | `service.gdi-sh.de/WFS_SH_PLANUNG` (XPlanung) | dl-de/by-2-0, „© GDI-SH“ |
| Bebauungspläne HH, HB, ST | `geodienste.hamburg.de/HH_WFS_Bebauungsplaene`, `api.hamburg.de/datasets/v1/bebauungsplaene`; `geodienste.bremen.de/wms_bebauungsplaene_hb` (und wohl `wfs_…`); `geodatenportal.sachsen-anhalt.de/ows_INSPIRE_MID_PLU` | HH dl-de/by-2-0, HB CC BY 4.0, ST steht in der Antwort |

SN (RAPIS) und BY zeigen Bebauungspläne nur als Karte, BY nur zum eigenen Gebrauch. TH, SL und NI haben nichts für das ganze Land, HE will keine Maschinen. Im Planer sind BE, BB, HH, MV und NW: [Bebauungsplan](#bebauungsplan-gilt-einer-und-wo-steht-er).

## Wo zwei Länder aneinanderstoßen

Bis 1.1.2027 fragte die Karte für jede Kachel in Berlin und Bremen zwei Länder, und beide als PNG: Beide Städte liegen im Umriss des Landes ringsum. Ein Blick auf den Lustgarten wog 10,2 MB. Seitdem:

- **Eine Kachel fragt nur die Länder, deren Boden hineinreichen kann** (`LAND.rund`, 300 m Spiel, weil die Umrisse bis 220 m neben der Grenze liegen). Das ist fast immer eines, als JPEG.
- **An der Grenze liegt der Nachbar unten, als JPEG, das eigene Land oben, als PNG:** Nur das obere muss etwas durchscheinen lassen, und ein PNG wiegt das Achtfache. Endet in der Kachel auch Deutschland, bleibt das untere ein PNG, sonst wäre das Ausland weiß.
- **Brandenburgs Foto zeigt ganz Berlin mit** (`mit: 'BE'`): Seine eigenen Kacheln brauchen kein zweites, und antwortet Berlins Dienst nicht, springt es ein (`sonst`).
- **Kommt das obere nicht,** bleibt auch das untere weg (`weiss`), und die Karte ist zu sehen. Ein JPEG ist dort weiß, wo sein Land aufhört.
- **Zwischen den Fotos von BW und RP bleibt ein Punkt leer,** eine helle Linie im Rhein. Das obere reicht darum unter sich selbst anderthalb Punkte weiter.
- **Die Zeile am Rand nennt die Länder, deren Fotos zu sehen sind,** nicht mehr die nächsten um die Mitte.

| Erster Blick, 1280 × 800, echte Dienste | vorher | jetzt |
|---|---|---|
| Lustgarten, Zoom 18 | 18 Bilder, 10,2 MB, 7,6 s | 9 Bilder, 0,5 MB, 3,6 s |
| Museum am See in Berlin, Zoom 18 | 18 Bilder, 7,7 MB, 9,2 s | 9 Bilder, 0,3 MB, 4,3 s |
| Glienicker Brücke, Zoom 17 | 12 Bilder, 3,9 MB, 3,1 s | 8 Bilder, 1,5 MB, 2,5 s |

Angesehen mit den echten Diensten an zehn Grenzen (NI und TH, BW und RP, RP und SL, BW und BY, BY und TH, BY und SN, BB und BE, BB und MV, BB und SN, SN und TH): Überall liegt ein Foto am anderen, nichts ist weiß. Geprüft in `planer_karte_grenze` (Einheiten und Browser).

## Fallen

- **Jede Lage hat ihre eigenen Plätze in der Warteschlange.** Mit gemeinsamen Plätzen blockiert ein Luftbilddienst, der nie antwortet, auch die Grundkarte.
- Kacheln sind `<img>` ohne `crossOrigin`: Die Leinwand der Karte lässt sich nicht auslesen. Pixel gibt es nur über `karte.bild()` (`fetch`, braucht CORS).
- WMS 1.3.0 mit `EPSG:3857`: Reihenfolge x, y; mit `EPSG:4326` erst die Breite. `STYLES` braucht so viele Einträge wie `LAYERS` (Bremen hat zwei).
- WFS: Manche Länder wollen das Koordinatensystem als `urn:…` hinter dem Kasten, manche als `EPSG:…` (`srs`). Berlin bekommt den Kasten in Grad.
- Saarland schreibt ein geteiltes Flurstück als mehrere Objekte mit demselben Kennzeichen; `FLUR.lies` legt sie zusammen. In NI und HB haben Nachbarn manchmal Absätze von 3 cm in der gemeinsamen Grenze.
- Ein Park hat schnell 700 Ecken: Kreuzungen werden je Punktliste einmal gerechnet.
- Die Länder entwickeln ihre Fotos sehr verschieden hell (Median 0,07 bis 0,33). `LUFTREIN.licht` geht den halben Weg zu einem gemeinsamen Licht.
- Das Foto ist kein Bauplan: Dächer stehen schräg daneben (bis einige Meter), nur der Boden stimmt auf etwa 20 cm.
- Der Boden im Schattierer (`garden/env.js`, `GEOGU`) kennt Zone und Feldweg des anderen Gartens; hier sagt der vierte Kanal des Fotos, wo es zählt. Wird die Grenze richtiggestellt (`GBLAGE.grenzeKey`), geht das Foto mit.
- Test im Plan: Erst klicken oder ziehen, wenn der Plan steht (`im_plan`: 400 ms **und** sechs gezeichnete Bilder); `GAME.cam` ist erst nach `SITEPLAN.ground()` auf dem neuesten Stand. Auf GitHub fehlte das einmal.
- Der Testserver verbietet fremde Adressen: `b.new_context(bypass_csp=True)` und `planer_karte_muster.route(ctx)`. Eine Kachel, die nie antwortet, hält in Playwright auch `wait_until='load'` auf.

## Orte, vom Suchfeld bis in den 3D-Garten (28.12.2026)

Die sieben Länder, die in `pruefer.md` fehlten, und Büsingen, vom Chat-Rechner aus. Wo ein Dienst dort nicht antwortet, wurde die Grenze gezeichnet und ohne Foto weitergemacht; das prüft den Weg, nicht den Dienst.

| Land | Ort | Flurstück | Luftbild |
|---|---|---|---|
| RP | Karl-Marx-Haus Trier, Villa Ludwigshöhe Edenkoben | ja | ja |
| HB | Focke-Museum, Schloss Schönebeck | ja | keine Antwort |
| HH | Jenisch Haus | keine Antwort | keine Antwort |
| NW | Haus Lange, Krefeld | nicht freigegeben | keine Antwort |
| SH | Schlossplatz Eutin | keine Antwort | keine Antwort |
| ST | Meisterhäuser Dessau | keine Antwort | keine Antwort |
| HE | Schloss Philippsruhe, Hanau | nicht gefragt | nicht gefragt |
| BW | Büsingen am Hochrhein (vorher „nicht in Deutschland“) | ja | ja |

Im 3D-Garten kam jeder Ort an, ohne Programmfehler. Overpass (OpenStreetMap) war dort ebenfalls nicht zu erreichen.

## Offen

Nachbarhäuser verschieben · Boden unter einem verschobenen Haus · Bäume des Fotos liegen verschmiert auf steilen Hängen.

## Später eine andere Grenze (30.12.2026, F11)

„Meine Gärten“, Menü eines Gartens, **„Grenze ändern“** öffnet `neu.html?aendern=<id>`: dieselbe Karte, die Grenze liegt schon da. Ecken und Seiten ziehen, ein Flurstück dazu anklicken, „Neu anfangen“ für eine ganz andere Wahl. „Grenze übernehmen“ führt zurück in den 3D-Garten.

- **Was geplant ist, bleibt an seinem Platz.** Die Meter zählen weiter vom selben Punkt (`paket.ort`, `grenze.um`), nur der Ring ist neu. Seit dem 31.12.2026 rechnet das `ablage/aendern_rein.js` (AENDERN), gemeinsam mit „Haus, Bäume, Wege ändern“: `aendern.md`.
- Kommen weniger als 40 m² dazu, geht es direkt zurück. Bei einem größeren Stück zeigt die Karte zuerst, was dort steht (Schritt 3, das Foto wird nur auf dem neuen Stück abgesucht), der Plan bleibt dabei.
- Wurde die Grenze im 3D-Garten schon geradegerückt (Regal „Heute“, „Grenze“), beginnt die Karte damit, und diese Korrektur geht in der neuen Grenze auf.
- Eine amtliche Grenze, die nur gezogen wurde, nennt weiter ihr Amt, mit dem Zusatz „von Hand geändert“.
- Eine Grenze, die gerade für einen neuen Garten gezeichnet wird, wartet solange unverändert (`merke()` schweigt).
- In einer Schrebergarten-Anlage meint ein Klick daneben einen anderen Garten, nicht die ganze Anlage. Ist noch nichts geplant, zieht der Garten dorthin um; sonst sagt die Seite, dass es ein anderes Grundstück ist.
- Tests: `unit/planer_aendern.test.mjs`, im Browser `planer_aendern` und am Ende von `planer_schreber`.
