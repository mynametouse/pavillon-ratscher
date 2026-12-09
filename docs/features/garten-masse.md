# Maße, Einrasten, Griffe, Maßband (Branch `feat/garten-masse`)

Teil von „Garten gestalten“ (Falko, 3.12.2026: der Gartenmodus soll „enorm nützlich … und praktisch“ werden, auch „zur detaillierten
Planung“). Auftrag: `docs/plans/auftraege/garten-masse.md`. Ziel: auf den Dezimeter planen, ohne zu tippen – ein gewähltes Teil zeigt
seine Abstände, es rastet ein, wo man es haben will, Griffe ändern die Größe, ein Maßband misst alles. Zielbild:
`docs/plans/garten_gestalten/1-plan.jpg`.

## Stand (3.12.2026)

| Stufe | Inhalt | Stand |
|---|---|---|
| 1 | `GBMASSE` (rein, mit Tests), Abstands-Schilder des gewählten Teils | fertig |
| 2 | Griffe (Größe ändern) | fertig |
| 3 | Einrasten (Rechnen, Hilfslinien, Aufrufe für andere), Messen in Plan, Vogelblick und zu Fuß | fertig; im Plan rastet es erst mit dem Haken des Leads in `gb_modus.js` (Diff unten) |
| – | mit dem Rahmen `GG` (V20l, `src` ac3439a8 hereingeholt) | fertig: Werkzeug „Messen“, Tasten, Hinweiszeile, Auswahl, ein Schritt im Verlauf je Griff-Ziehen; Test `garten_masse:gg` mit dem echten Rahmen |

Alle drei Browser-Aufträge grün auf Actions (Lauf 47134888140, Stand `53bc1d50b`: 19/19, 11/11, 9/9). Offen: siehe unten.

## Bedienen

- **Abstände.** Das gewählte Teil zeigt im Plan und im Vogelblick gestrichelte Maßlinien mit Schild: zur **Grenze** (immer), zum
  nächsten **Gebäude von heute** (bis 25 m: „2,0 m zur Garage“) und zum nächsten **anderen geplanten Teil** (bis 8 m: „1,8 m zum
  Hochbeet“). Die Linie setzt in der Mitte der Wand an, wenn sie der Grenze oder dem Nachbarn gegenübersteht, sonst an der Ecke; am
  fernen Ende ein Querstrich. Die Schilder **folgen beim Ziehen**. Sie liegen nie unter einer Tafel des Arbeitsplatzes und nie auf
  einem anderen Schild, möglichst auch nicht auf dem gewählten Teil; das Schild einer kurzen Linie zur Grenze steht hinter ihrem Ende,
  außerhalb des Gartens. Im Vogelblick liegen die Linien auf dem Gelände; wo das gewählte Teil (Wände, Dach) sie verdeckt, fehlen sie.
- **Farbe des Schilds zur Grenze** = was der Berater sagt: **grün** ab 3 m (Gebäude), **gelb** Hinweis (Schuppen an der Grenze, offene
  Bauten, Kompost unter 1 m), **rot** nicht erlaubt (Laube oder Sauna unter 3 m), weiß ohne Regel (Kleines, Flächen). Hecken nach dem
  Thüringer Nachbarrecht (Höhe, von der Pflanzenmitte). Ein Gebäude oder Teil näher als 1 m: gelb. Kein Schild rundet auf einen
  ganzen oder halben Meter auf: 2,96 m heißt „2,96 m“, 0,98 m „0,98 m“ (sonst stünde „3,0 m“ neben einer Warnung).
