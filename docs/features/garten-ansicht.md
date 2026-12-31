# Garten gestalten – die Ansichten: Plan · Vogelblick · Zu Fuß (Branch `feat/garten-ansicht`)

> „Vorher | Nachher“ heißt seit V26 **Vergleichen: Heute**, Taste V wie bisher ([v26-praxis.md](v26-praxis.md)).

Falko, 3.12.2026: „diese ganze Menüführung zwischen Draufsicht und Begehen, das muss einfach praktisch und gut sein.“ Bisher waren die
drei Ansichten des Gartenmodus harte Schnitte ohne Bezug; „Von außen ansehen“ landete oft in einer Baumkrone. Auftrag:
`docs/plans/auftraege/garten-ansicht.md` (gemeinsamer Teil `garten-gemeinsam.md`), Plan `docs/plans/plan_garten_gestalten.md`, Vorschlag 3.

## Was es tut

- **Ein Flug statt eines Schnitts** – `GGANSICHT.geh('plan' | 'vogel' | 'fuss', { x, y, yaw, r, fokus, ganz, sofort })`: von der
  Kamera, die gerade ist, in 0,4 bis 0,85 s (meist 0,7 s) zur Kamera der neuen Ansicht. Was man ansah, bleibt in der Bildmitte. **Tab**
  geht Plan → Vogelblick → Zu Fuß → Plan, **Umschalt+Tab** zurück; ein zweites Tab im Flug fliegt von dort weiter. Während des Flugs
  warten Rad und Maustasten. Wer im Betriebssystem „Bewegung reduzieren“ eingestellt hat (oder `sofort: true`), bekommt den Schnitt.
  Der Rahmen ruft `geh` über `GG.ansicht(v, opt)` – `opt` mit `{ x, y, yaw, r, ganz }` geht unverändert durch.
  Zu einem Ort (`x, y`) gibt es dazu, beide zuerst von den Gästen benutzt: `neben: element` (liegt das Fenster über der Bildmitte, rückt der Ort daneben) und
  `frei: true | [[x, y], …]` (von einer Seite, auf der kein Haus und keine Krone vor dem Ort steht, oder vor diesen Punkten: Tisch, Grill, Sitzplätze).
- **Wohin jede Ansicht geht**
  - **Plan**: von zu Fuß **genau über der Figur** (Bildhöhe 30–64 m: man sieht, was um einen herum ist; ein roter Punkt mit
    Blickkegel zeigt, wo die Figur steht); aus dem Vogelblick, der aus dem Plan kam und nicht verschoben wurde, **genau so, wie der Plan
    verlassen wurde** (Mitte und Zoom); sonst um das, was der Vogelblick zeigt; `ganz: true`, der Hebel auf „Plan“ im Plan und der
    Vogelblick des ganzen Gartens: der ganze Garten (mit dem Rahmen über `GG.planRahmen()`, sonst dieselbe Rechnung); `x, y`: dort,
    höchstens 44 m Bildhöhe.
  - **Vogelblick**: `ganz: true`, zuerst und aus dem Plan des ganzen Gartens **der ganze Garten** (68 m Abstand, 38° hoch, von
    Westsüdwest – die Werte des Rahmens); aus einem herangeholten Plan um dessen Mitte; von zu Fuß über der Figur in ihrer
    Blickrichtung; `x, y` (und `r`): dieser Ort aus 22 m (bzw. `r`), 26° hoch; **ein gewähltes Ding von der Seite mit der freiesten
    Sicht** (siehe unten; eine Pflanze und ein Gebäude von heute aus etwas mehr Abstand). Wer den Vogelblick selbst gedreht hat,
    behält seine Seite für das nächste Mal.
  - **Zu Fuß**: ein gewähltes Gebäude: 3,2 m **vor seiner Tür**, den Blick darauf (wie bisher `GBAU.view('walk')`); ein anderes gewähltes
    Ding: sechs bis neun Meter vor seiner Front; nichts gewählt und die Ansicht nicht verschoben: **dort, wo die Figur stand**, mit
    ihrem Blick (Tab – Tab – Tab führt also wieder an denselben Platz); die Ansicht verschoben: sechs bis neun Meter vor dem, was sie
    jetzt zeigt, von der Seite der Kamera.
