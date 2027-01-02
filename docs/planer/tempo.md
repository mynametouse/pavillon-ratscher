# Paket H: flüssig auf einem Büro-Laptop

Ordner `viz3/src/grund/tempo/`, seit dem 28.12.2026 ohne Naht: Es steht im gemeinsamen Programm hinter dem Wert `SITE.tempo`. Tests: `viz3/test/planer_tempo.py` (Grenzen je Garten: `hang` und das erfundene Dorf `dorf`), `planer_leicht.py`, `planer_programme_vor.py`, `viz3/test/unit/planer_tempo_*.test.mjs`, dazu `tempo_aus` (ohne den Wert bleibt alles, wie es war) und `tempo_gleich` (mit ihm steht alles, wo es stand).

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

- **Ein Programm für alles Schlichte.** Zahlen eines Stoffs (Mittel, Kraft, Buntheit, Licht auf Blättern) sind Uniforms, nie Text im Shader: `FOTO.kleide(m, …)` für alles mit Foto, `FOTO.auch(THREE, m)` für Undurchsichtiges ohne Foto (Lack, Zink, Hecken von fern: statt der Bilder ein weißer Punkt), `FOTO.abend(THREE, m, u, art)` für Glas und Zimmer. Jedes eigene große Programm kostet unter Windows rund 420 ms (Abschnitt „Zeichenprogramme unter Windows“); `planer_tempo` zählt, auf wie viele das erste Bild wartet (`grosse`).
- **Vor dem ersten Bild nur Farben.** Relief und Glanz sind bis dahin ein neutraler Punkt (`FEIN`), Bodenfotos, Blüten und Beetbilder kommen, wenn das Netz frei ist: `NACHHER.dann(f)`.
- **Was später kommt, ruckelt nicht.** `HOCH.nimm(textur, bild)` packt neben der Seite aus und schickt ein Bild je Einzelbild hoch, und nur, was gerade jemand trägt. Bilder, die nur ein Shader kennt, in `HOCH.IMMER`.
- **Bäume wachsen erst, wenn einer im Garten steht** (`BAUMSPAET`): wer nur durch alle Arten in `TREES` geht, fragt vorher `K.spaeter`.
- **Große Leinwände:** ein Weichzeichner arbeitet auf dem ganzen Bogen, darum `BODENMALEN.nah(g, punkte, rand)` davor; Körnung als Kachel, nicht als hunderttausend Flecken.
- Neuer Stoff im Haus: `texUse(datei, farbe, kachel, dreh, true)` (letztes Wort: darf warten), nicht `TXL.load`.

## Der erste Augenblick (31.12.2026)

Falko: „Um ein wirklich sehr gutes Produkt auf den Weg zu bringen … inhaltlich und von User-Perspektive.“ Der erste Garten holt rund 16 MB vor dem ersten Bild (über die Leitung, siehe „Leichte Bilder“) und rechnet danach noch. Schneller fühlt es sich an, weil in dieser Zeit etwas geschieht:

1. **Vorholen** (`viz3/planer/vorholen.js`): Sobald die Grenze geschlossen ist (am Laptop schon, wenn die Karte steht), holt die Seite still, was jeder Garten braucht: Programm und 50 Dateien aus `viz3/planer/vorrat.txt`, zwei zur selben Zeit, nachrangig, nicht im Datensparmodus. Der Bau schreibt daraus `vorrat.json` und bricht ab, wenn eine Datei fehlt. Von einem leichten Bild holt sie die Fassung, nach der dieses Gerät fragen wird; eine Zeile gilt mit einem zweiten Wort (`laptop`, `handy`) nur dort. Gemessen am ersten eigenen Garten: 20,3 von 20,6 MB (ausgepackt) lagen dann schon im Browser (`planer_weg:eigen`).
2. **Etwas zu tun, während es lädt** (`viz3/planer/laden_wahl.js`): „Womit möchtest du anfangen?“ mit den 15 Vorlagen, am Laptop dort, wo später die Bibliothek steht, am Handy unter dem Plan. Nur beim ersten Mal in einem leeren Garten. Dieselben Fotos wie im Regal, also nichts doppelt geladen.
3. **Erst der Garten, dann Worte** (`src/grund/pruefer/ankunft.js`): kein Fenster davor. Eine Karte am unteren Rand sagt „Das ist dein Garten, wie er heute ist“ und bietet das Vorgemerkte oder den passendsten Vorschlag, selbst planen, oder „Etwas stimmt nicht“. Sie geht, sobald jemand anfängt, und kommt in diesem Garten nicht wieder. „Willkommen im Garten“ steht weiter unter „Werkzeuge“.

Tests: `planer_ankunft.py` (Laptop, Handy), `planer_weg.py:eigen`, `unit/planer_ladewahl.test.mjs`.

## Leichte Bilder, Fotos auf Abruf (F17, 31.12.2026)

Falko: „Der erste Garten holt rund 28 MB. Was erst später gebraucht wird, kommt später; schwere Bilder und Modelle werden kleiner. Am Handy zählt es doppelt.“ Gemessen am Garten „hang“, über die Leitung:

| | vor dem ersten Bild | danach |
|---|---|---|
| Laptop vorher | 20,4 MB | 11,5 MB |
| Laptop jetzt | 13,7 MB | 1,9 MB |
| Handy vorher | 19,6 MB | 11,5 MB |
| Handy jetzt | 8,4 MB | 0,3 MB |

Das Größte ist das Programm: 5,0 MB, am Laptop dazu 1,5 für den Zeichner neben der Seite. Der erste Klick mit Ton holte alle Aufnahmen, 6 MB; jetzt sind es 1,9, am Handy 1,1.

