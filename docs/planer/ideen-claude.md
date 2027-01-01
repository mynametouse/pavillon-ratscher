# „Claude direkt im Planer“: ein Tipp statt Kopieren, mit eigenem Schlüssel

Wer ein Ding in einem Bild antippt, kann es schon mit dem eigenen Chat nachbauen lassen (`ideen-eigene-ki.md`): Bild und Auftrag hin, Antwort zurück, rund zwei Minuten von Hand. Hier
macht das die Seite selbst. Sie fragt Claude über die offizielle Schnittstelle (Messages API), mit demselben Bild und demselben Auftrag, und der Planer baut, während die Anleitung noch
geschrieben wird.

**Stand 1.1.2027: Falko hat Ja gesagt** („Ja, für mich und die Tester“, 10:45). Es gibt zwei Türen:

| | wer | wessen Schlüssel | was man sieht |
|---|---|---|---|
| **Tür der Testseite** („Genau nachbauen“) | wer beim Test mitmacht; Falko mit seinem Link auch im eigenen Garten und im Planer auf GitHub | Falkos, er liegt nur bei Cloudflare | ein Knopf; wer ihn einmal gedrückt hat, tippt das nächste Ding nur noch an |
| **eigener Schlüssel** („Von Claude nachbauen lassen“) | wo der Schalter `claude` offen ist und es keine Tür gibt | der eigene, im eigenen Browser | drei Schritte zum Einrichten, Kosten je Ding |

## Die Tür der Testseite

Anlass: Falko zog ein Foto einer Gartensauna in den Planer. Heraus kam eine zerrissene Hülle, an der die ganze Terrasse hing („sehr sehr schlecht“). Der Planer allein kann so etwas nicht, Claude
traf in neun von neun Fällen (`ideen-verstehen.md`). Also fragt jetzt der Planer selbst.

- **Ein Klick, dann keiner mehr.** Beim ersten Mal steht am Knopf, was geschieht und dass das Bild an Anthropic geht. Wer ihn drückt, hat zugestimmt: Tippt er danach auf etwas anderes im Bild, baut Claude es sofort nach (`gp-nachbau` = `ja`), bis er
  „Lieber vorher fragen“ wählt. Wo man Claude fragen kann, macht der Planer aus dem bloßen Bild nichts mehr: bis zum Klick steht da das Ausgeschnittene.
- **Der Auftrag entsteht hinter der Tür,** nicht im Browser (`erprobung/dienst/nachbau.js`, `IDAUFTRAG.text({ wo })`). Herein kommen nur das Bild, die Stelle des Tipps, die Sprache und ein selbst
  geschriebener Name. Für etwas anderes als Bauanleitungen ist sie also nicht zu gebrauchen.
- **Claude bekommt das Foto, wie es ist,** mit einem dünnen Ring an der getippten Stelle. Vorher war abgedunkelt, was der Planer nicht ausgeschnitten hatte, und die Blätter eines Baums hinter dem
  Haus waren es nicht: In zwei von zwei Anleitungen wuchsen sie dann auf dem Dach. Der Auftrag an den eigenen Chat ist unverändert.
- **Drei Sätze aus neunzehn freien Fotos** (1.1.2027, `MEHR` in `id_auftrag.js`): Was rund und glatt ist, ist ein Körper und kein Kranz aus Platten (die Kuppel eines Pizzaofens). Wer auf einen Tisch tippt,
  bekommt ihn mit allen Stühlen, wer auf einen Stuhl tippt, nur diesen. Was an einer Wand steht, bekommt ein schlichtes Stück davon (eine Pergola am Haus stand vorher frei auf vier Pfosten). Mit je einer
  Antwort auf fünf alte Fotos probiert, von Claude Sonnet außerhalb des Dienstes: Ofen, Tisch und Pergola stimmen jetzt, Strandhütte und Liegestuhl sind so gut wie vorher.
- **Gezählt und gedeckelt** (`NACHBAU`): 12 je Tester und Tag, 60 für Falko, zusammen 150 am Tag und 600 im Monat, geschätzt also höchstens rund 60 US-Dollar im Monat. Dazu gilt die Grenze, die
  Falko bei Anthropic setzt. Was nicht begonnen hat, zählt nicht. In der Auswertung unter „Funktionen“ stehen die Zahlen, „Für alle anhalten“ und „Für meinen eigenen Garten freischalten“.
- **Falkos eigener Garten und der Planer auf GitHub** haben keinen Dienst. Je Browser wird einmal freigeschaltet: Der Browser merkt sich eine Nummer (`gp-tuer`) und fragt damit die Testseite. „Neuer Link“ in
  der Auswertung macht die alte Nummer wertlos.
