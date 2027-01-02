# Ideen aus Pinterest, Instagram, Fotos und 3D-Dateien (Fenster „Ideen“)

Man sucht ein Bild oder bringt eines mit, tippt darin auf das Ding, das man haben möchte, und wählt, wie es in den Garten kommt. Ausgeschnitten und erkannt wird auf dem Gerät, ohne KI-Dienst, ohne Schlüssel, ohne Server; nur „Genau nachbauen“ fragt Claude.

**Wo man klickt:** im 3D-Garten links oben „Idee aus Pinterest, Instagram, Foto“ (auch unter „Werkzeuge“ und auf „Was alles geht“).

**Schon auf der Startseite** (`id_eingang.js`, seit 31.12.2026): Strg+V, hineinziehen oder „Bild auswählen“. Ohne Garten hat man die Wahl: gleich im Beispielgarten ausprobieren oder erst den eigenen anlegen,
dann wartet die Idee dort. Mit einem Garten geht es geradewegs hinein, bei mehreren wird gefragt. Der Garten öffnet sich mit dem Fenster „Ideen“ und dem Bild darin (`garten.html?g=…&zeig=idee`).
Unterwegs liegt das Bild nur in diesem Browser (`IDLAGER.eingang`, Datenbank `gp-ideen`, höchstens einen Tag); keine Adresse und kein Server sieht es, Pinterest wird auf der Startseite nie gefragt.
Eine andere Seite von uns bekommt denselben Eingang mit drei Zeilen: `const e = IDEINGANG.auf({ basis: 'planer/' }); el.append(e.band());`. Er bringt sein Aussehen mit und nimmt die Farben der Seite
(`--p` Papier, `--f` Karte, `--r` Rand, `--t` Tinte, `--l` leise, `--a` Akzent, `--et` und `--e` Taste), wo sie welche hat.

## Von einem Bild in den Garten: nichts arbeitet von selbst

Falko, 1.1.2027, 19:20: „Dann wird einfach automatisch das erste Ding oder werden einfach anscheinend alle irgendwie analysiert. Das will ich gar nicht … Also ich will, bevor irgendwas nachgebaut wird, auch mit Claude, möchte ich das erst bestätigen. Und ich möchte auch wirklich, dass nicht sinnlos irgendwie gearbeitet wird an irgendwelchen Objekten oder Fotos, an denen ich gar nicht arbeiten will.“ Seither gilt:

1. **Ein Bild wählen.** Aus der Bildsuche, von einer Pinnwand, kopiert, hereingezogen oder hochgeladen. Es steht groß über dem Garten: „Tippe auf das Ding, das du haben möchtest.“ Bis dahin hat niemand etwas untersucht, auch kein Modell ist geladen.
2. **Das Ding antippen.** Es wird ausgeschnitten, damit man sieht, was gemeint ist, und bekommt einen Namen. „Nur dieses Teil“ und „Teil dazu“ stehen am Bild. Wer etwas anderes meint, tippt einfach das an.
3. **Einen Weg wählen** (`wege` in `id_ding.js`; jeder beginnt erst mit dem Klick):

| Weg | Was geschieht |
|---|---|
| **Genau nachbauen** | Claude baut es nach dem Bild, etwa eine Minute (`ideen-claude.md`). Ohne Tür und ohne Schlüssel steht dort „Mit meiner KI nachbauen“ (`ideen-eigene-ki.md`) |
| **Schnell aus dem Foto** | der Planer allein, in ein paar Sekunden: nach dem eigenen Musterbuch, wo es das Ding kennt, sonst räumlich aus dem Foto; bei Gebäuden meist nur die Vorderseite. Andere Formen (rund, gewölbt, flach) stehen beim Ergebnis |
| **Ähnliches aus der Bibliothek** | bis zu drei passende Stücke, gleich in den Farben des Bildes, und „Mehr davon“ |

4. **„In meinen Garten“** gibt es erst, wenn es etwas zum Hinstellen gibt. „Anders machen“ führt zurück zu den Wegen, Fertiges bleibt dabei liegen.

**Die ganze Idee** (was alles auf dem Bild ist, seine Farben, sein Stil, eine Ecke daraus, ein ganzer Garten dazu) hat einen eigenen Knopf neben dem Bild: „Ganze Idee übernehmen“. Erst er schaut das Bild an.

**Viele Bilder auf einmal** (mehrere Dateien, der Ausschnitt einer Pinnwand, der Link einer Pinnwand) sind Kacheln, und man wählt eines. Nur „Aus allen Bildern etwas machen“ geht alle durch, siehe „Die Sammlung“.

| Woher | Was man tut | Was geschieht |
|---|---|---|
| Bildsuche | das Wort ins Feld oben | zwanzig Bilder, „Mehr zeigen“; von einem gewählten Bild führt „Zu den Treffern“ zurück |
| irgendwo im Netz gefunden | dort kopieren (Rechtsklick oder Strg+C, am Mac ⌘C), hier Strg+V (⌘V); oder speichern und hochladen | steht groß da |
| eigene Pinnwände bei Pinterest | „Deine Pinnwände bei Pinterest“, einmal den Namen | Pinnwände und die zuletzt gemerkten Bilder |
| Pinnwand, auch eine geheime, Gemerktes bei Instagram | Win+Umschalt+S, einrahmen, Strg+V; der nächste Ausschnitt kommt dazu | der Ausschnitt wird in seine Bilder geteilt (`id_schnitt.js`): Kacheln |
| mehrere Fotos auf einmal (höchstens 30) | hereinziehen, oder mehrere Dateien auswählen | Kacheln |
| Link einer öffentlichen Pinnwand | Strg+V, auch ins Suchfeld | Kacheln, höchstens 50 |
| Link eines einzelnen Bildes bei Pinterest | Strg+V | mit unserem Dienst wird es geholt; ohne ihn zeigt das Fenster es und die zwei Handgriffe (Rechtsklick, „Bild kopieren“, Strg+V); nach den Worten dazu geht es erst auf Wunsch weiter |
| Link einer Themenseite oder Suche („…/ideas/feuerstelle-garten-pergola/…“), ein paar Worte | Strg+V | die Worte werden zur Ecke |
| Link eines Instagram-Beitrags | Strg+V | zeigt ihn auf Wunsch groß zum Einrahmen |
| Handy | gespeichertes Bild oder Bildschirmfoto hochladen, auch mehrere | wie oben |
| 3D-Datei (GLB, glTF) | hineinziehen oder hochladen | steht so da, wie sie ist, mit wählbarer Höhe |