In Sekunden, Handy, erster Besuch, bis zum ersten Bild (Grafikkarte nachgeahmt, Rechnen auf dieser Maschine gemessen, „langsam“ heißt vierfach gebremst):

| | ganz | warten auf die Leitung | übersetzen | rechnen | warten auf die Karte |
|---|---|---|---|---|---|
| langsames Handy, 10 Mbit/s | 13,7 | 4,2 | 0,7 | 7,8 | 1,0 |
| langsames Handy, 50 Mbit/s | 10,5 | 0,7 | 0,7 | 7,8 | 1,3 |
| schnelles Handy, 10 Mbit/s | 9,7 | 5,6 | 0,2 | 2,4 | 1,5 |
| schnelles Handy, 50 Mbit/s | 5,8 | 1,2 | 0,2 | 2,3 | 2,1 |

Ein halb so schweres Programm brächte auf dem langsamen Handy 2,2 Sekunden bei 10 Mbit/s und eine halbe bei 50, aber nur beim ersten Besuch nach jedem neuen Stand. Weniger Rechnen hilft bei jedem Besuch.

**Leichte Bilder** (`viz3/planer/leicht/`, `leicht.js`): Von 133 Bildern der Website gibt es eine Fassung in AVIF, für Handys in halber Größe, für den Boden dort in einem Viertel. Die Seite fragt zuerst nach ihr. Kann der Browser AVIF nicht, ist die Datei kaputt oder fehlt sie, kommt still das Original. Relief und Glanz sind mit voller Farbe gepackt (4:4:4), sonst bekämen Putz und Pflaster Streifen; Glanz genügt überall in halber Größe.
- **Neues oder geändertes Bild auf der Website:** `python3 viz3/planer/leicht/machen.py` (ein bis zwei Sekunden je Bild), dann ansehen. Bis dahin bleibt der Planer beim Original: Der Bau vergleicht jedes mit Gits Namen dafür (`liste.json`) und sagt, welche er weglässt. `planer_leicht:frisch` wird dann rot.
- Neue Bilder, die jeder Garten braucht, gehören in `ARTEN` in `machen.py`.
- **Himmelslicht** (`hdri/`, 2,2 MB): Es liegt als kleines Bild da (93 kB), in dem die Kubikwurzel des Lichts steht. `LEICHT.licht(url)` rechnet zurück, Wände und Boden werden auf ein Prozent genau so hell. Gibt ein Browser andere Zahlen heraus, als im Bild stehen, kommt das Original.
- **Der alte Apfelbaum** (`models/island_tree_02`): ohne seine Blätter, die der Planer nie zeichnet (`OHNE` in `machen.py`), mit leichten Bildern 0,6 statt 2,4 MB. Zeichnet jemand sie doch wieder, muss die Zeile weg.
- **Lange Aufnahmen** (`snd/`, nur am Handy): so fein, wie ein Handy sie ohnehin auspackt. Lautstärke in jeder Tonhöhe bis 10 kHz auf ein halbes Dezibel gleich, die Schleifen genau so lang.
- `LEICHT.fuer(url)` nennt die leichte Fassung, `LEICHT.ton(url)` die mittlere Farbe eines Fotos. In Falkos Garten gibt es `window.LEICHT` nicht.

**Fotos auf Abruf** (`grund/tempo/bilder.js`): Das Programm legt beim Start die Stoffe von allem an, was man bauen kann. Ihre Fotos holt es erst, wenn etwas daraus im Garten steht (vorher 45 Fotos, 6,4 MB, für niemanden). Bis das Foto da ist, hat die Fläche seine mittlere Farbe.
- Wer etwas baut, das gleich gezeigt wird: `BILDER.fuer(gruppe)`. Es holt die Fotos schon mit dem Klick (`GB3D.vorbau`, `GGDINGE.vorrat`).
- Wer ein Bild aufnimmt oder einen ganzen Garten zeigt: `await BILDER.ruhig()`, oder bei `BILDER.fehlt(gruppe)` später noch einmal. Sonst ist die Ersatzfarbe im Bild.
- `map.image` ist bis dahin leer. Wer die Farbe eines Fotos wissen will, fragt `FEIN.ton(map)`.
- In Modulen immer `window.BILDER?.…`: Falkos Garten und die Zeichner neben der Seite haben es nicht.

**Figur und Geräusche auf Abruf:** Die Spielfigur (1,3 MB) kommt, wenn jemand hineingeht; auf dem Weg nach unten ist Zeit dafür. Bis dahin ist `AVATAR.fig` leer. Geräusche holt die Seite erst, wenn wirklich jemand tippt oder klickt, und dann nur Schritte, Türen, Wind und Vögel; jede andere Aufnahme, wenn sie zum ersten Mal zu hören sein soll (`audio/ton_lager.js`, am Handy schon seit V63).

**Zeichner auf Abruf:** Die Vorlagen im Regal zeichnet ein Programm neben der Seite (`lazy/entwurf`). Am Handy ist das Regal zugeklappt; er kommt, wenn es jemand öffnet, und bis dahin rechnet auch niemand die Liste aus (`ENTEIN.vor(true)`, `karten(true)`, nur mit `SITE.tempo`).

