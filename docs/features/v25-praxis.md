# V25 Praxis: Hilft es im echten Garten?

> „Dieses Wochenende“ steht seit V26 unter „Werkzeuge“: **Bauen: Wochenende** ([v26-praxis.md](v26-praxis.md)), seit V67 auch als **„Womit anfangen?“** bei „Plan & Listen“.
> Vorgeschlagen wird seit V67 zuerst, was in dem Monat geht (`GGWOREIN.jetzt`), Rasen und Wiese zuletzt (`GGWOREIN.amEnde`): In einem ganzen Entwurf stand im Januar die Blumenwiese vorn, weil sie die größte Fläche war.

Zweig `feat/natur-praxis`. Drei Vorhaben wurden von Anfang bis Ende durchgespielt wie von einem Handwerker: (a) Hochbeet mit Bank an einem
Wochenende zu zweit, (b) Geräteschuppen aus eigenem Holz mit zwei Helfern, (c) Strom und Wasser ohne Anschluss. Was dabei nicht stimmte, ist
behoben. Neu dazugekommen ist ein Fenster, das die Teile verbindet, und auf Wunsch des Leads das Teilen eines Entwurfs.

## Was neu ist

**„Dieses Wochenende“** (Werkzeuge → Planen, links im Bild). Die eine Frage am Freitagabend: Wer kommt, wie wird das Wetter, was schaffen wir,
was muss ins Auto?

- Welches Wochenende (vor und zurück), wie viele Leute (dieselbe Wahl wie in „Echt bauen“), was gebaut wird (bis zu fünf Dinge, das wichtigste
  zuerst), wie weit es ist, eigenes Holz ja oder nein.
- Ein Satz, was am Ende steht: „Am Sonntagnachmittag liegt der Boden.“ Darunter: „Nur an Wochenenden gebaut, ist der Schuppen am Wochenende
  ab 15. Mai fertig.“
- Die zwei Tage mit Uhrzeiten. Gerechnet wird mit Tageslicht, Pausen, der Vorhersage und den Wartezeiten von Beton und Farbe.
  - Regen: niemand auf dem Dach. Wände werden liegend unter Dach gebaut, Fassadenbretter vorgestrichen.
  - Frost: kein Beton, keine Farbe. Der Satz sagt, warum es wartet.
  - Sonn- und Feiertage in Thüringen: keine Säge, kein Rasenmäher. Was der stille Tag braucht, wird am Werktag davor zugeschnitten.
  - Wartet das eine, kommt das nächste Vorhaben dran, sonst eine Gartenarbeit des Monats.
- Eingeklappt darunter: Vorher klären · Einkaufen bis zum letzten offenen Ladentag, mit Preis, Gewicht und Fahrten (auch, woraus ein Fundament
  ist und wie viele Tonnen der Kies wiegt) · Eigenes Holz bereitlegen ·
  Einpacken · Wenn es regnet · Im Garten.
- **Drucken:** immer genau eine Seite A4, die Schrift passt sich an. **Nachricht an Helfer:** wann, was, Wetter, was mitbringen, fertig zum
  Verschicken. **Geschafft** (ab Samstag): schreibt Schritte, Stunden und Wetter auf eine Seite im Tagebuch, und es geht dort weiter, wo ihr
  aufgehört habt. Am Samstagabend zählt nur der Samstag, am Sonntagabend steht das nächste Wochenende da.

**Entwurf teilen** (Klick auf den Buchstaben des Entwurfs → „Teilen“). Der ganze Entwurf steckt verkleinert im Link hinter dem `#`. Diesen Teil
schickt ein Browser an keinen Server. Wer den Link öffnet, landet im Garten und bekommt den Entwurf als „Geteilt: …“ dazu, die eigenen bleiben,
wie sie sind. Eine kleine Karte sagt, was gekommen ist, mit einem Knopf zum Hindurchgehen. Derselbe Link ein zweites Mal legt nichts doppelt an.
Ist ein Entwurf zu groß für einen Link (über 8.000 Zeichen), sagt es das Fenster und verweist auf die Datei.

## Was behoben ist