- **„Hier stehen“** – ein Doppelklick auf den Boden im Plan oder im Vogelblick stellt die Figur dorthin; nie in ein Gebäude von heute, in
  einen geplanten Bau, in den Bach oder einen Teich, nie in eine Wand oder einen Stamm – dann der nächste freie Platz. Der Blick: aus dem
  Vogelblick so, wie die Kamera sah; aus dem Plan (der senkrecht schaut) auf das Gewählte, sonst zur Mitte des Plans. Ein Doppelklick auf
  ein geplantes Ding im Vogelblick wählt es und geht nah heran.
- **Der kleine Plan zu Fuß** (`GGANSICHT.mini()`, oben links, 150 × 262 px wie im Entwurfsbild „Zu Fuß“): Grenze, Wege, Bach, Gebäude
  von heute, Geplantes (Flächen hell, Teich blau, Bauten braun, das Gewählte gelb), Pflanzen, die Figur als roter Punkt mit Blickkegel.
  Ein Klick hinein: ein Sprung dorthin (die Kamera hebt dabei über das hinweg, was dazwischen steht). „Plan · Tab“ darunter führt zum
  Plan. Gezeichnet wird höchstens viermal je Sekunde und nur, was sich geändert hat (der Punkt beim Gehen, alles andere nur nach einer
  Änderung am Plan).
- **Vogelblick bedienen**: links ziehen dreht (wie bisher), **das Rad zoomt auf den Zeiger zu** (der Boden unter dem Zeiger bleibt
  unter dem Zeiger; 4 m bis zur Grenze des Spiels), **rechts ziehen verschiebt** (der Boden folgt dem Zeiger); das Ziel bleibt über dem
  Boden und in der Nähe des Gartens, die Kamera nie unter dem Gelände.
- **Vorher | Nachher** – `GGANSICHT.vorher(on)`, Taste **V**: alles Geplante verschwindet und kommt genau so wieder: die Gruppen der
  geplanten Bauten, ihre Türen, ihre Wände und Böden für die Figur (man geht hindurch), der Rasen darunter wächst wieder; geplante
  Pflanzen über `GPLAN.setShow` (Gepflanztes bleibt); im Plan auch die Umrisse. Ein Schild oben sagt, warum alles weg ist („Vorher – der
  Garten ohne das Geplante · Nachher V“). Wer etwas setzt, ändert oder wählt, sieht sofort wieder alles. Die Bauphase des Pavillons
  bleibt, wie sie ist.

### Seit V64 (30.12.2026)

- **Freier Platz, freie Seite** (`data-figur="frei"`, im allgemeinen Planer seit dem 28.12., hier seit V64): „Zu Fuß“ beginnt nie in Laub, Beet oder Hecke, und der Vogelblick danach sucht eine Seite, von der man den Platz sieht. Vorher stand er nach „Hineingehen“ mitten in der Krone der Esche: ein grünes Bild.
- **„Hineingehen“ zeigt den Garten mit eigenen Augen**, vom selben Platz wie das Foto auf der Karte. Wer mit V oder dem Mausrad einmal selbst gewählt hat (`pav-view-wahl`), behält seine Ansicht.
- **Ruhige Fenster** (`data-look="ruhig"`, `shell/css/ruhig.css`) gelten jetzt auch am Laptop: Schrift ab 12 Punkten, keine Schreibmaschinen-Großbuchstaben, „Im Plan“ nach Gruppen, blasse Umrisse, was unter dem Zeiger liegt, hebt sich ab. `boot/geraet.js` setzt es; `?look=alt` zeigt den Stand davor. Die Spiele behalten ihre Schrift (`data-spiele`).

### Seit V65 (30.12.2026): ankommen

- **Erst der Garten, dann die Leisten** (`gg/gg_nur.js` `GGNUR.ankunft`, `body[data-gggeht="da"]`, `shell/css/gg_menue.css`): Nach „Hineingehen“ ist nur der Garten zu sehen, wie auf dem Foto der Karte. Leiste, Hebel, Karte, Kärtchen und Umrisse kommen mit der ersten Bewegung: Klick, Taste, Mausrad, ein Finger, oder die Maus um mehr als 24 Punkte (nach 0,9 s, nicht während des Flugs).
- **Der schönste Platz** (`gbau/gb_ideen_blick.js` `GBIDBLICK.wahl`): Vor dem Stück, das die Vorlage nennt, wenn man dort etwas sieht (Wert ab 6), sonst vor dem besten der übrigen. Was vom Bild jenseits der Grenze liegt, zählt ab (`hinaus`, nur wo das Grundstück ein `land` hat).
- **Am Handy** stehen neben der zugeklappten Bibliothek der Name des Gartens und „Hineingehen“ (`.gg-dort`).

