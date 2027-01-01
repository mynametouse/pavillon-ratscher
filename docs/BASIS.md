# Eine Basis für beide Planer

**Leitsatz: Es ist ein Projekt mit zwei Arbeitsplätzen, und Falkos Garten ist einer von vielen Gärten.** Gilt für beide Konten seit dem 28.12.2026. Falko, 9:45 Uhr:

> „Für mich ist es halt so, dass der andere Account eher sowas ist wie ein weiterer Helfer in dem Projekt, der eben an diesem Teilprojekt allgemeiner Gartenplaner arbeitet. Und deswegen müsst ihr viel zusammenarbeiten und auch auf, wie gesagt, gleiche Grunddaten zugreifen können und Ergebnisse teilen können. Also der Privatgarten, den wir hier entworfen haben, ist sozusagen einer von vielen allgemeinen Gärten, die in Zukunft entstehen sollen.“

Und um 9:18 Uhr:

> „Grundsätzlich möchte ich auch Verbesserungen, die der allgemeine Gartenplaner entwickelt, zum Beispiel indem er, und das ist jetzt wirklich nur ein Beispiel, neue Baumsorten, neue Gebäudevarianten erstellt, vielleicht höherwertige Grafiken, neue menschliche Modelle, neue ästhetische Verbesserungen und so weiter. Die sollen auch im Privatgartenprojekt zur Verfügung stehen. Letztendlich sollen beide auf die gleiche Basis zugreifen, nur dass eben der allgemeine Gartenplaner noch mehr erweiterte Funktionen hat zur Nutzung des Gartenplaners außerhalb von Ratscha. Also wie gesagt, wenn die Bibliothek erweitert wird zum Beispiel, soll die allen zur Verfügung stehen. Oder auch Dinge, die jetzt im Ratscha-Garten geplant wurden und zwar noch nicht im allgemeinen Gartenplaner gebraucht werden, aber vielleicht in Zukunft gebraucht werden, zum Beispiel Werkstattplanung und ähnliches, dann soll das auch für den allgemeinen Gartenplaner später einfach zur Verfügung stehen.“

## Wohin das führt

Heute gibt es ein Programm und eine Kopie davon mit rund 450 geänderten Stellen (`viz3/planer/naht*.py`). Das Ziel ist **ein Programm, das einen Garten als Paket bekommt**. Ratscher ist dann das Paket, das am meisten dabei hat: Bestand, Dorf, Werkstatt, Spiele, Filme.

1. **Dieselben Grunddaten.** Pflanzen, Dinge, Bauten, Ecken, Preise, Recht und Klima stehen einmal in `viz3/src` und `viz3/extra`, beide lesen sie. Keine zweite Liste.
2. **Dasselbe Paketformat.** Was ein Garten braucht (Grenze, Höhen, Bestand, Bäume, Häuser), beschreibt `grund/grund_schema.js`. Ratscher lässt sich als Paket ausgeben und in den allgemeinen Planer legen; so sieht man, was dem Format noch fehlt.
3. **Weniger Nähte mit jeder Version.** Eine Stelle verschwindet aus `naht*.py`, wenn das Programm den Wert aus dem Garten nimmt statt aus einer Zahl von Ratscher. `python3 tools/check/naht.py` sagt, wie viele es noch sind: **438 Stellen und 236 Wörter am 28.12.2026 (V56).** Neue nur, wenn es nicht anders geht.
4. **Ergebnisse teilen.** Was einer herausfindet (Maße, Quellen, Fehler, Messungen), steht am selben Tag in `docs/`, nicht nur in seinem Chat.

## Die eine Frage

**Hängt es an einem Ort?** Nein → es gehört in die Basis und steht auf beiden Seiten zur Verfügung. Ja → es bleibt bei der Seite, der der Ort gehört.

| | Was | Wo | Wer ändert |
|---|---|---|---|
| **Basis** | Bibliothek (Dinge, Bauten, Pflanzen, Ecken, ganze Gärten), Boden formen, Berater, Recht, Klima, Kosten, Werkstatt und Räume planen, Stoffe, Licht, Gras und Bäume, Menschen, Tiere, Klänge, Werkzeuge, Tempo | `viz3/src` | beide |
| **Ratscher** | Falkos Grundstück von heute, Dorf und Suhl, die Spiele, die Filme | `garden/`, `gbau/gb_bestand.js`, `world/`, `welt/` … | Ratscher-Chat |
| **Jedes Grundstück** | Ort suchen, Grenze, Daten der Ämter, das Paket, das Land bis zum Horizont, Ablage und Teilen | `grund/karte`, `grund/daten`, `grund/welt`, `grund/ferne`, `grund/ablage` | Planer-Chat |

