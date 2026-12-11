# Garten gestalten – den Bestand richtigstellen, Entwürfe als Datei (V20v, V20w)

Falko, 10.12.2026: „Was auch blöd war, dass die bestehenden Bäume, die schon da sind, also die großen Bäume, nicht verschoben werden
können. Denn die stehen ja teilweise nicht an der echten Position, aber könnte ich mit ein paar Klicks an die richtige schieben und
dann eben muss ich auch speichern können.“ – angeklickt: die Korrektur gilt **überall als neues Heute** (Planer, alle Entwürfe, Spiel;
dauerhaft, auch auf anderen Geräten). Dies ist Schritt 2 der Reihenfolge im Projektdokument `claude/pavillon-gartenplaner.md`
(„Bestand richtigstellen und speichern“), erster Teil.

## Was neu ist

- **Einen Baum von heute richtigstellen.** Baum wählen (Tipp an den Stamm im Plan, Klick im Vogelblick, Regal „Bestand“) und an seinen
  echten Platz ziehen; die Pfeiltasten schieben um 10 cm, mit Umschalt um 1 m. Im Vogelblick greift man ihn am Fuß oder am Baum selbst
  (Stamm, Krone). Ein Klick allein verschiebt nichts.
- **Das ist keine Änderung des Entwurfs.** Ein gewachsener Baum wird nicht versetzt (im Entwurf fällt man ihn und pflanzt neu) – wer ihn
  schiebt, sagt, wo er wirklich steht. Es gilt sofort überall: in jedem Entwurf, bei „Vorher“, im Spiel, für Berater, Ideen,
  Platz-Finder und Sonnenkarte. Gespeichert wird es mit dem Grundstücksplan in diesem Browser; **Rückgängig** (Strg+Z) nimmt es zurück,
  eine Folge von Pfeiltasten ist ein Schritt. „Zurück zum Grundstand“ stellt den Baum an den Platz aus dem Luftbild.
- **Für andere Geräte** geht die Korrektur mit dem veröffentlichten Planstand mit: Knopf „Teilen …“ in den Eigenschaften des Baums
  öffnet „Teilen“ (wie in der Draufsicht) – „Für alle veröffentlichen“ bzw. der Plan-Code tragen sie. Ein neuerer veröffentlichter Stand
  wird wie bisher beim Laden übernommen.
- **Nach dem Neuladen** steht der Baum von Anfang an richtig, und was um seinen Stamm gemalt und gestreut ist (die abgetretene
  Scheibe, das Laub am Boden, die Grasbüschel), liegt dort. Direkt nach dem Verschieben bleibt das bis zum Neuladen am alten Platz.
- **Im Plan** führt eine dünne gestrichelte Linie vom Platz aus dem Luftbild zum richtiggestellten Baum; der gewählte Baum hat einen
  Ring, in dem man ihn greift (60 % des Kronenradius, mindestens 1 m).
- **Entwürfe als Datei** (Entwürfe-Menü „+“ in der Leiste, Abschnitt „Als Datei“): „Diesen Entwurf sichern“ und „Alle sichern“ laden
  eine JSON-Datei herunter (`Garten-<Name>-<Datum>.json`), „Aus Datei laden …“ legt jeden Entwurf der Datei in einen freien der acht –
  nichts wird ersetzt. Die Datei enthält Bauten, geplante Pflanzen und was der Entwurf am Bestand ändert.
- **Behoben:** „Als neuen Entwurf kopieren“ ließ aus, was der Entwurf am Bestand ändert (Abgerissenes, Verschobenes, Gefälltes); ein
  Entwurf, der nur den Bestand ändert, galt als leer.
- **Behoben:** Im Vogelblick ließ sich ein Baum aus mehr als etwa 30 m nicht anklicken (gesucht wurde nur in der nahen Stufe seiner
  Rinde, die dann nicht gezeichnet wird); jetzt zählt, was von ihm zu sehen ist – auch die Krone.

## V20w – Gebäude und Kleines „Als Heute übernehmen“

Ein Gebäude oder ein kleines Ding von heute lässt sich im Entwurf verschieben und drehen – das ist ein Plan. Steht es in echt schon so
(die Bank steht woanders, das Gewächshaus einen Meter weiter), übernimmt man die Lage:

- **„Als Heute übernehmen“** steht in den Eigenschaften unter den Knöpfen, sobald der Entwurf das Gewählte verschoben oder gedreht hat.
  Der Grundstücksplan nimmt die Änderung, der Entwurf lässt sie los; das Ding bleibt stehen, wo es steht, und steht jetzt in jedem
  Entwurf, bei „Vorher“ und im Spiel so. Ein Schritt von „Rückgängig“ nimmt beides zurück (der Entwurf hat seine Änderung wieder).
- Ein kleines Ding, das richtiggestellt ist, sagt es („Richtiggestellt: 1,6 m, 30° gedreht gegenüber dem Grundstand“) und hat
  **„Zurück zum Grundstand“**. Gebäude verschiebt man im Grundstand weiter auch in der Draufsicht.
- Andere Entwürfe, die dasselbe Ding verschoben haben, behalten ihren Abstand zum (jetzt richtigen) Platz.
- Gespeichert in diesem Browser mit dem Grundstücksplan; für andere Geräte wie bei den Bäumen über „Teilen“.

