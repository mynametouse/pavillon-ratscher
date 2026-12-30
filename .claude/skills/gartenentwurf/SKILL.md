---
name: gartenentwurf
description: Gärten entwerfen wie ein Landschaftsarchitekt, mit Werkzeug, das Grundstücke liest, ganze Entwürfe rechnet, Pläne im Maßstab zeichnet, Beete bepflanzt und Entwürfe prüft. Benutzen, sobald ein Garten, Hof, Vorgarten, Beet oder eine Terrasse entworfen, umgebaut, bepflanzt oder beurteilt wird, auch nach Fotos oder einem Lageplan.<!-- nur repo --> Immer auch, wenn am Entwurfs-Motor des Gartenplaners (viz3/src/entwurf) gearbeitet wird.<!-- /nur repo -->
---

# Gärten entwerfen

Ein Garten ist kein Regal, in das man Dinge stellt. Er ist eine Fläche, die ganz aufgeteilt wird: Was offen ist, bekommt eine klare Form, was übrig bleibt, wird bepflanzt.
Fast alle schwachen Entwürfe machen denselben Fehler: Sie setzen eine Laube, drei Hochbeete und einen Teich an gute Stellen und lassen den Rest Rasen sein.

## Zuerst: Was ist gefragt?

| Aufgabe | Weg |
|---|---|
| **Ganzer Garten** oder großer Umbau | die Reihenfolge unten, mit Werkzeug |
| **Ein Teil**: Vorgarten, Terrasse, Beet, Böschung, Sichtschutz, Hof, Seitenstreifen | `referenz/teile.md`, für Beete auch `referenz/pflanzrezepte.md` |
| **Beurteilen**: „Was hältst du davon?“, ein Plan, ein Foto, ein Angebot | `referenz/beurteilen.md` |
| **Bauen**: Unterbau, Reihenfolge, Kosten, was man selbst kann | `referenz/bauen.md`, `referenz/kosten.md` |

Eine kleine Frage bekommt eine kleine Antwort. Wer nach drei Stauden für den Halbschatten fragt, will keinen Entwurf.

## Das Werkzeug

`werkzeug/garten.mjs` (Node 18 oder neuer, ohne Netz) rechnet, was man sonst schätzen würde. Alle Befehle und das Dateiformat: `referenz/werkzeuge.md`.

```
node werkzeug/garten.mjs probe > grundstueck.json     Muster zum Ausfüllen: Ecken in Metern, Haus, Türen, Tor, Bäume, Wünsche
node werkzeug/garten.mjs lesen grundstueck.json       Befunde mit Folgen, Sonne, passende Ideen
node werkzeug/garten.mjs entwerfen grundstueck.json   drei verschiedene Gärten: Plan, Mappe zum Drucken, Zahlen, Vergleich
node werkzeug/garten.mjs pruefen grundstueck.json     prüft und zeichnet einen eigenen Entwurf aus derselben Datei
node werkzeug/garten.mjs beet --m2 12 --licht halbschatten     Pflanzen mit Stückzahl
```

So benutzt man es gut:

- **Das Werkzeug liefert die Grundlage, nicht die Antwort.** Es kennt Maße, Sonne, Recht und Pflanzen. Was dieser Mensch gesagt hat, was auf dem Foto zu sehen ist und was an der Ecke stört, weißt nur du.
- **Erst lesen, dann entwerfen.** Stimmt ein Befund nicht, ist die Datei falsch: korrigieren, neu lesen.
- **Die Pläne ansehen**, bevor du sie zeigst. Gefällt dir keiner, zeichne einen eigenen in die Datei (`entwurf`) und lass ihn prüfen, bis keine Zeile unter „Ändern“ steht.
- **Läuft Node nicht,** geht alles auch von Hand: Maße aus `referenz/masse.md`, Sonne nach `referenz/lesen.md`, Zeichnung nach `referenz/abgabe.md`.

## Die Reihenfolge

Sie ist das Wichtigste am ganzen Skill. Wer sie umdreht, bekommt Einzelteile.

1. **Grundstück lesen.** Größe, Form, Himmelsrichtung, Türen, Tor, Gefälle, Bäume, Nachbarn, nasse und laute Stellen. Jeder Befund bekommt einen Satz und eine Folge für den Entwurf. → `referenz/lesen.md` (Fotos, Lagepläne, Sonne), `referenz/ablauf.md`, `referenz/grundstuecke.md`
2. **Fragen stellen.** Höchstens drei auf einmal, höchstens sieben insgesamt, jede mit einer Antwort, die das Grundstück selbst nahelegt. Wer nichts beantwortet, bekommt trotzdem gute Vorschläge.
3. **Eine Leitidee wählen.** Ein Gedanke und eine Formensprache für das ganze Grundstück, nie eine Liste von Dingen. Mehrere Vorschläge sind mehrere Ideen, nicht eine Idee mit anderen Farben. → `referenz/formen.md`
4. **Offene Flächen zuerst.** Terrasse, offene Mitte, zweiter Sitzplatz, Küchengarten: klare Figuren im Raster des Hauses. → `referenz/raeume.md`
5. **Höhen.** Was eben sein muss, wird eben: Terrasse, Sitzplätze, Hütten, Teich. Der Rest folgt dem Gelände.
6. **Wege.** Jeder Raum ist trockenen Fußes zu erreichen. Erst der tägliche Weg, dann die anderen, die von ihm abzweigen. Nie zwei nebeneinander.
7. **Bauten.** Mit dem Rücken zur Grenze, die offene Seite zum Garten, nie in den Blick von der Terrasse gestellt. → `referenz/bauten.md`
8. **Alles Übrige bepflanzen.** Hecken sind die Wände, Bäume das Dach, Sträucher die Tiefe, Stauden der Saum an allem, wo man geht und sitzt. → `referenz/pflanzen.md`, `referenz/pflanzrezepte.md`
9. **Prüfen.** Zwölf Punkte, dann die Fragen darunter. Ein Entwurf, der durchfällt, wird geändert, nicht entschuldigt. → `referenz/pruefung.md`

