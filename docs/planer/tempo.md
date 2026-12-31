# Paket H: flüssig auf einem Büro-Laptop

Ordner `viz3/src/grund/tempo/`, seit dem 28.12.2026 ohne Naht: Es steht im gemeinsamen Programm hinter dem Wert `SITE.tempo`. Tests: `viz3/test/planer_tempo.py` (Grenzen je Garten: `hang` und das erfundene Dorf `dorf`), `viz3/test/unit/planer_tempo_*.test.mjs`, dazu `tempo_aus` (ohne den Wert bleibt alles, wie es war) und `tempo_gleich` (mit ihm steht alles, wo es stand).

## Der Schalter `SITE.tempo`

- **An:** im allgemeinen Planer immer (`grund/grund_ort.js`). Ein eigener Garten wie Ratscher schaltet mit `tempo: true` in `viz3/site.json` ein, sonst nichts. Ohne den Wert läuft Zeile für Zeile der alte Weg.
- **Gleiches Bild:** Geprüft an Ratscher mit und ohne, von oben, schräg und zu Fuß: im Mittel 0,1 bis 0,2 von 255 Unterschied, also nur Blattränder.
- **Was es dort bringt:** 280 statt 328 Dateien und 82 statt 89 MB vor dem ersten Bild, der Rest kommt danach. Im Rechner ohne Grafikkarte dauert der Start gleich lang (42 s), weil dort das Rechnen bremst und nicht das Netz.
- **Gemeinsame Zufallszahlen** (`core/zufall.js`): Alles, was gebaut wird, nimmt seine Drehung der Reihe nach aus einer Folge. Wer weniger Zahlen nimmt als früher, sagt es mit `rnd.vor(n)`, sonst steht danach jeder Baum anders.
- **Wer eine Baumart braucht, ohne sie zu pflanzen** (ferne Wälder in `world/ratscher.js`), fragt beim Laden nach ihr. Fragt er erst später, fehlt ihr Bild, und es steht kein Wald.
- **Bilder zum Vergleichen** erst machen, wenn `BILDER.offen() === 0` und `HOCH.S.wartet === 0`. Vorher sind Oberflächen noch glatt.

## Messen

```sh
bash viz3/planer/bauen.sh viz3/dist/planer
bash tools/browser_lock.sh python3 tools/planer/tempo.py hang dorf --aus out/planer_tempo/jetzt.json      # eine halbe Minute je Garten
bash tools/browser_lock.sh python3 tools/planer/tempo.py hang --gegen out/planer_tempo/jetzt.json         # danach: vorher → jetzt
#  --programme  Programme und Bilder auf der Karte mit Namen      --bilder ordner --nurbilder  dieselben Orte gezeichnet      --dist ordner  ein anderer Bau
```

Gezählt wird, was ohne Grafikkarte stimmt: Programme, Aufrufe, Dreiecke, MB, Rechenzeit je Modul. Gezeichnet wird dabei nichts, die Karte gibt sich als die des Laptops aus. „waits for“ sind die MB, auf die das erste Bild wartet.

## Was gilt

- **Ein Foto, ein Programm.** Zahlen eines Stoffs (Mittel, Kraft, Buntheit) sind Uniforms, nie Text im Shader: `FOTO.kleide(m, …)` für alles mit Foto, `FOTO.abend(m, u, art)` für Glas und Zimmer. Jedes eigene Programm kostet auf Windows rund 450 ms.
- **Vor dem ersten Bild nur Farben.** Relief und Glanz sind bis dahin ein neutraler Punkt (`FEIN`), Bodenfotos, Blüten und Beetbilder kommen, wenn das Netz frei ist: `NACHHER.dann(f)`.
- **Was später kommt, ruckelt nicht.** `HOCH.nimm(textur, bild)` packt neben der Seite aus und schickt ein Bild je Einzelbild hoch, und nur, was gerade jemand trägt. Bilder, die nur ein Shader kennt, in `HOCH.IMMER`.
- **Bäume wachsen erst, wenn einer im Garten steht** (`BAUMSPAET`): wer nur durch alle Arten in `TREES` geht, fragt vorher `K.spaeter`.
- **Große Leinwände:** ein Weichzeichner arbeitet auf dem ganzen Bogen, darum `BODENMALEN.nah(g, punkte, rand)` davor; Körnung als Kachel, nicht als hunderttausend Flecken.
- Neuer Stoff im Haus: `texUse(datei, farbe, kachel, dreh, true)` (letztes Wort: darf warten), nicht `TXL.load`.

