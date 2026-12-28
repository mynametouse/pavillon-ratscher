# Ordnung: es bleibt einfach (feat/natur-ordnung, 23.12.2026, für V23b)

Falko: „Es soll super einfach und effizient zu steuern und übersichtlich sein auch in der Menüführung ohne überladen zu wirken“ (15.12.), „Wo finde ich
im Menü die vorgefertigten Gärten?“ (20.12.), „versuche aber das Spiel nicht zu überladen“ (22.12.). Mit V23a bis V24 kommen über 200 Karten, neun Knöpfe und ein
Dutzend Abschnitte dazu. Maß ist sein Laptopfenster, **1280 × 631**.

## Seit V26: eine Karte je Art (menue, 23.12.2026)

Falko: „Schön glätten, zusammenführen, Ordnung reinbringen.“ Aus 525 Karten sind **196** geworden, kein Name steht zweimal da. Was ein Mensch mit demselben Wort
bezeichnet – Zaun, Bank, Laterne, Weg, Beet –, ist **eine** Karte; die Unterschiede sind ihre **Ausführungen**.

- **Auf der Karte** steht klein „13 Arten“. Darauf zeigen oder klicken öffnet gleich darunter einen Streifen mit Bildern; Pfeiltasten gehen hindurch, Esc schließt ihn. Ein Klick auf die
  Karte selbst nimmt die zuletzt gewählte Art (gemerkt in `pav-gg-arten-v1`), beim ersten Mal die erste der Liste.
- **In den Eigenschaften** steht „Ausführung“ mit denselben Bildern. Ein Klick tauscht: gleicher Platz, gleiche Richtung, gleiche Linie, dieselbe Nummer (Jahr und Tagebuch bleiben dran), ein
  Schritt „Rückgängig“. Bei gezeichneten Zäunen, Wegen, Beeten … ersetzt die Zeile die frühere Wahl mit Wörtern. Angeboten wird nur, was an diese Stelle passt: Linie für Linie, Fläche für
  Fläche, Haus für Haus, was an der Wand hängt für etwas an der Wand; im Haus nur, was in diesen Raum passt.
  Es steht eine Zeile mit drei Bildern da, „13 Arten“ zeigt den Rest. Bei Häusern steht nur „2 Arten“ neben der Gattung, damit ihre Eigenschaften ohne Rollen ins Fenster passen. Ein
  geplanter Obstbaum hat dieselbe Zeile als „Sorte“. Was jemand gegen seine Karte gewählt hat (Klinkerrand am Kiesweg, andere Höhe), bleibt beim Tauschen; Veranda und Dachform gehören zur Ausführung.
- **Kurze Namen:** Unter jedem Bild und in der zweiten Zeile der Karte steht nur, was die Art unterscheidet („Latten“, „Birnen“, „Um den Baum“), höchstens 15 Zeichen, ohne Umbruch im Wort. Der volle Name bleibt
  für Suche, Eigenschaften und Listen.
- **Die Suche** findet jede Art unter ihrem eigenen Namen und zeigt die Karte mit genau dieser Art. „Was ist neu?“, Verweise und die Schnellleiste zeigen weiter auf einzelne Arten.
- **Die 22 geraden Teile der ersten Zeit** (Zaun in Stücken, eckiges Beet, runder Teich …) stehen in keinem Regal und in keiner Suche mehr. Entwürfe mit ihnen laden und lassen sich ändern wie
  bisher; „Ausführung“ macht aus einem solchen Teil an Ort und Stelle ein gezeichnetes. Auf den Karten bleiben, weil die gezeichnete Form es nicht kann: die Holzterrasse mit Höhe und Anschluss ans
  Haus, die Stabmatten, die Tore.
- **Weniger Gruppen:** je Regal höchstens acht. Alte Gruppennamen führen an die neue Stelle (`GGORD.gruppe(fach, name)`); was aus dem eigenen Stamm ist, steht bei seiner Art und ist als Ganzes mit der
  Suche „eigener Stamm“ zu haben (mit der Frage „Was wird aus diesem Stamm?“).

**Eine neue Karte** gehört zu einer Art? Dann ihre Kennung in `gg/gg_familie.js` in die Liste `L` eintragen (Reihenfolge = Reihenfolge im Streifen, die erste ist die erste Wahl), dazu in `KURZ`,
was unter ihrem Bild steht. Sonst steht sie für sich.
Der Test `v26_familie.test.mjs` meldet doppelte Namen, Kennungen ohne Karte und zu volle Regale.

## Seit V27a: erst der Bestand (menue, 23.12.2026)

Falko, 17:33: „bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken … Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen.“

