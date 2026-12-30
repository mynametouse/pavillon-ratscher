# Ein Garten aus der Anlage: Schrebergärten auf der Karte

Falko, 30.12.2026, 18:09 (F9): „Und funktioniert er auch für kleinere Schrebergärten die auf der Karte irgendwo gewählt werden in de? Prüfe das mal, du solltest ja Schrebergärten gut erkennen können an der Form und Kontur. Die Gärten sollten dann eigene ‚grundstücke‘ oder besser gesagt Gärten sein.“

**Vorher:** nein. Das Kataster kennt eine Anlage als ein großes Flurstück, ein Klick nahm 30.000 m². Man konnte seinen Garten nur von Hand zeichnen.
**Jetzt:** Ein Klick meint den Garten darunter. Nach rund zwei Sekunden steht seine Grenze da, mit Maßen und Fläche, und man zieht sie zurecht.

## Woher die Grenze kommt

1. **Ist hier überhaupt eine Anlage?** Gefragt wird nur bei einem Flurstück über 1.000 m² oder wenn gar keins kommt. Zuerst die Karte des Bundes (basemap.de, eine Kachel), dann OpenStreetMap: Manche Anlagen stehen nur dort, zum Beispiel in München und Nürnberg. Kleine eigene Flurstücke bleiben, wie das Amt sie kennt (in Stuttgart zum Beispiel sind viele Gärten einzeln eingetragen).
2. **Hat jemand den Garten in OpenStreetMap eingezeichnet?** Dann gilt genau diese Grenze, samt Nummer. Nur die Nummer, nie ein Name. Häufig in Berlin und Hannover, sonst selten.
3. **Sonst das Luftbild.** Ein kleines Netz sagt für jeden halben Meter, wie sehr er nach einer Grenze zwischen zwei Gärten aussieht: Hecke, Zaun, Weg, oder nur die Linie, an der ein Rasen aufhört. Dann werden rund zwanzigtausend Rechtecke um den Klick gewogen und die besten an die Kanten gefeilt.
4. „Anderer Vorschlag“ zeigt bis zu drei weitere, „Ganze Anlage“ nimmt doch das Flurstück, „Selbst zeichnen“ geht immer. Kommt kein Flurstück (in Bayern wird es von einem Bild abgelesen, das klappt nicht überall), reicht das Luftbild allein.

5. **Kennt keine Karte eine Anlage,** das Flurstück hat aber mehr als 2.500 m², fragt der Kasten daneben: „Ist nur ein Teil davon dein Garten?“ Der Knopf „Auf dem Luftbild suchen“ geht denselben Weg wie Punkt 3 (`garten('teil')`), „Ganzes Grundstück“ nimmt es zurück. Das hilft in Anlagen, die niemand als Anlage führt (Jena), und bei gepachteten Stücken. Als Schrebergarten gilt so ein Garten nicht, denn das weiß dort niemand.

Beim Weitergehen steht im Paket, woher die Grenze kommt („vom Luftbild abgelesen“, „in OpenStreetMap eingezeichnet“), und dass es ein Schrebergarten ist: Regeln und Entwürfe richten sich danach (`docs/features/kleingarten.md`).

## Wie sicher ist das?

Gemessen an 529 eingezeichneten Gärten auf 80 Luftbildern aus neun Bundesländern, die das Netz nie gesehen hat. „Trifft“ heißt: Der Vorschlag und der eingezeichnete Garten haben mehr als 70 % gemeinsam. Mehr als 85 % erreicht auch das beste Rechteck selten, weil die Gärten nicht ganz rechtwinklig und die Zeichnungen auf etwa einen Meter genau sind.

| | trifft |
|---|---|
| erster Vorschlag | 74 % |
| nach einem Klick auf „Anderer Vorschlag“ | 84 % |
| einer der vier Vorschläge | 89 % |

Vor dem Netz, nur nach Helligkeit und Farbe der Kanten, waren es 17 %.

