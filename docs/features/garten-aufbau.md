# „Aufbau zeigen“ – jeder geplante Bau Phase für Phase, mit Zuschnittliste (Branch `feat/garten-aufbau`)

Falko, 3.12.2026: die Bauten sollen echt sein „auch was den äußeren und inneren Aufbau angeht“ – und nützlich, um sie zu bauen: er sägt
sein Holz selbst. Die Konstruktion ist schon Teil für Teil beschrieben (`gbau/gb_bau.js`: eine Beschreibung für Modell, Kollision und
Liste). „Aufbau zeigen“ macht sie sichtbar und brauchbar: ein Regler baut das Gewählte vom Fundament bis zur Einrichtung auf, zu jeder
Phase gibt es einen kurzen Text (was getan wird, worauf man achtet), die Teile, die Kosten und eine Zuschnittliste zum Drucken.
Auftrag: `docs/plans/auftraege/garten-aufbau.md`, gemeinsamer Teil `garten-gemeinsam.md`.

## Stand

| Schritt | Stand | Inhalt |
|---|---|---|
| 1 Phasen | **fertig** (3.12.) | jedes Teil und jede Listenzeile trägt seine Phase (`ph`, markiert in `gb_bau.js`); `GBAUFBAU.phasen(typ, o)` mit Namen, Texten, Teilen, Zeilen, Kosten; Zuschnitt (`zuschnitt`, `text`, `blatt`); 9 Unit-Tests |
| 2 In 3D | offen | `GBAUFBAU.zeige(id, n)`, „Röntgen“, Bilder |
| 3 Eigenschaften | offen | Abschnitt „Aufbau zeigen“ im Rahmen `GG` (Regler, Text, Teile, Kosten, „Zuschnittliste“) |

## Die Phasen

Reihenfolge, wie ein Zimmerer baut; ein Typ lässt aus, was er nicht hat. Die Nummer `ph` steht in jedem Teil und jeder Listenzeile
(`GBBAU.build(typ, o).parts[i].ph`, `.list[i].ph`), `n` ist die laufende Nummer im eigenen Ablauf des Baus (der Wert des Reglers).

| `ph` | geschlossene Häuser (`kind: 'haus'`) | offene Bauten (`'offen'`) |
|---|---|---|
| 1 | **Fundament** – Punkt-, Schraubfundamente, Gehwegplatten oder Betonplatte | **Fundament** – Punktfundamente mit Pfostenschuh |
| 2 | **Boden** – Lagerhölzer, Bodenbalken, Dielen (Glashaus: Bodenplatten) | – |
| 3 | **Wandgerüst** – Schwelle, Pfosten, Riegel, Rähm; **dazu Pfosten und Rähm der Veranda** (sie tragen das Dach) | **Tragwerk** – Pfosten, Pfetten, Kopfbänder, Fußpfetten/Zangen |
| 4 | **Dachstuhl** – Giebelpfosten, Sparren; im Glasdach Pfetten und Firstpfette | **Dachstuhl**, Pergola: **Auflagehölzer** |
| 5 | **Dachschalung und Deckung** (Glashaus: **Glasdach**) – Rauspund, Deckung, Ortgang- und Traufbretter, First | wie links |
| 6 | **Fassade, Fenster, Tür** (Glashaus: **Verglasung und Tür**) – Schalung mit Innenseite, Eckbretter, Giebel, Scheiben, Fenster, Zarge, Trittstufe | **Lattenwände** (Holzlager) |
| 7 | **Veranda und Regenrinne** – Terrassendielen, Geländer, Stufe; Rinne, Fallrohr, Regentonne | **Kiesboden** bzw. **Lagerhölzer**, dazu die Regenrinne |
| 8 | **Einrichtung** (Sauna: **Innenausbau und Ofen**; Gewächshaus: Beete; Orangerie: Kübelpflanzen) | **Tisch und Bänke**, Holzlager: **Brennholz** |