- **Der Knopf ist immer da** (seit V75). Falko, 1.1.2027, 17:54: „vorhin konnte ich irgendwie via Claude API nachbauen …, und jetzt … konnte [ich] nicht mehr“. In jenem Browser war nie freigeschaltet, und das
  Fenster sagte nichts davon. Jetzt gilt für jede geschlossene Tür: sagen, was fehlt, und dorthin führen (`zu()`, `feld`, `sagt` in `id_direkt.js`):

  | Wo | Was steht da |
  |---|---|
  | GitHub, Browser noch nicht freigeschaltet, oder die Nummer gilt nicht mehr | der Knopf „Genau nachbauen“ mit „Auf diesem Gerät noch nicht freigeschaltet“. Er öffnet `auswertung#nachbau` in einem zweiten Fenster: anmelden, „Hier freischalten“, und die leichte Seite `planer/frei.html` auf GitHub legt die Nummer ab und schließt sich. Der Garten hört davon über das `storage`-Ereignis und macht weiter, das Bild bleibt stehen |
  | dort auch bei einem Bild, das der Planer nur zeigen darf (Pinterest) | „Bild selbst holen lassen“, derselbe Weg; danach holt er es von selbst und sieht es sich an (`IDDIREKT.frei`, `beiTuer`) |
  | Testseite, ohne mitzumachen | wer darf, und „Mitmachen“ |
  | Dienst antwortet nicht oder ist angehalten | „geht gerade nicht“ und „Noch einmal versuchen“ |
  | Menge aufgebraucht | wie bisher |
- **Der Schlüssel** liegt als Secret `ANTHROPIC_API_KEY` bei GitHub; `tools/erprobung/cloudflare.sh` legt ihn beim Online-Stellen zur Testseite, zur öffentlichen nie. Keine Seite und kein Protokoll
  zeigt ihn. Fehlt er, ist die Tür zu, und alles geht wie ohne sie.
- **Der Weg der Antwort:** Der Dienst reicht den Strom von Anthropic unverändert durch und rechnet nichts daran, damit er mit den zehn Millisekunden des freien Plans auskommt.
- **Erprobt** mit einem gespielten Claude: `viz3/test/unit/planer_nachbau.test.mjs`, `planer_ideen_claude.py` (`tuer`), `planer_erprobung.py` (`laptop`), `natur_bildidee.py` (`tuer`).

Alles Weitere auf dieser Seite gilt dem eigenen Schlüssel.

## Wer zahlt, und wo der Schlüssel liegt

Jeder bringt einen eigenen Schlüssel mit und zahlt selbst bei Anthropic. Es gibt keinen Server von uns dazwischen und keinen Schlüssel von uns, also kann auch kein Fremder auf Falkos
Kosten bauen. Die Obergrenze setzt jeder selbst in seinem Konto bei Anthropic, der Planer nennt sie im zweiten von drei Schritten und verlinkt die Seite.

Der Schlüssel liegt in `localStorage` unter `gp-claude`, zusammen mit der Summe und der Zahl der Anfragen. Kein Garten hat diesen Namen, er kommt also in keinen Link, in keine Datei und in kein Konto
(der Test sieht nach: eine Stelle, sonst nirgends, auch nicht in der Seite selbst). „Löschen“ nimmt ihn hier weg und sagt dazu, dass er bei Anthropic weiter gilt, bis man ihn dort löscht.

