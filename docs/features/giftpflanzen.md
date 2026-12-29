# Wo Kinder spielen und Tiere wohnen (Giftiges, Stachliges, offenes Wasser)

Wer einen Sandkasten aufstellt, fragt zuerst danach. Gilt in beiden Gärten, `gplan/gp_gift.js` (`GPGIFT`, nur Daten).

| Wo | Was man sieht |
|---|---|
| Karte im Regal „Pflanzen“ | „giftig“ oder „roh giftig“ in der Zeile. Leicht Giftiges steht nur im Fenster der Pflanze. |
| Fenster der Pflanze | ein Satz: welche Teile, für wen. Oder: „Für Kinder unbedenklich“, wenn auch Kitas sie bei den Kleinsten pflanzen dürfen, „Ungiftig, sagt …“ bei den Blumen anderer Listen. Steht die Pflanze neben einem Spielgerät, steht der Hinweis des Beraters auch hier. |
| Suche | „giftig“ zeigt nur Giftiges, „ungiftig“, „nicht giftig“, „kindersicher“, „non-toxic“ nur Unbedenkliches. |
| Berater, Hinweis `gift` | an Spielgeräten und an Ställen: was bis 5 m daneben Giftiges wächst, jede Pflanze einmal, beim nächsten Ding, das Nächste zuerst. |
| Berater, Hinweis `dornen` | an Spielgeräten: was bis 2 m daneben sticht. |
| Berater, Hinweis `wasser-kinder` | am ersten Teich oder Aufstellpool, sobald im Plan auch etwas für kleine Kinder steht. |

## Woher die Einstufung kommt

Die erste Quelle, die eine Pflanze kennt, entscheidet:

1. Liste besonders giftiger Gartenpflanzen, Bundesinstitut für Risikobewertung, 19.5.2021 ([BAnz AT 02.07.2021 B4](https://www.bundesanzeiger.de/pub/publication/cb9rFDxrsetJdU4RBZu/content/cb9rFDxrsetJdU4RBZu/BAnz%20AT%2002.07.2021%20B4.pdf)).
2. Broschüre [„Risiko Pflanze“](https://www.bfr.bund.de/cm/350/risiko-pflanze-einschaetzung-und-hinweise.pdf) desselben Amtes: +++ ist hier `stark`, ++ `giftig`, + `leicht`.
3. [Giftzentrale Bonn](https://gizbonn.de/giftzentrale-bonn/pflanzen) und [„Achtung giftig“](https://epub.sub.uni-hamburg.de/epub/volltexte/2018/82412/pdf/aktion_dsh_broschuere_achtung_giftig_2017.pdf) der Aktion Das Sichere Haus, 2017 (daher Buchs `leicht`).
4. Die Quelle, die bei der Pflanze selbst steht (`grund/klima/arten_neu.js`).

Ungiftig sind außer den Pflanzen der Unfallversicherung (`GUT`) die Blumen aus der Liste „Ungiftige Pflanzen“ in [„Achtung giftig!“ von 2024](https://epub.sub.uni-hamburg.de/epub/volltexte/2024/180048/pdf/DSH_Broschuere_Gift_A5_web.pdf) und der Eibisch nach der Giftzentrale Bonn (`AUCHGUT`). Rosen nennt die Liste auch, sie stechen aber. Für die Hainbuche war keine amtliche Aussage zu finden, deshalb sagt die Schnitthecke dazu nichts.

Neben einem Spielgerät entscheidet die Unfallversicherung: [„Pflanzen in Kindertageseinrichtungen und Schulen“](https://publikationen.dguv.de/widgets/pdf/download/article/1384), DGUV Information 202-023, Februar 2026. Dunkelgrün heißt unbedenklich (`GUT`), hellgrün wird nicht genannt (Efeu), gelb wird genannt (auch rohe Bohnen). Von dort sind auch die Dornen. Zum Wasser: [„Gartenteiche und Wasserstellen“](https://das-sichere-haus.de/fileadmin/user_data/Sicher-leben/Garten-Freizeit-Urlaub/Kompaktinfos/dsh-kompaktinfo-gartenteiche-wasserstellen_2016.pdf), Aktion Das Sichere Haus, 2016.

Die 5 und 2 Meter sind geschätzt. Steht bei einer Pflanze nichts, heißt das nur: Keine der Listen nennt sie.

## Eine Pflanze oder ein Ding kommt dazu

- Giftig? In `GIFT` (oder als `giftig`, `giftig_text` in `arten_neu.js`), der Satz ohne das Wort „giftig“ am Anfang. Sticht sie? In `STACHLIG`.
- Spielt dort ein Kind, wohnt dort ein Tier? Die Kennung in `KINDER` oder `TIERE`. Hecken und bewachsene Zäune kennt `GRUEN` in `gbau/gb_regeln.js`.
- Prüfen: `node --test viz3/test/unit/giftpflanzen.test.mjs`, im Browser `planer_pruefer`. Der Test hält auch die Listen gegeneinander.

Für den Entwurf ganzer Gärten: `GPGIFT.von(id)` und `GPGIFT.STACHLIG` sagen, was bei „Mit kleinen Kindern“ nicht an die Spielecke gehört. Nachgerechnet am 28.12.2026 mit 32 Entwürfen: keiner setzt dort etwas Giftiges oder Stachliges.
