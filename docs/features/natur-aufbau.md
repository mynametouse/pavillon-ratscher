# Beim Aufbau der Werkstatt zusehen (V45)

Falko, 25.12.2026, 13:06: „Und natürlich wollen wir auch hier wieder zuschauen können, wie das Ganze aufgebaut wird. Also wie eine bis mehrere Personen die Werkstatt aufbauen und einrichten … Und es muss wirklich jeder Schritt
gezeigt werden. Also auch die Zwischenschritte sollen gezeigt werden. Und nichts soll einfach erscheinen oder plötzlich spawnen. Auch nicht die Personen, die daran arbeiten.“

## Was man sieht

Werkstatt → eine auswählen → „Aufbauen“ → **„Beim Aufbau zusehen“**. Oder nur einen Schritt: der kleine Pfeil an der Etappe. „Im Schnelldurchlauf“ zeigt wie bisher nur die Stände, ohne Menschen.

| Etappe | Was dort geschieht |
|---|---|
| Platz | Einmessen, Pflöcke schlagen, Schnur von der Rolle spannen |
| Abbau | Der Unterstand von heute, Platte für Platte, auf sortierte Stapel. Bei „Klein anfangen“ rollen erst die Maschinen heraus, dann steht er hinten wieder auf |
| Boden | Die Garage bekommt einen Boden aus sechzehn Randsteinen, Splitt und 64 Gehwegplatten; danach die Wege für den Rollwagen |
| Garage | Leer räumen (Mäher, Regale, Werkbank, Kleinkram), Tor, Dach, Binder und Wände abnehmen, alles nach hinten tragen, dort wieder aufstellen |
| Halle | Pfosten für Pfosten bis zum Schiebetor, mit dem Bauplan des Planers |
| Ofen, Einrichten | Was neu ist, steht vorn auf der freien Platte bereit und wird hineingerollt oder getragen; die Maschinen von heute rollen an ihren Platz |

- **Jede Etappe beginnt mit einem neuen Tag:** Das Bild blendet über, eine Zeile sagt „Tag 6 bis 8 · Garage leer räumen“ und was geliefert ist. Die Leute kommen vom Tor. Innerhalb einer Etappe geht es ohne Schnitt weiter, jeder macht da weiter, wo er steht.
- **Was herumliegt, bleibt liegen:** Schnüre, Stapel, der neue Boden, die Sachen aus der Garage – bis sie gebraucht werden oder ein neuer Tag beginnt.
- In der Leiste stehen die Schritte dieses Films, auf der Karte „Etappe 4 von 7“, daneben „Nächste Etappe“. Das Tempo (1×, 2×, 4×) bleibt über alle Filme.
- **Freier Blick:** Kronen, die zwischen Kamera und Arbeit hängen, lässt der Film aus dem Bild, ihr Schatten bleibt. Das gilt für jedes „Beim Bauen zusehen“ im Garten.

- **Über die Balken (V65):** Beim Einrichten sind die Bleche ab, Pfosten, Pfetten und Sparren stehen noch. Die Kamera sucht sich vorher eine Höhe, aus der sie dem Rollbrett folgen kann, ohne durch Holz zu fahren (`gebaelk` in `gg_werkbau.js`, `entlang` in `gg_schau_buch.js`), und steigt zwischen zwei Schritten darüber (`kamera()` in `gg_schau_kern.js`).

## Aufbau

