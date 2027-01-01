# Umstellen, wo man gerade steht (V65)

> Falko, 30.12.2026, 18:27: „Ich finde dieses Anfassen auf dem First-Person-View etwas schwierig zu steuern und auch ein bisschen unklar mit den Worten anfassen, weil anfassen klingt halt wie anfassen und wie
> verschieben oder verändern, aber auch die Steuerung dabei irgendwas umzustellen ist ein bisschen unpraktisch, finde ich, oder schwierig. Probier das mal aus, versuch zu verbessern“

**Mit einem Klick nehmen, mit Hinschauen und Gehen tragen, mit dem Mausrad drehen, mit einem Klick hinstellen.** Gilt für Falkos Garten und den allgemeinen Planer.

> **Seit V78 bleibt die Maus frei** ([garten-griff.md](garten-griff.md)): erst anklicken, dann ziehen. Alles über „Maus gefangen“ gilt nur noch für den, der es im Menü einschaltet.

## Was vorher schwer war (selbst ausprobiert, 1280 × 631 und iPhone 12 mini)

| Gefunden | Jetzt |
|---|---|
| **Die gefangene Maus schaute seitenverkehrt:** Hand nach rechts, Blick nach links. Oben und unten stimmten | behoben (`game/hud.js`), gilt überall im Spiel |
| „Mondbeet anfassen · E“, „Blumenwiese anfassen · E“ schon beim bloßen Gehen | beim Gehen und Umherschauen bietet sich nichts an |
| **Stuhl, Tisch, Laterne verschwanden in der Hand:** zu sehen war nur ein farbiges Viereck am Boden, darüber stand „Ding im Garten“ | man trägt das Ding selbst, mit seinem Namen |
| Es sprang beim Nehmen über einen Meter weg, oft gleich ins Rote | es bleibt genau stehen, bis man woanders hinschaut oder geht |
| Bis 14 m weit weg, beim Blick nach oben ans Ende des Gartens | höchstens rund neun Meter, beim Blick nach oben bleibt der Abstand |
| Fünf Beschriftungen auf einmal (Name, Zustand, Maß, Knopf, Tastenzeile) | eine Zeile unten |
| E zündete die Laterne neben einem an, obwohl man das Beet ansah | E meint, was man ansieht |
| Zielte man auf den Tisch, kam der Stuhl davor. Der Tisch ging ohne seine Stühle | gemeint ist, worauf das Auge ruht, auch im Gedränge und durch einen Lattenzaun hindurch. Stühle gehen mit |
| Entf tat nichts, nach dem Absetzen musste man neu nehmen, um 10 cm zu rücken | Entf nimmt weg, drei Sekunden lang rücken Pfeile und R nach |
| Ein Beet ließ sich zu Fuß nur als Ganzes herumtragen | „Form ändern“ hebt einen darüber und bringt einen genau zurück |
| Die freie Maus konnte nichts umstellen, der Finger auch nicht wirklich | wählen und ziehen; am Handy ein Täfelchen mit Knöpfen |

## Handgriffe und Sekunden: vorher (4ac724a63) und jetzt

Dieselbe geübte Hand für beide Stände: ein Blick oder Zeigerweg 0,5 bis 0,7 s, 0,25 s Hinsehen, Klick 0,1 s, Taste 0,2 s, ein Knopf am Handy 0,6 s. Gezählt vom „Ich will die Bank da drüben haben“ bis „sie steht da“.

| Aufgabe | vorher | jetzt |
|---|---|---|
| **Maus gefangen:** Bank 2 m zur Seite | 4 Handgriffe, 2,3 s | 4 Handgriffe, 2,4 s |
| … und um 45° gedreht (drei Rasten am Mausrad) | 7, 2,6 s | 7, 2,6 s |
| Tisch mit vier Stühlen | 20, 15,3 s, ein Stuhl blieb stehen | 4, 2,5 s |
| Strauch woandershin | 4, 2,3 s | 4, 2,8 s |
| Stuhl weg | 7, 8,9 s (über den Vogelblick, gewählt war der Strauch daneben) | 2, 1,4 s |
| Beet größer | 6, 5,5 s, danach stand man 4,9 m woanders | 4, 5,1 s, zurück am selben Platz |
| **Maus frei:** Bank | 4, 1,9 s, landete 3 m daneben | 4 (hinzeigen, drücken, ziehen, loslassen), 2,0 s |
| Tisch mit vier Stühlen | 4, 1,9 s, die Stühle blieben stehen | 4, 1,8 s, alle Stühle dabei |
| Stuhl weg | ging nicht | 2, 1,2 s |
| **Handy:** Bank | 4, 4,1 s (erst in die unsichtbare Bildmitte ziehen) | 4, 3,7 s |

