# Garten gestalten – was Bach und Teich noch brauchen: Quellstein, Staustufe, Mündung, Holzsteg, Trittsteine

Auftrag `docs/plans/auftraege/garten-wasser2.md` (Nacht 15./16.12.2026), Zweig `feat/garten-wasser2`. V21f brachte den Bachlauf und
die Teiche; offen blieb dort: die Pumpe steht nicht in der Liste, ein Bachlauf kennt die Höhe des Teichs nicht, in den er mündet,
es gibt keine Quelle, keine Stufe, keinen Steg.

## Stand

| Zeit | Was | Geprüft |
|---|---|---|
| 16.12., 0:30 | **Quellstein** mit Pumpe, Schlauch und Becken in der Liste; der Tipp des Bachlaufs sagt, wenn einer fehlt | Actions-Lauf 49671099968: `garten_wasser2` 17/17, `smoke`, `gartenbau`, `garten_rahmen`, `garten_bilder` grün |
| 16.12., 4:52 | **Staustufe**, **Mündung in den Teich**, **Holzsteg**, **Trittsteine**, Höhen aller Gewässer aus einer Rechnung; mit `src` (V21g–V21j: garten-klar, garten-griff3 …) zusammengeführt | hier im Browser (Stufe „mittel“) 34/35 – die letzte Zählung der Programme fiel, weil das Bild am Graben Teile der Welt zeigt, die vorher nicht gezeichnet waren (keins unserer Dinge); geprüft wird jetzt vor dem Bild am Graben und am Ende je Ding. Actions-Lauf 49713660703 (04d1c1433) |
| 16.12., 5:27 | dieselben, Browser-Test mit der Zählung der Programme vor dem Bild am Graben | **Actions-Lauf 49716636325 (14073ba91) grün:** `garten_wasser2` 36/36, `smoke`, `garten_wasser`, `garten_teich`, `garten_korn`, `gartenbau`, `garten_bilder`, `garten_rahmen` |

## Was neu ist

### Quellstein (erster Teil)

Im Regal **„Flächen & Wege“** steht nach dem Bachlauf die Karte **Quellstein**, mit Bild aus dem Modell.

- **Aufbau:** ein gebohrter Findling, zu einem Drittel im Kiesbett; darunter liegt (unsichtbar) das Becken mit dem Abdeckgitter. Das
  Wasser quillt auf der Kuppe (eine flache Linse) und steht als schmaler Rand um den Fuß, bevor es zwischen den Kieseln versickert.
  Der Stein ist nass: dunkel und glänzend. Rund um das Bett liegen Feldsteine (sie verdecken den Beckenrand), darauf lose Kiesel.
  Alles liegt waagerecht wie ein Teich; der Findling hält die Figur auf.
- **Er ist von allen Seiten gleich** – ein Bachlauf kann an jeder Seite beginnen, gedreht werden muss nichts.
- **Seine Größe ist seine Klasse.** Mit dem Bach wachsen Stein, Becken, Pumpe und Schlauch:

  | Größe | Platz | Findling | Becken | Pumpe | Schlauch |
  |---|---|---|---|---|---|
  | allein | 1,0 m | 40 cm, etwa 70 kg | Ø 70 cm, 90 l | 600 l/h, 8 W | 13 mm, 1,5 m |
  | für ein Rinnsal | 1,2 m | 50 cm, 140 kg | Ø 90 cm, 150 l | 3500 l/h, 40 W | 25 mm, 10 m |
  | für einen Bach | 1,4 m | 60 cm, 240 kg | Ø 110 cm, 240 l | 6000 l/h, 65 W | 32 mm, 10 m |
  | für einen breiten Bach | 1,7 m | 70 cm, 390 kg | Ø 140 cm, 400 l | 10 000 l/h, 110 W | 38 mm, 10 m |

  Die drei Bach-Größen passen zu den drei Breiten des Bachlaufs (Rinnsal, Bach, breiter Bach).
- **Stückliste und Preis:** Quellstein, Wasserbecken mit Abdeckgitter, Pumpe, Spiralschlauch, Kies zum Abdecken, Feldsteine für den
  Rand – zusammen etwa 250 € (allein) bis 1000 € (breiter Bach). **Eine Pumpe je Lauf:** die Stücke des Bachlaufs tragen keine.
