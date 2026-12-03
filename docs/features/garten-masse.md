# Maße, Einrasten, Griffe, Maßband (Branch `feat/garten-masse`)

Teil von „Garten gestalten“ (Falko, 3.12.2026: der Gartenmodus soll „enorm nützlich … und praktisch“ werden, auch „zur detaillierten
Planung“). Auftrag: `docs/plans/auftraege/garten-masse.md`. Ziel: auf den Dezimeter planen, ohne zu tippen – ein gewähltes Teil zeigt
seine Abstände, es rastet ein, wo man es haben will, Griffe ändern die Größe, ein Maßband misst alles. Zielbild:
`docs/plans/garten_gestalten/1-plan.jpg`.

## Stand

| Stufe | Inhalt | Stand |
|---|---|---|
| 1 | `GBMASSE` (rein, mit Tests), Abstands-Schilder im Plan | fertig; lokal im Browser geprüft (3.12. 12:42, Bilder angesehen) |
| 2 | Griffe (Größe ändern) | gebaut; Browser-Test `garten_masse:griffe` läuft auf Actions (Stand dieses Commits: noch nicht grün gesehen) |
| 3 | Einrasten im Plan (braucht den Haken des Leads, Diff unten), Messen in allen drei Ansichten | gebaut; Rechenteil mit Einheitentests grün; Browser-Tests `rasten`, `messen`, `rahmen`, `kosten` laufen auf Actions |

## Bedienen (Stufe 1)

- Im Plan zeigt das **gewählte Teil** gestrichelte Maßlinien mit Schild: zur **Grenze** (immer), zum nächsten **Gebäude von heute**
  (bis 25 m: „2,0 m zur Garage“) und zum nächsten **anderen geplanten Teil** (bis 8 m: „1,8 m zum Hochbeet“). Die Linien setzen in der
  Mitte der Wand an, wenn sie der Grenze oder dem Nachbarn gegenübersteht, sonst an der Ecke; am fernen Ende ein Querstrich.
- Die Schilder **folgen beim Ziehen** (jedes Bild neu gerechnet).
- Das Schild zur Grenze trägt die Farbe dessen, was der Berater sagt: **grün** ab 3 m (Gebäude), **gelb** = Hinweis (Schuppen an der
  Grenze, offene Bauten, Kompost unter 1 m), **rot** = nicht erlaubt (Laube oder Sauna unter 3 m, außerhalb des Grundstücks), weiß =
  keine Regel (Kleines, Flächen). Hecken nach dem Thüringer Nachbarrecht (Höhe, von der Pflanzenmitte gemessen).
- 2,96 m heißt „2,96 m“, nicht „3,0 m“ – ein Schild darf nicht drei Meter sagen, wenn der Berater darunter warnt.

## Aufbau

| Modul | Aufgabe |
|---|---|
| `viz3/src/gbau/gb_masse.js` (GBMASSE, rein) | `abstaende(item, items, site)` → `{ grenze, bau, teil }` mit beiden Endpunkten (dieselbe Zahl wie `GBREGELN.polyDist`), `text(A)`, `stufe(item, A)` (Farbe wie der Berater), `raste(item, x, y, items, site, { tol, frei })`, `rasteWinkel(item, az, items, site, { tol, schritt, frei })`, `griffe(item, lim)`, `groesse(start, griff, punkt, lim)`, `strecke(punkte)`, `band(länge)`, `bodenpunkt(ursprung, richtung, ground)`, `fang(punkt, punkte, tol)` |
| `viz3/src/gg/gg_masse.js` (GGMASSE) | zeichnet im Plan (ein eigener Eintrag in `SITEPLAN.hooks`, nach dem des Modus – liegt über dessen Umrissen), füllt für andere den Zustand des Modus ein: `GGMASSE.abstaende(item)`, `GGMASSE.raste(item, x, y, opt)`, `GGMASSE.rasteWinkel(item, az, opt)` |
| `viz3/shell/css/gg_masse.css` | Linien mit dunklem Rand (lesbar auf Rasen wie auf Dach), Schilder als Pillen (weiß, grün, gelb, rot), Hilfslinien |

Vor dem Start des Modus läuft nichts (der Haken zeichnet nur bei `GBAU.on`), nach „Beenden“ bleibt nichts (Hörer abgemeldet). Kosten:
kein Zeichenaufruf, kein Dreieck, kein Material, kein Takt – SVG im vorhandenen `#topsvg`; je Neuzeichnen des Plans ein Abstand zur
Grenze, zu den Gebäuden und zu den Teilen: 0,26 ms bei 48 Grenzpunkten, 10 Gebäuden und 20 Teilen (in node auf dem Chat-Rechner
gemessen; `raste` 0,20 ms, `rasteWinkel` 0,29 ms, `bodenpunkt` 0,006 ms).

## Entscheidungen

- **Gemessen wird am Grundriss mit Veranda** (wie der Berater: `GBREGELN.wallRect`), waagerecht, Umriss zu Umriss.
- **Flächen** (Rasen, Beete, Teich, Hecken, Zäune) zählen nicht als „nächstes Teil“ – sie liegen auf dem Boden und überschneiden sich mit
  nichts; ein überlapptes Gebäude oder Teil bekommt kein Schild (das sagt der Berater).
