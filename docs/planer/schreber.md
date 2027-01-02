# Ein Garten aus der Anlage: Schrebergärten auf der Karte

Falko, 30.12.2026, 18:09 (F9): „Und funktioniert er auch für kleinere Schrebergärten die auf der Karte irgendwo gewählt werden in de? Prüfe das mal, du solltest ja Schrebergärten gut erkennen können an der Form und Kontur. Die Gärten sollten dann eigene ‚grundstücke‘ oder besser gesagt Gärten sein.“

**Vorher:** nein. Das Kataster kennt eine Anlage als ein großes Flurstück, ein Klick nahm 30.000 m². Man konnte seinen Garten nur von Hand zeichnen.
**Jetzt:** Ein Klick meint den Garten darunter. Nach ein bis zwei Sekunden steht seine Grenze da, mit Maßen und Fläche, und man zieht sie zurecht.

## Wie man seine Anlage findet

Ein Schrebergarten hat keine Adresse. Man kennt den Namen der Anlage, und jeder schreibt ihn anders: KGV, KGA, Gartenverein, Schrebergärten, mit Parzelle, mit „e. V.“. So gefragt findet die Ortssuche oft nichts oder etwas Falsches („KGV …“ einen Hubschrauberlandeplatz, „Kleingartenverein …“ eine Anlage in einer anderen Stadt). Sie kennt aber ein Wort für alle solchen Orte, gleich wie sie dort heißen: „Kleingartenanlage“. Darum schreibt `SUCHE.anlage` die Frage um („KGV Seilbahn, Parzelle 12, Leipzig“ → „Kleingartenanlage Seilbahn, Leipzig“) und fragt erst danach mit den Worten des Nutzers. Elf Schreibweisen für sechs Orte ausprobiert: Vorher führten drei hin, jetzt zehn; die elfte Anlage kennt die Karte nicht. Dann steht da: „Versuch es mit der Straße davor, oder nur mit dem Ort.“

**Auch eine Adresse führt oft in eine Anlage** (das Vereinsheim, die Straße davor). Bis V83 nahm der Planer dann das ganze Flurstück, zum Beispiel 46.000 m², und zeigte es so klein, dass jeder Garten am Handy zehn Punkte breit war. Jetzt ist nichts gewählt, die Karte geht nah heran, und es wird nach dem eigenen Garten gefragt (`zeigGeraten` in `planer/start.js`). Wer die ganze Anlage will, tippt einen Garten an und nimmt dann „Ganze Anlage“.

Wurde nur ein Ort gefunden, führt ein Klick auf das Bild dorthin und näher heran.

## Woher die Grenze kommt

1. **Ist hier überhaupt eine Anlage?** Gefragt wird nur bei einem Flurstück über 1.000 m² oder wenn gar keins kommt. Zuerst die Karte des Bundes (basemap.de, eine Kachel), dann OpenStreetMap: Manche Anlagen stehen nur dort, zum Beispiel in München und Nürnberg. Kleine eigene Flurstücke bleiben, wie das Amt sie kennt (in Stuttgart zum Beispiel sind viele Gärten einzeln eingetragen).
2. **Hat jemand den Garten in OpenStreetMap eingezeichnet?** Dann gilt genau diese Grenze, samt Nummer. Nur die Nummer, nie ein Name. Häufig in Berlin und Hannover, sonst selten.
3. **Sonst das Luftbild.** Ein kleines Netz sagt für jeden halben Meter viererlei: wie sehr er nach einer Grenze zwischen zwei Gärten aussieht (Hecke, Zaun, Weg, oder nur die Linie, an der ein Rasen aufhört), ob er in einem Garten liegt, ob er zum Dach einer Laube gehört, und ob er zu genau dem Garten gehört, in den jemand geklickt hat. Es schaut zweimal hin: erst um den Klick herum, dann mit dem gefundenen Garten in der Mitte und gespiegelt. Aus dem Stück „mein Garten“ wird ein Umriss mit so vielen Ecken, wie er braucht. Dazu kommen engere und weitere Lesarten und die besten Rechtecke aus den Grenzlinien; was davon vorn steht, sagt eine Schätzung, wie viel vom echten Garten jede Lesart trifft. Liegt die Spitze einer Ecke auf dem Weg, wird sie schräg abgeschnitten, so wie an vielen Wegkreuzungen.
4. „Anderer Vorschlag“ zeigt bis zu drei weitere, „Ganze Anlage“ nimmt doch das Flurstück, „Selbst zeichnen“ geht immer. Kommt kein Flurstück (in Bayern wird es von einem Bild abgelesen, das klappt nicht überall), reicht das Luftbild allein.

