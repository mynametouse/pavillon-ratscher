# Vorschläge im Garten sehen (V43)

Falko, 25.12.2026, 12:01: „Ich brauche eine Möglichkeit, deine Vorschläge umgesetzt im Spiel zu sehen. Übrigens soll die Garage später nach hinten an die Werkstatt als zusätzlicher Raum gestellt werden, so dass die Betonplatte
unter der jetzigen Garage frei für neue Bauten wird.“

Die 44 Vorschläge vom selben Morgen standen nur als Tabelle in einem Dokument. Jetzt steht oben in der Leiste „Vorschläge“: Ein Klick baut den Vorschlag in den Garten, die Ansicht fliegt hin, das Licht passt dazu.

## Was man sieht

- **Liste** mit Bildern in fünf Kapiteln, oben „Alles zusammen“. 14 Vorschläge (von den 44 alle, die man im Garten sehen kann).
- **Seite je Vorschlag:** Ausführungen zum Umschalten (Garage daneben, mit Durchgang, seit V51 als Flügel statt dahinter; sechs Ideen für die Platte; drei Farben), zwei bis vier Blicke („Von oben“, „Zu Fuß“ …), „So ist es heute“ als Vergleich, was es bringt, Kosten,
  Arbeit, worauf zu achten ist. Mit ‹ › blättert man weiter.
- **Licht:** Die Bank für den Sonnenuntergang erscheint im Abendlicht mit drei Linien (21. Juni, 23. September, 21. Dezember), der Regenplatz im Regen, die Laternen um 21:45 Uhr, der Winterabend mit Schnee und Feuer.
- **Zu Fuß** sieht man mit eigenen Augen, niemand steht im Bild. Danach gilt wieder die Sicht von vorher.
- **Behalten** legt den Vorschlag in einen eigenen Entwurf „Vorschläge“, die nächsten kommen dort dazu. Der Entwurf, an dem man vorher war, bleibt unberührt. „Wieder weg“ nimmt genau diesen wieder heraus und was darauf aufbaut.
- **Schließen** (Esc: Seite, Liste, zu) bringt Garten, Licht und Tor zurück. Solange man nur schaut, wird nichts gespeichert.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `gbau/gb_vor_daten.js` (GBVORDAT) | Die Rezepte in den Koordinaten der Gartenzeichnung (x nach rechts, y nach oben, Garagenplatte 0 … 4 × 0 … 4), Texte, Blicke, Stimmung |
| `gbau/gb_vor.js` (GBVOR) | Rechnet ein Rezept auf das Grundstück um: Dinge, Pflanzen, Änderungen am Bestand, Schilder, Linien; `kette()`: was zuerst stehen muss |
| `gg/gg_vor.js` (GGVOR) | Das Fenster, der Flug, Licht, Tor, Feuer, Behalten |
| `gbau/gb_modus.js` `probe()`, `geprobt` | Zeigt fremde Dinge, ohne den Entwurf anzufassen: kein Speichern, kein Rückgängig, kein Auswählen, solange es läuft (Ereignis `gbau:probe`) |
| `gplan/gplan.js` `leihe()` | dasselbe für die Pflanzen |
| `garden/garage.js` `raeume()`, `frei` | Die Garage leergeräumt; Mäher und Kanister stehen dann im Schuppen des Entwurfs (`garden/garage_play.js` `raeumen`) |
| `viz3/extra/natur-vor/dist/vor/*.jpg` | Bilder der Liste, neu mit `natur_vor:bilder` |

Der Bausatz der Rezepte ist der der fertigen Ecken (`gb_szenen.js` `rezept`), dazu `garage`, `frei`, `versetze`, `raeumt`, `streiche`, `fest` (genau dort, auch im Haus), `ecke`, `schild`, `strahl`.

**Kosten** kommen aus der Preisliste des Planers, damit Fenster und Leiste dasselbe sagen. Was sie nicht kennt (Platten unter der Garage, Solarlaternen), steht als `dazu` im Rezept.

## Auch neu in V43

- **Fertigung:** Das große Brett hängt nicht mehr von selbst im Bild. In „Das Brett“ gibt es dafür einen Knopf (Falko, 25.12., 13:06: „Das möchte ich auch ausblenden können“).
- „Was ist neu?“ zeigt sechs neue Karten.

## Prüfungen

- `viz3/test/unit/natur_vor.test.mjs`: jeder Vorschlag findet seinen Platz, kein Berater warnt, die Garage steht frei, Blicke liegen im Garten, Preise bleiben glaubhaft. Der Garten dafür steht in `hilfe_vor.mjs`.
- `viz3/test/natur_vor.py`: das Fenster im Browser, vom Klick bis zum Behalten.

## Offen

- Die Papier-Vorschläge der Liste (Mappe fürs Bauamt, Kalender, Packliste …) sind nichts zum Ansehen und noch nicht gebaut.
- Der eigene Bereich „Werkstatt“ mit fertigen Werkstätten am Südrand: `docs/plans/auftraege/werkstatt-bereich.md`.
