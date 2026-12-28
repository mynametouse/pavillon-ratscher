# Ganze Gärten als Ideen (Branch `feat/garten-ideen`)

> **Seit V56 (28.12.2026)** stehen alle ganzen Gärten in einer Liste, `viz3/src/entwurf/entwurf_vorlagen.js`, jedes Thema einmal: `docs/features/entwurf.md`. Das Wunschfeld, die Themen-Chips, die ausgesuchten Karten und der Test `garten_ideen_regal` sind damit weg. Der Generator hier (`gbau/gb_ideen*.js`) zeichnet weiter, wenn „Bestand darf sich ändern“ gewählt ist, und die Berater prüfen damit jede Vorlage.

Falko, 3.12.2026: „gerne auch weitere Inspirationen mit Gesamtgarten-Eindrücken, bitte auch eine Funktion einbauen, die neue Inspirationen
generiert, bis auf die Bauten, die bereits fest sind in der Ausgangslage, die erstmal so bleiben.“ Angeklickt: **nach Regeln plus Wunsch
in Worten (KI)**; es bleibt **nur der Bestand von heute** stehen (die alte Blechgarage steht auf der Platte, der Pavillon nicht).
Auftrag: `docs/plans/auftraege/garten-ideen.md`, gemeinsamer Teil `garten-gemeinsam.md`.

## Stand (3.12.2026)

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Standort heute (`site0`) als Fixture, Ideen-Geber für Wellness und Selbstversorger, Skizze, Tests | fertig (63ae85c) – Browser-Test bei GitHub: 12 von 13 (die Fixture zählte ein Ding von heute mehr; der Vergleich hat jetzt Toleranz) |
| 2 | alle sechs Themen und Mischungen, zehn ausgesuchte Gärten, Skizzen quer für die Karten | fertig (9c00c3b) |
| 3 | Regal „Ideen“ in der Bibliothek des Rahmens, Wunsch in Worten (Stichwörter; mit Schlüssel die KI), „Noch eine“ | fertig; bei GitHub (Lauf 47135061780, Stand e208a5e) `garten_ideen` grün, `garten_ideen_regal` 11 von 12 (die Erwartung beim Klick auf eine Karte war im Test falsch – korrigiert, noch nicht wieder gelaufen) |

9.12. nachts: `origin/src` (V20m live) hineingeführt, `KI.frage` in `npc/ki.js` eingespielt, `tools/check.sh` grün. **Grün bei
GitHub**: Lauf 48199345702 auf 0a2f652 – smoke, `garten_ideen` 19/19, `garten_ideen_regal` 12/12. Die Bilder aus dem Vogelblick
(`out/garten_ideen/<thema>_2_vogel.jpg`) zeigen je Thema einen Garten, den man so anlegen könnte: Natur (Teich mit Bank, Mulchwege,
Wildobst-Hecke am Weidezaun; die Wiesen sieht man von oben kaum), Werkhof (Kieshof vor der Werkstatt, zwei Holzlager im Halbschatten,
Pausen-Pavillon, Schuppen; das Kieswegnetz im Süden etwas dicht), Feste (Pavillon auf Platten, Rasen, Feuerstelle mit Bänken, Teich,
Gästehaus), Familie (Rasen mit Schaukel, Sandkasten, Tisch, Spielhaus, Kinderbeete, Feuerstelle, Beerenreihe).

Abschluss 3.12. abends (Falko hört für heute auf):

- **Fertig**: alle drei Schritte des Auftrags; `origin/kern/garten` (Kandidat V20m) ist hineingeführt, `tools/check.sh` darauf grün
  (501 Unit-Tests, davon 17 hier: sechs Themen × 30 Gärten, Mischungen, die zehn ausgesuchten, Stichwörter, KI-Antworten).