## Entschieden (ohne Rückfrage, zum Ändern hier nachlesen)

1. **Die Ansicht wechselt sofort, die Kamera fliegt hinterher.** `P.mode` und die Werte der Zielansicht werden beim Aufruf gesetzt –
   über die Wege des Spiels (`go('draufsicht' | 'modell' | 'garten')`), damit alles daran Hängende mitkommt. Der Endzustand ist damit
   derselbe wie beim direkten Sprung (per Test: Kamera und `P` gleich). Solange der Flug dauert, lässt ein Haken am Anfang von
   `applyCam` die Zielansicht ihre Kamera rechnen, liest sie und mischt von der Startkamera dorthin – das Ziel ist also immer die
   lebende Kamera (die Kamera hinter der Figur, ein Plan, der sich noch einrahmt), der Flug endet genau in ihr. Das Licht des Plans
   (Mittagssonne) wechselt deshalb beim Klick und nicht am Ende der Bewegung.
2. **Kein Rollen, kein Ausschwenken.** Gemischt werden nicht Ort und Richtung für sich: der angesehene Punkt wandert geradeaus, die
   Kamera hält Abstand dahinter (gleichmäßig) und Höhe darüber (in Faktoren – ein langer Weg nach unten wirkt so gleichmäßig wie ein
   kurzer); der Horizont bleibt waagerecht. Beim Abheben steigt die Kamera wie ein Aufzug über der Figur; der Plan dreht sich erst oben
   nach Norden (dort ist Drehen nur ein Drehen des Bilds), beim Landen zuerst.
3. **Plan über der Figur, nicht der ganze Garten.** „Tab hebt genau über der Figur ab“ (Konzept) – die Bildhöhe ist die zuletzt im
   Plan benutzte, begrenzt auf 30–64 m. Wer danach wieder zu Fuß geht, steht, wo er stand. **Die beiden Gedächtnisse des Rahmens
   liegen damit hier** (Lead, 3.12. 13:30): der Plan, wie er verlassen wurde (`S.planAlt` – genau wiederhergestellt, wenn man aus dem
   unverschobenen Vogelblick zurückkommt; sein Zoom gilt auch für „über der Figur“), und der Platz der Figur (er steht in `P.x`,
   `P.y`, `P.yaw` – die Wege des Spiels in Plan und Vogelblick fassen sie nicht an; `geh` liest sie, bevor `go('garten')` sie
   überschreibt). Der Rückfall des Rahmens stellt den Plan immer wieder her, wie er war, und die Figur immer dorthin, wo sie stand; hier
   gilt zuerst „was man ansah, bleibt“ (Auftrag): nur wenn die Ansicht nicht verschoben und nichts gewählt wurde, kommen Plan und Figur
   genau zurück.
4. **Der ganze Garten im Vogelblick wie im Rahmen**: von Westsüdwest (250°), 38° hoch, 68 m – die Werte aus `gg_rahmen.js` (`GANZ`),
   damit es mit und ohne dieses Modul gleich aussieht; alles andere im Vogelblick ohne Front von Südwesten (225°, wie die Modellansicht).
5. **Die Seite mit der freiesten Sicht** ist eine reine Funktion (`GGAR.besteRichtung`): fünfzehn Kandidaten – Front ± 28°, ± 70°,
   Rückseite; je in der üblichen Höhe (16°, kleine Dinge 22°, Flächen 30°), dann 28° und 35° – gegen die Bäume von heute (Kronen als
   Ellipsoide), die Gebäude von heute und das übrige Geplante (Grundrisse bis zu ihrer Höhe). Sieben Sichtlinien je Kandidat (Mitte,
   First, vier Punkte ringsum, Fuß); der erste mit ganz freier Sicht gewinnt, sonst der mit den meisten freien Linien, mit kleinem
   Vorzug für die früheren.
6. **„Vorher“ nimmt auch Wände und Türen weg** (nicht nur das Bild) – sonst liefe man gegen Unsichtbares. Türen hängen danach wieder
   geschlossen.
