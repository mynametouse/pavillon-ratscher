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

Zeigt der Ausschnitt mit seiner Umgebung weniger als 60 % des Fotos, steht links daneben das **ganze Foto**: Wer auf die Regale in einem Gewächshaus tippt, meint das Gewächshaus, und
eine KI, die nur die Regale sieht, baut nur Regale. Ob die Farbe das ganze Ding oder nur einen Teil zeigt, sagt die KI in der Anleitung mit `"cut":"part"`. Dann legt `lazy/bauen.js` den
Nachbau nicht über den Ausschnitt (er bekäme sonst Blick und Farben von falschen Stellen), sondern baut ihn, wie die Anleitung ihn beschreibt.

## Was das Foto am Plan noch ändern darf

**Breite und Tiefe sagt die Anleitung**, denn die KI hat das ganze Foto gesehen, der Ausschnitt endet oft am Busch davor. Gemessen am 1.1.2027 an 19 Anleitungen zu echten Fotos: Durfte der Planer
den Nachbau frei über den Umriss legen, wurden sieben um ein Fünftel bis ein Drittel zu schmal, zu breit oder oval (eine Hütte auf 62 %, ein Gewächshaus auf 70 %), und keine einzige wurde besser.

**Blick und Farben kommen nur dann vom Foto, wenn sich beide zu mindestens vier Fünfteln decken** (`passe` in `lazy/bauen.js`). Darunter ist die Seite Glückssache: Von 72 angeschnittenen Häusern
mit bekanntem Blick lagen 18 spiegelverkehrt, 17 davon unter 77 % Deckung, und die Farben sind dann die des Busches (eine Tür wurde oliv, ein Dach grün). Von den 19 echten lag bisher keine über 78 %,
dort bleibt also alles, wie die KI es beschrieben hat. Mit besseren Umrissen zählt das Foto wieder mit.

## Ganze Sammlungen: vier Dinge auf einem Blatt

Unter den Kacheln einer Sammlung steht „Alle mit deiner KI nachbauen“. Der Planer legt je vier Fotos nummeriert auf ein Blatt, ein Klick kopiert Blatt und Auftrag, **eine** Antwort bringt vier
Anleitungen zurück, und jede geht zu ihrer Kachel. Sind es mehr, folgt das nächste Blatt; was fehlt oder abbricht, sagt das Fenster in einem Satz für den Chat. Am Handy gehen die Blätter über „Teilen“.
Die Fotos liegen darauf, wie sie sind. Nichts ist verblasst (daran hielt sich keine KI, und Blätter vor einem Dach wuchsen darauf); nur wer selbst auf ein Ding getippt hat, dessen Bild trägt dort einen dünnen Ring.

| Datei | was |
|---|---|
| `id_viele.js` (IDVIELE, rein) | der Auftrag für mehrere (er entsteht aus `id_auftrag.js`), die Antwort in ihre Teile zerlegt, was fehlt, wie viele auf ein Blatt, wie sie darauf liegen |
| `id_blatt.js` (IDBLATT) | der Knopf unter den Kacheln, das Blatt, der Rückweg |
| `id_kopie.js` (IDKOPIE) | Zwischenablage, Datei, Teilen |
| `viz3/test/planer_ideen_blatt.py`, `viz3/test/unit/planer_ideenviele.test.mjs` | der Weg mit echten Klicks (`laptop`, `nein`, `handy`); Auftrag, Antworten, Blätter |

**Warum vier** (1.1.2027, neun echte Fotos, Claude Sonnet, jedes Blatt einmal beantwortet): Zu viert waren alle so gut wie einzeln gefragt, zu sechst zwei sichtbar schlechter, zu neunt vier.

**Was es spart, und was nicht:** Im eigenen Chat spart es die Wege, zwei statt acht, und die Zeit: Acht Fotos auf zwei Blättern waren nach zweimal 86 bis 111 Sekunden beantwortet. Geld spart es kaum.
Bezahlt wird vor allem, was die KI schreibt, und vier Anleitungen auf einmal sind fast so lang wie vier einzelne. Wo der Planer selbst fragt (`ideen-claude.md`), sind deshalb einzelne Fragen nebeneinander
der bessere Weg: gleich teuer bis auf 5 bis 15 %, schneller, und jedes Ding bekommt die ganze Aufmerksamkeit.