- **Berater:**
  - *Bachlauf ohne Quellstein:* der Tipp jedes Stücks endet mit „– ein Quellstein fehlt noch“ und sagt, dass Pumpe, Schlauch und
    Becken mit ihm in die Liste kommen. *Mit Quellstein* (an einem Ende des Laufs, bis 60 cm neben dem Bett): „… stehen beim
    Quellstein dieses Laufs in der Materialliste“. Der Satz „nicht in der Liste“ ist weg.
  - *Quellstein am Bachlauf:* rechnet nach, ob die Pumpe der Liste zum Lauf passt – Faustwert 1000 bis 1500 Liter in der Stunde je
    10 cm Wasserbreite (das breiteste Stück zählt). Passt sie: grün „… passt – 6000 Liter in der Stunde, nötig sind 4800 bis 7200“.
    Zu klein: Hinweis mit der Größe, die zu wählen ist. Zu groß: Tipp. Dazu in Zahlen: Schlauchdurchmesser (bis 4000 l/h 25 mm, bis
    8000 l/h 32 mm, darüber 38 mm), Schlauchlänge (Lauf plus 2 m – und ob die 10 m der Liste reichen), was nachläuft, wenn die
    Pumpe steht (3 cm auf der Wasserfläche des Laufs), ob das Becken das fasst, Strom im Jahr.
  - *Quellstein allein:* das Wasser läuft im Kreis; nachfüllen, Solarpumpe, Frost. In einer Bach-Größe ohne Bach: Hinweis auf „allein“.
  - *Zweiter Quellstein am selben Lauf* und *Quellstein am unteren Ende* (das Wasser läuft vom ersten Pflock zum nächsten): Hinweise.
- **Gesetzt** wird er wie ein runder Teich als Fläche (zwei Ecken) – die Größe des Platzes wählt die Klasse; in den Eigenschaften
  stehen die vier Größen als Knöpfe.

### Staustufe

Karte **Staustufe**, abgesteckt **quer über den Bachlauf, von Ufer zu Ufer** (zwei Klicks: Richtung und Breite stimmen von selbst).

- **Aufbau:** Feldsteine hochkant in einer Reihe von Flügel zu Flügel – sie reichen von unter dem unteren Wasser bis an das obere,
  jeder dritte liegt einen Finger unter Wasser (dort läuft es über); an jedem Ufer ein großer Flügelstein (das Wasser darf nicht
  um die Stufe herumlaufen). Darüber und darunter ein Stück Bachwasser, dazwischen ein schmaler Streifen: er wird zum Fall. Am Fuß
  heller Schaum, ein paar Steine im Becken darunter. Fall 5, 10 oder 15 cm (Eigenschaften: „Höhe“).
- **Liest sich als Stufe, auch auf dem ebenen Gartenboden:** oberhalb ihrer Linie steht das Wasser um ihren Fall höher – der obere
  Teil des Stücks, auf dem sie liegt, und alle Stücke, die dort hineinlaufen, samt Kiesstreifen, Steinen und Damm (der Bach liegt
  dann auf einem flachen Damm, wie er im ebenen Garten gebaut wird: mit dem Aushub des Teichs). **An einer Stoßstelle oder mitten
  auf einem Stück** – geschnitten wird genau an ihrer Linie. Mehrere Stufen addieren sich. Der **Quellstein steigt mit**: er steht
  auf der Höhe des oberen Bachendes, auf seinem Hügel.
- **Berater:** der Fall, die Summe aller Stufen des Laufs (sie kostet Förderhöhe – steht auch beim Quellstein), wie man sie baut
  (Steine in Mörtel auf der Folie, in die Böschung einbinden, Überlaufkante 2 bis 3 cm tiefer, 1000 bis 1500 l/h je 10 cm Kante,
  Kolk darunter). Hinweise: „liegt auf keinem Bachlauf“, „liegt längs im Bachlauf“.
- **Liste:** Feldsteine, ein Sack Trasszementmörtel.

### Ein Bachlauf, der in einen Teich mündet

Endet das letzte Stück eines Bachlaufs im Wasser eines Teichs (oder bis 25 cm davor), **liegt der Lauf auf der Höhe des Teichs oder
darüber, nie darunter** – und kein Stück liegt tiefer als das, in das es läuft (Wasser läuft nicht bergauf). Liegt der Teich höher
als der Boden unter dem Bach, wird der Bach bis zu ihm angehoben. Der Berater sagt am letzten Stück „mündet hier in den Teich“, und
beim Quellstein, dass der Teich aufnimmt, was nachläuft, und die Pumpe dort steht.