7. **Ein zweites Modul**: die reine Logik liegt in `gg/gg_ansicht_rein.js` (ohne Browser in node getestet), der Rest in
   `gg/gg_ansicht.js`. Nur `GGANSICHT` kommt auf `window` (die reine Logik als `GGANSICHT.rein`).
8. **Im Flug warten Rad und Ziehen; ein Klick beendet den Flug sofort** und wirkt in der Ansicht, zu der er ging (ein Tippen in den
   Plan trifft den Plan). Zuerst schluckte der Klick – der Test des Rahmens tippt aber gleich nach einem Wechsel in den Plan, und
   ein Mensch, der schon weiß, wohin er will, soll nicht warten müssen.
9. **Mit dem Rahmen sagt dessen Hinweiszeile „Vorher“** (`GG.hinweis`), der Knopf „Vorher | Nachher“ in der Leiste ist dann dunkel;
   das eigene Schild oben in der Mitte gibt es nur ohne Rahmen (oben in der Mitte sitzen im Rahmen seine Meldungen). Wer eine Karte
   der Bibliothek nimmt, etwas wählt oder ändert, sieht sofort wieder alles.
10. **Ein gewähltes Ding aus etwas mehr Abstand, wenn Bibliothek und Eigenschaften die Seiten decken**: Abstand × (Bildbreite ÷ freie
   Breite), höchstens × 1,7 – im Rahmen bei 1280 px etwa × 1,6 (die Laube mit Veranda aus 14 m statt 9 m); sonst lag das Ding halb
   unter den Fenstern.
11. **Der Punkt der Figur im Plan** (über `SITEPLAN.hooks`, nur im Gartenmodus) – stand nicht im Auftrag; ohne ihn sieht man im Plan
   nicht, wohin „Zu Fuß“ zurückführt.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `viz3/src/gg/gg_ansicht_rein.js` (GGAR, rein) | Kamera ohne Rollen (`richtung`, `oben`, `blick`), der Flug (`ease`, `flug`, `dauer`), wohin jede Ansicht geht (`zielPlan`, `zielVogel`, `zielFuss`, `planGanz`, `rahmen`), die freieste Seite (`besteRichtung`, `durchKrone`, `durchKoerper`), der Standplatz (`freierPlatz`, `stehFrei`), der Boden unter einem Strahl (`strahlBoden`), Zoom auf den Zeiger (`zoomZu`), der kleine Plan (`miniMass`, `miniBild`, `miniIch`) |
| `viz3/src/gg/gg_ansicht.js` (GGANSICHT) | Auswahl und Lage aus `GBAU`/`GPLAN`/`GG` lesen, die Ansicht setzen, der Haken der Kamera, Tasten, Rad und rechte Maustaste im Vogelblick, Doppelklick, der kleine Plan, Vorher \| Nachher, Start und Ende mit dem Modus |
| `viz3/shell/css/gg_ansicht.css` | der kleine Plan, das Schild „Vorher“, die Figur im Plan, der Plan wartet im Flug |
| `viz3/test/unit/garten_ansicht.test.mjs` | 16 Tests der reinen Logik |
| `viz3/test/garten_ansicht.py` | der Test im Browser mit der alten Oberfläche, über die API und mit echter Maus (Bilder in `out/garten_ansicht/`) |
| `viz3/test/garten_ansicht_gg.py` | derselbe Weg mit dem Rahmen (`?gg`): Hebel, Tab, V, Knopf in der Leiste, kleiner Plan neben der Bibliothek (Bilder in `out/garten_ansicht_gg/`) |

`viz3/extra/garten-ansicht/tests.txt` lässt bei GitHub dazu den Test des Rahmens (`garten_rahmen`) mit diesem Modul laufen – mit
`GGANSICHT` reicht `GG.ansicht` jeden Wechsel an `geh` weiter, und der Test des Rahmens muss dann weiter grün sein.

Vor dem Start des Modus läuft nichts (zwei Hörer auf `gbau:modus` und `gg:modus`, ein Eintrag in `GGQ`); nach „Beenden“ ist alles weg
(Takt, Hörer, der kleine Plan, das Schild, der Haken der Draufsicht; „Vorher“ endet, das Ziel der Modellansicht steht wieder am Pavillon).
Keine Geometrie, kein Material, kein Licht, kein neuer Shader, kein gespeicherter Wert.