Danach auf GitHub an echten Anlagen in 22 Städten, mit dem fertigen Planer (`viz3/test/planer_schreber_echt.py`, 30.12.2026, 21:40 Uhr): 93 Klicks, 74 einzelne Gärten, je rund zwei Sekunden. Von 49 mit eingezeichneter Grenze traf der erste Vorschlag 30, im Mittel 72 % gemeinsam, 24 davon über 80 %. In Städten, wo niemand etwas eingezeichnet hat, saßen die Linien nach Augenschein meist auf Hecken und Wegen (München, Nürnberg, Frankfurt, Kassel, Erfurt, Schwerin, Braunschweig). Die übrigen 19 Klicks trafen fast alle ein eigenes kleines Flurstück, das dann selbst der Garten ist (Stuttgart, Cottbus), oder ein großes, das niemand eine Anlage nennt.

**Wo es schwer wird:** unter dichten Baumkronen, in Gärten ohne sichtbare Trennung, bei schrägen oder L-förmigen Gärten (der Vorschlag hat immer vier Ecken), im Winterbild mit langen Schatten. Deshalb steht dort immer „Vom Luftbild abgelesen“ und die Bitte, die Linie anzusehen.

Die Luftbilder von Nordrhein-Westfalen, Hamburg, Bremen, Sachsen-Anhalt und Schleswig-Holstein antworten den Rechnern auf GitHub nicht. Dort ist nichts gemessen; im Browser kommen sie, und das Netz kennt Bilder aus neun anderen Ländern.

## Aufbau

- `viz3/src/grund/karte/schreber.js` (`SCHREBER`): wer in welcher Reihenfolge gefragt wird. An OpenStreetMap geht nur die Stelle des Klicks.
- `viz3/src/grund/karte/schreber_bild.js` (`SCHREBERBILD`): vom Bild zum Umriss. `rechtecke` bildet die Karte der Kanten für alle drei Grad gedreht ab, nimmt die stärksten Linien auf jeder Seite des Klicks und kombiniert sie. `WERT` ist der schnelle Blick auf alle, `GENAU` der genauere auf die besten dreihundert, `feile` bewegt die Ecken.
- `viz3/src/grund/karte/schreber_netz.js` (`SCHREBERNETZ`): rechnet das Netz neben der Seite (Worker), rund eine Sekunde. 109.000 Gewichte, 111 kB, zehn Faltungen in zwei Maßstäben.
- `viz3/planer/netz/`: die Gewichte, erst beim ersten Klick in eine Anlage geladen, und woraus sie gelernt sind.
- `viz3/src/grund/karte/grenze.js`: der Klick (`nimmHier`, `ob`, `suchGarten`, `ohneFlur`), `viz3/planer/start.js`: die Worte daneben.

Prüfungen: `viz3/test/unit/schreber.test.mjs` (erfundene Anlagen, Netz gegen Rechnung nach Lehrbuch), `viz3/test/planer_schreber.py` (eine gemalte Anlage im Browser, Laptop und Handy).

## Neu lernen lassen

`viz3/test/planer_schreber_lernen.py` läuft nur auf GitHub (Zweig `planer/schreber-lernen`, rund 40 Minuten): holt eingezeichnete Gärten aus OpenStreetMap und die Luftbilder dazu, lernt eine halbe Stunde und legt `netz.json`, `netz.bin` und 80 Bilder zum Prüfen in das Ergebnis. Danach hier:

```
node tools/planer/schreber/klicks.mjs <Ergebnis> <Ordner>       # jeder Garten als Klick
node tools/planer/schreber/miss.mjs <Ordner>                    # wie gut
node tools/planer/schreber/miss.mjs <Ordner> tabelle.tsv        # und die Kandidaten dazu
python3 tools/planer/schreber/passen.py tabelle.tsv             # neue Gewichte für GENAU
```

`netz.json` und `netz.bin` werden `viz3/planer/netz/schreber.json` und `.bin`. **Echte Gärten bleiben draußen:** Bilder und Umrisse liegen nur einen Tag bei GitHub und nie im Repo.

## Offen

- Vorschläge mit mehr als vier Ecken, wo Weg oder Nachbar schräg schneiden.
- Die Laube auf dem Bild erkennen und gleich mit einzeichnen: In keiner amtlichen Karte steht sie zuverlässig.
- Lernen auch an Bildern der fünf Länder, die GitHub nicht erreicht.
