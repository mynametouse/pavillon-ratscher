# natur-sinn: Kann das so stehen, laufen, wachsen?

Falko, 23.12.2026: „stimmig, harmonisch und funktional“, „prüfe auch, was physisch Sinn macht“. Ein Werkzeug sieht jedes geplante Stück an wie ein Zimmermann, ein
Ofenbauer, eine Gärtnerin und ein Elektriker. Was dabei auffiel, ist behoben und als Test festgehalten.

## Was neu ist

- **Prüfwerkzeug** `node tools/pruef/sinn.mjs`: ohne Browser über alle Bauten des Katalogs, alle in Code gebauten Dinge, alle eingerichteten Räume, alle fertigen Ecken (drei Größen, zwei
  Mischungen) und alle fertigen Gärten und Stile. Etwa eine Minute auf freiem Rechner. `--nur bau,ding,raum,ecke,garten`, `--typ laube,sauna`, `--bis 2` (nur bis zu dieser Schwere),
  `--seeds 3` (mehr Mischungen je Garten), `--json liste.json`. `--nur wahl` geht jede Größe, Dachform, Tür, Wand und jedes Fenster eines Baus durch (1.108 Fassungen, auf freiem Rechner ein paar Minuten). Endet mit 1, wenn etwas sofort stört. Einen anderen Arbeitsordner prüft es mit `PAV_ROOT=/pfad node tools/pruef/sinn.mjs …`.
- **Der Berater sagt drei Dinge mehr:** „Vom Dach von ‚Gewächshaus‘ rutscht der Schnee auf ‚Gartenbank‘.“ (nur bei Blech und Glas ab 18°, nur wenn unter der Traufe eine Tür, ein Sitz oder ein Weg liegt); „Für ‚Schuppen‘ weichen drei Sträucher von heute (Haselsträucher, Weißdorn).“ mit dem Grund, wann man roden darf; und „Unter ‚Laube‘ läuft das
  Stromkabel, 3 m lang.“ oder „Quitte steht 1,1 m neben der Wasserleitung.“
- **Sträucher von heute machen Platz:** Wo ein Bau, ein Sitzplatz oder ein Weg geplant ist, wächst die Hecke von heute nicht mehr durch die Wand. Ohne den Bau („Vorher“, gelöscht) steht sie wieder da.
- **Türen und Rohre in jeder Wahl:** Läuft die Traufe über die Tür, ist die Tür so viel niedriger, dass sie unter der Dachrinne aufgeht. Das Rohr des Holzherds in der Außenküche geht durchs Dach statt darunter zu
  enden, Pfosten und Balken weichen ihm aus. Das Rohr der Sauna steht auch bei Pultdach und Veranda 40 cm über der hohen Kante.
- **Maschinen und Fertigung:** Was an nichts hing (Achsen, Schilde, Leuchten, Griffe, Stapelleisten), hat Halt. Das Fenster der Eigenschaften bricht bei den Fertigungsstücken nicht mehr ab.
- **Blüten:** Geplante Gehölze (Holunder, Schneeball, Rosen, Obstbäume) blühen in kleinen Sträußen aus zwölf Blüten statt in weißen Würfeln; Holunder, Schneeball und Eberesche tragen flache Dolden aus sechs solchen Sträußen. Hagebutten und
  Beeren an Sträuchern sind so klein wie in Wirklichkeit.
- **Schnee und Feuer:** Brennt ein geplantes Feuer im Schnee, ist er rundherum gut einen Meter weit getaut (`render/stimmung.js`: das Feuer zählt dort wie ein kleines Dach, der Shader ist derselbe).
- **Behoben** (Auswahl): jede Rinne hat ihr Fallrohr und ihre Regentonne (Satteldächer also zwei; im Bauplan, in der Liste und im Preis), Kamin 40 cm über dem First, Blech um das heiße Rohr in der Holzdecke, Latten auf Querhölzern,
  Fenstergriffe am Rahmen, Lampenschirme am Halter, Insektenhaus mit Dach, Ofenbank ohne Kissen am Rauchrohr, Teehaus mit bequemen Stufen, Feuer in den Ecken neben statt auf dem Weg, Töpfe
  und Laternen nicht im Pfosten, Pflanzen nicht im Belag, kein Obstbaum mitten auf dem Weg, Beete nach der Sonne von heute, keine giftige Eibe in den Stil-Gärten, kein Schaffell unter
  dem Ofen, jede Lampe sagt, womit sie leuchtet. Beim Zuschauen springt keiner mehr zur Seite, wenn zwei eine lange Latte herumschwenken, und in der Pause steht jeder auf seinem eigenen Platz.

## Technik

