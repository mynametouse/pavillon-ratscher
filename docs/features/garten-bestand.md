# Garten gestalten – den Bestand im Entwurf verändern (V20s, V20t)

> **Seit V65 auch zu Fuß:** Bank, Haus oder Baum von heute ansehen, klicken, hintragen, klicken – dieselben Speicher wie hier, siehe `docs/features/zu-fuss-umstellen.md` („Was heute schon steht“).

Falko, 9.12.2026 09:39: „Es soll auch alles Bestehende in einem bestimmten Modus verschiebbar sein und wenn wirklich komplett anders
aussehen können. Wenn man neue Gartenideen generiert. Also alles soll grundsätzlich verschiebbar sein und veränderbar.“

## Bedienung

- **Ein Gebäude von heute wählen:** im Regal „Bestand“ der Bibliothek, mit einem Klick im Plan oder (neu) mit einem Klick im Vogelblick.
  Unter seinen Eigenschaften steht der Abschnitt **„Im Entwurf verändern“**:
  - **Verschieben** – seit V20u mit der Auswahl an (`docs/features/garten-tempo.md`): man zieht das gewählte Gebäude im Plan oder im
    Vogelblick an seinen neuen Platz (die Kamera bleibt stehen), die **Pfeiltasten** schieben es um 10 cm, **R** dreht es um 15° (mit
    Umschalt 5°). Der Knopf schaltet das Ziehen für diese Auswahl aus, **Esc** gibt die Auswahl frei. Jedes Ziehen ist ein Schritt von
    „Rückgängig“.
  - **↺ ↻** – um 15° um seine Mitte gedreht.
  - **Abreißen** – in diesem Entwurf weg (Bungalow, Holzhaus, Garage, Carport, Gewächshaus, Waschhaus; die Werkstatt lässt sich nur
    verschieben – ihre Maschinen, die Säge und das Aggregat gehören zum Spiel). Es bleibt im Regal „Bestand“ („im Entwurf abgerissen“),
    gewählt bringt **„Wieder aufbauen“** es zurück. Im Plan steht sein Platz gestrichelt mit „… – abgerissen“.
  - **Ersetzen …** – eine Liste mit Bildern: Gartenlaube, Gartenhaus mit Pultdach, Blockbohlenhaus, Kubus, Geräteschuppen, Sauna mit
    Ruheveranda, Gewächshaus, Orangerie, Sitzpavillon, Pergola, Holzlager, Holzterrasse, Gemüsebeet, Gartenteich, Blumenwiese. Das alte
    Gebäude wird abgerissen, das neue steht in seiner Mitte und Richtung, so groß wie das alte, soweit der Typ es zulässt – ein Schritt
    von „Rückgängig“. So kann ein Gebäude von heute ganz anders aussehen.
  - **Zurück** – an seinen Platz von heute.
- **Bäume von heute:** ein Klick auf einen Baum im Vogelblick, ein Tipp an seinen Stamm im Plan oder ein Eintrag „Bäume von heute“ im
  Regal „Bestand“ wählt ihn; **Fällen** nimmt ihn aus diesem Entwurf (keine Krone, kein Stamm, kein Schatten für Sonnenkarte und Berater),
  **Wieder stehen lassen** bringt ihn zurück. Im Plan steht er gestrichelt mit „… – gefällt“. Im Entwurf versetzen lässt sich ein Baum nicht – ein
  gewachsener Baum wird gefällt und neu gepflanzt (Gartenplaner). Steht er im Modell am falschen Platz, stellt man ihn richtig: das
  gilt dann überall, nicht nur im Entwurf (V20v, `garten-richtig.md`).
