# Gärten nach Wünschen: Motor für große Gärten und das neue Fenster

Stand 29.12.2026, 0:07 Uhr, **pausiert auf Wunsch der Person** (Nachricht von 0:02 Uhr). Zweig `claude/project-thread-rhesvj`.

**Auftrag** (28.12., 17:09): In großen Gärten sind die Vorlagen dünn, niemand fragt nach Vorlieben und Nutzung. Gewünscht: erst kurze Fragen, daraus Vorschläge für den ganzen Garten **oder einen Teil davon**, zuerst als **anpassbarer 2D-Plan**, dann **3D**. Höchst einfach, inspirierend, lädt zum Verändern ein. Muss auf jedem Grundstück gehen: klein bis groß, jeder Boden, auch am Hang. „super achte und prüfe auf höchste qualität und sinnhaftigkeite auf allen ebenen“. Laptop 1280 × 631, das Telefon ist gerade nicht wichtig. Keine KI in der Seite.

## Was wo steht

| Stand | was | wohin |
|---|---|---|
| `79909923c` | Motor: große Flächen in Bereiche geteilt und ausgestattet, Hang, Böden, Nässe, Bäche, Prüffeld | steckt im dreizehnten Stand (`planer/v56-probe`), vom Haupt-Faden veröffentlicht |
| danach auf diesem Zweig | Plan verändern (`entwurf_wandel.js`), 31 Wünsche, das neue Fenster | **noch nicht einmischen:** `entwurf_fenster.js` ist neu geschrieben, `grund/entwurf_ein.js` ruft es noch auf die alte Art (kein Foto, kein gespeicherter Plan), Englisch fehlt, die Browser-Tests des alten Fensters passen nicht mehr |

## Neue Teile (`viz3/src/entwurf/`)

| Teil | was es tut |
|---|---|
| `entwurf_wuensche.js` ENTWUNSCH | 31 Wünsche mit Foto, `fuer(L)` nur was hier geht (steil: kein Boule, Kino, Ballspiel), `start(L)` sechs Bündel zum Anfangen, `da(D, id)` erfüllt?, `dazu`/`weg` = was ENTWANDEL für einen Wunsch im schon veränderten Garten tun muss |
| `entwurf_wandel.js` ENTWANDEL | verändert einen fertigen Garten und zeichnet ihn neu: schieben, größer, kleiner, anders, weg, dazu, Bereiche tauschen, Seite ziehen; `darf` sagt vorher warum nicht. Eine Änderung 0,3 bis 1 s |
| `entwurf_halt.js` ENTHALT | hält fest, was die Person bestimmt hat, während der Rest neu gezeichnet wird |
| `entwurf_namen.js` ENTNAMEN | wohin die Namen im Plan kommen |
| `entwurf_tisch.js` ENTTISCH | der Plan zum Anfassen: Bild, Namen, Umriss, Griffe, Leiste, Ziehen mit grüner oder roter Vorschau, Zoom, Tasten |
| `entwurf_tafel.js` ENTTAFEL | das Bedienfeld links (rein, nur HTML), `FOTO` ordnet Angeboten Fotos zu |
| `entwurf_stil.js` ENTSTIL | das Aussehen, nur Farbnamen aus `schoenheit.md` |
| `entwurf_fenster.js` ENTFENSTER | `oeffne({ site, el, T, zeig, plan: {id, form, o}, abstand, darf, gern, licht, nachsehen, art, foto(art, id, wann), vorschlaege({antworten, info}, da({id, url, o})), antworten, info, legen(D), merke({antworten, info, plan}), ohne, offen, zu })`. Zwei Zustände: Wünsche (Fotos, daneben wächst der Plan mit) und Garten (großer Plan, links der gewählte Platz mit „Hier lieber …“, unten die Themen mit eigenen Plänen) |
| `entwurf_ecken.js` `KERN` | kleinste Form einer fertigen Ecke (Größe `g = -1`), damit sie auch in kleine Gärten passt; `entwurf_eckbild.js` dazu neu erzeugen: `node viz3/extra/entwurf/eckbild.mjs` |