Kleines (`'klein'`) hat zwei oder drei eigene Schritte: Hochbeet (Kasten · Füllung · Bepflanzung), Kompost (Pfosten · Latten · Befüllen),
Feuerstelle (Kiesbett und Steinring · Sitzklötze und Holz), Badezuber (Fass · Ofen, Treppe, Wasser), Sitzplatz (Kiesbett · Tisch und Bänke),
Außendusche (Pfosten · Sichtschutz und Rost · Brause), Holzterrasse (Fundament · Unterkonstruktion · Dielen), Wassertank (Podest · Tank und
Hahn), Gartenbank (Seitenteile · Sitz und Lehne), Schaukel (Gestell · Sitze), Sandkasten (Kasten · Sand), Rosenbogen (Bogen ·
Kletterrosen), Frühbeet (Kasten · Fenster · Erde und Saat), Grillplatz (Fundament und Mauern · Feuerwanne und Rost), Insektenhotel
(Pfosten · Kasten und Füllung). **Flächen, Beete, Hecken und Zäune haben keine Phasen** (`phasen()` gibt `[]`, ihre Teile tragen `ph: 0`).

**Texte:** ein bis zwei Sätze je Phase, aus den Optionen gebaut (Fundamentart, Dachform, Deckung, Fassade, Veranda, Rinne, Einrichtung)
und mit Zahlen aus dem Modell („9 Punktfundamente“, „Abstand höchstens 68 cm“, „Die 3 Verandapfosten …“). Nur Handwerksregeln, die
allgemein gelten (über Kreuz messen, Sperrbahn unter die Lagerhölzer, Gerüst aussteifen, Deckleisten nur in der Fuge befestigen, Feder
nach oben, Rinne mit 2–3 mm Gefälle je Meter, Schornsteinfeger vor dem ersten Anheizen …). Was das Modell nicht zeichnet oder die Liste
nicht nennt, sagt der Text dazu (Konter- und Dachlatten unter Ziegeln „stehen nicht in der Liste“).

**Kosten je Phase:** die Summen „bis hierher“ rechnet `GBLISTE.summe` über die Listenzeilen bis zu dieser Phase (dieselben Preise,
dieselbe Rundung auf 10 €), die Kosten einer Phase sind der Schritt zwischen zwei Summen – so ergeben die Phasen zusammen genau die
Summen der Holzliste, gekauft und mit eigenem Holz. Rundet das einmal „eigenes Holz“ einer Phase 10 € über „gekauft“, wandert der
Schritt in die nächste Phase mit Platz.

## Zuschnittliste

`GBAUFBAU.zuschnitt(typ, o)`: alle Hölzer der Liste nach Querschnitt (9/12 = 12/9), je Querschnitt die Längen mit Anzahl und Bauteil,
dazu ein einfacher Plan, aus welchen Hölzern von **3, 4 und 5 m** sie geschnitten werden (first fit decreasing, für jede der drei
Längen als Füll-Länge gerechnet, jedes Holz danach auf die kürzeste passende Länge gekürzt, der Plan mit dem wenigsten Holz gewinnt),
mit dem Rest. Je Schnitt 4 mm Sägefuge; 1 cm Überlänge der Hölzer ist angenommen (zwei Stücke von 2,00 m kommen aus einem Holz von
4 m, vier von 1,25 m nicht aus 5 m). Stücke über 5 m stehen als „Überlänge“ für sich. **Schräge Enden sind eingerechnet:** Sparren und
Ortgangbretter brauchen ihre Höhe × tan(Dachneigung) mehr (Lotschnitte), Kopfbänder und die Schrägstützen der Schaukel 5 cm – die Liste
nennt die Listenlänge und daneben „2,06 sägen“. Darunter die Bretter nach Fläche (Schalung, Dielen, Dachschalung, Bohlen) mit Dicke und
m³ – dieselben, die die Holzliste ins Schnittholz zählt (per Test gegen `GBLISTE.summe(B).bretter` gesichert).

`GBAUFBAU.text(typ, o, { datum })` gibt die Liste als Text, `GBAUFBAU.blatt(typ, o, { datum })` ein Blatt zum Drucken oder als PDF
(wie der Maßplan: ein eigenes Fenster): oben „Aufbau in Phasen“ (Nr., Phase, Text, Teile, Kosten der Phase und bis hierher), darunter
je Querschnitt die Stückliste und eine maßstäbliche Skizze jedes Holzes mit seinen Schnitten, der Rest schraffiert.

## Schnittstelle (`window.GBAUFBAU`, `viz3/src/gbau/gb_aufbau.js`, rein – ohne Browser testbar)

