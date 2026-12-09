# Garten gestalten – Stile, Varianten, Alter (feat/garten-stile, Stufe F)

Falko, 3.12.2026 („alle Vorschläge“): „**Stile** statt neun Reihen Schalter (Lärche natur, Schwedenrot, Schwarz geflämmt …;
‚Mehr einstellen‘ öffnet den Rest). **Varianten:** sechs Fassungen des gewählten Baus als Bilder.“ Dazu aus Vorschlag 5: „**Alter**
einstellbar (neu – vergraut – bemoost)“. Auftrag: `docs/plans/auftraege/garten-stile.md`; Rahmen und Vertrag:
`docs/features/garten-gestalten.md`.

## Bedienung

- **Stil** – in den Eigenschaften eines geplanten Hauses oder offenen Baus, direkt nach dem Abschnitt des Baus: neun Kacheln, jede mit
  einem kleinen Haus in den Farben des Stils (Wand, Kanten, Dach – das Dach so, wie es in diesem Stil würde: Satteldach, Pultdach,
  flach). Ein Klick stellt den Stil ein – **ein** Schritt von „Rückgängig“ (Strg+Z). Die Kachel des Stils, den der Bau hat, ist
  markiert, darüber steht sein Name. Ein frisch gesetzter Bau zeigt „wie im Katalog“ (wenn sein Katalog-Aussehen keinem Stil
  entspricht); wer danach von Hand etwas ändert (Farbe, Deckung …), sieht „eigener Stil“ und keine Kachel markiert. Größe und Lage
  gehören nicht zum Stil.
- Ein Klick auf den Stil, den der Bau schon hat, ändert nichts (kein leerer Schritt im Verlauf).
- **Varianten** – der Knopf rechts neben „Stil“: sechs Bilder des gewählten Baus in anderen Fassungen, eins nach dem anderen gerechnet
  und gleich gezeigt (das Fenster rollt sie ins Bild). Zuerst vier andere Stile in seiner Größe, dann die anderen Größen des Katalogs
  (klein / mittel / groß, bei der Sauna 2 / 4 / 6 Personen) in je einem weiteren Stil; nie die Fassung, die er hat, nie zweimal
  dieselbe. Jedes Bild zeigt den Bau **dort, wo er steht**, im Licht des Gartens und von der freiesten Seite (dieselbe Seite, die der
  Vogelblick wählt). Ein Klick auf ein Bild übernimmt die Fassung – ein Schritt, Strg+Z nimmt ihn zurück; danach kommen die sechs
  Fassungen des neuen Stands. Ein zweiter Klick auf „Varianten“, eine andere Auswahl oder „Beenden“ schließen die Bilder.

- **Alter** – die Reihe unter den Stilen: **neu – vergraut – bemoost**. „vergraut“: rohes und lasiertes Holz (Lärche natur, Honig,
  Silbergrau, das Gebälk) wird silbergrau, Farbe verblasst nur; Schindeln, Pappe und Ziegel bleichen leicht aus, Blech bleibt.
  „bemoost“: dazu dunkler und grünlicher, Moos auf dem Dach (auf schwarzer Pappe dunkelgrün). Ein Klick ist ein Schritt; Stil und
  Alter sind unabhängig (ein Stil behält das Alter, das Alter den Stil), und die Bilder der Varianten zeigen das Alter mit.

## Die Stile (`viz3/src/gbau/gb_stile.js`, `GBSTILE`, rein)

Jeder Stil ist eine Menge der Optionen, die der Katalog (`GBKAT`) für den Typ wirklich hat – nie ein Wert, den es dort nicht gibt.

| Stil | Farbe | Fassade | Deckung (die erste, die zur Neigung passt) | sonst |
|---|---|---|---|---|
| Lärche natur | Lärche natur | Boden-Deckel senkrecht | Gründach (bis 15°) · Bitumenschindeln · Blech | – |
| Schwedenrot | Schwedenrot (weiße Kanten) | Boden-Deckel senkrecht | Dachpappe | Brettertür |
| Schwarz geflämmt | Schwarz geflämmt | Stülpschalung waagerecht | Stehfalzblech · Dachpappe | Tür mit Glas |
| Weiß skandinavisch | Weiß | Stülpschalung | Dachpappe | Tür mit Glas |
| Grau modern | Silbergrau | Boden-Deckel | Blech · Gründach · Pappe | Satteldach → Pultdach (10°), Tür mit Glas, Fensterband (bodentief bleibt) |
| Schiefer und Holz | Honig lasiert | Stülpschalung | Stehfalzblech (schiefergrau) | Brettertür |
| Bauerngarten | Tannengrün (weiße Kanten) | Stülpschalung | Bitumenschindeln · Pappe | Brettertür |
| Waldhütte | Silbergrau (verwittert) | Blockbohlen | Dachpappe | Brettertür, kleine Fenster (Band/bodentief → eins) |
| Landhaus ocker | Ocker (weiße Kanten) | Stülpschalung | Dachziegel (ab 22°) · Pappe | Tür mit Glas |

