# Garten gestalten – Greifen im Vogelblick und zu Fuß, Vorschau, Schnellleiste (`feat/garten-griff`)

> **Umstellen zu Fuß ist seit V65 neu:** [zu-fuss-umstellen.md](zu-fuss-umstellen.md) (`gg/gg_zufuss.js`). Was unten über „… anfassen · E“ steht, ist der Stand davor.

## Seit V78 (1.1.2027): eine Regel für alle Ansichten, gemacht fürs Trackpad

Falko, 1.1.2027, 19:20: „am Laptop hat man ja meistens keine Maus, sondern man benutzt gerade unterwegs eben einfach nur das Trackpad“, „dann ist es so, dass der Mauspfeil auf einmal Teil meiner Perspektivkontrolle wird, ohne dass ich quasi danach gefragt habe“, „diese inventarartige Ansicht … braucht es nicht“. In seinem eigenen Test kurz davor verschob er beim Drehen der Ansicht ständig Dinge.

| Hand | Vogelblick | Zu Fuß |
|---|---|---|
| **Klick** | wählt, was darunter liegt; noch einmal das Nächste dahinter | wählt |
| **Ziehen** | dreht den Blick, egal was darunter liegt | sieht sich um |
| **Ziehen am Gewählten** | verschiebt es | stellt es um |
| **Kreuz in der Mitte** | verschiebt, was mehr als ein Zwölftel des freien Bildes einnimmt (Wiese, Hütte von nahem); sonst dreht Ziehen die Ansicht darum herum (`kreuzVon`, `GGGRIFFREIN.mitteIm`) | – |
| **Knopf am Ring** | dreht das Gewählte | – |
| **Zwei Finger am Trackpad** | seitwärts drehen, auf und ab näher und weiter, spreizen näher | umsehen, spreizen: Figur näher |
| **Mausrad** | näher und weiter | Figur näher und weiter |
| **Pfeiltasten** | rücken das Gewählte 10 cm | gehen und drehen |

- **Der Zeiger wird im Garten nicht gefangen** (`game/hud.js` `LOCK.want`, eigener Schlüssel `pav-gg-lock`). Wer es anders mag: Menü, „Maus“, „Steuert den Blick“. In den Spielen bleibt es, wie es war (`pav-lock`).
- **Trackpad oder Mausrad?** `GGAR.pad`: Ein Rad dreht in ganzen großen Schritten, zwei Finger machen viele kleine, auch seitwärts. Was die ersten acht Punkte lang überwiegt, gilt für die ganze Bewegung.
- Wer an etwas zieht, das nicht gewählt ist, liest zweimal „So verschiebst du etwas: erst anklicken, dann ziehen.“
- **Die Schnellleiste ist weg** (`gg/gg_schnell.js`, Tasten 1 bis 8). Was unten darüber steht, ist Geschichte.
- **In Tests:** vor dem Ziehen `lib.erst_klick(pg, punkt)`.

Hilfs-Agent `griff` des Straßen-Chats (Auftrag `docs/plans/auftraege/garten-griff.md`, gemeinsamer Teil `garten-gemeinsam.md`).
Falko, 3.12.2026: Dinge und Pflanzen setzen „sowohl beim Begehen als auch bei der Draufsicht“ – überall dieselbe Bedienung. Zielbild:
`docs/plans/garten_gestalten/2-zu-fuss.jpg`.

## Stand

Stand 9.12.2026 nachts (für V20n, mit `zonen`; Zweig `feat/garten-griff`, gebaut gegen `src` = V20m).

| Lieferung | Inhalt | Stand |
|---|---|---|
| 1 | Vorschau (Bau, Vorlage, Fläche, Hecke, Pflanze, Gilde) und Setzen zu Fuß; im Vogelblick folgt das Gewählte dem Zeiger, Klick setzt | fertig |
| 2 | Vogelblick: Klick wählt, Ziehen verschiebt, Ring dreht, Zeiger zeigt, was genommen würde | fertig |
| 3 | Schnellleiste 1–8, E fasst Vorhandenes an, Abstecken von Flächen, Hecken, Zäunen, Wegen; mit dem Rahmen `GG` | fertig |
| V20m | Einrasten über `GGMASSE`, `GBAU.setze`, Vorrang für Maßband und Kameraflug, das Rad hält den Zoom von `ansicht` an | fertig |
| Lead | `garten_rahmen.py` angepasst, `hierSetzen()` → `GGGRIFF.setze()`, Schlüssel in `core/save.js` (alle markiert) | in diesem Zweig, `garten_rahmen` 60/60 |

**Grün auf Actions:** Lauf 48201969196 (`069b99fcf`, auf V20m): `garten_griff` 75/75, `garten_griff_gg` 17/17, `garten_rahmen` 60/60.

