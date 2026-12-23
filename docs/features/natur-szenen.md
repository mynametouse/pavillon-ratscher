# natur-szenen: fertige Ecken mit einem Klick

Falko, 23.12.2026: „ich finde noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht, also auch Beleuchtung … alles was sozusagen
gemütlich macht … so, dass man sich einfach grundsätzlich wohlfühlen kann in dem Garten“.

## Was neu ist

- **Bibliothek, Regal „Ecken“:** 24 fertige Plätze in fünf Gruppen. Jeder hat zwei Bilder (Tag und Abend), einen Satz, wofür er gut ist, einen ungefähren
  Preis, den Aufwand und den schönsten Platz dafür auf diesem Grundstück.
  - *Am Feuer und bei Licht:* Feuerplatz mit Baumstämmen, Laternenweg, Kerzentisch für zwei, Wintergemütlichkeit, Sternguckerplatz
  - *Zum Ausruhen:* Leseecke unter dem Apfelbaum, Hängematten-Hain, Bank für den Sonnenuntergang, Bank am Bach, Regenplatz unter dem Vordach
  - *Am Tisch:* Frühstücksplatz in der Morgensonne, Kaffeetafel mit Blumensträußen, Picknick auf der Wiese, Grillabend mit Freunden, Südliche Ecke
  - *Blühend und nützlich:* Kräuterspirale mit Bank, Rosenbogen mit Tor, Trockenmauer mit Sitznische, Teich mit Steg, Bienenplatz, schöne Kompostecke
  - *Spielen und werken:* Kinderecke mit Sandkasten und Tipi, Musikecke, Werkbank im Freien
  - Dazu vier weitere, sobald ihr Thema in der Seite steckt (`braucht` im Rezept, sonst fehlt die Karte): Kinoabend unter Sternen, Schäferwagen am Feuer, Boule
    unter Lichtern, Spielplatz am Bach.
- **Setzen:** Karte wählen, die Ecke folgt der Maus so, wie sie stehen wird. Sie dreht sich von selbst zur Abendsonne, zur Morgensonne, zum weitesten Blick, zum
  Bach oder mit dem Rücken an die Wand, weicht Häusern und Bäumen aus und sagt in einem Satz, ob es passt. Ein Klick setzt alles, ein „Rückgängig“ nimmt alles
  zurück. Danach sind es einzelne Dinge wie jedes andere.
- **Drei Größen** (klein, mittel, groß) und **„Andere Mischung“** (Taste X): Pflanzen, Beläge und Kleinigkeiten neu gewürfelt. Beides geht auch noch nach dem Setzen.
- **„Dort zeigen“** führt zu den drei besten Plätzen, **„Am Abend ansehen“** stellt die Uhr auf die Dämmerung und zündet alle Lichter an.
- **Winterecke:** Der Satz „Im Winter am schönsten“ mit dem Knopf „Im Dezember ansehen“ zeigt sie am 18. Dezember in der Dämmerung, mit Schnee und Lichtern. „Zurück
  zum Juni“ stellt Tag, Uhr und Wetter wieder her. Ihre Kartenbilder entstehen im Dezember.
- **Pflanzen, die hier wachsen:** An den besten Plätzen melden Bau- und Pflanzenberater keine Warnung. Der Boden ist Auenlehm am Bach, darum stehen Lavendel und Rosmarin
  nur im Topf; am Bach wachsen Minze, Bärlauch und Beinwell. Keine Eibe, kein Pfaffenhütchen: beide sind für Ziegen giftig. Sträucher halten Abstand zu Hauswänden.
- **29 neue einzelne Dinge** auf dem Regal „Einrichtung“, die sonst niemand hatte: Tipi, drei Bienenstöcke, Smoker, Kräuterspirale, Fernrohr, rote Sternenlampe,
  Gitarre, Notenständer, alte Gartenbank, Hackklotz mit Axt, Holzklotz als Tisch, Hobelbank, Bretterstapel, Fichte mit Lichtern, Wimpelkette, Sandspielzeug,
  Schaffell, Wolldecke, Decke im Gras, drei Sitzkissen, aufgeschlagenes Buch, Wein, Frühstück, Brotzeit, Erntekorb.
- **Ketten und Lampions** hängen von Pfosten zu Pfosten, an der Hauswand oder am Baum (der Typ „Lichterkette“ von natur-aussen): im V über dem Tisch für zwei, quer
  über der Kaffeetafel, von der Wand über die südliche Ecke; über der Leseecke hängen Laternen in der Krone. Ecken an einer Hauswand bringen ihre Wandlaterne mit.
