# Der Entwurfs-Motor (`viz3/src/entwurf/`)

Reine Rechnung: keine KI, kein Netz, kein DOM (außer im Fenster), nur `gbau/gb_form.js` als Nachbar. Jede Breite, jede Höhe, jeder Umriss.

## Aufruf

```js
import { ENTFENSTER } from '../entwurf/entwurf_fenster.js';
import { ENTDINGE } from '../entwurf/entwurf_dinge.js';
ENTFENSTER.oeffne({ site: ideenOrt(paket), legen: D => GGIDEEN.zeige(ENTDINGE.idee(D, { kat: GBKAT.typ, szenen: GBSZENEN })) });
```

Eingebaut im allgemeinen Planer: `viz3/src/grund/entwurf_ein.js` (Karten im Regal, Fenster, gemerkte Wünsche), `viz3/src/grund/entwuerfe/entw_motor.js` (Recht, Klima, Lasten, Preise, der Lauf neben der Seite) und die Nähte in `viz3/planer/naht_entwurf.py`. In `viz3/extra/entwurf/planer/` liegt noch die erste Fassung davon, die nicht mehr mitwächst. Damit öffnet `ENTEIN.oeffne()` das Fenster über dem 3D-Garten, mit Recht, Klima, Ecken und ebenen Flächen am Hang. Ausprobiert am 28.12.2026 auf seinen Beispielen `hang` (1.557 m²) und `l-form` (777 m²): alle Karten nach vier und nach zwei Sekunden.

Was `oeffne` außer `site` nimmt, ist freiwillig:

| Feld | Wofür |
|---|---|
| `legen(D)` | der Knopf „In den Garten legen“ (ohne das Feld fehlt er); das Fenster schließt der Aufrufer mit `zu()` |
| `offen(an)` | `true` beim Öffnen, `false` beim Schließen: Das Fenster deckt alles zu, ein 3D-Bild dahinter soll so lange ruhen. Das macht das Zeichnen fünf- bis zehnmal schneller |
| `abstand`, `darf` | Recht und Klima, siehe unten |
| `antworten`, `info`, `merke({ antworten, info })` | was jemand beim letzten Mal gesagt hat, und wohin es gespeichert wird |
| `T(satz, werte)` | die Übersetzung, siehe „Sprache“ |
| `zu()` | nach dem Schließen |

`ENTDINGE.idee(D, { kat, szenen, nord })` gibt `{ name, text, worte, items, pflanzen, eben, ecken }`. Mit `szenen: GBSZENEN` stehen die fertigen Ecken als Dinge und Pflanzen darin, gedreht, wie jede es mag, und mit allem, was sie ausmacht; ohne das Feld sagt nur `ecken`, wohin sie gehören. Am Hang kommen die Ergebnisse von `ENTWHANG.ebenen(idee.items, site, GBIDEEN.bau)` (`grund/entwuerfe/`) vor die `items`.

`site` ist das einfache Objekt, das auch `gbau/gb_ideen.js` liest (`grund/grund_ideen.js` `ideenOrt`, `gg/gg_ideen.js` `ort`, für Falkos Garten über `gg/gg_ort.js`): `boundary`, `buildings [{ key, name, foot, h }]`, `doors [{ key, x, y, ax, ay, art }]`, `gate`, `lane`, `trees [[x, y, r, h]]`, `neigh`, `fences`, `belag [{ art, P }]`, `wege [{ L, b }]`, `reserve`, `bach`, `boden`, `ort.lat`. Was fehlt, wird erschlossen: Tor, Haustür, Hauptrichtung.
Was die Karten vom Grundstück wissen, steht daneben, wenn es bekannt ist (`docs/planer/karte.md`):

| Feld | Was der Motor daraus macht |
|---|---|
| `nass { flaechen: [{ ab, umriss, loecher }] }` | wo bei Starkregen Wasser steht, `ab` Meter hoch. Ab 0,3 m kommt kein Raum dorthin (`L.steht`), nur der Teich; Gehölze vertragen dort nasse Füße. Flacher zählt es nur als schlechterer Platz. Steht der halbe Garten im Wasser, weicht nichts mehr aus, der Befund sagt es. Was jemand im Plan zeigt (`info.nass`), zählt dazu |
| `schutz { gebiete: [{ art, name, anteil }] }` | `usg` (Überschwemmungsgebiet) steht als Satz in den Befunden; die übrigen kennt der Berater |
| `feld: true` | nebenan liegt Acker, Wiese oder Weide: Hecken halten in manchen Ländern den doppelten Abstand |
| `ort.boden` | Bodenart, für die Pflanzenwahl |

