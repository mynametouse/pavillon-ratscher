# Wie viele bauen mit – ein bis sechs Leute auf der Baustelle (Branch `feat/natur-trupp`)

Falko, 22.12.2026, 23:04: „… ich möchte zum Beispiel auch einstellen können, wie viele Personen mitbauen. 1 Person, 2, 3, 4 noch mehr Optionen
haben beim Bauen.“ Auftrag: `docs/plans/auftraege/natur-gemeinsam.md`, Thema `trupp`. Grundlage: `echt-bauen.md`, `garten-werkplan.md`.

## Was neu ist

- **Eine Reihe kleiner Köpfe** (Falko, Christoph, Sarah, Ronald, dazu ein Helfer und eine Helferin ohne Vorbild): ein Klick auf den dritten Kopf,
  und drei bauen. Sie steht im Abschnitt „Echt bauen“ der Eigenschaften, auf der Karte beim Zuschauen und beim Selbstbauen. Darunter genau eine
  Zeile, was das für diesen Bau heißt: „Zu zweit etwa 12 Tage“. Zeigt man auf einen anderen Kopf, steht dort, was der hieße; der ganze Satz („Am
  Samstagvormittag steht das Gerippe“) ist der Hinweis an der Zeile.
- **Die Zahl ändert, was man sieht**, auch mitten im Film und beim Selbstbauen:
  - *Allein*: eins nach dem anderen. Große Platten trägt man hochkant an der Seite, lange schwere Hölzer zieht man mit einem Ende auf dem Boden,
    Klobiges schiebt man auf Rundhölzern. Eine Pfette kommt mit einem Ende auf den Pfosten, in eine Gabel aus zwei angeschraubten Brettchen, dann
    geht man hinüber und hebt das andere. Eine Wand geht in zwei Anläufen hoch: die Stützen schon an den liegenden Rahmen geschraubt, auf zwei
    Böcke, umgreifen, hochdrücken; unten hält eine Anschlaglatte. Wo der Plan keine Stützen hat, hält eine Schraubzwinge.
  - *Zu zweit*: Langes und Schweres zu zweit, die Wand ebenfalls mit Absetzen auf den Böcken. Dann hält einer sie fest, bis die Stützen
    angenagelt sind – eine Wand steht nie von selbst.
  - *Ab drei* läuft vieles zugleich, zu viert steht die Wand in einem Zug.
  - *Wer gerade nichts zu tun hat*, hält das Arbeitsgerüst fest, sägt zu, was als Nächstes kommt, zeichnet es am Stapel an – oder zeigt den
    beiden mit dem langen Brett, wie weit noch, und hebt den Daumen.
- **Sie arbeiten zusammen**: Wer zu zweit etwas aufhebt, schaut den anderen an und nickt, dann heben beide. Vor der Wand zählt einer an. Zwei mit
  einem Balken bleiben an seinen Enden und drehen ihn um die Ecke. Wer im Weg stünde, wartet kurz oder tritt beiseite; am Stapel ist immer nur einer.
- **Lasten liegen nirgends in der Luft**: Ein Bündel Dielen kommt erst auf die Lagerhölzer und wird dann Brett für Brett an seinen Platz
  geschoben; was noch auf der Schulter liegt, geht mit dem Körper in die Knie. Vor einem Fass oder einer Bank steht man, nicht darin. Wasser läuft
  ein, statt getragen zu werden.
- **Das Werkzeug liegt in der Hand**, vom Griff an den Gürtel bis zurück dorthin, und bleibt darin auf dem Weg vom einen Nagel zum nächsten. Unten
  am Boden rutscht man auf den Knien weiter, statt für jede Schraube aufzustehen.
- **Pausen**: ein paarmal im Bau stehen alle am Tisch, trinken aus Bechern und sehen einander an; zwischendurch ein Schluck aus der Flasche oder
  der Ärmel über die Stirn.