```js
GBAUFBAU.phasen(typ, o)        // → [{ n, ph, id, name, kurz, text, teile, liste: { holz, fl }, zeilen, m3,
                               //      kosten: { alles, eigen }, bis: { alles, eigen, m3 } }]
GBAUFBAU.phasenVon(B)          // dasselbe für ein schon gebautes B = GBBAU.build(typ, o) (z. B. GBAU.built(item))
GBAUFBAU.zuschnitt(typ, o)     // → { gruppen: [{ q, name, stuecke: [{ len, zu, lang, n, bez, kat, ph }], n, lfm, m3,
                               //      plan: { staebe: [{ L, schnitte, rest, sonder }], zahl, lfm, rest, sonder } }],
                               //      lfm, n, kauf, rest, staebe, sonder, bretter: [{ kat, bez, m2, dicke, m3 }] }
GBAUFBAU.text(typ, o, opt)     // die Zuschnittliste als Text;  .textVon(B, opt)
GBAUFBAU.blatt(typ, o, opt)    // das Blatt zum Drucken (HTML);  .blattVon(B, opt)
GBAUFBAU.zeige(id, n)          // der geplante Bau `id` bis zu seiner Phase n (1 … phasen().length); null: wieder ganz
GBAUFBAU.roentgen(id, an)      // alles da, Schalung und Deckung durchscheinend
GBAUFBAU.stand()               // → { id, n, rx } – was gerade gezeigt wird
```

`id` der Phase: `fundament | boden | geruest | dachstuhl | dach | fassade | anbau | innen`, bei Kleinem `schritt1 … 3`.
`zeige`/`roentgen` reichen an die „Bühne“ weiter, die zeichnet (`gg/gg_aufbau.js`, Schritt 2) – ohne sie geben sie `false` zurück.

## Entscheidungen (3.12.2026)

- **Phase im Bauteil statt Regel im Nachhinein.** `K.phase(n)` in `gb_bau.js` steht dort, wo das Teil entsteht – wer die Konstruktion
  ändert, sieht die Phase daneben. Wo Teile mitten in einer Schleife früher oder später gebaut werden als ihre Nachbarn, nennt
  `K.phase(n, { Material oder Listenkategorie: andere Phase })` die Ausnahme (Scheiben und Schalung in der Wandschleife, Fundamentklotz
  und Pfosten im selben Durchlauf). So bleibt es bei 77 hinzugefügten Zeilen, keine bestehende Zeile ist geändert.
- **Pfosten und Rähm der Veranda stehen in Phase 3**, nicht bei „Veranda“: das Dach läuft über die Veranda, sie tragen es. Dielen,
  Geländer und Stufe kommen in Phase 7.
- **Giebelpfosten in Phase 4** (mit den Sparren): allein auf dem Rähm stünde er ohne Halt.
- **Rinne, Fallrohr und Tonne in Phase 7**, nach der Fassade: das Fallrohr wird an der fertigen Wand befestigt.
- **Trittstufe vor der Tür in Phase 6** (mit der Tür), damit ein Bau ohne Veranda und Rinne keine eigene Phase für ein Brett bekommt.
- **Offene Bauten: Kiesboden und Lagerhölzer erst nach dem Dach** (Phase 7) – unter einem Sitzpavillon wird nicht auf fertigem Kies
  gezimmert.
- **Kleines: eigene Schrittnamen** je Typ statt der acht Hausphasen.
- **Zuschnitt mit Zugabe für schräge Enden** (siehe oben): ohne sie wären zwei Sparren von 2,00 m „aus einem Holz von 4 m“ zu kurz.
- **Kosten über `GBLISTE.summe`**, nicht mit eigenen Preisen: ändert der Lead die Preise, folgen die Phasen von selbst.

## Was mir an der Konstruktion aufgefallen ist (nicht geändert – `gb_bau.js` gehört dem Lead)

Beim Durchgehen „könnte es so in echt sein?“:

1. **Veranda unter dem Satteldach:** die Sparrenfüße über der Veranda haben kein Auflager – das Rähm der Seitenwände endet an der
   Hauswand, vorn liegt nur das Rähm quer auf den Verandapfosten. In echt läuft das Wandrähm als Fußpfette bis auf den Eckpfosten der
   Veranda durch. Vorschlag (zwei Balken, eine Listenzeile) unter „Für den Lead“.
2. **Die Schwelle schwebt 2,7 cm über den Bodenbalken:** die Dielen enden an der Innenseite der Wand, die Schwelle liegt auf
   Dielenhöhe. In echt laufen die Dielen unter der Schwelle durch (oder die Schwelle liegt auf den Balken).