Beim einfachsten Fall war die geübte Hand auch vorher schnell. Schwer war es für jeden, der das nicht wusste: Die Maus lief seitenverkehrt, das Ding verschwand in der Hand, und das Wort klang nach etwas anderem. Diese Zeit steht nicht in
der Tabelle.

## Bedienen

- **Ruhe.** Wer etwas eine Drittelsekunde ansieht (bis etwa sechs Meter), bekommt eine feine Linie darum und ein Täfelchen: Name, höchstens drei Tasten mit je einem Wort. `Klick umstellen · R drehen · Entf wegnehmen`, wenn
  man es benutzen kann `E hinsetzen · Klick umstellen`. Pflanzen „umpflanzen“, Häuser „versetzen“ (nach 0,8 s), Beete, Wiesen, Wege, Hecken, Zäune, Teiche „Form ändern“ (nach einer Sekunde, nur beim Blick nach unten, nur
  wenn nichts darauf steht).
- **In der Hand.** Es folgt dem Blick weich und rastet an Wänden, Kanten und Nachbarn ein (Alt: frei). Mausrad 15°, mit Umschalt 5°, R 90° (Umschalt+R 15°). Die Pfeile rücken 10 cm, dann bleibt es stehen, bis man deutlich
  wegschaut. Ein Tisch nimmt seine Stühle mit und was darauf steht, Umschalt+Klick nur den Tisch.
- **Passt es?** Steht es falsch, rückt es von selbst an den nächsten richtigen Platz: bis zwei Meter rundherum, sonst so weit, wie es in Blickrichtung geht (über die Grenze geschaut: an die Grenze; an eine Hauswand
  geschaut: davor, nie dahinter). Was im Weg ist, steht nach einer Viertelsekunde ruhig darunter: „Da ist die Grenze“, „Da steht schon: Lagerfeuer“, „Da ist es 60 cm zu nah an der Grenze“. Rot wird es nur, wenn auch
  direkt vor einem kein Platz ist, dann mit dem Grund. Ein Klick dort sagt es noch einmal.
- **Doch nicht:** Rechtsklick, Q oder Esc. Danach: Strg+Z. Was in den drei Sekunden nach dem Hinstellen gerückt oder gedreht wird, gehört zum selben Schritt.
- **Form ändern:** ein sanfter Flug darüber, ohne Menüs, das Beet ist gewählt, seine Punkte lassen sich ziehen. „Zurück zu Fuß“ (E) führt an genau den Platz und Blick.
- **Maus frei:** ein Klick wählt (kleine Leiste daneben: drehen, Kopie, weg, Mehr), Ziehen stellt um. Neben den Dingen fängt ein Klick die Maus, Ziehen dreht den Blick, wie bisher.
- **Handy:** ein Tipp auf ein Ding öffnet das Täfelchen mit Knöpfen (46 Punkte hoch). „Umstellen“: der Finger zieht irgendwo auf dem Bild, das Ding wandert mit und liegt nicht darunter; am Rand dreht sich der Blick mit. Zwei runde
  Knöpfe drehen, „Doch nicht“ und „Hinstellen“ groß unten. Der Kreis zum Gehen geht weiter.
- **Was heute schon steht** geht genauso (Falko, 23.12.2026: „ich möchte auch bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken“): dasselbe Täfelchen, derselbe Klick, das Ding selbst in der
  Hand. Näheres unten.

## Was heute schon steht