- **Halb fertig**: der Browser-Test `garten_ideen_regal` ist nach der Korrektur der letzten Erwartung und nach dem Merge von V20m nicht
  wieder gelaufen (letzter Push mit `[skip ci]`); mit echtem KI-Schlüssel ist der Wunsch nicht getestet (`KI.frage` fehlt in `npc/ki.js`,
  Diff unten). Die Feuerstelle findet auf dem Grundstück nur eine Tasche; der Festplatz steht fast immer nördlich der Platte.
- **Nächster Schritt**: einen Lauf bei GitHub ohne `[skip ci]` (beide Tests aus `viz3/extra/garten-ideen/tests.txt`) und die Bilder in
  `out/garten_ideen/` und `out/garten_ideen_regal/` ansehen; dann den Diff für `KI.frage` einspielen und mit Schlüssel einmal von Hand
  probieren; danach die Gärten mit dem frei gewordenen Garagenplatz noch einmal als Plan ansehen und die ausgesuchten Gärten nachprüfen.

## Bedienung (im Rahmen `GG`)

Bibliothek → **Ideen** (das erste Regal):

- **„Was wünschst du dir?“** – z. B. „Platz für Feste mit Sauna, wenig Arbeit“; Enter oder **Neue Idee**. Darunter ein Satz, was den
  Browser verlässt (mit KI-Schlüssel: nur der Wunsch und die Namen aus dem Katalog), ohne Schlüssel: „Stichwörter genügen …“.
- **Themen** als Chips (mehrere = eine Mischung), **wenig ↔ viel** als Regler.
- **Neue Idee** zeichnet einen ganzen Garten um die Gebäude von heute und legt ihn sofort in einen **neuen Entwurf** (A–H), zeigt
  Bauphase 0 (die alte Garage auf der Platte – ein Hinweis sagt es) und den ganzen Garten im Vogelblick. **Noch eine** nimmt den nächsten
  Seed: war der Entwurf der letzten Idee unberührt, wird er wieder frei (so füllen sich die acht Entwürfe nicht mit Probierstücken); hat
  man daran etwas geändert, bleibt er, und die nächste Idee bekommt einen neuen. Ideen überschreiben nie einen Entwurf.
- Darunter die Karten: **Deine Ideen** (die letzten sechs) und **Ausgesucht** (zehn ganze Gärten, angesehen und für gut befunden) – je
  Skizze (quer: Norden links), Name, Preis, Teile, Pflanzen; ein Klick legt den Garten in einen neuen Entwurf (auch hier gibt eine
  unberührte Idee davor ihren Entwurf frei – sie bleibt als Karte unter „Deine Ideen“).
- Die Zeile unter den Knöpfen sagt, was verstanden wurde („Verstanden: Wellness, Feste und Gäste, wenig Arbeit.“) oder – wenn die KI
  nicht antwortet oder Unsinn schickt – „Die KI hat nicht geantwortet (…) – ich habe die Stichwörter genommen.“

Ohne Rahmen (`?gartenalt=1`, alte Tests) bleibt `GGIDEEN.neu()` / `GGIDEEN.zeige()`: die Idee geht in einen freien der Entwürfe A, B, C.

## Was ein Garten ist (`viz3/src/gbau/gb_ideen.js`, rein, mit Seed)

1. **Das Grundstück lesen** (`lies`, einmal je Standort): Raster 0,5 m; Abstand zur Grenze, zum Bach, zu Gebäuden, Wegen und Kronen von
   heute; Sonnenstunden am 21. Juni und 21. März und die Abendstunden (`gplan/gplan_sun.js`); „Ruhe“ = fern vom Feldweg und vom Nachbarhof.