- **Das Kleine von heute (V20t):** jedes kleine Ding von Falkos Fotos ist ein eigenes Ding – die alte Feuerstelle, Tisch mit Stühlen
  und Schirm, die Wäschestange, der Bretterstapel unter Plane, die Plattenterrasse am Bach (mit grüner Bank, Topf, Stuhl und Laterne;
  die Grablichter bleiben an den Stufen), der Zaun mit Tor am Feldweg, der Pflanztisch, die weiße Bank, der Wassertank, der Liegestuhl,
  die vier jungen Bäume, die zwei Pflanzlöcher und die Trittsteine vom Tor. Im Regal „Bestand“ stehen sie unter **„Kleines von heute“**;
  gewählt (Regal, Tipp im Plan, Klick im Vogelblick) haben sie denselben Abschnitt **„Im Entwurf verändern“**: **Verschieben** (Plan und
  Vogelblick, R dreht), **↺ ↻**, **Entfernen** / **Wieder hinstellen**, **Zurück**. Zaun und Trittsteine lassen sich nur entfernen.
  **Entf** (oder Rücktaste) nimmt Gewähltes von heute aus dem Entwurf – ein Gebäude wird abgerissen, ein kleines Ding entfernt, ein
  Baum gefällt –, wie die Knöpfe, ein Schritt von „Rückgängig“.
  Was dazugehört, geht mit: die Kollision (als gedrehte Kästen wie die der Gebäude), der Sitzplatz der weißen Bank und der Bank am Bach;
  entfernt ist nichts mehr da (kein Kasten, kein Hinsetzen), im Plan steht der Platz gestrichelt mit „… – entfernt“. Die verlegte
  Terrasse hält das Gras unter sich fern, an ihrem alten Platz wächst es wieder.
- **Der Berater kennt das Kleine von heute (V21o):** plant man ein Ding darauf – die Laube auf den Tisch mit Stühlen und Schirm –,
  sagt er es an: ein Hinweis je geplantem Ding, der alles benennt, was daruntersteht („Hier stehen heute Gartentisch und Bank.“), und
  was man tun kann (im Entwurf verschieben oder entfernen, in echt vorher umräumen). Ohne Hinweis bleiben: die Fläche darunter (eine
  Terrasse unter dem Tisch ist richtig), der Zaun und die Hecke, die es nur um unter 10 cm berühren, und das, was darüber hängt.
- **Gilt nur für diesen Entwurf:** ein anderer Entwurf zeigt den Garten von heute; „Vorher“ (V) zeigt den Bestand wie heute, „Nachher“
  den Entwurf. Die Änderungen werden mit dem Plan gespeichert und stehen nach dem Neuladen wieder da – auch außerhalb des Modus, wie die
  geplanten Dinge. Der Plan des Grundstücks (alte Draufsicht, `pav-site`, veröffentlicht als `plan.json`) übernimmt sie nie.
- **Ideen-Geber:** im Regal „Ideen“ der Schalter **„Bestand bleibt | Bestand darf weichen“**. Mit „darf weichen“ geht jede Idee ohne
  ein oder zwei der kleineren Gebäude von heute aus (Carport, Waschhaus, Gewächshaus oder Holzhaus – derselbe Zufall, dieselben): der
  Generator plant auf dem freien Boden, die Skizze zeigt den Garten ohne sie, der Text beginnt mit „Ohne … von heute.“, und der Entwurf
  der Idee hat sie abgerissen. Seit V20t räumt sie dazu weg, was vom Kleinen von heute dort steht, wo sie plant (Tisch, Bänke, Tank,
  Liegestuhl, junge Bäume, Feuerstelle …; „Weggeräumt: …“ im Text) – die Terrasse, der Zaun und die Trittsteine bleiben. Die Ideen lesen
  immer den Garten von heute, egal welcher Entwurf gerade gezeigt wird.

## Wie es gebaut ist