**Der Vorrat** (`boot/laden_vorrat.js`, im Planer unter dem eigenen Namen `gp-vorrat`): Was der erste Besuch ausrechnet, liegt beim nächsten bereit, Zahl für Zahl gleich: neun Baumarten, am Laptop dazu die kleinen Pläne der Vorlagen, 8 MB. Er gilt weiter, solange die Dateien gleich bleiben, die es ausrechnen (`bauen3d.py` `marken`); `?ohnevorrat` rechnet alles neu. Langsames Handy, zweiter Besuch: 7,7 statt 8,4 Sekunden; der erste wird nicht langsamer. Bis zum 31.12.2026 las der Planer hier den Vorrat von Falkos Garten mit, 30 MB für nichts.

`vorrat.txt` nennt, was schon auf der Karte geholt wird: die Originale, daraus wird die Fassung für dieses Gerät. Ein zweites Wort (`laptop`, `handy`) gilt nur dort.

Tests: `planer_leicht.py` (`frisch`, `live`, `laptop`, `handy`, `alt`, `spaet`; auch mit `BROWSER=webkit`), `unit/planer_leicht.test.mjs`, `unit/planer_tempo_fein.test.mjs`, `unit/ton_lager.test.mjs`.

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

**„Film ansehen“ auf der Startseite** (`src/grund/ablage/film_fenster.js`): Wo der Produktfilm liegt, wie lang er ist und welche Untertitel er hat, steht nur in `planer/film.js`; steht dort `da: false`, gibt es keinen Knopf. Auf kleinen Schirmen und beim Datensparen kommt die kleine Fassung. Wie er auf die Seiten kommt: `docs/planer/produktfilm.md`, „Auf die Startseite“.

## Große Grundstücke (Gärten zeichnen)

Gemessen mit `python3 tools/planer/tempo.py gross` und den Tests `planer_tempo_gross` (Browser und Modul), `planer_tempo_seite`, `planer_fortschritt`: 7900 m², Fluss daneben, erfunden (`tools/planer/tempo_dorf.py`).

