# Garten gestalten – Fenster, Türen und Durchgang (Zweig `feat/garten-oeffnung`)

Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können, verschieben zu können und so weiter oder erweitern zu
können“ – angeklickt: **Umbauen** (Fenster, Türen, Dach, Fassade). Dach und Fassade kamen mit V20z, Anbauten mit V20x/V20y. Dies ist
der offene Rest: **Fenster und Türen, wo man sie haben will**, und der **Durchgang vom angebauten Raum ins Haus**.

## Stand (Nacht 15./16.12.)

- 00:00 – Schritt 1 gebaut (geplante Häuser: Öffnungen einzeln), Einheitentests grün, erster Lauf bei GitHub (49668972132): alle
  Nachbarn grün, der eigene Test fiel am Ziehen (die Felder des Arbeitsplatzes halten Zeiger-Ereignisse fest – behoben).
- 00:19 – Schritt 2 gebaut (Durchgang Raum ↔ geplantes Haus). **00:36 – zweiter Lauf bei GitHub (49672402136) grün**: 
  `garten_oeffnung` 24/24 (echte Maus: einsetzen, ziehen, Hintertür, Seitentür, Durchgang mit Tür / offen / keiner), dazu `gartenbau`,
  `garten_anbau`, `garten_aufbau`, `garten_stile`, `garten_innen_ein`, `smoke`. Schritte 1 und 2 stehen damit auf dem Zweig
  (Commit f28a4f03a).
- 00:40 – dritter Lauf: derselbe Test an der freiesten Stelle des Gartens (die Bilder des zweiten Laufs standen in einer Baumkrone).
- Schritt 3 (Gebäude von heute) untersucht: nicht ehrlich machbar ohne die Module der Gebäude – genau beschrieben unter „Noch offen“.

## Was neu ist

### Fenster und Türen eines geplanten Hauses

- **„Fenster und Türen“ in den Eigenschaften** – eine Zeile („1 Tür · 2 Fenster“), aufgeklappt ein kleiner Plan der vier Wände von
  oben: vorn ist unten (wie man vor der Tür steht), an jeder Wand steht, wohin sie schaut (N, O, S, W).
  - **Wand antippen** → dort einsetzen: Fenster 0,60 / 0,90 / 1,20 m, bodentief 0,90 / 1,80 m, Tür 0,90 m, Doppeltür 1,60 m. Was
    an der Stelle keinen Platz hat, ist grau.
  - **Öffnung antippen** → andere Breite, 10 cm zur Seite, Entfernen. **Ziehen** schiebt sie an der Wand entlang; sie bleibt am
    nächsten freien Platz stehen.
  - Jede Änderung ist ein Schritt für „Rückgängig“; das Haus wird sofort neu gebaut.
- **Gebaut wie vom Zimmermann.** Neben jeder Öffnung steht ein Pfosten, darüber liegt der Sturzriegel, unter einem Fenster der
  Brüstungsriegel; die Schalung ist ausgeschnitten, Rahmen, Glas, Faschen und Fensterbank sitzen darin. Keine Öffnung näher als
  25 cm an einer Hausecke (dort stehen Eckpfosten und der eigene Pfosten), zwischen zwei Öffnungen mindestens 15 cm (je ein Pfosten).
- **Weitere Türen in jeder Wand.** Jede hat ihr Türblatt (geht mit E auf wie alle Türen), die Wand ist dort für die Figur offen, der
  Boden läuft durch die Wand, außen liegt eine Trittstufe. Die Haustür bleibt in der Vorderwand (einfach oder doppelt, verschiebbar)
  – das Haus lässt sich drehen.
- **Holzliste und Kosten folgen**: Riegel, Pfosten, Schalung, Glas, Trittstufen, jedes Fenster und jede weitere Tür als eigene Zeile.
- **Alte Pläne sehen aus wie vorher.** Ein Haus ohne eigene Anordnung wird aus den bisherigen Reihen „Tür“, „Türlage“, „Fenster“
  gebaut – Teil für Teil wie bisher (10 944 Bauten gegen den Stand davor verglichen: kein Unterschied). Die erste Änderung im
  kleinen Plan schreibt die Öffnungen dieser Vorgabe als Liste auf; das Haus bleibt dabei, wie es war (Einheitentest: Vorgabe und
  ihre Liste bauen dasselbe Haus). Wer danach in den alten Reihen „Türlage“ oder „Fenster“ etwas anderes wählt (oder einen Stil mit
  anderen Fenstern), bekommt wieder diese Vorgabe; „Rückgängig“ holt die eigene Anordnung zurück, „Wieder wie vorgegeben“ im
  Abschnitt verwirft sie. Die Reihe „Tür“ (Bretter, Glas, einfach, doppelt) gilt weiter für die Haustür, Glas für alle Türblätter.