| Datei | Inhalt |
|---|---|
| `viz3/src/gbau/gb_bestand.js` | `GBBEST`: die Änderungen eines Entwurfs auf die Welt legen – `setze(best, { leicht })`, `aend`, `weg`, `inWeg`, `basis`, `rechtecke`, `norm`, `zurueck`, `vorher`; Ereignis `gbbest:geaendert` |
| `viz3/src/gbau/gb_regeln.js` (V21o) | `GBREGELN.check(items, site, { plants, dinge })`: `x.dinge` = die Kleinen von heute als Polygonen `{ name, weg, fehlt, P }` – steht ein geplantes Ding darauf, genau ein Hinweis `hint` `heute-klein` je Ding; Fläche darunter, Streifen unter 10 cm (Zaun, Hecke) und Hängendes zählt nicht; ohne `x.dinge` exakt wie vorher |
| `viz3/src/gg/gg_bestand.js` | `GGBEST`: der Abschnitt „Im Entwurf verändern“, Ziehen im Plan (Haken der Draufsicht, zuerst) und im Vogelblick (eigene Zeiger vor `gg/gg_griff.js`), R und Esc, „Ersetzen …“, Klick im Vogelblick wählt ein Gebäude von heute |
| `viz3/src/gbau/gb_modus.js` | `GBAU.state.best` je Entwurf, in Rückgängig, Entwürfen, Kopie, `draftNew(name, { best })`, Speichern (`pav-gbau-v1` `best`); `GBAU.bestand(key, c)` (ein Schritt); (V21o) `dingeNow()` = die Kleinen von heute in der Entwurfsstellung als Polygonen (`weg`/`fehlt` aus), `recheck()` übergibt sie an `GBREGELN.check` |
| `viz3/shell/css/gg_bestand.css` | Liste „Ersetzen“, gestrichelter Platz im Plan |
| `viz3/src/garden/heute_reg.js` (V20t) | `HEUTE`: die kleinen Dinge von heute als eigene Dinge – `heuteAn(key, name, o)` vor und `heuteAus()` nach einem Block von `garden/garten_heute.js` sammeln, was er gebaut hat: seine Meshes in eine eigene Gruppe (`mergeRoot`: `render/zmerge.js` fasst je Ding zusammen), seine Kollisionskästen, Böden und Sitzplätze; Umriss entlang `o.az` |

- **Gefällte Bäume** stehen als `best.baeume = [Index …]` (ihr Platz in der Baumliste des Grundstücks, `site.js`): ihre Instanzen (Rinde,
  Krone, jede Stufe; auch die Modellbäume Apfel und Fichte) bekommen eine leere Matrix – die alte bleibt gemerkt –, der Kollisionskasten des
  Stamms ist aus. `garden/trees.js` führt dafür `BAUMREG` (Index → Instanzen und Kollisionskasten), `core/assets.js` `instanceVariants`
  meldet die Instanzen der Modellbäume zurück (`it.inst`).
- **Eine Änderung** ist `{ dx, dy, da, weg }`: Meter und Grad **auf** den Platz, den der Plan des Grundstücks dem Gebäude gibt
  (`BUILD[k].dx/dy/da`, Falkos Korrekturen). Verschoben wird mit `bldSet` wie in der alten Draufsicht: Türen, Kollision, Böden, die
  Modelle darin und von Hand gestellte Möbel gehen mit.
- **Abreißen versteckt, zerstört nichts:** die Gruppe des Gebäudes, seine Türflügel und Modelle unsichtbar; seine Kollisionskästen und
  Böden auf eine Bauphase gesetzt, die nie kommt (der alte Wert bleibt gemerkt), seine Türen ebenso; jede Aktion, deren Ort darin liegt,
  ist nicht erreichbar (`game/play.js` fragt `GBBEST.inWeg`), seine Lampen leuchten nicht (`garden/garten_in.js`), das Gras wächst
  wieder (`garden/grass.js`), und im Grundstück für Berater, Ideen und Sonnenkarte fehlt es (`gplan/gplan.js` `site()`). Wieder aufgebaut
  steht alles genau wie vorher (Test: Fingerabdruck der Kollision).
- **Das Kleine von heute** steht im Entwurf als `best['h:' + key] = { dx, dy, da, weg }` (`GBBEST.dinge()`, `GBBEST.schluessel()`,
  `GBBEST.fest(key)`): gedreht wird um seinen Drehpunkt gegen den Uhrzeigersinn wie die Gebäude, die Gruppe bekommt Drehung und Lage, jeder
  Kollisionskasten wird zum gedrehten Kasten (`[9] = { cx, cy, c, s }`, der Kasten von heute bleibt gemerkt), die Höhe folgt dem Boden, die
  Sitzplätze (`GSEATS[].b`) gehen mit. Die Terrasse meldet ihren neuen Platz als kahle Stelle (`GRASS.bare('heute:terrasse', …)`), ihr
  alter Platz wächst wieder zu (`bewuchs/bw_karte.js` fragt `GBBEST.terrasseVerlegt()`). Ihre Bilder in der Bibliothek rechnet
  `tools/garten/bilder.py` wie die der Gebäude von heute an ihrem Platz (Art `heute`).
