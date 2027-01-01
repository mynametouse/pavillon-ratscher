---
name: landingpage
description: Landingpage, Produkttexte, Tester-Anmeldung und Name des Gartenplaners entwerfen, bauen oder ändern. Benutzen, sobald es um die öffentliche Seite, eine Einladung, einen Werbetext, die Anmeldung oder den Namen geht. Für beide Claude-Konten.
---

# Landingpage

Falko, 1.1.2027: „Du bist Produktentwickler und vor allen Dingen aber Webdesigner für diesen Fall und auch ein bisschen Entrepreneur.“ Das sind drei Blicke, in dieser Reihenfolge. Konzept und Stand: `docs/planer/landingpage.md`.
Für die Gestaltung selbst zusätzlich den Skill `frontend-design` lesen, für bewegte Bilder `produktfilm`.

## 1. Unternehmer: Was soll hier passieren?

- **Eine Seite, eine Handlung.** Alles darauf führt zu ihr oder räumt einen Zweifel aus. Was beides nicht tut, kommt weg.
- **Für wen, in welchem Moment?** Nicht „Gartenfreunde“, sondern: Haus gekauft, draußen liegt ein Erdhaufen, auf dem Handy eine Pinnwand.
- **Der Satz, den kein anderer sagen kann.** Vorher die zwei, drei nächsten Angebote ansehen (Preis, Einstieg, erster Satz). Unserer: Andere beginnen mit einem leeren Blatt, dieser mit deinem Garten.
- **Eine Zahl für den Erfolg** und woher die Leute kommen (`?von=…`). Ohne Zahl keine zweite Fassung.
- **Kein Druck, der nicht wahr ist.** Keine erfundene Knappheit, keine Countdown-Uhr, keine Kundenstimmen, die es nicht gibt.

## 2. Produktentwickler: Stimmt es?

- **Jede Aussage muss man am selben Tag im Planer nachmachen können.** Quelle ist `viz3/src/grund/pruefer/alles_liste.js`; dort steht bei jeder Fähigkeit auch, was ihr fehlt (`fehlt`). Was in `funktionen.js` auf `test` steht, gehört nur auf Seiten, deren Besucher es bekommen.
- **Zahlen messen oder „geschätzt“ dazuschreiben.** Bilder sind Aufnahmen aus dem Planer, kein fremdes Foto, kein fremder Garten.
- **Sagen, was er nicht kann.** Das schafft mehr Vertrauen als jede Stimme, und genau dafür kommen Tester.
- **Nur fragen, was man braucht.** Erst die E-Mail, alles andere danach und freiwillig. Neben dem Feld steht, wofür und bis wann.
- **Der Weg hört nicht beim Absenden auf.** Was liest man danach, wann kommt was, was kann man bis dahin tun?

## 3. Webdesigner: Versteht und will man es?

- **Fünf Sekunden:** Überschrift und Bild sagen zusammen, was es ist und warum ich es will. Probe: nur den ersten Bildschirm zeigen, wegnehmen, fragen.
- **Zeigen schlägt Sagen.** Ein Ding zum Anfassen je Abschnitt (Zollstock, Umschalter, Tag und Abend), dafür nirgends Kacheln mit Symbolen.
- **Eine laute Stelle, der Rest ist ruhig.** Papier, Tinte, Lärche und die Schriften des Planers (`docs/planer/schoenheit.md`). Keine Großbuchstaben-Zeilen über Überschriften, keine Pfeile in Knöpfen, keine gleichen Karten in Reihen.
- **Zuerst das Handy:** Ein geteilter Link wird dort geöffnet. Der Knopf bleibt erreichbar, Tippflächen ab 44 Punkten, der Film lädt erst auf Wunsch.
- **Der geteilte Link ist die erste Seite:** Titel, Satz und Bild der Vorschau (`og:`) so sorgfältig wie die Seite selbst.

## Texte