- **Man geht hindurch:** Lichterkette, Wimpelkette, Lichterbogen und Rosenbogen sperrten bisher als ganzer Kasten den Weg. Jetzt sind nur ihre Pfosten fest, und
  ein Tor im Rosenbogen ist keine Überschneidung mehr.

## Technik

| Datei | Inhalt |
|---|---|
| `gbau/gb_szenen_daten.js` (GBSZDATEN) | die 24 + 4 Rezepte, reine Daten und Regeln; jedes Ding mit Ersatz, falls es fehlt |
| `gbau/gb_szenen.js` (GBSZENEN) | Baukasten der Rezepte, Entflechten, Drehen, Ankern (Baum, Wand, Bach), beste Plätze, Preis und Arbeit – rein, ohne Browser |
| `gg/gg_szenen_dinge.js` (GGSZDINGE) | die 29 eigenen Dinge, mit dem Baukasten von natur-aussen gebaut; `FEST`: wo ein Ding mit Durchgang wirklich fest ist |
| `gg/gg_szenen_bild.js` (GGSZBILD) | Kartenbilder oder, solange keins da ist, eine Zeichnung von oben |
| `gg/gg_szenen.js` (GGSZENEN) | Regal, Vorschau am Zeiger, Setzen, Tasten, Abend, „Darauf … Wegnehmen“ an gedeckten Tischen |
| `extra/natur-szenen/dist/gbau/szenen/` | die Kartenbilder (`<id>-tag.jpg`, `<id>-abend.jpg`, 480 × 288) |

- Jede Ecke ist aus Nummer, Größe und Mischung immer gleich berechnet (eigener Zufall mit festem Start).
- Die Vorschau nimmt die Geometrien und Materialien, die ohnehin geladen sind; Flächen liegen als durchscheinende Blätter, Pflanzen als weiche Körper.
- Kissen, Decken und Geschirr liegen auf gemessenen Sitz- und Tischhöhen (Tabellen `SITZ`, `OBEN`; der Einheitentest misst nach).
- **Ausgangspunkt ist der Garten von heute** (Bauphase 0): Wo später der Pavillon stehen könnte, steht im Umfeld der Ecken die alte Garage (`heutig()` in
  `gg_szenen.js`). Kein Rezept, kein Platzvorschlag und keine Ortsangabe braucht den Pavillon.
- Anlehnen geht nur an echte Wände: die gemessenen Hauswände (`GBANBAU.hosts`), geplante Häuser und die drei geschlossenen Seiten der alten Garage. Der
  Regenplatz sucht nur Wände, an denen das Vordach andocken kann (`dock`), die südliche Ecke eine Wand in der Sonne (`wandHin`).
- Sträucher zählen mit (`U.straeucher`): die Hecke am Zaun und die Büsche am Bachufer (`BAUMLISTE` in `garden/trees.js`) und was von selbst gewachsen ist (`BWKARTE`). Gepflanzten
  weicht eine Ecke aus, wilde verschwinden unter ihr, und kein vorgeschlagener Platz schaut in einen Busch (`zugestellt`).
- Findet das Vordach seinen Platz an der Wand (unter der Traufe, auf dem Dach oder frei davor), geht die ganze Ecke mit (`andocken()` in `gg_szenen.js`). Vorher rückte
  nur das Dach, und seine hintere Pfostenreihe stand vor der Bank. Bis 3,3 m Breite hat es vorn nur zwei Eckpfosten.
- Lichter kommen von natur-aussen (`GGABEND`), hier entsteht kein eigenes Punktlicht und kein neues Shader-Programm.

### Kleine Haken in gemeinsamen Dateien (alle mit `natur-szenen` markiert)

- `gg/gg_bibliothek.js`: das Regal „Ecken“ zeigt zuerst die 24 Karten, darunter die bisherigen Vorlagen als „Größere Anlagen mit Bauten“.
- `gg/gg_griff.js`: solange eine Ecke am Zeiger hängt, gehört ihr der Klick.
- `gbau/gb_regeln.js`: unter Vordach und Pergola, in Bögen und unter Ketten darf etwas stehen; die Rundbank darf ihren Baum in der Mitte haben.
- `gbau/gb_regeln.js`, Bach: Lose Dinge (Bank, Laterne, Tablett) im Gewässerrandstreifen ergeben zusammen einen Hinweis „vor Hochwasser wegräumen“ statt je einer Warnung wie
  ein Gebäude. Verboten ist dort, was auf Dauer liegt und fortgeschwemmt werden kann (WHG § 38 Abs. 4). Für Bauten bleibt die Warnung.
