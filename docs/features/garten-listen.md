# Garten gestalten – Projektliste, Jahres-Regler, Gartenplan zum Drucken (feat/garten-listen, Stufe E)

> Die Projektliste steht seit V26 unter „Werkzeuge“: **Bauen: Projekte**, links im Bild ([v26-praxis.md](v26-praxis.md)).

Falko, 3.12.2026 („alle Vorschläge“): „**Projektliste** mit Jahr und Stand (Idee – geplant – gebaut) und ein **Jahres-Regler** 2026 →
2040: Bauten erscheinen in ihrem Jahr, Bäume wachsen, Holz vergraut. Ein **Gartenplan als PDF** (Plan, Bilder, Listen, Kosten,
Hinweise) und Bilder der Ansichten zum Zeigen.“ Der Garten entsteht über Jahre, mit eigenem Holz und eigenen Händen – die Liste sagt,
was wann kommt und was es im Jahr kostet. Auftrag: `docs/plans/auftraege/garten-listen.md`.

## Stand

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Jahr und Stand je Ding, die Projektliste, Jahr · Stand in den Eigenschaften | gebaut, Tests `garten_listen` (Browser) und `unit/garten_listen.test.mjs` |
| 2 | Jahres-Regler | gebaut, Test `garten_listen_jahr` |
| 3 | Gartenplan als Druckseite | gebaut, Test `garten_listen_plan` |

## Bedienung

- **Oben in der Leiste „Projekte“** (Kalender-Zeichen) öffnet ein kleines Fenster unter der Leiste – dort, wo „Plan & Listen“ aufgeht;
  immer nur eines der beiden ist offen. Esc schließt es zuerst (die Auswahl bleibt).
  - Oben **„Steht 2026 an“**: was in diesem Jahr gebaut oder gepflanzt werden soll und noch nicht fertig ist, dazu Liegengebliebenes
    aus früheren Jahren („seit 2026“).
  - Darunter **die Jahre** von 2026 bis 2040, die etwas haben (das laufende immer): je Ding der Name (ein Klick zeigt es im Plan oder
    Vogelblick), der **Stand-Chip** – ein Klick schaltet **Idee → geplant → gebaut → Idee** –, das Jahr mit **− / +** und die Kosten
    (alles gekauft; im Tooltip mit eigenem Holz und die Arbeitsstunden). Die geplanten Pflanzen mit ihrem Pflanzjahr (− / +; was
    schon in der Erde steht, bleibt) und einem groben Preis mit Schutz. Je Jahr die Summe: gekauft · mit eigenem Holz · Pflanzen,
    darunter m³ Holz und Arbeitsstunden, „davon Ideen“, „gebaut“.
  - Unten **Zusammen** und „Als Text“ (die Liste zum Kopieren oder Drucken).
- **In den Eigenschaften eines Baus** (unter dem Abschnitt des Dings): **Jahr − / +** und **Stand: Idee · geplant · gebaut**.
- Jede Änderung ist ein Schritt des einen **Rückgängig** (Strg+Z), gehört zum Entwurf und wird mit dem Plan gespeichert.
- Ohne den Rahmen (alte Fenster, Tests): `GGPROJEKTE.oeffne()` zeigt dasselbe Fenster.
- **Jahres-Regler:** das Werkzeug **„Jahr“** in der Reihe über der Ansicht (in jeder Ansicht) zeigt unter der Leiste links einen Regler
  2026 … 2040 mit ◀ ▶ und „Heute“. Er zeigt **den Garten jenes Jahres**: Geplantes späterer Jahre und Ideen verschwinden aus dem
  3D-Garten und aus dem Weg (Türen, Wände, Böden), die Pflanzen stehen in ihrem Alter in jenem Jahr (später Gepflanztes noch nicht),
  Holz, das älter als drei Jahre ist, wird grauer (ab acht Jahren deutlich). Im **Plan** bleiben spätere Dinge und Ideen stehen –
  verschleiert, mit „ab 2031“ oder „Idee“ –, weil man mit ihnen plant. Unter dem Regler: „Der Garten 2031: 3 Bauten · 5 Pflanzen ·
  Bäume 5 Jahre älter · 1 kommt später“. **„Heute“** (oder das Werkzeug noch einmal, „Beenden“) stellt alles genau wieder her.
  Änderungen am Plan, während ein Jahr gezeigt wird, gelten sofort, das Jahr bleibt.
