# Ganze Gärten als Ideen (Branch `feat/garten-ideen`)

Falko, 3.12.2026: „gerne auch weitere Inspirationen mit Gesamtgarten-Eindrücken, bitte auch eine Funktion einbauen, die neue Inspirationen
generiert, bis auf die Bauten, die bereits fest sind in der Ausgangslage, die erstmal so bleiben.“ Angeklickt: **nach Regeln plus Wunsch
in Worten (KI)**; es bleibt **nur der Bestand von heute** stehen (die alte Blechgarage steht auf der Platte, der Pavillon nicht).
Auftrag: `docs/plans/auftraege/garten-ideen.md`, gemeinsamer Teil `garten-gemeinsam.md`.

## Stand (3.12.2026)

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Standort heute (`site0`) als Fixture, Ideen-Geber für **Wellness** und **Selbstversorger**, Skizze, Unit-Tests, Browser-Test | gepusht; Unit-Tests grün (9, in `tools/check.sh`); der Browser-Test läuft zuerst bei GitHub |
| 2 | alle sechs Themen, Mischungen, ausgesuchte Gärten | in Arbeit |
| 3 | Regal „Ideen“ der Bibliothek, Wunsch in Worten (Stichwörter, mit Schlüssel KI) | offen |

## Was es tut

Ein Aufruf baut um die Gebäude von heute einen ganzen Garten – Sauna, Lauben, Beete, Teich, Wege, Hecken, Obstbäume –, jeder Aufruf
(jeder `seed`) einen anderen. `GBIDEEN.erzeuge({ site, db, thema | themen, dichte, seed, muss, ohne, stil, zeit })` gibt
`{ name, text, thema, seed, dichte, phase: 0, stil, items: [{ typ, x, y, az, o, st }], pflanzen: [{ id, x, y, st }], kosten: { alles, eigen },
hinweise: [{ k, text }], stuecke, weg, … }` – `items` sind Katalog-Dinge wie in `GBAU`, `pflanzen` Pflanzen der Datenbank wie in `GPLAN`,
`st` das Stück, zu dem ein Ding gehört (`'weg'` = Wegstück). `GBIDEEN.skizze(idee, site, { b, namen, db })` zeichnet den kleinen Plan (SVG).

### Wie ein Garten entsteht (`viz3/src/gbau/gb_ideen.js`, rein, mit Seed)

1. **Das Grundstück lesen** (`lies`, einmal je Standort): Raster 0,5 m mit dem, was frei ist; Abstand zur Grenze, zum Bach, zu den
   Gebäuden, zu den Wegen und Kronen von heute; Sonnenstunden am 21. Juni und 21. März und die Abendstunden (`gplan/gplan_sun.js`,
   Schatten der Gebäude, der Nachbarscheunen und der Bäume; kahle Kronen im März halb); „Ruhe“ = fern vom Feldweg und vom Nachbarhof.
2. **Gartenräume**: das lange, schmale Grundstück wird der Länge nach in 2 bis 5 Räume geteilt (Schnitte rasten an den Kanten der
   Gebäude von heute ein), dazu der Streifen am Bach als eigener Raum – zusammen 3 bis 6.
3. **Stücke**: ein Thema ist eine Liste von Stücken (Saunaplatz, Teich, Sitzplatz, Küchengarten, Obstwiese …). Jedes Stück ist ein kleines
   Rezept: sein Hauptding kommt dorthin, wo eine Wertung aus Sonne, Ruhe, Abständen und Wegen am höchsten ist **unter den Plätzen, die
   keine Regel verletzen**; der Rest folgt ihm (Zuber vor die Saunatür mit Abstand zum Holz, Bank ans Ufer mit Blick übers Wasser,
   Hochbeete in Nord-Süd-Richtung in einer Reihe, Frühbeet nach Süden, Tank ans Glasdach). Unter den besten Plätzen entscheidet der
   Seed – der beste am häufigsten.
4. **Wege zuerst**: das **Rückgrat** läuft vom Tor an der Platte (der Garage von heute, dem Platz des Pavillons) vorbei zur Werkstatt,
   so gerade es geht; sein Boden bleibt frei, die Stücke reihen sich daran. Sobald das Hauptding eines Stücks steht, bekommt es
   seinen Abzweig, und auch der bleibt frei. Wege liegen auf einem Meter-Raster: gerade Stücke, rechte Winkel. Ein Mulchweg bekommt
   an jeder Ecke und Kreuzung eine Trittplatte (sonst lägen die Randhölzer quer über dem Weg).
