# Beete, Wiesen, Hügel, Teich, Plätze in freier Form (`feat/natur-flaechen`)

Hilfs-Agent `flaechen` des Straßen-Chats, Nacht 22./23.12.2026 (gemeinsamer Auftrag `docs/plans/auftraege/natur-gemeinsam.md`). Falko, 22.12., 22:54:
„alles ist sehr gerade, eckig, kantig, rechtwinklig … Rundungen … auch die sonstigen Teile wie Beete, Blumenwiesen und so weiter“.

## Was neu ist

Alle sechs Sorten haben einen Umriss, den man mit der Hand zeichnet (Werkzeug von `wege`), oder stehen mit einem Doppelklick fertig da.

- **Blumenbeet** (`beet-frei`) mit sieben Bepflanzungen: Stauden, Präriebeet, Schatten, Kräuter, Steingarten, Gemüse, leer. Hohes steht in der Mitte, Niedriges am Rand,
  jede Art in Gruppen von 3, 5, 7, die ineinander laufen; am Rand hängen Polster und Stauden über. Der Boden ist lockere Erde mit Mulch, der mal dick, mal dünn liegt, mit
  Krümeln und Laub vom letzten Jahr, in der Mitte leicht gewölbt. Im Steingarten liegen Findlinge bis einen Meter im Splitt.
- **Blumenwiese** (`wiese-frei`): bunt, Margeriten, Mohn und Kornblume, hohes Gras. Margerite, Kornblume, Klatschmohn, Schafgarbe, Glockenblume, Klee sind einzelne kleine
  Modelle auf dünnen Halmen; am Rand laufen Halme bis 40 cm in den Rasen hinein, eine Kante sieht man nicht.
- **Sanfter Hügel** (`huegel-frei`) mit Rasen, Blumenwiese oder Stauden: der Boden selbst hebt sich. Man geht hinauf, eine Bank steht darauf, ein Weg läuft darüber.
- **Naturteich** (`teich-frei`): natürlich, Kiesufer, wild. Wirklich in den Boden gegraben, das Wasser liegt eine Handbreit unter dem Rasen. Das Ufer wechselt: vorn ein flacher
  Strand aus Kies (Ausstieg für Igel), dann Feldsteine, Stauden, hinten Schilf und Rohrkolben; Sumpfzone, Flachwasser, tiefe Stelle mit Seerosen. Wer hineingeht, watet.
- **Platz** (`platz-frei`): Naturstein (gebrochene Platten, dem Bogen angepasst, Thymian in den Fugen), Kies, Splitt, Holzdeck mit im Bogen gesägten Dielen.
- **Rasen** (`rasen-frei`): gemähte Fläche in der hohen Wiese, auf Wunsch mit Stahlkante.
- **Durchs Jahr:** Austrieb, Blüte, Samenstände, braunes Laub, stehende Gräser im Winter, kahle Erde im Januar; die Seerosen kommen im Mai und gehen im Oktober.
- **Liste und Berater:** Stückzahl der Stauden, Kubikmeter Mulch, Kompost, Splitt, Hügelerde, Aushub, Quadratmeter Teichfolie; Worte des Beraters zu Größe, Gefälle, Ufer.

## Entscheidungen

- **Niemand pflanzt tausend Quadratmeter dicht.** Ab etwa 60 m² werden die Gruppen größer und stehen weiter, dazwischen sieht man Mulch. Höchstens etwa 460 Pflanzen in den
  Gruppen, dazu Rand und einzelne.
- **Beim Ziehen eine Skizze:** Umriss, Boden, wenige Pflanzen (`o.skizze`, wird nie gespeichert). Beim Loslassen steht das volle Beet.
- **Gemüse steht in Reihen, die dem Rand folgen**, nicht in geraden Zeilen.
- Im Steingarten bleibt die Hälfte der Fläche Splitt.

## Technik

| Datei | Was |
|---|---|
| `gbau/gb_flaeche.js` (`GBFLAECHE`, rein) | die sechs Sorten, ihre Karten, Boden, Mulch, Krümel, Altlaub, Worte des Beraters |
| `gbau/gb_pflanzung.js` (`GBPFLANZUNG`, rein) | was wo steht: Rollen, Gruppen, Rand, Streupflanzen, Findlinge; Gemüsereihen; Wiesen |
| `gbau/gb_bausatz.js` (`GBBAUSATZ`, rein) | jede Art in acht Fassungen je Tag einmal gebaut, dann nur gedreht, vergrößert, hingesetzt |
| `gbau/gb_wiese_3d.js` (`GBWIESE3D`) | daraus Geometrie; legt Pflanze für Pflanze auf den Boden (eine Frage an den Boden je Pflanze) |
| `gbau/gb_huegel.js`, `gb_huegel_3d.js` | Höhen des Hügels auf einem Gitter; seine Haut trägt das Material des Gartenbodens; `KERN.ground` Stufe 12 |
| `gbau/gb_teich.js`, `gb_teich_3d.js` | Tiefen, Ufer, Steine, Seerosen; Zeichnen vor dem Boden; `KERN.ground` Stufe 14 |
| `gbau/gb_flaeche_platz.js` (`GBFLPLATZ`, rein) | Platten, Kies, Splitt, Deck, Rasen |