- **Gartenplan drucken** (im Fenster „Projekte“, Knopf oben in der Reihe unten): eine Seite in einem neuen Fenster, A4 mit
  Druck-Stil – „Drucken → Als PDF speichern“ gibt ein sauberes PDF. Darin: Titel, Entwurf mit Namen, Datum; vier Zahlen (Bauten,
  Pflanzen, Kosten gekauft · mit eigenem Holz, Arbeit und Holz); **der Plan im Maßstab** auf der ersten Seite, dahinter seine Tabelle;
  **Bilder der Ansichten** – der Vogelblick über den ganzen Garten und bis zu drei Dinge (das gewählte zuerst, sonst die größten) von
  ihrer freiesten Seite; **Einkaufen, nach Händler** (seit 28.12.2026: alles einmal, was schon steht, ist nicht dabei); die **Projekte
  nach Jahren** mit Stand, Kosten, Holz, Arbeit und Jahressummen (nur, wenn sich der Plan über Jahre verteilt oder schon etwas steht); die
  **Hinweise des Beraters** mit ihren Gründen; **Einkaufsliste** und **Pflanzliste** der Bäume; die **Holz- und Materialliste**, einzeln
  nach den Nummern im Plan; zum Schluss „Unverbindlich, keine Rechtsberatung … Bauamt des Landkreises Hildburghausen“.
- **Maßplan, Materialliste, Pflanz- und Einkaufsliste** aus „Plan & Listen“ sind seit 28.12.2026 Blätter derselben Art (A4, Kopf, Knopf
  „Drucken / als PDF sichern“). Bis 14 Dinge hat jedes seine Nummer und seine Maße, darüber teilen sich gleiche Dinge eine Nummer.

## Entscheidungen

- **Wo Jahr und Stand liegen:** in den Optionen des Dings, `o.jahr` (ganze Jahreszahl 2000–2100) und `o.stand` (`idee`, `geplant`,
  `gebaut`). So gelten sie mit Rückgängig, Entwürfen, Kopie und Speichern (`pav-gbau-v1`) ohne neuen Schlüssel. `GBKAT.opts` lässt beide
  durch (markierte Zeilen `// garten-listen`); fehlt `o.jahr`, gilt **das laufende Jahr**, fehlt `o.stand`, gilt **geplant**. Das
  laufende Jahr ist das des Gartens (`GPLAN.year()`: Spielkalender plus Zeitraffer des Gartens) – so zählen auch die Pflanzen.
- **Jahre 2026 … 2040** in den Knöpfen (2026 ist das Jahr, in dem der Plan beginnt; was vorher stand, ist Bestand des Modells).
  Pflanzen, die früher gepflanzt wurden, stehen unter „vor 2026“.
- **Kosten** sind die der Holz- und Materialliste (`GBLISTE.summe`, auf 10 € gerundet je Ding) – die Summe aller Jahre ist genau die
  Summe oben in der Leiste. **Pflanzen** haben in den Daten keine Preise: grob geschätzt nach Baumschul-Preislisten 2026 – Obstbaum
  Halb- oder Hochstamm 45 €, Kleinbaum 30 €, Strauch und Kletterpflanze 14 €, Staude 4 €, Bodendecker 3 €, Zwiebel oder Wurzel 2 €;
  Wühlmauskorb 6 €, Pfahl mit Band 6 €, Verbiss- und Stammschutz je 4 €, Frostvlies 5 € (`GBPROJ.PFLANZE`, `GBPROJ.SCHUTZ`). Sie
  stehen getrennt neben den Bauten, damit die Bausumme gleich der Leiste bleibt.
- **Arbeitsstunden – geschätzte Faustwerte** (`GBPROJ.STD`, eigene Schätzung, keine Messung): Hersteller von Gartenhaus-Bausätzen
  rechnen für 7–9 m² aus fertigen Teilen zu zweit 2–4 Tage; aus eigenem Holz, gesägt, zugeschnitten und von Hand gefügt das Zwei- bis
  Dreifache – **12 Std. je m² Grundfläche** (Veranda eingerechnet, +6 Std.), Glashaus 9 Std./m², Sauna 14 Std./m² + 10 Std. (Ofen,
  Verkleidung); offene Bauten 5 Std. je m² Dach (mindestens 12); Kleines je Stück (Hochbeet 8, Kompost 6, Bank 6, Schaukel 12, gemauerter
  Grill 14 …); Flächen je m² (Rasen 0,15, Blumenwiese 0,12, Gemüsebeet 0,4, Staudenbeet 0,5, Kies 0,6, Platten mit Bett 1,5, Teich 2,5,
  Mulchweg 0,3; Holzdeck 2,5); Hecken und Zäune je m (Hecke 0,6, Wildhecke 0,8, Zaun 1,2, Sichtschutz 1,8). Eine erste Vorstellung
  vom Aufwand je Jahr, kein Zeitplan – so steht es auch im Fenster.
- **„Steht an“** zeigt geplante Dinge dieses Jahres und frühere, die noch nicht gebaut sind, und Pflanzen dieses Jahres und frühere,
  die noch nicht in der Erde sind. Ideen stehen nie an.
