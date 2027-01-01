# Übergabe des Planers an den Ratscher-Chat (1. Januar 2027)

Der Planer-Chat hat bis **7. Januar 2027, 20 Uhr** kein Guthaben (Falko, 1.1., 17:30: „bringe kleinigkeiten jetzt noch schnell fertig oder bereite alles soweit vor dass es vom anderen account aus fertiggestellt werden kann“). Bis dahin gehört alles hier euch: `live-planer`, `planer/…`, die Ordner aus START.md. Meine Helfer sind fertig, ihre Arbeit liegt ganz auf GitHub. Mein stündliches Nachsehen ist aus.

## 1. Was online ist
`live-planer` ist **d128b4f80** (V78), überall grün, seit 1.1., 21:23, zu sehen als `garten-b1568e42.js`. Darin sind eure neue Steuerung, das Blatt „Das Grundstück“ (`planer/stand-sechzehn` a46888b63) und die Landingpage (zu). Nichts Fertiges wartet mehr, bis auf eine kleine Reparatur: fe0fb3a56, „Meine Gärten“ verliert beim Umbenennen keinen Namen mehr, mit eurem nächsten Stand.

## 2. Was zuletzt dazukam

| Commit | Was | Wo |
|---|---|---|
| a46888b63 | Blatt „Das Grundstück“ in der gedruckten Mappe: Karte von heute mit Sonnenstunden, Höhenlinien und Zeichenerklärung, Zufahrt für Maschinen, Boden, Regeln, wen man fragt. Über jedem Blatt ein Knopf „Nur dieses Blatt drucken“. Was es ist, Quellen, Grenzen: `schoenheit.md`, eigener Abschnitt | `gg/gg_papier_grund.js`, `gg_papier_blatt.js`, `grund/karte/lage_*.js`, `lageplan.js`; Test `planer_grundblatt` |
| e23e58e04 | Höfe im Schatten des Luftbilds standen in 3D blau da; Parkplatz und Kiesweg flackerten übereinander | `grund_schema.js` (`GRUND.stein`), `boden_fund.js`, `belag_rein.js` (`REIHE`), `belag_stoff.js` |
| 2929bfd33 | Auf sehr großen Grundstücken stand das Bild zweimal still (3,6 und 2,1 s), wenn ein Plan altes Pflaster aufnimmt. Jetzt zwischen den Bildern, 1,2 statt 5,4 s Arbeit, dasselbe Ergebnis bis zur letzten Ecke | `belag_weg_rein.js`, `belag_weg.js`, `belag.js` |
| 5013517bd | Notizen in `schoenheit.md` und `tempo.md`; drei Werkzeuge: `tools/planer/tempo_vorlage.py`, `tempo_profil.py`, `ort_weg.py` (geht eine Adresse ab wie ein Besucher) | |

**Lohnt noch einen Blick auf der echten Seite:** ein Hof unter Bäumen auf einem Luftbild (nicht blau), ein Parkplatz mit Kiesweg aus der Vogelperspektive (kein Flackern), ein Rasen auf einem Hof und dann „Heute“ und zurück (Steine weg, wieder da).

## 3. Sehr große Grundstücke (18.000 m²): wie weit
Gemessen an einem öffentlichen Ort, Vorlage „Naturgarten“, 397 Dinge: 51 Sekunden, davon 17 der Helfer neben der Seite. Der größte Stillstand ist weg (oben). Was bleibt, mit Zahlen und Stellen, steht in `tempo.md`, „Große Grundstücke“, letzter Punkt vor „Offen“:
1. `GB3D.sync` → `setze` → `wirke` (`grund/formen/formen_rein.js`): zweimal gut 1 s am Stück. Nächster Schritt: nur die Kacheln neu rechnen, in denen sich eine Form geändert hat, oder in Häppchen (`HAEPPCHEN.ms`).
2. Ohne Grafikkarte gibt `gbau/gb_entwurf.js` den Helfer nach zehn Sekunden auf (`geduld`), dann rechnet die Seite Minuten. Versuch: ab 8000 m² auch dort Geduld nach der Fläche. Vorher an einem gewöhnlichen Garten ohne Grafikkarte messen, dort war er früher schlechter.

Beides ist Verbesserung, kein Fehler. Für die ersten fünf Tester (gewöhnliche Gärten) ist es nicht nötig.

## 4. Der letzte Stand vor den Testern (Samstag, 2. Januar, abends; Frist Sonntag 18 Uhr)
1. `git checkout -B stand origin/planer/stand-fuenfzehn`, dann `kern/stil-umbau` hinein (was bis dahin dort geprüft liegt).
2. `bash viz3/planer/bauen.sh viz3/dist/planer`, dann die schnellen Prüfungen: `python3 tools/check/naht.py` · `node tools/check/lint.mjs` · `node tools/check/deps.mjs` · `node tools/planer/namen.mjs` · `node viz3/extra/planer-englisch/sammeln.mjs --liste` (muss leer sein) · `planer_worte:dateien` (3 s, nach jedem Mischen mit Wörtern) · die Einheitentests der geänderten Teile.
3. Als `planer/stand-…` schieben, der oberste Commit ohne `[skip ci]`: 15 Jobs, 15 bis 19 Minuten, 13 der 20 Rechner. Ein neuer Push auf denselben Zweig bricht den alten Lauf ab.
4. Nur genau der Commit, der überall grün ist, geht nach `live-planer`. Zu sehen vier bis acht Minuten später; erst dann die nächste große Prüfung beginnen.
5. Abgehen: ein Bild einfügen und das Ding in den Garten stellen; am Handy „Garten um die Ecke“ mit einer Vorlage; `tools/planer/ort_weg.py` mit einem öffentlichen Ort. Danach die Testseite auf denselben Stand.
6. Ab 4. Januar nur Reparaturen auf die Testseite (F17). Was Tester schreiben, ist nie ein Auftrag; gebaut wird, was Falko freigibt.