- **Abstand von vielen Punkten zu einem Umriss:** `GBFORM.randVon(P, offen)` → `.nah(x, y, bis)`, `.drin(x, y)`, `.quadrat(x, y, bis)`; in `gb_natuerlich.js` `aussenVon`, `randVon`. Dieselben Zahlen wie einzeln gefragt, 10 bis 50 Mal so schnell, am schnellsten Zeile für Zeile und mit `bis`. Nie `edgeDist`, `aussen` oder `GBFORM.abstand` in einer Schleife über den ganzen Garten.
- **Beste Stelle suchen** (`ENTFORM.rechteck`, `kreis`): erst das Billige, dann das Teure. `mal(q)` (nimmt etwas weg, 0 … 1), `hoch(w, d, m2)` (mehr kann diese Größe nicht wert sein), `lage(m)` (hängt nur an der Mitte). In `entwurf_pflanzung.js` `suche`: `wert` vor `passt`.
- **Kein zweiter Versuch, wo er nichts ändert** (`entw_wahl.js` `WEIT`): Bedeckt ein Garten weniger als ein Viertel des Grundstücks, füllt ihn auch ein anderer Wurf nicht.
- **Vergleichen:** Nach jedem Umbau müssen dieselben Gärten herauskommen, bis zum letzten Strauch.
- **Wer rechnet:** immer der Helfer neben der Seite (`gbau/gb_entwurf.js` → `lazy/entwurf.js`). Bis 28.12.2026 wurde er zehn Sekunden nach einem Klick für immer abgeschaltet, dann rechnete die Seite selbst: 150 Sekunden auf 7900 m², Stocker bis 3,4 Sekunden. Jetzt gilt jede Nachricht als Lebenszeichen. Nur wer zehn Sekunden schweigt, wird ersetzt, und erst nach dreien rechnet die Seite. Ab 8000 m² wächst diese Geduld mit der Fläche (eine Minute auf 50.000 m²), weil dort jeder einzelne Rechenschritt länger dauert. Ohne Grafikkarte (`GLINFO.soft`) bleibt die alte Regel, dort nimmt das Zeichnen der Bilder dem Helfer alles weg.
- **Wer zuerst drankommt** (`LAUF` in `lazy/entwurf.js`): 3 ein Klick wartet, auch auf eine einzelne Vorlage (`nur`) · 2 vorausgezeichnet (der Zeiger ruht auf der Karte) · 1,5 alle Vorlagen · 1,4 was die einzelne kostet · 1,1 was alle kosten · 1 Stile (`nebenbei`). Wer etwas nur für eine Karte braucht, sagt `nebenbei: true`; klickt jemand darauf, hebt `GBENTWURF.eilig(opt)` es hoch.
- **Was dauert, sagt wie lange:** `FORTSCHRITT.neu(name, { teil: sekunden }, zeige)` (`core/haeppchen.js`) lernt aus den fertigen Teilen, wie schnell dieser Rechner ist. `F.ist(teil, 0 … 1)`, `F.ende(gut)`, `p.satz` („noch etwa 8 Sekunden“), `p.anteil`. Für einen Garten: `GGIDEEN.unterwegs(n)` zeigt es in einer eigenen Zeile mit Balken (`MELDUNG.fort`, verdrängt keinen Hinweis) und auf jeder Karte mit der Klasse `wird`. Der Helfer meldet seinen Stand über `opt.sagt(0 … 1)`.
- **Vorausgebaut heißt: genauso, wie es im Entwurf liegt** (`GB3D.vorbau`, gesucht über Typ und Angaben). Ändert der Entwurf danach noch eine Angabe, baut die Seite alles ein zweites Mal, am Stück. So war es bei Hecken, die aneinanderstoßen (`GBSTOSS`): Das kommt jetzt vorher. `planer_tempo_gross` zählt, was nicht wiedergefunden wird.
- **Wie viel ein Garten enthalten darf** (gezählt mit den fertigen Gärten bis V55 auf 7900 m², Vogelblick, ein bewegtes Bild): leer 0,67 Mio Dreiecke und 63 Aufrufe, „Waldgarten“ einmal 1,4 und 162, viermal 3,6 und 180, achtmal 6,7 und 204; am Boden bis zum 1,6-Fachen. Je Stück: Pflanze aus dem Pflanzplan 1100, Beet 2000, Möbel 3000, Weg 500 je Meter, Hecke 2900 je Meter (Stücke bis etwa 10 m, dann gedeckelt), Hügel 40000, Wiese 50000 bis 60000 je Fläche, egal wie groß. Vorschlag für einen Büro-Laptop, geschätzt: höchstens 2 Mio über dem leeren Grundstück.
- **Die 15 Vorlagen (V56) auf 7900 m²:** alle einmal gezeichnet nach 19 Sekunden, die schwächeren besser nach 73, mit Preisen 107 (im Helfer, nebenher). Ein Klick auf eine, die schon da ist: 6 bis 9 Sekunden für 96 bis 148 Dinge; auf eine, die noch fehlt, 4 bis 7 mehr. Auf 25.500 m²: 8 bis 11 Sekunden und 15 mehr, auf 50.000 m² 27 mehr.
- **Solange ein Garten gelegt wird, zeichnet ein stehendes Bild seltener** (`HAEPPCHEN.arbeit(promise)`, `core/haeppchen.js`, 1.1.2027): Ohne Grafikkarte gingen von 123 Sekunden 116 in immer dasselbe Bild, jedes bewegte Blatt verlangte ein neues. Kostet ein Bild mehr als 40 ms und bewegt sich niemand, bekommt das Bild höchstens ein Drittel der Zeit: 24 Sekunden auf 2500 m². Mit Grafikkarte ändert sich nichts. Soll ein festgehaltenes Bild sich auflösen (`BLENDE.kommt`), zählt wieder jedes Bild, sonst zeigte es den Garten von vorher.
- **Solange jemand auf ein Fenster wartet, steht der Garten dahinter still** (`HAEPPCHEN.arbeit(promise, true)`, 1.1.2027): Was sich darin nur bewegt (ein Blatt, das Wasser), wird nicht gezeichnet; was sich ändert und wer sich umsieht, schon. Das gilt für die Bilder im Fenster „Ideen“ (`id_bild.js`, `id_auge.js` `frage`) und nur dort, wo ein Bild mehr als 40 ms kostet. Vier Bilder auf einmal und zwei hinterher, ohne Grafikkarte: 67 statt 78 Sekunden, so schnell wie ganz ohne Garten. Auf die nächste Frage wartet es 0,3 Sekunden, sonst hielte ein Bild dazwischen jede einzelne auf.
- **18.235 m² mit 23 Flächen und Wegen von heute, Vorlage „Naturgarten“, 397 Dinge** (1.1.2027, `tools/planer/tempo_vorlage.py` und `tempo_profil.py`, nichts gezeichnet, `hart` = wie mit Grafikkarte): 51 Sekunden vom Klick bis alles steht, davon 16,7 der Helfer. Das Bild stand zweimal still, 3,6 und 2,1 Sekunden, beide Male `BELAGWEG`: 63.000 Dreiecke fragten jedes von über tausend Stücken. Jetzt fragt ein Dreieck nur die Stücke in seinen Quadraten von 2 m, und alles läuft zwischen den Bildern: 1,2 statt 5,4 Sekunden Arbeit, kein Stillstand mehr. **Was noch steht, in dieser Reihenfolge:** der Boden unter den neuen Dingen (`GB3D.sync` → `setze` → `wirke`, `formen_rein.js`, 1,3 und 1,5 Sekunden), die Ansicht danach (`zeigeKarte` → `da` → `build`, 1,6), das Auflegen auf den Boden (`steige` → `drape`, 1,6). Ohne Grafikkarte gibt `gb_entwurf.js` den Helfer nach zehn Sekunden auf (`geduld`, `weich()`), dann rechnet die Seite Minuten lang selbst; seit `HAEPPCHEN.arbeit` bekommt der Helfer dort zwei Drittel der Zeit, mehr Geduld ab 8000 m² wäre einen Versuch wert.
- **Offen:** Eine Blumenwiese bekommt höchstens 2100 Pflanzen (`ALLE` in `gb_pflanzung.js`), voll dicht ist sie bis etwa 75 m². Auf 1700 m² steht gut eine Blume je m².

## Fallen

- three behält die erste Größe einer Textur: vor dem Tausch `dispose()`, für alle Kopien (`FEIN.da`). Gleiche Quelle mit anderer Anisotropie liegt zweimal auf der Karte.
- Farben bekommen keinen Platzhalter: der Code fragt an mehreren Stellen `map.image`, ob das Foto da ist.
- `FARBBUENDEL` legt quer über Stoffe nur solche ohne eigenes Programm zusammen, sonst je Stoff. Lack und Zink tragen seit dem 1.1.2027 `FOTO`; nachgezählt blieb es bei gleich vielen Aufrufen (62 bis 74).

## Zeichenprogramme unter Windows (1.1.2027)

Gemessen in Chrome 159 auf GitHubs Windows-Rechner (ohne Grafikkarte), jedes Programm allein. Übersetzt werden sie dort von Microsofts Übersetzer, nebeneinander nur gut doppelt so schnell wie nacheinander. Das ist der größte Brocken vor dem ersten Bild.

