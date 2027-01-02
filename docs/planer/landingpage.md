# Landingpage für die Testphase, und ein Name

Falko, 1.1.2027, 19:37: „Also wenn wir das Produkt bewerben und zunächst in eine Art Testphase gehen, in der Tester sich registrieren können, um dann eben einen Testlink geschickt zu bekommen, um Feedback zu geben, brauchen wir trotzdem eine Landingpage, die wir teilen können, auf der man sich eben registrieren kann, aber auch wirklich schon viel erfahren kann über den Gartenplaner … und wirklich Lust drauf bekommt zu testen. … Wir brauchen halt eine, die ich später unter einer Domain, die ich erst noch definieren muss und registrieren werde, dann auch in den nächsten Tagen veröffentlichen kann. Mach dir mal tiefere Gedanken, wie das aussehen kann und auch über einen Namen für das Tool.“

Handwerk dazu: Skill `landingpage`. Grundlage ist die fertige Startseite (`startseite.md`), die Anmeldung gehört zum Dienst der Konten (`konten.md`), der Test selbst bleibt, wie er ist (`erprobung.md`).

## Der Gedanke

**Andere Gartenplaner beginnen mit einem leeren Blatt, dieser beginnt mit deinem Garten.** Man gibt die Adresse ein, und Grenze, Haus, Bäume und Gefälle stehen schon da. Das kann man in zehn Sekunden zeigen, und es ist das, was Leute weitererzählen.