- **Die Baustelle ist gemäht**: Solange gebaut wird, ist die Wiese zwei Meter um den Bau und um die Stapel kurz (3 bis 5 cm statt bis zu einem
  Meter), auch auf den Wegen dazwischen – bei einer Laube zusammen rund 16 × 17 m. Unter Kies, Platten und Teich wächst gar nichts, sonst stünden
  Halme hindurch. Danach steht alles wieder wie vorher; Falkos eigener Rasen wird nicht wirklich gemäht.
- **Die Karte des Schritts** sagt, wann er dran ist (Do 9:55), wie lange er mit diesen Leuten dauert, und was zu tun ist, wo Hände fehlen – oder
  wer im Weg steht, wenn es zu viele sind. In der Leiste läuft die Uhr der Baustelle mit („Tag 4 · Do 10:45“).
- **Das Bauheft** rechnet mit den gewählten Leuten: auf dem Titel „Zu viert etwa 9 Tage, allein 21, zu zweit 12“, ein Blatt „Mit wie vielen?“ mit
  Balken für einen bis sechs und der Tabelle „Dafür fehlt allein eine Hand“ (Schritt, wie viele, was man tut, wenn niemand da ist), Zeiten je Schritt.

## Technik

| Datei | Was |
|---|---|
| `gbau/gb_trupp.js` (GBTRUPP, rein) | Arbeit je Schritt in Personenminuten, wie viele zugleich Platz haben, wie viele Hände das schwerste Teil braucht, Ratschlag (`rat`), Zeitplan mit Pausen, Sonntag, Wartezeit; `vergleich(W)` (1–6 Leute), `alsText(W)` („Allein etwa 21 Tage, zu zweit 12 …“), `hilfe(W)` (was allein nicht geht) |
| `gg/gg_schau_trupp.js` (GGTRUPP) | die Wahl (Speicher `pav-trupp-v1`), der Zeitplan eines Plans, die Reihe mit ihrer Zeile (`zeile(W)`), nur die Zeile (`kurz(W)`), `jetzt()`, Ereignis `trupp:neu` |
| `gg/gg_schau_rein.js` | sechs Leute (`LEUTE`), `P.da` = wer da ist, `trupp(n, ich)`, `besetze(P, da)`, `P.rast` = vor welchen Schritten Pause ist |
| `gg/gg_schau_buch.js` | das Drehbuch mit jeder Zahl: Tragarten `seite`, `zieh`, `schieb`; `setzeInZwei` und `gabel`; `hub` (Wand in zwei Anläufen), `hefte` (Stützen am liegenden Rahmen), `lassLos`/`HALTER` (jemand hält); `nebenher`; `nacheinander`, `platz` und `freiAb` (ein Platz, eine Zeit); `reibung`/`gleich` (den anderen vorlassen); `paarWege`; `leben` (Zeichen), `rast`, `inDerHand` (Werkzeug bleibt, Rutschen); `entzerrer` (tritt rechtzeitig beiseite); `stosse` (Bündel ablegen), `klobig` |
| `gg/gg_schau_kern.js` | nur wer da ist, wird geladen und gezeigt; `B.besetze(da)`; Böcke, Latten, Zwingen, Gabeln (`D.hilfen`) |
| `gg/gg_hand.js` | `behalte(an)` (Werkzeug bleibt in der Hand), `senkt()` (wie weit Schulter und Brust unten sind: das Bündel geht mit), `o.film` (im Zeitraffer ist der Körper rechtzeitig da) |
| `gg/gg_hand_gesten.js` | trinken (Flasche, Becher), einweisen, halt, Daumen, Stirn – als Griffe neben denen in `gg_hand_griffe.js` |
| `gg/gg_hand_dabei.js` (GGDABEI) | das Werkzeug geht mit der Hand, wenn der Körper noch unterwegs ist, und bleibt zwischen zwei Stellen darin |
| `gg/gg_schau_mahd.js` (GGMAHD) | die gemähte Fläche: Umriss um Bau (2 m) und Stapel (0,8 m), an der Grundstücksgrenze abgeschnitten; trägt sich für die Dauer in `window.SITE_KLASSE` ein (Art 17, „Sportrasen“), `bewuchs/bw_karte.js` zeichnet danach |
| `gg/gg_mitbau.js` | `GGMIT.leute(da)`: jemand kommt oder geht, Fertiges bleibt fertig; `GGMIT.handwerk` (unten) |
| `gbau/gb_heft.js`, `gb_heft_seiten.js`, `gg/gg_heft.js` | Titel, Blatt „Mit wie vielen?“, Zeiten für die gewählten Leute |