- Du, Gegenwart, Tätigkeitswort zuerst. Kurze Sätze, aber ganze. Ein Knopf sagt, was er tut, und danach heißt es überall gleich („Mittesten“).
- Dinge beim Namen: „Grenze, Haus und Bäume“ statt „alle relevanten Geodaten“. Keine Superlative, kein „einfach“, kein „revolutionär“, kein „KI“ als Verkaufswort; wo sie arbeitet, steht, was sie tut.
- Überschriften sind Aussagen, keine Etiketten: „Er kennt dein Grundstück schon“ statt „Funktionen“.
- Laut lesen. Was man einem Nachbarn am Zaun nicht so sagen würde, neu schreiben.

## Ein Name

Falko will einen Namen, der auf Deutsch, Englisch und in anderen Sprachen funktioniert, als Akronym oder als gut klingendes Wort (1.1.2027). Gut gehen Silben, die alle kennen (flora, eden, paradiso, viva, mira, vista, live), und Laute, die überall gleich sind. Heikel: J, W, H am Anfang, G vor e und i, Umlaute.

Sechs Proben: in Deutsch, Englisch, Französisch, Spanisch und Italienisch gesprochen und ohne peinlichen Nebensinn · am Telefon gesagt und richtig getippt (Doppelsinn, Autokorrektur) · man ahnt den Garten · eigen genug für eine Marke, also nicht nur beschreibend · passt noch in drei Jahren und nach dem Test · Adresse frei.
Prüfen, in dieser Reihenfolge und **bevor** jemand den Namen zu sehen bekommt:
1. `python3 .claude/skills/landingpage/nah.py <Name> …` vergleicht Schreibweise und Klang mit rund 700 bekannten Marken. Eine Suche nach genau dem Wort findet Ähnliches nicht: So lag „Miradiso“ zur Wahl, einen Buchstaben neben Lidls „Meradiso“. Abstand 0 bis 2: weg damit, wenn die Marke bekannt ist oder etwas mit Garten, Haus oder Software macht.
2. Websuche nach dem Wort und nach fünf bis zehn ähnlichen Schreibweisen (ein Buchstabe anders, einer mehr), mit „Marke“, „app“, „trademark“. Firmen: offene Schnittstelle der GLEIF. Trademarkia zeigt nur die USA; für die EU und Deutschland antwortet es immer mit null. Zu jeder Suche eine Gegenprobe mit einem Namen, den es sicher gibt.
3. Adressen bei den Registern selbst (`.de`, `.com`; wie, steht in `docs/planer/landingpage.md`, „Der Name“, mit allem, was schon verworfen ist).
4. Die Markenregister (Klassen 9, 42, 44) sieht ein Mensch an, Programme dürfen dort nicht lesen: einen Link zu TMview mitschicken, der das Suchwort schon enthält (`https://www.tmdn.org/tmview/#/tmview/results?page=1&pageSize=30&criteria=C&basicSearch=…`, ein Stück aus der Mitte des Namens findet auch Ähnliches), und einen zweiten mit einem Namen, den es sicher gibt; ohne diese Gegenprobe sagt „kein Treffer“ nichts. Um ein Bild der Treffer bitten. Erst danach die Domain kaufen.
5. Die Domain kauft immer der Mensch. Was Cloudflare selbst verkauft (`.com` und viele andere), steht nach Minuten; `.de` verkauft es nicht, das sind vier Schritte und bis zu zwei Tage. Beide Wege: `docs/planer/landingpage.md`, „Die Domain registrieren und anschließen“. Ob die Nameserver schon gelten, zeigt `https://dns.google/resolve?name=…&type=NS`; ob die Seite ankommt, nur ein Aufruf.

Was nur eine Websuche war, heißt auch so; vor dem Anmelden einer Marke sieht jemand vom Fach darauf.

## Bevor sie hinausgeht

1. Jede Aussage einmal im Planer nachgemacht. 2. Laptop und Handy, hell und dunkel, nur Tastatur, ohne JavaScript. 3. Absenden mit richtiger, falscher und doppelter Adresse, ohne Netz, zweimal geklickt.
4. Impressum, Datenschutz (wer, wofür, wie lange, wohin), Löschen auf Wunsch. 5. Vorschau des Links in einem Messenger. 6. Name und Adresse stehen nur an ihrer einen Stelle.
