# Paket F: Meine Gärten, Datei, Link

Ordner `viz3/src/grund/ablage/`. Probe-Seite: `…/planer/probe/teilen.html`. Tests: `viz3/test/unit/planer_teilen_*.test.mjs`, `viz3/test/planer_teilen.py`, der ganze Weg bis zum Freund `viz3/test/planer_teilen_3d.py` (braucht die Bilder und Modelle der Website).

## Aufruf

```js
import { GAERTEN } from '../src/grund/ablage/gaerten.js';
import { ABLAGE } from '../src/grund/ablage/ablage.js';
GAERTEN.baue(el, { neu() { /* Schritt 1: Wo? */ }, oeffne(paket) { /* in 3D zeigen */ } }); // Beispiele aus 'beispiele/' neben der Seite, sonst { beispiele: '../beispiele/' }
// Ein Link …/planer/#garten=1.… wird auf dieser Seite von selbst gezeigt und geht bei „Garten öffnen“ an oeffne
await ABLAGE.schreib(paket); // nach jeder Änderung; ein neuer Garten bekommt dabei seinen Namen im Regal (paket.id)
```

`schreib` darf oft gerufen werden: Es prüft mit `GRUND.lies`, überspringt Unverändertes und fasst Wartendes zusammen. Antwort `{ ok, id, grund, text }`, `text` ist der Satz für den Nutzer.
**Wer das Paket bei jedem Speichern neu zusammensetzt, übernimmt `id` aus der Antwort.** `GAERTEN` übergibt an `oeffne` immer Pakete mit eigener `id`, auch bei den Beispielen: Sie bleiben, wie sie sind, geplant wird in einer Kopie.

## Die 3D-Seite: ein Raum je Garten (`RAUM`)

Das Programm hält alles über `SAVE` in `localStorage`. Jeder Garten hat dort seinen Raum `gp-<id>-…`, und `paket.entwurf` ist dessen Abzug, Wort für Wort: `{ v: 1, stand, lager: { 'gbau-v1': '…', … } }`.

```js
import { RAUM } from '../src/grund/ablage/raum.js';
const p = await ABLAGE.lies(id); // null: gibt es hier nicht → zurück zur Startseite
window.PAV_RAUM = 'gp-' + id;
if (RAUM.vor(p).grund === 'voll') { await RAUM.raeum(id); RAUM.vor(p); } // vor dem Programmstart
// … das Programm starten; nach jeder Änderung und beim Verlassen (pagehide, visibilitychange):
await ABLAGE.schreib({ ...p, entwurf: RAUM.nach(id) });
```

- `vor` schreibt nur, wenn das Paket neuer ist als der Raum. Wurde das Fenster geschlossen, bevor `schreib` fertig war, gilt also der Raum, und nichts geht verloren. Ein zurückgeholter Stand (`ABLAGE.stand`) ist immer neuer.
- **Schnell verlassen:** Der Browser beendet eine Seite, bevor das Regal geschrieben hat. `RAUM.heim()` holt nach, was in den Räumen neuer ist; „Meine Gärten“ ruft es selbst auf, bevor es etwas zeigt.
- **Teilen aus der 3D-Ansicht:** `TEILFENSTER.zeig({ ...p, entwurf: RAUM.nach(id) || p.entwurf })` (`teilen_fenster.js`) öffnet dasselbe Fenster mit Link und Datei über jeder Seite, mit eigenem Aussehen.
- `raeum(ausser)` löscht nur Räume, deren Inhalt im Regal liegt (was dort noch fehlt, wird vorher gesichert), und keinen, der in einem anderen Fenster offen ist (`navigator.locks`).
- **Schlüssel zu Diensten** (`RAUM.nie`: Token, `ki-…`, `ms-…`, `gh-…`, `netz-…`) kommen weder ins Paket noch aus einer fremden Datei herein. Ein Test vergleicht mit allen `secret: true` im Programm.
- `ABLAGE.WICHTIG`: die Namen, die den Garten ausmachen. Nur wenn sich davon etwas ändert, zählt es als Änderung („zuletzt geändert“, frühere Stände); alles andere wird still mitgespeichert. Eine neue Sorte Planungsdaten gehört auf diese Liste.
- **Auf der Startseite erst speichern, dann wechseln:** `oeffne: async p => { await ABLAGE.schreib(p); location.href = 'garten.html?g=' + p.id; }`. Beispiele liegen vorher noch nicht im Regal.

