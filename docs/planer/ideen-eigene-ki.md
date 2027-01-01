# „Mit meiner KI nachbauen“: das Verstehen übernimmt der Chat, den jemand schon hat

Ein Foto zeigt eine Seite eines Dings. Was es ist, aus welchen Teilen es besteht und wie es hinten aussieht, muss jemand verstehen. Ein großes Sprachmodell kann das, und viele haben
eines offen: ChatGPT, Claude, Gemini. Also schaut dort die KI, und der Planer baut nach ihrer Anleitung (`docs/planer/ideen.md`, „Die Bauanleitung“).
Das kostet nichts, braucht keinen Schlüssel und kein Konto beim Planer, und **der Planer schickt selbst nichts irgendwohin**: Wer das Bild sehen darf, entscheidet, wer es einfügt.

## Der Weg

1. Ein Ding im Bild antippen, „Mit meiner KI nachbauen“.
2. Am Laptop legt ein Klick **Bild und Auftrag zusammen** in die Zwischenablage (ein `ClipboardItem` mit `image/png` und `text/plain`), im Chat genügt einmal Strg + V. Manche Chats
   nehmen nur eins von beiden an, darum gibt es beide auch einzeln. Am Handy geht das Bild über „Teilen“ in die App, der Auftrag liegt schon in der Zwischenablage.
3. Die Antwort kopieren und zurückkommen: „Antwort einfügen“, Strg + V, oder von selbst, wenn der Browser das Lesen der Zwischenablage schon einmal erlaubt bekam. Gelesen wird nur,
   während das Fenster auf eine Antwort wartet, und nur eine Bauanleitung löst etwas aus.
4. „Noch genauer?“: Foto und Nachbau nebeneinander gehen in denselben Chat, zurück kommt die verbesserte Anleitung.

Was nicht gebaut werden kann, sagt das Fenster in einem Satz, dazu den Satz für den Chat (zum Kopieren): keine Anleitung darin, abgebrochen, noch der eigene Auftrag, noch nichts da.
Eine abgebrochene Antwort wird gebaut, so weit sie reicht.
Gelesen wird großzügig (`BAUPLAN.lies`, `sauber`): Worte davor und danach, „Code kopieren“, geschwungene oder einfache Anführungszeichen oder gar keine, Kommas zu viel, Bemerkungen,
feste Leerzeichen, Brüche, `True` und `None`. Der Test `planer_ideenki` schreibt die drei echten Antworten auf zehn solche Arten um, heraus kommt jedes Mal derselbe Plan.

## Dateien

| Datei | was |
|---|---|
| `viz3/src/grund/ideen/id_auftrag.js` (IDAUFTRAG, rein) | der Text an die KI, der zweite Auftrag, die Sätze für eine unbrauchbare Antwort |
| `viz3/src/grund/ideen/id_ki.js` (IDKI) | Knopf und Schritte im Fenster, Zwischenablage, Teilen, Rückweg, das Bild für die KI |
| `viz3/src/grund/ideen/id_ding.js`, `ideen.js`, `id_werk.js`, `id_bau.js` | je wenige Zeilen: Platz im Fenster, Eingefügtes weitergeben, die Datei in voller Größe, ein Bild des Nachbaus |
| `viz3/extra/planer-ideen-ki/antworten/` | drei echte Antworten einer KI (Claude Sonnet, 1.1.2027) auf diesen Auftrag, unverändert; Grundlage der Tests |
| `viz3/test/planer_ideen_ki.py`, `viz3/test/unit/planer_ideenki.test.mjs` | der Weg mit echten Klicks; der Auftrag, seine Länge, sein Beispiel, die Antworten |

## Der Auftrag

- **Unter 5.000 Zeichen**, mit Namen und in jeder Sprache: Ab dort macht ChatGPT aus Eingefügtem eine Datei statt einer Frage (seit dem 25. März 2026). Der Einheitentest zählt nach.
- Zuerst **denken wie jemand, der solche Dinge baut**: was ist es, was hat eine bekannte Größe, wie viele Latten, was muss dahinter sein. Dann erst die Form der Antwort.
- Ein Beispiel (Pflanzkasten) statt vieler Regeln. Der Test baut es: Es braucht keinen Hinweis.
- Eine KI hat bei `"is"` eigene Namen geschrieben („Seitenwand“). Der Auftrag sagt es jetzt deutlicher, und `BAUPLAN.lies` erkennt die Form daran, was das Teil hat.
- Vom Garten, vom Grundstück und von der Person steht nichts darin. Nur wer dem Ding selbst einen Namen gegeben hat, schickt diesen mit.

## Das Bild für die KI

Nicht nur der Ausschnitt: Das Antippen schneidet oft nur einen Teil aus (die Bank einer Hollywoodschaukel ohne Gestell und Dach, den Korb eines Hängesessels ohne Ständer, einen Wagen
ohne Rad). Darum geht das Ding mit viel Umgebung hin, halb verblasst, was nicht dazugehört, und der Auftrag sagt, dass die Blende grob ist. Genommen wird die Datei in voller Größe,
solange die Seite offen ist (der Planer selbst behält nur 768 Punkte), höchstens 1.536 Punkte lang; Kleines wird vergrößert.

## Die Probe (1.1.2027)

Fünf eigene Dinge des Planers, im Beispielgarten fotografiert, durch das echte Fenster geschickt, **eine** Antwort von Claude Sonnet ohne Werkzeuge, zurück ins Fenster, gebaut:

| Ding | Antwort nach | gebaut | Breite × Höhe × Tiefe, in Wahrheit |
|---|---|---|---|
| Strandkorb | 29 s | 1,36 × 1,63 × 1,26 m | 1,24 × 1,62 × 1,16 m |
| Schäferwagen | 64 s | 2,60 × 3,70 × 5,79 m | (Vergleich nach Augenmaß: Räder, Treppe, Ofenrohr, zweites Fenster hinten) |
| Hängesessel mit Gestell | 14 s | 1,00 × 2,00 × 1,05 m | 1,04 × 1,96 × 1,01 m |
| Hollywoodschaukel | 32 s | 2,30 × 2,02 × 1,51 m | 1,82 × 1,67 × 1,30 m |
| Insektenhotel auf Pfosten | 19 s | 0,96 × 1,86 × 0,37 m | 0,87 × 1,61 × 0,33 m |

Die Zeit ist die ganze Zeit des Helfers mit Lesen und Schreiben der Dateien. ChatGPT und Gemini sind hier nicht gefragt worden, ihre Antworten können anders ausfallen.
Ein kleineres Modell (Claude Haiku) traf die Dinge erkennbar, aber gröber: falsche Streifen, zu tief.

## Was offen ist

- Ob ein bestimmter Chat Bild und Text aus einer Zwischenablage annimmt, lässt sich nur mit einem Konto dort sehen. Die Knöpfe für beides einzeln sind für den Fall da, dass nicht.
- Ein Weg ohne Kopieren (ein Dienst, der eigene KI-Rechner, ein Modell im Browser) setzt `IDBAU.S.wer`; was Geld kostet oder Bilder verschickt, entscheidet erst die Person.