Technik: `gbau/gb_bestand.js` hält für kleine Dinge eine Grundlage unter der Änderung des Entwurfs (`GRUNDH`, angewandt wird die Summe –
beide drehen um den Drehpunkt des Dings; `GBBEST.grundDing(obj)`, `grundDingState()`, `basis('h:…')`), `world/siteplan.js` trägt sie als
`site.heute.ding = { schluessel: { dx, dy, da } }`; die Grundlage der Gebäude ist die des Grundstücksplans (`site.bld`).
`gg/gg_bestand.js`: `uebernehme(key)`, `grundZurueck(key)`, beide als ein Schritt über `GG.verlauf.gruppe`.

## Technik

| Datei | Änderung |
|---|---|
| `garden/heute_frueh.js` (neu, früh in der Ladereihenfolge) | `HEUTEFIX`: liest `site.heute.baum` aus dem gespeicherten Grundstücksplan, bevor der Boden gemalt wird; `ORIG` (Platz laut `site.js`), `lese`, `liste`, `orte()` |
| `garden/env.js`, `garden/grass.js` (gemeinsam, markiert) | Scheibe und Laub am Boden, Grasbüschel am Stamm fragen `HEUTEFIX.orte()` |
| `gbau/gb_bestand.js` | `GBBEST.grund(L, { probe, schatten })`, `grundState()`, `grundVon(idx)`; ein Baum hat seine Ausgangsmatrix und seinen Ausgangs-Kollider (gefällt: ohne Größe an seinem Platz; richtiggestellt: verschoben); Hüllkugeln aller Meshes mit denselben Instanzen neu; `SITE.trees` trägt den richtigen Platz; `baum(idx)` mit `xs`, `ys`, `richtig`; `baumKey` |
| `world/siteplan.js` (gemeinsam, markiert) | `siteState()` mit `heute: { baum }`, `applySite(…, { heuteBleibt })`, `fullState()` mit `hv: 1`, `SITEPLAN.sichere()`, `SITEPLAN.teilen()` |
| `gg/gg_bestand.js` | Bäume wie die anderen Dinge von heute gezogen und geschoben (`'b:' + Index`), aber über `richte(idx, c)` in den Grundstücksplan statt in den Entwurf; eigener Rückgängig-Schritt; Abschnitt „Standort richtigstellen“; Treffer im Vogelblick über alle Meshes des Baums |
| `gg/gg_datei.js` (neu) | `GGDATEI`: `paket`, `text`, `sichere(alle)`, `lies(text)`, `waehleDatei()` |
| `gg/gg_rahmen.js`, `gg/gg_griff.js`, `gplan/gplan.js` | Entwürfe-Menü „Als Datei“, Kopie mit Bestand; Ring im Vogelblick; das Bild des Grundstücks folgt `baumKey` |

**Format** im Grundstücksplan (`pav-site` in diesem Browser, `plan.json` veröffentlicht):
`site.heute = { baum: [[x0, y0, dx, dy], …] }` – der Baum, den das Grundstück bei (x0, y0) hat, steht dx m östlich und dy m nördlich
davon. Benannt nach seinem Platz, nicht nach seiner Nummer: wird die Baumliste neu erzeugt, behalten die Bäume, die es noch gibt, ihre
Korrektur. Ein veröffentlichter Plan mit `hv: 1` kennt die Korrekturen (ohne `heute`: keine); ein älterer ohne `hv` lässt die eigenen
stehen.

Die Bäume werden immer dort gebaut, wo das Grundstück sie hat, und danach verschoben – dieselben Bäume mit derselben Drehung und Tönung,
gleich was richtiggestellt ist, und die Nummern (auf die sich „gefällt“ in den Entwürfen bezieht) bleiben.

**Datei eines Entwurfs:** `{ art: 'pavillon-ratscher-entwurf', v: 1, ts, entwuerfe: [{ k, name, items, pflanzen, best }] }`.

## Tests

- `viz3/test/garten_richtig.py` (25 Prüfungen seit V20w, echte Maus und Tasten, Download und Dateiauswahl): Tipp im Plan wählt, Ziehen stellt
  richtig (Instanzen, Stamm, Liste, Grundstück der Berater, gespeicherter Plan; Entwurf unberührt); Pfeiltasten als ein Schritt;
  Rückgängig; Vogelblick am Fuß und am Stamm; Hüllkugeln bei 24 m; gefällt und wieder stehend; Entwurf B und „Vorher“; „Teilen …“ über
  dem Arbeitsplatz; veröffentlichte Pläne mit und ohne `hv`; Datei sichern, laden, alle, Kaputtes; Kopie mit Bestand; nach dem Neuladen
  außerhalb des Gartenmodus. V20w: die weiße Bank und das Gewächshaus als Heute übernommen, Rückgängig und Wiederholen, Entwurf B,
  „Zurück zum Grundstand“, nach dem Neuladen.
- Themenliste `viz3/extra/garten-richtig/tests.txt` (23 Tests).

## Offen

- Ein Ding von heute, das es in echt nicht mehr gibt, lässt sich nur im Entwurf entfernen – noch nicht „als Heute“.
- Einen Baum, den es in echt nicht gibt, als „steht nicht“ markieren; einen fehlenden ergänzen; Höhe und Krone anpassen.
- Die Scheibe am Boden folgt erst nach dem Neuladen.
- Die Nachbarbäume rings um den Garten lassen sich im Vogelblick wählen und ebenso richtigstellen; im Plan wählt der Tipp nur die
  eigenen.
