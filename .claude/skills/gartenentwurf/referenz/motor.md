# Der Entwurfs-Motor (`viz3/src/entwurf/`)

Reine Rechnung: keine KI, kein Netz, kein DOM (außer im Fenster), nur `gbau/gb_form.js` als Nachbar. Jede Breite, jede Höhe, jeder Umriss.

## Aufruf

```js
import { ENTFENSTER } from '../entwurf/entwurf_fenster.js';
import { ENTDINGE } from '../entwurf/entwurf_dinge.js';
ENTFENSTER.oeffne({ site: ideenOrt(paket), legen: D => GGIDEEN.zeige(ENTDINGE.idee(D)) });
```

Alles, was `oeffne` außer `site` nimmt, ist freiwillig: `T(satz, werte)` die Übersetzung, `abstand` und `darf` Recht und Klima (siehe unten), `antworten` und `info` von letztem Mal, `merke({ antworten, info })` zum Speichern, `legen(D)` der Knopf „In den Garten legen“, `zu()`.

`ENTDINGE.idee(D, { kat, szene })` gibt `{ name, text, worte, items, pflanzen, eben, ecken }`. Mit `boden-eben` in `items` vor dem, was darauf steht, dafür `ENTWHANG.ebenen(idee.items, site, GBIDEEN.bau)` aus `grund/entwuerfe/`, sobald das Gelände fällt.

`site` ist das einfache Objekt, das auch `gbau/gb_ideen.js` liest (`grund/grund_ideen.js` `ideenOrt`, `gg/gg_ideen.js` `site0`): `boundary`, `buildings [{ key, name, foot, h }]`, `doors [{ key, x, y, ax, ay, art }]`, `gate`, `lane`, `trees [[x, y, r, h]]`, `neigh`, `fences`, `belag [{ art, P }]`, `wege [{ L, b }]`, `reserve`, `bach`, `boden`, `ort.lat`. Was fehlt, wird erschlossen: Tor, Haustür, Hauptrichtung.

Ohne Fenster:

```js
const L = ENTWURF.lies(site, { nass: [[x, y]], blick: [[x, y]] });       // Befunde: L.befund
for (const a of ENTWURF.liste(L, antworten)) { const D = ENTWURF.zeichne(L, a.K, antworten, { abstand, darf }); … }
```

| Option | Wofür |
|---|---|
| `antworten` | `{ wer: ['kinder'], wofuer: ['gemuese'], haus: 'sauna', pflege: 'wenig', schutz, bestand, schuppen }` |
| `info` | was jemand im Plan gezeigt hat: `kueche eingang blick einblick nass laut frei`, je `[[x, y]]` |
| `abstand(hoehe, art, id)` | Meter zur Grenze nach dem Recht des Landes: `RECHT.abstand(land, DB.byId.get(id).nachbarrecht, { hoehe }).m`. `id` fehlt bei Hecken und bei der ersten Suche, dann `ENTPFLANZ.abstandAllgemein(hoehe)` |
| `darf(id)` | passt die Pflanze zu Klima und Boden? Was nicht passt, wird übergangen |
| `versuche` | Zeichnungen je Idee (6), weniger ist schneller |

**Zeit:** 0,1 bis 0,3 s für eine Zeichnung, 1 bis 3 s für alle sieben Ideen mit drei Zeichnungen, bei 3.000 m² rund 5 s. `ENTWURF.schritte(…)` hält nach jeder Zeichnung an, so bleibt die Seite wach. In einem Worker braucht es das nicht.

## Aufbau