5. **Kennt keine Karte eine Anlage,** das Flurstück hat aber mehr als 2.500 m², fragt der Kasten daneben: „Ist nur ein Teil davon dein Garten?“ Der Knopf „Auf dem Luftbild suchen“ geht denselben Weg wie Punkt 3 (`garten('teil')`), „Ganzes Grundstück“ nimmt es zurück. Das hilft in Anlagen, die niemand als Anlage führt (Jena), und bei gepachteten Stücken. Als Schrebergarten gilt so ein Garten nicht, denn das weiß dort niemand.

Beim Weitergehen steht im Paket, woher die Grenze kommt („vom Luftbild abgelesen“, „in OpenStreetMap eingezeichnet“), und dass es ein Schrebergarten ist: Regeln und Entwürfe richten sich danach (`docs/features/kleingarten.md`).

## Die Laube

In keiner amtlichen Karte steht sie zuverlässig, auf dem Luftbild sieht man sie. Aus den Dachstücken des Netzes werden Rechtecke, parallel zu einer Seite des Gartens (neun von zehn eingezeichneten Lauben stehen so, auf zwei Grad genau), die Wände 25 cm hinter der Dachkante. Ab 8 m² heißt so ein Rechteck Laube, darunter Schuppen; die Höhe ist die übliche, nicht gemessen.

- Die eigene Laube steht in Schritt 3 („Das habe ich gefunden“) schon da, wie ein Baum vom Luftbild: verschieben, ändern, wegnehmen. Bäume werden auf ihrem Dach nicht mehr gesucht. Der Knopf „Meine Laube einzeichnen“ erscheint nur noch, wenn keine gefunden wurde.
- Die Lauben der **ganzen Anlage** stehen in 3D um den Garten, wo keine Karte schon ein Haus kennt (in drei Anlagen 44, 56 und 19 statt 4, 9 und 5). Die nahen sind sofort da, die fernen kommen nach, während man Schritt 3 ansieht. Wie weit die Anlage reicht, sagt die Karte des Bundes (`schreber_anlage.js`).
- Zwei Lauben Rücken an Rücken auf der Grenze sind von oben ein Dach. Teilt die Grenze es sauber in zwei Stücke, die beide für eine Laube reichen, bekommt jeder Garten seine. Auch zwei, die sich nur an einer Ecke berühren, werden wieder zwei: Füllen zwei Rechtecke das Stück viel besser als eins, sind es zwei (auf 444 Ausschnitten 47 Lauben besser, 3 schlechter).
- Ein Beet mit dunkler Erde sieht von oben aus wie ein Dach, aber es wirft keinen Schatten. Wohin die Schatten auf diesem Foto fallen, sagen die Lauben, bei denen das Netz sicher ist. Ist der Boden auf dieser Seite heller als das Dach selbst, muss das Netz so sicher sein wie bei jenen (bei den Nachbarn fallen so 11 falsche weg und eine echte). Unter Wolken, wenn kein Dach einen Schatten wirft, wird danach nicht gefragt.
- **Welches Dach?** Etwa die Hälfte ist flach, und bei fast jedem zweiten Giebel läuft der First über die kurze Seite. Beim Öffnen des 3D-Gartens wird darum jede der 80 nächsten Lauben, die niemand vermessen hat, am Luftbild angesehen (`SCHREBERHAUS.dach`, gefragt wird `DACHLICHT` aus `daecher.md`, dem die Laube so groß gezeigt wird wie ein kleines Haus). An 137 mit dem Auge gelesenen Dächern stimmen Form und First in 77 von 100 Fällen, vorher mit dem Giebel längs für alle in 27. Das amtliche Modell stimmt an denselben zu 76 %, es bleibt, wo es eine Laube kennt.
- Kleine Häuser der amtlichen Karte sind in der Anlage auch Lauben, selbst wenn ihr gemessenes Dach darüberkommt.
- Was ebenso gut ein Beet oder ein Schatten sein kann (unter 70 % sicher), bleibt weg. Ebenso ein Dach, um das herum kaum Garten liegt: Von zwölf solchen war an 3.929 geprüften Dächern keins eine Laube, es waren Schatten auf der Straße. Von Nachbarn kommen nur Lauben ab 8 m², keine Schuppen.
- In 3D sieht eine Laube aus wie eine: lasiertes oder gestrichenes Holz oder Putz, Fenster zum Hinaussehen, manche mit Läden oder einer Glastür, das Dach in der Farbe vom Foto, auch ein flaches. Die Tür liegt, wo davor Platz und möglichst Sonne ist, nie an der Hecke. Zwei Nachbarn haben nie dieselbe Wand. Anstrich, Fenster und Tür sind erfunden, wie bei jedem Haus (`bau/bau_look.js`, `bau_wand_plan.js`).
- Wer später nur die Grenze ändert, bekommt keine zweite: Gesucht wird nur auf neu dazugekommenem Boden.