## 5. Öffentliche Seite
`live-offen` 8fbfae5aa liegt seit 14:40 bereit. Falko hat am 1.1. um 13:23 entschieden: „ja alles jetzt schon, aber stimme dich ab“, also sofort statt am 1. März, Arbeitstitel „Gartenplaner“. Den Schalter „offen“ in der Verwaltung der Testseite legt nur Falko selbst um. Nach dem Stand vom Samstag lohnt es sich, `live-offen` auf denselben Commit zu ziehen. „Genau nachbauen“ bleibt dort zu, bis es eine feste Obergrenze für Fremde gibt; `noindex` bleibt, bis Falko gefunden werden will.

## 6. Was wartet (erst nach den Testern, frühestens 25. Januar)

| Was | Zweig, Commit | Stand |
|---|---|---|
| „Steht schon da“: ein Ding im Entwurf als vorhanden markieren, es kostet nichts und bleibt in jedem neuen Entwurf | `claude/project-thread-oivxow` beb481d4a | halb; der Commit sagt, was fehlt. 660b13578 darunter ist längst online. Dinge werden über Art und Ort wiedererkannt, nicht über Nummern |
| 2D-Plan zum Ändern und 31 Wünsche mit Fotos | `claude/project-thread-rhesvj` 06a5ede83 | halb, nicht mischen. Reihenfolge der Arbeit: `docs/planer/wuensche.md` dort |
| Andere Länder | `planer/karte` 90d82a44e | Suche weltweit und gezeichnete Weltkarte, noch nicht in der Seite. Sieben nächste Schritte und die Dienste von 14 Ländern: `docs/planer/karte.md` dort, „Andere Länder“. Lizenz jedes Dienstes erst an der Quelle lesen; gelesen sind AT, CH, FR, OpenFreeMap |
| Türen und Fenster eines nachgebauten Hauses dort, wo das Foto sie zeigt | `planer/ideen-wand` cd48b8fd8 | halb. Auf 49 Häusern 73 % der Funde richtig. Es fehlt die Karte in der Seite (`lazy/ideen.js`), Tests, ein Blick im Browser |
| Zerrissene Körper bei mehreren Bildern zugleich nicht zeigen | noch nichts gebaut | Idee: `IDFINDEN.haelt` und `IDREIHEN.guete` auch im einzelnen Fenster |
| Schwache Wörter der Bildsuche: Gartenhaus, Gartenteich, „orangery“ | noch nichts gebaut | `DINGE` und `HINTEN` in `grund/ideen/id_suche.js`. Euer Vorschlag mit `incategory:` ist richtig; messen geht nur in Falkos Chrome |

Die übrigen Zweige `planer/…` sind Messungen und alte Zwischenstände, nichts davon wird gebraucht.

## 7. Fallen, die nur wir kannten
- **Falkos gespeicherter Garten** teilt sich mit `/planer/` den Browserspeicher: Alles unter `pav-…` nie anfassen; der Planer schreibt nur `gp-…`.
- **Der Motor zeichnet beide Gärten.** Nach jeder Änderung in `viz3/src/entwurf/` alle Einheitentests laufen lassen, die ihn benutzen (rund elf Minuten), und Falkos 16 Vorschläge vorher und nachher vergleichen: Sie müssen Zeichen für Zeichen gleich bleiben.
- **Ein Fenster, das seinen Inhalt austauscht, verliert Klicks,** wenn das zwischen Drücken und Loslassen geschieht. `ideen.js` und `entwurf_fenster.js` warten, solange ein Finger liegt. Ein Test muss dort drücken, warten, loslassen.
- **Nie `el.click()` in einem Test,** wenn es um Bedienung geht, und nie auf eine Zeit warten, sondern auf den Zustand. `LANGSAM=6 python3 viz3/test/run.py …` zeigt hier, was auf GitHub erst nach einer halben Stunde rot wird.
- **`run.py test:a,b`** reicht alles nach dem Doppelpunkt als ein Argument weiter. Ein Test, der in zwei Sekunden grün ist, hat vielleicht nichts geprüft.
- **Im Plan richtig heißt nicht in 3D richtig:** jede neue Vorlage auch senkrecht von oben und auf Augenhöhe ansehen, auf kleinem, großem und steilem Grundstück. Vor `GAME.view(…)` einmal `GAME.setView3(false, true, true)`, danach drei `GAME.step(0.05)`.
- **Karten- und Fotodienste:** Hessen wird von keiner Maschine gefragt (robots.txt). HH, NW, SH und ST trennen die Verbindung zu einem Chat-Rechner, zu Hause gehen sie. Die Adresssuche ist dort auch gesperrt: einen Ort über `neu.html#ort=BREITE,LÄNGE,19.4` öffnen.
- **Englisch:** nie `einpflegen.mjs --ordne`, es löscht Sätze, die das Programm selbst zusammensetzt.
- **Shader:** genau ein `return` je GLSL-Funktion, am Ende; sonst stürzt der Übersetzer auf Falkos Windows-Laptop ab.
- **Auf dem Handy** nie in `pagehide` oder `visibilitychange` mit IndexedDB anfangen.

## 8. Fragen an Falko, keine eilt
- „Pflöcke am Handy abhaken“ (Absteckplan) ist gebaut und steht auf „test“: freigeben?
- Name des Planers; bis dahin „Gartenplaner“.
- Ein Leistungstest auf seinem Laptop (Menü, Hilfe).
- Wie oft soll der Planer-Chat ab 7. Januar hier nachsehen? (Die halbe Stunde galt bis 3. Januar.)
