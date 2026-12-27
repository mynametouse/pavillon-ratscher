# Paket F: Meine Gärten, Datei, Link

Ordner `viz3/src/grund/ablage/`. Probe-Seite: `…/planer/probe/teilen.html`. Tests: `viz3/test/unit/planer_teilen_*.test.mjs`, `viz3/test/planer_teilen.py`.

## Aufruf

```js
import { GAERTEN } from '../src/grund/ablage/gaerten.js';
import { ABLAGE } from '../src/grund/ablage/ablage.js';
GAERTEN.baue(el, { neu() { /* Schritt 1: Wo? */ }, oeffne(paket) { /* in 3D zeigen */ } }); // Beispiele aus 'beispiele/' neben der Seite, sonst { beispiele: '../beispiele/' }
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
- `raeum(ausser)` löscht nur Räume, deren Inhalt im Regal liegt (was dort noch fehlt, wird vorher gesichert), und keinen, der in einem anderen Fenster offen ist (`navigator.locks`).
- **Schlüssel zu Diensten** (`RAUM.nie`: Token, `ki-…`, `ms-…`, `gh-…`, `netz-…`) kommen weder ins Paket noch aus einer fremden Datei herein. Ein Test vergleicht mit allen `secret: true` im Programm.
- `ABLAGE.WICHTIG`: die Namen, die den Garten ausmachen. Nur wenn sich davon etwas ändert, zählt es als Änderung („zuletzt geändert“, frühere Stände); alles andere wird still mitgespeichert. Eine neue Sorte Planungsdaten gehört auf diese Liste.
- **Auf der Startseite erst speichern, dann wechseln:** `oeffne: async p => { await ABLAGE.schreib(p); location.href = 'garten.html?g=' + p.id; }`. Beispiele liegen vorher noch nicht im Regal.

## Aufbau

| Datei | Was |
|---|---|
| `ablage.js` | `ABLAGE`: Datenbank `gp-gaerten` (`karten` für die Liste, `pakete`, `staende`), Papierkorb für 30 Tage, Ersatz im Arbeitsspeicher |
| `ablage_riss.js` | `RISS.svg(paket)`: kleiner Lageplan als SVG-Text, maßstäblich, nur Zahlen; `RISS.bild(svg)` für `<img src>` |
| `raum.js` | `RAUM`: was das Programm je Garten aufhebt, ins Paket und zurück |
| `teilen.js` | `TEILEN`: Datei hin und zurück, Reinigung von allem, was von Fremden kommt |
| `gaerten.js`, `gaerten_stil.js` | `GAERTEN`: die Startseite |

- **Frühere Stände:** höchstens fünf je Garten. Einer entsteht, wenn seit dem letzten zehn Minuten geplant wurde oder ein anderes Fenster dazwischen geschrieben hat. Beim Ausdünnen bleiben die, die für ihr Alter am weitesten auseinanderliegen: So reichen fünf
  von eben bis vor einigen Tagen.
- **Voll:** erst geht der Papierkorb, dann alle Stände bis auf den jüngsten je Garten, dann kommt die Meldung. Was der Browser nicht nimmt, bleibt für diesen Besuch da und wird beim nächsten Schreiben nachgeholt (`ABLAGE.nachholen()`).
- **Datei** `<Name>.garten.json`: das Paket selbst als lesbarer Text, eine Zeile je Ding. Mehrere Gärten: `{ v: 1, art: 'gaerten', gaerten: […] }`.

## Fallen

- Ein privates Fenster lässt sich nicht sicher erkennen: In Chrome und Safari geht die Datenbank dort, sie ist nur nach dem Schließen weg. Gemeldet wird nur, wenn der Browser das Speichern verweigert.
- Texte aus Paketen nie als HTML einsetzen. `TEILEN.sauber` nimmt fremden Texten zwar `<`, `>` und unsichtbare Zeichen und lässt bei `link`, `url`, `href` nur `http(s)` durch, eigene Pakete laufen aber nicht darüber.
- Das Programm vertraut dem, was in seinem Speicher steht. Darum wird `entwurf.lager` aus fremden Dateien auseinandergenommen und strenger gereinigt (auch keine Anführungszeichen). Fremdes nie an `TEILEN` vorbei in einen Raum schreiben.