**Das Modell:** Die Minuten eines Schritts gelten für den Trupp des Werkplans; zwei bis vier Leute leisten davon das 1,7- bis 2,2-Fache einer
Person, der Rest hält, schaut, wartet. Jede weitere Hand bringt etwas weniger (0,95 · 0,78 · 0,66 · 0,52 · 0,44), höchstens so viele, wie an den
Stellen des Schritts und auf der Fläche Platz haben; wer keinen Platz hat, bereitet das Nächste vor. Fehlende Hände kosten Zeit (Stütze, zweiter
Anlauf). 25 kg trägt einer, 60 kg zwei, 95 kg drei; alles über 3 m zwei. **Alles angenommen**, so steht es auch da.

**Niemand steht im anderen:** Das Drehbuch kennt für jeden Platz, von wann bis wann dort jemand arbeitet, und sucht Wege und Plätze danach aus; wer
zu früh käme, wartet, bevor er losgeht. Was übrig bleibt, räumt `entzerrer` ab: Er geht den Schritt einmal in Zehntelsekunden durch und lässt
Gehende und Wartende rechtzeitig beiseitetreten, nie schneller, als man geht.

## Schnittstelle für `hand` („Selbst Hand anlegen“) und alle, die wissen wollen, wer gerade was baut

**Wer baut was, wo, wie weit** – eine Abfrage für Zuschauen und Selbstbauen, `null`, solange niemand baut:

```js
GGTRUPP.jetzt()
// { art: 'zuschauen' | 'selbst', i, n, titel, phase, k: 0…1 des Schritts, uhr: 'Do 10:45', tag: 4,
//   leute: [{ w, id, name, ich, tut, k: 0…1, teil, mit: [w …], an: [x, y, z] | null, x, y, z, az, frei }] }
```

Standort-Meter (x Ost, y Nord, z hoch), Kompassgrad. `tut` ist die Art des Griffs (`schrauben`, `saegen`, `messen`, `wasserwaage`, `bohren`,
`holen`, `setzen`, `halten` …), sonst `geht`, `tragen`, `aufrichten`, `wartet`; zwischendurch `trinken`, `winken`, `daumen`, `stirn` (dann ist
`an` null und er ist frei). `mit`: wer am selben Teil mit anfasst. `frei`: kann man um etwas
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

## Kosten

- Rechnen: das Drehbuch eines Schritts braucht mit einem oder zwei Leuten im Mittel rund 30 ms, mit vieren rund 50 ms (Node, ein Kern dieses
  Rechners, Gartenlaube, 44 Schritte); es wird einmal je Schritt im Voraus gerechnet. `entzerrer` noch einmal so viel, in Scheiben von 3 ms je Bild
  für den nächsten Schritt.
- Zeichnen: keine neuen Lichter, keine neuen Schattenkarten. Je Helfer eine Figur wie die vier bisherigen, geladen erst, wenn man ihn wählt. Werkzeug,
  Flasche und Becher sind nur zu sehen, solange sie in der Hand sind; Böcke, Zwinge und Gabel je ein Zeichenaufruf, nur in ihrem Schritt.
- Mähen: nichts Neues zu zeichnen; die Karte des Bewuchses wird beim Start und am Ende ohnehin neu gerechnet (3 ms je Bild).
- Laden: keine neuen Dateien (die zwei Helfer sind Figuren, die es auf der Straße schon gibt).