## Das Tor

Keine Karte sagt, wo man hereinkommt. Es ist die Seite am Weg der Anlage, und hinter der liegt kein anderer Garten. Genau das sieht das Netz: Es sagt für jeden halben Meter, wie sehr er nach dem Inneren eines Gartens aussieht. Gefragt wird 1 bis 2,5 m hinter jeder Seite. Kennt eine Karte den Weg, zählt er ebenso viel, eine Straße weniger. Auf der Seite sitzt das Tor in der Mitte, oder neben der Laube, wenn sie dort steht.

An 443 eingezeichneten Gärten, deren Nachbarn auch eingezeichnet sind:

| | bis V67 | jetzt |
|---|---|---|
| am Weg oder wenigstens an keinem Nachbarn, nicht in der Ecke | 79 % | 99 % |
| in einer Ecke | 16 % | 0 % |
| beim Nachbarn | 5 % | 1 % |

Ohne jeden Weg aus der Karte sind es 98 %. Steht dort ein Zaun oder eine Hecke, hängt an der Stelle ein offenes Gartentor zwischen zwei Pfosten (`bau3d.md`, „Das offene Tor“). Im Paket: `tor` (`karte.md`).

## Die Hecke zwischen zwei Gärten

Vom Foto kommen Hecken oft in einem Zug an der ganzen Gartenreihe entlang, 90 bis 140 m. Davon gehört das Stück an der eigenen Grenze zum Garten, der Rest zu den Nachbarn. Solche Hecken werden darum geteilt (`RINGSUM.teile`): Was in Schritt 3 angekreuzt ist, wird gezählt und steht in 3D, die Hecken der Nachbarn stehen ringsum mit. In einer Anlage sind sie 1,20 m hoch, solange niemand etwas anderes misst oder sagt.

## Wie sicher ist das?

Gemessen an 529 eingezeichneten Gärten auf 80 Luftbildern, die das Netz nie gesehen hat. „Trifft“ heißt: Der Vorschlag und der eingezeichnete Garten haben mehr als 70 % gemeinsam. Mehr als 90 % sind selten möglich, weil die Zeichnungen selbst auf etwa einen Meter genau sind.