- **Ziehen ist billig:** solange gezogen wird, bewegt sich nur das Gebäude (`setze(…, { leicht: true })`); Kollisionsraster, Gras und
  Ereignis folgen beim Loslassen.
- **Haken in fremden Dateien** (alle markiert `garten-bestand`): `game/play.js` (`reach`), `garden/garten_in.js` (`pick`),
  `garden/grass.js` (`footRects`), `gplan/gplan.js` (`site()`), `world/siteplan.js` (gespeichert wird `GBBEST.basis`, beim Laden des
  Grundstücksplans werden die Änderungen kurz zurückgenommen und wieder aufgelegt, geänderte Gebäude lassen sich in der alten Draufsicht
  nicht greifen, Beschriftung eines abgerissenen fehlt), `gg/gg_rahmen.js` (`bestand()` kennt abgerissene), `gg/gg_bibliothek.js`
  (Regal „Bestand“), `gg/gg_eigenschaften.js` (Kopf), `gg/gg_ideen.js` (Schalter, Grundstück ohne, Entwurf mit `best`),
  `gg/gg_griff.js` (Umriss eines gewählten Gebäudes von heute im Vogelblick, Hinweiszeile), `garden/trees.js` (`BAUMREG`),
  `core/assets.js` (`instanceVariants`: `it.inst`). Seit V20t: `garden/garten_heute.js` (`heuteAn`/`heuteAus` um jedes Ding),
  `bewuchs/bw_karte.js` (die Terrasse von heute hält das Gras nur fern, solange sie dort liegt), `gg/gg_ansicht.js` (Kameraflug zu einem
  kleinen Ding), `gg/gg_rahmen.js` (Tipp im Plan, Symbole).

## Tests

- `viz3/test/garten_heute.py` (V20t, echte Maus): jedes kleine Ding eine eigene Gruppe, Regal „Kleines von heute“, Tisch wählen und im
  Vogelblick ziehen (Kollision am neuen Platz), R, zweimal Rückgängig genau wie vorher, die Bank mit ihrem Sitzplatz verschoben, entfernt
  (Kasten aus, kein Hinsetzen, gestrichelt im Plan) und wieder hingestellt, Tipp im Plan wählt den Tank, der Zaun nur entfernbar, die
  verlegte Terrasse und das Gras, Vorher, eine Idee räumt weg, Speichern und Neuladen, kein neuer Shader.
- `viz3/test/garten_bestand.py` (echte Maus und Tasten): Abreißen (alles aus, nichts im Grundstück, keine Aktion darin), Rückgängig
  genau wie vorher, Ziehen im Plan und im Vogelblick, R, Esc, Ersetzen (Mitte, Richtung, Größe; ein Schritt), Entwürfe, Vorher, Speichern
  (nie im Grundstücksplan), Neuladen, Ideen mit „Bestand darf weichen“, einen Baum fällen und zurück, die Laube auf den Tisch (ein
  Hinweis mit Namen und Grund; Tisch entfernt – weg; Rückgängig – zurück).
- `viz3/test/unit/garten_berater_kleines.test.mjs` (V21o): Laube auf den Tisch – genau ein Hinweis mit Namen und Grund; Pergola über
  Bank, Tank, Bretterstapel – alle drei im einen; zwei geplante – je einer, nur das eigene; fern – keiner; ohne `dinge` – wie vorher;
  Terrasse darunter, Zaun und Hecke unter 10 cm – kein Hinweis; entfernt oder fehlend – zählt nicht.

## Offen

- Die Ideen fällen keine Bäume (sie planen um sie herum); die Sträucher und Säume der Vegetationsvorlage im Garten lassen sich nicht
  einzeln entfernen (sie wachsen nach der Karte, nicht als Dinge von heute). Die Stämme auf der Feldseite des Wegs gehören nicht zum Garten.
- Der Berater kennt das Kleine von heute (V21o) und nennt, was daraufgeplant ist; die Ideen räumen es weiterhin weg (sie planen auf dem freien Boden).
- Schiebetüren und Luken: `bldSet` verschiebt nur ihren Aktionspunkt, nicht ihren Kasten (wie in der alten Draufsicht).