### Holzsteg

Karte **Holzsteg**, abgesteckt **von Ufer zu Ufer** (1,2 bis 4 m; länger: mehrere Stücke hintereinander).

- **Aufbau:** zwei Tragbalken (drei ab 1,1 m Breite), an jedem Ufer auf einer Gehwegplatte im Kiesbett; quer darauf Bohlen 14 × 4 cm
  mit 8 mm Fuge; vor jedem Ende eine Trittstufe aus Stein, halb so hoch wie das Deck. Auf Wunsch (Größe „mit Handlauf“, oder „Höhe“
  ab 0,5 m) an beiden Seiten Pfosten, Handlauf und Knieleiste.
- **Querschnitte nach der Spannweite**, gerechnet für 500 kg je m²: 8/14 bis 2,5 m, 8/18 bis 3,2 m, 10/20 bis 4 m.
- **Begehbar, mit Kollision:** die Figur geht über Stufe und Deck (25 cm über dem Ufer); die Handläufe halten sie auf.
- **Er hebt sich mit dem Wasser, über dem er liegt** (über einem gestauten Bachstück liegt er entsprechend höher) – die Trittstufen
  machen den Weg hinauf bis etwa 25 cm Stau gangbar.
- **Holzliste:** Tragbalken, Bohlen, Geländerpfosten, Handlauf, Knieleiste mit Querschnitt, Länge und Stückzahl (zählt als eigenes
  Holz); dazu Gehwegplatten, Trittplatten, Kies, Schrauben.
- **Berater:** Balken, Auflager (nie auf der Folie), Holzarten, rutschfeste Bohlen, ab wann ein Geländer nötig ist. Hinweise: „Unter
  dem Holzsteg liegt kein Wasser“, „Ein Ende liegt im Wasser – länger abstecken“.

### Trittsteine

Karte **Trittsteine**, abgesteckt als Linie: Natursteinplatten (40 bis 47 cm, sechs- bis achteckig, jede anders gedreht) **im
Schrittmaß von 60 bis 65 cm**, eine Handbreit über dem Rasen; jede trägt die Figur. **Durch Wasser gelegt** stehen sie 6 cm höher –
ihre Trittflächen ragen 5 bis 6 cm aus dem Wasser –, und man sieht den Sockel unter jeder Platte. Berater: Schrittmaß, bündig im
Rasen (der Mäher fährt darüber), im Wasser nur im Flachwasser auf Sockeln, rau, nichts für kleine Kinder.

## Technik

| Datei | Änderung (alles mit `// garten-wasser2` markiert) |
|---|---|
| `gbau/gb_katalog.js` | vier Typen nach `wasserlauf`: `quellstein`, `staustufe`, `holzsteg`, `trittsteine`; Tabelle `AM_WASSER`, Feld `amWasser` je Typ (`'quelle' \| 'stufe' \| 'steg' \| 'tritt'`), `GBKAT.amWasser(id)` – keine Gewässer (`GBKAT.wasser` bleibt `null`); die letzten drei `pflock: 'linie'`; Staustufe und Holzsteg haben eine Höhe als Einstellung (`lim.h`: Fall bzw. Handlauf) |
| `gbau/gb_bau.js` | zwischen `gewaesser` und `flaeche` (Block „garten-wasser2 … end“): `QUELLE`, `quellstein`, `staustufe`, `holzsteg`, `trittsteine`, `amWasser` (ein Zweig in `flaeche`), **`wasserplan(D, hoehe)`** – rein: Bachläufe als Ketten, Höhen aller Gewässer und ihres Zubehörs, Schnitte an den Staustufen, wer wohin mündet, was über Wasser liegt. Der Bachlauf nennt seine Wasserbreite (`B.extra.breit`). Neu am Objekt: `GBBAU.wasserplan`, `GBBAU.QUELLE` |
| `gbau/gb_3d.js` | **`teichEbene()`** fragt `GBBAU.wasserplan` (die Regel von V21f – abgesteckte Teichstücke auf einer Höhe – steckt jetzt dort) und legt jedes Gewässer und Zubehör auf seine Höhe; neu daneben `stufen(L, S)` (an einer Staustufe liegt Punkt für Punkt höher oder tiefer, was jenseits ihrer Linie liegt; die Steine der Stufe stehen starr; ihr eigenes Wasser wird nach dem des Bachs gezeichnet und übernimmt dessen Bild) und `traeger(L)` (Kollisionen und Trittflächen auf der Höhe ihres Dings). `drape` ist unverändert. Materialien: `w_nass`, `w_wehr1`, `w_wehr2`, `w_gischt`, `w_holz`, `w_balken` – vorhandene Materialien unter eigenen Schlüsseln oder schlichte Farben, kein neues Programm |
| `gbau/gb_regeln.js` | `quellTipp`, `amWasserTipp`; der Tipp `bachlauf` fragt die Kette nach ihrem Quellstein; neu `bach-muendung`; Import von `GBBAU` (in `modules.txt` steht `gb_bau.js` davor) |
| `gbau/gb_liste.js` | 20 Preise (Stein, Becken, Pumpe, Schlauch je Klasse; Mörtel, Gehwegplatten, Schrauben, Trittplatten) |
| `gbau/gb_modus.js` | vier Farben in `FLC`, vier Zeichnungen in `picFl` |
| `gbau/gb_projekte.js`, `gb_masse.js` | Arbeitsstunden je m² Platz, Geschlecht; in `gb_masse.js` `zu` mit dem Geschlecht `p` (Plural: „zu den Trittsteinen“) |
| `extra/garten-bilder` | vier Bilder `bau-….jpg` |

