# V27: Pflanzinseln und der fertige „Waldgarten“ (`insel`)

Falko, 23.12.2026: „aus Waldgartenperspektive und aus Ökosystemperspektive, wie die Pflanzen untereinander interagieren … als essbar häufig nutzbar … ich möchte mich auch von dem Garten
ernähren können und er soll sich möglichst mit wenig Aufwand aber selbst erhalten können.“

## Was man sieht
- **Regal „Ecken“, Gruppe „Pflanzinseln“**: acht Karten – Apfel-Insel, Nuss-Insel, Beeren-Saum, Bach-Saum, Sonnenlichtung, Waldboden unter dem Baum, Hummel-Insel, Pilz-Ecke. Bedienung wie jede Ecke
  (drei Größen, „Andere Mischung“, guter Platz, Preis). Sie ersetzen die fünf Karten „Gilden“; die Suche „Gilde“, „Waldgarten“ oder „Permakultur“ führt zu ihnen. Alte Entwürfe mit Gilden öffnen wie bisher.
- **Regal „Gärten“, erste Karte „Waldgarten“**: eine Lichtung dort, wo die Sonne am längsten steht, nach Süden offen; ringsum die Inseln; kleine Obstbäume im Norden der Lichtung, an ihrem Fuß Beete statt Gras;
  Holunder, Faulbaum und Maibeeren am Bach; Waldboden mit beimpften Stämmen unter der alten Kirsche; Rundbank am alten Apfel; eine wilde Ecke mit Totholz, Steinen, Laub, Igelhaus, Brennnesseln und Klee; Wein an der
  wärmsten Wand. Drei Mischungen, die Hecke von heute bleibt stehen. Zu sehen beim Pflanzen, nach 5, 10 und 20 Jahren und mit „Jahre“ stufenlos.
- **Beet, Bepflanzung**: zwei neue Mischungen, „Essbares Beet“ (Sonne) und „Waldboden“ (Schatten). Beide lassen sich ernten.
- **Dinge**: „Stämme mit Pilzen“, „Totholz“ (Karten bei „Unterschlupf“).
- **Alle anderen Gärten und Stile** wurden mit `GPWALD` durchgerechnet und behutsam ergänzt: Beete am Fuß junger Bäume in zehn, ein Stück Totholz in fünf naturnahen Gärten, Waldboden statt einzelner hungernder Pflanzen in
  „Skandinavisch“, Ringelblumen und Kräuter gegen die Lücke im Oktober bei „Selbstversorger“ und „Mediterran“. Stil, Wege und Plätze blieben.

## Wie es gebaut ist
- `gbau/gb_szenen_inseln.js` (GBSZINSELN, rein): die acht Rezepte, von Hand gezeichnete Umrisse im Rahmen der Ecke (y voraus; bei `sucht: 'sued'` ist voraus Süden, Hohes steht also bei −y). `fest`: Pflanzen, ohne die
  die Insel keine ist; ihre Abstände sind die ausgewachsener Kronen und schrumpfen nicht mit. Zwei Leser: `gb_szenen.js` (Ecke) und `gb_ideen_insel.js` (ganzer Garten).
- `gbau/gb_ideen_insel.js` (GBIDINSEL, rein): die Stücke des Generators – `waldlichtung` (Wiese, Deck, Bank; vor dem Hauptweg), `lichtungsbaeume` (danach, damit keine Krone über den Weg wächst), je Insel ein Stück
  `insel-…`, `bachwald`, `rankwand`, `wildecke`, `waldfuss`/`baumfuss` (Beete unter Kronen), `totholz`, `altholz`. Wo und wie eine Insel liegen will, sagt der Garten in `organ.inseln` (`gb_ideen_gaerten.js`).
  Nichts ist fest verortet: Wird der Bestand von heute berichtigt, weicht der Garten aus.
- `organ.altholz: [Dinge]` heißt: Das gehört in jede Mischung. Was an seinem Ort keinen Platz fand, legt das letzte Stück woanders in den Schatten. `organ.fuss.weit`: Beete so breit wie die Krone nach fünf Jahren.
- `gb_szenen.js` (`// v27-insel`): Pflanzen einer Ecke halten den Grenzabstand (Strauch 1 m, Obst 2 m) und bleiben von Wegen, Brücke und Bachböschung weg; eine Insel sucht zuerst einen Platz, an dem keine ihrer Pflanzen
  wegfällt und keiner ihrer Sträucher im Dunkeln steht (`U.schatten`, in `gg_szenen.js` mit denselben Schattenwerfern wie der Berater). Nistkasten, Igelhaus, Steinhaufen und Insektenhotel drehen sich in Inseln nach der
  Himmelsrichtung (`FRONT`). Ist es einer kleinen Pflanze am Platz zu dunkel, steht dort ihre Schattenverwandte (`IM_DUNKELN`: Straußenfarn statt Mädesüß, Lungenkraut statt Akelei).
- `gb_pflanzung.js` `essbar`, `waldboden`; Namen in `gb_flaeche.js`, Farben im Plan in `gb_ideen.js`.

## Entscheidungen
- Schwarze Johannisbeere und Stachelbeere fehlen in den Inseln: Sie blühen im April, im Tal am Bach erfriert das oft (Pflanzenberater). Dafür Rote und Goldjohannisbeere, Jostabeere, Himbeere, Aronia, Maibeere, Goumi.
- Kein Maiglöckchen und kein Salomonssiegel neben Bärlauch: ähnliches Blatt, giftig. Narzissen nur in der Hummel-Insel, in keinem Beet, aus dem man isst. Eibe, Pfaffenhütchen, Liguster fehlen wegen der Ziegen nebenan.
- Keine Süßdolde am Bach, obwohl sie dort gern wüchse: Doldenblütler am Wasser verwechselt man mit giftigen.
- Pilze nur aus gekaufter Brut, das steht auf der Karte.
- Im Text steht ausdrücklich, dass der Garten niemanden ganz ernährt. Gerechnet (`GPWALD`) sind es im fünften Jahr rund 280 kg (7 % der Energie, gut 40 % des Vitamin C für zwei), im zehnten rund 355 kg (10 %, gut 45 %),
  bei etwa zwei Stunden Arbeit in der Woche von Mai bis September.
- Auf der Lichtung wächst kein Obst nach: Bäume der anderen Stücke bleiben draußen, die jungen Bäume von heute liegen nicht darin.

## Prüfen
- Einheitentests: `v27_insel` (Waldgarten in drei Mischungen und beiden Lagen: Totholz, Pilze, Boden, Licht, Nährstoffe, Blüte; Inseln ohne Hinweis der Berater), `natur_szenen` (alle Ecken, drei Größen, sechs Mischungen),
  `natur_gaerten`, `v25_stimmig`, `natur_flaechen`, `natur_szenen_dinge`.
- Browser: `v27_insel:garten`, `v27_insel:inseln[,id…]`; Kartenfotos `natur_szenen:karten=insel-…`.
- Ohne Browser als Waldgarten gerechnet: `node tools/pruef/wald.mjs waldgarten` (von `netz`).
- **Mischungen neu wählen** (`beste`), wenn sich Rezepte, Regeln oder der Bestand von heute ändern: Schon ein versetzter Strauch mischt den ganzen Garten neu. `v27_insel.test.mjs` sagt, was jede Mischung haben muss.
