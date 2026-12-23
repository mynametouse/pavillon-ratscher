# Jeder Baum, den man sieht (V27a, `ferne`)

Falko, 23.12.2026: „ich möchte auch bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken.“

**Was geht:** Jeder gemessene Baum ringsum (18.256), jeder Strauch von heute (Hecke am Rand, Büsche am Bach) und jeder vom Bewuchs gestreute Strauch lässt sich anklicken. Bäume und Sträucher von heute zieht man an ihren Platz, schiebt sie mit den Pfeiltasten (10 cm, mit Umschalt 1 m),
macht sie höher oder breiter, oder sagt „Steht nicht (mehr)“. Ein gestreuter Strauch lässt sich nur wegnehmen. Es ist keine Änderung am Entwurf: Es sagt, wie es heute ist, gilt in jedem Entwurf und im Spiel, ist ein Schritt „Rückgängig“ und wird mit „Teilen“ veröffentlicht. Fällen im Entwurf gibt es nur bei den eigenen Bäumen.

- **Vogelblick:** Klick wählt, Ziehen nimmt den Baum dort, wo man ihn anfasst (Krone oder Fuß). Ein Klick allein verschiebt nichts; weiter als 80 m geht kein Zug.
- **Plan:** Tipp auf den Stamm, auch bei den Nachbarn. Der gewählte hat einen Ring in Kronenbreite, eine gestrichelte Linie führt vom gemessenen Platz zum neuen.
- **Zu Fuß:** Klick wählt (Türen, Sitze, Leute gehen vor). „Umsetzen“ oder E nimmt ihn mit: Er steht, wohin man auf den Boden schaut, Klick setzt ihn ab, Q oder Esc lässt ihn, wo er war. Auch die Bäume im eigenen Garten.

## Wie es gebaut ist

| Datei | Was sie tut |
|---|---|
| `gbau/gb_fernbaum_rein.js` (`GBFERNREIN`) | Nummern, Format, Größen, Strahl gegen Krone und Stamm – rein, `test/unit/natur_fernbaum.test.mjs` |
| `gbau/gb_fernbaum.js` (`GBFERN`) | setzt es um: Matrix der Instanz, Eintrag, Kollider, Stamm, Hüllkugeln; findet Bäume unter dem Zeiger, am Stamm, im Bild |
| `gbau/gb_bestand.js` (`GBBEST`) | nimmt die neuen Nummern in allen Baum-Funktionen; `grundState()` hängt die Liste an |
| `gg/gg_bestand.js` (`GGBEST`) | Klick, Zug, Tragen zu Fuß, Fenster |

- **Nummern:** `1000000 + i` = `RATSCHER.treeRecs[i]`, `2000000 + i` = `STRAUCHREG[i]`, `3000000 + n` = der n-te gestreute Strauch, nach dem jemand gefragt hat. Überall, wo ein Baum eine Nummer hat (`GBBEST.baum(idx)`, `GG.waehle('baum', idx)`, `'b:' + idx`), sind sie gültig; in `SITE.trees` kommen sie nie vor.
- **Gespeichert** in `site.heute.baum`: `['fern' | 'strauch', x0, y0, dx, dy, h, r, weg]` (0: wie gemessen) und `['wild', x0, y0, 0, 0, h, r, 1]`, benannt nach dem gemessenen Platz. V26 übergeht solche Einträge.
- **Nichts wird neu gebaut:** Ein Baum ist eine Instanz, Rinde und Krone aller Stufen teilen ihre Matrix. Kein Netz, kein Zeichenaufruf, kein Programm mehr. Vor der ersten Benutzung wird nichts nachgeschlagen.
- **Mitgezogen:** Kollider im Garten (`COL`), Stämme für Fahrzeuge (`WCOL.versetze`), was Fahrzeuge vom Baum wissen (`TREEHIT.versetzt`; ein umgefahrener steht wieder), die Liste der Stämme (`RATSCHER.treeXY`), geplante Dinge, denen ein Strauch weicht (`GBSTRAUCH.versetzt`), und – steht er nun am Garten – die Bäume, mit denen Berater und Sonnenkarte rechnen (`GBFERN.amGarten`).
- **Unter dem Zeiger** (`GGBEST.treffer(e)` → `{ art, id, p }`): Krone und Stamm als einfache Körper statt Blatt für Blatt, alle Bäume im Umkreis von 300 m in 0,5 ms; Häuser, Dinge und Hügel davor verdecken.

## Prüfen

`PAV_MEHR=<Ordner mit geo/trees.b64.json> node viz3/test/nachbau/fernbaum.mjs` (zwei Starts, ohne Browser) · `viz3/test/natur_ferne.py` (echte Maus, drei Ansichten, Bilder, neu geladen).

## Offen

- Bäume, die andere Teile der Welt selbst zeichnen, haben keine Nummer: der Wald an der Klinge (`world/forest.js`), die Linden im Dorfkern, Stadtgrün.
- Ein Baum, der von weit draußen näher als 100 m rückt, bleibt eine Karte (kein gebauter Baum); die Bäume der Umgebung werfen wie bisher keinen Schatten.