## Noch offen

- Geht zu sechst ein Balken durch jemanden hindurch, dann sind das noch rund 20 von 765 Filmsekunden (zu viert 10, zu zweit 3), meist im Zeitraffer.
- Leichte Gestelle aus Latten (Schnurböcke, Pfostenstützen) trägt man noch so, dass ihre offene Seite um den Körper liegt.
- Zwischen den Streben eines Pfostens steht man manchmal so nah, dass eine Latte die Hüfte streift.
- Beim Selbstbauen heben die anderen wie bisher; Gabel, Ablegen des Bündels und Pausen gibt es nur beim Zuschauen.
- Keine Handy-Arbeit an der Kopfreihe.

## Tests

- `viz3/test/unit/natur_trupp.test.mjs`: Modell, Zeitplan, Baustelle mit 1 bis 6 Leuten, jeder Griff hörbar, niemand im anderen (mit Grenzwerten).
- `viz3/test/unit/natur_trupp_helfen.test.mjs`: Wand halten, Gabel, Werkzeug in der Hand, Dielen ablegen, Fass und Wasser, Pause und Zeichen, der
  Satz mit den Tagen.
- `viz3/test/unit/natur_trupp_mit.test.mjs`: Selbstbauen mit jeder Zahl, `GGTRUPP.jetzt()`, `GGMIT.handwerk`.
- `viz3/test/unit/natur_trupp_baustelle.test.mjs`: gemäht um Bau und Stapel, nicht über die Grenze, die Liste des Bewuchses danach wie vorher.
- `viz3/test/natur_trupp.py`: Bedienung, eine Zeile unter den Köpfen, Zeigen auf einen Kopf, Wiese gemäht und danach wieder da, Platten ohne Gras.
- `viz3/test/natur_trupp_bilder.py`: Bildfolgen zum Ansehen, Hände am Werkzeug auch zwischen den Bildern, das Heftblatt. Beide im Garten von
  heute: `?gg=1&lage=echt&bauphase=0`, am freiesten Platz des Grundstücks.
- Geändert: `garten_hand.test.mjs` erwartete genau die Griffe des Vertrags; dazu kommen jetzt trinken, winken, halt, daumen und stirn.
- Ansehen ohne Browser: `node tools/werkbank/skizze_bild.mjs schau x="(SCHAU.leute(1), SCHAU.lade('laube', {}), SCHAU.reihe(9, 8, 4))"`; nah an
  einer Person und nur ein Stück des Films: `SCHAU.reihe(9, 12, 4, { von: 19, bis: 24, wer: 0 })`; Hände und Füße messen: `SCHAU.mess(8, 9)`.

## Für den Lead

- `gg_schau_spiel.js`: die Schritte der Leute klingen nach dem Boden, sobald `klang` dabei ist (`window.KLANG.schrittBei`), sonst wie bisher nach Gras.
  Dieselben Zeilen stehen schon in `feat/natur-zusammen`.
- `nur` (nur Rasen und Wiese werden gemäht, keine Beete) wirkt erst mit der Zeile von `natur-jahre` in `bw_karte.js`; bis dahin schützt die
  Grundstücksgrenze Straße und Nachbarn, Wege und Häuser lässt der Bewuchs ohnehin frei.
- Kleine Haken außerhalb der eigenen Dateien, mit `// natur-trupp` markiert: `gg/gg_werkzeug.js` (Flasche, Becher), `gg/gg_heft.js`, `gbau/gb_heft.js`,
  `gbau/gb_heft_seiten.js`, `gg/gg_schau_ton.js`, `gg/gg_schau_ui.js`, `gg/gg_schau_rein.js`, `shell/css/gg_schau.css`, `src/modules.txt`,
  `tools/werkbank/schau.js`, `tools/werkbank/hand.js`.
- `hand` baut auf der Schnittstelle oben auf; geändert hat sich daran seit dem ersten Stand nur, dass `an` bei Zeichen und beim Trinken null ist.
