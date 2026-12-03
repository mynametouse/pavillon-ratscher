# Garten gestalten – Anfassen im Vogelblick und zu Fuß, Vorschau, Schnellleiste (`feat/garten-griff`)

Hilfs-Agent `griff` des Straßen-Chats (Auftrag `docs/plans/auftraege/garten-griff.md`, gemeinsamer Teil `garten-gemeinsam.md`).
Falko, 3.12.2026: Dinge und Pflanzen setzen „sowohl beim Begehen als auch bei der Draufsicht“ – überall dieselbe Bedienung. Zielbild:
`docs/plans/garten_gestalten/2-zu-fuss.jpg`.

## Stand

| Lieferung | Inhalt | Stand |
|---|---|---|
| 1 | Vorschau (Bau, Vorlage, Fläche, Hecke, Pflanze) und Setzen zu Fuß; im Vogelblick folgt das Gewählte dem Zeiger, Klick setzt | gebaut, siehe „Getestet“ |
| 2 | Vogelblick: Klick wählt, Ziehen verschiebt, Ring dreht, Zeiger zeigt, was genommen würde | gebaut, siehe „Getestet“ |
| 3 | Schnellleiste 1–8, E fasst Vorhandenes an, Abstecken von Flächen, Hecken, Zäunen, Wegen | offen |

## Bedienen

**Zu Fuß** (Ansicht „Begehen“ bzw. „Zu Fuß“), sobald etwas gewählt ist (Katalog, Bibliothek, `GGGRIFF.arm`):

- Das Gewählte steht **durchscheinend dort, wohin man schaut** – wo das Fadenkreuz den Boden trifft, 2 bis 14 m entfernt (bei großen
  Teilen mindestens so weit, dass man nicht darin steht), die **Front zum Betrachter**, in sauberen 15°-Schritten der Himmelsrichtung.
- **Mausrad dreht** (15°, mit Umschalt 5°) – eine so gewählte Richtung bleibt, auch wenn man sich umsieht. **R** dreht ebenfalls.
- **Klick setzt** – und sonst nichts (keine Tür geht auf, das Spiel handelt nicht). Das Teil **bleibt gewählt**, um mehrere zu setzen;
  eine ganze Vorlage wird einmal gesetzt. **Q, Esc oder die rechte Maustaste** beenden. **Strg+Z** nimmt das Letzte zurück.
- Über der Vorschau ein **Schild**: Name · Maß · Kosten grob, darunter der Stand in Worten – grün „passt hier · 9,1 m zur Grenze ·
  2,0 m zur Garage · Veranda nach Westen: Abendsonne“, gelb ein Hinweis des Beraters, rot der Grund, warum es hier nicht geht. Die
  Vorschau selbst und ihr Umriss am Boden tragen dieselbe Farbe.
- **Alt gedrückt** gibt die Maus frei (für Bibliothek und Eigenschaften), losgelassen dreht sie wieder den Blick; das Menü geht dabei
  nicht auf.
- Ist die Maus nicht gefangen (Einstellung „Maus fangen: aus“, Browser lehnt ab), folgt die Vorschau dem **Zeiger**, Ziehen dreht den
  Blick, ein Klick ohne Ziehen setzt.
- Pflanzen genauso: der Baum, wie er in zehn Jahren dasteht, dazu am Boden der **Ring der ausgewachsenen Krone**. Was gesetzt wird,
  soll man sehen – „im Garten: an“ wird dabei eingeschaltet.

**Vogelblick** (Ansicht „3D“ bzw. „Vogelblick“):

- Gewähltes folgt dem Zeiger über den Boden; **Klick setzt**, **R** dreht um 15° (Umschalt+R zurück), **Umschalt+Mausrad** dreht fein
  (5°). Das Mausrad allein zoomt wie immer, Ziehen dreht die Kamera.
- Ohne Gewähltes: der Zeiger zeigt gestrichelt, was ein Klick nehmen würde. **Klick wählt** (gelber Umriss, Ring mit Knopf vor der
  Front), ein zweiter Klick auf dasselbe nimmt das, was dahinter oder darunter liegt (die Terrasse unter der Pergola). **Ziehen
  verschiebt** über den Boden – der gegriffene Punkt bleibt unter dem Zeiger; Umriss und Schild zeigen dabei, ob der Platz passt.
  **Der Knopf am Ring dreht** (15°-Schritte, mit Umschalt frei). **Entf** löscht, **Esc** bricht ein Ziehen ab, ein Klick auf freien
  Boden hebt die Auswahl auf. Ziehen auf freiem Boden dreht weiter die Kamera.