Regeln, die ein Zimmermann einhält (Logik-Prüfung „könnte es so sein?“):

- Die Deckung passt zur Neigung (`DECKUNG` min/max): kein Gründach über 15°, Schindeln erst ab 15°, Ziegel ab 22° – sonst die nächste
  in der Liste des Stils. Der Berater warnt deshalb nie wegen eines Stils.
- Eine Doppeltür bleibt eine Doppeltür (der Stil wählt nur Glas oder Bretter); vorn zu schmal für zwei Flügel, macht der Katalog
  eine einfache daraus.
- Eine andere Dachform nur, wo der Stil sie verlangt (Grau modern: kein Satteldach) und der Typ sie erlaubt; die Neigung ist dann die
  übliche des Katalogs.
- **Glashäuser** (Gewächshaus, Orangerie) behalten Glaswände und Glasdach: ein Stil färbt nur den Rahmen (angeboten: Lärche natur,
  Schwarz geflämmt, Weiß skandinavisch, Grau modern, Bauerngarten).
- Ein Stil wird nur angeboten, wo seine Kern-Optionen frei sind (die Sauna hat feste Stülpschalung – keine Waldhütte; Schiefer und
  Holz braucht ein Dach – keine Pergola), und nie zwei Stile mit gleichem Ergebnis (die Pergola kennt nur die Farbe).
- Kleine Dinge, Flächen, Hecken und Zäune haben keine Stile (alles fest außer Größe und Lage).
- Aus dem Katalog sind schon Stile: das Pultdach-Haus ist „Schwarz geflämmt“, der Kubus „Grau modern“, die Sauna mit Ruheveranda
  „Lärche natur“, das Gewächshaus „Weiß skandinavisch“, die Orangerie „Bauerngarten“.

Schnittstelle: `GBSTILE.fuer(typ)` → Liste · `GBSTILE.anwenden(it, stil)` → die Optionen (so, wie `GBKAT.opts` sie behält) ·
`GBSTILE.erkenne(it)` → Stil oder `null` · `GBSTILE.katalog(it)` (Katalog-Aussehen) · `GBSTILE.muster(it, stil)` / `GBSTILE.bild(m)`
(das kleine Haus als SVG).

## Aufbau

| Datei | Inhalt |
|---|---|
| `viz3/src/gbau/gb_stile.js` | `GBSTILE` – die Stile als Daten, angeboten / angewendet / erkannt; rein, ohne Browser getestet |
| `viz3/src/gg/gg_stile.js` | `GGSTILE` – der Abschnitt „Stil“ der Eigenschaften (`GG.eigenschaften.teil`, order 12, über `window.GGQ`); ein Klick = ein `GBAU.setze` = ein Schritt; ohne Rahmen `GGSTILE.anwenden(id, stil)`, `GGSTILE.erkenne(id)`, `GGSTILE.stand(id)` |
| `viz3/shell/css/gg_stile.css` | die Kacheln (Klassen `gg-stile-*`, Farben des Rahmens: `--gg-sel`, `--gg-feld`) |
| `viz3/test/unit/garten_stile.test.mjs` | jeder Stil gültig für jeden Typ, dem er angeboten wird (17 Ausgangslagen je Typ und Stil), Deckung passt zur Neigung, anwenden ↔ erkennen, zweimal anwenden ändert nichts, Hand-Änderung = kein Stil, echte Kombinationen |
| `viz3/test/garten_stile.py` | mit echter Maus und Tasten im Arbeitsplatz (`?gg=1`); Bilder in `out/garten_stile/` |

Nichts läuft vor dem Modus: das Modul meldet nur seinen Abschnitt an. Kosten: die Kacheln rechnen beim Zeichnen der Eigenschaften
neun Mal `GBKAT.opts` (unter 1 ms); keine Geometrie, kein Material, kein Shader.

### Wie die Bilder der Varianten entstehen

- `GBSTILE.varianten(it, 6)` (rein) wählt die sechs Fassungen; `gg_stile.js` baut jede aus `GBBAU.build` mit der Geometrie von
  `GB3D.geoOf` (je Material zusammengefasst) und den **geteilten Materialien** `GB3D.mat`, Türblätter geschlossen (`boardLeaf`,
  `glassLeaf`). Für den Augenblick des Bildes steht sie an der Stelle des Baus (seine Gruppe und seine Türblätter sind so lange
  unsichtbar), dann wird **die Szene des Gartens** von einer eigenen Kamera in ein kleines Ziel gezeichnet.