3. **Schalung der Giebel fehlt in der Liste:** `cladArea` wächst um die Giebeldreiecke erst nach `K.fl('Wände', …)` (Laube: rund 2 m²).
4. **Kopfband:** Liste 0,75 m, gezeichnet rund 0,78 m lang und 5,3 cm stark (nicht 7/7).
5. **Holzlager:** die drei Lagerhölzer am Boden stehen nicht in der Liste.
6. **Sparren:** die Liste nennt die Länge an der Oberkante; für die Lotschnitte braucht das Holz Höhe × tan(Neigung) mehr (die
   Zuschnittliste rechnet das ein).
7. **Glashäuser:** Natursteinplatten liegen auf Bodenbalken im Abstand von 50 cm – ohne Unterlage trüge das nicht.

## Testen

- `node --test viz3/test/unit/garten_aufbau.test.mjs` (läuft in `tools/check.sh` mit, 9 Tests, ~2 s): für alle 40 Typen und je bis zu
  49 Optionssätze (jede Dachform, Firstrichtung, Fassade, Fensterart, Fundament, Deckung, mit und ohne Veranda, kleinste und größte
  Maße) – **jedes Teil und jede Listenzeile in genau einer Phase**, Flächen ohne; Phasen in Baureihenfolge, mit Namen und Texten (keine
  Platzhalter, 60–430 Zeichen); **was trägt, steht vor dem Getragenen** (Fundament, Boden, Gerüst mit den Verandapfosten, Sparren,
  Deckung, Fassade, Einrichtung – an Bauteilen und Listenzeilen geprüft); **die Kosten der Phasen ergeben `GBLISTE.summe`** (gekauft und
  eigenes Holz, 580 Bauten), eigenes Holz nie über gekauft; **Zuschnitt: die Längen ergeben die laufenden Meter der Liste, kein Holz
  überfüllt, jedes Stück genau einmal**, nur 3, 4, 5 m oder Überlänge, kein kürzeres Holz hätte gereicht; Zugaben für Sparren, Ortgang,
  Kopfband; Bretter nach Fläche = Schnittholz-Anteil der Liste; das Druckblatt; `zeige`/`roentgen` gegen eine Attrappe der Bühne.
- Die Tests des Leads (`viz3/test/unit/gbau.test.mjs`, 8 Tests) bleiben grün; `bash tools/check.sh` grün (446 Unit-Tests).

## Für den Lead

### 1 Markierte Änderungen in `viz3/src/gbau/gb_bau.js` (nur hinzugefügt: 77 Zeilen, nichts geändert, nichts umgestellt)

`GBBAU.build` liefert dasselbe wie vorher; jedes Teil (`parts[i]`) und jede Listenzeile (`list[i]`) hat zusätzlich `ph` (0 = keine
Phase: Flächen). Ein Wrapper in `ctx()` schreibt `ph` beim Anlegen, `K.phase(n[, { Material | Listenkategorie: Phase }])` setzt sie.
**Wer einen neuen Typ oder neue Teile baut:** `K.phase(n)` davor setzen – sonst meldet der Unit-Test „a part without a phase“; Namen
und Texte neuer kleiner Dinge stehen in `KLEIN` in `gbau/gb_aufbau.js`.