- Pflanzen werden an Stamm oder Krone gegriffen; eine schon eingepflanzte bleibt stehen.

## Entscheidungen (ohne Rückfrage, 3.12.2026)

- **Mausrad im Vogelblick zoomt weiter.** Der Auftrag nennt „R or the wheel turns it“; der Plan und die Tastenliste des Rahmens geben
  das Rad nur zu Fuß her, und beim genauen Setzen von oben braucht man den Zoom. Gedreht wird dort mit R, fein mit Umschalt+Rad.
- **Front zum Betrachter in 15°-Schritten**, bis das Rad gedreht wurde – dann bleibt die Richtung fest (eine bewusst gewählte Richtung
  soll ein Blick zur Seite nicht verstellen). Neu Wählen stellt wieder „Front zu mir“ her.
- **Freie Maus = Zeiger statt Bildmitte.** So lässt sich auch ohne gefangene Maus zielen (und mit echter Maus testen).
- **Setzen ist auch auf Rot erlaubt** (wie im Plan): das Schild nennt den Grund vorher, der Berater danach. Ausprobieren geht vor.
- **Nach dem Setzen ist nichts ausgewählt**, solange etwas gewählt (armiert) ist – R und Entf gehören dann dem nächsten Teil.
- **Umriss, Ring, Knopf und Schild liegen als SVG/HTML über dem Bild**, nicht in der Szene: kein Shader, immer scharf, im Vogelblick
  muss für einen Zeigerwechsel kein 3D-Bild gerechnet werden.
- **Die Vorschau hat zwei Durchgänge** (erst Tiefe, dann Farbe): man sieht ein verblasstes Haus, kein Röntgenbild seines Ständerwerks.
- **Kleinkram bleibt aus der Vorschau von Flächen** (Blüten, Halme, Kiesel): tausende Dreiecke zehnmal je Sekunde aufs Gelände zu
  legen lohnt nicht; dafür liegt ein durchscheinendes Blatt über der Fläche.
- **Greifen im Vogelblick**: zuerst, was man wirklich trifft (Strahl gegen die Flächen der Dinge), dann was steht (Hülle), dann was
  liegt (Flächen) – wie im Plan „erst was steht, dann was liegt“.
- **Ein viertes Modul `gg/gg_griff_rein.js`** für alles Rechnen ohne Szene und Seite (der gemeinsame Auftrag verlangt reine Logik mit
  Tests in node; die drei genannten Dateien brauchen alle three oder die Seite).

## Aufbau

| Datei | Aufgabe |
|---|---|
| `viz3/src/gg/gg_griff_rein.js` (GGGRIFFREIN, rein) | Strahl auf den Boden, Ziel zu Fuß (2–14 m), Front zum Betrachter, Drehen; Stand eines Kandidaten aus dem Berater (nur was der *Platz* entscheidet – was das Teil überall bekommt, zählt nicht), Abstände, die Zeile des Schilds; Abstecken (Linie, Fläche); Greifen (Strahl gegen Hülle und Krone, Reihenfolge, nächster Klick); Schnellleiste; Zeichnen von Bodenformen ins Bild (mit Abschneiden vor dem Auge) |
| `viz3/src/gg/gg_geist.js` (GGGEIST) | die Vorschau: `zeige(art, id, { x, y, az, lv, text, o, ohne, schild, spanne, rand })`, `weg()`, `frei()`; Geometrie aus dem Vorrat von `GB3D` (ein Netz je Vorschau), Baum der Pflanze aus `garden/trees.js`; Stand (GGZONEN, sonst Berater, höchstens zehnmal je Sekunde); Umriss, Kronenring, Schild über dem Bild |
| `viz3/src/gg/gg_griff.js` (GGGRIFF) | Bedienung zu Fuß und im Vogelblick: Maus, Rad, Tasten, Alt; `arm(art, id)`, `armiert()`, `setze()`, `ende()`, `drehe(n, schritt)`, `gewaehlt()`, `waehle(c)`, `verschiebe(id, x, y, az)` |
| `viz3/shell/css/gg_griff.css` | Schicht `#gggriff` (nur während des Modus da): Umrisse, Schild, Hinweiszeile |
| `viz3/test/unit/garten_griff.test.mjs` | 8 Tests der reinen Logik |
| `viz3/test/garten_griff.py`, `garten_griff_vogel.py` | Browser-Tests mit echter Maus (`viz3/extra/garten-griff/tests.txt`) |

