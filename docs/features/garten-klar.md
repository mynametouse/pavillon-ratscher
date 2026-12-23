# Garten gestalten – klare, leichte Menüs (feat/garten-klar, Nacht 15./16.12.2026)

Falko, 15.12.2026: „Es soll super einfach und effizient zu steuern und übersichtlich sein auch in der Menüführung ohne überladen zu
wirken.“ Seit V20l kam mit fast jeder Version etwas in den Arbeitsplatz dazu; das Ganze hatte seitdem niemand angesehen. Dieser Zweig
sieht es an, zählt, und zeigt weniger auf einmal – **ohne eine Funktion zu entfernen** und ohne Kennungen zu ändern, an denen Tests hängen.

**Seit dem 23.12.2026 gilt für Regale, Leiste, Werkzeuge und Eigenschaften `docs/features/natur-ordnung.md`;** was hier steht, ist der Weg dorthin.

## Stand

- **Stufe 1** (16.12., 0:07, Commit 0506e2b66): Leiste passt immer, das „?“ je Ansicht, „Stil“ und „Einrichtung“ als eine Zeile,
  Aufklappen wird gemerkt, die Doppel der Ansichten sind aus den Eigenschaften, Hinweiszeile läuft nicht mehr unter die Eigenschaften.
- **Stufe 2** (16.12., 0:40): Gruppen der Regale klappen (lange Regale zeigen die erste Gruppe und die Überschriften der anderen), die
  Sorten der Einrichtung sind die Gruppen (ihre Knopfreihe ist weg), mehrere Pflanzhinweise sind eine Zeile, kleine Fenster liegen nicht
  mehr über den Eigenschaften, die Uhr ist auch im Menü „Jahreszeit“.

## Bestandsaufnahme (vorher)

Bilder und Zählung: Actions-Lauf **49663543664** (Stand `src` vom 15.12., Stufe „mittel“), Artefakt `out-garten_klar-bilder`, Ordner
`garten_klar/` – `1280_*` in 1280 × 760, `1536_*` in 1536 × 864, dazu `zaehlung.json` (je Bild: Knöpfe, Felder, Textzeilen, Wörter,
Fläche jedes Teils). Gezählt wird, was wirklich im Bild ist (nicht, was man erst herbeirollen muss).

| Bild (1280 × 760) | Bedienelemente im Bild | davon Eigenschaften | Textzeilen | Eigenschaften: Inhalt / Fenster |
|---|---|---|---|---|
| leerer Arbeitsplatz, Vogelblick (`1536_01_leer`) | 44 (Leiste 14, Bibliothek 15, Schnellleiste 8, Werkzeuge 4, Hebel 3) | – | 18 | – |
| Gartenlaube gewählt, Plan (`1280_03_eig_haus`) | 66 | 28 (im Fenster stecken 85) | 38 | 1052 px in 674 px – rollt; alles aufgeklappt 1832 px |
| Vordach am Haus (`1280_03_eig_anbau`) | 63 | 25 | 38 | 983 / 674 – rollt |
| Zaun, Teich, Gartenbank | 57–58 | 19–20 | 30–31 | passt |
| Pflanze (`1280_03_eig_pflanze`) | 50 | 12 | 35 (22 im Fenster) | passt |
| Bungalow von heute (`1280_03_eig_gebaeude_heute`) | 63 | 25 | 34 | passt |
| Pavillon (`1280_03_eig_pavillon`) | 60 | 22 | 41 (28 im Fenster) | 775 / 674 – rollt |
| Vogelblick mit Auswahl (`1280_04_vogel_auswahl`) | 73 | 27 | 43 | frei bleibt ein Streifen von etwa 640 × 480 px |
| Fenster „Projekte“ (`1280_05_leiste_projekte`) | 85 | 47 im Fenster | 30 | |

Regale: Ideen · Fertige Ecken 6 · Bauten 17 in 5 Gruppen · Ausstattung 15 · **Einrichtung 101 in 20 Gruppen** · Flächen & Wege 12 ·
Hecken & Zäune 12 · **Pflanzen 49** in 8 Gruppen · **Bestand 43**. Im Bild sind davon je 4–6 Karten (Einrichtung: 2).

Was auffiel:

1. **Die Leiste ist bei 1280 px abgeschnitten: „Beenden“ ist nicht zu sehen**, „Plan & Listen“ nur halb (`1280_03_eig_haus`,
   `1280_02_regal_04_einrichtung`). Mit Kosten und dem zweiten Betrag „mit eigenem Holz“ reicht sie auch bei 1536 px nicht.
2. **Doppelt:** „Ansehen“, „Hingehen“, „Im Plan“ in jedem Kopf der Eigenschaften tun genau, was der Hebel unten tut (mit einer Auswahl
   zeigt jede Ansicht das Gewählte) – mit anderen Wörtern für dieselbe Sache. Uhr und „Jahreszeit“ stellen beide das Licht. „Plan &
   Listen“ und „Projekte“ sind zwei Listenfenster. Der Kopf des Abschnitts „Stil“ nennt den Stil, die Kacheln zeigen ihn noch einmal.