**Ließ sich nichts ausschneiden** (`S.M.frei`, `ideen.md`), geht das Foto, wie es ist, mit einem dünnen Ring an der getippten Stelle. Der Auftrag sagt dann statt „In full colour …“, wo der Ring ist (`IDAUFTRAG.text({ wo, kurz: true })`): derselbe Satz wie an Claudes Tür, ohne das lange „More about this“, damit es unter 5.000 Zeichen bleibt.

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

### Dieselbe Probe mit echten Fotos

Neun Fotos, acht davon aus Open Images (CC BY 2.0, Urheber unten), eines privat. Jedes eingefügt, einmal getippt, **eine** Antwort von Claude
Sonnet, zurück ins Fenster. Alle neun wurden beim ersten Mal gebaut, ohne einen Hinweis, und sind von allen Seiten wiederzuerkennen. Die Fotos liegen nicht im Repo.

| Foto | Urheber | Helfer fertig nach | gebaut (Breite × Höhe × Tiefe) |
|---|---|---|---|
| [Gypsy Caravan](https://www.flickr.com/photos/big-ashb/7004345044) | big-ashb | 50 s | 2,53 × 3,35 × 4,14 m |
| [Wishing Well](https://www.flickr.com/photos/brizo_the_scot/4006092873) | B4bees | 60 s | 2,24 × 2,60 × 1,62 m |
| [Bug Hotel](https://www.flickr.com/photos/brighton/9163032711) | Jim Linwood | 49 s | 1,25 × 0,66 × 1,03 m |
| [Hanging Chair](https://www.flickr.com/photos/wicker-furniture/9156428785) | Wicker Paradise | 52 s | 1,16 × 2,06 × 0,73 m |
| [Village Pump](https://www.flickr.com/photos/arg_flickr/15428273530) | Andrew | 46 s | 1,35 × 1,63 × 0,70 m |
| [Potting Bench](https://www.flickr.com/photos/63372903@N05/9240312340) | Louise LePierres | 65 s | 1,95 × 1,55 × 0,61 m |
| [Dovecote at Nymans](https://www.flickr.com/photos/86608983@N00/263423878) | sidebog7 | 52 s | 3,90 × 5,22 × 3,90 m |
| [Modern bird houses](https://www.flickr.com/photos/psd/20738132965) | Paul Downey | 39 s | 4,43 × 7,08 × 1,30 m |
| ein Gewächshaus aus alten Fenstern | (privat) | 78 s | 1,88 × 2,37 × 1,39 m |

Was die echten Fotos gezeigt haben, und die eigenen Testbilder nicht:

- **Das Antippen trifft oft nur einen Teil** (ein Kasten des Vogelturms, die Regale im Gewächshaus): daher das ganze Foto daneben und `"cut"`. Alle drei Antworten auf den neuen Auftrag
  haben es richtig gesagt (zweimal `part`, einmal `whole`).
- **Farben** (`BAUPASST.farben`): Ein Teil liegt nur ungefähr richtig, und was dort im Foto steht, ist halb der Nachbar. Ein oranges Kissen wurde beige, Gold wurde orange. Jetzt zählt ein
  Punkt nur, wenn er dem eigenen Material ähnlicher sieht als jedem anderen der Anleitung. An 30 von Hand gewählten Stellen gemessen (Abstand des Farbtons in Lab): Anleitung allein 8,8,
  vorher 8,3 mit einem schlechtesten Fall von 29, jetzt 8,2 und nirgends schlechter als 24, so viel wie die Anleitung selbst. Der Gewinn ist also klein; seit dem Mittag des 1.1. zählt das
  Foto deshalb nur noch bei guter Deckung (oben).

## Was offen ist

- Ob ein bestimmter Chat Bild und Text aus einer Zwischenablage annimmt, lässt sich nur mit einem Konto dort sehen. Die Knöpfe für beides einzeln sind für den Fall da, dass nicht.
- Ein Weg ohne Kopieren (ein Dienst, der eigene KI-Rechner) setzt `IDBAU.S.wer`. Die Wege im Vergleich, mit Güte, Dauer und Kosten: `ideen-verstehen.md`.
