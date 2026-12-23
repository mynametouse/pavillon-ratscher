# V26 Praxis: Zehn Werkzeuge statt zwanzig

Zweig `feat/natur-praxis`. Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen.“ Im Fenster „Werkzeuge“ standen zwanzig Einträge, was blüht gab es
dreimal, Musik viermal, und jedes Fenster hatte eine andere Kopfzeile. Neu ist nichts, es ist nur zusammengelegt.

## Alt → neu

| Bisher | Jetzt |
|---|---|
| Vorher \| Nachher · Luftbild | **Vergleichen:** Entwurf · Heute · Luftbild (Taste V wechselt wie immer) |
| Rundgang · Jahre · Jahr | **Zeitraffer:** Ein Tag · Jahre (seit V27; in V26 zwei Werkzeuge) |
| – | **Waldgarten:** Miteinander · Essen · Tiere · Aufbau (neu in V27: [v27-fenster.md](v27-fenster.md)) |
| Verweilen · Musik · Gäste | **Genießen:** Hinsetzen · Musik · Gäste |
| Messen | **Messen** |
| Sonnenkarte · Platz-Finder · Laufwege | **Sonne und Platz:** Sonne · Platz · Laufwege |
| Blühkalender · Gartenkalender (in „Plan & Listen“) · Ernten | **Gartenjahr:** Blüte · Arbeiten · Ernte |
| Dieses Wochenende · Projekte · Tagebuch | **Bauen:** Wochenende · Projekte · Tagebuch |
| Pflege · Versorgung | **Pflege und Technik:** Pflege · Versorgung |
| Fertigung | **Fertigung** |

- **Ein Klick bleibt ein Klick.** In „Werkzeuge“ stehen unter jedem Werkzeug seine Teile als kleine Knöpfe. Ein Klick auf den Namen öffnet den Teil, den man zuletzt gesehen hat.
- **Eine Kopfzeile für alle Fenster:** Name, Reiter, ×. Ein Klick auf einen Reiter wechselt zum Nachbarn am selben Platz, in derselben Größe. Pfeiltasten gehen auch, Esc schließt.
  Größer sind nur das Tagebuch (ganzer Bildschirm) und das Luftbild (seine Regler).
- **Was blüht, steht einmal:** in „Gartenjahr“. Das schmale Band in „Pflege und Ernte in zehn Jahren“ und der Kalender in „Plan & Listen“ sind weg; dort führt ein Knopf hin.
- **„Arbeiten“** zeigt je Monat, was rund um den Garten ansteht (aus „Dieses Wochenende“) und was die geplanten Pflanzen brauchen (der bisherige Gartenkalender).
- **Eine Musik:** Radio, Plattenspieler im Zimmer, Tischradio der Gäste und „Musik“ in „Werkzeuge“ schalten dieselbe.
- **Unter dem Bild** steht nur noch, was an ist und kein eigenes Fenster hat: „Garten von heute ×“, „Messen ×“, „Musik ×“ …
- **Ein Name:** „Garten planen“ steht auf der Startseite und in der Leiste (dort hieß es „Garten gestalten“), „Tagebuch“ statt „Bautagebuch“, „Rückgängig“ statt „Zurücknehmen“.

## Technik

- `gg/gg_ordnung.js`: `WERKZEUG` (die zehn), `REITER` (die Teile mit ihren alten Kennungen und Suchwörtern), `GGORD.kopf(id, zu, dazu)` und `GGORD.reiter(id)` für die Kopfzeile.
- `gg/gg_reiter.js` (GGREITER): `GG.tue(id)` fragt zuerst hier. Ein Werkzeug mit Teilen öffnet den letzten Reiter (`pav-gg-reiter-v1`), von den Reitern eines Werkzeugs ist einer
  offen. „Entwurf“, „Heute“ und „Platz“ haben kein eigenes Fenster und bekommen eine Zeile oben im Bild (`#ggreiter`).
- `gg/gg_arbeiten.js` (GGARBEITEN): das Blatt „Arbeiten“ aus `GGWOREIN.GARTEN` und `GPKALENDER.monat`.
- `shell/css/gg_reiter.css`: Kopfzeile, gemeinsame Plätze und Größen.
- **Alles Alte zeigt weiter hin:** `GG.tue('bluete')`, `GG.tue('vorher')`, `GG.tue('wochenende')` …, `data-w`/`data-knopf` in „Werkzeuge“, und die Suche kennt alle alten Wörter
  („Blühkalender“, „Platz-Finder“, „Bautagebuch“ …). Dazu kommen `GG.tue('gartenjahr')`, `'bauen'`, `'platz'`, `'vergleichen'`, `'geniessen'`, `'technik'`.
- **Wer ein neues Werkzeug anmeldet:** `GG.werkzeug({ id, … })` wie bisher, dazu eine Zeile in `REITER` (oder `WERKZEUG`) und `GGORD.kopf(id, …)` als erste Zeile des Fensters. Ohne
  Eintrag steht es am Ende der dritten Spalte unter seinem eigenen Namen und, solange es an ist, unter dem Bild.

## Tests

- `test/unit/v26_werkzeuge.test.mjs`: höchstens zehn, kein Name zweimal, jeder alte Name führt irgendwohin, die Suche findet ihn, eine Kopfzeile, kein Text nennt ein Fenster, das es
  nicht mehr gibt.
- `test/v26_werkzeuge.py`: mit der Maus durch alle Reiter bei 1280 × 631, Platz und Größe gleich, Esc, letzter Reiter, Taste V, Suche.
- Angepasst, weil sich der Ort geändert hat: `garten_kalender` (Reiter statt Liste), `natur_menue:fenster` und `garten_listen` („Projekte“ steht links, neben „Plan & Listen“),
  `natur_ordnung`, `natur_jahre`, `natur_ernte`, `garten_klar`, `garten_rahmen`, `garten_sonne`, `garten_zonen_gg`, `v25_praxis` (Namen, Knöpfe der Teile, Kopfzeile).

## Offen

- Wer „Gartenjahr“ aus dem Plan öffnet, sieht für „Blüte“ den Garten von oben (im Plan blüht nichts) und fliegt beim Wechsel zu „Arbeiten“ zurück in den Plan, wie bisher beim Schließen.