## Woher die Bilder kommen, ohne den Garten zu verlassen

Falko, 1.1.2027, 13:17 (F20): „ich würde natürlich gern direkt auf mein Instagram- oder Pinterest-Board zugreifen können, um dann auszuwählen, oder zumindest innerhalb des Planers dann die Google-Bildsuche aktivieren“. Die erste Seite des Fensters hat drei Dinge und sonst nichts (`id_quellen.js`, `SEITEN.liste` in `ideen.js`), darunter das schon Gesammelte:

| Was dort steht | Was geschieht | Wie |
|---|---|---|
| **Suchfeld** | Wort eingeben, Bild wählen | `IDQUELLEN.SUCHE.von` (`id_suche.js`). Wer neu sucht, das Fenster neu öffnet oder „Neues Bild“ drückt, beginnt mit einem leeren Feld und ohne alte Treffer (`leer`) |
| **Bild hochladen oder hierher ziehen** | auch Strg+V | der eine Satz dazu sagt, wie ein woanders gefundenes Bild herkommt |
| **Deine Pinnwände bei Pinterest** | einmal den eigenen Namen nennen oder den Link zum Profil einfügen: Die eigenen Pinnwände und die zuletzt gemerkten Bilder stehen im Fenster | `IDPIN.person`: Pinterest nennt für Einbettungen die letzten fünfzig öffentlichen Pins mit ihrer Pinnwand, ohne Konto. Der Name bleibt im Browser (`gp-pinterest`). Geheime Pinnwände fehlen |

**Nicht mehr da** (Falko, 1.1.2027, 19:20 bis 19:34): „Bild von dort holen“ aus einem anderen Fenster, die Tasten „Instagram“ und „Anderes Fenster“ und die Links zu Google und Pinterest neben der Suche. Niemand verstand, was gemeint ist, und wer hinausging, blieb draußen. „strg und strgv bzw bei mac anders und upload reichen eigentlich.“ Google, Pinterest und Instagram lassen sich auch nicht im Planer öffnen: Alle drei verbieten es anderen Seiten (`X-Frame-Options`, geprüft am 1.1.2027).

**Ein Bild einer anderen Seite lesen:** Der Browser darf es zeigen, aber nicht lesen (Pinterest seit Ende 2026 überall). Auf der Testseite, und mit Falkos Link auch in seinem Garten, holt unser eigener Dienst genau das eine gewählte Bild (`GET /api/holebild`, `viz3/planer/erprobung/dienst/bildholer.js`): nur öffentliche https-Adressen, nur Rasterbilder bis 15 MB, 400 je Tester und Tag, nichts wird aufgehoben, wer fragt, steht nicht dabei. Ist die Adresse eine Seite (ein Gartenhaus in einem Laden), nimmt er das Bild, das die Seite selbst als ihres nennt (`og:image`). Die fünfzig kleinen Bilder einer Pinnwand gehen nicht darüber. Wo es den Dienst nicht gibt (GitHub, öffentliche Seite), bleibt es beim Zeigen und den zwei Handgriffen.

**Die Suche (`id_suche.js`)** fragt überall Wikimedia Commons und, wo dort zu wenig ist, Openverse (zum größten Teil Flickr): kostenlos, ohne Schlüssel, mit Urheber und Lizenz an jedem Bild, und erst, wenn jemand sucht. Dorthin geht nur das Wort. Auf der Testseite und mit Falkos Link in seinem Garten stehen Fotos von heute davor:

- **Pixabay und Pexels zuerst, wo es eine Tür dorthin gibt** (Falko, 1.1.2027, angeklickt: „Pixabay, kostenlos“; am selben Abend, 19:34: bessere Fotos, mehr Auswahl, passendere Treffer, für Tester genauso einfach). Die
  freien Sammlungen sind Archive; diese zwei haben Fotos von heute. Beide wollen einen Schlüssel, die liegen als Secrets `PIXABAY_API_KEY` und `PEXELS_API_KEY` bei GitHub und kommen mit `tools/erprobung/cloudflare.sh`
  zur Testseite, zur öffentlichen nie. Gefragt wird über den eigenen Dienst (`GET /api/bildsuche`, `dienst/bildsuche.js`), für Tester und mit `gp-tuer` auch aus Falkos Garten: 300 Fragen je Person und Tag, zusammen
  6.000, dieselben Worte nur einmal am Tag für alle (gemerkt werden Wort und Treffer in der Tabelle `suche`, nicht wer gefragt hat). Der Dienst fragt beide nebeneinander und mischt die Antworten abwechselnd; fehlt ein
  Schlüssel oder schweigt ein Haus, kommen die Bilder des anderen allein, fehlen beide, antwortet die Tür „zu“, und die Suche läuft wie zuvor. Wessen Bilder dabei sind, steht mit Link unter den Treffern, und wer das
  Foto gemacht hat, an jedem gewählten Bild; das verlangen beide. Die Adressen gelten nur für den Augenblick, das gewählte Bild liegt danach im Browser.
- **Was Pexels will** (gelesen am 1.1.2027, pexels.com/api/documentation): gut sichtbarer Link, Fotograf genannt, 200 Fragen je Stunde und 20.000 im Monat für alle zusammen; mehr gibt es dort zurzeit auf Anfrage nicht.
  Darum kostet eine Suche dort nur eine Frage, gleich auf Englisch (`en=`), wo wir das Wort kennen, sonst mit `locale=de-DE`; unser Dienst hört bei 180 je Stunde auf, lässt es nach einem Nein eine Viertelstunde in
  Ruhe und hört auf `X-Ratelimit-Remaining`, wenn der Monat zur Neige geht. **Noch ohne Schlüssel:** Geprüft ist es mit gespielten Antworten (`planer_bildsuche.test.mjs`), angesehen noch nicht.
