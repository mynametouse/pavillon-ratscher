# Garten gestalten – den Bestand im Entwurf verändern (V20s)

Falko, 9.12.2026 09:39: „Es soll auch alles Bestehende in einem bestimmten Modus verschiebbar sein und wenn wirklich komplett anders
aussehen können. Wenn man neue Gartenideen generiert. Also alles soll grundsätzlich verschiebbar sein und veränderbar.“

## Bedienung

- **Ein Gebäude von heute wählen:** im Regal „Bestand“ der Bibliothek, mit einem Klick im Plan oder (neu) mit einem Klick im Vogelblick.
  Unter seinen Eigenschaften steht der Abschnitt **„Im Entwurf verändern“**:
  - **Verschieben** – ein Schalter: solange er an ist, zieht man das Gebäude im Plan oder im Vogelblick an seinen neuen Platz (die
    Kamera bleibt stehen), **R** dreht es um 15° (mit Umschalt 5°), **Esc** oder der Schalter beendet es. Jedes Ziehen ist ein Schritt
    von „Rückgängig“.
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
  **Wieder stehen lassen** bringt ihn zurück. Im Plan steht er gestrichelt mit „… – gefällt“. Versetzen lässt sich ein Baum nicht – ein
  gewachsener Baum wird gefällt und neu gepflanzt (Gartenplaner).
- **Gilt nur für diesen Entwurf:** ein anderer Entwurf zeigt den Garten von heute; „Vorher“ (V) zeigt den Bestand wie heute, „Nachher“
  den Entwurf. Die Änderungen werden mit dem Plan gespeichert und stehen nach dem Neuladen wieder da – auch außerhalb des Modus, wie die
  geplanten Dinge. Der Plan des Grundstücks (alte Draufsicht, `pav-site`, veröffentlicht als `plan.json`) übernimmt sie nie.
- **Ideen-Geber:** im Regal „Ideen“ der Schalter **„Bestand bleibt | Bestand darf weichen“**. Mit „darf weichen“ geht jede Idee ohne
  ein oder zwei der kleineren Gebäude von heute aus (Carport, Waschhaus, Gewächshaus oder Holzhaus – derselbe Zufall, dieselben): der
  Generator plant auf dem freien Boden, die Skizze zeigt den Garten ohne sie, der Text beginnt mit „Ohne … von heute.“, und der Entwurf
  der Idee hat sie abgerissen. Die Ideen lesen immer den Garten von heute, egal welcher Entwurf gerade gezeigt wird.

## Wie es gebaut ist

| Datei | Inhalt |
|---|---|
| `viz3/src/gbau/gb_bestand.js` | `GBBEST`: die Änderungen eines Entwurfs auf die Welt legen – `setze(best, { leicht })`, `aend`, `weg`, `inWeg`, `basis`, `rechtecke`, `norm`, `zurueck`, `vorher`; Ereignis `gbbest:geaendert` |
| `viz3/src/gg/gg_bestand.js` | `GGBEST`: der Abschnitt „Im Entwurf verändern“, Ziehen im Plan (Haken der Draufsicht, zuerst) und im Vogelblick (eigene Zeiger vor `gg/gg_griff.js`), R und Esc, „Ersetzen …“, Klick im Vogelblick wählt ein Gebäude von heute |
| `viz3/src/gbau/gb_modus.js` | `GBAU.state.best` je Entwurf, in Rückgängig, Entwürfen, Kopie, `draftNew(name, { best })`, Speichern (`pav-gbau-v1` `best`); `GBAU.bestand(key, c)` (ein Schritt) |
| `viz3/shell/css/gg_bestand.css` | Liste „Ersetzen“, gestrichelter Platz im Plan |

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
- **Ziehen ist billig:** solange gezogen wird, bewegt sich nur das Gebäude (`setze(…, { leicht: true })`); Kollisionsraster, Gras und
  Ereignis folgen beim Loslassen.
- **Haken in fremden Dateien** (alle markiert `garten-bestand`): `game/play.js` (`reach`), `garden/garten_in.js` (`pick`),
  `garden/grass.js` (`footRects`), `gplan/gplan.js` (`site()`), `world/siteplan.js` (gespeichert wird `GBBEST.basis`, beim Laden des
  Grundstücksplans werden die Änderungen kurz zurückgenommen und wieder aufgelegt, geänderte Gebäude lassen sich in der alten Draufsicht
  nicht greifen, Beschriftung eines abgerissenen fehlt), `gg/gg_rahmen.js` (`bestand()` kennt abgerissene), `gg/gg_bibliothek.js`
  (Regal „Bestand“), `gg/gg_eigenschaften.js` (Kopf), `gg/gg_ideen.js` (Schalter, Grundstück ohne, Entwurf mit `best`),
  `gg/gg_griff.js` (Umriss eines gewählten Gebäudes von heute im Vogelblick, Hinweiszeile), `garden/trees.js` (`BAUMREG`),
  `core/assets.js` (`instanceVariants`: `it.inst`).

## Tests

- `viz3/test/garten_bestand.py` (echte Maus und Tasten): Abreißen (alles aus, nichts im Grundstück, keine Aktion darin), Rückgängig
  genau wie vorher, Ziehen im Plan und im Vogelblick, R, Esc, Ersetzen (Mitte, Richtung, Größe; ein Schritt), Entwürfe, Vorher, Speichern
  (nie im Grundstücksplan), Neuladen, Ideen mit „Bestand darf weichen“, einen Baum fällen und zurück.

## Offen

- Die Ideen fällen keine Bäume (sie planen um sie herum); Hecken und Büsche von heute lassen sich noch nicht entfernen.
- Schiebetüren und Luken: `bldSet` verschiebt nur ihren Aktionspunkt, nicht ihren Kasten (wie in der alten Draufsicht).