5. **Pflanzen**: Obstbäume mit ihren Befruchtern (Apfel ‚Rebella‘ + ‚Rewena‘, Süßkirschen als Paar), Beerenreihen von Nord nach Süd;
   Grenzabstände nach ThürNRG, keine Krone über Dach, Beet, Teich oder Feuer, das Licht so gezählt, wie der Pflanzen-Berater es zählt
   (auch für das Alter 20 Jahre).
6. **Was übrig ist**: Blumenwiese im Gewässerrandstreifen (sie folgt dem Bach), Hecken an der Grenze im doppelten Abstand des
   § 45 ThürNRG (Schnitthecke 1,5 m hoch: 1,15 m; Wildobst-Hecke 2,2 m hoch: 2 m), niedrige Hecken oder Staudenbeete als Raumteiler
   mit Rosenbogen, wo der Weg durchgeht.
7. **Prüfen**: zum Schluss sehen die echten Berater der App das Ergebnis an (`GBREGELN.check`, `GPRULES.check` für 0, 10, 20 Jahre);
   was sie bemängeln, fliegt wieder hinaus (ein Baum statt des Gebäudes, wenn der Baum schuld ist).

Derselbe `seed` gibt denselben Garten (keine Uhr, kein `Math.random` im Ergebnis). Das Zeitbudget (`zeit`, Standard 1200 ms) ist nur
eine Notbremse: ist es aufgebraucht, bleiben die restlichen Stücke weg (`knapp: true`), Wege und Prüfung laufen trotzdem.
`erzeugeLangsam(opt, pause)` macht dasselbe in Scheiben (nach jedem Stück ein `await`), damit die Seite lebt.

### Der Standort von heute (`site0`)

`GGIDEEN.site0()` (`viz3/src/gg/gg_ideen.js`) liest ihn aus dem laufenden Modell, `viz3/test/unit/fixtures/garten_site0.json` ist seine
Kopie für die Unit-Tests (der Browser-Test vergleicht beide; `garten_ideen:export` schreibt die Fixture neu). Inhalt: Grenze; die
**Gebäude von heute** (Bungalow, Carport, Holzhaus, Gewächshaus, Waschhaus, Werkstatt, die **Garage auf der Platte**); **freigehalten**
(`reserve`) der Grundriss des Pavillons und der Platz der Garage ab Bauphase 1; die Wege von heute; der Bach als Linie mit Breite;
alle Bäume von heute (auch die beiden Kirschen, die mit Phase 1 gehen); die jungen Bäume, die Falko gepflanzt hat; was heute
herumsteht (Tisch, Bänke, Tank, Stapel – die Kollisionskörper der Phase 0 außerhalb der Gebäude); die Außentüren; das Tor; der
Feldweg; die Nachbarscheunen; der Zaun zur Weide; der Sitzplatz am Bach und die alte Feuerstelle.

### Was die Regeln für dieses Grundstück bedeuten (gesehen an den Karten, 3.12.)

- Eine **Sauna** (Ofen: 5 m zu jedem Gebäude, 3 m zur Grenze, nicht unter Kronen) passt nur in eine Tasche: die Wiese westlich der
  Mitte (x −7 … −3, y −21 … −13). Alle Wellness-Gärten haben sie deshalb dort; was wechselt, ist Art, Größe, Richtung und alles drumherum.
- Eine **Feuerstelle** (5 m zu Gebäuden, Grenze und Kronen) findet fast nur dort Platz – steht dort schon eine Sauna, gibt es keine.
- Der **Süden** gehört den Kronen von Apfel und Kirsche und dem schmalen Streifen neben den Schienen des Sägewerks: dort stehen
  Bäume, Beete, Kompost, keine Häuser.

## Entscheidungen

- **„Nie etwas, wovor der Berater warnt“**: kein Eintrag der Stufe Warnung, und von der Stufe Hinweis nur, was mit dem Ding selbst
  kommt, egal wo es steht: `aussenbereich` (Baugenehmigung), `ofen` (Schornsteinfeger), `feuer-regel`, `frost` (Orangerie); bei
  Pflanzen `frost` (Sorte), `boden`, `schutz`. Alles Ortsabhängige (Grenze, Bach, Nähe, Krone, Weg, Licht, Befruchter …) kommt in einer
  Idee nicht vor – so geprüft im Unit-Test (dort unabhängig vom Ideen-Geber gegen `GBREGELN`/`GPRULES`) und im Browser gegen
  `GBAU.warnings`/`GPLAN.warnings`.