- **Jahres-Regler – was besser liest:** Ideen sind im Jahresbild **nicht zu sehen** (statt als Geister): das Jahresbild zeigt, was in
  jenem Jahr wirklich steht; Geister brauchten ein durchscheinendes Material (ein neues Shader-Programm) und machten das Bild unruhig.
  Im Plan stehen sie verschleiert mit „Idee“. Der Regler beginnt beim laufenden Jahr (frühere Jahre zeigen nichts Neues).
- **Holz vergraut ohne neues Shader-Programm:** Kopien der Holz-Materialien (Fassadenbretter, Konstruktionsholz, Dielen, Lärche –
  nicht die gedimmte Innenverkleidung) mit derselben `onBeforeCompile` und demselben Programmschlüssel, nur die Farbe zum Silbergrau
  ihrer Helligkeit gemischt (30 % ab drei Jahren, 55 % ab acht); der Test prüft, dass jede graue Kopie mit dem Programm ihres
  Originals zeichnet. Zwei Stufen je Holz, höchstens zehn Kopien.
- **Pflanzen im Jahr:** das Vorschau-Alter des Planers (`GPLAN.state.age`, sonst nur 0/5/10/20 über die alten Knöpfe) wird auf
  `Jahr − laufendes Jahr` gesetzt und `GPLAN.view3d()` gerufen; „Heute“ setzt es zurück. Wurde in der Zeit an den Pflanzen etwas
  geändert, speichert „Heute“ den Planer noch einmal mit dem alten Alter (sonst stünde ein Zwischen-Alter im Speicher, das beim Laden
  ohnehin auf 0 fiele).
- **Bilder des Gartenplans** werden aus dem laufenden Modell gerechnet: für jedes Bild die Kamera der Vogelblick-Ansicht für ein Bild
  gesetzt (`GAME.shot`, dann das Bild der Zeichenfläche als JPEG), danach steht die Kamera wieder genau wie vorher. Die Seite öffnet
  zuerst (der Browser erlaubt das Fenster nur beim Klick), zeigt „wird erstellt …“ und bekommt dann Bilder und Inhalt.
- **Ein eigenes Fenster statt eines Teils von „Plan & Listen“:** das Fenster des Rahmens gehört dem Lead; ein Knopf der Leiste ist im
  Vertrag. Beide nehmen denselben Platz und lösen einander ab.

## Aufbau

| Datei | Inhalt |
|---|---|
| `viz3/src/gbau/gb_projekte.js` | `GBPROJ` (rein): `jahrOf`, `standOf`, `weiter`, `arbeit(B)`, `pflanzEur(p)`, `jahre(items, plants, { heute })` → Jahre mit Dingen, Pflanzen, Summen (`summe`, `offen`, `ideen`, `gebaut`), `frueher`, `spaeter`, `gesamt`, `ansteht`; `belegt(R)`, `text(R)` |
| `viz3/src/gg/gg_projekte.js` | `GGPROJEKTE`: das Fenster `#ggproj`, der Knopf der Leiste, der Abschnitt der Eigenschaften (order 25); `daten()`, `setze(id, { jahr, stand })`, `schiebe`, `weiter`, `pflanzJahr(i, d)`, `oeffne()`, `zu()`, `heute()`; der Jahres-Regler `#ggjahr` (Werkzeug `jahr`): `jahr(y)` / `jahr(null)`, `jahrAn`, `jahrAus`, `jahrNun`, `jahrWeg` |
| `viz3/src/gg/gg_gartenplan.js` | `GGGARTENPLAN`: `drucke()` (Fenster, Bilder, Seite), `html({ bilder, datum })`, `bilder(max)`, `massTeile()` (Zeichnung, Tabelle, Stil aus `GBAU.massTeile()`), `hinweise()`, `S` (Zähler, ms der Bilder) |
| `viz3/src/gbau/gb_massblatt.js` | `GBMASS` (rein): die Zeichnung im Maßstab, Nummern, Farben, Tabelle; der Bach kommt aus `STREAM`, in den Gärten des Planers steht in `SITE.heute`, was schon da ist |
| `viz3/src/gbau/gb_einkauf.js` | `GBEINKAUF` (rein): alles, was der Plan braucht, einmal und nach Händler; Stauden nach Art |
| `viz3/src/gbau/gb_blatt.js` | `GBBLATT` (rein): das Blatt zum Drucken, Zeilen einer Liste, Titel des Gartens, Rechtshinweis |
| `viz3/src/gbau/gb_3d.js` | markiert hinzugefügt: `GB3D.jahrSicht(ids)` – einzelne Dinge aus Bild und Weg (Gruppe, Türen, Rasen-Aussparung, Kollision und Böden), nichts neu gebaut |
| `viz3/shell/css/gg_projekte.css` | Aussehen (Klassen `gg-projekte-*`, Fenster `#ggproj`) |
| `viz3/test/garten_listen.py` | Browser mit echter Maus: die Projektliste (Bilder `out/garten_listen/`) |
| `viz3/test/garten_listen_jahr.py` | Browser: der Jahres-Regler mit echter Maus (Bilder `out/garten_listen_jahr/`) |
| `viz3/test/garten_listen_plan.py` | Browser: „Gartenplan drucken“, die Seite, ihre Bilder (HTML, PNG, PDF in `out/garten_listen_plan/`) |
| `viz3/test/unit/garten_listen.test.mjs` | Jahre, Summen gleich `GBLISTE`, Katalog behält beide Felder, Arbeit, Text |

