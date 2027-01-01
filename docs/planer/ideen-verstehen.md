# Wer ein Bild versteht: die Wege im Vergleich

Stand 1.1.2027. Gewöhnliche Dinge baut der Planer ohne KI (`bau_muster.js`, `ideen-bauen.md`). Für Ungewöhnliches muss jemand verstehen, was es ist und wie es hinten aussieht. Alle Wege
hier bekommen dasselbe Bild und denselben Auftrag (`ideen-eigene-ki.md`) und liefern dieselbe Bauanleitung. Was Geld kostet oder Bilder verschickt, entscheidet Falko.

| Weg | Güte | Dauer | Kosten je Ding | Was mit dem Bild geschieht | Fremde Besucher | Stand |
|---|---|---|---|---|---|---|
| **Eigener Chat** | sehr gut, 9 von 9 echten Fotos beim ersten Mal | Antwort 38 bis 78 s, mit Kopieren rund 2 min | keine | geht nur in den Chat, in den man es selbst einfügt | jeder mit seiner KI | live |
| **Claude hinter dem Planer** | dieselbe, es ist dasselbe Modell | ein Tipp, rund 1 min | rund 10 Cent (Sonnet), geschätzt | geht an Anthropic, dort [nach höchstens 30 Tagen gelöscht](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-api-data), mit Ausnahmen etwa bei Verstößen | ein Tipp, nur mit Obergrenze, sonst leert ein Fremder das Guthaben | nicht gebaut |
| **KI-Rechner zu Hause** | nicht gemessen, hängt am Modell | nicht gemessen | Strom | bleibt im eigenen Netz | nichts | von Hand geht es heute: Bild und Auftrag dort einfügen |
| **Vorführung von TRELLIS.2** | schwächer: milchig, hinten ein Loch | rund 1 min | keine | der Ausschnitt geht an Hugging Face | ein Tipp, wenige am Tag | gebaut, zu, auf dem Zweig `planer/ideen-hf`, bis Falko ja sagt |
| Vorführungen großer Bildmodelle, [etwa Qwen3-VL](https://huggingface.co/spaces/prithivMLmods/Qwen3-VL-HF-Demo) | nicht probiert | nicht probiert | keine | das Bild geht an Hugging Face | ein Tipp, wenige am Tag | Idee; betrieben von Privatleuten, kann morgen weg sein |
| KI im Browser ([Chrome](https://developer.chrome.com/docs/ai/prompt-api?hl=en)) | nicht gemessen; kleiner als die kleine KI unten | nicht gemessen | keine | bleibt auf dem Gerät | nur Chrome am Rechner, 22 GB freier Platz und eine gute Grafikkarte oder 16 GB Speicher | zurückgestellt |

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

`IDBAU.S.wer = async ({ bild, umriss, was, name, sprache }) → Text` (`id_bau.js`). Ist er gesetzt, fragt das Fenster ihn statt des Musterbuchs, und „Gebaut“ steht von Anfang an da. Ein
Weg, der Bilder verschickt oder Geld kostet, bekommt dazu eine Zeile in `funktionen.js`, Stand `test`, bis Falko ihn freigibt.