- **Griffe** (im Plan). Acht weiße Quadrate am Umriss (Ecken, Seitenmitten); der Griff unter dem Zeiger wird gelb, der Zeiger zeigt
  die Richtung. Eine Seite ziehen ändert Breite oder Tiefe in 10-cm-Schritten innerhalb der Grenzen des Typs, die Gegenseite bleibt
  stehen; eine Ecke ändert beides. Der neue Umriss, seine Größe („4,0 × 2,4 m“) und seine Abstände stehen sofort da, das Teil im
  3D-Garten folgt höchstens alle 120 ms. An der Grenze des Typs: „größer geht nicht“. **Esc** bricht ab; ein Ziehen ist **ein**
  Schritt für Strg+Z. Feste Maße haben keinen Griff (Zaun: nur die Enden). Ist das Teil auf dem Bildschirm zu klein für Griffe, gibt es
  keine – es lässt sich dann weiter als Ganzes greifen.
- **Einrasten** (sobald der Haken des Leads da ist): beim Schieben die **3-m-Linie** (grüne Hilfslinie, gelbes Schild „3,0 m zur
  Grenze“), **Fluchten** mit Kanten und Mitten von Gebäuden und Teilen (gelbe Hilfslinie), ein **runder Abstand** (1 m bis 5 m zum
  Nächsten, quer zu einer Wand gemessen); beim Drehen **parallel** zur nächsten Grenzseite, zum nächsten Gebäude oder Teil (innerhalb
  von 5°), sonst 15°-Schritte. **Alt** gedrückt: frei.
- **Messen** (Taste **M**; im Arbeitsplatz der Schalter „Messen“): im **Plan** und im **Vogelblick** Punkt für Punkt klicken – jede
  Strecke mit ihrer Länge, ab zwei Strecken „zusammen …“, jeden Meter ein Punkt auf dem Band. Ecken von Gebäuden, Teilen und der
  Grenze, Stämme und geplante Pflanzen **fangen ein** (gelber Ring); auf einer Kante fängt zuerst der **Fußpunkt des Lots** vom letzten
  Punkt – der kürzeste Weg zur Wand oder zur Grenze –, sonst die Kante selbst; Alt: frei. **Eingabe** schließt die Linie ab (sie bleibt
  stehen, der nächste Klick beginnt neu), **Esc** erst abschließen, dann beenden. **Zu Fuß** ein Maßband: **E**, Klick oder der
  Aktionsknopf („Maßband anlegen“) setzt den Anfang dorthin, wohin man schaut; das Band folgt dem Blick, die Meter stehen an seinem
  Ende (dazu „0,4 m höher/tiefer“, wenn das Gelände steigt oder fällt); der zweite Klick hält es fest, der dritte beginnt neu. Die
  Punkte bleiben beim Wechsel der Ansicht stehen.

## Aufbau

| Modul | Aufgabe |
|---|---|
| `viz3/src/gbau/gb_masse.js` (GBMASSE, rein) | `abstaende(item, items, site)` → `{ grenze, bau, teil }` mit beiden Endpunkten (dieselbe Zahl wie `GBREGELN.polyDist`), `text(A)`, `stufe(item, A)` (Farbe wie der Berater), `raste(item, x, y, items, site, { tol, frei })`, `rasteWinkel(item, az, items, site, { tol, schritt, frei, weit })`, `griffe(item, lim)`, `groesse(start, griff, punkt, lim)`, `strecke(punkte)`, `band(länge)`, `bodenpunkt(ursprung, richtung, ground)`, `fang`, `fangAn(punkt, { punkte, kanten }, tol, von)` |
| `viz3/src/gg/gg_masse.js` (GGMASSE) | zwei Einträge in `SITEPLAN.hooks` (der Zeiger **vor** allen anderen – nimmt ihn nur auf einem Griff, beim Messen ist ein Tipp ein Punkt; das Zeichnen nach dem des Modus, über seinen Umrissen), außerhalb des Plans ein eigenes SVG `#ggmasse` über dem Bild; füllt für andere den Zustand des Modus ein |
| `viz3/shell/css/gg_masse.css` | Linien mit dunklem Rand (lesbar auf Rasen wie auf Dach), Schilder als Pillen, Griffe, Hilfslinien, das Band; alle Klassen `gg-masse-…` |

