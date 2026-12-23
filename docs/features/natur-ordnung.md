# Ordnung: es bleibt einfach (feat/natur-ordnung, Nacht 23.12.2026)

Falko: „Es soll super einfach und effizient zu steuern und übersichtlich sein auch in der Menüführung ohne überladen zu wirken“ (15.12.), „Wo finde ich
im Menü die vorgefertigten Gärten?“ (20.12.), „versuche aber das Spiel nicht zu überladen“ (22.12.). Mit V23a bis V24 kommen über 200 Karten, neun Knöpfe und ein
Dutzend Abschnitte dazu. Maß ist sein Laptopfenster, **1280 × 631**.

## Entwurf in fünf Sätzen

1. **Sieben Regale in einer Zeile**, jedes mit Zeichen und einem Wort – statt elf (mit den neuen Themen fünfzehn) in drei bis vier Reihen.
2. **In langen Regalen stehen zuerst alle Gruppen als kleine Bildkacheln**, ohne Rollen; ein Klick klappt eine auf, die andere zu.
3. **Die Leiste oben zeigt, was man ständig braucht.** Alles Übrige steht hinter einem Knopf „Werkzeuge“, mit Zeichen und einem Satz.
4. **Eigenschaften: Kopf, drei Handgriffe, Kosten und Warnungen offen**, jeder andere Abschnitt ist eine Zeile.
5. **Die Suche findet alles** – Karten, Werkzeuge und Fenster –, auch über Alltagswörter und mit Tippfehler.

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

## „Was ist neu?“

Beim ersten Start des Gartens nach einer neuen Version ein Fenster mit sechs Bildern: Bild, Name, ein Satz; ein Klick führt hin. Wegklickbar, kommt nicht wieder, steht danach unter
„Werkzeuge“.