Nachgesehen am 1.1.2027: Der sichtbarste deutsche Planer im Browser ([Gartenjournal](https://www.gartenjournal.net/gartenplaner)) lässt sein Grundstück von Hand zeichnen oder ein Luftbild als Unterlage hochladen; drucken und teilen kostet dort [39 € im Jahr](https://www.gartenjournal.net/gartenplaner/preise). Eine Adresse als Anfang nennt er nicht. Vorsicht mit „der Einzige“: Das habe ich nicht geprüft, die Seite behauptet es darum nicht.

**Für wen**, in dieser Reihenfolge:

1. Haus gekauft oder neu gebaut, draußen ist Erde oder der Geschmack der Vorbesitzer, auf dem Handy eine Pinnwand. Zweifel: „Kann ich das überhaupt? Wie sieht das bei mir aus? Was kostet es?“
2. Kleingärtner und Vereine. Sie kennen ihren Garten genau und merken jeden Fehler. Zweifel: „Kennt er unsere Regeln?“
3. Neugierige mit Hof oder Terrasse. Sie tragen den Link weiter.

**Eine Handlung: „Mittesten“.** Erfolg heißt, fünfzig Leute öffnen ihren eigenen Garten. Gezählt werden Anmeldungen, woher sie kommen (`?von=verein`), und wie viele Eingeladene wirklich anfangen; den Rest zählt die Auswertung schon.

## Was die Seite zeigt, in dieser Reihenfolge

Falko, 1.1.2027, 23:40: „… hüsche sie auf. mach den betrachtern wirklich lust auf das tool und zieh sie in den bann!“, und 23:48: „ja super wichtig ist auch die landing page am handy!“ Darum seit dem 2. Januar: Der erste Bildschirm **ist** der Garten, man fasst ihn an, bevor man etwas liest. Alles spielt an einem einzigen Garten (der aus dem Film, Museum in Murnau).

| | Abschnitt | Was man sieht und anfassen kann | Welchen Zweifel er nimmt |
|---|---|---|---|
| 1 | „Schau dir deinen neuen Garten an, bevor du ihn anlegst.“ | Der Garten füllt den Bildschirm. Er geht einmal von selbst von heute über geplant bis zum Abend, dann zieht man an der Latte weiter, bis in den Winter. Dazu das Feld zum Mittesten und „Film ansehen“ | Was ist das? Wie wird es wirklich? |
| 2 | „In zwei Minuten siehst du, wie es geht“ | der ganze Film, mitten auf der Seite, mit Ton und Kapiteln zum Springen | Wie geht das vor sich? |
| 3 | „Dein Grundstück ist schon drin“ | das Luftbild mit gelber Grenze | Muss ich alles ausmessen? |
| 4 | „Noch keine Idee? Probier fertige Gärten aus.“ | der Blick aus dem Haus: Heute, Selbstversorger, Modern, Naturgarten | Ich habe keine Ideen, ich kann nicht entwerfen |
| 5 | „Irgendwo etwas Schönes gesehen? Bring es mit.“ | Pinnwand, Erkennen, die Ecke im Garten; am Handy zum Schieben | Meine Bilder passen nicht zu meinem Garten |
| 6 | „Lad ruhig schon mal Gäste ein“ | ein Bild von Rand zu Rand: Gäste am Feuer, eine Gitarre | Wofür mache ich das alles? |
| 7 | „Fragen, die man besser vorher klärt“ | sechs große Zeilen; die zwanzig kleinen klappen unter „Alles, was er kann“ auf | Mehr wissen wollen |
| 8 | „Mach beim Test mit“ | was man davon hat, und offen, was er noch nicht kann | Was wollen die von mir? |
| 9 | „Gut zu wissen“ | sechs Fragen zum Aufklappen: Kosten, Gerät, E-Mail, Daten, Bauen, kein Garten | Haken? |
| 10 | „Probier es mit deinem Garten aus“ | der Weg zum erleuchteten Haus, dasselbe Feld noch einmal | |

**Die Sätze** (neu am 2.1.2027, Falko, 1:16: „… ohne nach reiner KI-Sprache zu klingen“): Jede Überschrift sagt, was darunter steht. Der Text erklärt, wie man es einem Nachbarn erklären würde. Keine Sprüche aus zwei Gegensätzen („Kein X, sondern Y“, „heute … morgen“), keine Reihen aus einzelnen Wörtern. Das gilt auch für E-Mails, Aufgaben, Hilfe und den Planer selbst (F24 in `von-falko.md`).

**Ein Film, eine Seite** (Falko, 2.1.2027, 1:16 und 1:23): Der lange Film steht in der Landingpage, `/video` führt zu ihm (`/#film`). Er beginnt mit dem Tipp selbst, mit Ton; der Knopf geht mit demselben Tipp weg, ein Ring sagt, dass er lädt (`startseite/kino.js`). Länge und Kapitel stehen in `viz3/planer/film.js`, die Dateien auf dem Zweig `filme-planer` (`produktfilm.md`).

Der Knopf „Mittesten“ geht mit, am Handy breit am unteren Rand, am Laptop klein in der Ecke, außer wo ein Feld zu sehen ist. Gelb wie eine Lampe ist nur, was man zum Mitmachen drückt.

**Wie es gemacht ist** (`viz3/planer/erprobung/startseite/`):

- **Der erste Bildschirm:** vier Bilder genau übereinander, in `landung.css` mischt sie eine einzige Zahl, `--w` (0 heute, 1 geplant, 2 Abend, 3 Winter). Der geplante Garten kommt als Welle von der Terrasse her, wie im Planer. `landung.js` bewegt die Zahl: einmal von selbst, bis jemand die Latte anfasst, danach mit Finger, Maus und Pfeiltasten; losgelassen rastet sie ein. Wer weniger Bewegung eingestellt hat, sieht gleich den Abend.
- **Wenig zu laden:** Am Handy kommen für den ersten Bildschirm 355 KB Bilder, am Laptop 645 KB. Vom Film (25 MB) kommt erst etwas, wenn er fast zu sehen ist, und dann nur sein Anfang. Grenzen dafür stehen in `planer_landung.test.mjs`, auch dass kein Bild herumliegt, das niemand zeigt.
- **Die Bilder neu aufnehmen** (nach großen Änderungen am Aussehen des Planers): `dreh/stand.py quer` und `dreh/stand.py hoch`, dann `dreh/stand.py packen`. Jede Ansicht gibt es quer für den Laptop und hochkant für das Handy. Vorbereiten wie beim Film (`startseite.md`, „Neu drehen“), ein Bild dauert etwa eine halbe Minute.
- **Nur hier:** `start.css`, `start.js` und `index.html` gehören der normalen Startseite und sind unverändert, sie behält auch ihre Bilder.

**Bewusst nicht dabei:** erfundene Stimmen, „nur noch 7 Plätze“, ein Newsletter, Preise. Der Planer selbst ist von hier aus nicht offen: Wer ihn will, meldet sich an. So lese ich Falkos Wunsch; es löst seine Antwort von 13:23 ab („ja alles jetzt schon“), bis der Test vorbei ist.

## Wie die Anmeldung abläuft

1. **Eine E-Mail-Adresse, ein Knopf.** Mehr wird vorher nicht gefragt. Darunter steht: nur für diesen Test, danach gelöscht.
2. **An derselben Stelle:** „Danke, du stehst auf der Liste.“ Und drei Fragen, freiwillig, mit je einem Tipp: Welcher Garten? Womit planst du? Was hast du vor? Dann ein Knopf zum Weitersagen.
3. **Die Einladung.** In der Auswertung steht der Reiter „Anmeldungen“: Adresse, Garten, Gerät, woher, seit wann. „Die nächsten 10 einladen“ oder „Einladen“ bei einem Einzelnen öffnet das eigene Mailprogramm mit fertigem Text und Link und merkt sich das Datum; bei mehreren stehen die Adressen in der Blindkopie. Das kostet nichts und reicht für fünfzig Leute.
4. **Der Test** wie gehabt: Begrüßung mit Einwilligung, sieben kleine Aufgaben, neun Fragen am Schluss, rund 30 Minuten.
5. **Die Rückmeldung** wie gehabt: an jeder Stelle ein Knopf, Claude fasst zusammen, Falko klickt „Verbessern“. Noch nicht gebaut, aber es lohnt sich: dass der Tester erfährt, was daraus wurde, etwa eine Liste „Was sich durch euch geändert hat“ auf der Testseite. Die Landingpage verspricht das darum nicht.

### Die E-Mails

Falko, 2.1.2027, 0:33: „Kannst du auch automatisch Einladungsmails schicken?“ Seit dem 2. Januar, 1:40, gehen sie von selbst hinaus, über **Brevo** (kostenlos bis 300 am Tag, Server in der EU).

- **Bestätigung:** sofort, sobald sich jemand einträgt. Wer schon auf der Liste steht und sich noch einmal einträgt, bekommt sie noch einmal, höchstens einmal am Tag.
- **Einladung mit Link:** auf Klick in der Auswertung, oder von selbst, bis so viele eingeladen sind, wie Falko unter „Anmeldungen“ einstellt („Von selbst einladen“, am Anfang 0). Von selbst heißt: Der nächste Besuch der Seite nach 8 Uhr stößt es an, eine eigene Uhr hat der Dienst nicht.
- **Was darin steht:** `konto/briefe_text.js`, als Text und als einfache Seite mit einem Knopf. Kein Bild, keine fremde Schrift. Jede sagt, dass sie automatisch kam, und wie man sich austrägt. **Neue Worte zeigt man Falko, bevor sie hinausgehen.**
- **Absender** ist `hallo@plotanica.de`, Antworten gehen an die Adresse im Impressum (für plotanica.de selbst gibt es keinen Posteingang).
- **Schlüssel:** nur als GitHub-Secret `BREVO_API_KEY`, der Ablauf legt ihn bei Cloudflare ab. Ohne ihn bleibt alles beim Alten: Falko schickt die Einladung aus seinem eigenen Mailprogramm.
- **Kurze Adressen:** `plotanica.de/los` führt zum Test, `/los/verein` merkt sich, woher jemand kam, `/video` führt zum Film.

**Was Tester davon haben** (stimmt heute schon): Der Garten gehört ihnen, mit einem Konto planen sie nach dem Test weiter. Sie drucken ihren Plan. Und sie bestimmen mit, was als Nächstes besser wird. Vorschlag, den nur Falko machen kann: Wer mittestet, nutzt den Planer auch später kostenlos.

## Der Name: Plotanica

**Von Falko am 1.1.2027 um 21:48 auf einer Karte gewählt, seitdem in `marke.json`.** Gesprochen plo-**ta**-ni-ka. Die Domains `plotanica.com` und `plotanica.de` gehören Falko seit dem Abend, im gemeinsamen Register der Markenämter steht kein zweites Plotanica (unten). Solange die Seite zu ist, lässt er sich mit einer Zeile tauschen.

Was er sich wünschte, 20:37, zu den ersten, rein deutschen Vorschlägen: „sollte ein Name sein, der auf Deutsch, Englisch und auch in anderen Sprachen irgendwie funktioniert, als Akronym zum Beispiel oder als einfach gut klingendes Wort.“

**21:26 gewählt: Miradiso. 21:32 zurückgenommen:** Lidl verkauft Bettwäsche, Matratzen und Stoffe als [Meradiso](https://trademarks.justia.com/owners/lidl-stiftung-co-kg-3356620/page3), international eingetragen seit 2011. Ein Buchstabe Unterschied, gesprochen fast gleich, und schon die Websuche nach „Miradiso“ brachte Matratzen. Die Suche nach genau dem Wort hatte das nicht gezeigt. Seitdem wird jeder Vorschlag zuerst mit den Marken verglichen, die man kennt (`python3 .claude/skills/landingpage/nah.py <Name> …`).

**Die zweite Auswahl**, 21:42 (Bild: Projektdateien, `planer/landingpage/namen-neu.jpg`):

| | Name | Woraus | Was dagegen spricht |
|---|---|---|---|
| **gewählt** | **Plotanica** | *plot*, englisch für Grundstück und Beet, in Tschechien und der Slowakei der Zaun, und Botanica. Man „plottet“ auch Pläne | „Plot“ sagt auf Deutsch nicht jedem etwas. Ähnlich: Botanica (Raumdüfte von Air Wick), Plantonica (Sportgetränke, USA), Plotera (kleine Garten-App aus Australien) |
| 2 | Pratolino (pra-to-**li**-no) | der [Garten der Medici](https://www.visittuscany.com/en/attractions/pratolino-medici-park/) bei Florenz, Welterbe, berühmt für Grotten und Brunnen | Ein Ort: Im Netz kommt zuerst der Park |
| 3 | Gartiamo (gar-ti-**a**-mo) | Garten und *ti amo* | Außerhalb des Deutschen hört man den Garten nur halb. Ähnlich: Giardimo (Gartenmöbel, Hausmarke von Galaxus), Italiamo (Lebensmittel von Lidl) |

Dahinter steht immer „der Gartenplaner“, dann findet man beides. „Gartenplaner“ allein heißen alle, und ein Wort, das nur beschreibt, lässt sich als Marke kaum schützen.

**Geprüft am 1.1.2027 zwischen 21:30 und 21:42 Uhr:** Alle drei waren als .de und .com frei (`rdap.denic.de/domain/…`, `rdap.verisign.com/com/v1/domain/…`; 404 heißt frei, 200 vergeben), plotanika.de auch; plotanica.de und .com noch einmal nach der Wahl, 21:49 und 22:13. Eine freie Adresse kann morgen weg sein. Gleichnamige Firmen, Apps und Marken: je ein bis drei Websuchen, keine gefunden. Ein erster Blick, kein Beweis. Nebenbedeutungen nur nach eigenem Wissen, gern noch einen Muttersprachler fragen.

**Zweite Suche nach der Wahl, gegen 22 Uhr** (Falko, 21:55: „ok mach das bitte selbst soweit wie möglich“), überall dort, wo Programme suchen dürfen:

| Wo | Ergebnis |
|---|---|
| Netz, „Plotanica“, „Plotanika“ und acht ähnliche Schreibweisen | Kein zweites Plotanica. Am nächsten ist **Plantanica**: ein [englischer Pflanzenblog](https://plantanica.com/about/), früher ein Laden in Istanbul, und ein [Ein-Personen-Laden in Schweden](https://plantanica.se/), der seit 2026 Gebrauchtes statt Pflanzen verkauft. Beide zeigen kein Markenzeichen |
| Marken in den USA ([Trademarkia](https://www.trademarkia.com/search/trademarks?query=plotanica), 58 entfernte Treffer, die ersten 30 gelesen) | Kein Plotanica. Am nächsten: PLOTANIS und LOTANIA (Klasse 7, Maschinen), [PLANTONICA](https://trademarks.justia.com/970/54/plantonica-97054960.html) (Klasse 5, Sportnahrung). Viele BOTANICA nebeneinander |
| Firmen weltweit mit LEI-Nummer (offene Schnittstelle der [GLEIF](https://www.gleif.org/en/lei-data/gleif-api)) | Zu Plotanica und Plantanica nichts, auch nichts Ähnliches. Gegenprobe mit „Botanica“: zehn Firmen |
| App-Stores (nur über die Websuche, ihre eigene Suche ist Programmen verboten) | Kein Plotanica. „Botanica“ heißen mindestens fünf Pflanzen-Apps, eine davon aus Deutschland: [Botanica, Pflanzen lernen](https://apps.apple.com/us/app/botanica/id1578098676) (MEMOgreen-media, Dinkelsbühl) |
| Marken in Deutschland, der EU und international ([TMview](https://www.tmdn.org/tmview/), von Falko selbst nachgesehen, 23:32) | Zu „lotani“ kein Treffer, Gegenprobe mit „botanica“: viele. Plotanica ist dort also nicht eingetragen. Ähnliche sind nicht sicher ausgeschlossen: PLOTANIS aus den USA hätte erscheinen können und erschien nicht. Trademarkia taugt dafür nicht, es antwortet für DE und EU sogar auf „Botanica“ mit null |

**Einschätzung (keine Rechtsauskunft):** weitermachen. Nichts Gleiches gefunden, das Ähnlichste ist klein, weit weg oder in einem anderen Fach, und „Botanica“ benutzen so viele nebeneinander, dass das Wort allein kaum jemandem gehört.

**So sieht man im Register nach,** wenn es noch einmal nötig ist: Programme dürfen dort nicht lesen, aber ein Link bringt das Suchwort schon mit, zum Beispiel [TMview, alles mit „lotani“](https://www.tmdn.org/tmview/#/tmview/results?page=1&pageSize=30&criteria=C&basicSearch=lotani). Immer eine Gegenprobe dazu, sonst sagt eine Null nichts. Gefährlich ist, was gleich oder ähnlich klingt **und** Software, Gartenplanung oder Gartenbau schützt (Klassen 9, 42, 44) und in Deutschland (DE), der EU (EM) oder international (WO) gilt, dazu alles sehr Bekannte. Ein freiwilliger letzter Blick: [DPMAregister](https://register.dpma.de/DPMAregister/marke/basis), Feld „Marke“, `?lotani?a`.

Ob ähnliche Marken da sind, prüft das Amt bei einer Anmeldung [nicht selbst](https://dpma.de/marken/markenrecherche/index.html). Bevor viel Geld in den Namen fließt, sollte jemand vom Fach darauf sehen. Eine eigene deutsche Marke kostet [290 €](https://www.dpma.de/en/service/fees/trade-mark-fees) für drei Klassen; das ist Falkos Entscheidung und eilt nicht.

**Noch in Reserve** (.de und .com frei, 1.1.2027): Botaniamo (Botanik und *ti amo*), Edenorama.

**Verworfen, damit es niemand noch einmal vorschlägt:**

- zu nah an etwas Bekanntem: Miradiso (Meradiso, Lidl), Vivardino (Piardino, Pflanzen bei Bauhaus), Galivea (endet wie Nivea), Floradiso (Floradix), Edenico (Edenic, Programm für Pflanzenzucht), Planiamo (Planimo, Programm), Planadiso (Planado, Programm), Verdavista (VerdiVista, Pflanzen-App), Planolia (Planoly), Plavera (Lavera), Vivardi (Vivaldi), Verdolia (Veolia), Vigaro (Viagra), alles mit Garden- oder Gard- (Gardena). Mit „Eden“ heißen im Gartenbereich schon viele (Edn, Edenic, EdenVatika).
- Nebensinn: Orto- (spanisch derb), Hortera- (spanisch „geschmacklos“), Verdam- (verdammt), Giardia- (ein Darmparasit).
- .com vergeben: Bosketo, Garvista, Floriamo, Floranica, Verdanica, Pratolina, Verdiamo, Floravio, Galivo, Galavio, Verdivo, Planeden. .de vergeben: Plantiamo, Gartopia, Malvarosa, Mirasole.
- rein deutsch und darum nicht gewollt: Spatenreif, Gartenprobe, Garten in Sicht, Beetfertig, Gartenvorschau.

**Wo er eingetragen wird:** `viz3/planer/erprobung/startseite/marke.json`, eine Zeile, `name`. Daraus nehmen ihn beide Startseiten, die Seite des Tests, „bald“, Datenschutz, Impressum, Hilfe, Quellen, der Kopf von `planer/neu` und die Mail an die Tester (`bauen.py`, `anmeldungen.js`). Wo „Gartenplaner“ sonst im Text steht, ist es die Sache und bleibt.

## Die Domain registrieren und anschließen

**Stand 1.1.2027, 23:53. Beide Domains gehören Falko, und alle vier Adressen sind aktiv** (Falko, mit einem Bild von Cloudflare: „beide active und laden im browser“).

| | Wo gekauft | Stand |
|---|---|---|
| `plotanica.com` | Cloudflare, 23:13 | Läuft mit und ohne `www.`: um 23:24 nachgesehen, verschlüsselt, dieselbe Seite wie `mein-gartenplaner.pages.dev`, vorerst noch „bald“ |
| `plotanica.de` | INWX, gegen 23:30 | Im selben Cloudflare-Konto, Tarif „Free“; die Nameserver (`harlee` und `vern`) gelten seit 23:32. `plotanica.de` und `www.plotanica.de` stehen seit 23:53 unter „Custom domains“ und laden |

**Hauptadresse ist `plotanica.de`, `.com` führt dorthin.** Falko, 23:10: „ich denke in de wäre auch eine de adresse gut“. Der Planer beginnt in Deutschland und die Seite ist deutsch; `.com` ist später frei für eine englische. In `marke.json` steht schon `"adresse": "https://plotanica.de"`. Umgeleitet wird, sobald dieser Stand auf der öffentlichen Seite liegt und jemand sie einmal unter `plotanica.de` geöffnet hat, bis dahin geht jeder Name für sich. Umdrehen ist eine Zeile, **aber nur, solange der Planer selbst zu ist** (Stellung `nein` oder `liste`). Danach liegen Gärten ohne Konto in den Browsern unter der alten Adresse, und die führt dann weg.

**So ging plotanica.de, und so geht jede weitere Domain, die Cloudflare [nicht selbst verkauft](https://www.cloudflare.com/tld-policies)** (kaufen kann nur Falko, es geht auf seinen Namen und kostet Geld):

1. **Kaufen bei [INWX](https://www.inwx.de/de/de-domain)**, rund 5 Euro im Jahr ([Preisliste](https://www.inwx.com/en/domain/pricelist)), ohne Webhosting, mit Karte oder PayPal, damit es gleich weitergeht. Die Bestätigungsmail binnen 14 Tagen anklicken, sonst wird die Domain [abgeschaltet](https://www.inwx.de/en/blog/nis2-directive-what-does-it-mean-for-domain-holders). Als Privatperson steht man nicht öffentlich im Verzeichnis, als Firma schon.
2. **Bei Cloudflare anmelden:** links „Domains“, „Onboard a domain“, `plotanica.de`, Tarif „Free“ ([Anleitung](https://developers.cloudflare.com/fundamentals/manage-domains/add-site/)). DNS-Einträge, die es dabei schon findet, löschen: Die Domain ist neu, sie gehören zur Parkseite und stünden Schritt 4 im Weg. Am Ende nennt es zwei Nameserver.
3. **Die zwei Namen bei INWX eintragen:** „Domainliste“, Aktionsmenü der Domain, „Externe Nameserver“, im neuen Fenster „Nameserver“ und noch einmal „Externe Nameserver“ ([Anleitung](https://kb.inwx.com/de-de/3-nameserver/100-wie-kann-ich-externe-nameserver-eintragen)). DNSSEC muss dort aus sein. INWX nennt 3 bis 48 Stunden, bis es überall gilt.
4. **An die Seite hängen,** wenn Cloudflare per Mail meldet, dass die Domain aktiv ist: [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages), `mein-gartenplaner`, „Custom domains“, „Set up a custom domain“, `plotanica.de`, dann noch einmal `www.plotanica.de`.

Die eigene Weiterleitung von INWX ersetzt die Schritte 2 bis 4 nicht, sie [kann kein https](https://kb.inwx.com/de-de/3-nameserver/106-wie-kann-ich-eine-domain-auf-eine-internetadresse-weiterleiten).

**Ob Schritt 4 getan ist,** zeigt nur ein Aufruf: `https://plotanica.de` muss dieselbe Seite bringen wie `https://plotanica.com`. Die Einträge im DNS genügen nicht, auch eine mitgenommene Parkseite steht dort. An `adresse` in `marke.json` hängen die Vorschau in Messengern, die Adresse für Suchmaschinen und wohin alle anderen Namen führen (`konto/dienst/tor.js`): dorthin, sobald jemand die Seite einmal unter der neuen Adresse geöffnet hat, vorher nicht; auch wer `http://` ohne s eintippt. Auch ein Wechsel von einer eigenen Adresse zur nächsten ist geprüft (`planer_liste.test.mjs`): Bis die neue antwortet, geht die alte weiter. Eine Weiterleitungsregel bei Cloudflare braucht es nicht.

**Was Cloudflare unter einer eigenen Domain in die Seiten schreibt** (unter `pages.dev` nicht):

- Mailadressen im Impressum und auf der Datenschutzseite versteckt es vor Sammelprogrammen, ein kleines Skript von unserer eigenen Adresse zeigt sie den Leuten wieder ([Beschreibung](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/)). Das ist in Ordnung.
- Für kostenlose Domains schaltet es seit Oktober 2025 [von selbst seine Zählung ein](https://blog.cloudflare.com/the-rum-diaries-enabling-web-analytics-by-default), nur nicht für Besucher aus der EU. **Unsere Datenschutzseite sagt „keine Statistikdienste“.** Am 1.1.2027 um 23:37 stand davon nichts in den Seiten (gefragt aus den USA). Vor dem Öffnen noch einmal nachsehen, von einem Rechner außerhalb der EU, zum Beispiel auf GitHub: `curl -s https://plotanica.de/datenschutz | grep -c cloudflareinsights` muss 0 ergeben. Sonst schaltet Falko sie bei Cloudflare ab, je Domain: „Web Analytics“, „Manage RUM Settings“, „Disable“.
- Nicht mit `Cache-Control: no-transform` lösen: Dann [packt Cloudflare die Seiten nicht mehr](https://developers.cloudflare.com/speed/optimization/content/compression/), und der Garten käme mit 1 MB statt 310 KB.

**Noch eine Domain, die Cloudflare selbst verkauft** (`.com` und viele andere, zum Preis der Registry): [kaufen](https://dash.cloudflare.com/?to=/:account/domains/register), Anschrift ohne Umlaute, Bestätigungsmail anklicken, dann Schritt 4. Kein Nameserver, kein Warten.

**Zwei Dinge, die danach gut wären, beide kostenlos:** eine Adresse wie `hallo@plotanica.de` fürs Impressum, die in Falkos Postfach führt ([Email Routing](https://developers.cloudflare.com/email-service/get-started/route-emails/)), dann steht dort keine private. Und `test.plotanica.de` am Projekt `gartenprobe`: Öffnet Falko die Auswertung unter dieser Adresse, steht sie auch in der Einladung, das wirkt vertrauter als `pages.dev`. Vorher prüfen: Wer schon testet, bleibt unter der alten Adresse, und „Garten öffnen“ an alten Antworten sieht man nur dort.

## Was noch nötig ist, bevor sie hinausgeht

Erledigt: Die Seite ist seit dem 2. Januar 2027, 0:23, unter plotanica.de offen, man kann sich eintragen. Die Liste bleibt stehen, falls noch einmal eine solche Seite hinausgeht.

| | Was | Wer |
|---|---|---|
| 1 | Ins Markenregister sehen: erledigt, kein Treffer | Falko |
| 2 | Die Domains: beide aktiv. Es fehlt nur noch, die Bestätigungsmail von INWX anzuklicken (binnen 14 Tagen) | Falko |
| 3 | Den Zweig `planer/startseite` hereinnehmen, Name und Adresse stehen darin schon; wie jeden Stand erst auf die Testseite, dann nach `live-offen` | Ratscher-Chat |
| 4 | Auf der Datenschutzseite den Absatz „Wenn du dich zum Testen einträgst“ lesen, sobald der Stand dort ist. Das Impressum ist schon ausgefüllt | Falko |
| 5 | In der Auswertung, Reiter „Funktionen“: **„Nur die Landingpage öffnen“**. Erst ab da kann sich jemand eintragen | Falko |

Gern dazu, wenn Falko mag: ein Satz und vielleicht ein Foto, wer das baut und warum. Nichts schafft mehr Vertrauen. Und `noindex` bleibt in beiden Seiten, bis er in Suchmaschinen gefunden werden will.

## Der Dienst hinter dem Feld

| Frage | Was mitgeht | Antwort |
|---|---|---|
| `POST /api/dabei` | `mail`, `von` (woher, höchstens 20 Zeichen aus a bis z, 0 bis 9 und Strich) | `{ ok: true, token }`, auch für jemanden, der schon auf der Liste steht. Sonst `{ ok: false, grund }` mit `mail` (keine Adresse), `zu` (geschlossen) oder `voll` (mehr als 300 neue an einem Tag) |
| `POST /api/dabei/mehr` | `token` (gilt einmal), `garten` und `geraet` (Namen aus `startseite/fragen.js`), `vor` (bis 200 Zeichen) | `{ ok: true }` |
| `POST /api/verwaltung` | `tu: 'liste'`, `id` (eine oder mehrere), `was`: `geladen`, `nicht`, `weg` | nur für Falko |

- **Wo:** `konto/dienst/liste.js`, Tabelle `liste` in der Datenbank der Konten. Falko liest sie in der Auswertung (`erprobung/anmeldungen.js`), Claude bekommt nur die Zahl. Keine IP-Adresse, kein Name des Browsers. Am Tag nach `ENDE` (`erprobung/dienst/schema.js`, 31. März 2027) leert der Dienst sie mit der ersten Frage, die irgendwer stellt.
- **Das Tor** (`konto/dienst/tor.js`) hat drei Stellungen, ein Schalter in der Auswertung: `nein` zu · `liste` nur die Landingpage, man kann sich eintragen, der Planer zeigt weiter „bald“ · `ja` alles offen, vorn steht die Startseite, und `/mittesten` führt dorthin. Zum Wechsel braucht es keinen neuen Stand: Gebaut werden immer beide Seiten (`index.html`, `mittesten.html`).
- **Antwortet niemand** oder ist zu, sagt die Seite „Die Anmeldung öffnet in den nächsten Tagen“ und behält nichts.
- **Prüfen:** `node --test viz3/test/unit/planer_landung.test.mjs viz3/test/unit/planer_liste.test.mjs`, im Browser `planer_landung` (Laptop, Handy, Falkos Reiter, die eigene Domain; 53 Prüfungen, eine halbe Minute).

## Weitersagen: drei Texte

- **Messenger:** „Ich teste gerade einen Gartenplaner, der deinen Garten schon kennt: Adresse eingeben, und er steht in 3D da. Magst du mitmachen? <Link>“
- **Verein** (`?von=verein`): „Liebe Gartenfreunde, für einen neuen Gartenplaner werden Kleingärten zum Ausprobieren gesucht. Er liest die Grenze vom Luftbild ab und kennt Regeln wie die 24 m² für die Laube. Es dauert rund 30 Minuten, kostet nichts und läuft im Browser: <Link>“
- **Forum oder Gruppe** (`?von=forum`): „Neubau, draußen nur Erde? Ich suche Leute, die an ihrem eigenen Grundstück ausprobieren, was ein 3D-Planer taugt, der Grenze, Haus und Gelände schon mitbringt. Ehrliche Kritik erwünscht: <Link>“