**Wie die Höhen entstehen** (`wasserplan`, ohne Browser getestet): Teichstücke, deren Enden sich treffen, liegen auf der höchsten
ihrer Höhen (V21f). Ein Bachstück liegt mindestens so hoch wie das obere Ende jedes Stücks, in das es läuft, und wie der Teich, in
dem es endet. Eine Staustufe gehört dem Stück, in dessen Bett ihre Mitte liegt; oberhalb ihrer Linie zählt ihr Fall dazu. Der
Quellstein steht auf der Höhe des Bachendes, an dem er liegt; ein Steg auf der Höhe des höchsten Wassers unter ihm; Trittsteine im
Wasser 6 cm höher. Ohne Staustufe, Teich oder Zubehör ändert sich an V21f nichts (jedes Stück auf seiner eigenen Höhe).

## Geänderte Tests (bestehende)

- `viz3/test/unit/gbau.test.mjs`, Test „areas and beds“: zwei Erwartungen galten für alle Flächen und stimmen für das Zubehör am
  Wasser nicht – (1) „nichts steht im Weg“: der Findling des Quellsteins hält die Figur auf; (2) „jede Fläche hat eine fein geteilte
  Ebene“ nahm die Gewässer aus, jetzt auch das Zubehör (`T.amWasser`) – es liegt waagerecht wie sie. Für alle anderen Flächen
  gelten beide unverändert.
- `viz3/test/unit/garten_masse.test.mjs`, Test „the line for a panel“: verlangte für jeden Typ das Geschlecht f, m oder n. Die
  Trittsteine sind ein Plural („1,2 m zu den Trittsteinen“) – erlaubt ist jetzt auch `p`, eine Zeile prüft den Text dazu.

## Entscheidungen

- **Größenklassen statt automatischer Pumpe.** Die Stückliste entsteht allein aus den Einstellungen eines Dings; der Quellstein
  kennt beim Bauen seinen Bach nicht. Statt die Einstellungen heimlich nachzuführen, wählt man die Größe – der Berater rechnet den
  Lauf nach und nennt die passende. Die Standardgröße passt zum Standard-Bach.
- **Das Becken steht beim Quellstein in der Liste**, auch wenn es beim Bachlauf am unteren Ende eingegraben wird (der Berater sagt
  es). Ein eigenes Ding „Sammelbecken“ für das Ende gibt es nicht.
- **Der Quellstein ist rund und ohne Richtung** – kein Auslauf, der zum Bach gedreht werden müsste: die erste Wasserscheibe des
  Bachlaufs reicht ins Kiesbett. Er wird als Fläche abgesteckt (wie der runde Teich): der Platz wählt die Klasse.
- **Staustufe und Steg werden von Ufer zu Ufer abgesteckt** (als Linie): zwei Klicks geben Ort, Richtung und Breite – ohne Drehen.
  `gg/gg_griff.js` bleibt unberührt (`pflock: 'linie'` gibt es seit V21f).
- **Die Staustufe ist auf beiden Seiten ihrer Linie gleich gebaut;** welche Seite oben ist, sagt der Bach unter ihr (das Wasser
  läuft vom ersten Pflock zum nächsten). So ist es gleich, in welcher Richtung man sie absteckt. Auf keinem Bach zeigt sie ihren
  Fall nach vorn (so sieht man ihn auch im Bild des Regals).