- **Pixabay bremst an zwei Stellen** (gemessen am 1.1.2027 mit dem ersten Schlüssel). Die Schnittstelle: Von Fragen dicht hintereinander kam nur die erste durch, mit acht Sekunden Abstand jede, obwohl 100 je Minute
  versprochen sind (am Abend kamen auch zwei hintereinander an). Darum fragt der Dienst nach 1,6 und 3,2 Sekunden noch einmal und sagt sonst, was Pixabay geantwortet hat (`dort`, `grenze`), und der Planer fragt erst mit
  dem Wort, wie es dasteht, und auf Englisch nur, wenn das nicht reicht. Die Bilder: `pixabay.com/get/…` sagt nach gut dreißig auf einmal „429“. Die kleinen kommen deshalb aus dem Lager (`cdn.pixabay.com`, 90 in 8
  Sekunden ohne Nein; `__340` passt zur Kachel, das genannte `_150` ist die Reserve). Das große (`…_1280.jpg`) darf jede Seite lesen; sagt Pixabay dort „zu oft“, holt es unser Dienst.
- **Was „reicht“** (seit dem Abend des 1.1.2027): zwanzig Fotos, die das Ding wirklich zeigen (`passt`), nicht zwanzig irgendwelche. Pixabay nennt unter seinen Schlagwörtern zuerst, worum
  es auf dem Bild geht, und dann, was noch zu sehen ist (Pexels hat statt dessen einen Satz). Wer „Gartenteich“ suchte, bekam so Seerosen. Jetzt zählt, an welcher Stelle das Ding steht (`stelle`), auch unter seinen anderen deutschen Namen (Gartenhütte, Schuppen …); was als Erstes dasteht und kein
  Ding für den Garten ist (Blüte, Tomate, Flamme, Spielzeug, Mensch, Tier, Computer), rückt nach hinten (`STATT`, `HINTEN`). Sind es weniger als zwanzig, fragt der Planer auf Englisch nach und **zugleich Commons**; was dort
  ein Mensch richtig benannt oder einsortiert hat, kommt nach den passenden Fotos von heute und vor den unpassenden.
- **Zwölf Wörter, die ersten zwanzig mit dem Auge gezählt** (1.1.2027, nur Pixabay, vorher → nachher, ungefähr): Gartenbank 12 → 17, Gartenhaus 12 → 17, Pergola 14 → 17, Sichtschutz 10 → 18, Hängematte 9 → 12, Gartensauna
  14 → 14, Orangerie 12 → 14 (meist Schlösser), Hochbeet 7 → 10, Gewächshaus 6 → 9, Feuerstelle 1 → 8, Gartenteich 0 → 6, Sandkasten 3 → 4; zusammen 100 → 146 von 240. „Sichtschutz“ hieß auf Englisch „privacy screen“ und brachte
  Computer, jetzt „privacy fence“. Bei den letzten vier hat Pixabay kaum mehr. Dort helfen Commons (Feuerstelle 14, Hochbeet 12, Gartenteich 11 von 20, nachmittags gezählt) und später Pexels.

- **Wörter:** Beide Dienste verstehen Englisch besser als Deutsch. `DINGE` (rund 300 Dinge, 800 deutsche Wörter) und `WIE` (Farben, Stoffe, Formen, Stile) machen aus „Gartenbank aus Holz, weiß“ die Fragen „white wooden garden bench“ und „garden bench“, dazu „Gartenbank“, wie es dasteht. „Metallpavillon“ zerlegt sie selbst. Was nicht in der Liste steht, wird gefragt, wie es getippt ist. Ein neues Wort: eine Zeile `englisch / anders gesagt : Deutsch, Deutsch`; beide Dienste wollen jedes Wort einer Frage finden, also kurz bleiben.
- **Reihenfolge** (`wert`): Das Wort im Titel zählt am meisten, dann in den Schlagwörtern. Karten, Zeichnungen, Museen, Landschaften, Innenräume, Feiern, Tiere und alte Aufnahmen kommen nach hinten (`HINTEN`), außer man sucht genau das. Nacktes und Grausames kommt nie (`NIE`; Commons filtert nichts). Von einem Urheber höchstens zwei Bilder unter zwanzig.
- **Lesbar:** Sonst kann die Schere nichts ausschneiden. Flickr und `upload.wikimedia.org`, `thumb.wikimedia.org` geben ihre Bilder direkt, alles andere reicht Openverse durch. Ein kleines Bild zeigt beim ersten Suchen, ob Flickr das noch erlaubt; wenn nicht, kommt auch dieses über Openverse. Unser eigener Dienst wird dafür nicht gebraucht, es geht also auch auf GitHub.
- **Tempo:** erst die zwei Fragen an Commons nebeneinander, dann, wenn es weniger als zwanzig gute Bilder sind, höchstens zwei an Openverse nacheinander; jede mit 6 Sekunden Frist. Sind genug Bilder da, wird auf den Langsameren nur noch gut eine Sekunde gewartet; was er bringt, steht hinter „Mehr zeigen“. Dasselbe Wort noch einmal fragt niemanden mehr. Eine Kachel, deren Bild nicht kommt, fragt noch zweimal, dann verschwindet sie.
- **Gemessen in Falkos Chrome am 1.1.2027 an zwölf Wörtern:** Openverse beantwortet jemandem ohne Anmeldung nur etwa ein Dutzend Fragen, dann bis zum nächsten Tag keine mehr („available in 86271 seconds“); deshalb wird es zuletzt gefragt, und nach einem Nein erst wieder, wenn die genannte Zeit um ist. Commons antwortet immer, in 0,6 bis 1,3 Sekunden auf Englisch, in 3 bis 4,5 auf Deutsch. Seine kleinen Bilder liegen seit Ende 2026 unter `thumb.wikimedia.org`; die erste Fassung kannte nur `upload.` und verwarf sie alle. **Die Fächer** (seit V75): Commons sortiert von Hand in Kategorien mit dem Namen des Dings in der Mehrzahl („Garden sheds“); von unseren 314 Zeilen haben 237 so ein Fach. `frage().fach` leitet die Namen ab, `incategory:` fragt danach (0,45 s), und was dort liegt, bekommt 1,5 Punkte. `deepcat:` (mit Unterfächern) taugt nicht: „Garden ponds“ führt zum Taj Mahal. Am 1.1.2027 in Falkos Chrome nebeneinander angesehen, ungefähr gezählt: Gartenhaus 13 statt 10 von 20, Gartenteich 11 statt 9, Gartenbank und Hochbeet je eins mehr, Orangerie und Pergola gleich. Alte Fotos ohne Farbe erkennt das kleine Bild selbst (`IDBILD.einfarbig`): bei neun Wörtern neun von 180 Kacheln, acht davon zu Recht. Brauchbar davor, mit dem Auge am kleinen Bild gezählt, also ungefähr: Commons Gartensauna 19 von 20, Feuerstelle 14, Hochbeet 12, Gartenhaus 10, Gartenteich 9 von 20; Orangerie 10, Gartenbank 9, Pergola 8 von 12 (mehr war nicht zu sehen). Openverse von 20: Hochbeet 14, Gartenbank 14, Pergola 13, Orangerie 11, Gartensauna 9.
- **Noch nicht gemessen** (Stand 1.1.2027, 15:25): wie viele der ersten zwanzig Bilder bei 30 Gartenwörtern taugen, und ob Flickr seine Bilder wirklich lesen lässt. Beide Dienste sind vom Rechner der Sitzung aus gesperrt; geprüft ist alles mit gespielten Antworten (`planer_ideen_quellen:suchen`, `planer_suche.test.mjs`).