```diff
--- a/viz3/src/gbau/gb_bau.js
+++ b/viz3/src/gbau/gb_bau.js
@@ -63,2 +63,21 @@ export const GBBAU = (() => {
     };
+    // garten-aufbau (to the end mark): every part and every list row carries the building phase it belongs to (`ph`;
+    // gbau/gb_aufbau.js names the phases). K.phase(n) sets it for what follows; K.phase(n, { material or list category:
+    // phase }) for the parts among them that are built earlier or later. 0 = no phase (areas).
+    let ph = 0,
+      phBy = null;
+    K.phase = (n, by) => {
+      ph = n;
+      phBy = by || null;
+    };
+    for (const f of ['box', 'prism', 'pipe', 'ball', 'plane', 'holz', 'fl']) {
+      const put = K[f],
+        A = f === 'holz' || f === 'fl' ? L : P;
+      K[f] = (...a) => {
+        const n = A.length;
+        put(...a);
+        if (A.length > n) A[n].ph = phBy && phBy[a[0]] != null ? phBy[a[0]] : ph;
+      };
+    }
+    // garten-aufbau end
     return K;
@@ -142,2 +161,3 @@ export const GBBAU = (() => {
     for (const f of faces) {
+      K.phase(4); // garten-aufbau: the rafters (and the purlin under a glass roof)
       for (const a of raft) K.prism(glass ? 'trim' : 'holz', R.ax, a - 0.03, a + 0.03, quad(f, 0, tv));
@@ -146,2 +166,3 @@ export const GBBAU = (() => {
       if (!glass) {
+        K.phase(5); // garten-aufbau: sheathing
         K.prism('schal', R.ax, R.a0, R.a1, quad(f, tv, tv + ts));
@@ -158,2 +179,3 @@ export const GBBAU = (() => {
       }
+      K.phase(5); // garten-aufbau: covering, barge and eaves boards
       K.prism(
@@ -195,2 +217,3 @@ export const GBBAU = (() => {
     } else if (R.kind === 'sattel' && glass) {
+      K.phase(4); // garten-aufbau: the ridge purlin
       const zr = R.zE + R.half * tan + tv;
@@ -202,2 +225,3 @@ export const GBBAU = (() => {
     if (o.regen) {
+      K.phase(7); // garten-aufbau: gutters, downpipe, rain barrel
       faces.forEach((f, i) => {
@@ -254,2 +278,3 @@ export const GBBAU = (() => {
       fy = spread(-hd + 0.15, hd - 0.15 + ver, 1.5);
+    K.phase(1); // garten-aufbau: foundation
     if (o.fund === 'beton') {
@@ -266,2 +291,3 @@ export const GBBAU = (() => {
     // floor frame: bearers along x under the joists' ends and at every row of foundations, joists along y
+    K.phase(2); // garten-aufbau: floor
     for (const y of fy) K.box('holz', -hw + 0.02, hw - 0.02, y - 0.04, y + 0.04, zs, zs + 0.05, 'x');
@@ -340,2 +366,3 @@ export const GBBAU = (() => {
     const postLen = [];
+    K.phase(3, { glas: 6, fassV: 6, fassH: 6, schal: 6 }); // garten-aufbau: frame; panes and cladding later
     for (const k of ['v', 'h', 'l', 'r']) {
@@ -420,2 +447,3 @@ export const GBBAU = (() => {
     // corners: corner boards on boarded walls, crossed plank ends on a block house
+    K.phase(6); // garten-aufbau: façade
     if (!glasW)
@@ -437,3 +465,5 @@ export const GBBAU = (() => {
         }
+    K.phase(3); // garten-aufbau: the posts' row belongs to the frame
     K.holz('Wände', glasW ? 'Pfosten (gehobelt, gestrichen)' : 'Pfosten', [7, 7], Math.max(...postLen), postLen.length);
+    K.phase(6); // garten-aufbau: cladding, windows, the door
     if (cladArea > 0)
@@ -538,2 +568,3 @@ export const GBBAU = (() => {
     const gableM = glasW ? 'glas' : fass;
+    K.phase(6, { holz: 4, trim: 4, Wände: 4 }); // garten-aufbau: gables; king posts with the rafters
     if (sattel) {
@@ -648,2 +679,3 @@ export const GBBAU = (() => {
     if (ver > 0) {
+      K.phase(7); // garten-aufbau: the porch's boards
       K.box('boden', -hw, hw, hd, hd + ver, zs + 0.1, zf, 'x');
@@ -653,2 +685,3 @@ export const GBBAU = (() => {
         zt = sattel ? zE : zE + (o.d + ver - 0.06) * tan;
+      K.phase(3); // garten-aufbau: its posts and plate carry the roof – they stand with the walls' frame
       for (const x of px) {
@@ -660,2 +693,3 @@ export const GBBAU = (() => {
       K.holz('Veranda', 'Rähm', [9, 12], o.w, 1);
+      K.phase(7); // garten-aufbau: railings and the step
       // railings at both sides, the front stays open
@@ -691,2 +725,3 @@ export const GBBAU = (() => {
       topOf = y => (pult ? zE + (y + hd) * tan : zE);
+    K.phase(3, { beton: 1, Fundament: 1 }); // garten-aufbau: posts, beams and braces; their footings first
     for (const y of rows)
@@ -720,2 +755,3 @@ export const GBBAU = (() => {
     if (o.dach === 'pergola') {
+      K.phase(4); // garten-aufbau: the pergola's cross beams
       const xs = spread(-hw - 0.1, hw + 0.1, 0.48);
@@ -750,2 +786,3 @@ export const GBBAU = (() => {
     if (o.latten) {
+      K.phase(6, { holz: 7 }); // garten-aufbau: slatted walls; the bearers on the ground come last
       // slatted walls at the back and both sides, the floor of slats on bearers
@@ -767,2 +804,3 @@ export const GBBAU = (() => {
     } else if (o.dach !== 'pergola') {
+      K.phase(7); // garten-aufbau: the gravel floor after the roof
       K.box('kies', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.02, 0, 0.035, 'x', { cast: false });
@@ -1546,2 +1584,3 @@ export const GBBAU = (() => {
         z1 = h - 0.14;
+      K.phase(1, { stahl: 2, tank: 2, sack: 2, tomate: 2 }); // garten-aufbau: the stand; then tank, cage and tap
       for (const x of [-tw / 2 + 0.06, 0, tw / 2 - 0.06])
@@ -1577,2 +1616,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Podest (Kanthölzer)', [10, 10], tw, 2);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', `IBC-Tank ${liter} l im Gitterkorb (gebraucht, lebensmittelecht)`, 1, 'Stück');
@@ -1582,3 +1622,5 @@ export const GBBAU = (() => {
       const bw = hw - 0.06;
+      K.phase(2); // garten-aufbau: the seat's slats
       slat(K, -bw, bw, -0.08, 0.3, 0.45, { legs: false });
+      K.phase(1); // garten-aufbau: the two side frames
       for (const s of [-1, 1]) {
@@ -1590,2 +1632,3 @@ export const GBBAU = (() => {
       }
+      K.phase(2); // garten-aufbau: the back's slats
       for (let i = 0; i < 3; i++)
@@ -1593,3 +1636,5 @@ export const GBBAU = (() => {
       K.col(-hw, hw, -0.22, 0.32, 0, 0.5);
+      K.phase(1); // garten-aufbau
       K.holz('Garten', 'Bank: Beine und Pfosten', [6, 6], 0.9, 4);
+      K.phase(2); // garten-aufbau
       K.holz('Garten', 'Bank: Latten für Sitz und Lehne', [9, 2.8], o.w, 7);
@@ -1600,2 +1645,3 @@ export const GBBAU = (() => {
         seats = o.w >= 2.6 ? [-0.55, 0.55] : [0];
+      K.phase(1, { stab: 2, moebel: 2 }); // garten-aufbau: the frame; then ropes and seats
       for (const s of [-1, 1]) {
@@ -1620,4 +1666,6 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Schaukel: Balken', [12, 9], o.w, 1);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Schaukelsitze mit Seil und Schaukelhaken', seats.length, 'Satz');
     } else if (T0.id === 'sandkasten') {
+      K.phase(1, { sand: 2, bl_rot: 2, bl_blau: 2 }); // garten-aufbau: the box; then the sand
       for (const s of [-1, 1]) {
@@ -1657,2 +1705,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Lärchenbohlen 4 cm', 2 * (o.w + o.d) * (h + 0.14));
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Spielsand 0/2, gewaschen', +((o.w - 0.08) * (o.d - 0.08) * (h - 0.11)).toFixed(2), 'm³');
@@ -1671,2 +1720,3 @@ export const GBBAU = (() => {
       };
+      K.phase(1, { blatt: 2, blattdunkel: 2, blatthell: 2, bl_rosa: 2, bl_weiss: 2 }); // garten-aufbau: arch; roses
       for (const s of [-1, 1]) {
@@ -1720,2 +1770,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Rosenbogen: Bögen und Sprossen (Stahl oder gebogene Leisten)', 1, 'Satz');
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Kletterrosen im Container', 2, 'Stück');
@@ -1726,2 +1777,3 @@ export const GBBAU = (() => {
         lw = o.w / n;
+      K.phase(1, { glas: 2, trimw: 2, erde: 3, blatthell: 3 }); // garten-aufbau: the box; the lids; soil and seedlings
       K.box('moebel', -hw, hw, -hd, -hd + 0.03, 0, h, 'x');
@@ -1756,2 +1808,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Lärchenbohlen 3 cm für den Kasten', o.w * (h + zf) + o.d * (h + zf));
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Frühbeetfenster (altes Fenster oder Stegplatte im Rahmen)', n, 'Stück');
@@ -1762,2 +1815,3 @@ export const GBBAU = (() => {
         gx1 = gx0 + gw;
+      K.phase(1, { ofen: 2, glut: 2, stahl: 2, moebel: 2 }); // garten-aufbau: the walls; then tray, grate and worktop
       K.box('klinker', gx0, gx0 + 0.115, -hd, hd, 0, 0.85, 'z');
@@ -1781,3 +1835,5 @@ export const GBBAU = (() => {
       );
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Grillrost und Feuerwanne aus Stahl', 1, 'Satz');
+      K.phase(1); // garten-aufbau
       K.fl('Garten', 'Streifenfundament, frostfrei 80 cm tief', +((gw + 2 * o.d) * 0.3 * 0.8).toFixed(2), 'm³');
@@ -1788,2 +1844,3 @@ export const GBBAU = (() => {
         cw = bw - 0.02;
+      K.phase(1, { moebel: 2, scheitend: 2, stroh: 2, ton: 2, dach_pappe: 2 }); // garten-aufbau: post; box
       K.box('holz', -0.045, 0.045, -0.045, 0.045, 0, z0, 'z');
@@ -1821,2 +1878,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Pfosten', [9, 9], z0 + 0.6, 1);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Insektenhotel: Bretter, Hartholzklötze mit Bohrlöchern 2–9 mm, Schilfhalme, Lehm', 1, 'Satz');
@@ -1827,2 +1885,3 @@ export const GBBAU = (() => {
         fy = spread(-hd + 0.15, hd - 0.15, 1.4);
+      K.phase(2, { beton: 1, boden: 3 }); // garten-aufbau: the joists; their footings before, the boards after
       for (let i = 0; i < nj; i++) {
@@ -1869,3 +1928,5 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Unterkonstruktion', [6, 12], o.d, nj);
+      K.phase(3); // garten-aufbau
       K.fl('Garten', 'Dielen Lärche 28 mm', o.w * o.d);
+      K.phase(1); // garten-aufbau
       K.fl('Garten', 'Punktfundamente (Schraubfundament oder Beton im Schalrohr)', fx.length * fy.length, 'Stück');
@@ -1875,2 +1936,3 @@ export const GBBAU = (() => {
       // larch planks 4 cm on corner posts, a rim board to sit on, soil to a hand below the rim; lettuce, herbs, two tomatoes
+      K.phase(1, { erde: 2, stab: 3, blatt: 3, blattdunkel: 3, blatthell: 3, tomate: 3 }); // garten-aufbau
       for (const s of [-1, 1]) {
@@ -1923,2 +1985,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Eckpfosten', [7, 7], h, 4);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Erde, Kompost, Häcksel (unten Äste)', +(o.w * o.d * (h - 0.07)).toFixed(1), 'm³');
@@ -1929,2 +1992,3 @@ export const GBBAU = (() => {
         cw = o.w / n;
+      K.phase(1, { moebel: 2, erde: 3, laub: 3, blatthell: 3 }); // garten-aufbau: posts; slats; first filling
       for (let i = 0; i <= n; i++) {
@@ -1951,2 +2015,3 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Pfosten', [7, 7], h, 2 * (n + 1));
+      K.phase(2); // garten-aufbau
       K.holz('Garten', 'Latten', [10, 2.4], o.w, Math.round(h / 0.14) + Math.round((h * 0.55) / 0.14));
@@ -1955,2 +2020,3 @@ export const GBBAU = (() => {
       const R = Math.min(hw, hd);
+      K.phase(1, { asche: 2, scheit: 2, glut: 2, stamm: 2, scheitend: 2 }); // garten-aufbau: bed and ring; the rest
       K.pipe('kies', 'z', [0, 0, 0.02], 0.04, R, { cap: true, seg: 28 });
@@ -1986,2 +2052,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Kies 8/16, 5 cm', Math.PI * R * R);
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Sitzklötze (Stammabschnitte 40 cm)', ns, 'Stück');
@@ -1993,2 +2060,3 @@ export const GBBAU = (() => {
         cy = -hd + r + 0.1;
+      K.phase(1, { wasser: 2 }); // garten-aufbau: the tub; its water comes last
       K.pipe('moebel', 'z', [cx, cy, h / 2 + 0.03], h, r, { cap: true, seg: 28 });
@@ -1998,2 +2066,3 @@ export const GBBAU = (() => {
       // the stove beside the tub: fed from outside, two pipes carry the water through it; its flue with a rain cap
+      K.phase(2); // garten-aufbau: stove, flue and steps
       const sx = cx + r + 0.32;
@@ -2015,2 +2084,3 @@ export const GBBAU = (() => {
       const liter = Math.PI * (r - 0.07) ** 2 * (h - 0.2) * 1000;
+      K.phase(1); // garten-aufbau
       K.fl(
@@ -2021,2 +2091,3 @@ export const GBBAU = (() => {
       );
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Außenofen aus Edelstahl mit Ofenrohr', 1, 'Stück');
@@ -2026,2 +2097,3 @@ export const GBBAU = (() => {
     } else if (T0.id === 'sitzplatz') {
+      K.phase(1, { moebel: 2, ton: 2, blatthell: 2 }); // garten-aufbau: the gravel bed; then table and benches
       K.box('kies', -hw, hw, -hd, hd, 0, 0.035, 'x', { cast: false });
@@ -2033,2 +2105,3 @@ export const GBBAU = (() => {
       K.fl('Garten', 'Einfassung aus Randsteinen oder Stahlband', 2 * (o.w + o.d), 'm');
+      K.phase(2); // garten-aufbau
       K.fl('Garten', 'Tisch und zwei Bänke aus Bohlen', 1, 'Satz');
@@ -2037,2 +2110,3 @@ export const GBBAU = (() => {
       const zt = Math.min(1.9, h - 0.25);
+      K.phase(1, { fassH: 2, moebel: 2, stahl: 3, sack: 3 }); // garten-aufbau: the posts; screen and grate; the shower
       for (const [x, y] of [
@@ -2058,4 +2132,6 @@ export const GBBAU = (() => {
       K.holz('Garten', 'Pfosten', [9, 9], h, 4);
+      K.phase(2); // garten-aufbau
       K.holz('Garten', 'Latten', [8, 2.2], o.w, Math.round((zt - 0.25) / 0.11));
       K.holz('Garten', 'Latten', [8, 2.2], o.d, Math.round((zt - 0.25) / 0.11));
+      K.phase(3); // garten-aufbau
       K.fl('Garten', 'Solardusche (Sack oder Tank 20–35 l), Brausearm', 1, 'Satz');
@@ -2072,2 +2148,3 @@ export const GBBAU = (() => {
     let extra = null;
+    K.phase(8); // garten-aufbau: furnishing
     if (T0.kind !== 'klein' && o.innen && o.innen !== 'leer' && INNEN[o.innen]) extra = INNEN[o.innen](K, o, B) || null;
```

