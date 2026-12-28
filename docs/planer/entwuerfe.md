# Fertige Gärten auf jedem Grundstück (Paket I, `viz3/src/grund/entwuerfe/`)

> **Seit V56 (28.12.2026)** steht im Regal eine Vorlagenbibliothek für beide Seiten: `viz3/src/entwurf/entwurf_vorlagen.js`, fünfzehn Gärten, jedes Thema einmal (`docs/features/entwurf.md`; Falko, 28.12. 15:52). Die 19 Gärten unten zeigt das Regal nicht mehr. Neue Themen kommen in jene Liste. Das Recht, die Höhen, die Stufen und das Urteil (`ENTWLAGE`, `ENTWHANG`, `ENTWSTUFEN`, `ENTWPRUEF`) benutzt der Motor weiter, über `entw_motor.js`.

> **In Arbeit:** Wünsche mit Fotos, ein Plan zum Anfassen und ein neues Fenster stehen in [`wuensche.md`](wuensche.md) (Stand, wie man es ausprobiert, was fehlt).

Die 19 Gärten im Regal „Gärten“ (elf „Zum Wohlfühlen“, acht Stile) zeichnete derselbe Generator wie im Garten von Ratscher (`viz3/src/gbau/gb_ideen*.js`). Er kannte nur ein Grundstück. Auf einem Grundstück des Planers (`site.belag` ist da, `grund_ideen.js`) springen diese Module ein, eingehängt über `viz3/planer/naht_entwuerfe.py`; ohne `site.belag` bleibt alles, wie es war.

| Modul | was es tut |
|---|---|
| `entw_lage.js` `ENTWLAGE` | das Grundstück, wie ein Garten es braucht: Belag und Wege von heute, Höhen, welche Tür in den Garten führt, Grenzabstände des Bundeslands (`recht`), Abstand zum Bach (ein Teich ist keiner) |
| `entw_stuecke.js` `ENTWSTUECKE` | Terrasse an der Gartentür (sonst an einer anderen Wand), Hauptweg zum Sitzplatz am Ende, Weg vom Tor, Wege zu allen Türen, Platz am vorhandenen Teich, Bank in der Abendsonne, eigene Stücke für kleine Gärten |
| `entw_hang.js` `ENTWHANG` | am Hang: ebene Flächen unter Plätzen, Hütten, Bänken als Dinge `boden-eben` (Paket K), Böschung oder, wo sie keinen Platz hat, Trockenmauer. Sie stehen immer in `idee.eben` und kommen unter die Dinge des Gartens, sobald der Katalog den Typ kennt |
| `entw_pruef.js` `ENTWPRUEF` | Urteil über einen fertigen Garten: Berater, Haus, Grenze, Baum, Belag, Teich, Wege, Terrasse, Abendsonne, eben, leer |
| `entw_wahl.js` `ENTWWAHL` | zeichnet, urteilt, bessert Kleines aus, fragt sonst den nächsten Startwert (höchstens vier, 6 s); `idee.passt` sagt, was herauskam |
| `entw_worte.js` `ENTWWORTE` | Texte der Karten und der Anfang jedes Gartentextes: nur, was wirklich darin steht |
| `entw_muster.js` `ENTWMUSTER` | fünf erfundene Grundstücke (`ORTE`: reihe, steil, hof, teich, klein) und `zufall(saat)` |

## Ganze Gärten für dieses Grundstück (`viz3/src/entwurf/`)

Im Regal stehen die fünfzehn Vorlagen, für das Grundstück gezeichnet, was am besten passt zuerst: Haus, Türen, Sonne, Hang, Bäume und Wege von heute bestimmen, was wohin kommt, und jede Fläche hat eine Aufgabe. Der Motor kam vom Ratscher-Chat und gehört seit 28.12.2026 dem Planer. Wie er denkt, steht im Skill `gartenentwurf`, wie man ihn ruft und erweitert in `.claude/skills/gartenentwurf/referenz/motor.md`.

| Teil | was es tut |
|---|---|
| `grund/entwuerfe/entw_motor.js` `ENTWMOTOR` | gibt dem Motor, was nur der Planer weiß (`haken`: Grenzrecht des Landes, Klima, Urteil der Berater), macht aus einem Entwurf Dinge für den 3D-Garten (`idee`), rechnet Preis und Stunden (`karte`) und läuft im Arbeiter neben der Seite (`lauf`) |
| `grund/entwurf_ein.js` `ENTEIN` | die Karten der Gruppe „Vorlagen“, der Kopf des Regals, das Fenster „Vorschläge für dein Grundstück“ mit Fragen, Gründen und fertigen Ecken; Wünsche liegen beim Garten (`pav-entwurf-wunsch-v1`) |
| `viz3/planer/naht_entwurf.py` | die Nähte in `gb_ideen`, `gb_entwurf`, `gg_ideen` und im Arbeiter; dazu: Formen weiter als 80 m vom Haus gehen nicht mehr verloren |

- **Urteil:** Jeder Garten geht durch dieselben Berater wie ein selbst geplanter und durch `ENTWPRUEF`. Was sie finden, bessert der Motor vor dem Zeigen aus (`nachsehen`); was bleibt, sind erlaubte Hinweise.
- **Tests:** `planer_vorschlaege_urteil.test.mjs` (Regeln, jede aus einem Fehler entstanden), `planer_vorschlaege.test.mjs` (Karten, Preis, Arbeiter), `planer_schnitt.test.mjs`, `entwurf.test.mjs` (der Motor allein), im Browser `planer_vorschlaege` und `entwurf_fenster`.

## Die 19 Gärten des Generators

Bis V56 standen sie im Regal, jetzt zeichnet sie dort niemand mehr. Die Tests halten den Generator und seine Prüfer am Leben, solange „Bestand darf sich ändern“ ihn braucht.

**Tests**
- `test/unit/planer_entwuerfe.test.mjs`: fünf Grundstücke × 19 Gärten. `…_zufall`: 30 zufällige, je zwei Gärten (`SAATEN=1-30 GAERTEN=19` alle 570). `…_ecke`: Berater an der einspringenden Ecke, 500 Hütten. `…_lage`: was der Generator vom Grundstück erfährt.
- `python3 viz3/test/planer_entwuerfe_kopie.py <Ordner>` schreibt die Quellen mit allen Nähten, damit node sie laden kann.

**Offen**
- Eigene Ideen nach Wunsch („Ein Garten mit …“) gehen noch den alten Weg ohne Urteil und ohne eigene Terrasse.
- `ENTWHANG.mit` ist ein Ersatz für `FORMENREIN.aus` (Paket K); mit K zusammen verglichen: 19 von 19 am steilen Hang. Liegt K in `planer/haupt`, kann das Urteil `FORMENREIN` nehmen.