2. **Gartenräume**: 2 bis 5 Räume der Länge nach (Schnitte an den Kanten der Gebäude von heute), dazu der Streifen am Bach – 3 bis 6.
3. **Stücke**: ein Thema ist eine Liste von Stücken; jedes Stück ist ein Rezept, das sein Hauptding dorthin setzt, wo eine Wertung (Sonne,
   Ruhe, Abstände, Wege) am höchsten ist **unter den Plätzen, die keine Regel verletzen**, und den Rest folgen lässt. Unter den besten
   Plätzen entscheidet der Seed. Die Stücke: Saunaplatz (Zuber vor der Tür mit Abstand zum Holz, Dusche, Holzlager), Teich mit Bank und
   Stauden, Sitzplatz (Pergola, Platten, Holzdeck), Feuerstelle mit Bänken, Kompost, Küchengarten (Gewächshaus mit der langen Seite nach
   Süden, Gemüse, Hochbeete Nord-Süd, Frühbeet, Tank), Geräteschuppen, Obstwiese (Äpfel als Befruchter-Paar), Beerenreihe Nord-Süd,
   **Waldgarten** (Apfel mit Befruchter oder Zwetsche und ihre Gilde aus `gilden.json`), **Insektenhotel** nach Süden, **Werkhof**
   (Kies vor der Werkstatttür, höchstens 20 m², das Rückgrat endet daran), **Trockenplatz** (Holzlager mit Lattenwänden im Halbschatten),
   **Pausenplatz**, **Festplatz** (offener Pavillon oder große Pergola auf Platten, Grill zwei Meter vom Holz), **Spielrasen** (keine Bäume
   darauf), **Schaukel und Sandkasten** (Schaukel mit zwei Metern frei davor und dahinter), **Kinderbeete**, **Spielhaus**, **Gästehaus**,
   **Laube**, **Orangerie**; danach Blumenwiese am Bach und in freien Rechtecken, Schnitthecken als Sichtschutz, Wildobst-Hecke am Zaun zur
   Weide, Raumteiler mit Rosenbogen.
4. **Wege zuerst**: das Rückgrat vom Tor an der Platte vorbei zur Werkstatt; das Hauptstück des Themas (Sauna, Küchengarten, Werkhof, Teich
   eines Naturgartens) steht vorher, die Feuerstelle auch, wenn keine Sauna ihren Platz braucht (es gibt auf dem Grundstück nur eine Tasche,
   die fünf Meter von allem hat). Abzweige sobald ein Hauptding steht, Wege auf einem Meter-Raster; Höfe und Terrassen liegen mit ihren
   Kanten auf dem Raster, damit der Weg sie berührt.
5. **Prüfen**: zum Schluss die Berater der App (`GBREGELN.check`, `GPRULES.check` für 0, 10, 20 Jahre); was sie bemängeln, fliegt hinaus.

Derselbe Seed gibt denselben Garten. `zeit` (Standard 1200 ms) ist nur eine Notbremse (`knapp: true`); `erzeugeLangsam` rechnet in Scheiben.

**Der Wunsch in Worten** (`GBIDEEN.wunsch(text)`): deutsche Stichwörter (`gb_ideen_daten.js` WORTE) → Themen, `muss`, `stuecke`;
„ohne/kein/nicht“ in den zwei Wörtern davor → `ohne` (mit Varianten: „keine Sauna“ = ohne Sauna und Sauna mit Veranda); „wenig Arbeit“
→ Dichte 0,2, „viel“ → 0,85; Wörter zählen nur am Wortanfang („Bereich“ ist nicht „reich“). **Mit KI** (`GBIDEEN.kiFrage(text)` →
`KI.frage`): System-Satz, die Liste der Typen und Themen, der Wunsch; Antwort als JSON nach `GBIDEEN.KI_SCHEMA` `{ name, themen, muss,
ohne, dichte, satz }`, hart geprüft (`pruefeAntwort`: nur bekannte Themen 0…1, nur Katalog-Typen, Dichte 0…1, Name ohne `<>{}`), sonst
die Stichwörter.

## Entscheidungen

- **„Nie etwas, wovor der Berater warnt“**: kein Eintrag der Stufe Warnung; von der Stufe Hinweis nur, was mit dem Ding selbst kommt:
  `aussenbereich`, `ofen`, `feuer-regel`, `frost`; bei Pflanzen `frost`, `boden`, `schutz`.