| Datei | Name | Aufgabe |
|---|---|---|
| `entwurf_raster.js` | ENTRASTER | Raster in der Richtung des Hauses, Masken, Abstände, saubere Umrisse |
| `entwurf_lage.js` | ENTLAGE | Grundstück lesen: Richtung, Sonne, Einblick, Gefälle, Typ, Befunde |
| `entwurf_form.js` | ENTFORM | bestes Rechteck, bester Kreis, weiche Fläche, bester Weg |
| `entwurf_plan.js` | ENTPLAN | ein Entwurf: offene Flächen, Räume, Füllung, Wege, Vorgarten |
| `entwurf_konzept.js` | ENTKONZEPT | die sieben Ideen und wie gut jede passt |
| `entwurf_pflanzung.js` | ENTPFLANZ | Hecken, Bäume, Sträucher, Beete, Möbel, Bauten |
| `entwurf_guete.js` | ENTGUETE | zwölf Punkte, Mängel, Pflegestunden |
| `entwurf_fragen.js` | ENTFRAGEN | Fragen, Zeichen im Plan, daraus das Programm `W` |
| `entwurf_ecken.js` | ENTECKEN | dreißig fertige Ecken: was jede sucht, wo sie in einen Entwurf passt |
| `entwurf_dinge.js` | ENTDINGE | der Entwurf als `items` und `pflanzen` des 3D-Gartens |
| `entwurf_worte.js` | ENTWORTE | jeder Satz ganz, Zahlen als `{ Stellen }`, eine Stelle zum Übersetzen |
| `entwurf_bild.js` | ENTBILD | der Plan als SVG |
| `entwurf_fenster.js` | ENTFENSTER | die Oberfläche: Vorschläge, Fragen, Zeigen, Ecken, Begründungen |
| `entwurf_muster.js` | ENTMUSTER | vierzehn erfundene Grundstücke und zufällige |
| `entwurf.js` | ENTWURF | alles zusammen |

Ein Entwurf `D` hat: `flaechen [{ id, art, name, P, m2, grund }]`, `beete`, `wege`, `bauten`, `baeume`, `straeucher`, `hecken`, `zaun`, `moebel`, `raum` (nach Namen), `guete`, `text.warum`. Punkte `[x, y, 1]` sind Ecken, `[x, y]` werden rund.

## Sprache

Jeder Satz geht ganz durch `ENTWORTE.T('Hier scheint im Mai rund {h} Stunden die Sonne.', { h: 9 })`: der deutsche Satz ist der Schlüssel, Zahlen stehen als Stellen darin. `ENTWORTE.sprache(T)` setzt den Übersetzer der Seite ein (`grund/grund_text.js`), am besten bevor gezeichnet wird, denn ein Entwurf trägt seine Sätze schon bei sich. Namen von Flächen, Ideen, Fragen und Antworten bleiben im Entwurf deutsch, übersetzt werden sie dort, wo sie stehen. Nie einen Satz aus Stücken zusammensetzen: lieber zwei ganze Sätze zur Wahl. Die Übersetzung steht in `viz3/extra/entwurf/englisch.json`; ein neuer Satz braucht dort seine Zeile, sonst ist der Test „every sentence is whole“ rot.

## Etwas ergänzen

- **Eine Idee:** Eintrag in `ENTKONZEPT.KONZEPTE`. Sprache, offene Mitte, Reihenfolge der Räume, Belag, Pflanzung, `eignung(L)` mit einem Satz, der vom Grundstück handelt.
- **Einen Raum:** Funktion in `SETZE` (`entwurf_plan.js`) mit Größe, Verboten und `wert(q)`: Was macht einen Platz dafür gut? Dazu `grund`. Dann in `raeume` der Ideen, in `ENTPFLANZ.richte` einrichten, in `ENTDINGE` übersetzen, in `ENTGUETE` prüfen.
- **Einen Satz:** ganz und mit `T(...)`, Zahlen als Stellen.
- **Eine Frage:** Eintrag in `ENTFRAGEN.FRAGEN`, `wirkt(W, L)` ändert das Programm. Test: Der Plan sieht danach anders aus.
- **Eine Ecke:** in `gbau/gb_szenen_daten.js` bauen, dann eine Zeile in `ENTECKEN.LISTE` (Radius klein und mittel, was sie sucht, wie weit vom Haus).
- **Eine Pflanze:** in `BAEUME` oder `STRAUCH` mit Breite und Höhe aus der Datenbank. Der Test vergleicht beides.

## Was noch fehlt

- Stufen, wo ein Weg auf eine höhere oder tiefere Ebene trifft, und die Lücke in der Mauer dazu. Das Ding `schwellenstufen` gibt es (0,16 m je Stufe, 2 bis 6 Stufen).
- Ganze Flächen im Plan ziehen und danach alles darum herum neu schließen (`ENTPLAN` kann Räume schon mit festem Ort setzen, siehe `ecke`).
- Zwei Entwürfe mischen: der Küchengarten aus dem einen, die Mitte aus dem anderen.
- Pflanzplan mit Arten und Stückzahlen je Beet, Bauabschnitte mit Mengen und Kosten.