**Für andere** (`window.GGMASSE`, jeden Aufruf absichern):

- `abstaende(item)` → `{ grenze: { d, a, b, aussen }, bau: { d, a, b, name, g, ueber }, teil: { … }, text, stufe }` – auch für ein
  noch nicht gesetztes Teil `{ typ, x, y, az, o }`; `text` ist die fertige Zeile „9,1 m zur Grenze · 2,0 m zur Garage“, `stufe`
  `'ok' | 'hint' | 'warn' | ''`.
- `raste(item, x, y, { frei, tol })` → `{ x, y, linien, art }`; `rasteWinkel(item, az, { frei })` → `{ az, art, name, linien }`. Die
  Hilfslinien zeichnet `GGMASSE` selbst (Plan, Vogelblick, zu Fuß), bis die Maus loslässt, `gbau:zieht { ende: true }` kommt oder
  `raste(null)` gerufen wird.
- `messen(an?)`, `misst`, `messung()` → `{ punkte, teile, summe, fest }`, `punkt(x, y)`, `fertig()`; `zieht` (ein Griff wird gezogen).
- Ereignisse: `ggmasse:messen { on }`, `ggmasse:punkt { n, fest }`, `ggmasse:groesse { id, w, d }` (Ende eines Griff-Ziehens).

Vor dem Start des Modus läuft nichts (die Haken tun nichts, solange `GBAU.on` falsch ist); Hörer, Takt und Überlagerung kommen mit
`gbau:modus { on: true }` und gehen mit „Beenden“ (im Test geprüft).

## Kosten

Kein Zeichenaufruf, kein Dreieck, kein Material, kein Shader-Programm (im Test auf Actions 180 → 180): alles ist SVG über dem Bild – im Plan im
vorhandenen `#topsvg`, sonst in `#ggmasse` (ein Schild sind 2 Knoten, eine Linie 2, ein Griff 1; ein gewähltes Teil rund 35 Knoten).
Der Takt `gg/gg_masse` (nur im Modus), mit `KERN.profile` gemessen: **Plan in Ruhe 0,00 ms** je Bild; **Vogelblick, Kamera dreht um ein
Band mit drei Punkten und ein gewähltes Teil 0,3–0,8 ms**; **zu Fuß, offenes Band, Blick dreht 0,2–0,4 ms** (Actions 3.12. 16:10 mit
dem Verdecken: 0,0 / 0,82 / 0,37 ms – der Läufer war diesmal insgesamt langsamer, die Aufträge brauchten 1,7-mal so lange; 15:35 ohne
Verdecken: 0,005 / 0,31 / 0,19 ms; Chat-Rechner 13:21: 0,0025 / 0,395 / 0,2025 ms; neu gezeichnet wird nur, wenn sich Kamera, Teil oder Band
geändert haben; im Vogelblick prüft jeder Stützpunkt einer Linie zwei Kästen des gewählten Teils). Rechnen in node: `abstaende` 0,26 ms
bei 48 Grenzpunkten, 10 Gebäuden und 20 Teilen, `raste` 0,20 ms, `rasteWinkel` 0,29 ms, `bodenpunkt` 0,006 ms. Ein Griff-Ziehen baut
das Teil höchstens alle 120 ms neu (`GB3D.sync`; im Test 6 Neubauten für 1 m in 0,4 s).

## Entscheidungen

- **Gemessen wird am Grundriss mit Veranda** (wie der Berater: `GBREGELN.wallRect`), waagerecht, Umriss zu Umriss.
- **Flächen** (Rasen, Beete, Teich, Hecken, Zäune) zählen nicht als „nächstes Teil“ – sie liegen auf dem Boden und überschneiden sich mit
  nichts; ein überlapptes Gebäude oder Teil bekommt kein Schild (das sagt der Berater).