Im Wunsch-Zustand zeichnet ein neuer Wunsch dieselbe Fassung neu; nur wenn ein Wunsch dann fehlt, wird ganz gesucht. Wer schon verändert hat, behält seine Änderungen.

## Ausprobieren

- Fenster in einer kleinen eigenen Seite: `bash tools/browser_lock.sh node viz3/extra/entwurf/werkzeug/fenster.mjs a land3000 ruhig bild:1 "klick:[data-e=start][data-id=natur]" ruhig bild:2` (Schritte im Kopf der Datei, Bilder in `$AUS`, sonst `/tmp/entwurf`). Grundstücke: `viz3/extra/entwurf/gelaende.mjs`.
- Mehrere Wünsche zugleich, Ergebnis als Zeile und SVG: `viz3/extra/entwurf/werkzeug/lauf.sh wunsch.mjs a siedlung:feuer,tafel,gemuese`, dann `werkzeug/bogen.cjs` für ein Blatt mit allen.
- Prüffeld des Motors: `node viz3/extra/entwurf/testfeld.mjs --schnell` (alle Schalter in `referenz/motor.md`).
- Einheiten-Tests einzeln, vier zugleich: `viz3/extra/entwurf/werkzeug/einzeln.sh entwurf_wandel` (auch `entwurf_wuensche`, `entwurf`).
- In 3D ansehen: `werkzeug/b3d.py` (braucht einen offenen Browser auf Port 9333 und die gebaute Seite auf 8961).

## Geprüft

- Am letzten Stand grün: `entwurf_wandel` 6 von 6, `entwurf_wuensche` 8 von 8 (acht Grundstücke von 230 bis 3.000 m², drei davon am Hang: Jeder angebotene Wunsch wird wahr; höchstens einer je Grundstück bleibt offen, dann sagt ein Satz warum).
- Am Stand `54d689d25`, also **vor** den letzten Änderungen an `entwurf_bild.js`, `entwurf_namen.js`, `entwurf_wandel.js`: `planer_vorschlaege_urteil` 31 von 31, `entwurf` 10 von 11. Rot ist nur „every sentence is whole“, weil die neuen Sätze noch kein Englisch haben.
- Fenster mit eigenen Augen: Siedlung, 3.000 m², 2.500 m² am 15-Prozent-Hang (dunkel), Stadthof. Kein Seitenfehler, erster Plan nach 0,7 bis 3 s, eine Änderung 0,5 bis 1 s, keine Pause über 0,14 s. Verschieben, Dazustellen, Rückgängig und Wiederholen gehen.

## Was fehlt, in dieser Reihenfolge

1. **Fenster fertig durchprobieren und nachbessern.** Noch nicht angesehen: Etwas aus der Liste auf den Plan ziehen, Bereiche tauschen, Seiten ziehen, Zoom und Schieben, neu laden mit gespeichertem Plan, „Überrasch mich“, ‹ ›, steile Hänge (`hang900-auf30`), sehr groß (`hof50000`), schmale Seite, nicht ruhiges Aussehen. Gesehen, noch zu ändern:
   - Die dunkle Leiste legt sich über Haus und Namen; besser neben oder über den gewählten Platz, wo am wenigsten steht.
   - Ein Griff steht auch an der Grundstücksgrenze, wo sich nichts ziehen lässt.
   - Satz unter der Überschrift bricht um, obwohl Platz ist (`max-width`).