Offen: eigene Vorschau für Gilden und Möbel (`moebel`), eine getragene Pflanze ausblenden (Haken in `gplan/gplan_3d.js`),
`GPLAN.moveTo`.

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
- **Gilden** (mehrere Pflanzen, die der Planer um einen Punkt verteilt) haben noch keine eigene Vorschau: der Klick setzt sie rund um
  den Punkt, auf den man schaut bzw. zeigt, danach ist nichts mehr armiert.

**Vogelblick** (Ansicht „3D“ bzw. „Vogelblick“):

- Gewähltes folgt dem Zeiger über den Boden; **Klick setzt**, **R** dreht um 15° (Umschalt+R zurück), **Umschalt+Mausrad** dreht fein
  (5°). Das Mausrad allein zoomt wie immer, Ziehen dreht die Kamera.
- Ohne Gewähltes: der Zeiger zeigt gestrichelt, was ein Klick nehmen würde. **Klick wählt** (gelber Umriss, Ring mit Knopf vor der
  Front), ein zweiter Klick auf dasselbe nimmt das, was dahinter oder darunter liegt (die Terrasse unter der Pergola). **Ziehen
  verschiebt** über den Boden – der gegriffene Punkt bleibt unter dem Zeiger; Umriss und Schild zeigen dabei, ob der Platz passt.
  **Der Knopf am Ring dreht** (15°-Schritte, mit Umschalt frei). **Entf** löscht, **Esc** bricht ein Ziehen ab, ein Klick auf freien
  Boden hebt die Auswahl auf. Ziehen auf freiem Boden dreht weiter die Kamera.
- Pflanzen werden an Stamm oder Krone gegriffen; eine schon eingepflanzte bleibt stehen.

**Vorhandenes anfassen (zu Fuß, bis V64; seither [zu-fuss-umstellen.md](zu-fuss-umstellen.md)):** liegt das Fadenkreuz (oder der freie Zeiger) auf einem geplanten Bau oder einer geplanten Pflanze,
zeigt ein gestrichelter Umriss es an und die Aktion heißt „… anfassen · E“. **E** nimmt es auf: das echte verschwindet, seine
Vorschau steht dort, wohin man schaut, in seiner bisherigen Richtung; Mausrad dreht, **Klick oder E setzt ab** (ein Rückgängig-Schritt),
**Q oder Esc legt es unverändert zurück**. Ist gerade etwas anderes armiert, bleibt es das: nach dem Absetzen ist es wieder in der Hand.
Die Aktion des Spiels in der Nähe (eine Tür, eine Person) geht vor, solange nichts armiert ist.

**Abstecken** (Hecken, Zäune, Sichtschutz, Rindenmulchweg; Flächen und Beete): der erste Klick setzt den **Anfang**, danach spannt die
Vorschau vom Anfang bis zum Fadenkreuz bzw. Zeiger, das Schild nennt die Länge („6,0 m lang · 2 Stücke“) oder Fläche („4,0 × 5,0 m ·
20 m²“). Bei Linien setzt jeder weitere Klick das Stück bis dorthin und beginnt das nächste an seinem Ende – **an jedem Klick eine Ecke**;
länger als ein Stück sein darf, wird in gleich lange Stücke geteilt. Bei Flächen setzt der zweite Klick die Fläche zwischen den beiden
Ecken (Seiten nach Nord-Süd und Ost-West; das Mausrad dreht sie). **Q** beendet die Linie, ein zweites Q legt das Gewählte weg. Jeder
Klick ist ein Rückgängig-Schritt.

**Schnellleiste:** acht Plätze unten, zu Fuß und im Vogelblick (nicht im Plan): Bild, Name, Taste. **1–8** oder ein Klick armiert das
Teil, noch einmal lässt es los; das armierte ist gelb umrandet. Was gesetzt wird, kommt nach vorn (ein schon vorhandenes behält seinen
Platz); ist die Leiste voll, geht das am längsten nicht benutzte. Am Anfang: Gartenlaube, Laube mit Veranda, Saunahaus, Badezuber,
Hochbeet, Gartenbank, Feuerstelle, Apfel ‚Rebella‘ (wie im Zielbild). Bilder aus `GBBILD.url` (Agent `bilder`), bis dahin die
Zeichnungen des Katalogs.

**Mit dem Arbeitsplatz (`GG`, V20l):** gesetzt wird zu Fuß dort, wo die Vorschau steht – auch mit E und dem Aktionsknopf (die Aktion
`gg:griff` „… hier setzen“ ersetzt das „Hier setzen“ des Rahmens, das ein paar Schritte voraus setzte). Die Hinweiszeile des Rahmens
nennt die Tasten. Eine Karte der Bibliothek bleibt im Vogelblick und wird dort unter dem Zeiger gesetzt. Verschieben (drei Werte) und
Abstecken sind je **ein** Schritt im einen Verlauf des Rahmens.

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
- **E mit armiertem Teil:** liegt das Fadenkreuz auf etwas Geplantem, fasst E es an (so das Zielbild: „E Vorhandenes anfassen“), sonst
  setzt E das armierte Teil wie ein Klick (so der Rahmen: „E oder Klick ins Bild“).
