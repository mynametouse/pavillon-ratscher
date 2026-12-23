# V27: Pflanzinseln und der fertige „Waldgarten“ (`insel`)

Falko, 23.12.2026: „aus Waldgartenperspektive und aus Ökosystemperspektive, wie die Pflanzen untereinander interagieren … als essbar häufig nutzbar … ich möchte mich auch von dem Garten
ernähren können und er soll sich möglichst mit wenig Aufwand aber selbst erhalten können.“

## Was man sieht
- **Regal „Ecken“, Gruppe „Pflanzinseln“**: acht Karten – Apfel-Insel, Nuss-Insel, Beeren-Saum, Bach-Saum, Sonnenlichtung, Waldboden unter dem Baum, Hummel-Insel, Pilz-Ecke. Bedienung wie jede Ecke
  (drei Größen, „Andere Mischung“, guter Platz, Preis). Sie ersetzen die fünf Karten „Gilden“; die Suche „Gilde“, „Waldgarten“ oder „Permakultur“ führt zu ihnen.
- **Regal „Gärten“, erste Karte „Waldgarten“**: eine Lichtung dort, wo die Sonne am längsten steht, nach Süden offen; ringsum die Inseln; kleine Obstbäume im Norden der Lichtung mit Beeten am Fuß;
  Holunder und Weide am Bach; Waldboden mit beimpften Stämmen unter der alten Kirsche; Rundbank am alten Apfel; eine wilde Ecke mit Totholz, Steinen, Laub und Igelhaus; Wein an der wärmsten Wand.
- **Beet, Bepflanzung**: zwei neue Mischungen, „Essbares Beet“ (Sonne) und „Waldboden“ (Schatten). Beide lassen sich ernten.
- **Dinge**: „Stämme mit Pilzen“, „Totholz“.

## Wie es gebaut ist
- `gbau/gb_szenen_inseln.js` (GBSZINSELN, rein): die acht Rezepte, von Hand gezeichnete Umrisse im Rahmen der Ecke (y voraus; bei `sucht: 'sued'` ist voraus Süden, Hohes steht also bei −y). `fest`: Pflanzen, ohne die
  die Insel keine ist; ihre Abstände sind die ausgewachsener Kronen und schrumpfen nicht mit. Zwei Leser: `gb_szenen.js` (Ecke) und `gb_ideen_insel.js` (ganzer Garten).
- `gbau/gb_ideen_insel.js` (GBIDINSEL, rein): die Stücke des Generators – `waldlichtung`, je Insel ein Stück `insel-…`, `bachwald`, `rankwand`, `wildecke`. Wo und wie eine Insel liegen will, sagt der Garten in
  `organ.inseln` (`gb_ideen_gaerten.js`). Nichts ist fest verortet: Wird der Bestand von heute berichtigt, weicht der Garten aus.
- `gb_szenen.js` (`// v27-insel`): Pflanzen einer Ecke halten den Grenzabstand (Strauch 1 m, Obst 2 m), bleiben von Wegen und Bachböschung weg; eine Insel sucht zuerst einen Platz, an dem keine ihrer Pflanzen wegfällt.
- `gb_pflanzung.js` `essbar`, `waldboden`; Namen in `gb_flaeche.js`, Farben im Plan in `gb_ideen.js`.

## Entscheidungen
- Schwarze Johannisbeere und Stachelbeere fehlen in den Inseln: Sie blühen im April, im Tal am Bach erfriert das oft (Pflanzenberater). Dafür Rote und Goldjohannisbeere, Jostabeere, Himbeere, Aronia, Maibeere.
- Kein Maiglöckchen und kein Salomonssiegel neben Bärlauch: ähnliches Blatt, giftig. Eibe, Pfaffenhütchen, Liguster fehlen wegen der Ziegen nebenan.
- Pilze nur aus gekaufter Brut, das steht auf der Karte.
- Im Text steht ausdrücklich, dass der Garten niemanden ganz ernährt.
- Unter der Lichtung wächst kein Obst nach: Bäume der anderen Stücke bleiben draußen (`fest`), die jungen Bäume von heute liegen nicht darin.

## Prüfen
- Einheitentests: `natur_szenen` (32 Ecken und mehr, drei Größen, sechs Mischungen), `natur_gaerten`, `natur_flaechen`, `natur_szenen_dinge`.
- Browser: `v27_insel:garten`, `v27_insel:inseln`; Kartenfotos `natur_szenen:karten=insel-…`.
- Ohne Browser als Waldgarten gerechnet: `node tools/pruef/wald.mjs waldgarten` (von `netz`).
