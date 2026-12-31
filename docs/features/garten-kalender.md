# Gartenkalender im „Plan & Listen“-Fenster (Zweig `qwen/gartenkalender`, Auftrag A-2026-12-11-004)

> Seit V26 unter „Werkzeuge“: **Gartenjahr: Arbeiten**, nicht mehr in „Plan & Listen“ ([v26-praxis.md](v26-praxis.md)).

Der Garten-Arbeitsplatz (GG, `?modus=garten&gg=1`) zeigt im Fenster „Plan & Listen“ neben den Listen den Gartenkalender: für jeden
der zwölf Monate, was nach den Daten der Pflanzen des Plans fällig ist – **Pflanzen** (ungepflanzte in ihrer Pflanzzeit), **Pflegen**
(Pflege-Sätze mit Zeitangabe), **Ernten** (gepflanzte, alt genug, im Erntefenster), **Frostschutz** (Oktober/November: nicht
einjährige mit Frosthärte über −15 °C). Die Monate sind Chips, der Gartenmonat voreingestellt; leere Gruppen entfallen, ein leerer
Monat sagt „In diesem Monat ist nichts zu tun.“. Drucken kommt in einem eigenen Auftrag.

## Im eigenen Kalender (31.12.2026)

Oben rechts im Blatt „Arbeiten“ steht **„In meinen Kalender“**: eine Datei `gartenjahr.ics` mit einem Eintrag je Monat, in dem etwas zu tun ist – ganztägig am ersten Samstag, mit Erinnerung um neun, jedes Jahr wieder.
Darin steht dasselbe wie im Blatt: rund um den Garten, pflegen, ernten, vor Frost schützen. Gepflanzt wird nur einmal, darum hat „Pflanzzeit im …“ einen eigenen Eintrag ohne Wiederholung.
Noch einmal gespeichert ersetzt die Datei die alten Einträge (gleiche `UID` je Garten und Monat). Rein: `gplan/gp_kalender_datei.js` (`GPKALDATEI`), Test `unit/gp_kalender_datei.test.mjs`.

## Regeln (reines Modul `viz3/src/gplan/gp_kalender.js`, Export `GPKALENDER`)

- `GPKALENDER.monat(eintraege, m)` rein (kein window/DOM/three), Einträge wie `GPLAN.entries()`; ungültiger Monat → leere Listen.
- **Pflegen**: nur Sätze mit Zeitangabe, unverändert zitiert. Zeitwörter zählen am **Wortanfang** („Winterschnitt“, „in den ersten
  Wintern“), nicht in fremden Wörtern – „Maibeere“ ist ein Obstname, kein Monat. „nach der Blüte/Ernte“ (auch „Nach der …“ am
  Satzanfang) → der Monat nach dem Ende von `p.bluete.monate` bzw. `p.ernte.monate`. Sätze ohne Zeit fallen weg, nichts wird erfunden.
- **Ernten**: `planted`, `age ≥ GPMODEL.bearingAge(p)` (Fruchtbarkeitsalter nach Form), Monat in `p.ernte.monate`.
- **Pflanzen** mit `n > 1` werden zusammengefasst („Apfel ‚Topaz‘ ×2“), Zeilen nach Namen sortiert.

## Anzeige (`viz3/src/gg/gg_rahmen.js`)

`kalender()` im „listen“-Zweig, nur wenn der Plan Pflanzen hat; Monats-Chips mit `data-kalmon` und `aria-pressed`, Auswahl in `G.kalM`
(lokal, nicht persistiert – kein neuer `pav-*`-Speicher-Schlüssel); Gruppen als `h5`+`ul` mit `esc()`; Stile `.gg-kal` in
`viz3/shell/css/gestalten.css`; `modules.txt`: `gplan/gp_kalender.js`.

## Prüfung

- Ohne Browser: `node --test viz3/test/unit/gp_kalender.test.mjs` (Monate, Jahresgrenze, Wortanfang, „Nach der Blüte/Ernte“,
  Erntealter, Frostschutz, Guards) und `bash tools/check.sh`.
- Mit Browser: `bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve garten_kalender` (drei Pflanzen – Apfel,
  Tomate, Hainbuche –, Mai und Oktober anklicken, Texte prüfen, Juli leer; Bilder `out/garten_kalender/`).
- Daten: 137 Pflanzen, davon 76 mit Pflege-Sätzen, die eine Zeit nennen (bis 22.12.2026 waren es 109 und 60; eine einfache Substring-Zählung
  ergab damals 55 – „Maibeere“ zählt zu Unrecht, satzanfängliches „Nach der Blüte“ zu Unrecht nicht).

**V67 online seit 31.12.2026, 19:49** (e3fe40036): Prüfpaket 53014619852, Prüfen 53014619902, Feature 53014579100 und 53018567337.