- **Freigehaltener Grundriss**: nur der Pavillon (seine Platte trägt in Phase 0 die alte Garage; der Berater zählt ihn in jeder
  Phase). Seit `GPLAN.site()` der Bauphase folgt (cee826a), ist der spätere Platz der Garage im Süden in Phase 0 frei – die Ideen
  nutzen ihn (oft steht dort jetzt die Sauna oder das Gewächshaus). `site0()` lässt die Garage-Süd immer weg, egal welche Phase gerade
  gezeigt wird: die Ideen gehen von Phase 0 aus und werden in Phase 0 gezeigt.
- **Flächen überschneiden sich nie**; Bäume und Sträucher dürfen in der Blumenwiese stehen, nicht auf dem Spielrasen.
- **Pflanzen**: keine Birne, keine Schwarze Johannisbeere, keine Stachelbeere (Spätfrost-Warnung); Befruchter-Paare bleiben zusammen.
- **Wege**: Wellness, Werkhof, Feste aus Kies; Selbstversorger, Natur, Familie Rindenmulch mit Trittplatten an Ecken und Enden.
- **Kies höchstens 20 m²** (der Berater nennt größere Kiesflächen), deshalb ist der Werkhof klein; vor der Werkstatttür ist nur drei Meter
  Platz (Schubkarre auf der einen, die Schienen des Sägewerks auf der anderen Seite).
- **Noch eine** gibt den unberührten Entwurf der letzten Idee frei (`GBAU.draftClear`), damit Probieren nicht die acht Entwürfe füllt.
- Ein **Name aus der KI** ersetzt den Namen der Regeln; ihr Satz steht in der Zeile unter den Knöpfen, die Texte der Regeln bleiben.

## Testen

- `node --test viz3/test/unit/garten_ideen.test.mjs` (in `tools/check.sh`, rund 25 s): Standort; **sechs Themen × 30 Gärten** – die
  Berater (direkt gefragt), auf dem Grundstück, im Katalog, nichts ineinander, Wege ein Netz vom Tor bis zur Werkstatt und zu jeder Tür,
  das Hauptstück in mindestens 28 von 30; gleicher Seed gleicher Garten; Dichte, `muss`/`ohne`; Zeit; Scheiben; Skizze; **Mischungen**
  (3 × 8); **die zehn ausgesuchten Gärten**; **Stichwörter** (auch verneint, auch „Bereich“); **KI-Antworten** (eine gute, elf kaputte).
- `garten_ideen` (Browser, ohne Rahmen): Standort gleich Fixture, Idee in freien Entwurf, Berater der App, Bilder für Natur, Werkhof,
  Feste, Familie (`out/garten_ideen/`), Zeichenaufrufe, Shader, drei Entwürfe voll → vierte abgelehnt, Beenden.
- `garten_ideen_regal` (Browser, `?modus=garten&gg=1`): Regal zuerst, Kopf, ausgesuchte Karten, Wunsch mit echter Tastatur + Enter →
  Idee mit Sauna in neuem Entwurf, Phase 0, Vogelblick; Berater; „Noch eine“ gibt den unberührten Entwurf frei, nach einer Änderung nicht;
  KI-Weg mit Stellvertreter (gute, kaputte, keine Antwort); Klick auf eine ausgesuchte Karte. Bilder in `out/garten_ideen_regal/`.

## Kosten (gemessen)

- Rechnen (node, belasteter Rechner): `lies` einmal 0,3–0,6 s; ein Garten im Mittel rund 60 ms, der langsamste von 180 rund 0,3 s. Im
  Browser bei GitHub 0,1–0,3 s je Idee (in Scheiben). Die zehn ausgesuchten Gärten werden erst beim Öffnen des Regals gezeichnet.