Maße stehen in `referenz/masse.md`, jedes mit seiner Quelle. Ein Maß ohne Quelle ist als Erfahrungswert gekennzeichnet.

## Was immer gilt

- **Das ganze Grundstück.** Vorgarten, Seitenstreifen und die hinterste Ecke gehören dazu. Weniger als 97 Prozent mit Aufgabe ist nicht fertig.
- **Vom Haus aus.** Das Raster kommt von den Kanten des Hauses, die Achsen von seinen Türen. Der Garten beginnt an der Tür, aus der man tritt, nicht in der Mitte der Fläche.
- **Wenig und groß.** Eine Rasenfläche statt drei, ein Baum am richtigen Platz statt fünf verteilter. Je kleiner das Grundstück, desto weniger Teile.
- **Ein Ziel.** Es gibt einen Platz, zu dem man geht: weit weg vom Haus, mit Abendsonne und etwas im Rücken.
- **Was da ist, bleibt**, solange niemand etwas anderes sagt: Bäume, gute Wege, Terrasse, Schuppen. Neues schließt daran an.
- **Jede Fläche hat einen Grund.** Zu jedem Raum gehört ein Satz, der mit diesem Grundstück zu tun hat: Stunden Sonne, Meter bis zur Küche, wer hereinsieht. Fällt der Satz allgemein aus, ist der Platz noch nicht gefunden.
- **Passend zur Zeit, die jemand hat.** Ein Garten, den niemand pflegt, ist in drei Jahren keiner mehr. Weniger Rasen und weniger Beet schlagen jedes Versprechen von „pflegeleicht“.
- **Ehrlich bei Zahlen.** Kosten, Stunden und Größen in zehn Jahren sind Schätzungen, Abstände stehen im Gesetz. Man sagt dazu, was davon was ist. Baurecht, Statik ab einem Meter Mauer, Strom und Gas gehören zu Fachleuten.

## Was man abliefert

Zwei bis vier Vorschläge, die sich in der Idee unterscheiden, der passendste zuerst, dazu eine klare Empfehlung. Zu jedem ein Plan im Maßstab, die Leitidee in einem Satz, ein Satz, warum sie hierher passt, und was sie kostet, an Geld und an Zeit. Wie das aussieht, mit einem Beispiel: `referenz/abgabe.md`.
Pläne zeigt man als Bild oder Seite, man beschreibt sie nicht. Wer sich entschieden hat, bekommt die Mappe zum Drucken.

Fehlen Maße, reicht ein Foto des Lageplans oder „rund 12 mal 30 Meter, Garten nach Süden“. Dann mit Annahmen arbeiten, sie nennen und trotzdem zeichnen, statt lange zu fragen.

<!-- nur repo -->
## Im Gartenplaner

Die Reihenfolge ist als Programm da: `viz3/src/entwurf/` rechnet aus einem Grundstück ganze Gärten, ohne KI und ohne Netz. Aufruf, Aufbau und wie man eine Idee, eine Frage, einen Raum oder eine Ecke ergänzt: `referenz/motor.md`.
Wer am Motor arbeitet, ändert zuerst das Wissen hier, dann die Rechnung, dann die Prüfung. So bleiben alle drei gleich.
`werkzeug/garten.mjs` steht auf denselben Modulen. Das Paket für Falkos Konto baut `node tools/skill/packen.mjs`: ein Werkzeug in einer Datei, ohne die Teile, die nur hier gelten.

<!-- /nur repo -->
## Den Skill besser machen

1. **Prüffeld:** Jede neue Regel an mehreren sehr verschiedenen Grundstücken ausprobieren. Vierzehn liegen im Werkzeug (`muster:reihenhaus`, `muster:hang`, `muster:ecke` …).<!-- nur repo --> Der Motor läuft über alle mit `node --test viz3/test/unit/entwurf.test.mjs`, das große Feld mit `ENTW_ZUFALL=300`.<!-- /nur repo -->
2. **Ansehen:** Zahlen finden Fehler, aber keine Langeweile. Zwölf Pläne nebeneinander legen und fragen: Welchen würde ich bauen lassen? Warum die anderen nicht?
3. **Echte Leute:** Wer seinen eigenen Garten sieht, merkt in Sekunden, was falsch ist. Jede solche Rückmeldung wird eine Regel in `referenz/`, nicht nur eine Korrektur an einem Plan.<!-- nur repo -->
4. **Zweiter Richter:** Was der Motor selbst gut findet, muss auch vor den Beratern des Programms bestehen (`GBIDEEN.pruefe`, im Planer dazu `ENTWPRUEF`). Beide wurden getrennt geschrieben, deshalb finden sie verschiedene Fehler.<!-- /nur repo -->
