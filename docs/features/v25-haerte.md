# V25 Härte: alles einmal benutzen

Zweig `feat/natur-haerte`. Ein Test, der wie ein ungeduldiger Mensch jede Karte setzt, zieht, dreht, jeden Knopf drückt, löscht, zurücknimmt,
speichert und neu lädt, und die Behebung dessen, was er gefunden hat.

## Was neu ist

**Falkos Plan geht nicht mehr verloren.** Die Wege, auf denen das passieren konnte, sind zu:

- **Neues Ding, alte Fassung.** Seite und Vorschau teilen sich den Speicher im Browser. Ein einziges Ding, das die ältere Fassung nicht kannte
  (ein Roboter, eine Maschine), machte dort den ganzen Plan „kaputt“: leerer Garten, und die nächste Änderung schrieb ihn leer zurück. Jetzt nimmt
  jede Fassung, was sie kennt, und hebt den Rest beim Plan auf. Ein Satz sagt es: „3 Dinge in deinen Entwürfen gibt es nur in der neueren Fassung.
  Sie bleiben gespeichert und stehen dort wieder da.“ Das gilt auch für wartende Entwürfe, Kopien, Dateien und Pflanzen.
- **Zwei Fenster.** Waren Seite und Vorschau gleichzeitig offen, überschrieb das eine, was im anderen geplant war. Jetzt zeigt ein Fenster, was im
  anderen gespeichert wurde, und schreibt nicht, solange es noch den alten Stand hat.
- **Alter Tab.** Ein Tab, der seit der Fassung davor offen ist, weiß nichts von dem, was im neuen geplant wurde, und schreibt bei der nächsten Änderung
  seinen alten Plan darüber. Das neue Fenster hebt dann sofort auf, was sonst fehlen würde (jeden Entwurf, von dem drei Dinge oder mehr weg wären), und
  sagt, wo es liegt. Das geht auch, wenn es gerade im Hintergrund ist.
- **Frühere Stände.** Der Planer hebt den gezeigten Entwurf von selbst auf: beim Öffnen, nach je zwanzig Minuten Planen und bevor er geleert wird.
  Es bleiben die letzten fünf und von jedem früheren Tag der letzte. Sie stehen eingeklappt im Menü der Entwürfe („+“ neben den Buchstaben):
  „gestern, 21:14 · Laube am Teich · 43 Dinge, 12 Pflanzen · Zurückholen“. Ein zurückgeholter Stand wird ein neuer Entwurf, ersetzt wird nichts.
- **Browser speichert nichts** (privates Fenster, Speicher voll): Das sagt der Planer einmal und zeigt den Weg zur Datei.
- **Als Datei gesichert?** Im selben Menü steht, wann zuletzt: „Noch nie gesichert: Der Plan liegt nur in diesem Browser.“ oder „Zuletzt gesichert:
  gestern, 21:14.“

**Dinge für draußen stehen im Garten.** 22 kleine Dinge aus dem Regal „draußen“ (Gießkanne, Eimer, Tontopf, Körbe, Kissen, Tablett …) ließen sich
nur drinnen auf einen Tisch stellen; ein Klick auf den Rasen tat nichts. Was wirklich eine Wand, eine Decke oder einen Raum braucht, sagt das jetzt
beim Klick: „Hängelampe: hängt an der Decke. Dafür zuerst ein Haus aus dem Regal ‚Bauten‘ setzen, dann hineinklicken.“

## Was behoben ist