### 2 Gemeinsame Listen

- `viz3/src/modules.txt`, Block direkt nach den `gbau/`-Modulen (im Branch eingetragen):

  ```
  # feat/garten-aufbau: „Aufbau zeigen“ – a planned building phase by phase, with a cutting list (after the gbau/ modules it reads)
  gbau/gb_aufbau.js           # feat/garten-aufbau the phases of every planned building: names, texts, parts, rows, cost; the cutting list – pure (GBAUFBAU)
  ```

- Neuer `window`-Name: `GBAUFBAU`. Keine Speicher-Schlüssel, keine Fremdquellen, keine Assets, nichts beim Start (das Modul rechnet erst,
  wenn `phasen`/`zuschnitt` gerufen wird).

### 3 Vorschläge zu den Befunden oben (nicht eingebaut)

Fußpfetten über der Veranda (Befund 1), in `haus()` nach `K.holz('Veranda', 'Rähm', [9, 12], o.w, 1);` – Phase 3 gilt dort schon:

```js
      // under a saddle roof the eaves run on over the porch: the side walls' plates go on as purlins to the corner posts
      if (sattel) {
        for (const s of [-1, 1])
          K.box('holz', s * (hw - 0.06) - 0.045, s * (hw - 0.06) + 0.045, hd - T, hd + ver - 0.105, zt - 0.12, zt, 'y');
        K.holz('Veranda', 'Fußpfette', [9, 12], ver, 2);
      }
```

Dielen unter der Schwelle (Befund 2): den Boden von `-hw + CL … hw - CL` und `-hd + CL … hd - CL` zeichnen und die Fläche in
`K.fl('Boden', …)` entsprechend rechnen. Giebelschalung (Befund 3): `K.fl('Wände', …)` hinter den Giebel-Block ziehen.