**Was nicht geht, geprüft am 1.1.2027:** Instagram gibt gespeicherte Beiträge an kein anderes Programm heraus (die letzte Schnittstelle für private Konten endete am 4.12.2024). Googles Bildsuche für andere Seiten wurde am 1.1.2027 abgeschaltet (Custom Search JSON API). Pinterests amtliche Schnittstelle (v5) gäbe auch geheime Pinnwände, braucht aber ein Firmenkonto, eine Prüfung und eine Anmeldung je Nutzer; **vor einem Verkauf gehört sie hierher**, weil unser Weg für einen privaten Test gedacht ist.

## Der Umriss: ein Tipp, das ganze Ding

Wer eine Hütte antippt, meint die Hütte: nicht die Scheibe unter dem Finger und nicht den Steg davor. Die Schere (TinySAM) gibt zu jedem Tipp drei Umrisse, sagt aber nicht, welcher gemeint ist. Das entscheidet `id_ganz.js` mit dem Auge (`IDAUGE.ganz(canvas, name, [x, y])`, Aufgabe `ganz` in `lazy/ideen.js`):

1. **Vorschläge:** drei Umrisse am Tipp, jeder noch einmal mit seinem eigenen Kasten, drei Kästen um den Tipp, dann in zwei Runden gewachsen (nach unten: Beine unter einer Platte; nach oben: die Lehne über dem Sitz; zur Seite: die zweite Hälfte). Zusammen etwa fünfzehn.
2. **Ansehen:** Das Auge sieht jeden Umriss allein auf ruhigem Grund an. Ein ganzes Ding sagt ihm viel mehr als ein Teil davon.
3. **Der Kopf** (`blick/ganz-….bin`, 0,2 MB) macht aus dem, was das Auge sieht, aus dem ganzen Bild und aus 23 Maßen eine Zahl: wie vollständig der Umriss ist. Gelernt hat er das an 2.500 freien Fotos, in denen jemand einen Kasten um ein Ding gezogen hat.
4. **Ohne Steg** (`id_haus.js`): Sieht das Auge im besten Umriss einen Bau (`RAUMART.istBau`), nimmt das Fenster unter den Vorschlägen den kleineren, der fast so vollständig ist und dem nur unten etwas fehlt. Was wegfällt, ist Steg, Deck, Rampe oder Treppe.
5. **Scharf:** Der beste wird von Nahem noch einmal geschnitten. Nimmt die Schere dort etwas anderes, bleibt es beim gewählten; worin der gewählte sicher war, das bleibt auch dann drin, wenn der scharfe es verliert (`IDGANZ.halte`: die Kissen auf einer Bank).

Im Fenster steht sofort der dritte Umriss der Schere, nach ein paar Sekunden der bessere. **„Nur dieses Teil“** nimmt an derselben Stelle den nächstkleineren: die Tür, das Fenster, das Dach. Auf einem langsamen Gerät (ein Blick über 6 Sekunden) bleibt es beim ersten. **Nichts hängt:** Kommt neun Sekunden lang kein Lebenszeichen, sagt das Fenster es, ein frischer Arbeiter versucht es einmal von selbst mit der alten kleinen Schere, danach gibt es den Knopf „Noch einmal versuchen“.

**Findet die Schere nichts** (eine Liege aus hellem Rohr auf heller Terrasse, der Himmel zwischen zwei Bäumen), sagt das Fenster es und zeigt einen Ring an der getippten Stelle. „Genau nachbauen“ und „Mit meiner KI nachbauen“ gehen trotzdem: Wer Bilder versteht, braucht keinen Umriss, das ganze Foto geht mit dem Ring hin. Im Programm steht dort ein runder Fleck für den Umriss (`S.M.frei` in `id_ding.js`, `fleck`), und alles, was aus einem Umriss etwas machen würde, lässt ihn in Ruhe: kein Körper, kein Muster, kein Bau über dem Foto.