| Fund                                                                                                                 | Schwere | jetzt                                                                  |
| -------------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------- |
| Ein Ding, das nur die neuere Fassung kennt, löscht den ganzen Plan                                                   | 3       | `gbau/gb_fremd.js`, siehe oben                                         |
| Zwei offene Fenster überschreiben sich                                                                               | 3       | `core/save.js` (`SAVE.folge`): Plan, Pflanzen, Garten von heute, Ernte |
| Ein alter Tab schreibt seinen alten Plan über den neuen                                                              | 3       | `gg/gg_staende.js` hebt vorher auf, was fehlen würde                   |
| „Als neuen Entwurf kopieren“ verlor alle Kabel und Rohre                                                             | 3       | die Kopie kennt die Enden                                              |
| 22 Dinge aus „draußen“ ließen sich nicht in den Garten stellen                                                       | 3       | `gg/gg_einrichten.js`                                                  |
| Browser hebt nichts auf, und niemand sagt es                                                                         | 3       | eine Meldung, frühere Stände machen vorher Platz                       |
| Im Markt lag „Im Korb: 1 Artikel · 3,49 €“ unter der Uhr, lesbar war nur „Im K“                                      | 2       | unten rechts, ganz zu lesen                                            |
| Kopie, Datei und Vorschlag rundeten jeden Ort auf 10 cm und ganze Grad; Zaunecken klafften                           | 2       | auf ein Zehntel Millimeter                                             |
| „Rückgängig“ merkte sich 40 Schritte, die Liste oben 80: Klicks ohne Wirkung, falsche Reihenfolge beim Wiederholen   | 2       | gleich viele, eine Gruppe ist ein Schritt                              |
| Pultdach mit 25° sprang auf 10° zurück, ein Zaun von 1,05 m war nach dem Laden 1 m hoch                              | 2       | `GBKAT.knapp`: aufgehoben wird, was sonst anders zurückkäme            |
| Dieselbe Wahl noch einmal war ein leerer Schritt in „Rückgängig“                                                     | 1       | kein Schritt, auch bei Anbauten und am Bach                            |
| Zahlenfeld behielt 99 m, wenn 6 m erlaubt sind; ein leeres Feld blieb leer                                           | 1       | zeigt wieder, was gilt                                                 |
| „NaN cm Luft über dem Wasser“ bei der Bohlenbrücke, „-Infinity cm“ im Bauheft des schmalen Schäferwagens             | 1       | Zahlen                                                                 |
| Dachüberstand kam anders aus dem Speicher zurück (5 → 10 cm)                                                         | 1       | Schritte von 5 cm                                                      |
| Rund fünfzig Dinge mit fester Größe zeigten Zahlenfelder, in denen nichts hielt, was man eintippte                   | 1       | die Größe steht als Text da                                            |
| „Rückgängig“ nahm beim Garten von heute nach zwei schnellen Klicks etwas anderes zurück                              | 1       | `gg_bestand.js` fasst nur zusammen, was wirklich oben liegt            |
| Absaugrohr: nach dem Laden ein anderes Maß                                                                           | 1       | das Maß folgt der begradigten Leitung                                  |
| Solarmodul an einer Hauswand, danach das Haus geändert: Fehler bei jeder weiteren Änderung, das Gras wich nicht mehr | 2       | `vs/vs_strom_saum.js` merkt sich den Puffer, nicht das Netz            |
| Stil-Karten des Baumhauses ohne die Pflanzen                                                                         | 1       | `gg/gg_stile.js` fügt nur zusammen, was zusammenpasst                  |
| Freier Bau am Hang, Pfosten in der Hand: Fehler, sobald der Boden drei Meter tiefer liegt                            | 1       | `gbau/gb_frei_rast.js` schlägt dort nichts vor                         |

## V26: Alles bleibt heil

- **„Rückgängig“ hält an, was noch gerechnet wird.** „Gute Aufstellung“ in der Werkstatt braucht einen Moment. Wer gleich danach „Rückgängig“ drückte,
  verlor das, was er vorher gemacht hatte, und die Aufstellung kam trotzdem. Jetzt wird sie angehalten, alles andere bleibt. Für andere Module:
  `const da = GG.verlauf.rechnet('Name', () => { halt = true; })`, und `da()`, sobald es fertig ist.
  Ein fertiger Garten, der noch entsteht, hält genauso an; die nächste Karte geht sofort (`gg_ideen.js`: `kommt`).
- **Kein Einfrieren in großen Plänen.** Mit mehr als 200 bis 300 verschiedenen Dingen und einem Solarmodul baute jede Änderung den ganzen Plan neu, teils
  zweimal. Im Entwurf aus V25b (403 Dinge) kostete eine Bank schieben im Nachbau 16 s Rechenzeit, jetzt 1,4 s. Ursache waren Zwischenspeicher, die bei
  200 bis 400 Dingen geleert werden: Ein größerer Plan leert sie in jeder Runde mittendrin. **Wer ein Ding des Plans gebaut braucht, nimmt `GBAU.built(it)`**
  und legt keinen eigenen Speicher an; ein eigener muss mehr fassen als ein Plan. `nachbau=gross` zählt mit, was ein Klick neu baut.
- **Kräuter ernten.** Im Kräuterbeet lassen sich acht Kräuter schneiden: Thymian, Rosmarin, Salbei, Schnittlauch, Petersilie, Minze, Lavendel,
  Ringelblumen. Kamille, Oregano und Schafgarbe bleiben stehen.
- **Große Wiesen wachsen in „Jahre“ mit:** andere Blumen im ersten, zweiten und fünften Sommer, Schnitt im Juli und im Oktober.
- **Alte Gartentests im Garten von heute.** Auf dem Testrechner zeigt die Seite ohne Angabe den fertigen Pavillon. Sechzig Tests prüften deshalb einen
  Garten, in dem niemand plant. Sie starten jetzt mit `lib.garten(pg, port)`; wo ein Test den Pavillon braucht, stellt er ihn selbst hin.