| Was | Wort | Wohin damit |
|---|---|---|
| Kleine Dinge (Bank, Tisch mit Stühlen, Liegestuhl, Wassertank, Bretterstapel, Maschinen der Werkstatt) | umstellen | in den Entwurf, ein Schritt „Rückgängig“; „Vorher“ zeigt den alten Platz |
| Junge Bäume mit eigenem Pflanzloch | umpflanzen | in den Entwurf |
| Was liegt (alte Feuerstelle, Plattenterrasse) | versetzen, nach einer Sekunde | in den Entwurf |
| Häuser (Holzhaus, Garage, Gewächshaus …, im allgemeinen Planer die Häuser des Grundstücks) | versetzen, nach 0,8 s | in den Entwurf |
| Bäume und Sträucher, auch nebenan | umpflanzen | richtiggestellt, in jedem Entwurf |
| Gebäude der Nachbarn | versetzen | richtiggestellt, in jedem Entwurf |
| Zaun am Feldweg, Trittsteine, gestreute Sträucher | nur wegnehmen | wie im Vogelblick |

- Der Speicher ist der des Vogelblicks (`gg_bestand.js`, `GBAU.bestand`, `GBBEST`). Ein Baum gilt dort als „steht wirklich hier“, darum sagt der Satz „in jedem Entwurf“, und „Vorher“ zeigt ihn am neuen Platz. Beim ersten großen Baum
  steht dabei: „In echt pflanzt man lieber einen jungen Baum.“
- Im Weg sind Wände, was herumsteht, Teich und Bach, und was in den Garten gehört, bleibt darin. Der Vogelblick lässt alles überall hin.
- **Freie Maus:** kleine Dinge lassen sich wählen und ziehen. An Häusern und großen Kronen fängt ein Klick weiter die Maus, sonst käme man kaum zum Gehen. Wer sie im Regal „Bestand“ wählt, kann sie auch ziehen.
- **Handy:** Ein Tipp auf etwas von heute bleibt nie stumm: in der Nähe das Täfelchen, weiter weg „Garage: Geh näher heran, dann lässt sich das versetzen.“
- **Kosten:** Im Hof an der Werkstatt und an der Terrasse des Bungalows im Mittel 0,3 bis 0,5 ms je Blick, 95 von 100 unter 4 ms (Prüfrechner). Wie hoch etwas ist, wird in der ersten Sekunde zu Fuß ausgerechnet, ein Ding je Bild.

## Tasten, die schon belegt waren

| Taste | Im Spiel | Hier | Warum |
|---|---|---|---|
| Klick (Maus gefangen) | handeln, was in der Mitte ist | nimmt ein geplantes Ding. Türen und alles, was nicht geplant ist, wie bisher | E benutzt, der Klick stellt um |
| Mausrad | Kamera hinter der Figur näher und weiter | nur in der Hand: drehen | mit vollen Händen braucht man die Kamera nicht |
| Pfeile | gehen | nur in der Hand und drei Sekunden danach: rücken | gegangen wird mit W A S D |
| Alt | gibt die Maus frei | in der Hand: ohne Einrasten | mit etwas in der Hand gibt es nichts anzuklicken |
| Esc | gibt die Maus frei | legt dabei zurück, was man trägt | der Browser nimmt Esc zuerst, die Seite hört nur, dass die Maus frei ist |
| Q | ablegen | zurück an seinen Platz | wie beim Setzen |

## Aufbau

| Datei | Aufgabe |
|---|---|
| `gg/gg_zufuss_rein.js` (`GGFUSSREIN`, rein) | Worte je Art, wer gemeint ist (Kegel, Mitte, Abstand), wann es sich anbietet, Abstand in der Hand, wann es sich löst und wie es nachrückt, der nächste richtige Platz, der kurze Satz, ein Tisch und seine Stühle |
| `gg/gg_zufuss.js` (`GGZUFUSS`) | anbieten, nehmen, tragen, hinstellen, zurück, Form ändern, freie Maus, Finger, Tasten, Linie und Täfelchen |
| `gg/gg_zufuss_heute.js` (`GGFUSSHEUTE`) | was heute dasteht, für die Hand: was in der Nähe ist und wie es aussieht, wo es steht, wie es mitgeht, was im Weg ist, ablegen und wegnehmen |
| `shell/css/gg_zufuss.css` | Täfelchen, Zeile, rotes Wort, Knöpfe fürs Handy, „Zurück zu Fuß“; `body[data-ggtraegt]`: solange man trägt, warten Schnellleiste, Hinweis und Aktionsknopf |
| `gg/gg_griff.js` | Setzen aus dem Regal, Abstecken und Vogelblick wie bisher. `S.hand` und `S.fass` schreibt jetzt `GGZUFUSS`, `armiert()` meldet volle Hände |
| `gbau/gb_3d.js` `traegt(ids)` | was getragen wird, hat solange keine Wände |
| `gplan/gplan.js` `halte(i, x, y)`, `moveTo(i, x, y)` | eine Pflanze in der Hand (gezeichnet, nicht geplant), ein Schritt beim Einpflanzen |
| `game/play.js` | `pick()` fragt `GGZUFUSS.sieb`, was E gerade meinen kann |
| `gg/gg_rahmen.js` `verlauf.verbinde()` | zwei Schritte werden einer |