- Glashäuser (Gewächshaus, Orangerie, Wintergarten) nehmen nur Türen. Saunen behalten ihre Öffnungen (Ofen, Bänke und Verkleidung
  sind darauf gebaut): kein Abschnitt.

### Der Durchgang vom Raum am Haus ins Haus

- **„Durchgang“ in den Eigenschaften eines Raums am Haus** (Abschnitt „Anbau“), wenn er an einem **geplanten** Haus steht:
  **keiner · offen · mit Tür**. Ein Klick macht eine Öffnung durch beide Wände an derselben Stelle – so nah an der Mitte des Raums,
  wie die Hauswand frei ist –, mit Pfosten, Sturzriegel und Futter in beiden Wänden; der Boden läuft durch, man geht hindurch.
- „mit Tür“: das Türblatt hängt in der Hauswand und geht in den Raum auf; „offen“: nur das Futter.
- Die Öffnung gehört zur Hauswand (im kleinen Plan des Hauses steht sie als „Durchgang“ oder „Tür zum Anbau“ und lässt sich dort
  verschieben); die Rückwand des Raums folgt bei jeder Änderung. **Jede Tür des Hauses, vor die ein Raum gestellt wird, ist damit
  ein Durchgang** – auch die Haustür. Rückt das Haus oder der Raum weg, ist die Rückwand des Raums wieder geschlossen; steht an einem
  Durchgang des Hauses kein Raum mehr, sagt es der Abschnitt des Hauses.