## Der erste Augenblick (31.12.2026)

Falko: „Um ein wirklich sehr gutes Produkt auf den Weg zu bringen … inhaltlich und von User-Perspektive.“ Der erste Garten holt rund 36 MB (gepackt 18 MB) und rechnet danach noch. Schneller fühlt es sich an, weil in dieser Zeit etwas geschieht:

1. **Vorholen** (`viz3/planer/vorholen.js`): Sobald die Grenze geschlossen ist (am Laptop schon, wenn die Karte steht), holt die Seite still, was jeder Garten braucht: Programm und 50 Dateien aus `viz3/planer/vorrat.txt`, zwei zur selben Zeit, nachrangig, nicht im Datensparmodus. Der Bau schreibt daraus `vorrat.json` und bricht ab, wenn eine Datei fehlt. Gemessen am ersten eigenen Garten: 28,05 von 28,33 MB lagen dann schon im Browser (`planer_weg:eigen`).
2. **Etwas zu tun, während es lädt** (`viz3/planer/laden_wahl.js`): „Womit möchtest du anfangen?“ mit den 15 Vorlagen, am Laptop dort, wo später die Bibliothek steht, am Handy unter dem Plan. Nur beim ersten Mal in einem leeren Garten. Dieselben Fotos wie im Regal, also nichts doppelt geladen.
3. **Erst der Garten, dann Worte** (`src/grund/pruefer/ankunft.js`): kein Fenster davor. Eine Karte am unteren Rand sagt „Das ist dein Garten, wie er heute ist“ und bietet das Vorgemerkte oder den passendsten Vorschlag, selbst planen, oder „Etwas stimmt nicht“. Sie geht, sobald jemand anfängt, und kommt in diesem Garten nicht wieder. „Willkommen im Garten“ steht weiter unter „Werkzeuge“.

Tests: `planer_ankunft.py` (Laptop, Handy), `planer_weg.py:eigen`, `unit/planer_ladewahl.test.mjs`.

## Der Ladebildschirm (31.12.2026, F16, zweite Fassung)

Falko, 19:27: „Entwickle einen coolen, interessanten Ladebildschirm der die User in Stimmung bringt und vllt. gleichzeitig erklärt wie der Planer funktioniert, aber kurzweilig“. Die erste Fassung war gezeichnet; dazu um 20:30: „nicht gerade aufschlussreich“, gewünscht sind die echten Bilder: Grundstück mit erhellter Grenze, Pflanzen und Gebäuden, dann ganze Gärten aus Vorlagen und die anderen Funktionen.

**Erst das eigene Grundstück, dann der Planer in echten Aufnahmen.** Das Luftbild, das die Karte ohnehin lädt, kommt leicht näher; die Grenze läuft als Licht herum, die Fläche zählt hoch, Haus und Bäume leuchten auf („1 Haus, 6 Bäume“). Nach gut sechs Sekunden öffnet sich darüber eine Bühne mit einem stummen Film, zu jedem Kapitel ein Satz und der Ort, an dem man es findet.

| Datei (`viz3/planer/`) | Aufgabe |
|---|---|
| `schau_rein.js` `SCHAUREIN` | rein, ohne Bild: das Grundstück im Bild (`platz`, dieselbe Lage wie der Plan aus `ablage_riss.js`), was gezählt wird, die Sätze (`SAETZE`), die Uhr der Kapitel, wann der Film geholt werden darf (`netz`) |
| `schau_bild.js` `SCHAUBILD` | malt Luftbild, Licht und Zahlen auf eine Leinwand: `male(t)`. Ohne Luftbild dunkle Linien über dem hellen Plan |
| `schau_arbeiter.js` | der Helfer neben der Seite, wird `lazy/schau-<Prüfsumme>.js` (`bauen3d.py`). Läuft weiter, während die Seite rechnet; Browser ohne `OffscreenCanvas` behalten den Plan |
| `schau.js` `SCHAU` | in der Seite: Sätze, Bühne, Film oder Bilder, Anfang und Ende |
| `schau_kapitel.js`, `schau/` | Anfangszeiten, `schau.mp4` (960 × 540, stumm, höchstens 5 MB) und ein Bild je Kapitel. Schreibt `tools/planer/schau_schneiden.py` |

**Regeln**

