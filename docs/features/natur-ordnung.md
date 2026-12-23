# Ordnung: es bleibt einfach (feat/natur-ordnung, 23.12.2026, für V23b)

Falko: „Es soll super einfach und effizient zu steuern und übersichtlich sein auch in der Menüführung ohne überladen zu wirken“ (15.12.), „Wo finde ich
im Menü die vorgefertigten Gärten?“ (20.12.), „versuche aber das Spiel nicht zu überladen“ (22.12.). Mit V23a bis V24 kommen über 200 Karten, neun Knöpfe und ein
Dutzend Abschnitte dazu. Maß ist sein Laptopfenster, **1280 × 631**.

## Was neu ist

1. **Sieben Regale in einer Zeile**, jedes mit Zeichen und einem Wort – statt elf (mit den neuen Themen fünfzehn) in drei bis vier Reihen. Das zuletzt benutzte
   Regal ist beim nächsten Mal wieder offen; beim ersten Mal sind es die fertigen Gärten.
2. **In langen Regalen stehen zuerst alle Gruppen als kleine Bildkacheln**, ohne Rollen; ein Klick klappt eine auf, die andere zu.
3. **Die Leiste oben zeigt, was man ständig braucht.** Alles Übrige steht hinter einem Knopf „Werkzeuge“, mit Zeichen und einem Satz. Unten steht nur, was gerade an ist.
4. **Eigenschaften: Kopf, drei Handgriffe, Kosten und Warnungen offen**, jeder andere Abschnitt ist ein kleines Feld, zwei nebeneinander.
5. **Die Suche findet alles** – Karten, Werkzeuge und Fenster –, auch über Alltagswörter („Klo“, „Sitzgelegenheit“, „Schuppen“) und mit Tippfehler.
6. **„Was ist neu?“** Beim ersten Start des Gartens nach einer neuen Version sechs Bilder mit Name und einem Satz; ein Klick führt hin. Wegklickbar, kommt nicht
   wieder, steht danach unter „Werkzeuge“.

## Regale: alt → neu

| Neu (Kachel) | darin die Gruppen | kommt aus |
|---|---|---|
| **Gärten** | Zum Wohlfühlen · Acht Stile · Deine Ideen · Ausgesucht · Zur Inspiration | Ideen |
| **Ecken** | Feuer und Abend, Lesen, Kinder … (Gruppen von `szenen`) · Am Bach · Größere Anlagen | Ecken, *Bach* |
| **Bauten** | Häuser · Anbauten · Sauna und Baden · Glashäuser · Offene Bauten · Selbst bauen | Bauten, Baukasten, aus Ausstattung: Badezuber, Dusche |
| **Wege** (Wege, Beete, Zäune) | Wege · Beete · Rasen und Wiese · Plätze · Teich und Wasser · Am Bach · Hecken · Zäune und Tore · Mauern und Hügel | Flächen, Zäune, Gelände, *Bach*, aus Ausstattung: Hochbeet, Frühbeet, Kompost, Terrasse |
| **Pflanzen** | Obstbäume · Beeren und Nüsse · Gemüse · Kräuter · Blumen · Bäume · Sträucher und Hecken · Kletterpflanzen · Gilden | Pflanzen |
| **Dinge** (Schalter Draußen · Drinnen) | Sitzen und Liegen · Tische · Licht · Feuer und Grill · Deko · Töpfe und Kübel · Wasser · Für Tiere · Spiel und Spaß · Aus dem eigenen Stamm · Strom, Wasser, Wärme · Werkzeug; drinnen dazu Schlafen, Ofen und Küche, Regale | Ausstattung, Einrichtung, *Spaß*, *Stamm*, *Versorgung* |
| **Heute** | Gebäude · Kleines von heute · Bäume von heute · Hier steht ein Baum · Richtiggestellt | Bestand |

*Kursiv: neue Themen, die noch kommen.* Andere Module melden ihr Regal an wie bisher (`GG.bibliothek.regal`); eine Tabelle (`gg/gg_ordnung.js`) sagt, wohin es
gehört, Unbekanntes landet in „Dinge“ unter seinem eigenen Namen. `GG.bibliothek.zeige('<alte Kennung>')` führt weiter an die richtige Stelle.