2. **Nur ein Teil des Gartens.** Umschalter „Ganzer Garten | Nur ein Teil“: Vorgarten, hinter dem Haus, neben dem Haus oder selbst einzeichnen. Weg: `site.nur = [Vieleck]`, in ENTLAGE gelten Zellen außerhalb als nicht frei, der Abstand zur Grenze (`dG`) kommt weiter von der echten Grenze; außerhalb bleibt alles wie heute, keine Hecken an der gedachten Linie, Terrasse und Hauptplatz nur, wenn der Teil das Haus berührt.
3. **Einbau in den Planer** (`grund/entwurf_ein.js`, `entw_motor.js`, `viz3/planer/naht_bilder.py`):
   - `foto(art, id, wann)`: thema → `${BASE}gaerten/v-…jpg`, ecke → `GGSZBILD.url(id, wann)`, wunsch → `${BASE}gaerten/w-…jpg`, `''` ohne `GGORT.FOTOS`; passende Ersetzung in `naht_bilder.py`.
   - `vorschlaege` aus dem Arbeiter (`GBENTWURF.vorschlaege`); `karte()` in `entw_motor.js` gibt dafür zusätzlich `o: D.o` mit.
   - `plan` im selben Eintrag speichern (`pav-entwurf-wunsch-v1`, das Zusatzfeld ist erlaubt) und beim Öffnen wieder geben; „Plan ändern“ im Regal, wenn ein veränderter Garten liegt. `legen(D)` bleibt.
   - Die zwei CSS-Zeilen `.entw{…}` und `.entw-kopf h2{…}` im Fenster und die Zeile bei „wege:“ in `_dinge` müssen wörtlich stehen bleiben, daran hängen andere Teile. Größere Änderungen an `entwurf_ein.js` vorher dem Haupt-Faden sagen.
4. **Vier Fotos** fehlen: `w-gewaechs`, `w-huehner`, `w-schafe`, `w-acker` (Tag und Abend, aus dem großen Testgarten in 3D). Bis dahin zeigt die Kachel die Zeichnung der Ecke; im Test stehen sie unter `OHNE`.
5. **Englisch** für alle neuen Sätze (`viz3/extra/entwurf/englisch.json` und die Tabellen des Planers, `docs/planer/englisch.md`).
6. **Tests:** `viz3/test/entwurf_fenster.py`, `planer_vorschlaege.py`, `natur_entwurf.py` kennen noch das alte Fenster; `planer_ruhig` nach dem Aufräumen in `ruhig.css`; Eintrag in `viz3/src/grund/pruefer/alles_liste.js`; dann `bash tools/check.sh`.
7. **Wissen** in den Skill `gartenentwurf`: Wünsche, wie ein Garten verändert wird, die Maße der Gäste (`raeume.md`: ebene Fläche 5 × 4 / 7 × 4,6 / 8,5 × 5 m, Weg 1,20 m, höchstens 22 m bis zur Küchentür und 35 m bis zur Toilette, 3,4 m um das Feuer frei, Grill nicht im Südwesten der Sitze).

## Kleine offene Punkte des Motors

- Zu nah an der Grenze: Werkstatt, Gewächshaus, Holzlager 1,4 bis 2,9 m auf einigen Grundstücken; Sauna 2,4 m und Baumhaus 1,56 m (`hang5000-ab35`, Familiengarten), dessen Veranda nach Norden sieht. Laubhaufen über der Grenze (`hang5000-auf25`, Landhaus).
- Bach: einzelne Dinge 4,9 bis 8,2 m entfernt (`bach`, `tal7600`, Selbstversorger).
- Steil: Mauern 1,6 bis 2,2 m und 100 bis 118 m³ Erde auf `hang800-ab45` und `hang900-auf30`; Terrasse dort 34 cm schief, Deck 49 cm schief (`hang2500-ab15`, Rosengarten, nass).
- Sehr groß (`hof50000`): Lücken von 40 bis 45 m, nur 26 Plätze, 12 s für drei Zeichnungen, Spielrasen und Küchengarten 64 bis 100 m vom Haus.
- Wege, die im Gras enden (`hof50000`, `ohne-haus1200`), zwei gleichlaufende Wege, wenn ein Feuerplatz neben einem Weg dazukommt (`sued`, Modern), wurmige Hecken in weichen Gärten, Namen auf den Zeichnungen der Ecken.
- In 3D noch nicht angesehen: ein Garten am Hang nach den letzten Änderungen, das Deck der Sauna, eine Ecke in kleinster Form.