| Fund | Schwere | jetzt |
|---|---|---|
| Schrauben, Schotter, Winkel, Bahnen, Farbe standen mit pauschal 8 % im Preis; beim Schuppen sind es 430 statt 100 € | 1 | je Bauart aus den Schritten gezählt (`gbau/gb_kauf.js`). Schuppen 1.470 → 1.870 €, Laube 2.670 → 3.340 €, Hochbeet 280 → 360 €, Bank 30 → 80 €, Holzdeck 820 → 1.110 € |
| Projektliste „43 Std.“, Bauheft „allein 15 Tage“ für denselben Schuppen; jedes Gerät der Versorgung „6 Std.“, auch der Rauchmelder | 1 | überall die Stunden des Werkplans (`GBPROJ.arbeit`) |
| Einkaufsliste: Holz doppelt, Türen und Stufen als „Balken 5 × 75 cm“, Spaten und Vase als Einkauf, Bahnen ohne Überlappung, ein 4-m-Brett je schmaler Leiste | 1 | bereinigt, dazu Gewicht, Fahrten mit dem Anhänger, was von daheim kommt |
| Tropfrohr oder Regner am Regenspeicher ohne Pumpe: Es kommt kein Tropfen | 1 | wird gemeldet (`vs/vs_wasser.js`) |
| „Klein, bis etwa 800 €“ schlug im Assistenten auch etwas für 2.100 € vor | 2 | was die Grenze reißt, steht hinten; seine Bautage kommen aus dem Werkplan |
| Ein Weg aus Naturstein stand mit derselben Arbeit da wie einer aus Gras: 2 Stunden für 8 m² | 1 | Stunden nach Belag (`GBPROJ.arbeit`): Gras 0,1, Rinde 0,3, Splitt 0,7, Naturstein 1,6, Holz 2 bis 2,2 je m² |
| Ein Gartenweg von 40 m braucht 14 t Schotter und Splitt und wirft 10 m³ Aushub auf. Das stand nirgends | 1 | Gewicht und Bestelltag in der Einkaufsliste, „Aushub: wohin damit?“ unter „Vorher klären“ |
| Im Einkaufszettel fehlten Bretter: Tisch und Bänke von Sitzplatz und Pergola, Kasten des Insektenhotels, Frühbeet, Sitz am Sandkasten. In der Liste standen sie mit 0 € | 1 | jedes Brett steht mit Preis da oder mit „im Preis von …“ |
| Doppelt in Liste und Preis: Kies der Kiesplätze (m² und Tonnen), Zement und Kies unter „Punktfundamente“, Blendbretter, Tisch als fertiger Satz und als Bretter | 1 | einmal; Gewicht und Inhalt stehen bei der Zeile („Punktfundamente, aus 11 Sack Zement, 1,5 t Kies“). Sitzplatz 610 → 440 € |
| Grill: Die Liste kaufte 166 Klinker, die Schritte mauerten 220. Bei der Pergola hatte nur der erste Pfosten Schlossschrauben | 2 | beide 220; zwölf Schlossschrauben M10 × 160 |
| Hochbeet: lange Seite ohne Mittelpfosten, Tomaten eine Handbreit auseinander, doppelt so viel Erde wie hineinpasst | 2 | Mittelpfosten höchstens alle 1,25 m, halber Meter, 0,8 m³ |
| Gartenbank aus fünf Querschnitten | 2 | zwei (6 × 6 und 9 × 2,8) |
| Balken „9 × 9,1 cm“ und „5 × 8,2 cm“ in der Liste | 3 | Maße, die es zu kaufen gibt |
| „Edelstahlschrauben“, „Nägel“, „Winkel“ ohne Zahl und Größe in rund 30 Schritten | 2 | Zahl und Größe stehen da (Rest siehe „Noch offen“) |
| Bauabschnitte rechneten die Kleinteile noch mit 8 %, ihre Summe passte nicht zur Liste | 2 | dieselbe Rechnung (`gb_aufbau.js`) |
| Wer hilft, muss versichert sein. Stand nirgends | 2 | „Vorher klären“ beim ersten Wochenende eines größeren Baus |
| Die Stufen der Versorgung rechneten jede Leitung mit 90 €, ob zwei Meter Kabel oder zwanzig Meter Rohr | 2 | nach Art und Länge (`vs/vs_stufen.js`) |
| Brunnenrohr, Filterrohr, Unterwasserkabel, Leitungsrohr und Wasserprobe ohne Preis: Der Brunnen war 220 € zu billig | 2 | Preise da, Brunnen 980 → 1.200 €, Zapfstelle 90 → 140 € |