| Programm | ms |
|---|---|
| ein gewöhnliches großes (Wand, Dach, Lack, Zaun, Hecke, Blätter, Stein, Halm, Tiere) | 400 bis 500 |
| Ferne, Wasser | 545, 587 |
| Beläge, davon die Straße | 1183, davon 500 |
| Boden, davon der Ton der Erde | 1345, davon 290 |
| kleine (Himmel, Schatten, Nachbearbeitung) | 5 bis 90 |

- **Vor dem ersten Bild** wartet die Seite auf 12 bis 13 große (vorher 15 bis 16).
- **Was ein gewöhnliches teuer macht** (weggelassen, in Prozent): Regen und Schnee 19, kleine Lampen 8, sechs Lampen 5, Schatten der Hügel 4. Gleiche Teile als echte Schleife zu schreiben bringt zusammen nur 12.
- **Nächster Besuch:** Solange der Browser offen ist, 20 statt 400 ms. Nach dem Schließen macht Chrome dort alle neu, auch wenn es nur eines ist.

### Schon auf der Startseite gemacht (1.1.2027)

Chrome und Edge behalten ein übersetztes Programm, solange sie offen sind, für jede ihrer Seiten. Die großen Programme vor dem ersten Bild sind in allen Gärten Buchstabe für Buchstabe dieselben, bei jedem Fenster, jeder Karte, jeder Stunde. Darum macht sie ein Helfer schon, während jemand die Startseite liest oder auf der Karte zeichnet (`viz3/planer/programme_vor.js`, `PROGRAMMEVOR.bald()`).

| Windows, 4 Kerne, Garten „hang“ | erster Besuch | nächster |
|---|---|---|
| ohne | 5,7 s | 4,0 s |
| mit | 3,2 s | 2,9 s |
| mit, aber nach 4 Sekunden weitergeklickt | 3,9 s | 2,9 s |

Zeit bis zum ersten Bild, je zwei Läufe in Chrome auf GitHubs Windows-Rechner, hintereinander auf derselben Maschine (sie sind verschieden schnell: auf einer anderen 9,7 ohne und 4,9 mit). Nach 6,6 Sekunden sind alle fertig. Die Startseite bleibt dabei flüssig: das längste Bild stand 50 ms.

- **Die Liste** `programme.json` (68 Programme, 77 kB über die Leitung) schreibt `python3 tools/planer/programme.py <gebauter Ordner>` nach jedem Bau: Es öffnet drei Gärten als Bürolaptop und schreibt mit, was sie verlangen, das Teuerste zuerst. Beim Veröffentlichen ist das ein eigener Schritt nach „Bauen“ (47 Sekunden). Fehlt die Liste, macht jeder Garten seine Programme selbst, wie vorher.
- **Wiedergefunden wird nur, was gleich ist:** beide Texte, die Plätze der Attribute und die Erweiterungen, die der Kontext vorher angefordert hat (`WEBGL_clip_cull_distance`, `OVR_multiview2`, `WEBGL_multi_draw` zählen). Und jemand muss nach dem Übersetzen nach `LINK_STATUS` gefragt haben, sonst hebt Chrome es nicht auf.
- **Darum nie eine Zahl des Gartens in einen Shadertext** (Größe, Anzahl, Stunde), immer als Uniform. `planer_programme_vor:weg` prüft es an drei Gärten, einer davon nicht in der Liste, einer bei Nacht.
- **Wie viele zugleich:** zwei bei 4 Kernen, sonst drei. Alles, worauf das erste Bild wartet, ist auf 4 Kernen nach 3,4 Sekunden fertig, eines nach dem anderen nach 5,6.
- **Nicht** am Handy, in Firefox und Safari (dort nicht gemessen), ohne Grafikkarte, im Datensparmodus, unter 4 Kernen und in der einfachen Ansicht (andere Texte). `?ohneprogramme` schaltet es ab, `?programme=an` erzwingt es.
- **Bringt nichts:** die Programme erst am Anfang der Gartenseite anzustoßen (8,5 bis 9,6 statt 9,7 Sekunden). Sie nehmen der Seite die Kerne weg.

### Im offenen Garten steht die Seite für keines mehr (1.1.2027)

- **Ein Ding, dessen Programm noch entsteht, fehlt so lange im Bild** (`render/programme.js`). Für die Schatten galt das bisher nicht: Beim Legen einer Vorlage stand die Seite, bis die zwei Programme für die Schatten der gemalten Pflanzen fertig waren, unter Windows je eine halbe Sekunde. Jetzt wirft so ein Ding einen Moment lang keinen Schatten, danach werden alle Schatten neu gezeichnet.
- **Dabei gefunden:** Verschwand ein Ding, während sein Programm noch entstand, galt es bis zum Ende des Besuchs als offen. Jeder Garten, den jemand danach legte, ging deshalb erst nach der längsten Wartezeit von 2,2 Sekunden auf. Das kam in jeder zweiten Öffnung vor, ohne einen Klick.
- **Prüfen:** `planer_haenger` (Browser). Er zählt Programme, auf die die Seite wartet (`TEMPO.gewartet` in `tools/planer/tempo_zaehler.js`), keine Zeit.

## Am Handy (2.1.2027)

Falkos iPhone 12 mini zeigte den Garten beim Gehen in Quadraten von 7 × 7 Punkten. Was seither gilt, steht in `docs/features/auf-dem-handy.md`, Regel 20. Hier steht, wie man es misst und was dabei herauskam.