## Der Link

`TEILEN.alsLink(paket, { basis }) → { link, laenge, passt, weggelassen: [Sätze] }`, `TEILEN.ausLink(location.hash) → null | { paket | null, fehler, hinweise }`. Alles steht hinter dem `#`, diesen Teil schickt kein Browser an einen Server.

1. **Einfacher sagen** (`teilen_schlank.js`): sieben Stufen von fein bis grob. Auf dem Grundstück bleibt alles auf den Zentimeter; Nachbarn auf 10 bis 20 cm, das Gelände auf 1 bis 12 cm. Die ersten drei Stufen sieht niemand. Erst wenn auch die dritte über 8 000 Zeichen hat, fällt
   weg, was weiter als 90, 60, 30 m entfernt ist, zuletzt die Nachbarschaft; `weggelassen` sagt es. Vom Entwurf gehen nur die Namen aus `ABLAGE.WICHTIG` mit. Zweimal geteilt gibt denselben Link.
2. **Packen** (`teilen_packen.js`): jede Ja-Nein-Frage wird aus sechs Blickwinkeln geraten, geschrieben wird nur die Überraschung. Anfangs kennt das Verfahren einen Mustergarten (`teilen_vorrat.js`). Rund 2,3-mal kleiner als mit dem Packer des Browsers.
3. Größen: die Beispiele 1 700 bis 2 900 Zeichen (seit 28.12.2026 stehen bei ihren Nachbarn 40 bis 70 Bäume, das macht rund 300 aus), erfundene Gärten mit 90 Häusern und großem Plan rund 6 200. Gewählt wird die feinste Stufe unter 1 900 Zeichen (passt fast überall), sonst unter 4 000, sonst unter 8 000.
4. Gemessen am 27.12.2026 mit echten Daten an acht öffentlichen Orten, noch ohne Entwurf (Pakete von 99 bis 280 kB): 5 700 bis 7 700 Zeichen, bei sechs Orten fehlt nichts Sichtbares. Nur in dichten Altstädten fällt etwas weg: in Weimar (224 Häuser) alles jenseits von 90 m, in Rothenburg (309 Häuser) alles
   jenseits von 60 m. Am meisten kosten Häuser (ein Viertel), Wege, Flächen und das Gelände.
   Neu messen: `node viz3/extra/planer-teilen/messen.mjs garten.json … [--link]` (eine Zeile je Paket, Zeichen je Stufe und je Teil), oder `planer_teilen_netz` für einen Push in `viz3/extra/planer-teilen/tests.txt` eintragen: Der Test fragt die echten Dienste, die Zahlen stehen als Hinweise „Links …“ am Lauf.

- **Verschickte Links gelten für immer.** `teilen_vorrat.js` und alles in `teilen_packen.js`, was Bytes ändert, bleiben, wie sie sind; `planer_teilen_alt.test.mjs` hält drei Links Buchstabe für Buchstabe fest. Besser geht nur als zweite Fassung daneben (`#garten=2.…`). Frei ändern darf man
  `SCHLANK.mach`: Es entscheidet nur, was hineinkommt.
- Neue Felder im Paket gehen ohne Zutun mit. Sind es viele Zahlen, gehören sie in `SCHLANK.mach` gerundet.

## Aufbau

