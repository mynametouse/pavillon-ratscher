# Garten gestalten — Zufallstest (E1.2)

`viz3/test/garten_zufall.py` bedient „Garten gestalten" wie ein ungeduldiger Mensch: viele zufällige, aber
wiederholbare Schritte. Der Zufall kommt aus einem eigenen Generator (mulberry32) mit Startzahl (Seed) — nie aus
Math.random oder der Uhr. Gleicher Seed und gleiche Version liefern auf jedem Rechner dieselbe Schrittfolge.

## Aufruf

- Lokal: `python3 viz3/test/garten_zufall.py 8951 seed=7,min=50` (Vorgabe `seed=1,min=2`)
- CI (zwei Minuten): `viz3/extra/garten-zufall/tests.txt` → `garten_zufall:seed=2,min=2`
- Abnahme: `timeout 1800 bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve garten_zufall garten_zufall:seed=2,min=10`

`min` ist die Gehdauer in Minuten; in der Nacht läuft der Walk eine Stunde.

## Was geprüft wird

Gewichtete Schritte: Typ an zufälliger Stelle im Garten setzen, wählen, Option ändern (Ausrichtung, Dach, Farbe,
Breite), verschieben, kopieren, löschen, Vorlage (Gruppe) setzen, Entwurf wechseln, kopieren, leeren, ein- bis
fünfmal Rückgängig, Wiederholen, Ansicht wechseln (Plan, Vogelblick, zu Fuß), Pflanze setzen und entfernen,
dazwischen `GAME.step`.

- Jede 10 Schritte: kein Seitenfehler; alle Orte, Maße und Summen sind endliche Zahlen; keine NaN/undefined in
  Listen und Texten; k-mal Rückgängig und k-mal Wiederholen geben denselben Plan.
- Jede 60 Schritte: Seite neu laden, der Plan ist identisch.
- Am Ende: alles gelöscht — in der Szene bleibt nichts Geplantes stehen.

## Fund nachstellen

Der Test druckt `FAIL seed=… step=… <Art> – <Detail>` und darunter die letzten 15 Schritte als JavaScript.
Nachstellen: frische Seite laden (`?modus=garten&gg=1`, Stufe „schnell") und die 15 Zeilen in der Konsole der Reihe
nach ausführen — die letzte Zeile ist der fehlerhafte Schritt.

## BEKANNT

Echte Funde ändert der Test nicht im Quellcode: die auslösende Aktion bleibt hier mit einem Satz Begründung
aus (damit die CI grün bleibt), jeder Fund steht mit Seed und Schrittfolge in offene_fragen — daraus werden
Aufträge.

- (leer — Abnahme seed=2 lief grün: 660 Schritte, 4/4 Prüfungen, 0 Funde, „Kein Fehler")