- **Das „Hier setzen“ des Rahmens weicht** (`KERN.unact('gg:hier')` in der Anmeldung über `GGQ`): es setzte ein paar Schritte voraus,
  die Vorschau zeigt aber, wo es hinkommt. Die Hinweiszeile ersetzt die Zeile des Rahmens (ohne Knopf) – geklickt wird ins Bild.
- **Eine Pflanze in der Hand bleibt sichtbar stehen**, bis sie abgesetzt ist (der Planer zeichnet alle Pflanzen zusammen; einzeln
  ausblenden ginge nur mit einem Haken in `gplan/gplan_3d.js`). Bauten verschwinden samt Türen, solange man sie trägt.
- **Flächen werden achsparallel abgesteckt** (Seiten Nord-Süd/Ost-West, wie Beete im Plan meist liegen); das Mausrad dreht sie.
- **Lange Linien als ein Block in der Vorschau**, der Berater prüft dabei ein Stück der größten Länge in der Mitte – genau genug für die
  Farbe, gesetzt werden die echten Stücke.
- **„Benutzt“ heißt gesetzt** (Ereignis `gg:gesetzt`): nur Armieren und wieder Weglegen ändert die Schnellleiste nicht. Was im Plan per
  Klick gesetzt wird, kommt nicht in die Leiste (der Plan meldet kein Setzen).
- **Die Schnellleiste schiebt Hinweis, Werkzeuge und Aktionszeile des Rahmens nach oben** (Regeln unter `body[data-ggschnell="1"]` in
  `gg_griff.css`), statt sie zu verdecken.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `viz3/src/gg/gg_griff_rein.js` (GGGRIFFREIN, rein) | Strahl auf den Boden, Ziel zu Fuß (2–14 m), Front zum Betrachter, Drehen; Stand eines Kandidaten aus dem Berater (nur was der *Platz* entscheidet – was das Teil überall bekommt, zählt nicht), Abstände, die Zeile des Schilds; Abstecken (Linie, Fläche); Greifen (Strahl gegen Hülle und Krone, Reihenfolge, nächster Klick); Schnellleiste; Zeichnen von Bodenformen ins Bild (mit Abschneiden vor dem Auge) |
| `viz3/src/gg/gg_geist.js` (GGGEIST) | die Vorschau: `zeige(art, id, { x, y, az, lv, text, o, ohne, schild, spanne, rand })`, `weg()`, `frei()`; Geometrie aus dem Vorrat von `GB3D` (ein Netz je Vorschau), Baum der Pflanze aus `garden/trees.js`; Stand (GGZONEN, sonst Berater, höchstens zehnmal je Sekunde); Umriss, Kronenring, Schild über dem Bild |
| `viz3/src/gg/gg_griff.js` (GGGRIFF) | Bedienung zu Fuß und im Vogelblick: Maus, Rad, Tasten, Alt, Anfassen, Abstecken, Aktion `gg:griff`; `arm(art, id)`, `armiert()`, `setze()`, `ende()`, `drehe(n, schritt)`, `gewaehlt()`, `waehle(c)`, `verschiebe(id, x, y, az)`, `nimm(c)`, `zurueck()`, `pflockArt(a)` |
| `viz3/src/gg/gg_schnell.js` (GGSCHNELL) | die Schnellleiste: `arm(i)`, `liste()`, `benutzt({ art, id })` |
| `viz3/shell/css/gg_griff.css` | Schicht `#gggriff` (nur während des Modus da): Umrisse, Schild, Hinweiszeile, Schnellleiste |
| `viz3/test/unit/garten_griff.test.mjs` | 8 Tests der reinen Logik |
| `viz3/test/garten_griff.py` (Teile `fuss`, `vogel`, `wahl`, `drei`), `garten_griff_gg.py` (mit `?gg`) | Browser-Tests mit echter Maus (`viz3/extra/garten-griff/tests.txt`) |

**Nichts läuft vor dem Modus:** die Module registrieren nur `KERN.on('gbau:modus' | 'gg:modus')`; Hörer (Fangphase am `window`) und der
Takte `gg/gg_griff`, `gg/gg_schnell` und die Aktion `gg:griff` kommen mit dem Modus, `gg/gg_geist` erst mit der ersten Vorschau. Nach „Beenden“ ist alles weg: Schicht, Gruppe,
Materialien, Geometrien, Anteile am Vorrat von `GB3D`, Takte, Hörer.

**Ohne Haken in `game/hud.js` und `game/input.js`:** das Modul hört vor beiden (Fangphase am `window`) und hält das Ereignis an.
Mit gefangener Maus stoppt es `pointerdown` (sonst handelt `hud.js` auf das, was in der Bildmitte liegt). Mit freier Maus stoppt es
bei einem Klick `pointerup` und reicht `input.js` ein `pointercancel` nach, damit dessen Liste gedrückter Zeiger so geleert wird, wie es
sein eigenes `pointerup` getan hätte (sonst drehte danach jede Mausbewegung den Blick). Alt: `HUD.LOCK.want` wird für die Dauer des
Haltens auf `false` gestellt (so fängt ein Klick die Maus nicht wieder), `HUD.unlock()` / `HUD.lockNow()`.

