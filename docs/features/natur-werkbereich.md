# Der Bereich „Werkstatt“ (V44)

Falko, 25.12.2026, 13:06: „… ich glaube, es wäre sinnvoll, wenn es für den Werkstattplan und den Aufbau der Werkstatt und Optimierung der Werkstatt sozusagen extra Bereich gäbe, wo ich meine Werkstatt Stück für Stück
aufbauen kann und optimieren kann.“ 14:34: „… ein stimmiges Gesamterlebniskonzept … mit … stimmiger Steuerung und klaren Funktionen, die gemeinsam gut integriert sind.“ Der ganze Wortlaut: `docs/plans/auftraege/werkstatt-bereich.md`.

## Was man sieht (V52)

- **Oben in der Leiste stehen drei Bereiche: Garten · Werkstatt · Genießen.** Das ist die einzige Tür zur Werkstatt; der Eintrag „Fertigung“ unter „Werkzeuge“ ist darin aufgegangen (`GGORD.WERKZEUG.fertigung.still`), die Suche findet ihn weiter.
- **Halle:** fünf fertige Werkstätten, alle hinten am Südzaun, die Garage gehört immer dazu. Ein Klick stellt sie in den eigenen Garten, geliehen: gespeichert wird erst mit „Das ist unsere Werkstatt“. Seit V64 sind die anderen drei Seiten auch ohne Wahl offen: Sie zeigen die zuletzt angesehene Halle, beim ersten Mal „Klein anfangen“ mit dem Unterstand von heute (`ohneHalle`).
- **Einrichten:** von oben in die echte Halle, ohne Dach, Wände und Balken. Ein Haken für jede Maschine und jeden Kniff, daneben was er spart und kostet, unten sofort die Summe. Maschinen lassen sich ziehen und drehen (R), Strg+Z nimmt zurück.
  Hinter dem i steht die Seite einer Maschine: Zeichnungen, Bauarten zur Wahl, Aufbauen, Benutzen, Achten, Bauplan, Links zum Kaufen. „Als Zeichnung“ ist der Hallenplan von früher.
- **Zusehen:** „Von oben zusehen“ (die ganze Halle, Minuten und Euro laufen mit), „Aus der Nähe“ (jeder Handgriff), „Als kurzer Film“. Darunter, wohin die Minuten gehen, und die beiden Spuren neben der Portalfräse.
- **Kaufen, bauen:** was noch fehlt, wann es bezahlt ist, „Haben wir“; Halle und Garage mit Ofen und Dämmung; „So wird gebaut“ mit den Etappen und dem Aufbaufilm (`docs/features/natur-aufbau.md`); Strom; alle Ausstattungen im Vergleich. „Alle Zahlen im
  Einzelnen“ öffnet das Blatt der Fertigung und führt zurück.

| Werkstatt | Halle | Bauen (eigenes Holz und gebraucht … alles neu) | Mit Fräse |
|---|---|---|---|
| Klein anfangen | Unterstand bleibt am Südzaun, die Garage kommt daneben, Hof davor | 790 … 2.210 € | nein, zu eng |
| Offene Scheune | 9,5 × 5,5 m, vorn und seitlich offen | 3.750 … 8.500 € | ja |
| L-Form mit Hof | 9 × 5,5 m und Hofdach 5,4 × 4 m | 7.650 … 16.300 € | ja |
| Halle mit Giebeldach | 10 × 5,5 m | 6.850 … 15.400 € | ja |
| Lange Halle | 11 × 5,5 m | 6.950 … 15.800 € | ja |

Gerechnet mit der Preisliste des Planers, Garage umsetzen, Boden, Ofen, Regale, Leuchten und Verteiler eingeschlossen. Geräte extra: Schneller 575 bis 1.175 €, Ideen 670 bis 1.445 €, Fräsplatz von Hand 960 bis 2.010 €, Mit Fräse 8.080 bis 9.840 €. Falkos Grenze
sind 10.000 € ohne Maschinen; mit eigenem Holz bleiben alle darunter, ganz neu gekauft nicht.

Ein Brett 40 × 25 cm, zu zweit: heute 88 Minuten und 64 €, Schneller 47 und 43 €, Ideen 40 und 40 €, Fräsplatz 41 und 40 €, Mit Fräse 28 und 36 €. Gerechnet, nicht gemessen.

## Licht (V53)

