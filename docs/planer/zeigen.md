# „So geht’s“: kurze Clips zu allem, was man im Garten tun kann

Falko hat am 1.1.2027 den ganzen Test selbst gemacht. Man weiß nicht, wo man was findet und wozu es gut ist, und am Anfang fehlt zu jeder Funktion eine Erklärung als Video, Bild oder Beispiel. Mit Pflöcken und einem Pflockplan hatte er noch nie zu tun und wusste nicht, wozu er sie braucht. Daraus ist dieses Fenster geworden.

## Was es ist

- Ein Fenster mit vierzehn Karten, geordnet nach dem, was man tun will: Umsehen, Hindurchgehen, „Etwas stimmt nicht“ (was schon da ist richtigstellen), einen ganzen Garten aussuchen, Umstellen, Dazusetzen, Zeichnen, etwas aus einem Bild, Licht und Jahre, Kosten und Ernte, Bauen, der Plan, Pflöcke, Behalten und Zeigen.
- Jede Karte: ein stummer Clip in Schleife (4 bis 8 Sekunden, nur der Weg vom Bild in den Garten dauert 10), ein Satz wozu, ein Satz wie, und wo es auf die Hände ankommt, kleine gezeichnete Zeichen dafür (am Laptop Trackpad und Tasten, am Handy Finger).
- „Ausprobieren“ schließt das Fenster, öffnet die Stelle, legt einen Ring um das Gemeinte und sagt in einer Zeile, was zu tun ist. Ist im Garten noch nichts geplant und braucht die Karte etwas, führt sie zuerst in die Bibliothek.
- Die Tasten und Gesten der Ansicht sind der zweite Reiter, wie vorher hinter „?“.

Es gilt für den allgemeinen Planer und für Falkos Garten, am Laptop und am Handy, deutsch und englisch.

## Wo man es findet

- „?“ unten an der Leiste mit den Ansichten, die Taste ?, „Werkzeuge“ → „So geht es“, die Suche.
- Beim allerersten Besuch steht in der Karte „Das ist dein Garten, wie er heute ist“ ein kleines Bild mit Abspielzeichen: „Kurz zeigen, wie es geht“ (`grund/pruefer/ankunft.js`). Mehr drängt sich nicht auf.
- Die Abhakliste der Pflöcke (`planer/abstecken.html`) zeigt beim ersten Öffnen oben, wozu Pflöcke gut sind, mit dem Film. Danach steht am Ende der Liste ein Knopf „Wozu Pflöcke?“.

## Wo es steht

| Datei | was |
| --- | --- |
| `viz3/src/grund/zeigen/zeigen_rein.js` | die Karten: Sätze, Zeichen, Reihenfolge, welche zuerst kommt |
| `viz3/src/grund/zeigen/zeigen.js` | das Fenster, die Zeichen, wohin „Ausprobieren“ führt (`HIN`), Ring und Zeile |
| `viz3/src/grund/zeigen/pflock_film.js` | wo der Film „Wozu Pflöcke?“ liegt und wie lang er ist |
| `viz3/planer/abstecken_film.js` | derselbe Film über der Abhakliste |
| `viz3/planer/zeigen/` | je Karte ein Clip (`<id>.mp4`) und ein Bild (`<id>.webp`) |
| `tools/planer/zeigen_schneiden.py` | schneidet die Clips |
| `viz3/test/film_zeigen.py` | nimmt die Clips auf, in denen Hände etwas tun |

Die Clips werden einzeln und erst beim Ansehen geholt, als Ganzes: So spielt sie auch Safari, dem Cloudflare keine Stücke einer Datei gibt. Wer Daten spart oder weniger Bewegung wünscht, sieht das Bild und einen Knopf „Abspielen“.

## Einen Clip neu machen

**Aus dem Produktfilm.** Die meisten Clips sind aus seinen Szenen geschnitten (`docs/planer/produktfilm.md`; die Szenen in voller Größe liegen nicht im Repo, sie lassen sich dort neu zeichnen). Was woher kommt, steht oben in `zeigen_schneiden.py` in `CLIPS`: die Sekunde für das Bild, dann Szene, von, bis, wievielmal so schnell.

```
python3 tools/planer/zeigen_schneiden.py <Ordner mit den Szenen> licht plan
```