- **3-m-Linie** nur für Gebäude (geschlossen oder offen), nicht für Kleines und Flächen. Gerastet wird auf 3,0005 m bzw. 1,0005 m … –
  nie ein Haar darunter, sonst warnte der Berater bei „genau 3 m“ (er fragt `d < 3`). Reichweite 8 Pixel im Plan, höchstens 30 cm.
  Rang: 3-m-Linie (die nächste Grenzseite zuerst; in einer Ecke zwei Seiten), dann Flucht mit Kanten und runder Abstand, dann Mitte auf
  Mitte. Zwei Wünsche in verschiedene Richtungen werden zusammen erfüllt. Ein runder Abstand gilt nur quer zu einer Wand (des Teils oder
  des Nachbarn) und bis 5 m – „3,0 m von Ecke zu Ecke schräg hinüber“ will niemand (im ersten Bild gesehen: 6,0 m schräg zur Werkstatt).
- **Drehen:** „parallel“ gilt auch im rechten Winkel. Parallel zur Grenze ist selten ein ganzer Grad – `az` bekommt dann zwei
  Nachkommastellen; `x`, `y` nach dem Einrasten oder nach einem Griff vier (bisher 10 cm). `okItem`, `GB3D` und der Berater rechnen
  damit; `GBAU.setOpt(id, 'x' | 'y' | 'az', …)` rundet wie bisher.
- **Griffe, ein Schritt je Ziehen:** während des Ziehens schreibe ich Größe und Mitte direkt ins Teil und rufe `GB3D.sync` – nichts
  wird gespeichert, gemeldet oder für Strg+Z festgehalten (so zieht auch der Modus selbst). Am Ende stelle ich den Stand von vorher
  wieder her und trage das Ganze als **eine** Änderung ein: mit `GBAU.setze(id, { w, d, x, y })`, wenn der Modus das hat (Diff unten);
  sonst lege ich das Bild von vorher von Hand auf `GBAU.ui.undo`, schreibe `x`, `y`, `d` direkt (die Mitte wandert um 5 cm, `setOpt`
  rundet auf 10), rufe einmal `GBAU.setOpt(id, 'w', …)` und nehme dessen Zwischenbild wieder herunter. So entsteht genau ein
  `gbau:schritt` und ein `gbau:geaendert` – der eine Verlauf des Rahmens (`GG.verlauf`) zählt richtig mit.
- **Messen:** Längen im Plan (waagerecht), wie alle Maße hier; zu Fuß dazu der Höhenunterschied. Zentimeter bis 10 m, darüber
  Dezimeter. Die Linie liegt als SVG über dem Bild und folgt dem Gelände (alle 75 cm ein Stützpunkt) – sie wird nicht von Gebäuden
  verdeckt (ein Werkzeug, kein Ding im Garten). Zu Fuß gilt immer die Bildmitte („wohin man schaut“), auch bei freier Maus. Ohne den
  Rahmen fängt `gg_masse.js` die Tasten M, Esc und Eingabe selbst ab (M öffnet im Modus dann nicht das Menü); mit dem Rahmen kommen sie
  über `GG.taste`.
- **Verdecken im Vogelblick:** das gewählte Teil als zwei Kästen (Wände bis zur Traufe, Dach von der Traufe bis zum First, aus
  `B.foot` und `B.facts`); ein Stützpunkt der Linie hinter ihnen wird nicht gezeichnet (Rand durch fünfmaliges Halbieren). Andere
  Gebäude verdecken nicht – das wäre ein Strahl gegen die Szene je Stützpunkt; eine Linie quer durch die rote Wand der Laube (im Bild
  von Actions gesehen) war das Störendste.
- **Klassen mit Vorsatz:** die Seite versteckt im Plan alles mit der Klasse `hint` – ein Schild mit `class="… hint"` war da, aber
  unsichtbar (im ersten Bild gefunden); der Test prüft seitdem die sichtbare Fläche jedes Schilds.
