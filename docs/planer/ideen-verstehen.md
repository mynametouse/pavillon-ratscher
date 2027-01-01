# Wer ein Bild versteht: die Wege im Vergleich

Stand 1.1.2027. Gewöhnliche Dinge baut der Planer ohne KI (`bau_muster.js`, `ideen-bauen.md`). Für Ungewöhnliches muss jemand verstehen, was es ist und wie es hinten aussieht. Alle Wege
hier bekommen dasselbe Bild und denselben Auftrag (`ideen-eigene-ki.md`) und liefern dieselbe Bauanleitung. Was Geld kostet oder Bilder verschickt, entscheidet Falko.

| Weg | Güte | Dauer | Kosten je Ding | Was mit dem Bild geschieht | Fremde Besucher | Stand |
|---|---|---|---|---|---|---|
| **Eigener Chat** | sehr gut, 9 von 9 echten Fotos beim ersten Mal | Antwort 38 bis 78 s, mit Kopieren rund 2 min | keine | geht nur in den Chat, in den man es selbst einfügt | jeder mit seiner KI | live |
| **Claude direkt im Planer** | dieselbe, es ist dasselbe Modell | ein Tipp, rund 1 min, man sieht es wachsen | rund 10 US-Cent (Sonnet), geschätzt; wer es nutzt, zahlt selbst bei Anthropic, mit eigenem Schlüssel und eigener Obergrenze | geht an Anthropic, [gelernt wird daraus nur mit Erlaubnis](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) | nehmen ihren eigenen Chat oder ihren eigenen Schlüssel; niemand baut auf fremde Kosten | gebaut, zu, auf dem Zweig `planer/ideen-claude`, bis Falko ja sagt (`ideen-claude.md`) |
| **KI-Rechner zu Hause** | nicht gemessen, hängt am Modell | nicht gemessen | Strom | bleibt im eigenen Netz | nichts | von Hand geht es heute: Bild und Auftrag dort einfügen |
| **Vorführung von TRELLIS.2** | schwächer: milchig, hinten ein Loch | rund 1 min | keine | der Ausschnitt geht an Hugging Face | ein Tipp, wenige am Tag | gebaut, zu, auf dem Zweig `planer/ideen-hf`, bis Falko ja sagt |
| Vorführungen großer Bildmodelle, [etwa Qwen3-VL](https://huggingface.co/spaces/prithivMLmods/Qwen3-VL-HF-Demo) | nicht probiert | nicht probiert | keine | das Bild geht an Hugging Face | ein Tipp, wenige am Tag | Idee; betrieben von Privatleuten, kann morgen weg sein |
| KI im Browser ([Chrome](https://developer.chrome.com/docs/ai/prompt-api?hl=en)) | nicht gemessen; kleiner als die kleine KI unten | nicht gemessen | keine | bleibt auf dem Gerät | nur Chrome am Rechner, 22 GB freier Platz und eine gute Grafikkarte oder 16 GB Speicher | zurückgestellt |

## Ganz ohne KI und mit starker KI an denselben neun Fotos

Unabhängige Prüfung am 1.1.2027: 34 freie Fotos (Open Images, nur aus den Teilen validation und test), vorher festgelegt samt Stelle zum Antippen, je ein Tipp, das Ergebnis von vorn, von der
Seite und von hinten angesehen und streng beurteilt: Würde jemand sagen „genau das“?

| | genau das | nah dran | sichtbar etwas anderes | falsches Ding | nichts gebaut |
|---|---|---|---|---|---|
| ohne KI, alle 34 (Stand e95dfd8d2) | 0 | 1 | 7 | 4 | 22 |
| ohne KI, neun davon | 0 | 0 | 1 | 1 | 7 |
| dieselben neun, **eine** Antwort von Claude Sonnet, 25 bis 54 s | 5 | 4 | 0 | 0 | 0 |

Warum es ohne KI nicht gelang: kein Muster für das Ding (21), der Ausschnitt nimmt nur einen Teil oder zu viel (16), falsch erkannt (13), oft mehreres zugleich. Das Musterbuch ist seitdem strenger
und größer geworden und wird an einem zweiten, geheimen Satz gemessen.

Was bei der starken KI zu „genau das“ fehlte: Blüten an einer Kletterpflanze (behoben), ein Gewächshaus, das beim Anpassen an den Ausschnitt um 30 % zu kurz wurde, ein Gestell ohne seine Biegung,
Steine zu gleichmäßig.

## Starke und kleine KI an denselben drei Fotos

Derselbe Auftrag, dasselbe Bild, eine Antwort, je ein Helfer ohne Werkzeuge. Zeiten mit Lesen und Schreiben der Dateien.

| Foto | Claude Sonnet | Claude Haiku | was der kleinen fehlt |
|---|---|---|---|
| Wohnwagen | 67 Teile, 50 s | 25 Teile, 160 s | Tonnendach, Latten, Zierrat, Plattform; hinten offen |
| Ziehbrunnen | 47 Teile, 60 s | 25 Teile, 74 s | Dachform, Kurbel, Gitter, Putz; Flimmern auf dem Rand |
| Pflanztisch | 74 Teile, 65 s | 22 Teile, 63 s | alles, was daraufsteht und daranhängt |

Die kleine baut etwas Ähnliches, das steht und als solches zu erkennen ist, aber nicht dieses Ding. Genau das will Falko nicht („exakt dieses“, 31.12.2026). Deshalb ist die Größe des
Modells wichtiger als der Preis, und deshalb ist die KI im Browser zurückgestellt.

## Wie die Kosten geschätzt sind

Auftrag und Bild sind rund 2.700 Token. Die neun Antworten haben 2.700 bis 4.900 Token (gezählt mit einer Faustregel), dazu kommt das Nachdenken, angenommen mit 3.000 bis 6.000. Bei
2 und 10 Dollar je Million Token (Sonnet 5.6, Listenpreis Dezember 2026) sind das 6 bis 11 Cent. Opus 5.6 (4 und 20 Dollar) wäre das Doppelte, Haiku 5.5 (0,10 und 0,50) unter einem Cent.
Genau weiß man es erst mit den ersten echten Aufrufen: Die Antwort nennt die Zahl der Token.

## Was noch niemand gemessen hat

- **Offene Modelle** (Qwen, Gemma), also der KI-Rechner und die freien Vorführungen. Unser Rechner im Netz darf die Modelldateien nicht laden: huggingface.co ist erlaubt, leitet aber auf
  `us.aws.cdn.hf.co` um, und das ist gesperrt. Wer es wissen will, fügt Bild und Auftrag in LM Studio ein und die Antwort in den Planer.
- **ChatGPT und Gemini** im eigenen Chat: kein Konto dort.
- Ein zweiter Blick (Foto und Nachbau nebeneinander, „Noch genauer?“) hilft; wie viel, ist nicht gezählt.

## Wo ein Weg ansetzt

`IDBAU.S.wer = async ({ bild, umriss, was, name, sprache, halb }) → Text` (`id_bau.js`). Ist er gesetzt, fragt das Fenster ihn statt des Musterbuchs, und „Gebaut“ steht von Anfang an da.
Ein Weg, der etwas kostet, setzt ihn nicht, sondern nennt sich beim Klick: `IDDING.denke(wer)`. `halb(text)` nimmt, was schon geschrieben ist, und man sieht es wachsen. Ein Weg, der Bilder
verschickt oder Geld kostet, bekommt dazu eine Zeile in `funktionen.js`, Stand `test`, bis Falko ihn freigibt.