## Kosten

Gemessen auf GitHub Actions (SwiftShader, also ohne Grafikkarte – am Rechner deutlich schneller), Läufe vom 3.12.2026:

| Vorschau | Dreiecke | erster Aufbau | Zeichenaufrufe |
|---|---|---|---|
| Laube mit Veranda | 5 456 | 14–55 ms (einmal, danach aus dem Vorrat) | 2 (Tiefe, Farbe) |
| Vorlage „Saunaplatz“ (4 Teile) | 6 172 | 17–18 ms | 2 |
| Hochbeet | 3 228 | 8–9 ms | 2 |
| Rasenfläche 6 × 4 m (ohne Halme, mit Blatt) | 496 | 1,4–1,6 ms | 2 |
| Schnitthecke 6 m | 2 132 | 3–4 ms | 2 |
| Gartenteich | 1 164 | 3–4 ms | 2 |
| Pflanze (Stamm + Kronenkörper) | Stamm des Gartenbaums + ≈ 440 | – | 4 |
| Abstecken (Block) | 12 | – | 2 |

- **Shader-Programme:** keine neuen – die Vorschau zeichnet mit dem `plain()`-Material des Gartens (189 → 189 beim ersten Zeigen; der
  Test prüft seitdem genau, dass Tiefen-Durchgang und alle drei Farben Programme benutzen, die es vorher gab). Was wirklich gesetzt
  wird, bringt seine eigenen Materialien mit (z. B. +1 für die erste Laube) – das ist Sache von `GB3D`.
- **Je Bild, solange eine Vorschau steht:** eine Gruppe bewegen (kein Neuaufbau), Umriss und Schild als SVG/HTML nur bei Änderung neu
  geschrieben. Gelände-Anpassung und Berater höchstens zehnmal je Sekunde; der Berater bekommt nur, was im Umkreis von ~14 m plus
  Größe steht: 0,11 ms allein, ≤ 4,2 ms mit 40 anderen Bauten (unter Last gemessen).
- **Greifen:** im Vogelblick ein Strahl höchstens alle 70 ms und nur, wenn Zeiger oder Kamera sich bewegt haben; zu Fuß („anfassen“)
  höchstens alle 100 ms.
- **Vorrat:** die drei zuletzt gezeigten Vorschauen bleiben (die Schnellleiste wechselt ohne Neuaufbau), Blöcke und reine Umrisse
  zählen nicht; alles wird bei „Beenden“ zurückgegeben.
- Bildvergleich (Test): wo die Vorschau steht, ändert sich das Bild im Mittel um 28,5 Stufen, anderswo um 1,0.

## Getestet

**9.12.2026, auf V20m (Actions):** Lauf 48199357655 (`196922ef9`): `garten_griff` **75/75**, `garten_griff_gg` **17/17**,
`garten_rahmen` 58/60 – die Hinweiszeile nannte das armierte Teil nicht und ging nach Esc erst mit dem nächsten Takt; behoben in
`069b99fcf` (Name vorn in der Zeile, `gg:arm` leert sie sofort). **Lauf 48201969196 (`069b99fcf`): `garten_griff` 75/75,
`garten_griff_gg` 17/17, `garten_rahmen` 60/60, smoke grün.** Bilder angesehen: `garten_griff_gg/a_vogel.png` (Vorschau, grüner Umriss,
Schild, Hinweis mit Namen, das Werkzeug „Messen“ darüber, Schnellleiste mit den Modellbildern von `bilder`, Hebel darunter – nichts
überlappt). Danach nur noch die Zeile `garten_rahmen` aus `viz3/extra/garten-griff/tests.txt` genommen und Doku (`[skip ci]`).

Frühere Läufe (3.12., vor V20m):

Mit echter Maus und Tasten auf GitHub Actions (Lauf 47135330360, Stand `a350cdb32`; Bilder im Artefakt `out`, Ordner
`garten_griff/` und `garten_griff_gg/`), dazu 8 Tests der reinen Logik in node (`viz3/test/unit/garten_griff.test.mjs`).

