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
3. **Die Einladung.** In der Auswertung steht ein dritter Reiter „Anmeldungen“: Adresse, Garten, Gerät, woher, seit wann. Ein Klick auf „Einladen“ öffnet das eigene Mailprogramm mit fertigem Text und Link und merkt sich das Datum. Das kostet nichts und reicht für fünfzig Leute.
4. **Der Test** wie gehabt: Begrüßung mit Einwilligung, sieben kleine Aufgaben, acht Fragen am Schluss, rund 30 Minuten.
5. **Die Rückmeldung** wie gehabt: an jeder Stelle ein Knopf, Claude fasst zusammen, Falko klickt „Verbessern“, und der Tester liest, was daraus wurde.

**Später von selbst:** Cloudflare verschickt E-Mails an beliebige Empfänger nur mit „Workers Paid“, 3.000 im Monat sind dann enthalten ([Preise](https://developers.cloudflare.com/email-service/platform/pricing/), gelesen am 1.1.2027); dieser Tarif kostet nach meiner Kenntnis 5 $ im Monat. Nötig ist vorher die eigene Domain. Dann geht sofort eine Bestätigung hinaus und der Link auf Knopfdruck. Das kostet Geld, also entscheidet Falko.

**Was Tester davon haben** (stimmt heute schon): Der Garten gehört ihnen, mit einem Konto planen sie nach dem Test weiter. Sie drucken ihren Plan. Und sie sehen, was ihre Rückmeldung geändert hat. Vorschlag, den nur Falko machen kann: Wer mittestet, nutzt den Planer auch später kostenlos.

## Der Name

Warum nicht „Gartenplaner“: So heißen alle. In der Suche stehen davor Zeitschriften und Baumärkte, und ein Wort, das nur beschreibt, lässt sich als Marke kaum schützen. Gut ist ein eigener Name mit „der Gartenplaner“ dahinter, dann findet man beides.

| | Name | Warum | Was dagegen spricht |
|---|---|---|---|
| **1** | **Morgengarten** | Dein Garten von morgen, und der Morgen ist ein altes Maß für Land. Am Telefon gesagt und richtig getippt. Die Überschrift der Seite ergibt sich von selbst. Warm genug für Pinterest, ernst genug für den Verein | Sagt nicht von sich aus „Planer“ |
| 2 | Spatenreif | Wie druckreif: Der Plan ist so weit, dass man graben kann. Gibt es als Wort kaum, bleibt hängen, passt zum Zollstock | Klingt nach Arbeit, weniger nach Lust |
| 3 | Gartenprobe | Wie Anprobe oder Probefahrt. Die Testseite heißt schon so | Klingt nach Test, auch wenn er vorbei ist, und ein wenig nach Bodenprobe |
| 4 | Garten in Sicht | Wie „Land in Sicht“. Sagt, was man bekommt | Drei Wörter, als Marke schwächer |
| 5 | Grünstück | Aus dem Grundstück wird ein Grünstück | Zwei Umlaute, und Handy wie Suchmaschine machen daraus „Grundstück“ |

**Empfehlung: Morgengarten.** Verworfen: Fleckchen Erde (unter fleckchenerde.de verkauft jemand Kartenposter), Grünriss (klingt nach Riss, wird zu „Grundriss“), Gartenreif (so nennt man Tomaten), Umgraben, Gartenzwilling (nah an einer bekannten Messermarke).

**Geprüft ist bisher nur das:** eine Websuche am 1.1.2027, sie fand zu keinem der fünf ein gleichnamiges Gartenprodukt. Das ist ein erster Blick, kein Beweis. Es fehlen die Adressen bei der DENIC (siehe unten), das Markenregister von DPMA und EUIPO (Klassen 9, 42, 44) und, bevor Geld in den Namen fließt, jemand vom Fach.

**Adressen:** noch nicht abgefragt, der Rechner hier darf die DENIC nicht fragen.

## Was noch nötig ist, bevor sie hinausgeht

| Was | Wer |
|---|---|
| Name und Domain wählen und registrieren | Falko |
| Domain an die Seite hängen, Impressum und Datenschutz mit der Liste ergänzen (Text unten) | Ratscher-Chat |
| Tor: Landingpage offen, Planer zu (`konto/dienst/tor.js` kennt bisher nur ganz offen und ganz zu) | Ratscher-Chat, Vorschlag unten |
| Ein Satz und vielleicht ein Foto von Falko: wer das baut und warum. Nichts schafft mehr Vertrauen | Falko, wenn gewünscht |

**Für die Datenschutzseite:** „Wenn du dich zum Testen anmeldest, speichern wir deine E-Mail-Adresse, den Tag, woher du kamst und was du freiwillig dazu angibst. Wir nutzen sie nur, um dir den Link zum Test zu schicken und nachzufragen, wenn etwas unklar ist (Art. 6 Abs. 1 b DSGVO). Sie liegen in einer Datenbank in der EU, getrennt von den Antworten des Tests, und werden spätestens am 31. März 2027 gelöscht. Eine Nachricht an die Adresse im Impressum genügt, und sie sind sofort weg.“

## Weitersagen: drei Texte

- **Messenger:** „Ich teste gerade einen Gartenplaner, der deinen Garten schon kennt: Adresse eingeben, und er steht in 3D da. Magst du mitmachen? <Link>“
- **Verein** (`?von=verein`): „Liebe Gartenfreunde, für einen neuen Gartenplaner werden Kleingärten zum Ausprobieren gesucht. Er liest die Grenze vom Luftbild ab und kennt Regeln wie die 24 m² für die Laube. Es dauert rund 30 Minuten, kostet nichts und läuft im Browser: <Link>“
- **Forum oder Gruppe** (`?von=forum`): „Neubau, draußen nur Erde? Ich suche Leute, die an ihrem eigenen Grundstück ausprobieren, was ein 3D-Planer taugt, der Grenze, Haus und Gelände schon mitbringt. Ehrliche Kritik erwünscht: <Link>“