| Datei | Was |
|---|---|
| `ablage.js` | `ABLAGE`: Datenbank `gp-gaerten` (`karten` für die Liste, `pakete`, `staende`), Papierkorb für 30 Tage, Ersatz im Arbeitsspeicher |
| `ablage_riss.js` | `RISS.svg(paket)`: kleiner Lageplan als SVG-Text, maßstäblich, nur Zahlen; `RISS.bild(svg)` für `<img src>` |
| `riss_plan.js`, `riss_merken.js` | Das Geplante für die Karte: Der 3D-Garten legt Umrisse und Kronen als Zahlen in seinen Raum (`riss-v1`), `RISS.svg` zeichnet sie |
| `raum.js` | `RAUM`: was das Programm je Garten aufhebt, ins Paket und zurück |
| `teilen.js` | `TEILEN`: Datei und Link hin und zurück, Reinigung von allem, was von Fremden kommt |
| `teilen_schlank.js`, `teilen_packen.js`, `teilen_vorrat.js` | `SCHLANK`, `PACKEN`, `VORRAT`: der Garten im Link, siehe oben |
| `teilen_fenster.js`, `gaerten_fenster.js` | `TEILFENSTER`: „… teilen“ mit Link und Datei. `GPFENSTER`: Fenster und Meldezeile für jede Seite |
| `gaerten.js`, `gaerten_stil.js` | `GAERTEN`: die Startseite, auch der empfangene Garten |
| `ablage_muster.js` | `MUSTER`: erfundene Gärten jeder Größe für Tests |

- **Was geplant ist, steht auf der Karte:** Die kleine Seite kennt die Bibliothek des Programms nicht. Darum schreibt der 3D-Garten 2,5 s nach jeder Änderung `{"v":1,"L":[["beet",x,y,…],["baum",x,y,d]]}` (`naht_teilen.py`; Arten: `RISS.ARTEN`, höchstens
  14 000 Zeichen). Es zählt nicht als Änderung am Garten und reist nicht im Link mit; beim Freund entsteht es beim ersten Öffnen neu. Eine neue Art von Fläche oder Ding kommt in die Tabellen oben in `riss_plan.js`, sonst ist sie ein braunes Rechteck.
- **Frühere Stände:** höchstens fünf je Garten. Einer entsteht, wenn seit dem letzten zehn Minuten geplant wurde oder ein anderes Fenster dazwischen geschrieben hat. Beim Ausdünnen bleiben die, die für ihr Alter am weitesten auseinanderliegen: So reichen fünf
  von eben bis vor einigen Tagen.
- **Voll:** erst geht der Papierkorb, dann alle Stände bis auf den jüngsten je Garten, dann kommt die Meldung. Was der Browser nicht nimmt, bleibt für diesen Besuch da und wird beim nächsten Schreiben nachgeholt (`ABLAGE.nachholen()`).
- **Wiedererkennen:** `ABLAGE.habe(paket)` findet einen Garten auch, wenn seitdem darin geplant wurde (`von` auf der Karte), und den eigenen am eigenen Link (`ABLAGE.merke`). Deshalb gibt ein zweiter Klick auf denselben Link keinen zweiten Garten.
- **Datei** `<Name>.garten.json`: das Paket selbst als lesbarer Text, eine Zeile je Ding. Mehrere Gärten: `{ v: 1, art: 'gaerten', gaerten: […] }`.

## Texte des anderen Gartens

Das große Programm spricht an rund 250 Stellen von Falkos Garten: Namen, Häuser, Ort, Baumschule, Bauamt, Thüringer Recht, „ihr“ und „euer“. `viz3/planer/naht_worte.py` macht daraus beim Bauen allgemeine Sätze, auch im Menü der Seite und in den Pflanzendaten beim Einlesen. Ändert sich ein Satz in `viz3/src`, hält das Bauen an und nennt die Zeile.
`viz3/test/planer_worte.py` sucht, was übrig ist: erst in den gebauten Dateien (2 s, `planer_worte:dateien`), dann öffnet es wie ein Besucher jedes Regal, jedes Ding, jede Pflanze, jedes Werkzeug, alle Listen, Menü und Einführung (80 s). Erlaubtes steht mit Grund oben im Test.