**Nichts läuft vor dem Modus:** die Module registrieren nur `KERN.on('gbau:modus' | 'gg:modus')`; Hörer (Fangphase am `window`) und der
Takt `gg/gg_griff` kommen mit dem Modus, `gg/gg_geist` erst mit der ersten Vorschau. Nach „Beenden“ ist alles weg: Schicht, Gruppe,
Materialien, Geometrien, Anteile am Vorrat von `GB3D`, Takte, Hörer.

**Ohne Haken in `game/hud.js` und `game/input.js`:** das Modul hört vor beiden (Fangphase am `window`) und hält das Ereignis an.
Mit gefangener Maus stoppt es `pointerdown` (sonst handelt `hud.js` auf das, was in der Bildmitte liegt). Mit freier Maus stoppt es
bei einem Klick `pointerup` und reicht `input.js` ein `pointercancel` nach, damit dessen Liste gedrückter Zeiger so geleert wird, wie es
sein eigenes `pointerup` getan hätte (sonst drehte danach jede Mausbewegung den Blick). Alt: `HUD.LOCK.want` wird für die Dauer des
Haltens auf `false` gestellt (so fängt ein Klick die Maus nicht wieder), `HUD.unlock()` / `HUD.lockNow()`.

## Kosten

Wird nach dem Browser-Lauf eingetragen (Zeichenaufrufe, Dreiecke, ms, Shader-Programme).

## Getestet

Wird nach dem Browser-Lauf eingetragen.

## Für den Lead

### Haken in gemeinsamen Dateien (alles, was dieser Zweig außerhalb seiner Dateien ändert)

**1. `viz3/src/gbau/gb_3d.js`** – drei vorhandene Funktionen zusätzlich herausgegeben, keine neue Zeile Logik (die Vorschau nimmt die
Geometrie aus demselben Vorrat wie ein stehendes Teil; wird gleich danach gesetzt, baut `GB3D` nichts neu):

```diff
@@ -488,6 +488,18 @@ export const GB3D = (() => {
         }
       : null;
   };
-  return { S, sync, move, info, mat, LIVE, toSite, rotOf };
+  return {
+    S,
+    sync,
+    move,
+    info,
+    mat,
+    LIVE,
+    toSite,
+    rotOf,
+    geos, // garten-griff: the preview (gg/gg_geist.js) takes the geometries of a thing's options from the same store …
+    release, // garten-griff: … and gives them back
+    keyOf, // garten-griff: the store's key of an item
+  };
 })();
 window.GB3D = GB3D;
```

**2. `viz3/src/modules.txt`** – nach `gbau/gb_modus.js`:

```diff
+# feat/garten-griff: touching things on foot and in the Vogelblick (after the mode whose things and plants it sets)
+gg/gg_griff_rein.js         # feat/garten-griff rays and the ground, the preview's place and turn, the adviser about one candidate, staking out, picking, the quick bar – pure (GGGRIFFREIN)
+gg/gg_geist.js              # feat/garten-griff the translucent preview of a catalogue thing, a group or a plant, its outline and label over the picture (GGGEIST)
+gg/gg_griff.js              # feat/garten-griff on foot: the preview at the crosshair, wheel, click, Q, Alt; Vogelblick: it follows the pointer (GGGRIFF)
```

**3. `viz3/shell/parts.txt`** – nach `css/gartenbau.css`: `css/gg_griff.css`.

**Keine Haken in `game/hud.js` und `game/input.js`** (siehe „Aufbau“). Dafür nutzt das Modul, was `HUD` schon herausgibt:
`HUD.LOCK` (`on`, `want`, `fail`), `HUD.lockNow()`, `HUD.unlock()`, `HUD.open`, `HUD.invOpen`, `HUD.panelOpen()`.

### Bitten an `GBAU` und `GPLAN` (ein Rückgängig-Schritt je Verschieben)

Das Modul nimmt beide Funktionen, sobald es sie gibt (`GBAU.moveTo`, `GPLAN.moveTo`); bis dahin behilft es sich und es geht schon heute
mit genau einem Schritt: bei `GBAU` über `setOpt` je Wert und Abräumen der überzähligen Schritte von `GBAU.ui.undo`, bei `GPLAN` über
`moveHere()` mit für die Dauer des Aufrufs versetzter Figur. Beides ist ein Notbehelf – bitte ersetzen:

```js
// gbau/gb_modus.js, bei duplicate()/select(), und `moveTo,` in das zurückgegebene Objekt
// garten-griff: a thing moved and turned in one step (one undo) – dragged in the Vogelblick, set down on foot
function moveTo(id, x, y, az) {
  const it = item(id);
  if (!it) return false;
  snap();
  it.x = r1(x);
  it.y = r1(y);
  if (Number.isFinite(az)) it.az = ((Math.round(az) % 360) + 360) % 360;
  changed();
  return true;
}
```

```js
// gplan/gplan.js, bei moveHere(), und `moveTo,` in api
// garten-griff: a planned plant moved in one step (one undo); a plant in the ground stays
function moveTo(i, x, y) {
  const it = ST.items[i];
  if (!it || planted(it) || it.sch) return false;
  snap();
  it.x = r2(x);
  it.y = r2(y);
  changed();
  renderSel();
  return true;
}
```

### Neue Namen

- `window`: `GGGRIFFREIN`, `GGGEIST`, `GGGRIFF`.
- Seite: `#gggriff` (Schicht über dem Bild, nur im Modus), `body[data-ggfrei="1"]` solange Alt die Maus freihält.
- Ereignisse: `gg:gesetzt { art, id, x, y, az }` nach jedem Setzen zu Fuß oder im Vogelblick. Beim Ziehen im Vogelblick sendet das Modul
  `gbau:zieht { id, x, y, az, ende }` wie der Plan und setzt für die Dauer `GBAU.ui.drag = { id, moved: true, griff: true }`
  (so folgen Platz-Finder und Maße auch dort).
- Takte: `gg/gg_griff` (im Modus), `gg/gg_geist` (solange eine Vorschau gezeigt wird).
- Speicher-Schlüssel: noch keiner (die Schnellleiste bringt `pav-gg-schnell-v1`, Zeile folgt mit Lieferung 3).

### Für den Rahmen `GG` und die Nachbarn

- Das Modul meldet sich über `window.GGQ` an und nimmt dann: `GG.armiert` / `GG.arm(art, id)`, `GG.sel` / `GG.waehle(art, id)`,
  `GG.hinweis(text)` (reiner Text, ohne Tasten-Auszeichnung), `GG.taste('q', …)` und `GG.taste('r', …)` (beide mit `wenn`: nur wenn
  etwas gewählt/armiert ist – das R des Rahmens für die Auswahl bleibt sonst frei). Ohne Rahmen hört es selbst auf Q, R, Esc, Entf, Strg+Z.
  Gruppen nimmt es als `'v:<id>'` oder als bloße Vorlagen-Id.
- **Alt** hört das Modul immer selbst (`keydown`/`keyup` in der Fangphase am `window`) – der Rahmen darf Alt nicht schlucken.
- **Mausrad zu Fuß** und **Umschalt+Mausrad im Vogelblick** hält es an, solange etwas armiert ist; sonst bleibt das Rad beim Spiel bzw.
  bei `ansicht`.
- Ist der Rahmen an (`GG.on`), bekommt `#gggriff` die Klasse `gg-griff-rahmen` – dann liegt die Hinweiszeile 14 px über dem unteren Rand
  statt über `#gbbar` (Variable `--gg-griff-b` in `gg_griff.css`).
- **`applyCam()` je Bild:** das Modul ruft im Takt `applyCam()` (der Bildlauf setzt die Kamera erst nach den Takten; ohne das hinge
  die Vorschau ein Bild hinter dem Blick und der Umriss schwämme). An `ansicht`: der Flug-Haken in `applyCam` darf nicht je Aufruf
  weiterzählen (nur nach der Zeit).
- An `ansicht`: Doppelklick („hier stehen“, „nah heran“) bitte nicht auslösen, solange etwas armiert ist (`GBAU.ui.arm` bzw.
  `GG.armiert`) – wer zwei Teile schnell nacheinander setzt, klickt doppelt. Ziehen mit der linken Taste gehört der Kamera nur, wenn
  `pointerdown` bei ihr ankommt: liegt ein Ding unter dem Zeiger, hält `griff` das Ereignis in der Fangphase an.
- `GGGEIST.zeige(art, id, { x, y, az, lv, text, o, ohne, schild, spanne, rand })` steht allen offen (z. B. dem Ziehen im Plan):
  `lv` weglassen = die Vorschau fragt selbst (GGZONEN, sonst Berater); `rand: true` = nur Umriss und Schild, nichts in der Szene;
  `GGGEIST.weg()` blendet aus. `GGGEIST.S` hat `lv`, `text`, `zeile`, `name`, `mass`, `preis`.