- **Schutz fürs Aufräumen:** `nachbau=schutz` lädt volle Entwürfe aus V21q bis V25b, vergleicht jedes Ding mit dem, was V25b daraus machte
  (`viz3/test/nachbau/schutz_v25b.json`), nimmt jede Art einmal in die Hand (wählen, schieben, drehen, „Ausführung“ tauschen), nimmt alles zurück, speichert
  und lädt neu.
- **Zwei überholte Tests sind weg:** `garten_gestalt` (dasselbe prüft `natur_ideen:stile`, „Noch eine“ im selben Stil jetzt `garten_ideen_regal`) und
  `garten_umbau_dach` (verglich das Dach des Bungalows vorher und nachher; es ist seit V21i so gebaut, `garten_umbau` prüft es).

## Technik

- `gbau/gb_fremd.js` (rein): `trenne(entwurf, typ, schlüssel)` teilt einen gespeicherten Entwurf in Bekanntes und Wartendes. Eine Leitung oder ein
  Anbau an einem wartenden Ding wartet mit, sonst würde er abgeräumt. Gespeichert neben dem Entwurf als `fremd`, mitgedreht von `gb_rahmen.js`.
- `core/save.js`: `SAVE.folge(schlüssel, fn)` – ein anderes Fenster hat geschrieben. Sofort, wenn das Fenster zu sehen ist, sonst beim Zurückkommen.
  Was sich nicht lesen lässt, bleibt unter `<schlüssel>~alt` liegen.
  `SAVE.ehe(fn)`: Bescheid, sobald ein anderes Fenster geschrieben hat und bevor hier neu gelesen wird.
- `gg/gg_staende.js`, `gg/gg_staende_rein.js`: frühere Stände im Format der Entwurfs-Dateien, höchstens 400.000 Zeichen. Wird der Speicher voll,
  machen sie zuerst Platz.
- `GBAU.alsEins`, `GPLAN.alsEins`: mehrere Änderungen als ein Schritt.

## Der Test

`viz3/test/nachbau/` lässt das ganze gebaute Modell in node laufen, auf einer nachgebauten Seite mit Ereignissen, Feldern und stiller Grafik: ein
Klick kostet Millisekunden statt Sekunden. `haerte_seite.js` und `haerte_teile.js` sind das Skript in der Seite; dasselbe läuft im echten Browser
(`viz3/test/v25_haerte.py`).

| Teil                                                | was er tut                                                                                                                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `nachbau=karten`, `nachbau=karten:um`               | jede Karte jedes Regals mit jedem Knopf, von vorn oder von hinten; Dinge für drinnen in ein Haus                                                                               |
| `nachbau=zufall`                                    | dreimal 14 Minuten Zufall mit festem Startwert, jede Handlung im Protokoll                                                                                                     |
| `nachbau=wechsel`                                   | jedes Fenster unter „Werkzeuge“ in allen drei Ansichten, jeder Knopf darin                                                                                                     |
| `nachbau=speichern+alt+laden+lecks+fremd+zwei`      | voller Plan, Entwürfe aus V21q bis V24 (mit dem Code von damals erzeugt), Kasse, Wachsendes, Unbekanntes; `zwei`: zwei Fenster, ein alter Tab, frühere Stände, voller Speicher |
| `nachbau=heil+gross`, `nachbau=schutz`              | was einmal kaputt war, bleibt heil; ein Klick im großen Plan; alte Entwürfe Ding für Ding (V26)                                                                                |
| `nachbau=rein`                                      | der Katalog allein: jeder Typ an seinen Grenzen, jede Wahl, Zufall                                                                                                             |
| `karten,1…4` · `laden+speichern+wechsel` · `zufall` | dasselbe im echten Browser, so weit die Zeit reicht                                                                                                                            |

Einzeln: `node viz3/test/nachbau/haerte.mjs karten typ=laube`, `… zufall 7`. Dazu die Unit-Tests `v25_haerte`, `gb_fremd`, `gg_staende`, `save`.

## Kosten

Im Betrieb nichts je Bild: Alles hängt an Ereignissen. Ein früherer Stand kostet beim Aufheben rund eine Millisekunde und 5 bis 20 KB.

## Noch offen

- Kleine Dinge stehen draußen auf dem Boden, noch nicht auf einem geplanten Gartentisch. „Den Tisch decken“ wäre der nächste Schritt: Das Ding muss
  dann mitgehen, wenn der Tisch verschoben wird.