Falko, 27.12.2026, 9:35: „Auch Licht bzw. leuchten im dunkeln und beim bauen am abend wir bisher nicht relevant genutzt.“ Von Oktober bis März ist es dunkel, bevor der Arbeitstag zu Ende ist.

- **Jede Halle hat Leuchten** (`fert/fert_licht.js` FLICHT, rein): über jedem Platz, an dem gearbeitet wird, eine LED-Leiste (Feuchtraumleuchte 1,20 m, 36 W, 4.300 lm, 15 bis 25 €), längs über dem Tisch, an zwei Drähten von Sparren oder Schalung; über
  Schleifbank und Ölplatz 25 cm tiefer. Dazu eine Lampe außen neben dem Tor, auf der Seite, zu der der Flügel nicht läuft. Acht bis neun Leisten und 300 bis 336 W je Halle, eine oder zwei in der Garage bei „Klein anfangen“.
- **Gerechnet nach der Regel für Arbeitsstätten** (ASR A3.4, Anhang 1, Nr. 23 „Holzbe- und -verarbeitung“): Maschinen 500 lx, Leimen und Hobelbank 300, Gattersäge 200, Schleifen und Lackieren 750. `FLICHT.hell()` sagt für jeden Platz, wie hell es in 90 cm Höhe ist; der Test verlangt überall
  den Wert der Regel. Licht von Wänden und Dach ist nicht mitgerechnet, es wird also eher heller.
- **Wann sie brennen** (`gg/gg_werk_licht.js` GGWLICHT): nach Sonnenuntergang, solange jemand hineinschaut (Bereich „Werkstatt“, Filme) oder näher als acht Meter an einer von ihnen ist, danach noch zwanzig Sekunden, wie mit Bewegungsmelder. Alle Leuchten einer Halle hängen an einem Schalter: Wer am Tor ankommt, hat Licht bis nach hinten. Die Lichtplatten im Dach leuchten mit. Der Strahler unter
  dem Unterstand von heute folgt derselben Regel (`WLAMP.S.wach`).
- **Knopf „Abend“** in der Leiste mit den Ansichten und in jedem Aufbaufilm: derselbe Tag nach Sonnenuntergang, noch einmal gedrückt die Uhrzeit von vorher (`gg/gg_schau_licht.js` GGSLICHT.abend, `heim()` beim Schließen).
- **Baustrahler:** Wird im Dunkeln gebaut, stehen zwei LED-Fluter auf Stativ neben der Baustelle (`gg/gg_schau_licht_rein.js` GGSLREIN, rein): an zwei gegenüberliegenden Ecken, zwei Meter daneben, auf freiem Boden, nicht im Gebüsch, ohne Haus dazwischen, nicht auf einem Stapel und
  nicht dort, wo jemand wartet. Ihre Plätze bleiben vom ersten Schritt an frei, auch am Tag. Geht ein Film in den nächsten über, bleiben sie stehen. Das gilt für alles, was im Garten gebaut wird, nicht nur für die Werkstatt.
- **Beim Aufbau:** Etappe 6 heißt „Ofen, Strom, Licht“, ihr letzter Schritt „Leuchten einhängen“ mit Hinweisen zu Schatten und zum Flimmern an laufenden Blättern. In der letzten Etappe wird bei Licht eingerichtet.
- **Im Plan:** „Als Zeichnung“ → „Strom, Licht, Wärme“ zeigt jede Leuchte und sagt, wie viel Lux der anspruchsvollste Platz bekommt; „Kaufen, bauen“ → „Strom“ rechnet das Licht dazu (336 W, an einem Winterabend rund 1 kWh); der Preis steckt in „Halle und Garage“.
- **In der Bibliothek** unter „Licht“: „LED-Leiste für die Werkstatt“ und „Baustrahler auf Stativ“.

Von oben ohne Balken wären die Leuchten im Weg: Ihr Körper wird dann nicht gezeichnet, das Licht bleibt (`koerper()`). Dafür müssen `visible` und die Ebene ihrer Teile aus sein, die Gruppe aber sichtbar bleiben: Eine Lampe, deren Gruppe unsichtbar ist, gibt kein Licht
(`gg_dinge_schein.js`), und das Bündel der geplanten Dinge fragt nur nach `visible` (`gbau/gb_buendel.js`). Kein neues Shader-Programm für die Dachplatten; die acht bis vierzehn Plätze für kleine Lichter (`core/assets.js` NAHLICHT) reichen, weil Leisten nur brennen, wenn jemand da ist.