`GGANSICHT`: `geh(v, o)`, `weiter(±1)` (Tab), `hier(x, y, o)`, `vorher(on)`, `mini()`, `ansicht()`, `an`, `fliegt`, `vorherAn`; für
Tests `richtung(sel, r)` (die gewählte Seite mit allen Kandidaten), `platz(x, y)` (nächster freier Platz), `gruppen()`, `S`, `rein`.
Ereignisse: `gg:flug { v, an }` (eine Ansicht wird angeflogen oder geschnitten), `gg:vorher { on }`. Am `body`: `data-gg-flug="1"`
während eines Flugs, `data-gg-vorher="1"` während „Vorher“.

## Stand der Schritte

| Schritt | Stand |
|---|---|
| 1 `geh` mit Flug und Tab | gebaut; **grün** – GitHub-Lauf 47135776071 (`00284890`): `garten_ansicht` 50/50, `garten_ansicht_gg` 16/16, `garten_rahmen` 60/60, smoke |
| 2 „Hier stehen“ und der kleine Plan | gebaut; **grün** (derselbe Lauf) |
| 3 Vogelblick und Vorher \| Nachher | gebaut; **grün** (derselbe Lauf) |
| mit dem Rahmen `GG` (V20l) | hineingeführt; `garten_ansicht_gg` (Hebel, Tab, V, Knopf, kleiner Plan neben der Bibliothek) und der Test des Rahmens selbst grün mit diesem Modul |

## Für den Lead

### Haken in gemeinsamen Dateien (auf diesem Zweig schon drin, als fertiger Diff)

`viz3/src/game/camera.js` – zwei Zeilen, außerhalb eines Flugs ein Vergleich mit `null`:

```diff
@@ -24,7 +24,9 @@ export const ORBMAX = () => (window.RATSCHER && LATE.RATSCHER.ready ? 420 : 70);
 // feat/zeitreise-regie: a film camera sets the view before every view mode (the time journey, zukunft/zk_regie.js): fn() → true when it did
 /** @type {{ fn: null | (() => boolean) }} */
 export const CAMSET = { fn: null };
+export const GGCAM = { fn: null }; // garten-ansicht: set only while a flight between the garden mode's views lasts (gg/gg_ansicht.js): fn() → true when it set the camera
 export function applyCam() {
+  if (GGCAM.fn && GGCAM.fn()) return; // garten-ansicht
   if (CAMSET.fn && CAMSET.fn()) return; // feat/zeitreise-regie
   if (P.mode === 'top') {
     P.th = Math.min(P.th, TOPMAX());
```

`viz3/src/gbau/gb_3d.js` – eine neue Funktion hinter `move`, ein Name am Ende des zurückgegebenen Objekts (Prettier bricht das Objekt
wegen des Kommentars um; `griff`, `aufbau` und `zonen` bekommen dieselben acht Zeilen davor):

```diff
@@ -474,6 +474,36 @@ export const GB3D = (() => {
     for (const k of L.doors) if (DOORS[k]) DOORS[k].group.visible = false;
     markDirty();
   }
+  // garten-ansicht: before | after – everything planned leaves the picture and the walker's way (v false: groups hidden, door leaves
+  // taken off, the lawn back, colliders and floors emptied) and comes back as it was (v true); nothing is built anew. Without v: is it shown?
+  let hidden = false;
+  function sichtbar(v) {
+    if (v === undefined || !v === hidden) return !hidden;
+    hidden = !v;
+    for (const L of LIVE.values()) {
+      L.group.visible = !hidden;
+      bare(L, !hidden);
+      if (hidden) dropDoors(L);
+      else makeDoors(L);
+    }
+    if (hidden) {
+      for (const i of MC_) {
+        const e = COL[i];
+        e[0] = e[1] = e[2] = e[3] = 0;
+        e[5] = e[4] - 1;
+        e[9] = null;
+      }
+      for (const i of MW_) {
+        const e = WALK[i];
+        e[0] = e[1] = e[2] = e[3] = 0;
+        e[4] = -50;
+        e[9] = null;
+      }
+      rebuildGrids();
+    } else setCols();
+    markDirty(true);
+    return !hidden;
+  }
   const info = id => {
     const L = LIVE.get(id);
     return L
@@ -488,6 +518,16 @@ export const GB3D = (() => {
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
+    sichtbar, // garten-ansicht
+  };
 })();
 window.GB3D = GB3D;
```