**Wer gemeint ist:** Umriss im Bild, Abstand zur Mitte, Entfernung. Wo sich Umrisse überdecken (Stuhl vor Tisch, Topf an Topf, Bank am Strauch), zählt dazu, was man dort wirklich sieht: sieben Strahlen dicht um das Fadenkreuz, nur
gegen diese paar Dinge. Die Gewichte sind an 1500 Blicken in vier volle Gartenecken abgewogen (1,5 bis 5 m, die Hand ein Grad daneben): nur nach dem Umriss 94 von 100 auf Anhieb richtig, so 96. Im Prüflauf (`treffen`, nur Dinge,
ohne Sträucher) waren es 349 von 357. Der Stand davor (4ac724a63) ist so nicht gemessen.

**Kosten:** Beim Gehen ein Vergleich je Bild. Ruht der Blick, höchstens zehnmal in der Sekunde ein Durchgang nur über das Geplante in der Nähe (1 bis 4 ms auf dem Prüfrechner, im dichtesten Gedränge bis 19 ms, kein Strahl durch die
Szene). In der Hand sucht der Berater den Platz in Portionen von 4 ms je Bild; der Schatten folgt viermal in der Sekunde; eine Pflanze wird zwölfmal in der Sekunde neu hingestellt (0,6 bis 1,4 ms). Kein neues Shader-Programm, keine
neue Geometrie, kein Licht.

## Prüfen

- `node --test viz3/test/unit/zufuss.test.mjs` (14 Tests der Regeln).
- `natur_zufuss` mit echter Maus, Tasten und Fingern: `gefangen` (Bank, Tisch mit Stühlen, Stuhl weg, Strauch, Beet), `eng` (Feuer, Grenze, hinsetzen, was heute steht, „Genießen“), `heute` (Bank, Baum, Haus, Schuppen nebenan, Handy), `treffen` (Tisch mit Stühlen, Topfgruppe, Bank halb in der Wiese: über 300 Blicke aus 1,5 bis 5 m), `frei` (freie Maus), `handy` (iPhone 12 mini). Bilder
  `out/natur_zufuss/`. Die Prüfrechner geben die Maus nicht immer her, darum sagt der Test der Seite, sie sei gefangen; jede Bewegung und jeder Klick sind echt.
- `garten_griff:drei`, `garten_griff_gg`, `natur_einfuehrung` prüfen seither den neuen Weg.

## Offen

- Auf Falkos Laptop hat es noch niemand in der Hand gehabt: Maße für Weichheit (0,07 s), Nachrücken (8° Blick) und Kegel (bis 4,5°) sind nach Bild und Test gewählt.
- Anbauten an ein Haus (Vordach, Wintergarten) und Dinge an einer Wand führen in den Vogelblick, dort passen sie sich der Wand an.
- Möbel in einem Haus gehören weiter „Einrichten“.
- Kleinkram, den das Programm fest in den Garten von heute gebaut hat (Eimer, Leiter, Hackklotz, Holzkorb), kennt auch der Vogelblick nicht als eigenes Ding: Er bietet nichts an.
- Ein Haus von heute nimmt mit, was zu ihm gehört, nicht, was davor steht.

**V65 online seit 30.12.2026, 23:23** (166470957): Prüfpaket 52849081760, Prüfen 52849081742, Feature 52842361275 (21 grün; „natur_start“ rot, weil das Prüfbild vor den Blumen am Bach kam) und 52848305717 („natur_start“ mit geduldiger Prüfung, grün).

**V66 online seit 31.12.2026, 01:13** (70feb6d5b): Prüfpaket 52866276945, Prüfen 52866276954, Feature 52860087759 (zwölf Gruppen grün, „natur_einfuehrung“ rot: ein Tipp kam zweimal) und 52866242544 (behoben, grün).
