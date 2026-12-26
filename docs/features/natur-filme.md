# Drei längere Filme: Garten planen, Werkstatt, Genießen (V47)

Falko, 26.12.2026, 3:39: „Ein ausführlicher Intro Film je Bereich gerne auch mit diversen Details wäre super!“ Angeklickt: je vier bis fünf Minuten, alle Themen, dieselbe Stimme (Hans), kurze Sätze, leise Musik.

## Wo man sie findet

- Einführung („?“ unten): bei jedem Bereich steht „Film“ neben „Selbst probieren“ und „Zeig mir“. Am Ende eines Films stehen die beiden anderen.
- „Was ist neu?“ (V47).
- Als Adresse zum Weitergeben: `…/pavillon-ratscher/?film=garten`, `?film=werkstatt`, `?film=geniessen`. Der Film läuft, während das Modell lädt.
- Kapitel unter dem Bild, Pfeiltasten springen, M schaltet den Ton, T die Sätze als Text ein.
- **Speichern:** der Pfeil rechts in der Leiste und „Film speichern“ am Ende laden die MP4-Datei (Falko, 26.12.: „… speichern und z. B. per WhatsApp schicken oder bei YouTube hochladen“). Öffentlich zeigen: Die Stimme stammt aus dem freien Tarif, also nur privat und mit „elevenlabs.io“ im Titel; für Werbung braucht sie einen bezahlten Monat oder eine eigene Aufnahme.

## Was sie zeigen

| Film | Kapitel |
|---|---|
| Den Garten planen | Euer Garten heute · So geht es · Fertige Ecken und Gärten · Bauen und zusehen · Der Waldgarten · Strom, Wasser, Wärme · Aus dem Traum ein Plan |
| Die Werkstatt | Ein Brett entsteht (jeder Handgriff von heute) · Was es kostet · Neue Ideen · Fünf Werkstätten · Hallenplan und Einkauf · Tausend Bretter |
| Genießen | Hinein · Vom Beet auf den Teller · Ausruhen · Vier Jahreszeiten · Der Abend |

Alles ist im Planer selbst gerechnet, nichts nachgestellt: Der Film „Vom Block zum Brett“ läuft in der Halle mit Giebeldach, die Bauhelfer bauen sie wirklich auf, die Zahlen kommen aus `fert/fert_ablauf.js` und `fert/fert_kauf.js` (mittleres Brett, eigene Zeit mit 25 € die Stunde).

## Wie sie entstehen

| Datei | Zweck |
|---|---|
| `tools/film/szenen/kern.js` | FILM: Garten holen, Licht, Kamera, Hände. Eine Szene: `F.szene(name, sekunden, takt, async () => ({ kam, je, lauf … }))`; takt: jedes wievielte Bild gezeichnet wird |
| `tools/film/szenen/garten.js`, `werkstatt.js`, `geniessen.js` | die Szenen |
| `viz3/test/film_lang.py`, `film_lang_seiten.py` | zeichnen: ganze Szenen, Teile davon (`g_duft/0-60`), jedes 30. zum Ansehen (`g_duft@30`), Seiten des Planers (`ui_…`) mit dem Mauszeiger als Spur |
| `tools/film/teile.mjs` | verteilt die Szenen auf GitHubs Rechner (`viz3/extra/<Zweig>/tests.txt`) |
| `tools/film/zwischen.py` | die Bilder zwischen zwei gezeichneten, aus ihrer Bewegung; bei einem Schnitt keine |
| `tools/film/plaene/*.py` | der Schnitt: welche Szene wie lange, welcher Satz wann, Zeiger, Tasten, Klänge |
| `tools/film/mischen.py` | der Ton: Stimme, Musik und Garten getrennt, dann zusammen. Vor jedem Satz geht alles andere zurück (Musik 21 dB, Garten 25 dB unter den Satz, gemessen zwischen 250 und 8000 Hz), ein lauter Vogelruf wird für sich gedämpft. Liegt in einem Satz weniger als 17 dB dazwischen, bricht der Schnitt ab |
| `tools/film/filme.py` | `roh` macht aus Bildern kurze Filme, `film` den fertigen Film mit Ton, Kapiteln und Sätzen; `--liste` prüft den Plan ohne Bilder |

Ablauf: Szene ändern → Zweig mit der Testliste pushen (nur dort, nie in einer Fassung) → `gh run download` → `filme.py roh` → `filme.py film`. Eine Szene braucht auf GitHub 10 bis 40 Minuten. Schnee bleibt minutenlang liegen: Winterszenen bekommen einen eigenen Rechner.

**Wo die Filme liegen:** auf dem Zweig `filme` (nur `garten|werkstatt|geniessen.mp4`, `.jpg`, `.json`), damit sie die Geschichte des Codes nicht schwer machen. `.github/workflows/live.yml` holt sie beim Veröffentlichen, `tools/deploy_site.py` legt sie unter `/filme/` ab. Fehlt der Zweig, erscheint die Seite ohne die drei Filme.

## Quellen

- **Stimme:** „Hans – Deep Warm German“ von ElevenLabs aus dem freien Monatskontingent: private Nutzung, Nennung am Ende.
- **Musik:** Kevin MacLeod (incompetech.com), CC BY 4.0: „Fresh Air“, „Wholesome“, „Meditation Impromptu 02“. Genannt am Ende.
- **Vögel, Bach, Feuer, Regen:** eigene Klänge (`tools/film/voegel.mjs`, `feuer.py`), Grillen aus `snd/nacht`.
- Aufnahmen, Texte und Klänge liegen nicht im Repo (Ablage des Straßen-Chats: `pavillon-steuer/werkzeuge/strassen-chat/film/`).

## Nebenbei behoben

Blüten des Gartens, den man vorher gewählt hatte, schwebten nach dem Wechsel als Punkte in der Luft (`gp_bluete_nah.js`).