- **Freigehaltene Grundrisse**: der Berater der App misst in jeder Bauphase zum geplanten Pavillon und zur Garage am Südende
  (`GPLAN.site()` kennt die Phase nicht). Eine Idee, die dort etwas hinstellte, bekäme in der App Warnungen – und der Pavillon soll ja
  kommen. Also bleiben beide Grundrisse frei (in der Skizze gestrichelt).
- **Flächen überschneiden sich nie** (auch Wege nicht mit Rasen oder Wiese): so flimmert im 3D-Bild nichts, und Blumen stehen nicht im Weg.
- **Pflanzen**: nur Arten, vor deren früher Blüte der Berater nicht warnt (keine Birnen, keine Schwarze Johannisbeere, keine
  Stachelbeere); Paare, die einander befruchten, bleiben zusammen.
- **Wege**: Wellness, Werkhof, Feste aus Kies, die anderen aus Rindenmulch (Naturstein über 100 m wäre unbezahlbar: rund 70 €/m²).
- **Ohne den Rahmen `GG`** (alte Oberfläche, Tests) legt `GGIDEEN.zeige` die Idee in einen freien der Entwürfe A, B, C (über
  `GBAU.state.entw.rest` und `GBAU.draft`, ein Schritt); sind alle drei belegt, wird sie abgelehnt – nichts wird überschrieben. Mit
  dem Rahmen: `GG.entwurf.neu(name, { items, pflanzen })`.

## Testen

- `node --test viz3/test/unit/garten_ideen.test.mjs` (in `tools/check.sh`): Standort; je Thema 30 Gärten – Berater (direkt
  gefragt), alles auf dem Grundstück und im Katalog, nichts in etwas anderem, die Wege ein Netz vom Tor bis zur Werkstatt und zu jeder
  Tür; gleicher Seed gleicher Garten, anderer Seed ein anderer; Dichte, `muss`/`ohne`; Zeit; in Scheiben dasselbe; die Skizze.
- `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9074 --serve garten_ideen` (`viz3/extra/garten-ideen/tests.txt`, bei
  GitHub mit jedem Push ohne `[skip ci]`): nichts beim Start; `site0` gleich der Fixture; Idee in Scheiben erzeugt und in einen freien
  Entwurf gelegt (Phase 0, von oben, Pflanzen in zehn Jahren); die Berater der App; Bilder je Thema (Plan, Vogelblick von zwei Seiten,
  nah, zu Fuß); keine neuen Shader; drei Ideen füllen A, B, C, die vierte wird abgelehnt; Beenden. Bilder in `out/garten_ideen/`.

## Kosten (gemessen)

- Rechnen: `lies` einmal je Standort rund 0,3–0,6 s (hier, in node, ein belasteter Kern), ein Garten danach im Mittel 0,1–0,2 s.
- Zeichnen: eine Idee sind 30 bis 65 Katalog-Dinge und bis zu 10 Pflanzen – Zeichenaufrufe und Dreiecke misst der Browser-Test
  (Zeile „cost of an idea“ im Log des Laufs).

## Für den Lead

- **Module** (`viz3/src/modules.txt`, Block `# feat/garten-ideen` nach `gbau/gb_modus.js`): `gbau/gb_ideen_daten.js`,
  `gbau/gb_ideen.js`, `gg/gg_ideen.js`. **Fenster-Namen**: `GBIDEEN`, `GGIDEEN`. **Ereignis**: `ggideen:gezeigt { name, entwurf, n }`.
  Speicher-Schlüssel: noch keiner.
- **Vertrag**: `GBIDEEN.erzeuge({ thema, seed, dichte, … })` und `GBIDEEN.skizze(idee)` gehen ohne `site`/`db`: `gg_ideen.js` setzt
  `GBIDEEN.quelle` (Standort von heute, Pflanzen des Planers, sobald geladen). `GGIDEEN.neu(opt)` (lädt die Pflanzendaten, rechnet in
  Scheiben) → Idee; `GGIDEEN.zeige(idee)` → `{ ok, entwurf, items, pflanzen }`.
- **Beobachtungen in deinen Dateien** (nichts geändert):
  - `gplan/gplan.js` `site()` merkt sich die Bäume beim ersten Aufruf (`siteK` hängt nur an den Gebäuden): wechselt danach die
    Bauphase, bleiben die beiden Kirschen der Phase 0 draußen bzw. drin. Für die Ideen egal (sie halten zu allen Bäumen Abstand).
  - Der Berater zählt Pavillon und Garage-Süd in jeder Phase (siehe oben) – wenn die Ideen in Phase 0 den Platz der Garage nutzen
    sollen, müsste `site()` die Phase kennen.
- Offen für dich: `GG.entwurf.neu` (Idee mit Pflanzen in einen neuen Entwurf), sonst nichts.