Wer während „Vorher“ `GB3D.sync` auslöst (eine Änderung am Plan), bekommt über `gbau:geaendert` sofort „Nachher“ – `sichtbar(true)`
stellt dann alles her.

`viz3/src/modules.txt` (nach `gbau/gb_modus.js`) und `viz3/shell/parts.txt` (nach `css/gartenbau.css`):

```
# feat/garten-ansicht: Plan · Vogelblick · Zu Fuß as one picture at three heights (after the mode it serves)
gg/gg_ansicht_rein.js       # feat/garten-ansicht the flight between two cameras, where each view goes, the freest side, the standing spot, the small plan – pure (GGAR)
gg/gg_ansicht.js            # feat/garten-ansicht the views of the garden mode: flight, Tab, „hier stehen“, small plan on foot, Vogelblick, Vorher | Nachher (GGANSICHT)
```
```
css/gg_ansicht.css
```

### `GBAU.view` über `GGANSICHT.geh` führen (nur noch für die alte Oberfläche `?gartenalt=1`; von mir nicht angefasst)

Mit dem Rahmen geht jeder Wechsel schon über `GG.ansicht` → `GGANSICHT.geh`. Nur die alte Leiste (`#gbbar`, `?gartenalt=1`, schmale
Bildschirme) ruft weiter `GBAU.view` und schneidet; wer dort auch fliegen will:

`geh` setzt `P.mode` und die Kamera selbst; `view` behält nur, was zur Oberfläche gehört. Gegen den Stand von V20k:

```diff
   function view(v) {
     const s = sel(),
       B = s && built(s);
     U.view = v;
+    // garten-ansicht: the flight instead of the cut – GGANSICHT places the camera (plan over the walker, the Vogelblick from the freest side, on foot before the door)
+    const fl = window.GGANSICHT && GGANSICHT.geh ? GGANSICHT : null;
     if (v === 'plan') {
-      if (P.mode !== 'top') go('draufsicht');
+      if (fl) fl.geh('plan');
+      else if (P.mode !== 'top') go('draufsicht');
       if (!GPLAN.ui.open) GPLAN.open();
       else requestAnimationFrame(() => GPLAN.frameGarden());
-    } else if (v === '3d') {
+    } else if (fl) fl.geh(v === '3d' ? 'vogel' : 'fuss');
+    else if (v === '3d') {
       if (!U.tgt0) U.tgt0 = { tgt: P.tgt.slice(), r: P.r, az: P.az, el: P.el };
```

- Was `view` bisher selbst entschied, entscheidet `geh` gleich: gewähltes Ding nah (Abstand und Höhe wie bisher, die Seite neu), Reiter
  Pavillon → der Pavillon (Ziel `[3.4, 2.4, 3.2]`, 24 m, 14°, 225°), eine eben gesetzte Vorlage (`U.focus`) → Vogelblick aus 26 m bzw.
  neun Meter vor ihrer Front (bisher elf).
- `GPLAN.frameGarden()` rahmt im alten Plan danach weiter den ganzen Garten ein – der Flug folgt dem (lebendes Ziel); „über der Figur“
  gilt dann erst im neuen Rahmen, der `frameGarden` nicht bei jedem Wechsel ruft.
- `U.tgt0` braucht es mit `fl` nicht: `GGANSICHT` stellt das Ziel der Modellansicht am Ende des Modus selbst zurück (nur wenn es noch
  das von ihm gesetzte ist).
- Der Rahmen kann `GG.ansicht(v, o)` genauso durchreichen: `GGANSICHT.geh({ plan: 'plan', vogel: 'vogel', fuss: 'fuss' }[v], o)`.

### Rahmen `GG`

- Angemeldet über `GGQ`: `GG.taste('v', fn)` und `GG.leiste.knopf({ id: 'vorher', order: 40, html, klick, an })`. **Tab binde ich
  unter `GG` nicht** – der Rahmen nimmt Tab und Umschalt+Tab selbst und ruft `GG.ansicht` → `GGANSICHT.geh`. Solange `GG.on` und
  `GG.taste` da sind, hört mein eigener Tastenhörer ganz weg; ohne Rahmen (alte Oberfläche, Tests) nimmt er Tab und V selbst (nicht
  in Eingabefeldern, nicht bei offenem Menü oder offener Modus-Wahl).