- **Angenommen, nicht gewusst:** Schneelastzone 2 und Windzone 1 (gerechnet für die Höhe des Grundstücks, mindestens 400 m), lehmiger Boden mit pH 6, Grenzabstände nach Thüringer Recht. Die Sätze sagen es dazu. Richtig wird es erst mit Werten je Ort (`RECHT`, Klima).

## Bilder auf den Karten

Fertige Gärten, Stile, Ecken, Lichterketten und das Willkommen zeigten Fotos aus Falkos Garten. Jetzt sind es 111 eigene, aufgenommen im Programm selbst, in den drei erfundenen Gärten: `viz3/planer/beispiele/bilder/` (480 × 288, WebP, zusammen gut 3 MB; auf der Seite `…/planer/beispiele/bilder/`). Welche Karte welches Bild zeigt, steht in `viz3/planer/naht_bilder.py`.

- **Neu aufnehmen** (nötig, wenn sich Gärten, Häuser oder Landschaft deutlich ändern; 6 Minuten, ohne GitHub): `bash viz3/planer/bauen.sh viz3/dist/planer`, dann `bash tools/browser_lock.sh python3 tools/planer/bilder.py`, einzelne mit `--nur ecke-teich,abendgarten`. Vorher muss die Website ganz in `viz3/dist` liegen, sonst stehen Bäume ohne Nadeln im Bild; das Werkzeug meldet jede fehlende Datei. Danach `out/planer-bilder/blatt.jpg` ansehen.
- **Gefällt ein Bild nicht:** `--nur stil-wald --in hang` nimmt es zum Vergleich in einem anderen Garten auf; der bessere kommt oben im Werkzeug in `WO`.
- Bilder einzelner Dinge kommen weiter von der Website, sie zeigen nur das Ding auf Gras. Die Dinge am Bach und „Bestand“ haben dort Falkos Bach und Häuser im Bild: Ihre Karten zeigen im Planer die Zeichnung (`FREMD`).
- Geprüft wird mit `viz3/test/unit/planer_bilder.test.mjs` (jede Karte hat ihr Bild, keines ist übrig, klein genug) und `planer_worte` (kein Bild des anderen Gartens steht irgendwo in der Seite).

## Der Weg zurück in den anderen Garten (`ZURUECK`)

Falko startet den Planer auch aus dem Menü seines Gartens: `…/planer/?von=ratscher` (`docs/planer/von-falko.md` auf `src`, F1 und F4). Ab dann ist sein Garten die erste Karte in „Meine Gärten“ (Bild `../modus/garten.jpg` von der Hauptadresse, keine Kopie; ein Klick öffnet `../?modus=garten`), und im Menü (☰) des 3D-Gartens steht „Zurück zu Falkos Garten“.
`ablage/zurueck.js` merkt es sich in diesem Browser (`localStorage`, `gp-von`) und nimmt den Zusatz gleich aus der Adresse, damit kein kopierter Link und kein Lesezeichen ihn weitergibt: Freunde lesen davon nirgends etwas. Test: `planer_zurueck`.

## Fallen

- Ein privates Fenster lässt sich nicht sicher erkennen: In Chrome und Safari geht die Datenbank dort, sie ist nur nach dem Schließen weg. Gemeldet wird nur, wenn der Browser das Speichern verweigert.
- Texte aus Paketen nie als HTML einsetzen. `TEILEN.sauber` nimmt fremden Texten zwar `<`, `>` und unsichtbare Zeichen und lässt bei `link`, `url`, `href` nur `http(s)` durch, eigene Pakete laufen aber nicht darüber.
- Das Programm vertraut dem, was in seinem Speicher steht. Darum wird `entwurf.lager` aus fremden Dateien auseinandergenommen und strenger gereinigt (auch keine Anführungszeichen). Fremdes nie an `TEILEN` vorbei in einen Raum schreiben.