- **Gemessen** an 86 freien Fotos mit je einem Tipp (nicht aus dem Lernteil), Kasten gegen den wahren: im Mittel 0,71 statt 0,61 deckungsgleich, der mögliche beste Vorschlag läge bei 0,80. Rund fünf Sekunden auf vier Kernen, am meisten davon das Ansehen.
- **Gemessen an Häusern** (Falkos Gartensauna, 1.1.2027): 30 freie Fotos von Gartenhäusern, Saunen, Pavillons und Gewächshäusern, viele mit Steg, Deck oder Wasser davor, je ein Tipp auf Wand, Glas und Dach, Umrisse von Hand ohne Steg. Ganz und allein in 80 von 90 Fällen (6 zu viel, 3 zu wenig, 1 beides); ohne die Regel für den Steg 72, der dritte Umriss der Schere allein 66, die alte kleine Schere 33. Werkzeug: `viz3/extra/planer-ideen/werkstatt/haus/`.
- **Der Kopf gehört zu genau einem Auge.** Mit jedem neuen `auge-….onnx` lernt er neu, sonst sind seine Zahlen Zufall. Fehlt `ganz` in `liste.json`, gibt die Tür null, und es geht weiter wie zuvor.
- **Fotos zum Lernen** nur aus dem Teil „train“ von Open Images, zum Messen nur aus „validation“ und „test“, keins davon im Repo.

## Räumlich: genau dieses Ding in 3D

Wer den Grill auf einem Bild antippt, will diesen Grill. Bei „Schnell aus dem Foto“ wird aus dem angetippten Ding auf dem eigenen Gerät ein 3D-Körper, wenn das Musterbuch nichts Passendes hat, der das Foto als Oberfläche trägt (`id_raum.js`, `raum_*.js`). Er dreht sich im Fenster, lässt sich drehen und steht nach zwei Klicks im Garten.

1. **Tiefe:** Ein Netz sagt für jeden Bildpunkt, wie weit er weg ist (Depth Anything V2 Small, Apache 2.0; `blick/tiefe-….bin`, 20 MB, einmal geladen). Rund 4 Sekunden auf einem Büro-Rechner; gerechnet wird erst nach dem Klick.
2. **Boden** (`raum_lage.js`): die Ebene, auf der alles steht. Aus ihr folgt für jeden Punkt die Höhe über dem Boden, ohne dass jemand etwas misst.
3. **Umriss** (`raum_umriss.js`, `raum_schnitt.js`): Farbe, Tiefe, Höhe und die Schere zusammen sagen, was zum Ding gehört und was Boden oder Hintergrund ist. Ist das Ding schon ganz ausgeschnitten (`IDAUGE.ganz`), bleibt dieser Umriss stehen, und die Tiefe macht nur den Körper.
4. **Körper** (`raum_koerper.js`, `raum_haut.js`): vorn die Fläche, die das Foto zeigt. Dahinter, was solche Dinge haben (`raum_art.js`): Kästen werden gerade geschlossen, Rundes wird gedreht, Haus und Topf bekommen ihre andere Hälfte, Stühle und Regale bleiben offen. Zuletzt höchstens 20.000 Dreiecke.

- **Ein Bau wird nie so gezeigt, als wäre er es** (`RAUMART.bau`: Haus, Sauna, Pavillon, Gewächshaus, Wagen …). Ein Foto zeigt zwei Wände davon, gewölbt wird daraus eine krumme Haut. „Schnell aus dem Foto“ fragt erst das Musterbuch; hat es nichts, kommt nur die Vorderseite, und das steht schon am Knopf.
- **Was geraten ist, steht dabei:** „Das Bild zeigt nur eine Seite. Was dahinter liegt, hat der Planer geraten.“ Auch die Größe ist geraten (übliche Höhe solcher Dinge, `HOCH` in `id_form.js`) und lässt sich am Regler ändern.
- **Wird nichts daraus**, sagt das Fenster es in einem Satz und zeigt eine der einfachen Formen.
- **Am Handy** steht am Knopf, dass einmal 20 MB geladen werden, ebenso bei „Daten sparen“.
- **Pflanzen** werden nicht so gestellt: Ein Baum aus einem Foto hätte nur eine Seite, die Bibliothek hat ganze (`RAUMART.zuerst`).
- **Nichts geht hinaus.** Der Körper liegt wie jedes eigene Ding nur in diesem Browser; in Link und Datei steht sein Kürzel.
- **Fallen:** Ein kleines Bild muss scharf vergrößert werden (`KUBISCH` in `lazy/ideen.js`); weich vergrößert verlor eine Schaukel ihr Gestell. Ob etwas hohl ist (Regal, Unterstand), sagt `hohl` in `raum_koerper.js`, und Rundes ist davon ausgenommen.

## Die Sammlung: viele Bilder, aus jedem ein Ding

Falko am 1.1.2027: „es muss auch sichergestellt sein dass man gesammelte fotos von insta oder pinterest sehr einfach analysieren und in den garten holen kann in 3d“. Ein Ausschnitt einer Pinnwand oder mehrere Fotos auf einmal liegen als Kacheln auf einer Seite. **Seit dem Abend des 1.1.2027 beginnt das nur noch auf „Aus allen Bildern etwas machen“** (Falko, 19:20: „Vor allen Dingen nicht an allen, die auf einer Seite zu sehen sind“). Dann wird aus jedem Bild ein Ding in 3D (`id_sammlung.js`), ohne dass man etwas antippt: Auf der Kachel steht erst das Foto, dann das Ausgeschnittene, dann das Ding, das sich mit dem Mauszeiger dreht.