**Doppeltes zusammengelegt:** eckig und frei gezeichnet ist dieselbe Sache – je eine Karte für Rasen, Blumenwiese, Beet, Teich, Weg, Platz, Hecke; die eckige Fassung
liegt als „in geraden Maßen“ am Ende der Gruppe. „Was soll es werden?“ steht in „Bauten“, wo es hingehört. Die Knopfreihe der Pflanzenschichten entfällt (die Kacheln sagen dasselbe).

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
| `gg/gg_neu.js` (GGNEU) | „Was ist neu?“: `VERSION` und sechs Einträge |
| `gg/gg_bibliothek.js` | zeichnet Fächer, Kacheln, Karten und Treffer nach GGORD; Anmeldung (`GG.bibliothek.regal`) unverändert |
| `gg/gg_rahmen.js` | Leiste, Fenster „Werkzeuge“, `GG.tue(id)`, `GG.werkzeugAn(id)`, `GG.funktionen()` |
| `gg/gg_eigenschaften.js`, `gg_schau.js` | Größe, Drehen und Kosten zuerst; „Mehr einstellen“ und „Wer baut mit?“ je eine Zeile |
| `shell/css/gg_ordnung.css` | das ganze Aussehen, nach den Dateien der anderen Module |

- **Andere Module melden sich an wie bisher** (`regal`, `knopf`, `werkzeug`, `teil`). Ein unbekanntes Regal landet in „Dinge“ unter seinem eigenen Namen, ein unbekanntes
  Werkzeug in „Werkzeuge“, Spalte „Planen“. Soll es woandershin: eine Zeile in `REGAL`, `GRUPPE`, `KAT` oder `WERKZEUG` in `gg/gg_ordnung.js`.
- `GG.bibliothek.zeige('<alte oder neue Kennung>', '<Gruppe>')` öffnet die richtige Stelle, `GG.bibliothek.suche('…')` sucht. Eine so geöffnete Gruppe gilt für
  diesen einen Besuch; danach zeigt das Regal wieder alle. Was jemand selbst anklickt, bleibt offen.
- Gemerkt wird `pav-gg-regal-v1` (`{v:1, f:<Fach>, o:'draussen'|'drinnen'}`) und `pav-gg-neu-v1` (`{v:1, n:<Version>}`), Aufgeklapptes wie bisher in `pav-gg-klar-v1`.

## Kosten

Kein Bild je Sekunde weniger: Die Bibliothek zeichnet nur, wenn sich etwas ändert, und in langen Regalen zunächst nur die Kachelbilder (acht bis dreizehn statt bis zu
150 Karten). Die Zeichnungen der acht Stilgärten entstehen erst, wenn jemand die Bibliothek anfasst.

## Tests

- `viz3/test/natur_ordnung.py` (Fenster 1280 × 631, Teile `neu`, `regale`, `suche`, `werkzeuge`, `eig`, `fuss`): sieben Regale in einer Zeile, jede Kachel ohne Rollen in Sicht, Suche,
  „Werkzeuge“, Eigenschaften ohne Rollen, zu Fuß liegt nichts übereinander, „Was ist neu?“.
- `viz3/test/unit/natur_ordnung.test.mjs`: jede Karte des Katalogs hat genau einen Platz, nichts doppelt, Suche, Titelbilder, Werkzeuge.
- `garten_klar` und `garten_rahmen` bleiben der Vertrag des Arbeitsplatzes; wo sich eine Prüfung geändert hat, steht der Grund im Test. Zwanzig Nachbartests klicken an den neuen
  Stellen (`lib.regal`, `lib.werkzeug`).

## Noch offen

- Die Fotos der zehn fertigen Gärten stammen aus Lauf 51239308933 (`natur_gaerten`, je `<id>_2_tag.jpg` und `<id>_3_abend.jpg`, auf 600 × 360 gebracht). Ändern sich Gärten oder Pflanzen sichtbar, neu
  machen: `node tools/garten/gaerten_karten.mjs --fotos <Ordner mit <id>-tag.jpg und <id>-abend.jpg>` (auf GitHub fehlt Pillow, der Ordner `karten` entsteht dort nicht).
- „Bäume von heute“ haben keine Kartenbilder, die Kachel zeigt ein Zeichen.

## Für den Lead

- In `core/save.js` eintragen: `pav-gg-regal-v1`, `pav-gg-neu-v1` (bis dahin melden die Module sie selbst an).
- **Je Version:** in `gg/gg_neu.js` nur `VERSION` und die sechs Einträge `NEU` ändern.
- **Tests anderer Zweige**, die `#ggwerk [data-w=…]` oder `#ggtop [data-knopf=…]` anklicken, nehmen `lib.werkzeug(pg, '<id>')`; eine Karte in einer Gruppe öffnet
  `lib.regal(pg, 'dinge', 'Licht')`.
- Der gemeinsame Stand der zweiten Welle (`feat/natur-zusammen`, 9597ca88) ist durchgerechnet: 412 Karten, kein unbekanntes Regal, „Dinge“ höchstens 13 Gruppen.