Kosten: nichts vor dem ersten Öffnen (nur Anmelden beim Rahmen); das Fenster rechnet bei jeder Änderung des Plans die Liste neu
(`GBLISTE.summe` je Ding aus dem Zwischenspeicher von `GBAU.built`) – unter 5 ms bei einem Dutzend Dingen. Eine Änderung von Jahr oder
Stand baut das Ding im 3D-Garten einmal neu (die Optionen sind sein Schlüssel in `GB3D`), wie jede andere Option.

## Für den Lead

- **`viz3/src/gbau/gb_katalog.js` `opts()`** – zwei Zeilen, markiert, gleich nach `r.h = …` (weit weg von `innen`):
  ```js
      // garten-listen: the year and the state of a planned thing (gbau/gb_projekte.js) pass through
      if (Number.isInteger(o.jahr) && o.jahr >= 2000 && o.jahr <= 2100) r.jahr = o.jahr;
      if (o.stand === 'idee' || o.stand === 'geplant' || o.stand === 'gebaut') r.stand = o.stand;
  ```
- **`viz3/src/gbau/gb_3d.js`**: eine neue Funktion `jahrSicht(ids)` neben `sichtbar` (markiert `// garten-listen`), am Ende des
  zurückgegebenen Objekts `jahrSicht, // garten-listen` – nur hinzugefügt, nichts umgestellt.
- **„Gartenplan drucken“ auch in „Plan & Listen“** (der Auftrag nennt dort den Knopf; das Fenster gehört dem Rahmen) – ein fertiger
  Zusatz für `viz3/src/gg/gg_rahmen.js`, bis dahin steht der Knopf im Fenster „Projekte“:
  ```diff
  -      h += `<div class="gg-akt"><button type="button" class="gg-btn" data-akt="massplan"…>Maßplan</button>…</div>`;
  +      h += `<div class="gg-akt">${window.GGGARTENPLAN ? '<button type="button" class="gg-btn pri" data-akt="gartenplan" title="Plan, Bilder, Listen, Kosten und Hinweise – zum Drucken oder als PDF">Gartenplan drucken</button>' : ''}<button type="button" class="gg-btn" data-akt="massplan"…>Maßplan</button>…</div>`;
  …
       else if (a === 'massplan') fenster(GBAU.massplan());
  +    else if (a === 'gartenplan') window.GGGARTENPLAN && window.GGGARTENPLAN.drucke(); // garten-listen
  ```
- `modules.txt`: Block `# feat/garten-listen` nach `gg/gg_eigenschaften.js` (`gbau/gb_projekte.js`, `gg/gg_projekte.js`, `gg/gg_gartenplan.js`);
  `parts.txt`: `css/gg_projekte.css` nach `css/gestalten.css`.
- Neue `window`-Namen: `GGPROJEKTE`, `GBPROJ`, `GGGARTENPLAN`. Kein neuer Speicherschlüssel. Keine Fremdquellen. Werkzeug-Id `jahr`
  (order 50), `body[data-gg-jahr]` solange ein Jahr gezeigt wird (die Meldungen rücken dann unter den Regler).
- Im Rahmen genutzt: `GG.leiste.knopf({ id: 'projekte', order: 30 })`, `GG.eigenschaften.teil({ id: 'projekt', order: 25 })`,
  `GG.taste('escape', …, { wenn })` (nur solange das Fenster offen ist), `GG.zeig`, `GG.neu`. Wenn „Plan & Listen“ aufgeht, schließt
  `#ggproj` (Klick auf `#ggtop`, danach `#ggpop` sichtbar); öffnet `#ggproj`, klickt es den Schließknopf von `#ggpop`. Schöner wäre
  später ein `GG.pop`-Ereignis oder `GG.popZu()` im Rahmen.
- Die Leiste wird bei 1280 px Breite eng (ein Knopf mehr); wenn nötig, zeigt der Knopf unter 1400 px nur das Zeichen.
