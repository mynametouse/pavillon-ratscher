# Garten gestalten – der Arbeitsplatz des Gartenmodus (feat/garten-rahmen, ab V20l)

> Der Arbeitsplatz heißt seit V26 überall **„Garten planen“**, wie auf der Startseite ([v26-praxis.md](v26-praxis.md)).

Falko, 3.12.2026: der Gartenmodus „hat wesentlich mehr Potenzial … Sowohl zur Inspiration, aber auch … zur detaillierten Planung. Und
dafür … muss die Bedienung einfacher werden … es muss einfach enorm nützlich werden und praktisch.“ Plan und Reihenfolge:
`docs/plans/plan_garten_gestalten.md`; Aufträge der Hilfs-Agenten: `docs/plans/auftraege/garten-*.md`.

Diese Seite beschreibt den **Rahmen** (Stufe A1): ein Arbeitsplatz statt fünf Werkzeugen. Die weiteren Teile (Anfassen in jeder
Ansicht, Kameraflug, Platz-Finder, Maße, Ideen, Modelle, Aufbau …) haben eigene Seiten `docs/features/garten-<thema>.md`.

## Bedienung

- **Oben die Leiste:** Menü (☰) · Entwürfe **A B C** (bis H) – ein Klick wechselt, ein Klick auf den gezeigten öffnet „benennen,
  kopieren, leeren“ · **ein Rückgängig / Wiederholen für alles** (Bauten und Pflanzen in der Reihenfolge, in der sie kamen;
  Strg+Z, Strg+Y) · Uhr des Gartens · **Kosten des ganzen Plans** (gekauft · mit eigenem Holz) · **Hinweise des Beraters** (grün:
  keine; gelb: Hinweise; rot: Warnungen – das Fenster listet sie, ein Klick zeigt, worum es geht; seit V65 zählt für sich, was nur gut zu
  wissen ist, etwa „Mit Pfahl pflanzen“: „✓ 4 Tipps“, `GPRULES.RAT`, `GBREGELN.RAT`) · **Plan & Listen** (Maßplan,
  Holz- und Materialliste, Pflanzliste, Einkaufsliste; was im Plan steht; Entwürfe im Vergleich) · Beenden.
- **Links die Bibliothek** – ein Katalog für alles: Fertige Ecken (die sechs Vorlagen) · Bauten · Ausstattung · Flächen & Wege ·
  Hecken & Zäune · Pflanzen (nach Schicht, dazu die Gilden) · Bestand (der Pavillon und die Gebäude von heute). Jede Karte: Bild,
  Name, Größe · grober Preis. **Suche** über alle Regale (Taste **B**; Enter nimmt den ersten Treffer). Der Pfeil klappt sie weg.
- **Setzen:** Karte anklicken (sie ist „gewählt“, unten steht, was nun passiert) → im **Plan** an die Stelle klicken. Ein Bau ist
  danach ausgewählt; eine Pflanze bleibt gewählt, jeder weitere Klick setzt noch eine (Esc beendet). **Zu Fuß:** „Hier setzen“ in der
  Zeile unten, die Taste **E** oder ein Klick ins Bild stellen es ein paar Schritte vor dich.
- **Rechts die Eigenschaften** – nur wenn etwas ausgewählt ist:
  - *Bau:* Maße, Kopie, Löschen, Ansehen / Hingehen / Im Plan; Größe, Drehen, Dach, Fassade, Farbe, „eingerichtet“; unter **Mehr
    einstellen** Maße in Zahlen, First, Neigung, Deckung, Tür, Fenster, Veranda, Fundament, Lage; Kosten; was der Berater dazu sagt.
  - *Pflanze:* Größe jetzt und ausgewachsen, Zustand, Pflanzjahr − / +, Lage, Hinweise, „Was diese Pflanze braucht“.
  - *Pavillon:* Bauphase mit Regler und Abschnitten (Heute … Fertig), Variante, Fassade, Einrichtung, Hineinschauen.
  - *Gebäude von heute:* bleibt, wie es ist (Falko: „bis auf die Bauten, die bereits fest sind in der Ausgangslage“); Ansehen, bei
    Bungalow und Holzhaus „Einrichten“.
- **Unten der Hebel:** **Plan · Vogelblick · Zu Fuß** (Taste **Tab**, Umschalt+Tab zurück). Der Plan merkt sich Ausschnitt und Zoom,
  der Gang seinen Standort; ein zweiter Klick auf „Plan“ oder „Vogelblick“ zeigt wieder den ganzen Garten. Mit einer Auswahl zeigt der
  Vogelblick sie, „Zu Fuß“ stellt dich davor.
- **Im Plan** ist der Bestand anklickbar, aber nicht mehr versehentlich verschiebbar (Ziehen bewegt den Plan).
- **Tasten:** Tab Ansicht · B Suche · Esc (kleines Fenster zu → Gewähltes loslassen → Auswahl aufheben → Menü) · Entf löscht ·
  R / Umschalt+R dreht · Strg+Z / Strg+Y · Strg+D Kopie. Zu Fuß gehen WASD, Leertaste, C/X/Z, E und Q wie im Spiel; die übrigen
  Spieltasten (Tagebuch, Inventar, Karte …) tun im Modus nichts. Zu Fuß gibt **Esc die Maus frei** (für Bibliothek und
  Eigenschaften) – erst das nächste Esc öffnet das Menü.