- **`garten_griff` 74/75** (ohne Rahmen, die alten Fenster). Der eine Fehler: ein schräg berechnetes Heckenstück bekam `az`
  90,00001 statt 90 (`GBAU.add` rundet die Richtung nicht) – behoben in `RN.linie` (ganze Grad), Unit-Test angepasst; der nächste
  Lauf prüft es.
  - *Zu Fuß:* Vorschau am Fadenkreuz-Bodenpunkt (± 12 cm), Front zum Betrachter, Bild unterscheidet sich dort (28,6) und kaum anderswo
    (≈ 1); grün mit Schild (Name, Maß, Preis, Grenzabstand), Umriss, Hinweiszeile; Rad 15°/5° ohne Zoom; Richtung bleibt; R/Umschalt+R;
    Klick setzt genau dort und tut sonst nichts (keine Aktion, Blick folgt danach nicht der Maus, nichts gewählt, bleibt armiert); rot
    auf dem eben Gesetzten („überschneidet sich mit …“) und an der Grenze, gelb mit Hinweis; freier Zeiger; Ziehen dreht den Blick;
    Q und rechte Taste beenden; Hochbeet, Vorlage, Rasen, Hecke, Teich; Vorlage einmal gesetzt, Strg+Z; Pflanze mit Kronenring, gesetzt
    und zurückgenommen, Esc; vor einer Tür setzt der Klick nur; Alt (frei, kein Menü); **mit wirklich gefangener Maus**: Klick setzt,
    Alt lässt die Maus ohne Menü los, Loslassen fängt sie wieder.
  - *Vogelblick:* folgt dem Zeiger, R/Umschalt+Rad drehen, Rad zoomt, Ziehen dreht die Kamera, Klick setzt, rechte Taste beendet;
    Zeigen (gestrichelt), Wählen (Umriss, Ring, Knopf), Abwählen; Terrasse um 3 m/2 m gezogen = genau das, ein Schritt, Strg+Z; Laube am
    Dach gegriffen bleibt unter dem Zeiger; Tür wieder da; Esc bricht ab; Ring-Knopf: 15°, mit Umschalt frei; Bank auf Terrasse: erster
    Klick Bank, zweiter Terrasse, dritter Bank; Entf; Pflanze an der Krone gezogen, ein Schritt des Planers; keine neuen Shader.
  - *Lieferung 3:* Schnellleiste (acht Plätze wie im Zielbild, Taste 3, noch einmal 3, Klick auf Platz 2 fängt die Maus nicht und setzt
    nichts, Neues kommt nach vorn, gemerkt); E auf geplanter Laube („Laube mit Veranda anfassen“), in der Hand (echte ausgeblendet),
    mit Rad gedreht und per Klick abgesetzt (ein Schritt), Strg+Z, Q legt unverändert zurück (Tür wieder da); Hecke: Anfang, Länge im
    Schild, zwei Stücke mit Ecke; Q beendet die Linie, zweites Q legt weg; Rasen zwischen zwei Ecken (4 × 5 m, Mitte stimmt);
    Schnellleiste im Vogelblick, nicht im Plan.
  - *Ende:* nach „Beenden“ keine Schicht, Gruppe, Takte, Aktion, kein gefangener Fehler; alle Shader ≤ 16 Texturen; keine Seitenfehler.
  - Shader: die vier Materialien der Vorschau benutzen nur Programme, die es vor ihr gab.
- **`garten_griff_gg` 17/17** (mit `?gg`, dem Arbeitsplatz): `gg:griff` statt `gg:hier`; Karte bleibt im Vogelblick, Vorschau folgt dem
  Zeiger, Hinweiszeile des Rahmens; Schnellleiste neben der Bibliothek, über dem Hebel, Hinweis darüber – nichts überlappt; Klick setzt,
  Q (über `GG.taste`), Strg+Z/Strg+Y des Rahmens; ein Ziehen = ein Schritt im Verlauf des Rahmens; Taste 2 armiert über den Rahmen und
  lässt los; zu Fuß „Gartenbank hier setzen“, E setzt an der Vorschau; E auf der Bank nimmt sie auf, Esc legt zurück (kein Menü);
  Gilde zu Fuß; nach „Beenden“ alles weg.

Bilder selbst angesehen und mit `docs/plans/garten_gestalten/2-zu-fuss.jpg` verglichen: `garten_griff_gg/a_vogel.png` (Vorschau,
grüner Umriss, Schild, Hinweis, Schnellleiste über dem Hebel), `garten_griff_gg/b_fuss.png`, `garten_griff/b_vorschau.png`,
`c_gesetzt_rot.png`, `e_hinweis_gelb.png`, `g_pflanze.png` (Kronenkörper), `k_vogel_gedreht.png` (Ring und Knopf),
`l_schnell.png`, `n_in_der_hand.png`, `o_hecke_spannen.png`. Aufbau wie im Zielbild (durchscheinender Bau, Umriss am Boden, Schild
mit Name · Maß · Preis und Zustand, Tastenzeile, acht Plätze mit Bild, Zahl, Name); der Hebel sitzt beim Rahmen mittig statt rechts.
Mit den alten Fenstern verdeckte das Fenster rechts den achten Platz und die Aktionszeile lag auf der Leiste – seither nach links bzw.
oben gerückt (nicht erneut im Bild geprüft).

## Für den Lead

### Haken in gemeinsamen Dateien (alles, was dieser Zweig außerhalb seiner Dateien ändert)

