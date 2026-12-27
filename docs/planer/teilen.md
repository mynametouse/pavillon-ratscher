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

## Aufbau

| Datei | Was |
|---|---|
| `ablage.js` | `ABLAGE`: Datenbank `gp-gaerten` (`karten` für die Liste, `pakete`, `staende`), Papierkorb für 30 Tage, Ersatz im Arbeitsspeicher |
| `ablage_riss.js` | `RISS.svg(paket)`: kleiner Lageplan als SVG-Text, maßstäblich, nur Zahlen; `RISS.bild(svg)` für `<img src>` |
| `teilen.js` | `TEILEN`: Datei hin und zurück, Reinigung von allem, was von Fremden kommt |
| `gaerten.js`, `gaerten_stil.js` | `GAERTEN`: die Startseite |

- **Frühere Stände:** höchstens fünf je Garten. Einer entsteht, wenn seit dem letzten zehn Minuten geplant wurde oder ein anderes Fenster dazwischen geschrieben hat. Beim Ausdünnen bleiben die, die für ihr Alter am weitesten auseinanderliegen: So reichen fünf
  von eben bis vor einigen Tagen.
- **Voll:** erst geht der Papierkorb, dann alle Stände bis auf den jüngsten je Garten, dann kommt die Meldung. Was der Browser nicht nimmt, bleibt für diesen Besuch da und wird beim nächsten Schreiben nachgeholt (`ABLAGE.nachholen()`).
- **Datei** `<Name>.garten.json`: das Paket selbst als lesbarer Text, eine Zeile je Ding. Mehrere Gärten: `{ v: 1, art: 'gaerten', gaerten: […] }`.

## Fallen

- Ein privates Fenster lässt sich nicht sicher erkennen: In Chrome und Safari geht die Datenbank dort, sie ist nur nach dem Schließen weg. Gemeldet wird nur, wenn der Browser das Speichern verweigert.
- Texte aus Paketen nie als HTML einsetzen. `TEILEN.sauber` nimmt fremden Texten zwar `<`, `>` und unsichtbare Zeichen und lässt bei `link`, `url`, `href` nur `http(s)` durch, eigene Pakete laufen aber nicht darüber.