- **Regal „Heute“:** oben ein Bild vom Luftbild („Stimmt hier alles?“). Ein Klick führt in den Plan, legt das Luftbild auf und schaltet auf „Bäume“ ([luftbild.md](luftbild.md)). Darunter die Gruppen:
  Bäume von heute · Gebäude · Kleines von heute · Nachbarn · Richtiggestellt (die letzten beiden nur, wenn es etwas gibt).
- **Eine Karte für jeden Baum, der schon da steht:** „Baum, der schon da steht“ geht über die ganze Breite, ihre Arten liegen gleich offen, gegliedert in Laub · Nadel · Obst · Strauch. Sie kommen aus `GGBEST.regal()`
  (alles mit `art: 'heutebaum'`), der Teil aus `GBBESTREIN.ARTEN[art].gruppe`. Eine neue Art braucht hier keinen Eintrag. In `gg_familie.js` heißt so eine Familie `*heutebaum`: ohne eigene Liste, jede Karte dieser Art gehört dazu.
- **Nachbarn:** jedes Gebäude, das sich zurechtrücken lässt (`GBBEST.dinge({ nachbar: true })`), ist eine Karte: hinfliegen und wählen. Ihr Bild ist der Ausschnitt des Luftbilds, in dem es steht, mit dem Umriss aus dem Modell (`GGLUFT.ausschnitt`): Man sieht gleich, ob beides zusammenpasst. **Richtiggestellt** zählt alles, was gegenüber dem Modell verbessert wurde, und zeigt die letzten 40.
- **Suche:** „Birke“, „Winterlinde“, „Haselnuss“ zeigen zuerst die Pflanze zum Planen und gleich daneben den Baum, der schon da steht (am Bild: „steht schon da“). „Baum setzen“, „Baum umsetzen“, „Bestand“, „Nachbar“ führen
  ohne Umweg hin (`frage` an einer Karte: so gefragt, ist sie gemeint). Mitten im Wort zählt ein Treffer nur noch hinter einer Silbe: „Eiche“ findet die Stieleiche, nicht mehr den Teich und nicht „Vergleichen“.
- **An jedem Baum von heute und an jedem Gebäude der Nachbarn** steht „Im Luftbild ansehen“, solange das Luftbild aus ist und es zeigt.
- „Was ist neu?“ nennt das zuerst.

## Was mit V23b neu war

1. **Sieben Regale in einer Zeile**, jedes mit Zeichen und einem Wort – statt elf (mit den neuen Themen fünfzehn) in drei bis vier Reihen. Das zuletzt benutzte
   Regal ist beim nächsten Mal wieder offen; beim ersten Mal sind es die fertigen Gärten.
2. **In langen Regalen stehen zuerst alle Gruppen als kleine Bildkacheln**, ohne Rollen; ein Klick klappt eine auf, die andere zu.
3. **Die Leiste oben zeigt, was man ständig braucht.** Alles Übrige steht hinter einem Knopf „Werkzeuge“, mit Zeichen und einem Satz. Unten steht nur, was gerade an ist.
4. **Eigenschaften: Kopf, drei Handgriffe, Kosten und Warnungen offen**, jeder andere Abschnitt ist ein kleines Feld, zwei nebeneinander.
5. **Die Suche findet alles** – Karten, Werkzeuge und Fenster –, auch über Alltagswörter („Klo“, „Sitzgelegenheit“, „Schuppen“) und mit Tippfehler.
   Zusammengesetzte Wörter, die auf keiner Karte stehen, liest sie an der Hälfte, auf die es ankommt: bei Pflanzen die erste („Kirschbaum“), sonst die letzte („Sonnenliege“, „Metallzaun“); „Garten…“ davor zählt nicht („Gartenstuhl“).
   Rund 170 Wörter mit dem, was sie bringen müssen, stehen in `WORT` in `viz3/test/unit/natur_ordnung.test.mjs`; ein neues Wort kommt zuerst dorthin. Auf der englischen Seite des Planers kennt sie auch `ENGLISCH` („letterbox“, „rain barrel“).
6. **„Was ist neu?“** Beim ersten Start des Gartens nach einer neuen Version sechs Bilder mit Name und einem Satz; ein Klick führt hin. Wegklickbar, kommt nicht
   wieder, steht danach unter „Werkzeuge“.

## Regale: alt → neu