**Ehrlich:** Anthropic rät davon ab, die Schnittstelle aus einer Seite zu fragen, weil jeder, der eine Seite öffnet, einen Schlüssel darin lesen kann
([Quelle](https://platform.claude.com/docs/en/manage-claude/authentication#browser-based-applications)). Bei uns steht keiner in der Seite. Es bleibt: Wer an dieses Gerät und dieses
Browserprofil kommt, oder wem es gelingt, fremden Code auf dieser Adresse laufen zu lassen, kann ihn lesen. Deshalb sagt das Fenster „nur auf deinem eigenen Gerät“, empfiehlt ein
Ablaufdatum und eine kleine Obergrenze. Das Feld ist absichtlich kein Passwortfeld: Ein Browser böte sonst an, ihn zu den anderen Passwörtern zu legen und auf andere Geräte zu tragen.

Konten mit vereinbarter Nichtspeicherung alter Art oder mit HIPAA lassen keine Anfragen aus einem Browser zu. Das Fenster sagt es in einem Satz.

## Was hingeht

Bei jedem Tipp das Bild mit dem Ding (ein JPEG, höchstens 1.536 Punkte, dasselbe wie im eigenen Chat) und der Auftrag. Vom Garten nichts. Ein Name nur, wenn jemand ihn selbst geschrieben
hat. Bei „Noch genauer?“ das erste Bild, die erste Antwort und Foto und Nachbau nebeneinander. Beim Speichern eines Schlüssels einmal die Frage nach dem Namen des Modells, das kostet
nichts.

Was Anthropic damit tut ([Quelle](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)): Gelernt wird daraus nur mit Erlaubnis. Gespräche werden nach dieser Seite in der
Regel nicht aufbewahrt; Ausnahmen sind dort genannt, darunter 30 Tage für einige Modelle. Sonnet 5.6, das hier gefragt wird, gehört nicht zu diesen, Opus 5.6 schon.

**Bevor der Schalter aufgeht**, muss der Datenschutztext der Seite diesen Weg nennen: wer fragt, was hingeht, an wen, und dass es nur mit eigenem Schlüssel geschieht.

## Was es kostet

Sonnet 5.6 kostet 2 US-Dollar je Million Token hinein und 10 heraus, Nachdenken zählt als heraus ([Preise](https://platform.claude.com/docs/en/about-claude/pricing), gelesen am 1.1.2027). Auftrag und Bild
sind rund 2.700 Token, die Antworten bisher 2.700 bis 4.900, das Nachdenken ist mit 3.000 bis 6.000 angenommen. Das macht **geschätzt 6 bis 11 US-Cent je Ding**, im Fenster „etwa 10“. Nach
jeder Antwort rechnet der Planer aus den Token, die sie nennt, was es gekostet hat, und führt eine Summe. Die genaue Abrechnung steht bei Anthropic.

Guthaben gibt es ab 5 US-Dollar. In Claude Max sind 100 und in Ultra 200 US-Dollar im Monat enthalten, die man einmal mit einem Konto für die Schnittstelle verbindet
([so geht es](https://platform.claude.com/docs/de/about-claude/api-credits-for-subscribers)); in Pro nicht.

Was eine abgebrochene Antwort kostet, sagt Anthropic nirgends. Das Fenster sagt deshalb „kann Anthropic berechnen“.

## Dateien

| Datei | was |
|---|---|
| `viz3/src/grund/ideen/id_claude.js` (IDCLAUDE) | fragt Claude: Anfrage, laufende Antwort, Abbruch, Kosten, Fehler, Prüfung eines Schlüssels |
| `viz3/src/grund/ideen/id_direkt.js` (IDDIREKT) | Schlüssel, Obergrenze, Kosten, Fortschritt, Abbrechen; der Teil des Fensters |
| `viz3/src/grund/ideen/id_ding.js` | `denke(wer)`: wer auch immer gefragt wird; `waechst`: was schon dasteht; `behalte`: das Ding, das jemand nicht abgewartet hat |
| `viz3/src/grund/ideen/id_bau.js`, `bau_buehne.js`, `lazy/bauen.js` | aus einer halb geschriebenen Anleitung bauen, ohne dass sich etwas verschiebt |
| `viz3/test/unit/planer_ideenclaude.test.mjs` | gegen einen kleinen gespielten Dienst: alles in `id_claude.js`, und das Wachsen |
| `viz3/test/planer_ideen_claude.py` | der ganze Weg mit echten Klicks: `hin`, `nein`, `handy` |

Kein Test fragt das echte Claude, und kein Schlüssel in den Tests ist echt.

## Entscheidungen

- **`IDBAU.S.wer` bleibt leer.** Ist es gesetzt, fragt „Gebaut“ immer dort, und das freie Musterbuch schweigt: Dann kostete jedes Antippen Geld. Der Weg nennt sich stattdessen beim Klick:
  `IDDING.denke(wer)`. Ohne diesen Klick geht nichts hinaus.
- **Ohne SDK.** Es ist eine Anfrage an eine Adresse. Das Paket von Anthropic wäre fremder Code auf der Seite und mehr zu laden.
- **Sonnet, nicht Opus.** Neun von neun Fotos beim ersten Mal (`ideen-eigene-ki.md`), halber Preis, schneller, keine Aufbewahrung von 30 Tagen.
- **Kein zweiter Versuch von selbst, sobald eine Antwort begonnen hat:** Der erste wird berechnet, der zweite auch. Nur wer abgewiesen wurde, bevor es losging („zu viel los“), wird bis zu zweimal
  wieder geschickt.
- **Man sieht es wachsen.** Maße und Blick stehen am Anfang der Anleitung, also steht jedes Teil von Anfang an an seinem Platz. Die ersten erscheinen, wenn ein Viertel bis zwei Drittel des
  Textes da sind. Bei „Noch genauer?“ bleibt so lange die alte Fassung stehen.
- **Wer weitergeht, verliert nichts:** Ist das Ding fertig, liegt es bei „Deine 3D-Dinge“, und eine Zeile sagt es.

## Was nicht erprobt ist

Mit dem echten Dienst noch nichts: Das kostet Geld und braucht einen Schlüssel. Erst der erste echte Aufruf zeigt, wie viele Token das Nachdenken wirklich braucht, wie lange es dauert und ob die
Seite die Zeilen `retry-after` und `x-should-retry` lesen darf (wenn nicht, wartet sie wie die Programme von Anthropic).

**V71 online seit 01.01.2027, 12:51** (7ced23d2e): Prüfpaket 53131651312, Prüfen 53131651340, Feature 53128799551 53131651260 53132735463.