- **Handgriffe:** im Garten Win+Umschalt+S, einrahmen, Strg+V, „Aus allen Bildern etwas machen“ und „Alle in den Garten“. Am Handy „Bild hochladen“, Fotos antippen, dann dasselbe. Was im Musterbuch steht, ist ohne Nachfrage fertig; erst wenn etwas übrig bleibt, das räumlich gesehen werden muss, bietet das Fenster am Handy „Die anderen auch, lädt einmal 20 MB“ an. „Rückgängig“ nimmt alle mit einem Mal zurück.
- **Das Ding finden** (`id_finden.js`): Die Mitte eines Bildes ist oft die Hecke hinter der Laube. Deshalb werden mehrere Stellen probiert, erst die Mitte, dann wo das kleine Modell etwas sieht, das man hinstellen kann. Jedes ausgeschnittene Stück kommt allein auf einen grauen Grund und wird noch einmal angeschaut. Nur was das Modell auch ohne seine Umgebung erkennt, zählt. Menschen, Hecken, Rasen und Wasser kommen nie als Ding heraus. Dafür genügt die erste, schnelle Schere. Vom besten Stück wird am Ende einmal das ganze Ding ausgeschnitten (`ganz`, siehe „Der Umriss“), denn oft lag die Stelle auf der Wand oder der Sitzfläche. Das dauert etwa drei Sekunden; wo es länger als zwölf braucht, bleibt es beim schnellen Umriss. Ist der erste Fund weder sicher noch ganz, kommen die nächsten beiden dran, und das vollständigste Stück zählt. Rutscht die Schere dabei durch Tischbeine auf den Rasen, bleibt es beim ersten, schnellen Ausschnitt.
- **Erst gebaut, dann räumlich:** Jedes ausgeschnittene Ding wird zuerst dem Musterbuch vorgelegt (`IDBAU.muster`). Passt dort etwas, baut der Planer es neu, mit Rückseite, in den Maßen und Farben des Bilds. Das geht schneller als ein Körper und braucht die 20 MB nicht; die Kachel dreht sich dann einmal ganz herum. Nur was im Buch nicht steht, bekommt den Körper aus dem Foto. Weil hier niemand auf das Ding gezeigt hat, stellt die Sammlung nur hin, was sicher ist (`halt` in `id_sammlung.js`: `K.sicher` 2 aus `bau_sicher.js`, und das Auge sieht daneben nichts anderes ebenso wahrscheinlich, `K.gegen`). Auf 86 fremden Fotos waren das 23 Dinge, alle 23 die richtigen. Was es sein könnte, steht als unsicher da („Trotzdem hinstellen“, 11 weitere, 9 davon eindeutig richtig): auch dann lieber das Muster, das von allen Seiten gut aussieht, als ein zerfranster Körper. Kennt das Buch solche Dinge und sagt zu diesem Umriss nein, gilt auch der Körper als unsicher (`IDBAU.hat`).
- **Ein Haus wird gebaut oder bleibt ausgeschnitten:** Von einem Haus, einer Hütte oder einem Pavillon zeigt ein Foto höchstens zwei Wände, und aus den Umrissen allein wurde eine zerrissene, gewölbte Haut (Falkos Gartensauna am 1.1.2027). Passt kein Muster, steht auf der Kachel deshalb der saubere Ausschnitt mit „Bisher nur ausgeschnitten. Beim Nachbauen wird es ganz, auch von hinten.“ und der Knopf „Nachbauen“. Er öffnet das Bild und tippt das Ding an; dort geht es mit „Genau nachbauen“ oder der eigenen KI weiter. Was ein Bau ist, sagt `RAUMART.bau`, im Zweifel das Auge (`bau` aus `ganz`). Für einen Bau fragt am Handy auch niemand nach den 20 MB.
- **Nichts geht dabei hinaus:** Auch wer einer eigenen KI erlaubt hat, ein Bild zu verstehen (`IDBAU.S.wer`), wird in der Sammlung nicht gefragt. Dreißig Bilder auf einmal sind nicht, was die Person mit dem einen gemeint hat, das sie gerade ansieht.
- **Die Größe:** Wo der Boden zu sehen ist, lässt sich im Foto messen, wie hoch ein Ding ist, in Augenhöhen der Kamera (`hoch` aus `raum`), auf den Faktor zwei genau. Das entscheidet zwischen ähnlichen Namen (Feuerschale oder Kamin) und zieht die übliche Höhe ein Stück mit.
- **Ehrlich, was nichts wurde:** Der fertige Körper wird von beiden Seiten noch einmal angeschaut. Gut ist er, wenn man ihn auch dann noch erkennt (`IDREIHEN.guete`). Wo der Planer unsicher ist, steht es auf der Kachel, und „Alle in den Garten“ lässt das Ding aus. Ganz Misslungenes wird nicht gezeigt, dort bleibt das Foto mit „Hier hebt sich nichts gut ab, tippe selbst“.
- **Wer selbst etwas will,** tippt auf das Bild und dann auf das Ding. Solange wartet die Schlange, danach zeigt die Kachel das selbst gewählte Ding.
- **Hinstellen:** nebeneinander, die hohen hinten, die niedrigen vorn, 75 cm Luft dazwischen (`IDREIHEN.reihen`). Was aus einem Bild kommt, schaut man an: Die Vorderseite zeigt deshalb zum Haus, der Rücken zur Grenze (`sucht: 'haus'` in `gbau/gb_szenen.js`, auch für einzeln angetippte Dinge). Von den drei besten Plätzen wird der genommen, an dem man die Dinge von vorn sieht, ohne ein Haus dazwischen. Was an seiner Stelle einen Baum hat, bekommt einen eigenen Platz.
- **Ansehen:** Danach geht das Bild so weit zurück, dass alle zu sehen sind, auch hochkant am Handy und neben dem offenen Fenster (`IDREIHEN.blick`). Am Handy wird das Fenster zu einer Zeile, damit man den Garten sieht.
- **Zwei Dinge zugleich** rechnet ein Computer mit acht Rechenkernen und 8 GB (`ZWEI` in `id_sammlung.js`), am Handy immer nur eines.
- **Nur Ausschnitt und Dateien:** Die Bilder eines Pinnwand-Links darf keine fremde Seite lesen, dort bleibt es bei den Worten.

Gemessen am 1.1.2027 auf dem Prüfrechner (vier Kerne, keine Grafikkarte), mit freien Fotos aus Open Images. Ein Ausschnitt mit 11 Bildern: nach einer Sekunde auf der Seite, das erste Ding nach 17 Sekunden, alle nach 98 Sekunden, mit zwei Körpern zugleich nach 81 Sekunden. Von 32 Fotos einzelner Dinge wurden 19 von selbst gut, 5 unsicher, aus 8 wurde nichts. Von 24 ganzen Gartenszenen waren es 10, 3 und 11: Wo fünf Dinge durcheinanderstehen, muss jemand sagen, welches gemeint ist. Von der Startseite aus sind es am Laptop nach dem Ausschnitt drei Handgriffe bis zu neun Dingen im Garten, am Handy sechs bis zu drei.

## Das Gewächshaus aus alten Fenstern