## Regeln

1. **Neues gleich in die Basis bauen.** Eine neue Baumsorte, eine Hüttenform, ein schönerer Stoff oder eine Figur kommt in den Katalog und die Module, die beide Seiten laden, nie nur in `grund/` und nie nur in den Bau einer Seite.
2. **Ein Modul der Basis kennt keinen Ort.** Es liest weder `GRUNDSTUECK` noch Zahlen aus Ratscher. Grenze, Höhen, Bestand, Klima und Boden bekommt es als Werte übergeben, wie `gbau/gb_ideen.js` sein `site`.
3. **Die Naht ist nur für Ortsfragen da.** Was `viz3/planer/naht*.py` am Programm schneller, schöner oder richtiger macht, wird eine echte Änderung in `viz3/src`. Wo sich dadurch für Ratscher etwas ändern würde, entscheidet ein Vorgabewert.
4. **Takt.** Wer live war, bringt genau diesen geprüften Stand am selben Tag nach `src`. Der andere holt ihn vor seinem nächsten Livegang. So tut es Ratscher seit V52; für den Planer gilt es ab jetzt auch, mit `live-planer`.
5. **Der Wächter.** `viz3/basis.json` sagt für jeden Ordner unter `viz3/src/grund/`, ob er am Ort hängt oder zur Basis gehört, und auf welcher Seite er schon läuft. `tools/check/basis.mjs` hält die Schnellprüfung an, wenn ein neuer Ordner dort fehlt oder die Basis nach einem Ort greift. `tools/check/naht.py` prüft in einer Sekunde, ob der Bau des allgemeinen Planers jede seiner Stellen noch findet. **Wer eine solche Stelle ändert, zieht die Naht in derselben Änderung nach**, auch wenn sie im Ordner des anderen liegt, und schreibt es ihm.
6. **Zuletzt sagt es dem anderen.** Eine Zeile in der Tabelle unten und eine in der Nachrichtendatei. Der andere baut es ein und trägt ein, seit wann.

## Vom allgemeinen Planer in Falkos Garten

In dieser Reihenfolge, das Nützlichste für Falko zuerst. „In die Basis bringen“ heißt: ohne Paket lauffähig, Nahtstellen als echte Änderung, geprüft auf `kern/planer`, dann `src`.