| iPhone 12 mini in Safari | vorher | jetzt |
|---|---|---|
| hochkant (375 × 629 Punkte), stehend | 375 × 629 | 750 × 1258 |
| hochkant, bewegt | 215 × 362, nach zwei Sekunden 157 × 264 | 562 × 943, schlimmstenfalls 300 × 503 |
| quer mit den Browserleisten (812 × 265), stehend | 812 × 265 | 1624 × 530 |
| quer, bewegt | 470 × 153, nach zwei Sekunden 341 × 111 | 1218 × 397, schlimmstenfalls 649 × 212 |
| Puffer auf der Karte, hochkant (gerechnet) | 21 MB | 60 MB |
| … von der Startseite des Handys aus (375 × 812) | 27 MB | 77 MB |
| … iPhone 15 Pro Max ebenso, iPad, iPad Pro 12,9 | 35, 72, 116 MB | 83, 129, 131 MB |

- **Die Seite selbst wird nicht schwerer.** In Safari im Simulator brauchte sie mit einem gelegten Kiesgarten höchstens 1044 MB, vorher 1184 (zwei Läufe, das schwankt um hundert MB). Die Puffer liegen in Safaris Zeichenprozess, nicht in der Seite.
- **Siebenmal gedreht** liegen auf der Karte dieselben 79,4 MB an Zielen wie vorher (`planer_scharf:handy`).
- **Die Steuerung am Schreibtisch nachgerechnet** (`unit/feinheit_rein`: jemand geht und dreht sich, jedes Bild kostet von selbst bis zu einem Drittel mehr oder weniger, 40 Läufe zu fünf Minuten). Ist das Rechnen das Langsame, war sie ohne Gegenprobe mehr als die halbe Zeit gröber als nötig, mit ihr unter 15 Prozent. Ist die Karte das Langsame, findet sie ihre Stufe in beiden Fällen.

**Messen.** Ein Push auf `handy/tempo-<n>` baut diesen Stand und den von vorher (`tools/handy/tempo.txt` sagt, welcher das ist und was gemessen wird).
- **Gezählt auf Linux** (`tools/handy/tempo_zahl.py`): Aufrufe, Dreiecke, wem sie gehören, jeder Ruf an die Grafik mit Namen, Fragen, auf deren Antwort die Seite warten muss, lange Bilder, späte Programme. Gezeichnet wird dabei nichts. Dazu beide Stände Bild für Bild nebeneinander.
- **In Safari im iPhone-Simulator** (`tools/handy/tempo_mess.js` auf einem Mac von GitHub, eine Viertelstunde): `treppe` geht immer denselben Weg, reihum mit anderer Auflösung. `posten` zeichnet acht Bilder hintereinander und wartet auf die Karte. `vergleich` lässt beide Stände nacheinander laufen.

**Der Simulator ist kein iPhone.** Ein Bild braucht dort 30 bis 55 ms, gleich, ob es 42.000 oder 530.000 Punkte hat, und gleich, ob man alle Bäume, die Ferne oder alles Gepflanzte weglässt. Was dort dauert, ist der Weg des fertigen Bildes auf den Schirm in einem virtuellen Mac mit drei Kernen. Bilder in der Sekunde sagen dort also nichts über ein echtes Telefon. Zwei Dinge lassen sich trotzdem ablesen:

| ein bewegtes Bild vom Kiesgarten, ohne den Weg auf den Schirm | 0,5 | 1 | 1,5 | 2 | 3 Bildpunkte je Punkt |
|---|---|---|---|---|---|
| Vogelblick hochkant, ms | 8,3 | 11,0 | 12,8 | 19,3 | 28,1 |
| zu Fuß quer, ms | 10,1 | 13,6 | 14,8 | 21,3 | 34,6 |

Neunmal so viele Punkte wie bei 0,5 kosten bei 1,5 also nur die Hälfte mehr, und darum fängt es dort an. Und die alte Steuerung stand in Safari an allen acht Orten auf der gröbsten Stufe, obwohl das nichts brachte. Die neue bleibt auf 1,5 oder 1,25 oder geht nach einer Probe dorthin zurück.

**Ob es auf einem echten iPhone flüssig ist, und wenn nicht, woran es liegt, sagen die zwei Zeilen im Fehlerbericht** (☰ → Einstellungen). Steht dort „öfter als 30-mal in der Sekunde zeigt der Browser kein Bild“, ist es der Stromsparmodus. Steht „weniger Bildpunkte halfen nicht“, ist es das Rechnen; die Zahl dahinter sagt, wie viel davon die Seite selbst braucht.

## Vom Klick „Passt so, in 3D öffnen“ bis zum ersten Bild (1.1.2027)

Abgegangen mit den echten Diensten an einem öffentlichen Ort am Wannsee (Museum, 7.900 m²): 3 Häuser, 36 Bäume, 19 Wege, ringsum 23 Häuser und 124 Bäume, daneben der See. Hier, ohne Zeichnen: **5,1 statt 13,4 Sekunden.** Die Beispiele zeigen davon nichts: Keines liegt an einem See, und für erfundene Orte fragt der Garten kein Luftbild.