3. **Selten gebraucht, immer gezeigt:** die neun Stil-Kacheln mit Alter und „Varianten“ (284 px, ganz oben in jedem Bau), die
   Einrichtungs-Sätze (194 px), die Pflegehinweise jeder Pflanze (vier Kästen), die Tastenzeile im Hebel, im leeren Plan drei Zeilen
   „So geht es“, in der Bibliothek vier Reihen Regal-Knöpfe und darunter noch die Schichten bzw. Sorten (Einrichtung: von 600 px Höhe
   bleiben 150 für Karten).
4. **Unklare Namen:** „Jahr“ neben „Jahreszeit“; „A B C +“ ohne das Wort „Entwurf“ (bei 1280 px ausgeblendet); „Heranholen“.
5. **Verdeckt den Garten:** im Vogelblick stapeln sich unten Hinweiszeile, Werkzeuge, Schnellleiste und Hebel; die Legende des
   Platz-Finders liegt über dem achten Platz der Schnellleiste; lange Hinweise laufen unter die Eigenschaften
   (`1280_03_eig_gebaeude_heute`); der Platz-Finder färbt den ganzen Garten, sobald etwas gewählt ist.
6. **Findet ein Neuling nicht:** wie man verschiebt und dreht (steht nirgends, bevor etwas gewählt ist), dass alles von selbst
   gespeichert wird und wo die Datei-Sicherung ist (im „+“ der Entwürfe), wie man beendet (bei 1280 px abgeschnitten).

## Was neu ist

- **Die Leiste passt immer.** Reicht der Platz nicht, geht zuerst das Entbehrlichste: Tastenzeichen → der zweite Betrag „mit eigenem
  Holz“ (steht im Tipp und in „Plan & Listen“) → der Titel → das Wort „Entwurf“ → die Namen auf den Knöpfen der Module (ihre Zeichen
  bleiben) → die Uhr. Gemessen, nicht geraten: nach jedem Neuzeichnen der Leiste und beim Ändern der Fenstergröße. Ein leerer Plan
  zeigt „0 €“ statt „noch nichts geplant“.
- **Das „?“ am Hebel** (Taste **?** oder F1, Esc schließt): ein kleines Fenster über dem Hebel mit der Handvoll Gesten und Tasten der
  gezeigten Ansicht – Setzen, Abstecken, Verschieben, Drehen, Kopie/Löschen, Rückgängig, Ausschnitt bzw. Blick bzw. Gehen, Ansicht,
  Suchen, Kosten und Listen, Speichern. Dafür steht „Tab“ nicht mehr dauernd im Hebel. Module melden eigene Zeilen an (siehe Technik).
- **Eigenschaften: weniger auf einmal.** „Stil“ und „Einrichtung“ sind je eine Zeile, die sagt, was eingestellt ist („Stil ·
  Schwedenrot“, „Einrichtung · Gemütlich · 8 Dinge“); ein Klick klappt auf. Auf oder zu wird gemerkt – von Ding zu Ding und für den
  nächsten Besuch – auch für „Mehr einstellen“ und „Was diese Pflanze braucht“. Eine Gartenlaube braucht bei 1280 × 760 kein Rollen
  mehr.
- **Ein Ort je Sache:** „Ansehen“, „Hingehen“, „Im Plan“ stehen nicht mehr in den Eigenschaften – der Hebel tut es (das „?“ sagt es).
- **Bibliothek:** die Regal-Knöpfe sind niedriger (drei Reihen statt vier), „So geht es“ ist eine kurze Zeile, der Text über dem
  Regal „Bestand“ zwei Zeilen statt sechs. **Gruppen klappen:** ein Klick auf die Überschrift (mit Pfeil und Zahl der Karten) klappt
  sie ein oder aus, gemerkt je Regal. In langen Regalen (mehr als 24 Karten: Einrichtung 101, Pflanzen 49, Bestand 43) steht nur die
  erste Gruppe offen – die Überschriften der anderen sind das Inhaltsverzeichnis. Die Suche zeigt wie bisher alles offen.
- **Einrichtung:** Sitzen, Tische, Schlafen, Licht … sind jetzt die Gruppen des Regals, jede einmal; die Knopfreihe darüber, die
  dasselbe noch einmal sagte, ist weg (vorher zwei Karten im Bild, jetzt vier und alle Überschriften).
- **Pflanze:** Warnungen stehen wie bisher; ab zwei Hinweisen (Pfahl, Wühlmauskorb, Stammschutz …) steht eine Zeile „n Hinweise zum
  Pflanzen“, ein Klick zeigt sie (gemerkt).
- **Kleine Fenster** („Plan & Listen“, Hinweise des Beraters, „Projekte“) stehen neben den Eigenschaften, wenn etwas gewählt ist –
  vorher lagen sie darüber.
- **Zeit und Licht an einem Ort:** das Menü „Jahreszeit“ führt mit „Uhr stellen …“ auch zur genauen Uhr; die Uhr in der Leiste bleibt,
  solange Platz ist.