| Fach (Kachel) | darin die Gruppen (seit V26) | kommt aus |
|---|---|---|
| **Gärten** | Zum Wohlfühlen · Acht Stile · Deine Ideen · Ausgesucht · Zur Inspiration | Ideen |
| **Ecken** | Feuer und Abend, Lesen, Kinder … (Gruppen von `szenen`) · Am Bach · Größere Anlagen | Ecken, Bach |
| **Bauten** | Häuser · Anbauten · Sauna und Baden · Offene Bauten · Selbst bauen | Bauten, Baukasten, aus Ausstattung: Badezuber, Dusche |
| **Wege** (Wege, Beete, Zäune) | Wege und Plätze · Beete und Wiesen · Teich und Bach · Zaun, Hecke, Mauer | Flächen, Zäune, Gelände, Bach, aus Ausstattung: Hochbeet, Frühbeet, Kompost |
| **Pflanzen** | Obstbäume · Beeren und Nüsse · Gemüse · Kräuter · Blumen · Bäume · Sträucher · Gilden | Pflanzen |
| **Dinge** (Schalter Draußen · Drinnen) | Sitzen und Tische · Licht · Feuer und Küche · Töpfe und Ranken · Betten und Stoffe · Deko · Für Tiere · Spiel und Spaß · Haus und Werkzeug (je Ansicht höchstens acht) | Ausstattung, Einrichtung, Spaß, Stamm |
| **Technik** | Strom · Wasser · Wärme · Pflege · Werkstatt · Fertigung | Versorgung, Pflege, Maschinen, Fertigung |
| **Heute** | Gebäude · Kleines von heute · Bäume von heute · Hier steht ein Baum · Richtiggestellt | Bestand |

Andere Module melden ihr Regal an wie bisher (`GG.bibliothek.regal`); eine Tabelle (`gg/gg_ordnung.js`) sagt, wohin es gehört, Unbekanntes landet in „Dinge“ unter seinem eigenen Namen.
`GG.bibliothek.zeige('<alte Kennung>')` führt weiter an die richtige Stelle. „Was soll es werden?“ steht in „Bauten“, wo es hingehört.

## Leiste und Werkzeuge: alt → neu

(Seit V26 stehen in „Werkzeuge“ zehn Einträge mit ihren Teilen: [v26-praxis.md](v26-praxis.md).)

| Alt | Neu |
|---|---|
| Entwürfe A B C + | nur belegte Entwürfe und + |
| Jahreszeit und Uhr (zwei Knöpfe) | ein Knopf „1. Juni · 16:30“ mit Jahreszeit, Tageszeit, Uhr, Lichtern |
| Projekte, Jahre, Vorher/Nachher, *Versorgung*, *Gäste*, *Tagebuch*, *Musik* | „Werkzeuge“ |
| Reihe unten: Messen, Sonnenkarte, Platz-Finder, Luftbild, *Blühkalender*, *Ernten*, *Laufwege*, *Verweilen* | „Werkzeuge“; unten steht nur, was gerade an ist, zum Ausschalten |
| „keine Hinweise“ | nur ein Häkchen; mit Hinweisen wie bisher |
| Kosten, Plan & Listen, Beenden, Menü, Zurück/Vor | bleiben |
| Schnellleiste mit acht Dingen über dem Vogelblick | nur zu Fuß und bei eingeklappter Bibliothek (Tasten 1–8 gehen immer) |

„Werkzeuge“ hat drei Spalten: **Ansehen** (Vorher/Nachher, Jahre, Verweilen, Musik, Gäste, Blühkalender) · **Prüfen** (Messen, Sonnenkarte, Platz-Finder, Laufwege, Luftbild) ·
**Planen** (Projekte, Versorgung, Ernten, Tagebuch).

## Eigenschaften: alt → neu

Offen: Name, Kopie, Löschen · **Größe, Ausführung, Drehen** · Kosten · was der Berater warnt. Je eine Zeile: Stil, Mehr einstellen, Einrichtung, Fenster und Türen, Anbauen,
Aufbau, Budget, Härtetest, Tagebuch, Tiere, Strom und Wasser … (jeder Abschnitt bekommt seine Zeile von selbst, wenn das Modul keine angibt).

## Technik

| Datei | Inhalt |
|---|---|
| `gg/gg_ordnung.js` (GGORD) | reine Tabellen und Regeln, ohne Browser: welches alte Regal in welches Fach gehört, welche Karte in welche Gruppe, was doppelt ist, die Suche, die drei Spalten der Werkzeuge |
| `gg/gg_familie.js` (GGFAM) | rein: die Arten mit ihren Ausführungen (`L`), was an die Stelle der geraden Teile getreten ist (`ALT`) |
| `gg/gg_familie_tausch.js` (GGTAUSCH) | „Ausführung“ in den Eigenschaften: was an diese Stelle passt, tauschen (`GBAU.tausche`), im Haus dasselbe für `gg_einrichten.js` |
| `gg/gg_neu.js` (GGNEU) | „Was ist neu?“: `VERSION` und sechs Einträge |
| `gg/gg_bibliothek.js` | zeichnet Fächer, Kacheln, Karten und Treffer nach GGORD; Anmeldung (`GG.bibliothek.regal`) unverändert |
| `gg/gg_rahmen.js` | Leiste, Fenster „Werkzeuge“, `GG.tue(id)`, `GG.werkzeugAn(id)`, `GG.funktionen()` |
| `gg/gg_eigenschaften.js`, `gg_schau.js` | Größe, Drehen und Kosten zuerst; „Mehr einstellen“ und „Wer baut mit?“ je eine Zeile |
| `shell/css/gg_ordnung.css` | das ganze Aussehen, nach den Dateien der anderen Module |