## Technik

- `gg/gg_wochenende_rein.js` (GGWOREIN, rein): Kalender mit Feiertagen, Licht, Wetter aus den Stunden der Vorhersage, was ein Schritt braucht
  (`braucht`), was ihn hindert (`hindert`), die Tage (`plane`), ein Wochenende nach dem anderen (`kette`, `fertigAm`), Einkauf, Text.
- `gg/gg_wochenende_blatt.js` (GGWOBLATT, rein): Tage und Kästen als HTML, die Druckseite, `passe` verkleinert die Schrift, bis alles auf A4 steht.
- `gg/gg_wochenende.js` (GGWOCHE): das Fenster. Gemerkt in `pav-gg-woche-v1`. Kennung `ggwochenende` beim Rahmen (`GG.melde`).
- `wetter/wetter.js`: `WETTER.tage(d0, d1)` fragt die Stunden einiger Tage ab, mit derselben Regel für Testbrowser (nie eine Abfrage) und demselben
  Ersatz (`WETTER.mock`).
- `gbau/gb_kauf.js` (GBKAUF, rein): Preise und Gewichte der Kleinteile, was man hat, Fracht.
- `gg/gg_teilen_rein.js` (GGTEILREIN, rein) und `gg/gg_teilen.js` (GGTEILEN): packen mit `CompressionStream('deflate-raw')`, 64 Buchstaben, die eine
  Adresse verträgt. Beim Öffnen gelten Obergrenzen für Zeichen, entpackte Größe, Tiefe und Zahl der Dinge; nur bekannte Bauarten und Wahlen
  (`GBKAT.opts`), Texte verlieren alles, was Auszeichnung sein könnte.

## Kosten

- Nichts läuft, bevor das Fenster aufgeht. Kein Takt, kein Shader, keine Textur.
- Ein Wochenende rechnen: rund 2 ms. Bis zu einem Jahr voraus für „fertig am“: im Test 8 ms, dazu einmal je Bau rund 0,1 bis 0,3 s für Säge- und
  Einkaufsliste.
- Eine Wetterabfrage beim Öffnen, danach eine halbe Stunde lang keine.
- Ein Link der zehn fertigen Gärten hat 3.900 bis 5.000 Zeichen.

## Entscheidungen

- Beton erst ab 5 °C und nicht vor Nachtfrost, Farbe, Öl und Kleber ab 8 °C, Dach nur trocken und bei Böen unter 45 km/h.
- Feiertage für Thüringen; an ihnen gilt dieselbe Ruhe wie am Sonntag. Am 24. und 31. Dezember zählen Läden bis 14 Uhr als offen.
- „Fertig am“ rechnet ohne Regen, sonst wäre die Zahl geraten. Das steht im Satz: „wenn es trocken bleibt“.
- Wird im ersten Schritt alles zugeschnitten (Hochbeet, Bank, Insektenhotel …), liegt an diesem Tag auch das ganze Holz bereit.
- Was ein früherer Schritt schon brauchte, steht unter „Vom letzten Mal noch da?“ und nicht noch einmal auf der Einkaufsliste.
- Eigenes Holz ist vorausgewählt. Dann stehen auch Latten und Pflöcke beim eigenen Holz.
- Ein Link enthält denselben Text wie die Entwurfsdatei. So lassen sich alte Links lesen, solange sich alte Dateien lesen lassen.

## Quellen und Annahmen

- **Preise, Gewichte, Zeiten sind angenommen** (Dezember 2026). Die Websuche lieferte in dieser Nacht nur Titel ohne Auszüge, Seiten durften nicht
  geöffnet werden. Kein Preis ist gegen einen Laden geprüft.
- Aus Fachwissen, nicht nachgeschlagen: Feiertage (Thüringer Feiertagsgesetz), Schnittverbot für Hecken vom 1. März bis 30. September
  (Bundesnaturschutzgesetz § 39), Temperaturgrenzen für Beton und Farbe, Eisheilige bis 15. Mai, Gartenarbeiten der Monate für rund 375 m Höhe.