- **In Feldern (V66b):** Wird ein Fenster neu gezeichnet, während man darin schreibt, bleibt das Feld mit Wort und Schreibmarke stehen (`gg_rahmen.js` `fill`, `schreibt`,
  `schreibWeiter`). Was schon übernommen ist, gibt die Tasten wieder her. Tab führt ins nächste Maß. Ein Buchstabe in einem Zahlenfeld ist eine Taste des Gartens (R dreht).
- **Was geplant ist, steht in jeder Ansicht im Garten** (Bauten wie bisher, geplante Pflanzen jetzt auch ohne den Schalter „im
  Garten“) und bleibt nach „Beenden“ stehen.
- **Alte Fenster:** `?gartenalt=1`. Auf schmalen Bildschirmen (unter 900 × 500) bleiben vorerst die alten Fenster – das
  Telefon-Layout kommt später (Falko: Laptop zuerst).

## Aufbau

| Datei | Inhalt |
|---|---|
| `viz3/src/gg/gg_rahmen.js` | `GG`: die Teile der Seite (`#ggtop`, `#ggbib`, `#ggeig`, `#ggwerk`, `#gghin`, `#gghebel`, `#ggpop`), eine Auswahl und ein „gewählt“ über `GBAU` und `GPLAN`, die Ansichten, der eine Verlauf, Entwürfe, Summen, Tasten, die Aktion „hier setzen“, der Haken der Draufsicht, die Warteschlange `window.GGQ` |
| `viz3/src/gg/gg_bibliothek.js` | die Regale des Rahmens, Karten, Suche; Bilder aus `GBBILD.url(art, id)`, sonst die Zeichnungen des alten Katalogs und Silhouetten je Pflanzenschicht |
| `viz3/src/gg/gg_eigenschaften.js` | die Abschnitte für Bau (aus `GBAU.selParts`), Pflanze (`GPLAN.info`), Pavillon (`GBPAV`), Bestand |
| `viz3/shell/css/gestalten.css` | Aussehen; die Klassen `.gg-*` auch für die Teile anderer Module |

Der Rahmen sitzt **auf** den Steuerungen, die es gibt, und ersetzt nur deren Leiste und Fenster (`body[data-gg="1"]` blendet
`#gbbar`, `#gbau`, `#gplan`, `#hudtr` aus):

- `GBAU` (`gbau/gb_modus.js`) – neu: Entwürfe A–H mit Namen und ihren geplanten Pflanzen (`draftNew`, `draftName`, `draftUsed`,
  `draftClear`, `ALLE`), `redo`, `clear`, `selParts(it)` (die Eigenschaften in benannten Stücken – eine Quelle für altes Fenster und
  neuen Arbeitsplatz), `onClick`/`onChange` nach außen, Ereignisse `gbau:schritt`, `gbau:entwurf` (zu `gbau:auswahl`, `gbau:arm`,
  `gbau:ansicht`, `gbau:zieht`, `gbau:geaendert`, `gbau:modus`). Seine Tasten ruhen unter `body[data-gg]`.
- `GPLAN` (`gplan/gplan.js`) – neu: `open({ still: true })` (der Planer arbeitet in jeder Ansicht ohne sein Fenster; die Pflanzen
  folgen dann dem Monat des Gartens, nicht dem Schatten-Regler), `redo`, `plannedGet`/`plannedSet`/`plannedClear`, `info(i)`,
  `setYear(i, d)`, `LCOL`, Ereignisse `gplan:schritt`, `gplan:auswahl`, `gplan:arm`, `gplan:geaendert`. Seine Tasten ruhen unter
  `body[data-gg]`.
- Gespeichert wird wie bisher in `pav-gbau-v1` (dazu `entw.namen`, `entw.rest[k].pfl`) und `pav-gplan-v1`. Kein neuer Schlüssel.

Der Rahmen ist an für Menschen am Schreibtisch; **aus** mit `?gartenalt=1`, auf schmalen Bildschirmen und unter Testautomatik
(`navigator.webdriver`) – dort an mit `?gg` (die Tests der alten Fenster laufen unverändert).

## Der Vertrag für andere Module (`window.GGQ`)

Nie den Rahmen importieren – anmelden über die Warteschlange (wird beim Start geleert und bei jedem späteren `push` sofort bedient):

```js
(window.GGQ = window.GGQ || []).push(GG => {
  GG.werkzeug({ id: 'zonen', name: 'Platz-Finder', order: 30, an: () => on, schalte: v => set(v) });
});
```

- `GG.on` · `GG.sel` → `{ art, id } | null` (`'bau'`: Id in `GBAU.state.items`; `'pflanze'`: Index in `GPLAN.state.items`;
  `'bestand'`: Schlüssel eines Gebäudes; `'pavillon'`; `'moebel'`) · `GG.waehle(art, id)` / `GG.waehle(null)` · `GG.zeig(art, id)`
  (wählen und in den Blick holen).