| Datei | Aufgabe |
|---|---|
| `gg/gg_zerlegt.js` (GGZERL) | Zerlegt ein Gebäude des Modells in Bleche, Pfosten, Platten: Dreiecke nach Regeln sortiert, lange Bahnen geschnitten. Nichts wird neu gezeichnet |
| `gg/gg_umzug.js` (GGUMZUG, rein) | Lagen, Stapel und die Arbeitsschritte für Garage, Unterstand, Boden der Garage, Inhalt der Garage. Jeder Schritt mit „Stimmt, wenn“, Fehler, Sicherheit, Werkzeug |
| `gg/gg_werkbau.js` (GGWBAU) | Macht aus einer Etappe Filme und spielt sie nacheinander; `lasse`/`raeume`: was zwischen zwei Filmen liegen bleibt; `lager`: was auf der Platte bereitsteht |
| `gg/gg_schau*.js` | Die Bühne. Neu: `teil.wo` (geholt, wo es steht), `teil.spann` (Schnur von der Rolle), `teil.roll` (Rollbrett), `W.ankunft` (woher die Leute kommen), `W.ohneHof` |
| `fert/fert_werkstatt_bau.js` `kalender()` | An welchen Tagen jede Etappe liegt |
| `garden/baum_licht.js` `BLICK` | Der freie Blick durch die Kronen, ein Uniform im Blatt-Shader; Radius 0 heißt aus |
| `garden/garage.js` `SOCKEL` | Der Boden, auf dem die Garage an einem neuen Platz steht: Randsteine und Platten statt eines Betonklotzes |

**Einen Schritt ändern:** Texte und Reihenfolge in `gg_umzug.js`, dann `node --test viz3/test/unit/natur_aufbau.test.mjs`. **Ein weiteres Gebäude umsetzen:** Regeln (`passt`, `schnitt`, `haufen`), Stapel und Schritte wie bei `GARAGE`, dann in `gg_werkbau.js` ein Paar Filme.

## Nebenbei behoben

- Beim Anheben mehrerer Teile auf einmal flogen sie für eine halbe Sekunde ans Ziel und zurück. Betraf jedes „Beim Bauen zusehen“.
- Stand die Arbeit dicht an einer Wand, ging die Kamera so nah heran, dass man nichts ringsum sah. Jetzt bleibt sie auf Abstand und hält sich von Baumstämmen fern.
- Kisten, Leiter und Kleinkram am Unterstand blieben verschwunden, wenn man den Bereich „Werkstatt“ einmal offen hatte (seit V44). Jetzt sind sie nach dem Schließen wieder da.
- (V65) Beim Abbauen der Garage hing das Tor zu, obwohl es beim Leerräumen offen stand. Wer noch drin war, lief hindurch. Jetzt hängen die Flügel offen, bis sie ausgehängt werden (`von` in `garageFilme`), und Torrahmen und Laufschiene gelten nicht mehr als Wand (`tuer` in `gg_umzug.js`; die Schiene reicht mit ihren Führungen am Boden über die ganze Öffnung und sperrte ihn ein).

## Prüfungen

- `viz3/test/unit/natur_aufbau.test.mjs`: Zerlegen ohne Verlust, jedes Teil genau einmal, nichts fehlt einen Augenblick, nichts springt, Leute kommen am Rand herein, die Schnur wächst hinter dem, der sie spannt, der Kalender; (V65) die Kamera bleibt aus den Dachbalken, und wer noch in der Garage ist, geht durchs Tor hinaus.
- `viz3/test/natur_aufbau.py`: der ganze Aufbau einer Werkstatt im Browser, Abbrechen mit Esc, eine Etappe allein.

## Offen

- „Binder und Pfetten auflegen“ beim Aufstellen der Garage: Zu zweit getragene Teile sind vier Meter lang, das Tor ist 2,5 m breit. Die Mitte geht durchs Tor, die Leute an den Enden gehen durchs Blech: beim Binder der am Westende (links neben dem Tor, dann an der Westwand entlang), bei den Pfetten einer durch die Ostwand und einer durch die Rückwand. Allein gebaut passiert es nicht. `D.geister` zählt es nicht mit, weil `paarWege` in `gg_schau_buch.js` bis zu einem Fünftel des Weges im Blech durchlässt. Richtig wäre, die Teile von außen über die Wände zu reichen.
- Selbst Hand anlegen beim Umzug der Garage („Selbst machen“ geht bisher nur bei geplanten Bauten).