- An einem **Gebäude von heute** sagt der Abschnitt, warum es keinen Durchgang gibt (siehe „Noch offen“).

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_oeffnung_rein.js` (neu, rein, ohne Importe; steht in `modules.txt` über dem Katalog) | `GBOEFFREIN`: Arten und Breiten, `alt(o, T)` (die Öffnungen der Vorgaben als Liste), `norm` (jede Öffnung in ihrer Wand, frei von Ecken und Nachbarn), `frei`, `platz`, `dazu`, `schiebe`, `aendere`, `weg`, `masse` (für die Konstruktion), `stand` (Marke der Vorgaben); Durchgang: `durchNorm`, `spiegel`, `wandBei` |
| `gbau/gb_katalog.js` | Import; `opts()`: Optionen `oeff` (Liste `[{ art, w, a, b }]`), `oeffv` (unter welchen Vorgaben sie entstand), `durch` (Durchgang eines Raums am Haus) – markiert `garten-oeffnung` |
| `gbau/gb_bau.js` | Import; `haus()`: `TUEREN` – alle Türen mit ihrer Wand; eine Liste ersetzt die Vorgaben; Schwelle, Bodenstreifen, Kollision enden an jeder Tür; Zarge, Schwellenbrett, Türblatt, Lauffläche durch die Wand, Trittstufe je Tür; `o.durch` öffnet die Rückwand eines Raums – markiert `garten-oeffnung` |
| `gbau/gb_oeffnung.js` (neu) | `GBOEFF`: Liste eines geplanten Hauses lesen und in den Plan schreiben (`GBAU.setze`, ein Rückgängig-Schritt): `von`, `liste`, `dazu`, `schiebe`, `aendere`, `weg`, `vorgabe`; Durchgang: `durchLage`, `durchgang`; Türblätter in Seitenwänden drehen (`richte`, siehe „Für den Lead“) |
| `gbau/gb_anbau.js` | `anlegen()` schreibt den Durchgang eines Raums aus der Wand seines Hauses in die Optionen des Raums (`durch`) oder nimmt ihn heraus; `durchLage` |
| `gg/gg_oeffnung.js` (neu) | `GGOEFF`: Abschnitt „Fenster und Türen“ (Reihenfolge 13), kleiner Plan als SVG, Antippen, Ziehen (Zeiger-Ereignisse in der Fangphase) |
| `gg/gg_anbau.js` | Reihe „Durchgang“ im Abschnitt „Anbau“ eines Raums |
| `shell/css/gg_oeffnung.css` (neu), `shell/parts.txt`, `src/modules.txt` | Aussehen; je eine Zeile |

**Format.** `oeff: [{ art, w, a, b }]` – `art`: `fenster`, `tief` (bodentief, fest verglast), `band` (Fensterband der Vorgabe), `tuer`,
`doppel`, `durch` (offener Durchgang in einen Anbau), `dtuer` (Tür in einen Anbau: Blatt in der Hauswand, keine Trittstufe); `w`:
Wand `v` vorn, `h` hinten, `l` (−x), `r` (+x) wie in `gb_bau.js`; `a`: Mitte entlang der Wand im eigenen Rahmen des Hauses (m);
`b`: lichte Breite (m). Der erste Eintrag ist immer die Haustür in der Vorderwand (Einrichtung, Berater, Plan und Trittstufe
rechnen mit ihr). Höhen folgen der Wandhöhe wie bisher (Brüstung 0,95 m, Sturz bis 1,85 m, Tür bis 1,95 m). `oeffv`: `fenster|tuerpos`
zum Zeitpunkt des Schreibens – stimmt es nicht mehr, gilt wieder die Vorgabe. `durch: { a, b, h }` am Raum: Mitte entlang seiner
Rückwand, Breite, Sturzhöhe des Hauses – abgeleitet, nie von Hand gesetzt.

**Warum die Öffnung zum Haus gehört.** `GBAU.changed()` legt bei jeder Änderung jeden Anbau neu an (`GBANBAU.anlegen`) – nur dort
lässt sich etwas zuverlässig ableiten, ohne `gb_modus.js` anzufassen. Also trägt das Haus den Wunsch (ein Eintrag seiner Liste, ein
Rückgängig-Schritt), und der Raum leitet seine Rückwand jedes Mal daraus ab. Kein Zustand kann veralten.

**Kosten** (gemessen im Test bei GitHub, Stufe „mittel“, Laube 4 × 3 m): das Haus bleibt bei 11 Netzen (Teile je Material
zusammengeführt) – 3 916 Dreiecke ohne, 4 228 mit einem weiteren Fenster (+312), 4 636 mit Fenster, Hintertür und Seitentür; jede
weitere Tür bringt ein Türblatt wie die Haustür (8 kleine Netze). **Kein neues Shader-Programm** (182 vorher und nachher). Der
kleine Plan ist ein SVG mit rund 30 Elementen, gerechnet nur, wenn der Abschnitt offen ist; nichts läuft je Bild.

## Geänderte Tests

Keine bestehenden Tests geändert.

## Tests

- `viz3/test/unit/garten_oeffnung.test.mjs` (7 Tests): Vorgaben und ihre Liste bauen dasselbe Haus (alle Haustypen, 4 Türen ×
  3 Türlagen × 5 Fenstersätze × 5 Größen); Regeln (Ecke, Abstand, volle Wand, Verschieben, Haustür bleibt); Unsinn als Eingabe;
  alte Reihen; Rahmen eines Fensters (Pfosten, Riegel, Schalung, Glas, Liste, Kosten); weitere Türen (Blätter, Kollision, Boden,
  Stufe, Zeilen, Preis); Durchgang (dieselbe Strecke im Garten, Blatt in der Hauswand, Futter, Sturz, Option nur wo möglich).
- `viz3/test/garten_oeffnung.py` (echte Maus): Abschnitt, Antippen, Einsetzen, Ziehen, Breite, Rückgängig, Hintertür und Seitentür
  zu Fuß (zu: hält auf, offen: man geht durch), Entfernen, kein neues Shader-Programm, alte Reihe, „Wieder wie vorgegeben“; Raum am
  Haus: „mit Tür“ (zu: hält auf, offen: man geht vom Raum ins Haus), „offen“, „keiner“, Rückgängig, Haus weggerückt.
- Themenliste `viz3/extra/garten-oeffnung/tests.txt` (dazu `gartenbau`, `garten_anbau`, `garten_aufbau`, `garten_stile`,
  `garten_innen_ein`).

## Noch offen

- **Gebäude von heute (Bungalow, Holzhaus, Waschhaus, Werkstatt): keine neue Tür, kein neues Fenster, kein Durchgang.** Untersucht:
  - Jedes Gebäude baut seine Hülle einmal beim Laden in seinem Modul (`garden/bungalow.js`, `holzhaus.js`/`atelier.js`,
    `washhouse.js`, `workshop.js`): Wände als Quader um eine **lokale** Liste von Öffnungen (`OPS` und `lw(g, run, a0, a1, t0, t1,
    z0, z1, ops, m)` aus `garden/site_base.js` – außen die Bretter, innen die Wandverkleidung), Kollision mit `lwc(…, doors)`,
    Fenster mit `lwin`, Faschen, Läden; danach wird alles je Material zusammengeführt (`render/zmerge.js`). `BUILD[key]` kennt
    Wurzel, Drehrahmen der Kollisionen, Türen und Grundriss – aber weder Wände noch Öffnungen. Die Daten sind also da, nur nicht
    von außen erreichbar und nicht neu baubar.
  - Ein **aufgesetztes** Fenster (Rahmen, Glas, dunkle Laibung) ohne Öffnung dahinter wäre von innen nicht da – Bungalow und
    Holzhaus sind begehbar und eingerichtet. Das wäre vorgetäuscht; nicht gebaut.
  - Ein **Schnitt von außen** in die zusammengeführten Netze (Dreiecke am Prisma der Öffnung teilen) und in die Kollisionsquader
    ginge geometrisch (die Wände sind Quader), müsste aber jedem Lebenslauf von außen folgen: Entwurfswechsel, „Vorher | Nachher“,
    Bauphase, Jahresregler, versetztes oder abgerissenes Gebäude (`GBBEST`), neu gestrichene Fassade (`GBUMBAU` tauscht Material
    und Geometrie derselben Netze), Stilwechsel der Einrichtung (`garden/stil.js` baut Innenschichten neu). Zwei dieser Module
    werden heute Nacht geändert. Nicht robust machbar – nicht gebaut. Schnittebenen am Material brauchten ein neues
    Shader-Programm je Gebäude (nicht erlaubt).
  - **Was die Module der Gebäude liefern müssten** (Lead, `garden/*.js`, `core/geo.js`):
    1. je Gebäude die Hülle (Wände außen und innen, Faschen, Fenster, Kollision der Wände) als **Funktion der Öffnungsliste**, die
       ein zweites Mal laufen kann – so wie `garden/stil.js` seine Schichten wegwirft und neu baut; zusätzliche Öffnungen aus einem
       Register, z. B. `SITE_OEFF[key] = [{ wand, a0, a1, s, h, art: 'fenster' | 'tuer' | 'durch' }]` (Koordinaten entlang der
       Wand wie in `OPS`);
    2. `BUILD[key].waende = [{ id, a: [x, y], b: [x, y], n: [nx, ny], dick, zf, zw, ops, frei: [[a0, a1] …] }]` – die Wände als
       Daten (Enden im Garten, Dicke, Boden- und Rähmhöhe, vorhandene Öffnungen, Strecken ohne Einbauten innen: Küche, Schrank,
       Ofen), damit der Planer freie Stellen anbieten und die Öffnung in die Rückwand eines Raums spiegeln kann;
    3. `core/geo.js` `bldEnd`: welche Einträge von `COL` und `WALK` zum Gebäude gehören (heute nur ihre Drehrahmen), damit die
       Wandkollision beim Neubauen ersetzt werden kann; die neu gebaute Hülle aus dem Zusammenführen der festen Szene heraushalten
       (`mergeGroup` wie die Stil-Schichten);
    4. im Entwurf: `best[key].oeff` neben `umbau` (`gb_modus.js` `bestOf`, `gb_bestand.js` `anwenden`) – dann folgen Rückgängig,
       Entwürfe, „Vorher | Nachher“.
    Danach ist der Rest hier fertig: `GBOEFFREIN` (Regeln, Plätze, `spiegel`), der kleine Plan und die Reihe „Durchgang“ rechnen
    schon in Wandkoordinaten und brauchen nur die Wände des Gebäudes statt der vier eines geplanten Hauses.
- **Sturz über breiten Öffnungen** (Doppeltür, bodentiefes 1,80-m-Fenster) ist wie bisher ein Riegel 7/7; in echt wäre er höher
  (etwa 7/14). Bewusst nicht geändert: alte Pläne mit Doppeltür oder Fensterband hätten dann andere Holzlisten.
- **Einrichtung**: die Möbel-Regeln (`gb_innen.js`) kennen eine weitere Tür nur als Öffnung („steht vor dem Fenster“), halten
  aber den Weg dorthin nicht frei; das feste Regal des Geräteschuppens steht an der ganzen Rückwand – eine Tür dort ist verstellt
  (leer einrichten oder die Tür woanders setzen).
- **Saunen** ohne eigene Öffnungen (siehe oben).
- **Der große Plan** zeichnet nur die Haustür mit Schwenkbereich, nicht die weiteren Türen und Fenster (`gb_modus.js` `draw`).
- **Durchgang ohne Raum**: wird der Raum gelöscht, bleibt die Öffnung in der Hauswand (der Abschnitt des Hauses sagt es; ein
  Antippen entfernt sie) – sie verschwindet nicht von selbst, weil das ein zweiter Rückgängig-Schritt wäre.
- Eine Tür, die schon in der Hauswand saß, behält ihre Trittstufe unter dem Boden des Raums, bis „mit Tür“ sie zur „Tür zum Anbau“
  macht (unsichtbar, eine Zeile in der Holzliste).
- Fensterhöhen (Brüstung, Sturz) sind nicht einzeln einstellbar; Fensterband und kleines Saunafenster gibt es nur aus der Vorgabe.
- Auf dem Telefon nicht ausprobiert (der Abschnitt ist für den Laptop gebaut; Ziehen läuft über Zeiger-Ereignisse).

## Für den Lead

Alles Nötige ist in eigenen oder zugewiesenen Dateien; **nichts davon muss sein**, damit der Zweig läuft. Drei kleine Dinge, die
besser in den fremden Dateien stünden:

1. **`gbau/gb_3d.js` – Türblätter in Seitenwänden** (heute dreht `GBOEFF.richte()` sie nach jedem `GB3D.sync` / `sichtbar` /
   `jahrSicht`; mit diesen Zeilen lässt es das von selbst):

   ```diff
   @@ function makeDoors(L)
            [hx, hy] = toSite(r, d.x, d.y),
   -        a = [d.dir * r.c, d.dir * r.s];
   +        // garten-oeffnung: a door in a side wall – its leaf runs along the building's y axis
   +        a = d.ay ? [-d.dir * r.s, d.dir * r.c] : [d.dir * r.c, d.dir * r.s];
   @@ return {
        jahrSicht, // garten-listen
   +    tuerQuer: true, // garten-oeffnung: makeDoors reads a door's `ay` (gbau/gb_oeffnung.js then leaves the leaves alone)
   ```

2. **`gg/gg_stile.js` – Vorschaubilder der Stile** zeichnen ein Türblatt einer Seitenwand quer (nur im kleinen Bild):

   ```diff
   -      leaf.rotation.y = d.dir < 0 ? Math.PI : 0;
   +      leaf.rotation.y = (d.ay ? Math.PI / 2 : 0) + (d.dir < 0 ? Math.PI : 0); // garten-oeffnung: a leaf along the y axis
   ```

3. **`gbau/gb_liste.js` – eine Zeile mit mehreren gleichen Türen** kostet heute eine Tür. Hier umgangen (jede weitere Tür hat
   ihre eigene Zeile: „(2. Tür)“), richtig wäre:

   ```diff
   -        : [(b.startsWith('Doppel') ? 1.75 : 1) * PREIS.tuer + (b.includes('Glas') ? PREIS.tuerglas : 0), false];
   +        : [r.m2 * ((b.startsWith('Doppel') ? 1.75 : 1) * PREIS.tuer + (b.includes('Glas') ? PREIS.tuerglas : 0)), false];
   ```

Beim Zusammenführen: `gb_bau.js` – alle Stellen in `haus()` (Marken `garten-oeffnung`), dazu eine Importzeile; `gb_katalog.js` – eine
Importzeile und ein Block am Ende von `opts()`; `modules.txt` – eine Zeile **vor** `gbau/gb_katalog.js` (das reine Modul wird vom
Katalog importiert) und ein Block nach `gg/gg_umbau.js`; `parts.txt` – eine Zeile nach `css/gg_bestand.css`. Für die Menüs (`klar`):
der Abschnitt hat `order: 13` (zwischen Stil/Anbau und Größe) und ist zugeklappt eine Zeile; die alten Reihen „Türlage“ und „Fenster“
unter „Mehr einstellen“ sind jetzt Vorgaben – sie könnten dort so heißen oder wegfallen.