Prüfungen: `viz3/test/unit/fert_licht.test.mjs`, `viz3/test/unit/gg_schau_licht.test.mjs`, `viz3/test/natur_werklicht.py` (`halle`, `fuss`, `bau`).

## Ein Werkstattmodus von oben (V52)

Falko, 27.12.2026, 11:00: „… ich möchte die Werkstatt von oben sehen, und zwar mit offenem Dach und auch ohne diese Balken dazwischen … Und wenn ich auf Einrichten klicke … möchte ich mit Häkchen bestimmen, welche Maschinen aktiviert sind … Dann möchte
ich sehen, was das jeweils auch kostet und was es an Zeit spart … Dann möchte ich die Maschinen auch umstellen können … nicht nur in so einem abstrakten Hallenplan, sondern sozusagen mit der echten simulierten Werkstatt von oben … wenn der Platz nicht
reicht … Da muss gegebenenfalls ein Anbau eben drüber, damit die Maschinen nicht nass werden … während die automatische Fräse zum Beispiel läuft, der Mensch natürlich in der Zeit was anderes machen kann … für jeden Arbeitsschritt noch mehr Details … sowohl
als Text, aber auch als Beispiel Zeichnung … Link zum Einkaufen oder Plan zum selber bauen … Jetzt habe ich gerade unendlich viele Menüs … das ist ziemlich durcheinander … ähnlich wie jetzt bei GTA 2 oder bei den Sims, zuschauen zu können“.

| Datei | Aufgabe |
|---|---|
| `fert/fert_baukasten.js` (FBK) | Haken → Wege der Fertigung: was ein Baustein mitbringt, was er allein spart und kostet (`wirkung`), was gekauft werden muss (`kauf`), welche Haken gerade nichts tun (`nutzt`) |
| `fert/fert_aufstellen.js` (FSTELL) | Wo eine Maschine stehen darf und wo der nächste freie Platz ist (Wand, Tor, Ofen, Platz zum Arbeiten), was im Hof nass wird, welche Dächer dort helfen (`anbauten`, `mitDach`) |
| `fert/fert_varianten.js`, `fert_lexikon.js`, `fert_skizze.js` | Bauarten je Maschine, die Seite dazu (Worum, Aufbauen, Benutzen, Achten, Plan, Kaufen), vierzehn Zeichnungen |
| `gg/gg_werk_oben.js` (GGWOBEN) | Der Blick von oben: Balken und Wände ab, Namen, Greifen, Ziehen, Drehen, warum etwas nicht passt |
| `gg/gg_werk_einrichten.js`, `gg_werk_kaufen.js` | Die Seiten „Einrichten“, „Zusehen“ und „Kaufen, bauen“ |
| `gg/gg_werkbereich.js` (GGWB) | Der Bereich: was man sieht, was gemerkt wird, Dächer dazu, Kronen über der Halle ausblenden |

**Neben der Fräse weiterarbeiten.** `gg_fs_fraese.js` lässt ihn einlegen und starten, dann geht er zur Schleifbank und schleift das Brett davor (`GGFBLOCK.neben`), kommt zum Wenden und Entnehmen zurück und macht drüben weiter, wo er aufgehört hat. Von
oben sieht man beides zugleich, aus der Nähe schneidet der Film zu ihm, solange die Fräse nur Seiten und Flächen fährt.

**Nichts steht mehr ineinander.** 9:35: „teilweise überlappen sich in den filmen auch immernoch maschinen bzw. der rollwaren und die maschinen ungünstig“. Ein Prüflauf über alle Hallen und Ausstattungen verglich die wirklichen Umrisse von Wagen, Maschinen,
Regalen und Menschen in jedem Schritt des Films. Seitdem gilt, und die Tests verlangen es:

- Regale, Ofen, Holzkiste und Leiter sind Hindernisse für Wagen und Wege, im Plan (`fert_werkstatt.js` `plan`) und im Film (`gg_fertigung_halle.js` `umfeld`), ebenso Maschinen, die ein Brett gerade nicht braucht.
- Kein Wagen wartet in etwas anderem; mit dem Hubtisch wartet der Rollwagen in seiner Ecke und wird erst geholt, wenn der Block steht (`FBLOCK.fahrten` `wagen`).
- Wer arbeitet, steht in keiner Wand: Kreissäge in der Halle mit Giebeldach und bei „Ideen“ in der Langen Halle gedreht.
- Jeder Weg geht auch dann, wenn das Suchgitter anders liegt (im echten Garten liegt es anders als im Test). Zwischen Karton und Ofen bleibt über ein halber Meter.
- Neue Plätze: `pavillon-steuer/werkzeuge/strassen-chat/aufstellung/suche2.mjs` sucht sie nach denselben Regeln.