- **Andere Module melden sich an wie bisher** (`regal`, `knopf`, `werkzeug`, `teil`). Ein unbekanntes Regal landet in „Dinge“ unter seinem eigenen Namen, ein unbekanntes
  Werkzeug in „Werkzeuge“, Spalte „Planen“. Soll es woandershin: eine Zeile in `REGAL`, `GRUPPE`, `KAT` oder `WERKZEUG` in `gg/gg_ordnung.js`.
- `GG.bibliothek.zeige('<alte oder neue Kennung>', '<Gruppe>')` öffnet die richtige Stelle, `GG.bibliothek.suche('…')` sucht. Eine so geöffnete Gruppe gilt für
  diesen einen Besuch; danach zeigt das Regal wieder alle. Was jemand selbst anklickt, bleibt offen.
- Gemerkt wird `pav-gg-regal-v1` (`{v:1, f:<Fach>, o:'draussen'|'drinnen'}`), `pav-gg-arten-v1` (`{v:1, w:{<Art>: <Kennung>}}`) und `pav-gg-neu-v1` (`{v:1, n:<Version>}`), Aufgeklapptes wie bisher in `pav-gg-klar-v1`.

## Kosten

Kein Bild je Sekunde weniger: Die Bibliothek zeichnet nur, wenn sich etwas ändert, und in langen Regalen zunächst nur die Kachelbilder (acht bis dreizehn statt bis zu
150 Karten). Die Zeichnungen der acht Stilgärten entstehen erst, wenn jemand die Bibliothek anfasst.

## Tests

- `viz3/test/v27_menue.py` (1280 × 631, Teile `regal`, `suche`, `luft`, `nachbarn`, `neu`) und `viz3/test/unit/v27_bestand_regal.test.mjs`: das Regal „Heute“, die Suche nach dem Bestand, Bäume im Luftbild ziehen und setzen.
- `viz3/test/unit/v26_familie.test.mjs`: höchstens 220 Karten, kein Name zweimal, höchstens acht Gruppen je Regal, jede alte Kennung hat ein Ziel, die Suche findet jede Ausführung.
- `viz3/test/natur_ordnung.py` (Fenster 1280 × 631, Teile `neu`, `regale`, `familie`, `suche`, `werkzeuge`, `eig`, `fuss`): sieben Regale in einer Zeile, jede Kachel ohne Rollen in Sicht, Suche,
  „Werkzeuge“, Eigenschaften ohne Rollen, zu Fuß liegt nichts übereinander, „Was ist neu?“.
- `viz3/test/unit/natur_ordnung.test.mjs`: jede Karte des Katalogs hat genau einen Platz, nichts doppelt, Suche, Titelbilder, Werkzeuge.
- `garten_klar` und `garten_rahmen` bleiben der Vertrag des Arbeitsplatzes; wo sich eine Prüfung geändert hat, steht der Grund im Test. Zwanzig Nachbartests klicken an den neuen
  Stellen (`lib.regal`, `lib.werkzeug`).

## Noch offen

- Die Fotos der zehn fertigen Gärten stammen aus Lauf 51239308933 (`natur_gaerten`, je `<id>_2_tag.jpg` und `<id>_3_abend.jpg`, auf 600 × 360 gebracht). Ändern sich Gärten oder Pflanzen sichtbar, neu
  machen: `node tools/garten/gaerten_karten.mjs --fotos <Ordner mit <id>-tag.jpg und <id>-abend.jpg>` (auf GitHub fehlt Pillow, der Ordner `karten` entsteht dort nicht).

## Für den Lead

- In `core/save.js` eintragen: `pav-gg-regal-v1`, `pav-gg-neu-v1` (bis dahin melden die Module sie selbst an).
- **Je Version:** in `gg/gg_neu.js` nur `VERSION` und die sechs Einträge `NEU` ändern.
- **Tests anderer Zweige**, die `#ggwerk [data-w=…]` oder `#ggtop [data-knopf=…]` anklicken, nehmen `lib.werkzeug(pg, '<id>')`; eine Karte in einer Gruppe öffnet
  `lib.regal(pg, 'dinge', 'Licht')`, eine bestimmte Ausführung `lib.karte(pg, 'Kiesweg')` (Suche) oder `lib.art(pg, 'Zaun', 'Lattenzaun')` (Streifen, der volle Name steht als `aria-label` am Bild).
- Der gemeinsame Stand der zweiten Welle (`feat/natur-zusammen`, 9597ca88) ist durchgerechnet: 412 Karten, kein unbekanntes Regal, „Dinge“ höchstens 13 Gruppen.