- **Einrasten** (Rechenteil): die **3-m-Linie** gilt für Gebäude (geschlossen oder offen), nicht für Kleines und Flächen; gerastet wird
  auf 3,0005 m bzw. 1,0005 m … – nie ein Haar darunter, sonst warnte der Berater bei „genau 3 m“. Reichweite 8 Pixel im Plan, höchstens
  30 cm. Rang: 3-m-Linie (die nächste Grenzseite zuerst; in einer Ecke zwei), dann Flucht mit Kanten und runder Abstand (1 m, 2 m …
  zum nächsten Gebäude oder Teil), dann Mitte auf Mitte. Zwei Wünsche in verschiedene Richtungen werden zusammen erfüllt.
- **Drehen**: parallel (oder im rechten Winkel) zur nächsten Grenzseite, zum nächsten Gebäude oder Teil innerhalb von 5°, sonst
  15°-Schritte; `frei: true` (Alt) lässt den Winkel, wie er ist. Parallel zur Grenze ist selten ein ganzer Grad – `az` bekommt dann
  zwei Nachkommastellen.

## Testen

- `node --test viz3/test/unit/garten_masse.test.mjs` (in `tools/check.sh`, 9 Tests): bekannte Rechtecke, alle 40 Typen gedreht gegen
  `GBREGELN.polyDist` und `overlap`, Endpunkte auf beiden Umrissen; Schild-Text und Artikel; Farbe gegen `GBREGELN.check` (14 Typen ×
  7 Abstände, Hecken nach ThürNRG); 3-m-Linie (auch in der Ecke, der Berater warnt danach nicht), Flucht, runder Abstand, beides zugleich,
  Mitte; Winkel; Griffe (Gegenseite bleibt, 10-cm-Schritte, Grenzen des Typs, feste Maße ohne Griff); Maßband, Bodenpunkt, Fang.
- `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9073 --serve garten_masse` (`viz3/extra/garten-masse/tests.txt`), mit
  echter Maus durch den heutigen Modus: nichts vor dem Start; Schilder = `GBREGELN.polyDist`; Farben; Schilder folgen beim Ziehen;
  Sauna 1 m an der Grenze rot, Schuppen gelb; nach „Beenden“ nichts übrig. Bilder in `out/garten_masse/`.

## Für den Lead

- **Neue `window`-Namen:** `GBMASSE`, `GGMASSE`. **Speicher-Schlüssel:** keine. **Quellen/Lizenzen:** keine.
- **Gemeinsame Dateien:** je ein Block in `viz3/src/modules.txt` (`# feat/garten-masse`, nach `gbau/gb_modus.js`) und eine Zeile in
  `viz3/shell/parts.txt` (`css/gg_masse.css` nach `css/gartenbau.css`).
- **Haken in `viz3/src/gbau/gb_modus.js`, `HOOK.move`** – Einrasten beim Schieben und Drehen im Plan (ohne ihn rastet nichts; mit ihm
  zeichnet `GGMASSE` die Hilfslinien von selbst, bis `gbau:zieht { ende: true }` kommt oder die Maus loslässt):

```diff
       if (g.rot) {
         // the front looks at the pointer; steps of 5°, of 15° near them
         let deg = (Math.atan2(gp[0] - it.x, gp[1] - it.y) * 180) / Math.PI + 90;
-        deg = Math.round(deg / 5) * 5;
-        if (Math.abs(deg / 15 - Math.round(deg / 15)) < 0.34) deg = Math.round(deg / 15) * 15;
+        // garten-masse: parallel to the nearest side of the boundary or building within 5°, else steps of 15° (Alt: free)
+        const w = window.GGMASSE && GGMASSE.rasteWinkel ? GGMASSE.rasteWinkel(it, deg, { frei: e.altKey }) : null;
+        if (w) deg = e.altKey ? Math.round(w.az) : w.az;
+        else {
+          deg = Math.round(deg / 5) * 5;
+          if (Math.abs(deg / 15 - Math.round(deg / 15)) < 0.34) deg = Math.round(deg / 15) * 15;
+        }
         it.az = ((deg % 360) + 360) % 360;
       } else {
-        it.x = r1(gp[0] + g.dx);
-        it.y = r1(gp[1] + g.dy);
+        // garten-masse: the 3-m line, in line with what stands, a round distance to a neighbour (Alt: free)
+        const x = r1(gp[0] + g.dx),
+          y = r1(gp[1] + g.dy),
+          s = window.GGMASSE && GGMASSE.raste ? GGMASSE.raste(it, x, y, { frei: e.altKey }) : null;
+        it.x = s ? s.x : x;
+        it.y = s ? s.y : y;
       }
```

  Dabei bekommen `it.x`, `it.y` vier und `it.az` zwei Nachkommastellen (bisher 10 cm und ganze Grad) – `okItem` in `gb_modus.js` lässt
  das zu, `GB3D` und der Berater rechnen damit; `setOpt(id, 'x' | 'y' | 'az', …)` rundet wie bisher.
- **Für `griff`:** dieselben zwei Aufrufe beim Schieben im Vogelblick und zu Fuß; am Ende des Ziehens `GGMASSE.raste(null)`.
- **Für die Eigenschaften:** `GGMASSE.abstaende(item).text` ist die fertige Zeile („9,1 m zur Grenze · 2,0 m zur Garage“), `.stufe`
  die Farbe (`'ok' | 'hint' | 'warn' | ''`). Ich melde keinen eigenen Abschnitt in `GG.eigenschaften` an, damit die Zeile nicht doppelt steht.