- **Der Grund eines Sees** (`bau/bau_bett.js`) fragte für 619.000 Punkte einzeln, wie weit das Ufer weg ist, und das Ufer hat ausgerundet 1.664 Ecken: 7,6 Sekunden, in denen die Seite stand. Jetzt 0,14. Das Ufer wird einmal vorbereitet (`GBFORM.randVon`), und ab 1,6 m vom Ufer fragt niemand mehr, weil der See dort nicht tiefer wird. Jede Höhe ist dieselbe Zahl.
- **Wo der Grund eben ist, bleibt das Netz grob:** 91.000 statt 313.000 Dreiecke im Gelände, in jedem Bild, das die Grafikkarte zeichnet. Geteilt wird nur noch, wo der Grund von den zwei Dreiecken des Felds abweicht.
- **`randVon` merkt sich** die letzte Zeile (wo sie den Umriss kreuzt) und den Kreis, in dem nichts in der Nähe war. Wer Punkte Zeile für Zeile fragt, bekommt sie noch einmal viermal so schnell.
- **Luftbild und gemessene Höhen** (`daten/dienstlager.js` `DIENSTLAGER`): Ohne beides geht kein Garten auf, denn daraus liest er die Dächer. Die Dienste brauchen dafür 1 bis 4 Sekunden und verbieten dem Browser das Aufheben (`no-cache`) oder sagen nichts dazu, dann hebt er auch nichts auf. Darum liegen die Antworten jetzt in einem eigenen Lager, dem Cache `gp-dienste`: höchstens 24, 30 Tage lang, 1 MB je Garten. Schritt 3 füllt es, sobald Karte und Luftbild stehen (`VORAB.voraus`, zusammen mit den amtlichen Dächern), der Garten liest daraus, und **beim nächsten Öffnen ist es auch noch da**. Kommt eine Antwort zu spät für diesmal, ist sie das nächste Mal da. Die amtlichen 3D-Häuser kommen nie hinein, ihre Lizenz erlaubt das nicht.
- **Dieselbe Adresse** entsteht nur aus derselben Rechnung: `VORAB.umland(paket)` und `VORAB.hoehen(paket)` sagen beiden Seiten, welches Stück Land gemeint ist.
- **Unter Windows gemessen** (GitHubs Rechner, vier Kerne, keine Grafikkarte, `tempo_dorf.see()`, keine Anfrage nach draußen), Sekunden bis zum ersten Bild, zwei Durchgänge:

  | | erster Besuch | zweiter Besuch |
  |---|---|---|
  | vorher (31.12.) | 21,7 / 21,7 | 19,7 / 20,2 |
  | jetzt, der Garten direkt geöffnet | 8,4 / 8,3 | 4,6 / 4,5 |
  | jetzt, nach der Karte wie im echten Ablauf | **6,2 / 6,0** | **4,9 / 4,7** |

  Die längste Pause, in der die Seite nicht antwortet, sank von 15,5 auf 2 Sekunden. Danach ist nichts Großes mehr übrig: Der Browser selbst braucht 1,3 Sekunden, das Zeichnen 0,8, alles andere je unter 0,15.
- **Messen:** `tempo_dorf.see()` in `tools/planer/` ist ein erfundener Garten dieser Größe an einem See. Geprüft in `planer_bau3d_bett`, `planer_dienstlager` (Einheiten) und `planer_karte_dachform` (Browser).

## Einen ganzen Garten zurücknehmen (1.1.2027)

„Rückgängig“ nach einer Vorlage, bis der alte Garten wieder dasteht, auf dem Prüfrechner ohne Grafikkarte: eben **0,27 statt 1,26 Sekunden**, am Hang **0,98 statt 2,7**. „Wiederholen“ ebenso.

- **Was eben noch dastand, wird nicht noch einmal ausgerechnet** (`gbau/gb_behalten.js`, `GBAU.ui.war`). Der Plan legt die fertigen Bauten weggenommener Dinge beiseite, bis zu 90 MB, das sind rund zwei Gärten; das Älteste geht zuerst. Am Handy hebt er nichts auf. Am Hang rechnete ein Schritt zurück 169 Bauten neu, jetzt keinen.
- **Jedes Ding einmal statt zweimal:** Der Garten und der Plan rechneten jedes Beet für sich aus. Jetzt nimmt der Garten eine Abschrift vom Plan (`gb_3d.js` `gebaut`), deshalb ist auch ein Wechsel der Jahreszeit nur noch halb so lang. Abgeschrieben werden nur `walks` und `cols`, denn nur daran schreibt der Garten (die Höhe am Hang). **Wer am Bau eines Dings etwas anderes ändert, ändert es auch im Plan.** Häuser, lose Dinge und was in einem Bach steht, rechnet der Garten wie bisher selbst aus.
- **Prüfen:** `garten_zurueck` (Browser; `planer` am Hang, `eigen` in Falkos Garten) zählt die Bauten, keine Zeit, und vergleicht jedes Ding mit dem Stand davor: Ecken, Farben, Türen, woran man stößt und worauf man geht. `planer_behalten` (Einheiten).

## Die Pläne in der Bibliothek (1.1.2027)

Im Regal „Gärten“ stand nach dem Öffnen „0 von 17, noch etwa 25 Sekunden“, und die begannen erst Sekunden nach dem ersten Bild. Es sind noch dieselben Gärten, auf das Byte: 138 Gärten auf den 69 Grundstücken des Testfelds.

| ein Rechenwerk, Sekunden | alle einmal, vorher | jetzt | bis zum letzten Preis, vorher | jetzt |
|---|---|---|---|---|
| 6.700 m², öffentlicher Ort am Wannsee | 34,2 | 18,9 | 95,5 | 52,8 |
| 1.560 m² am Hang (`beispiele/hang.json`) | 19,7 | 10,8 | 52,3 | 38,2 |
| dasselbe Regal im Browser (6.700 m², ohne Grafikkarte), ab dem ersten Bild | 39,6 | 20,7 | 89 | 47 |