Seit 9.12. stehen im Zweig selbst (auf Bitte des Leads, alle mit `garten-griff` markiert): die Zeile in `core/save.js`, der Einzeiler in
`gg/gg_rahmen.js` `hierSetzen()` und die Anpassung von `viz3/test/garten_rahmen.py` (beides unten als Diff beschrieben); dazu für einen
Lauf die Zeile `garten_rahmen` in `viz3/extra/garten-griff/tests.txt` (beim Zusammenführen weglassen – das Thema `garten-rahmen` hat
den Test selbst).

**1. `viz3/src/gbau/gb_3d.js`** – drei vorhandene Funktionen zusätzlich herausgegeben, keine neue Zeile Logik (die Vorschau nimmt die
Geometrie aus demselben Vorrat wie ein stehendes Teil; wird gleich danach gesetzt, baut `GB3D` nichts neu). Stand nach dem Merge von
`kern/garten` (V20m), hinter den Zeilen von `aufbau` und `ansicht`:

```diff
@@ -527,5 +527,8 @@ export const GB3D = (() => {
     rotOf,
     geoOf, // garten-aufbau: the geometry of one part in the group's frame – gg/gg_aufbau.js builds a thing's phases from it
     sichtbar, // garten-ansicht
+    geos, // garten-griff: the preview (gg/gg_geist.js) takes the geometries of a thing's options from the same store …
+    release, // garten-griff: … and gives them back
+    keyOf, // garten-griff: the store's key of an item
   };
 })();
 window.GB3D = GB3D;
```

**2. `viz3/src/modules.txt`** – nach `gbau/gb_modus.js`:

```diff
+# feat/garten-griff: touching things on foot and in the Vogelblick (after the mode whose things and plants it sets)
+gg/gg_griff_rein.js         # feat/garten-griff rays and the ground, the preview's place and turn, the adviser about one candidate, staking out, picking, the quick bar – pure (GGGRIFFREIN)
+gg/gg_geist.js              # feat/garten-griff the translucent preview of a catalogue thing, a group or a plant, its outline and label over the picture (GGGEIST)
+gg/gg_griff.js              # feat/garten-griff on foot: the preview at the crosshair, wheel, click, Q, Alt, E takes up; Vogelblick: setting, choosing, dragging, the ring; staking out (GGGRIFF)
+gg/gg_schnell.js            # feat/garten-griff the quick bar: eight things at hand on foot and in the Vogelblick, keys 1–8, kept through SAVE (GGSCHNELL)
```

(Der Block steht vor `gg/gg_rahmen.js`; die Module melden sich über `window.GGQ` an, die Reihenfolge ist gleich.)

**3. `viz3/shell/parts.txt`** – nach `css/gartenbau.css`: `css/gg_griff.css`.

**Keine Haken in `game/hud.js` und `game/input.js`** (siehe „Aufbau“). Dafür nutzt das Modul, was `HUD` schon herausgibt:
`HUD.LOCK` (`on`, `want`, `fail`), `HUD.lockNow()`, `HUD.unlock()`, `HUD.open`, `HUD.invOpen`, `HUD.panelOpen()`.

### Bitten an `GBAU` und `GPLAN` (ein Rückgängig-Schritt je Verschieben)

Seit V20m nimmt das Modul `GBAU.setze(id, { x, y, az })` (ein Schritt) – die frühere Bitte um `GBAU.moveTo` ist damit erledigt. Für Pflanzen fehlt
noch ein Gegenstück: bis dahin `GPLAN.moveHere()` mit für die Dauer des Aufrufs versetzter Figur (ein Schritt, aber ein Notbehelf).
Ohne `GBAU.setze` (ältere Stände) nimmt es `setOpt` je Wert und räumt die überzähligen Schritte ab (gezählt über `gbau:schritt`) bzw.
`GG.verlauf.gruppe`.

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

### Speicher-Schlüssel (Zeile in `core/save.js`, bei den Garten-Schlüsseln – im Zweig eingetragen)

```js
  K('pav-gg-schnell-v1', 'Garten gestalten: Schnellleiste', 'json', null, v => v === null || (!!v && v.v === 1 && Array.isArray(v.l) && v.l.length <= 8)); // feat/garten-griff (gg/gg_schnell.js): { v: 1, l: [{ a: 'bau' | 'pflanze', i: id, t }] }
```

Fehlt die Zeile (ein Stand ohne sie), meldet `gg_schnell.js` den Schlüssel selbst bei `SAVE` an (nur wenn `SAVE.keys()` ihn noch nicht kennt; die
genaue Prüfung ist `GGGRIFFREIN.schnellOk`).

### Mit dem Rahmen `GG` – was sich für `feat/garten-rahmen` ändert