**Strom und Wärme.** „Reichen die solar module mit welcher power station?“ steht jetzt als Antwort zuerst in „Strom“, danach je Maschine Leistung, Benzin und die kleinste Powerstation. `FWERKST.waerme` schätzt, wie weit der kleine Ofen reicht (rund 12 Grad
in der Langen Halle, mit 6 cm Dämmung auch bei Frost).

## Der Platz am Südzaun und dichte Hallen (V51)

Falko, 27.12.2026, 9:35: „… die alte werkstatt wird in den filmen zwar gezeigt ist aber im planer selbst unsichtbar samt ihrer maschinen … In manchen ausgangsplänen steht die alte werkstatt auch nicht dort wo sie heute eigentlich steht (am südzaun)
sonst mittiger mit fläche weiter südlich. dadurch plant der planer anscheinend manchmal auch die garage an der falschen stelle … Außerdem ist die angedockte garage … an vielen stellen luftoffen“.

- **Unsichtbar:** Wer eine Halle übernommen und die Seite neu geladen hatte, verlor den Unterstand mit allen Maschinen in jedem Entwurf (`gbau/gb_bestand.js`: Das Ereignis des Seitenstarts blendete ihn aus, nichts blendete ihn wieder ein). Dasselbe
  passierte, wenn man den Bereich mitten im Aufbaufilm schloss. Jetzt hat der Entwurf sein Wort und der Film seines (`werk/platz_stueck.js` `leihe`), und wer den Bereich schließt, beendet erst den Film.
- **Der Ort:** Der Unterstand steht am Südzaun (`viz3/site.json`, `echt.werkstatt` [0, 0]), zwölf Meter weiter hinten als seit V21. Alle Hallen beginnen drei Meter vor der Grenze, dort wo heute sein Vorplatz ist; die Garage steht rechts davon, unter der
  Kirsche hindurch erreichbar, ohne dass ein Stamm im Weg ist. „Klein anfangen“ lässt den Unterstand stehen und stellt nur die Garage daneben; vorher tragen zwei Leute Palette, Säcke und Kisten weg, die heute dort liegen.
- **Alte Entwürfe** (22. bis 27.12.) werden beim Laden einmal umgerechnet (`gbau/gb_rahmen.js`, die Marke `lage.w`): Was am alten Unterstand geplant war, geht mit; was jemand selbst verschoben hatte, bleibt, wo er es hingestellt hat.
- **Dicht:** Hallen mit Ofen haben `fugen: 'dicht'` (Sockelblech, Bretter zwischen den Sparren, Bürsten am Tor), der Bau zeigt den Schritt „Dicht machen“. Zur Garage daneben führt ein Durchgang mit Rahmen, Dichtband und Blech (`sr: 'durch'`), 2,5 × 2,05 m,
  genau vor ihrem Tor; ihre beiden Schiebetüren sind dann ab (`best.garage.dock`, `GARAGE.dock`). `FWERKST.durch(W)` sagt, wo das gilt. `GBMWERK.luft()` rechnet, wie viel Quadratmeter offen sind, der Test verlangt null.

## Der Fräsplatz von Hand (V50)

Die Ausstattung „Fräsplatz von Hand“ steht zwischen „Ideen“ und „Mit Fräse“: ein Tisch für Flächen, Rille und Kanten (siehe `natur-fertigung.md`, V50). In jeder Werkstatt hat er einen Platz (`fert_werkstatt_lagen.js`, p): nah an Säge und Trommel, einen Meter Abstand zum Ofen, kein Tor verstellt. Die Tischkreissäge braucht dann kein Brett mehr, sie steht abgestellt und grau im Hallenplan. In der Halle mit Giebeldach und in der langen Halle rückt dafür der Ofen ein Stück. Gesucht hat das `werkzeuge/strassen-chat/aufstellung/dazu.mjs` (Steuer-Repo).

## Die Stufe „Ideen“ (V49)

Falko, 26.12.2026, 0:30: „Denk einmal mit mir tiefer darüber nach, wie wir noch effizienter Bretter produzieren können. Mache Vorschläge.“ Die Vorschläge (`docs/features/natur-fertigung.md`) gab es seit V47 im Garten von heute; jetzt lassen sie sich
in jeder der fünf Werkstätten ansehen: dieselben Maschinen wie bei „Schneller“, aber der Block bekommt Seiten, Ecken und Nuten, bevor er zu Brettern wird, und sechs Bretter liegen als eine Fläche unter dem Schleifer.