- **Nicht gebaut:** Griffe im Vogelblick (der Auftrag nennt den Haken der Draufsicht; dort greift `griff`); Schilder für eine gewählte
  Pflanze, für ein Gebäude von heute oder den Pavillon.

## Testen

- `node --test viz3/test/unit/garten_masse.test.mjs` (in `tools/check.sh`, 9 Tests): bekannte Rechtecke, alle 40 Typen gedreht gegen
  `GBREGELN.polyDist` und `overlap`, Endpunkte auf beiden Umrissen; Schild-Text und Artikel; Farbe gegen `GBREGELN.check` (14 Typen ×
  7 Abstände, Hecken nach ThürNRG); 3-m-Linie (auch in der Ecke; der Berater warnt danach nicht), Flucht, runder Abstand (nicht schräg,
  nicht fern), beides zugleich, Mitte; Winkel; Griffe (Gegenseite bleibt, 10-cm-Schritte, Grenzen des Typs, feste Maße ohne Griff);
  Maßband, Bodenpunkt, Fang (Ecke, Lot, Kante).
- `viz3/test/garten_masse.py` (`viz3/extra/garten-masse/tests.txt`: auf Actions drei Aufträge nebeneinander; hier
  `bash tools/browser_lock.sh python3 viz3/test/run.py --port 9073 --serve garten_masse`), mit echter Maus und Tasten durch den Modus:
  `masse` (nichts vor dem Start; Schilder = `GBREGELN.polyDist`, sichtbar, überdecken sich nicht; folgen beim Ziehen; Sauna 1 m an
  der Grenze rot, Schuppen gelb), `griffe` (acht Griffe, Zeiger; eine Seite 1 m → 1 m breiter, Gegenseite bleibt auf 2 mm; während des
  Ziehens nichts festgehalten, am Ende eine Änderung und ein Schritt; Strg+Z; Ecke; Grenze des Typs; Esc; um 30° gedreht; Zaun; klein
  am Bildschirm), `rasten` (3-m-Linie beim Ziehen mit echter Maus – solange der Haken des Leads fehlt, stellt ihn der Test nach –,
  Hilfslinie, Berater danach ohne Warnung; Alt; die Aufrufe für andere), `messen` (Plan: drei Punkte, Längen, Summe; Ecke und Lot
  fangen, auf 1e-6 m der kürzeste Abstand; Eingabe, Esc; Vogelblick: zwei Klicks, 5 m ± 15 cm, die Überlagerung folgt der Kamera; zu
  Fuß: E setzt, das Band folgt dem Blick, E hält fest), `kosten`, `ende`; dazu allein, mit `?modus=garten&gg=1`: `gg` (der echte
  Rahmen: der Schalter „Messen“ in `#ggwerk`, Klick im Plan ist ein Punkt und wählt nichts, Eingabe/Esc/M über `GG.taste`, die
  Hinweiszeile; ein Teil mit Klick gewählt: Schilder und acht Griffe, kein Schild unter einer Tafel; ein Griff-Ziehen ist ein Schritt
  des Verlaufs – „Rückgängig“ und „Wiederholen“ der Leiste; Esc beim Ziehen gibt auf, das Teil bleibt gewählt; Vogelblick; zu Fuß M
  und E). Bilder in `out/garten_masse/`: `*.jpg` ist das Bild mit der Überlagerung, auf der Seite zusammengesetzt (geht
  immer; die Schrift ist darin die des Rechners), `*.png` die ganze Seite, wo der Rechner ein Bildschirmfoto schafft.

