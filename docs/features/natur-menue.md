# Menüs, die nicht im Weg sind (feat/natur-menue, 23.12.2026, für V25)

Falko: „Achte auch auf die Menüführung, dass keine Menüs im Weg sind oder im Zweifel ausgeblendet werden können“ (23.12.). Maß ist sein Laptopfenster,
**1280 × 631**, geprüft auch bei 1536 × 730, 1920 × 950 und in einem schmal gezogenen Fenster (712 × 1182).

## Was neu ist

1. **„Nur der Garten“.** Taste **G** oder das Auge unten am Hebel: Leiste, Bibliothek, Fenster, Griffe und Maße sind weg. G, Esc oder der kleine Knopf unten rechts
   holen alles genau so zurück. Man kann so auch weiterarbeiten: Ein Klick auf ein Ding zeigt nur seine Griffe und darunter vier Knöpfe
   (Drehen, Kopie, Löschen, „Mehr“), Esc lässt es los, das nächste Esc holt die Menüs. Zeigt
   man einen Augenblick auf etwas, steht daneben ein **kleines Schild** mit Namen und einer Angabe („Laube mit Veranda, 3 × 4 m“, „Apfel, 2,1 m hoch“) – so lässt sich
   der Garten jemandem zeigen. Über dem kleinen Knopf steht eine **Kamera**: Ein Klick sichert genau dieses Bild als Datei („Garten-Abendplatz-2026-12-23.jpg“ unter
   „Downloads“), zum Verschicken. Im Plan bleiben Zeichnung, Maßstab und Quellen stehen. Zu Fuß dieselbe Taste; dort bleibt es auch beim nächsten Besuch so.
2. **Fenster treten beim Arbeiten zurück.** Beim Ziehen, Drehen und Zeichnen sind Bibliothek und Fenster weg, bis man loslässt. Solange etwas in der Hand ist,
   sind sie über dem Garten nur ein Hauch. Beim Schieben eines Reglers in den Eigenschaften geht nur die Bibliothek.
3. **Die Eigenschaften weichen dem Ding aus**, das man bearbeitet: Liegen sie darauf, wechseln sie die Seite; beim nächsten Ding stehen sie wieder rechts. Ein Klick auf den Namen klappt sie auf eine Zeile ein;
   was gewählt ist, bleibt gewählt. Geht ein Werkzeugfenster auf, bleibt von ihnen nur der Name, das Fenster steht darunter; das nächste gewählte Ding zeigt sie wieder.
   **Der Platz-Finder ist leise:** Er färbt den Boden beim Setzen und solange man zieht oder dreht und verblasst danach in einer Sekunde. Wer ihn immer sehen will,
   schaltet ihn unter „Werkzeuge“ an.
4. **Esc schließt immer das zuletzt geöffnete Fenster**, nie zwei. An einem Platz steht ein Fenster: „Gäste“ nimmt den Platz von „Projekte“.
5. **Die Bibliothek klappt von selbst ein**, wenn zwischen zwei Fenstern weniger als zwei Fünftel des Bildes frei blieben, und kommt wieder. **Zu Fuß** wartet sie
   eingeklappt (Taste B), der kleine Plan ist kleiner und lässt sich einklappen. Solange die Maus im Bild gefangen ist und schaut, kann man nichts anklicken – dann
   verblassen Leiste, Hebel, Plan und Eigenschaften nach zweieinhalb Sekunden und sind wieder da, sobald die Maus frei ist (Alt oder Esc).
6. **Startseite:** „Garten planen“ ist die erste Kachel. Wer schon einen Entwurf hat, findet darüber „Weitermachen“ mit Namen, Inhalt und einem kleinen Bild seines
   Gartens, wie er ihn zuletzt gesehen hat.
7. **Der große Pavillon öffnet sich nie von selbst.** In der alten Oberfläche (Handy) steht sein Reiter hinten und heißt „Idee: Pavillon“.
8. **Die neue Oberfläche auch in schmalen Fenstern:** mit Maus oder Touchpad ab 640 × 460 Pixel, unter 900 Pixeln mit eingeklappter Bibliothek; Leiste und Hebel zeigen
   dann Zeichen statt Wörter, und ein Fenster und die Eigenschaften teilen sich einen Platz. Am Handy ist nichts anders.

9. **Im Plan** weichen die Namen der Häuser den Maßschildern des gewählten Dings; ist es im Bild klein, trägt es nicht mehr Name und Maße übereinander.
   Zeigt der Plan den ganzen Garten, rückt er neben ein Fenster, das aufgeht („Plan & Listen“, Projekte, Versorgung …), und wieder zurück. Ein Plan, den man selbst
   verschoben oder vergrößert hat, bleibt stehen, und beim Auswählen rückt nie etwas unter dem Zeiger weg.
10. **Baukasten und Zuschauen:** Solange ein Bau im Baukasten offen ist, klappt die Bibliothek ein. Beim Zuschauen passt die Leiste mit Tempo und „Beenden“ in ein
    Fenster von 1280 Pixeln.