Ohne Fenster:

```js
const L = ENTWURF.lies(site, { nass: [[x, y]], blick: [[x, y]] });       // Befunde: L.befund
for (const a of ENTWURF.liste(L, antworten)) { const D = ENTWURF.zeichne(L, a.K, antworten, { abstand, darf }); … }
```

| Option | Wofür |
|---|---|
| `antworten` | `{ wer: ['kinder'], wofuer: ['gemuese'], haus: 'sauna', pflege: 'wenig', schutz, bestand, schuppen }` |
| `antworten.bestand` | was heute liegt: `bleibt`, `wege` (Terrasse und Wege dürfen weg) oder `hof` (ein zu großer Hof wird kleiner). `hof` gibt es nur, wo `L.hof.zuviel` stimmt, und dort ist es der Vorschlag des Grundstücks. Der Motor rechnet dann auf `ENTLAGE.ohneHof(L)`; was wegkommt, steht in `rueckbau`. Ein Urteil (`ENTWPRUEF.pruefe`) muss auf `D.L.site` laufen, nicht auf dem Grundstück von heute |
| `info` | was jemand im Plan gezeigt hat: `kueche eingang blick einblick nass laut frei`, je `[[x, y]]` |
| `abstand(hoehe, art, id, breit)` | Meter zur Grenze ab der Mitte der Pflanze, nach dem Recht des Landes: `RECHT.abstand(land, DB.byId.get(id).nachbarrecht, { hoehe }).m`, für `art === 'hecke'` `RECHT.hecke(land, hoehe)` (ohne `id`, dafür mit `breit`). `id` fehlt auch bei der ersten Suche, dann `ENTPFLANZ.abstandAllgemein(hoehe)` |
| `darf(id)` | passt die Pflanze zu Klima und Boden? Was nicht passt, wird übergangen |
| `licht(id)` | Stunden Sonne, die sie braucht, im Maß von `L.sonne` (rund 14 im Mai): 8 für volle Sonne, 3,5 für Halbschatten, 0 für Schatten |
| `nachsehen([{ id, x, y }])` | was der Pflanzen-Berater daran auszusetzen hat: `[{ k: 'licht' oder 'krone' oder …, i: [Nummern] }]`. Zu dunkle Sträucher werden Faulbaum, von zwei Kronen ineinander weicht die kleinere, der Rest geht |
| `versuche` | Zeichnungen je Idee (6), weniger ist schneller |

**Zeit:** 0,1 bis 0,3 s für eine Zeichnung. Das Fenster zeichnet erst jede Idee einmal, dann die schwächeren noch sechsmal und behält die beste: 1 bis 5 s für alles. `ENTWURF.schritte(…)` hält nach jeder Zeichnung an, so bleibt die Seite wach. In einem Worker braucht es das nicht.

## Aufbau