- **Er hält niemanden auf.** Sobald der Garten steht, ist in 0,36 Sekunden Schluss, egal wo die Schau gerade ist. Wer wiederkommt, wird begrüßt und sieht das nächste Kapitel zuerst (`gp-schau-v1`).
- **Nichts daran braucht die Seite:** Das Grundstück malt der Helfer, der Film spielt von selbst, Sätze und Bilder bewegt CSS mit einmal gerechneten Zeiten. Nach jeder Runde und nach einer Pause des Fensters stellt sich die Uhr nach dem Film.
- **Der Garten geht vor:** Der Film wird erst geholt, wenn das Programm da ist, nachrangig und im Ganzen. Bei Datensparen, langsamem Netz (`netz`) oder wenn er länger als 14 Sekunden bräuchte, bleibt es bei den Bildern; wer weniger Bewegung möchte, bekommt Bilder, die sich abwechseln.
- **Jeder Satz stimmt:** Er nennt nur, was der Planer wirklich kann, und den Ort, an dem es liegt; eigene Worte für den Finger (`finger`). Die Sätze liegen über dem Film, nicht darin: So werden sie übersetzt. Das Englische steht in `klein.json`.
- **Nichts liegt auf einem Knopf:** Die Bühne steht im freien Teil neben oder über „Womit möchtest du anfangen?“ (`laden_wahl.js`).
- **Keine fremden Grundstücke:** Im Film nur öffentliche Orte und erfundene Gärten.

**Neu schneiden:** `python3 tools/planer/schau_schneiden.py <Ordner mit den Szenen des Produktfilms> [--streng]` schreibt Film, Bilder und Anfangszeiten zusammen (`--streng`: jede Szene muss da sein). Fehlt `schau.mp4`, kommen die Bilder. **Ein Kapitel dazu:** eine Zeile in `SAETZE` und eine in `KAPITEL` des Werkzeugs. Ansehen: `garten.html?beispiel=eben&neu&schau=<Nummer>`. Tests: `planer_schau.py`, `unit/planer_schau.test.mjs`.

**„Film ansehen“ auf der Startseite** (`src/grund/ablage/film_fenster.js`): Wo der Produktfilm liegt, wie lang er ist und welche Untertitel er hat, steht nur in `planer/film.js`. Solange dort `da: false` steht, gibt es keinen Knopf. Auf den eigenen Seiten (`erprobung/bauen.py`) wird er aus `viz3/dist/filme` oder dem Ordner in `FILM` mitgenommen, jede Datei unter 25 MB; fehlt er, bleibt der Knopf dort weg.

## Große Grundstücke (Gärten zeichnen)

Gemessen mit `python3 tools/planer/tempo.py gross` und den Tests `planer_tempo_gross` (Browser und Modul), `planer_tempo_seite`, `planer_fortschritt`: 7900 m², Fluss daneben, erfunden (`tools/planer/tempo_dorf.py`).

