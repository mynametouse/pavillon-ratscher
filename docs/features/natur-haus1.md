# Natürlich gestalten: Bungalow, Gewächshaus und Waschhaus von heute (feat/natur-haus1, 22./23.12.2026)

Falko, 22.12.2026: „beim Bungalow vorne … da gibt es irgendwie so einen Querbalken unter dem Giebel, der macht so keinen Sinn, der muss da weg …
Dieser Querbalken von einem Giebelende zum anderen unterhalb, den gibt es nicht.“ – „prüfe auch, was physisch Sinn macht, was nicht Sinn macht“ –
„dass du dich bitte um Details kümmerst, ja, also wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude herum“.

Dateien: `garden/bungalow.js`, `garden/greenhouse.js`, `garden/washhouse.js`, `garden/details_haus1.js`. Alles gilt heute (Bauphase 0) und in
allen späteren Phasen, außer wo es dabeisteht.

## Der Querbalken ist weg

- Unter dem Vordergiebel läuft nichts mehr von Seite zu Seite. Das weiße Brett in 1,72–1,88 m Höhe hing an nichts und trug nichts.
- **Was das Vordach jetzt trägt:** die Firstpfette (10 × 16 cm) und die beiden Wandpfetten (10 × 12 cm) laufen aus dem Haus heraus bis zum
  Ortgang. Darauf liegen zwei Sparrenpaare (6 × 10 cm), eins davon direkt hinter dem Ortgangbrett, darauf Bretter längs, darauf die Schindeln.
  Pfosten braucht es für 1,25 m nicht, also stehen keine da (auf den Fotos vom 26.10.2026 auch nicht).
- Von unten sieht man jetzt Holz statt der Rückseite der Schindeln: am Vordach, am Hintergiebel und unter den Traufen (mit Sparrenköpfen).
- Ortgang: Brett, darüber eine schmale Deckleiste vor der Schindelkante, obenauf ein Streifen Zinkblech. Auf dem First liegen Firstkappen.

## Was nicht stimmen konnte und jetzt stimmt

| Wo | Was war | Was ist |
|---|---|---|
| Bungalow, Hintergiebel | der linke Fensterladen lag auf der Hintertür, sie ging nicht auf | ein breiter Laden auf der freien Seite |
| Bungalow, Fensterläden | Platten mit aufgemalten Strichen, zwei steckten 2 cm in den Eckbrettern | Rahmen mit schrägen Lamellen an Bändern, neben den Eckbrettern |
| Bungalow, Hintergiebel Ost | das Ortgangbrett lief 45 cm über das Dach hinaus in die Luft | es endet am Anbaudach |
| Bungalow, kurze Osttraufe | das Endbrett stand 12 cm über die Schindeln | es folgt der Dachschräge |
| Bungalow, Giebeldreiecke | die Bretter liefen verschmiert quer | sie laufen senkrecht weiter wie die der Wand darunter |
| Anbau, Dach | die Seitenbretter standen außen 8 cm über das Dach | sie folgen dem Gefälle |
| Anbau, Rinne | offene Enden, waagerecht; das Fallrohr endete heute 1 m hoch in der Luft (die Tonne ist erst geplant) | Rinnenböden, 2 cm Gefälle zum Rohr, Schellen; heute läuft es bis über eine Steinplatte, später in die Tonne wie bisher |
| Schleppdach | die Innenseite hing frei, die Pfosten gingen durch die Pfette und standen im Gras | Latte an der Wand, sieben Sparren, Bretter, Pfette auf den Pfosten, Kopfbänder, Steine unter den Pfosten |
| Schleppdach, Gerümpel | Fensterflügel und Bretter standen 10–20 cm vor der Wand im Leeren, die Bretter vor einem Fenster | sie lehnen an; die Bretter stehen, wo kein Fenster ist |
| Ofenrohr | eine waagerechte Platte steckte halb im Dach | ein Blech in der Dachschräge mit Kragen |
| Brennholzstapel | das Deckbrett steckte unter der obersten Reihe | es liegt auf den höchsten Scheiten, zwei Steine darauf |
| Wandfuß | Schalung und Betonplatte stießen offen aneinander | ein Sockelbrett, von dem das Wasser abtropft |

## Technik

- `garden/bungalow.js` `H.dach(…)`: das ganze Dachholz entsteht mit den Dachüberständen `u` – schneidet ein Entwurf den Überstand zurück
  (`HUELLE.baue`), sind Pfetten und Sparren entsprechend kürzer. `ZR(y)` ist die Dachebene, alles Holz hängt darunter.
- Die Anbau-Planung (`gbau/gb_passung*.js`) misst den Giebel am Modell; vor dem Vordergiebel ist jetzt bis unter die Sparren frei.

## Geänderte Tests

- `test/unit/garten_passung.test.mjs`: am Vordergiebel hing der Balken in 1,72 m Höhe im Weg; jetzt sind die Sparren das Tiefste (2,45 m, 1,5 m
  neben dem First). Ein Satteldach passt dort weiterhin nicht: die Lampe neben der Tür hängt im Weg.
- `test/unit/daten/haeuser_heute.json` (Hülle des Bungalows aus dem Modell) und `test/unit/fixtures/garten_bauten.json` (Prüfsumme der Teile):
  neu aus dem Modell gelesen, nur die Zeilen dieser drei Gebäude.

## Tests

- `viz3/test/natur_haus1.py` (Bilder in `out/natur_haus1/`), dazu `garten`, `garten_anbau`, `garten_huelle` (`viz3/extra/natur-haus1/tests.txt`).