| Datei | Name | Aufgabe |
|---|---|---|
| `entwurf_raster.js` | ENTRASTER | Raster in der Richtung des Hauses, Masken, Abstände, saubere Umrisse |
| `entwurf_schnitt.js` | ENTSCHNITT | Umrisse voneinander abziehen, damit Neues genau an der Kante von heute endet |
| `entwurf_lage.js` | ENTLAGE | Grundstück lesen: Richtung, Sonne, Einblick, Gefälle, Typ, Befunde |
| `entwurf_form.js` | ENTFORM | bestes Rechteck, bester Kreis, weiche Fläche, bester Weg |
| `entwurf_plan.js` | ENTPLAN | ein Entwurf: offene Flächen, Räume, Füllung, Wege, Vorgarten |
| `entwurf_teich.js` | ENTTEICH | der Teich oder Pool, der schon da ist (`site.reserve`, `art: 'becken'` ist ein Pool): welcher zählt, Uferbeete, Zaun für kleine Kinder |
| `entwurf_vorn.js` | ENTVORN | Vorgärten bis 80 m²: Weg, Vorplatz, Tonnen, ein Raum je Vorlage. `ENTVORN.nur(L)`: Das ganze Grundstück ist einer, das Haus steht oft hinter der Grenze (`site.nachbartueren`) |
| `entwurf_klein.js` | ENTKLEIN | Gärten unter 135 m² (Reihenhaus, Hof, kleine Ecke): Räume suchen, Teile hintereinander legen, Weg, Baum, der Platz unter dem alten Baum |
| `entwurf_klein_teile.js` | ENTTEILE | woraus sie bestehen: `TEIL` (Rasen, Becken, Beete, Kies, Sitzplatz, Arbeitsplatz …) und `THEMEN` (welche Vorlage welche Teile hat, was im Schatten an ihre Stelle tritt) |
| `entwurf_schreber.js` | ENTSCHREBER | Schrebergärten im Planer (70 bis 620 m²): Terrasse an der Laube, Räume, alte Wege und Bäume, Wege bis zu jedem Platz |
| `entwurf_schreber_plaene.js` | ENTPARZELLE | welche Vorlage wie gezeichnet wird (`THEMEN`), Nebenflächen, Kompost, Obstbäume |
| `entwurf_schreber_beete.js`, `_wiese.js` | | die siebzehn Grundrisse, jeder eine Funktion `plan(E)` in seinem Rahmen |
| `entwurf_schreber_teile.js` | ENTPARTEILE | woraus sie bestehen: Reihen, Kästen, Teich, Sitzplatz, Spielplatz, Gewächshaus, Hauptweg |
| `entwurf_schreber_wunsch.js` | ENTPARWUNSCH | sucht Sand, Wasser, Feuer, Gewächshaus und Bank den besten Platz, notfalls weicht ein Beet |
| `entwurf_zeichner.js` | ENTZEICHNER | Lineal und Stift für kleine Gärten: Flächen, Dinge, Bäume auf den Zentimeter in einem Rahmen (`D.klein`), Maße der losen Dinge |
| `entwurf_vorlagen.js` | ENTVORLAGEN | **die Vorlagenbibliothek:** neunzehn Gärten, jedes Thema einmal, und welcher auf ein Grundstück am besten passt |
| `entwurf_konzept.js` | ENTKONZEPT | die sieben Arten, wie die Linien eines Gartens laufen, und wie gut jede zum Grundstück passt |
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

`D.grund` ist, was unter und vor den Sträuchern liegt, in wenigen großen Stücken: `saum` (hohes Gras), `mulch`, und wo eine Vorlage `unter` nennt, im Planer die Bepflanzungen `teppich` (Schatten), `polster` (Sonne, auch Böschung) und `kiesbeet` (Sonne, fast eben) neben allem, wo man sitzt und geht.

Ein Entwurf `D` hat: `flaechen [{ id, art, name, P, m2, grund }]`, `beete`, `wege`, `bauten`, `baeume`, `straeucher`, `hecken`, `zaun`, `moebel`, `raum` (nach Namen), `guete`, `text.warum`. Punkte `[x, y, 1]` sind Ecken, `[x, y]` werden rund.

## Sprache

Jeder Satz geht ganz durch `ENTWORTE.T('Hier scheint im Mai rund {h} Stunden die Sonne.', { h: 9 })`: der deutsche Satz ist der Schlüssel, Zahlen stehen als Stellen darin. `ENTWORTE.sprache(T)` setzt den Übersetzer der Seite ein (`grund/grund_text.js`), am besten bevor gezeichnet wird, denn ein Entwurf trägt seine Sätze schon bei sich. Namen von Flächen, Ideen, Fragen und Antworten bleiben im Entwurf deutsch, übersetzt werden sie dort, wo sie stehen. Nie einen Satz aus Stücken zusammensetzen: lieber zwei ganze Sätze zur Wahl. Die Übersetzung steht in `viz3/extra/entwurf/englisch.json`; ein neuer Satz braucht dort seine Zeile, sonst ist der Test „every sentence is whole“ rot.