- `GG.arm(art, id)` / `GG.arm(null)` · `GG.armiert` · `GG.armName()` – `'bau'` (Typ oder `'v:<vorlage>'`), `'pflanze'`, `'gilde'`,
  eigene Arten (`'moebel'` …) merkt sich nur der Rahmen.
- `GG.ansicht('plan' | 'vogel' | 'fuss', { x, y, yaw, r, ganz })` (über `GGANSICHT.geh`, wenn es das gibt) · `GG.ansichtNow()` ·
  `GG.planRahmen()` (der ganze Garten im freien Teil des Plans) · `GG.schau(x, y, z, r, el, az)` (Vogelblick) · `GG.bestand(key)`.
- `GG.bibliothek.regal({ id, name, order, art, eintraege: () => [...], kopf: () => html, klick: target => {} })` – ein Eintrag:
  `{ id, name, bild, zeile, text, klick, art, gruppe, such, an, sel }`: `bild` eine Adresse **oder** SVG-Text (beginnt mit `<`);
  ohne `klick` wählt die Karte `{ art, id }` zum Setzen; `gruppe` eine kleine Überschrift im Regal; `such` weitere Suchwörter;
  hervorgehoben bei `an()` oder wenn `sel: [art, id]` ausgewählt ist. `GG.bibliothek.zeige(id)`, `.suche()`.
  `wort: () => text` (V56, „Gärten“): was es zu den Karten zu sagen gibt, eine leise Zeile ohne Kasten direkt darüber, damit die Bilder oben beginnen.
- `GG.eigenschaften.teil({ id, order, fuer: sel => bool, html: sel => string, klick: (target, sel, e) => {}, eingabe: (target,
  sel, e) => {}, live: (target, sel, e) => {} })` – `eingabe` bei `change`, `live` bei `input` (ein Regler, der gezogen wird, behält
  sein Element).
- `GG.leiste.knopf({ id, order, html, klick, an })` · `GG.werkzeug({ id, name, order, an, schalte, ansichten })` ·
  `GG.taste(key, fn, { ansicht, wenn, strg })` (`fn` gibt `true` zurück, wenn sie die Taste genommen hat) · `GG.hinweis(text | null)`
  · `GG.neu()`.
- `GG.verlauf.schritt({ name, zurueck, vor })` (eigener Zustand im einen Verlauf) · `GG.verlauf.gruppe(name, fn)` (mehrere
  Änderungen über `GBAU`/`GPLAN` als ein Schritt) · `GG.entwurf.neu(name, { items, pflanzen })` → Schlüssel oder `null` ·
  `GG.entwurf.zeige(k)`.
- Hilfen: `GG.ic(name, px)` (Zeichen), `GG.esc`, `GG.eur`, `GG.de`, `GG.summe()`, `GG.hinweise()`, `GG.el` (die Teile der Seite).
- Ereignisse: `gg:modus { on }`, `gg:auswahl { art, id }`, `gg:arm { art, id }`, `gg:ansicht { v }`.
- Klassen: `.gg-pan`, `.gg-chip` (`.sm`, `.on`, `.ok`, `.warn`, `.bad`), `.gg-btn` (`.sm`, `.pri`, `.acc`), `.gg-sq`, `.gg-mono`,
  `.gg-row`, `.gg-note` (`.ok`, `.warn`), `.gg-grid`, `.gg-card`, `.gg-key`, `.gg-akt`, `.gg-leise`, `.gg-fein`; Farben
  `--gg-ok…`, `--gg-warn…`, `--gg-bad…`, `--gg-sel`, `--gg-feld` (hell und dunkel).
- Vergeben: Tab, B, Esc, Entf, R, Strg+Z/Y/D beim Rahmen; 1–8, Q, Alt, Mausrad zu Fuß (`griff`), V (`ansicht`), M (`masse`).

## Tests

- `viz3/test/garten_rahmen.py` (`extra/garten-rahmen/tests.txt`): der Arbeitsplatz mit echter Maus und Tasten – setzen, ändern,
  Pflanzen, ein Verlauf, Ansichten, zu Fuß, Bestand, Pavillon, Entwürfe, kleine Fenster, Suche, der Vertrag, Beenden, `?gartenalt=1`.
  Bilder in `out/garten_rahmen/`.
- Die Tests der alten Fenster (`gartenbau`, `gartenplaner`, `modus`) laufen unverändert ohne `?gg`.

## Offen

- Anfassen im Vogelblick und zu Fuß (Vorschau, Schnellleiste), Kameraflug, Vorher | Nachher – `griff`, `ansicht`.
- Bilder der Karten aus dem Modell (`bilder`); Platz-Finder, Maße und Einrasten (`zonen`, `masse`); Ideen (`ideen`).
- Telefon-Layout; die Draufsicht dreht den langen Garten noch nicht quer.

**V66b online seit 31.12.2026, 01:45** (35a1b3c76): Prüfpaket 52871022029, Prüfen 52871022048, Feature 52868826729 (zehn Gruppen grün, „garten_klar“ rot: kannte die Worte von V65 noch nicht) und 52870982693 (nachgezogen, grün).