- **`gg:hier` wird abgemeldet** (`KERN.unact('gg:hier')` in der `GGQ`-Anmeldung), an seiner Stelle steht `gg:griff` (Prio 40 solange
  etwas armiert ist, sonst 2): „<Name> hier setzen“ setzt dort, wo die Vorschau steht; „<Name> anfassen“ nimmt Geplantes auf.
  In `gg_rahmen.js` (im Zweig eingetragen), damit auch ein anderer Aufrufer von `GG.hierSetzen()` an der Vorschau setzt:
  ```js
  function hierSetzen() {
    if (window.GGGRIFF && window.GGGRIFF.an && P.mode === 'walk') return !!window.GGGRIFF.setze(); // garten-griff: where the preview stands
    const a = G.armiert;
  ```
- **Die Hinweiszeile zu Fuß** kommt von hier (`GG.hinweis(text)`), daher ohne den Knopf `[data-hier]`.
- **`window.GGGRIFF` ist definiert**: eine Karte bleibt im Vogelblick (Setzen dort ist getestet, siehe „Getestet“).
- **`viz3/test/garten_rahmen.py` ändert sich an drei Stellen** (im Zweig eingetragen; Zeilen wie auf `src` V20l – dazu wartet der
  Test vor dem E, bis ein Kameraflug von `ansicht` zu Ende ist, und legt nach den Spieltasten `1`/`5` das damit Armierte weg):
  ```diff
  @@ -77,2 +77,2 @@
           ck('a click on a card arms it; the hint names it; from the Vogelblick the plan comes by itself',
  -           a[0] == {'art': 'bau', 'id': 'laube'} and a[1] == 'laube' and not a[2] and 'Gartenlaube' in a[3] and a[4] == 'plan', str(a))
  +           a[0] == {'art': 'bau', 'id': 'laube'} and a[1] == 'laube' and not a[2] and 'Gartenlaube' in a[3] and a[4] == ('vogel' if E("!!window.GGGRIFF") else 'plan'), str(a))
  @@ -170,6 +170,9 @@
  -        act = E("(() => { const a = KERN.acts().find(q => q.id === 'gg:hier'); return a ? a.label() : null; })()")
  -        ck('on foot the armed thing is the action: „Gartenbank hier setzen“; the hint has the button', act == 'Gartenbank hier setzen' and E("!!document.querySelector('#gghin [data-hier]')"), str(act))
  +        act = E("(() => { const a = KERN.acts().find(q => q.id === (window.GGGRIFF ? 'gg:griff' : 'gg:hier')); return a ? a.label() : null; })()")
  +        ck('on foot the armed thing is the action: „Gartenbank hier setzen“', act == 'Gartenbank hier setzen', str(act))
           page_shot('06_fuss_arm')
  -        pg.click('#gghin [data-hier]'); settle()
  +        c = J("(() => { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
  +        pg.mouse.move(c[0], c[1]); settle()
  +        pg.keyboard.press('e'); settle()
           it = items()
  -        ck('„Hier setzen“ puts it a few steps ahead', len(it) == 2 and it[1][1] == 'gartenbank' and it[1][3] < -24.5 and abs(it[1][2] + 4) < 1.5 and E("!GG.armiert"), str(it))
  +        ck('E sets it ahead, where its preview stood', len(it) == 2 and it[1][1] == 'gartenbank' and it[1][3] < -24.5 and abs(it[1][2] + 4) < 1.5, str(it))
  +        pg.keyboard.press('q'); settle()
  ```
  (Mit dem Anfassen bleibt ein Teil nach dem Setzen armiert – mehrere hintereinander; Q legt es weg. Ein freier Zeiger über dem Bild
  bestimmt den Ort, über einem Fenster gilt das Fadenkreuz.)
- **Tasten über `GG.taste`:** `q`, `r` (beide nur mit armiertem Teil), `escape` (nur beim Ziehen, mit etwas in der Hand oder beim
  Abstecken – vor dem Esc des Rahmens), `1`–`8` (Schnellleiste, nur wenn sie zu sehen ist). `e` geht wie bisher ans Spiel und von dort
  an die Aktion `gg:griff`.
- **Ein Schritt im Verlauf:** Verschieben (`GBAU.setze`, ohne es drei `setOpt`) und Abstecken (mehrere `GBAU.add`) laufen über
  `GG.verlauf.gruppe(name, fn)`; ohne Rahmen werden die überzähligen Schnappschüsse von `GBAU.ui.undo` genommen (gezählt über
  `gbau:schritt`).
- **Platz unten:** die Schnellleiste liegt über dem Hebel, mittig im freien Teil (neben der Bibliothek, links der Eigenschaften);
  solange sie zu sehen ist (`body[data-ggschnell="1"]`), rücken `#gghin`, `#ggwerk` und `#actrow` um ihre Höhe nach oben (Regeln in
  `gg_griff.css`; gern in `gestalten.css` übernehmen).
- `body[data-ggarm="1"]` blendet `#actrow` aus – passt: das Schild über der Vorschau und die Hinweiszeile sagen, was E tut.

### Mit den Nachbarn von V20m (`masse`, `ansicht`)