| | bis V67 | 1. 1., nachts | jetzt |
|---|---|---|---|
| erster Vorschlag | 72 % | 76 % | 82 % |
| einer der ersten zwei | 81 % | 82 % | 86 % |
| einer von vieren | 86 % | 85 % | 89 % |
| Rechenzeit des Netzes nach dem Klick | 1,0 s | 0,3 s | 0,5 s für zwei Blicke |
| einmal zu laden, beim ersten Klick in eine Anlage | 102 kB | 306 kB | 599 kB |

(Dieselben Gärten für alle Spalten, ohne Hessen, dessen Dienst keine Maschinen mag. Darum andere Zahlen als am 30.12. mit 74, 84 und 89 %.)

Lauben: In 355 dieser Gärten ist fast jede eingezeichnet. 79 % werden gefunden (mehr als 40 % gemeinsam), 94 % der gezeichneten Rechtecke sind wirklich eine. An den 444 anderen, nach denen ausgewählt wurde, sind es 81 und 92 % (mit dem Netz davor 77 und 90 %); an mehr als jeder zweiten falschen Stelle steht auf dem Foto doch eine, die nur niemand eingezeichnet hat. Die Fläche stimmt in der Mitte, bei der Hälfte auf knapp 20 % genau.

Vor dem ersten Netz, nur nach Helligkeit und Farbe der Kanten, traf der erste Vorschlag 17 %.

**Wo es schwer wird:** unter dichten Baumkronen, in Gärten ohne sichtbare Trennung, im Winterbild mit langen Schatten. Jeder sechste Garten hat mehr als vier Ecken. Der erste Vorschlag trifft sie so oft wie die mit vieren (81 und 82 %, vorher 74 und 76 %), die fünfte Ecke selbst zeichnet er aber erst bei jedem siebten, und jede zweite davon ist wirklich eine. Deshalb steht dort immer „Vom Luftbild abgelesen“ und die Bitte, die Linie anzusehen.

Die Luftbilder von Nordrhein-Westfalen, Hamburg, Bremen, Sachsen-Anhalt und Schleswig-Holstein antworten unseren Rechnern nicht. Dort ist nichts gemessen; im Browser kommen sie, und das Netz kennt Bilder aus acht anderen Ländern.

## Aufbau

- `viz3/src/grund/karte/schreber.js` (`SCHREBER`): wer in welcher Reihenfolge gefragt wird. An OpenStreetMap geht nur die Stelle des Klicks.
- `viz3/src/grund/karte/schreber_bild.js` (`SCHREBERBILD`): schneidet das Stück Foto zurecht, fragt das Netz zweimal (`karten`) und gibt die Vorschläge zurück (`finde`).
- `viz3/src/grund/karte/schreber_umriss.js` (`SCHREBERUMRISS`): vom Stück auf der Karte zum Umriss. Einmal um den Rand, die Ecken, die wenig sagen, fallen weg, die übrigen werden gefeilt; jede Ecke über vier muss sich lohnen.
- `viz3/src/grund/karte/schreber_rechteck.js` (`SCHREBERRECHTECK`): die Rechtecke aus den Grenzlinien, rund zwanzigtausend werden gewogen.
- `viz3/src/grund/karte/schreber_wahl.js` (`SCHREBERWAHL`): alle Lesarten, ihre Merkmale und `GUT`, was jedes Merkmal wert ist (angepasst an 554 Gärten, geprüft an anderen). `stutze` schneidet die Ecke ab, deren Spitze in keinem Garten liegt, wenn eine verschobene Ecke es nicht ebenso gut täte.
- `viz3/src/grund/karte/schreber_laube.js` (`SCHREBERLAUBE`): von den Dachstücken (`einzeln`: zwei, die sich berühren) und ihren Schatten (`mitSchatten`) zu Häusern im Paket; `samt` bringt sie in die Funde von Schritt 3, `trageEin` die der Nachbarn in die Umgebung (`viz3/planer/weiter.js`).
- `viz3/src/grund/karte/schreber_anlage.js` (`SCHREBERANLAGE`): wie weit die Anlage reicht, die Karten des Netzes für alles darin, und was von kleinen Häusern der Karte eine Laube ist.
- `viz3/src/grund/karte/schreber_tor.js` (`SCHREBERTOR`): wo das Tor ist.
- `viz3/src/grund/karte/schreber_netz.js` (`SCHREBERNETZ`): rechnet das Netz neben der Seite (Worker). Die Faltung läuft in einem WebAssembly-Kern von zwei Kilobyte (`tools/planer/schreber/falte.c`), siebenmal so schnell wie in JavaScript; ohne WebAssembly geht es langsamer genauso. Wie das Netz gebaut ist, darf seine Datei selbst sagen (`von`), ein besseres braucht also kein neues Programm.
- `viz3/planer/netz/`: die Gewichte, erst beim ersten Klick in eine Anlage geladen, und woraus sie gelernt sind.
- `viz3/src/grund/karte/grenze.js`: der Klick (`nimmHier`, `ob`, `suchGarten`, `ohneFlur`), `viz3/planer/start.js`: die Worte daneben.