- Gelesen wird `GG.sel` / `GG.waehle` / `GG.armiert` / `GG.neu` / `GG.el.bib` und `GG.el.eig` (was das Bild verdeckt, wie
  `planRahmen`) / `GG.planRahmen()` (der ganze Garten im Plan), sonst `GBAU.ui.sel`, `GBAU.select`, `GBAU.ui.arm`, `#gbau`, `#gbbar`.
- `GG.ansicht` merkt sich vor dem Durchreichen weiter `G.fuss` und `G.plan` – mit diesem Modul liest sie niemand mehr (siehe
  Entscheidung 3); das kann bleiben oder weg.
- Der kleine Plan sitzt bei `left: var(--gg-mini-left, 14px); top: var(--gg-mini-top, 14px)`; das Schild „Vorher“ oben in der Mitte
  (`.gg-ansicht-vorher`, `top: 14px`) – liegt dort die Leiste des Rahmens, bitte per CSS versetzen oder das Schild ausblenden, wenn der
  Knopf „Vorher | Nachher“ in der Leiste den Zustand zeigt.

### Sonst

- **Neue `window`-Namen**: `GGANSICHT` (dazu der Eintrag in der Warteschlange `GGQ` des Rahmens). **Speicher-Schlüssel**: keiner.
  **Credits**: nichts Fremdes.
- **`core/save.js`**: nichts. `GPLAN.setShow` wird für „Vorher“ benutzt und schreibt dabei `pav-gplan-v1` (`show`); beim Verlassen der
  Seite (`pagehide`) und beim Ende des Modus wird „Vorher“ beendet, damit `show` nicht falsch gespeichert bleibt.
- **CSS, das in fremde Klassen greift** (`gg_ansicht.css`): während „Vorher“ sind im Plan `.gb-f, .gb-roof, .gb-ver, .gb-door, .gb-lb,
  .gb-dim, .gb-hl, .gb-h, .gb-ht` und die geplanten `.gp-c` (nicht `.pl`, nicht `.wip`) mit ihren `.gp-t`, `.gp-lb`, `.gp-grown`,
  `.gp-ring`, `.gp-rl` ausgeblendet; während eines Flugs `#topsvg` und `#topscale` (Deckkraft 0). Zeichnet der neue Rahmen den Plan
  mit anderen Klassen, bitte dort `body[data-gg-vorher="1"]` beachten.
- **`go('draufsicht')`** zeigt bei jedem Wechsel in den Plan die alte Meldung „Draufsicht: Gebäude ziehen …“ (7,5 s) – im Gartenmodus
  störend, gehört aber zu `world/siteplan.js`.
- **Die Figur im Vogelblick** ist unsichtbar (`game/avatar.js` zeigt sie nur beim Gehen) – beim Abheben sähe man sonst, worüber man
  aufsteigt. Nicht mein Bereich.

## Offen

- **Kosten** (GitHub-Läufer, SwiftShader; gemessen im Test): die Wahl der freiesten Seite 0,2 ms, ein freier Platz 0,3 ms, ein
  Takt mit dem kleinen Plan, der jedes Mal neu gezeichnet wird, 3,1 ms gegen 1,2 ms ohne – gezeichnet wird er aber nur nach einer
  Änderung am Plan, sonst wandert der Punkt (Attribute). Keine Zeichenaufrufe, keine Dreiecke, keine Shader (185 → 194 Programme im
  ganzen Lauf kommen von den geplanten Bauten und dem Planer, nicht von hier). Ein Flug: 14 Bilder zu 0,05 s.
- Auf Falkos Laptop nicht geprüft, wie sich 0,7 s anfühlen; der Wert steht in `GGAR.dauer` (0,42 + 0,26 × Anteil).
- Seitenbilder bei GitHub: `Page.screenshot` läuft dort manchmal in die Zeitgrenze (Läufer ohne Grafikkarte) – die Bilder sind
  wahlfrei (`lib.page_shot`), die 3D-Bilder (`lib.shot`) kommen immer.
- Telefon: der kleine Plan ist unter 620 px Breite oder 480 px Höhe aus; Bedienung mit dem Finger (Doppeltippen) ungeprüft.

**V64 online seit 30.12.2026, 16:30** (59f2dd3ed): Prüfpaket 52778519338, Prüfen 52778519357, Feature 52749760730 52767984671 52774008434 52776879213 52778466459.