- **Einrasten:** die Vorschau (zu Fuß und im Vogelblick) und das Ziehen im Vogelblick fragen `GGMASSE.raste(it, x, y, { frei })`
  (`frei` = Alt beim Ziehen; zu Fuß ist Alt „Maus frei“, dort rastet es immer), der Ring `GGMASSE.rasteWinkel(it, az, { frei })` (ohne
  Umschalt: zuerst die Richtung der Nachbarn, sonst 15°-Schritte); `GGMASSE.raste(null)`, wenn die Vorschau geht oder ein Ziehen endet.
- **Maßband:** solange `GGMASSE.misst`, lässt das Modul Klicks und E (Aktion `gg:griff`) dem Band.
- **Kameraflug:** solange `GGANSICHT.fliegt`, nimmt das Modul weder Klick noch Ziehen noch Rad; Doppelklick bindet es nicht.
- **Vorher | Nachher** (`GB3D.sichtbar(false)`): ausgeblendete Dinge lassen sich nicht greifen (das Modul nimmt nur sichtbare Gruppen).

### Neue Namen

- `window`: `GGGRIFFREIN`, `GGGEIST`, `GGGRIFF`, `GGSCHNELL`.
- Seite: `#gggriff` (Schicht über dem Bild, nur im Modus) mit `.gg-griff-schnell`, `body[data-ggfrei="1"]` solange Alt die Maus
  freihält, `body[data-ggschnell="1"]` solange die Schnellleiste zu sehen ist.
- Aktion: `gg:griff` (nur im Modus angemeldet).
- Ereignisse: `gg:gesetzt { art, id, x, y, az }` nach jedem Setzen zu Fuß oder im Vogelblick, `gg:abgelegt { art, id, x, y, az }` nach
  dem Absetzen von etwas Angefasstem. Beim Ziehen im Vogelblick sendet das Modul
  `gbau:zieht { id, x, y, az, ende }` wie der Plan und setzt für die Dauer `GBAU.ui.drag = { id, moved: true, griff: true }`
  (so folgen Platz-Finder und Maße auch dort).
- Takte: `gg/gg_griff`, `gg/gg_schnell` (im Modus), `gg/gg_geist` (solange eine Vorschau gezeigt wird).
- Speicher-Schlüssel: `pav-gg-schnell-v1` (Zeile oben).

### Für den Rahmen `GG` und die Nachbarn

- Das Modul meldet sich über `window.GGQ` an und nimmt dann: `GG.armiert` / `GG.arm(art, id)`, `GG.sel` / `GG.waehle(art, id)`,
  `GG.hinweis(text)` (reiner Text, ohne Tasten-Auszeichnung), `GG.taste(…)` (oben), `GG.verlauf.gruppe`. Ohne Rahmen hört es selbst auf
  Q, R, Esc, Entf, Strg+Z und 1–8.
  Gruppen nimmt es als `'v:<id>'` oder als bloße Vorlagen-Id.
- **Alt** hört das Modul immer selbst (`keydown`/`keyup` in der Fangphase am `window`) – der Rahmen darf Alt nicht schlucken.
- **Mausrad zu Fuß** und **Umschalt+Mausrad im Vogelblick** hält es an, solange etwas armiert ist; sonst bleibt das Rad beim Spiel bzw.
  bei `ansicht`.
- Ist der Rahmen an (`GG.on`), bekommt `#gggriff` die Klasse `gg-griff-rahmen` – dann liegt die Schnellleiste über dem Hebel statt
  über `#gbbar` (Variable `--gg-griff-b` in `gg_griff.css`).
- **`applyCam()` je Bild:** das Modul ruft im Takt `applyCam()` (der Bildlauf setzt die Kamera erst nach den Takten; ohne das hinge
  die Vorschau ein Bild hinter dem Blick und der Umriss schwämme). An `ansicht`: der Flug-Haken in `applyCam` darf nicht je Aufruf
  weiterzählen (nur nach der Zeit).
- An `ansicht`: Doppelklick („hier stehen“, „nah heran“) bitte nicht auslösen, solange etwas armiert ist (`GBAU.ui.arm` bzw.
  `GG.armiert`) – wer zwei Teile schnell nacheinander setzt, klickt doppelt. Ziehen mit der linken Taste gehört der Kamera nur, wenn
  `pointerdown` bei ihr ankommt: liegt ein Ding unter dem Zeiger, hält `griff` das Ereignis in der Fangphase an.
- `GGGEIST.zeige(art, id, { x, y, az, lv, text, o, ohne, schild, spanne, rand, mass })` steht allen offen (z. B. dem Ziehen im Plan):
  `lv` weglassen = die Vorschau fragt selbst (GGZONEN, sonst Berater); `rand: true` = nur Umriss und Schild, nichts in der Szene;
  `GGGEIST.weg()` blendet aus. `GGGEIST.S` hat `lv`, `text`, `zeile`, `name`, `mass`, `preis`.

**V78 online seit 01.01.2027, 21:51** (470b85a23): Prüfpaket 53195488497, Prüfen 53195488523, Feature 53186638939, 53190267118, 53191999657, 53195454079.
