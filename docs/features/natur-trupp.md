# Wie viele bauen mit – ein bis sechs Leute auf der Baustelle (Branch `feat/natur-trupp`)

Falko, 22.12.2026, 23:04: „… ich möchte zum Beispiel auch einstellen können, wie viele Personen mitbauen. 1 Person, 2, 3, 4 noch mehr Optionen
haben beim Bauen.“ Auftrag: `docs/plans/auftraege/natur-gemeinsam.md`, Thema `trupp`. Grundlage: `echt-bauen.md`, `garten-werkplan.md`.

## Was neu ist

- **Eine Reihe kleiner Köpfe** (Falko, Christoph, Sarah, Ronald, dazu ein Helfer und eine Helferin ohne Vorbild): ein Klick auf den dritten Kopf,
  und drei bauen. Sie steht im Abschnitt „Echt bauen“ der Eigenschaften, auf der Karte beim Zuschauen und beim Selbstbauen. Daneben, was das für
  genau diesen Bau heißt: „Zu zweit in 12 Tagen fertig. Am Samstagvormittag steht das Gerippe.“
- **Die Zahl ändert, was man sieht**, auch mitten im Film und beim Selbstbauen:
  - *Allein*: eins nach dem anderen. Große Platten trägt man hochkant an der Seite, lange schwere Hölzer zieht man mit einem Ende auf dem Boden,
    Klobiges schiebt man auf Rundhölzern. Eine Pfette kommt mit einem Ende auf den Pfosten, dann geht man hinüber und hebt das andere. Eine Wand
    geht in zwei Anläufen hoch: auf zwei Böcke, umgreifen, hochdrücken; unten hält eine Anschlaglatte.
  - *Zu zweit*: Langes und Schweres zu zweit, die Wand ebenfalls mit Absetzen auf den Böcken.
  - *Ab drei* läuft vieles zugleich, zu viert steht die Wand in einem Zug.
  - *Wer gerade nichts zu tun hat*, hält das Arbeitsgerüst fest, sägt zu, was als Nächstes kommt, oder zeichnet es am Stapel an.
- **Die Karte des Schritts** sagt, wann er dran ist (Do 9:55), wie lange er mit diesen Leuten dauert, und was zu tun ist, wo Hände fehlen – oder
  wer im Weg steht, wenn es zu viele sind. In der Leiste läuft die Uhr der Baustelle mit („Tag 4 · Do 10:45“).

## Technik

| Datei | Was |
|---|---|
| `gbau/gb_trupp.js` (GBTRUPP, rein) | Arbeit je Schritt in Personenminuten, wie viele zugleich Platz haben, wie viele Hände das schwerste Teil braucht, Ratschlag, Zeitplan mit Pausen, Sonntag, Wartezeit |
| `gg/gg_schau_trupp.js` (GGTRUPP) | die Wahl (Speicher `pav-trupp-v1`), der Zeitplan eines Plans, Reihe und Satz, Ereignis `trupp:neu` |
| `gg/gg_schau_rein.js` | sechs Leute (`LEUTE`), `P.da` = wer da ist, `trupp(n, ich)`, `besetze(P, da)` |
| `gg/gg_schau_buch.js` | das Drehbuch mit jeder Zahl: neue Tragarten `seite`, `zieh`, `schieb`; `setzeInZwei`; `hub` (Wand in zwei Anläufen); `nebenher` (Arbeit nebenbei); `D.hilfen` (Böcke, Anschlaglatte) |
| `gg/gg_schau_kern.js` | nur wer da ist, wird geladen und gezeigt; `B.besetze(da)`, `B.hilfen(t)` |
| `gg/gg_mitbau.js` | `GGMIT.leute(da)`: jemand kommt oder geht, Fertiges bleibt fertig |

**Das Modell:** Die Minuten eines Schritts gelten für den Trupp des Werkplans; zwei bis vier Leute leisten davon das 1,7- bis 2,2-Fache einer
Person, der Rest hält, schaut, wartet. Jede weitere Hand bringt etwas weniger (0,95 · 0,78 · 0,66 · 0,52 · 0,44), höchstens so viele, wie an den
Stellen des Schritts und auf der Fläche Platz haben; wer keinen Platz hat, bereitet das Nächste vor. Fehlende Hände kosten Zeit (Stütze, zweiter
Anlauf). 25 kg trägt einer, 60 kg zwei, 95 kg drei; alles über 3 m zwei. **Alles angenommen**, so steht es auch da.

## Tests

`viz3/test/unit/natur_trupp.test.mjs` (Modell, Zeitplan, Baustelle mit 1 bis 6 Leuten), `viz3/test/natur_trupp.py`.
Ansehen ohne Browser: `node tools/werkbank/skizze_bild.mjs schau x="(SCHAU.leute(1), SCHAU.lade('laube', {}), SCHAU.reihe(9, 8, 4))"`.