- Zeichnen (GitHub, Vogelblick über den ganzen Garten, gegenüber dem leeren Garten): Natur 60 Dinge + 11 Pflanzen → +190 Zeichenaufrufe,
  +145 000 Dreiecke; Werkhof 44 + 4 → +217, +139 000; Feste 45 + 4 → +235, +140 000; Familie 59 + 8 → +193, +105 000. Das ist, was
  `GB3D` und `GP3D` für so viele Katalog-Dinge und Pflanzen zeichnen – die Ideen bringen keine eigenen Shader, Lichter oder Texturen.
  Wenn das zu viel ist: in `GB3D` Dinge gleichen Materials über die Typen hinweg zusammenlegen (nicht meine Datei).

## Für den Lead

- **Module** (`modules.txt`, Block `# feat/garten-ideen` nach `gbau/gb_modus.js`): `gbau/gb_ideen_daten.js`, `gbau/gb_ideen.js`,
  `gg/gg_ideen.js`. **CSS**: `css/gg_ideen.css` in `shell/parts.txt` direkt nach `css/gestalten.css` (Klassen `.gg-ideen-*`).
- **Fenster-Namen**: `GBIDEEN`, `GGIDEEN`. **Ereignis**: `ggideen:gezeigt { name, entwurf, n }`. **Speicher-Schlüssel**: keiner (die
  Ideen liegen in den Entwürfen von `pav-gbau-v1`/`pav-gplan-v1`). **Regal**: `GG.bibliothek.regal({ id: 'ideen', order: 5 })`.
- **Haken in `npc/ki.js`** – auf deine Bitte vom 9.12. (01:40) von mir selbst eingespielt, markiert `// garten-ideen`: eine allgemeine
  Frage mit dem gespeicherten Schlüssel, ohne Gespräch, ohne Gedächtnis. Der Schlüssel bleibt im Browser (`SAVE` `pav-ki-key`, wie
  bisher); hinaus gehen nur der Wunsch und die Namen aus dem Katalog. Die Antwort darf in `muss`/`ohne` nur Katalog-Typen nennen (`enum`
  im Schema) und wird trotzdem hart geprüft.

```diff
--- a/viz3/src/npc/ki.js
+++ b/viz3/src/npc/ki.js
@@ -954,6 +954,31 @@ export const KI = (() => {
     people: () => Object.keys(PERS),
     // (feat/grenzland-partner, tests) the <lage> a talk with this person would get now – no request is made
     lage: key => (PERS[key] ? K.situation(sit({ pa: PERS[key], who: key, greet: '' }, false)) : ''),
+    // (feat/garten-ideen) one plain question, the answer as text – JSON when a schema is given; no talk, no memory, nothing about the
+    // player: { system, user, schema, max } → { ok, text } | { ok: false, why }
+    async frage(o = {}) {
+      if (!ready()) return { ok: false, why: 'Kein KI-Schlüssel eingerichtet.' };
+      try {
+        const r = await (
+          await api()
+        ).messages.create({
+          model: K.KI_MODEL,
+          max_tokens: Math.min(1500, o.max || 600),
+          system: String(o.system || ''),
+          messages: [{ role: 'user', content: String(o.user || '') }],
+          thinking: { type: 'disabled' },
+          output_config: o.schema
+            ? { effort: 'low', format: { type: 'json_schema', schema: o.schema } }
+            : { effort: 'low' },
+        });
+        tally(r.usage);
+        const txt = r.content.find(b => b.type === 'text');
+        if (r.stop_reason !== 'end_turn' || !txt) return { ok: false, why: 'Die Antwort kam nicht vollständig.' };
+        return { ok: true, text: txt.text };
+      } catch (e) {
+        return { ok: false, why: why(e) };
+      }
+    },
     // tests: settings without the panel ({ key, base, hands, on, voice: 'browser' | 'eleven' | 'aus' | … })
     configure(o = {}) {
       if ('key' in o) SAVE.set(KK, (S.key = o.key || ''));
```

  (so eingespielt, nur der Kommentar heißt jetzt `// garten-ideen: …`; mit echtem Schlüssel nicht getestet – der Browser-Test nimmt einen
  Stellvertreter für `KI.frage`.)
- Quellen: keine fremden Daten; die Gilden und Pflanzen sind die des Gartenplaners.