- **Abstand von vielen Punkten zu einem Umriss:** `GBFORM.randVon(P, offen)` → `.nah(x, y, bis)`, `.drin(x, y)`, `.quadrat(x, y, bis)`; in `gb_natuerlich.js` `aussenVon`, `randVon`. Dieselben Zahlen wie einzeln gefragt, 10 bis 30 Mal so schnell. Nie `edgeDist` oder `aussen` in einer Schleife über den ganzen Garten.
- **Beste Stelle suchen** (`ENTFORM.rechteck`, `kreis`): erst das Billige, dann das Teure. `mal(q)` (nimmt etwas weg, 0 … 1), `hoch(w, d, m2)` (mehr kann diese Größe nicht wert sein), `lage(m)` (hängt nur an der Mitte). In `entwurf_pflanzung.js` `suche`: `wert` vor `passt`.
- **Kein zweiter Versuch, wo er nichts ändert** (`entw_wahl.js` `WEIT`): Bedeckt ein Garten weniger als ein Viertel des Grundstücks, füllt ihn auch ein anderer Wurf nicht.
- **Vergleichen:** Nach jedem Umbau müssen dieselben Gärten herauskommen, bis zum letzten Strauch.
- **Wer rechnet:** immer der Helfer neben der Seite (`gbau/gb_entwurf.js` → `lazy/entwurf.js`). Bis 28.12.2026 wurde er zehn Sekunden nach einem Klick für immer abgeschaltet, dann rechnete die Seite selbst: 150 Sekunden auf 7900 m², Stocker bis 3,4 Sekunden. Jetzt gilt jede Nachricht als Lebenszeichen. Nur wer zehn Sekunden schweigt, wird ersetzt, und erst nach dreien rechnet die Seite. Ab 8000 m² wächst diese Geduld mit der Fläche (eine Minute auf 50.000 m²), weil dort jeder einzelne Rechenschritt länger dauert. Ohne Grafikkarte (`GLINFO.soft`) bleibt die alte Regel, dort nimmt das Zeichnen der Bilder dem Helfer alles weg.
- **Wer zuerst drankommt** (`LAUF` in `lazy/entwurf.js`): 3 ein Klick wartet, auch auf eine einzelne Vorlage (`nur`) · 2 vorausgezeichnet (der Zeiger ruht auf der Karte) · 1,5 alle Vorlagen · 1,4 was die einzelne kostet · 1,1 was alle kosten · 1 Stile (`nebenbei`). Wer etwas nur für eine Karte braucht, sagt `nebenbei: true`; klickt jemand darauf, hebt `GBENTWURF.eilig(opt)` es hoch.
- **Was dauert, sagt wie lange:** `FORTSCHRITT.neu(name, { teil: sekunden }, zeige)` (`core/haeppchen.js`) lernt aus den fertigen Teilen, wie schnell dieser Rechner ist. `F.ist(teil, 0 … 1)`, `F.ende(gut)`, `p.satz` („noch etwa 8 Sekunden“), `p.anteil`. Für einen Garten: `GGIDEEN.unterwegs(n)` zeigt es in einer eigenen Zeile mit Balken (`MELDUNG.fort`, verdrängt keinen Hinweis) und auf jeder Karte mit der Klasse `wird`. Der Helfer meldet seinen Stand über `opt.sagt(0 … 1)`.
- **Vorausgebaut heißt: genauso, wie es im Entwurf liegt** (`GB3D.vorbau`, gesucht über Typ und Angaben). Ändert der Entwurf danach noch eine Angabe, baut die Seite alles ein zweites Mal, am Stück. So war es bei Hecken, die aneinanderstoßen (`GBSTOSS`): Das kommt jetzt vorher. `planer_tempo_gross` zählt, was nicht wiedergefunden wird.
- **Wie viel ein Garten enthalten darf** (gezählt mit den fertigen Gärten bis V55 auf 7900 m², Vogelblick, ein bewegtes Bild): leer 0,67 Mio Dreiecke und 63 Aufrufe, „Waldgarten“ einmal 1,4 und 162, viermal 3,6 und 180, achtmal 6,7 und 204; am Boden bis zum 1,6-Fachen. Je Stück: Pflanze aus dem Pflanzplan 1100, Beet 2000, Möbel 3000, Weg 500 je Meter, Hecke 2900 je Meter (Stücke bis etwa 10 m, dann gedeckelt), Hügel 40000, Wiese 50000 bis 60000 je Fläche, egal wie groß. Vorschlag für einen Büro-Laptop, geschätzt: höchstens 2 Mio über dem leeren Grundstück.
- **Die 15 Vorlagen (V56) auf 7900 m²:** alle einmal gezeichnet nach 19 Sekunden, die schwächeren besser nach 73, mit Preisen 107 (im Helfer, nebenher). Ein Klick auf eine, die schon da ist: 6 bis 9 Sekunden für 96 bis 148 Dinge; auf eine, die noch fehlt, 4 bis 7 mehr. Auf 25.500 m²: 8 bis 11 Sekunden und 15 mehr, auf 50.000 m² 27 mehr.
- **Offen:** Eine Blumenwiese bekommt höchstens 2100 Pflanzen (`ALLE` in `gb_pflanzung.js`), voll dicht ist sie bis etwa 75 m². Auf 1700 m² steht gut eine Blume je m².

## Fallen

- three behält die erste Größe einer Textur: vor dem Tausch `dispose()`, für alle Kopien (`FEIN.da`). Gleiche Quelle mit anderer Anisotropie liegt zweimal auf der Karte.
- Farben bekommen keinen Platzhalter: der Code fragt an mehreren Stellen `map.image`, ob das Foto da ist.
- `FARBBUENDEL` legt nur Stoffe ohne eigenes Programm zusammen; Lack und Zink deshalb nicht umbauen.

## Stand 27.12.2026 (Hang)

| | vorher | jetzt |
|---|---|---|
| MB, auf die das erste Bild wartet | 23,5 | 10,8 |
| Programme beim ersten Bild (Weimar, 108 Häuser) | 51 | 41 |
| Rechenzeit der Module (dieser Rechner) | 1,7 s | 1,1 s |
| Aufrufe / Dreiecke aus der Luft | 40 / 0,22 Mio. | gleich |

Offen: große Programmteile erst bei Bedarf (`garten.js` ist mit 4,2 MB der größte Brocken), kleineres Himmelslicht (1,5 MB).