- 40 statt 88 Minuten je Brett (Schneller 47, Mit Fräse 28), 40 € statt 64 € mit eurer Zeit; Geräte 910 bis 1.900 € statt 850 bis 1.830 €. Alles gerechnet, noch nichts probiert: Der Satz unter der Auswahl sagt es.
- `i` in `fert/fert_werkstatt_lagen.js`: nur was anders steht als in der Aufstellung mit den Maschinen von heute. Die Schleifbank ist 1,9 m lang, damit sechs Bretter nebeneinander liegen; in vier Werkstätten steht sie ein wenig anders, in der
  Langen Halle rücken Trommel und Kreissäge. Der Weg des Holzes ist 37 bis 50 m lang.
- Gesucht mit `pavillon-steuer/werkzeuge/strassen-chat/aufstellung/`, geprüft wie die anderen Aufstellungen im Test.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `fert/fert_werkstatt.js` (FWERKST) | Die fünf Werkstätten in den Koordinaten der Gartenzeichnung: Bauten, Garage, Boden, Wände mit Toren, Räume, Umriss, was aufgestellt wird, was an die Wände kommt, der Weg des Holzes |
| `fert/fert_werkstatt_lagen.js` (LAGEN) | Wo jeder Platz steht: je Werkstatt eine Aufstellung mit den Maschinen von heute und eine mit der Fräse, dazu was für die Ideen anders steht. Gefunden durch eine Suche, geprüft im Test |
| `fert/fert_werkstatt_bild.js` (FWBILD) | Der Plan als Zeichnung und die Zeilen daneben |
| `fert/fert_werkstatt_bau.js` (FWBAU) | Die Etappen und was nach jeder steht |
| `gg/gg_werkbereich.js` (GGWB) | Das Fenster, das Zeigen, Übernehmen, Zurücknehmen, eigene Stände (`pav-gg-werkstatt-v1`) |
| `gg/gg_rahmen.js` `bereiche()` | Die drei Bereiche in der Leiste |
| `gg/gg_fertigung_halle.js` `umfeld()` | Der Film kennt jetzt Wände mit Toren (`FWERKST.seiten`) und die leergeräumte Garage als Raum |
| `viz3/extra/natur-werk/dist/werk/*.jpg` | Bilder der Karten, neu mit `natur_werk:bilder` |

Die Koordinaten: x nach rechts, y nach oben, Garagenplatte 0 … 4 × 0 … 4; Richtung w: 0 nach oben, 90 nach rechts. Ein Ding des Planers, das nach w schaut, hat `az = LAGE.az(w + 90)`.

**Eine Werkstatt ändern:** Zahlen in `fert_werkstatt.js` (Bau) oder `fert_werkstatt_lagen.js` (Plätze) anfassen, dann `node --test viz3/test/unit/fert_werkstatt.test.mjs`: Der Test geht jeden Weg der Geschichte und sagt, was im Weg steht.

## Nebenbei behoben

- Werkzeug, Späne und Blätter des Unterstands blieben in der Luft, wenn der Unterstand aus dem Entwurf kam: `core/assets.js` und `render/fern.js` schalteten kleine Dinge wieder ein. Jetzt fragt beides nach `userData.fort`.
- Werkzeug, das auf einer weggeräumten Bank lag, wird mit weggepackt (`werk/werk.js` `toolHome`).
- Der Berater meldet Ofen, Regal und Besen in der Halle nicht mehr als Überschneidung und lässt Garage und Halle nebeneinander zu.
- Solange etwas nur gezeigt wird, bietet der Fußgänger nichts mehr zum „Anfassen“ an.

## Prüfungen

- `viz3/test/unit/fert_werkstatt.test.mjs`: Plätze in den Räumen, nichts ineinander, jeder Weg frei, im Grundstück und in keinem Baum, Preise, Plan, Etappen, Ziel.
- `viz3/test/natur_werk.py`: Bereiche in der Leiste, jede Werkstatt im Garten, der Film findet jeden Platz und jeden Weg, Plan, Etappen, Übernehmen, ein Schritt zurück, eigener Stand, Film, Esc.

## Offen

- Menschen, die im Film „Vom Block zum Brett“ hereinkommen und gehen.
- Plätze direkt im Plan verschieben und sofort sehen, was es bringt.