11. Beim ersten Gang zu Fuß sagt eine Zeile, welche Tasten man braucht; die Einführung des Spiels („Menü oben rechts …“) bleibt aus dem Gartenplaner.

## Technik

| Datei | Inhalt |
|---|---|
| `gg/gg_fenster_rein.js` (GGFREIN) | die Regeln, rein: Reihenfolge der Fenster, wer wem weicht, wann die Bibliothek einklappt, Seite der Eigenschaften, „zieht“ oder „dreht die Ansicht“, ab welcher Fenstergröße |
| `gg/gg_fenster.js` (GGFENSTER) | misst die offenen Fenster, Esc, Platz für den Garten (`--gg-l`, `--gg-r` an `#p-3d`: die Mitte der unteren Leisten), Ausweichen |
| `gg/gg_nur.js` (GGNUR) | „Nur der Garten“ und das Zurücktreten (`body[data-ggnur]`, `body[data-ggweg]` = `zieht`, `setzt`, `regelt`) |
| `gg/gg_foto.js` (GGFOTO) | das Bild ohne Menüs als Datei, so groß wie auf dem Bildschirm |
| `gg/gg_schild.js` (GGSCHILD) | das Schild im freien Blick: ein Strahl, wenn der Zeiger 0,2 s ruht, sonst nichts |
| `gg/gg_amding.js` (GGAMDING) | die vier Knöpfe am gewählten Ding, nur solange die Eigenschaften nicht zu sehen sind |
| `gg/gg_rueck.js` (GGRUECK) | der Plan mit dem ganzen Garten rückt in die freie Mitte (Ereignis `gg:seiten`; Ränder aus `GGFENSTER.neben()`, auch für `GG.planRahmen`) |
| `modus/modus_garten_rein.js`, `modus/modus_garten.js` (MODGARTEN) | „Weitermachen“: liest die gespeicherten Pläne, bevor das Modell steht; macht das kleine Bild 6 s nach der letzten Änderung, höchstens alle 45 s |
| `shell/css/gg_menue.css` | eine Regel blendet alles aus, auch was später dazukommt; Klasse `gg-fenster` für neue Fenster |

**Ein neues Fenster anmelden** (Esc, Platz, Ausblenden und Zurücktreten kommen dann von selbst):

```js
(window.GGQ = window.GGQ || []).push(GG => {
  GG.leiste.knopf({ id: 'pflege', order: 30, html: () => '<span>Pflege</span>', klick: () => (an ? zu() : auf()), an: () => an });
  if (GG.melde) GG.melde({ id: 'ggpflege', name: 'Pflege', platz: 'links', el: () => document.getElementById('ggpflege'), offen: () => an, zu });
});
```

Das Element ist ein Kind von `#p-3d` mit `class="gg-fenster" data-platz="links"` (`links`, `rechts`, `unten`, `oben`, `ganz`), darin `<header>` und
`<div class="gg-inhalt">`. Kein eigenes Esc; nur ein Zwischenschritt meldet sich mit `GG.taste('escape', fn, { wenn, fenster: 'ggpflege' })`.

Gespeichert wird `pav-gg-nur-v1` (`{ v: 1, fuss }`: zu Fuß ohne Menüs) und `pav-modus-garten-v1` (kleines Bild des Gartens, nur in diesem Browser, nie im Fehlerbericht).

## Kosten

Nichts am Garten: keine Zeichenaufrufe, keine Dreiecke, keine Texturen. Das Messen läuft sechsmal in der Sekunde und nur, solange der Gartenplaner offen ist. Das
Bild für die Startseite ist ein zusätzlich gezeichnetes Bild, höchstens alle 45 Sekunden und nur, wenn sich nichts bewegt.

## Tests

- `viz3/test/unit/natur_menue.test.mjs`: die Regeln.
- `viz3/test/natur_menue.py`: Startseite mit eigenem Entwurf (`start`), „Nur der Garten“ (`nur`), jedes Fenster geöffnet, gemessen und mit Esc geschlossen
  (`fenster`), Zurücktreten und Ausweichen (`weg`), zu Fuß (`fuss`), schmale Fenster (`schmal`), was aus den Eigenschaften aufgeht (`ding`: Härtetest, Zuschauen,
  Selbst bauen, Baukasten), die Eigenschaften jedes einzelnen Dings aus dem Katalog (`eig`), die ersten zwei Minuten (`einstieg`), drei fertige Gärten bei Tag, am Abend und im Winter (`schau`).
- Geändert, weil sich das Verhalten bewusst ändert: `modus.py` (der Modus beginnt nicht mehr beim Pavillon), `garten_rahmen.py` (G gehört dem Rahmen, acht Regale),
  `garten_ansicht_gg.py` (der kleine Plan ist kleiner), `lib.regal` (öffnet eine eingeklappte Bibliothek zuerst).