- Das Ziel ist ein Half-Float-Ziel wie das des Composers – damit sind die Programme der Materialien genau die, die es schon gibt (die
  Render-Target-Variante ohne Tonemapping). Danach die `OutputPass` des Composers (AgX, sRGB; ihr Programm gibt es auch schon) in ein
  8-Bit-Ziel, `readRenderTargetPixels`, Zeilen umgedreht, JPEG über eine Canvas. **Kein neues Licht, kein Schattenpass** (die
  Schattenkarten werden genommen, wie sie sind; `shadowMap.autoUpdate`/`needsUpdate` wie beim Spiegel des Cockpits gerettet und
  zurückgesetzt). Ohne AO und SMAA des großen Bildes.
- Je Bild werden die Geometrien gleich wieder freigegeben; die zwei Ziele, sobald die Bilder schließen. Die `OutputPass` bleibt für
  die Sitzung (ihr Viereck ist das geteilte von three – `dispose` würde es dem Composer wegnehmen).
- Gemessen (SwiftShader, Testrechner ohne Grafikkarte): **6 Bilder in 1,6 s**, je Bild ~315 ms, davon ~6 ms Bauen, 295 Draw-Calls,
  ~3 500 Dreiecke der Variante; **kein neues Shader-Programm** (182 → 182 schon beim ersten Satz); nach dem Schließen dieselbe Zahl an
  Geometrien und Texturen wie vorher. Auf einem Laptop mit Grafikkarte ist ein Bild ein paar Millisekunden – ein Bild je Frame.

### Wie das Alter gezeichnet wird

- Das Alter ist eine Option des Katalogs: `o.alter` = `'neu' | 'grau' | 'moos'` (nur Häuser und offene Bauten; Vorgabe `'neu'`, wird
  nicht gespeichert). Damit geht es mit `GBAU.setze` (ein Schritt), wird mit dem Bau gespeichert, kopiert und in Entwürfen geführt,
  und `GB3D` baut den Bau beim Wechsel neu (sein Schlüssel enthält die Optionen).
- `GB3D.mat(key, o)` gibt einem gealterten Bau den **Zwilling** des Materials, mit der Farbe aus `GBSTILE.alterFarbe` (rein,
  getestet). Ein Zwilling je Material, Farbe und Alter, für alle Bauten geteilt – kein Material je Bau, keine Arbeit je Frame. Glas,
  Gründach und Blech bleiben, wie sie sind. Türblätter (`makeDoors`), „Aufbau zeigen“ (`GGAUFBAU`) und die Bilder der Varianten nehmen
  dieselben Zwillinge.
- **V20p (Lead, 9.12., Falko: „realistisch und nicht so spielzeughaft“)** – vorher war das Alter nur eine Tönung (vergraut wirkte wie
  hellgrau gestrichen, bemoost wie ein grün gestrichenes Dach):
  - **Rohes Holz** (Farben natur, honig, grau – Bretter und Leisten) wird zum **Foto verwitterter Bretter** (`boardMat` mit
    `photo: 'weatherwood'`, Mittel wie verwitterte Lärche: silbergrau mit etwas Braun; bemoost dunkler und feucht). Farbe verblasst und
    wird kreidig, bemoost stumpfer und dunkler; Dachpappe wird blasser, Schindeln und Ziegel verlieren etwas Farbe.
  - Jeder Zwilling bekommt die **Verwitterung der Gartenhäuser** (`core/assets.js` `grime`: Erde und Spritzwasser am Fuß, Flecken,
    Regenstreifen) und bemoost das **Moos**: Polster von wenigen Zentimetern in Gruppen auf allem, was nach oben zeigt (mehr nach Norden),
    ein grüner Fuß an den Wänden, ein Algenfilm drumherum – im Shader aus der Lage gerechnet (gedrehtes, verzerrtes Rauschen, keine
    Textur, kein neuer Sampler: die Grenze von 16 Texturen je Shader ist ausgeschöpft). `grime(m, k, h, v, st, moos)` – `moos` ist ein
    Uniform `{ value }`: vergraut 0, bemoost 1, **dieselben Programme** für beide.
  - Ein Zwilling ist ein Klon *ohne* den Patch der Basis (`patchSV` merkt sich `svPrev`/`svKeyPrev` am Material), neu gepatcht mit seinen
    eigenen Einstellungen – der alte Weg (Patch der Basis mitnehmen) las die Einstellungen der Basis.
  - Neue Programme: eine Handvoll (eins je Grundmaterial), **im Hintergrund vorbereitet**, sobald der Abschnitt „Stil“ eines Baus
    erscheint (`GB3D.vorbereiten(typ, o)` → `render/render.js` `warmUp`: in der Variante für das Render-Target des Composers, mit den
    Lichtern der Szene – `compileAsync` auf die Leinwand gab andere Programme, im Test zwei neue beim Klick) – der Klick auf vergraut
    oder bemoost wartet auf kein Kompilieren.