- **Was im Motor langsam war** und jetzt einmal statt tausendmal gerechnet wird: die Sonne eines Tages (`gplan_sun.js` `daySun`), was ein Schritt auf dem Wegenetz kostet (`entwurf_netz.js`), welche Kanten sich beim Ausschneiden überhaupt berühren (`entwurf_schnitt.js`), wie weit es bis zur nächsten Zelle ist (`entwurf_raster.js` `weite` merkt sich die letzten zwölf Fragen), das größte Rechteck und der einzelne Weg (`entwurf_form.js`).
- **Am Hang** ging die Hälfte der Zeit in den Erdaushub (`formen_rein.js` `bilanz`). Ob ein Punkt auf einem Platz liegt, fragt er zuerst dessen Kasten (`rand().drin`, `aus`). Die Höhe vor und nach einem Platz kommt aus einem Durchgang statt aus zweien. Wer dieselben Plätze noch einmal legt, misst nicht neu (`FORMENREIN.merke`).
- **Die Preise** kommen zuletzt, weil dafür jedes Ding gebaut wird. Was in mehreren Gärten steht, wird es nur einmal (beim Reihenhaus die Hälfte).
- **Mehrere Rechenwerke teilen sich ein Regal** (`gbau/gb_entwurf.js` `geteilt`): drei ab acht Kernen, zwei ab vier, eines am Handy und wo der Prozessor auch die Bilder zeichnet. Jedes zeichnet jeden n-ten Garten. Wer bleibt, entscheidet sich aus den Noten aller (`ENTWMOTOR.bleiben`), also gleich, egal wie viele es sind. Die Helfer gehen, sobald das Regal steht; fällt einer aus, zeichnet das erste seinen Teil mit. `?faeden=n` stellt die Zahl ein.
- **Der Anfang:** Das Regal wartete anderthalb Sekunden und sah dann nach, ob die Pflanzen da sind; waren sie es nicht, noch einmal beim nächsten Anlass. Jetzt holt es sie selbst und beginnt, sobald das erste Bild steht und sie da sind (`entwurf_ein.js` `beginne`). Am Handy bleibt es dabei, dass erst das Aufklappen etwas zeichnet, und in Falkos Garten ohne Wunsch zeichnet weiter niemand etwas.
- **Die Ansage** rechnet je Garten 0,2 Sekunden und eine je 8.000 m², am Hang 0,3 mehr, geteilt durch die Rechenwerke, und stellt sich nach den ersten Plänen darauf ein, wie schnell dieser Rechner ist.
- **Beim nächsten Besuch wird nichts mehr gezeichnet** (`entw_lager.js`, nur im Planer, nicht in Falkos Garten). Ein fertiges Regal bleibt im Browser, gepackt 300 bis 600 kB, die letzten acht. Jedes Rechenwerk legt seinen Teil selbst ab, und das erste gibt beim nächsten Mal alles auf einmal aus, mit Preisen. Der Name ist ein Abdruck aus Grundstück, Wünschen, Klima, Boden, Pflanzen und dem Rechenwerk selbst: Ändert sich etwas davon, wird neu gezeichnet. `?ohnevorrat` schaltet es ab, `?vorrat=neu` zeichnet einmal neu. Beim ersten Besuch fragt niemand nach, denn ob es den Speicher gibt, weiß die Seite schon vom Laden her. Das erste Rechenwerk startet gleich nach dem ersten Bild, während die Pflanzen noch kommen (`GBENTWURF.ruf`), und malt Blätter und Blüten erst nach seiner ersten Antwort: Das Regal steht damit 0,35 statt 0,55 s nach dem ersten Bild, auf GitHubs Rechnern ohne Grafikkarte waren es zwischen Pflanzen und erster Frage bis zu 6 s.

  | Sekunden nach dem ersten Bild, zwei Rechenwerke | erster Besuch: alle Pläne | mit allen Preisen | Prozessor | nächster Besuch: alles | Prozessor |
  |---|---|---|---|---|---|
  | 1.000 m² | 3,5 | 8,8 | 27 | 0,5 | 5 |
  | 1.560 m² am Hang | 7,3 | 21,6 | 64 | 0,7 | 5 |
  | 6.700 m² | 12,2 | 30,7 | 85 | 0,8 | 6 |

- **Was vom Gerät soll, geht ganz:** Wer sich an einem fremden Rechner abmeldet und seine Gärten mitnimmt (`ABLAGE.vergiss`), nimmt auch Luftbild, Höhen, Pläne und ferne Landschaft mit (`gp-dienste`, `gp-plaene`, `gp-vorrat`, `gp-ferne`).
- **Prüfen:** `planer_tempo_motor`, `planer_tempo_helfer`, `planer_vorschlaege_teile`, `planer_plaene_lager` (Einheiten; sie zählen Schritte, keine Zeit) und `planer_plaene` (Browser). Wer am Motor etwas schneller macht, vergleicht mit dem alten Stand: `viz3/extra/entwurf/testfeld.mjs` zeichnet alle Grundstücke, und die Gärten müssen auf das Byte dieselben sein.

## Stand 27.12.2026 (Hang)

| | vorher | jetzt |
|---|---|---|
| MB, auf die das erste Bild wartet | 23,5 | 10,8 |
| Programme beim ersten Bild (Weimar, 108 Häuser) | 51 | 41 |
| Rechenzeit der Module (dieser Rechner) | 1,7 s | 1,1 s |
| Aufrufe / Dreiecke aus der Luft | 40 / 0,22 Mio. | gleich |

Offen: große Programmteile erst bei Bedarf (`garten.js` ist mit 4,2 MB der größte Brocken), kleineres Himmelslicht (1,5 MB).