- **Der Teich liegt unter einem geschlossenen Boden.** Darum wird er vor dem Boden gezeichnet (`renderOrder` −7 bis −5: Grund, Steine, Wasser, Pflanzen), danach ein unsichtbarer
  Deckel, der nur Tiefe schreibt (−4). Der Boden kommt später, liegt hinter dem Deckel und bleibt dort weg. Kein Loch im Boden, kein Eingriff in seinen Shader. Das Wasser
  mischt sich im undurchsichtigen Durchgang selbst mit dem Grund (`CustomBlending`), Farbe und Deckung stehen an jeder Ecke.
- **`KERN.ground(x, y, -100)`** (so fragen die Halme des Rasens) bekommt die Höhe ohne Teich, sonst ständen Halme im Becken.
- **`GBFORM.abstand`** rechnet fünfmal so schnell und auf die letzte Stelle gleich wie vorher (304 000 Vergleiche) – Gärten aus einer Saatzahl bleiben dieselben. Neu:
  `GBFORM.feld(P, q)` für viele Fragen an einen Umriss.

## Kosten

Bauen im Rechner, ein Aufruf mit Geometrie (überlasteter Chat-Rechner; auf dem ruhigen Rechner des Leads etwa 0,4-mal so lang):

| | vorher | jetzt | beim Ziehen |
|---|---|---|---|
| Beet 5,2 × 2,8 m | – | 45 ms | 20 ms |
| Beet 12 × 8 m | 2 548 ms | 143 bis 267 ms | 22 ms |
| Beet 40 × 40 m | 28 000 ms | 291 bis 556 ms | 77 ms |
| Wiese 12 × 8 m | 299 ms | 52 ms | 33 ms |
| Teich 12 × 7 m | – | 132 ms | 101 ms |

Beim Zeichnen: ein Beet hat etwa 60 000 Dreiecke in vier bis sechs Aufrufen, ein Teich in höchstens neun; alle Pflanzen teilen sich ein Material.

## Tests

- `viz3/test/unit/natur_flaechen.test.mjs` (14): Umriss, Gruppen, Abstände, Jahr, Hügel, Teich, Platten, Obergrenzen, Zeit.
- `viz3/test/natur_flaechen.py`: `natur_flaechen` (Beet, Wiese, Maus), `:jahr`, `:teich`, `:huegel+platz`; `natur_flaechen_bilder` rechnet die Bilder der Karten auf GitHub.
- **Geändert:** `gbau.test.mjs` – ein gegrabener Teich darf tiefer als 0,7 m sein (80 cm und mehr, damit Frösche und Molche überwintern). `garten_listen.test.mjs` – „Jahr und
  Zustand bleiben“ vergleicht dasselbe `f`, weil eine freie Form ihre Größe aus dem Umriss nimmt. `garten_bilder.test.mjs` – zählt die Karten der freien Sorten mit.

## Für den Lead

- `gb_3d.js`: in `geoOf` steht meine Zeile für `gruen` und `bausatz` vor der alten für `GBGRUEN3D`; die alte ist dadurch ohne Wirkung und bleibt nur stehen, damit `stauden`
  ohne Konflikt dazukommt. Nach beiden Zweigen kann sie weg. Bleibt ein Teil `t: 'gruen'` übrig, das `GBKARTEN.teile` von `stauden` nicht kennt, zeichnet meine Zeile es.
- Wiesen und Teichpflanzen sind Teile `t: 'bausatz'` und bleiben bei mir; Beete sind `t: 'gruen'` und gehen an `stauden`.
- `gg_zeichnen.js`: eine Zeile in `folge()` setzt `skizze: true`.
- Einfache Fassungen fehlender Arten (Farn, Funkie, Astilbe, Iris, Schilf …) stehen in `gb_pflanzung.js` und `gb_teich.js` unter `EIGEN` und gelten nur, solange
  `gb_gruen_arten.js` die Art nicht kennt.