**Kameraflug (V20m, 9.12.):** im gemeinsamen Lauf von V20m war `garten_masse:gg` einmal 8/9 – die Klicks für das Maßband kamen, während
`GGANSICHT` noch in den Plan flog (0,7 s, unter dem Test von `GAME.step` getrieben): der erste Klick beendet den Flug, die Pixel waren
aber mit der fliegenden Kamera gerechnet, der Punkt lag daneben (4,94 statt 4 m). Der Test wartet jetzt nach jedem Wechsel der Ansicht,
bis `GGANSICHT.fliegt` falsch ist (`landen()`), und hält das in der Prüfung fest; gefangen hat nichts (die Klicks sind mit Alt).

**Läufe:** Einheitentests grün (`tools/check.sh`). **Actions, Lauf 47134888140 (3.12. 16:10, Stand `53bc1d50b`, mit
`src` V20l): alle grün – `masse+griffe+rasten` 19/19, `messen+kosten+ende` 11/11, `gg` 9/9**; im Vogelblick steht das Schild zur
Grenze neben seiner Linie, die Linie zur Werkstatt hinter der Laube ist verdeckt (`gg_c_vogel.png`). Davor Lauf 47128277980 (15:35,
Stand `05326bc42`):
`garten_masse:masse+griffe+rasten` **19/19**, `garten_masse:messen+kosten+ende` **11/11**, `garten_masse:gg` (echter Rahmen) 8/9 – rot
war: im Vogelblick lag das Schild zur Grenze unter der Bibliothek (die Linie lief unter sie; Bild `gg_c_vogel.png`). Behoben im
nächsten Stand (Schilder an jeder Stelle der Linie, die zu sehen ist; das gewählte Teil darf zur Not bedeckt werden, eine Tafel nie);
dazu die Linie durch die Wand (s. Entscheidungen). Bilder des Laufs im Artefakt `out`: `garten_masse/*.png` (ganze Seite – diesmal ging
das Bildschirmfoto auf Actions) und `*.jpg` (Bild mit Überlagerung).

## Offen

- **Einrasten im Plan** braucht den Haken in `gb_modus.js` (unten). Geprüft ist es mit einem Stellvertreter im Test, der nach dem
  `move` des Modus dieselben Aufrufe macht; mit dem echten Haken noch nicht.
- **`GBAU.setze`**: der Zweig in `fertig()` ist ungetestet, bis es die Funktion gibt (der Weg ohne sie ist getestet).
- Griffe im Vogelblick und zu Fuß; Schilder für Pflanzen, Gebäude von heute und den Pavillon (nicht im Auftrag).
- Telefon: Griffe haben 16 Pixel Fangweite für Finger; ausprobiert ist es nur mit der Maus.

## Für den Lead

- **Neue `window`-Namen:** `GBMASSE`, `GGMASSE`; Element `#ggmasse`; `body[data-ggmessen]`. **Speicher-Schlüssel:** keine.
  **Quellen/Lizenzen:** keine. **Ereignisse:** `ggmasse:messen`, `ggmasse:punkt`, `ggmasse:groesse`. **Aktion:** `ggmasse:band`
  (nur solange gemessen wird). **Takt:** `gg/gg_masse` (nur im Modus).
- **Gemeinsame Dateien:** ein Block in `viz3/src/modules.txt` (`# feat/garten-masse`, nach `gbau/gb_modus.js`), eine Zeile in
  `viz3/shell/parts.txt` (`css/gg_masse.css` nach `css/gartenbau.css`). Sonst nichts außerhalb meiner Dateien.
- **Haken in `viz3/src/gbau/gb_modus.js`** (`HOOK.move` – Einrasten beim Schieben und Drehen im Plan; ohne ihn rastet im
  Plan nichts, alles andere geht. Dazu, nicht nötig: `GBAU.setze(id, { w, d, x, y })` – mehrere Werte in einer Änderung, `x`/`y` fein;
  gibt es sie, nimmt `gg_masse.js` sie am Ende eines Griff-Ziehens). Passt auf `gb_modus.js` von `src` ac3439a8 (V20l, live),
  `git apply --check` geprüft, Prettier sauber:

```diff
--- a/viz3/src/gbau/gb_modus.js
+++ b/viz3/src/gbau/gb_modus.js
@@ -386,6 +386,24 @@
     changed();
     return true;
   }
+  // garten-masse (handles): several values of a thing in one change – one step of „Rückgängig“, built anew once. x and y keep a
+  // tenth of a millimetre (the middle moves by 5 cm when a side moves by 10).
+  function setze(id, vals) {
+    const it = item(id);
+    if (!it) return false;
+    snap();
+    for (const k of Object.keys(vals)) {
+      if (k === 'az') it.az = ((vals.az % 360) + 360) % 360;
+      else if (k === 'x' || k === 'y') it[k] = Math.round(vals[k] * 1e4) / 1e4;
+      else it.o[k] = vals[k];
+    }
+    const full = GBKAT.opts(it.typ, it.o),
+      def = GBKAT.typ(it.typ).def;
+    it.o = {};
+    for (const q of Object.keys(full)) if (full[q] !== def[q]) it.o[q] = full[q];
+    changed();
+    return true;
+  }
   function duplicate(id) {
     const it = item(id);
     if (!it) return 0;
@@ -517,12 +535,21 @@
       if (g.rot) {
         // the front looks at the pointer; steps of 5°, of 15° near them
         let deg = (Math.atan2(gp[0] - it.x, gp[1] - it.y) * 180) / Math.PI + 90;
-        deg = Math.round(deg / 5) * 5;
-        if (Math.abs(deg / 15 - Math.round(deg / 15)) < 0.34) deg = Math.round(deg / 15) * 15;
+        // garten-masse: parallel to the nearest side of the boundary, building or thing within 5°, else steps of 15° (Alt: free, 1°)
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
       GB3D.move(it.id, it.x, it.y, it.az);
       renderSel(true);
@@ -1608,6 +1635,7 @@
     remove,
     clear,
     setOpt,
+    setze,
     select,
     duplicate,
     undo,
```

- **Rahmen `GG`** (V20l, hereingeholt): angemeldet über `GGQ` sind `GG.werkzeug({ id: 'messen', name:
  'Messen', order: 10, an, schalte, ansichten: ['plan', 'vogel', 'fuss'] })` und `GG.taste` für `'m'`, `'Escape'` (`wenn`: es wird
  gemessen oder ein Griff gezogen), `'Enter'` (`wenn`: es wird gemessen), `'e'` (`ansicht: 'fuss'`, `wenn`: es wird gemessen) – jede
  gibt `true` zurück, wenn sie die Taste genommen hat; `GG.hinweis(text | null)` beim Ein- und Ausschalten; `GG.arm(null)` beim
  Einschalten; `GG.sel` bestimmt das gewählte Teil, solange `GG.on`. Test: `garten_masse:gg` (dritte Zeile in
  `viz3/extra/garten-masse/tests.txt`).
- **Für `griff`:** dieselben zwei Aufrufe (`raste`, `rasteWinkel`) beim Schieben im Vogelblick und zu Fuß, am Ende
  `GGMASSE.raste(null)`; solange `GGMASSE.misst`, gehören Klick und E dem Maßband (nichts wählen, nichts setzen). `GGMASSE.zieht`
  ist wahr, solange ein Griff gezogen wird.
- **Für die Eigenschaften:** `GGMASSE.abstaende(item).text` ist die fertige Zeile, `.stufe` die Farbe. Ich melde keinen eigenen
  Abschnitt in `GG.eigenschaften` an, damit die Zeile nicht doppelt steht.
- **Kleinigkeit in `gb_modus.js` `draw`:** die Maße des Modus an zwei Seiten (`.gb-dim`) stehen 16 bzw. 20 Pixel vor der Wand und
  berühren dort die Griffe in den Seitenmitten – 26 bzw. 30 Pixel (`wpp() * 26`, `wpp() * 30`) wären frei.