## Genau statt ungefähr

Gezeichnet wird auf Zellen von 0,2 bis 0,5 m. Alles, was ein Gesetz, eine Wand oder ein Weg von heute verlangt, wird danach an der Linie selbst gemessen:

- Hecken, Bäume und Sträucher: `GBFORM.abstand` zur Grenze und zum Haus (`vomRand`, `vomHaus` in `entwurf_pflanzung.js`).
- Rasen, Wiese, Beete und Plätze: `passend` in `entwurf_dinge.js` schneidet Häuser, Belag und Wege von heute heraus und lässt nichts über die Grenze. Ein Ding hat höchstens 80 Punkte und reicht höchstens 80 m von seiner Mitte: mehr Punkte werden vereinfacht, was größer ist, liegt in Stücken (`stuecke`).
- Wege: `schaden` in `entwurf_plan.js` zählt, wo eine Linie durch Wand, Wasser oder Stamm liefe. Dann bleibt sie näher am gefundenen Verlauf.

## Was nur der Planer bekommt

Falkos eigener Garten behält seine sechzehn Entwürfe, wie sie sind. Was sie verändern würde, fragt `L.site.formen || L.site.ring`: Beides haben nur Grundstücke aus dem Planer. So halten es die geschlossene Hecke (`schliesse`), der große Teich (`weiher`) und die Regel, dass man das Hauptstück von der Terrasse sieht (`gesehen`).

## Etwas ergänzen

- **Eine Vorlage** (ein Thema): Eintrag in `ENTVORLAGEN.LISTE`, und nur dort: Falko will eine einzige Liste ohne Doppeltes. Worum es geht, welche Linien ihr stehen, ihre Ecken (die erste bekommt den besten Platz), Mitte, Belag, Pflanzung, Programm, Licht. Texte in `viz3/extra/entwurf/englisch.json`. Danach `hinweise` null und ein Foto (`docs/features/entwurf.md`).
- **Eine Art, Linien zu führen:** Eintrag in `ENTKONZEPT.KONZEPTE`. Sprache, offene Mitte, Reihenfolge der Räume, Belag, Pflanzung, `eignung(L)` mit einem Satz, der vom Grundstück handelt.
- **Einen Raum:** Funktion in `SETZE` (`entwurf_plan.js`) mit Größe, Verboten und `wert(q)`: Was macht einen Platz dafür gut? Dazu `grund`. Dann in `raeume` der Ideen, in `ENTPFLANZ.richte` einrichten, in `ENTDINGE` übersetzen, in `ENTGUETE` prüfen.
- **Einen Satz:** ganz und mit `T(...)`, Zahlen als Stellen.
- **Eine Frage:** Eintrag in `ENTFRAGEN.FRAGEN`, `wirkt(W, L)` ändert das Programm. Test: Der Plan sieht danach anders aus.
- **Eine Ecke:** in `gbau/gb_szenen_daten.js` bauen, dann eine Zeile in `ENTECKEN.LISTE` (Radius klein und mittel, was sie sucht, wie weit vom Haus).
- **Eine Pflanze:** in `BAEUME` oder `STRAUCH` mit Breite und Höhe aus der Datenbank. Der Test vergleicht beides.

## Was noch fehlt

- Geländer, wo eine Terrasse mehr als einen Meter über dem Boden davor liegt.
- Sträucher von heute (`site.busch`): Hecken kennt der Motor über `things`, einzelne Sträucher noch nicht. Ein Beet darüber nimmt sie weg.
- Pflanzen anderer Klimazonen: `BAEUME` und `STRAUCH` sind für Mitteleuropa. `darf` lässt weg, was nicht passt, bringt aber nichts Neues; dafür braucht es Listen je Zone aus der Pflanzendatenbank.
- Ganze Flächen im Plan ziehen und danach alles darum herum neu schließen (`ENTPLAN` kann Räume schon mit festem Ort setzen, siehe `ecke`).
- Zwei Entwürfe mischen: der Küchengarten aus dem einen, die Mitte aus dem anderen.
- Pflanzplan mit Arten und Stückzahlen je Beet, Bauabschnitte mit Mengen und Kosten.