- **Pavillon:** der Absatz, der die Kopfzeile wiederholte, ist weg.
- **Hinweiszeile:** bleibt eine Zeile zwischen Bibliothek und Eigenschaften, Langes endet mit „…“ (der ganze Text beim Überfahren).

## Technik

- `gg/gg_rahmen.js`: `GG.falt.offen(id, vorgabe)` / `GG.falt.setze(id, auf)` – ein Datensatz `pav-gg-klar-v1` (`{ v: 1, f: { id: bool } }`)
  über `SAVE`; `GG.hilfe.zeile({ id, order, ansicht: ['plan' | 'vogel' | 'fuss'], was, wie })` (gleiche `id` ersetzt eine Zeile – wer
  eine Geste besitzt, beschreibt sie selbst), `GG.hilfe.zeilen(ansicht)`; `engen()` setzt die Klassen `e1`…`e6` an `#ggtop`;
  `GG.fenster` (das offene kleine Fenster), `GG.zeigeFenster(k)`.
- `gg/gg_eigenschaften.js`: ein Abschnitt mit `falt: { name, wert: sel => text, offen: false, auf: sel => bool }` wird als
  `<details class="gg-falt" data-falt="eig:<id>">` in seinem `<section data-teil>` gezeichnet; der Inhalt bleibt im Dokument (Tests, die
  nur lesen oder per Skript klicken, merken nichts). `auf` zeigt ihn offen, solange das Modul es will (beim Einrichten), ohne das zu
  merken. Abschnitte ohne `falt` bleiben, wie sie sind – **auch alle der anderen Agenten**.
- Nichts läuft je Bild; die Leiste wird nur gemessen, wenn sich ihr Inhalt oder ihre Breite geändert hat. Keine neuen Materialien,
  keine neuen Shader-Programme (nur HTML und CSS).

## Geänderte Tests

- `viz3/test/garten_stile.py`: vor dem ersten Klick auf einen Stil öffnet ein echter Klick die Zeile „Stil“ (neue Prüfung: zu, „wie im
  Katalog“ steht in der Zeile, danach offen). Grund: Der Test verlangt echte Klicks auf die Kacheln (`MISS` leer); die Kacheln sind jetzt
  eingeklappt, bis man die Zeile anklickt. Alle übrigen Prüfungen unverändert.
- `viz3/test/garten_innen_ein.py`: ebenso die Zeile „Einrichtung“ vor dem Klick auf einen Satz (neue Prüfung: zu, „Gemütlich“ und die
  Zahl der Dinge stehen in der Zeile, danach offen).
- `viz3/test/garten_heute.py`: vor dem Klick auf die Karte „Tisch mit Stühlen und Schirm“ öffnet ein echter Klick die Gruppe „Kleines
  von heute“ (neue Prüfung: zu mit Zahl, danach offen). Grund: Die Gruppe ist im langen Regal „Bestand“ eingeklappt, bis man ihre
  Überschrift anklickt.

**Für neue Tests der anderen Agenten** (heute Nacht gegen den alten Stand geschrieben): Wer mit echter Maus in „Stil“ oder
„Einrichtung“ eines Baus klickt oder auf eine Karte in einer hinteren Gruppe von Einrichtung, Pflanzen oder Bestand, öffnet vorher die
Zeile – `pg.click('#ggeig section[data-teil=stile] summary')` bzw. `pg.click('#ggbib h5[data-gruppe="Kleines von heute"]')` – oder
setzt den Zustand: `E("GG.falt.setze('eig:stile', true); GG.falt.setze('eig:innen', true); GG.neu()")`. Lesen und Klicken per Skript
geht unverändert (der Inhalt bleibt im Dokument). Abschnitte, die kein `falt` anmelden, bleiben offen wie bisher.

## Noch offen

(wird am Ende der Nacht ergänzt)

## Tests

- `viz3/test/garten_klar.py` – Prüfungen: Leiste passt bei 1536/1366/1280/1100 px, Obergrenze der Bedienelemente, kein Rollen beim Haus,
  jede Funktion von vorher erreichbar (im Bild oder hinter einer Zeile), Aufklappen wird gemerkt, „?“ je Ansicht, Hinweiszeile, Flächen
  der Teile nicht größer als vorher.
- `viz3/test/garten_klar.py bilder` – die Bestandsaufnahme (Bilder beider Größen, `zaehlung.json`).

## Für den Lead

- `viz3/src/core/save.js` (der Schlüssel ist bis dahin im Rahmen selbst angemeldet, mit derselben Prüfung):

  ```js
  // garten-klar: which fold-outs of the garden workplace are open (gg/gg_rahmen.js; the module registers the same key itself)
  K(
    'pav-gg-klar-v1',
    'Garten gestalten: was aufgeklappt ist',
    'json',
    null,
    v => v === null || (obj(v) && v.v === 1 && obj(v.f) && Object.keys(v.f).length <= 200)
  ); // garten-klar
  ```
