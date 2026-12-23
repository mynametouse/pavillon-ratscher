# V27 – der Bestand stimmt (`feat/natur-v27`)

Falko, 23.12.2026, 17:33: „ich möchte auch bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken. … auch die Gebäude auf den Nachbargrundstücken möchte ich bewegen können. Die müssen nicht so
ausgefeilt sein, die Bewegungen, aber zumindest minimale Korrekturen. Und Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen.“ Grundlage: V26 (live seit 23.12.2026, 17:10). V27 kommt in zwei
Schritten: **V27a „Der Bestand stimmt“** (hier) und **V27b „Waldgarten“** (unten, folgt).

## V27a: was jetzt geht

| Was | Wie | Wo es steht |
|---|---|---|
| **Jeder Baum, den man sieht** – auch bei Hubert, bei Ronald, am Weg (18.256 gemessene Bäume), jeder Strauch der Hecke und am Bach | anklicken, an seinen Platz ziehen, höher oder breiter machen, „Steht nicht (mehr)“ | Vogelblick, Plan, zu Fuß („Umsetzen“, E) · `ferne`, [v27-ferne.md](v27-ferne.md) |
| **Die Gebäude der Nachbarn** – 19 von Hubert und Ronald, dazu jedes Haus im Umkreis von 250 m | anklicken, ziehen, mit R drehen (1°, mit Umschalt 5°), Pfeiltasten 10 cm, „Steht nicht (mehr)“ | Vogelblick, Plan, Regal „Heute“, Gruppe „Nachbarn“ · `nachbarn`, [natur-fluss.md](natur-fluss.md) |
| **Bäume und Sträucher aller Art setzen**, die schon da stehen – 46 Arten von der Stieleiche bis zur Brombeere | Art wählen, klicken, der nächste Klick setzt den nächsten; Mausrad oder + / − wählt klein, mittel, groß, alt; Esc hört auf. „Noch einer wie dieser“, „Art wandeln“ | Regal „Heute“, Karte „Baum, der schon da steht“ · `arten` |
| **Alles am Luftbild entlang** | In der Leiste „Bäume“ wählen: Jede Krone liegt gepunktet auf dem Foto und lässt sich ziehen, links liegen die Arten offen | „Vergleichen“ → „Luftbild“, Karte „Bäume umsetzen“, „Im Luftbild ansehen“ an jedem Baum · `menue`, [luftbild.md](luftbild.md), [natur-ordnung.md](natur-ordnung.md) |

**Der Grundsatz:** Das ist nie eine Änderung am Entwurf. Es sagt, wie es heute wirklich ist, und gilt in jedem Entwurf, bei „Heute“, im Spiel, für die Berater und die Sonnenkarte. Jeder Zug ist ein Schritt „Rückgängig“, „Zurück zum Grundstand“
stellt den gemessenen Platz wieder her, „Teilen“ veröffentlicht es für alle Geräte. Fällen und Abreißen gibt es weiter nur im eigenen Garten.

## Nahtstellen

- **Nummern der Bäume** (`GBBEST.baum(idx)`, `GG.waehle('baum', idx)`, `'b:' + idx`): `0 …` die Liste des Grundstücks und ergänzte Bäume, `1000000 + i` ein gemessener Baum (`RATSCHER.treeRecs[i]`), `2000000 + i` ein Strauch von heute
  (`STRAUCHREG[i]`), `3000000 + n` ein vom Bewuchs gestreuter Strauch (nur „Steht nicht“). `GBBEST.baum` sagt dazu, `wo` er steht: `garten`, `nachbar`, `umgebung`.
- **Gespeichert** wird im Grundstücksplan: `site.heute.baum` mit `['fern' | 'strauch' | 'wild', x0, y0, dx, dy, h, r, weg]` und `['neu', id, x, y, art, h, r]`, `site.heute.ding` mit `nb-…` (nahe Gebäude) und `haus:<n>` (Häuser ringsum).
  V26 liest einen solchen Plan ohne Fehler und zeigt, was es kennt. **Wer ihn dort ändert und speichert, verliert die neuen Einträge in diesem Browser** (V26 und eine Vorschau von V27 teilen sich den Speicher).
- **Zwei Lagen des Gartens:** Was zum Garten gehört, dreht sich mit ihm (`gbau/gb_rahmen.js`), auch ein Strauch der Hecke. Gemessene Bäume, Gebäude der Nachbarn und Häuser ringsum bleiben stehen.
- **Dinge der Nachbarn sind nicht Falkos Dinge:** `GBBEST.dinge()` nennt sie nicht, nur `dinge({ nachbar: true })`. Rund zwanzig Stellen (Berater, Pflege, Tiere, „Bestand darf weichen“) hätten sonst mit Huberts Werkstatt gerechnet.
- **Unter dem Zeiger** (`GGBEST.treffer(e)` → `{ art, id }`): Krone und Stamm als einfache Körper statt Blatt für Blatt.
- **Kein Netz mehr:** Ein versetzter Baum ist dieselbe Instanz mit einer anderen Matrix, ein versetztes Haus dieselben Ecken im gemeinsamen Netz. Gesetzte Bäume teilen sich je Art einen Satz Netze.

## Behoben, was schon in V26 falsch war

- **Ein ergänzter Baum meldete den falschen Platz:** Seit der Garten an seinem echten Platz liegt (V22g), stand der Baum richtig im Bild, aber Ring, Griff und Treffen suchten ihn bis zu zehn Meter daneben (in der alten Zeichnung).

## Prüfen

- **Ohne Browser:** `viz3/test/nachbau/bestand.mjs` (Verträge mit echten Mausdrücken, danach die Seite neu gestartet mit dem Gespeicherten), `fernbaum.mjs`, `nachbarn.mjs`, `arten.mjs`. Auf einem Rechner ohne die Geodaten `PAV_MEHR=<Ordner mit geo/>` davor,
  sonst stehen dort weder Bäume noch Häuser.
- **Im Browser:** `natur_bestand` (vogel, setzen, plan, fuss; Bilder vorher und nachher), dazu `natur_ferne`, `natur_nachbarn`, `v27_menue` der Themen.