| Was | Wo heute | In die Basis bringen | In Falkos Garten einhängen | Stand |
|---|---|---|---|---|
| 60 Pflanzen mehr | `grund/klima/arten_neu.js` | schon ohne Ort | Ratscher-Chat | **V54, 28.12.** Mit Bild, eigenen Blüten und Blühkalender auf beiden Seiten; acht hatten ein geliehenes Modell und haben jetzt ein eigenes (`gbau/gb_staude_g.js`) |
| Geplante Bäume und Sträucher stehen als ihre Art | `gplan/gp_gehoelz_rein.js` (Tabelle `WIE`), `gplan/gp_gehoelz.js`, `gbau/gb_baumform.js` | Ratscher-Chat | gilt für beide | **V55, 28.12.** Neue Pflanzen brauchen nichts weiter: `docs/features/natur-gehoelze.md` |
| Die neuen essbaren Arten ernten | `gplan/gp_ernte_daten.js` (`WIE`, `VON`): Gurke, Paprika, Radieschen, Kohlrabi, Rote Bete, Spinat, Basilikum, Oregano, Feige, Esskastanie, Blutpflaume | Planer-Chat | gilt für beide | **V56, 28.12.** Auch in der Küche (`gplan/gp_gerichte.js`): Gurkensalat, Rote-Bete-Suppe, Blattspinat, Radieschenbrot, geröstete Esskastanien |
| Falkos Garten als Karte unter „Meine Gärten“ | `grund/ablage/zurueck.js` | Planer-Chat (F4) | | **live, 28.12.** (wer über `planer/?von=ratscher` kommt) |
| Falkos Garten als Paket | `viz3/gaerten/ratscher.json`, geschrieben von `viz3/extra/ratscher-paket/paket.py`; was noch fest hängt: `docs/planer/ratscher-feste-orte.md` | Ratscher-Chat | | **da, 28.12.** Öffnet sich im allgemeinen Planer mit Grenze, Boden, Häusern, Bäumen, Zäunen |
| Von Hand gebaute Häuser als Bausteine | `garden/koerper/`: das Waschhaus als erstes | Ratscher-Chat | gebaut auf demselben Weg | **angefangen, 28.12.** |
| Schneller laden, weniger Ruckeln | `grund/tempo/`, Schalter `SITE.tempo` (`docs/planer/tempo.md`) | Planer-Chat | bleibt in Falkos Garten aus: gemessen am 1.1.2027, kein Gewinn (±2 %) | **im Planer seit dem 28.12.** |
| Boden formen, Stützmauern, Stufen | `grund/formen/`, `naht_formen.py` | Planer-Chat | Ratscher-Chat | offen |
| Ganze Gärten nach Fragen | `entwurf/`, `grund/entwurf_ein.js`, `grund/entwuerfe/` | schon ohne Ort | Ratscher-Chat | **V56, 28.12.** Eine Vorlagenbibliothek für beide Seiten: fünfzehn Gärten in `entwurf/entwurf_vorlagen.js`, jedes Thema einmal (Falko, 28.12. 15:52). Neue Themen kommen nur dorthin, keine eigene Liste daneben. Dazu das Fenster mit den Wünschen; `gg/gg_ort.js` liest seinen Garten so, wie der Motor ihn braucht. Ohne Boden formen, bis das hängt |
| Eigene Fotos neben dem Plan, vorher und nachher | `grund/fotos/` | Planer-Chat | Ratscher-Chat | offen |
| Ideen aus Pinterest, Instagram und Fotos, ein Ding aus einem Bild in 3D | `grund/ideen/`, `grund/lazy/ideen.js`, `planer/blick/` | Planer-Chat | Ratscher-Chat | **V69, 1.1.2027.** Dateien kommen aus dem Ordner des Planers (`id_ort.js`) |
| Häuser mit echten Fenstern, Dächern und Gauben | `grund/bau/` | Planer-Chat | Ratscher-Chat | offen |
| Klima, Boden und Recht jedes Landes | `grund/klima/` | Planer-Chat | später, Thüringen steckt schon drin | später |
| Worte für Finger, Knöpfe statt Tasten, ein Fenster auf einmal | `grund/sprache/finger.js`, `gg/gg_finger.js`, `gg/gg_fenster_rein.js` | schon ohne Ort | `boot/geraet.js` schaltet sie ein | **V60, 30.12.** Regeln für neue Sätze: `docs/features/auf-dem-handy.md` |
| Englisch, Garten als Link teilen | `grund/sprache/`, `grund/ablage/teilen*.js` | wenn Falko es braucht | | später |

**Schalter:** Etwas Neues, das man an- und ausschalten können soll, fragt `FUNKTIONEN.hat('<id>')` (`viz3/src/grund/funktionen.js`, `docs/planer/konten.md`). Falkos Garten kennt keine Schalter: dort gilt der Vorgabewert der Liste.

## Von Falkos Garten in den allgemeinen Planer

Alles, was in `viz3/src` liegt, kommt beim nächsten Einmischen von selbst mit: Bibliothek, Berater, Pflege, Wetter, Genießen. Weggelassen (`RAUS` in `naht.py`) ist heute, was an Ratscher hängt, aber eines Tages gebraucht wird:

| Was | Wo | Was dafür fehlt | Stand |
|---|---|---|---|
| Gäste und Gartenfest | `gbau/gb_gaeste_*.js`, `gg/gg_gaeste*.js` | nichts mehr: Straße, Tor, Häuser, Nachbarn und Hang kommen als Werte (`SITE.gaeste()`), Vorgabe ist Ratscher | **fertig, 28.12.**, `docs/planer/gaeste.md` |
| Werkstatt planen, Fertigung, Filme von Arbeitsschritten | `werk/`, `fert/`, `gg/gg_werk*`, `gg/gg_fertigung*`, `gg/gg_fs_*` | der Platz der Werkstatt als Wert statt als Zahl von Ratscher | wenn der Planer sie braucht; der Ratscher-Chat macht sie dann ortsfrei |
| Räume einrichten | `drinnen/`, `gg/gg_einrichten.js` | Grundriss als Wert | wie oben |
| Menschen | `npc/` | im Planer steht dafür ein Ersatz | wie oben |
| Einführung, Tutorial, Filme | `gg/gg_einf*` | Texte und Wege ohne Ratscher | wie oben |
| Zusammen spielen | `netz/` | ein Raum je Garten | wie oben |

Neues in diesen Ordnern baut der Ratscher-Chat ab jetzt so, dass der Ort ein Wert ist.
