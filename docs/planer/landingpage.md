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

Eine Geschichte an einem einzigen Garten (der aus dem Film, Museum in Murnau): vom Luftbild bis zum Blatt Papier.

| | Abschnitt | Was man sieht und anfassen kann | Welchen Zweifel er nimmt |
|---|---|---|---|
| 1 | „Geh heute durch deinen Garten von morgen.“ | Feld für die E-Mail, der Film läuft, darunter der Zollstock für die ganze Minute | Was ist das? |
| 2 | „Andere Planer beginnen mit einem leeren Blatt. Dieser beginnt mit deinem Garten.“ | Luftbild mit gelber Grenze, daneben derselbe Ort in 3D | Muss ich alles ausmessen? |
| 3 | „Ein Klick, und ein fertiger Garten liegt auf deinem Grundstück.“ | Umschalter: Heute, Selbstversorger, Modern, Naturgarten, immer aus demselben Blick | Ich habe keine Ideen, ich kann nicht entwerfen |
| 4 | „Was dir gefällt, bringst du mit.“ | Pinnwand, Erkennen, die Ecke im Garten | Meine Bilder passen nicht zu meinem Garten |
| 5 | „Bleib bis zum Abend. Oder bis es schneit.“ | Umschalter: Mittag, Abend, Winter am selben Fleck | Wie wird es wirklich? |
| 6 | „Zum Schluss liegt der Plan auf dem Tisch.“ | die gedruckten Blätter | Und dann? Was kostet es, wie baue ich es? |
| 7 | „Was er sonst noch kann“ | zwanzig kurze Zeilen in vier Gruppen, kein Bild | Mehr wissen wollen |
| 8 | „Er ist fast fertig. Jetzt fehlt dein Garten.“ | vier Schritte des Tests, was man davon hat, und offen, was er noch nicht kann | Was wollen die von mir? |
| 9 | Fragen | Kosten, Gerät, Daten, E-Mail, Bauen | Haken? |
| 10 | Anmelden | dasselbe Feld noch einmal | |

Am Handy bleibt nach dem ersten Bildschirm unten ein schmaler Knopf „Mittesten“ stehen, bis das Feld wieder zu sehen ist.

**Bewusst nicht dabei:** erfundene Stimmen, „nur noch 7 Plätze“, ein Newsletter, Preise. Der Planer selbst ist von hier aus nicht offen: Wer ihn will, meldet sich an. So lese ich Falkos Wunsch; es löst seine Antwort von 13:23 ab („ja alles jetzt schon“), bis der Test vorbei ist.

## Wie die Anmeldung abläuft

1. **Eine E-Mail-Adresse, ein Knopf.** Mehr wird vorher nicht gefragt. Darunter steht: nur für diesen Test, danach gelöscht.
2. **An derselben Stelle:** „Danke, du stehst auf der Liste.“ Und drei Fragen, freiwillig, mit je einem Tipp: Welcher Garten? Womit planst du? Was hast du vor? Dann ein Knopf zum Weitersagen.
3. **Die Einladung.** In der Auswertung steht der Reiter „Anmeldungen“: Adresse, Garten, Gerät, woher, seit wann. „Die nächsten 10 einladen“ oder „Einladen“ bei einem Einzelnen öffnet das eigene Mailprogramm mit fertigem Text und Link und merkt sich das Datum; bei mehreren stehen die Adressen in der Blindkopie. Das kostet nichts und reicht für fünfzig Leute.
4. **Der Test** wie gehabt: Begrüßung mit Einwilligung, sieben kleine Aufgaben, acht Fragen am Schluss, rund 30 Minuten.
5. **Die Rückmeldung** wie gehabt: an jeder Stelle ein Knopf, Claude fasst zusammen, Falko klickt „Verbessern“. Noch nicht gebaut, aber es lohnt sich: dass der Tester erfährt, was daraus wurde, etwa eine Liste „Was sich durch euch geändert hat“ auf der Testseite. Die Landingpage verspricht das darum nicht.