Prüfungen: `viz3/test/unit/schreber.test.mjs` (erfundene Anlagen, Netz gegen Rechnung nach Lehrbuch), `viz3/test/planer_schreber.py` (eine gemalte Anlage im Browser, Laptop und Handy), `viz3/test/planer_schreber_laube.py` (die Laube und die Hecken in Schritt 3, die der Nachbarn und das Tor in 3D), `viz3/test/unit/schreber_tor.test.mjs` (das Tor), `viz3/test/unit/planer_bau3d_laube.test.mjs` (wie eine Laube aussieht).

## Woran es lernt

An Gärten, die Menschen in OpenStreetMap eingezeichnet haben (8.139 Gärten, 1.117 Luftbilder aus acht Ländern), samt den Lauben dort. Seit dem 31.12. auch an Anlagen, deren Gärten im Kataster einzeln als Flurstück stehen: 17.332 weitere Gärten auf 2.465 Luftbildern, auf Zentimeter genau vermessen. Vor dem Lernen wird jede Zeichnung bis zu drei Meter weit so gerückt, dass sie auf ihrem Foto sitzt, und Gärten, deren Grenze niemand sehen kann, bleiben draußen.

**Echte Gärten bleiben draußen:** Bilder und Umrisse liegen nur auf dem Rechner, der gerade lernt, und nie im Repo.

**Noch einmal lernen** (`tools/planer/schreber/`, braucht node und Python mit numpy, pillow und torch):

```
python lernen.py holen        # Gärten, Lauben und Anlagen aus OpenStreetMap, Flurstücke der Ämter, die Luftbilder
python lernen.py lehren       # jede Zeichnung auf ihr Foto rücken, weglassen, was niemand sehen kann
python lernen.py lernen 4.5   # so viele Stunden, auf vier Kernen; nach einer Unterbrechung mit --weiter
python lernen.py messen --netz /tmp/schreber/netz   # wie oft damit die Vorschläge treffen, und die Zahlen GUT dazu (ohne --netz: das Netz der Seite)
```

Alles liegt in `/tmp/schreber` (`--ort`), auch das neue Netz. Ist es besser, kommen seine zwei Dateien nach `viz3/planer/netz/schreber.*` und die Zahlen nach `schreber_wahl.js`. Mit `--land SL,BE --je 20` läuft eine kleine Probe. Gemessen wird in Anlagen, die beim Lernen nicht dabei waren: die eine Hälfte zum Auswählen (`waehlen`), die andere nur für die letzte Zahl (`pruefen`).

## Offen

- Die Ecken über vier sicherer sehen: Die Karten des Netzes verraten eine abgeschnittene Ecke nur, wo der Weg deutlich ist. Mehr gäbe wohl erst eine eigene Karte „Ecke“ her, gelernt an den 17.332 vermessenen Gärten.
- Die Höhe der Laube messen, wo das Land seine Oberfläche misst (`karte/oberflaeche.js`).
- Lernen auch an Bildern der fünf Länder, die unsere Rechner nicht erreichen.