- **Gestautes Wasser liegt auf einem Damm über dem ebenen Rasen** (senkrechte Erdkante, wie beim Teich am Hang seit V21b): im
  Modell ist der Garten eben; gebaut wird der Bach im ebenen Garten genauso, auf dem angeschütteten Aushub des Teichs.
- **Wasser läuft nicht bergauf** – neu gegenüber V21f: ein Bachlauf, der *hangauf* abgesteckt ist (im Modell nur am Grabenrand
  möglich), liegt jetzt durchgehend auf der Höhe seines obersten Stücks statt in Stufen hinauf. Hangab bleibt alles wie in V21f.
- **Vor jedem Stegende eine Trittstufe aus Stein:** die Figur steigt höchstens 42 cm; so kommt sie auch auf einen Steg, der mit
  gestautem Wasser bis etwa 25 cm angehoben ist.

## Noch offen

- **Die Fließrichtung bleibt die Reihenfolge des Absteckens** (erster Pflock → nächster, V21f). Ein Quellstein am unteren Ende
  dreht sie nicht um – der Berater sagt es („läuft auf den Quellstein zu“).
- **Kein eigenes Ding „Sammelbecken“** für das untere Ende eines Laufs ohne Teich: Becken und Pumpe stehen nur in der Liste und im
  Tipp des Quellsteins. Die Schlauchlänge der Liste ist fest (10 m, allein 1,5 m); der Berater nennt die nötige.
- **Der Damm unter gestautem Wasser** ist braune Erde mit Böschung 1 : 1 (Bachlauf, Quellstein, Stegenden); das Gelände selbst
  bleibt eben, Gras wächst darauf nicht. Teiche am Hang haben weiter die senkrechte Kante von V21b.
- **Staustufe:** geschnitten wird quer zur Fließrichtung des Stücks durch ihre Mitte – schräg abgesteckt stehen ihre Steine schräg
  dazu. Ihr eigenes Wasserstück (in der Bachmitte) fällt hart an der Linie; daneben, bis ans Ufer, fällt das Wasser des Bachs über
  etwa eine Scheibenbreite sanft ab. Steine des Bachs, die genau auf der Linie liegen, werden um den Fall gestreckt.
- **Holzsteg:** gerade, kein Bogen; Geländer nur an beiden Seiten zugleich. Über Wasser, das um mehr als etwa 25 cm gestaut ist,
  kommt die Figur nicht mehr hinauf (die Stufe wäre höher als 42 cm). Die Vorschau beim Abstecken zeigt ihn nicht angehoben.
- **Trittsteine:** regelmäßige Vielecke; wie tief das Wasser ist, weiß das Modell nicht (der Berater nennt die 30 cm).
- **Katalogbilder:** jedes Ding einzeln auf der Wiese – die Staustufe also ohne Bach (sie zeigt ihren Fall trotzdem).
- Die Ideen setzen am Teich einen Quellstein (allein); Staustufe, Holzsteg und Trittsteine setzen sie noch nicht.

**Nicht getestet:** das Abstecken der neuen Dinge mit der echten Maus (der Browser-Test steckt über dieselbe Rechnung
`GGGRIFFREIN.linie` ab wie der Test von V21f; `pflockArt` ist geprüft), Handy, eine echte Grafikkarte (alle Bilder: SwiftShader,
Stufe „mittel“), das Zusammenspiel mit den Zweigen der anderen sieben Agenten dieser Nacht.

## Tests

- `viz3/test/unit/garten_wasser2.test.mjs` (13): Katalog; Quellstein je Klasse; Liste mit genau einer Pumpe; Ketten; Berater
  (Bachlauf, Quellstein); Staustufe (Aufbau beidseits gleich, Steine von unter dem unteren bis ans obere Wasser); Holzsteg
  (Balken nach Spannweite, Bohlen, Trittstufen, Handlauf, Holzliste); Trittsteine; **die Höhen** (hangab, hangauf, Teich höher und
  tiefer, abgesteckte Teichstücke, Staustufe an der Stoßstelle und mitten im Stück, zwei Stufen, Quellstein, Steg, Trittsteine);
  Berater für Stufe, Steg, Trittsteine, Mündung.