**Später von selbst:** Cloudflare verschickt E-Mails an beliebige Empfänger nur mit „Workers Paid“, 3.000 im Monat sind dann enthalten ([Preise](https://developers.cloudflare.com/email-service/platform/pricing/), gelesen am 1.1.2027); dieser Tarif kostet nach meiner Kenntnis 5 $ im Monat. Nötig ist vorher die eigene Domain. Dann geht sofort eine Bestätigung hinaus und der Link auf Knopfdruck. Das kostet Geld, also entscheidet Falko.

**Was Tester davon haben** (stimmt heute schon): Der Garten gehört ihnen, mit einem Konto planen sie nach dem Test weiter. Sie drucken ihren Plan. Und sie bestimmen mit, was als Nächstes besser wird. Vorschlag, den nur Falko machen kann: Wer mittestet, nutzt den Planer auch später kostenlos.

## Der Name

Falko, 1.1.2027, 20:37, zu den ersten, rein deutschen Vorschlägen: „sollte ein Name sein, der auf Deutsch, Englisch und auch in anderen Sprachen irgendwie funktioniert, als Akronym zum Beispiel oder als einfach gut klingendes Wort.“ Die Wahl liegt seit 21:01 Uhr bei ihm, ein Bild mit allen vieren in den Projektdateien (`planer/landingpage/namen.jpg`).

Dahinter steht immer „der Gartenplaner“, dann findet man beides. „Gartenplaner“ allein heißen alle, und ein Wort, das nur beschreibt, lässt sich als Marke kaum schützen.

| | Name | Woraus | Was dagegen spricht |
|---|---|---|---|
| **1** | **Miradiso** (mi-ra-**di**-so) | *mira* (spanisch „schau“) und Paradiso. Das Wort Paradies meinte zuerst einen [umzäunten Park](https://www.die-bibel.de/stichwort/29971) | Klingt auch nach Urlaub. Ähnlich heißen Miradi (Programm für Naturschutzprojekte), Miradore (Geräteverwaltung) und Miradis (Röntgengeräte) |
| 2 | Galivea (ga-li-**ve**-a) | Abkürzung aus Silben wie Haribo: GArten LIVE Ansehen, GArden LIVE Anywhere | Sagt ohne Erklärung nichts über Gärten. Nah an Galileo |
| 3 | Vivardino (vi-war-**di**-no) | *viva* und der Kern, den jardin, jardín, giardino und garden gemeinsam haben. Erinnert an Vivaldi und die vier Jahreszeiten | Neun Buchstaben. Der Browser Vivaldi ist auch Software |
| 4 | Edenorama (e-de-no-**ra**-ma) | Eden und Panorama | Klingt nach Geschäft (Castorama, Conforama). Mit „Eden“ heißen im Gartenbereich schon einige, zum Beispiel der Planer EdenVatika |

**Geprüft, alles am 1.1.2027 zwischen 20:40 und 21:00 Uhr:**

- **Adressen:** Alle vier sind als .de, .com und .garden frei. Ebenfalls als .de und .com frei: Floradiso, Edenino, Gartiamo. Nur .de frei, .com vergeben oder beim Händler: Verdiamo, Floravio, Galivo, Galavio, Verdivo, Planeden. Gefragt wurde bei den Registern selbst: `rdap.denic.de/domain/…`, `rdap.verisign.com/com/v1/domain/…` und `rdap.nic.garden/domain/…` (404 heißt frei, 200 vergeben). Eine freie Adresse kann morgen weg sein.
- **Gleichnamige Produkte:** je eine bis zwei Websuchen, zu keinem der vier eines gefunden. Ein erster Blick, kein Beweis.
- **Nebenbedeutungen** auf Deutsch, Englisch, Französisch, Spanisch und Italienisch nur nach eigenem Wissen. Vor der Entscheidung gern je einen Muttersprachler fragen.
- **Marken:** noch nicht. Vor der Registrierung den Namen bei [DPMAregister](https://register.dpma.de/DPMAregister/marke/basis) und bei der [EUIPO](https://www.tmdn.org/tmview/) eingeben (Klassen 9, 42, 44). Bevor Geld in den Namen fließt, sollte jemand vom Fach darauf sehen.

**Verworfen, damit es niemand noch einmal vorschlägt:** alles mit Garden- oder Gard- (nah an Gardena, und „Gardine“), Planolia (Planoly ist ein Planer für Instagram und Pinterest), Plavera (lavera), Vivardi (Vivaldi), Verdolia (Veolia), Vigaro (Viagra), alles mit Orto- (spanisch derb), Hortera- (spanisch „geschmacklos“), Verdam- (verdammt) und Giardia- (ein Darmparasit). Rein deutsch und darum nicht gewollt: Spatenreif, Gartenprobe, Garten in Sicht, Beetfertig, Gartenvorschau.

**Wo er eingetragen wird:** `viz3/planer/erprobung/startseite/marke.json`, zwei Zeilen: `name` und `adresse` (die eigene Domain mit `https://`, leer heißt: die Adresse, für die gebaut wird). Landingpage und Startseite lesen nur dort. In den übrigen Seiten (`seiten/*.html`, `viz3/planer/*.html`) steht „Gartenplaner“ noch als Wort im Text; dort ist es meist die Sache, nicht der Name.

## Was noch nötig ist, bevor sie hinausgeht

Gebaut und geprüft ist alles auf `planer/startseite`. Es ist zu, bis Falko es öffnet.

| | Was | Wer |
|---|---|---|
| 1 | Name und Domain wählen, Marke nachsehen, Domain registrieren | Falko |
| 2 | Den Zweig `planer/startseite` hereinnehmen; Name und Domain in `marke.json` eintragen; wie jeden Stand erst auf die Testseite, dann nach `live-offen` | Ratscher-Chat |
| 3 | Die Domain bei Cloudflare an das Projekt `mein-gartenplaner` hängen (eigene Domain eines Pages-Projekts) | Falko mit Ratscher-Chat |
| 4 | Impressum und den neuen Absatz der Datenschutzseite lesen und gutheißen | Falko |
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
- **Prüfen:** `node --test viz3/test/unit/planer_landung.test.mjs viz3/test/unit/planer_liste.test.mjs`, im Browser `planer_landung` (Laptop, Handy, Falkos Reiter; 43 Prüfungen, eine halbe Minute).

## Weitersagen: drei Texte

- **Messenger:** „Ich teste gerade einen Gartenplaner, der deinen Garten schon kennt: Adresse eingeben, und er steht in 3D da. Magst du mitmachen? <Link>“
- **Verein** (`?von=verein`): „Liebe Gartenfreunde, für einen neuen Gartenplaner werden Kleingärten zum Ausprobieren gesucht. Er liest die Grenze vom Luftbild ab und kennt Regeln wie die 24 m² für die Laube. Es dauert rund 30 Minuten, kostet nichts und läuft im Browser: <Link>“
- **Forum oder Gruppe** (`?von=forum`): „Neubau, draußen nur Erde? Ich suche Leute, die an ihrem eigenen Grundstück ausprobieren, was ein 3D-Planer taugt, der Grenze, Haus und Gelände schon mitbringt. Ehrliche Kritik erwünscht: <Link>“