| Datei | Aufgabe |
|---|---|
| `tools/pruef/welt.mjs` | lädt die echten Module der App in Node; was nur im Browser lebt (Szene, Stoffe, Ton), ersetzt ein stummer Platzhalter |
| `tools/pruef/form.mjs`, `teile.mjs` | Körper aus den echten Dreiecken, Abstand (GJK), Berührung, Gruppen, die zusammenhalten |
| `tools/pruef/stueck.mjs` | ein Bau: schwebt, Tür schlägt an, Durchgang, Rinne ohne Ablauf, heißes Rohr am Holz, Kamin, Stufen, Geländer |
| `tools/pruef/ding.mjs` | ein Ding: schwebt, größer als sein Maß, Sitzhöhe, Lampe ohne Angabe, womit sie leuchtet |
| `tools/pruef/garten.mjs` | ein Garten oder eine Ecke: ineinander, Wegende im Nichts, Weg durch Wand, Wasser, Stamm; Tür frei, Feuer zu nah, Blick gegen die Wand, zu Fuß vom Tor überall hin, Sonne für Beete und Pflanzen |
| `tools/pruef/sinn.mjs` | alles zusammen, nach Schwere geordnet; `BEKANNT` für begründete Ausnahmen |
| `viz3/src/gbau/gb_ideen_sinn.js` | letzter Blick auf einen erzeugten Garten: Bäume treten vom Weg zurück (nur wohin der Pflanzenberater sie lässt), ein Weg endet vor dem Pfosten |
| `viz3/src/gbau/gb_strauch_rein.js`, `gb_strauch.js` | welche Sträucher von heute weichen, Satz des Beraters; Aus- und Einblenden |
| `viz3/src/gbau/gb_traufe_rein.js` | worauf der Schnee vom glatten Dach rutscht |
| `viz3/src/gplan/gp_bluete_form.js` | Form einer Blüte im Bild: ein Strauß aus zwölf Blüten, 60 Dreiecke; eine Dolde sind sechs davon |
| `viz3/src/gbau/gb_spaten_rein.js` | Fundament, Pfosten, Teich oder Baum über einer Leitung im Boden |

Berührung heißt: höchstens 12 mm Luft. Was in einer Gruppe hängt, die weder den Boden noch eine Wand berührt, schwebt. Schwere 1 stört sofort, 2 fällt auf, 3 ist eine Kleinigkeit.

Die Sonnenkarte der Garten-Ideen rechnete mit dem großen Pavillon, der nur eine Idee ist. Darum lagen Schattenstauden in der vollen Sonne. Die Beete gehen jetzt nach `L.s6h` (Garten von heute). Wohin die
Dinge kommen, rechnet weiter wie bisher, damit die ausgesuchten Gärten bleiben, wie sie auf den Karten zu sehen sind.

## Kosten

Kein Takt, kein neues Shader-Programm. Ein Zeichenaufruf mehr, solange geplante Pflanzen blühen, sonst keiner (die übrigen neuen Teile haben die Stoffe der alten). Blüten im
Waldrandgarten, dem mit den meisten Sträuchern: höchstens 140.000 Dreiecke in der Blüte. Sträucher weichen: ein paar Matrizen, einmal beim Setzen.
Die zweite Sonnenkarte kostet beim ersten Garten-Vorschlag rund 40 ms, der Schneehinweis nach jeder Änderung rund 1 ms (gemessen auf dem ausgelasteten Testrechner).

## Tests

- `viz3/test/unit/v25_sinn.test.mjs` (15 Prüfungen): der ganze Katalog ohne schweren Fund; drei Gärten zu Fuß; Gegenproben (falsch Gebautes wird gefunden); Sträucher, Leitungen, Insektenhaus, Rinnen, Schnee vom Dach, Blüten.
- `viz3/test/natur_sinn.py` (`natur_sinn:bauten`, `:maschinen`, `:strauch`, `:ecken`, `:gaerten`, kurz `:blueten`): Bilder der behobenen Stellen, ein Schuppen in der Hecke, Blüten aus der Nähe, Gärten bei Tag, am Abend, im Winter.

## Noch offen

- Kleinigkeiten unter 2 cm (Liste: `node tools/pruef/sinn.mjs`), vor allem Blätter an Uferpflanzen und Kleinkram auf Regalen.
- Nur in der kleinsten oder größten Größe: Beim Wintergarten mit 2,20 m Breite geht die linke Tür 79° auf, dann kommt die Regentonne; die Treppe der größten Wackelbrücke hat keinen Handlauf.
- 68 Dinge sind fertige Modelle aus Dateien; ihre Form sieht das Werkzeug nicht, nur ihre Maße.
- Möbel in Räumen beurteilt `GBINNEN.pruefe` (der Berater der Räume); `--nur raum` fragt ihn für jedes Haus mit jeder Einrichtung.
- „Wasser bergauf“ prüft es nicht: Die Höhen des Geländes stehen nur in den Geländedaten der Seite. Für Bachläufe sagt es der Berater im Planer.

## Für den Lead

Neue Module in `viz3/src/modules.txt`: `gb_ideen_sinn.js`, `gb_spaten_rein.js`, `gb_traufe_rein.js`, `gb_strauch_rein.js`, `gb_strauch.js`, `gp_bluete_form.js`. Zwei Stil-Gärten (Japanisch, Weich und modern) haben Kornelkirschen statt Eiben; ihre Fotos
im Regal zeigen noch die Eiben.
