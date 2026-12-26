# Einführung: Film, Mitmachen, Zeig mir, Tipps (V46)

Falko, 25.12.2026, 21:47: „Okay, was ich jetzt noch gerne hätte, wäre eine richtig schöne Intro und Einführung in das ganze, in den ganzen Simulator, in den ganzen Planer, weil es hat im Moment so viele Funktionen, dass man, glaube ich, so eine Art Einführung braucht.“ Angeklickt: alle vier Bausteine (Intro-Film, selbst mitmachen, geführte Tour, Tipps nebenbei), für „uns selbst“ und „Familie und Freunde“. Ton: „Kurze Sätze und leise Musik. Ich hatte allerdings auch eine richtig gute Erzählstimme.“ Zur Stimme: „Nimm eine passende.“

## Wo man sie findet

- **Beim ersten Besuch** öffnet sich das Fenster „Willkommen im Garten“ statt „Was ist neu?“ (`gg/gg_neu.js` fragt `GGEIN.neuHier`).
- Danach: „?“ unten, „Werkzeuge“ (Fußzeile), die Suche („Einführung“, „Tutorial“, „Tour“, „Demo“ …), „Was ist neu?“ (V46).
- **Auf der Startseite** steht „Film ansehen“; er läuft, während das Modell lädt. Die Adresse `…/pavillon-ratscher/?film` beginnt gleich mit ihm (zum Weitergeben).

## Was es gibt

| Teil | Dateien | |
|---|---|---|
| Fenster | `gg/gg_einf.js` GGEIN | der Film mit Bild, je Bereich „Selbst probieren“ und „Zeig mir“, Häkchen, Schalter für die Tipps |
| Selbst probieren | `gg/gg_einf_lektion.js` GGEINLEKTION | Garten (8 Schritte), Werkstatt (6), Genießen (5): eine Karte neben dem, wovon sie spricht, ein Ring darum. Was getan ist, merkt sie selbst und geht weiter. „Mach du“ lässt den Planer einen Schritt machen |
| Zeig mir | dieselben Schritte | der Planer macht alles mit einem eigenen Mauszeiger vor, man liest und klickt „Weiter“. „Genießen“ zeigt der Rundgang (`gg/gg_rundgang.js`) |
| Tipps | `gg/gg_einf_rein.js` TIPP | ein Satz, wenn ein Fenster zum ersten Mal aufgeht; jeder einmal, zwei frühestens nach 25 Sekunden; „Keine Tipps mehr“ schaltet sie ab |
| Film | `gg/gg_einf_film.js` GGEINFILM | 80 Sekunden über das ganze Fenster; Esc, Leertaste, M (Ton), Pfeile |

**Nichts geht kaputt:** Was in „Garten“ probiert wird, liegt in einem eigenen Entwurf „Übung“ und kommt am Ende weg oder bleibt als „Mein erster Garten“. Licht, Jahreszeit, Wetter und Ansicht sind danach wie vorher. Die Werkstatt ist nur geliehen, bis man „Das ist unsere Werkstatt“ klickt. Sind alle acht Entwürfe belegt, wird im offenen Entwurf probiert und das Neue am Ende wieder herausgenommen.

Regeln für die Karte: nie auf dem Ding selbst, in Leisten darunter oder darüber, bei Fenstern daneben, zu Fuß oben in der Mitte (`GGEINREIN.karte`). Die Hände des Planers (`GGEIN.H`: `klick`, `zieh`, `rad`, `taste`, `halte`, `warte`, `bis`) warten nur auf die Zeit der Seite (`KERN.tick`); darum lässt sich alles in Tests und für den Film Bild für Bild fahren. Während er vormacht, kommt die echte Maus nicht in den Garten.

Einen Schritt ändern: `gg_einf_lektion.js`, je Schritt `satz`, `ziel`, `fertig`, `tu`. Einen Tipp dazu: `TIPP` in `gg_einf_rein.js`, Schlüssel ist der Name des Fensters (`GG.melde`), `ggpop:…`, `ansicht:…` oder `wahl`.

## Der Film

Im Planer selbst gerechnet, nicht abgefilmt: `viz3/test/film_intro.py` fährt die Kamera Bild für Bild (1280 × 720, 25 je Sekunde, Stufe „hoch“), siebzehn Rechner auf GitHub teilen sich rund 2.200 Bilder (Zweig `feat/natur-film`, nur dort `viz3/extra/natur-film/tests.txt`). `tools/film/schnitt.py` macht daraus den Film: Überblendungen, die Welle vom Feuerplatz aus, in der der Garten von heute zum „Abendgarten“ wird, Schrift, Stimme, Musik.

Neu rechnen: Zweig `feat/natur-film` mit der Testliste pushen, `gh run download <Lauf> -n out`, dann `python3 tools/film/schnitt.py out/film_intro <Klänge> <Ziel>` und `garten.mp4`, `garten.jpg` nach `viz3/extra/natur-einf/dist/film/`. Einzelne Szenen zum Ansehen: `film_intro:tor@25,feuer@12`. Die Schnitte liegen auf dem Takt der Musik (57 Bilder je Takt).

- **Musik:** „Windswept“ von Kevin MacLeod (incompetech.com), Lizenz CC BY 4.0. Genannt am Ende des Films.
- **Stimme:** „Hans – Deep Warm German“ von ElevenLabs, dieselbe wie im Klingenholz-Trailer, aus dem freien Monatskontingent (private Nutzung, Nennung am Ende des Films).
- **Vögel, Bach, Feuer:** eigene Klänge (`tools/film/voegel.mjs` aus `audio/klang_voegel.js`, `tools/film/feuer.py`), Grillen aus `snd/nacht`.
- Klänge und Schrift liegen nicht im Repo (Ablage des Straßen-Chats: `pavillon-steuer/werkzeuge/strassen-chat/film/`).

## Nebenbei behoben

„Vom Block zum Brett“ in einer geplanten Halle: Beim Ölen stand die Kamera hinter der Werkzeugwand, man sah nur deren Rückseite. Was in der Halle hängt oder steht und keine Maschine ist (Werkzeugwand, Regal, Leiter), macht jetzt Platz, solange es zwischen Auge und Arbeit steht (`gg/gg_fertigung_halle.js` `moebel`).

## Gespeichert

`pav-gg-einf-v1` (gemachte Übungen, Film gesehen, gegebene Tipps, Tipps aus), `pav-gg-film-v1` (Ton des Films).

## Tests

`viz3/test/unit/natur_einfuehrung.test.mjs`, `viz3/test/natur_einfuehrung.py` (geht den Garten mit echter Maus durch).