**Mit Händen.** Umsehen, Hindurchgehen, „Etwas stimmt nicht“, Umstellen, Dazusetzen, „Etwas aus einem Bild“ und Behalten sind im Planer selbst aufgenommen, mit echtem Zeiger, auf einem erfundenen Grundstück. Jede Szene ist eine Funktion in `film_zeigen.py` (`umsehen`, `zufuss`, `heute`, `umstellen`, `setzen`, `bild`, `behalten`). So ändert man eine:

1. Die Szene anpassen und die Zeilen in `tools/film/produkt/teile.txt` setzen: erste Zeile `@-`, zweite `#`, dann je Clip `film_zeigen:umstellen/8` (jedes achte Bild, in ein paar Minuten zu sehen) oder `film_zeigen:umstellen` (alle).
2. Auf einen Zweig `film/<name>` schieben; GitHub zeichnet, die Bilder liegen drei Tage als Artefakt bereit (`.github/workflows/film.yml`).
3. Das Artefakt auspacken und schneiden: `python3 tools/planer/zeigen_schneiden.py <Ordner> umstellen`. Ein Ordner voller Bilder (`umstellen/0001.jpg` …) gilt als Szene.
4. Ansehen, dann `node --test viz3/test/unit/planer_zeigen.test.mjs`: Länge, Größe unter 600 kB, H.264, Inhaltsverzeichnis vorn, zu jeder Karte ein Bild.

Findet jeder Klick seinen Knopf? Das zeigt ein Lauf ohne den gezeichneten Garten, auch ohne Grafikkarte in ein paar Minuten: `OHNE=1 TIER=schnell python3 viz3/test/run.py --serve film_zeigen:umstellen/12`.

**„Etwas aus einem Bild“** (`bild`) zeigt den ganzen Weg im Fenster „Ideen“. Das Foto darin ist eine Aufnahme aus dem Planer selbst (`foto`: der Strandkorb auf einem Platz mit Blumen), fremde Bilder kommen nicht vor. Die Antwort der KI ist echt, aber aufgehoben (`viz3/extra/planer-ideen-ki/antworten/strandkorb.json`): Eine gespielte Tür gibt sie im Takt der Bilder heraus, es kostet nichts.

Eine Karte ohne Clip trägt `still: true`, dann steht nur das Bild da.

**Der Film „Wozu Pflöcke?“** liegt in `viz3/planer/schau/pflock/`: `pflock.mp4` (groß), `pflock-klein.mp4` (Handy), `pflock.webp` (Standbild) und zwei Untertitel. Wie er entsteht: `docs/planer/produktfilm.md`. Seine Länge steht in `pflock_film.js`; der Einheitentest vergleicht sie mit der Datei. Das Bild der Karte (`zeigen/pfloecke.webp`) ist seine Sekunde 11,5. Fehlt der Film, stehen Bild und Sätze allein da. Der eigene Ordner hat einen Grund: Jedes `.webp` direkt in `schau/` gilt dem Ladebildschirm als Kapitel.

## Eine Karte ändern oder dazunehmen

- Sätze stehen nur in `zeigen_rein.js`, jeder in `T('…')`; sein Englisch kommt von Hand in `viz3/src/grund/sprache/en/gg.json` (`docs/planer/englisch.md`). Kurz halten: wozu bis 90 Zeichen, wie bis 160.
- Am Handy klickt niemand: Steht im Satz „klicken“, „Maus“ oder „Taste“, braucht die Karte `finger` oder `handFinger`.
- Jede Karte braucht einen Eintrag in `HIN` (`zeigen.js`): was geöffnet wird (`tu`), worum der Ring geht (`ring`).

## Geprüft wird

- `viz3/test/unit/planer_zeigen.test.mjs`: Sätze, Zeichen, Wege, Dateien, Englisch.
- `viz3/test/planer_zeigen.py` (`laptop`, `handy`, `sparsam`, `englisch`, `falko`): Das Fenster, wie es jemand benutzt, der den Garten zum ersten Mal sieht; jede Karte und wohin sie führt.
- Der zweite Reiter steht in `viz3/test/garten_klar.py`, die Abhakliste in `viz3/test/planer_absteck.py`.
