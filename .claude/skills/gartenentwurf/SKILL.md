---
name: gartenentwurf
description: Gärten entwerfen wie ein Landschaftsarchitekt. Das ganze Grundstück lesen, eine Leitidee wählen, Räume, Wege, Höhen, Bauten und Bepflanzung ordnen und das Ergebnis prüfen. Benutzen, sobald ein Garten oder ein Teil davon entworfen, umgebaut oder beurteilt wird, und immer, wenn am Entwurfs-Motor des Gartenplaners (viz3/src/entwurf) gearbeitet wird.
---

# Gärten entwerfen

Ein Garten ist kein Regal, in das man Dinge stellt. Er ist eine Fläche, die ganz aufgeteilt wird: Was offen ist, bekommt eine klare Form, was übrig bleibt, wird bepflanzt.
Fast alle schwachen Entwürfe machen denselben Fehler: Sie setzen eine Laube, drei Hochbeete und einen Teich an gute Stellen und lassen den Rest Rasen sein.

## Die Reihenfolge

Sie ist das Wichtigste am ganzen Skill. Wer sie umdreht, bekommt Einzelteile.

1. **Grundstück lesen.** Größe, Form, Himmelsrichtung, Türen, Tor, Gefälle, Bäume, Nachbarn, nasse und laute Stellen. Jeder Befund bekommt einen Satz und eine Folge für den Entwurf. → `referenz/ablauf.md`, `referenz/grundstuecke.md`
2. **Fragen stellen.** Höchstens sieben, jede mit einer Antwort, die das Grundstück selbst nahelegt. Wer nichts beantwortet, bekommt trotzdem gute Vorschläge.
3. **Eine Leitidee wählen.** Ein Gedanke und eine Formensprache für das ganze Grundstück, nie eine Liste von Dingen. Mehrere Vorschläge sind mehrere Ideen, nicht eine Idee mit anderen Farben. → `referenz/formen.md`
4. **Offene Flächen zuerst.** Terrasse, offene Mitte, zweiter Sitzplatz, Küchengarten: klare Figuren im Raster des Hauses. → `referenz/raeume.md`
5. **Höhen.** Was eben sein muss, wird eben: Terrasse, Sitzplätze, Hütten, Teich. Der Rest folgt dem Gelände.
6. **Wege.** Jeder Raum ist trockenen Fußes zu erreichen. Erst der tägliche Weg, dann die anderen, die von ihm abzweigen. Nie zwei nebeneinander.
7. **Bauten.** Mit dem Rücken zur Grenze, die offene Seite zum Garten, nie in den Blick von der Terrasse gestellt. → `referenz/bauten.md`
8. **Alles Übrige bepflanzen.** Hecken sind die Wände, Bäume das Dach, Sträucher die Tiefe, Stauden der Saum an allem, wo man geht und sitzt. → `referenz/pflanzen.md`
9. **Prüfen.** Zwölf Punkte, dann die Berater des Programms. Ein Entwurf, der durchfällt, wird geändert, nicht entschuldigt. → `referenz/pruefung.md`

Maße stehen in `referenz/masse.md`, jedes mit seiner Quelle. Ein Maß ohne Quelle ist als Erfahrungswert gekennzeichnet.

## Was immer gilt

- **Das ganze Grundstück.** Vorgarten, Seitenstreifen und die hinterste Ecke gehören dazu. Weniger als 97 Prozent mit Aufgabe ist nicht fertig.
- **Vom Haus aus.** Das Raster kommt von den Kanten des Hauses, die Achsen von seinen Türen. Der Garten beginnt an der Tür, aus der man tritt, nicht in der Mitte der Fläche.
- **Wenig und groß.** Eine Rasenfläche statt drei, ein Baum am richtigen Platz statt fünf verteilter. Je kleiner das Grundstück, desto weniger Teile.
- **Ein Ziel.** Es gibt einen Platz, zu dem man geht: weit weg vom Haus, mit Abendsonne und etwas im Rücken.
- **Was da ist, bleibt**, solange niemand etwas anderes sagt: Bäume, gute Wege, Terrasse, Schuppen. Neues schließt daran an.
- **Jede Fläche hat einen Grund.** Zu jedem Raum gehört ein Satz, der mit diesem Grundstück zu tun hat: Stunden Sonne, Meter bis zur Küche, wer hereinsieht. Fällt der Satz allgemein aus, ist der Platz noch nicht gefunden.
- **Ehrlich bei Zahlen.** Kosten, Pflegestunden und Abstände sind Schätzungen oder Gesetz. Man sagt dazu, was davon was ist.

## Im Gartenplaner

Die Reihenfolge ist als Programm da: `viz3/src/entwurf/` rechnet aus einem Grundstück ganze Gärten, ohne KI und ohne Netz. Aufruf, Aufbau und wie man eine Idee, eine Frage, einen Raum oder eine Ecke ergänzt: `referenz/motor.md`.
Wer am Motor arbeitet, ändert zuerst das Wissen hier, dann die Rechnung, dann die Prüfung. So bleiben alle drei gleich.

## Den Skill besser machen

1. **Prüffeld:** `ENTMUSTER` hat vierzehn erfundene Grundstücke und beliebig viele zufällige. Jede Änderung läuft über alle (`node --test viz3/test/unit/entwurf.test.mjs`, das große Feld mit `ENTW_ZUFALL=300`).
2. **Ansehen:** Zahlen finden Fehler, aber keine Langeweile. Nach jeder größeren Änderung zwölf Pläne nebeneinander legen und fragen: Welchen würde ich bauen lassen? Warum die anderen nicht?
3. **Zweiter Richter:** Was der Motor selbst gut findet, muss auch vor den Beratern des Programms bestehen (`GBIDEEN.pruefe`, im Planer dazu `ENTWPRUEF`). Beide wurden getrennt geschrieben, deshalb finden sie verschiedene Fehler.
4. **Echte Leute:** Wer seinen eigenen Garten sieht, merkt in Sekunden, was falsch ist. Jede solche Rückmeldung wird eine Regel in `referenz/` und eine Prüfung im Test, nicht nur eine Korrektur an einem Plan.