- Helfer auf privaten Baustellen (Sozialgesetzbuch VII § 2, § 129, § 192): aus Fachwissen. Dass es die Meldepflicht gibt, zeigen die Titel dieser
  Seiten (gesehen am 23.12.2026, Inhalt nicht gelesen): [Merkblatt für private Bauvorhaben](https://www.forchheim.de/fileadmin/user_upload/St%C3%A4dtebau_und_Mobilit%C3%A4t/Bauherreninfo/Merkblatt_f%C3%BCr_private_Bauvorhaben_-_Gesetzliche_Unfallversicherung_f%C3%BCr_privat_Helfende.pdf),
  [Informationen der BG BAU in Leichter Sprache](https://www.bgbau.de/fileadmin/Medien-Objekte/Medien/Broschuere_Flyer/Informationen_f%C3%BCr_private_Bau_Vorhaben_leichte_Sprache.pdf),
  [Private Helfer auf der Baustelle](https://www.deutsche-handwerks-zeitung.de/private-helfer-auf-der-baustelle-das-gilt-beim-unfallschutz-143804/).
  Die Grenze, ab der das Fenster daran erinnert (40 Stunden Arbeit am Bau), ist angenommen.
- Wetter: Open-Meteo (CC BY 4.0). Übliches Wetter: Mittelwerte 1991 bis 2020 aus `vs/vs_wetter.js`.
- Anhänger: rund 500 kg Ladung bei 750 kg zulässigem Gewicht. Ab 1,1 t Schüttgut wird Liefern empfohlen.

## Noch offen

- Preise gegen echte Läden prüfen, am besten mit Falkos Händlern vor Ort.
- „Fertig am“ kennt keine verregneten Wochenenden.
- Tisch und zwei Bänke sind mit 190 € Lärche angenommen, gleich wie groß der Tisch ist.
- Bei Schäferwagen, Rundhaus, Teehaus, Baumhaus, Fass-Sauna und Außenküche stehen einige Schrauben und Winkel noch ohne Zahl.

## Tests

- `test/unit/v25_woche.test.mjs` (26, darunter 24 zufällige Wetterlagen: kein Schritt steht je in einer Stunde, die ihn verbietet),
  `v25_praxis.test.mjs` (8), `v25_teilen.test.mjs` (7: alle zehn fertigen Gärten und jede Bauart hin und zurück, abgeschnittene und böse Links).
- `test/v25_praxis.py`: das Fenster mit der Maus bei 1280 × 631, Druckseite als PDF (eine Seite), Nachricht, Tagebuch.
- `test/v25_teilen.py`: zwei Browser, die nichts voneinander wissen; der zweite bekommt genau den Garten des ersten.
- Erwartungen geändert, weil die Preise jetzt stimmen: `natur_budget` (Beträge werden aus der Preisliste abgeleitet), `garten_listen`, `garten_heft`
  (ein Brett, das breiter ist als die Ware, zählt als zwei halbe).

## Für den Lead

- **Mischen:** ohne Konflikt in `feat/natur-v25` (6b1bca0a) und in den Stand von V25b (c4997a90, geprüft am 23.12.2026 um 09:27).
- **Preise sind gestiegen.** Wer Beträge fest in Tests oder Texte schreibt, wird rot. Bitte aus `GBLISTE.summe` oder `GBBUDGET.stufen` ableiten.
- **Für „Was ist neu?“** ein Vorschlag: „Dieses Wochenende: Wer kommt, was schafft ihr, was muss ins Auto?“ (Werkzeuge) und „Zeig deinen Garten: Link
  kopieren und verschicken“ (Klick auf den Buchstaben des Entwurfs).
- **Bitte einmal am echten Rechner ansehen:** die Druckseite im Browser von Falko und die Vorhersage. Testbrowser fragen kein Wetter ab, dort steht ein
  Ersatz.
- **Falko fragen:** Stimmen die Preise mit seinen Händlern? Baut er wirklich nur an Wochenenden? Wie viele kommen meistens (vorgewählt sind vier)?
- Bilder: `/home/claude/natur/tafel/bilder/praxis_1` bis `praxis_7`.