Das erste Bild, das Falko wirklich eingefügt hat, zeigte ein kleines Haus aus alten Fenstern voller Sukkulenten, und der Katalog hat nichts dergleichen. Seit dem 31.12.2026 zeichnet der Planer es selbst (`id_altglas.js`, rund 42.700 Dreiecke, 2,12 × 1,85 m, 2,29 m hoch): fünfeckig, vorn offen, abblätternder Lack, drei Borde und ein Eisengestell mit 34 Töpfen, abgemessen an dem Bild.

- **Erkennen:** eigener Begriff `altglas` im Modell (`worte-….bin`, dazu mit `werkstatt/dazu.py`). An ist er nur, wenn er sicherer ist als Gewächshaus, Gartenhaus, Teehaus und Pavillon (`id_sicht.js`). Auf 1.500 fremden Gartenfotos ist er zweimal zu Unrecht an, beide Male knapp (.56 und .62: eine Terrasse aus alten Fenstern, ein verwittertes Holzhaus), mit nur einem Blick auf 8.442 bei elf.
- **Hinstellen:** „In meinen Garten“ stellt es auf Kies, daneben nur, was auf dem Bild ist (`BAUE.altglas` in `id_ecke.js`). Einzeln steht es beim Antippen eines Gewächshauses mit zur Wahl.
- **Teilen:** Sein Name `eigen-h…-glas` sagt Größe, Farben und Inhalt. Es ist nichts aus einem Foto darin, deshalb steht es auf jedem Gerät so da, auch im geteilten Garten.
- **Noch nicht:** die Farben von Holz und Lack aus dem Bild (`IDALTGLAS.id({ holz, lack })` kann es schon) und die Höhe am Regler.

## Dateien

| Datei in `viz3/src/grund/ideen/` | Was darin steht |
|---|---|
| `ideen.js`, `id_stil.js` | das Fenster, Einfügen, Hineinziehen, Link, Datei |
| `id_eingang.js` | der Eingang auf der Startseite; `id_lager.js` hebt auf, was von dort mitkommt |
| `id_schnitt.js` | ein Bildschirmausschnitt mit vielen Bildern, an den gleichfarbigen Lücken geteilt |
| `id_quelle.js`, `id_pinterest.js`, `viz3/planer/pinnwand.html` | Links lesen; öffentliche Pinnwände so, wie Pinterests eigene Einbettung sie holt, in einem Rahmen ohne Rechte |
| `id_quellen.js` | das Suchfeld und die eigenen Pinnwände: ihre Seiten, die Kacheln, der leere Anfang |
| `id_suche.js` | die Bildsuche dahinter: deutsche Wörter, zwei freie Sammlungen, was zuerst kommt |
| `id_auge.js`, `viz3/src/grund/lazy/ideen.js`, `viz3/planer/blick/` | das kleine Bildmodell (6 MB) und das Ausschneiden (3 MB), neben der Seite; geladen erst mit dem ersten Bild. Die Tiefe (20 MB) kommt erst mit dem ersten Ding, das räumlich werden soll |
| `id_worte.js`, `id_text.js`, `id_sicht.js`, `id_farbe.js` | 170 Begriffe, Texte, Urteil, Farben |
| `id_werk.js`, `id_ecke.js`, `id_pflanzen.js` | aus der Idee wird ein Rezept für `GGSZENEN` |
| `id_ding.js`, `id_form.js`, `id_eigen.js` | ein Ding antippen: ausgeschnitten, die drei Wege, was daraus wird, in den Garten |
| `id_raum.js`, `raum_lage.js`, `raum_umriss.js`, `raum_schnitt.js`, `raum_koerper.js`, `raum_haut.js`, `raum_runde.js`, `raum_art.js` | „Räumlich“: aus einem Bild wird genau dieses Ding. `raum_*` rechnen nur, ohne Seite und ohne Netz |
| `id_sammlung.js`, `id_finden.js`, `id_reihen.js` | gesammelte Bilder: die Schlange und die Kacheln, das Ding in einem Bild ohne Antippen, wie gut es wurde und wie viele nebeneinander stehen |
| `id_altglas.js`, `id_altglas_bau.js`, `viz3/src/grund/lazy/altglas.js`, `viz3/planer/blick/stoff/` | das Gewächshaus aus alten Fenstern: Form (neben der Seite gerechnet), Oberflächen, Name |
| `id_modell.js`, `id_teile.js` | fertige 3D-Modelle, auf höchstens 45.000 Dreiecke und 1.024 Punkte je Bild gebracht |
| `regal_rein.js`, `regal_ort.js`, `id_regal.js` | Nachgebautes steht für alle in der Bibliothek, nur sein Bauplan (`ideen-regal.md`) |
| `id_lager.js` | Bilder und Dinge bleiben in diesem Browser (IndexedDB `gp-ideen`, bei Falko `pav-ideen`) |

Der Ordner hängt an keinem Ort. **Seit V69 (1.1.2027) hat auch Falkos Garten das Fenster**: Seine Einstiege stehen in `viz3/src/modules.txt`, seine Dateien leiht er sich aus dem Ordner des Planers (`id_ort.js`, `IDORT.zu`), der Speicher der Modelle (`gp-blick`) ist für beide derselbe. Ohne `grund/fotos/` nimmt das Tagebuch eine Datei, die links auf den Garten gezogen wird. Test: `natur_bildidee`. Für andere Fenster: `IDSICHT.wuensche([b …])` sagt, welche Antworten auf die Fragen des Entwurfs-Motors die Bilder geben, `IDSICHT.gaerten([b …], karten)`, welche Vorlage dazu passt.

## Entscheidungen