- `gbau/gb_bau.js`: Der Kompost ist ein Haufen aus Laub, Erde, Schnittgut und Küchenresten, der Kürbis rankt an seinem Rand (gilt für jeden Kompost im Katalog).
- `garden/holzhaus.js`: Die zwei Querleisten des Solarmoduls aus Bauphase 1 bekommen dessen Bauphase. Ohne sie hingen sie heute neben dem Holzhaus in der Luft.
- `gbau/gb_innen.js`: `d.fest` begrenzt die Hindernisse eines Dings; der Preis eines gedeckten Tischs zählt alles darauf.
- `gbau/gb_weg.js`: „Gemähter Pfad“ ab 1,8 m Breite ist ein gemähter Platz ohne Trittspur (kurzer Rasen unter Hängematte, Tafel, Decke).
- `modules.txt`: `gb_projekte.js` steht jetzt direkt hinter `gb_liste.js` (es braucht nur diese beiden und wird früher gebraucht).

## Kosten

Gemessen am echten Ort, Stufe „mittel“, jede Ecke in mittlerer Größe, dasselbe Bild mit und ohne sie (Lauf 51229845399, alle 24, vor den letzten Änderungen):

| | Zeichenaufrufe | Dreiecke | Schattenaufrufe | neue Programme |
|---|---|---|---|---|
| kleinster Wert (Picknick / Werkbank / Kompostecke) | 27 | 35 000 | 22 | 0 |
| größter Wert (Winter / Rosenbogen / Winter) | 70 | 142 000 | 68 | 0 |
| Garten ohne Ecke zum Vergleich | 294–569 | 1,3–2,1 Mio. | 104–168 | – |

Die Vorschau am Zeiger braucht 57 ms für Aufstellen und Einpassen auf GitHubs langsamem Rechner und kein neues Programm. Kartenbilder: zwei je Ecke, je höchstens
38 kB, erst geladen, wenn das Regal offen ist.

## Gesehen

Lauf 51239308933 (Stand f255241c in V23b): `natur_szenen` 32/32, `:1`, `:2` und `:karten` je 3/3. Alle 120 Bilder und die 48 Karten angesehen: Regenplatz mit freier Sicht, Bänke am
Bach frei, Komposthaufen, flache Karodecke, dichte Kräuterspirale, Winterecke im Schnee, kein Halm durch Decke, Kies und Platten. Die Karten im Regal stammen aus diesem Lauf.

## Noch offen

- **Im Browser noch nicht gesehen:** die Platzsuche mit Sträuchern (danach gebaut, Unit-Tests grün) und die vier zusätzlichen Ecken, die erst mit ihren Themen erscheinen. Ihre
  Karten zeigen bis dahin eine Zeichnung von oben: nach dem Lauf die Bilder aus `natur_szenen/karten/` in `extra/natur-szenen/dist/gbau/szenen/` legen und die Kennungen in `DA`
  (`gg/gg_szenen_bild.js`) eintragen.
- **Bibliotheksbilder einzelner Dinge** sind veraltet, weil sich die Dinge geändert haben: Tipi, Buch, Wiesendecke, Hackklotz, Kräuterspirale, Brotzeit und der Kompost. Die Zeile
  `natur_aussen_bilder:--nur+…` in `extra/natur-szenen/tests.txt` rechnet sie neu; danach nach `extra/garten-bilder/` kopieren und die Zeile streichen.

## Tests

- `viz3/test/unit/natur_szenen.test.mjs`: jede Ecke in drei Größen ohne Überschneidung, alle Dinge vorhanden, Preis plausibel, Drehen, Ausweichen, beste Plätze, Bilder und
  Zeichnungen; an den besten Plätzen keine Warnung beider Berater; Pflanzen passen zum Boden und halten Abstand zur Wand; kein Pfosten in der Sicht eines Sitzes.
- `viz3/test/unit/natur_szenen_dinge.test.mjs`: die 29 Dinge (Maße, Dreiecke, Stand auf dem Boden), Durchgänge, Kissen auf Sitzhöhe.
- `viz3/test/natur_szenen.py`: mit der Maus vom Regal bis zum „Rückgängig“, Abend, Dezember und zurück, kein Wildwuchs im nächsten Bild nach dem Setzen (sobald
  `BWKARTE.dingAt` da ist), jede Ecke in jeder Größe am echten Ort; `:1` und `:2` Bilder, `:karten` Kartenbilder. Ein einfarbiges Bild ist ein Fehler, und vor jeder
  Aufnahme ist die Bewuchskarte fertig gerechnet.

## Für den Lead

- Reihenfolge: zuerst `feat/natur-aussen`, dann `feat/natur-szenen` (der Zweig enthält aussen bereits).
- Was aussen an Größen ändert, fragen die Rezepte selbst ab (`K.breit`); neue Dinge von dort werden benutzt, sobald ihr Name in einem Rezept steht.