## Für den Lead

1. **Zeilen** (Union-Merge, nur angehängt): `viz3/src/modules.txt` – Block `# feat/garten-stile` nach `gg/gg_ansicht.js` (vor dem
   Rahmen): `gbau/gb_stile.js`, `gg/gg_stile.js`. `viz3/shell/parts.txt` – `css/gg_stile.css` nach `css/gartenbau.css`.
2. **Neue `window`-Namen:** `GBSTILE`, `GGSTILE`. Kein Speicher-Schlüssel (die Stile stehen in den Optionen jedes Baus, also in
   `pav-gbau-v1`). `GGSTILE`: `anwenden(id, stil)`, `erkenne(id)`, `alter(id, a)`, `stand(id)`, `varianten(id)`, `bild(id, i)` (ein Bild als
   JPEG-Adresse), `waehle(id, i)`, `zu()`, `S` (Kosten), `offen`, `fertig`.
3. **Platz des Abschnitts – erledigt vom Lead (9.12. nachts):** der Abschnitt „bau“ des Rahmens ist jetzt Kopf, Fakten und Aktionen
   (order 10) und „bau-rest“ (order 14: Größe, Drehen, dann das Aussehen, „Mehr einstellen“, Kosten, Berater); wo
   `GBSTILE.fuer(typ)` Stile hat, stehen Dach, Fassade und Farbe unter „Mehr einstellen“. „Stil“ bleibt bei order 12 – also direkt
   unter dem Kopf. `garten_rahmen.py` öffnet „Mehr einstellen“ vor dem Klick auf Farbe und Dach; `garten_stile.py` auch.
4. **Kleine markierte Änderungen in gemeinsamen Dateien (Stufe 3, Alter)** – nur angefügt, mit `// garten-stile`:
   - `viz3/src/gbau/gb_katalog.js`: in `H()` die Vorgabe `alter: 'neu'`; in `opts()` nach der Zeile `innen`:
     `if ((T.kind === 'haus' || T.kind === 'offen') && ['neu', 'grau', 'moos'].includes(o.alter)) r.alter = o.alter;`
   - `viz3/src/gbau/gb_3d.js`: am Anfang von `mat()` zwei Zeilen (gealtert → `alt(key, mat(key, { …o, alter: 'neu' }), o)`), dazu die
     neue Funktion `alt()` direkt nach `mat()` (Zwilling mit dem Shader des Originals, Farbe aus `window.GBSTILE.alterFarbe`).
   Wenn ein Zusammenführen dort kollidiert: diese vier Stellen von Hand übernehmen (sie hängen von nichts anderem ab). Ohne sie
   zeigt der Abschnitt keine Reihe „Alter“ (er fragt `GBKAT.opts(typ, { alter: 'grau' })`) – Stile und Varianten gehen trotzdem.
5. **Wünsche an den Katalog** (nicht nötig, nur schöner): eine Deckung „Schiefer“ (Thüringer Schiefer, dunkel blaugrau) – heute nimmt
   „Schiefer und Holz“ das graue Stehfalzblech; eine Farbe „Nussbraun“ für die Waldhütte (heute verwittertes Silbergrau);
   Holzschindeln für „Lärche natur“ auf steilen Dächern (heute grüne Bitumenschindeln); Fensterläden für „Bauerngarten“.
   „Landhaus ocker“ bringt auf steilen Dächern Ziegel – der Berater gibt dazu seinen Hinweis (schweres Dach), keine Warnung.

## Tests

- `node --test viz3/test/unit/garten_stile.test.mjs` (in `tools/check.sh`).
- `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_stile` (bei GitHub: `viz3/extra/garten-stile/tests.txt`).

## Stand

- Stufe 1 (Stile mit Kacheln in den Eigenschaften, ein Schritt im Verlauf): fertig.
- Stufe 2 (Varianten als Bilder, in der Seite gerechnet): fertig.
- Stufe 3 (Alter: neu – vergraut – bemoost, im Garten und in den Bildern): fertig.
- V20p (Lead, 9.12.): Alter mit Foto verwitterter Bretter, Verwitterung und Moos im Shader (oben); die Hilfen des Rahmens (Feld des
  Platz-Finders, Vorschau) bleiben aus den Bildern der Varianten; Test: ein `undefined` brach den Lauf am Ende ab (29/30) – jetzt 34/34.