- `viz3/test/garten_wasser2.py` (im Browser, Stufe „mittel“, Bilder `out/garten_wasser2/*.jpg`): Regal mit vier Karten und Bildern;
  Quellstein am ersten Pflock – Höhe, Wasser im Programm des Bachs, Kosten; Tipps vor und nach dem Setzen; Liste mit einer Pumpe;
  Größe per Klick in den Eigenschaften; der Findling hält die Figur auf; allein auf dem Rasen. Staustufe an der Stoßstelle
  (Wasserhöhen beider Stücke Punkt für Punkt, das Wasser der Stufe, ihre Steine, der Schaum, Zeichenfolge), zweite Stufe mitten im
  Stück, der Quellstein steigt mit; Mündung in den Teich; zwei Stege, über beide gegangen (einer angehoben); Trittsteine durch den
  Teich, die Figur steht darauf; Knick von 90° und Mündung ohne Steine im fremden Wasser; den Grabenrand hinauf zu einem Teich –
  kein Stück liegt tiefer als er; kein neues Shader-Programm; Kosten.
- Themenliste `viz3/extra/garten-wasser2/tests.txt`: `garten_wasser2` und sechs Nachbarn (`garten_wasser`, `garten_teich`,
  `garten_korn`, `gartenbau`, `garten_bilder`, `garten_rahmen`), dazu `smoke`.

## Für den Lead

- **Zusammenführen:** alle Änderungen in fremden Dateien sind eigene, markierte Stücke (`// garten-wasser2`):
  - `gb_bau.js`: ein Block zwischen `gewaesser` und `flaeche` („garten-wasser2 … end“), ein Zweig in `flaeche` (vor `hecke`),
    zwei Zeilen an den Exporten; im Wasser von V21f drei kleine Stellen (`r2` am Damm in `gewaesser`, `boeschung` und `breit` beim
    Bachlauf). Die Hausbauer sind nicht berührt.
  - `gb_3d.js`: `teichEbene` neu, daneben `nachbarn`, `versenke`, `stufen`, `traeger`; sechs Materialzeilen nach `w_rosa`, eine
    Zeile `FLAT.add`. `drape`, `MATS`/`mat` sonst unberührt.
  - `gb_katalog.js`: vier Einträge nach `wasserlauf`, `AM_WASSER`, zwei Zeilen in der Abbildung der Flächen, `amWasser`.
  - `gb_regeln.js`: Importzeile, `quellTipp`, `amWasserTipp`, der Tipp `bachlauf` (geändert), `bach-muendung`, eine Aufrufzeile.
  - `gb_modus.js`: nur `FLC` und `picFl`. `gb_liste.js`, `gb_projekte.js`: je ein Stück; `gb_masse.js`: die Geschlechter und
    die Funktion `zu` (Plural).
- **Regal „Flächen & Wege“** hat jetzt 16 Karten ohne Gruppen (unter der Grenze von garten-klar, 24). Vorschlag für
  `gg/gg_bibliothek.js` (nicht gemacht, fremde Datei), damit es übersichtlich bleibt – zwei Gruppen, das Wasser zusammen:

  ```js
  eintraege: () => {
    // garten-wasser2: two groups – areas and paths, then the water with what belongs to it
    const L = typen(['Flächen und Beete']),
      nass = e => !!(GBKAT.wasser(e.id) || GBKAT.amWasser(e.id));
    return [
      ...L.filter(e => !nass(e)).map(e => Object.assign(e, { gruppe: 'Flächen und Wege' })),
      ...L.filter(nass).map(e => Object.assign(e, { gruppe: 'Teich und Bach' })),
    ];
  },
  ```
- **Neue Namen:** `GBKAT.amWasser(id)`, Typ-Feld `amWasser`; `GBBAU.wasserplan(D, hoehe)`, `GBBAU.QUELLE`. Kein neuer
  `window`-Name, kein Speicher-Schlüssel, keine Quellenzeile.
- **Für CHANGELOG / Falko in einem Satz:** Quellstein (mit Pumpe, Schlauch und Becken in der Liste), Staustufe (das Wasser steht
  oberhalb höher), Holzsteg zum Darübergehen, Trittsteine; ein Bachlauf mündet auf der Höhe des Teichs.
- **Vorschlag, nicht gemacht** (fremde Datei `gg/gg_griff.js`): ein Quellstein könnte mit einem Klick gesetzt werden statt als
  Fläche – dazu in `pflockArt` vor der letzten Zeile `if (T.amWasser === 'quelle') return null;`.
