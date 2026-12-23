# V27: Bäume aller Art, die schon da stehen (`arten`, Zweig `feat/natur-blick`)

Falko, 23.12.2026: „Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen.“ Es geht um Bestand, nicht um Pflanzung: kein Preis, kein Grenzabstand, keine Änderung am Entwurf.

## Was man tun kann

- **46 Arten** in vier Gruppen: 24 Laubbäume, 7 Nadelbäume, 4 Obstbäume, 11 Sträucher. Jede ist an Umriss, Laubfarbe, Rinde, Blüte, Frucht und Herbst zu erkennen und im Winter kahl oder grün.
- **Setzen:** Art im Regal „Heute“ nehmen, klicken, der nächste Klick setzt den nächsten. Das geht im Vogelblick, im Plan und zu Fuß, bis 400 m um den Garten. Der Baum hängt in echter Größe am Zeiger.
  Mausrad oder + und − wählen klein, mittel, groß, alt. Esc hört auf. Jeder Baum ist ein Schritt „Rückgängig“.
- **Nicht** im Gebäude, nicht im Wasser, höchstens 400 Bäume. Jedes Nein sagt in einem Satz, warum.
- **„Noch einer wie dieser“** nimmt Art, Höhe und Krone eines gewählten Baums in die Hand.
- **„Art“** geht auch bei gemessenen Bäumen und Sträuchern: Der alte „steht nicht“, einer der neuen Art steht an seinem Platz, ein Schritt.

## Wo es steht

| Datei | Inhalt |
|---|---|
| `gbau/gb_bestand_rein.js` | `ARTEN` (Name, Gruppe, Maße, alte Maße, Pflanze), `GROESSEN`, `groesse(art, 0…3)`, Grenzen |
| `gbau/gb_baumart_rein.js` | `LOOK` (Form, Blattbild, Laubfarbe, Rinde, Jahr, Blüte, Frucht, Bildtag), `BAU` (22 eigene Formen; Linde, Pflaume und Schwarzpappel sind Verwandte mit eigener Saat. Die Saaten sind nach Maß gewählt: Keine Seite einer Krone bleibt weit hinter den anderen zurück) |
| `gbau/gb_baumschmuck_rein.js` | Blüten und Früchte einer Krone als ein Netz kleiner Flächen (Kerze, Traube, Dolde, Wolke, Stern, Kugel, Beeren) |
| `gbau/gb_baumart.js` | zeichnet: je Art ein Satz Netze für alle ihre Bäume, nah, mittel, fern |
| `gg/gg_bestand.js` | setzen, Größe, Verbote, „Noch einer“, „Art“, Regaleinträge |

**Das Leitnetz:** Jede Art hat ein Netz, das nie gezeichnet wird und die Plätze ihrer Bäume in Metern hält (Skala: Kronenradius, Höhe, Kronenradius). `BAUMREG.get(idx).inst` zeigt darauf. Wer einen Baum bewegt, versteckt oder wachsen lässt,
tut es dort wie bei jedem anderen; `gb_baumart.js` verteilt die Bäume danach auf die gezeichneten Netze.

**Gespeichert** wird `['neu', id, x, y, art, h, r]` in `site.heute.baum`. V26 kennt nur die sieben Arten von früher und übergeht die anderen ohne Fehler.

## Was es kostet

- Vor dem ersten Baum nichts: keine Form gebaut, kein Netz, kein Zeichenaufruf. Eine Form wächst, wenn ihr erster Baum gesetzt wird (30 bis 130 ms Rechenzeit, eine je Schritt).
- Je Art höchstens sechs Netze, dazu bis zu drei in ihrer Blüte oder mit Früchten. 200 Bäume aus zwölf Arten sind 24 Netze. Kein neuer Shader.

## Wer sie kennt

Das Fenster „Waldgarten“ rechnet sie mit (eine gesetzte Walnuss hemmt, eine Linde nährt Bienen). Sonnenkarte und Berater (Schatten; „unter der Krone der Walnuss – dort wächst wenig“, mit dem Hinweis, was daran umstritten ist), Blütenkalender, Ernte (Birne, Pflaume, Walnuss, Hasel, nur im eigenen Garten), Pflege der Obstbäume.
Nur Bäume im Garten oder bis acht Meter daneben zählen dort mit.

## Prüfen

- Ohne Browser: `viz3/test/nachbau/arten.mjs`, `viz3/test/unit/v27_baumart.test.mjs`, `viz3/test/unit/garten_bestand2.test.mjs`.
- Im Browser: `v27_arten` (`setzen`, `bogen`, `reihe`: jede Art im Januar, Mai, Juni und Oktober), `garten_bestand2`.
- Kartenbilder: aus den Bildern von `v27_arten:bogen` geschnitten (`tools/garten/baum_karten.py ORDNER`, danach `tools/garten/bilder.py --index`): vom Boden aus, vor dem Himmel, im Juni oder in dem Monat, an dem man die Art erkennt
  (Kastanie, Flieder, Weißdorn in Blüte, Spitzahorn, Eberesche, Hartriegel im Herbst). `garten_bilder_rechnen:--art+heutebaum` rechnet sie auch, von oben vor einem Feld (`LOOK[art].tag`); davon stammen heute nur noch Schlehe und Forsythie.
- Die Karten der Beerensträucher, Kletterpflanzen und Wildobst im Regal „Pflanzen“: `tools/garten/obst_karten.mjs` (ohne Browser, siehe `natur-baeume.md`).
