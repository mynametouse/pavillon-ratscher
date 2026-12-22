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

## Schnittstelle für `hand` („Selbst Hand anlegen“) und alle, die wissen wollen, wer gerade was baut

**Wer baut was, wo, wie weit** – eine Abfrage für Zuschauen und Selbstbauen, `null`, solange niemand baut:

```js
GGTRUPP.jetzt()
// { art: 'zuschauen' | 'selbst', i, n, titel, phase, k: 0…1 des Schritts, uhr: 'Do 10:45', tag: 4,
//   leute: [{ w, id, name, ich, tut, k: 0…1, teil, mit: [w …], an: [x, y, z] | null, x, y, z, az, frei }] }
```

Standort-Meter (x Ost, y Nord, z hoch), Kompassgrad. `tut` ist die Art des Griffs (`schrauben`, `saegen`, `messen`, `wasserwaage`, `bohren`,
`holen`, `setzen`, `halten` …), sonst `geht`, `tragen`, `aufrichten`, `wartet`. `mit`: wer am selben Teil mit anfasst. `frei`: kann man um etwas
bitten. Die Reihenfolge ist die der Köpfe. Die Tabelle wird beim nächsten Aufruf überschrieben.

**Ein Platz im Trupp ist der Spieler selbst**: immer der erste Kopf (`GGTRUPP.ich()` → 0 Falko, 1 Christoph, 2 Sarah; `GGTRUPP.da()` → alle, er
zuerst). Beim Selbstbauen (`GGSCHAU.wechsle('selbst')`) steht er mit `ich: true` in der Tabelle; die Zahl der Leute ändert `GGTRUPP.setze({ n })`,
Ereignis `trupp:neu`.

**Einen eigenen Griff übernehmen** (statt Balken oder Geschicklichkeitsspiel):

```js
GGMIT.handwerk('saegen', G => { …; return true; });   // f = null: wieder abmelden
// G: { art, an: [x, y, z], n: [nx, ny] von dort zu mir, teil, dauer, i, ort: { x, y, z, az },
//      weit(k), fertig(), ab(), aus: null | f }
```

`f(G)` wird gerufen, wenn der Spieler an der Stelle E drückt. `true` heißt: ich mache das. Dann bewegt `G.weit(0…1)` die Figur und den Klang,
`G.fertig()` hakt den Griff ab (Teil sitzt, die anderen arbeiten weiter), `G.ab()` gibt ihn zurück. Geht der Spieler weg, überlässt er den Griff
den anderen (N) oder endet das Bauen, ruft das Spiel `G.aus()`. Gibt `f` nicht `true` zurück, kommt das Geschicklichkeitsspiel oder die Figur
macht es allein. Arten, die in den Plänen vorkommen: `messen`, `saegen`, `schneiden`, `bohren`, `schrauben`, `haemmern`, `wasserwaage`, `graben`,
`schaufeln`, `stampfen`, `mischen`, `giessen`, `abziehen`, `streichen`, `klopfen`, `halten`, `schauen`.

Mehr braucht es nicht: Wege, Tragen, Setzen, Leute, die mithelfen oder das Nächste holen, macht `gg_mitbau.js` weiter wie bisher.

## Tests

`viz3/test/unit/natur_trupp.test.mjs` (Modell, Zeitplan, Baustelle mit 1 bis 6 Leuten), `viz3/test/natur_trupp.py`.
Ansehen ohne Browser: `node tools/werkbank/skizze_bild.mjs schau x="(SCHAU.leute(1), SCHAU.lade('laube', {}), SCHAU.reihe(9, 8, 4))"`.