- **Fremde Bilder reisen nie mit.** In Link und Datei steht nur ein Kürzel mit Form, Maß und Farbe (`eigen-…`); auf einem anderen Gerät steht dort eine schlichte Form. **Was nach einem Plan gebaut ist, reist mit** (`bau_mit.js`): im allgemeinen Planer mit dem Garten, seit V74 auch aus Falkos Garten, als Link (`gg/gg_teilen.js`, höchstens 8.000 Zeichen, sonst ohne die Pläne und mit einem Satz dazu) und als Datei (`GGDATEI.paket`, Feld `bau`).
- **Kein Bild verlässt den Browser von selbst, und nichts beginnt ohne einen Klick** (Falko, 1.1.2027). Was nach einem Plan gebaut wurde, kommt als Plan in die Bibliothek für alle (`ideen-regal.md`), ohne Bild und ohne wer es war; das steht am Knopf. Nur Pinterest wird gefragt, und nur nach einem Link oder Namen, den jemand nennt; unser eigener Dienst nur nach dem einen Bild, das jemand wählt. Ein Instagram-Beitrag wird erst nach einem Klick gezeigt.
- **Bilder von Pinterest kann eine fremde Seite zeigen, aber nicht lesen** (gemessen am 28.12.2026: `i.pinimg.com` erlaubt es nur `www.pinterest.com`). Bei einem Link zählen deshalb nur die Worte, und die fehlen oft: Von den letzten Pins hatten bei `meinschoenergarten` 16 von 27 eine Beschreibung, bei `gardena` 18 von 50. Ein Umweg über fremde Zwischenserver kommt nicht in Frage. Beim Link eines einzelnen Bildes rät der Planer seit dem 31.12.2026 nicht mehr aus den Worten: Der erste echte Versuch, ein Gewächshaus aus alten Fenstern, wurde so zu einem „Gewächshaus mit bepflanzter Schubkarre“. Was jemand selbst kopiert oder vom eigenen Bildschirm ausschneidet, ist lesbar. Erlaubt Pinterest es eines Tages, schaut das Modell von selbst hin (`durch` in `ideen.js`).
- **Instagram wird nicht ausgelesen:** Die Bedingungen von Meta verbieten es, und für Gemerktes gibt es keine Schnittstelle. Deshalb der eigene Bildausschnitt.
- **Tests fragen Pinterest und Instagram nicht:** Beide sperren Programme in ihrer `robots.txt`. `planer_ideen` spielt ihre Antworten nach. Das Echte prüft ein Mensch.
- **Kein Dienst für 3D-Modelle aus Bildern.** Ob einer genannt wird, entscheidet Falko, weil das Bild dann an andere geht (`DIENST` in `id_ding.js`, leer).

## Wie gut es erkennt

Geprüft an 5.671 Gartenfotos, die das Modell nie gesehen hat: Wo Menschen zu einem Foto eine Angabe gemacht haben, stimmten 82 % der Nennungen (591 bestätigt, 126 widerlegt). Zehn Bilder einer Pinnwand dauern auf einem freien Rechner 2,5 s. Schwach: einzelne Staudenarten und Bilder, die der Planer selbst gezeichnet hat, denn gelernt hat es an Fotos.
**Gewächshaus und Wintergarten** (31.12.2026): Beide Namen stehen füreinander (`STATT` in `id_sicht.js`), und wo das Modell beide sicher sah, warf jeder den anderen hinaus. Jetzt nimmt der sicherere dem anderen den Platz, und nur einer, der selbst an ist. Auf 1.500 fremden Gartenfotos sind von 18 mit Gewächshaus nun 14 erkannt, vorher 8, ohne eine falsche Nennung mehr (widerlegt 103, wie zuvor).
Das Modell entstand mit `viz3/extra/planer-ideen/werkstatt/`. Ein größeres (rund 20 MB) ist begonnen; der Tausch beträfe nur `viz3/planer/blick/`.

## Quellen und Lizenzen

Im Fenster unter „Womit erkannt wird“, ausführlich in `viz3/planer/blick/LIZENZEN.txt`: Vision Transformer, SigLIP 2 und MediaPipe (Google, Apache 2.0), Depth Anything V2 Small (Apache 2.0), Open Images (Fotos CC BY 2.0, Angaben CC BY 4.0; kein Foto liegt im Repo), ONNX Runtime (Microsoft, MIT), three.js (MIT), meshoptimizer (MIT).

## Tests

```bash
node --no-warnings --test viz3/test/unit/planer_ideenbild.test.mjs viz3/test/unit/planer_raum.test.mjs viz3/test/unit/planer_sammlung.test.mjs
bash viz3/planer/bauen.sh viz3/dist/planer
bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_ideen:bild planer_ideen:brett planer_ideen:insta planer_ideen:haus planer_ideen:raum planer_ideen:handy planer_ideen:sammlung planer_ideen_quellen
```

## Fehlt

- Kurze Links (`pin.it`) kann eine Seite nicht auflösen; das Fenster bittet, ihn zu öffnen.
- Die Rückseite eines Dings aus einem Foto ist geraten. Echt von allen Seiten wird es nur mit einer 3D-Datei.
- Eine Sammlung ist nach dem Neuladen wieder fort; was davon im Garten steht, bleibt.
- Ein Bild, das mehrere Dinge zeigt, gibt von selbst nur eines her.

**V69 online seit 01.01.2027, 04:49** (ec1d657b2): Prüfpaket 53082611486, Prüfen 53082611413, Feature 53080107293 + 53082584572.

**V72 online seit 01.01.2027, 15:04** (3e3c59d9a): Prüfpaket 53142770733, Prüfen 53142770720, Feature 53142741366 53146051475.

**V73 online seit 01.01.2027, 16:04** (79d362b57): Prüfpaket 53152787882, Prüfen 53152787924, Feature 53152754586.

**V74 online seit 01.01.2027, 17:33** (05907e3c5): Prüfpaket 53162080734, Prüfen 53162080731, Feature 53162050778.

**V75 online seit 01.01.2027, 18:51** (27ba4edfb): Prüfpaket 53173390898, Prüfen 53173390922, Feature 53173359802.

**V76 online seit 01.01.2027, 18:51** (27ba4edfb): Prüfpaket 53173390898, Prüfen 53173390922, Feature 53173359802.

**V77 online seit 01.01.2027, 19:21** (17211ccf7): Prüfpaket 53177370122, Prüfen 53177369884, Feature 53177339562.

**V79 online seit 01.01.2027, 22:56** (d97ae5edb): Prüfpaket 53203535276, Prüfen 53203535244, Feature 53195838300, 53203504353.

**V80 online seit 02.01.2027, 00:50** (465e8d3cb): Prüfpaket 53216582536, Prüfen 53216582532, Feature 53213524365 53216550718.
